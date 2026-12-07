# ⏸ Break during a quiz (intern) (V101.289 · V101.480)

A learner can stop a graded quiz for a while and come back to it later. The answers already given are kept, and the clock does not run during the break.

V101.289 allowed a break only on a 📖 Read first page. This version (owner pick ก + ค, 2026-12-07, after a user asked for a pause) adds two more places to take a break:
- **ก:** on any question, even when the quiz has no Read first page
- **ค:** in the middle of a question. The question and its choices are blurred and the clock stops

## How to get to it (user POV)

1. Admin: Quiz Editor ▸ ⏸ Break chip. A NEW quiz starts with it ON (owner, 2026-12-07); a quiz saved before keeps what it had (`allowBreak` is not rewritten), and admin can switch it off.
2. Intern: Mission ▸ the quiz card ▸ Start. On a question page the runner shows a round **⏸** in the top row, next to the timer. On a 📖 Read first page, **⏸ Break** stays beside ▶ in the footer, as in V101.289.
3. Tap ⏸. A sheet opens with:
   - the reason chips (🏥 work · 🍱 meal · 📶 signal · ✍️ other, optional)
   - how many breaks are left
   - the time left
   - the deadline

   Cancel writes nothing.
4. Tap **⏸ Take a break** (พักเลย) in the sheet. On a Read first page the runner saves and closes, as in V101.289, because no clock has started there yet. On a question page the break stays in the runner:
   - the question text, its image and its choices blur (พักอยู่ — โจทย์ถูกเบลอ), and nothing under the blur can be tapped
   - the timer shows `⏸ 0:42` and does not move
   - a yellow box under the header says `⏸ On a break · question n`, says that the break is saved and the app may be closed, and has a big **▶ Resume** button (ทำต่อ)
   - ✕ closes the runner without asking. The break is already saved, so ✕ does not say "answers NOT saved"
5. To go on, tap ▶ Resume. The blur goes away and the clock goes on from the same second.
6. If the learner closes the app or the page during a break, the quiz card shows **▶ Resume**, as in V101.289. Tapping it opens the same question, still blurred, with the same answers, the same choice order and the same time left. Tapping ▶ Resume again unblurs it.

## Rules

- B1 ⏸ is shown only on a graded quiz with the ⏸ Break chip on. It is never shown in practice, on a poll, on a learning set or after the deadline. (unchanged)
- B2 At most **2 breaks per attempt**, counted together wherever they were taken (Read first, before answering, or in the middle of a question). After the second break, ⏸ is hidden. (unchanged count)
- B3 ⏸ works on the Read first page (as before) **and on every question page**, whether or not the quiz has Read first pages.
- B4 During a break, the question text, its image and its choices are blurred. Taps, keys and text selection on them do nothing, so no answer can change during a break.
- B5 During a break, no clock runs:
  - in a per-question quiz, this question's seconds left stay the same
  - in a total-time quiz, the total stays the same
  - the bonus pool for later questions is not touched
- B6 ▶ Resume goes on from the exact second that was left when the break started. It never gives back a full timer.
- B7 Leaving the page or switching apps during a break adds no cheat points. The 🕵 cheat detector stops at ⏸ and starts again at ▶ Resume.
- B8 Each break is saved on the attempt as `breaks[]` `{ at, back, step, reason, where, seen }`:
  - `where` is `primer`, `question` or `answered`
  - `seen` is how many seconds the question was on screen before ⏸
  - the attempt stays `started` with `pausedAt` set until ▶ Resume
- B9 If the deadline passes during a break, what was answered is sent once, without the Submit confirm (unchanged, `breakAutoSubmitted`).
- B10 Admin sees the breaks on the attempt row (⏸ count · minutes · reasons, as today). A break taken in the middle of a question also gets a mark (`· mid-Q n`). This mark and the chip being on for a new quiz (step 1) are admin.html changes, owned by CC-INT-ADMIN (V102.x); the intern side reads only `allowBreak === true`, so an old quiz without the field stays without ⏸.

## Scripts that drive it

- `quiz-break-qa` (existing, extended):
  - ⏸ on Read first still works
  - ≤ 2 breaks
  - not in practice or after the deadline
  - Cancel writes nothing
  - card ▶ Resume
  - auto-send at the deadline
- `quiz-pause-mid-qa` (new): one assert per rule B3–B8:
  - ⏸ on a question page of a quiz with no Read first (B3)
  - blur on, and a click on a choice does not change `userAnswers` (B4)
  - the timer text does not change for 3 s, in per-question and total-time mode (B5)
  - after ▶ Resume, the same second is left (B6)
  - `visibilitychange` during the break adds no cheat points (B7)
  - the saved `breaks[]` row has `where` and `seen` (B8)
  - reopening from the card restores the same step, answers, order and seconds, still blurred (B6)

## What usually lies

- **The blur hides the text from the eye only.** The question was already on screen before ⏸, and browser tools can read text under a blur. The break is a convenience, not a way to stop cheating. What actually protects against cheating is the `where` / `seen` record that admin sees (B8, B10).
- **The old resume code gives a full timer back:** `qzBreak.restore` sets a per-question clock to the full `question.timer`. That was right when a break could only start on Read first, where no clock had started yet. For a break in the middle of a question, it must use `stepTimeRemaining[step]` (B6).
- **The timer has three counters that move:** `timeLeftForStep`, `stepTimeRemaining[]` and `durationsPerQuestion[]`. All three must stop. A test that reads only the timer text misses a `durations` that keeps growing.
- **iPad Safari may not send `visibilitychange` when the screen locks:** test B7 with both `visibilitychange` and `pagehide`.
