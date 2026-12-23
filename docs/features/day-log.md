# 📒 Day log (V101.607; change the meal V101.611; 🥤 drink button V101.613)

Owner idea 2026-12-23: "นำมาเป็น IDEA ทำ daily log ให้ USER" (ideas only from another app; nothing of its name, look or wording is used).
Size **S** from the concept doc (`Shared\intern-port\daily-log\daily-log-concept.md`). Draft PR, built on the owner's 9 answers below.

**Owner answers 2026-12-23** (via PO; numbers = section 3 of `daily-log-concept.md`):
1. "A ขนาดเล็ก (S) ก่อน": size S (this PR).
2. "A ในหน้า Today": a card in Schedule ▸ Today, no home icon.
3. "A เห็นแค่จำนวนวัน": entries stay in the intern's own `fin/<uid>` doc (owner-only rule, the admin cannot read it). The admin sees one number, `dlogDays` on `users/<uid>` (R12). Nothing goes to AI.
4. "B มีรูป เก็บในเครื่องเท่านั้น": **stopped, not in this PR** (see "Photos: stopped" below). No upload path was added instead. Owner's follow-up answer 2026-12-23 (via PO), replacing item 4: "A ไม่มีรูป (Recommended)" → this version has no photos at all.
5. "A ไม่ให้ในรอบแรก": no Beri.
6. "A ไม่มี ใช้ของเช็กอินเดิม": no new streak; the head says "Logged x of 7 days · บันทึกแล้ว x จาก 7 วัน".
7. "A Day log · บันทึกวันนี้": the card name.
8. "A ใช้ของ Journal เดิม": a 🙂 Mood button opens the existing Journal mood picker (R11); the Day log stores no mood of its own.
9. "A บันทึกได้ ส่งขึ้นทีหลัง": saved on the device first, synced later like FIN (R8).

The meal clock (before 10:30 / 15:00 / 21:00) was our own choice; owner's answer 2026-12-23 (via PO): "A ใช้ชุดนี้ (Recommended)". The meal is set from the clock when the entry is made. V101.611 (owner via PO 2026-12-23, "A เพิ่มทีหลัง เป็นร่างแยก (Recommended)"): the clock still picks it, and the intern can tap to change it (R13).

### Photos: stopped
The PO's condition: photos only in the browser's own storage on the phone, never uploaded; if that storage can be wiped by the browser on its own in iOS Safari or the LINE in-app browser, stop the photo part. WebKit's own pages say it can:
- WebKit, Tracking Prevention, "7-Day Cap on All Script-Writeable Storage": "ITP deletes all cookies created in JavaScript and all other script-writeable storage after 7 days of no user interaction with the website", the list includes IndexedDB and LocalStorage. Only the first-party domain of a Home Screen web app is exempt. https://webkit.org/tracking-prevention/
- WebKit, Updates to Storage Policy (Safari 17, 2023): "By default, all origins use a best-effort mode, which means their persistence is not guaranteed and their data can be evicted", also under storage pressure. `navigator.storage.persist()` is granted "based on heuristics like whether the website is opened as a Home Screen Web App", so a page opened from LINE or Safari cannot count on it. https://webkit.org/blog/14403/updates-to-storage-policy/
- MDN, Storage quotas and eviction criteria: best-effort data can be evicted by the browser without asking the user. https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

A meal photo could therefore vanish without the intern doing anything, which breaks "the photo stays on your phone". The card has no photo button, file input or camera; R9 checks it. The text entries are safe from this because they sync to `fin/<uid>`.

### V101.611 small fixes (not asked by the owner; team's own, listed separately)
- "ซิงก์ทีหลัง" in the offline note is kept in one piece (`.dl-nb`, no wrap): the browser's Thai word breaker split it "ซิ / งก์" at 390 px.
- Head per language (V101.613, owner 2026-12-23 via PO: "แก้รวมกับปุ่มเครื่องดื่ม (Recommended)"): English mode shows "📒 Day log · Today's log", TH on shows the owner's name "📒 Day log · บันทึกวันนี้" exactly, KR only shows "📒 Day log · 오늘 기록". One version per mode (the l1-en / l1-th / l1-kr pattern), so no Thai is forced into English mode.

## How to get to it (user POV)
1. Home ▸ Schedule. Under the TODAY header (or at the top when nothing is due today) sits the green **📒 Day log · บันทึกวันนี้** card.
2. Tap **🍚 Ate**, **🥤 Drink**, **💧 +1 glass** or **🏃 Moved** (2 × 2, Ate and Drink side by side). It is saved at once; the button shows ×N for today.
3. Under the buttons: the last entry today ("🍚 Lunch · 12:30") with **↶ Undo**. For a 🍚 entry the meal is a button ("Lunch ▾"): tap it, pick **Breakfast / Lunch / Dinner / Snack**, done. After 🍚, 🥤 or 🏃 a small box offers **Name it (optional)** ✓ (e.g. "khao man gai", "กาแฟ", "walk").
4. Named entries show up as **Same again** chips (the last 3 different ones). One tap logs it again, today.
5. The week row M T W T F S S lights the days that have an entry; the head says **Logged x of 7 days · บันทึกแล้ว x จาก 7 วัน**. V101.617 (Schedule B2): the head shows a chip **x / 7 days** (+ "Optional") instead, and the days with an entry are green dots on the Schedule day strip (the card's own M–S row is gone).
6. **🙂 Mood → Journal** opens the Journal's own mood picker (after a Journal entry today it shows that day's mood emoji).
7. 🔒 "Only you see what you log · admin sees only the number of days". Without a connection the card says "Saved on this device · syncs later".

## Rules (each line checked by a script)
- R1. One tap = one entry, saved on the device at once: 🍚 ate / 🥤 drink / 💧 water / 🏃 moved, with today's Bangkok date. No form, no second tap.
- R2. 🍚 picks the meal from the Bangkok clock: 00:00–10:29 Breakfast · before 15:00 Lunch · before 21:00 Dinner · 21:00–23:59 Snack.
- R3. Each button shows ×N = today's count of that kind (none at 0). Yesterday's entries do not count.
- R4. ↶ Undo removes today's newest entry only (a tombstone, so another device cannot bring it back). Nothing to undo → no Undo button.
- R5. After a 🍚, 🥤 or 🏃 tap the optional name box shows; ✓ or Enter saves the name (max 40 characters) on that entry. 💧 has no name box.
- R6. Same again = up to 3 most recent named entries, different by kind + name (case-insensitive). A tap adds a NEW entry today with that kind and name. Unnamed taps never show there (they are the buttons).
- R7. x = the days Mon–Sun of this week that have at least one entry, shown as "Logged x of 7 days · บันทึกแล้ว x จาก 7 วัน · 7일 중 x일 기록"; the week row lights the same days and rings today. No streak. V101.617: the same x as a chip "x / 7 days" (TH "x / 7 วัน", KR "7일 중 x일") and green dots on the Schedule day strip (docs/features/schedule.md § B2).
- R8. Sync: the card's data is the field `dlog` of the intern's own `fin/<uid>` doc. Per-entry last-write-wins on `upd`, deletes travel as tombstones (90 days), two devices merge to the same list. A Day log write touches only `dlog` (+ `dlogAt`); a FIN write carries `dlog` through unchanged. Not signed in or offline → saved on the device and the card says so.
- R9. Nothing else: no Beri / award call, no AI call, no photo (no file input, camera, image or blob in the card or its sync), no admin read of `fin/<uid>` (owner-only rule, unchanged).
- R11. Mood: the card has no mood picker. 🙂 Mood → Journal closes Schedule and opens Mission ▸ Journal (Day tab) at the existing mood picker. If the intern's own Journal entry today has a mood, the button shows that emoji. The Day log writes no mood.
- R12. Admin day count: after a successful sync the page writes ONE field to the intern's own `users/<uid>` doc: `dlogDays` = how many different days have at least one entry (all time). No kinds, names, times or meals. Written with `update` (never re-creates a doc), only when the number changed. `users/<uid>` is read by admins and the intern only, and an intern may already update their own doc for fields not on the server-only list, so **no rules or functions change**. The admin page has no Day log column yet (admin.html is the admin team's file); an admin sees the field on the user's doc.
- R13. Change the meal (V101.611): on today's last entry, if it is 🍚, the meal name is a button. A tap shows 4 choices (Breakfast มื้อเช้า 아침 · Lunch มื้อกลางวัน 점심 · Dinner มื้อเย็น 저녁 · Snack ของว่าง 간식), the current one marked; a tap on one sets it on that entry, saves on the device, queues the sync and closes the choices; a second tap on the meal button closes them unchanged. The change bumps the entry's `upd`, so it wins over the older copy on another device (R8 last-write-wins); it keeps the entry's id, date and time, so Undo, ×N and Same again are unchanged and `dlogDays` (R12) does not change. Each choice is ≥ 44 px. 💧 and 🏃 entries have no meal button. Only today's last entry can be changed (the card shows no older ones).
  - V101.616 (owner via PO 2026-12-23: "แก้ เป็นฉบับร่างให้ดูก่อน (Recommended)"): when the Kanit font does not load, the fallback font made "🍚 Lunch มื้อกลางวัน ▾" wider than the button at 320 px. The words now wrap onto a 2nd line INSIDE the button (each word group stays whole, never cut inside a word); the button stays ≥ 44 px tall. Nothing else on the card changed.
- R15. Card name per mode (V101.613): EN "📒 Day log · Today's log" · TH on "📒 Day log · บันทึกวันนี้" · KR on (TH off) "📒 Day log · 오늘 기록"; exactly one shows. The Thai word "ซิงก์" in the sync note never breaks inside the word (V101.611).
- R16. Tap size (V101.613, owner 2026-12-23: "แก้รวมใน #2784 (Recommended)"): ↶ Undo and the name-box ✓ are at least 44 × 44 px in EN, TH and KR at 320 and 390, with no overlap and nothing outside the card. Before: Undo 36 px tall, ✓ 40 px wide.
- R14. 🥤 Drink (V101.613, owner 2026-12-23: "เครื่องดื่มใส่ตรงนี้ได้ด้วย", then "A ปุ่มเครื่องดื่มแยก (Recommended)"): a button beside 🍚. One tap = one entry of kind `drink` ("Drink เครื่องดื่ม 음료"), 1 glass / cup, no list of types; the optional name box follows (R5), so "กาแฟ" or "ชาเขียว" is a name the intern types, and a named drink shows in Same again (R6) and is undone by ↶ Undo (R4). 💧 +1 glass stays plain water: no name box, its own ×N. A drink has no meal. It syncs like every entry (R8) and only adds a day to `dlogDays` when it is the day's first entry (R12). No Beri, no photo.
- R10. Phone: fits 320 px with no side scroll; buttons ≥ 44 px tall; a typed name (any script) is shown as typed (not hidden by the TH / KR toggle) and escaped.

## Scripts that drive it
- `scripts/day-log-qa.cjs` — R1–R7, R9–R11, R13 on the real page (clock pinned, Bangkok), `SHOT=<dir>` writes PNGs.
- `scripts/day-log-sync-check.cjs` — R8, R12, R13 (a changed meal wins across devices, no new day) with the real `dl*` + `fin*` blocks: two fake devices, one fake `fin/<uid>` doc, transaction stub.
- `scripts/day-log-meal-fit-qa.cjs` — R13 meal button fit (V101.616): every meal × EN/TH/KR × 320/390 px with 6 forced fallback fonts, plus a proof run on the old CSS that must find the spill. `SHOT=<dir>` writes before/after PNGs.
- `scripts/fin-sync-check.cjs`, `scripts/schedule-checkin-fin-qa.cjs`, `scripts/schedule-ui-qa.cjs` — FIN and Schedule around it.

## What usually lies
- The card is rebuilt with the agenda (`schRenderAgenda`) and on its own (`dlPaint`): a check that only looks after one of the two misses the other.
- Bangkok vs device clock: the date key and the meal come from `getBangkokDateTimeParts`; a test on a UTC runner must pin the page to Asia/Bangkok.
- `fin/<uid>` is shared with FIN: a FIN `tx.set` without the `dlog` carry-through would silently delete the Day log on the next FIN sync (R8 checks it).
- "Admin sees only the day count" is true only while `fin/<uid>` stays owner-only; `dlogDays` is a number the intern's own page writes, so it is a usage hint, not proof (it earns nothing).
- localStorage / IndexedDB on iPhone can be wiped by WebKit after 7 days without a visit; the Day log survives that only because it syncs. Do not add device-only data (photos) without reading "Photos: stopped".
