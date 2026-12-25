-- ============================================================
-- 007 — Las fotos pasan a ser privadas (la 005 las dejó públicas)
-- Ejecutar en Supabase SQL Editor DESPUÉS de publicar la app con enlaces
-- firmados: si se ejecuta antes, la versión antigua deja de ver las fotos.
-- No borra ninguna foto. Se puede ejecutar más de una vez.
-- ============================================================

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
