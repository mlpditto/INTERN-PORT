# 📱 iPad · bigger game popups on tablets (round A, V101.457)

Owner 2026-12-04: "ขยายหน้าเกม ขยายปุ่ม และแก้ฟอนต์ที่ส่วนกลางใน PR เดียว". Survey before the change (Playwright WebKit, 6 iPad sizes): every game popup was the 400–440 px phone column (🥣 560) — about half of an iPad Air held upright, a third on its side; ❓ 🔊 ✕ were 23–36 px (🧊 ❓ 10 × 26); buttons and inputs showed a serif face in WebKit (room code, 🔢 number box, the home game names at 744 px). Round A enlarges the phone column; round B (later) is a real landscape layout.

## Who sees it

Only a **tablet-size touch screen**: `(min-width: 700px) and (min-height: 600px) and (pointer: coarse)` — iPad (any orientation), Android tablets. A phone (also on its side: 844 × 390 is under 600 px tall) and a PC with a mouse never match, so they look exactly as before.

## What changes

- `public/game-tablet.css` (loaded in `<head>` after `wolf.css`) + `public/game-tablet.js` (after `game-lock.js`). One shared place; no game file is changed.
- **The 13 game popups** (`cerealModal wolfModal countModal bwModal snModal r13Modal spModal mmModal sbModal llModal bgrModal hrModal escModal`): the popup's `.modal-content` gets CSS `zoom` — the same layout, everything bigger. The factor per game = the largest that fits: ≤ 88 % of the screen width, the game's tallest in-popup screen still fits the height (table `G` in `game-tablet.js`: lobby, ❓ tour, play, end, 🌐 room measured in WebKit; 🥣 counts lobby + play only — its end screen already scrolled on its side), between ×1 and ×1.8. It is worked out again on resize / rotation.
- The popup's own `max-height` (vh) is replaced by the screen height in the popup's zoomed px (`--gvh-<id>`): WebKit does not zoom `vh` inside a zoomed box, Chromium does. Same for ⚫'s 📓 bottom sheet (fixed, inside the popup).
- **Header buttons** (every `<button>` in the game's `.<prefix>-top` row: ❓ 🔊 🔈 ✕ ⬅, the 🧑‍🎨 face): at least 44 × 44 on screen (`calc(45px / zoom)`); the ❓ tours' 🔈 Listen (`#…-voice`, an inline `min-height:0` → `!important`) too. 🧊 Count Fast's ❓ was 10 × 26.
- **Font**: `button, input, select, textarea { font-family: inherit }` — the page font in WebKit instead of serif. Only on tablets: on Chrome phones / PCs it would change how buttons look.

## Size by device (zoom · popup width as % of the screen)

| Game | mini P | mini L | Air P | Air L | Pro13 P | Pro13 L |
|---|---|---|---|---|---|---|
| 🥣 Cereal | ×1.16 · 87% | ×1.02 · 50% | ×1.28 · 87% | ×1.13 · 54% | ×1.62 · 88% | ×1.43 · 58% |
| 🐺 Werewolf | ×1.52 · 88% | ×1.20 · 46% | ×1.67 · 88% | ×1.33 · 48% | ×1.80 · 75% | ×1.68 · 53% |
| 🧊 Count Fast | ×1.52 · 82% | ×1.00 · 35% | ×1.59 · 78% | ×1.09 · 37% | ×1.80 · 70% | ×1.38 · 40% |
| ⚫ Shadow tiles | ×1.48 · 88% | ×1.45 · 56% | ×1.64 · 88% | ×1.61 · 60% | ×1.80 · 77% | ×1.80 · 58% |
| 🔢 Secret number | ×1.55 · 88% | ×1.38 · 51% | ×1.71 · 88% | ×1.53 · 54% | ×1.80 · 73% | ×1.80 · 55% |
| 🪨 Carry 13 | ×1.48 · 88% | ×1.30 · 50% | ×1.64 · 88% | ×1.44 · 54% | ×1.80 · 77% | ×1.80 · 58% |
| 🪞 Memory Fracture | ×1.48 · 88% | ×1.00 · 39% | ×1.57 · 84% | ×1.08 · 40% | ×1.80 · 77% | ×1.37 · 44% |
| 🌙 Midnight | ×1.48 · 88% | ×1.00 · 39% | ×1.60 · 86% | ×1.10 · 41% | ×1.80 · 77% | ×1.39 · 44% |
| 💰 Sealed Bid | ×1.48 · 88% | ×1.25 · 49% | ×1.64 · 88% | ×1.38 · 51% | ×1.80 · 77% | ×1.76 · 56% |
| 🃏 Liar's Ledger | ×1.48 · 88% | ×1.23 · 48% | ×1.64 · 88% | ×1.36 · 51% | ×1.80 · 77% | ×1.73 · 55% |
| ♟ Blind Grid | ×1.45 · 86% | ×1.00 · 39% | ×1.51 · 81% | ×1.04 · 39% | ×1.77 · 75% | ×1.32 · 42% |
| 🎲 House Rule | ×1.48 · 88% | ×1.03 · 40% | ×1.64 · 88% | ×1.14 · 43% | ×1.80 · 77% | ×1.44 · 46% |
| 🔦 Half-Lit Room | ×1.44 · 85% | ×1.00 · 39% | ×1.50 · 80% | ×1.03 · 38% | ×1.76 · 75% | ×1.31 · 42% |

V101.540 ♟ Blind Grid's tallest screen grew to 771 px in Chromium (the goal line under the header, the bigger Lock row; the same in ไทย and English), so table G says 760 (with the 3 % slack): the factor is a little smaller where the height decides (upright iPad Air ×1.51 → ×1.47).

Upright: 78–88 % of the width (🥣 87 %). On its side the height decides: the games with a short tallest screen (⚫ 🔢 🪨 💰 🃏 🐺) get ×1.2–1.8, the tall ones (🧊 🪞 🌙 ♟ 🔦, and 🎲 since V101.492: its play screen shows the 💡 Rules panel open, 675 px) stay near ×1.0–1.1 on iPad mini / Air — that is round B (a real landscape layout).

## Checked

- Taps under zoom (WebKit + Chromium): every visible button in every game's lobby and play screen is hit at the centre of where it is drawn (`elementFromPoint`), real touch taps on a game button and on ✕ land; the 🥣 first-turn coach ring sits on the board; ⚫'s 📓 sheet stays on screen. No game uses pointer coordinates, canvas or drag code.
- Phone 390 × 844, phone on its side 844 × 390, PC 1366 × 768 mouse: every box in every popup and every control's font are the same with and without `game-tablet.css`.

## Known, left for per-game work / round B

- iPad mini on its side (×1.0 for the tall games): the play screens of 🧊 Count Fast, ♟ Blind Grid and 🔦 Half-Lit Room now scroll 20–41 px inside the popup, because the 44 px header row is taller than before.
- 🥣 Cereal's end screen scrolls on an iPad on its side (as before on mini / Air; now also on Pro 13, 765 / 710 px): the zoom counts its lobby + play only. "New game with the roles swapped" stays below the fold on iPad mini landscape — a per-game layout.
- Small text inside games (🎲 board 8 px, kit lobby "you + N 🤖" 8.6 px) grows with the zoom (×1.5–1.8 upright) but is not changed itself; 🔢's 1–100 grid cells (37 × 27 at ×1 → ~63 × 46 upright), 🐺 player-count buttons, 🎲 hand cards are per-game layouts.
- Room code inputs low on the screen in landscape (on-screen keyboard), the 🔢 number box spinner — per game.
- The orange ＋ on the right edge is a half-tab by design (V101.178), fully on screen — not changed.
- `tester-join.js` counts iPadOS Safari ("Macintosh" UA) as a Mac — not changed here.

## QA

`scripts/ipad-layout-qa.cjs` (Chromium in CI; `IPAD_QA_BROWSER=webkit` locally): every game, lobby + play, at 820 × 1180 (≥ 70 % wide, header ≥ 44 px, nothing sideways, no scroll, page font) and 1180 × 820 (wider than the phone column, the same checks); a touch tap on ✕ where it is drawn closes the popup; phone 390 × 844 / 844 × 390 and PC 1366 × 768: identical with and without the tablet file, nothing written on `<html>`.
