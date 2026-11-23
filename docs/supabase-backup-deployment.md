# Supabase backup-only deployment

## Intended behavior

The local database is authoritative. Neither the Electron runtime nor the .NET sync endpoint merges business records with Supabase. Cloud uploads contain a complete SQLite file and its checksum sidecar. Local checkout and login do not depend on Supabase. Desktop files use private Storage paths under the cloud Auth user's UUID. No service-role or secret API key is accepted by the desktop.

## Deployment steps (not performed in this workspace)

1. Revoke exposed keys and database passwords, audit access/deployment copies, and coordinate the repository history cleanup documented in secret-rotation-and-history-rewrite.md.
2. Review and run database/supabase_backup_storage.sql in the correct project. Create a dedicated Supabase Auth account and explicitly enroll its UUID in pos_backup_operators. The bucket is private; authenticated clients can insert/read only their own folder and cannot overwrite/delete backups. Audit older permissive business-table policies; the new bucket policies do not repair those separate tables.
3. Set the desktop process environment NEXZT_SUPABASE_URL and NEXZT_SUPABASE_PUBLISHABLE_KEY. These are public configuration values, not a service credential. Set NEXZT_SUPABASE_SYNC_ENABLED=true only after the policies and credential rotation are verified. Restart the desktop. A .env.example file is a template; the packaged app reads its process environment.
4. As a local owner, open Settings > Supabase database backups and connect the approved cloud account. Its password is sent only to Supabase Auth and is not saved. The refresh token is encrypted with Electron safeStorage; plaintext fallback is rejected. Cloud authentication is separate from offline POS authentication.
5. Upload a test backup. Verify the .db and .db.json objects exist in the private bucket. Download both using the authorized account/admin, verify the checksum, and perform a restore drill on a separate machine using offline-backup-and-restore.md.
6. Test denied access as anon, an unapproved Auth user, and an approved different user. Confirm an approved operator cannot overwrite/delete objects. This live RLS test is required before rollout and has not run here.

## Scheduling, retries and storage

Local desktop snapshots run after startup and every six hours while the app is open. Cloud backups run at startup, periodically every six hours, and at most once per fifteen-minute change window; manual upload is also available. Failed uploads retain local files. The same unchanged pending snapshot is reused, and remote conflicts are accepted only after comparing content hashes. An upload acknowledges only the revision captured before its snapshot; changes made during upload remain pending.

Transfers stream immutable objects with a two-minute deadline. Interrupted transfers retry whole files; resumable large-file uploads are not implemented. Configure bucket/project size limits and validate performance with your real database size. Local and desktop-cloud backup retention is manual; monitor space and arrange an administrator retention policy. Database files include credential hashes and are not additionally encrypted by this implementation; use private storage, controlled access, and disk encryption where required.

The API has its own optional backup-file uploader for API-owned databases. Its server environment requires Supabase__Enabled, Supabase__Url, Supabase__SecretKey and Backup__CloudInstallationId (a stable UUID). It uses the secret key only on the server via the apikey header and stores files under server/<installation-id>. Never copy that configuration into desktop builds. Do not run the API and desktop as concurrent writers of the same database.

The UI's successful-upload timestamp records confirmed upload, not merely internet availability. A local snapshot is not proof of a cloud copy. Download/restore is an explicit administrator operation, never an automatic cloud-to-local merge.

References: https://supabase.com/docs/guides/storage/security/access-control and https://supabase.com/docs/guides/getting-started/api-keys
