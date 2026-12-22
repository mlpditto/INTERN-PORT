# Daily Quiz (intern popup, replaces the daily 📰 article popup) (V101.487, UI V101.489, toast V101.491, Thai first + no snow V101.512, open round first V101.513, question on the score page V101.514, auto-open off by default V101.578)

Owner request 2026-12-08 (via CC-Seek): "ปรับให้เป็น daily quiz แทน Articles ที่ขึ้นมารายวัน / Articles ไปหาอ่านเองใน History".
Interns get a short quiz once a day in the place where the article used to pop up. Articles stop popping up and are read from History.

## How to get to it (user POV)

1. **V101.578: the sheet no longer opens by itself** (R14). The intern opens it from History (**▶ Continue** on today's row) or the 🔔 "still to do" sheet's 🧠 row.
   To have it open by itself again: **Info → ⚙ → ☑ Open Daily Quiz automatically** (เปิดควิซประจำวันอัตโนมัติ · 데일리 퀴즈 자동 열기). With it ticked, once a Bangkok day the **🧠 Daily Quiz** bottom sheet opens (the same slot and waiting rules the 📰 article popup had:
   never on top of Register / Guide / another popup, and it yields to the 🔔 "still to do" sheet, where it is a row instead).
2. The sheet shows **3 questions, one at a time** (single-answer multiple choice). Tap a choice → it locks, the key turns green, a wrong pick red,
   and the question's **explanation** shows under it (no "✓ Correct" line — the colours say it). ▸ Next, and **‹** back to the question before.
   The **🇹🇭 / 🇺🇸 / 🇰🇷** capsule on the **1 / 3** row switches the question, its choices and the explanation to that language (the flag of the language it was written in = the original).
   **Round 1 · own answer first (V101.513):** before the choices, the same 3 questions come one at a time **without choices** — type your own answer, **Skip** (box empty) / **Next ▸**, **‹** back. Nothing is marked yet.
   After question 3, **Answer again with choices ▸** starts **Round 2 · choices** (the step above).
3. After the last question: **n of 3 correct**, **🪙 +1 Beri** (first finish of the day) and a row **‹ Review | Done** — ‹ Review goes back through the questions with their keys and explanations. Each question also shows its question (2 lines, tap = all), then **You wrote / You chose / Answer** on their own lines (V101.513, V101.514).
   Closing early (✕ / backdrop / Esc) keeps the answers given so far.
4. History gets one row per day: **🧠 Daily Quiz · n/3** (chip 🧠 Daily) — tap = the questions with your answers, the key and the explanations.
   Today's row, not finished, says **▶ Continue** and opens the sheet where it stopped (until midnight Bangkok).
5. **📰 Articles:** no popup any more (and no 🔕 button). Every article is still a 📰 row in History (read in place, 🔖 save, Any Q?, Nika), and Codex 📰 links still open them.

## Rules (each one has an assert in `daily-quiz-qa`)

- R1 At most one Daily Quiz popup per Bangkok day per intern (`users/{uid}.dailyQuizPopDay`). A day's quiz can be answered only on that day (00:00–23:59 Bangkok); after that its History row is read-only.
- R2 Everyone gets the **same 3 questions** on the same day (chosen from the pool by the date), so interns can talk about them.
- R3 Pool = single-answer multiple-choice questions **that have an explanation**, from quizzes that are **not live now** (`isActive` off, not a poll, not read-only) and either
  **ended** (deadline passed — so the Daily Quiz never shows the answers of a quiz someone still has to take) or **tagged `daily-quiz`** (sets made for the Daily Quiz).
  Fewer than 3 usable questions = no Daily Quiz that day.
- R4 The pool goes round in a fixed shuffled order, 3 a day: a question comes back only after every other question in the pool has had its turn.
- R5 Answers are saved on `users/{uid}.dailyQuiz.<YYYY-MM-DD> = { q: [quizId#index ×3], a: [choice or null ×3], ok: n, done: bool, at }` — nothing goes into quiz attempts, pts or rankings. The 3 questions stay fixed for that day once picked.
- R6 Finishing all 3 pays **+1 Beri once a day** through the award server (`awardAct('dailyQuiz')`, ledger `beri_ledger/daily_quiz__<day>_<uid>`); the server checks today's entry is done with every answer given. No pts.
- R7 The 📰 article popup never opens (`internArticles` keeps History, Codex links and the admin read counts). The 🔔 "still to do" sheet lists **🧠 Daily Quiz (not done today)** instead of unread articles.
- R8 Fits a 320 px phone; EN / TH / KO labels; Reduce Motion = no animation.
- R9 (V101.489, owner: "Daily Quiz อยากให้มีปุ่มเปลี่ยนภาษาด้วยครับ") Question language capsule: original + the other two of TH / EN / KO. A translation is the admin's one stored on the quiz
  (`quizzes/{id}.translations.<lang>`) while it still fits the question, else the quiz runner's translator (on-device, else Typhoon via `qtTranslateText`), kept in this browser (`dq_tr_<quizId#i>_<lang>`, dropped when the question changes).
  While it works the row says **⏳ Translating…** and the original shows; a failure says so and keeps the original. The choice is shared with the quiz page (`quizUiLang`); never chosen = **🇹🇭 Thai** (V101.512, owner: "Daily Quiz ให้ default เป็น ภาษาไทย ก่อน") — the quiz page keeps its own default. The key and the saved answers are choice positions, so a language never changes them. History shows a translation already made, else the original.
- R10 (V101.489, owner: "✓ Correct ไม่ต้องแสดง เนื่องจากสีบอกแล้ว" / "🪙 +1 Beri แสดงแค่จุดเดียว ที่ popup Daily Quiz") No "✓ Correct" / "✗ Not quite" line (screen readers still hear it).
  The Beri shows only as the badge on the score page — no toast, unless the sheet was already closed when the server answered.
  That toast closes itself after **7 s** with a draining line (no seconds shown; V101.491, owner: "toast มีนับถอยหลังแบบเส้น แล้วหายไปเองใน 7 วิ ไม่ต้องบอกตัวเลขเวลา").
- R11 (V101.489, owner: "แถวเดียวกับ done ควรจะมีย้อนไปดูข้อก่อนหน้าได้") The score page has **‹ Review** next to **Done** (→ question 3); an answered question has **‹** next to Next (→ the one before).
  Going back never unlocks an answer; on a finished day Next walks to the score page again without a second save or award.
- R12 (V101.512, owner: "หาก Daily Quiz เปิดอยู่ หิมะควรหยุด") While the sheet is open the Christmas snow stops (and the candy-cane tape hides, as over a game); it comes back on close. The theme music is not touched. Assert in `christmas-snow-music-qa`.
- R13 (V101.513, owner: "Daily Quiz 3 ข้อ ให้ตอบแบบ Open ก่อน ไม่เห็นตัวเลือก หลังครบ ให้ตอบอีกครั้งแบบมีตัวเลือก") **Open round first.** A day with no choice picked yet starts with Round 1:
  the 3 questions one at a time, **no choices on screen**, a text box (max 300 letters), **Skip** when empty / **Next ▸** when typed, **‹** back; nothing is marked right or wrong.
  After question 3 → Round 2 = the choices (R1–R11 as before). Score, `ok`, `done`, the +1 Beri, the streak and History count **only the choices** (the open round is not graded).
  Typed answers stay **in this browser only** (`localStorage dqOpen_<uid>_<day>`), never in Firestore; closing mid-round keeps them and reopens where it stopped.
  The score page and the History row show per question **the question first** (bold, cut to 2 lines with …, tap = the whole question; V101.514, owner: "ควรแสดงโจทย์ด้วย?"),
  then one line each: **You wrote:** … / **You chose:** ✓ or ✗ … / **Answer:** … ("(skipped)" when skipped; the You wrote line is left out on a device without the typed answers).
  A day that already has a choice picked (started before V101.513, or on another device) goes straight to the choices. EN / TH / KO labels; fits 320 px.
- R14 (V101.578, owner 2026-12-22: "Daily Quiz ให้ปิดการเปิด แบบ auto หากต้องการให้เปิด auto ต้องให้ user เปิดเองที่ setting") **Auto-open is opt-in.** R1's popup runs only when
  `users/{uid}.dailyQuizAutoOpen === true`, set by the intern's own ⚙ Settings box (`#settings-dq-auto`, saved like the other two Settings boxes). Missing, `false` or anything else = no popup,
  so every existing intern starts with it **off**; nothing else changes (`dailyQuizPopDay` is not written, the 🔔 "still to do" row, History ▶ Continue and the +1 Beri work as before).
  The field is the intern's own (not in the rules' server-only list), like `grammarOptOut` / `lineNotifyOptOut`. Turning it on takes effect from the next app load.

## Owner decisions (2026-12-08)

- D1 Questions: **both** — the existing quiz bank (ended quizzes, R3) and sets written for the Daily Quiz. New sets (e.g. drug questions checked by CC-Seek against sources and approved by the pharmacist) go in as a quiz tagged `daily-quiz`, not live (`isActive` off).
- D2 Reward: **+1 Beri per day** for finishing.
- D3 **3 questions** a day.

## Scripts that drive it

- `daily-quiz-qa` (new) — R1–R11, R13 (open round → choices → summary), R14 (no popup unless the box is ticked; the box in ⚙ Settings) on a 390 px and 320 px phone with a fake Firestore
- `award-act-check` — block 17: the `dailyQuiz` kind pays once a day, only for a finished day
- `articles-intern-qa`, `articles-nika-qa`, `articles-history-link-qa`, `owed-remind-qa`, `knowthyself-nudge-qa` — updated: no 📰 popup, no 🔕, History rows unchanged, the "still to do" row is the Daily Quiz

## What usually lies

- The day is the **Bangkok** date, not the phone's date.
- The quiz bank keeps the question stem in `q` (plus an optional case text in `content`) and `correct` as an array — V101.487 read `question` only and found 0 questions on the live bank; fixed in V101.488 (154 usable on 2026-12-08).
- `quizzesCache` starts as `[]`; the Daily Quiz waits for `window.quizzesLoaded` (the first quizzes snapshot) before it decides anything.
- A quiz that goes live again later can have had a question in an earlier Daily Quiz — R3 is checked on the day the question is chosen.
- Adding or removing a quiz changes the pool, so the order of the days after it shifts (today's 3 are saved once picked and do not change).
- Test harness: set `myUserDoc.dailyQuizPopDay` to today or the popup opens over everything on load (the same trap the article popup had). Since V101.578 it also needs `dailyQuizAutoOpen: true` to open by itself at all.
- awardAct needs a functions deploy after merge, or finishing shows no Beri.
- Translated choices must keep their order — the key is a position (R9). A cached translation made from an older wording is ignored (`sig`).
- R13: the open round lives in one browser — typed answers never reach the server, so another phone shows no "You wrote" line.
