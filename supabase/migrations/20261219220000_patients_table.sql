-- Pacientes y equipo se separan. Antes un paciente era "un usuario con el rol patient" y su ficha
-- (peso, objetivo, fechas del programa…) ocupaba columnas de profiles que en el equipo quedaban
-- vacías. Ahora:
--
--   profiles     lo común a toda cuenta: nombre, correo, foto y estado.
--   patients     la ficha del paciente. Tener fila aquí es lo que hace paciente a una cuenta.
--   user_roles   solo el equipo. El rol 'patient' desaparece.
--
-- Una cuenta es de un paciente o del equipo, nunca de los dos (separate_staff_from_patients).

-- ---------------------------------------------------------------------------
-- 1. Tabla
-- ---------------------------------------------------------------------------
CREATE TABLE public.patients (
  id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  birth_date date,
  height_cm numeric(5,2),
  weight_kg numeric(5,2),
  sport text,
  goal text,
  program_start_date date,
  program_end_date date,
  next_consultation_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 2. Datos existentes
-- ---------------------------------------------------------------------------
-- Las columnas se borran más abajo: si alguien del equipo las tuviera llenas, se perderían.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE NOT public.has_role(p.id, 'patient')
      AND num_nonnulls(p.birth_date, p.height_cm, p.weight_kg, p.sport, p.goal,
                       p.program_start_date, p.program_end_date, p.next_consultation_date) > 0
  ) THEN
    RAISE EXCEPTION 'Hay usuarios del equipo con datos de paciente en profiles: revísalos antes de migrar';
  END IF;
END;
$$;

INSERT INTO public.patients (id, birth_date, height_cm, weight_kg, sport, goal,
                             program_start_date, program_end_date, next_consultation_date, created_at)
SELECT p.id, p.birth_date, p.height_cm, p.weight_kg, p.sport, p.goal,
       p.program_start_date, p.program_end_date, p.next_consultation_date, p.created_at
FROM public.profiles p
WHERE public.has_role(p.id, 'patient');

-- ---------------------------------------------------------------------------
-- 3. profiles queda solo con lo común
-- ---------------------------------------------------------------------------
DROP TRIGGER protect_program_dates_trg ON public.profiles;
DROP TRIGGER trg_auto_program_end_date ON public.profiles;
DROP FUNCTION public.protect_program_dates();

ALTER TABLE public.profiles
  DROP COLUMN birth_date,
  DROP COLUMN height_cm,
  DROP COLUMN weight_kg,
  DROP COLUMN sport,
  DROP COLUMN goal,
  DROP COLUMN program_start_date,
  DROP COLUMN program_end_date,
  DROP COLUMN next_consultation_date;

-- Igual que en 20261217050000_user_statuses, sin los campos que pasaron a patients.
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

  IF NOT _can_edit AND NEW.email IS DISTINCT FROM OLD.email THEN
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

-- ---------------------------------------------------------------------------
-- 4. Triggers de patients
-- ---------------------------------------------------------------------------
CREATE FUNCTION public.protect_patient_program_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.program_start_date IS DISTINCT FROM OLD.program_start_date
      OR NEW.program_end_date IS DISTINCT FROM OLD.program_end_date
      OR NEW.next_consultation_date IS DISTINCT FROM OLD.next_consultation_date)
     AND auth.uid() IS NOT NULL
     AND NOT public.has_permission(auth.uid(), 'patients.edit') THEN
    RAISE EXCEPTION 'Solo el equipo puede modificar las fechas del programa y la próxima consulta';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_patient_program_fields() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER protect_patient_program_fields_trg
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.protect_patient_program_fields();

CREATE TRIGGER trg_auto_program_end_date
  BEFORE INSERT OR UPDATE OF program_start_date ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.auto_program_end_date();

CREATE TRIGGER patients_set_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Acceso
-- ---------------------------------------------------------------------------
CREATE FUNCTION public.is_patient(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.patients WHERE id = _user_id);
$$;
REVOKE ALL ON FUNCTION public.is_patient(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_patient(uuid) TO authenticated, service_role;

-- Las filas solo las crea el registro y las quita la asignación de un rol: nadie las inserta ni
-- las borra desde la app.
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.patients FROM anon, authenticated;
GRANT SELECT ON public.patients TO authenticated;
GRANT UPDATE (birth_date, height_cm, weight_kg, sport, goal,
              program_start_date, program_end_date, next_consultation_date)
  ON public.patients TO authenticated;
GRANT ALL ON public.patients TO service_role;

CREATE POLICY "Read own patient record or staff"
  ON public.patients FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.has_permission(auth.uid(), 'patients.view'));
CREATE POLICY "Update own patient record or staff"
  ON public.patients FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.has_permission(auth.uid(), 'patients.edit'))
  WITH CHECK (auth.uid() = id OR public.has_permission(auth.uid(), 'patients.edit'));

-- "patients.view" y "patients.edit" alcanzaban a todos los perfiles, también a los del equipo.
DROP POLICY "Admins can view all profiles" ON public.profiles;
DROP POLICY "Admins can update all profiles" ON public.profiles;
DROP POLICY "Admins can update any profile" ON public.profiles;
CREATE POLICY "Staff can view patient profiles, admins all"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR (public.has_permission(auth.uid(), 'patients.view') AND public.is_patient(id))
  );
CREATE POLICY "Staff can update patient profiles, admins all"
  ON public.profiles FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR (public.has_permission(auth.uid(), 'patients.edit') AND public.is_patient(id))
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR (public.has_permission(auth.uid(), 'patients.edit') AND public.is_patient(id))
  );

-- ---------------------------------------------------------------------------
-- 6. Los roles son solo del equipo
-- ---------------------------------------------------------------------------
DELETE FROM public.user_roles WHERE role = 'patient';
DELETE FROM public.roles WHERE key = 'patient';

-- Quien se registra es paciente. El equipo lo crea el admin, que le asigna un rol.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.patients (id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Toda cuenta nace como paciente. Al darle un rol pasa al equipo y su ficha vacía se borra. Si la
-- ficha ya tiene datos es un paciente de verdad: se rechaza en vez de perderlos.
CREATE FUNCTION public.separate_staff_from_patients()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.patients
  WHERE id = NEW.user_id
    AND num_nonnulls(birth_date, height_cm, weight_kg, sport, goal,
                     program_start_date, program_end_date, next_consultation_date) = 0;
  IF public.is_patient(NEW.user_id) THEN
    RAISE EXCEPTION 'Esta cuenta es de un paciente: para el equipo necesita otra con distinto correo';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.separate_staff_from_patients() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER separate_staff_from_patients_trg
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.separate_staff_from_patients();

-- ---------------------------------------------------------------------------
-- 7. Notificaciones: los destinatarios salen de patients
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
  JOIN public.patients USING (id)
  WHERE p.status = 'active';
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.send_daily_reminder(_title text, _body text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.notifications(user_id, type, title, body, link)
  SELECT p.id, 'reminder', _title, _body, '/dashboard'
  FROM public.profiles p
  JOIN public.patients USING (id)
  WHERE p.status = 'active';
$$;
