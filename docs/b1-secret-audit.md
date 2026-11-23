# B-1 secret audit — 2026-11-14

## Completed locally

- Removed the live database connection string, database password, project URL, legacy service-role JWT, and legacy anon JWT from tracked configuration and source files.
- Current tracked-file scan passes: `node scripts/security-audit.mjs`.
- Rebuilt desktop and API outputs pass: `node scripts/security-audit.mjs --artifacts`.
- The rebuilt desktop output contains no retired project reference, JWT, connection-string password, or service-role marker.
- Desktop runtime accepts only an `sb_publishable_` key. API runtime accepts only an `sb_secret_` key and only when sync is explicitly enabled.
- Removed both installer copies of the development SQLite database. No `.db` file is tracked.
- Added a CI job that scans full Git history and generated desktop artifacts.

## Confirmed exposure

- The exact legacy service-role JWT and database password occur in 55 commits reachable from current repository refs.
- The repository has three remote branches and one tag that must be included in the rewrite.
- `node scripts/security-audit.mjs --history` correctly fails on the connection-string password and legacy service-role JWT.

## External actions still required

- Supabase key creation, legacy-key deactivation, legacy JWT-key revocation, database-password reset, and access-log review require project-owner access. No Supabase management credential is available in this environment.
- GitHub releases, Actions artifacts/logs/caches, forks, cached commit views, pull-request refs, contributor clones, deployed folders, support bundles, backups, and previously distributed installers require repository/deployment-owner review. GitHub CLI is not installed or authenticated here.
- The coordinated history rewrite and force push must wait until revocation is verified and contributors confirm the push freeze. Follow `docs/secret-rotation-and-history-rewrite.md`.

Do not place replacement credentials in this audit, an issue, a commit, or chat. Record only key IDs/names and rotation timestamps in the incident record.
