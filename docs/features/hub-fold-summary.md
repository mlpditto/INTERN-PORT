# Folded hub bars show a summary (PC, V101.557)

Owner pick 2026-12-18: C ("แถบพับแสดงสรุป"). On a wide PC every hub section folded left a long empty bar; a folded bar now shows what is inside as small chips.

## How to get to it (user POV)

1. Open the hub in a PC browser, 1024 px or wider.
2. Fold a section (tap its bar). The bar shows chips on the right, before the chevron:
   - **Mission**: 🧠 quizzes you scored on · 📖 logs with an admin bonus.
   - **DD Codex**: 💊 drugs · 🩺 diseases in the codex.
   - **Games**: 🔓 games open to you / all games · ✨ newly unlocked.
3. Open the section: the chips go, because the same numbers are inside it.
4. History already had its own chips (points, coins) and is unchanged.

## Rules — checked by `scripts/hub-fold-summary-qa.cjs`

F1. **Only numbers the page already has.** `hubFoldSum()` copies the Mission tab bubbles (`#mtab-quiz-count`, `#mtab-reflection-count`), the codex badges (`#dc-count-badge`, `#dx-count-badge`) and counts the game tiles. No Firestore read is added.
F2. **0 or unknown shows no chip.** The DD Codex counts are known only after the codex was opened once in the session, so its bar is empty until then.
F3. **Each number once.** The summary shows only while its section is folded (CSS `:has()` on the section content's inline `display: none`).
F4. **PC only.** Under 1024 px no summary shows (the phone bars are already full). Exception since V101.620: the phone 🎮 Games bar (`#u-games-sum`, see [games-row-fold](games-row-fold.md)) shows 🔓 / ✨ while folded, filled by the same `hubFoldSum()`.
F5. **Hover in three languages** (English, Thai, Korean) on every chip.
F6. **Games bar order:** title · summary · LV line (`#gs-lv`) · chevron, no overlap.

## Scripts that drive it

- `scripts/hub-fold-summary-qa.cjs` — all of F1–F6 on the real `index.html` at 1280, 1023 and 390 px.
- `scripts/game-lock-qa.cjs` — the lock labels the 🔓 count is read from.

## What usually lies

- **An empty DD Codex bar is not a bug.** The codex loads when it is first opened; before that there is no count to show.
- **🔓 20 / 20 before the level is known.** GameLock locks nothing until the LV has loaded, so the count is briefly "all open".
- **The mockup's numbers were samples** (📌 3 · ⏰ 1 today · 📖 12 / 40). The real chips are the ones listed above.
- **Signed-in data is not in the harness.** The test sets the counts by hand; a real account is a manual check.
