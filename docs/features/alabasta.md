# Alabasta inbox (cases & products)

The admin case / product review inbox: lean panes, status rail, reject chips, bulk delete, product photo tools.

## How to get to it (user POV)

Admin: Dashboard ▸ Alabasta.

## Scripts that drive it

- `alabasta-lean-qa` — lean Case pane header, ⋯ menu, status rail
- `alabasta-product-reject-qa` — Reject modal chip rail, Product pane, inbox banner
- `alabasta-delete-missing-user-qa` — Bulk Delete survives a case whose user doc is gone
- `product-photo-edit-qa` — original captured once; replace / remove / revert paths
- `product-photo-ai-qa` — photo AI: model, prompt rules, image over text, refusals rejected
- `alabasta-more-menu-clip-qa` — the ⋯ menu of a Case row opens inside the viewport
- `case-article-qa` — Cases row: icon-only actions (✅ Review, 🖼️ Case Card, 📰 Article from the case)
- `case-dup-qa` — New Cases: a case the same intern sent twice (matcher, scorecard, chip / window)
- `case-edit-hn-name-qa` — Edit Case Note: HN and the patient's name can be corrected, every change logged (editHistory)
- `case-edit-lean-qa` — Edit Case Note: lean layout
- `case-import-check` — Import PDF, server side: flags, identifiers reported, only JPEGs pass, admin only
- `case-import-qa` — Import PDF in the browser: every page needs a bar or a tick, every finished picture is looked at before Send (V102.794), bars burnt into a new JPEG, only that goes out, a warning blocks the card
- `case-jev-system-check` — Jev suggests a case's system: identifiers stay out of the request, only sure answers that differ
- `case-jev-system-qa` — the Jev suggestion row: ✓ saves the system, ✕ hides
- `case-merge-qa` — Merge with a preview: both notes and systems stay, the other case folds with 0 points, Undo restores both
- `merge-repeats-qa` — repeats in a merged note: exact repeats struck and back on a tap, drugs and doses never cut
- `case-no-edit-qa` — ✎ Case No.: fixes a wrong case number on a New Cases card; the intern's History copy follows
- `case-review-ai-qa` — Cases ▸ Review: the AI check uses the model picked in the Case Note's Model rail
- `case-review-reply-qa` — Review Case Score: lean (2 rows) + the admin's reply to the intern
- `case-score-inline-qa` — the Score card of Edit Case Note is the review: one tap = one award, a new score reverts the old one, Undo
- `case-summary-privacy-qa` — what the Case Card summary may say (age / birth year / occupation stay; day + month of a date do not)
- `case-card-prompt-qa` — the Case Card poster text, both layouts
- `case-card-id-badge-qa` — every Case Card carries its case id in the top-right corner, also in the downloaded PNG
- `case-card-gallery-qa` — a generated Case Card is kept in the Codex Gallery at once
- `case-card-multi-qa` — the multi Case Card sheet: two at a time, one failure stops nothing and retries alone, Stop
- `case-card-ask-next-qa` — Case Card Studio ❓ Ask next: the AI drafts, the admin edits
- `case-studio-model-rail-qa` — Case Card Studio model rail with vendor logos and prices
- `case-studio-tour-qa` — Case Card Studio step-by-step tour
- `casecard-gen-timer-qa` — Case Card Studio: the seconds count while an image is generating, the total stays
- `casecard-ready-qa` — Case Card Studio: "Generating" + its clock live on the Generate button only
- `casecard-user-avatar-qa` — Case Card Studio: the sender's picture (or an initial) beside the case number chip

## What usually lies

- `batch.update()` on a missing doc fails the whole batch — the fixture needs one case whose `users/{id}` is absent.
