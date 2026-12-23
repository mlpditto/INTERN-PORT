# Quality Audit, Rewrites, Compare & Jev

The review toolbar: Quality Audit scorecard, Rewrites, Clinical angle, the Comparison modal with Model B and Jev, duplicate cleanup.

## How to get to it (user POV)

Admin: Quiz Engine ▸ a quiz ▸ Review / Compare.

## Scripts that drive it

- `audit-model-rail-check` — audit / rewrites model rail: a tab per provider
- `audit-progress-check` — audit progress clock + model line
- `audit-multi-fix-qa` — scorecard multi-select → one ✦ fix call
- `audit-readfirst-qa` — Read first scored as an optional 8th dimension; rule badge
- `graphite-toolbar-qa` — audit / rewrite popup: Sakura tabs, 13 compact chips, 320–1024
- `clinical-angle-chip-qa` — 🩺 Clinical angle block in batch + single prompts
- `rewrites-head-lean-qa` — Rewrites header in two quiet rows: model row folded into a chip beside ↻ Rewrite (tap opens it, remembered), ✨ 🩺 ⤓ unboxed, titles ✓ ✓ · 📊 summary chip · result pill on one line
- `compare-top-bar-qa` — Comparison controls as two top lines
- `compare-footer-lean-qa` — Model B on one row + one icon action row
- `compare-modelb-rail-check` — Model B chips carry owner logos; Grok trial kept
- `quiz-compare-close-qa` — Compare modal closes and reopens by click / Enter / Space
- `quiz-list-stem-qa` — AI rewrites put listed items (ก ข ค ง) one per line, question last in bold, options = labels; Compare keeps the line breaks
- `jev-compare-check` — Jev "same fact?" scoring: batching, cache, symmetry
- `jev-chip-qa` — Jev chip beside each n-gram match
- `jev-quiz-check` — Jev check engine: what is asked, thresholds, stale translations, cache, languages present, no quizId = questions on screen
- `jev-quiz-check-qa` — Jev check box: matrix (questions × 💡 + languages), runs before the first Save (🌐 after Save), Compare side by side, inline timer
- `quiz-cleanup-qa` — duplicate cleanup: multi-quiz marking, whole-quiz removal
- `compare-model-label-qa` — the Compare modal's model badge names trial models instead of the generic "AI"
- `jev-repeats-check` — Jev check against other quizzes: pairs need a rare shared word, capped list, only "same fact" shown
- `review-rank-qa` — the Review tools are Rank-aware (rewrite prompts, Quality Audit)
- `scorecard-toolbar-2-lines-qa` — the Scorecard (Quality Audit) toolbar is 2 lines at most in its 780 px popup

## What usually lies

- The rails are built from the model registry; a registry sync normalises trial models, so a hard-coded chip count breaks on the next registry PR.
