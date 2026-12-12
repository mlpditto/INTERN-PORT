# 🪪 Profile change log

Every edit of a `users/{userId}` profile field leaves a trace the admin can read (owner 2026-12-12 "User แก้ Profile ควรมี log ให้ ADMIN ทราบ" — the stop-gap while impersonated writes are still possible, see the anti-cheat work). A server-side trigger (GAME's side) writes `profile_change_logs`: `userId`, `changes[{field, before, after}]` (profile fields only, values cut at 300 chars, token/secret/password/key field names dropped, no points/counters/timestamps), `editorUid`, `editorType` (`anonymous`/`line`/`google`/`admin`/`server`/`unknown`), `suspicious` + `reasons[]` (e.g. `unverified-link`, `link-to-other-user`, `anonymous-no-link`), `editorLinkUserId`, `editorVerified`, `targetName`, `editorName`, `at`. Rules: admin read only, no client writes. Composite indexes `(userId, at desc)` and `(suspicious, at desc)` (declared in GAME's PR).

Before step A of the anti-cheat plan deploys, every LINE/anonymous edit is `suspicious` (no verified link exists yet) — the reasons say why.

## How to get to it (user POV)

Admin: Dashboard → the 🪪 Profile edits card under the 🎮 game card (`profile-log-admin.js`, V102.743). Header pills: 🪪 edits today, ⚠️ suspicious today. Chips: ทั้งหมด / ⚠️ · 1d / 7d / 30d; tap a row's 👤 name to see one user (✕ chip clears). A suspicious row: red left edge + ⚠️ whose hover lists the reasons. Empty window = "ยังไม่มีการแก้โปรไฟล์…" (the card stays visible so the admin sees the log is live); a failed read hides the card. Refreshes with the quizzes listener, at most every 5 minutes.

## Scripts that drive it

- `profile-log-qa` — admin.html wiring (card under 🎮, script `?v=`, refresh hook) + the real `profile-log-admin.js` on a fake db: list query shape (at ≥ window, `orderBy at desc`, limit 200) and the midnight count query; pills; ⚠️ chip re-reads on the `(suspicious, at)` index, a 👤 tap on the `(userId, at)` index, ⚠️ under a user filter is client-side with no re-read; reasons in the ⚠️ title; truncation; empty line; failed read hides

(The server trigger, rules and indexes are covered by GAME's scripts, named in their area file.)

## What usually lies

- Combined filters: 👤 ∧ ⚠️ queries only `userId ==` server-side and filters `suspicious` in the page — a missing-index error here means someone "improved" the query into a third composite filter.
- The today pills come from their own `at ≥ midnight` query (limit 500), not from the visible list — a 1d/7d chip never changes them.
- Before GAME's function is deployed the collection is empty: an empty card is correct, not a broken read (a broken/denied read hides the card instead).
