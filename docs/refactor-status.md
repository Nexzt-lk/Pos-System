# Refactor verification status ? 2026-11-22

This is a progress record, not a claim that every review finding is closed.

## Agreed architecture

The POS runs offline against its local database. Supabase stores database backup files only. It does not merge cloud business tables into local records. Supabase remains disabled by default. The desktop and API must not write the same database concurrently.

## Current local refactor pass (items 1?4)

- Products, Inventory, Expenses and Reports now separate state/actions into hooks and rendering into view components. Product editing, stock entry, expense add/edit forms and the sales timeline have separate typed components. Existing page entry points remain stable.
- Removed explicit any casts from these page controllers/views, typed expense forms and chart tooltips, and reused the expense form fields. The new component props derive from their controllers, avoiding duplicate manually maintained prop declarations.
- Expense transport now selects desktop IPC or HTTP before executing. Read/write failures propagate; they never trigger a write to another database. Invalid responses no longer invent IDs, dates or zero amounts. Expense data loading scopes to the active shop and discards obsolete requests.
- IPC validation now checks request shapes, identifiers, date filters, bounded limits and print payloads before handlers run. Staff cannot request inactive products. Existing service/repository validation remains responsible for transactional business rules.
- Browser/API reports support custom ranges, trailing-seven-day weeks, item profitability, complete item counts, previous-period comparisons and hourly/daily timelines with discounts and empty slots. API dates are returned as shop-calendar dates, independent of the browser timezone.
- Desktop report SQL groups timestamps in the configured shop timezone (NEXZT_BUSINESS_TIME_ZONE, default Asia/Colombo) and sums monetary expressions in integer cents. Configure the API Shop:TimeZone consistently when changing the shop timezone.
- B-1 is NOT closed: the user confirmed key/password revocation and contributor push coordination are not complete. No live credentials were rotated, no history was rewritten, and Supabase remains disconnected.

These changes are local and uncommitted. They do not certify every historical review item or claim the entire repository is free of code smells.

## Implemented in this working tree

- Adaptive local credential hashing, reset migration, throttling, audit records, protected desktop sessions and API authorization.
- Atomic checkout, authoritative product pricing, guarded stock deduction, durable file writes and database ownership leases.
- Retry-key mismatch rejection and cash/card/transfer checkout support.
- Atomic inventory commands for opening stock and stock receipts with price changes on desktop and HTTP; durable operation IDs prevent replayed receipts and expenses. Supplier/category/shop validation occurs inside the transaction.
- Catalog creation now reuses the inventory transaction, records opening-stock movements, preserves zero thresholds/untracked items, and requires a stable operation ID for retries. Renderer upsert IPC only updates existing products. Product identifiers are assigned in the backend.
- Product and shop adapters select one backend and propagate failures. Desktop shop updates use scoped local transactions; the API rejects missing shops instead of inventing defaults.
- Catalog loading shared between Products, Inventory and the checkout menu, product-page data loading and typed form mapping extracted, shared display-unit conversion, and catalog failures shown visibly. The old unused client/count-based item-code generators were removed.
- Typed inventory form mapping and transport; the page submits one command, retains the request on retries, prevents double-click submission, and lets the backend allocate product codes.
- Atomic supplier, expense, cash-session and category mutations; scoped supplier/category access; protected category references.
- Report branch summaries scoped to the authorized shop; tax excluded from profit; non-cash expenses excluded from cash-drawer outflow.
- Inventory and report data-loading hooks; report types/mapping outside the page; checkout transport outside the payment modal; escaped print templates outside printer operations.
- Offline desktop backups, checksum manifests, scheduled local snapshots, owner-only backup IPC and an administrator restore utility.
- Backup-file-only cloud services, private-bucket policy script, encrypted desktop cloud refresh credentials, bounded uploads, retry coordination and partial-upload checksum verification.
- CI workflow and package commands for verification.

## Verification

- TypeScript typecheck passed after the component and adapter changes.
- All 62 desktop tests passed using isolated fixtures. The seven focused report/expense-adapter tests also passed after the final report timeline change.
- API build passed with zero warnings/errors. A temporary .NET integration harness exercised the actual report SQL against a new test database: custom ranges, UTC/shop-date boundaries, weekly dates, item costs, previous-period comparisons and timeline totals passed.
- Working-tree secret scan passed. This does not clear the known secrets in Git history or establish revocation.
- The dedicated API regression project was removed at the user's request; the temporary report harness does not replace full API authentication/authorization regression coverage.
- No live business database was migrated or restored. No Supabase connection, policy deployment or upload was performed. Installer, printer hardware and visual end-to-end checks remain deferred.

HTTP clients creating products must now send a UUID operationId and retain it when retrying the same request. The shipped frontend supplies this automatically.

Existing quantities are not automatically repaired: any stock already doubled by the former opening-stock form needs reconciliation against physical stock and movement records. This change prevents future duplicates.

## Remaining and deferred work

- B-1: rotate/revoke exposed credentials, confirm revocation, coordinate the push freeze and history rewrite, and audit historical deployment copies/cloud access. This requires external account access and contributor coordination.
- Further repository-wide cleanup can continue outside these four page flows; remaining large presentation components and unrelated legacy adapters are not certified by this pass.
- Deferred by the user: client-data migration/recovery drills, cloud policy/backup deployment verification, dependency/installer/runtime upgrades, broad release regression and UI/printer/client-PC acceptance checks.
- The previously prepared live-database repair candidate remains unapplied. Large-database scale testing and backup/recovery validation remain deferred.

Deployment references: supabase-backup-deployment.md, offline-backup-and-restore.md, secret-rotation-and-history-rewrite.md.

## Three-file refactor ? 23 November 2026

- ReportsView.tsx: 1,790 to 230 lines; filters, summary cards, charts and tables now have focused typed components.
- StockEntryDialog.tsx: 2,164 to 150 lines; dialog controls, existing/new product forms, quantities, pricing and supplier billing are separated.
- analyticsQueries.ts: 894 to 95 lines; scoped SQL queries, timeline construction, profit calculations and result mapping now live in focused modules. The report reader accepts an explicit database dependency; the existing async facade is preserved.
- Extracted modules are below 300 lines. This pass preserves existing report calculations and stock-entry behavior rather than changing business rules.
- Validation: TypeScript checking passed; all 62 desktop tests passed; production desktop bundles built and artifact secret audit passed. Build emitted a PostCSS module-type warning.
- Visual UI acceptance remains outstanding. Other large components, including AnalyticsDetailModal and ReportGeneratorModal, remain outside this three-file pass.
- Changes remain uncommitted. No live database was opened or modified and Supabase remains disconnected. External B-1 remediation and release checks remain deferred.

## Report-modal cleanup and UI verification ? 23 November 2026

- AnalyticsDetailModal is now 265 lines and ReportGeneratorModal 221 lines. Detail/printable report sections, configuration, filtering state and CSV exporters are separate typed modules. No explicit any remains in the reports feature. Inventory filter/date-range casts were also removed.
- Corrected conditional hook ordering in the detail modal, added accessible dialog labels, removed hardcoded shop identity/contact fallbacks, and replaced deprecated inventory form props encountered during UI review.
- TypeScript checking, all 62 desktop regression tests, production build and artifact secret scan passed. The existing PostCSS module-type build warning remains.
- Added a repeatable isolated Electron UI review: from CakeShopPOS run `node scripts/ui-review.cjs`. It serves the real report/inventory components with synthetic data, intercepts writes/downloads/print, blocks external network requests, and never starts the production Electron main process or opens a shop database. Port 5199 must be free.
- The UI run passed all six detail views, all five generated previews, 11 distinct CSV export actions, print-handler invocation, existing-stock submission, new-product required-field validation and new-product submission. Renderer errors and warnings: zero. Screenshots were visually reviewed, including stock entry at a 1024-by-768 window size. Results and screenshots are in `%TEMP%/nexzt-ui-review`.
- This verifies renderer behavior against fixture transports; it does not certify printer output, persisted data, every page/navigation route, installer behavior or client-PC acceptance. Broader repository-wide cleanup remains outside this focused pass.
- Changes remain uncommitted. Supabase and live business databases were untouched.
