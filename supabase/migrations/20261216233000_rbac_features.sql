-- RBAC por funcionalidad: permiso = funcionalidad × acción (ver, editar, eliminar).
--
-- Antes "x.manage" mezclaba crear, editar y borrar. Ahora:
--   * features     catálogo de funcionalidades de la app; lo define el código (migraciones).
--   * permissions  una fila por cada acción que existe en una funcionalidad.
-- Reglas:
--   * "x.edit" incluye crear y subir. "x.delete" es independiente de "x.edit".
--   * Cualquiera de las dos incluye "x.view".
--   * Sin permiso "view" en el catálogo (library, site): lo ve todo usuario con sesión.
--   * Quien tenía "x.manage" conserva lo mismo: "x.edit" + "x.delete".
--   * Cada paciente sigue controlando sus propios datos (políticas de dueño).

-- ---------------------------------------------------------------------------
-- 1. Funcionalidades
-- ---------------------------------------------------------------------------
CREATE TABLE public.features (
  key text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  sort_order integer NOT NULL
);

INSERT INTO public.features (key, name, description, sort_order) VALUES
  ('patients',        'Pacientes',             'Lista de pacientes, sus perfiles, fechas del programa y acceso a la app.', 10),
  ('measurements',    'Mediciones',            'Medidas antropométricas e imágenes de referencia.', 20),
  ('documents',       'Documentos',            'Exámenes y fichas de los pacientes.', 30),
  ('photos',          'Fotos de progreso',     'Carpetas de fotos de los pacientes y guía de referencia.', 40),
  ('nutrition_plans', 'Plan nutricional',      'Plan nutricional en PDF de cada paciente.', 50),
  ('training',        'Entrenamiento',         'Rutinas, ejercicios, series y reportes de sesiones.', 60),
  ('surveys',         'Encuestas mensuales',   'Encuestas que responden los pacientes.', 70),
  ('library',         'Biblioteca',            'Recursos, materiales y videos del programa.', 80),
  ('site',            'Contenido del sitio',   'Perfil del nutricionista y nombres de los módulos.', 90);

ALTER TABLE public.features ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.features TO authenticated;
GRANT ALL ON public.features TO service_role;
CREATE POLICY "Authenticated users can read features"
  ON public.features FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- 2. Permisos = funcionalidad × acción
-- ---------------------------------------------------------------------------
ALTER TABLE public.permissions
  ADD COLUMN feature text REFERENCES public.features(key) ON UPDATE CASCADE,
  ADD COLUMN action text CHECK (action IN ('view', 'edit', 'delete'));

UPDATE public.permissions
SET feature = split_part(key, '.', 1), action = 'view'
WHERE key LIKE '%.view';

INSERT INTO public.permissions (key, feature, action, name, description, sort_order) VALUES
  ('patients.edit',          'patients',        'edit',   'Editar pacientes',            'Editar datos, fechas del programa y próxima consulta, y activar o desactivar cuentas.', 11),
  ('measurements.edit',      'measurements',    'edit',   'Editar mediciones',           'Registrar y editar mediciones de cualquier paciente y las imágenes de referencia.', 21),
  ('measurements.delete',    'measurements',    'delete', 'Eliminar mediciones',         'Borrar mediciones de cualquier paciente e imágenes de referencia.', 22),
  ('documents.edit',         'documents',       'edit',   'Editar documentos',           'Subir documentos de pacientes, cambiar su fecha y escribir el comentario del nutricionista.', 31),
  ('documents.delete',       'documents',       'delete', 'Eliminar documentos',         'Borrar documentos de cualquier paciente.', 32),
  ('photos.edit',            'photos',          'edit',   'Editar fotos de progreso',    'Escribir el comentario del nutricionista, cambiar fechas y la guía de referencia.', 41),
  ('photos.delete',          'photos',          'delete', 'Eliminar fotos de progreso',  'Borrar carpetas de fotos de cualquier paciente y la guía de referencia.', 42),
  ('nutrition_plans.edit',   'nutrition_plans', 'edit',   'Editar planes nutricionales', 'Subir y reemplazar el plan nutricional de cualquier paciente.', 51),
  ('nutrition_plans.delete', 'nutrition_plans', 'delete', 'Eliminar planes nutricionales', 'Borrar el plan nutricional de cualquier paciente.', 52),
  ('training.edit',          'training',        'edit',   'Editar entrenamiento',        'Crear y editar rutinas, ejercicios y series de cualquier paciente.', 61),
  ('training.delete',        'training',        'delete', 'Eliminar entrenamiento',      'Borrar días, ejercicios y sesiones del historial de cualquier paciente.', 62),
  ('library.edit',           'library',         'edit',   'Editar la biblioteca',        'Agregar y editar recursos, materiales, videos y sus categorías.', 81),
  ('library.delete',         'library',         'delete', 'Eliminar de la biblioteca',   'Borrar recursos, materiales, videos y sus categorías.', 82),
  ('site.edit',              'site',            'edit',   'Editar contenido del sitio',  'Editar el perfil del nutricionista, sus fotos y los nombres de los módulos.', 91),
  ('site.delete',            'site',            'delete', 'Eliminar contenido del sitio', 'Borrar fotos de la galería del nutricionista.', 92);

-- Los roles existentes conservan lo que podían hacer.
INSERT INTO public.role_permissions (role, permission)
SELECT rp.role, p.key
FROM public.role_permissions rp
JOIN public.permissions p
  ON p.feature = split_part(rp.permission, '.', 1) AND p.action IN ('edit', 'delete')
WHERE rp.permission LIKE '%.manage'
ON CONFLICT DO NOTHING;

-- role_permissions se limpia en cascada.
DELETE FROM public.permissions WHERE key LIKE '%.manage';

ALTER TABLE public.permissions
  ALTER COLUMN feature SET NOT NULL,
  ALTER COLUMN action SET NOT NULL,
  ADD CONSTRAINT permissions_feature_action_key UNIQUE (feature, action),
  ADD CONSTRAINT permissions_key_format CHECK (key = feature || '.' || action);

-- ---------------------------------------------------------------------------
-- 3. Funciones
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission text)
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
        -- "x.edit" y "x.delete" incluyen "x.view"
        OR (
          _permission LIKE '%.view'
          AND rp.permission IN (
            left(_permission, -5) || '.edit',
            left(_permission, -5) || '.delete'
          )
        )
      )
  );
$$;

-- Campos que solo toca el personal: ahora piden "editar" en la funcionalidad.
CREATE OR REPLACE FUNCTION public.protect_program_dates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.program_start_date IS DISTINCT FROM OLD.program_start_date
      OR NEW.program_end_date IS DISTINCT FROM OLD.program_end_date)
     AND NOT public.has_permission(auth.uid(), 'patients.edit') THEN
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
     AND NOT public.has_permission(auth.uid(), 'photos.edit') THEN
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
     AND NOT public.has_permission(auth.uid(), 'documents.edit') THEN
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
  IF NOT public.has_permission(auth.uid(), 'training.edit') THEN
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
  IF NOT public.has_permission(auth.uid(), 'training.edit') THEN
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

CREATE OR REPLACE FUNCTION public.protect_profile_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_permission(auth.uid(), 'patients.edit') THEN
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
-- 4. Políticas de tablas: crear y modificar piden "edit"; borrar pide "delete"
-- ---------------------------------------------------------------------------

-- anthropometric_measurements
ALTER POLICY "anthropometric_measurements_delete" ON public.anthropometric_measurements
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'measurements.delete'));
ALTER POLICY "anthropometric_measurements_insert" ON public.anthropometric_measurements
  WITH CHECK ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'measurements.edit'));
ALTER POLICY "anthropometric_measurements_update" ON public.anthropometric_measurements
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'measurements.edit'))
  WITH CHECK ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'measurements.edit'));

-- documents
ALTER POLICY "documents_delete" ON public.documents
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'documents.delete'));
ALTER POLICY "documents_insert" ON public.documents
  WITH CHECK ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'documents.edit'));
ALTER POLICY "documents_update" ON public.documents
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'documents.edit'))
  WITH CHECK ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'documents.edit'));

-- material_categories
ALTER POLICY "Admins can delete material categories" ON public.material_categories
  USING (public.has_permission(auth.uid(), 'library.delete'));
ALTER POLICY "Admins can insert material categories" ON public.material_categories
  WITH CHECK (public.has_permission(auth.uid(), 'library.edit'));
ALTER POLICY "Admins can update material categories" ON public.material_categories
  USING (public.has_permission(auth.uid(), 'library.edit'));

-- measurement_references
ALTER POLICY "admins can delete measurement references" ON public.measurement_references
  USING (public.has_permission(auth.uid(), 'measurements.delete'));
ALTER POLICY "admins can insert measurement references" ON public.measurement_references
  WITH CHECK (public.has_permission(auth.uid(), 'measurements.edit'));
ALTER POLICY "admins can update measurement references" ON public.measurement_references
  USING (public.has_permission(auth.uid(), 'measurements.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'measurements.edit'));

-- module_labels
ALTER POLICY "Admins can delete module labels" ON public.module_labels
  USING (public.has_permission(auth.uid(), 'site.delete'));
ALTER POLICY "Admins can insert module labels" ON public.module_labels
  WITH CHECK (public.has_permission(auth.uid(), 'site.edit'));
ALTER POLICY "Admins can update module labels" ON public.module_labels
  USING (public.has_permission(auth.uid(), 'site.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'site.edit'));

-- nutri_photos
ALTER POLICY "nutri_photos_delete_admin" ON public.nutri_photos
  USING (public.has_permission(auth.uid(), 'site.delete'));
ALTER POLICY "nutri_photos_insert_admin" ON public.nutri_photos
  WITH CHECK (public.has_permission(auth.uid(), 'site.edit'));
ALTER POLICY "nutri_photos_update_admin" ON public.nutri_photos
  USING (public.has_permission(auth.uid(), 'site.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'site.edit'));

-- nutri_profile
ALTER POLICY "nutri_profile_delete_admin" ON public.nutri_profile
  USING (public.has_permission(auth.uid(), 'site.delete'));
ALTER POLICY "nutri_profile_insert_admin" ON public.nutri_profile
  WITH CHECK (public.has_permission(auth.uid(), 'site.edit'));
ALTER POLICY "nutri_profile_update_admin" ON public.nutri_profile
  USING (public.has_permission(auth.uid(), 'site.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'site.edit'));

-- nutrition_plans
ALTER POLICY "Admin can delete plans" ON public.nutrition_plans
  USING (public.has_permission(auth.uid(), 'nutrition_plans.delete'));
ALTER POLICY "Admin can insert plans" ON public.nutrition_plans
  WITH CHECK (public.has_permission(auth.uid(), 'nutrition_plans.edit'));
ALTER POLICY "Admin can update plans" ON public.nutrition_plans
  USING (public.has_permission(auth.uid(), 'nutrition_plans.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'nutrition_plans.edit'));

-- photo_reference
ALTER POLICY "Admins can delete photo reference" ON public.photo_reference
  USING (public.has_permission(auth.uid(), 'photos.delete'));
ALTER POLICY "Admins can insert photo reference" ON public.photo_reference
  WITH CHECK (public.has_permission(auth.uid(), 'photos.edit'));
ALTER POLICY "Admins can update photo reference" ON public.photo_reference
  USING (public.has_permission(auth.uid(), 'photos.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'photos.edit'));

-- photo_sessions
ALTER POLICY "Patients delete own sessions" ON public.photo_sessions
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'photos.delete'));
ALTER POLICY "Update own sessions or admin" ON public.photo_sessions
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'photos.edit'))
  WITH CHECK ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'photos.edit'));

-- photos
ALTER POLICY "Delete own photos or admin" ON public.photos
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'photos.delete'));
ALTER POLICY "Update own photos or admin" ON public.photos
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'photos.edit'))
  WITH CHECK ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'photos.edit'));

-- profiles
ALTER POLICY "Admins can insert profiles" ON public.profiles
  WITH CHECK (public.has_permission(auth.uid(), 'patients.edit'));
ALTER POLICY "Admins can update all profiles" ON public.profiles
  USING (public.has_permission(auth.uid(), 'patients.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'patients.edit'));
ALTER POLICY "Admins can update any profile" ON public.profiles
  USING (public.has_permission(auth.uid(), 'patients.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'patients.edit'));

-- program_resources
ALTER POLICY "Admin can delete program resources" ON public.program_resources
  USING (public.has_permission(auth.uid(), 'library.delete'));
ALTER POLICY "Admin can insert program resources" ON public.program_resources
  WITH CHECK (public.has_permission(auth.uid(), 'library.edit'));
ALTER POLICY "Admin can update program resources" ON public.program_resources
  USING (public.has_permission(auth.uid(), 'library.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'library.edit'));

-- social_video_categories
ALTER POLICY "Admin can delete social categories" ON public.social_video_categories
  USING (public.has_permission(auth.uid(), 'library.delete'));
ALTER POLICY "Admin can insert social categories" ON public.social_video_categories
  WITH CHECK (public.has_permission(auth.uid(), 'library.edit'));
ALTER POLICY "Admin can update social categories" ON public.social_video_categories
  USING (public.has_permission(auth.uid(), 'library.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'library.edit'));

-- social_videos
ALTER POLICY "Admin can delete social videos" ON public.social_videos
  USING (public.has_permission(auth.uid(), 'library.delete'));
ALTER POLICY "Admin can insert social videos" ON public.social_videos
  WITH CHECK (public.has_permission(auth.uid(), 'library.edit'));
ALTER POLICY "Admin can update social videos" ON public.social_videos
  USING (public.has_permission(auth.uid(), 'library.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'library.edit'));

-- training_days
DROP POLICY "days admin write" ON public.training_days;
CREATE POLICY "days staff insert" ON public.training_days FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit'));
CREATE POLICY "days staff update" ON public.training_days FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'training.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit'));
CREATE POLICY "days staff delete" ON public.training_days FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'training.delete'));

-- training_exercises
DROP POLICY "ex admin write" ON public.training_exercises;
CREATE POLICY "exercises staff insert" ON public.training_exercises FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit'));
CREATE POLICY "exercises staff update" ON public.training_exercises FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'training.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit'));
CREATE POLICY "exercises staff delete" ON public.training_exercises FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'training.delete'));

-- training_plans
ALTER POLICY "plans admin delete" ON public.training_plans
  USING (public.has_permission(auth.uid(), 'training.delete'));
ALTER POLICY "plans admin insert" ON public.training_plans
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit'));
ALTER POLICY "plans admin update" ON public.training_plans
  USING (public.has_permission(auth.uid(), 'training.edit'))
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit'));

-- training_session_history
ALTER POLICY "Patients delete own session history" ON public.training_session_history
  USING ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'training.delete'));
ALTER POLICY "Patients insert own session history" ON public.training_session_history
  WITH CHECK ((auth.uid() = user_id) OR public.has_permission(auth.uid(), 'training.edit'));
ALTER POLICY "Admin updates session history" ON public.training_session_history
  USING (public.has_permission(auth.uid(), 'training.edit'));

-- training_sets
ALTER POLICY "sets admin delete" ON public.training_sets
  USING (public.has_permission(auth.uid(), 'training.delete'));
ALTER POLICY "sets insert own or admin" ON public.training_sets
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit') OR (EXISTS ( SELECT 1 FROM ((public.training_exercises e JOIN public.training_days d ON ((d.id = e.day_id))) JOIN public.training_plans p ON ((p.id = d.plan_id))) WHERE ((e.id = training_sets.exercise_id) AND (p.user_id = auth.uid())))));
ALTER POLICY "sets update" ON public.training_sets
  USING (public.has_permission(auth.uid(), 'training.edit') OR (EXISTS ( SELECT 1 FROM ((public.training_exercises e JOIN public.training_days d ON ((d.id = e.day_id))) JOIN public.training_plans p ON ((p.id = d.plan_id))) WHERE ((e.id = training_sets.exercise_id) AND (p.user_id = auth.uid())))))
  WITH CHECK (public.has_permission(auth.uid(), 'training.edit') OR (EXISTS ( SELECT 1 FROM ((public.training_exercises e JOIN public.training_days d ON ((d.id = e.day_id))) JOIN public.training_plans p ON ((p.id = d.plan_id))) WHERE ((e.id = training_sets.exercise_id) AND (p.user_id = auth.uid())))));

-- ---------------------------------------------------------------------------
-- 5. Políticas de Storage
-- ---------------------------------------------------------------------------
-- Reemplazar un archivo borra el anterior, así que "edit" también puede borrar archivos,
-- pero solo los que ya no usa ninguna fila. Borrar uno en uso pide "delete".

DROP POLICY "Admin can delete nutrition plan file" ON storage.objects;
CREATE POLICY "Admin can delete nutrition plan file" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'nutrition-plans' AND (
      public.has_permission(auth.uid(), 'nutrition_plans.delete')
      OR (
        public.has_permission(auth.uid(), 'nutrition_plans.edit')
        AND NOT EXISTS (SELECT 1 FROM public.nutrition_plans f WHERE f.storage_path = objects.name)
      )
    )
  );

DROP POLICY "Admin can delete program-resources" ON storage.objects;
CREATE POLICY "Admin can delete program-resources" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'program-resources' AND (
      public.has_permission(auth.uid(), 'library.delete')
      OR (
        public.has_permission(auth.uid(), 'library.edit')
        AND NOT EXISTS (SELECT 1 FROM public.program_resources f WHERE f.storage_path = objects.name)
      )
    )
  );

DROP POLICY "Admins delete photo-reference" ON storage.objects;
CREATE POLICY "Admins delete photo-reference" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'photo-reference' AND (
      public.has_permission(auth.uid(), 'photos.delete')
      OR (
        public.has_permission(auth.uid(), 'photos.edit')
        AND NOT EXISTS (SELECT 1 FROM public.photo_reference f WHERE f.storage_path = objects.name)
      )
    )
  );

DROP POLICY "Patient photos delete own or admin" ON storage.objects;
CREATE POLICY "Patient photos delete own or admin" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'patient-photos' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_permission(auth.uid(), 'photos.delete')
      OR (
        public.has_permission(auth.uid(), 'photos.edit')
        AND NOT EXISTS (SELECT 1 FROM public.photos f WHERE f.storage_path = objects.name)
      )
    )
  );

DROP POLICY "admins can delete measurement reference files" ON storage.objects;
CREATE POLICY "admins can delete measurement reference files" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'measurement-references' AND (
      public.has_permission(auth.uid(), 'measurements.delete')
      OR (
        public.has_permission(auth.uid(), 'measurements.edit')
        AND NOT EXISTS (SELECT 1 FROM public.measurement_references f WHERE f.storage_path = objects.name)
      )
    )
  );

DROP POLICY "nutri_profile_files_delete" ON storage.objects;
CREATE POLICY "nutri_profile_files_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'nutri-profile' AND (
      public.has_permission(auth.uid(), 'site.delete')
      OR (
        public.has_permission(auth.uid(), 'site.edit')
        AND NOT EXISTS (SELECT 1 FROM public.nutri_photos f WHERE f.storage_path = objects.name)
        AND NOT EXISTS (SELECT 1 FROM public.nutri_profile f WHERE f.photo_path = objects.name)
      )
    )
  );

DROP POLICY "patient_docs_delete" ON storage.objects;
CREATE POLICY "patient_docs_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'patient-documents' AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_permission(auth.uid(), 'documents.delete')
      OR (
        public.has_permission(auth.uid(), 'documents.edit')
        AND NOT EXISTS (SELECT 1 FROM public.documents f WHERE f.storage_path = objects.name)
      )
    )
  );

DROP POLICY "Admin can upload nutrition plan file" ON storage.objects;
CREATE POLICY "Admin can upload nutrition plan file" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK ((bucket_id = 'nutrition-plans') AND public.has_permission(auth.uid(), 'nutrition_plans.edit'));

DROP POLICY "Admin can upload program-resources" ON storage.objects;
CREATE POLICY "Admin can upload program-resources" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK ((bucket_id = 'program-resources') AND public.has_permission(auth.uid(), 'library.edit'));

DROP POLICY "Admins upload photo-reference" ON storage.objects;
CREATE POLICY "Admins upload photo-reference" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK ((bucket_id = 'photo-reference') AND public.has_permission(auth.uid(), 'photos.edit'));

DROP POLICY "admins can upload measurement reference files" ON storage.objects;
CREATE POLICY "admins can upload measurement reference files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK ((bucket_id = 'measurement-references') AND public.has_permission(auth.uid(), 'measurements.edit'));

DROP POLICY "nutri_profile_files_insert" ON storage.objects;
CREATE POLICY "nutri_profile_files_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK ((bucket_id = 'nutri-profile') AND public.has_permission(auth.uid(), 'site.edit'));

DROP POLICY "patient_docs_insert" ON storage.objects;
CREATE POLICY "patient_docs_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK ((bucket_id = 'patient-documents') AND (((storage.foldername(name))[1] = (auth.uid())::text) OR public.has_permission(auth.uid(), 'documents.edit')));

DROP POLICY "Admin can update nutrition plan file" ON storage.objects;
CREATE POLICY "Admin can update nutrition plan file" ON storage.objects FOR UPDATE TO authenticated
  USING ((bucket_id = 'nutrition-plans') AND public.has_permission(auth.uid(), 'nutrition_plans.edit'))
  WITH CHECK ((bucket_id = 'nutrition-plans') AND public.has_permission(auth.uid(), 'nutrition_plans.edit'));

DROP POLICY "Admin can update program-resources" ON storage.objects;
CREATE POLICY "Admin can update program-resources" ON storage.objects FOR UPDATE TO authenticated
  USING ((bucket_id = 'program-resources') AND public.has_permission(auth.uid(), 'library.edit'));

DROP POLICY "Admins update photo-reference" ON storage.objects;
CREATE POLICY "Admins update photo-reference" ON storage.objects FOR UPDATE TO authenticated
  USING ((bucket_id = 'photo-reference') AND public.has_permission(auth.uid(), 'photos.edit'));

DROP POLICY "Patient photos update own or admin" ON storage.objects;
CREATE POLICY "Patient photos update own or admin" ON storage.objects FOR UPDATE TO authenticated
  USING ((bucket_id = 'patient-photos') AND (((auth.uid())::text = (storage.foldername(name))[1]) OR public.has_permission(auth.uid(), 'photos.edit')));

DROP POLICY "admins can update measurement reference files" ON storage.objects;
CREATE POLICY "admins can update measurement reference files" ON storage.objects FOR UPDATE TO authenticated
  USING ((bucket_id = 'measurement-references') AND public.has_permission(auth.uid(), 'measurements.edit'))
  WITH CHECK ((bucket_id = 'measurement-references') AND public.has_permission(auth.uid(), 'measurements.edit'));

DROP POLICY "nutri_profile_files_update" ON storage.objects;
CREATE POLICY "nutri_profile_files_update" ON storage.objects FOR UPDATE TO authenticated
  USING ((bucket_id = 'nutri-profile') AND public.has_permission(auth.uid(), 'site.edit'));

DROP POLICY "patient_docs_update" ON storage.objects;
CREATE POLICY "patient_docs_update" ON storage.objects FOR UPDATE TO authenticated
  USING ((bucket_id = 'patient-documents') AND (((storage.foldername(name))[1] = (auth.uid())::text) OR public.has_permission(auth.uid(), 'documents.edit')));
