# 🐞 Report a bug → GitHub Issue (intern V101.563)

Status: **built, waiting for the owner's "Merge" and the deploy steps below.** Owner order 2026-12-19: "ทำบอทแจ้งบั๊ก INTERN-PORT เปิด Issue ให้เอง".
Owner picks (2026-12-19): 1 server callable · 2 screenshot + console errors for the team only (Nika) · 3 open the Issue at once · 4 the owner's fine-grained token · 5 keep 3 a day and the 24 h duplicate window · 6 **"ดูใน Nika ก่อน 1 สัปดาห์"**: the first week is a dry run — reports land in Nika only, nothing on GitHub, until the owner says to go public · 7 the team makes `BUG_HASH_SALT` and reuses `PII_MASK_KEY`.
Mockup (HP-GPT-UXUI): `OpenBot/Shared/ux-bug-report/bug-report-mockup.html`. Admin side (Nika ▸ 🐞 Bugs) is HP-Claude-INT-ADMIN's V102.777.

The repo `mlpditto/INTERN-PORT` is **public**: every Issue, comment and label can be read by anyone and is indexed by search engines. Everything below is built around that.

![Report form 390](img/bug-report-390-filled.png) ![Sent](img/bug-report-390-sent.png) ![Settings row](img/bug-report-settings-390.png)

## How to get to it (user POV)

1. ⚙️ Settings ▸ **🐞** (the row 📖 📌 📍 🐞 🔄; on a phone ≥ 640 px tall the icons sit 3 + 2 so the opt-out lines keep their room), or a GameKit game's **❓** page ▸ **🐞 Report a bug** under ▸ Start (signed in only; a one-language ❓ page shows the button in that language).
2. A slide-up sheet like 📍: **What happened?** (required, 10–1000, live counter, Send off under 10, a hint when you leave the box too short) · **What did you do just before?** (optional) · **Page or game** (already set to where you were, a list of hub pages + the 20 games) · **＋ Add image** (one JPEG / PNG / WebP ≤ 5 MB, shrunk on the phone to a ≤ 1280 px JPEG, preview + ✕) · "Remove personal details from your text or image."
3. **Sent with your report** (folded) shows exactly what goes with it: version, page / game, language, screen size, LINE / browser, and the last 5 console errors (cleaned, **team only**). Above Send: "No name, LINE ID, email or phone goes to the public report". Thai under every English line, always shown (`.lang-no-toggle`), Korean in `data-kr-*`.
4. **Send** → Sending… → **Sent · #1234** · **Added to #1234** (same bug in 24 h) · **Received** (held for the team, or test mode) · **You’ve sent 3 reports today** (Send off) · **Couldn’t send. Your draft is still here** / **You’re offline** with ↻ Retry (the draft stays in `sessionStorage` until sent).
5. Work ▸ History: **🐞 Bug #1234 · Sealed Bid** with **Open** → **✓ Fixed** (closed as completed) or **Closed**; **Received** while held. Score 0, never pending, never a Schedule day.

## How it is built

```
🐞 sheet ── scrub (bug-report-rules.js) ──▶ callable reportBug (functions/bug-report.js)
  text, steps, page, meta, image?            login · validate · 3/day transaction · scrub again · piiMask · reporter hash
                                             ├─▶ duplicate (same page, open, ≤ 24 h, trigram ≥ 0.6) → comment on that Issue
                                             ├─▶ else POST /repos/mlpditto/INTERN-PORT/issues (dry run: store the request, send nothing)
                                             ├─▶ image → Storage bug-shots/{uid}/{id}.jpg
                                             └─▶ bug_reports/{id} (team) + bug_status/{id} (reporter)
callable bugPublish (admin, Nika) ── a held report → mask again → Issue (one press: held → publishing in a transaction)
onSchedule bugIssueSync (every 30 min, Asia/Bangkok) ── Issue state ──▶ closed / fixed on both docs
```

- `public/bug-report-rules.js` = `functions/bug-report-rules.js` (one file, the check compares them): page allow-list, scrub, validate, similarity, the Issue template.
- Secrets: `GITHUB_ISSUES_TOKEN` (owner's fine-grained token), `PII_MASK_KEY` (exists), `BUG_HASH_SALT` (new, random). **All three must exist before any functions deploy** — a declared secret that is missing stops the deploy of every function.
- **Dry run is the default.** Nothing goes to GitHub until an admin sets `app_settings/bug_report` = `{ public: true }`. A missing doc, any other value or a read error = dry run (fail safe). In a dry run the function stores the exact Issue request in `bug_reports/{id}.dryRun` and the sheet says **Received · test mode**. `BUG_ISSUE_DRY_RUN=1` (env) forces a dry run whatever the setting says. Tests never reach GitHub at all (fake client + an outbound-request trap).

### Going public (when the owner says so) — no deploy needed
1. Check the week's reports in Nika ▸ 🐞 Bugs: masked text clean, the stored Issue request (`dryRun`) looks right.
2. Set `app_settings/bug_report` → `{ public: true }` (the Nika switch from HP-Claude-INT-ADMIN, or Firebase console ▸ Firestore). The next report opens a real Issue. Only an admin can write `app_settings` (rules-bug-report.emu checks an intern cannot).
3. Back to test mode at any time: set `public: false` (or delete the doc).
4. Reports sent during the dry run stay in Nika only and are **not** posted later: `bugPublish` accepts only `held` reports (piiMask was down), and a dry-run report is `open` with `issue: null`. If one matters, the team opens that Issue by hand from the Nika preview, or the intern reports it again after the switch is on.

## Rules (กติกา) — each line is checked by a script

### Intern sheet (`scripts/bug-report-qa.cjs`)
B1. `#btn-bug` in `.pi-settings-row` right after `#btn-lost-phone`, `title` + `aria-label` = `Report a bug · แจ้งปัญหา · 버그 신고`; the 🐞 line under both GameKit ❓ layouts, only when signed in, the game key with it (`escape` → `esc`).
B2. Form as above; the count is `String.length` after trim, the same as the server. Image: JPEG / PNG / WebP ≤ 5 MB → ≤ 1280 px JPEG (redrawn, so EXIF / location are gone); anything else → "Couldn’t open that image".
B3. The folded details equal the payload: `ver` from `<title>`, `page`, `lang` (en / th / ko / th+ko from the body classes), `screen` (`390×844 @3x`), `ua` short (`LINE 14.20 · iOS 18`, `Chrome 130 · Android 14`), `errors` (last 5 of `window.onerror` / unhandled rejections / `console.error`, each scrubbed, ≤ 200 chars).
B4. Scrubbed before it leaves the phone (the server repeats it): URL `?query` / `#hash`, JWT / Google / GitHub / OpenAI / Slack tokens and long random strings → `[token]`, emails → `[email]`, Thai phones → `[phone]`, LINE ids → `[line-id]`, 12+ digit runs → `[number]`.
B5. Every state of the mockup; Thai visible in EN mode; fits 320 / 390 / 768 with 44 px targets and Send always on screen.
B6. A failed or offline send keeps the draft in `sessionStorage`; it comes back when the sheet opens again and is removed once sent.

### Server (`scripts/bug-report-check.cjs`)
B7. Login required → else `unauthenticated`.
B8. At most **3 reports per user per Bangkok day** (`bug_limits/{uid}_{yyyy-mm-dd}`, transaction, before anything is stored or sent). The 4th → `resource-exhausted` (`code: limit`). Refused / invalid sends use no slot.
B9. Text 10–1000 after scrub + trim, steps ≤ 1000, page from the allow-list (else `other` / `game:other`), meta typed and capped; image base64 JPEG (magic bytes) ≤ 1.5 MB → else `invalid-argument` (`short` / `long` / `image`).
B10. Privacy pipeline: scrub → **piiMask** on text + steps → scrub again → `reporter: r-<8 hex of sha256(uid | BUG_HASH_SALT)>` → the Issue. The Issue never has a name, LINE id, uid, email, phone, HN, ID number, the image or raw console errors. **piiMask down → `held`, nothing posted.**
B11. Fixed template; user text only inside two ```text fences, backticks → ˋ, `@` broken with a zero-width space, `://` broken, `[ ]` → full-width. Title `🐞 [<page>] <first 60 chars>`.
B12. Labels **`bug`, `from-app`** only (the page is in the title). *Changed from the draft:* per-page labels were dropped, because a label GitHub does not know can make the whole request fail.
B13. Duplicate: same page, `status: open`, has an Issue, ≤ 24 h, trigram similarity ≥ 0.6 → a comment "➕ Another report …" on that Issue; the reporter gets that number. Counts toward the 3.
B14. `bug_reports/{id}` = `{ uid, reporter, page, ver, lang, screen, ua, text, steps (masked), masked, errorsTeam, image, issue, dupOf, status open|held|publishing|closed, held mask|github|null, fixed, dryRun, createdAt, createdAtMs, closedAtMs }`. `bug_status/{id}` = `{ authUid, page, issue, dup, status, fixed, createdAt, createdAtMs, closedAtMs }` — nothing else (B17). The sheet gets `{ id, issue, dup, held, dryRun }`.
B15. Dry run by default (`isDryRun`: only `app_settings/bug_report.public === true` posts; env `BUG_ISSUE_DRY_RUN=1` always wins; read error → dry run); GitHub down → `held` (`held: github`).
B16. `bugIssueSync` every 30 min: up to 100 `open` reports, one GitHub read per Issue, `closed` + `fixed = state_reason === 'completed'` on both docs.
B16a. `bugPublish({ id })` (admin only): `held` → `publishing` in a transaction (a second press → `failed-precondition`), mask again, post, `open` + the number; any failure puts it back to `held`.

### Rules (`scripts/rules-bug-report.emu.cjs`, CI job `rules`)
B17. `bug_reports`: admin read only, no client write. `bug_status`: read by its `authUid` (the History query) or an admin, no client write. `bug_limits`: no client access. *Changed from the draft:* the reporter reads a minimal status doc instead of the team copy, so masked text, errors and the image path never reach a phone.
B18. Storage `bug-shots/{uid}/{file}`: admin read / delete; no client write (the callable saves it with the admin SDK).
B19. *Not built yet:* 180-day clean-up of text / errors / image (phase 2, a scheduled job).

### Admin (HP-Claude-INT-ADMIN, V102.777)
B20. Nika ▸ 🐞 Bugs: `bug_reports` newest first, masked text, page, version, the screenshot (`bug-shots/…`, admin read) and the team-only errors, the Issue link, and `held` reports with "Create Issue now" → `bugPublish`.

## What the owner must do (once, before deploy)

1. **Create the token:** GitHub ▸ Settings ▸ Developer settings ▸ Fine-grained tokens ▸ Generate · Repository access **Only `mlpditto/INTERN-PORT`** · Permissions **Issues: Read and write** · Expiry 90 days. Hand it over through the OpenBot **API key card** (never in chat). The team stores it with `firebase functions:secrets:set GITHUB_ISSUES_TOKEN`.
2. **OK two more secrets:** `BUG_HASH_SALT` (random, made by the team) and reuse of `PII_MASK_KEY`.
3. **Labels** `bug`, `from-app` (the team can create them with the token).
4. **Order:** secrets → deploy `reportBug`, `bugPublish`, `bugIssueSync` → deploy Firestore + Storage rules → **"Merge 2732"** the web part (deploy.yml ships only the web part; without the functions the 🐞 sheet says "Couldn’t send"). It starts in dry run (week one, Nika only); going public is one setting (above).
5. The token is needed for the deploy even in the dry-run week (a declared secret must exist), but it is not used until the switch is on.

## What usually lies

- **"It is masked" is not "it is safe".** piiMask misses some names (pdpa-mask.md). Images and raw errors stay off GitHub.
- **A green test that hit GitHub.** `bug-report-check.cjs` traps http / https / fetch and fails on any outbound request.
- **The token in the wrong place.** Secret Manager only — never `functions/.env`, the repo, the browser or an Issue.
- **A missing secret breaks every function deploy**, not just this one.
- **History says Open forever.** The sync is every 30 min and only for `open`; a `held` report has no number until an admin publishes it.

## สรุปภาษาไทยสำหรับเจ้าของ

- น้องกด 🐞 ใน Settings หรือใน ❓ ของเกม พิมพ์ว่าเกิดอะไร แนบรูปได้ 1 รูป ระบบแนบเวอร์ชัน หน้า ภาษา ขนาดจอ เบราว์เซอร์ให้เอง แล้วเห็น "ส่งแล้ว #เลข"
- ก่อนขึ้น GitHub ลบชื่อ HN เลขบัตร เบอร์ อีเมล LINE ID ทุกครั้ง ถ้าระบบลบชื่อล่ม จะพักไว้ให้แอดมินกด "สร้าง Issue" ใน Nika
- รูปและ error ดิบ ทีมเห็นใน Nika เท่านั้น
- คนละ 3 ครั้งต่อวัน ซ้ำภายใน 24 ชม. ต่อเป็นคอมเมนต์ใน Issue เดิม
- ทีมปิด Issue ว่าแก้แล้ว ประวัติน้องขึ้น "✓ Fixed" ภายใน 30 นาที
- ชุดทดสอบไม่สร้าง Issue จริง (ล้มทันทีถ้ามีการเรียกเน็ต)
- **สัปดาห์แรกเป็นโหมดทดสอบ (dry-run):** รายงานเก็บใน Nika อย่างเดียว ไม่ขึ้น GitHub · เปิดสาธารณะเมื่อเจ้าของสั่ง โดยแอดมินตั้งค่า `app_settings/bug_report` เป็น `public: true` (ไม่ต้อง deploy ใหม่) · ปิดกลับได้ด้วย `public: false`
