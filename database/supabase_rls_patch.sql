-- Deprecated: the POS now uses private database backup files, not public table sync.
-- This legacy patch previously granted unrestricted access to business records.
-- Apply the reviewed supabase_backup_storage.sql for the new storage bucket instead.
-- Audit and remove already-deployed permissive business-table policies separately.
DO $$ BEGIN RAISE EXCEPTION 'Obsolete unsafe RLS patch disabled. Use supabase_backup_storage.sql.'; END $$;
