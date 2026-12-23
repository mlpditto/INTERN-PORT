# Auth, registration & access requests

LIFF sign-in, enrollment code, Request Access, pre-register, and the admin end of those requests.

## How to get to it (user POV)

Intern: first open → Register / enrollment modal; Profile ▸ Request Access. Admin: Dashboard ▸ Access Requests; User Hub ▸ Pre-register.

## Scripts that drive it

- `deleted-user-ghost-qa` — a deleted users/{uid} lands on Register, never a 0-point ghost
- `require-registration-check` — every score / Beri / submit entry starts with requireRegistered()
- `listener-auth-race-qa` — quest_submissions listener waits for Firebase Auth (Firefox "Read denied" toast)
- `request-division-optional-qa` — Request Access asks for an optional Division, not a group
- `prereg-division-qa` — Pre-register: Division / Group / Also-in chips, code carries memberships
- `access-requests-one-surface-qa` — a pending request shows once (table), not again as a Kanban card
- `rules-open-collections.emu` (emulator, not CI) — `pre_users`: only an admin makes / edits a code, an intern claims an unclaimed one once, for themselves; nothing in `pre_users`, `side_quests`, `checkin_logs`, `quiz_feedback`, `poll_responses` opens without a sign-in
- `auth-link-qa` — a phone in LINE gets its `user_auth_links` link, so room / callable features do not answer "open the app from LINE first"
- `rules-users-registered.emu` (emulator, not CI) — the `users` rule "no CODE, no earning"

## What usually lies

- Background writers that `set(..., {merge:true})` on a missing user doc recreate the ghost; stub Firestore must report the doc as missing, not empty.
- The intern harness needs `window.userId` AND `window.myUserDoc`; with only one of them the page sits on the Register modal and every later selector is hidden.

## 🔗 Connect Google nudge (V101.483, owner pick C 2026-12-07)

- An intern whose `users/{id}` has no `googleLink` (and who is not in a Google browser session) sees a G badge with a pulsing amber ring on the header avatar, and a banner under the profile card: "Connect Google · iPad / PC".
- Badge tap = Info. While not connected, Info shows the Connect Google row at the top (out of the folded 🔗 Social), glowing.
- Banner Connect = `connectGoogleAccount()` (same 15-min link code as the Info row). ✕ hides the banner for 7 days on this device (`localStorage.gnHideUntil`); the badge stays until connected.
- When `googleLink` arrives (own-doc listener), the badge turns into a green ✓ with a burst of Google-coloured dots, the banner slides away, the ✓ shrinks away after 5 s into the connected seal (below), and the row goes back into Social.
- Connected look (owner pick A 2026-12-07): a connected intern (or a Google browser session) always has a small Google seal at the avatar's bottom-left (V101.484: moved off the bottom-right, where its ✓ covered the pts and the award badge sits) — 4-colour G ring with the green ✓ inside; tap = Info. If the link is removed, the seal goes and the nudge comes back. In Info the row reads "✓ Google connected" with the e-mail masked (first ≤4 letters + •••@domain) · ใช้บน iPad / PC ได้.
- `prefers-reduced-motion`: shown without animation. Code: `public/google-nudge.js` + `.css`, painted by `gnPaint(da)` in the own-doc listener. QA: `scripts/google-nudge-qa.cjs`.
