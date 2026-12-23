# 🪪 Profile change log (trigger V101.527, admin card V102.743)

Owner 2026-12-12: "User แก้ Profile ควรมี log ให้ ADMIN ทราบ". The security check that day found that an anonymous sign-in can link itself to another intern and edit that intern's non-point fields (see line-link-verify.md). Until stage A closes that, every profile edit leaves a record that admins can read.

## How to get to it (user POV)

- **Interns:** nothing changes. Editing a name, group, persona and so on works as before.
- **Admins:** Dashboard → the 🪪 Profile edits card under the 🎮 game card (`profile-log-admin.js`, V102.743). Header pills: 🪪 edits today, ⚠️ suspicious today. Chips: ทั้งหมด / ⚠️ · 1d / 7d / 30d; tap a row's 👤 name to see one user (✕ chip clears). A suspicious row: red left edge + ⚠️ whose hover lists the reasons. Empty window = "ยังไม่มีการแก้โปรไฟล์…" (the card stays visible so the admin sees the log is live); a failed read hides the card. Refreshes with the quizzes listener, at most every 5 minutes.

## Rules

- A Firestore trigger `logProfileChange` (`functions/profile-log.js`) runs on every **update** of `users/{userId}` and receives the editor's auth context. The database is in asia-southeast3, where Cloud Functions refuses Firestore triggers ("Trigger region 'asia-southeast3' is not supported"; found on the first deploy, 2026-12-12). So it runs as the Cloud Run service `profile-change-log-run` (asia-southeast1, private) behind the Eventarc trigger `profile-change-log` (asia-southeast3, `users/{userId}` updates with auth context).
  - Deploy it with `bash scripts/deploy-profile-log-run.sh` from a worktree of `origin/production` (not `firebase deploy`: the export only exists when `PROFILE_LOG_RUN=1`, so `firebase deploy` skips it).
  - The emulator test needs `PROFILE_LOG_RUN=1` in the shell for the same reason.
- It writes one `profile_change_logs` doc only when at least one **profile field** changed. Creates, deletes and points-only updates are not logged.
- These fields are not profile data and are never logged: `score`, `beri`, `infoPts`, `gm`, `beriShopUnlocked`, `activityBonusLastDate`, the `checkin*` counters, `lvSeen`, `eventStampsSeen`, `theme`, `preferredLanguage`, `socialDrafts`, `lastSeenAt` / `lastLoginAt` / `lastActiveAt` / `updatedAt`.
- These are also never logged: any field whose name looks secret (token / secret / password / passcode / apiKey), and a change in which only a timestamp moved.
- Each log doc holds:
  - `userId`: the user whose profile changed.
  - `changes`: `[{ field, before, after }]` per top-level field. Nested values are stored as JSON text. Values are cut at 300 characters, and at most 40 fields are kept.
  - `editorUid`, `editorType`: one of `anonymous` / `line` / `google` / `admin` / `server` / `unknown`.
  - `editorName`, `editorLinkUserId`, `editorVerified`.
  - `suspicious`, `reasons`, `targetName`, `at` (server time).
- **suspicious = true** when the editor is not a proven owner. `reasons` gives the cause:
  - `anonymous-no-link`: an anonymous sign-in with no link.
  - `unverified-link`: the link was written by the client and never proven (every LINE edit before stage A).
  - `unproven-link`: `linkLine` checked the link and could not prove it.
  - `link-to-other-user`: the editor's link points at a different user.
  - `google-no-link`: a Google sign-in with no link.
  - `unauthenticated` / `unknown-editor`: no known Firebase user.
- These editors are **not suspicious**:
  - an admin (the `admin` claim or the owner e-mail);
  - the server (admin SDK: the callables, scheduled jobs). Scheduled jobs arrive with the runtime service account's e-mail as the editor (`…-compute@developer.gserviceaccount.com`) and not as `service_account`, so any `*.gserviceaccount.com` editor counts as the server (V102.753; before it, the 00:05 decay → `decayLastDate` and the 00:15 hours sync → `internHours` alerted every night as `unknown-editor`);
  - a Google sign-in linked to this user (the link was made with a Connect Google code);
  - a LINE sign-in that `linkLine` proved for this user (stage A, `auth_link_verifications`).
- `firestore.rules`: admins read `profile_change_logs`; no client writes it, admins included.
- Indexes: (`userId` ASC, `at` DESC) and (`suspicious` ASC, `at` DESC).
- 🔔 Telegram alert (owner 2026-12-12, "ส่งเข้า Telegram"): `profileAlertDigest` runs every 10 minutes and sends the **suspicious** logs since its last run to the ADMIN Telegram chat (`functions/telegram.js`, secrets `TELEGRAM_BOT_TOKEN` / `TELEGRAM_ADMIN_CHAT_ID`).
  - One message per edited user, so several edits of one person within 10 minutes become one message ("· N edits").
  - Content: Bangkok time (range), the in-game nickname (`(no nickname)` if none), one `✏️ field: before → after` line per changed field (owner 2026-12-16, V102.753), the reasons, and the admin link.
    - A field changed twice in the window shows the first before → the last after. At most 8 field lines (`✏️ … +N fields`). Values are cut at 40 characters; a missing value is `∅`.
    - An object shows only its changed top-level scalars: `✏️ internHours: total 32 → 40, onSite 39.72 → 48.74, days 4 → 5` (no daily list, no timestamps). Stored values are cut at 300 characters, so a cut JSON text is read for its top-level scalars.
    - A personal field (phone, e-mail, real / display name, address, ID card, licence, birthday, LINE id, picture, timeName, …) shows `(hidden)`, never its value. Any value that looks like a phone, an e-mail or a LINE user id is `(hidden)` too, whatever its field.
  - Never: a personal value, the userId (for LINE users it is the LINE ID), phone, e-mail or display name. No LINE, no mail.
  - Its last position is `system_state/profileAlertDigest.lastAtMs` (no client rule). Nothing new → no message.
  - Before stage A's switch, a LINE intern who has not reopened the app since V101.526 still shows as `unverified-link`, so their own edits also alert.

## Scripts that drive it

- `scripts/profile-log-check.cjs` (CI) checks:
  - the field filter;
  - before → after values;
  - every editor type;
  - that impersonation is flagged suspicious both before stage A (`unverified-link`) and after it (`unproven-link`);
  - that a proven owner, an admin and the server are not flagged;
  - the trigger, rule and index wiring;
  - the Telegram digest: one message per user, time / nickname / field names / reasons only, never a value or the userId, no repeat, suspicious only, Telegram only.
- `scripts/rules-profile-log.emu.cjs` (emulator: firestore, auth and functions) checks the real path: an anonymous sign-in links itself to a victim and edits the victim's name, the trigger logs it as suspicious, an admin can read the log, and the attacker can neither read nor write it.
- `scripts/profile-log-qa.cjs` (admin card, HP-CC-INT-ADMIN): admin.html wiring (card under 🎮, script `?v=`, refresh hook) + the real `profile-log-admin.js` on a fake db: list query shape (at ≥ window, `orderBy at desc`, limit 200) and the midnight count query; pills; ⚠️ chip re-reads on the `(suspicious, at)` index, a 👤 tap on the `(userId, at)` index, ⚠️ under a user filter is client-side with no re-read; reasons in the ⚠️ title; truncation; empty line; failed read hides

## What usually lies

- The emulator sends a fake principal (`fake-auth-id@…`). `editorUid` and `editorType` are therefore checked live after deploy, with throwaway test docs, and not in the emulator.
- Before stage A's rules switch, every LINE intern's own edit is also `suspicious` (`unverified-link`), because no link is proven yet. After `linkLine` has run for them, their edits stop being flagged.
- The trigger runs after the write and cannot block it. It records the edit; it does not prevent it.
- Combined filters: 👤 ∧ ⚠️ queries only `userId ==` server-side and filters `suspicious` in the page — a missing-index error here means someone "improved" the query into a third composite filter.
- The today pills come from their own `at ≥ midnight` query (limit 500), not from the visible list — a 1d/7d chip never changes them.
- Before GAME's function is deployed the collection is empty: an empty card is correct, not a broken read (a broken/denied read hides the card instead).
