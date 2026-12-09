DROP POLICY IF EXISTS "Owners, admins and viewers of active profiles read files" ON storage.objects;

CREATE POLICY "Owners and admins read own files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = ANY (ARRAY['avatars'::text, 'portfolio'::text])
  AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
);