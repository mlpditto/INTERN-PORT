# 🧰 Game kit · shared shell, sound, tour, lobby, timer and end screen for new games (live since V101.453 with 🎲 House Rule; ♟ Blind Grid V101.454)

Plan 2026-12-03: games 11–32 should take about half a day each. The newest games (💰 `sealed.js`, 🃏 `liar.js`, 🌙 `midnight.js`, 🧊 `count.js`) repeat the same ~170 lines: the popup, 🔊 / ❓ / ✕, the 🎵 music of #2562, the one-page ❓ tour with its voice, the lobby picks, the bot seats, the turn clock, the end row, 🏆 Top 5 and `GameLog`. The kit is those parts, taken from those files, in one place.

- `public/game-kit.js` → `window.GameKit`. **In `index.html` since V101.453** (🎲 House Rule, [house-rule.md](house-rule.md)): `<script src="game-kit.js?v=V…" defer>` sits once, right before the kit games' files — ♟ Blind Grid (V101.454, [blind-grid.md](blind-grid.md): `grid-rules.js`, `grid.js`), then 🎲 House Rule (`house-rules.js`, `house.js`).
- `scripts/lib/game-kit-harness.cjs` → opens the real `index.html` for a kit game's test and holds the checks every kit game repeats.
- `scripts/game-kit-qa.cjs` → proves the kit through a small fake game written inside the test (🧪 Kit Demo, not shipped); `scripts/grid-qa.cjs` is the first real game on the harness.
- No existing game is changed or moved onto the kit (see "Could move later").

## How to get to it (user POV)

The user is a developer starting a new game. Nothing in the app changes until a game uses the kit.

1. Write `public/<game>-rules.js` (pure rules + bots, as `sealed-rules.js`).
2. Write `public/<game>.js`: one `GameKit.create({...})` and the game's own screens. The demo game in `scripts/game-kit-qa.cjs` is the smallest whole example (27 lines).
3. `K.open()` from the game's tile opens the popup: first the ❓ tour, then the lobby; ▸ Start calls your `start`; your `view` draws the rounds; `K.endHtml()` draws the end.
4. Write `scripts/<game>-qa.cjs` with the harness: `H.open` → `H.tour` → `H.shell` → `H.music` → your rules → `H.endRow` → `H.fit` → `t.done()`.

```js
var g = null, K = GameKit.create({
    key: 'bg', game: 'blind', name: 'Blind Grid', icon: '🔲', th: 'ตารางมืด', ko: '블라인드 그리드',
    rule: ['line one<br>line two', 'Thai', 'Korean'], tour: [['Thai line', 'English line'], …], voice: 'blind-voice/t', music: 'assets/sounds/blind-bgm.mp3',
    seats: [3, 6], turn: 20, timeout: ['out of time = …', 'หมดเวลา = …', '시간 초과 = …'], bots: [['Baron', '1320211'], …],
    reset: function () { g = null; }, start: function (K, seed) { g = BlindRules.create(K.players(), seed); … },
    view: function (K) { return !g ? '' : … }, log: function (K) { return g && { id, n, done, mode: K.mode(), win, score, res }; }
});
window.blindOpen = function () { K.open(); };
```

## What the kit does (the rules a kit game gets)

- **Popup** `#<key>Modal` (class `modal lang-no-toggle`, `role=dialog`), z-index 10000, max 440 px wide, `calc(100% - 20px)` on phones, scrolls inside; a tap on the dark backdrop closes it. CSS is made once (`#<key>-css`), every rule scoped to `#<key>Modal` and `.<key>-…`; colours from `theme` (default: the 💰 purple).
- **Header** on every screen (`K.top(title, extra)`): the title (hover = English · Thai · Korean), the game's extra buttons, 🔊/🔇 (kept as `<key>Sound`, `'off'` = off), ❓ (the tour, or the game's animated tutorial when `tutorial` returns true), ✕ (closes; in a 🌐 room it is "back to the rooms"). **Leave question (opt-in, V101.540, ♟ first):** a game that gives `leaveAsk(K)` → `{ title, body, no, yes }` gets an in-page question (`#<key>-ask`, role=alertdialog, ▸ `#<key>-askno` stays · ▸ `#<key>-askyes` closes) when ✕ or the backdrop is tapped while `leaveAsk` returns an object; `null` = close at once. While it is open the clock stands still and `K.bot` / `K.later` wait, exactly as under ❓.
- **🎵 Music** (exactly #2562 / V101.442): only while the popup is open; `loop`, volume **0.25**; a duck **counter** — while any voice plays it is **0.08**, back to 0.25 when the last one ends; paused when the page is hidden, back when it shows; started from the tap that opens the game or turns 🔊 on (phones and LINE block sound before a gesture); stopped by ✕ / ⬅ Games; 🔇 stops it and is kept. `K._music()` → `{ on, vol, loop, src }`. No `music` → no music player at all.
- **Cues** made in the phone (no files): `tap seal say seat call win tie lose tick no` (the notes of 💰 / 🃏), more or other notes through `cues`. Silent when 🔇.
- **❓ Tour**: one page, one line a row, English bold first and Thai under it; **silent until 🔈 Listen** (V101.411), then the voice reads `voice` + 1…N `.mp3` line after line, the line read is lit, ⏹ Stop stops; the music ducks under it. ▸ Start or ✕ closes it and keeps `<key>TourSeen`. The first open shows it (or the tutorial first, kept as `<key>AnimSeen` by the game).
- **Lobby** (`K.lobbyHtml()` when `view` returns `''`): header · 🏆 Top 5 line (`GameTop.line(game, true)`) · 🧑‍🎨 face row (`PixelAvatar.lobbyRow()`) · the rule in 2 lines (Thai + Korean hover) · 🤖 Bots │ 🌐 Friends (only with `net`; V101.456 `spec.modes` renames them, 🔦 `🤖 Solo │ 🌐 Friends`) · "Players at the table" `min`–`max` ("you + n 🤖") · Bots 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠 (`levels: false` hides it) · the game's `lobby(K)` HTML · "🏆 won X of Y at this table" (this phone, per `<n>p-l<lv>`) · "⏱ N s a turn · out of time = …" (Thai + Korean hover) · ▸ Start. Seats and level are kept (`<key>Seats`, `<key>Level`).
- **Seats**: `K.players()` = me (`PixelAvatar.name()` or "You") + one bot a seat with the game's names and pixel faces (`bots`, in order). `K.name(s)` = "You" for seat 0. `K.face(s, size)` = my pixel / LINE photo, the bot's pixel, the 🌐 room's face, or the initial. `K.seatName(s)` makes long bot names a little smaller at 5+ seats so 6 seats fit 320 px.
- **Bot moves** `K.bot(fn)` at a random moment in `botMs` (default 600–2600 ms); `K.later(fn, ms)` for any other delay. While ❓ is open they **wait** and run when it closes. `K.stop()` clears all of them and the clock (▸ Start, ⬅, ✕ and the lobby do it for you).
- **Turn clock** `K.clockStart(out, sec)`: `K.clockHtml()` = a bar + "⏱ 0:20"; every second it moves, red at 5 s and below with a `tick` cue; at 0 the cue `no` and `out()` = the game's **auto move** (the lobby note says what it is). It **stands still while ❓ is open**. `K.clockStop()` when I move in time.
- **End** `K.endHtml(title, resultHtml)`: header · the game's result · 🏆 **All time Top 5** (`GameTop.endBoard(game, true)`, empty until the board answers) · **⬅ Games · ↻ Play again on one row**. ⬅ Games closes the popup; `back: 'lobby'` makes it ⬅ Players (back to the lobby, as 💰 🃏 🌙). In a 🌐 room the row is ⬅ Rooms. `K.record(won)` once a bot game ends feeds "won X of Y".
- **Logging**: after every draw of a game in progress (not the tour, not a 🌐 room) the kit calls `GameLog.see(game, log(K))`; `game_plays` gets one doc when `done` turns true (GameLog keeps the seconds per round). `K.mode()` = `<seats>p-l<level>`, the mode every board reads.
- **Words**: English on screen; every hover title is English · Thai · Korean on separate lines (`K.tt(en, th, ko)`); the popup is `lang-no-toggle` like the other games.
- **One language, ไทย or English (opt-in `langs: true`, V101.540, ♟ first; owner on PR #2674).** A game that sets `langs` gets: a picker screen `#<key>-langpick` (**ไทย** `#<key>-lang-th` · **English** `#<key>-lang-en`) before its tutorial / tour / lobby while `<key>Lang` is not kept yet, the app's language marked (`body.lang-th-on` / `uiLangTH = '1'` → `th`, else `en`); a lobby row `#<key>-langrow` to change it; `K.lang()` → `'th' | 'en'`, `K.setLang(v)`, `K.L(en, th)` picks one, and `K.tt(en, th, ko)` gives **only** the chosen language. Every kit word follows it (header ARIA and titles, 🔊 / 🎵 / ❓ / ✕, the tour with one line a rule, Bots / Easy / Medium / Hard, 🤖 Bots │ 🌐 Friends, won X of Y, the clock note, ▸ Start, ⬅ Lobby / ↻ Play again / ⬅ Rooms, "You", the leave question) and the shared 🏆 Top 5 line / end board and 🧑‍🎨 pixel row are asked in that language (`GameTop.line(game, dark, lang)`, `GameTop.endBoard(game, dark, lang)`, `PixelAvatar.lobbyRow(lang)`; without the argument they are exactly as before). With `langs` the `rule` / `timeout` / `leaveAsk` words are `[en, th, …]` and only one shows; the tour's `[th, en, ko]` shows `th` or `en`. `voiceLang: 'th'` = the tour's 🔈 Listen only in Thai mode (the voice is Thai). Games without `langs` do not change at all.
- **The leave question's buttons (V101.540):** `no` (keep playing) is the filled main button and gets the focus; `yes` (leave) is the outline one.

## Kit API

| Part | You give (`GameKit.create`) | You call / get (`K.`) |
|---|---|---|
| Shell | `key game name icon th ko theme css leaveAsk langs voiceLang` | `open() close() closeAsk() render() top(title, extra) shown() esc() tt() lang() setLang(v) L(en, th)` |
| Sound | `music cues` | `cue(k) duck(on) voiceClip(src, then) soundOn() _music()` |
| Tour | `tour voice tutorial` | `help() tour() tourEnd() touring()` |
| Lobby | `rule seats seat levels level lobby net modes` | `lobbyHtml() seatPick() levelPick() topLine() faceRow() online(v) cfg` |
| Seats | `bots` | `players() name(s) seatName(s) face(s, sz) mode() newId()` |
| Timer | `turn timeout botMs` | `clockStart(out, sec) clockStop() clockHtml() bot(fn) later(fn, ms) stop() _clock() _bots()` |
| End | `back` | `endHtml(title, html) endRow() endBoard() record(won)` |
| Game | `start(K, seed) view(K) reset(K) log(K) after(K)` | `start() again() lobby()` |

## How to add game N in 6 steps

1. **Files**: `public/<g>-rules.js` (+ `functions/<g>-rules.js` copy if it gets a room), `public/<g>.js` on the kit, `public/<g>-voice/t1…tN.mp3`, `public/assets/sounds/<g>-bgm.mp3` (the BGM skill), `docs/features/<g>.md`. In `index.html`: `game-kit.js?v=` once (before the first kit game), then `<g>-rules.js?v=` and `<g>.js?v=`, and bump the version.
2. **`public/game-lock.js`**: `NEED.<k>` (the LV), `GAMES.<k>` (emoji + English name), `ORDER` (by LV), `ROOM.<k>` only when its 🌐 room ships; update the LV list in the header comment.
3. **Three tiles in `index.html`**, all with the same `onclick="<g>Open()"`, English text and a `title` of English · Thai · Korean (`&#10;`) + "👥 🤖 3–6": the phone row `#u-games-row` (`id="sch-<k>-btn" class="u-game"`), the PC 🎮 Games section (`id="gs-<k>" class="gs-tile"`), the PC 🎮 menu `#u-games-menu` (`id="u-<k>-chip" class="btn-sm"`). These ids are how game-lock finds the door (🔒 LV, NEW, 🌐 badge).
4. **Admin chip**: `public/game-admin.js` — `GAMES` (`[game, emoji, English, 'Thai · Korean']`), `UNIT`, the unit in the table, and the "best" rule.
5. **Data**: `firestore.rules` — add the game to the `game_plays` `game in [...]` list (and **deploy the rules**); `functions/game-top-rank.js` — `GAMES` and which plays count for the 🏆 board (deploy functions); the 🏆 board's note in `game-top.js` if it needs one.
6. **Tests**: `scripts/<g>-rules-check.cjs` (rules, bot games, level order) and `scripts/<g>-qa.cjs` on the harness; add the new tile to the lists in `game-lock-qa`, `game-names-qa`, `games-row-qa`, `games-section-qa`, `cereal-header-qa`, `settings-in-info-qa`; name the scripts in `docs/features/<g>.md` and in `docs/features/README.md`.

## Scripts that drive it

- `scripts/game-kit-qa.cjs` — the real `index.html` + the kit loaded by path + 🧪 Kit Demo: index.html does not load the kit; a bad key is refused, one kit per key; header (title hover EN · TH · KO, 🔊/🔇 kept, ❓, ✕); first open = the tour, silent until 🔈 Listen, line after line, ⏹ Stop, the voice ducks the music, `kdTourSeen`; music (open starts it, 0.25, loop, duck counter 0.08, 🔇 / 🔊, hidden pauses, one player, ✕ stops); cues made in the phone, none when 🔇; lobby (Top 5 line, face row, rule in 2 lines + hover, players 3–6, 🥄 1–3, both kept, the clock note); the Top 5 hook (`GameTop._set` → the lobby line and the end board with "You #7"); bot names + pixel faces, bots ⏳ → ✅ while I wait; out of time = the game's auto move with ticks and `no`; ❓ during a round: clock still, bot moves held, both go on after; end = result → Top 5 → ⬅ Games · ↻ Play again on one row; one finished `game_plays` (`kitdemo`, `4p-l2`, 3 rounds); ↻ = a new game id; "won X of 1"; lobby, a 6-seat round (no scroll at 360 × 640) and the end fit 320 / 360 px; ⬅ Games closes and stops the music; no page errors.
- `scripts/lib/game-kit-harness.cjs` — not run by `qa.yml` (only `scripts/*-qa.cjs` / `*-check.cjs` are); `game-kit-qa` runs every helper in it.
- `game-top5-end-qa` — 🏆 All-time Top 5: five per board, shown on every ranked game's end screen

## What usually lies

- **"The kit is live."** Since V101.453 it is: `index.html` loads `game-kit.js` once, before `grid.js` and `house.js`, and `game-kit-qa` asserts that order. A test that opens the page with the harness gets the kit twice (once from the page, once by path); `GameKit` guards itself (`if (window.GameKit) return;`), and a kit game's own test can pass `kit: false`.
- **The music src.** The fake Audio keeps the path as given (`assets/sounds/…`); a real `Audio` returns the absolute URL. Compare with `endsWith` on a real page.
- **A clock that runs during ❓.** The kit's clock stands still while the tour is open, but a game that keeps its own `setInterval` does not — use `K.clockStart`.
- **Bot moves during ❓.** `K.bot` / `K.later` hold them; a raw `setTimeout` in the game does not, and a bot can move behind the tour.
- **`view` must return `''` for the lobby.** Anything truthy is drawn instead of the lobby.
- **`round()` must draw.** `K.start` draws after `start`, but a later round started from a button must call `K.render()` itself.
- **`GameLog` only writes when `done` flips with rounds counted.** `n` must grow by one each round, the `id` must stay the same for one game and change for the next (`K.newId()`).
- **⬅ Games vs ⬅ Players.** The kit's default closes the popup (back to the games). 💰 🃏 🌙 go back to their lobby: use `back: 'lobby'` for that.
- **320 px.** Six seats with long bot names are cut unless the seat name goes through `K.seatName`. A game's own CSS must be scoped to `#<key>Modal`.
- **Top 5 empty.** The board only fills for games listed in `functions/game-top-rank.js`; until then `GameTop` shows nothing (by design, not a bug).
- **Hover titles.** Thai + Korean live in `title`, not `data-th-title` (game-names-qa checks the tiles).

## Left out (for now)

- **🌐 Friends rooms.** The kit only has the hooks (`net` → `active lobbyHtml view leave close face`, the 🤖 │ 🌐 switch, ✕ / ⬅ Rooms). The room client (`*-online.js`: list, code, invite, listeners) and the referee (`functions/room-*.js`) stay per game: each referee owns its hidden state and the server changes need their own review and deploy.
- **The animated tutorial** (`sealed-anim.js`, `liar-anim.js`): game-specific scenes. The kit gives the hooks (`tutorial`, `K.duck`, `K.voiceClip`).
- **Rules and bots**: pure per game (`<g>-rules.js`).

## Could move later (not in this PR)

- 💰 Sealed Bid and 🃏 Liar's Ledger: almost the same skeleton as the kit (they are its source) — the easiest, after the tutorial hooks are proved by a new game.
- 🌙 Midnight Market: the same shell, tour and lobby; its heist screens stay.
- 🧊 Count Fast: the 🔊 + music and ❓ parts only (no bots, its own lobby).
- 🔢 Secret number, ⚫ Shadow tiles, 🪨 Carry 13: older shells; the tour and music parts could move.
- 🥣 Cereal, 🐺 Werewolf, 🪞 Memory Fracture: their own flows (pass-and-play, day/night, art scenes); not worth moving.

## The first real game (♟ Blind Grid, V101.454): what was missing or awkward

Added to the kit in the same PR (all optional, the 🧪 demo and the defaults are unchanged):
- `seats: [2, 2]` → a duel: no "Players at the table" pick (it showed one lone "2" button).
- `unit: 'round'` → the lobby note says "⏱ 20 s a **round**" (it always said "a turn").
- `backName: 'Lobby'` → the end row's back button says ⬅ Lobby (only ⬅ Games / ⬅ Players existed); the harness `endRow` accepts it.
- `tour: [[th, en, ko]]` → a Korean hover per tour line (the approved doc asks for it).

Still awkward, left as is (notes for game 12+):
- `K.mode()` is always `<seats>p-l<level>`. Blind Grid's doc asked for `l<level>` in `game_plays`, so `grid.js` sends its own mode in `log()`; `bgrStats` (from `K.record`) stays keyed `2p-l<level>`.
- The harness logs every `GameLog.see` call, so a game that redraws its end screen (the 🏆 board answering) shows the finished state more than once; count finished game **ids**, not rows (GameLog itself writes once).
- There is no hook for a round's reveal: the game keeps its own phase (`pick` → `flip` → next) and uses `K.later` so the reveal also waits while ❓ is open.
- `K.top(title, extra)` has one title; a round counter goes in `extra` (it competes for width with 🔊 ❓ ✕ at 320 px — keep it short).
- The kit's theme colours cover the shell; the end-screen 🏆 board (`game-top.js`) stays purple-dark whatever the theme.
- The kit's `K.later` / `K.bot` use `Math.random` timing; a seeded test still needs `_bots(lo, hi)` and a way to shorten the game's own delays (Blind Grid adds `BGR._flip(ms)`).

## Game 13 (🔦 Half-Lit Room, V101.455): what was missing or awkward

Added to the kit in the same PR (all optional; the 🧪 demo, ♟ and 🎲 are unchanged):
- `board(K)` → the 🏆 board id for the lobby line and the end board (default `game`); Half-Lit Room has one board a level (`escape1/2/3`).
- `low` / `ticks` → the clock turns red under `low` s and the `tick` cue plays the last `ticks` s (default 5 / 5); a 10–14 min room uses 60 / 10.
- `clockStart(out, sec, full)` → `full` is the bar's 100 % (the room limit), so the bar does not restart full after a penalty.
- `levelLab` → the lobby's level label (default "Bots"; Half-Lit Room says "Level").
- `won(K)` / `note(K)` → replace the lobby's "won X of Y" line and the clock note.

Still awkward, left as is:
- `K.mode()` stays `<seats>p-l<level>` for `escStats`; the game sends `solo-l<lv>` itself in `log()`.
- Kit class names (`.esc-x`, `.esc-pick`, `.esc-rev` with key `esc`) can clash with a game's own CSS: pick game class names the kit does not make.
- No per-second clock hook: the 🥄 hint offer and Pip's delays use `K.later` (so they also wait while ❓ is open).
- `clockStart(out, 0)` falls back to `turn`; a game whose penalty can reach 0 must end the game itself.

## Game 14 (🎪 Party Night, V101.466): what was missing or awkward

Nothing added to the kit (🧪 demo, ♟ 🎲 🔦 unchanged). Notes for the next game:
- No hook for "❓ opened / closed": ⏱ Ten Seconds keeps its own `performance.now()` clock, so `party.js` wraps `K.tour` / `K.tourEnd` to pause it (the kit's `help()` calls `K.tour()` through the object, so the wrap is seen).
- The game's phases (title card → play → result → next) are `K.later` steps so they also wait while ❓ is open; a test shortens them through the game's own `PT._ms()`.
- `K.top(title, extra)`: 5 round dots + 🔊 ❓ ✕ leave ~100 px for the title at 320 px; the game makes the title a little smaller under 360 px.
