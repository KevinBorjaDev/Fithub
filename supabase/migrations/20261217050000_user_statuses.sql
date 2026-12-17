-- Estados de usuario: profiles.is_active (sí/no) pasa a una referencia a user_statuses.
--
--   pending   invitado por el admin que aún no creó su contraseña
--   active    con acceso
--   inactive  el admin le quitó el acceso
--
-- Reglas (en protect_profile_admin_fields):
--   * La persona solo puede pasar su propia cuenta de pending a active.
--   * El resto de cambios pide patients.edit, y pending solo lo pone el servidor (invitación).
--   * Un administrador no se puede quedar sin acceso: antes hay que cambiarle el rol.
-- Además has_permission() exige un estado con acceso: antes, desactivar a alguien del equipo solo
-- bloqueaba la pantalla y conservaba sus permisos en la API.

-- ---------------------------------------------------------------------------
-- 1. Catálogo de estados
-- ---------------------------------------------------------------------------
CREATE TABLE public.user_statuses (
  key text PRIMARY KEY CHECK (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  name text NOT NULL,
  description text NOT NULL,
  allows_access boolean NOT NULL,
  sort_order integer NOT NULL
);

INSERT INTO public.user_statuses (key, name, description, allows_access, sort_order) VALUES
  ('pending',  'Pendiente de activación', 'Invitado que aún no creó su contraseña.', false, 10),
  ('active',   'Activo',                  'Puede entrar a la app.',                  true,  20),
  ('inactive', 'Inactivo',                'El administrador le quitó el acceso.',    false, 30);

ALTER TABLE public.user_statuses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_statuses FROM anon, authenticated;
GRANT SELECT ON public.user_statuses TO authenticated;
GRANT ALL ON public.user_statuses TO service_role;
CREATE POLICY "Authenticated users can read user statuses"
  ON public.user_statuses FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- 2. profiles.status reemplaza a profiles.is_active
-- ---------------------------------------------------------------------------
-- Los permisos pasan a depender del perfil: nadie con cuenta puede quedarse sin él.
INSERT INTO public.profiles (id, email)
SELECT u.id, u.email FROM auth.users u
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.profiles
  ADD COLUMN status text NOT NULL DEFAULT 'active'
    REFERENCES public.user_statuses(key) ON UPDATE CASCADE ON DELETE RESTRICT;

-- Un admin marcado como inactivo podía entrar igualmente, así que queda activo.
UPDATE public.profiles p
SET status = 'inactive'
WHERE NOT p.is_active AND NOT public.has_role(p.id, 'admin');

-- ---------------------------------------------------------------------------
-- 3. Permisos solo con un estado que da acceso
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    JOIN public.user_statuses s ON s.key = p.status
    WHERE ur.user_id = _user_id
      AND s.allows_access
      AND (
        ur.role = 'admin'
        OR EXISTS (
          SELECT 1 FROM public.role_permissions rp
          WHERE rp.role = ur.role
            AND (
              rp.permission = _permission
              -- "x.edit" y "x.delete" incluyen "x.view"
              OR (
                _permission LIKE '%.view'
                AND rp.permission IN (
                  left(_permission, -5) || '.edit',
                  left(_permission, -5) || '.delete'
                )
              )
            )
        )
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- 4. Quién puede cambiar el estado
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _can_edit boolean;
  _allows_access boolean;
BEGIN
  -- Sin usuario en sesión es el servidor (Edge Functions, SQL Editor). Las políticas RLS ya
  -- impiden que un visitante anónimo llegue hasta aquí.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  _can_edit := public.has_permission(auth.uid(), 'patients.edit');

  IF NOT _can_edit
     AND (NEW.email IS DISTINCT FROM OLD.email
       OR NEW.program_start_date IS DISTINCT FROM OLD.program_start_date
       OR NEW.program_end_date IS DISTINCT FROM OLD.program_end_date
       OR NEW.next_consultation_date IS DISTINCT FROM OLD.next_consultation_date) THEN
    RAISE EXCEPTION 'Solo el administrador puede modificar campos administrativos del perfil';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     -- Activar la propia cuenta al crear la contraseña.
     AND NOT (NEW.id = auth.uid() AND OLD.status = 'pending' AND NEW.status = 'active') THEN
    SELECT allows_access INTO _allows_access FROM public.user_statuses WHERE key = NEW.status;
    IF NOT _can_edit THEN
      RAISE EXCEPTION 'No tienes permiso para cambiar el estado de un usuario';
    ELSIF NEW.status = 'pending' THEN
      RAISE EXCEPTION 'Un usuario solo queda pendiente al invitarlo';
    ELSIF OLD.status = 'pending' AND _allows_access THEN
      RAISE EXCEPTION 'La cuenta se activa cuando la persona crea su contraseña';
    ELSIF NOT _allows_access AND public.has_role(NEW.id, 'admin') THEN
      RAISE EXCEPTION 'No se puede quitar el acceso a un administrador: cámbiale antes el rol';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- La otra mitad de la regla: tampoco se puede hacer administrador a alguien sin acceso.
CREATE FUNCTION public.protect_admin_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'admin' AND EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.user_statuses s ON s.key = p.status
    WHERE p.id = NEW.user_id AND NOT s.allows_access AND p.status <> 'pending'
  ) THEN
    RAISE EXCEPTION 'Activa al usuario antes de hacerlo administrador';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_admin_status() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER protect_admin_status_trg
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.protect_admin_status();

-- ---------------------------------------------------------------------------
-- 5. Notificaciones solo a pacientes activos
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_library_resource()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications(user_id, type, title, body, link)
  SELECT p.id, 'library',
         'Nuevo recurso en la Biblioteca',
         COALESCE(NEW.title, 'Se agregó un nuevo recurso al programa.'),
         '/program'
  FROM public.profiles p
  WHERE p.status = 'active'
    AND public.has_role(p.id, 'patient');
  RETURN NEW;
END; $$;

-- Las tareas programadas guardaban la consulta entera, con el tipo app_role que eliminó
-- 20261208210000_roles_permissions: fallaban desde entonces. Ahora solo llaman a una función.
CREATE FUNCTION public.send_daily_reminder(_title text, _body text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.notifications(user_id, type, title, body, link)
  SELECT p.id, 'reminder', _title, _body, '/dashboard'
  FROM public.profiles p
  WHERE p.status = 'active'
    AND public.has_role(p.id, 'patient');
$$;
REVOKE ALL ON FUNCTION public.send_daily_reminder(text, text) FROM PUBLIC, anon, authenticated;

SELECT cron.unschedule(jobid) FROM cron.job
WHERE jobname IN ('daily-reminder-morning', 'daily-reminder-afternoon');

-- 07:00 Perú = 12:00 UTC
SELECT cron.schedule(
  'daily-reminder-morning',
  '0 12 * * *',
  $CRON$SELECT public.send_daily_reminder(
    '☀️ Buenos días — revisa tu plan',
    'Es momento de revisar tu plan nutricional y de entrenamiento de hoy.'
  )$CRON$
);

-- 16:00 Perú = 21:00 UTC
SELECT cron.schedule(
  'daily-reminder-afternoon',
  '0 21 * * *',
  $CRON$SELECT public.send_daily_reminder(
    '💪 Recordatorio de la tarde',
    '¿Ya cumpliste con tu plan de hoy? Revisa tu progreso.'
  )$CRON$
);

-- ---------------------------------------------------------------------------
-- 6. Ya nada usa is_active
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles DROP COLUMN is_active;
