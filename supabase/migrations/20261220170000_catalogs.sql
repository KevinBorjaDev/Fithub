-- Catálogos editables desde la app: deportes y objetivos de los pacientes.
--
--   sports         nuevo. patients.sport deja de ser texto libre y apunta aquí.
--   goals          deja de ser fijo por migración (20261220160000_patient_goals).
--   catalogs       funcionalidad de sistema que agrupa estas listas, con permisos
--                  catalogs.edit (crear y editar) y catalogs.delete. Como library y site, no
--                  tiene "view": todo usuario con sesión lee los catálogos.
--
-- Reglas:
--   * La clave la genera la BD a partir del nombre y no cambia aunque se renombre.
--   * No hay dos opciones con el mismo nombre (sin distinguir mayúsculas ni espacios).
--   * Una opción en uso (por un paciente o en el historial de objetivos) no se puede borrar.

-- ---------------------------------------------------------------------------
-- 1. Funcionalidad y permisos
-- ---------------------------------------------------------------------------
INSERT INTO public.features (key, name, description, sort_order, is_system) VALUES
  ('catalogs', 'Catálogos', 'Listas de opciones de la app: deportes y objetivos de los pacientes.', 100, true);

INSERT INTO public.permissions (key, feature, action, name, description, sort_order) VALUES
  ('catalogs.edit',   'catalogs', 'edit',   'Editar catálogos',   'Agregar y editar deportes y objetivos.', 101),
  ('catalogs.delete', 'catalogs', 'delete', 'Eliminar de los catálogos', 'Borrar deportes y objetivos que nadie usa.', 102);

-- ---------------------------------------------------------------------------
-- 2. Clave a partir del nombre
-- ---------------------------------------------------------------------------
-- "Básquet 3x3" → "basquet_3x3". Deja sitio para un sufijo si la clave ya existe.
CREATE FUNCTION public.catalog_key_base(_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE WHEN base ~ '^[a-z][a-z0-9_]{1,}$' THEN base ELSE left('item_' || base, 34) END
  FROM (
    SELECT left(btrim(regexp_replace(
             translate(lower(_name), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc'),
             '[^a-z0-9]+', '_', 'g'), '_'), 34) AS base
  ) s;
$$;

CREATE FUNCTION public.set_catalog_key()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _base text := public.catalog_key_base(NEW.name);
  _key text := _base;
  _n integer := 1;
  _taken boolean;
BEGIN
  NEW.name := btrim(NEW.name);
  NEW.description := btrim(NEW.description);
  -- El servidor (migraciones, SQL Editor) puede fijar la clave; desde la app siempre se genera
  -- (la columna tiene DEFAULT '' y la app no tiene permiso para escribirla).
  IF NEW.key <> '' AND auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  LOOP
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I WHERE key = $1)', TG_TABLE_NAME)
      INTO _taken USING _key;
    EXIT WHEN NOT _taken;
    _n := _n + 1;
    _key := _base || '_' || _n;
  END LOOP;
  NEW.key := _key;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_catalog_key() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.trim_catalog_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.name := btrim(NEW.name);
  NEW.description := btrim(NEW.description);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.trim_catalog_fields() FROM PUBLIC, anon, authenticated;

-- Mensaje claro en vez del error de clave foránea.
CREATE FUNCTION public.protect_catalog_in_use()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _patients integer;
  _history boolean := false;
BEGIN
  IF TG_TABLE_NAME = 'sports' THEN
    SELECT count(*) INTO _patients FROM public.patients WHERE sport = OLD.key;
  ELSE
    SELECT count(*) INTO _patients FROM public.patients WHERE goal = OLD.key;
    SELECT EXISTS (SELECT 1 FROM public.patient_goal_history WHERE goal = OLD.key) INTO _history;
  END IF;
  IF _patients > 0 THEN
    RAISE EXCEPTION '«%» lo usa % paciente(s): cámbialo en su ficha antes de eliminarlo',
      OLD.name, _patients;
  ELSIF _history THEN
    RAISE EXCEPTION '«%» figura en el historial de objetivos de algún paciente: no se puede eliminar',
      OLD.name;
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_catalog_in_use() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Deportes
-- ---------------------------------------------------------------------------
CREATE TABLE public.sports (
  key text PRIMARY KEY DEFAULT '' CHECK (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  name text NOT NULL CHECK (btrim(name) <> '' AND length(name) <= 60),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX sports_name_key ON public.sports (lower(name));

CREATE TRIGGER set_catalog_key_trg
  BEFORE INSERT ON public.sports
  FOR EACH ROW EXECUTE FUNCTION public.set_catalog_key();
CREATE TRIGGER trim_catalog_fields_trg
  BEFORE UPDATE ON public.sports
  FOR EACH ROW EXECUTE FUNCTION public.trim_catalog_fields();
CREATE TRIGGER protect_catalog_in_use_trg
  BEFORE DELETE ON public.sports
  FOR EACH ROW EXECUTE FUNCTION public.protect_catalog_in_use();

INSERT INTO public.sports (key, name) VALUES
  ('football',     'Fútbol'),
  ('volleyball',   'Vóley'),
  ('basketball',   'Básquet'),
  ('running',      'Running'),
  ('athletics',    'Atletismo'),
  ('cycling',      'Ciclismo'),
  ('swimming',     'Natación'),
  ('triathlon',    'Triatlón'),
  ('gym',          'Gimnasio / musculación'),
  ('crossfit',     'CrossFit'),
  ('tennis',       'Tenis'),
  ('padel',        'Pádel'),
  ('martial_arts', 'Artes marciales'),
  ('boxing',       'Boxeo'),
  ('surf',         'Surf'),
  ('dance',        'Baile'),
  ('yoga',         'Yoga'),
  ('pilates',      'Pilates');

-- Los textos libres no se traducen: todos los pacientes quedan sin deporte (decisión del
-- 2026-12-20, igual que con los objetivos).
UPDATE public.patients SET sport = NULL WHERE sport IS NOT NULL;

ALTER TABLE public.patients
  ADD CONSTRAINT patients_sport_fkey
    FOREIGN KEY (sport) REFERENCES public.sports(key) ON UPDATE CASCADE ON DELETE RESTRICT;

-- ---------------------------------------------------------------------------
-- 4. Objetivos: mismas reglas que los deportes
-- ---------------------------------------------------------------------------
-- Los nuevos van al final; los de la migración conservan su orden.
ALTER TABLE public.goals
  ALTER COLUMN key SET DEFAULT '',
  ALTER COLUMN description SET DEFAULT '',
  ALTER COLUMN sort_order SET DEFAULT 1000,
  ADD CONSTRAINT goals_name_check CHECK (btrim(name) <> '' AND length(name) <= 60),
  ADD CONSTRAINT goals_description_check CHECK (length(description) <= 300);
CREATE UNIQUE INDEX goals_name_key ON public.goals (lower(name));

CREATE TRIGGER set_catalog_key_trg
  BEFORE INSERT ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.set_catalog_key();
CREATE TRIGGER trim_catalog_fields_trg
  BEFORE UPDATE ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.trim_catalog_fields();
CREATE TRIGGER protect_catalog_in_use_trg
  BEFORE DELETE ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.protect_catalog_in_use();

-- ---------------------------------------------------------------------------
-- 5. Acceso
-- ---------------------------------------------------------------------------
-- Solo nombre y descripción: la clave la pone la BD y el orden de los objetivos, la migración.
ALTER TABLE public.sports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sports, public.goals FROM anon, authenticated;
GRANT SELECT, DELETE ON public.sports, public.goals TO authenticated;
GRANT INSERT (name, description), UPDATE (name, description)
  ON public.sports, public.goals TO authenticated;
GRANT ALL ON public.sports TO service_role;

CREATE POLICY "Authenticated users can read sports"
  ON public.sports FOR SELECT TO authenticated USING (true);

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['sports', 'goals'] LOOP
    EXECUTE format(
      'CREATE POLICY "Catalog editors can insert" ON public.%I FOR INSERT TO authenticated
         WITH CHECK (public.has_permission(auth.uid(), ''catalogs.edit''))', _t);
    EXECUTE format(
      'CREATE POLICY "Catalog editors can update" ON public.%I FOR UPDATE TO authenticated
         USING (public.has_permission(auth.uid(), ''catalogs.edit''))
         WITH CHECK (public.has_permission(auth.uid(), ''catalogs.edit''))', _t);
    EXECUTE format(
      'CREATE POLICY "Catalog deleters can delete" ON public.%I FOR DELETE TO authenticated
         USING (public.has_permission(auth.uid(), ''catalogs.delete''))', _t);
  END LOOP;
END;
$$;
