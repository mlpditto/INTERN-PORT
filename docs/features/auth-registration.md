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

## What usually lies

- Background writers that `set(..., {merge:true})` on a missing user doc recreate the ghost; stub Firestore must report the doc as missing, not empty.
- The intern harness needs `window.userId` AND `window.myUserDoc`; with only one of them the page sits on the Register modal and every later selector is hidden.

## 🔗 Connect Google nudge (V101.481, owner pick C 2026-12-07)

- An intern whose `users/{id}` has no `googleLink` (and who is not in a Google browser session) sees a G badge with a pulsing amber ring on the header avatar, and a banner under the profile card: "Connect Google · iPad / PC".
- Badge tap = Info. While not connected, Info shows the Connect Google row at the top (out of the folded 🔗 Social), glowing.
- Banner Connect = `connectGoogleAccount()` (same 15-min link code as the Info row). ✕ hides the banner for 7 days on this device (`localStorage.gnHideUntil`); the badge stays until connected.
- When `googleLink` arrives (own-doc listener), the badge turns into a green ✓ with a burst of Google-coloured dots, the banner slides away, the ✓ fades after 5 s, and the row goes back into Social.
- `prefers-reduced-motion`: shown without animation. Code: `public/google-nudge.js` + `.css`, painted by `gnPaint(da)` in the own-doc listener. QA: `scripts/google-nudge-qa.cjs`.
