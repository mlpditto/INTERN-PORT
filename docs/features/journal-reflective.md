# Journal (intern) & Reflective Review (admin)

The one-page Journal, admin Reflective Review (model rows, writing analysis, diff preview, bonus, tip), note review.

## How to get to it (user POV)

Intern: home ▸ Journal. Admin: Kanban ▸ a reflective card ▸ Reflective Review.

## Scripts that drive it

- `rules-private-reads.emu` (emulator, not CI) — V101.548: `reflective_logs`, `submissions`, `works`, `quest_submissions` are read by their owner or an admin only (social posts stay shared); the page's own queries (by `userId`) still work
- `journal-one-page-qa` — Journal design A: no tabs, entry · Note fold · recent; V101.247: Message → `admin_notifications` + the intern's own copy `intern_messages/{same id}` in ONE batch (a failed send writes neither) — the copy shows in History (`history.md`)
- `reflective-model-row-qa` — vendor-first MODEL rows, trial chips survive a reload
- `reflective-grammar-lean-qa` — Writing Analysis column: Issues → Suggestions → Why; Apply per change / all
- `reflective-diff-runs-qa` — Edited preview word diff: Thai phrase whole, no side padding, space is a space
- `writing-analysis-five-qa` — Writing Analysis five (V102.645): invisible / missing grade draws no pill, 🔴 High 🟠 Med ⚪ Low, 💬＋ Tip vs ✏ Try / Try all, the first Try rings + scrolls the preview, the earlier result fades under "⏳ model reading…"
- `reflective-writing-tip-qa` — ➕ Add tip to reply in the reply language with a reference
- `reflective-bonus-footer-qa` — Bonus in the footer beside Save; AI pick ringed 💡
- `reflective-mood-emoji-qa` — admin shows the saved mood emoji, not 📝
- `journal-feedback-reply-qa` — admin ▸ Dashboard ▸ 💬 Journal feedback (`public/journal-feedback-admin.js`, V102.526): ↩ Reply writes the intern's copy `intern_messages/{same id}` (set + merge, backfilled fields, who / when) and marks the notification read; the reply shows under the message, can be updated, draft survives a repaint
- `note-review-qa` — note review: paired deletion, award history, concurrent edit guard
- `writing-progress-qa` — the intern's Journal progress card (`public/writing-progress.js`): weekday-aware streak (Sat / Sun never break it, Fri → Mon is consecutive, a weekend entry counts, today not written keeps it alive), 8-week heatmap (number + latest mood + grade bar in each cell, tint = words, detail line, month labels, weekend strips), month chip = `monthlyProgress.summary()` (target → n/target + green ✓, none → just n, tap = goal editor), mentor-grade strip (`latestGrammarGrade`: hidden under 2, caption from 3, calm colours), new-intern short view, EN/TH/KO
- `lnr-ai-qa` — V102.611 admin Learning Note Review ✨ AI (owner pick C + model + steer): the shared vendor-first model picker (AI Settings default) and a 🧭 steer box under the note; never runs on open; one run → a card of ⚠️ wrong / 📏 missing / ✅ right (with quotes) and dashed ✨ ghosts where they are used (pts snapped to the chip scale, ⭐ n, ↓ Use comment draft, ✨＋ tags) that are never picked for you; reset per note, a stale answer is dropped; the note is fenced data in the prompt; one retry, then an inline error. (`lnr-review-lean-qa` covers the rest of this modal.) V102.620 adds the 🔎 search plan (owner pick C): a card of ❓ question · 📚 library · 📘 guideline · 🔬 PubMed query · ✍️ write back under the checks, all ticked; ＋ Send plan is off until tapped, unticked steps stay behind, saved as `submissions.searchPlan` [{k,t}]. `lnr-review-lean-qa` also pins v2: one word beside each quick-feedback emoji ≥ 900 px, a grey "Conversation 0" while empty, the faded button reads "⭐ Pick pts first".
- `ln-plan-qa` — V101.298 intern side of the 🔎 plan, real index.html on a phone: Work ▸ History note detail shows it under the 💬 comment; ticks kept on this device (localStorage `lnPlan:<id>`, no rules change, the admin does not see them); 🧭 Nika fills the DD Codex Ask box with the question; ↗ PubMed opens the query; ✏️ Update note lights at n/n and opens a NEW Learning Note (`↻ title`, old text + what to add) — interns cannot edit a reviewed note.
- `journal-no-default-mood-qa` — the Journal opens with no mood chosen; one tap is needed before a log can be sent
- `journal-tour-qa` — the Journal tour (journal-tour.js) on a touch phone
- `journal-halloween-qa` — Halloween Journal look, 20 Oct – 2 Nov (Bangkok)
- `journal-feedback-delete-qa` — admin ▸ Dashboard ▸ 💬 Journal feedback: 🗑 Delete
- `lnr-review-a-qa` — Learning Note "Review & Score" layout A on the real admin.html
- `reflective-claim-all-qa` — claimReflectivePoints takes one id or many in one transaction, a single score increment
- `reflective-focus-ko-qa` — the FOCUS pills and rewrite chips follow the one TH / EN / KO chip
- `reflective-lang-sync-qa` — the reply language follows the text (Thai / English / Korean by script)
- `reflective-row-labels-qa` — the two model rows say what they are for
- `rules-intern-messages.emu` (emulator, not CI) — the `intern_messages` rule (the intern's own copy of a Journal message)
- `rules-reflective-claim.emu` (emulator, not CI) — the `reflective_logs` claim rule: an intern collects the mentor's bonus on their own entry, nothing else

## The intern's progress card (V101.232)

Journal page ▸ the card under the tabs — one heatmap that holds everything (owner's pick "A + C + check", mockup "Heatmap all-in-one v1"). Each cell carries the **day number**, the **mood emoji** (the latest entry's; a neutral · when none) and the mentor's **writing check** as a coloured bar along the bottom (ดี green · พอใช้ amber · ควรปรับ calm indigo, never red; drawn only once ≥2 entries are graded); the tint is that day's words. Collapsed: 🔥 streak · 📅 month (n or n/target) · ○ Today, then the last 4 weeks at 34 px cells with the tapped day's one-line detail + a legend beside them. Tap the header: 8 weeks, the detail line, the legend and the old stats (words, active days, language bar, top moods, plus "recent checks mostly X · getting better" from 3 / 6 graded entries). Empty weekend days are 6 px strips; a weekend day with an entry is a 16 px cell; a month label sits above the column holding the 1st. The streak is weekday-aware (Sat/Sun never break it, Fri → Mon is consecutive, a weekend entry counts, today not written keeps it alive) and is its own helper — History's `getReflectiveStreak` and the Daily Streak (badges / Beri) are unchanged. The month chip is `monthlyProgress.summary()`'s Journal row (target → n/target + green ✓, none → just n; tap = the goal editor). The grades are `latestGrammarGrade` / `latestGrammarTs` on the intern's own `reflective_logs` docs, written by admin `persistGrammarGrade`; the intern already receives those docs, so no rules change.

## What usually lies

- `renderWordDiff` / `diffWords` are module-scoped — not on `window`. Drive them through `renderGrammarAnalysis` → `grammarApplyAll()` and read the preview DOM.
- A Thai-edged diff run gets `padding:0`; asserting on the class alone misses a regression in the inline style rule.
