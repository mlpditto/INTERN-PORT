# 🪞 Memory Fracture · practice (V101.400)

Owner 2026-11-28. Game 5 in `docs/MEMORY-SPOT-PLAN.md` (OneDrive copy, untracked). It borrows a game-show idea (remember a picture, then spot the differences) but uses our own name and look.

Owner picks:
- pharmacy scenes first
- real drug names
- 💎 bets from the first build
- 60 s look / 90 s find / 3 rounds
- layout C, the steps rail (`mockup-memory-fracture/screens.png`)

Entry points: the 7th tile in the games row (🪞 Memory), and 🪞 in the PC 🎮 menu.

Files:
- `public/spot-scene.js` (`window.SpotScene`, and node `require`): the shelf and its changes, pure.
  - A seed plus a level always gives the same shelf. The future room referee can therefore make the same shelf on the server.
  - It also holds the scoring and draws the SVG.
- `public/spot.js` (`window.SP`, `window.spotOpen`): the screens, the clock, the CSS, the tour and the sound cues.
  - The cues are made in the phone, with no audio files.
- Voice: `public/spot-voice/t1…t5.mp3` — Google Cloud Text-to-Speech, Gemini TTS `gemini-2.5-flash-tts`, voice **Kore** (the Thai voice of `clip-captions.js`), 40 kbps mono, 7–16 s each. Owner 2026-11-28: all five re-recorded in one voice when Paxa ran out of credits after t1–t3 (the other games' tours are Paxa foithong). What the voice says is the Thai line with signs and emoji written out (×1.5 → คูณหนึ่งจุดห้า, 💎 → เพชร).

## How it plays

- **Levels** (kept as `spotLevel`):

  | Level | Grid | Items | Changes | Kinds of change |
  |---|---|---|---|---|
  | 🥄 | 3 × 4 | 10 | 4 | 🎨 ➖ ➕ 🔀 📦 |
  | 🥄🥄 | 3 × 5 | 13 | 6 | + 💊 strength, 🔤 look-alike name |
  | 🥄🥄🥄 | 4 × 5 | 18 | 8 | 💊 and 🔤 come up twice as often |

- **The shelf:** each slot is empty or holds a bottle or a box. A slot shows its colour, the name and strength on the label, and ×1 or ×2 (a second one peeks out behind).
  - Every shelf has 1–3 look-alike pairs side by side, written in Tall Man letters, e.g. hydrALAZINE / hydrOXYzine.
- **The changes** (each slot changes at most once):
  - 🎨 cap or box colour
  - ➖ gone
  - ➕ added
  - 🔀 two slots swap places (tapping either one finds it)
  - 📦 ×1 ↔ ×2
  - 💊 strength (only to a strength the drug really comes in)
  - 🔤 the label turns into its look-alike, at a strength both drugs come in
- **A round:** it walks the rail 👀 → 🎲 → 🔍 → 📊, and the step you are in shows its seconds.
  - 👀 **Look**, 60 s. ▸ Ready goes on early.
  - 🎲 **Bet**, 10 s. The shelf is gone (blurred, 🫥). ×1 is free, ×1.5 costs 💎1, ×2 costs 💎2; a bet you cannot pay is greyed. One tap goes on; no tap means ×1.
  - 🔍 **Find**, 90 s. Tap the slots that changed; tap a ringed slot again to undo it. You get as many taps as there are changes, plus 2 (the amber dots). Press ✓ Done or wait for the clock.
  - 📊 **Reveal:** green = found, dashed = missed, ✗ = wrong. Every change is named, e.g. "💊 Warfarin 3 → 5 mg".
- **Points and 💎:**
  - Each round scores (found − wrong) × the bet, and never goes below 0.
  - You start with 💎 3.
  - With ×2, more than 2 wrong taps costs 💎1 more.
  - Finding every change with no wrong tap gives 💎1 back.
- **End:** after 3 rounds the screen shows ⭐ points against 🎯 (the number of changes), plus one line per round. 🏆 shows when ⭐ ≥ 🎯.
- **Tour:** the rules only, on ONE page like 🔢 and 🪨 (5 lines, English first, the Thai line the voice reads under each; no Next / dots); the voice reads t1…t5 one after another and frames the line it is on; ▸ Start stays in sight on a short phone. It shows on the first open (`spotTourSeen`); 🔊/🔇 is kept as `spotVoice`, and the sound cues as `spotSound`.
- **Fit:** the popup may use the whole phone height (`100dvh − 16px`, other popups stop at 80dvh) and the shelf shrinks to what is left, so 👀 🎲 🔍 never scroll — checked at 360 × 640 on 🥄🥄🥄.
- **Lobby:** one English line (`👀 remember → 🔍 spot the changes · 3 rounds`, Thai + Korean in its `title`), the 3 levels, ▸ Start.
- **`game_plays`:** game `spot`, mode `l1` | `l2` | `l3`. `score` = the points, `res` = found/changes for each round, `win` = `w` when ⭐ ≥ 🎯.
  - No 🏆 board yet; that is PR 3 in the plan.
  - Rules: `game_plays.game` now allows `spot`. Deploy with `firebase deploy --only firestore:rules`.

⚠️ The look-alike pairs and the strengths are real drug data. A pharmacist should check `DRUGS` in `spot-scene.js` before the game is promoted.

**Fact check (V101.482, owner 2026-12-07):** CC-Seek checked all 26 drugs with two models from two companies against ISMP, EMC, DailyMed and Thai FDA (full table with sources: [spot-shelf-drug-check.md](spot-shelf-drug-check.md)). LASA pairs and Tall Man letters 7/7 match ISMP. Owner picks: Thai strengths (glipiZIDE 5, prednisoLONE 5, metroNIDAZOLE 200/400), directions as the labels (glyBURIDE `cc` with breakfast, Atorvastatin any time, ALPRAZolam 3 a day), rOPINIRole counts as sleepy, glipiZIDE ↔ glyBURIDE is not "another drug class" (both sulfonylureas). glyBURIDE moved to `hs` / `am` (away from food) is ⚠️. metFORMIN ↔ metroNIDAZOLE now share no strength, so that pair still sits on the shelf together but its 🔤 change does not come up. Check: `scripts/spot-shelf-facts-check.cjs`. A pharmacist's final look is still open.

## 🌐 Friends — rooms (referee + screens, V101.401)

Owner 2026-11-28: "เล่นกับเพื่อนพร้อมเดิมพัน" (plan PR 2). Picks: the room layout of `mock-spot-room/`; 2 players = winner 💎+2 · loser 0; no "found all" bonus in a room; after 📊 the host goes on or the room does in 30 s.

- `functions/room-spot.js`, reached through `roomAct` with `game: 'spot'` (`functions/room-act.js`). Live rooms, 2–7 friends, no 🤖, 4-digit code, the host picks the 🥄 level and starts.
- `functions/spot-scene.js` is a copy of `public/spot-scene.js`; `room-spot-check` fails when the two differ.
- The referee makes the shelf. `rooms/{id}/secret/scene` (no client reads it) keeps the seed, the changed shelf, the list of changes, every bet and every answer. The room shows only what the step allows:
  - 👀 look 60 s: the original shelf. ✓ Ready from everyone moves on early.
  - 🎲 bet 10 s: who has bet, never the bet. A bet you cannot pay is refused; a missing bet is ×1.
  - 🔍 find 90 s: the changed shelf only (the original is taken out), who has answered. A missing answer is no taps.
  - 📊 show 30 s: the changes, everyone's bet, answer, points and 💎. The host's ▸ goes on at once.
- My own bet and answer: `rooms/{id}/hand/{login}`.
- 💎: everyone starts with 3. Points = (found − wrong, never below 0) × the bet. ×1.5 costs 💎1, ×2 costs 💎2 and 💎1 more past 2 wrong taps. Rank of the round (ties share a rank, 0 points earns nothing): rank 1 💎+2; with 3+ players rank 2 💎+1 and the lowest (rank 3 or lower) 💎−1. 💎 never goes below 0.
- 3 rounds, a new shelf each. Final rank: most 💎, then most points. 🏳 leaving takes the seat out; one player left ends the game.
- Each step has a clock; after it any player's `claim` moves the room on.
- No rules change: `rooms`, `rooms/*/secret`, `rooms/*/hand` are the rules the other rooms use. **Deploy:** `firebase deploy --only functions:roomAct`.
- **Screens:** `public/spot-online.js` (`window.SPOnline`), drawn inside the popup. Lobby: 🤖 Practice │ 🌐 Friends; with friends the 🥄 row is short (the level is the host's pick for a new room), ＋ New room · ⚡ live, join by code, my rooms. Room: the code, the seats, 📤 Invite (`?spot=<code>`, LINE share → share sheet → clipboard), ▸ Start for the host.
- In a game every phone walks the rail 👀 → 🎲 → 🔍 → 📊 on the room's clock, with one row of faces under it: a green ring + ✓ = Ready / has sent, 💎 under each name, 🏳 greyed when someone left. My bet shows only to me ("🔒 ×2 is in"); after ✓ Done "🔒 Sent · waiting for n". 📊: my marks on the shelf, the round's ranking (✅ ❌ × bet = points, 💎 ±), every change named; ▸ Round n only for the host, the others read "⏳ Round n comes next". The end: 🏆 and the final ranking (⭐ points, 💎).
- When the 🔍 time ends my taps are sent by themselves; a waiting phone calls `claim` 1.5 s (+0.7 s a seat) after any step's time.
- The shelf is smaller in a room (`100dvh − 296px`): the faces row and 🏳 take about 100 px. 360 × 640 with 🥄🥄🥄 fits without scrolling.
- `game_plays`: game `spot`, mode `live`, win `w` for the first of the final rank.
- ⚠️ A phone holds the original and later the changed shelf, so a script could compare them: this is a game among friends (plan §6), not a contest.

## QA

- `scripts/spot-qa.cjs` checks:
  - the changes are real (3 levels × 300 seeds); 🔤 only turns into its partner; scoring and 💎
  - the 7th tile; the one-page tour: 5 lines, no paging, no scrolling at 390 × 844, t1…t5 (the files exist) read line after line with the line framed, rules only, 🔇 kept, ▸ Start in sight at 320 × 568; the English lobby line; the level is kept; 360 × 640 🥄🥄🥄: the timed steps fit without scrolling
  - the clock walks the rail by itself; unpaid bets are grey; taps toggle and stop at the cap; the reveal marks and names every change
  - `game_plays` spot `l2`; 320 px fits
- `scripts/games-row-qa.cjs`, `rock13-qa.cjs`, `secret-qa.cjs`: the row has 7 tiles.
- `scripts/spot-online-qa.cjs`: three phones on the real page through the real referee — the rail and the 🥄 row, room code, 📤 `?spot=`, join by code and by deep link, host starts; 👀 the same shelf, ✓ faces, all Ready moves on; 🎲 my bet only on my phone; 🔍 taps toggle / cap, 🔒 Sent; 📊 the same ranking everywhere, my marks, host ▸; the clock alone moves the room on and late taps go by themselves; 3 rounds → the same winner, logged `live`; 🏳; 360 × 640 🥄🥄🥄 fits; 320 px. `SPOT_SHOTS=<dir>` saves proof pictures.
- `scripts/room-spot-check.cjs` (node, in-memory Firestore): the scene copy matches; the rank 💎 table; create / join / start; what the room shows in each step and what stays secret; bets and answers validated and hidden; the scoring and 💎; host ▸ and the 30 s; the clocks and `claim`; 3 rounds to the final rank; 🏳; cancel.

## 🖼 Art category (V101.407)

Owner 2026-11-30: "อยากเพิ่มหมวดภาพที่มีชื่อเสียงด้วยที่หมดลิขสิทธิ์ไปแล้ว". Three formats were drawn in the real popup (`mock-art/` in the agent workspace); the owner liked all three and picked **one a round, by difficulty: A wall → C jars → B one painting**.

- Lobby (practice only): a second rail `💊 Shelf │ 🖼 Art`, kept as `spotCat`. The shelf is the default and plays as before. Rooms stay on the shelf for now (the referee makes shelves only).
- `public/spot-art.js` (`window.SpotArt`, node `require`): pure and seeded like `spot-scene.js`, the same scene shape, so `SpotScene.score` judges it and the rail, the bets and the clocks are untouched.

  | Round | Scene | 🥄 / 🥄🥄 / 🥄🥄🥄 | What can change |
  |---|---|---|---|
  | 1 🖼 | a gallery wall: paintings in frames, artist + date under each | 3×3 · 8 works · 4 changes / 4×3 · 11 · 6 / 4×4 · 14 · 8 | 🥄 🔀 two swap · ↔ mirrored · 🖼 frame gold ↔ dark · 🎨 colours shifted · ⚫ black & white; 🥄🥄 + 🏷 the date · 🔍 zoomed in · 🔄 another work by the same painter; 🥄🥄🥄 🔀 · ↔ ×2 · 🖼 · 🏷 ×2 · 🔍 · 🌗 darker · 🔄 · ⚫ (no 🎨) |
  | 2 🏺 | pharmacy jars (albarelli) on the shelf, the date on a tag | the same grids | 🥄 🔀 · 🔄 a different jar · 🎨 · ⚫; 🥄🥄 + 🏷 the date · 🔍; 🥄🥄🥄 + 🏷 ×2 · 🌗 |
  | 3 🧩 | one painting cut into tiles | 3×4 · 4 / 4×5 · 6 / 5×6 · 8 | 🎨 a tile in negative · 🔃 upside down · 🔀 two tiles swap · ↔ mirrored (from 🥄🥄) |

- Fair changes: a wall only mirrors works marked as clearly not symmetric; twin jars never swap with each other; a re-dated label keeps its wording and moves 10–60 years; in the tile round a mirror or a half-turn only lands on tiles where it shows and swapped tiles differ in colour (the `TILE` facts in `spot-art.js` were measured once from the pictures).
- **V101.417 (owner 2026-12-01): nothing disappears or appears.** ➖ gone and ➕ added are out of the wall and the jars; the item stays and LOOKS different. Drawn in the one SVG: 🎨 `feColorMatrix hueRotate 150°`, ⚫ `saturate 0`, 🌗 `feComponentTransfer` slope 0.6 (filters `spa-hue / spa-gray / spa-dark` in its `<defs>`, like the tiles' `spa-neg`), 🔍 a 1.6× smaller `viewBox` window of the same picture in the same frame (the nested `<svg>` clips it; portraits are cropped a little above the middle, `FOCUS`). Plain SVG 1.1 filters: Chrome / Android WebView (LINE) and iOS Safari draw them. Pictures where a look would hardly show are skipped: `PALE` (jar14, jar16: almost no colour → no 🎨 / ⚫), `DIM` (Rembrandt, David: already dark → no 🌗) — measured once from the files.
- **🔄 another work by the same painter** (wall only): only when the painter has a work that is on neither picture (today only Van Gogh: Self-Portrait, Wheat Field, Irises, Cypresses); otherwise another change is drawn. The label shows the new work's **own** real date (the artist is the same anyway): the wall never shows a false label, and a careful player gets a second clue when the dates differ (Wheat Field and Cypresses are both 1889, so there the picture alone tells). The reveal says `🔄 another painting by Van Gogh: <was> → <now>`.
- The pictures of a round load first (4 s at most), then the 60 s start.
- `game_plays`: game `spot`, mode `art-l<level>`.
- Not done: the voiced ❓ tour still speaks of the shelf (the rules are the same); art in rooms.

### The pictures

`public/spot-art/*.jpg` — 32 small copies (≤ 520 px wide for paintings, 300 px tall for jars, about 0.9 MB in all) of images from **The Metropolitan Museum of Art's Open Access** collection. Every object below is marked public domain in the museum's API (`isPublicDomain: true`, checked 2026-11-30); the museum releases those images under CC0. The link is the object's page.

| File | Title | Artist / culture | Date (museum) | Object |
|---|---|---|---|---|
| `vermeer.jpg` | Young Woman with a Water Pitcher | Johannes Vermeer | ca. 1662 | [437881](https://www.metmuseum.org/art/collection/search/437881) |
| `wave.jpg` | Under the Wave off Kanagawa | Katsushika Hokusai | ca. 1830–32 | [45434](https://www.metmuseum.org/art/collection/search/45434) |
| `vangogh.jpg` | Self-Portrait with a Straw Hat | Vincent van Gogh | 1887 | [436532](https://www.metmuseum.org/art/collection/search/436532) |
| `harvest.jpg` | The Harvesters | Pieter Bruegel the Elder | 1565 | [435809](https://www.metmuseum.org/art/collection/search/435809) |
| `degas.jpg` | The Dance Class | Edgar Degas | 1874 | [438817](https://www.metmuseum.org/art/collection/search/438817) |
| `rembrandt.jpg` | Self-Portrait | Rembrandt | 1660 | [437397](https://www.metmuseum.org/art/collection/search/437397) |
| `wheat.jpg` | Wheat Field with Cypresses | Vincent van Gogh | 1889 | [436535](https://www.metmuseum.org/art/collection/search/436535) |
| `klimt.jpg` | Mäda Primavesi | Gustav Klimt | 1912–13 | [436819](https://www.metmuseum.org/art/collection/search/436819) |
| `socrates.jpg` | The Death of Socrates | Jacques Louis David | 1787 | [436105](https://www.metmuseum.org/art/collection/search/436105) |
| `toledo.jpg` | View of Toledo | El Greco | ca. 1599–1600 | [436575](https://www.metmuseum.org/art/collection/search/436575) |
| `cezanne.jpg` | The Card Players | Paul Cézanne | 1890–92 | [435868](https://www.metmuseum.org/art/collection/search/435868) |
| `irises.jpg` | Irises | Vincent van Gogh | 1890 | [436528](https://www.metmuseum.org/art/collection/search/436528) |
| `delaware.jpg` | Washington Crossing the Delaware | Emanuel Leutze | 1851 | [11417](https://www.metmuseum.org/art/collection/search/11417) |
| `cypress.jpg` | Cypresses | Vincent van Gogh | 1889 | [437980](https://www.metmuseum.org/art/collection/search/437980) |
| `memling.jpg` | The Annunciation | Hans Memling | 1480–89 | [459055](https://www.metmuseum.org/art/collection/search/459055) |
| `seurat.jpg` | Circus Sideshow | Georges Seurat | 1887–88 | [437654](https://www.metmuseum.org/art/collection/search/437654) |
| `jar1.jpg` | Pharmacy jar (albarello) | — | ca. 1500–1510 | [204514](https://www.metmuseum.org/art/collection/search/204514) |
| `jar2.jpg` | Pharmacy jar (albarello) | Giacomo Mancini, "El Frate" | dated 1573 | [188532](https://www.metmuseum.org/art/collection/search/188532) |
| `jar3.jpg` | Pharmacy jar (albarello) | — | ca. 1475–1500 | [199720](https://www.metmuseum.org/art/collection/search/199720) |
| `jar4.jpg` | Pharmacy jar (albarello) | — | ca. 1475–1500 | [199721](https://www.metmuseum.org/art/collection/search/199721) |
| `jar5.jpg` | Pharmacy jar (albarello) | Masséot Abaquesne | ca. 1545 | [194303](https://www.metmuseum.org/art/collection/search/194303) |
| `jar6.jpg` | Pharmacy jar (albarello) | Masséot Abaquesne | probably ca. 1542 | [194293](https://www.metmuseum.org/art/collection/search/194293) |
| `jar7.jpg` | Pharmacy jar (albarello) | — | ca. 1530–60 | [198777](https://www.metmuseum.org/art/collection/search/198777) |
| `jar8.jpg` | Pharmacy jar (albarello) | — | ca. 1530–60 | [198778](https://www.metmuseum.org/art/collection/search/198778) |
| `jar9.jpg` | Storage Jar (Albarello) | — | ca. 1505–10 | [199745](https://www.metmuseum.org/art/collection/search/199745) |
| `jar10.jpg` | Storage jar (albarello) | — | ca. 1500 | [194608](https://www.metmuseum.org/art/collection/search/194608) |
| `jar11.jpg` | Storage jar (albarello) | — | ca. 1480–1500 | [199730](https://www.metmuseum.org/art/collection/search/199730) |
| `jar12.jpg` | Storage or pharmacy jar | — | ca. 1500–1520 | [198939](https://www.metmuseum.org/art/collection/search/198939) |
| `jar13.jpg` | Storage jar (albarello) for mostarda | — | dated 1543 | [198941](https://www.metmuseum.org/art/collection/search/198941) |
| `jar14.jpg` | Pharmacy jar (albarello) | — | 18th–19th century | [187340](https://www.metmuseum.org/art/collection/search/187340) |
| `jar15.jpg` | Pharmacy Jar | Spanish | 1400–1450 | [463086](https://www.metmuseum.org/art/collection/search/463086) |
| `jar16.jpg` | Pharmacy Jar | Italian | 1400s | [468158](https://www.metmuseum.org/art/collection/search/468158) |

QA: `scripts/spot-art-check.cjs` (pure: 9 level tables × 1000 seeds, the fairness rules, no ➖ / ➕, every kind shows up, each look change drawn, 🔄 same painter + not on the wall, drawn slot ⇔ listed, the files) · `scripts/spot-art-qa.cjs` (the real page).


## 🏆 Top 5 (draft for the owner, 2026-12-12)

Owner 2026-12-12 (via HP-Personal Organizer): "เพิ่มกระดาน 🪞 Memory Fracture และ 🌙 Midnight Market แบบนับจำนวนเกมที่ชนะ". Draft rules, waiting for approval:

## How to get to it (user POV)
- Open 🪞 Memory from the games row. Under the title, one 🏆 line like every other game: three faces with 🥇🥈🥉 and their wins, plus "คุณ #n" once you count.
- Tap the line: the board opens (สัปดาห์นี้ │ ตลอดกาล, Top 5). Tap again: it folds.
- The line shows in 🤖 Practice and in 🌐 Friends.

## What counts
- S1 A **win** = the points reach the number of changes (as the end screen says now), at level **🥄🥄🥄 Hard** (mode `l3`, 💊 Shelf or 🖼 Art `art-l3`), or **first place in a 🌐 room** (mode `live`).
- S2 Easy / Medium wins do not count. 💊 Shelf and 🖼 Art share one board.
- S3 More wins = higher. A tie goes to who reached it first. The week starts Monday 00:00 Bangkok (as every board).
- S4 Only plays from the day it ships count up — older plays are in `game_plays` too, so they count from day one (no reset).
- S5 The admin 🏆 อันดับ for 🪞 follows the same rule (it uses the same `game-top-rank.js`), so Easy / Medium wins leave the admin count too.

## Scripts that drive it
- `scripts/game-top-qa.cjs`: S1–S3 in node (board `spot`, both copies the same); the 🏆 line in the 🪞 lobby with a fake `gameTop`.
- `scripts/spot-qa.cjs`: the line is under the title and does not push ▸ Start off a 320 × 568 screen.

## What usually lies
- `gameTop` is a Cloud Function: until `firebase deploy --only functions:gameTop` runs, the 🏆 line stays empty (no error).
- A room game is written only by a phone that has the room open at the end (game-time.md).
