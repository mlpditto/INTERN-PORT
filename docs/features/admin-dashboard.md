# Admin Dashboard, Kanban, archive & delete requests

The Dashboard home: Review Kanban, Archive modal, LINE quota chip (LINE's own count + the daily `watchLineQuota` mail), the Delete requests queue.

## How to get to it (user POV)

Admin: Dashboard (first screen after login).

## Scripts that drive it

- `archive-modal-qa` — two panes behind tabs with counts; Clear All only with cards
- `line-usage-chip-qa` — "✈ 12/300" chip in the board toolbar; card folds out (V102.804: the chip shows only when Hybrid V2 is not on; the way in is โควตา LINE → พรีวิว / ส่ง Digest LINE)
- `dashboard-dedupe-qa` — number cards first, no heading box; today's small date sits in the calendar strip and never adds a line (V102.806); each thing once (V102.804): no empty box under the tools row, one LINE count, one Patch notes button, arrow-only folds, the board search only while the board has cards or a search is typed; the LINE card stays open from the quota panel
- `digest-last-seen-qa` — 👀 Last seen in digest: chip row in the LINE card saves `_meta/digest_seen.uids`; the group bubble names only tracked users not seen 3 d+ (💤), the Telegram copy lists every tracked user with a time; Preview digest shows the Telegram lines
- `line-quota-chip-qa` — the chip / card show LINE's own count from `line_usage/{month}.api` while it is fresh (< 36 h): number, limit, colour of the worse tier, projection note, Send-digest gate on LINE's cap; stale / error / unlimited fall back to the counter
- `line-quota-check` — `functions/line-quota.js` (tier maths: day-1 spike no alarm, pace projection + run-out day, 70 / 90 / 100 %, unlimited plan; the Thai owner mail) and the real `runWatchLineQuota` in a vm: writes the `api` block, mails once per tier per month, API failure recorded without mail, mail failure leaves `lastMailedTier`, never a LINE push
- `telegram-admin-check` — `functions/telegram.js` + the real `pushLineFlex`: admin / group alerts copied to Telegram (one line + admin link; group line first, sent even when LINE is refused; none for intern-only or flood runs); silent without the two `TELEGRAM_*` secrets; the token never logged; each sending function declares the secrets; the case line has no HN / patient
- `delete-request-context-check` — delete-requests.js context: profile / photo / quiz / legacy refs
- `delete-request-quiz-check` — Delete on a quiz-attempt request really deletes and takes the score back
- `note-delete-request-qa` — deletion queue includes archived notes, newest first
- `snap-report-admin-qa` — 💊 Label Snap player reports (`reports` where type `snap_card`, label-snap.md S18g) listed per card beside Access Requests (`nika-snap-report.js`): most-รอดู card first, newest report first, status buttons รอดู · แก้แล้ว · ไม่แก้, text/source escaped, chip = pending count, card names lazy-load from `snap-cards.js` (raw id until the game PR merges)
- `claimed-points-single-surface-check` — "Points Claimed" has one surface, the Dashboard table; no duplicate Kanban card
- `kanban-done-fold-qa` — Kanban ✅ Done folded to one line
- `quiz-matrix-qa` — 🎯 Live quizzes: every live quiz on an urgency grid (public/quiz-matrix.js)
- `up-next-qa` — 🚀 Up next: five quizzes that could go live next, with a chip rail (public/up-next.js)
- `nika-dashboard-v2-qa` — Nika Dashboard Hybrid V2: static wiring, no innerHTML / inline onclick, the pure data builders; Up next starts folded (V102.775) — head counts stay, the fold button / a filter / a metric jump opens it; game stats start folded too (V102.778) — the fold button / a sort tap / the metric jump / a search hit opens them; ไฟล์เคสรอขีดทับ (V102.794): case files waiting to be covered before AI reads them, one row per file, oldest first; Patch notes and LINE quota start folded too (V102.801) — the head shows the latest date / `107/300 (35.7%)`, and the fold button / the game select / the metric jump / LINE · Quota in the menu / a search hit opens them (not remembered after a reload, like the other cards); profile edits start folded too (V102.782) — the fold button / the period select / the metric jump / a search hit opens them; no Zine card (V102.798): it has its own tab, Search opens an issue there
- `csv-formula-guard-admin-qa` — the admin CSV exports neutralise formula-looking cells
- `pdfjs-self-host-qa` — pdf.js 6.5.438 is served from `public/libs/pdfjs/` (V102.802, no CDN) and opened only through `openPdf()` in `public/pdf-open.js`; the vendored files match the published sha256; the real admin.html opens made-up PDFs (Thai text, JPEG / JPEG 2000 / JBIG2 scans) in the five places: Import from CV, applicant viewer, CV text for review, cover tool, Compare. Upgrade: replace the files (legacy build + `wasm/`), the hashes and the `?v=` together

## What usually lies

- The `line_usage` counter only sees pushes made through `pushLineFlex`; anything sent from OA Manager or another tool never reaches it. `watchLineQuota` (daily 07:00 Bangkok) stores LINE's own `quota` / `consumption` under `line_usage/{month}.api`; until it is deployed and has run once the chip shows the counter only. A mail goes to the owner when the tier rises (watch → critical → full), once per tier per month — never a LINE push.

- Dashboard widgets moved around a lot (sidebar → tabs); a static assertion on `#dashboard-summary` children is the first thing a widget move breaks — check the destination tab too.
