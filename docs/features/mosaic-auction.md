# ◈ Mosaic Auction · a sealed-bid tile auction on a 3×3 board

Status: **DRAFT — waiting for the owner's ✓** (2026-12-06). Name chosen by the owner 2026-12-06 ("อยากให้ชื่อยังมี Auction" → Mosaic Auction).
Open idea, our own build: closed bidding where every bid is paid, the winner of each shape stays hidden (even from themselves) and the dearest
price of the round is kept secret. Mechanics only — no names, art, theme or look from any TV show. Research: `Shared/bingo-auction/rules-research.md`
(CC-Seek, 2 sources); UX/UI: `Shared/bingo-auction/uxui-draft.md` + 5 mockups (GM-GPT, from the owner's ChatGPT draft).
Owner 2026-12-06 "เอาตามที่แนะนำ": the five open questions all take option **A** (rules 9, 10, 14, 15, 18 below).

## Scope (ขอบเขต)

Stage 1 (this doc, one PR): ▸ play **you + 🤖 bots** on the 🧰 game kit, **6 seats** (lobby chips 6 · 7 · 8), 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard.
Stage 2 (own PR, after the owner tries stage 1): 🌐 **friends rooms** (2+ people, the host fills the rest with bots) with the secrets kept server-side.
The 🎬 step tutorial and its voice come after stage 1 (script to the owner for ✓ first, as the other games).

## How to get to it (user POV)

1. Games grid / 🎮 Games / 🎮 menu ▸ **◈ Mosaic Auction** (16th tile). Lock level: **owner picks** (see "Open for the owner").
2. Lobby: seats 6 · 7 · 8, bot level, `▸ Play with bots`; ❓ how to play, 📄 Rules.
3. **Choose a shape** (20 s): tap ● ▲ ■, `Lock ●`. Each seat's shape shows on the seat row as soon as that seat locks.
4. **Place your bid** (25 s): tap coins (tap again to take back, `Clear`), `Seal bid · n`. The row shows `Bidding` / `Sealed` per seat.
5. **Round reveal** (5 s, or `Next round` with bots): per shape the number who chose it and the winning price, `Secret`, or `No bids`.
6. After round 7: `Placing tiles…` → my board as the system laid it → lines · cells filled · coins left → the places of the whole table.
7. Any time during play: `My board` (empty preview 3×3 + my coins), `Round history`, 📄 Rules.

## Rules (กติกา) — each line is checked by a script

### The game
1. 1 game = **7 rounds**; each round = choose (20 s) → bid (25 s) → reveal (5 s). About 6 minutes to the result.
2. **6 seats** by default (6 · 7 · 8); bots fill every seat that is not you.
3. Every seat starts with the same coins: **1 ×3 · 2 ×3 · 3 ×2 · 5 ×1 · 10 ×1 = 30**. A coin is whole: no change is given (to pay 4 you may need 5).

### The board (same for everyone)
4. The 3×3 board, 3 cells per shape:
   ```
   ● ▲ ■
   ■ ■ ●
   ▲ ▲ ●
   ```
   Lines = **8** (3 rows, 3 columns, 2 diagonals). Every line needs at least 2 shapes.

### A round
5. **Choose**: each seat picks exactly one shape and locks it; a locked shape shows to everyone at once. It may be changed until locked.
6. **Bid**: each seat seals a set of its own coins for the shape it chose; the total is the bid. The minimum is 1.
7. **Every sealed coin is paid**, win or lose.
8. **Winning**: the highest bid on a shape wins **as many tiles of that shape as seats that chose it** this round (3 chose ● → 3 ● tiles).
   Equal highest bids share the tiles evenly, **rounded down**; the rest are lost.
9. **Time runs out** (A): no shape locked → the system picks one at random. No bid sealed → the bid is **0** and that seat goes to the **bottom group** (rule 18).
   A bid the room already received stands even if the player leaves.
10. **Out of coins** (A): play goes on; `No coins left` shows to that player; a round with no coins is a 0 bid → bottom group. A warning shows when the coins left
    are fewer than the rounds left.

### What is shown
11. Shown to all after the reveal: per shape, how many chose it and the **winning price** — **never who won**, and the winner's screen and sounds are
    the same as everyone's (the winner is not told either).
12. The **dearest winning price of the round is `Secret`** until the end of the game (equal dearest prices → all of them `Secret`).
    A shape nobody chose, or whose bids were all 0, shows `No bids` and gives no tiles.
13. Only to me: my coins, my sealed bids, my coins left. Other seats' bids and coins are never sent to my screen (stage 2: never sent to my browser).
14. A shape chosen by **one seat only** (A) keeps its price shown — the table can work out who won it; 📄 Rules says so plainly.

### End of the game
15. **Lines** (A): all 8 lines count.
16. After round 7 each seat's tiles are laid automatically, at most 3 per shape (extra tiles are lost), in the cells that give the **most lines**;
    equal layouts take the first cells left → right, top → bottom.
17. **Places**: most lines → most cells filled → most coins left. 9 cells filled shows `Full board`.
18. **Bottom group**: any seat with a 0 bid in any round is placed below every seat without one, then ordered by rule 17 inside the group.
19. **Ties** (A): seats equal on all three share the place (`1, 2, 2, 4`).
20. The result shows every `Secret` price of the game, my board, and my bid history.

### Bots
21. A bot sees only what a seat sees (rules 11–13): shapes locked, prices shown, its own coins.
22. A bot always keeps ≥ 1 coin for each round left (never falls into the bottom group).
23. 🥄 Easy bids low and picks shapes at random · 🥄🥄 Medium aims at lines for its own board · 🥄🥄🥄 Hard also reads the prices shown and the crowd on each shape.
    Fairness: 2000 seeded games a cell — 🥄🥄🥄 Hard vs 5 Medium wins 25–50 %, 🥄 Easy vs 5 Medium ≤ 15 % (script-enforced before PR, tuned like Signal's rule 42).

### Shell (มาตรฐานโปรเจกต์)
24. Game kit header: 🎵 music, 🔊 sound, ❓ tutorial, ✕ close; tutorial opens still on step 1 until `▶ Start tutorial` (V101.460).
25. English on screen; Thai + Korean in `title`; the 📄 Rules page shows EN then TH.
26. Phone 320 px: nothing sideways or cut; the board's three columns and the 6-seat row fit one line (7–8 seats wrap to 2 rows); targets ≥ 44 px.
27. Words: "game" and "round" — never "night" / "คืน".

## The rules page (📄, 6 lines — voice recorded later)
1. 7 rounds. Each round: pick a shape ● ▲ ■, then bid coins for it in secret.
2. Every coin you bid is paid, win or lose. Bid at least 1 each round — a 0 puts you at the bottom.
3. The top bid on a shape wins one tile for each player who picked it. Ties share, rounded down.
4. Nobody is told who won. Only the price shows — and the dearest price of the round stays Secret.
5. At the end your tiles are laid for the most lines (rows, columns, diagonals).
6. Most lines → most cells → most coins left wins.

## Files
- `public/mosaic-rules.js` — engine (no browser): deal, choose, bid, settle, layout, places, bots.
- `public/mosaic.js` — screens on the 🧰 game kit.
- `public/index.html` — the tile + `<script>`.

## Scripts that drive it
- `scripts/mosaic-rules-check.cjs` — rules 1–23 on hand-made states + seeded fairness runs (`MOSAIC_SIM=1` prints the numbers).
- `scripts/mosaic-qa.cjs` — the tile, lobby, a full game with bots, the secret-keeping on screen (rules 11–14), result, 320 / 360 px, shell rules 24–27.

## What usually lies
- **The winner leaking**: a different sound, colour, aria-live text or "My board" filling in during play tells the winner — rule 11 must hold in all of them.
- **Rounded-down ties**: 2 winners on 3 tiles get 1 each, not 1.5 or 2 + 1.
- **`Secret` with equal prices**: two shapes tied for dearest → both hidden, not the first one only.
- **Layout ties**: the "most lines" layout must be the same every run (fixed cell order), or the result flickers between reloads.
- **Coins**: whole coins only — a bid of 4 from {5} is 5, not 4.
- **Bottom group** goes before lines: a seat with 4 lines and one 0-bid round places below a seat with 0 lines.

## Open for the owner (before code)
- Lock level for the tile (e.g. `🔒 LV.n` like the other games) — or open for everyone.
- Bot levels as written in rule 23 (3 levels) — or one level for stage 1.
