# FIN · 🩺 Money check: emergency fund in months + 4 checks (FIN B, V101.599)

Status: **Draft PR, stacked on FIN A (#2768).** Owner 2026-12-23 via PO, from the content draft `fin-B-C-content-draft.md`:
**E1 "A ถาม แบบไม่บังคับ"** (ask for monthly income / allowance, optional, kept in the intern's own FIN only) and
**E2 "A ถูก/ผิด 4 ข้อ"** (4 ✓ / ✗ checks, no overall grade, at most 2 next-step cards). Part B of 3 (A = bills, `fin-bills.md`; C = work hours, ratings, lessons, `fin-lessons.md`).
Everything stays in `fin/<userId>` (owner-only, no admin read). Figures come only from the Bank of Thailand (BOT) and SET Happy Money pages opened on 2026-12-23
(`FIN_SRC` in index.html; the SEC site refused automated access, so nothing comes from the SEC).

## How to get to it (user POV)

1. Home ▸ Schedule ▸ 💰 ▸ **Plan**. Under 🎯 Caps and 🔁 Bills there is a new card **🩺 Money check**.
2. A chip `＋ income (optional) · ＋ emergency fund ✎`. Tap it: two boxes, **Monthly income / allowance** ("optional · only in your FIN") and
   **Emergency fund set aside** ("optional"), Save / Cancel. Saved, the chip reads `Income ฿8,000/month · Fund ฿12,000 ✎`.
3. One line: `🛟 Emergency fund ฿12,000 = 2.4 months · target 3–6 · below the band`.
4. Four rows, each ✓ (green), ✗ (red) or – (not yet, with what is missing):
   `Spending within this month's budget` · `Emergency fund ≥ 3 months` · `No late bills this month` · `Saving ≥ 10% of income`.
5. A source line (links to the BOT / SET pages) and the line
   **"ⓘ General information for learning, not personal financial advice · ข้อมูลทั่วไปเพื่อการเรียนรู้ ไม่ใช่คำแนะนำทางการเงินเฉพาะบุคคล · 학습을 위한 일반 정보이며 개인 맞춤 금융 조언이 아닙니다"**.
6. Below the card, one **What to do next** card per ✗ (at most 2), each with its source and the same learning-only line.

## Rules (checkable)

- **K1 Numbers (E1).** Income and fund are optional; each 0 – 10,000,000 baht, up to 2 decimals. An empty box clears that number; a negative or other bad value is refused with a toast and nothing is saved. Stored as `prof = { income, fund, upd }` in the intern's FIN data.
- **K2 Fund in months.** fund ÷ the average monthly spending of the **3 full months before this one** (Bangkok months; all expenses, bills included, because the SET base is monthly spending), 1 decimal. Target band **3–6 months** (SET: "3 – 6 เท่าของค่าใช้จ่ายต่อเดือน"; BOT counts essential spending plus debt payments, which FIN does not know). A month counts only if it has at least one expense: fewer than 3 → "keep logging for N more months to see this"; no fund → "add the amount you set aside to see this".
- **K3 The 4 checks.**
  1. Budget: spending without bills from the 1st to today ≤ the sum of the daily budgets of those days (`finBudget`, the same numbers Plan shows). No budget set → –.
  2. Fund: K2 ≥ 3 months. Not computable → –.
  3. Bills: no FIN A bill whose due day this month is before today and that is not paid or skipped (`from` respected). Always ✓ or ✗.
  4. Saving: (income − last month's spending in FIN) ÷ income ≥ **10%** (SET start figure); the row also shows **about 25%** (BOT: "ประมาณ 1 ใน 4 ของรายได้"). No income, or last month not logged → –.
- **K4 No overall score (E2).** No number out of 4 or 100, no grade, no colour for the card as a whole.
- **K5 Next steps (E2).** One card per ✗ in check order, **at most 2**; – rows get none. Texts (from the draft): budget → "Set a daily budget you can keep, and save first, then spend." (SET plan) · fund → "Put a little aside each month in a separate savings account until it covers 3 months." (BOT saving) · bills → "Add your bills to 🔁 Bills so FIN reminds you; if you use auto-debit, keep enough money in the account." (BOT bills) · saving → "Try saving 10% of your income first, the day the money comes in." (SET savings).
- **K6 Wording.** Every card (the check card and each next-step card) carries the learning-only line in EN · TH · KR and a source line. No product, bank, fund or app is named or recommended; the only names are the two sources.
- **K7 Privacy and sync.** `prof` travels only with FIN's own sync to `fin/<userId>` (newest `upd` wins the whole record; `finSig` includes it). Nothing goes to admin, AI, LINE or Telegram. The existing owner-only rule has no field list: **no rules change, no functions change**.
- **K8 Beri.** The check gives no Beri and calls no award.
- **K9 Sizes.** The card, the open form and the next-step cards stay inside the modal at 320 / 390 px; buttons ≥ 44 px tall.

## Scripts that drive it

- `fin-checkup-qa` (new, Playwright, the real index.html, clock pinned 23 Dec 2026): K1–K9. `FIN_SHOTS=<dir>` also saves fin-b-*-320/390.png.
- `fin-sync-check` (extended, section 13): K7 — prof from device A reaches B, the newer edit wins, an old doc without prof still syncs.
- Must still pass unchanged: `fin-bills-qa`, `fin-month-donut-caps-qa`, `schedule-checkin-fin-qa`.

## What usually lies

- **"Full months"** are the 3 calendar months before the Bangkok month of today, not the last 90 days; the current month never counts.
- **Bills** count in K2 (all spending) but not in K3.1 (the daily budget leaves bills out, FIN A D1). Mixing the two is the easy mistake.
- **Saving** is an estimate (income minus what FIN saw); an intern who logs only part of their spending looks like a saver. The row says "income − spending in FIN".
- **The signature.** `finSig()` must include `prof@upd`, or an edit merges but never reaches the other device.
