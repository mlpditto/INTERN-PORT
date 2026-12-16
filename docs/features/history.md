# History (intern Work accordion)

The home History accordion: header totals, rows, bucket labels by language, reflective detail, rail cards, delete menu.

## How to get to it (user POV)

Intern: home ▸ History accordion (desktop: right rail with flood + news cards).

## Scripts that drive it

- `history-header-qa` — accordion titled History, totals in the header even when folded
- `history-header-clip-qa` — the last totals pill is not clipped by overflow:hidden
- `history-lean-qa` — rows via history-lean.js in a vm (no browser)
- `ln-plan-qa` — V101.298: a reviewed Learning Note with `searchPlan` shows the 🔎 plan checklist under the 💬 comment (ln-plan.js; see journal-reflective.md).
- `history-lean-qa` also pins V101.281 (owner pick A, `mockups/history-note-row.html`): a Learning Note row shows its NAME first — a note the intern did not name carries the first line of its content as the title, shown faint and one line (`.hl-tt-auto`, never grows on tap); the meta line adds `· 🏷 n`; the expanded part is the note itself (`renderMd`, else escaped with line breaks) + tag chips; the sourceType / sourceId key/value dump is gone.
- `history-lean-qa` also pins V101.280: a graded standard quiz without feedback shows an amber **💬 No feedback yet ยังไม่ได้ให้ feedback** pill in its actions (opens the feedback sheet); gone once `feedbackGiven` is set. The icon-only 💬 circle was not understood as "you still owe feedback".
- `history-consistency-qa` — date / bucket / status pills follow the UI language (EN TH KR)
- `history-reflective-detail-qa` — a Reflective Log card shows the text and the mentor comment
- `history-delete-menu-qa` — 🗑 ▸ Request delete form is not clipped near the bottom
- `history-news-qa` — news rail card: parseDrugNews on a live-shaped fixture
- `history-flood-rail-qa` — flood rail card: at-risk places, wide screens only
- `intern-messages-history-qa` — ✉️ To admin rows (`public/intern-messages.js`, V101.247): the intern's own copy of a Journal message + the admin's 💬 reply (↩ Replied pill, new dot for a day, row moves to the reply time); score 0, never pending, not in the streak / Schedule heatmap, no 🗑; only `intern_messages where authUid == me`
- `daily-quiz-qa` — 🧠 Daily Quiz rows (`public/daily-quiz.js`, V101.487): one row per day (🧠 Daily chip), ▶ Continue on today's unfinished one, past days read-only — see `daily-quiz.md`
- `history-claim-pill-qa` — a mentor bonus on a Journal row waits as a 🎁 pill (tap = claim in place), not in the pt until claimed
- `history-whitespace-qa` — History with less whitespace

## What usually lies

- The submissions mirror keeps reflective text as `description`; a fixture using `content` reproduces the old "No reflection content" bug instead of testing the fix.
- Rail cards exist only ≥ 701 px — the phone harness never sees them.
