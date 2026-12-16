# 📲 iPad Quiz · take a quiz on an iPad, signed in with Google (round 1A, V101.493)

Owner 2026-12-07 (doc approved 2026-12-08): "วางแผนให้ user พยายามใช้ iPad ทำ Quiz … ให้ user login with Google นอกจาก LINE ได้อีกทาง". Round 1A = the iPad path for accounts that already exist (LINE first, then Google) + cheat signals that work on a touch screen. Round 2 (sign up with Google, no LINE at all, each request approved by an admin) is a separate doc.

What already exists and is reused, not rebuilt:
- **Connect Google** (V101.16, [auth-registration](auth-registration.md)): Personal Info → Social → Connect writes a one-time `web_link_codes/{code}` (15 min); `?link=CODE` in a browser → Google sign-in → `user_auth_links/{googleUid}` points at the same account. After that, Google on the plain site URL opens that account.
- **The quiz runner** is already 760 px wide on a tablet (`quiz-user-focus.css`); game popups got the tablet zoom in V101.457 ([ipad](ipad.md)). The quiz runner is not zoomed in 1A.
- **`cheat-detector.js`**: tab hidden, window blur, copy / paste / right-click blocked, fullscreen exit, mouse leaving the popup → `quiz_attempts/{quizId}_{userId}.cheatMonitoring`, risk score / label. Fullscreen and mouse never happen on an iPad, so an iPad attempt today can only score from "tab hidden" and "blur".

## How to get to it (user POV)

1. **On the phone (in LINE)**, a quiz card that can be started (Start / Resume) shows one line under its button: `📲 Do it on an iPad · ทำบน iPad`. Done or locked cards do not.
2. Tap it → a sheet with a **QR code** + the link + 15:00 countdown: "Scan with the iPad camera · สแกนด้วยกล้อง iPad". The QR is the existing `?link=CODE` URL, with `&quiz=<quizId>` added.
3. **On the iPad**, the camera opens Safari → "🔗 Connect Google to <name>" → Continue with Google → ✅ → **Open the quiz** goes straight to that quiz's start card (not the home page).
4. Next time on the iPad: open the site (or the 📌 Home Screen icon) → Continue with Google → home, no QR needed.
5. An account that already has Google connected: step 2 shows the QR of the plain quiz link (`?quiz=<quizId>`), no code is written.
6. On an iPad (or Android tablet) the same card shows one line instead of 📲: `🛡 Leaving the quiz, split screen and copy are recorded · การออกจากหน้า แบ่งจอ และคัดลอก จะถูกบันทึก`.

## Rules

- R1. The 📲 line shows on a **phone** only (iPhone, Android phone, or an unknown touch screen whose short side is < 700 px); on an iPad / tablet / PC it is not shown.
- R2. A QR code is good for **15 minutes and one use** (same as Connect Google; same rules in `firestore.rules`, no new collection). An expired / used code shows the existing ⌛ card.
- R3. `&quiz=<id>` only opens that quiz's **card** (scrolled to and outlined, as a shared quiz link already does); the quiz is not started for the user. A quiz the account cannot see (other group, closed) shows the normal home page with a toast "This quiz is not open for you · ควิซนี้ยังไม่เปิดให้คุณ"; a quiz already done shows its card with the results, as today.
- R4. **Google sign-in from the 📌 Home Screen app** (iPad / iPhone): uses `signInWithRedirect`, because a popup from a Home Screen app opens a separate Safari that never returns. In Safari / Chrome it stays `signInWithPopup` (as now). If the redirect comes back with no user, the card says "Open this page in Safari to sign in · เปิดใน Safari เพื่อเข้าสู่ระบบ".
- R5. **New cheat signals**, recorded only while a quiz is open, like the existing ones:
  - `split_view`: the page is narrower than **85 %** of the screen width (iPad Split View, Stage Manager window made smaller) — one event per time it goes narrow, with the width, also when the quiz starts already narrow; `split_view_end` when it is wide again, with the seconds. Touch devices only (iPad / iPhone / Android): a PC window is resized all the time and is never counted.
  - `away_total_sec` (`summary.awayTotalSec`): the sum of seconds the page was hidden or blurred (one number, not only the count); hidden and blurred at the same time (switching apps) count once; a ⏸ break does not count.
  - `device` (`summary.device`): one of `iPad · iPhone · Android tablet · Android phone · PC` + `LINE · Safari · Home Screen · other browser`, written once at the start of the attempt. iPadOS Safari says "Macintosh"; touch points > 1 is counted as iPad.
- R6. Risk score: `split_view` counts **3** (it is how a second app is used side by side), the rest unchanged (tab hidden 2, blur 1, copy/paste 3, fullscreen exit 4, mouse 1). Labels unchanged: None < 2 ≤ Low < 6 ≤ Moderate < 12 ≤ High.
- R7. Rotating the iPad (portrait ↔ landscape) or the on-screen keyboard opening is **not** a `split_view` (width compared with the screen width of the same orientation; height changes are ignored).
- R8. Nothing is blocked or ended by the new signals: the user sees the existing red overlay "Split screen recorded · บันทึกการแบ่งจอแล้ว" for 2 s, the quiz goes on. Grading is not changed by any signal; the admin decides.
- R9. **Admin side** (admin.html, owned by CC-INT-ADMIN, admin V102.x): the quiz review 🛡 row gets the `Split screen` badge, `Away` seconds and the device line; the 🛡 label uses `summary.riskLabel` from the attempt instead of re-counting events. Asked of CC-INT-ADMIN as its own PR; the intern PR works without it (the admin page just does not show the new fields yet).

## Not in 1A

- Signing up with Google with no LINE account (round 2: admin approves one by one).
- A landscape two-column quiz layout for iPad; Apple Pencil handwriting answers.
- Screenshots / screen recording: a web page cannot see them on iPad. Guided Access / Assessment Mode: an app-only feature.

## Scripts that drive it

- `scripts/ipad-quiz-handoff-qa.cjs` (new): R1 phone vs 820 × 1180 touch vs PC, R2 code doc fields + expiry, R3 `?link=…&quiz=` → start card / unknown quiz → toast, R4 standalone → redirect called, browser → popup called (both stubbed).
- `scripts/cheat-ipad-qa.cjs` (new): R5–R8 on 820 × 1180 touch: resize to 400 wide → one `split_view` with width, back → `split_view_end` with seconds; rotate 820 × 1180 → 1180 × 820 and a 300 px keyboard height drop → no event; hidden 5 s + blur 3 s → `away_total_sec` 8; `device` = iPad + Safari for an iPadOS UA with touch; score with one split = 3 → Low; overlay shown, quiz still running.
- Existing, must stay green: `auth-registration` scripts (Connect Google), `ipad-layout-qa.cjs`, the quiz-runner scripts.
- `ipad-quiz-admin-qa` — 📲 iPad Quiz R9, admin side: the real reviewQuiz() from admin.html

## What usually lies

- **Chromium resize ≠ iPad Split View.** CI can only change the viewport; the real Split View / Slide Over / Stage Manager behaviour (does `resize` fire, is `screen.width` the whole screen) must be checked once on a real iPad before release.
- **Slide Over on top of the page** may not change the page width at all and may not blur it → not detectable; the doc does not promise it.
- **Redirect sign-in on github.io** needs the Firebase auth handler to keep its state across the redirect; Safari's tracking protection can drop it. Check on a real iPad Home Screen app before saying R4 works.
- iPadOS Safari reports itself as a Mac — `device` must use touch points, not the user agent alone.
- `pagehide` on iPad when switching apps: the existing abandoned-on-exit logic (V94.67) must not mark the attempt abandoned when the user only switches to another app and comes back.
