-- ============================================================
-- 007 — Las fotos pasan a ser privadas (la 005 las dejó públicas)
-- Ejecutar en Supabase SQL Editor DESPUÉS de publicar la app con enlaces
-- firmados: si se ejecuta antes, la versión antigua deja de ver las fotos.
-- No borra ninguna foto. Se puede ejecutar más de una vez.
-- ============================================================

-- Seguro: LUNIO también tiene un espacio «photos» y lo necesita público. Si esta
-- base no es la de banana, se para aquí y no cambia nada.
DO $$
BEGIN
  IF to_regclass('public.app_data') IS NOT NULL OR to_regclass('public.trip_photos') IS NULL THEN
    RAISE EXCEPTION 'Esta no es la base de banana. No se ha cambiado nada.';
  END IF;
END $$;

UPDATE storage.buckets SET public = false WHERE id = 'photos';

DROP POLICY IF EXISTS "photos_select" ON storage.objects;
CREATE POLICY "photos_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'photos'
    AND auth.uid()::text = (string_to_array(name, '/'))[1]
  );

-- Comprobación: debe salir public = false
SELECT id, public FROM storage.buckets WHERE id = 'photos';
