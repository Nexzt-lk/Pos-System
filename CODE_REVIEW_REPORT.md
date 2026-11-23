# Nexzt POS / CakeShop — Full Code Review Report

**Date:** 2026-10-07 · **Branch reviewed:** `Testing` · **Type:** Static review (nothing was executed, no tests ran)

**Scope**

| Part | Path | Stack | Size |
|---|---|---|---|
| Backend (local API) | `CakeShopAPI/` | .NET 8, ASP.NET Core, raw SQLite (`Microsoft.Data.Sqlite`), Supabase sync | ~4,300 lines C# |
| Frontend + desktop shell | `CakeShopPOS/` | Electron 30, React 18, TypeScript, Zustand, Ant Design, sql.js | ~30,000 lines TS/TSX |
| Cloud | `database/*.sql` | Supabase (Postgres) schema and RLS patch | — |

**What I read closely:** `Program.cs`, `AuthService`, `OrderService`, `OrderRepository`, `BackupService`, the sync service, `electron/main.ts`, `preload.ts`, `database.ts`, `syncService.ts`, `orderRepo.ts`, `imageService.ts`, `apiClient.ts`, `cartStore.ts`, `App.tsx` and `LoginPage.tsx`, plus the SQL files.
**What I only skimmed:** the huge page components (`ReportsPage`, `InventoryPage`, `ExpensesPage`) and the other repositories. Their size and structure are measured, but I did not trace every line.

Findings are tagged **[C] Critical**, **[H] High**, **[M] Medium**, **[L] Low**.

---

## 0. Executive summary

The app works and the feature set is broad: POS, inventory, expenses, reports, multi-branch, offline-first, cloud sync, thermal printing. The problems are in **security and architecture**, not features.

Top 5 issues, in the order I would fix them:

1. **[C] Live Supabase secrets are committed to git.** This includes the `service_role` key, which bypasses all Row Level Security, and the Postgres password. See B-1.
2. **[C] Authentication is effectively absent.** Passwords and PINs are stored in plain text. Backdoor passwords (`123456`, `843522`, `886655`, `cashier123`, …) log in as any user. The "token" is a random GUID that nothing validates. See B-2 and F-1.
3. **[C] Two programs write the same SQLite file.** The Electron app writes it through sql.js and the .NET API writes it through `Microsoft.Data.Sqlite`. This can silently lose sales. See A-1.
4. **[H] The "transaction" that creates an order is not a transaction.** Every statement is its own implicit commit and rewrites the whole DB file. A crash mid-sale leaves half an order. See F-2.
5. **[H] There are zero automated tests, and 3–4k-line god components.** The code cannot be changed safely. See section 5.

---

## 1. Architecture overview (as found)

```
┌────────────────────────── Electron desktop app ──────────────────────────┐
│ React UI (renderer)                                                      │
│   ├─ axios → http://127.0.0.1:5292/api   (.NET API, may be offline)      │
│   ├─ window.electronAPI (IPC) → main process → sql.js (in-memory SQLite) │
│   └─ @supabase/supabase-js → Supabase cloud (anon key, in the bundle)    │
│ Main process: sql.js DB, printing, image protocol, background sync       │
└──────────────────────────────────────────────────────────────────────────┘
        │ same file: database/cakeshop_local.db │
┌──── .NET 8 API (CakeShopAPI) ────┐             │
│ Controllers → Services → Repos   │─────────────┘
│ raw SQLite, Backup, SupabaseSync │──► Supabase (service_role key)
└──────────────────────────────────┘
```

There are **three** places that talk to the database and **three** sync paths, and they overlap. This is the root of most of the bugs below.

---

## 2. BACKEND — `CakeShopAPI` (.NET)

### 2.1 Current bugs and vulnerabilities

| ID | Sev | Finding | Where |
|---|---|---|---|
| **B-1** | **[C]** | **Secrets committed to git.** `appsettings.json` is tracked and contains the Supabase **service_role JWT** and the **Postgres password** (`Password=…`). It is in git history, so deleting the lines is not enough. Anyone with the repo has full read/write on your cloud DB. | `CakeShop.API/appsettings.json` |
| **B-2** | **[C]** | **Backdoor and plain-text auth.** `LoginAsync` accepts a long hardcoded list of passwords (`843522`, `123456`, `JanakaW@2024!`, `owner123`, `manager123`, `cashier123`, …). The comparison is `OrdinalIgnoreCase`, so `ABC` equals `abc`. PINs and passwords are compared against plain strings in the DB. The comment even says "hashed compare" but nothing is hashed. | `AuthService.cs` |
| **B-3** | **[C]** | **No authorization at all.** There is no `AddAuthentication`, `[Authorize]` or roles. Anyone who can reach port 5292 can create users (`POST /api/auth/users` with `role: "owner"`), run backups, trigger sync and read reports. `app.UseAuthorization()` is called with nothing to authorize. The returned "token" is `Guid.NewGuid()` and is never stored or checked. | `Program.cs`, all controllers |
| **B-4** | **[H]** | **`CreateUserAsync` stores the PIN raw** (`PinHash = request.Pin`) and accepts any `Role` and `ShopId` from the caller. This is privilege escalation. | `AuthService.cs` |
| **B-5** | **[H]** | **Stock can go negative, and the stock read-modify-write is racy.** `OrderService` reads stock, computes `before − qty`, then upserts. There is no check that `after >= 0`, and no transaction spans the stock write and the order insert. If `AddAsync` throws, stock was already deducted and the movement already written. The comment claims "all in one place so nothing gets out of sync", but it is three separate commits. | `OrderService.cs` |
| **B-6** | **[H]** | **Order numbers can duplicate.** `COUNT(*) + 1` is not unique under concurrency, and deleting or cancelling a row reuses a number. The date is `DateTime.UtcNow`, so in Sri Lanka (UTC+5:30) the "day" rolls over at 05:30 local time, not at midnight. | `OrderRepository.GetNextOrderNumberAsync` |
| **B-7** | **[H]** | **Prices and totals are computed from client input without validation.** There is no check that `Quantity > 0`, `Discount <= line total`, `DiscountAmount <= subtotal`, or `TaxAmount >= 0`. A negative quantity creates negative sales and adds stock. `request.DiscountAmount` can exceed the subtotal, so the total goes negative. | `OrderService.cs` |
| **B-8** | **[M]** | **Cash `ChangeGiven` is computed after stock was already deducted.** The "cash given is less than total" exception fires too late, so stock is gone but there is no order. Validate payment first. | `OrderService.cs` |
| **B-9** | **[M]** | **Money is stored as SQLite `REAL` (double)** and read back with `Convert.ToDecimal(reader.GetDouble(...))`. This produces floating point drift (`0.1 + 0.2`). Store integer cents or `TEXT` decimals. | all repositories |
| **B-10** | **[M]** | **`DateTime.Parse(...)` with no culture or `RoundtripKind`** on stored ISO strings. Timezone handling is inconsistent (UTC in the API, local in Electron). | `OrderRepository.MapOrder` |
| **B-11** | **[M]** | **N+1 queries.** `GetAllAsync` and `GetByDateRangeAsync` run 2 extra queries per order. For 100 orders that is 201 queries on a new connection. | `OrderRepository` |
| **B-12** | **[M]** | **Controllers have no exception handling.** `InvalidOperationException` ("Product not found", "Cash given is less than…") becomes an HTTP **500** with a stack trace in Development. These are client errors and should be 400/404/409. There is no `ProblemDetails` or global exception middleware. | `Program.cs`, controllers |
| **B-13** | **[M]** | **CORS is `AllowAnyOrigin` + `AllowAnyMethod` + `AllowAnyHeader`** on a localhost service. Any web page the cashier opens in a browser can call `http://127.0.0.1:5292/api/...` (a local-network CSRF/DNS-rebinding style attack). Combined with B-3 this is exploitable. | `Program.cs` |
| **B-14** | **[M]** | **Fragile DB path discovery.** `Program.cs` walks up from the current directory and the base directory, looking for a `database` folder or a `CakeShopPOS` folder. Behaviour depends on where you launch from. It can bind to the wrong DB, and it uses `\bin\` (Windows-only separators). | `Program.cs` |
| **B-15** | **[M]** | **`SqliteConnectionFactory` opens a new connection for every call and never enables WAL or `busy_timeout`.** With the API, the background sync worker, the backup worker and Electron all hitting one file, expect `SQLITE_BUSY` ("database is locked"). The backup comment says "WAL is active", but WAL is never enabled. | `SqliteConnectionFactory.cs` |
| **B-16** | **[L]** | `AllowedHosts: "*"`; Swagger in Development only (fine); HTTP only (acceptable for loopback). | `appsettings.json` |
| **B-17** | **[L]** | `catch (Exception)` blocks in the sync and backup services log and swallow errors, so failures are invisible to the user. | `SupabaseSyncService.cs`, `ScheduledSyncService.cs` |
| **B-18** | **[L]** | Build output (`bin/`, `obj/`) is present under `src/CakeShopPOS.Domain` and `CakeShopMobile/src` in the working tree. `src/` and `CakeShopMobile/` look like abandoned stubs. | repo root |

### 2.2 Future bugs (will bite as the system grows)

- **Growing data.** Reports in `ReportService` load whole result sets into memory. This is fine at 1k orders and slow at 500k. Push aggregation into SQL.
- **Schema drift.** The schema lives in four places: `local_schema_sqlite.sql`, `DatabaseInitializer.cs`, Electron `schema.ts`, and Supabase `schema.sql`. They already disagree (user IDs `u000…` locally versus `d000…` in Supabase, which is why `toValidUuid()` exists). Each new column becomes a four-way change.
- **Sync conflicts.** There is no versioning (`updated_at` plus a vector or row version) and no tombstones for deletes. Two branches editing the same product means last write wins, silently. Deletes never propagate.
- **Multi-branch correctness.** Many places default `shopId` to the hardcoded `b0000000-…-0001`. A missing `shopId` silently books a sale to Branch 1 (Katugastota). That is a financial error, not just a UX one.
- **Time bombs.** Daily order-number reset is UTC-based (B-6). A report for "today" between 00:00 and 05:30 local time will mix two days.
- **.NET 8 end of support** is November 2026. Plan the move to .NET 10 (LTS).
- **Backups only run if the API process is running.** If the shop uses only the Electron DB path, nobody is taking backups. Also, `CreationTimeUtc` is used for retention, and copying or restoring a file resets it.

### 2.3 Code smells (backend)

- **Raw ADO.NET everywhere.** About 90 lines of `reader.GetOrdinal(...)` mapping per repository. Hand-rolled mapping is a bug source (one wrong column name fails at runtime). Use **Dapper** (minimal change) or **EF Core**.
- **Services are concrete classes, not interfaces.** Controllers depend on `AuthService`, `OrderService`, … directly. This breaks DIP and makes controllers hard to unit test.
- **`OrderService.CreateSaleAsync` does everything:** idempotency, validation, pricing, stock, payment, persistence. It is ~100 lines with five responsibilities.
- **Magic strings.** `"CASH"`, `"CARD"`, `"owner"`, `"pending"`, and the default shop GUID are repeated across files. Use enums or constants.
- **Entities are anemic and Domain has no behaviour.** All business rules live in services.
- **`DatabaseInitializer` contains seed users with plain-text credentials** and is executed on every startup (`INSERT OR REPLACE`). On each start it can **reset a changed password back to the default**.
- **Comments narrate instead of explain** (and some are wrong, as in B-5 and B-15).
- **Dead or duplicated code:** `ISyncService` has two overlapping entry points (`PushBatchAsync`, `SyncPendingLocalQueueAsync`), and C# repositories duplicate what `orderRepo.ts` does for the same tables.

### 2.4 Backend critical points (summary)

1. Rotate and remove secrets (B-1).
2. Real auth: hashing, tokens, roles (B-2, B-3, B-4).
3. Atomic sale: one DB transaction for order + stock + payment (B-5, B-8).
4. Server-side validation (B-7).
5. Decide the single owner of the DB file (A-1).

### 2.5 How to fix the backend

**B-1 Secrets (do this today):**
```bash
# 1. In the Supabase dashboard: rotate the service_role key and reset the DB password.
#    Assume the old ones are already compromised.
# 2. Remove from the repo and history:
git rm --cached CakeShopAPI/CakeShop.API/appsettings.json
pip install git-filter-repo
git filter-repo --path CakeShopAPI/CakeShop.API/appsettings.json --invert-paths
# 3. Keep a template, load real values from user-secrets / environment:
cd CakeShopAPI/CakeShop.API
dotnet user-secrets init
dotnet user-secrets set "Supabase:ServiceRoleKey" "<new key>"
```
Add `appsettings.json` with empty placeholders to git, and add `appsettings.*.local.json` to `.gitignore`. For a packaged desktop app, **never ship `service_role`**. Put sync behind your own authenticated endpoint, or use Supabase Auth with RLS and the anon key plus a logged-in user JWT.

**B-2/B-3/B-4 Auth:**
```csharp
// Hash on create
user.PinHash = BCrypt.Net.BCrypt.HashPassword(request.Pin, workFactor: 11);
// Verify
if (!BCrypt.Net.BCrypt.Verify(request.Pin, user.PinHash)) return Fail("Invalid PIN.");
```
- Delete every hardcoded password branch. Add a one-time migration that hashes existing plain-text values and forces a PIN change at first login.
- Issue a real JWT (`Microsoft.AspNetCore.Authentication.JwtBearer`) with `role` and `shopId` claims. Put `[Authorize]` on controllers and `[Authorize(Roles="owner,manager")]` on user management, backup and reports.
- Take `ShopId` and `Role` from the token, not from the request body.
- Add lockout or rate-limiting (`AddRateLimiter`) on `verify-pin`. A 6-digit PIN has only 10⁶ possibilities.

**B-5/B-7/B-8 Atomic, validated sale:** introduce a Unit of Work so one transaction covers everything:
```csharp
await using var uow = await _uowFactory.BeginAsync();   // one SqliteTransaction
Validate(request);                                       // qty>0, discount<=subtotal, payment OK
foreach (line) { await uow.Stock.DecrementAsync(id, qty); } // UPDATE ... SET qty=qty-@q WHERE qty>=@q
await uow.Orders.AddAsync(order);
await uow.CommitAsync();
```
Use a guarded `UPDATE inventory SET quantity = quantity - @q WHERE product_id=@id AND quantity >= @q` and check rows-affected. That is atomic and race-free. Return a clear 409 "insufficient stock".

**B-6 Order number:** generate the number inside the same transaction from a counter table (`order_counters(terminal, date, last_seq)` with `UPDATE ... RETURNING`), add a `UNIQUE(order_no)` index, and compute the date in the shop's local timezone.

**B-9 Money:** store integer minor units (`total_cents INTEGER`) or `TEXT` with `decimal`, and read with `GetDecimal`/`decimal.Parse(CultureInfo.InvariantCulture)`.

**B-12 Errors:**
```csharp
builder.Services.AddProblemDetails();
app.UseExceptionHandler();   // map DomainException → 400/404/409, others → 500
```
Define `DomainException`, `NotFoundException` and `ConflictException` in Application.

**B-13 CORS:** drop `AllowAnyOrigin`. The packaged Electron renderer sends `Origin: file://` or `null`, so either allow only that, or better, **do not use HTTP at all** (see A-1) or require the JWT on every call.

**B-15 SQLite:** on every connection run `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL;`.

---

## 3. FRONTEND — `CakeShopPOS` (Electron + React)

### 3.1 Current bugs and vulnerabilities

| ID | Sev | Finding | Where |
|---|---|---|---|
| **F-1** | **[C]** | **Client-side authentication with hardcoded credentials.** `LoginPage.tsx` contains a full offline fallback that logs in with `JanakaW@2024!`, `owner123`, `843522`, `123456`, `112233`, … Anyone can read these from the bundled JS (`out/main/main.js` and the renderer bundle, and ASAR is easily unpacked). The Electron main process (`auth:login-email`, `auth:verify-pin`) repeats the same backdoors (`886655`, `123456`, `843522`, `cashier123`) and even has a special-case "PIN 886655 → log in as the Poojapitiya branch user". The login also matches users by `LIKE 'input%'` or **by role name**, so typing `owner` selects the owner account. | `LoginPage.tsx`, `main.ts` |
| **F-2** | **[H]** | **`createOrderTransaction` is not a transaction.** It issues ~10 separate `db.run()` calls, and **each call exports and rewrites the entire DB file** (`saveToDisk` → `rawDb.export()` → `writeFileSync`). Power loss or a crash mid-sale leaves an order with no items, or stock deducted with no order. A 20-item sale means 60+ full-file writes. A `db.batch()` helper exists but this function does not use it. | `orderRepo.ts:34` |
| **F-3** | **[H]** | **Non-atomic DB file writes.** `fs.writeFileSync(dbPath, …)` overwrites the live DB in place. A crash during the write produces a **corrupted or zero-length database**. Combined with "if DB empty → restore from bundled master template → seed demo data" (`database.ts`), a corrupt file can be replaced by **demo data, losing real sales history**. Write to a temp file, then `fs.renameSync`. | `database.ts` |
| **F-4** | **[H]** | **Path traversal in the `app-images://` protocol.** `decodedUrl` is joined onto several roots with no check, so `app-images:///..%2F..%2F..%2FWindows%2Fwin.ini` resolves outside the images folder and `net.fetch(file://…)` reads it. Any content that can set an `<img src>` (product image URLs are synced from the cloud) can read arbitrary local files. | `imageService.ts` |
| **F-5** | **[H]** | **Renderer-supplied totals are trusted.** The IPC handler takes `orderData.subtotal`, `total_amount`, `unit_price`, and each line's `subtotal` as given. The main process never recomputes from product prices. A modified renderer, or a bug in the cart math, writes any price. Stock is decremented even for non-tracked products and can go negative. | `main.ts`, `orderRepo.ts` |
| **F-6** | **[H]** | **Supabase keys are hardcoded as fallbacks** in `syncService.ts` and `src/lib/supabase.ts`. The anon key is meant to be public, but only if **RLS is strict**. The RLS patch creates `FOR ALL USING (true) WITH CHECK (true)` policies for the anon role, i.e. **anyone with the (public) anon key can read, modify and delete** suppliers, cash sessions and settings, and likely other tables too. | `syncService.ts`, `supabase.ts`, `supabase_rls_patch.sql` |

| **F-7** | **[H]** | **Unvalidated IPC surface.** ~40 `ipcMain.handle` channels take `any` and pass straight to SQL repos or the filesystem (`image:save` takes an arbitrary source path; `dbQuery(channel, data)` in the preload API lets the renderer invoke *any* channel name). With `sandbox: false` the preload runs with Node access. Any XSS in the renderer becomes arbitrary DB write and file read. | `main.ts`, `preload.ts` |
| **F-8** | **[M]** | **Two DBs of truth and out-of-date reads.** `reloadFromDiskIfNeeded()` runs before **every** query, doing a `statSync` and possibly re-reading the whole file. It is a band-aid for the .NET API editing the same file (A-1). It is racy: a write between the stat and the reload loses the other process's changes. | `database.ts` |
| **F-9** | **[M]** | **Sync correctness.** `toValidUuid()` hashes unknown IDs with MD5 into fake UUIDs and rewrites `u000…` → `d000…`. The cloud ID differs from the local ID, so mapping is lossy and one-way. Pull "never overwrites pending rows", but there is no conflict policy beyond that. `isSyncInProgress` is a module-level boolean with no timeout; one hung request blocks syncing forever. The `.env` parser splits on `=` by hand and runs on every sync. | `syncService.ts` |
| **F-10** | **[M]** | **Login lookup is over-broad.** `LOWER(email) LIKE 'input%'` means `o` matches `owner@…`. `LOWER(role) = input` means typing `cashier` matches the first cashier. `auth:verify-pin` falls back to **all active users** when the operator is not found. | `main.ts` |
| **F-11** | **[M]** | **Cart rounding is inconsistent.** `addItem` rounds quantity to 3 dp and subtotal to 2 dp, while `setItemDiscount` does not round at all (`Math.max(0, qty*price − discount)`). Order-level discount is computed on the post-line-discount subtotal, but `getDiscountAmount()` also adds the line discounts again, so **line discounts can be subtracted twice** (subtotal already has them removed). Verify with a unit test. | `cartStore.ts` |
| **F-12** | **[M]** | **`localStorage.auth_token` is attached as a Bearer token** to a backend that never validates it. This is a false sense of security, and if real tokens are added later, `localStorage` is XSS-readable. | `apiClient.ts` |
| **F-13** | **[M]** | **Offline detection marks the API "offline" on any error**, including a 400 validation error. One bad request disables the API for 10 s and routes to the "local fallback". | `apiClient.ts` |
| **F-14** | **[M]** | **No Content-Security-Policy, no `will-navigate` / `setWindowOpenHandler` guards**, `sandbox: false`. | `main.ts`, `index.html` |
| **F-15** | **[L]** | `triggerAutoSync()` fires after every POST/PUT/DELETE and the main process also triggers it per IPC call, so a burst of edits starts many sync attempts. Debounce. | `apiClient.ts`, `main.ts` |
| **F-16** | **[L]** | A no-op `before-input-event` handler (dead code). Hardcoded shop details, a Sinhala/English mix, and a "Wasana Cake" footer baked into code. | `main.ts` |
| **F-17** | **[L]** | Roughly 35 `console.log` statements and 76 `as any` casts in `src/`. | across `src/` |

### 3.2 Future bugs

- **sql.js keeps the entire DB in memory and re-exports the entire file on every write.** Fine at 5 MB, a freeze at 200 MB. A year of orders with items, payments and stock movements across two branches will get there. This is the biggest scaling risk: the UI stalls during save.
- **Memory growth** in a long-running POS (days without restart): `stmt.free()` is manual, so one missed free leaks WASM memory. Large components also keep big derived arrays in state.
- **Big-bang components:** `ReportsPage` (3,774 lines), `InventoryPage` (3,488), `ExpensesPage` (1,679), `ProductsPage` (1,509) will produce merge conflicts, slow dev-server HMR, and re-render storms.
- **Electron 30 is end of life.** Electron supports only the latest 3 majors. Security fixes will no longer reach this version. Plan an upgrade.
- **Hard-coded Sri Lanka assumptions** (LKR, two branches, "Poojapitiya" in logic) block adding Branch 3 without code changes.
- **Receipt and printer code** (`printService.ts`, 563 lines) is hardware-specific with no abstraction. A new printer model means editing a 500-line file.
- **Installer ships the user's `cakeshop_local.db`** (`extraResources` copies `../database/cakeshop_local.db`) **as a template**. If your dev DB has real sales, real users and passwords, it goes into every customer's installer.

### 3.3 Code smells (frontend)

- **God components (>1,000 lines)** mixing data fetching, business rules, formatting, modals and styling. Seven files exceed 1,200 lines.
- **God file `orderRepo.ts` (1,151 lines)** and `syncService.ts` (936) with several unrelated responsibilities.
- **`any` everywhere:** IPC parameters, repo returns, `(window as any).electronAPI`. `electron.d.ts` exists but is bypassed by casts.
- **Duplicate business logic in three places:** login rules (React, Electron main, C# API), order-number generation (TS and C#), stock deduction (TS and C#), seed users (4 places).
- **Prop drilling plus global Zustand stores that hold derived values** (`getTotalAmount()` as functions rather than selectors).
- **Scripts littering the project root:** `test-auth.js`, `test_full_order_sync.js`, `scratch_*.js`, `view-db.js`, `seed-db.js`, … ad-hoc scripts named `test_*` that are not tests and some of which probably contain keys.
- **No lint or format config**, no ESLint, no Prettier, no Husky. `noUnusedLocals` is on, which is good.
- **Magic constants** (`'b0000000-0000-0000-0000-000000000001'`, `'T1'`) sprinkled across ≥20 locations.
- **Mixed UI libraries:** Ant Design, Tailwind and lucide, plus `@ant-design/icons`. This bloats the bundle.
- **`pg` (a Node Postgres driver) is a dependency of a desktop renderer project.** If it is bundled into the app, it is dead weight and a risk.

### 3.4 Frontend critical points (summary)

1. Remove all hardcoded credentials and offline-bypass logic (F-1).
2. Make order creation atomic and recompute totals in the main process (F-2, F-5).
3. Atomic DB writes and corruption protection (F-3).
4. Fix `app-images` path traversal (F-4).
5. Lock down IPC and Electron settings (F-7, F-14).
6. Tighten RLS; remove the service key from clients (F-6).

### 3.5 How to fix the frontend

**F-1 Auth.** Authenticate in exactly **one** place (the main process, or the API), with hashes only:
```ts
// main.ts – verify only against bcrypt hashes; no literals, no fallback
const ok = user.pin_hash?.startsWith('$2') && bcrypt.compareSync(pin, user.pin_hash)
```
Delete `PRESET_OPERATORS`, `validRolePasswords`, and the `886655`/`123456`/`843522` branches from both `LoginPage.tsx` and `main.ts`. Migrate existing plain-text DB values: on startup, hash any value not starting with `$2`. Match the user by **exact** email or user ID only, never by prefix or role. Add attempt throttling (e.g. 5 wrong PINs → 30 s lock).

**F-2 / F-5 Atomic order creation in the main process:**
```ts
db.batch((run) => {
  const order = recomputeFromDb(orderData, run)     // prices from products table, not renderer
  run('INSERT INTO orders ...', [...])
  for (const it of order.items) {
    run('INSERT INTO order_items ...', [...])
    run('UPDATE inventory SET quantity = quantity - ? WHERE product_id = ? AND quantity >= ?', [q, id, q])
    run('INSERT INTO stock_movements ...', [...])
  }
  run('INSERT INTO payments ...', [...])
  run('INSERT INTO sync_queue ...', [...])
})  // single BEGIN/COMMIT, single disk save
```
`db.batch` already exists in `database.ts`, so use it. Do the same for expense, stock-purchase and cash-session writes that touch several tables.

**F-3 Atomic file save:**
```ts
const tmp = dbPath + '.tmp'
fs.writeFileSync(tmp, Buffer.from(rawDb.export()))
fs.renameSync(tmp, dbPath)            // atomic on NTFS
```
Keep a rolling `.bak` copy (previous good file) and **never** auto-replace a non-empty DB with seed data. If the DB fails to open, rename it to `.corrupt-<date>` and ask the user.

**F-4 Path traversal:**
```ts
const root = path.resolve(app.getPath('userData'), 'images')
const target = path.resolve(root, decodedUrl)
if (!target.startsWith(root + path.sep)) return new Response('Forbidden', { status: 403 })
```

**F-7 IPC and Electron hardening:**
- Use `sandbox: true`, and keep `contextIsolation: true` and `nodeIntegration: false`.
- Remove the generic `dbQuery(channel, data)` from the preload API.
- Validate each handler's input with **zod** (`schema.parse(payload)`) and reject unknown fields.
- Add a CSP meta tag: `default-src 'self'; img-src 'self' app-images: data:; connect-src 'self' https://*.supabase.co`.
- `webContents.setWindowOpenHandler(() => ({ action: 'deny' }))` and block `will-navigate`.

**F-6 Supabase security:**
- Real RLS: add `tenant_id` / `shop_id` to rows, use Supabase Auth users and policies such as `USING (shop_id = (auth.jwt() ->> 'shop_id')::uuid)`. Drop `USING (true)` policies.
- Read the anon key only from env; remove the literals from source.

**F-11 Cart math:** make one pure function `calculateTotals(items, orderDiscount, taxRate)` in `src/lib/pricing.ts`, work in integer cents, unit-test it heavily, and have the main process use the same function (shared package).

**F-13:** only mark the API offline on network errors (`!error.response`), not on HTTP 4xx.

**Installer:** ship an **empty schema-only** DB (or none), never your dev DB. Remove the `extraResources` copy of `../database/cakeshop_local.db`, or generate a clean one in CI.

---

## 4. Cross-cutting architecture problems

### A-1 [C] Two writers for one SQLite file
The Electron main process (sql.js, in-memory, exports the full file on each write) and the .NET API (native SQLite) both open `database/cakeshop_local.db`. sql.js does **not** see the .NET changes until `reloadFromDiskIfNeeded()` re-reads the file, and its next `export()` **overwrites** whatever .NET wrote in between. **This is a silent data-loss bug.** The .NET API and the Electron main also both implement the same domain logic and both sync to Supabase (three sync paths).

**Pick one. Recommended:** make the **Electron main process the only owner** of the DB (switch from `sql.js` to `better-sqlite3`, which is native, supports WAL, real transactions and incremental writes) and **retire the .NET API** unless you need it for something else (such as a web or mobile client). If you keep .NET as a real server, run it as the only DB owner and have Electron talk to it over an authenticated channel, with no direct file access.

### A-2 Schema in four places
Single source of truth: SQL migration files (`migrations/001_init.sql`, `002_…`) with a version table, used by every runtime. The `MASTER_DB_VERSION` + "copy the master DB over" approach should go. Use `PRAGMA user_version` and ordered migrations.

### A-3 Sync design
Move to an **outbox pattern**: each business write inserts into `outbox` in the *same transaction*; a single sync worker drains it with exponential backoff and idempotency keys (`local_id` is already there, which is good). Use `updated_at` + `deleted_at` (soft delete) for conflict resolution. Remove the C# duplicate or the TS one.

---

## 4B. Where the logic lives — frontend logic vs backend logic

"Logic" here means business rules: calculations, validation, permissions and decisions. In this project they are **split across three layers** (React UI, Electron main process, .NET API) and many rules are duplicated. This section lists what each layer does today and where it should live.

### Frontend logic (React renderer, `CakeShopPOS/src`)

| Area | Logic currently in the UI | File(s) | Verdict |
|---|---|---|---|
| **Cart pricing** | Line subtotal (`qty × price − discount`), cart subtotal, line + order discount (percent/fixed), tax, total, change due, rounding to 2/3 dp | `store/cartStore.ts` | ⚠️ Fine as a *preview*. Bad as the *saved* value (see F-5, F-11) |
| **Payment** | `changeDue = max(0, cashTendered − total)`; builds the order payload with `subtotal`, `total_amount`, `change_given` and sends it to be saved | `features/pos/PaymentModal.tsx` | ❌ Saved numbers come from the UI |
| **Discount** | Percent → amount conversion (`subtotal × % / 100`), max limits on the input | `features/pos/DiscountModal.tsx` | ⚠️ Preview only; must be re-validated server-side |
| **Weight / unit conversion** | kg ↔ g, `price ÷ unit price → quantity`, stock cap × price | `features/pos/ProductQuantityModal.tsx` | ✅ OK in UI (pure helper), but move to a shared tested module |
| **Stock limits** | Clamp quantity to `current_stock` when adding to cart; block out-of-stock items | `store/cartStore.ts` | ⚠️ UX guard only; the real check must be in the DB write |
| **Reports / analytics** | Totals, average ticket, profit, margin %, growth %, `reduce`/`filter` over raw rows (~150 matches in `ReportsPage`, ~100 in `InventoryPage`) | `features/reports/*`, `features/inventory/*`, `OrdersPage`, `ExpensesPage` | ❌ Aggregation belongs in SQL |
| **Authentication** | Offline fallback login with hardcoded passwords/PINs, role-based password lists, preset operators | `features/auth/LoginPage.tsx` | ❌ Must not be in the client at all (F-1) |
| **Authorization (UI)** | Which tabs/buttons show for which role; mandatory opening-float modal before selling | `App.tsx`, `Layout.tsx` | ⚠️ OK for UX, but must be enforced in the backend too |
| **Offline / online handling** | Marks the API "offline" on any error for 10 s and falls back to local DB; triggers sync after each write | `api/apiClient.ts` | ⚠️ Works, but too coarse (F-13, F-15) |
| **SKU / barcode** | SKU generation, barcode-scanner key buffering | `lib/skuGenerator.ts`, `hooks/useBarcodeScanner.ts` | ⚠️ SKU uniqueness must be enforced by the DB |
| **Formatting / export** | Currency formatting, CSV export, image helpers | `lib/*` | ✅ Correct place for it |

### Backend logic

The backend has two parts: the **Electron main process** (the local "server" that the desktop UI actually uses via IPC) and the **.NET API** (`CakeShopAPI`).

| Area | Logic in the backend | File(s) | Verdict |
|---|---|---|---|
| **Sale creation** (.NET) | Idempotency by `LocalId`; looks up product prices; computes subtotal/total; deducts stock; writes stock movement; validates cash vs total; builds the payment | `OrderService.cs`, `OrderRepository.cs` | ✅ Right place, ❌ but not atomic, with weak validation (B-5, B-7, B-8) |
| **Sale creation** (Electron) | Inserts order, items, payments, stock decrement, stock movement, sync-queue row; **trusts totals sent by the UI** | `electron/db/repositories/orderRepo.ts` | ❌ Fake transaction; no recomputation (F-2, F-5) |
| **Order numbering** | `{terminal}-{date}-{seq}` generated in both TS and C# | `orderRepo.ts`, `OrderRepository.cs` | ⚠️ Duplicated; race-prone (B-6) |
| **Authentication** | PIN/password check, "last login" update, session token (GUID); duplicated in Electron IPC (`auth:login-email`, `auth:verify-pin`) | `AuthService.cs`, `main.ts` | ❌ Plain text + backdoors (B-2, F-1, F-10) |
| **Authorization** | None. No roles, no `[Authorize]`, no token validation | all controllers | ❌ Missing (B-3) |
| **Inventory** | Stock upsert, stock movements, low-stock queries, purchase recording (also creates an expense row) | `InventoryService.cs`, `inventoryRepo.ts` | ✅ Right place; needs guarded `UPDATE … WHERE qty >= @q` |
| **Reports** | Daily summary and analytics queries (SQL aggregation in Electron; in-memory aggregation in `ReportService.cs`) | `orderRepo.ts`, `ReportService.cs` | ⚠️ Electron side good (SQL); .NET side loads rows to memory |
| **Cloud sync** | Outbox queue, push to Supabase, full pull with pagination, UUID remapping (`toValidUuid`), conflict rule "pending rows are never overwritten"; also a separate C# sync worker | `syncService.ts`, `SupabaseSyncService.cs`, `ScheduledSyncService.cs` | ⚠️ Two sync engines (A-3, F-9) |
| **Backup** | `VACUUM INTO` snapshot, copy to Drive/external disk, retention cleanup | `BackupService.cs`, `ScheduledBackupService.cs` | ✅ Good approach; only runs while the API runs |
| **Persistence / schema** | Schema creation, migrations, seeding, master-DB copy on install | `database.ts`, `DatabaseInitializer.cs`, `*.sql` | ❌ Four copies (A-2); seeds dev data and credentials |
| **Hardware** | Receipt and voucher printing (ESC/POS), image storage, `app-images://` protocol | `printService.ts`, `imageService.ts` | ✅ Must be in the main process (needs Node/OS); fix traversal (F-4) |

### Which logic should live where (target)

| Rule | Frontend | Backend (Electron main / API) |
|---|---|---|
| Show total, change, discount preview while typing | ✅ calculate (shared pure function) | — |
| **Final** subtotal, discount, tax, total, change | ❌ never trusted | ✅ recompute from DB prices, validate, save |
| Stock availability | ⚠️ UX hint only | ✅ atomic guarded decrement; reject with 409 |
| Order number, idempotency, timestamps | ❌ | ✅ |
| Who may do what (roles, branch scope) | ⚠️ hide buttons | ✅ enforce on every call |
| Login / PIN / passwords | ❌ form only | ✅ hashed verification, throttling, token |
| Report aggregation (profit, margin, growth) | ❌ display only | ✅ SQL aggregation |
| Input validation | ⚠️ friendly messages | ✅ authoritative validation (zod / FluentValidation) |
| Formatting, CSV export, UI state | ✅ | — |
| Sync, backup, printing, file access | ❌ | ✅ |

**Golden rule:** the frontend may *calculate to show*, but the backend must *calculate to save*. Anything with a money, stock or permission consequence is decided in the backend. The frontend can be copied, modified or bypassed by anyone with access to the machine.

### Logic that is duplicated today (consolidate it)

| Rule | Copies |
|---|---|
| Login and password rules | `LoginPage.tsx`, `main.ts`, `AuthService.cs` |
| Order-number generation | `orderRepo.ts`, `OrderRepository.cs` |
| Stock deduction and stock movement | `orderRepo.ts`, `OrderService.cs` |
| Price / total calculation | `cartStore.ts`, `PaymentModal.tsx`, `OrderService.cs`, `orderRepo.ts` (trusts UI) |
| Seed users and credentials | `database.ts`, `DatabaseInitializer.cs`, `local_schema_sqlite.sql`, `schema.sql`, `LoginPage.tsx` |
| Cloud sync | `syncService.ts`, `SupabaseSyncService.cs`, Supabase client in `src/lib/supabase.ts` |

---

## 5. Improving quality with SOLID

The areas where SOLID is violated today and the concrete refactor for each:

| Principle | Violation found | Refactor |
|---|---|---|
| **S** — Single Responsibility | `OrderService.CreateSaleAsync` (idempotency + validation + pricing + stock + payment + persistence). `orderRepo.ts` (1,151 lines: orders, analytics, dashboards, reports). `ReportsPage.tsx` (3,774 lines: fetch + calc + chart + export + modals). `main.ts` (window, IPC, **auth logic**, seeds). | Split into small focused units: `SaleValidator`, `PricingCalculator`, `StockService`, `PaymentProcessor`, `OrderNumberGenerator`; `OrderQueries` vs `OrderCommands`, `AnalyticsRepo`; React: one page = container + `useXxxData()` hook + presentational components under ~250 lines; `main.ts` → `ipc/*.ts` modules and `AuthService.ts`. |
| **O** — Open/Closed | Payment methods are an `if CASH … else if CARD … else throw`. Adding QR or bank transfer means editing core sale code. Discount type handled by inline `if`. | Strategy pattern: `IPaymentProcessor { Method; Validate(); Process() }` registered in DI, so a new method is a new class. Same for discount rules and receipt printers. |
| **L** — Liskov | Mostly OK. `IRepositories.cs` bundles many methods so test fakes need to implement unneeded ones, and `ISyncService` has two overlapping entry points with different semantics. | Keep derived behaviour consistent; split fat interfaces (see ISP). |
| **I** — Interface Segregation | One `IRepositories.cs` file with large interfaces. `ElectronAPI` is a single 40-method interface used by every screen. | `IProductReader` / `IProductWriter`, `IOrderReader` / `IOrderWriter`; split `ElectronAPI` into `ProductsApi`, `OrdersApi`, `PrintApi`, `SyncApi`, each typed. |
| **D** — Dependency Inversion | Controllers depend on **concrete** services. Services depend on repos (good) but repos depend on concrete `SqliteConnectionFactory`. In TS, repos are module-level singletons (`export const orderRepo = {…}`) imported directly by `main.ts`; React reads `(window as any).electronAPI`. | .NET: `IAuthService`, `IOrderService`, …, and `IDbConnectionFactory`; register interfaces in DI. TS: make repos classes taking a `Database` in the constructor; create them in a composition root (`createApp()`); in React wrap `electronAPI` in a typed `PosGateway` provided via context, so components can be tested with a fake. |

**Practical order for refactoring (small safe steps):**
1. Write characterization tests for the sale flow *first* (section 6), so the refactor cannot change behaviour.
2. Extract `PricingCalculator` (pure functions) and use it from both cart and sale.
3. Introduce interfaces and DI, then the Unit of Work.
4. Split the biggest React pages one panel at a time.
5. Replace the payment `if/else` with strategies.

Rule of thumb for this codebase: **no file over ~300 lines, no function over ~40 lines, no `any` at a module boundary.**

---

## 6. Testing — what to use

Today: **no automated tests exist.** The `test_*.js` files are manual scripts. Introduce the following.

### Backend (.NET)
| Need | Tool |
|---|---|
| Unit tests | **xUnit** + **FluentAssertions** + **NSubstitute** (or Moq) |
| Integration (API + real SQLite) | **`WebApplicationFactory<Program>`** (`Microsoft.AspNetCore.Mvc.Testing`) with an in-memory/temp-file SQLite DB |
| Real-DB behaviour (if you move to Postgres later) | **Testcontainers** |
| Mutation testing | **Stryker.NET** (verifies the tests actually catch bugs) |
| Coverage | **coverlet** + ReportGenerator |
| API contract / load | **Bruno/Postman collections** in CI, **k6** for load |

**First tests to write:** idempotent replay of the same `LocalId` returns the same order; negative quantity is rejected; stock never goes below zero; concurrent sales of the last item (one succeeds, one gets 409); a failing payment leaves stock untouched; wrong PIN is rejected, and so is every old backdoor password.

### Frontend (Electron + React)
| Need | Tool |
|---|---|
| Unit and component | **Vitest** + **React Testing Library** + **@testing-library/user-event** |
| API mocking | **MSW** (Mock Service Worker) |
| Electron main/repos | Vitest on the repo classes with an in-memory SQLite (`better-sqlite3` `:memory:` or sql.js) |
| End-to-end (real app) | **Playwright** (`_electron.launch()`), which is the current best choice for Electron |
| Visual regression | Playwright screenshots (optional) |
| Lint / types | **ESLint** (+ `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-security`), **Prettier**, `tsc --noEmit` |
| Dead code | **knip** |

**First tests to write:** `cartStore`/`calculateTotals` (line discount + order discount + tax + rounding, which would catch F-11), the barcode scanner hook, `createOrderTransaction` rollback on failure, the `app-images` traversal guard, and one Playwright E2E of "log in → open float → scan item → pay cash → receipt printed".

### CI
GitHub Actions: `dotnet test` + `npm run lint && npm run test && npm run build`, plus **gitleaks** (secret scanning), `dotnet list package --vulnerable`, and `npm audit` / **Dependabot**. Target: coverage gate of ~70% on the pricing, stock and sync code first, not a vanity global number.

---

## 7. How to manage future improvement

**Phase 0 — Stop the bleeding (this week)**
- [ ] Rotate Supabase service_role key and DB password; purge from git history; add `gitleaks` pre-commit (B-1)
- [ ] Remove the dev DB from the installer (`extraResources`)
- [ ] Fix `app-images` path traversal (F-4)
- [ ] Decide the single DB owner (A-1) and stop running both writers concurrently

**Phase 1 — Make money safe (weeks 1–3)**
- [ ] Remove backdoor credentials, hash all PINs/passwords (B-2, F-1)
- [ ] Atomic sale with server-side recomputation (B-5, B-7, F-2, F-5)
- [ ] Atomic DB file write and corruption protection (F-3)
- [ ] Tests for pricing, stock and sale flow (section 6)

**Phase 2 — Foundations (weeks 3–8)**
- [ ] Real auth and roles; lock down IPC and Electron (B-3, F-7, F-14)
- [ ] Migration system; one schema source (A-2)
- [ ] Outbox-based sync with conflict rules and proper RLS (A-3, F-6)
- [ ] Move to `better-sqlite3` (WAL) if Electron owns the DB
- [ ] CI pipeline with lint, tests and secret scan

**Phase 3 — Maintainability (weeks 8–16)**
- [ ] Split god components and god files (section 5)
- [ ] DI and interfaces, payment strategies
- [ ] Typed IPC contract shared between main and renderer (e.g. `zod` schemas)
- [ ] Upgrade Electron, move .NET 8 → .NET 10 (if the API stays)
- [ ] Remove unused deps (`pg`, duplicate UI libs); delete `src/`, `CakeShopMobile/`, scratch scripts

**Process rules to adopt**
- **Branching:** trunk-based with short-lived feature branches; `main` protected, PRs need CI green + 1 review.
- **Conventional Commits** (already roughly followed) and **semantic-release** or changelog generation.
- **Definition of done:** tests for new logic, no `any` at boundaries, no secrets, file under 300 lines.
- **Architecture Decision Records** (`docs/adr/0001-single-db-owner.md`) so decisions like A-1 are written down.
- **Feature flags** for risky changes (new sync engine), and **staged rollout**: update one branch/terminal first.
- **Telemetry and logs:** structured logs (Serilog in .NET, `electron-log` in the app), plus **Sentry** for crash reporting, so you hear about failures before the shop owner does.
- **Back up and restore drills:** test restoring a backup monthly. A backup that was never restored is not a backup.
- **Keep a risk register** (this document's tables are a start) and review it each release.

---

## 8. Licensing — how to license this software

I am not a lawyer; use this as a starting point and have a solicitor confirm before selling.

**First decide the business model, then pick the license:**

| Your plan | Recommended license |
|---|---|
| **Sell or rent the POS to shops, keep the code private** (most likely for "Nexzt POS") | **Proprietary EULA** (end-user licence agreement). Put `Copyright © 2026 <your legal name/company>. All rights reserved.` in a `LICENSE` file, and show the EULA in the installer (NSIS supports `license:` in `electron-builder.yml`). Define: per-shop / per-terminal licence, no reverse engineering or redistribution, warranty disclaimer, limitation of liability, data/privacy terms, support terms. Optional: licence keys or activation tied to a terminal ID. |
| Free for anyone, maximum adoption | **MIT** or **Apache-2.0** (Apache adds an explicit patent grant). |
| Open source but stop competitors from taking it closed-source or hosting it as a service | **AGPL-3.0** (optionally with a paid commercial licence, "dual licensing"). |
| Source visible but not free for commercial use | **Business Source License (BSL 1.1)** or **PolyForm Noncommercial/Shield**. |

**Practical checklist (all models):**
1. **There is currently no `LICENSE` file.** Without one, the default legal position is "all rights reserved", but it is also unclear to others. Add one now.
2. **Third-party licences:** direct dependencies I saw are permissive (React, Electron, Ant Design, Zustand, axios, Supabase JS, sql.js, bcryptjs, `pg`, Swashbuckle, Microsoft.Data.Sqlite: MIT or Apache-2.0). **Fonts** (`@fontsource/poppins`, `noto-sans-sinhala`) are **SIL OFL**, which is fine to bundle. Generate a full report and ship it as `THIRD_PARTY_NOTICES.txt`: `npx license-checker --production --summary` (npm) and `dotnet-project-licenses` (NuGet). Check no transitive dependency is GPL/AGPL if you stay proprietary. MIT/Apache require keeping the copyright notice; the notices file covers that.
3. **Content you do not own:** the seed data contains real **brand names** ("Ritzbury" products, "Wasana Cake"), a real owner name, a real phone number and email, and product images. Do not ship these to other customers; replace with neutral sample data. Make sure you have the right to use any product photos.
4. **Trademarks:** "Nexzt POS" and "Supabase" logos/names: use the Supabase name only descriptively. Check that "Nexzt" is not already registered in your market if you plan to sell.
5. **Customer data and privacy:** you store staff and (potentially) customer data. Add a short privacy policy, and keep personal data out of logs and cloud backups unless needed. Check Sri Lanka's **Personal Data Protection Act (PDPA, No. 9 of 2022)** if you operate there, or GDPR if you sell to EU customers.
6. **Warranty disclaimer** ("provided as is") and **liability cap** in the EULA. This matters for a system that handles money.
7. **Code-signing certificate** for the Windows installer so customers do not see "Unknown publisher" warnings; this is not a licence matter but part of looking trustworthy.
8. If contractors or friends contributed, get **written copyright assignment or a contributor agreement** so you actually own what you ship.

**Suggested default for you:** a **proprietary per-shop EULA** now (add `LICENSE` and `THIRD_PARTY_NOTICES.txt`), and revisit open-sourcing later only if you choose to.

---

## 9. Appendix — quick reference

**Files with the most urgent problems**

| File | Why |
|---|---|
| `CakeShopAPI/CakeShop.API/appsettings.json` | Live secrets in git (B-1) |
| `CakeShopAPI/CakeShop.Application/Services/AuthService.cs` | Backdoors, plain-text auth (B-2, B-4) |
| `CakeShopAPI/CakeShop.Application/Services/OrderService.cs` | Non-atomic sale, no validation (B-5, B-7, B-8) |
| `CakeShopPOS/electron/main.ts` | Backdoor auth in IPC, loose login matching (F-1, F-10, F-7) |
| `CakeShopPOS/electron/db/repositories/orderRepo.ts` | Fake transaction (F-2, F-5) |
| `CakeShopPOS/electron/db/database.ts` | Non-atomic file save, auto re-seed, dev seed credentials (F-3, A-1) |
| `CakeShopPOS/electron/services/imageService.ts` | Path traversal (F-4) |
| `CakeShopPOS/src/features/auth/LoginPage.tsx` | Hardcoded credentials in the client (F-1) |
| `CakeShopPOS/src/store/cartStore.ts` | Possible double line discount (F-11) |
| `database/supabase_rls_patch.sql` | `USING (true)` policies (F-6) |
| `CakeShopPOS/electron-builder.yml` | Ships the dev database in the installer |

**Size hot-spots (lines):** ReportsPage 3774 · InventoryPage 3488 · ExpensesPage 1679 · ProductsPage 1509 · LoginPage 1303 · ProductQuantityModal 1303 · OrdersPage 1274 · AnalyticsDetailModal 1239 · orderRepo 1151 · syncService 936.

**Limits of this review:** static reading only; I did not build, run, or test the app, did not query the live Supabase project, and did not trace every code path in the very large UI pages. Findings marked as "verify with a test" (F-11 in particular) should be confirmed before you rely on them. Claims about the Supabase RLS rely on `supabase_rls_patch.sql` only; check the actual policies in your project.
