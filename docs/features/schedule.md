# Schedule, check-in, goals & holidays

The intern Schedule page (week strip, month card, agenda buckets, check-in pill, FIN), goals, holidays on both sides.

## How to get to it (user POV)

Intern: home ▸ Schedule. Admin: Events form ▸ 🎌 Holidays panel; Dashboard 🗓 strip.

## B2 layout (V101.619)

Owner 2026-12-23 via PO: "B / ปรับให้สวยงาม ลดข้อความซ้ำซ้อน / AI icon ลดการใช้ text" → picked "ใช้ B2 ส่งทีมทำฉบับร่าง". Round 2 (owner "แก้ 2 จุดก่อน แล้วขอดูอีกรอบ"): Check-in / Journal / Case in one row of 3, the training-dates note on its own line. Release: owner "ขึ้นเมื่อทดสอบผ่านครบ (Recommended)" → V101.619. Language rule, owner's answer: "อังกฤษ + ภาษารอง (Recommended)" — every new label is English bold on top with the chosen second language (TH / KR) small underneath; English is always shown. Look and placement only: every button keeps its id, its handler and what it saves.

Top to bottom:

- B1. Header: drawn calendar + **Schedule**, ⓘ (44 px), **＋ Event** (`#sch-invite-btn`, TH กิจกรรม, KR 이벤트), × — one row at 320 px.
- B2. Week row: ‹ dates › · ✎; a plain note ("Training dates not set") sits on its own line under the dates in full words (round 2, owner "แก้ 2 จุดก่อน แล้วขอดูอีกรอบ"); "Day N / M" stays beside the dates.
- B3. ONE day strip: today purple, ⭐ checked in, count, orange overdue bar, ring = kinds. NEW: a small green dot (`.sch-dl`) = a 📒 Day log entry that day — it replaces the M–S strip that sat inside the Day log card. A tap or undo on the card lights / clears the dot at once.
- B4. **Today** head: date, 🔥 check-in pill, "done / 2" (Journal + Case done today). Always shown (the Day log card sits under it). Today tiles: Check-in + Journal + Case = ONE row of 3 equal tiles (icon on top, word below, status circle in the top-right corner — round 2); 2 tiles (already checked in) = one full-width row of 2: icon | name | status circle (empty = not done, green ✓ = done today; `aria-label` "Not done yet" / "Done today").
- B5. **Day log · บันทึกวันนี้** card (name unchanged): chips "x / 7 days" (`#dl-days`, same count as before) and "Optional", 4 icon buttons in one row (Ate, Drink, +1 glass, Moved — same words as before), the Mood → Journal row, Same again / last entry / meal / Undo / name box / sync line unchanged, the privacy line with a lock icon (same words, always shown).
- B6. **This month** card (`#sch-goals-box`) moved under the Day log card (it sat above Today). Quiz / Journal / Case = icon + number chips (44 px); the name is in `aria-label` / `title`, and a tap writes it on one line under the header (`#sch-gb-tip`). 4 labelled icon buttons: Goals (`#sch-goals-btn`), Heatmap (`#sch-heat-btn`, was the date tile), FIN (`#sch-fin-btn`, the red due dot stays), Listen (`#sch-play-btn`, ▶ read aloud). Their panes open under the card as before. The month name ("Dec 2026") sits beside the header.
- B7. This week / Next week / Later / **Missed** (folded) unchanged, under the month card.
- B8. 320 / 390 px, EN / TH / KR: no sideways scroll, every button ≥ 44 px (the 7 day buttons too — at ≤ 360 px the panel uses the full width), no text outside its button. The intern page has no dark theme; with the phone in dark mode the panel stays light.

New words for the owner to check: TH เป้าหมาย (Goals), กิจกรรมย้อนหลัง (Heatmap, from the 6-month activity chart's label), แผนเงิน (FIN), ฟังสรุป (Listen), "x / 7 วัน"; KR 목표, 활동 기록, 돈 계획, 듣기, "7일 중 x일", 이번 달. Kept from the site: กิจกรรม / 이벤트 (Event), ออกกำลังแล้ว (Moved — not "ขยับ"), ไม่บังคับ / 선택 (Optional), เดือนนี้ (This month).

QA: `schedule-b2-qa` (every point above, the old handlers still run, 320 / 390 × EN / TH / KR + dark).

## Scripts that drive it

- `schedule-b2-qa` — V101.619 B2 layout: one strip with Day log dots, Today tiles with status circles, Day log chips + icon buttons, This month under Today with 4 labelled buttons, 44 px, 320 / 390 × EN / TH / KR + dark
- `schedule-ui-qa` — one-page Schedule: range row, week strip rings, month card, agenda list, tiles
- `schedule-s1-qa` — month card names its month and folds (clock pinned to Thu 22 Oct 2026)
- `schedule-s2-qa` — "Day N / M" bar + days left under the title (clock pinned)
- `schedule-r4-qa` — This week / Next week follow the strip's Mon–Sun weeks; Next week folds
- `schedule-checkin-fin-qa` — 🔥 check-in pill inline in the TODAY header; 💰 FIN moved into Schedule
- `schedule-holidays-qa` — holidays for the intern's nationality + approved health / cat days; Nationality dropdown
- `auto-checkin-check` — opening the app checks the intern in (open / manual / activity sources, no browser)
- `fin-sync-check` — FIN cross-device sync: two fake devices, one Firestore doc, transaction stub
- `assigned-goals-qa` — assigned goal date boundaries, dedup, merge map order
- `internship-progress-ko-qa` — Schedule help sheet + SMART GOALS editor in Korean mode
- `holidays-admin-qa` — admin 🎌 panel: pick country + year, tick, save to holidays/<CC>_<year>; Dashboard strip
- `th-holidays-check` — public/th-holidays.json + its ICS builder on a fixture
- `day-log-qa` / `day-log-sync-check` — 📒 Day log card in TODAY (docs/features/day-log.md): one tap, Same again, x/7 days, sync in `fin/<uid>`
- `fin-month-donut-caps-qa` — FIN Month: a donut + one category list, a 🎯 cap rides its row
- `fin-bills-qa` — FIN A (V101.608, docs/features/fin-bills.md): monthly bills, the 🔔 Today strip, Paid ✓ / Not this month, this week vs budget, the Weeks card, the agenda row + 💰 dot
- `fin-checkup-qa` — FIN B (V101.609, docs/features/fin-checkup.md): 🩺 Money check on Plan — optional income + emergency fund, the fund in months, 4 ✓ / ✗ checks (no overall score), at most 2 next steps, the learning-only line
- `fin-lessons-qa` — FIN C (V101.610, docs/features/fin-lessons.md): ⏱ price in work hours on Today, ⭐ Worth it? for the last 7 days + the low-rated share on Month, 📘 5 short lessons, no Beri

## What usually lies

- **Weekday trap.** Fixtures placed "+2 / +3 days" fall into the FOLDED Next week bucket from Friday on (weeks are Mon–Sun since V101.184). `schedule-ui-qa` failed Fri–Sun on CI too until it opened `window._schNextExpanded` + `schRenderAgenda()` around the list read (2026-10-23). Pin the clock (s1 / s2 do) or open the fold before asserting.
- Run with `TZ=Asia/Bangkok`; CI pins it. A fixture date built with `toISOString().slice(0,10)` is the UTC date — yesterday until 07:00 Bangkok.
