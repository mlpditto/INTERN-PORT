# FIN · Bills that repeat + this week vs budget (FIN A, V101.598)

Status: **Draft PR.** The owner picked A for D1–D4 on 2026-12-23 (via PO, from the 4 questions and their short summaries). Part A of 3 (B = emergency fund + 4 checks, `fin-checkup.md`; C = cost in work hours, ratings + lessons, `fin-lessons.md`; separate docs and PRs).
The intern's personal money plan (💰 FIN in Schedule) gets two things: bills that come back every month with a reminder before the due day, and a
weekly line that compares what was spent with the daily budgets of the same 7 days. Everything stays the intern's own data (`fin/<userId>`, no admin read).

## How to get to it (user POV)

1. Home ▸ Schedule ▸ 💰. FIN opens on **Today** as now.
2. **Plan** tab ▸ new card **🔁 Bills** under the day grid: "＋ Add bill".
   Name (free text, up to 40 characters, e.g. "Room rent"), amount ฿, category (the same 10 FIN chips), due day of the month (1–31). Save.
3. The bill is now a row: `🏠 Room rent · ฿4,500 · every month on the 5th ✎ ✕`.
4. From 3 days before the due day until it is paid, **Today** shows a strip above the add card:
   `🔔 Room rent ฿4,500 · due in 2 days  [Paid ✓]`. On the day: "due today". After the day, red: "2 days late".
5. **Paid ✓** adds an expense today (amount, category and the bill name as the note, all editable later like any item) and the strip goes away
   for this month. **Not this month** hides it for this month without an expense.
6. Schedule: a bill due in the next 7 days also appears in the agenda (Today / This week buckets) as `💰 Room rent ฿4,500 due` and the 💰 button
   gets a small red dot when a bill is due today or late. Tapping the row opens FIN on Today.
7. **Today** hero gets one more line under the bar: `This week ฿1,240 of ฿2,100 · 59%` (Mon–Sun, Bangkok).
8. **Month** tab gets a **Weeks** card: one row per Mon–Sun week touching the month, e.g. `21–27 Dec · ฿2,350 of ฿2,100 · over ฿250`,
   ✓ green when within, amber when over. Today's week is marked "this week".

## Rules (checkable)

- **R1 Bill fields.** name 1–40 characters (trimmed), amount > 0 with up to 2 decimals, category one of `FIN_CATS`, day 1–31. Missing name or amount: the Save button stays off and says what is missing.
- **R2 Short months.** A bill on day 29–31 is due on the month's last day when the month is shorter (31 → 30 Apr, 28/29 Feb).
- **R3 Reminder window.** The Today strip shows a bill from 3 days before its due day (Bangkok date) until it is paid or skipped for that month. Late bills stay until paid or skipped; a bill from an earlier month that was never paid does not carry over (one month at a time).
- **R4 Paid.** "Paid ✓" creates exactly one expense: date = today (Bangkok), amount = bill amount, cat = bill category, note = bill name, plus `bill: <billId>` on the expense. The bill records `paid['YYYY-MM'] = expenseId`. Tapping again does nothing (the strip is gone).
- **R5 Undo.** Deleting that expense in Today / Month puts the bill back to unpaid for that month.
- **R6 Skip.** "Not this month" stores `skip['YYYY-MM'] = true`; no expense, no Beri.
- **R7 Budget.** A bill payment counts in the Month total, the donut and its category cap like any expense, and shows in Items marked `🔁 bill`. It does **not** count against the **daily** budget: Today "left today", the Month hero against the daily plan (it adds a line `🔁 Bills ฿X · month total ฿Y`), the Plan day grid, the under-budget streak and the week lines — one ฿4,500 rent day would turn every daily view red. (Owner D1 = A.)
- **R8 This week.** Mon–Sun in Bangkok time. Spent = expenses dated in those 7 days without `bill`; budget = the sum of `finBudget()` of those 7 days (default or per-day override, the same numbers Plan shows). No budget set for any of the 7 days: the line reads `This week ฿1,240 spent` (no %).
- **R9 Weeks card.** Every Mon–Sun week that has at least one day in the shown month is one row; days outside the month still count in their week (so a week's row is the same in both months it touches). Over = spent > budget.
- **R10 Beri.** Logging a bill as paid gives **no** Beri (owner decision D2): a bill can be added and paid again on purpose, and FIN Beri is for daily logging. Normal expenses keep `finAwardBeri` exactly as now (1 per expense, 5 a day).
- **R11 Sync.** Bills travel with the rest of FIN to the intern's other device: `bills[id] = { name, amount, cat, day, paid, skip, upd }`, deletes leave `billTomb[id] = ms` (like expense tombstones, 90 days). Last write wins per bill on `upd`. A device that has never seen bills keeps working (empty map).
- **R12 Limits.** At most 30 bills. Firestore rules for `fin/<userId>` already allow any field for the owner only; **no rules change, no functions change**.
- **R13 Privacy.** Bills never leave the intern's own doc: nothing is sent to admin, AI, LINE or Telegram. Reminders are in-app only in A (push by LINE / Telegram would need the server to read FIN, which it does not today; not part of A).
- **R14 Language.** FIN is English-only today; the new labels follow that (no TH / KR in A). Exception (R17): the screen-reader name of an icon-only button is EN · TH · KR, as elsewhere in the app.
- **R15 Sizes.** No side scroll and no text cut at 320 / 390 px; buttons ≥ 44 px tall on touch.
- **R16 Look (palette 1 · mint, owner 2026-12-23: "1 แต่ปุ่มกด บางอันดูใหญ่ ไม่ค่อยสวย").** Mint background and tabs, white cards with a soft shadow, category chips tinted by category (ON = the dark shade, white text ≥ 4.5:1). Each category emoji in FIN shows an AI-drawn icon (`public/fin-icons/*.webp`, Gemini web, no text / logo / brand / person); the emoji stays in the text for screen readers and comes back if any icon file fails to load. Smaller buttons: in the bill strip **Paid ✓** is a small pill and **Not this month** a text button, both on the bill's own line at 390 px (the due text goes beside the name at 320 px) with a 44 px tap height; **＋ Add** is a pill beside the note. Numbers, text, logic and the green / orange / red status colours do not change.
- **R17 Icons instead of words, level A2 (owner 2026-12-23 via PO: "ก2 ปุ่มเบอร์ 2 มีคำ").** In the bill strip **Paid ✓** is an icon only (green check tile, `fin-icons/paid.webp`) and **Not this month** is an icon (calendar with an arrow) plus the word **Skip**. **＋ Add** is an icon only (`fin-icons/add.webp`). Each add-card category chip is its icon with the name in small text under it (11 px, bold 700). Icon-only buttons keep a screen-reader name and a hover title: "Paid · จ่ายแล้ว · 납부함", "Add · เพิ่ม · 추가"; Skip's is "Not this month · ไม่จ่ายเดือนนี้ · 이번 달 건너뛰기" (it says what the button does). Every one stays ≥ 44 × 44 px. If an icon file fails, the emoji in the same place shows (✅ ⏭️ ➕). Unchanged and still words: the tabs, "left today", "not synced", the category word under each item, the chips in the bill form and in the item editor. At 320 px Paid and Skip stay on the bill's line and the status stays under the name, so a row is 2 lines (R18 keeps "Internet ฿ 599" on 2 as well), not name + a separate button line. "Skip" is our word (the app had none), shown to the owner before the choice.
- **R18 Header and Plan grid on a phone (owner 2026-12-23, round 2: "แก้ 2 จุดก่อน แล้วขอดูอีกรอบ").** On Month the "not synced" pill never sits on the ‹ › month arrows or on the ✕. Nothing in the header row shrinks any more (the ✕ had been squeezed to 13 px at 390). The month rides the header only when title + month + pill + ✕ really fit, else it takes its own row under the tabs, as on Plan and as below 345 px; on a 390 px phone that is its own row. The ✕ and the ‹ › arrows look 30 px but answer a 44 × 44 tap. On Plan the 31-day grid fits its card at 320 px with no sideways scroll: below 360 px each day shows its number over its budget, and above that a day whose two numbers do not fit side by side stacks the same way. Plan's ฿/day chip moves under the month at 320 px. Also at 320 px: Today's date sits whole under "💰 FIN" instead of breaking as "2026-12-" / "23", and the bill strip gives "Internet ฿ 599" its own line by taking 3 px a side off Skip's transparent tap ring and 2 px off the card. No numbers, words or logic change.

## Owner decisions (2026-12-23: A on all four)

- **D1 Bills and the daily budget** — (A, recommended) bills count in the Month total but not in the daily budget / weekly line · (B) bills count everywhere like any expense.
- **D2 Beri for a paid bill** — (A, recommended) no Beri · (B) 1 Beri like any expense, inside the same 5-a-day cap.
- **D3 Reminder** — (A, recommended) in-app only: Today strip + Schedule agenda + red dot · (B) also a LINE / Telegram push the evening before (needs a function that reads FIN; privacy and a functions deploy; a later PR).
- **D4 Repeats** — (A, recommended) monthly only in A · (B) also weekly and yearly.

## Scripts that drive it

- `fin-bills-qa` (new, Playwright, the real index.html, clock pinned): R1–R10, R14, R15, R16, R17, R18 — add / edit / delete a bill, short months, the 3-day window, Paid ✓ → one expense, undo by deleting the expense, skip, daily budget untouched, the weekly line and the Weeks card numbers, no Beri call on a paid bill, 320 / 390 px; R18: header pill vs arrows vs ✕ overlap, 44 px taps, no sideways scroll on Month / Plan, the Plan grid inside its card.
- `fin-sync-check` (extended): R11 — a bill added on device A and deleted on device B stays deleted; a paid month merges; an old doc without bills still syncs.
- step 6 (the agenda row and the red dot) is driven in `fin-bills-qa` too; `schedule-checkin-fin-qa` and `schedule-ui-qa` still pass unchanged.
- Must still pass unchanged: `fin-sync-check`, `fin-month-donut-caps-qa`, `schedule-checkin-fin-qa`.

## What usually lies

- **Bangkok dates.** "Today", "due in N days" and the Mon–Sun week use `finToday()` (Bangkok), never `toISOString()` (UTC = yesterday until 07:00).
- **The signature.** `finSig()` must include bills, `paid`, `skip` and `billTomb`, or a change merges but never lands on the other device (the V100.95 bug class).
- **Undo by delete.** The bill reads its paid state from `paid[month]` AND the expense still existing; a synced delete from the other device must reopen the bill.
- **Caps.** A paid bill does count in its category cap (R7); a test that only checks "left today" misses that.
- **Short months** are the classic off-by-one: test 31 Jan → 28 Feb 2027 and 31 Mar → 30 Apr.
- **A bill added after its due day** is not late that month (`from` = the day it was added); a bill due early next month shows from 3 days before even while this month is still running.
- **The Plan day grid already runs past a 320 px modal on production** (7 columns of ฿ amounts, about 36 px). Not part of A; `fin-bills-qa` measures only the new cards there.
