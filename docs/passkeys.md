# Passkeys

Signing in with a fingerprint, a face, a PIN or a security key. It stands next to
the password, Google and the code from an e-mail, and replaces none of them.
Supabase keeps the public part of the key and calls the feature
[experimental](https://supabase.com/changelog/46458-passkeys-for-supabase-auth-beta).

A member adds and removes passkeys in the settings. The sign-in form offers them
where the browser can use them.

## Switching it on

1. Supabase, Authentication, Passkeys: on, with the relying party ID
   `backpackerportal.com` and the origin `https://www.backpackerportal.com`.
2. Build the site. Without the first step the button only ends with an error.

To go back, set `VITE_PASSKEYS=0` and build again. Members then sign in as before, and their
passkeys wait in Supabase.

**Never change the relying party ID.** Every saved passkey belongs to it and
would stop working.

## What it means for the administration

A passkey counts as the first step only. An administrator who paired an
authenticator app still needs its code before the database gives the rights.
`tests/e2e/signed-in-passkeys.spec.ts` checks it.

## Good to know

- A new password does not remove passkeys. Somebody who fears for the account
  should remove the ones they do not know in the settings.
- An account deleted in the settings loses its passkeys with it.
- Previews and localhost cannot use the passkeys of the live site: another
  address is another relying party.
