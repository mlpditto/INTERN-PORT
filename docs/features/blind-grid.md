# ♟ Blind Grid · practice with bots · Lite (V101.454 · clearer screen V101.540)

Status: **APPROVED by the owner 2026-12-03** (อนุมัติแล้ว), with 🏆 Top 5. Game 11 on the grid, opens at **LV.7**. **Built in V101.454** — the first game on the 🧰 game kit (`public/game-kit.js`, [game-kit.md](game-kit.md)). Files: `public/grid-rules.js` (rules + bots), `public/grid.js` (the screens, `window.gridOpen`), `public/grid-voice/t1…t5.mp3`, `public/assets/sounds/grid-bgm.mp3` (owner pick: C "cat and mouse").

Owner 2026-12-02 (`docs/NEXT-GAMES-PLAN.md` §10, OneDrive copy, untracked): Blind Grid is game 2 of the next three (after 🃏 Liar's Ledger, before 🎲 House Rule). A 2-player duel where both pick a square in secret at the same time. Our own name, rules and drawings; it copies no show or board game.

Owner picks already made (from the plan):
- 5 × 5 board, 12 rounds, 🛡 2 each, the biggest connected group wins (plan §10 draft)
- opens at **LV.7**; no pts and no beri, a win is the win only (เหมือน 💰 Sealed Bid)
- one game at a time, PRs never stacked; friends rooms come after the bot modes of all three new games are live

Stage 1 (2026-12-03) confirmed the drafted numbers: 5 × 5 · 12 rounds · 🛡 2 · 20 s are **kept** (table under rule 18). 🏆 Top 5 is IN (owner 2026-12-03): the all-time Top 5 on the end screen, like every other game (gameTop).

## Scope: Lite (ขอบเขตรุ่นแรก)

In this release:
- ▸ play **you vs 1 🤖**, 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠
- ❓ How to play: **one page, 5 lines, voiced**, silent until 🔈 Listen (as 💰 🌙 🪨)
- 🎵 background music, the 🃏 / 🌙 pattern
- the 🔒 LV.7 lock, the grid tile, `game_plays` rows and the admin 🎮 chip

Later, not in this release (ทำทีหลัง):
- 🌐 friends rooms (the room referee + screens, plan steps 3–4)
- 🎬 animated tutorial + ▸ Try it (the `*-anim.js` pattern of 💰 🃏 🌙)
- (moved IN) 🏆 Top 5 on the end screen — owner 2026-12-03

## How to get to it (user POV)

1. Home ▸ the games grid (phone) or 🎮 Games section / 🎮 menu (PC) ▸ the **♟ Blind Grid** tile (11th tile, after 🃏 Liar's Ledger).
2. Under LV.7 the tile is grey `🔒 LV.7`; a tap opens the lock sheet (points to go, ▸ Do a quiz) exactly as `game-lock.js` does for the other games. Once open, always open.
3. The first open shows the **lobby**: the rule in 2 lines, 🥄 level chips, "🏆 won X of Y" (this phone), `⏱ 20 s a round · out of time = your tapped square or a random one`, ▸ Start, ❓ How to play, 🔊/🔇.
4. ▸ Start → the **board**: 12 rounds of pick ▸ 🔒 Lock ▸ both picks flip. One goal line sits under the header, next to `Round n/12`: **"🎯 Win: the biggest group joined up/down/left/right after 12 rounds"** (Thai + Korean on hover, as every kit text). It is the rule-11/12 goal, not a tactic.
5. After round 12 → the **result**: both group sizes drawn on the board, 🏆 You win / 🤖 wins / 🤝 Draw, ↻ Play again · ⬅ Lobby.
6. ❓ in the header opens the one-page tour at any time (the round clock waits).
7. ✕ in the header (or a tap outside the popup) during a bot game asks first: **"Leave the game?"** with **"This game ends here and is not saved: no win or loss, no Top 5."** ▸ **Keep playing** goes back to the same round, ▸ **Leave** closes. The round clock waits while the question is open. Before ▸ Start, on the result screen, and in a 🌐 room (✕ = back to the rooms; 🏳 has its own question) ✕ closes at once.

## Rules (กติกา) — each line is checked by a script

### Board and seats
1. The board is **5 × 5 = 25 squares**, all empty at the start.
2. Two sides: **You = 🔵** (teal-blue, always you) and **🤖 = 🟠**. Picks are simultaneous, so nobody moves first.
3. **12 rounds.** (12 rounds use at most 24 squares, so there is always ≥ 1 empty square to pick — checked.)

### A round
4. Each side picks **one empty square** in secret. 🔵, 🟠 and 🧱 squares cannot be picked.
5. Optionally turn on **🛡** before locking (only if you have one left). The 🛡 is part of the locked pick. The toggle reads **"🛡 Use shield: Off"** / **"🛡 Use shield: On"** (aria-pressed; On is filled cyan, never gold).
6. You tap a square (gold ring and a ✓; gold is used for nothing else), optionally 🛡, then **🔒 Lock**. Before locking you may change the square or 🛡 freely. With no square tapped the button is disabled and reads **"Tap a square first"**. The one word is **Lock / ล็อก** everywhere (button, captions, voices); "Seal" is no longer shown.
7. When both have locked, both picks are shown at the same moment (0.6 s flip; no motion with reduced motion).
8. Outcome:

   | Picks | 🛡 | Result |
   |---|---|---|
   | different squares | any | each side takes its own square |
   | same square | neither | the square becomes **🧱 wall**, nobody takes it |
   | same square | only one side | that side takes the square |
   | same square | both | **🧱 wall** |

9. **A 🛡 that was turned on is spent, clash or not** (owner decision 2026-12-03; otherwise a 🛡 every round would be free). Each side starts with **🛡 2**; both counts are always shown.
10. **Timer: 20 s a round.** The ring and a bar count down (the bar is grey, **orange-red in the last 5 s**, never gold). At 0 with no lock: your tapped square is locked if you tapped one, else **a random empty square, without 🛡**. The 🛡 toggle is ignored at time-out (it is never spent by the clock).

### Score and the end
11. After round 12, each side's score = **the size of its largest group** of own squares joined **up / down / left / right** (diagonals do not join).
12. Higher score wins. Equal → **more own squares in total** wins. Still equal → **🤝 Draw**.
13. A win is only a win: **no pts, no beri**, nothing in the score bar.

### 🤖 levels (one bot)
14. 🥄 Easy: a random empty square; turns on 🛡 in 2 random rounds.
15. 🥄🥄 Medium: the square that grows its own largest group most (ties: random); uses 🛡 when your best square is also its best square.
16. 🥄🥄🥄 Hard 🧠: also scores your best squares; picks between "grow mine", "block yours" (a square that would join two of your groups) and "take my second best when we would clash", and spends 🛡 on the round where blocking matters most. It never sees your sealed pick.
17. Bots seal at a random moment 1–6 s into the round (a ⏳ → ✅ on its seat), never instantly.
18. Level order target (stage 1, 3000 bot games a pair): Hard beats Medium ≥ 60 %, Medium beats Easy ≥ 70 %. Draws ≤ 10 %. If not met, tune before stage 2.

    **Result (2026-12-03, `scripts/grid-rules-check.cjs`, 3000 games a pair, sides swapped every other game) — met with the drafted numbers, nothing changed:**

    | Pair | first-named wins | draw | loses |
    |---|---|---|---|
    | 🥄🥄🥄 Hard vs 🥄🥄 Medium | **81.9 %** | 4.1 % | 14.0 % |
    | 🥄🥄 Medium vs 🥄 Easy | **87.3 %** | 7.0 % | 5.7 % |
    | 🥄🥄🥄 Hard vs 🥄 Easy | 100.0 % | 0.0 % | 0.0 % |

    For the owner (not a target): two bots of the **same** level draw a lot — Medium vs Medium 19.2 / 61.1 / 19.7, Hard vs Hard 4.5 / 91.6 / 3.9 — two careful players often end with equal groups and equal totals. Against people this may show as many 🤝 at Hard.
    How 🧠 Hard plays (code): for each empty square, with and without 🛡, it scores the board after the round — its best group plus the empty squares around it, minus the same for you — over your likely picks (it guesses them the way 🥄🥄 would pick, never from your sealed pick), and keeps a 🛡 for the late rounds unless a contested square is worth it. A 🧠 vs 🧠 game takes < 1.5 s in total.

### Kept on the phone and logged
19. `localStorage`: `bgrLevel` (1–3), `bgrSound` (on/off), `bgrStats` (won / played per level). Prefix `bgr` because `bw` is ⚫ Shadow tiles.
20. One `game_plays` row a finished game: game **`grid`** (needs the name added to `firestore.rules` — deploy rules), mode `l<level>`, 12 rounds with seconds each, score = my largest group, win `w` / `l` / `d`, res per round `t` (took) · `c` (clash 🧱) · `s` (won with 🛡) · `x` (lost to their 🛡) · `o` (time out — `o` wins over the other codes for that round).
    🏆 Top 5 (owner 2026-12-03): the board counts **games won against 🧠 Hard** (mode `l3`), like 💰 🃏 — `game-top-rank.js` (both copies) learns `grid`, so the **`gameTop` function must be deployed** after the merge. Until then the lobby line and the end board stay empty (by design).
    `bgrStats` is kept by the kit per `2p-l<level>` (one key a level, since the seats are always 2).
21. Admin 🎮 Games: a ♟ chip, unit "round", best = largest group (shown `▣ n`).

### Lock, music and the tour
22. 🔒 opens at **LV.7** (`game-lock.js` ORDER gets `grid` after `liar`); a friend's invite will enter when rooms exist (not in Lite).
23. 🎵 `public/assets/sounds/grid-bgm.mp3` (our own synth loop, owner picks from 2–3 samples via the BGM skill; **owner picked sample C "cat and mouse" (2026-12-03)** — A "clock in the dark", B "thinking time", C "cat and mouse", 19.2 s, 48 kHz mono 96 kbps, −24.3 LUFS): starts on the open tap, loops, **volume 0.25, 0.08 while a voice speaks**, 🔇 kept in `bgrSound`, paused on a hidden page, stopped by ✕.
24. ❓ tour: one page, **5 lines**, English first with the Thai line the voice reads under it (Korean on hover); voice files `public/grid-voice/t1…t5.mp3` (Gemini TTS, voice **Kore**, 64 kbps mono, about −16 LUFS, as 💰). Silent until 🔈 Listen; ⏹ Stop. Rules only, no tactics.

   | # | Line (EN) | Thai (voice) |
   |---|---|---|
   | 1 | Pick one empty square in secret · the bot does the same | ทั้งสองฝ่ายเลือกช่องว่างหนึ่งช่องแบบลับพร้อมกัน |
   | 2 | Different squares: each takes its own · same square: it becomes a 🧱 wall | เลือกคนละช่องได้ช่องของตัวเอง เลือกช่องเดียวกันกลายเป็นกำแพง |
   | 3 | 🛡 Shield ×2: win a clash if only you used one · a used 🛡 is gone | มีโล่สองอัน ถ้าชนกันและมีโล่ฝ่ายเดียว ฝ่ายนั้นได้ช่อง ใช้แล้วหมดไป |
   | 4 | 12 rounds · score = your biggest joined group (up, down, left, right) | สิบสองรอบ แต้มคือกลุ่มช่องที่ต่อกันใหญ่ที่สุด ต่อกันแนวตั้งหรือแนวนอน |
   | 5 | ⏱ 20 s a round · out of time = your tapped square or a random one | ตาละยี่สิบวินาที หมดเวลาล็อกช่องที่แตะไว้ หรือสุ่มให้ |

## Screens

- **Lobby** (the kit's): 🏆 Top 5 line, 🧑‍🎨 my pixel row (✏️), the 2 rule lines, 🥄 chips (kept), a "🔵 You vs 🟠 Fox" row with both faces, 🏆 won X of Y, ⏱ line, ▸ Start. No players pick (a duel).
- **Board**: header (♟ Blind Grid · ❓ 🔊 ✕, each button **at least 44 × 44 px with 8 px between**; V101.540 moved `Round n/12` down to the goal row to make room); the goal row (`Round n/12` + the goal line); score strip, one seat a row: name + a status **"⏳ Not locked yet"** / **"✅ Locked (hidden)"** (role="status", Thai on hover), then **"▣ Biggest n · Total n · 🛡 n left"** with an aria-label in words (the 🛡 count is shown here only, not on the toggle); the 5 × 5 board (squares ≥ 56 px at 390 px, ≥ 48 px at 320 px; square borders ≥ 3 : 1 against the square and the page; ● you, ◆ Fox, 🧱 wall, ✓ the tapped square); the 🛡 toggle, the clock bar and 🔒 Lock; one line saying what the last round did (`Clash! 🧱 at C3`, `Your 🛡 took B2`).
- **Result**: the two largest groups outlined (the rest dimmed), the score line `You 7 · 🤖 Fox 6`, 🏆 You win / 🤖 Fox wins / 🤝 Draw with the reason (biggest group, or the squares tie-break), 🏆 All time Top 5, ⬅ Lobby · ↻ Play again on one row.
- The bot is **🟠 Fox** at every level (pixel face `1320211`).
- 320 px: nothing sideways; the board shrinks first.

## Mockup at 390 px (main screen)

```
┌──────────────────────────────────────┐
│ ♟ Blind Grid             🔊  ❓  ✕  │
│ Round 5/12  🎯 Win: the biggest group│
│   joined up/down/left/right after 12 │
├──────────────────────────────────────┤
│ 🔵 You           ⏳ Not locked yet   │
│   ▣ Biggest 4 · Total 4 · 🛡 2 left  │
│ 🟠 Fox           ✅ Locked (hidden)  │
│   ▣ Biggest 3 · Total 4 · 🛡 1 left  │
├──────────────────────────────────────┤
│      A     B     C     D     E       │
│   ┌─────┬─────┬─────┬─────┬─────┐    │
│ 1 │ 🔵  │ 🔵  │     │ 🟠  │     │    │
│   ├─────┼─────┼─────┼─────┼─────┤    │
│ 2 │     │ 🔵  │ 🧱  │ 🟠  │     │    │
│   ├─────┼─────┼─────┼─────┼─────┤    │
│ 3 │     │ 🔵  │ ╔✓╗ │ 🟠  │ 🟠  │    │
│   ├─────┼─────┼─╚═╝─┼─────┼─────┤    │
│ 4 │     │     │     │     │     │    │
│   ├─────┼─────┼─────┼─────┼─────┤    │
│ 5 │     │     │     │     │     │    │
│   └─────┴─────┴─────┴─────┴─────┘    │
│ Last: Clash at C2 → 🧱               │
├──────────────────────────────────────┤
│ [🛡 Use shield: Off]  ⏱ ▓▓▓▓░░░ 12s │
│ [        🔒 Lock C3               ]  │
└──────────────────────────────────────┘
  ╔✓╗ = the square you tapped (gold ring + ✓, the only gold)
```

## Scripts that drive it

- `scripts/grid-rules-check.cjs` (new, stage 1, no browser): rules 1–12 on fixed seeds (clash table row by row, 🛡 spent clash or not, time-out never spends 🛡, never fewer than 1 empty square, largest-group count incl. an L-shape and a diagonal that must not join, both tie-breaks and the draw); 3000 bot games a pair for rule 18; results written into the header of `public/grid-rules.js`.
- `scripts/grid-qa.cjs` (new, stage 2, the kit harness `scripts/lib/game-kit-harness.cjs`, 390 × 844 + 320 px): the tile and 🔒 LV.7 sheet; lobby chips kept (`bgrLevel`); a full game vs 🥄 with seeded picks; tap → 🛡 → 🔒 Lock → flip; 20 s time-out with and without a tapped square; result line and 🤝; the `game_plays` row shape (game `grid`, mode, res codes); the ❓ tour silent until 🔈 Listen, 5 voice files in order, music 0.25 / 0.08 / 🔇 / hidden page / ✕.
- V101.540 (clearer screen): `grid-qa` also checks the goal line, the two status words with role="status", the ▣ Biggest / Total / 🛡 left labels (🛡 count once), "Use shield: Off/On" + aria-pressed, the Lock wording and "Tap a square first", gold only on the tapped square (bar not gold, orange-red at ≤ 5 s), border contrast ≥ 3 : 1 and the ✓, 44 × 44 header buttons 8 px apart, and the leave question (Keep playing stays in the same round, Leave closes, no question before ▸ Start). `grid-tutorial-qa` checks the Coach's **ข้าม / Skip** button and 44 px Coach buttons; `grid-online-qa` checks the Lock wording in a room.
- Lists of games updated: `game-lock-qa`, `game-names-qa`, `games-row-qa`, `games-section-qa`, `settings-in-info-qa`, `cereal-header-qa`, `christmas-snow-music-qa`, the tile counts in `midnight-qa`, `rock13-qa`, `sealed-qa`, `secret-qa`, `spot-qa`, `liar-qa` (11 tiles), and `game-kit-qa` (index.html now loads the kit).
- Rules emulator: `game_plays` accepts `grid` (firestore-emulator skill, not CI).

## What usually lies

- **First-pick advantage looks impossible but is not**: picks are simultaneous, yet the 🛡 count and the board edge can still favour a style. Trust the 3000-game table, not intuition; 5 × 5 / 12 / 🛡 2 are drafts until it is run.
- **The bot must not read your sealed pick.** A harness pass with seeded picks cannot prove it; `grid-rules-check` must call the bot with a state that has no `you.pick` field.
- **Time-out with 🛡 on**: easy to spend the 🛡 by accident in the auto-pick path. Rule 10 has its own assert.
- **Largest group vs total**: the result screen must outline only the largest group; a flood-fill that counts diagonals passes most random boards. The check uses a board where the diagonal matters.
- The fake `Audio` in tests never ends by itself: voice lines and the music loop are not heard. Listen to new mp3s once by ear (V101.454: the 5 voice lines and the music were checked by numbers only — length, loudness, loop seam — **not by ear**).
- **"Leave = lose the score"**: there is no score to lose (no pts, no beri). Leaving midway only throws away that game: no win/loss in `bgrStats`, no Top 5, no `game_plays` row (game-log: a game left unfinished writes nothing). The leave question must say exactly that, not "you lose points".
- **A native `confirm()` cannot be tested**: Playwright closes it on its own, so the leave question is an in-page panel (`#bgr-ask`).
- **The Coach is untimed**: the 🎓 Coach runs on a still clock picture, so "the clock runs under the Coach" is not true; on short screens its bar can still cover the board (medium plan).
- The grid now holds 12 tiles (3 × 4): the 12th tile (🎲 House Rule) shifts the last row; `games-row-qa` counts tiles, re-check it when both land.

## Changes while building (V101.454)

- Numbers: none — 5 × 5, 12 rounds, 🛡 2, 20 s all passed stage 1.
- The kit ([game-kit.md](game-kit.md)) needed three small options for a duel: `seats: [2, 2]` hides the players pick, `unit: 'round'` ("⏱ 20 s a round"), `backName: 'Lobby'` (⬅ Lobby).
- The lobby also has the kit's 🧑‍🎨 pixel row and "🏆 won X of Y at this table"; the header reads `♟ Blind Grid · Round n/12`.
- After both seal, the round's two squares flip (0.6 s) and stay lit ~1.7 s before the next round starts on its own.

## Clearer screen (V101.540)

From an outside UX review, only wording, labels, ARIA, colours, sizes and one leave question changed. No rule, number, bot or score changed.
- the goal line under the header; status words "Not locked yet / Locked (hidden)"; ▣ Biggest · Total · 🛡 left labels (🛡 count once)
- 🛡 "Use shield: Off/On", filled cyan when on; one word **Lock / ล็อก**; "Tap a square first"
- gold only for the tapped square (+ ✓); grey bar, orange-red ≤ 5 s; the Coach highlight is sky blue; square borders `#7c8aa5` (4.2 : 1 on a square, 5.1 : 1 on the page)
- header and Coach buttons ≥ 44 × 44 px, 8 px apart; the Coach ✕ is now **ข้าม / Skip**
- ✕ during a bot game asks "Leave the game?" (the kit's opt-in `leaveAsk`, see game-kit.md)

## One language: ไทย or English (V101.540, owner on PR #2674)

Owner: "ก่อนเริ่มเกมควรให้เลือกภาษา UI ตามภาษาที่เลือก" — no English and Thai stacked together anywhere in ♟.
- **Picker first.** The first open (no `bgrLang` kept yet) shows a language screen `#bgr-langpick` before the tutorial, the ❓ tour and the lobby: two big buttons **ไทย** (`#bgr-lang-th`) and **English** (`#bgr-lang-en`). The app's language is the one already marked (`.on`, `aria-pressed="true"`) and the screen's own title is in it: Thai when the app's TH switch is on (`body.lang-th-on`, kept as `uiLangTH = '1'`), else English. One tap keeps the choice as `bgrLang` (`th` | `en`) on this phone and goes on (tutorial on a first open, else the tour, else the lobby).
- **Change it any time** in the lobby: a small row `ภาษา · Language` above ▸ Start with the same two buttons (each word in its own language, the only place both appear). The choice does not follow later app switches; it is ♟'s own.
- **Everything in one language:** the header goal line and Round n/12; the two player cards (⏳ Not locked yet / ✅ Locked (hidden), ▣ Biggest · Total · 🛡 left); 🛡 Use shield: Off / On; 🔒 Lock C3, Tap a square first, Locking…, waiting for Fox…; Last: … lines; the ⏱ clock; the lobby (rule, Bots / Easy / Medium / Hard, 🏆 won X of Y, the clock note, ▸ Start, 🔵 You vs 🟠 Fox, the 🏆 Top 5 line and the pixel row); the ❓ tour (one line a rule, ▸ Start); the Coach (captions, ▶ Start tutorial, 📄 Rules, Skip, ▸ Play, ▸ Try it, Next ▸, 🎓 Coach); the leave question; the result screen (🏆 You win / Fox wins / Draw and why, the score, 🏆 All time, ⬅ Lobby, ↻ Play again); a friend's room (rooms list, waiting room, its notes and errors); hover titles and ARIA labels.
- **Stays the same in both:** the name **Blind Grid** (the owner's game-name rule: names in English), Fox, square names A1–E5, numbers and emoji.
- **Thai mode** words: ล็อก, โล่, รอบ, กลุ่มใหญ่สุด, ช่องรวม, เหลือ, เล่นต่อ, ออก, ข้าม, ต่อไป, เล่นเลย, ลองเล่น, เริ่มสอน, กติกา, โค้ช.
- **Coach voice:** the recorded voice is Thai. Thai mode plays it as before (🔈 Listen when the phone blocks it). English mode plays **no voice** — no Thai voice under English words — and each step moves on after a reading pause (1.2 s + 45 ms a letter of the English caption, the engine's own silent fallback); no 🔈 Listen button. The ❓ tour's 🔈 Listen shows only in Thai mode.
- **The leave question** ("Leave the game? / ออกจากเกมไหม?"): **Keep playing / เล่นต่อ** is the main filled button (focused), **Leave / ออก** the outline one.
- Tests: `scripts/grid-qa.cjs` and `scripts/grid-tutorial-qa.cjs` check the picker shows before the game, the default follows the app language, the choice is kept, Thai mode shows no English words and English mode no Thai letters on every screen above, and the leave buttons' classes.
