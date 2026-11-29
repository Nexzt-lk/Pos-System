# Account passwords and legacy reset

New accounts use a username, an owner/cashier/staff role and a password of 6�1024 characters. PIN login is disabled. Passwords are salted PBKDF2-HMAC-SHA256 hashes. Login attempts are throttled and audited.

Existing accounts and business data remain in place. Older accounts marked `credential_reset_required` must receive a new password before they can log in. The previous email value remains their login name until an owner creates a new username account. Stop the POS and API, then run from `CakeShopPOS`:

```cmd
node scripts/reset-credentials.cjs "C:\absolute\path\cakeshop_local.db" "exact-user-id"
```

Type `STOPPED` and enter a new password twice. This utility modifies only the database path you provide. For a visible password prompt, add `--show-input` and keep the terminal private.

Owner account deletion deactivates the account so its historical sales and audit records remain attributed. An owner cannot delete their own account or t
he last active owner of a shop.
