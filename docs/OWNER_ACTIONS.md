# OWNER_ACTIONS.md — what the project needs from the owner

> **One tracker** for everything only the owner (medlifeplus@gmail.com) can do: payments, decisions, tests on a real LINE account, console settings. Pattern borrowed from BKK FloodWatch ([flood2026](https://github.com/bejranonda/flood2026), MIT).
> **Check the live state any time:** `node scripts/owner-status.cjs` (read-only, never prints a secret; needs gcloud logged in). It checks the rows marked *script* for real and lists the open manual rows from §1.
> **Secrets:** never paste them in chat or commit them. Set them with `firebase functions:secrets:set NAME` and tell the agent the *name* only.
> **Updating this file:** when an item is done, change its status to ✅ with the date, and move its §2 entry to §3. Last verified **2026-09-30**.

## 1. Status now

| ID | Item | Status | Priority |
|---|---|---|---|
| **PREPAY** | AI Studio Gemini API billing: switch Postpay → Prepay before **2026-10-12** | ⬜ open — 12 d left on 2026-09-30 | 1 |
| **QUEST-API** | 🔒 `questSubmission` (HTTP, no sign-in, Admin SDK: anyone could read or overwrite any `quest_submissions/{userId}_{questId}`) is removed from the code; nothing in the app called it. Live endpoint deleted with `firebase functions:delete questSubmission` (its URL answers 404) | ✅ 2026-12-16 | — |
| **OPEN-RULES** | 🔒 Rules: `checkin_logs` (read), `side_quests` + comments, `quiz_feedback`, `poll_responses` (create) now need a sign-in; `pre_users` — only an admin makes / edits a code, an intern's one write is claiming an unclaimed code for themselves. No page change. Rules deployed 2026-12-16 (an unauthenticated read of each now answers 403). Still to do: enrol with a fresh code in LINE and move a Kanban card. Test: `scripts/rules-open-collections.emu.cjs` | 🟡 deployed — LINE smoke left | 1 |
| **ATTEMPT-OWNER** | 🔒 Rules: a `quiz_attempts` doc is written only by its owner (the id ends in `_<their userId>`, own uid or proven link) or an admin — any sign-in could rewrite anyone's answers / correctCount before. `exam-…` ids (exam-session.html) stay open. No page change. After merge: `firebase deploy --only firestore:rules --project intern-port-edfa7`, then take one quiz in LINE (start → submit → the score shows). Rules deployed 2026-12-16 (live = repo). Test: `scripts/rules-quiz-attempts.emu.cjs` | 🟡 deployed — LINE smoke left | 1 |
| **PRIVATE-READS** | 🔒 Rules (intern V101.548): `works`, `quest_submissions`, `reflective_logs`, `submissions` are read by their owner or an admin only (any sign-in could read everyone's journals and answers); `works` kind `social` stays shared for Content Creator reviewers; a quest answer is written by its own user. **Order:** 1) merge — Pages ships V101.548 (its note-delete lookup now asks by userId), 2) once interns are on V101.548: `firebase deploy --only firestore:rules --project intern-port-edfa7`, 3) in LINE: open History, write a journal, ask to delete a reviewed Learning Note. V101.548 live and rules deployed 2026-12-16 (live = repo). Test: `scripts/rules-private-reads.emu.cjs` | 🟡 deployed — LINE smoke left | 1 |
| **NOTIFY-ONCE** | 🔒 Functions: `notifyQuizSubmitted`, `notifyAdminOnNewCase`, `notifyAdminOnNewProduct` took any doc id from any sign-in, as often as it liked (each call a LINE push from the monthly quota + a Telegram line). Now only the doc's own user (or an admin) announces it, once (`notify_once/{key}`, server-only; `functions/notify-once.js`). No page change. After merge: `firebase deploy --only functions:notifyQuizSubmitted,functions:notifyAdminOnNewCase,functions:notifyAdminOnNewProduct --project intern-port-edfa7`, then submit one quiz and one case in LINE and see one score push / one admin alert each. Deployed 2026-12-16. Test: `scripts/notify-once-check.cjs` | 🟡 deployed — LINE smoke left | 1 |
| **MODELS-1219** | Admin V102.774: model rails moved to the latest per vendor (Gemini Helium + Hydrogen 4 in, Lite 3.5 / Flash 3.8 / Neon 4 / Carbon 4 out; Qwen 4 35B; DeepSeek Flash 1214; Muse Ember 1.1; clip Omni 1.2 Flash). The page works without a deploy, but until `FUNCTIONS_DISCOVERY_TIMEOUT=300 firebase deploy --only functions:callAIProxy --project intern-port-edfa7` Helium / Hydrogen think at Google's default (high: slower, more output tokens) instead of low. Then in admin: one Thai answer + one JSON task (e.g. quiz tags) with Helium, one with Qwen 4 35B and Muse Ember 1.1, one 8 s clip. Deployed 2026-12-19. `scripts/model-bench.cjs` run the same day: all five new text models pass 3 / 3 (clean printed Thai in a picture — handwriting not measured, so no Thai-flag wash on Helium yet) | 🟡 deployed — admin smoke left | 1 |
| **MUSE-KEY** | ♾️ Admin V102.776 (gated in V102.788): Muse Image 2 / Muse Video 2 chips call the Meta Model API directly (`callAIProxy` provider `meta`, `functions/meta-model.js`). While `META_MODEL_API_KEY` is not yet set, the secret is unbound from `callAIProxy` (returns 503) so `callAIProxy` deploys cleanly, and the Muse chips are greyed out + unclickable with a hover tooltip. Order to enable: 1) make a key at dev.meta.ai (Meta Model API; keys start with `LLM_`), 2) `firebase functions:secrets:set META_MODEL_API_KEY --project intern-port-edfa7` (paste the key at the prompt — never into the repo or a chat), 3) re-bind `"META_MODEL_API_KEY"` in `callAIProxy` secrets, remove `data-api-pending` / `API_PENDING_MODELS` on Muse chips, and deploy `FUNCTIONS_DISCOVERY_TIMEOUT=300 firebase deploy --only functions:callAIProxy --project intern-port-edfa7`, 4) in admin: Design Studio → Muse Image 2 → one picture with Thai words in it ($0.01); Clip 9:16 → the ∞ chip → one 8 s clip ($0.64). Test: `scripts/meta-model-check.cjs` | ⬜ open — key + deploy | 1 |
| **RJ-GALLERY** | 📰 Admin V102.779: PONEGLYPH → 🖼️ Gallery shows Ranya Journal posts (＋ RJ uploads one picture: PNG / JPG / WebP ≤ 10 MB, a number, a title, a status). The pictures go to a new Storage folder `rj-posts/` (admin only), so **the upload answers "storage rules ยังไม่ได้ deploy" until** `firebase deploy --only storage --project intern-port-edfa7`. Everything else in the Gallery works without it. Then in admin: ＋ RJ → one post → change its status → ⬇ → 🗑. Test: `scripts/rj-gallery-qa.cjs` | 🟡 deployed — admin smoke left (storage rules 2026-12-19) | 1 |
| **AI-CAP** | 🔒 Functions: `callAIProxy` let any sign-in (anonymous sign-in is open) run Typhoon without a limit. A non-admin must now be a registered intern (trusted link → a `users` doc) and gets **100 calls a Bangkok day** per user (600 until 2026-12-16) (`ai_intern_usage/{userId}_{day}`, server-only; `DAILY` in `functions/ai-intern-cap.js` — change the number there). Over the limit the page shows the original text (translation) or its usual "AI failed" line. Admins are not counted. No page change. After merge: `FUNCTIONS_DISCOVERY_TIMEOUT=300 firebase deploy --only functions:callAIProxy --project intern-port-edfa7`, then in LINE translate one quiz question and one drug page. Deployed 2026-12-16. Test: `scripts/ai-intern-cap-check.cjs` | 🟡 deployed — LINE smoke left | 1 |
| **ADMIN-VERIFIED** | 🔒 Rules + functions: the admin fallback "this email is the admin" did not check that the address is verified, so an unverified email/password sign-up with it would be an admin (and `setAdminClaim` would make that permanent). Now `firestore.rules`, `storage.rules`, `isAdminToken` and `setAdminClaim` also need `email_verified`. The admin page signs in with Google, which is always verified; the `admin` claim path is unchanged. **Deployed 2026-12-18** with `firebase deploy --only firestore:rules,storage,functions:default --project intern-port-edfa7` (every admin HTTP endpoint and callable uses `isAdminToken`; plain `functions` also takes the Python `pii` codebase and stops when `functions-py/venv` is missing). After it: open admin.html, sign in, open one list — if it says "Admin required", roll back. Test: `scripts/rules-open-collections.emu.cjs` step 5 (now in CI, job `rules`) | 🟡 deployed — admin sign-in check left | 2 |
| **AI-TASKS** | 🔒 An intern could send any prompt to Typhoon through `callAIProxy` (e.g. a quiz question, to get the answer). The intern page's AI calls are 10 named tasks — the page sends only `task` + `input`, the server writes the prompt, model and reply size (`functions/intern-ai-tasks.js`). **Stage 1** (V101.549): the server writes the prompt when a request has `task`. **Stage 2** (V101.550): the page carries no prompt; a non-admin request without `task` is refused (403). **Stage 3** (V101.551): the three translate tasks (quiz, drug page, disease page) name their document (`docId`); the server reads it and only translates text it finds there; the free `intern_translate` task is gone. `DAILY` in `ai-intern-cap.js` is 100 (owner, 2026-12-16; real use ≈ 220 calls / 30 days, all interns); over it the page shows the original text and a toast (🚫 โควตา AI วันนี้หมด, once a minute at most) — a quiz with no stored translation uses ~7 calls a question. **All three stages merged and `callAIProxy` deployed 2026-12-16** (revision `callaiproxy-00120-vib`; live page V101.551 checked, no sign-in → 401, no error logs). Not tried with a real intern account. A phone still holding a page older than V101.551 gets no Typhoon translation (original text, no toast) until it reloads. In LINE: open a quiz with no stored translation and switch language (a line that stays untranslated = its text does not match the stored quiz), translate one drug page and one disease page, try 📦 product ✨ / 📷 and the daily-log split. Still free text by nature: the intern's own case note and product name. Tests: `scripts/intern-ai-tasks-check.cjs`, `scripts/ai-intern-cap-check.cjs` | 🟡 deployed — LINE smoke left | 1 |
| **SMOKE-LIFF** | Try the new intern features in LINE on a phone | ⬜ open | 2 |
| **SMOKE-ADMIN** | Try admin V102.46 → V102.48 (language button, feedback labels, issues) and check the ❌ quiz | ⬜ open | 2 |
| **RIVER** | River flow C.2 / C.13 / C.29B (V101.56): functions deployed 2026-10-03 and first run OK (`C.2=2186 C.13=2500 C.29B=2382`); remaining: merge #1565 so the card shows it, then look at it on a phone in LINE | ⬜ open — merge + phone check | 2 |
| **TG-NOTIFY** | 🔔 Intern alerts on Telegram (intern V101.458 / admin V102.734, [telegram-notify](features/telegram-notify.md)): bot @MLPint_bot created ✅ 2026-12-04; after merge: set `TELEGRAM_NOTIFY_TOKEN` + `TELEGRAM_NOTIFY_HOOK_SECRET`, deploy rules + 7 functions, `setWebhook` with `secret_token`, try one account — steps below | ⬜ open — after merge | 2 |
| **DEADLINE-ALERTS** | Quiz deadline LINE alerts (admin V102.480): deploy `firestore:rules` and `functions:notifyQuizDeadlines` after merge; then watch the first day of `line_usage` | ⬜ open — after merge | 2 |
| **PII-MASK** | 🔒 PDPA name mask before AI (admin V102.728, [pdpa-mask](features/pdpa-mask.md)): in this order — set secret `PII_MASK_KEY`, deploy the `pii` codebase (`piiMask`, Python 3.14), deploy `callAIProxy`; the steps and the check are in the PR body. Until `callAIProxy` is deployed the text still goes out unmasked, as today; deploying it before `piiMask` turns those 10 ✨ AI calls "offline" | ⬜ open — after merge | 1 |
| **LINE-WATCH** | Deploy `watchLineQuota` (daily LINE quota check + mail when the tier rises) | ⬜ open — code merged, not deployed | 2 |
| **CLOUD** | Finish the Claude Code on the web setup at claude.ai/code | ⬜ optional | 3 |
| WOLF-CLOCK | 🐺 Werewolf ⏳ per phase (Cloud Tasks): API enabled, queue `wolf-phase` created, `wolfBot` / `wolfTick` / `wolfPhase` deployed | ✅ 2026-11-26 (with names by DM and 🤖 bot players) — first live game with the countdown not played yet | — |
| FN | Every exported Cloud Function is deployed and ACTIVE | ✅ *script* (25/25 on 2026-09-30) | — |
| RULES | `firestore.rules` / `storage.rules` identical to live | ✅ *script* | — |
| SITE | Live intern/admin versions match `origin/production` | ✅ *script* | — |
| LINE | LINE pushes this month vs the 300 cap | ✅ *script* (23 on 2026-09-30) | — |
| SCHED | Scheduled jobs enabled, last runs OK | ✅ *script* (5 jobs) | — |
| TTL | Firestore TTL on `learning_path_entries.deleteAt` | ✅ *script* — active (the comment above `notifyPurgeDigest` still says "until then"; it is on) | — |

## 2. Actions in priority order

### PAXA — third voice for 🎬 Watch first (after the PR is merged; admin V102.674)

The `paxa_tts` route needs a secret that does not exist yet — **`callAIProxy` will not deploy until it does**:

1. `firebase functions:secrets:set PAXA_API_KEY --project intern-port-edfa7` (paste the key from paxalabs.com ▸ API keys at the prompt; never in chat or in a file).
2. `firebase deploy --only functions:callAIProxy --project intern-port-edfa7`.
3. Quiz Editor ▸ 📖 │ 🎬 ▸ 🎬 Watch first ▸ **＋ Paxa** → pick a voice → tap the button again. Free plan: 100 credits (≈ 10,000 characters), 10 requests a minute, not for commercial use.

Story lines only — never send personal data to Paxa (it may keep inputs).

### TG-NOTIFY — intern alerts on Telegram (after the PR is merged)

The owner made the bot in @BotFather (**@MLPint_bot**, "MLP-INT") and gave the token to MLP-INT-GM — never in chat, a file or a commit. Then MLP-INT-GM, **in this order** (the four notify functions declare `TELEGRAM_NOTIFY_TOKEN`, so they will not deploy before it exists):

1. Secrets (paste at the prompt):
   - `firebase functions:secrets:set TELEGRAM_NOTIFY_TOKEN --project intern-port-edfa7` (the bot token)
   - `firebase functions:secrets:set TELEGRAM_NOTIFY_HOOK_SECRET --project intern-port-edfa7` (a new random string, 32+ chars of `A-Z a-z 0-9 _ -`, e.g. `openssl rand -hex 32`)
2. `firebase deploy --only firestore:rules --project intern-port-edfa7`
3. `firebase deploy --only functions:tgLinkCode,functions:tgUnlink,functions:tgNotifyBot,functions:notifyOnReviewMessage,functions:notifyOnAdminEdit,functions:notifyQuizReminder,functions:notifyQuizDeadlines --project intern-port-edfa7`
4. Webhook (once; from a shell where the two values are in env vars, so they do not land in history):
   `curl -s "https://api.telegram.org/bot$TOKEN/setWebhook" -d "url=https://us-central1-intern-port-edfa7.cloudfunctions.net/tgNotifyBot" -d "secret_token=$HOOK" -d 'allowed_updates=["message"]' -d drop_pending_updates=true`
   then `curl -s "https://api.telegram.org/bot$TOKEN/getWebhookInfo"` → the url, no `last_error_message`.
5. Optional, @BotFather ▸ /setcommands: `start - link this chat` · `stop - back to LINE`.
6. Try it on one account (the owner's): app ▸ Info ▸ ⚙ ▸ 🔔 Telegram ▸ Link ▸ Start → "เชื่อมแล้ว ✓"; admin sends a quiz reminder → it arrives on Telegram, not LINE; `/stop` → the next one is on LINE. Then tell the interns.

The bot username lives in `public/index.html` (`const TG_NOTIFY_BOT = 'MLPint_bot'`); `''` hides the row.

### DEADLINE-ALERTS — quiz deadline LINE alerts (after the PR is merged)
**What it does:** every hour `notifyQuizDeadlines` looks at active quizzes with a deadline in the next 24 h. One bubble to the LINE group at about T-24 h, then a personal bubble at T-3 h to each intern who has not submitted. On for every quiz with a deadline; the quiz editor chip **Deadline alert (LINE)** turns one off. Quiet hours 22:00–07:00; max 15 personal pushes a day; personal pushes stop at 270/300 for the month.
**Deploy (owner, nothing auto-deploys):** `firebase deploy --only firestore:rules` then `firebase deploy --only functions:notifyQuizDeadlines,functions:notifyQuizDigest,functions:notifyQuizDigestEvening,functions:sendQuizDigestNow,functions:previewQuizDigest` (the digest callers share the refactored pending scan).
**Verify:** the dashboard LINE chip lists `deadline group` / `deadline 1:1` under this month; open a quiz closing tomorrow and watch the next 07:00–21:00 hourly run. Cost: a group push may count once per group member on LINE's side — check the first day against `line_usage`.

### PREPAY — AI Studio billing, Postpay → Prepay (by 2026-10-12)
**Why:** Google moves the Gemini API in AI Studio to prepaid credits. After the deadline, paid calls on the `GEMINI_API_KEY` secret stop. That key serves the `gemini-aistudio` provider in `callAIProxy`, which does the image generation.
**Steps (payment — owner only):** open https://aistudio.google.com → **Billing** → switch the project to **Prepay** → buy credits → turn on **auto-reload** so it does not run dry.
**Verify:** generate one image from an admin AI tool after switching. Then mark this row ✅ with the date; the script stops warning.

### SMOKE-LIFF — new intern features, on a phone in LINE (intern V101.27 → V101.34)
None of these has been run on a real LINE account yet (all were verified with harnesses on the real code). Open the app fresh (V101.34 in the footer).

**Profile card, before tapping anything**
1. **Top rail:** one row of five circles: 👤 · EN · 🌊 · ⚙ · ↻. There is no ⋯ menu any more.
2. **Water:** behind the card, water sits at the training site's level. After step 7 it **slopes** from your home (left) to the site (right), and the **🌊 button** shows which side is which: a dot top-right for home and a dot bottom-right for the site, each blue / teal, orange or red by risk (V101.486: the 🏠 / 🏥 circles on the card edges are gone — they stuck out of the card).
3. **Sky:** the part above the water matches the site's weather: sun glow, soft clouds, rain streaks, or a night tint.

**🌊 popup**
4. Tap **🌊** → the popup opens **under the button** with the site's canal and 🛣 road stats and a **weather row** (`☁️ 32°/38° · ☂ 52% 15:00 · 😷 74`). The credit line names Open-Meteo.
5. Tap **📍** → LINE asks for location → flood + weather data appear for where you are.
6. Close it with Esc, a tap outside, or 🌊 again.
7. Tap **🏠 +** → confirm → 🔔 turns on (this writes `users.floodWatch`) → the card water starts to slope.

**Language and the check-in row**
8. Tap **EN** → it cycles EN → KR → TH → K·T; the LINE message language (`preferredLanguage`) follows.
9. **Before checking in:** an orange `🔥N` pill. Tap it → it turns green. **After sending a Log or Case:** that circle turns green.
10. Tap **…** at the end of the row → the panel has **🏆 Leaderboard** on the "✨ Next" line (and **Request Certificate** next to 🏅 once you have enough points).

**Moved items and a regression check**
11. **👤 Info** has a **🔑 Match** chip next to the title; it opens the Enrollment Key screen above Info (× returns to Info).
12. Do two quizzes in a row: Next and Previous should work on the second one (regression check for V94.62, see Q-TIMER in §4).

### SMOKE-ADMIN — admin V102.46 → V102.48, signed in as the owner
None of this has been clicked in a real admin session yet (all verified with harnesses on the real code). Open admin fresh (V102.48 in the tab title).

**V102.46 · one language button**
1. The header has **one** language button, not KR + TH. Tapping it cycles **EN → KR → TH → K·T → EN**, and the labels switch with it. (V102.529: the button shows the flag — 🇺🇸 🇰🇷 🇹🇭 🇰🇷🇹🇭 — instead of the letters.)

**V102.47 · feedback labels** (the hourly `triageQuizFeedback` labels every quiz comment)
2. **Laugh Tale → 🧠 Quiz:** every feedback card has a small category chip (🐞 bug · ❌ question · 🧗 hard · 💡 request · 👍 praise · · noise); hover shows its name.
3. **Quiz Engine:** open a quiz's ⭐ rating badge → the per-quiz feedback panel shows the same chip on each card. The **🐞❌ Fix** filter chip appears only when that quiz has an open fresh issue (none today).

**V102.48 · issues** (reports about one problem grouped; closed once)
Both issues were **closed on 2026-09-30** at the owner's request (by Claude Code, via a guarded Firestore write):
- **🐞** "กดข้อต่อไปไม่ได้ก่อนครบเวลา", 7 reports → **Fixed in V94.62 · 15 May** (the Q-TIMER fix, §4).
- **❌** "มีข้อสอบบางข้อที่คล้ายกันเกินไป", 1 report on quiz ผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย → **Today**. The quiz itself was *not* checked or edited.

4. **🧠 Quiz** shows **no red count**; quiz-row rating badges show `⭐ x (n)` with no 🐞.
5. **⚑ Issues** shows `Open 0` and **✅ 2**: two green cards, "✅ Fixed in V94.62 · 15 May" and "✅ Fixed in update · 30 Sep". Tapping a card lists its reports.
6. **❌ quiz:** look at ผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย for the near-duplicate questions. If they are still there, press **↺** on the card to reopen the issue, fix the quiz, and close it again with **Today**.
7. **"Fixed in V…" flow** (never clicked live): reopen one issue with **↺**, then press **Fixed in V…**.
   - The version chips load from GitHub, and the suggested one has a green ring.
   - The preview says "Closes N/N".
   - **Close issue** moves it back under ✅.
   - **⏸** marks an issue "Not a problem".
8. **Later, on its own:** the next 🐞/❌ comment is grouped within the hour. The red count comes back only for issues with a report in the last 60 days, and for fixed issues that get a new report (🔁 Back again).

### JEV — Compare modal "Jev ✓ / ✗" chip (admin V102.240; plan: memory project_jev_integration_plan)
1. No new secret: Jev goes through OpenRouter with the existing `OPENROUTER_API_KEY` (same price as TypeSafe direct: $0.042 per M input tokens).
2. `FUNCTIONS_DISCOVERY_TIMEOUT=60 firebase deploy --only functions:jevCompare` (clean `production` checkout, after `npm --prefix functions ci`).
3. Admin → Quiz Engine → tick 2+ quizzes → Compare: each ≈% badge gets a lilac chip — `Jev ✓ 92%` = same fact, `Jev ✗` = different, `Jev ?` = not sure. Hover for the numbers. Nothing is written because of a chip. Cost shows in OpenRouter → Activity.
4. Kill switch: `quiz_dup_scores/_config` → `{ enabled: false }` (console). To go straight to TypeSafe instead: `{ provider: 'typesafe' }` AND add `JEV_API_KEY` to the function's `secrets` list (set the secret first), then redeploy.

### LINE-WATCH — deploy the daily LINE quota check
**Why:** the dashboard chip and this script only knew the project's own counter, which misses anything sent outside the app; LINE's own count is what the 300/month cap enforces (hit 2026-08-27). `watchLineQuota` reads it every day at 07:00 (Bangkok), stores it under `line_usage/{month}.api` and **emails you** when the tier rises (🟡 watch → 🟠 critical → 🔴 full, once per tier per month). It never sends a LINE push.
**Steps (owner only — functions never auto-deploy):** `FUNCTIONS_DISCOVERY_TIMEOUT=300 firebase deploy --only functions:watchLineQuota --project intern-port-edfa7 --non-interactive` (needs the existing `LINE_CHANNEL_ACCESS_TOKEN` and `GMAIL_APP_PASSWORD` secrets — nothing new to set).
**Verify:** `node scripts/owner-status.cjs` after the first 07:00 run (or run the scheduler job once in the console): the LINE row switches to "LINE says N/300 … our counter M". A first run at tier ok mails nothing. Then mark this row ✅ with the date.

### CLOUD — Claude Code on the web (optional)
At claude.ai/code:
1. Install the Claude GitHub App on `INTERN-PORT` **and** `INTERN-PORT-claude-memory`, then attach the memory repo to sessions.
2. Environment → Network access → **Custom**, adding `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` and `playwright.azureedge.net`.
3. Environment → Setup script = the contents of `scripts/cloud-setup.sh`.

First test: a cloud task that runs `bash scripts/run-qa.sh`.

## 3. Standing rules (no action unless the script says so)
- **🐺 Werewolf clock (2026-11-26).** Cloud Tasks queue `wolf-phase` (us-central1) drives the per-phase ⏳ and ends phases on the second; the runtime account's `roles/editor` covers the enqueue. `wolfTick` (every minute) is only the fallback. If a phase message stops counting, look for `[wolfClock]` in the `wolfBot` / `wolfTick` logs (a 403 = the queue or the role is gone) — the game still runs. Redeploy `wolfBot`, `wolfTick`, `wolfPhase` together: they share the Telegram bot deps.
- **Deploys after a merge.** GitHub Pages deploys only `public/`. After merging a PR that touches `functions/` or `*.rules`, deploy what the PR names:
  - Functions: `FUNCTIONS_DISCOVERY_TIMEOUT=60 firebase deploy --only functions:<name>` from a clean `production` checkout, after `npm --prefix functions ci`.
  - Rules: `firebase deploy --only firestore:rules`.
  - The script turns 🔴 on any function or rules drift.
- **Internship hours (V102.49).** To add an intern: User Hub → ⋯ → **⏱ Internship hours…** → goal, then the name exactly as in the time clock (time.mlp-int.work). The two LINE channels sit under different providers, so the link is the name, not a LINE id. ⚠ on the hours bar = name not found or shared by two people; tap it to fix. Totals refresh nightly at 00:15 (`syncInternHours`), reading project `in-out-dashboard` as `367076866368-compute@developer.gserviceaccount.com` (Cloud Datastore Viewer there — removing that role stops the sync).
- **LINE quota.** The Noti OA has 300 pushes a month, shared by every notification. Only the daily digest, per-intern quiz scores and flood alerts (on a rise to High, max 1/place/day) push. The `line_usage` counter undercounts (it misses anything sent outside the app); once `watchLineQuota` is deployed LINE's own number shows in `owner-status` and on the dashboard chip — until then trust the 429s in the function logs.

## 4. Done
| ID | Item | When |
|---|---|---|
| HOURS | Internship hours from the time clock live: admin V102.49, `syncInternHours` + `syncInternHoursNow` deployed, Cloud Datastore Viewer granted on `in-out-dashboard`; Bua 151.1 h / 17 days, matching the time clock | 2026-10-01 |
| FLOOD | Flood watch live: intern V101.27–V101.33 — `floodPointCheck` + `checkFloodAlerts`, Floodboard roads, popup under 🌊, sloped home→site water, Open-Meteo sky + weather row + PM2.5 | 2026-09-30 |
| TRIAGE | Quiz feedback triage live: admin V102.47, `triageQuizFeedback`, 62/62 labelled | 2026-09-30 |
| Q-TIMER | "Next/Previous locked until the question timer ends" — the 7 🐞 reports (2026-04-21 → 05-12) are the Quiz #2 bug **already fixed in V94.62 on 2026-05-15**: submit left the shared nav buttons `disabled`, and every quiz start now resets them too. No report since. No code change; the triage labels were right about the past, not the present | 2026-09-30 |
