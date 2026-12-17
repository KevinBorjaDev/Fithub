-- El admin puede crear funcionalidades desde la app y darles acceso en los roles.
--
--   * Las funcionalidades de sistema (las que ya usa el código) no se borran ni cambian de
--     acciones; solo se les puede cambiar el nombre y la descripción.
--   * Una funcionalidad creada desde la app no protege nada por sí sola: existe para que los
--     roles ya tengan su acceso definido cuando el módulo se desarrolle y use
--     has_permission(auth.uid(), '<clave>.<acción>').

-- ---------------------------------------------------------------------------
-- 1. Funcionalidades de sistema y propias
-- ---------------------------------------------------------------------------
ALTER TABLE public.features ADD COLUMN is_system boolean NOT NULL DEFAULT false;
UPDATE public.features SET is_system = true;
ALTER TABLE public.features
  ADD CONSTRAINT features_key_format CHECK (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  ADD CONSTRAINT features_name_not_blank CHECK (btrim(name) <> '');

-- Borrar una funcionalidad propia borra sus permisos y, en cascada, los quita de los roles.
ALTER TABLE public.permissions
  DROP CONSTRAINT permissions_feature_fkey,
  ADD CONSTRAINT permissions_feature_fkey FOREIGN KEY (feature)
    REFERENCES public.features(key) ON UPDATE CASCADE ON DELETE CASCADE;

-- ---------------------------------------------------------------------------
-- 2. Acceso: todos leen; solo el admin escribe
-- ---------------------------------------------------------------------------
-- Supabase concede todo a "authenticated" en las tablas nuevas. Se limita por columnas para
-- que nadie pueda marcar una funcionalidad como de sistema ni cambiar una clave.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.features, public.permissions
  FROM anon, authenticated;
GRANT INSERT (key, name, description, sort_order) ON public.features TO authenticated;
GRANT UPDATE (name, description, sort_order) ON public.features TO authenticated;
GRANT DELETE ON public.features TO authenticated;
GRANT INSERT (key, feature, action, name, description, sort_order)
  ON public.permissions TO authenticated;
GRANT UPDATE (name, description) ON public.permissions TO authenticated;
GRANT DELETE ON public.permissions TO authenticated;

CREATE POLICY "Admins can create features"
  ON public.features FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND NOT is_system);
CREATE POLICY "Admins can update features"
  ON public.features FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete custom features"
  ON public.features FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') AND NOT is_system);

CREATE POLICY "Admins can create permissions of custom features"
  ON public.permissions FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    AND EXISTS (SELECT 1 FROM public.features f WHERE f.key = feature AND NOT f.is_system)
  );
CREATE POLICY "Admins can update permissions of custom features"
  ON public.permissions FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND EXISTS (SELECT 1 FROM public.features f WHERE f.key = feature AND NOT f.is_system)
  );
CREATE POLICY "Admins can delete permissions of custom features"
  ON public.permissions FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND EXISTS (SELECT 1 FROM public.features f WHERE f.key = feature AND NOT f.is_system)
  );

-- ---------------------------------------------------------------------------
-- 3. Crear y editar en una sola transacción (funcionalidad + sus acciones)
-- ---------------------------------------------------------------------------
-- SECURITY INVOKER: se ejecutan con los permisos de quien llama, así que valen las políticas
-- de arriba y no hace falta repetir aquí la comprobación de admin.
CREATE FUNCTION public.set_feature_actions(_key text, _name text, _actions text[])
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(cardinality(_actions), 0) = 0 THEN
    RAISE EXCEPTION 'Elige al menos una acción';
  END IF;

  DELETE FROM public.permissions WHERE feature = _key AND action <> ALL (_actions);

  INSERT INTO public.permissions (key, feature, action, name, description, sort_order)
  SELECT _key || '.' || a, _key, a, _name, '',
         (SELECT f.sort_order FROM public.features f WHERE f.key = _key)
           + CASE a WHEN 'view' THEN 0 WHEN 'edit' THEN 1 ELSE 2 END
  FROM (SELECT DISTINCT unnest(_actions) AS a) x
  WHERE NOT EXISTS (
    SELECT 1 FROM public.permissions p WHERE p.feature = _key AND p.action = a
  );

  -- Nombre y descripción siguen al nombre de la funcionalidad, también al renombrarla.
  UPDATE public.permissions
  SET name = CASE action
               WHEN 'view' THEN 'Ver: '
               WHEN 'edit' THEN 'Editar: '
               ELSE 'Eliminar: '
             END || _name,
      description = CASE action
               WHEN 'view' THEN 'Ver '
               WHEN 'edit' THEN 'Crear y editar en '
               ELSE 'Eliminar en '
             END || _name || '.'
  WHERE feature = _key;
END;
$$;

CREATE FUNCTION public.create_feature(_key text, _name text, _description text, _actions text[])
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.features (key, name, description, sort_order)
  VALUES (
    _key, btrim(_name), btrim(_description),
    (SELECT COALESCE(max(sort_order), 0) + 10 FROM public.features)
  );
  PERFORM public.set_feature_actions(_key, btrim(_name), _actions);
END;
$$;

-- En las de sistema, _actions se ignora: sus acciones las define el código.
CREATE FUNCTION public.update_feature(_key text, _name text, _description text, _actions text[])
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  _is_system boolean;
BEGIN
  UPDATE public.features
  SET name = btrim(_name), description = btrim(_description)
  WHERE key = _key
  RETURNING is_system INTO _is_system;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La funcionalidad no existe o no tienes permiso para editarla';
  END IF;
  IF NOT _is_system THEN
    PERFORM public.set_feature_actions(_key, btrim(_name), _actions);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_feature_actions(text, text, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_feature(text, text, text, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_feature(text, text, text, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_feature_actions(text, text, text[])
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_feature(text, text, text, text[])
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_feature(text, text, text, text[])
  TO authenticated, service_role;
