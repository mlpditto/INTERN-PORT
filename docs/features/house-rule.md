# 🎲 House Rule · practice with bots · Lite (V101.453)

Status: **APPROVED by the owner 2026-12-03** (อนุมัติแล้ว) with the drafted choices and 🏆 Top 5. Game 12 on the grid, opens at **LV.8**.

Owner 2026-12-02 (`docs/NEXT-GAMES-PLAN.md` §10, OneDrive copy, untracked): game 3 of the next three. A hidden rule decides which cards may join the row; play cards, read the ✓ / ✗, and name the rule first. It replaces the older "🎲 วิ่งกฎลับ" plan, which followed one specific commercial game's rules (plan §6): **these rules are our own**, and the decoy list of 8 named rules is our own idea.

Owner picks already made (from the plan):
- 4 colours × numbers 1–9, 7 cards in hand, ✓ stays in the row, ✗ lies under it and you draw 1
- 💡 guess instead of playing: 8 choices, right = win at once, wrong = lose ❤ (2 ❤)
- an empty hand also wins
- rule difficulty in 3 levels: 🥄 one condition · 🥄🥄 two · 🥄🥄🥄 number + colour
- opens at **LV.8**; no pts and no beri

Stage 1 (2026-12-03) settled the open ❓: all 24 drafted rules kept (none dropped, replaced or renumbered); the 🤖 levels (rule 17) and one fairness target (rule 19) changed — see **Stage 1 changes** below. Approved as drafted: one 🥄 picker sets both rule and bots; wrong 💡 guesses crossed out for everyone; 40-turn cap. 🏆 Top 5 is IN (owner 2026-12-03).

## Stage 1 changes (code forced, 2026-12-03)

- **Rule 17 (🤖 levels).** As drafted (every bot keeps the whole row in mind; Medium 💡 at ≤ 2 left) the 8 rule cards fall to 1–2 after 3–4 played cards: 2000-game cells ended in **5.6 turns**, 💡 won 99.9 %, and Hard (waiting for 1) won only **14 %** against 3 Medium (target ≥ 35 %). Now a bot keeps only the newest ✓ / ✗ in mind — 🥄 1, 🥄🥄 3, 🧠 all of them — the way a person forgets, and Medium 💡 only when 1 rule is left to it. A person who reads the whole row has the edge over 🥄 / 🥄🥄.
- **Rule 19 (💡 vs empty hand).** "Between 40 / 60 and 80 / 20" cannot happen with 7 cards: an empty hand needs 7 ✓ of your own (turn 25+ at 4 seats) while the row gives the rule away much sooner. Now: 💡 ends most games (93 %), an empty hand the rest (7 %); the check keeps both ways alive (💡 60–96 %).
- Results (4 seats, 2000 games a cell, the three rule levels in turn): Hard vs 3 Medium **51 %** · Easy vs 3 Medium **5.3 %** · Medium vs 3 Medium **23.9 %** (fair 25); same-level tables **13.4 turns** (🥄 17 · 🥄🥄 13.5 · 🧠 9.8), the cap ends **1.3 %**.
- **Rule 13** on all 24 rules (faces that fit, over the 36 last cards): one condition a1 27 · a2 9 · a3 16–20 · a4 8–16 · a5 20 · a6 18 · a7 32 · a8 9; two b1 12 · b2 18–21 · b3 12–15 · b4 24 · b5 24 · b6 18–30 · b7 12–21 · b8 24; number + colour c1 18 · c2 8–24 · c3 4–7 · c4 20 · c5 9–25 · c6 19 · c7 5–29 · c8 24. Rule 14 holds for every pair of a level.
- **🏆 Top 5** counts games won against 🧠 Hard bots (mode `<n>p-l3`), as 💰 🃏; a shared 40-turn win counts. The admin's "best" is the fewest turns to a win.
- **Lists.** ♟ Blind Grid (game 11, LV.7) is a separate PR: this one adds 🎲 after the current last game (🃏) everywhere; after ♟ merges the lists need `grid` before `house` (tiles, ORDER, tests).

## Scope: Lite (ขอบเขตรุ่นแรก)

In this release:
- ▸ play **you + 1–8 🤖** (2–9 seats, default 4), 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠. Owner 2026-12-26: the bot table holds up to 9. There is still no friends room.
- ❓ How to play: **one page, 5 lines, voiced**, silent until 🔈 Listen
- 🎵 background music, the 🃏 / 🌙 pattern
- 🔒 LV.8, the grid tile, `game_plays`, admin 🎮 chip

Later (ทำทีหลัง): 🌐 friends rooms 2–6 with one shared secret rule (plan §10) · 🎬 animated tutorial + ▸ Try it.

## How to get to it (user POV)

1. Games grid / 🎮 Games / 🎮 menu ▸ **🎲 House Rule** (12th tile, after ♟ Blind Grid). Under LV.8: `🔒 LV.8` and the lock sheet.
2. **Lobby**: 2 rule lines, 👥 2 · 3 · 4 seats, 🥄 chips (both kept), 🏆 line, `⏱ 30 s a turn · out of time = a random card is played`, ▸ Start.
3. **Table**: the row of ✓ cards in the middle with ✗ cards tucked under the card they followed; the 8 rule cards in a fold-out 💡 list; your hand at the bottom.
4. Your turn: tap a card ▸ **▶ Play**, or **💡 Guess the rule** ▸ pick 1 of 8 ▸ Confirm.
5. **Result**: who won and how (`💡 named the rule` / `🃏 emptied the hand`), the secret rule shown in full, ↻ Play again · ⬅ Lobby.

## Rules (กติกา) — each line is checked by a script

### Cards and set-up
1. Deck: 4 colours (🔴 🟡 🟢 🔵) × numbers 1–9, **two copies of each = 72 cards**.
2. The house (the game, not a bot player) picks **1 secret rule** from the library of the chosen 🥄 level.
3. Every seat gets **7 cards**. Bots' hands are hidden from you; yours from them.
4. One card is turned from the deck to **start the row**; it always counts as ✓.
5. Seat order: you first, then the bots clockwise; then repeat.

### A turn (do one)
6. **▶ Play** one card from your hand:
   - it fits the rule → it joins the end of the row **✓**;
   - it does not fit → it is laid **✗** (tilted) under the last ✓ card, and you **draw 1** (none if the deck is empty).
7. "The last card" in every rule always means **the last ✓ card in the row**; ✗ cards never count as "last".
8. **💡 Guess** instead of playing: pick 1 of the **8 rule cards** (the secret rule + 7 decoys of the same level, shuffled, fixed at the start and the same for everyone).
   - right → **you win at once**;
   - wrong → **lose 1 ❤** (each seat has ❤ 2), that rule card is crossed out **for everyone**, the turn ends.
9. At ❤ 0 you may no longer 💡 guess; you keep playing cards and can still win by emptying your hand.
10. **Empty hand → you win** at once (the last card must be ✓; a ✗ draws a card, so the hand is not empty).
11. ❓ **Cap: after 40 turns in total** (2–5 seats; 6–9 seats: 8 turns a seat = 48 / 56 / 64 / 72, so 7 cards can still be emptied; when no cards are left to draw, a last card that misses comes back to the hand) with no winner, fewest cards in hand wins; equal → 🤝 shared.
12. **Timer: 30 s a turn.** At 0: the tapped card is played, else **a random card from your hand** is played. The clock never guesses for you.

### The rule library (draft — stage 1 decides the final list)
13. Every rule in the library must pass, for **every possible last ✓ card**: ≥ 4 of the 36 card faces fit **and** ≥ 4 do not fit (no dead ends, no rule that accepts everything). `house-rules-check` proves it.
14. The 7 decoys must each be **told apart from the secret rule by at least one possible card** given some last card (no decoy is the same rule in other words).
15. Draft library (8 a level; ❓ final list after stage 1). Pre-checked by the agent with a 30-line script on all 36 last cards: every one fits 4–32 of the 36 faces (rule 13 holds; `cycle + within 3` is the tightest at 4–7):

    | 🥄 one condition | 🥄🥄 two conditions | 🥄🥄🥄 number + colour |
    |---|---|---|
    | A different colour from the last | Same colour **or** same number as the last | 🔴 🟡 must be odd, 🟢 🔵 must be even |
    | The same colour as the last | Different colour **and** number differs by ≥ 2 | Same colour → higher number; new colour → lower number |
    | Odd and even take turns | Odd/even take turns **and** a new colour | Colours go 🔴→🟡→🟢→🔵→🔴, number within 3 of the last |
    | Number within 2 of the last (not equal) | Number 1–5 **or** the same colour | 🔴 🟢 → number ≥ 5; 🟡 🔵 → number ≤ 5 |
    | Number 5 or more | Not the same number **and** not the same colour | Higher than the last → a new colour; otherwise the same colour |
    | Colour is 🔴 or 🔵 | Sum with the last is 6–12 **or** same colour | Even numbers keep the colour, odd numbers change it |
    | Not the same number as the last | Number within 3 **and** a different colour | 🔵 odd numbers only; other colours lower than the last |
    | Colours go in order 🔴→🟡→🟢→🔵→🔴 | Odd numbers only **or** colour 🟢 | 🟢 any number; other colours odd numbers only |

### 🤖 levels
16. **One 🥄 picker sets both** the rule level and the bots' skill (as in every other game: one level chip).
17. Every bot keeps the list of the 8 rule cards still possible from the ✓ / ✗ **it keeps in mind** (only what a human can see; stage 1 change).
   - 🥄 Easy: keeps the newest 1; plays a random card; 💡 guesses at random among the possible ones when ≤ 3 remain (40 % a turn).
   - 🥄🥄 Medium: keeps the newest 3; plays a card that fits every still-possible rule when it has one (safe ✓), else a random card; guesses when **1** remains.
   - 🥄🥄🥄 Hard 🧠: keeps the whole row; plays a safe ✓ when it has one, else the card that best splits the still-possible rules (most information); guesses only when **1** remains.
18. Bots act 0.7–1.7 s after their turn starts. They never see the secret rule or other hands.
19. Fairness target (stage 1, 2000 games a cell, 4 seats): Hard vs 3 Medium ≥ 35 % (fair 25 %), Easy vs 3 Medium ≤ 15 %, Medium vs 3 Medium 20–30 %, the levels in order; average game ≤ 24 turns; the cap (rule 11) ends < 3 % of games. 💡 ends most games (60–96 %), an empty hand still wins some (stage 1 change: was 40 / 60 … 80 / 20).

### Kept, logged, lock, music, tour
20. `localStorage`: `hrSeats`, `hrLevel`, `hrSound`, `hrStats`.
21. `game_plays`: game **`house`** (add to `firestore.rules` — deploy rules), mode `<seats>p-l<level>`, turns as rounds (seconds each), score = cards left in my hand (0 on a win), win `w` when I win (a 🤝 shared cap win counts), res per my turn `p` (✓) · `x` (✗) · `g` (right guess) · `m` (wrong guess) · `o` (time out). Admin 🎮: a 🎲 chip, unit "turn", best = fewest turns to win.
22. 🔒 opens at **LV.8** (ORDER gets `house` after `grid`).
23. 🎵 `public/assets/sounds/house-bgm.mp3`, 0.25 / 0.08 under a voice / 🔇 kept / hidden page / ✕, as 🃏 🌙.
24. ❓ tour: one page, 5 lines, voice `public/house-voice/t1…t5.mp3` (Kore), silent until 🔈 Listen; rules only.
    - **🎧 Podcast (V101.567, owner 2026-12-20):** a lobby button `#hr-pod` plays `public/house-voice/podcast.mp3` (a NotebookLM Audio Overview, Thai, 5:19, 48 kbps mono, about −17 LUFS); the next tap pauses; the music ducks under it; ▸ Start, ❓ and ✕ stop it. No seek bar. `house-qa` checks it with the fake `Audio` (not by ear). **The owner listens to the episode before the merge.**

    | # | Line (EN) | Thai (voice) |
    |---|---|---|
    | 1 | A secret house rule decides which cards may join the row | มีกฎลับหนึ่งข้อ ตัดสินว่าไพ่ใบไหนวางต่อแถวได้ |
    | 2 | Play a card: fits → ✓ in the row · doesn't fit → ✗ under it, draw 1 | วางไพ่หนึ่งใบ เข้ากฎอยู่ในแถว ไม่เข้ากฎวางใต้แถวแล้วจั่วเพิ่มหนึ่งใบ |
    | 3 | "The last card" = the last ✓ card in the row | ใบก่อนหน้า หมายถึงใบล่าสุดที่อยู่ในแถว |
    | 4 | 💡 Or name the rule from 8 · right = win · wrong = lose ❤ (you have 2) | หรือทายกฎจากแปดข้อ ถูกชนะทันที ผิดเสียหัวใจ มีสองดวง |
    | 5 | Empty your hand to win too · ⏱ 30 s a turn, out of time = a random card | ไพ่หมดมือก็ชนะ ตาละสามสิบวินาที หมดเวลาสุ่มไพ่ให้ |

    Voice: Google Cloud TTS (Gemini, Kore), loudness-normalised to about −16 LUFS, 24 kHz mono 64 kbps, as 💰 🃏 🌙.
25. 🎵 Music (provisional, the owner picks): `house-a` "lucky shuffle" is in the game; `house-b` and `house-c` wait in the agent's `tools/bgm/` (19.2 s loops, 48 kHz mono 96 kbps, −24.3 LUFS).

### V101.492 · the UI pass (owner 2026-12-08, relayed by CC-Seek)

Owner's three asks, in short: the rules always in view while playing, with a private strike-out; a shape for every colour (colour-blind); "UI มี Play ซ้ำหลายจุด" — one Play on the end screen.

26. **V101.492 Rules always in view.** The "💡 Rules (8) ▾" dropdown is gone during play: the 8 rules sit in a compact panel under the turn line, **open by default** at the start of every game. Its header `💡 Rules (8) · 5/8 left ▴` (hover: EN · TH `เหลือ 5 จาก 8 ข้อ` · KO `8개 중 5개 남음`) folds it if the player wants the room (▾), and unfolds it again.
27. **V101.492 My own strike-out.** Tapping a rule in the panel strikes it through (and tapping again clears it) — a private detective note: it changes nothing in the game, nobody else sees it, it is not saved, it is per game and a new game starts with none. A rule crossed out by a wrong 💡 is struck for everyone as before (✗, not tappable). The counter `n/8 left` = the 8 rules minus the crossed-out ones minus my own notes. In 💡 Guess my notes stay struck but can still be picked (they are only notes).
28. **V101.492 It fits.** On a 390 × 844 phone, 4 seats and a row with ✗ cards, the whole hand and ▶ Play · 💡 Guess stay on screen with the panel open; at 320 px nothing goes sideways. On an iPad the play screen is 675 px tall in its own pixels (`game-tablet.js` table `G`), so on its side it zooms less (Air ×1.50 → ×1.14, mini ×1.35 → ×1.03; upright unchanged); see docs/features/ipad.md.
29. **V101.492 A shape for every colour** (colour-blind): 🔴 ● · 🟡 ▲ · 🟢 ■ · 🔵 ◆, always the same shape for the same colour. Every card shows its shape in its top-left corner (the row, the ✗ cards under it, the hand, the end screen and the tutorial — they all use the one card painter), and every colour mention in text gets its shape next to it: the rule texts (`Colour is 🔴● or 🔵◆`, `Colours go in order 🔴●→🟡▲→🟢■→🔵◆→🔴●`), the turn line (`the row starts with 🔴●1`, `Owl played 🟡▲7 ✗`), ▶ Play 🔴●7, the tutorial captions, and the Thai on hover (`แดง●`). Added in one place: `HouseRules.SHAPES` + `dot()` / `label()` / `tag()` in `house-rules.js`; the rule library text itself is unchanged.
30. **V101.492 One Play on the end screen** (owner: "UI มี Play ซ้ำหลายจุด"). The end screen keeps only **⬅ Players · ↻ Play again**. In the step tutorial, once the demo or ▸ Try it reaches the end screen, the Coach bar shows no ▸ Play of its own and its last caption no longer says "พร้อมแล้ว! ▸ Play"; it points at ↻ Play again instead (`Ready! ↻ Play again = a real game`). ⬅ Players and ↻ Play again work there (they end the tutorial, as ✕ does: ⬅ to the lobby, ↻ straight into a real game). ▸ Try it, ⏸ ⏭ ↺ 📄 ✕ stay. Kept inside House Rule (`house-anim.js` + `house.js`); the shared Coach engine `game-tutor.js` is not changed.

## Screens

- **Table**: the seats strip (face, name, 🃏 cards in hand, ❤ ❤, ⏳ when their turn); the row (scrolls sideways if long, the newest card always in view, ✗ cards tucked and tilted under their ✓); V101.492 the 💡 Rules panel, open (rule 26), crossed-out ones ✗ and my own notes struck (rule 27), `n/8 left`; your hand (7+ cards, two lines at 320 px); ▶ Play · 💡 Guess; the turn line (`Owl played 🟡▲7 ✗ and drew 1`). Every card has its colour's shape in a corner (rule 29).
- **💡 sheet**: the 8 rule cards as plain sentences (English, Thai on hover), crossed-out ones disabled, ❤ count, Confirm.
- **Result**: winner, how, the secret rule highlighted on its card, ⬅ Players · ↻ Play again — the only Play there (rule 30).

## Mockup at 390 px (main screen)

```
┌──────────────────────────────────────┐
│ 🎲 House Rule   Turn 9   ❓ 🔊 ✕    │
├──────────────────────────────────────┤
│ 🦊Fox 🃏5 ❤❤  🦉Owl 🃏8 ❤·  🐱Cat 🃏6 ⏳│
├──────────────────────────────────────┤
│ ROW ▸                                 │
│ ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐             │
│ │🔴││🟡││🔴││🔵││🔴││🟢│  ← last ✓   │
│ │ 3││ 4││ 7││ 2││ 9││ 6│             │
│ └──┘└──┘└──┘└──┘└──┘└──┘             │
│      ✗🟡5   ✗🔵8      ✗🔴1           │
│ Cat played 🔴1 ✗ and drew 1          │
├──────────────────────────────────────┤
│ 💡 Rules (8) · 5/8 left           ▴  │  ← V101.492 open by default
│ 1 Number 5 or more                   │
│ ✗ Same colour as the last  (💡 miss) │
│ 3 Odd and even take turns  (struck)  │  ← tap = my own note
│ 4 Colour is 🔴● or 🔵◆  … 8 lines    │
├──────────────────────────────────────┤
│ Your hand · ❤❤ · ⏱ ▓▓▓▓▓▓░ 21s      │
│ ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐         │
│ │🔴││🟢││🟡││🔵││🔵││🟢││🟡│         │
│ │ 5││ 1││ 8││ 3││ 6││ 9││ 2│         │
│ └──┘└──┘└──┘└──┘└──┘└──┘└──┘         │
│ [ ▶ Play 🟡8 ]     [ 💡 Guess ]       │
└──────────────────────────────────────┘
```

## Files

- `public/house-rules.js` (`window.HouseRules`): the rules, the 24-rule library, the bots (`BOT` levels), `view()` without the secret.
- `public/house.js` (`window.houseOpen`, `window.HR` for tests): the first game on the 🧰 kit (`public/game-kit.js`, now loaded by `index.html` right before it). Kit key `hr` → `#hrModal`, `hrSeats` `hrLevel` `hrSound` `hrStats` `hrTourSeen`.
- `public/house-voice/t1…t5.mp3`, `public/assets/sounds/house-bgm.mp3`.
- Wiring: three tiles in `index.html` (`sch-house-btn`, `gs-house`, `u-house-chip`), `game-lock.js` (`house: 8`, ORDER last), `firestore.rules` (`game_plays` game `house`), `game-top-rank.js` both copies (🏆 board), `game-top.js` (board note), `game-admin.js` (🎲 chip, unit turn, best = fewest turns), `christmas.js` (quiet + no snow in `hrModal`).

## Scripts that drive it

- `scripts/house-rules-check.cjs` (stage 1, no browser): deck 72; deal 7; starter ✓; ✓ / ✗ / draw (and no draw on an empty deck); "last" ignores ✗; 💡 right wins, wrong loses ❤ and crosses out for all; ❤ 0 cannot guess; empty hand wins; 40-turn cap and the shared tie; random-card time-out; every library rule passes rule 13 for all 36 last cards; every decoy differs (rule 14); 2000 games a cell for rule 19; results in the header of `public/house-rules.js`; `HOUSE_SIM=1` prints the numbers.
- `scripts/house-qa.cjs` (stage 2, the kit harness, phone 390 × 844 + 320 / 360 px): tile + 🔒 LV.8; lobby chips kept; a seeded game: play ✓, play ✗ + draw, a wrong 💡 (❤ and strike-through), a right 💡 win; time-out plays a card; result shows the rule; `game_plays` row; tour silent until 🔈 Listen, 5 files; music 0.25 / 0.08 / 🔇 / hidden / ✕; 320 px nothing sideways with a 12-card hand.
- Lists of games updated (`game-lock-qa`, `game-names-qa`, `games-row-qa`, `games-section-qa`, `settings-in-info-qa`, `cereal-header-qa`, `christmas-snow-music-qa`, the tile counts in `liar-qa` `sealed-qa` `midnight-qa` `rock13-qa` `secret-qa` `spot-qa`); `game-kit-qa` now asserts index.html loads the kit before 🎲.

## What usually lies

- **"The last card"**: the easiest bug is comparing with the last card laid, ✗ included. Rule 7 has its own assert, and the tour says it out loud.
- **A rule that is secretly unguessable**: two library rules that agree on every reachable row make a 💡 a coin flip. Rule 14 is checked over all last cards, not on sample games.
- **Dead ends**: "higher than the last" alone dies after a 9 — that is why it is not in the library. Any new rule must go through rule 13 first.
- **Bots that cheat by accident**: the bot code must get the 8 rule cards and the public row only, never `g.secret`. Pass a state without it in the check.
- **Hand overflow at 320 px**: wrong plays grow the hand past 12 cards; the harness must play several ✗ in a row before measuring.
- Fake `Audio` in tests: voice and music are not heard; listen once by ear.
- **Bots that remember too well**: perfect memory ends a 4-seat game in about 5 turns (stage 1). The bots' `mem` is what keeps the game a game; change `BOT` only through the check.
