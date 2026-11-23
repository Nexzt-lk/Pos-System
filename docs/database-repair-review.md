# Desktop database repair review ? 2026-11-16

Status: prepared and validated on a separate copy; NOT applied to the live database.

The original database passes SQLite integrity_check but has 66 existing foreign-key violations. Running the schema migration in memory reports the same 66 violations, then rolls back. The checked older database and local outbox do not contain the three missing order headers.

## Prepared changes

- Add 10 explicitly labelled, inactive product placeholders using the missing original IDs. Product metadata is not considered recovered; these rows stay unavailable for sale. Existing inventory quantities and stock movements are preserved.
- Preserve three orphan order-item rows and three orphan payment rows verbatim in database_repair_records, then remove them from operational tables. They reference three missing orders. Their payment amount totals 2549.50. No order headers or sales totals are invented; an owner must reconcile these records using original receipts or a trusted historical backup.
- Clear one missing cashier reference while preserving the original order row, including its cashier ID, in the repair audit. Existing cashier-name snapshots and financial fields are retained.
- Preserve all 654 existing completed orders and their recorded total of 2057822.35, all 424 inventory rows, all 1381 stock movements, and all nine user records.

## Local artifacts

All files below are private local artifacts excluded from Git under database/repair-review/:

- cakeshop_local.repaired.db ? candidate database, schema migration completed.
- cakeshop_local.repaired.db.json ? checksum manifest, including the expected original database hash.
- cakeshop_local.repaired.db.repair-report.json ? counts, paths, approval requirement and source hash.
- cakeshop_local.repaired.db.source-preserved.db ? exact original bytes.

Source SHA-256: 4c2589bc8a16a233d2d21a214c8906447e82842d52dc2013b33208829ae40348

The candidate passes integrity and foreign-key checks after reopening. Schema and credential migrations were also validated in memory. Credential migration was not saved to the candidate; all nine active accounts will require the documented administrator reset when using the upgraded application.

## Applying after owner approval

Stop all desktop/API writers first. Use the existing restore-backup.cjs utility with the candidate and live database absolute paths. It verifies the candidate checksum, rejects active ownership/journals, checks that the live file still matches the source hash, and preserves the replaced file in a uniquely named .bak file. If the live file has changed, prepare and review a new candidate.

Do not apply without owner approval: this alters live accounting relationships and moves orphan financial records into recovery storage. An archived row is preserved evidence, not proof of a recovered sale.

Validation: all 49 desktop regression tests pass, including candidate/source byte preservation, unknown-reference rejection, restoration safeguards and financial-row preservation.
