-- Objetivos del paciente: patients.goal deja de ser texto libre y pasa a una referencia al
-- catálogo goals, con un historial de cambios.
--
--   goals                  catálogo fijo. Agregar un objetivo es una migración nueva.
--   patients.goal          el objetivo vigente (uno solo, o ninguno).
--   patient_goal_history   cada cambio de patients.goal, con fecha y quién lo hizo. Solo lo
--                          escribe el trigger: desde la app es de solo lectura.

-- ---------------------------------------------------------------------------
-- 1. Catálogo
-- ---------------------------------------------------------------------------
CREATE TABLE public.goals (
  key text PRIMARY KEY CHECK (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  name text NOT NULL,
  description text NOT NULL,
  sort_order integer NOT NULL
);

INSERT INTO public.goals (key, name, description, sort_order) VALUES
  ('muscle_gain', 'Ganancia de masa muscular',
   'Aumentar la masa muscular con superávit calórico controlado y entrenamiento de fuerza.', 10),
  ('body_recomposition', 'Recomposición corporal',
   'Ganar músculo y reducir grasa a la vez, con poco cambio en el peso total.', 20),
  ('fat_loss', 'Reducción de grasa corporal',
   'Bajar el porcentaje de grasa conservando la masa muscular.', 30),
  ('weight_loss', 'Pérdida de peso',
   'Reducir el peso corporal total con un déficit calórico sostenible.', 40),
  ('weight_gain', 'Ganancia de peso',
   'Subir el peso corporal total cuando está por debajo de lo saludable o de lo que pide el deporte.', 50),
  ('performance', 'Mejora del rendimiento',
   'Ajustar la alimentación al entrenamiento y la competencia para rendir más y recuperarse mejor.', 60),
  ('habits', 'Mejora de hábitos',
   'Ordenar horarios, porciones y elecciones de comida para una alimentación más saludable.', 70);

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.goals FROM anon, authenticated;
GRANT SELECT ON public.goals TO authenticated;
GRANT ALL ON public.goals TO service_role;
CREATE POLICY "Authenticated users can read goals"
  ON public.goals FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- 2. patients.goal apunta al catálogo
-- ---------------------------------------------------------------------------
-- Los textos libres no se traducen: todos los pacientes quedan sin objetivo (decisión del
-- 2026-12-20). Va antes del trigger del historial para no registrar este vaciado.
UPDATE public.patients SET goal = NULL WHERE goal IS NOT NULL;

ALTER TABLE public.patients
  ADD CONSTRAINT patients_goal_fkey
    FOREIGN KEY (goal) REFERENCES public.goals(key) ON UPDATE CASCADE ON DELETE RESTRICT;

-- ---------------------------------------------------------------------------
-- 3. Historial
-- ---------------------------------------------------------------------------
CREATE TABLE public.patient_goal_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  -- NULL: se le quitó el objetivo.
  goal text REFERENCES public.goals(key) ON UPDATE CASCADE ON DELETE RESTRICT,
  changed_at timestamptz NOT NULL DEFAULT now(),
  -- NULL: lo cambió el servidor, o la cuenta ya no existe.
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX patient_goal_history_patient_idx
  ON public.patient_goal_history (patient_id, changed_at DESC);

CREATE FUNCTION public.record_patient_goal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.goal IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.goal IS NOT DISTINCT FROM OLD.goal THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.patient_goal_history (patient_id, goal, changed_by)
  VALUES (NEW.id, NEW.goal, auth.uid());
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.record_patient_goal() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER record_patient_goal_trg
  AFTER INSERT OR UPDATE OF goal ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.record_patient_goal();

ALTER TABLE public.patient_goal_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.patient_goal_history FROM anon, authenticated;
GRANT SELECT ON public.patient_goal_history TO authenticated;
GRANT ALL ON public.patient_goal_history TO service_role;

CREATE POLICY "Read own goal history or staff"
  ON public.patient_goal_history FOR SELECT TO authenticated
  USING (auth.uid() = patient_id OR public.has_permission(auth.uid(), 'patients.view'));
