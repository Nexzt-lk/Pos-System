# B-1 secret incident runbook

Treat the committed database password and legacy service-role JWT as compromised. Removing text from the current branch does not revoke either credential and does not remove old copies.

## 1. Freeze and rotate before rewriting history

1. Pause deployments and ask every contributor to stop pushing. Record the freeze start, repository URL, affected project, credential types, and incident owner. Do not copy secret values into tickets, chat, logs, or this repository.
2. In Supabase Settings > API Keys, create a new named secret key for the API and a publishable key for desktop clients. Store the server secret in the deployment secret manager. Do not create or distribute another desktop service-role key.
3. Update the API deployment with `Supabase__Enabled=true`, `Supabase__Url`, and `Supabase__SecretKey`. Keep desktop sync disabled until RLS is reviewed; when enabled, provide only `NEXZT_SUPABASE_PUBLISHABLE_KEY` at runtime.
4. Disable the leaked legacy anon/service-role keys and revoke the legacy JWT signing key. Confirm the old key can no longer access the Data API.
5. Reset the database password in Supabase Database > Settings. Update only server-side consumers and connection pools.
6. Review API gateway, Auth, Postgres, Storage, Edge Function, webhook, and deployment logs from the earliest leaked commit through revocation. Record unexpected source IPs, destructive queries, new users/keys, exports, and policy changes. Preserve logs outside this repository.

For local API development, use .NET user-secrets:

```powershell
dotnet user-secrets set Supabase:Enabled true --project CakeShopAPI/CakeShop.API
dotnet user-secrets set Supabase:Url https://your-project.supabase.co --project CakeShopAPI/CakeShop.API
dotnet user-secrets set Supabase:SecretKey <new-server-secret> --project CakeShopAPI/CakeShop.API
```

Production values belong in the host secret manager or environment, never in JSON files, source control, desktop environment files, installers, logs, crash reports, or support bundles.

## 2. Audit deployment copies

Delete or replace old installers, release assets, CI artifacts/caches, extracted ASAR files, support bundles, copied repositories, backups containing source, and container images. The development SQLite database is no longer included by electron-builder. Run `node scripts/security-audit.mjs --artifacts` after every desktop build. A pass proves only that the scanner patterns did not find a server credential; it does not make a public client key privileged or repair RLS.

## 3. Coordinated Git history rewrite

Perform this only after revocation is verified and all pushes are frozen. Work from a fresh mirror clone, install `git-filter-repo`, and create `secret-replacements.txt` outside the clone. Add one line per revoked value using git-filter-repo replace-text syntax, for example `literal:<revoked-value>==>***REMOVED***`. Include the old database password, legacy service-role JWT, and legacy anon JWT. Never commit that file.

```powershell
git clone --mirror https://github.com/Nexzt-lk/Pos-System.git Pos-System-cleanup.git
Set-Location Pos-System-cleanup.git
git filter-repo --replace-text C:\secure\secret-replacements.txt --force
node C:\path\to\clean-worktree\scripts\security-audit.mjs --history
git push --force --mirror origin
```

The audit script must pass before the force push. Protect the rewritten default and release branches, then have GitHub Support purge cached views if exposed commits remain accessible. Each contributor must delete old clones and make a fresh clone; merging an old branch can restore the secrets. Recreate open pull requests from clean commits. Rotate any repository deploy keys or personal access tokens if access review shows they may also be exposed.

## 4. Close the incident

Confirm old API keys and the old database password fail, production uses the new named secret, desktop artifacts contain no server key, history scanning passes on every branch and tag, old releases and CI artifacts are removed, and the access review has an owner and resolution. End the push freeze only after collaborators acknowledge the fresh-clone requirement.
