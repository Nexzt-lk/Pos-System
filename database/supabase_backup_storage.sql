-- Reviewed deployment script; not applied automatically by the desktop app.
-- Backup files only. Do not grant desktop clients access to business tables.
BEGIN;
CREATE TABLE IF NOT EXISTS public.pos_backup_operators (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.pos_backup_operators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pos_backup_operators FROM anon, authenticated;
GRANT SELECT ON public.pos_backup_operators TO authenticated;
DROP POLICY IF EXISTS pos_backup_operator_self ON public.pos_backup_operators;
CREATE POLICY pos_backup_operator_self ON public.pos_backup_operators FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
INSERT INTO storage.buckets(id,name,public,allowed_mime_types)
VALUES ('pos-backups','pos-backups',false,ARRAY['application/octet-stream','application/json'])
ON CONFLICT(id) DO UPDATE SET public=false,allowed_mime_types=excluded.allowed_mime_types;

-- Restrictive scope protects this bucket even if another permissive policy exists.
DROP POLICY IF EXISTS pos_backup_scope ON storage.objects;
CREATE POLICY pos_backup_scope ON storage.objects AS RESTRICTIVE FOR ALL TO anon, authenticated
USING (bucket_id <> 'pos-backups' OR (
  (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND EXISTS(SELECT 1 FROM public.pos_backup_operators WHERE user_id=(SELECT auth.uid()))
))
WITH CHECK (bucket_id <> 'pos-backups' OR (
  (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND EXISTS(SELECT 1 FROM public.pos_backup_operators WHERE user_id=(SELECT auth.uid()))
));
DROP POLICY IF EXISTS pos_backup_read ON storage.objects;
CREATE POLICY pos_backup_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='pos-backups' AND (storage.foldername(name))[1]=(SELECT auth.uid()::text));
DROP POLICY IF EXISTS pos_backup_insert ON storage.objects;
CREATE POLICY pos_backup_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='pos-backups' AND (storage.foldername(name))[1]=(SELECT auth.uid()::text));
DROP POLICY IF EXISTS pos_backup_immutable_update ON storage.objects;
CREATE POLICY pos_backup_immutable_update ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon,authenticated
USING (bucket_id <> 'pos-backups') WITH CHECK (bucket_id <> 'pos-backups');
DROP POLICY IF EXISTS pos_backup_immutable_delete ON storage.objects;
CREATE POLICY pos_backup_immutable_delete ON storage.objects AS RESTRICTIVE FOR DELETE TO anon,authenticated
USING (bucket_id <> 'pos-backups');
COMMIT;
-- A project administrator must enroll each approved backup Auth user explicitly:
-- INSERT INTO public.pos_backup_operators(user_id) VALUES ('approved-auth-user-uuid');
