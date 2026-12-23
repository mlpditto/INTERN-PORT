# 📒 Day log (V101.603, Draft)

Owner idea 2026-12-23: "นำมาเป็น IDEA ทำ daily log ให้ USER" (ideas only from another app; nothing of its name, look or wording is used).
Size **S** from the concept doc (`Shared\intern-port\daily-log\daily-log-concept.md`). Draft PR: built on the concept's recommended answers.

**Open owner questions** (the code uses the recommended option; change it before release if the owner picks the other one):
1. Size first — S (this PR) or M.
2. Where — a card in Schedule ▸ Today (this PR) or a home icon.
3. Privacy — entries live only in the intern's own `fin/<uid>` doc. In this PR the admin sees **nothing**, not even counts (the owner-only rule does not let the admin read the doc). If the owner wants "admin sees day counts", that needs a separate counter doc and a rules change.
4. Photos — none (this PR).
5. Beri — none (this PR).
6. Streak — none; "x / 7 days this week" instead (this PR).
7. Name — "📒 Day log · บันทึกวันนี้" (this PR), so it does not clash with the case "📋 Daily log".
8. Mood — not in S; it stays in the Journal.
9. Offline — save on the device, sync later like FIN (this PR).

## How to get to it (user POV)
1. Home ▸ Schedule. Under the TODAY header (or at the top when nothing is due today) sits the green **📒 Day log** card.
2. Tap **🍚 Ate**, **💧 +1 glass** or **🏃 Moved**. It is saved at once; the button shows ×N for today.
3. Under the buttons: the last entry today ("🍚 Lunch · 12:30") with **↶ Undo**. After 🍚 or 🏃 a small box offers **Name it (optional)** ✓ (e.g. "khao man gai", "walk").
4. Named entries show up as **Same again** chips (the last 3 different ones). One tap logs it again, today.
5. The week row M T W T F S S lights the days that have an entry; the head says **x/7 days this week**.
6. 🔒 "Only you see this". Without a connection the card says "Saved on this device · syncs later".

## Rules (each line checked by a script)
- R1. One tap = one entry, saved on the device at once: 🍚 ate / 💧 water / 🏃 moved, with today's Bangkok date. No form, no second tap.
- R2. 🍚 picks the meal from the Bangkok clock: 00:00–10:29 Breakfast · before 15:00 Lunch · before 21:00 Dinner · 21:00–23:59 Snack.
- R3. Each button shows ×N = today's count of that kind (none at 0). Yesterday's entries do not count.
- R4. ↶ Undo removes today's newest entry only (a tombstone, so another device cannot bring it back). Nothing to undo → no Undo button.
- R5. After a 🍚 or 🏃 tap the optional name box shows; ✓ or Enter saves the name (max 40 characters) on that entry. 💧 has no name box.
- R6. Same again = up to 3 most recent named entries, different by kind + name (case-insensitive). A tap adds a NEW entry today with that kind and name. Unnamed taps never show there (they are the buttons).
- R7. x/7 = the days Mon–Sun of this week that have at least one entry; the week row lights the same days and rings today.
- R8. Sync: the card's data is the field `dlog` of the intern's own `fin/<uid>` doc. Per-entry last-write-wins on `upd`, deletes travel as tombstones (90 days), two devices merge to the same list. A Day log write touches only `dlog` (+ `dlogAt`); a FIN write carries `dlog` through unchanged. Not signed in or offline → saved on the device and the card says so.
- R9. Nothing else: no Beri / award call, no AI call, no photo, no admin read (owner-only rule, unchanged).
- R10. Phone: fits 320 px with no side scroll; buttons ≥ 44 px tall; a typed name (any script) is shown as typed (not hidden by the TH / KR toggle) and escaped.

## Scripts that drive it
- `scripts/day-log-qa.cjs` — R1–R7, R9, R10 on the real page (clock pinned, Bangkok), `SHOT=<dir>` writes PNGs.
- `scripts/day-log-sync-check.cjs` — R8 with the real `dl*` + `fin*` blocks: two fake devices, one fake `fin/<uid>` doc, transaction stub.
- `scripts/fin-sync-check.cjs`, `scripts/schedule-checkin-fin-qa.cjs`, `scripts/schedule-ui-qa.cjs` — FIN and Schedule around it.

## What usually lies
- The card is rebuilt with the agenda (`schRenderAgenda`) and on its own (`dlPaint`): a check that only looks after one of the two misses the other.
- Bangkok vs device clock: the date key and the meal come from `getBangkokDateTimeParts`; a test on a UTC runner must pin the page to Asia/Bangkok.
- `fin/<uid>` is shared with FIN: a FIN `tx.set` without the `dlog` carry-through would silently delete the Day log on the next FIN sync (R8 checks it).
- "Admin sees nothing" is true only while the rule stays owner-only; the admin dashboard has no Day log view.
