# ⛵ Tide Vault · simultaneous cave-dive press-your-luck with a public tide bag

Status: **APPROVED by the owner 2026-12-07** ("อนุมัติทั้ง 4 ตาม A (Recommended)") — every "Open for the owner" item takes option **A**; lock **LV.6**.
Open idea, our own build (proposed by GM-Gemini, selected by the owner 2026-12-07): all players dive into the same 6-chamber sea cave,
split pearls, count a **public finite bag of tide surges**, and choose simultaneously between **🤿 Push**, **⚓ Anchor** (bank + split loose
floor pearls + lone-exit bonus), or once-per-game **🫧 Vent** (halve the surge for everyone still inside). Mechanics only — no names, art,
theme, or rules copied from any commercial game or TV show.

## Scope (ขอบเขต)

Stage 1 (this doc, one PR): ▸ play **you + 🤖 bots** on the 🧰 game kit, **4 seats** by default (lobby chips 3 · 4 · 5 · 6), 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard.
Stage 2 (own PR, after the owner tries stage 1): 🌐 **friends rooms** (3–6 people; host may fill empty seats with bots) with secret choices held server-side until all lock in.
The 🎬 step tutorial and its Thai voice come after stage 1 (script to the owner for ✓ first, as the other games).

## How to get to it (user POV)

1. Games grid / 🎮 Games / 🎮 menu ▸ **⛵ Tide Vault** (17th tile, after ◈). Below LV.6: `🔒 LV.6` and the lock sheet (owner 2026-12-07, Open #1 = A).
2. **Lobby**: 2-line EN rule summary (TH/KR on hover), seats `3 · 4 · 5 · 6 · 7 · 8 · 9`, bot level `🥄 · 🥄🥄 · 🥄🥄🥄`, 🏆 Top 5 line; ❓ tutorial; last row `📄 Rules │ ▸ Start` side by side, Rules left, Start wider (owner 2026-12-07, V101.484).
3. **Start of a dive** (4 dives total): everyone automatically enters **Chamber 1**, splits Chamber 1's pearls into their unbanked pouch (`🎒`), remainder drops to the cave floor, and the 1st Tide Surge is drawn from the 8-token bag.
4. **Choose simultaneously** (Depth 2 → 6, ⏱ 15 s per step): tap `🤿 Push`, `⚓ Anchor`, or `🫧 Vent` (once per game). The seat strip shows `⏳` / `✅` (never what others chose) plus each seat's banked pearls (`🏦`), pouch (`🎒`), and whether `🫧` is still available.
5. **Step reveal** (~2.5 s, or `▸ Next` with bots): shows who Anchored (and floor / lone bonus banked), whether anyone Vented, the surge token drawn, the new `🌊 Tide` bar, and either the next chamber's pearl split or `🌊 FLOODED!` (unbanked pouches lost).
6. **End of the game** (after Dive 4): podium / places by total `🏦` pearls banked, per-dive breakdown (`+11 · +16 · 💥0 · +21`), 🏆 All time Top 5, `⬅ Lobby · ↻ Play again`.

## Rules (กติกา) — each line is checked by a script

### The game
1. 1 game = **4 dives (rounds)**; each dive runs up to **6 chambers (Depth 1 → 6)**, ~4–6 minutes in total.
2. **3–9 seats** (default **4**: You + 🤖 Fox · Owl · Cat · Bear · Duck). Owner 2026-12-26: the bot table holds up to 9. Bots fill every seat that is not you.
3. Every seat starts the game with **`🏦 0` banked pearls** and **`🫧 1` Vent charge** (for the whole game — it does **not** refill between dives).
4. Each dive resets: `🌊 Tide = 0` (flood threshold = **10**), loose floor pearls = **0**, every seat's unbanked pouch `🎒 = 0`, and a fresh **8-token public Tide Bag**:
   `+1, +1, +2, +2, +3, +3, +4, 🌀` (where `🌀 Undertow` repeats the **raw** surge value of the previous step; on Depth 1 it counts as **`+2`**).
5. **Chamber pearl pools** (visible for all 6 chambers from the start of each dive — ❓ tunable in Open #2):
   - Depth 1: **6** · Depth 2: **8** · Depth 3: **10** · Depth 4: **12** · Depth 5: **16** · Depth 6: **20** pearls (`🦪`).

### Start of a dive (Depth 1 auto-entry)
6. Every dive begins with all seats entering **Chamber 1** automatically (no choice on Depth 1, preventing a zero-risk Turn-1 Anchor):
   - Chamber 1's pearls split evenly among all seats (`Math.floor(6 / n)` into each `🎒`), remainder (`6 % n`) goes to **loose floor pearls**.
   - One token is drawn uniformly from the 8-token Tide Bag, added to `🌊 Tide`, and marked spent on the public bag strip. (Max Depth-1 tide is 4 < 10, so Depth 1 never floods.)

### A step (Depth 2 → 6)
7. **Simultaneous choice (⏱ 15 s)**: every seat still inside the cave picks one of:
   - **`🤿 Push`**: stay for the next chamber's pearls.
   - **`⚓ Anchor`**: leave the cave before this step's surge and bank safely.
   - **`🫧 Vent`** (only if the seat still has `🫧 1`): stay like Push, halve this step's surge for everyone inside, and gain `+2` priority pearls into `🎒`.
8. **Time runs out**: an unsubmitted active seat defaults to **`⚓ Anchor`** (safe exit; the clock never spends `🫧`).
9. **Step resolution order (fixed, deterministic)**:
   - **Step A — Anchor resolves first (before the surge)**:
     - Every seat that chose `⚓ Anchor` banks its entire `🎒` pouch into `🏦` (`🎒 → 0`) and exits the dive.
     - Loose floor pearls split evenly among all seats that Anchored on this step (`Math.floor(floor / k)` directly into `🏦`); any remainder stays on the floor.
     - **Lone Anchor bonus** (❓ Open #3): if **exactly one** seat chose `⚓ Anchor` on this step, that seat also receives **`🐚 +3 🦪`** directly into `🏦`.
     - If no active seats remain in the cave, the dive ends immediately (no surge is drawn).
   - **Step B — Vent & Tide Surge**:
     - Every seat that chose `🫧 Vent` spends its `🫧` (`1 → 0`).
     - Draw 1 token uniformly from the remaining Tide Bag and mark it spent.
     - Compute `raw`: token value (`1..4`), or if `🌀`, the **raw** surge value drawn on the previous step (`2` if none).
     - Compute `effective`: if **one or more** seats chose `🫧 Vent` on this step, `Math.floor(raw / 2)` (multiple Vents on the same step do **not** stack the halving); otherwise `raw`.
     - Add `effective` to `🌊 Tide`.
   - **Step C — Flood check (`🌊 ≥ 10`)**:
     - If `🌊 ≥ 10`, the cave **floods**: every seat still inside loses its unbanked pouch (`🎒 → 0`; banked `🏦` is untouched) and the dive ends immediately.
   - **Step D — Safe chamber loot (`🌊 < 10`)**:
     - Each seat that chose `🫧 Vent` adds **`+2 🦪`** directly to its `🎒` pouch (separate from the chamber split, so the split never underflows).
     - The chamber's pearl pool splits evenly among all remaining seats (`Math.floor(pool / active)` into each `🎒`); the remainder (`pool % active`) is added to **loose floor pearls**.
   - **Step E — Depth 6 finish**:
     - If Depth 6 resolved with `🌊 < 10`, every remaining seat banks its `🎒` into `🏦`, plus an even share of any remaining loose floor pearls (`Math.floor(floor / active)`, remainder lost), and the dive ends.

### What is shown vs hidden
10. **Public at all times**: dive number (`1..4`), current depth (`1..6`), all 6 chamber pearl pools, `🌊 Tide` (`0..10`), every spent and remaining token in the Tide Bag, loose floor pearls, and for every seat: `🏦` banked pearls, `🎒` unbanked pouch, `🫧` remaining (`0` or `1`), and active / Anchored status.
11. **Hidden until everyone locks in**: each active seat's choice (`🤿` / `⚓` / `🫧`) for the current step. Stage 2 rooms never send other seats' picks to the browser before the step settles.

### End of the game
12. After Dive 4, seats are ranked by **most `🏦` banked pearls**.
13. **Tiebreaker**: equal `🏦` → **fewest flooded dives** (`💥` count) → still equal → **🤝 shared place** (`1, 2, 2, 4`; a shared 1st counts as a win `w` in `game_plays`).
14. `game_plays`: game `'tide'`, mode `'<n>p-l<lv>'`, `rounds = 4`, `score = my banked pearls`, `win = 'w' | 'l'`, `res = ['d1', 'd2', 'd3', 'd4']` (each dive's banked pearls or `'x'` on flood).

### Bots (public state only)
15. A bot reads only `view(g, s)` (rules 10–11) — **never** the next token in the Tide Bag and **never** another seat's current pick.
16. **🥄 Easy**: ignores bag counting — Anchors with ~55% probability once `🌊 ≥ 6` or Depth ≥ 4, else Pushes; triggers `🫧` randomly (~25%) when `🌊 ≥ 7`.
17. **🥄🥄 Medium**: computes the exact flood probability `pFlood` from the remaining Tide Bag tokens and compares `EV(Push)` vs `EV(Anchor)` for its own pouch + estimated floor share; triggers `🫧` when `pFlood ≥ 0.45` and `🎒 ≥ 10`.
18. **🥄🥄🥄 Hard**: uses exact remaining-bag probabilities, models how many opponents are likely to stay vs Anchor (estimating chamber split, floor split, and `🐚` Lone Bonus), and saves `🫧` for high-leverage steps (Depth 4–6 with high flood risk, or Dive 4 to overtake the leader).
19. **Fairness & balance (script-enforced before PR, 2,000 seeded 4-seat games per cell)**:
    - 🥄🥄🥄 Hard vs 3 Medium wins **35–60%**.
    - 🥄 Easy vs 3 Medium wins **≤ 18%**.
    - Medium vs 3 Medium wins **22–28%** (fair 25%).
    - Across all Medium games: dive flood rate **20–45%** (real danger, not constant wipeout) and Depth 6 reached in **≥ 15%** of dives.

### Shell (มาตรฐานโปรเจกต์)
20. Game kit header: `🎵` BGM toggle, `🔊` sound, `❓` tutorial, `✕` close; tutorial opens still on step 1 until `▶ Start tutorial` (V101.460).
21. English on screen; Thai + Korean in `title`; the 📄 Rules page shows EN then TH.
22. Phone 320 px: nothing sideways or cut; seat strip fits 3–6 seats cleanly (3–4 on 1 row, 5–6 on 2 rows if needed); tide bar + bag strip readable without horizontal scroll; buttons ≥ 44 px tall.
23. Words: `"game"` and `"round"` (or `"dive"`) — never `"night"` / `"คืน"`.

## The rules page (📄, 6 lines — voice `tide-voice/t1…t6`, GPT cedar, V101.533)
1. 4 dives into a 6-chamber cave. Everyone starts in Chamber 1, then chooses at each step in secret.
2. 🤿 Push to split the next chamber’s pearls. Any leftover pearls stay on the cave floor.
3. ⚓ Anchor to leave safely, bank your pouch, and split the floor pearls — leave alone for a 🐚 +3 bonus.
4. Watch the public Tide Bag (+1 to +4 and 🌀 repeat). If the Tide hits 10, everyone still inside loses their pouch.
5. 🫧 Vent (once a game): stay in, take +2 pearls, and cut this step’s Tide surge in half for everyone inside.
6. Most pearls banked after 4 dives wins. ⏱ 15 s a step — out of time Anchors safely.

## Files
- `public/tide-rules.js` — pure engine (no browser): bag, dive setup, step resolution, exact view, ranking, bots (`window.TideRules`, `module.exports`).
- `public/tide.js` — screens, animations, cues, and lobby on the 🧰 game kit (`window.Tide`, `window.tideOpen`).
- `public/index.html` — tile + `<script>` tags (`tide-rules.js`, `tide.js`).
- `public/game-lock.js` / `public/game-top-rank.js` / `functions/game-top-rank.js` — lock level & Top 5 registration.

## Scripts that drive it
- `scripts/tide-rules-check.cjs` — rules 1–19 on hand-made states (Anchor-before-surge, lone bonus, non-stacking double Vent, Undertow raw repeat, Depth 6 exit, no hidden-bag leak) + 2,000-game fairness & flood-rate sim (`TIDE_SIM=1` prints table).
- `scripts/tide-qa.cjs` — tile, lobby (3–6 seats, 🥄 1–3), full 4-dive seeded game with bots, secret picks hidden until settle, flood + Vent + Anchor UI, `game_plays` log, 320 / 360 px fit, shell rules 20–23.

## What usually lies
- **Resolution order**: Anchor MUST bank and split floor pearls **before** the step's surge is drawn — otherwise an Anchoring player could wrongly get flooded or share the next chamber's remainder.
- **`🌀 Undertow` after `🫧 Vent`**: must repeat the **raw** previous token value (e.g. `+4`), not the halved `+2` — otherwise the UI bag strip contradicts the formula.
- **Multiple `🫧 Vent` on the same step**: surge is halved once (`Math.floor(raw / 2)`), never quartered; every Venter still spends their `🫧` and gets `+2 🦪` if the step survives.
- **Depth 1 cheese**: without Depth 1 auto-entry (or disabling Anchor on Depth 1), a player could Anchor on Depth 1 with zero risk just to farm the `🐚 +3` Lone Bonus.
- **Bag leakage in `view()`**: `view(g, s)` must expose only the **sorted/unordered remaining tokens** (counts of each value), never the shuffled draw array order `g.bag`.

## Open for the owner (ข้อที่ต้องให้เจ้าของเลือก)
1. **Unlock level (`🔒 LV.?`)** — where should ⛵ Tide Vault sit on the progression ladder?
   - **A (Recommended):** `LV.5` or `LV.6` (medium-easy to grasp, similar weight to Signal Market / Mosaic Auction).
   - **B:** Unlocked from `LV.1` (open to all interns immediately as a light party-style game).
2. **Chamber pearl scale & Lone Anchor bonus** — starting numbers before Stage 1 sim tuning:
   - **A (Recommended):** Chambers `6 · 8 · 10 · 12 · 16 · 20` and Lone Bonus **`🐚 +3`** (strong mind-game to bail solo early).
   - **B:** Flatter chambers `6 · 8 · 10 · 12 · 14 · 16` and Lone Bonus **`🐚 +2`** (less swingy).
   - **C:** No Lone Bonus (pure floor-pearl splitting only — simpler to explain, fewer solo-bail mind-games).
3. **`🫧 Vent` visibility before reveal**:
   - **A (Recommended):** Public counter (`🫧` icon shown on each player's seat card when unused) so everyone knows who *might* save the table on Depth 5–6.
   - **B:** Hidden whether others still hold `🫧` (less table reading, higher uncertainty).
4. **Step timer in solo vs bots**:
   - **A (Recommended):** `15 s` per step, with `⏸ Pause` available vs bots (like Signal Market) or no auto-pressure after reveal (`▸ Next` tap to continue).
   - **B:** Strict `15 s` with no pause (faster arcade tempo, ~3–4 min/game).

## Stage 1 build notes (V101.478)
- Option A, the simpler reading: LV.6 (ORDER after 🃏) · chambers 6·8·10·12·16·20 + 🐚 +3 · 🫧 shown on every seat card · ⏱ 15 s a step with the kit's normal clock (it stands still while ❓ is open; no ⏸) and the reveal waits for `▸ Next` with bots.
- `game_plays` res = each dive's banked pearls as a string (`'11'`), or `'x'` on a flood.
- Fairness (scripts/tide-rules-check.cjs, `TIDE_SIM=1`; a shared 1st counts 1/k of a win — "fair 25 %"): Hard vs 3 Medium 51.0 % ✓ · Medium vs 3 Medium 24.1 % ✓ (36.1 % if a shared 1st counted whole — 32 % of all-Medium games share 1st) · all-Medium flood rate 30.2 % ✓.
- **Two rule-19 gates are not reachable with these rules — for the owner:** 🥄 Easy vs 3 Medium wins 26.3 % (gate ≤ 18 %): one seat that plays unlike a table that thinks alike keeps the 🐚 and whole chambers to itself; a table that reads the others (3 Hard) holds Easy to 17.9 %, so it is rule 17's Medium (no opponent model), not the engine. Depth 6 reached in 6.8 % of all-Medium dives (gate ≥ 15 %): even a table that always Pushes reaches Depth 6 in only ~15 % of dives (5 draws must stay < 10). Levers if wanted: a smaller lone bonus (Open #2 B / C), a higher flood line or a softer bag.
- ❓ in stage 1 = the kit's one-page rules tour (silent until 🔈 Listen, as ◈); the 🎬 step tutorial (rule 20's "▶ Start tutorial") and the Thai voice come after stage 1. 🎵 points at `assets/sounds/tide-bgm.mp3`, picked by the owner later (as ◈). 🥄 Easy's "Depth ≥ 4" = the chamber it is in (it decides about Depth 5 on).
