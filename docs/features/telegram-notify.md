# 🔔 Telegram alerts for interns (intern V101.458 / admin V102.734)

รับแจ้งเตือนทาง Telegram — an intern who wants it links the bot **@MLPint_bot** ("MLP-INT") from the app. From then on their own notifications come on Telegram **instead of** LINE. When the Telegram send fails, the same notification goes to LINE as before. Nobody else changes: an intern who never links keeps exactly today's LINE pushes.

ผู้ที่เชื่อมแล้วจะได้รับแจ้งเตือนทาง Telegram แทน LINE · ส่ง Telegram ไม่สำเร็จ → ส่ง LINE แทนอัตโนมัติ · คนที่ไม่เชื่อม ได้ LINE เหมือนเดิมทุกอย่าง

## Owner decisions (2026-12-04)

- Linked intern: Telegram **instead of** LINE (pick ก.) — saves the LINE OA quota (300 a month). A failed Telegram send (error, bot blocked, not linked) falls back to LINE automatically.
- All four personal notifications: admin review reply (`notifyOnReviewMessage`), admin edit of a note (`notifyOnAdminEdit`), the admin's quiz reminder (`notifyQuizReminder`), the last-hour quiz deadline (`notifyQuizDeadlines`, personal bubble). The LINE group digest (`notifyQuizDigest`) stays as it is — it is a group message, not a personal one.
- LINE sign-in stays. No sign-in or app opening from Telegram (a later idea, not in this feature). No Lark.
- A new bot, separate from the admin-alerts bot (`functions/telegram.js`) and the 🐺 Werewolf bot. The owner created it: **@MLPint_bot**.
- Plan: `plans/telegram-notify-plan.md` (approved 2026-12-04).

## How to get to it (user POV)

1. App ▸ profile ▸ **Info** ▸ ⚙ (top right) ▸ under "Opt out of LINE notifications": **🔔 Telegram alerts · รับแจ้งเตือนทางเทเลแกรม · 텔레그램 알림** — `Instead of LINE` — **Link**.
2. Link asks the server for a one-time code and opens `https://t.me/MLPint_bot?start=<code>` (in LINE: the outside browser / Telegram app).
3. In Telegram, tap **Start**. The bot answers **เชื่อมแล้ว ✓** (in the intern's language: TH / KR / EN). Back in the app the row turns green: `✓ Linked · เชื่อมแล้ว · 연결됨` — **Unlink**.
4. To stop: **Unlink** in the app, or send `/stop` to the bot. Either way the bot says so and the notifications go to LINE again.

A wrong, expired (over 10 minutes) or already-used code: the bot answers "This code cannot be used" (ใช้รหัสนี้ไม่ได้) and nothing is saved — tap Link again.

Admin: the Users list shows **✈️** after the name of each intern who linked, and the Users header shows **✈️ n** (hover: `Telegram linked: n`; hidden at 0). No chat id is ever shown.

## Rules

- **Who gets Telegram:** only an intern whose `tg_links/{lineUserId}` exists **and** the bot token is set. Everyone else: the LINE push, byte-for-byte as before (pinned by `scripts/tg-notify-check.cjs`, which runs the real callables).
- **Fallback:** any Telegram failure → the LINE push runs exactly as it would have. A 403 (the intern blocked the bot) or "chat not found" also **unlinks** them (✓ goes off), so later notifications go straight to LINE.
- **The LINE opt-out still wins:** an intern with "Opt out of LINE notifications" on gets no review reply / deadline push on either channel (as today). Unchanged behaviour: the admin edit and the reminder never checked it and still do not.
- **Deadline push and the LINE quota:** the monthly-quota stop (90 %), the 15-a-day cap and a LINE rate-limit stop only the **LINE** pushes. Telegram pushes are not counted against LINE (`line_usage` and the daily cap only count LINE). Quiet hours (22:00–07:00) apply to both.
- **What the Telegram text says** (the intern's language, then the app link on the last line):
  - review reply: `💬 แอดมินตอบรีวิว` · admin name · state (⭐ / 🚀 / 🔄) · "open the app to read it". **Not** the review text (it is about a case), **not** the bonus points or stars.
  - admin edit: the LINE altText — header + the note's title + how many fields changed. Not the reason, not the note.
  - quiz reminder: title · 📚 quiz · the admin's reminder text.
  - deadline: `⏰ คุณยังมี Quiz ที่ไม่ได้ทำ` + one line per quiz (name · time left · closes). No Beri line.
- **No HN / patient data / scores on Telegram** (same rule as the admin alerts — the chat is not end-to-end encrypted). On top of the choices above, every Telegram text passes `scrub()`: `HN 123…` → `HN ***`, Thai ID numbers, phone numbers and any run of 6+ digits → `***`.
- **What is stored:** `tg_links/{lineUserId}` = `{ chatId, userId, linkedAtMs }` (also under the raw LIFF id when it differs, because the review reply / admin edit address that id) and `users/{id}.tgLinked` (+ `tgLinkedAtMs`). **No** Telegram username, name or phone. One chat ↔ one intern: linking a chat that was linked to someone else unlinks them.
- **Codes:** `tg_link_codes/{code}` = `{ userId, ids, authUid, createdAtMs, expiresAtMs, used }`; 10 characters (no 0/O/1/I), valid 10 minutes, one use. Only a signed-in intern with a `users` doc gets one.
- **Firestore rules:** `tg_link_codes` and `tg_links`: no client read or write at all (intern or admin page). `users.tgLinked` / `tgLinkedAtMs`: not writable by the intern (create or update) — only the server sets them. Emulator test: `scripts/rules-tg-notify.emu.cjs`.
- **Webhook:** `tgNotifyBot` answers 403 to anything without the `X-Telegram-Bot-Api-Secret-Token` header equal to `TELEGRAM_NOTIFY_HOOK_SECRET` (and to every request while that secret is unset); after the check it always answers 200 so Telegram does not retry a bad update forever. Group chats are ignored. The token is never logged (it is in the request URL).

## How it is built

- `functions/tg-notify.js` (no dependencies; Firestore, clock and HTTP are passed in): `issueCode`, `handleUpdate` (`/start <code>`, `/start`, `/stop`, anything else = a help line), `unlinkUser`, `unlinkChat`, `notifyIntern`, `scrub`.
- `functions/index.js`:
  - callables `tgLinkCode`, `tgUnlink`; webhook `tgNotifyBot` (onRequest, same pattern as `wolfBot`);
  - `notifyIntern(lineUserId, { tag, text, url, line })` — `line` is the old LINE push moved into a closure without changes; it runs when the intern is not linked or Telegram fails;
  - the four notifications call it; `runQuizDeadlines` uses `quizDeadline.buildPersonalText()` (`functions/quiz-deadline.js`) for the Telegram copy.
- Secrets (declared, created by the owner): `TELEGRAM_NOTIFY_TOKEN` (the four notifications, `tgUnlink`, `tgNotifyBot`), `TELEGRAM_NOTIFY_HOOK_SECRET` (`tgNotifyBot`).
- Bot username: the constant `TG_NOTIFY_BOT = 'MLPint_bot'` in `public/index.html`. Set it to `''` and the row disappears (nothing else changes).
- Intern UI: `#pi-tg-row` inside `#pi-settings`; `renderTgRow(d)` paints it from the users doc; while waiting for Start a users-doc listener (max 10 min) turns it ✓. Admin UI: `userTgMarkHtml(d)` in the Users row, `renderUserTgCount()` → `#user-tg-count`.

## After merge (owner / MLP-INT-GM)

See `docs/OWNER_ACTIONS.md` § TG-NOTIFY. In short: set the two secrets → deploy rules + functions → `setWebhook` with `secret_token` → try it on one account.

## QA

- `scripts/tg-notify-check.cjs` — code issue / expiry / reuse / wrong code, `/start` links, `/stop` + `tgUnlink` unlink, blocked → unlink, linked → Telegram only, Telegram failure → LINE, unlinked → LINE unchanged (the real three callables run in vm), webhook 403 without the secret, no HN / patient / score text in Telegram.
- `scripts/quiz-deadline-check.cjs` (section J) — the real `runQuizDeadlines`: linked → Telegram, not LINE, not counted against the cap; quota critical → Telegram still goes; 403 → LINE + unlinked.
- `scripts/tg-notify-ui-qa.cjs` — the profile row (hidden without the bot / sign-in, Link → t.me, ✓ Linked · Unlink, 390 + 320 px) and the admin ✈️ + count.
- `scripts/rules-tg-notify.emu.cjs` — emulator only (not in CI).
