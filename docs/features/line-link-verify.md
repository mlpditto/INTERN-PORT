# Server-proven LINE link (stage A: dual-write V101.526, switch V101.539)

Owner 2026-12-12, "ทำขั้น A ก่อน". Every LINE intern signs in to Firebase **anonymously**; the page then writes `user_auth_links/{authUid}.effectiveUserId` to say which user it is. The rules (`hasAuthLinkToUserId`, `isSelfOrLinked`) and the server callables (`awardAct`, `roomAct`, `cerealAct`, `nikaAsk`, `tgNotify`) trust that doc. Today any signed-in client can write any userId there, so it can act as another intern (read their doc, edit their non-point fields, play / earn as them).

Stage A makes the **server** prove the link with the LINE ID token:

1. **Dual-write (this release, V101.526).** After the page writes its link as before, it calls `linkLine({ idToken, effectiveUserId })` (fire-and-forget). The server checks the token with LINE (`api.line.me/oauth2/v2.1/verify`, channel 2008959998, the same check as the certificate download) and records:
   - `auth_link_verifications/{authUid}`: `authUid`, `lineUid`, `askedUserId`, `userId` (null when unproven), `verified`, `reason`, `provider`, `at`. No client rule, so only the server writes or reads it. The stage-A counts come from here.
   - `user_auth_links/{authUid}` (merged): `verified`, `verifiedUserId`, `verifiedLineUid`, `verifiedAt`.
   - custom claim `lineUid` on the Firebase user (any existing claim such as `admin` is kept).
2. **Count (2-3 days later).** Report the number of active links that are proven or unproven to the owner before any rule changes.
3. **Rules switch (V101.539, owner OK on the numbers first).**
   - Only Google sign-ins (Connect Google code path) and admins can write `user_auth_links`. A LINE (anonymous) sign-in cannot, not even its own doc; `linkLine` writes it (also `displayName`, `pictureUrl`, `providerId`, `lastSeenAt`, which the page used to write).
   - A link counts in the rules (`linkTrusted()`) only for a Google sign-in, or when `verified == true` and `verifiedUserId == effectiveUserId`. The callables `awardAct`, `roomAct`, `cerealAct`, `nikaAsk`, `testerClaim`, `tgNotify` use the same test (`functions/trusted-link.js`); an untrusted link gets "Open the app from LINE first".
   - The page waits for `linkLine` at boot and in `ensureAuthLink` (the rules need the link right after).
   - Order: report counts (`scripts/line-link-reconcile.cjs`) → owner OK → save the live ruleset name → deploy `linkLine` + the callables + rules → `line-link-reconcile.cjs --apply` (resets any `verified: true` a client wrote during dual-write) → merge the page.
   - Rollback: release the saved ruleset again; the old page still writes its own link.

## How to get to it (user POV)

Dual-write (V101.526): nothing changes on screen. A failed or slow `linkLine` call only logs a console warning.

After the switch (V101.539): boot waits for `linkLine` (about one server call). An intern whose link cannot be proven (`pre_users` / display-name fallback, expired LINE token) cannot open their own data or play online until an admin adds their LINE account to `linkedLineUserIds`, or they re-open the app from LINE.

## Rules

- A link is **proven** when the asked `effectiveUserId` equals the LINE account (`reason: 'self'`), or when `users/{effectiveUserId}.linkedLineUserIds` lists the LINE account (`reason: 'linkedLineUserIds'`, the admin's merge list).
- Anything else is **unproven** (`reason: 'unproven'`). This covers the page's own `pre_users` and display-name fallbacks, because a client can write `pre_users` and pick its own display name. Before the switch, an admin adds the LINE account to that user's `linkedLineUserIds`.
- An expired or forged ID token gets `unauthenticated` ("LINE login expired"). The page's own link write is unchanged.
- A call with no Firebase sign-in gets "Login required".
- Only anonymous sign-ins inside LIFF call it (a Google browser session has no LINE ID token).

## Scripts that drive it

- `scripts/link-line-check.cjs` (CI): `functions/link-line.js` runs on an in-memory DB. It checks the self, merge-list, unproven, forged-token and no-login cases, that existing claims are kept, and that the page calls `linkLine` after its own write.
- `scripts/rules-line-link.emu.cjs` (emulator): fails on the production rules at its first step (an anonymous sign-in links itself to the victim) and passes on the switch rules: no anonymous link writes (even a forged `verified: true`), unproven or mismatched links open nothing, proven and Google links work.
- `scripts/link-line-check.cjs` also checks `functions/trusted-link.js` and that each callable reads the caller through it; `award-act-check` refuses an unproven link.
- `scripts/line-link-reconcile.cjs` (manual): counts LINE links proven / unproven / no record (and active in 14 days); `--apply` only with the owner's OK.

## What usually lies

- `liff.getIDToken()` can return an expired token on a long-open LIFF view. The call then fails. Re-opening the app from LINE gets a fresh one, and `ensureAuthLink` retries on the next online game.
- During dual-write a client can still write `verified: true` into its own `user_auth_links` doc. Only `auth_link_verifications` (server-only) counts. `scripts/line-link-reconcile.cjs --apply` resets those right after the rules switch.
- Custom claims reach the client token only on its next refresh (≤ 1 h). Nothing reads `lineUid` yet.
