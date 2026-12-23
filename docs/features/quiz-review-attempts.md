# Reviewing attempts & participants

Admin review of a quiz attempt, pending-table recounts, practice attempts, re-scoring multi-answer choices, the Participants table.

## How to get to it (user POV)

Admin: Kanban ▸ a quiz attempt ▸ Review; Quiz Engine row ▸ 👥 Participants.

## Scripts that drive it

- `ipad-quiz-admin-qa` checks the monitoring strip in Review. V102.770 keeps Details collapsed even for High. The risk badge uses the recorded score when present. Event counts appear separately. Details shows the remaining metrics, the five most recent events and a reminder to review context. Timing has its own independent controls.
- `review-lean-qa` — Review Quiz Attempt: one-row header, Full / Actual marks. V102.527 (owner, `mockups/review-header-lean.html` 1+2+3 + `mockups/review-approved-marks.html` D): the header stays one line even with a long quiz title (ellipsis, full title on hover), the title is the 🔍 alone, Approved / Exam / Practice are small pills on the name line — an approved attempt shows the fruit it was approved with (🍎 100% when the stored score is full, else 🍇 X pts) and the approve buttons disappear; until then they are one compact pair 🍎 100% | 🍇 X.XX (Full marks / Actual + the fruit names in aria-label / tooltip)
- `review-lean2-qa` — Review round 2: ONE status helper (skipped / typed-not-ranked / correct / partial / wrong / review), chip rail + filter, compact bars + Expand all (a skipped or typed-not-ranked Rank card starts folded), ⚠ Low active + points chips on the Cheat / Timing strip (the two approve buttons stay separate), Rank 📋 Copy key, orange unsaved dot on 💾, leaner controls row
- `pending-multi-recount-qa` — two-answer questions recounted correctly in the pending table
- `retake-reason-qa` (intern script, admin half) — V102.601 the pending row shows `🔄 Retake ×n · reason` above Review / Approve when the attempt carries `retakeReason` (self-service retake, intern V101.279); the text is escaped
- `choice-rescore-check` — seven admin paths score a joined multi-answer correctly
- `quiz-practice-review-qa` — practice attempts keep practiceAnswers; Review / PDF use them
- `review-writeup-qa` — 📰 personal review for THIS intern (V102.507): panel under the Review header, AI drafts a formal bullet summary grouped by concept from the wrong answers (no name in the prompt, no pronouns / particles / praise) and ends with a 2–4 item "Read more" list (names, no URLs), ✨ asks before replacing, Send = `quiz_attempts.adminComment` only; intern side escapes + keeps line breaks. V102.525: the panel is two rows — title · one flag chip (tap = next language 🇹🇭→🇺🇸→🇰🇷, remembered) · model rail · note · ✨ · Send at the right corner — then the box
- `quiz-participants-score-qa` — one-time practice attempt shows a score and joins the average
- `participants-header-qa` — lean Participants header: title, Avg, "need 10+"
- `participants-division-avg-qa` — 🏷️ division, ⏱ total + ⌀ per question, amber slow pill
- `participants-active-highlight-qa` — active intern rows highlighted (hwIsActiveUser)
- `quiz-review-feedback-qa` — V102.760 💡 "ควรทบทวน" (`quiz-review-feedback.js`, flag OFF by default: `localStorage.rv_fb_on` or `?rvfb=1|haiku|sonnet`): under each wrong choice a box per question + picked option; ✨ drafts 3–4 Thai lines (🎯 concept · ❌ why wrong · 📖 revisit · 🧠 tip) via `callUniversalAI` (feature `review_feedback`, Claude Haiku 5.5 default), ✅ approve / ✏️ edit / ↻ redraft; header 💡 drafts every wrong option of the quiz after a confirm with a price, then shows `calls · ≈$`. Cached on `quizzes/{id}.reviewFeedback[hash]` (stem + option text) and reused for every intern; only approved text prints in the Incorrect Questions PDF. The prompt carries stem, options, correct, picked and quiz materials only — no name, email, photo, score or cheat data
- `pdf-personal-review-qa` — V102.766 the Incorrect Questions PDF (📄 on the Review header) prints the SENT 📰 Personal review (`quiz_attempts/{id}.adminComment`, same attempt = same intern + round) under Quiz / Student / Date, before the wrong questions: line breaks kept, `**bold**` = amber highlight, Read more list kept, text escaped (no HTML). A localStorage draft (`rv_draft_<id>`) never prints; no / blank comment = the same PDF HTML as before. Fake long Thai review splits across pages between lines; both wrong questions still print. `SAMPLE=<dir>` saves real sample PDFs
- `pdf-review-perq-qa` — V102.771 (owner, B+C) per-question review: the ✨ prompt makes the AI start each block with `[Q2]`, `[Q2, Q4]`, `[GENERAL]` or `[REFERENCES]` (wrong items carry their question number); 📨 Send also stores `quiz_attempts/{id}.adminCommentByQ = {"2": "…"}` (parsed by `rvParseReview`). The PDF prints each block under its own wrong question, a grouped block once (the next question gets `📰 → Q2`), and [GENERAL] + blocks for questions not in the PDF + 📚 references once after the last question. `adminCommentByQ`, when present, wins over the parsed text; an untagged (old) review still prints at the top as before. Intern view / History / preview show the tags as `📌 Q2` / `📚` (index V101.558, `history-lean.js`). Text escaped (no HTML). Mock data only; `SAMPLE=<dir>` saves `sample-perq.pdf`
- `review-first-batch-qa` — the Review modal: no active seconds is no reading (not 0%), 👁 shows what the intern sees and sends nothing, Draft / Sent / Edited

## What usually lies

- Review cards are `.rv-q` wrappers (a one-line `.rv-bar` + the `.rv-card`); folded = the bar shows, open = the card shows. A test that reads a folded card by visibility finds nothing — open it first (Expand all) or read `textContent`.
- `rvStatusOf` is the only place that decides a card's status; the rail counts, the bar chips and the opening rule all read it. A Moderate timing reading whose only flag is Low active stays folded behind its ⚠ chip; any other flag, or High, still opens the Timing card by itself.
- The 📰 panel (`#rv-writeup`) folds with the `hidden` attribute; its inline `display:flex` would win over `[hidden]`, so `#rv-writeup[hidden]{display:none !important}` is what actually hides it — a harness that asserts visibility without that rule passes for the wrong reason.
- Filter / open-card state lives in `window._rvUi` per attempt so the re-render after Save score / Mark correct does not undo it.
- Font Awesome does not load offline, so icon-only buttons measure a few px high in a harness; the ≥ 40 px hit area is the `::after` (`.rv-ctl`, `.rv-chip`, …), assert it with `elementFromPoint`.
- 💡 feedback is keyed by a hash of the question text + option text, not by index: editing the stem or that option orphans the old entry (a fresh ✨ appears) — intended, the old text may no longer fit. The field sits on the quiz doc, which interns also download.
- A multi-select answer is stored joined (`"0\n---\n2"`); a fixture storing an array passes every path that the real data breaks.
