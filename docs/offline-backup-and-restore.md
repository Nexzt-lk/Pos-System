# Offline desktop backup and restore

The desktop database is authoritative. In Settings, Backup now calls the Electron backend and works without the API or internet. Only a signed-in owner may invoke or list full-database backups, because they include all shops and credential hashes.

Backups are saved beside the active database in a backups directory. Each .db file has a .db.json sidecar with its SHA-256 checksum, size, format version and timestamp. Keep both files together. These files are not encrypted; store copies on access-controlled storage. This is a local recovery feature, not proof of a completed Supabase upload.

## Restore procedure

1. Stop every desktop and API process that can write the target database.
2. Keep the backup file and its checksum sidecar together. Use a trusted backup; the checksum detects accidental corruption, not malicious replacement of both files.
3. From CakeShopPOS, run the following with actual absolute paths:

    node scripts/restore-backup.cjs C:\Backups\pos-backup.db C:\POSData\cakeshop_local.db --confirm

4. The utility checks the checksum, SQLite integrity, foreign keys and required tables. It refuses an existing database-owner lock or pending SQLite journal. It preserves the current database in a uniquely named .before-restore-*.bak file before atomically replacing the target.
5. Start one database owner, verify the latest receipt, stock counts and user login, then resume sales. A backup made before credential migration may require credential reset after startup migration.

No production database was restored during development. Automated tests use temporary databases and verify that committed sale/stock data survives reopening a backup. Live device, printer and full recovery drills remain deployment checks.
