# FIN · ⏱ Price in work hours, ⭐ Worth it?, 📘 5 short lessons (FIN C, V101.610)

Status: **Draft PR, stacked on FIN B (#2770), which is stacked on FIN A (#2768).** Owner 2026-12-23 via PO, from `fin-B-C-content-draft.md`:
**E1 "A ถาม แบบไม่บังคับ"** (income, and here work hours, are optional and stay in the intern's own FIN), **E3 "A ครบ 5 เรื่อง"** (all 5 lessons) and
**E4 "B ปิดไว้ก่อน"** (no Beri from lessons and no new server action for now; decide after C is live). Part C of 3 (A `fin-bills.md`, B `fin-checkup.md`).
Lesson lines come only from the content draft and the Bank of Thailand (BOT) / SET Happy Money pages opened on 2026-12-23 (`FIN_SRC`).

## How to get to it (user POV)

1. **Plan ▸ 🩺 Money check ▸ ✎**: a third optional box, **Work hours / month** ("with income, Today shows a price in hours of work").
2. **Today**: typing an amount in the add card shows under it `≈ 3.0 hours of work · an estimate from the numbers you typed` (only when income and hours are set).
3. **Today**, under Items: **⭐ Worth it? · last 7 days** lists items of the 7 days before today that have no rating yet, each with 1–5 ⭐ buttons. A tap saves it and the row goes.
4. **Month** hero: `⭐ Spending you rated low (1–2 ⭐) ฿420 · 46% of ฿910` once at least one item of the month is rated.
5. **Plan ▸ 📘 Money basics · 0/5 done**: 5 chips. A chip opens a one-screen lesson: 2–3 short lines, one question with 2 answers, the answer's ✓ Right / ✗ Not quite with one line why, its source links and the line
   **"ⓘ General information for learning, not personal financial advice · ข้อมูลทั่วไปเพื่อการเรียนรู้ ไม่ใช่คำแนะนำทางการเงินเฉพาะบุคคล · 학습을 위한 일반 정보이며 개인 맞춤 금융 조언이 아닙니다"**, then Close / Next lesson.

## Rules (checkable)

- **C1 Work hours.** price ÷ (monthly income ÷ monthly work hours), 1 decimal, both numbers typed by the intern (`prof.income`, `prof.hours`; hours 0–744 = 31 × 24, empty clears). Missing either number or no amount → no hint. Always labelled "an estimate from the numbers you typed". It is plain arithmetic, so no source.
- **C2 Worth it?** Only items dated in the 7 days before today (Bangkok), not today's, not bill payments, not already rated; newest first, at most 5 rows. A rating is a whole number 1–5 stored on the expense (`rate`, `upd` bumped). Month: ฿ of the month's items rated 1–2 ÷ the month's spending without bills, as a %; no line until something is rated. No advice is given: it is the intern's own rating.
- **C3 Lessons (E3).** Exactly 5, in this order: Save first, then spend · Emergency fund · Bills on time · Late-payment interest · Can't pay?. One question, 2 answers each. The last answer counts (`learn[L1..L5] = { ok, pick, at }`); "N/5 done" counts lessons whose last answer is right.
- **C4 Wording.** Every lesson card (and the closed lessons card) carries the learning-only line in EN · TH · KR and its BOT / SET source. The only numbers are the draft's: 10% start and 20–30% (SET), about 1 in 4 (BOT), 3–6 times monthly spending (SET) / essential spending plus debt payments (BOT), late-payment interest at most the contract rate plus 3%, only on the overdue amount, since 1 April 2021 (BOT). **Not used:** the 5% / 8% credit-card minimum-payment figures (they were for 2022 and 2023 only). No product, bank, fund or app names.
- **C5 Beri, privacy, sync (E4).** Lessons, ratings and the hint give no Beri, call no award and add no server action. `learn` travels with FIN's own sync (newest `at` wins per lesson; unknown ids dropped; in `finSig`), `rate` rides its expense. Nothing goes to admin, AI, LINE or Telegram. **No rules change, no functions change.**
- **C6 Sizes.** The hint, the Worth it? card, the Month line and an open lesson stay inside the modal at 320 / 390 px; buttons ≥ 44 px tall.
- **C7 Look (palette 1, owner 2026-12-23: "1 แต่ปุ่มกด บางอันดูใหญ่ ไม่ค่อยสวย").** The 1–5 ⭐ buttons are light (no box, no fill; a soft yellow on hover / focus), 44 × 44 px each, in a row on the left; the date sits on the item's line. Each row's category shows its AI icon like the rest of FIN (see fin-bills R16).

## The 5 lessons (as shown)

1. **Save first, then spend.** Put money aside the day it comes in, and live on what is left. · A suggested start is 10% of your income each month; 20–30% is also fine. · The Bank of Thailand suggests about 1 in 4 of each month's income, less when income is low and debt is high. Q: Money comes in today. What comes first? **Put the saving aside** / Spend, then save what is left. (SET savings, BOT saving)
2. **Emergency fund.** Keep money for emergencies: about 3–6 times your monthly spending. · The Bank of Thailand counts 3–6 times your essential spending plus your monthly debt payments. · Keep it apart, in a savings account. Q: How big an emergency fund do both pages suggest? Whatever is left at the end of the year / **3–6 times a month's spending**. (SET savings, BOT bills, BOT saving)
3. **Bills on time.** Fines for late water, electricity or credit-card bills are leaks that should not happen. · A forgotten bill costs late fees and late-payment interest, and some show on credit-bureau records. · A bill calendar helps (🔁 Bills in FIN). With auto-debit, keep enough money in the account. Q: You pay a bill by auto-debit. What still matters? **Enough money in the account on the day** / Nothing, it pays itself. (SET budgeting tips, BOT bills)
4. **Late-payment interest.** Since 1 April 2021, late-payment interest is at most the contract rate plus 3%. · It is charged only on the overdue amount. Q: Late-payment interest is charged on… The whole loan / **Only the overdue amount**. (BOT)
5. **Can't pay?** If you can pay more than the minimum, pay what you can. · If you cannot pay, contact the lender quickly. Q: You cannot pay this month. What first? **Contact the lender quickly** / Wait and say nothing. (BOT debt help)

## Scripts that drive it

- `fin-lessons-qa` (new, Playwright, the real index.html, clock pinned 23 Dec 2026): C1–C6. `FIN_SHOTS=<dir>` also saves fin-c-*-320/390.png.
- `fin-sync-check` (extended, section 14): C5 — answers per lesson, newest wins, a rating rides its expense.
- Must still pass unchanged: `fin-checkup-qa`, `fin-bills-qa`, `fin-month-donut-caps-qa`, `schedule-checkin-fin-qa`.

## What usually lies

- **"After the day"**: the rating card leaves today's items out on purpose; a test that rates a today item must see nothing saved.
- **Bills** are not rated and are not in the Month % base (the base is spending without bills, like the daily plan).
- **Hours** must be the intern's own; FIN never assumes a work week. No hours → no hint, not a guess.
- **Lesson Beri** stays off (E4). The proposed rule (+2 once per lesson, at most 10) needs a server award action and a functions deploy; it is in the content draft only.
