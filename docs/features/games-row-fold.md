# 🎮 Games row folds on phones (V101.620)

Owner 2026-12-24 (via PO, after an iPhone / LINE screenshot of V101.619: "ใน iPhone เกม ไม่ถูกพับ ?"): **"พับได้ ค่าเริ่มต้นพับ"** — foldable, folded by default.

Before: on phones (< 768 px) the games were `#u-games-row`, always open under History (V101.368); only the PC card `#section-games` (≥ 768 px) had a Games bar that folds.

## How to get to it (user POV)

1. Open the intern hub on a phone (under 768 px wide). Under History there is a **🎮 Games** bar in the same style as the Mission / DD Codex / History bars (purple top line, title, chevron).
2. The bar is **folded the first time**. On the right it shows what is inside: **🔓 open / all** games (for example `🔓 12 / 23`) and **✨ n** when games were newly unlocked.
3. Tap the bar (or press Enter / Space on it): the games grid opens under it, exactly as before (tiles, 🔒 LV labels, ✨ NEW, 👀 watch corners, the LV line). The summary chips hide while it is open, because the same numbers are in the grid.
4. Tap again: it folds. This phone remembers the choice (open or folded) after a reload.
5. On a PC (768 px and wider) nothing changes: the phone bar is hidden and the PC Games card keeps its own fold (open by default, `gamesSectionOpen`).

## Rules — checked by `scripts/games-row-fold-qa.cjs`

G1. **Phones only.** The bar `#u-games-card` shows under 768 px and is hidden at 768 px and wider; the PC card `#section-games` is unchanged.
G2. **Folded by default.** With nothing saved, the grid (`#u-games-body`) is hidden and the bar says `aria-expanded="false"`.
G3. **Tap / Enter / Space toggles** it; `aria-expanded` follows (`true` open, `false` folded); the chevron turns.
G4. **Remembered per device** in `localStorage.gamesRowOpen` (`'1'` open, `'0'` folded). It is a separate key from the PC's `gamesSectionOpen`, because the two defaults differ (phone folded, PC open): sharing one key would make a phone fold close the PC card, or a PC default open the phone row.
G5. **Summary while folded:** `🔓 open / all` counted from the phone tiles (`#u-games-row .u-game`, locked = `.gl-lock`) and `✨ n` newly unlocked (`.gl-new`), 0 shows no chip; filled by the same `hubFoldSum()` that game-lock calls after every level change; each chip has a title in English · Thai · Korean. Hidden while open.
G6. **Bar label:** `Games` in English always, `เกม` with Thai on, `게임` with Korean on (the site's English + second-language rule).
G7. **Tap size and fit:** the bar is at least 44 px tall and full width; at 320 and 390 px the title, chips and chevron sit on one line with no side scroll, in EN / TH / KR.
G8. **Inside works the same when open:** same ids, handlers, locks and watch corners; nothing else on the page moves.

## Scripts that drive it

- `scripts/games-row-fold-qa.cjs` — G1–G8 on the real `index.html` at 320 / 390 (EN / TH / KR) and 1024 px.
- `scripts/games-row-qa.cjs` — the grid itself (opens the bar first).
- The game tests that tap a phone tile (`game-lock-qa`, `watch-bots-card-qa`, every `<game>-qa`, `scripts/lib/game-kit-harness.cjs`) set `gamesRowOpen = '1'` first, because they test the games, not the fold.

## What usually lies

- **"The games are gone."** For anyone who never touched it, the row is now folded; the bar's 🔓 chip and the title show they are inside.
- **🔓 23 / 23 before the level loads.** GameLock locks nothing until the LV is known, so the count is briefly "all open" (same as the PC summary).
- **The PC bar is not this bar.** `gamesSectionOpen` (PC, open by default) and `gamesRowOpen` (phone, folded by default) are separate on purpose.
- **Signed-in data is not in the harness.** Real LV / lock counts are a manual check on a real account.
