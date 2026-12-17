-- Un usuario tiene un solo rol: es paciente, o admin, o un rol del equipo, nunca varios.
--
-- Antes user_roles admitía varios roles por usuario (UNIQUE (user_id, role)) y al sumar a
-- alguien al equipo conservaba el rol 'patient' del registro. Ahora asignar un rol
-- reemplaza al anterior.

-- 1. Quien tenga varios roles conserva uno: admin si lo tiene; si no, el rol de equipo
--    asignado más recientemente; 'patient' solo si no hay otro.
DELETE FROM public.user_roles
WHERE id IN (
  SELECT id
  FROM (
    SELECT id,
           row_number() OVER (
             PARTITION BY user_id
             ORDER BY (role = 'admin') DESC, (role = 'patient'), created_at DESC, id
           ) AS position
    FROM public.user_roles
  ) ranked
  WHERE position > 1
);

-- 2. La restricción pasa de (user_id, role) a user_id.
ALTER TABLE public.user_roles DROP CONSTRAINT user_roles_user_id_role_key;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_user_id_key UNIQUE (user_id);

-- 3. El registro usaba ON CONFLICT (user_id, role), que necesita la restricción anterior.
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

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'patient')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
