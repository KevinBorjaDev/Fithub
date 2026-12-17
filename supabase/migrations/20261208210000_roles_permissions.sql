-- Roles y permisos configurables.
--
-- Antes había dos roles fijos en un enum (admin, patient) y las políticas preguntaban
-- "¿es admin?". Ahora:
--   * permissions       catálogo fijo de permisos; lo define el código (esta migración).
--   * roles             los roles del consultorio; el admin crea los suyos desde la app.
--   * role_permissions  qué permisos incluye cada rol.
--   * user_roles        qué roles tiene cada usuario (ya existía; ahora apunta a roles).
-- Las políticas RLS preguntan por permisos con has_permission(), nunca por roles.
--
-- Reglas:
--   * El rol 'admin' (dueño del consultorio) tiene siempre todos los permisos, incluidos
--     los que se agreguen en el futuro, sin necesidad de asignárselos.
--   * Solo el rol 'admin' gestiona roles y asignaciones. No es un permiso asignable:
--     si lo fuera, quien lo tuviera podría darse más permisos o el rol admin.
--   * Un permiso "x.manage" incluye "x.view".
--   * Lo que cada paciente ve de sí mismo no depende de roles: lo dan las políticas
--     "dueño" (auth.uid() = user_id), que no cambian.

-- ---------------------------------------------------------------------------
-- 1. Catálogo de permisos
-- ---------------------------------------------------------------------------
CREATE TABLE public.permissions (
  key text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  sort_order integer NOT NULL
);

INSERT INTO public.permissions (key, name, description, sort_order) VALUES
  ('patients.view',          'Ver pacientes',                 'Ver la lista de pacientes y sus perfiles.', 10),
  ('patients.manage',        'Gestionar pacientes',           'Editar datos de pacientes, fechas del programa, próxima consulta y activar o desactivar cuentas.', 11),
  ('measurements.view',      'Ver mediciones',                'Ver las medidas antropométricas de todos los pacientes.', 20),
  ('measurements.manage',    'Gestionar mediciones',          'Registrar y editar mediciones de cualquier paciente y las imágenes de referencia.', 21),
  ('documents.view',         'Ver documentos',                'Ver los documentos que suben los pacientes.', 30),
  ('documents.manage',       'Gestionar documentos',          'Subir, editar y borrar documentos de pacientes y escribir el comentario del nutricionista.', 31),
  ('photos.view',            'Ver fotos de progreso',         'Ver las fotos de progreso de los pacientes.', 40),
  ('photos.manage',          'Gestionar fotos de progreso',   'Editar y borrar fotos, escribir el comentario del nutricionista y cambiar la guía de referencia.', 41),
  ('nutrition_plans.view',   'Ver planes nutricionales',      'Ver el plan nutricional de cada paciente.', 50),
  ('nutrition_plans.manage', 'Gestionar planes nutricionales','Subir, reemplazar y borrar planes nutricionales.', 51),
  ('training.view',          'Ver entrenamiento',             'Ver rutinas, cargas y reportes de entrenamiento de los pacientes.', 60),
  ('training.manage',        'Gestionar entrenamiento',       'Crear y editar rutinas, ejercicios y series de cualquier paciente.', 61),
  ('surveys.view',           'Ver encuestas',                 'Ver las encuestas mensuales que responden los pacientes.', 70),
  ('library.manage',         'Gestionar la biblioteca',       'Agregar, editar y borrar recursos, materiales y videos del programa.', 80),
  ('site.manage',            'Editar contenido del sitio',    'Editar el perfil público del nutricionista y los nombres de los módulos.', 90);

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.permissions TO authenticated;
CREATE POLICY "Authenticated users can read permissions"
  ON public.permissions FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- 2. Roles
-- ---------------------------------------------------------------------------
CREATE TABLE public.roles (
  key text PRIMARY KEY CHECK (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
  description text,
  -- Los roles de sistema (admin, patient) no se pueden editar ni borrar.
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.roles (key, name, description, is_system) VALUES
  ('admin',   'Administrador', 'Dueño del consultorio. Tiene todos los permisos y gestiona los roles.', true),
  ('patient', 'Paciente',      'Accede solo a su propia información.', true);

CREATE TRIGGER update_roles_updated_at
  BEFORE UPDATE ON public.roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.role_permissions (
  role text NOT NULL REFERENCES public.roles(key) ON UPDATE CASCADE ON DELETE CASCADE,
  permission text NOT NULL REFERENCES public.permissions(key) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (role, permission)
);

-- ---------------------------------------------------------------------------
-- 3. user_roles pasa del enum a una referencia a roles
-- ---------------------------------------------------------------------------
-- Primero se quitan las políticas que dependen de has_role(uuid, app_role); se vuelven a
-- crear más abajo con has_permission(). Se borran todas antes de tocar la función.
DROP POLICY IF EXISTS "anthropometric_measurements_delete" ON public.anthropometric_measurements;
DROP POLICY IF EXISTS "anthropometric_measurements_insert" ON public.anthropometric_measurements;
DROP POLICY IF EXISTS "anthropometric_measurements_select" ON public.anthropometric_measurements;
DROP POLICY IF EXISTS "anthropometric_measurements_update" ON public.anthropometric_measurements;
DROP POLICY IF EXISTS "documents_delete" ON public.documents;
DROP POLICY IF EXISTS "documents_insert" ON public.documents;
DROP POLICY IF EXISTS "documents_select" ON public.documents;
DROP POLICY IF EXISTS "documents_update" ON public.documents;
DROP POLICY IF EXISTS "Admins can delete material categories" ON public.material_categories;
DROP POLICY IF EXISTS "Admins can insert material categories" ON public.material_categories;
DROP POLICY IF EXISTS "Admins can update material categories" ON public.material_categories;
DROP POLICY IF EXISTS "admins can delete measurement references" ON public.measurement_references;
DROP POLICY IF EXISTS "admins can insert measurement references" ON public.measurement_references;
DROP POLICY IF EXISTS "admins can update measurement references" ON public.measurement_references;
DROP POLICY IF EXISTS "Admins can delete module labels" ON public.module_labels;
DROP POLICY IF EXISTS "Admins can insert module labels" ON public.module_labels;
DROP POLICY IF EXISTS "Admins can update module labels" ON public.module_labels;
DROP POLICY IF EXISTS "Admins view all surveys" ON public.monthly_surveys;
DROP POLICY IF EXISTS "nutri_photos_delete_admin" ON public.nutri_photos;
DROP POLICY IF EXISTS "nutri_photos_insert_admin" ON public.nutri_photos;
DROP POLICY IF EXISTS "nutri_photos_update_admin" ON public.nutri_photos;
DROP POLICY IF EXISTS "nutri_profile_delete_admin" ON public.nutri_profile;
DROP POLICY IF EXISTS "nutri_profile_insert_admin" ON public.nutri_profile;
DROP POLICY IF EXISTS "nutri_profile_update_admin" ON public.nutri_profile;
DROP POLICY IF EXISTS "Admin can delete plans" ON public.nutrition_plans;
DROP POLICY IF EXISTS "Admin can insert plans" ON public.nutrition_plans;
DROP POLICY IF EXISTS "Admin can update plans" ON public.nutrition_plans;
DROP POLICY IF EXISTS "Patient or admin can view plans" ON public.nutrition_plans;
DROP POLICY IF EXISTS "Admins can delete photo reference" ON public.photo_reference;
DROP POLICY IF EXISTS "Admins can insert photo reference" ON public.photo_reference;
DROP POLICY IF EXISTS "Admins can update photo reference" ON public.photo_reference;
DROP POLICY IF EXISTS "Patients delete own sessions" ON public.photo_sessions;
DROP POLICY IF EXISTS "Patients view own sessions" ON public.photo_sessions;
DROP POLICY IF EXISTS "Update own sessions or admin" ON public.photo_sessions;
DROP POLICY IF EXISTS "Delete own photos or admin" ON public.photos;
DROP POLICY IF EXISTS "Update own photos or admin" ON public.photos;
DROP POLICY IF EXISTS "View own photos or admin" ON public.photos;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admin can delete program resources" ON public.program_resources;
DROP POLICY IF EXISTS "Admin can insert program resources" ON public.program_resources;
DROP POLICY IF EXISTS "Admin can update program resources" ON public.program_resources;
DROP POLICY IF EXISTS "Admin can delete social categories" ON public.social_video_categories;
DROP POLICY IF EXISTS "Admin can insert social categories" ON public.social_video_categories;
DROP POLICY IF EXISTS "Admin can update social categories" ON public.social_video_categories;
DROP POLICY IF EXISTS "Admin can delete social videos" ON public.social_videos;
DROP POLICY IF EXISTS "Admin can insert social videos" ON public.social_videos;
DROP POLICY IF EXISTS "Admin can update social videos" ON public.social_videos;
DROP POLICY IF EXISTS "Admin can delete nutrition plan file" ON storage.objects;
DROP POLICY IF EXISTS "Admin can delete program-resources" ON storage.objects;
DROP POLICY IF EXISTS "Admin can update nutrition plan file" ON storage.objects;
DROP POLICY IF EXISTS "Admin can update program-resources" ON storage.objects;
DROP POLICY IF EXISTS "Admin can upload nutrition plan file" ON storage.objects;
DROP POLICY IF EXISTS "Admin can upload program-resources" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all avatars" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete photo-reference" ON storage.objects;
DROP POLICY IF EXISTS "Admins update photo-reference" ON storage.objects;
DROP POLICY IF EXISTS "Admins upload photo-reference" ON storage.objects;
DROP POLICY IF EXISTS "Nutrition plan file readable by owner or admin" ON storage.objects;
DROP POLICY IF EXISTS "Patient photos delete own or admin" ON storage.objects;
DROP POLICY IF EXISTS "Patient photos update own or admin" ON storage.objects;
DROP POLICY IF EXISTS "Patient photos view own or admin" ON storage.objects;
DROP POLICY IF EXISTS "admins can delete measurement reference files" ON storage.objects;
DROP POLICY IF EXISTS "admins can update measurement reference files" ON storage.objects;
DROP POLICY IF EXISTS "admins can upload measurement reference files" ON storage.objects;
DROP POLICY IF EXISTS "nutri_profile_files_delete" ON storage.objects;
DROP POLICY IF EXISTS "nutri_profile_files_insert" ON storage.objects;
DROP POLICY IF EXISTS "nutri_profile_files_update" ON storage.objects;
DROP POLICY IF EXISTS "patient_docs_delete" ON storage.objects;
DROP POLICY IF EXISTS "patient_docs_insert" ON storage.objects;
DROP POLICY IF EXISTS "patient_docs_select" ON storage.objects;
DROP POLICY IF EXISTS "patient_docs_update" ON storage.objects;
DROP POLICY IF EXISTS "days admin write" ON public.training_days;
DROP POLICY IF EXISTS "days select" ON public.training_days;
DROP POLICY IF EXISTS "ex admin write" ON public.training_exercises;
DROP POLICY IF EXISTS "ex select" ON public.training_exercises;
DROP POLICY IF EXISTS "plans admin delete" ON public.training_plans;
DROP POLICY IF EXISTS "plans admin insert" ON public.training_plans;
DROP POLICY IF EXISTS "plans admin update" ON public.training_plans;
DROP POLICY IF EXISTS "plans owner or admin select" ON public.training_plans;
DROP POLICY IF EXISTS "Admin updates session history" ON public.training_session_history;
DROP POLICY IF EXISTS "Patients delete own session history" ON public.training_session_history;
DROP POLICY IF EXISTS "Patients insert own session history" ON public.training_session_history;
DROP POLICY IF EXISTS "Patients view own session history" ON public.training_session_history;
DROP POLICY IF EXISTS "sets admin delete" ON public.training_sets;
DROP POLICY IF EXISTS "sets insert own or admin" ON public.training_sets;
DROP POLICY IF EXISTS "sets select" ON public.training_sets;
DROP POLICY IF EXISTS "sets update" ON public.training_sets;
DROP POLICY IF EXISTS "Admins can delete user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can insert user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update user roles" ON public.user_roles;

DROP FUNCTION public.has_role(uuid, public.app_role);

ALTER TABLE public.user_roles ALTER COLUMN role TYPE text USING role::text;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_fkey FOREIGN KEY (role)
  REFERENCES public.roles(key) ON UPDATE CASCADE ON DELETE RESTRICT;

DROP TYPE public.app_role;

-- ---------------------------------------------------------------------------
-- 4. Funciones de autorización
-- ---------------------------------------------------------------------------
CREATE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

CREATE FUNCTION public.has_permission(_user_id uuid, _permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = 'admin'
  )
  OR EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role = ur.role
    WHERE ur.user_id = _user_id
      AND (
        rp.permission = _permission
        -- "x.manage" incluye "x.view"
        OR (_permission LIKE '%.view' AND rp.permission = left(_permission, -5) || '.manage')
      )
  );
$$;

-- Permisos efectivos del usuario actual (los usa el frontend para decidir qué mostrar).
CREATE FUNCTION public.my_permissions()
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.key FROM public.permissions p
  WHERE public.has_permission(auth.uid(), p.key)
  ORDER BY p.sort_order;
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_permission(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.my_permissions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_permission(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.my_permissions() TO authenticated, service_role;

-- Triggers que protegían campos "solo admin": ahora piden el permiso del módulo.
CREATE OR REPLACE FUNCTION public.protect_program_dates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.program_start_date IS DISTINCT FROM OLD.program_start_date
      OR NEW.program_end_date IS DISTINCT FROM OLD.program_end_date)
     AND NOT public.has_permission(auth.uid(), 'patients.manage') THEN
    RAISE EXCEPTION 'Solo un administrador puede modificar las fechas del programa';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_nutritionist_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.nutritionist_comment IS DISTINCT FROM OLD.nutritionist_comment
     AND NOT public.has_permission(auth.uid(), 'photos.manage') THEN
    RAISE EXCEPTION 'Only admin can modify nutritionist comment';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_document_nutritionist_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.nutritionist_comment IS DISTINCT FROM OLD.nutritionist_comment
     AND NOT public.has_permission(auth.uid(), 'documents.manage') THEN
    RAISE EXCEPTION 'Only admin can modify nutritionist comment';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_training_set_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_permission(auth.uid(), 'training.manage') THEN
    IF NEW.rir IS DISTINCT FROM OLD.rir
       OR NEW.set_number IS DISTINCT FROM OLD.set_number
       OR NEW.exercise_id IS DISTINCT FROM OLD.exercise_id THEN
      RAISE EXCEPTION 'Solo el administrador puede modificar RIR o la estructura de la serie';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_training_exercise_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_permission(auth.uid(), 'training.manage') THEN
    IF NEW.order_num IS DISTINCT FROM OLD.order_num
       OR NEW.muscle_group IS DISTINCT FROM OLD.muscle_group
       OR NEW.exercise_name IS DISTINCT FROM OLD.exercise_name
       OR NEW.comment IS DISTINCT FROM OLD.comment
       OR NEW.video_url IS DISTINCT FROM OLD.video_url
       OR NEW.programmed_sets IS DISTINCT FROM OLD.programmed_sets
       OR NEW.programmed_reps IS DISTINCT FROM OLD.programmed_reps
       OR NEW.warmup_sets IS DISTINCT FROM OLD.warmup_sets
       OR NEW.rest_seconds IS DISTINCT FROM OLD.rest_seconds
       OR NEW.day_id IS DISTINCT FROM OLD.day_id THEN
      RAISE EXCEPTION 'Solo el administrador puede modificar la estructura del ejercicio';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_library_resource()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications(user_id, type, title, body, link)
  SELECT p.id, 'library',
         'Nuevo recurso en la Biblioteca',
         COALESCE(NEW.title, 'Se agregó un nuevo recurso al programa.'),
         '/program'
  FROM public.profiles p
  WHERE COALESCE(p.is_active, true) = true
    AND public.has_role(p.id, 'patient');
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.protect_profile_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_permission(auth.uid(), 'patients.manage') THEN
    IF NEW.email IS DISTINCT FROM OLD.email
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.program_start_date IS DISTINCT FROM OLD.program_start_date
       OR NEW.program_end_date IS DISTINCT FROM OLD.program_end_date
       OR NEW.next_consultation_date IS DISTINCT FROM OLD.next_consultation_date THEN
      RAISE EXCEPTION 'Solo el administrador puede modificar campos administrativos del perfil';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 5. Políticas RLS reescritas con permisos
-- ---------------------------------------------------------------------------
CREATE POLICY "anthropometric_measurements_delete" ON public.anthropometric_measurements
FOR DELETE TO authenticated
USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "anthropometric_measurements_insert" ON public.anthropometric_measurements
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id OR public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "anthropometric_measurements_select" ON public.anthropometric_measurements
FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'measurements.view'));

CREATE POLICY "anthropometric_measurements_update" ON public.anthropometric_measurements
FOR UPDATE TO authenticated
USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'measurements.manage'))
WITH CHECK (auth.uid() = user_id OR public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "documents_delete" ON public.documents
FOR DELETE TO authenticated
USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'documents.manage'));

CREATE POLICY "documents_insert" ON public.documents
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id OR public.has_permission(auth.uid(), 'documents.manage'));

CREATE POLICY "documents_select" ON public.documents
FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'documents.view'));

CREATE POLICY "documents_update" ON public.documents
FOR UPDATE TO authenticated
USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'documents.manage'))
WITH CHECK (auth.uid() = user_id OR public.has_permission(auth.uid(), 'documents.manage'));

CREATE POLICY "Admins can delete material categories"
  ON public.material_categories FOR DELETE
  TO authenticated USING (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admins can insert material categories"
  ON public.material_categories FOR INSERT
  TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admins can update material categories"
  ON public.material_categories FOR UPDATE
  TO authenticated USING (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "admins can delete measurement references"
  ON public.measurement_references FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "admins can insert measurement references"
  ON public.measurement_references FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "admins can update measurement references"
  ON public.measurement_references FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'measurements.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "Admins can delete module labels"
  ON public.module_labels FOR DELETE
  TO authenticated
  USING (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "Admins can insert module labels"
  ON public.module_labels FOR INSERT
  TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "Admins can update module labels"
  ON public.module_labels FOR UPDATE
  TO authenticated
  USING (public.has_permission(auth.uid(), 'site.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "Admins view all surveys"
  ON public.monthly_surveys
  FOR SELECT
  TO authenticated
  USING (public.has_permission(auth.uid(), 'surveys.view'));

CREATE POLICY "nutri_photos_delete_admin" ON public.nutri_photos
  FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "nutri_photos_insert_admin" ON public.nutri_photos
  FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "nutri_photos_update_admin" ON public.nutri_photos
  FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'site.manage')) WITH CHECK (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "nutri_profile_delete_admin" ON public.nutri_profile
  FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "nutri_profile_insert_admin" ON public.nutri_profile
  FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "nutri_profile_update_admin" ON public.nutri_profile
  FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), 'site.manage')) WITH CHECK (public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "Admin can delete plans"
  ON public.nutrition_plans FOR DELETE
  TO authenticated
  USING (public.has_permission(auth.uid(), 'nutrition_plans.manage'));

CREATE POLICY "Admin can insert plans"
  ON public.nutrition_plans FOR INSERT
  TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'nutrition_plans.manage'));

CREATE POLICY "Admin can update plans"
  ON public.nutrition_plans FOR UPDATE
  TO authenticated
  USING (public.has_permission(auth.uid(), 'nutrition_plans.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'nutrition_plans.manage'));

CREATE POLICY "Patient or admin can view plans"
  ON public.nutrition_plans FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'nutrition_plans.view'));

CREATE POLICY "Admins can delete photo reference"
  ON public.photo_reference FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Admins can insert photo reference"
  ON public.photo_reference FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Admins can update photo reference"
  ON public.photo_reference FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'photos.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Patients delete own sessions" ON public.photo_sessions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Patients view own sessions" ON public.photo_sessions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.view'));

CREATE POLICY "Update own sessions or admin" ON public.photo_sessions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.manage'))
  WITH CHECK (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Delete own photos or admin" ON public.photos
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Update own photos or admin" ON public.photos
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.manage'))
  WITH CHECK (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "View own photos or admin" ON public.photos
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'photos.view'));

CREATE POLICY "Admins can insert profiles"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (public.has_permission(auth.uid(), 'patients.manage'));

CREATE POLICY "Admins can update all profiles"
ON public.profiles FOR UPDATE
TO authenticated
USING (public.has_permission(auth.uid(), 'patients.manage'))
WITH CHECK (public.has_permission(auth.uid(), 'patients.manage'));

CREATE POLICY "Admins can update any profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.has_permission(auth.uid(), 'patients.manage'))
WITH CHECK (public.has_permission(auth.uid(), 'patients.manage'));

CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.has_permission(auth.uid(), 'patients.view'));

CREATE POLICY "Admin can delete program resources"
  ON public.program_resources FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can insert program resources"
  ON public.program_resources FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can update program resources"
  ON public.program_resources FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'library.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can delete social categories"
  ON public.social_video_categories FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can insert social categories"
  ON public.social_video_categories FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can update social categories"
  ON public.social_video_categories FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'library.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can delete social videos"
  ON public.social_videos FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can insert social videos"
  ON public.social_videos FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can update social videos"
  ON public.social_videos FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'library.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can delete nutrition plan file"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'nutrition-plans' AND public.has_permission(auth.uid(), 'nutrition_plans.manage'));

CREATE POLICY "Admin can delete program-resources"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'program-resources' AND public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can update nutrition plan file"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'nutrition-plans' AND public.has_permission(auth.uid(), 'nutrition_plans.manage'))
  WITH CHECK (bucket_id = 'nutrition-plans' AND public.has_permission(auth.uid(), 'nutrition_plans.manage'));

CREATE POLICY "Admin can update program-resources"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'program-resources' AND public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admin can upload nutrition plan file"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'nutrition-plans'
    AND public.has_permission(auth.uid(), 'nutrition_plans.manage')
  );

CREATE POLICY "Admin can upload program-resources"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'program-resources' AND public.has_permission(auth.uid(), 'library.manage'));

CREATE POLICY "Admins can view all avatars" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND public.has_permission(auth.uid(), 'patients.view'));

CREATE POLICY "Admins delete photo-reference"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'photo-reference' AND public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Admins update photo-reference"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'photo-reference' AND public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Admins upload photo-reference"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'photo-reference' AND public.has_permission(auth.uid(), 'photos.manage'));

CREATE POLICY "Nutrition plan file readable by owner or admin"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'nutrition-plans'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_permission(auth.uid(), 'nutrition_plans.view')
    )
  );

CREATE POLICY "Patient photos delete own or admin"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'patient-photos' AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR public.has_permission(auth.uid(), 'photos.manage')
  )
);

CREATE POLICY "Patient photos update own or admin"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'patient-photos' AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR public.has_permission(auth.uid(), 'photos.manage')
  )
);

CREATE POLICY "Patient photos view own or admin"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'patient-photos' AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR public.has_permission(auth.uid(), 'photos.view')
  )
);

CREATE POLICY "admins can delete measurement reference files"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'measurement-references' AND public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "admins can update measurement reference files"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'measurement-references' AND public.has_permission(auth.uid(), 'measurements.manage'))
  WITH CHECK (bucket_id = 'measurement-references' AND public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "admins can upload measurement reference files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'measurement-references' AND public.has_permission(auth.uid(), 'measurements.manage'));

CREATE POLICY "nutri_profile_files_delete" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'nutri-profile' AND public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "nutri_profile_files_insert" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'nutri-profile' AND public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "nutri_profile_files_update" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'nutri-profile' AND public.has_permission(auth.uid(), 'site.manage'));

CREATE POLICY "patient_docs_delete" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'patient-documents' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_permission(auth.uid(), 'documents.manage')
  )
);

CREATE POLICY "patient_docs_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'patient-documents' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_permission(auth.uid(), 'documents.manage')
  )
);

CREATE POLICY "patient_docs_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'patient-documents' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_permission(auth.uid(), 'documents.view')
  )
);

CREATE POLICY "patient_docs_update" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'patient-documents' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_permission(auth.uid(), 'documents.manage')
  )
);

CREATE POLICY "days admin write" ON public.training_days FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'training.manage')) WITH CHECK (public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "days select" ON public.training_days FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.training_plans p WHERE p.id = plan_id AND (p.user_id = auth.uid() OR public.has_permission(auth.uid(), 'training.view'))));

CREATE POLICY "ex admin write" ON public.training_exercises FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'training.manage')) WITH CHECK (public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "ex select" ON public.training_exercises FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.training_days d
    JOIN public.training_plans p ON p.id = d.plan_id
    WHERE d.id = day_id AND (p.user_id = auth.uid() OR public.has_permission(auth.uid(), 'training.view'))
  ));

CREATE POLICY "plans admin delete" ON public.training_plans FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "plans admin insert" ON public.training_plans FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "plans admin update" ON public.training_plans FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'training.manage')) WITH CHECK (public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "plans owner or admin select" ON public.training_plans FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'training.view'));

CREATE POLICY "Admin updates session history"
  ON public.training_session_history FOR UPDATE
  USING (public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "Patients delete own session history"
  ON public.training_session_history FOR DELETE
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "Patients insert own session history"
  ON public.training_session_history FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "Patients view own session history"
  ON public.training_session_history FOR SELECT
  USING (auth.uid() = user_id OR public.has_permission(auth.uid(), 'training.view'));

CREATE POLICY "sets admin delete" ON public.training_sets FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'training.manage'));

CREATE POLICY "sets insert own or admin" ON public.training_sets
  FOR INSERT
  WITH CHECK (
    public.has_permission(auth.uid(), 'training.manage')
    OR EXISTS (
      SELECT 1
      FROM public.training_exercises e
      JOIN public.training_days d ON d.id = e.day_id
      JOIN public.training_plans p ON p.id = d.plan_id
      WHERE e.id = training_sets.exercise_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "sets select" ON public.training_sets FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.training_exercises e
    JOIN public.training_days d ON d.id = e.day_id
    JOIN public.training_plans p ON p.id = d.plan_id
    WHERE e.id = exercise_id AND (p.user_id = auth.uid() OR public.has_permission(auth.uid(), 'training.view'))
  ));

CREATE POLICY "sets update" ON public.training_sets FOR UPDATE TO authenticated
  USING (
    public.has_permission(auth.uid(), 'training.manage') OR EXISTS (
      SELECT 1 FROM public.training_exercises e
      JOIN public.training_days d ON d.id = e.day_id
      JOIN public.training_plans p ON p.id = d.plan_id
      WHERE e.id = exercise_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.has_permission(auth.uid(), 'training.manage') OR EXISTS (
      SELECT 1 FROM public.training_exercises e
      JOIN public.training_days d ON d.id = e.day_id
      JOIN public.training_plans p ON p.id = d.plan_id
      WHERE e.id = exercise_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete user roles"
  ON public.user_roles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert user roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update user roles"
  ON public.user_roles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- El admin necesita ver todas las asignaciones para gestionarlas (antes solo veía las suyas).
CREATE POLICY "Admins can view all user roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- 6. RLS de roles y role_permissions: todos leen, solo el admin escribe
-- ---------------------------------------------------------------------------
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.roles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.role_permissions TO authenticated;
GRANT ALL ON public.permissions, public.roles, public.role_permissions TO service_role;

CREATE POLICY "Authenticated users can read roles"
  ON public.roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can create roles"
  ON public.roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND NOT is_system);
CREATE POLICY "Admins can update custom roles"
  ON public.roles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') AND NOT is_system)
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND NOT is_system);
CREATE POLICY "Admins can delete custom roles"
  ON public.roles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') AND NOT is_system);

CREATE POLICY "Authenticated users can read role permissions"
  ON public.role_permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can grant permissions to custom roles"
  ON public.role_permissions FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    AND NOT EXISTS (SELECT 1 FROM public.roles r WHERE r.key = role AND r.is_system)
  );
CREATE POLICY "Admins can revoke permissions from custom roles"
  ON public.role_permissions FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND NOT EXISTS (SELECT 1 FROM public.roles r WHERE r.key = role AND r.is_system)
  );

-- Un admin no puede quitarse a sí mismo el rol admin: evita dejar el consultorio sin
-- nadie que gestione roles. (Para cambiar de dueño, otro admin le quita el rol.)
CREATE FUNCTION public.protect_own_admin_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.role = 'admin' AND OLD.user_id = auth.uid()
     AND (TG_OP = 'DELETE' OR NEW.role IS DISTINCT FROM OLD.role OR NEW.user_id IS DISTINCT FROM OLD.user_id) THEN
    RAISE EXCEPTION 'No puedes quitarte tu propio rol de administrador';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
REVOKE ALL ON FUNCTION public.protect_own_admin_role() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER protect_own_admin_role_trg
  BEFORE UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.protect_own_admin_role();
