# 🔦 Half-Lit Room · co-op escape · solo with 🤖 Pip + 🌐 friends 2–4

Status: **APPROVED by the owner 2026-12-03** (อนุมัติแล้ว): name 🔦 Half-Lit Room; clock and penalties as drafted (10/12/14 min, 3 hints −1:00, wrong −0:30); Top 5 = one board per level, solo and friends mixed. Game 13 on the grid, opens at **LV.9**.

Stage 1 (2026-12-03): the generator, the solvers, Pip's answers and the check are built (`public/escape-gen.js`, `scripts/escape-gen-check.cjs`; no screen yet). Six small rule changes were needed so every lock passes rule 4. They are marked **(stage 1)** below and listed in "Stage 1 results".

Stage 2 (2026-12-04, intern V101.455): 🤖 solo with Pip is on the page (`public/escape.js`, `scripts/escape-qa.cjs`); the 🎵 is sample A "torch on the wall" (escape-a), owner pick A (2026-12-04). Small changes while building are listed in "Stage 2 results".

Stage 3 (2026-12-04, intern V101.456, owner "start stage 3"): 🌐 friends rooms 2–4 — `functions/room-escape.js` (+ `functions/escape-gen.js`, a copy), `public/escape-online.js`, the `🤖 Solo │ 🌐 Friends` switch, `scripts/room-escape-check.cjs`, `scripts/escape-online-qa.cjs`. What differs from the rules is listed in "Stage 3 results". Deploy after merge: `roomAct` (no rules change, no `gameTop` change).

Owner 2026-12-03: a **co-op escape game**, both modes: (a) friends 2–4, every phone sees **different clues**, so the players must talk; (b) solo with a bot partner that holds the other half of the clues. General puzzles only (logic, numbers, colours, symbols, patterns), **no pharmacy content** (no fact-check needed). Short: **10–15 minutes, one room, 4–5 locks**. Original: the name, the room, the 8 puzzle templates and their rules are our own (see "Distance from known games").

Owner picks already made:
- co-op, both modes (🤖 solo with a bot partner · 🌐 friends rooms 2–4 with the existing room system, guests allowed, host ✕ only in the waiting room)
- general puzzles, one room, 10–15 min, 4–5 steps
- every game different (a seeded generator), no fixed script
- no pts and no beri (a win is the win only), 🏆 all-time Top 5 on the end screen
- the shared game kit (`public/game-kit.js`, #2568) and the room referee (`functions/room-act.js` + one `functions/room-*.js`)

Still open (marked ❓ below, max 5 questions at the end): the name, the clock per level, one Top 5 board per level for solo + friends together, the hint / penalty numbers, LV.9.

## The idea in one paragraph

The lights in a small room have failed. Each phone is a torch that lights **only part of the room**: one phone sees the wiring card, the other sees the switches' labels; one sees the floor map, the other the route. A lock opens only when the halves are put together out loud. Every opened lock drops a 🔑 digit on one phone; the last lock is **the door**, which needs all the 🔑 digits in the right order. The clock runs for the whole room.

## Scope

In the first release (3 stages, one PR each, never stacked):
- **Stage 1** — `public/escape-gen.js`: the 8 templates, the seeded generator, the solver and Pip's answers, pure; `scripts/escape-gen-check.cjs`. No screen.
- **Stage 2** — 🤖 solo with Pip on the kit: lobby, 🥄 levels, ❓ tour (5 lines, voiced), 🎵 music, the 🔒 LV.9 tile, `game_plays`, 🏆 Top 5.
- **Stage 3** — 🌐 friends rooms 2–4: `functions/room-escape.js` + `public/escape-online.js`, pings, take-over of a quiet player's clues.

- **V101.499** — the 🎬 step tutorial + ▸ Try it: [escape-tutorial.md](escape-tutorial.md) (`public/escape-anim.js`).

Later (not in this release): more templates; a weekly board.

## How to get to it (user POV)

1. Home ▸ games grid (phone) / 🎮 Games section / 🎮 menu (PC) ▸ **🔦 Half-Lit Room** (13th tile, after 🎲 House Rule). Hover: `Half-Lit Room · ห้องครึ่งแสง · 반쯤 밝은 방 · 👥 🤖 1 · 🌐 2–4`.
2. Under LV.9 the tile is grey `🔒 LV.9`; a tap opens the lock sheet (`game-lock.js`). **An invite link (`?esc=<code>`) still joins a room at any LV**, as for every room game — so a LV.3 friend can be invited by a LV.9 friend.
3. First open: the ❓ tour (one page, 5 lines, silent until 🔈 Listen), then the **lobby**:
   - 🏆 Top 5 line for the chosen level (`🏆 Fastest 🥄🥄 escape: Nan 6:41`)
   - the face row (you + Pip), the rule in 2 lines
   - `🤖 Solo with Pip │ 🌐 Friends`
   - 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠 (kept)
   - `🔓 escaped X of Y` (this phone, per level)
   - `⏱ 12:00 for the room · 💡 hint −1:00 · wrong answer −0:30` (the minutes follow the level, rule 5)
   - ▸ Start
4. ▸ Start → **the room**: the lock strip at the top (🔒🔒🔒🔒🚪, the active one lit), the clock, the active lock's panel (my half of the clues + the shared answer input), and in solo **Pip's question chips**; in friends the **faces with pings** (👀 ✅ ❓).
5. A right answer: the lock clicks open (✅ cue), a 🔑 digit drops on one phone, the next lock lights. A wrong one: `✗ Not yet · −0:30`, the input rests 3 s.
6. The door opens → **escaped** end screen: the time, the locks with their seconds, 🏆 Top 5 of that level, ⬅ Games · ↻ Play again. Time runs out → **lights out** end screen: locks opened n/5, the answer of the lock you were on, the Top 5, ⬅ · ↻.
7. ❓ in the header opens the tour at any time (solo: the clock stands still; friends: it never stops, the room clock is the server's).

## Rules (กติกา) — each line is checked by a script

### The room
1. A game is **one room** of **4 or 5 locks**, opened **one at a time, in order**: 🥄 = 3 puzzle locks + 🚪 the door; 🥄🥄 and 🥄🥄🥄 = 4 puzzle locks + 🚪 the door.
2. The puzzle locks are drawn from **7 templates** (T1–T7 below; **(stage 1)** with 3–4 players from 6: 🔢 Torn Strip is a 2-phone lock) with no template twice in a game; 🚪 the door (T8) is always last. Order random by the seed; the first lock is never the same template as the first lock of the last game on this phone (`escLast`).
3. Every lock is made by the **seeded generator** from its template, the level and the number of players `n` (solo = 2: you + Pip). The same seed + level + `n` always makes the same room.
4. Every lock's clues are cut into **shares**, one share a player (solo: you and Pip). The generator only keeps a lock when (checked by the solver):
   - a. all shares together give **exactly one answer**;
   - b. **every share is needed**: without any one player's share, ≥ 2 answers remain (no phone can solve alone);
   - c. **every clue is needed** (a clue whose removal still leaves one answer is dropped before dealing);
   - d. the answer space is **≥ 20** (a blind guess at −0:30 a try never pays).
   If a draw fails, the generator re-draws (at most 50 times, then it moves to the next template on the list; the check proves this never runs out).

### The clock, hints, wrong answers, the end
5. ❓ **One clock for the room**: 🥄 **10:00** · 🥄🥄 **12:00** · 🥄🥄🥄 **14:00**. It shows `⏱ m:ss` with a bar, red under 1:00, a `tick` cue each of the last 10 s.
6. **💡 Hint**: **3 a game**, at most **2 on one lock**; each costs **−1:00** (taken off the clock at once). A ❗ confirm (`Use a hint? −1:00`) guards against a double tap. Hint 1 on a lock = a **nudge** (which clue matters, said in words); hint 2 = **one piece of the answer** shown on every phone (per template below). With less than 1:00 left the 💡 is grey.
7. **Wrong answer**: **−0:30**, and the answer input of that lock rests **3 s** (for the whole team in friends). The wrong count shows on the lock (`✗ 2`).
8. **Time out** (the clock reaches 0:00, also by a penalty): **lights out**, the game is lost. The end screen shows the locks opened, and the answer of the lock in progress (not of the locks never reached).
9. **Escape** = the door opens. The escape time = **the clock time used, penalties included** = limit − time left (e.g. 12:00 − 4:19 left = **7:41**).
10. No pts, no beri.

### 🔑 tokens and the door
11. Every puzzle lock, when opened, gives **one 🔑 token**: a digit 0–9 in the lock's colour (lock 1 🟥, 2 🟨, 3 🟩, 4 🟦). The token shows **on one phone only**: lock k's token goes to player k mod n (solo: you, Pip, you, Pip). Tokens stay on that phone for the rest of the game.
12. The door plate (the order of the tokens) is on a phone that holds as few tokens as possible (solo: yours or Pip's, opposite to the most tokens). Answer = the token digits in the plate's order. The door is a template like the others (T8) and goes through rule 4.

### 🤖 Pip, the solo partner
13. In solo you are always one share, **Pip holds the other**. Which half you get is fixed per template (the "Solo" column below), chosen so that you hold the half that acts and Pip holds the half you must ask about.
14. You ask Pip by **fixed question chips** under the lock (no free text, no AI). Some chips have a picker (a lamp number, a colour, a tile built on the pad). Pip answers in one speech bubble over its face.
15. **Pip never lies.** Every answer is true for the secret. When the question is about something not on Pip's share, Pip says so: `I can't see that — it's on your side.` / `My cards don't say.`
16. Pip's helpfulness by level:
    - 🥄 **Chatty**: when a lock opens, Pip says its whole share in one bubble (`My cards: 🔴 is at an end · 🟢 is next to 🔵`). Answers at once. After 2:00 on one lock without progress it offers `Want a hint? (−1:00)` (you still decide).
    - 🥄🥄 **Steady**: never volunteers; `Read me a card` gives **one** clue a tap (in order, then from the start again); other chips answer in ~1 s.
    - 🥄🥄🥄 **Quiet** 🧠: no `Read me a card`; only the yes / no / where chips; ~2 s `…` before each answer. Stage 1 proves every 🥄🥄🥄 lock can be solved with the chips alone (rule 31). **(stage 1)** To make that true, at 🥄🥄🥄 solo Pip's half of 🎨 Lamp Row is cards its chips can tell (`Lamp n is not X`, `X is at an end`), and Pip's half of ⚖ Balance Shelf is one-against-one tipped shelves (`◆ is heavier than ●`); the other cards / shelves are yours.
17. Pip's bubbles are English (Thai on hover), from fixed sentence patterns per template; no voice.
18. Pip never answers a lock and never taps the input: every answer is yours. Pip's answers come from its share only, never from the secret answer (the check passes Pip a state without the answer).

### 🌐 Friends rooms (stage 3)
19. **2–4 people**, no bots in a room (the clues are cut for `n` people). The host starts with ≥ 2. Guests may join and play (no `game_plays`, no Top 5, as `room-guest-kick.md`). The host's ✕ removes a player **only in the waiting room** (the shared `kick` in `room-act.js`, unchanged).
20. **Who sees what**: every phone sees the room's shared parts (the lock strip, the clock, the active lock's answer input, the lamps / switches / pads to set, the hints given, the faces and pings). **Each phone sees only its own share** of the active lock and its own 🔑 tokens. The answer of a lock is never on any phone before the lock opens (the lights-out screen reveals only the lock in progress, rule 8).
21. **Anyone may answer**: every phone has the active lock's input; the server checks; the first right answer opens it. Two answers at once: the server's transaction takes one, the other gets `The lock already moved on` (no penalty).
22. **Ping** (no chat — players talk in LINE / voice): three buttons under the faces: **👀** "look at mine", **✅** "got it / ready", **❓** "I'm stuck". A ping shows on that player's face on every phone for 4 s with a soft cue. One ping per player per 2 s (server).
23. **Join after the start**: no new player (Join answers `Already started`, as every room). A player who **closes the app and comes back** (in `authUids`) gets the room and their own share back at once.
24. **A quiet player**: every open phone sends a silent `beat` every 20 s while the room is visible. When a player has sent nothing (no beat, ping or answer) for **45 s**, the others see `📡 Nan is away · ⤵ Take Nan's clues` on Nan's face. A tap **copies** Nan's share (this lock and later locks, and Nan's 🔑 tokens) to the tapper's phone; Nan keeps them too (if Nan comes back, both see them). Only for a player quiet ≥ 45 s (server check).
25. **🏳 Leave**: the leaver's share and tokens are copied to the remaining players (to the one with the fewest shares, then the host). The last person to leave ends the room (`result.reason: 'left'`, no Top 5).
26. **The room clock is the server's**: `deadline = startedAt + limit − penalties`. Phones count down to it (corrected by the server time each call returns). After the deadline any phone may `claim` → lights out. It never pauses (❓ included).

### Kept on the phone and logged
27. `localStorage` (kit key **`esc`**): `escLevel`, `escSound`, `escTourSeen`, `escStats` (escaped / played per level, solo only), `escLast` (rule 2), `escMode` (🤖 / 🌐). *(stage 3)* `escMode` is not kept (the kit opens on 🤖 Solo, as every kit game); `escLogged` = the last 30 friends rooms this phone has logged to `game_plays` (no row twice).
28. One `game_plays` row a finished game (registered players only; guests write none):

    | Field | Value |
    |---|---|
    | `game` | **`escape`** (add to `firestore.rules` `game in [...]` — **deploy the rules**) |
    | `mode` | solo `solo-l<lv>` · friends `live<n>-l<lv>` (`n` = people at the start, 2–4) |
    | `rounds` | one per lock reached (≤ 5), seconds each (GameLog) |
    | `score` | escape time in seconds, penalties included (rule 9); lights out = the full limit |
    | `win` | `w` escaped · `l` lights out (or the room left) |
    | `res` | one string a lock: template letter (`L B F G S T O D`) + `x` per wrong answer + `h` per hint + `!` if open at time out, e.g. `["L", "Fxh", "S", "Gx", "D"]` |

    Admin 🎮 Games: a 🔦 chip, unit "lock", best = fastest escape (lowest `score` with `w`).
29. 🏆 **Top 5 = fastest escapes, one board per level**: boards `escape1`, `escape2`, `escape3` in `functions/game-top-rank.js`, made from game `escape` by the `-l<lv>` at the end of `mode` (as `secretOn` is made from `secret`). Value = `score` of a play with `win: 'w'`, **lower is better**, one row per person (their best), a tie goes to the earlier play. ❓ Solo and friends together on one board per level (a friends escape gives every registered player in the team their own row with the team time). Shown as `m:ss`. The lobby line and the end board show the board of the level chosen / just played (`GameTop.line('escape2', true)` · `GameTop.endBoard('escape2', true)`).

### Lock, music and the tour
30. 🔒 opens at **LV.9** (`game-lock.js`: `NEED.esc = 9`, `GAMES.esc = ['🔦', 'Half-Lit Room']`, `ORDER` gets `esc` after `house`; `ROOM.esc = 4` when stage 3 ships). Why LV.9: (a) it is the longest and wordiest game (10–15 min of reading clues aloud), better after players know short games; (b) the room flow (code, invite, waiting room) is learnt in earlier room games first; (c) LV.7 ♟ and LV.8 🎲 each hold one new game, so LV.9 continues the ladder (~3 games a level later, owner 2026-12-03); (d) the invite link bypasses the lock, so LV.9 never stops a mixed-level group from playing together.
31. *(check, stage 1)* For every level × players 1–4: 2 000 rooms (every lock in them) pass rule 4; the solo chip-solver (a script that only uses Pip's chips at 🥄🥄🥄) reaches the single answer on every seed; every Pip answer is true for the secret.
32. 🎵 `public/assets/sounds/escape-bgm.mp3` (owner pick A (2026-12-04): sample A "torch on the wall" (escape-a), a soft, ticking, low-light loop): starts on the open tap, loops, **0.25, 0.08 under a voice**, 🔇 kept in `escSound`, paused on a hidden page, stopped by ✕ — all by the kit.
33. ❓ tour: one page, **5 lines**, English first with the Thai line the voice reads under it (Korean on hover); `public/escape-voice/t1…t5.mp3` (Gemini TTS, voice **Kore**, 64 kbps mono, about −16 LUFS); silent until 🔈 Listen; ⏹ Stop. Rules only, no puzzle tips.

    | # | Line (EN) | Thai (voice) |
    |---|---|---|
    | 1 | Escape the room together: open every lock before the clock runs out | หนีออกจากห้องด้วยกัน ไขกุญแจให้ครบก่อนหมดเวลา |
    | 2 | Each phone sees only part of the clues · talk to put them together | แต่ละเครื่องเห็นคำใบ้แค่บางส่วน ต้องคุยกันเพื่อรวมคำใบ้ |
    | 3 | Solo: Pip holds the other half · tap a question to ask Pip | เล่นคนเดียว พิปถือคำใบ้อีกครึ่ง แตะคำถามเพื่อถามพิป |
    | 4 | 💡 Hint −1:00 (3 a game) · wrong answer −0:30 | ขอคำใบ้เสียหนึ่งนาที ได้สามครั้ง ตอบผิดเสียสามสิบวินาที |
    | 5 | Every lock drops a 🔑 digit · the door needs them all, in order | ทุกกุญแจที่เปิดได้ให้ตัวเลขหนึ่งตัว ประตูต้องใช้ทุกตัวเรียงให้ถูก |

## The 8 puzzle templates

Words: **share** = what one player's phone shows of a lock. **Shared** = on every phone. Colours always carry a letter too (🔴R 🟡Y 🟢G 🔵B 🟣P) so they can be said aloud and seen by colour-blind players.

| # | Template | Kind | Answer input (shared) |
|---|---|---|---|
| T1 | 🎨 **Lamp Row** | logic + colours | tap each lamp to cycle its colour · ▸ Try |
| T2 | ⚖ **Balance Shelf** | numbers | one 1–9 wheel per symbol · ▸ Try |
| T3 | 🧭 **Floor Tiles** | path / grid | the 8-symbol pad: "where does the walk end?" |
| T4 | 🔣 **Glyph Key** | symbols | 4-digit keypad |
| T5 | 💡 **Switch Board** | logic / patterns | flip the switches up / down · ▸ Try |
| T6 | 🔢 **Torn Strip** | number patterns | number keypad (the 8th number) |
| T7 | 🧩 **Lonely Tile** | colours + symbols | the tile pad: colour × shape × number · ▸ Try |
| T8 | 🚪 **The Door** (always last) | order logic | 3–4 digit keypad |

### T1 🎨 Lamp Row
- **Shared**: a row of lamps (numbered 1…N), all dark; the palette.
- **The clues**: short position cards, drawn from a library: `🔴R is at an end` · `🟢G is right next to 🔵B` · `🟡Y is somewhere left of 🔴R` · `Lamp 2 is not 🔵B` · `🔵B and 🟡Y are not next to each other` · (🥄🥄🥄) `Exactly one lamp between 🟢G and 🔴R` · `If 🔴R is lamp 1, 🟡Y is lamp 5`.
- **Player A / B**: the cards are dealt half and half. **3–4 players**: dealt round-robin, every player ≥ 1 card.
- **Solo**: you hold half the cards; Pip the rest. Chips: `Read me a card` (🥄🥄) · `Where can [colour] go?` → `My cards say 🔴R is not lamp 2 or 3` / `My cards don't say` · `Can lamp [n] be [colour]?` → `Yes, my cards allow it` / `No — my card says …` / `My cards don't say`.
- **Generation**: draw the secret row; add true cards at random until the solver (all rows: 24 / 120 / 240) leaves one; drop cards not needed (rule 4c); deal so each share alone leaves ≥ 3 rows.
- **Difficulty**: 🥄 4 lamps, 4 colours, 3–4 plain cards · 🥄🥄 5 lamps, 5 colours (🟣P added), 5–6 cards incl. "not" · 🥄🥄🥄 5 lamps of 4 colours (one colour twice, 240 rows), 6–7 cards incl. "exactly one between" and "if … then".
- **Hint 1**: `One of Pip's / Nan's cards is about 🟢G` (a card the team has not used, picked by what still splits the rows) · **Hint 2**: one lamp lit in its colour on every phone.
- **Why talk**: no card set alone narrows the row to one; the rows left by one share are all killed only by another share's cards.

### T2 ⚖ Balance Shelf
- **Shared**: 2–4 symbols (◆ ● ▲ ■) each with a wheel 1–9.
- **The clues**: little shelf pictures — a level balance `◆◆ ⚖ ●▲` (equal), a tipped one `◆ > ●●` (🥄🥄🥄), a sum label `◆ + ● + ▲ = 15`.
- **Player A / B**: pictures half and half. **3–4**: round-robin. **(stage 1)** With 3–4 players the lock has at least as many symbols (and shelves) as players, and tipped shelves may appear at every level: with 2 symbols there are never 3–4 shelves that are all needed.
- **Solo**: you hold the wheels + half the pictures; chips: `Read me a shelf` (🥄🥄) · `Is [sym] heavier than [sym]?` → `Yes / No / My shelves don't compare them` · `Is [sym] odd?` → from Pip's pictures only, else `My shelves don't say`.
- **Generation**: distinct values 1–9; random small shelves (0–3 of each symbol a pan); keep until the solver (9^k) leaves one; minimal; each share alone ≥ 3 answers.
- **Difficulty**: 🥄 2 symbols, 2 shelves (81 answers) · 🥄🥄 3 symbols, 3 shelves (729) · 🥄🥄🥄 4 symbols, 3 level + 1–2 tipped shelves (6 561). *Built*: values differ, so 72 / 504 / 3 024 answers; 🥄 2 shelves · 🥄🥄 3–4 · 🥄🥄🥄 4–5 with ≥ 1 tipped (level shelves and sum labels mixed); with 3–4 players `n`–`n+1` shelves.
- **Hint 1**: `Start with the shelf that has only two symbols` · **Hint 2**: one symbol's value shown.
- **Why talk**: one equation short on every phone.

### T3 🧭 Floor Tiles
- **Share MAP**: a 5 × 5 floor (A–E, 1–5), walls between some tiles, a ★ start, symbols on 8–12 tiles.
- **Share ROUTE**: a list of moves. A move into a wall or off the floor = **bump, stay** (said on the card).
- **Answer**: on the symbol pad (shared), the symbol on the tile where the walk ends. **(stage 1)** The pad has **20 symbols** (the floor shows 8–12 of them): an 8-symbol pad is 8 answers, under rule 4d's 20.
- **3 players**: MAP + route first half + route second half. **4 players**: map left (A–C) + map right (D–E) + the two route halves.
- **Solo**: you hold the MAP, Pip the ROUTE. Chips: `Next move` (🥄🥄; 🥄 says all) · `Move [k]?` (🥄🥄🥄: you ask by number) · `Where do I start facing?` (🥄🥄🥄).
- **Generation**: random walls (floor stays connected), start, route; the end tile gets a symbol; check: a walk that **ignores bumps** ends on a **different** symbol tile (🥄🥄 +) so bumps matter; MAP alone: the end could be any of ≥ 6 symbol tiles.
- **Difficulty**: 🥄 6 arrow moves, no walls · 🥄🥄 9 arrow moves, 4–6 walls, ≥ 1 bump · 🥄🥄🥄 10 moves as turns (`↰ turn left`, `↱ turn right`, `⬆ step`) from a facing on the route card, ≥ 2 bumps, symbols on 12 tiles. *Built*: symbols on 8 / 10 / 12 tiles; 🥄🥄🥄 has 5–7 walls and ≥ 6 steps; the walk never ends on ★; the facing is on the first route card. With 3–4 players every route half and map half must matter (checked like every lock).
- **Hint 1**: `Remember: a wall means you stay` · **Hint 2**: the tile after half the moves is ringed on the map.
- **Why talk**: one phone has the path, the other the floor.

### T4 🔣 Glyph Key
- **Share CODE**: the lock face, 4 glyphs in a row.
- **Share KEY**: a key card of 6–12 glyphs, each = a digit.
- **Glyphs are ours**, built from parts: an outline (circle, triangle, diamond, house, cup), a stroke in it pointing one of 4 ways, a dot inside or outside, (🥄🥄🥄) hollow or filled. **Twins** = two glyphs that differ only in one part (a mirror, the dot side) and mean different digits. **(stage 1)** Twin = the same glyph with the stroke mirrored (↑↓ or →←) or the dot on the other side. Two key glyphs that differ only in the outline or by a quarter turn of the stroke are allowed and are not twins: counting every one-part difference as a twin makes a 9- or 12-glyph key with only 2–3 twin pairs impossible (at most 8 glyphs can all differ in 2 parts).
- **Answer**: 4-digit keypad.
- **3 players**: CODE + KEY left half + KEY right half. **4**: CODE glyphs 1–2 + CODE glyphs 3–4 + the two KEY halves.
- **Solo**: you hold the CODE, Pip the KEY. You **describe** a glyph to Pip with part chips (`outline` · `stroke points` · `dot` · `filled?`) → Pip: `That's 7` / `No glyph like that on my key` / (🥄🥄🥄 when two match) `Two of mine fit — which way is the stroke?`. 🥄: tapping a glyph and `What is this?` is enough.
- **Generation**: draw the key, then a code from it; check every code glyph is on the key once, twins differ in exactly one part, ≥ 1 twin in the code at 🥄🥄 +.
- **Difficulty**: 🥄 key 6, no twins · 🥄🥄 key 9, 2 twin pairs · 🥄🥄🥄 key 12, 3 twin pairs + the key's rule `filled = the digit + 1 (9 → 0)`.
- **Hint 1**: `Watch the twins: check which way the stroke points` · **Hint 2**: the first digit shown.
- **Why talk**: precise describing; twins punish "a triangle-ish thing".

### T5 💡 Switch Board
- **Shared**: K lamps with their **start** pattern, the **target** pattern, K switches (all down).
- **The clues**: wiring cards `Switch 3 flips lamps B and D`, one card a switch.
- **Player A / B**: half the switches' wiring each. **3–4**: round-robin.
- **Answer**: flip switches, ▸ Try. **The lamps do not change while you flip**: they light only on ▸ Try (else the target could be reached by trying, with no talk).
- **Solo**: you hold half the wiring; chips: `What does switch [k] flip?` (🥄 🥄🥄) · 🥄🥄🥄: `Does switch [k] flip lamp [x]?`.
- **Generation**: an invertible wiring (over flip-twice-is-nothing maths), so exactly one set of switches works; ≥ 2 switches up in the answer; each share alone ≥ 4 sets.
- **Difficulty**: 🥄 ~~4 × 4~~ **5 × 5 (stage 1)**, each switch flips 1–2 lamps (~~16~~ **32** answers; 16 is under rule 4d's 20) · 🥄🥄 5 × 5, 2–3 lamps (32) · 🥄🥄🥄 6 × 6, 2–4 lamps + one **master** switch that flips every lamp (64). A switch whose card you have not seen may flip any lamps (the solver assumes nothing about it).
- **Hint 1**: `Compare start and target: only these lamps must change` (they get a ring) · **Hint 2**: one switch of the answer set up.
- **Why talk**: half the wiring on each phone.

### T6 🔢 Torn Strip
- ~~**Share A**: a strip of 7 numbers with positions 1, 3, 5, 7 readable (2, 4, 6 torn ▒). **Share B**: 2, 4, 6 readable.~~ **(stage 1)** A strip of **4 numbers** that follow one rule: **share A** = numbers 1–2, **share B** = numbers 3–4 (the other two torn ▒ on each phone).
- **Answer**: ~~the 8th number~~ **number 5**, keypad.
- ~~**3–4 players**: the 7 positions dealt round-robin (every player ≥ 2).~~ **(stage 1)** Solo and 2 players only; 3–4 players never draw it.
- **Why it changed**: over the whole library (every rule, every parameter) 3–4 numbers pin the rule almost always, and the phone with 2, 4, 6 reads the 8th straight off every "in turns" rule (+k, −k, +a / −b …): of 13 000+ library strips, under 0.2 % passed "no phone solves alone" for both phones. Two numbers a phone pass (🥄 ~40 %, 🥄🥄 ~77 %, 🥄🥄🥄 ~45 % of draws; re-drawn otherwise). With 3 phones only one number each can work, and with 4 phones nothing works (any 3 numbers pin the rule), so the lock is a 2-phone lock.
- **Solo**: you hold A, Pip B; chips `What is number [k]?` (🥄 says both) · 🥄🥄🥄: `Is number [k] bigger than [j]?` + `What is number [k]?` only for one of Pip's two (Pip: `I'll read you one — pick`); the check proves either pick reaches the answer.
- **Library (ours)**: 🥄 `+k`, `−k`, `×2` · 🥄🥄 growing step (`+1, +2, +3 …`), take turns `+a / −b`, each = the two before added · 🥄🥄🥄 `×2 then +1` in turns, `n² ± k`, `+ the digit sum of the last`. *Built*: also `+1 then ×2` in turns at 🥄🥄🥄. `−k` stays in the library but is never drawn in practice: two falling numbers on one phone can only be `−k` (no other rule falls first), so it fails rule 4b and is re-drawn.
- **Generation**: one rule + its numbers (all ≤ 999); check across the **whole library with every parameter**: exactly one rule fits all ~~7~~ **4** → one ~~8th~~ **5th** number; each share alone fits ≥ 2 rules with different ~~8th~~ **5th** numbers.
- **Hint 1**: the rule's family in words (`The steps grow`) · **Hint 2**: ~~one torn number~~ number 3 shown on every phone.
- **Why talk**: half a pattern is two patterns. The short "breather" lock.

### T7 🧩 Lonely Tile
- **Share**: each phone has its own tiles (colour × shape × number, e.g. 🟢G ▲ 3). Across all phones **every tile has one twin on another phone, except one**. Twins are never on the same phone.
- **Answer**: build the lonely tile on the tile pad (shared), ▸ Try.
- **3–4 players**: tiles dealt so each twin pair is split over two phones.
- **Solo**: chips build a tile on the pad, then `Do you have this?` → `Yes, one` / `No`. 🥄: `Read me your tiles` too. **(stage 1)** In solo the lonely tile is always on **your** side, so asking about each of your tiles finds it (else at 🥄🥄🥄 the yes / no chip could need 80 asks).
- **Generation**: by construction; check no second lonely tile, and **near-misses** (a tile that matches the lonely one in 2 of 3 parts) exist at 🥄🥄 +.
- **Difficulty**: 🥄 9 tiles in all, 3 colours × 3 shapes × 1–3 · 🥄🥄 13 tiles, ≥ 3 near-misses · 🥄🥄🥄 17 tiles, tiles drawn turned (the card says turning doesn't matter), ≥ 5 near-misses (answer space 4 × 4 × 5 = 80). *Built*: 🥄🥄 4 colours × 4 shapes × 1–3 (48 answers); 🥄 27.
- **Hint 1**: `It's on <name>'s / your phone` · **Hint 2**: its colour shown.
- **Why talk**: matching by describing, one tile at a time.

### T8 🚪 The Door (always last)
- **The tokens**: the 🔑 digits from the opened locks, each on one phone (rule 11).
- **The plate**: on the phone with the fewest tokens: the order. 🥄 colours in order (`🟨 🟥 🟩`) · 🥄🥄 relations (`🟦 is first · 🟥 is right after 🟩`) · 🥄🥄🥄 relations about colours **and digits** (`The biggest digit is not first · the two odd digits are next to each other · 🟩 is before 🟥`).
- **Answer**: the 3–4 digits, keypad.
- **Solo**: tokens alternate you / Pip; the plate is on the side with fewer tokens; **(stage 1)** with as many on each side (4 locks) the plate is **yours** — Pip's 🥄🥄🥄 chips cannot read relations aloud, so a plate on Pip's side could not be solved with the chips. Friends: the last of the phones with the fewest tokens. Chips: `What are your 🔑 tokens?` · `Read me the plate` (🥄🥄; 🥄🥄🥄: `Which colour goes [k]th?` → only if the plate says it directly, else `The plate doesn't say — work it out`).
- **Generation**: the token digits come from the generator (re-drawn per lock until the door's plate is unique over all 24 orders at 🥄🥄🥄). *Built*: the 🔑 digits all differ; the plate = true statements added until one order is left, then every statement not needed is dropped (🥄🥄 / 🥄🥄🥄 usually 3–4 statements); 🥄🥄🥄 keeps ≥ 1 digit statement and ≥ 1 colour statement.
- **Hint 1**: `Put the colours in order first, then read the digits` · **Hint 2**: the first digit shown.
- **Why talk**: the digits and the order are never on the same phone (n = 2: tokens split + plate on the side with fewer).

### Distance from known games (checked by the owner, not a script)

| Ours | Near what | How ours differs |
|---|---|---|
| the whole game | shared-information co-op escapes (genre) | no bomb, no manual: every phone holds equal halves of the same lock; a room clock with hint / wrong-answer costs; 🔑 tokens feed a final door; puzzles generated each game |
| 🧭 Floor Tiles | maze-reading puzzles | the route is given, the map is the other half; bumps against walls are the puzzle; the answer is a symbol, not a path |
| 🔣 Glyph Key | symbol keypads | our own glyphs built from parts, a glyph → digit key with mirrored twins; no column ordering |
| 🎨 Lamp Row | logic-grid riddles (folk genre) | short position cards split between phones |
| 🚪 The Door | "collect digits" metas | tokens and order are always on different phones |

No names, art or puzzle texts are taken from any game; the glyph set, the room and the art are drawn for this game.

## How it is built

| File | What |
|---|---|
| `public/escape-gen.js` (`window.EscapeGen`, node `require`) — **built in stage 1** | `generate(seed, level, players, { last })` → the room: every lock with `shared`, `clues` (each with its seat), `seats[s].lines`, `answer`, `space`, `hints` (`text` + `reveal`), `token`, and in solo `pip` (every fixed chip with Pip's answer); `solve(lock, clueIdx, limit)`, `check(lock, answer)`, `pipView(lock)` (Pip's share, no answer), `pip(view, chip, args)`, `chipSolve(lock)`; pure and seeded (mulberry32, as `midnight-rules.js`) |
| `public/escape.js` (`window.escapeOpen` — **never `window.escape`**, a built-in) | the kit game: `GameKit.create({ key: 'esc', game: 'escape', name: 'Half-Lit Room', icon: '🔦', th: 'ห้องครึ่งแสง', ko: '반쯤 밝은 방', seats: [2, 2], levels: true, back: 'lobby', bots: [['Pip', '<7-digit pixel>']], music: 'assets/sounds/escape-bgm.mp3', voice: 'escape-voice/t', net: EscOnline, … })`; the lock strip, one panel per template, Pip's chips and bubble; the room clock = `K.clockStart(out, limit)`, penalties restart it with `K.left() − 30 / − 60` |
| `public/escape-online.js` (`window.EscOnline`, stage 3) | listens to `rooms/{id}` and `rooms/{id}/hand/{login}`, gives `escape.js` the room **as this phone may see it** (same panels as solo; the chips row becomes the faces + pings row) |
| `functions/room-escape.js` (stage 3) | game `escape` in `roomAct`; `functions/escape-gen.js` is a copy (the check fails when they differ) |
| `functions/room-act.js` | add `'escape'` to the `d.game` list and the dispatch line; `kick` unchanged (the lobby has `authUids`, `order`, `players` keyed by login) |
| `public/game-lock.js`, `index.html` (3 tiles + `escape-gen.js?v=` + `escape.js?v=` after `game-kit.js`), `public/game-admin.js`, `firestore.rules`, `functions/game-top-rank.js` | the 6 steps of `docs/features/game-kit.md` "How to add game N" |

### The room referee (stage 3)

| Doc | Holds | Read by |
|---|---|---|
| `rooms/{id}` | `game: 'escape'`, `code`, `status`, `creatorAuth`, `authUids`, `order`, `players`, `kicked`, `level`; `g`: lock strip (`locks: [{ t, open, sec, x, h }]`), `at` (active lock), the **shared** part of the active lock (lamps, switches, start / target, pads), hints given (text + revealed piece), `deadline`, `pen`, `hintsLeft`, `restUntil` (3 s rest), `pings {login: {k, at}}`, `seen {login: at}`, `own {login: [seats]}`; at the end `result` | the players |
| `rooms/{id}/secret/puzzle` | the seed, every lock's full clues, every share, every answer, the tokens | nobody |
| `rooms/{id}/hand/{login}` | my seat(s), **my share of the active lock only**, my 🔑 tokens, the door plate if mine | that player |

- **Actions**: `create` · `join {code}` (refuses `kicked`, `started`, `full` at 4) · `cancel` (host, waiting) · `kick` (shared) · `start` (host, ≥ 2 people; generates the whole room with `n` = people) · `try {lock, answer}` · `hint {lock, k}` (k = 1 or 2; the same `k` twice is a no-op, so two taps cost once) · `ping {k}` · `beat` · `take {login}` (rule 24) · `claim` (after `deadline` → lights out) · `resign` (rule 25).
- Every action first checks the deadline: past it, the action ends the room as lights out instead.
- `try` during `restUntil` → `rest` (no penalty). A wrong `try` moves `deadline` 30 s earlier and sets `restUntil = now + 3 s`.
- Opening a lock writes the next lock's shares into the hand docs (only the next one) and the token into one hand doc.
- No `firestore.rules` change for rooms (`rooms`, `secret`, `hand` are already covered); `game_plays` needs `escape` in its list. **Deploy by hand**: rules, then `firebase deploy --only functions:roomAct` (and `gameTop` for the boards).

## Screens

- **Lobby**: kit lobby with `🤖 Solo with Pip │ 🌐 Friends`; the seat picker hidden (seats [2, 2]); 🥄 chips; `🔓 escaped X of Y`; the clock note.
- **Room**: header (🔦 Half-Lit Room · lock n/5 · ❓ 🔊 ✕) · lock strip + clock + 💡 (hints left) · the active lock panel: `YOUR CLUES` (my share, framed as torch-lit) and the shared answer area · solo: Pip's bubble + chips (two rows max at 320 px) · friends: faces + 👀 ✅ ❓ + `📡 away` tags · 🔑 my tokens line.
- **Friends waiting room**: the code, 📤 Invite (`?esc=<code>`), players with "· guest" and the host's red ✕ on others' rows, `▸ Start · needs 2`, ✕ Close room.
- **End**: escaped / lights out, the time, the locks with seconds and ✗ / 💡 marks, 🏆 Top 5 of the level, ⬅ Players · ↻ Play again (friends: ⬅ Rooms).
- **320 px**: nothing sideways. Lamps 5 × ≥ 48 px; the floor 5 × ≥ 44 px; the keypad 3 × 4 ≥ 48 px; chips wrap to two rows then scroll inside the chip box; the faces row shrinks before the panel.

## Mockups at 390 px

### Lobby

```
┌──────────────────────────────────────┐
│ 🔦 Half-Lit Room            ❓ 🔊 ✕ │
├──────────────────────────────────────┤
│ 🏆 Fastest 🥄🥄 escape · Nan 6:41    │
│       🧑‍🎨 You   +   🤖 Pip          │
│ Each phone lights only half the room.│
│ Talk, open every lock, find the door.│
├──────────────────────────────────────┤
│ [🤖 Solo with Pip] │ [ 🌐 Friends ]  │
│ Level                                │
│ [🥄 Easy] [🥄🥄 Medium] [🥄🥄🥄 Hard🧠]│
│ 🔓 escaped 3 of 5 at 🥄🥄            │
│ ⏱ 12:00 for the room · 5 locks       │
│ 💡 hint −1:00 (3) · wrong −0:30      │
├──────────────────────────────────────┤
│ [            ▸ Start              ]  │
└──────────────────────────────────────┘
```

### Room · solo · 🎨 Lamp Row with Pip

```
┌──────────────────────────────────────┐
│ 🔦 Half-Lit Room  Lock 2/5  ❓ 🔊 ✕ │
├──────────────────────────────────────┤
│ ✅ ▣ 🔒 🔒 🚪   ⏱ 8:12 ▓▓▓▓▓▓░░  💡2 │
├──────────────────────────────────────┤
│ 🎨 LAMP ROW · set the 5 lamps        │
│ ╭ YOUR CLUES ─────────────────────╮  │
│ │ • 🔴R is at an end               │  │
│ │ • 🟡Y is somewhere left of 🔵B   │  │
│ │ • Lamp 3 is not 🟢G              │  │
│ ╰──────────────────────────────────╯  │
│   1     2     3     4     5          │
│ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐        │
│ │🟡Y│ │ · │ │🔵B│ │ · │ │🔴R│        │
│ └───┘ └───┘ └───┘ └───┘ └───┘        │
│ [ ▸ Try ]               ✗ 1          │
├──────────────────────────────────────┤
│ 🤖 Pip: "No — my card says 🟢G is    │
│          right next to 🔵B."         │
│ [Read me a card] [Where can … go?]   │
│ [Can lamp … be …?]                   │
├──────────────────────────────────────┤
│ 🔑 yours: 🟥 7                        │
└──────────────────────────────────────┘
```

### Room · friends · 🧭 Floor Tiles (the MAP phone)

```
┌──────────────────────────────────────┐
│ 🔦 Half-Lit Room  Lock 3/5  ❓ 🏳 ✕ │
├──────────────────────────────────────┤
│ ✅ ✅ ▣ 🔒 🚪   ⏱ 5:47 ▓▓▓▓░░░░  💡1 │
├──────────────────────────────────────┤
│ 🧑You 👀   🦊Nan ✅   🐱Bo 📡away    │
│ [👀] [✅] [❓]      [⤵ Take Bo's clues]│
├──────────────────────────────────────┤
│ 🧭 FLOOR TILES · where does it end?  │
│ YOUR CLUES: the map (Nan has moves   │
│ 1–5, Bo has moves 6–9)               │
│     A    B    C    D    E            │
│ 1 │ ★  │    ┃ ◐  │    │ ✦  │         │
│ 2 │    │ ⬟  ┃    │    │    │         │
│ 3 │ ✚  ━━━━ │    │ ◈  │    │         │
│ 4 │    │    │ ☾  ┃    │ ⬢  │         │
│ 5 │ ⬡  │    │    │    │ ✿  │         │
│ ━ ┃ = wall · bump = stay              │
├──────────────────────────────────────┤
│ It ends on:                          │
│ [◐][⬟][✚][◈][☾][⬢][⬡][✿][✦]         │
├──────────────────────────────────────┤
│ 🔑 yours: 🟨 2                        │
└──────────────────────────────────────┘
```

### Friends waiting room (host)

```
┌──────────────────────────────────────┐
│ 🔦 Half-Lit Room · Friends   ❓ 🔊 ✕ │
├──────────────────────────────────────┤
│ Room code   4 8 1 7     [📤 Invite]  │
│ 👥 2–4 · 🥄🥄 · ⏱ 12:00               │
├──────────────────────────────────────┤
│ 🧑 You (host)                         │
│ 🦊 Nan                           ✕   │
│ 🐱 Bo · guest                    ✕   │
│ ·  (one more seat)                   │
├──────────────────────────────────────┤
│ Each phone gets different clues —    │
│ call your friends or talk in LINE.   │
│ [         ▸ Start (3 players)     ]  │
│ [ ✕ Close room ]                      │
└──────────────────────────────────────┘
```

### End · escaped

```
┌──────────────────────────────────────┐
│ 🔦 Half-Lit Room            ❓ 🔊 ✕ │
├──────────────────────────────────────┤
│        🚪✨  ESCAPED in 7:41          │
│         🥄🥄 · You + 🤖 Pip            │
│ 🎨 Lamp Row      1:52   ✗1           │
│ 💡 Switch Board  1:20                │
│ 🧭 Floor Tiles   2:05   💡1          │
│ 🔢 Torn Strip    0:48                │
│ 🚪 The Door      0:36                │
│ penalties  −0:30 ✗ · −1:00 💡        │
├──────────────────────────────────────┤
│ 🏆 All-time Top 5 · fastest 🥄🥄      │
│ 1 Nan        6:41                    │
│ 2 Mint       7:05                    │
│ 3 You        7:41  ← new             │
│ 4 Tul        8:10                    │
│ 5 Ploy       9:02                    │
├──────────────────────────────────────┤
│ [⬅ Players]        [↻ Play again]    │
└──────────────────────────────────────┘
```

Lights out: the same frame with `🌑 LIGHTS OUT · 3 of 5 locks`, the lock in progress with its answer (`The row was 🟡Y 🟢G 🔵B 🟣P 🔴R`), and the Top 5.

## Stage 1 results (2026-12-03)

`node scripts/escape-gen-check.cjs` (no browser; `ESC_GAMES=n` for a shorter run): 2 000 rooms for each level × players 1–4 = **24 000 rooms, 112 000 locks, ~37 s** on the HP laptop (slowest room 25 ms ≈ 6 ms a lock). Every lock: rule 4 a–d by the solver **and** by an independent brute force where the space is small (Lamp rows, Balance values, Switch sets, Door orders; Floor by its own walk); every seat holds something and alone leaves ≥ 3 (T1 T2) / ≥ 4 (T5) / ≥ 6 symbol tiles (T3's whole MAP) / ≥ 2 answers; with 3–4 players the team without any one seat has ≥ 2; every needed clue is needed; hint 2 shows a true piece; the template rules (bumps and the walk through walls, twins, near-misses, one lonely tile, token seats, the plate on a phone with the fewest tokens, 🥄🥄🥄 plates with a digit statement); in solo every Pip chip answer (601 113) is true for the secret and "I can't see that" only off Pip's share; all 10 000 🥄🥄🥄 solo locks are solved from your share + Pip's chips only (Pip gets `pipView`: its share, no answer); 1 200 rooms re-made identically from the same seed; rule 2 (`last`) moves the first lock; no template ever ran out of its 50 re-draws.

| Template | Locks checked | Re-draws avg / max | Clues avg | Answers possible |
|---|---|---|---|---|
| T1 🎨 Lamp Row | 13 591 | 1.74 / 25 | 5.5 cards (🥄 3–4 · 🥄🥄 5–6 · 🥄🥄🥄 6–7) | 24 / 120 / 240 |
| T2 ⚖ Balance Shelf | 13 694 | 1.33 / 12 | 3.4 shelves | 72 / 504 / 3 024 |
| T3 🧭 Floor Tiles | 13 651 | 1.61 / 24 | 2–4 parts, avg 2.9 bumps | 20 (the pad) |
| T4 🔣 Glyph Key | 13 700 | 1.07 / 5 | 4 code glyphs + 6 / 9 / 12 key glyphs | 10 000 |
| T5 💡 Switch Board | 13 636 | 1.00 / 1 | 5 / 5 / 6 wiring cards | 32 / 32 / 64 |
| T6 🔢 Torn Strip | 6 270 (1–2 players) | 2.03 / 18 | 4 numbers | 1 000 |
| T7 🧩 Lonely Tile | 13 458 | 1.00 / 1 | 9 / 13 / 17 tiles, avg 3.8 near-misses | 27 / 48 / 80 |
| T8 🚪 The Door | 24 000 | 1.10 / 7 | 3–4 🔑 + 1 (🥄) or 2–6 plate statements | 1 000 / 10 000 |

Torn Strip rules drawn (1–2 players, 1 500 rooms a level): 🥄 `+k` 877 · `×2` 420 · 🥄🥄 growing step 659 · take turns 713 · two before added 334 · 🥄🥄🥄 `×2 then +1` 720 · `+1 then ×2` 428 · `n² ± k` 220 · digit sum 317.

**What changed from the approved draft** (each the smallest change that let the template pass rule 4; marked **(stage 1)** above):
1. 🔢 **Torn Strip**: 4 numbers, 2 a phone (1–2 / 3–4), the answer is number 5; 2-phone lock only (3–4 players draw from the other 6 templates). The drafted 7-number odd / even strip failed rule 4b on 99.8 % of the library.
2. 🧭 **Floor Tiles**: the answer pad has 20 symbols (8 answers < 20, rule 4d).
3. 💡 **Switch Board**: 🥄 is 5 × 5 (32 answers) instead of 4 × 4 (16 < 20, rule 4d).
4. 🔣 **Glyph Key**: a twin is exactly a mirrored stroke or the dot on the other side (any one-part difference made the 9- and 12-glyph keys impossible).
5. ⚖ **Balance Shelf**: with 3–4 players at least as many symbols and shelves as players (tipped shelves at every level); 🥄🥄🥄 solo: Pip's shelves are one-against-one tipped shelves. 🎨 **Lamp Row** 🥄🥄🥄 solo: Pip's cards are `Lamp n is not X` / `X is at an end` (so Pip's chips can tell them).
6. 🧩 **Lonely Tile** solo: the lonely tile is on your side. 🚪 **Door** solo with 2 + 2 tokens: the plate is yours.

## Stage 2 results (2026-12-04, intern V101.455 / admin V102.731)

🤖 Solo with Pip is playable: `public/escape.js` (`window.escapeOpen`, never `window.escape`) on the kit, `escape-gen.js` + `escape.js` loaded by index.html after house.js; the 13th tile (phone row, PC 🎮 section, 🎮 menu) with 🔒 LV.9; ❓ one-page tour with 5 voiced lines (`public/escape-voice/t1…t5.mp3`, Kore, −16 LUFS); 🎵 `public/assets/sounds/escape-bgm.mp3` = **sample A** (then provisional; owner pick A (2026-12-04)); `game_plays` (`escape`, `solo-l<lv>`); 🏆 boards `escape1/2/3` in both `game-top-rank.js` copies (lower is better, m:ss); admin 🎮 🔦 chip (unit "lock", best = fastest escape); `firestore.rules` accepts `escape`; christmas.js QUIET / GAMES know `escModal`.

**Changes while building (flagged for the owner)**:
1. The lobby has **no `🤖 Solo │ 🌐 Friends` switch yet** (it comes with stage 3; `spec.net` returns `window.EscOnline` when that file exists).
2. The end row's back button is **⬅ Players** (the kit's lobby back), not ⬅ Games.
3. 💡 is grey when **less than 1:00** is left; at exactly 1:00 a hint is still allowed (it then ends the game at 0:00 → lights out).
4. 💡 Switch Board: after a **wrong ▸ Try** the lamps show the pattern your switches made (so you can see what went wrong); they still never change while you flip.
5. 🧭 Floor Tiles at 🥄🥄: Pip's chip is **`Next move`** (one walking step a tap, like `Read me a card` for the other templates).
6. The kit got small optional parts (see `game-kit.md`); the 🧪 demo and the other kit games are unchanged.

## Stage 3 results (2026-12-04, intern V101.456)

🌐 Friends rooms are playable: the lobby switch `🤖 Solo │ 🌐 Friends` (kit `spec.modes`); the 🌐 tab has the level, my rooms (a room in play can be opened again), ＋ New room (at the 🥄 picked), Join by code; the waiting room shows the 4-digit code, 📤 Invite (`?esc=<code>`, LINE share card / clipboard), the people (`(host)`, `· guest`, the host's red ✕ — the shared `kick`, unchanged), `▸ Start (n players)` / `needs 2`, ✕ Close room; in the room the same 8 panels as solo with **my share only**, the server clock, 💡 / ✗ / the 3 s rest for the team, the faces row with 👀 ✅ ❓ pings (4 s on every phone), `📡 Nan is away · ⤵ Take Nan's clues`, 🏳 in the header; the end screen (ESCAPED / LIGHTS OUT / everyone left, the locks, the answer of the lock in progress only on lights out, 🏆 Top 5 of the level, ⬅ Rooms). Referee `functions/room-escape.js` (`roomAct`, game `escape`), the room made by `functions/escape-gen.js` (a copy of `public/escape-gen.js`; `room-escape-check` fails when they differ). `firestore.rules` unchanged (rooms / secret / hand already cover it; `game_plays` already takes `escape`); `game-top-rank.js` unchanged (`live<n>-l<lv>` already falls on `escape<lv>`). `game-lock.js`: `ROOM.esc = 4` (the 👥 badge).

`scripts/room-escape-check.cjs`: 300 rooms at n = 2, 3, 4 and every level, every lock (≈ 1 400): the room doc never holds a clue text, an answer text or an answer field; every hand = exactly the clues of its seat(s) on the active lock + its 🔑; plus create / join (5th refused) / start / no late join / rejoin, wrong / rest / moved / right, hints, pings, take, resign, deadline, escaped time, Top 5 rows, `room-kick-lib`. `scripts/escape-online-qa.cjs`: 4 phones on the real page (two registered, two guests, one removed by the host).

**Changes from the rules (flagged for the owner)**:
1. **Each phone sets its own answer input** (lamps, wheels, switches, pads, keypad): taps are not mirrored to the other phones live. What is shared: the lock, the hints given and what they fix (a lamp, a value, a switch, a colour), the ✗ count, the 3 s rest, the last ▸ Try lamps of 💡 Switch Board. Rule 20 listed "the lamps / switches / pads to set" among the shared parts; mirroring every tap would mean a server write per tap.
2. **Join after the start**: a stranger with the code gets `No open room with that code` (as every room game today), not `Already started`; a player of that room who types the code gets the room back.
3. **⤵ Take** copies every seat the quiet player holds (also seats they took over); **🏳 Leave** gives the leaver's seats to the player holding the fewest seats, a tie goes to the host, then to the first in the room order.
4. **Top 5 rows are written by each player's phone** (as every game): at the end every registered player still in the room (`result.team`) logs `escape · live<n>-l<lv> · w · the team time`; a phone that was not on the room when the door opened logs it the next time 🌐 Friends loads the rooms. A player who 🏳 left logs `l` (the full limit). Guests log nothing.
5. `rooms/{id}/secret/puzzle` holds only `{ seed, lv, n }`: the referee makes the room again from the seed on every call (escape-gen is seeded and fast, ≤ 25 ms), instead of storing every lock (a Firestore doc cannot hold arrays inside arrays).
6. The kit's ✕ in a room = back to the rooms (the room goes on; come back from the list); 🏳 is the only way to leave the game.
7. `escMode` (rule 27) is not kept: the popup opens on 🤖 Solo like every kit game; 🌐 Friends is one tap (an invite link opens it).

## Scripts that test it

- **Stage 1** `scripts/escape-gen-check.cjs` (no browser, built; results below): for each template × level × `n` ∈ {2, 3, 4} × 2 000 seeds: rule 4 a–d by brute force (Lamp rows, Balance 9^k, Switch 2^K, Torn Strip over the whole library with all parameters, Door 24 orders; Floor / Glyph / Lonely by construction + their own checks: bumps change the end, twins differ in one part, one lonely tile and near-misses); re-draws ≤ 50 and < 50 ms a lock; same seed → same room; the right answer opens, every other answer tried on small spaces fails; hint 2 reveals a true piece; tokens + plate unique; the **chip-solver** at 🥄🥄🥄 reaches the answer using Pip's chips only; **every Pip answer is true** and "can't see" only for things outside Pip's share. Results (pass counts, average re-draws, answer-space sizes) in "Stage 1 results" below.
- **Stage 2** `scripts/escape-qa.cjs` (kit harness, 390 × 844 + 320 × 568): tile + 🔒 LV.9 sheet; `H.tour` (silent until 🔈 Listen, 5 files), `H.shell`, `H.music`; lobby chips kept; a seeded solo game through all 5 locks with the chips; a wrong answer → −0:30 and a 3 s rest; 💡 → −1:00, 3 a game, 2 a lock, grey under 1:00; ❓ stops the clock; time out → lights out with the right reveal; Switch Board lamps do not change before ▸ Try; `game_plays` row shape (`escape`, `solo-l2`, res codes, score = clock used); `H.endRow`; the end board asks for `escape2`; every template's panel fits 320 px with no sideways scroll (`H.fit`).
- **Stage 3** `scripts/room-escape-check.cjs` (referee on an in-memory Firestore): create / join / 4 max / start ≥ 2 / no join after start / rejoin; **every doc a player may read (the room + their own hand) holds no clue text of another seat and no answer** before the end (asserted for every lock of 300 rooms at n = 2, 3, 4); try right / wrong / during the rest / two at once; hint dedupe; deadline → lights out on any action and on `claim`; `take` refused before 45 s, copies after; `resign` copies shares, last one ends; `room-kick-lib.cjs` at the end (guests, host ✕ only in waiting); the functions / public rules files match. `scripts/escape-online-qa.cjs`: three phones on the real page: each sees a different share, pings appear on the others, a guest joins and is removed, a full room escapes, the guest writes no `game_plays`.
- Lists of games updated: `game-lock-qa`, `game-names-qa`, `games-row-qa` (13 tiles), `games-section-qa`, `settings-in-info-qa`, `cereal-header-qa`. `game-kit-qa` unchanged. Rules emulator: `game_plays` accepts `escape` (firestore-emulator skill).

## Effort

| Stage | What | Estimate |
|---|---|---|
| 1 | 8 generators + solver + dealing for n = 2–4 + Pip's answer engine + the check (2 000 seeds a cell) | **M+ · 4–5 days** (the solver and "every share is needed" are the slow part) |
| 2 | solo on the kit: 8 panels, Pip's chips, lock strip, clock + penalties, tour voice, music samples, tile / lock / admin / boards, `escape-qa` | **M+ · 5–6 days** |
| 3 | `room-escape.js`, `escape-online.js`, pings, beat / take / resign, the leak check, 3-phone QA | **M · 4–5 days** |
| | total | **about 3 weeks**, plus the owner's playtests between stages |

## What usually lies

- **"Exactly one answer" on the union is not enough.** A lock where one phone can solve alone (or by trying) kills the co-op. Rule 4b is checked per share for every `n`; Switch Board's lamps must not light before ▸ Try.
- **Leaks through the room doc.** The easy shortcut is to put all shares in `rooms/{id}.g` and hide them in the UI. The check reads every doc as each player and searches for other seats' clue strings and every answer — including error messages (`Wrong, it was …` must never be sent).
- **Two phones, one penalty.** Two players tapping 💡 or the same wrong answer together must not cost twice: `hint` dedupes by `(lock, k)`, `try` rests 3 s team-wide.
- **The room clock on phones.** Phone clocks differ; count down to `deadline` using the server time from the last call, and let only the server decide lights out.
- **Solo clock vs ❓.** The kit stops the clock while ❓ is open; a penalty must restart it from `K.left()`, not from the limit. Friends rooms never pause.
- **Pip "lying" by accident.** "My cards don't say" for a thing Pip's share does say is a lie in effect; the check asserts every Pip answer against the secret and its share.
- **🥄🥄🥄 Pip too quiet to solve.** If the chips cannot reach the answer, Hard is unwinnable; the chip-solver in stage 1 must pass every seed.
- **Colour-only clues.** Players say colours aloud and some cannot tell 🟢 from 🔴: every colour carries its letter (R Y G B P), on lamps, tokens and tiles.
- **`window.escape` is a built-in browser function.** The open function is `escapeOpen`; never assign `window.escape`.
- **Screenshots in LINE.** Players can send each other screenshots; we cannot stop it and do not try — it is still sharing, just slower than talking. The Floor and Glyph locks stay fun with it.
- **Solo times on the board come from the phone**, as in every bot game; the room times come from the server.
- **Re-draw loops.** A template + level that rarely passes rule 4 can stall a phone; the check records the worst seed's re-draw count.
- Fake `Audio` in tests: voice and music are not heard; listen once by ear.
- The grid gets a 13th tile: `games-row-qa` counts tiles.

## Open questions for the owner (answered 2026-12-03: all as drafted, see the status line)

1. **Name**: 🔦 Half-Lit Room (ห้องครึ่งแสง) — OK, or another name?
2. **Clock**: 🥄 10:00 · 🥄🥄 12:00 · 🥄🥄🥄 14:00, or one 12:00 for every level?
3. **Hints and penalties**: 3 💡 at −1:00 (max 2 a lock) and −0:30 a wrong answer — OK?
4. **🏆 Top 5**: one board per level with solo and friends together (a friends team = one row per registered player), or separate solo / friends boards?
5. **LV.9** (invites still let lower-LV friends in) — OK?
