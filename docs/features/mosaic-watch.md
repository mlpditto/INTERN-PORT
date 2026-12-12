# ◈ Mosaic Auction · 👀 Watch bots + 🎙️ the booth

Status: **asked for by the owner 2026-12-12** — "Plan ทำเกมที่มีดู bot เล่น เพิ่ม เสนอมาได้เลย"; the owner picked ◈ Mosaic Auction as the first game (via HP-Claude-INT-ADMIN). Next in the queue (own PRs, later): 💰 Sealed Bid, 🌙 Midnight Market, a bot-duel game.
Builds on [mosaic-auction.md](mosaic-auction.md) (the game, unchanged) and copies the watch pattern of [signal-watch.md](signal-watch.md) (the watch screen, the voice player, the interviews). The booth cast differs from Signal's (C1).
Owner 2026-12-12 on this doc: the watcher's view = **A, the TV view** ("ดูแบบถ่ายทอดสด"), the booth is **voiced, reading the line on screen** ("Mai อ่านข้อความบนจอ"), and the cast is **two commentators + one guru** ("พากย์ 2 เสียง + 1 กูรู", relayed by HP-Claude-INT-ADMIN 2026-12-12).
Depends on the Signal booth PR V101.532 (the pieces voice player); this PR comes after it.

## How to get to it (user POV)

1. Games ▸ **◈ Mosaic Auction** (LV.5, as before) ▸ the lobby.
2. Pick the usual options — seats **6 · 7 · 8**, 🥄 **Easy / Medium / Hard** — and, for watching only, the row **"👀 Watch · bot levels"**: **🥄 As picked** or **🎲 Mixed**.
3. Tap **👀 Watch bots** (left of ▸ Play with bots). The game starts at once with **every seat a bot** — you do not play.
4. The screen: Round n of 7 + the phase, a control row **⏸ Pause · 1x · 2x · 4x · 📄**, the **booth** (🎙️ Max and 📊 Mai; 🎓 the guru only in an interview), the seat row (shape locked, Sealed), the round's reveal, and the **watch table** (every bot: coins left, tiles won so far ● ▲ ■, its best lines so far).
5. Rounds run on their own: choose → bid → reveal → the next round. No tap is needed.
6. The end: Placing tiles… → every bot's board, the places, every Secret price, the booth's summary, **⬅ Lobby · 👀 Watch again**.

## Rules (กติกา) — each line is checked by a script

### The watch game
W1. **Every seat is a bot**: 6–8 seats, all bots, no "You" and no seat highlighted as me.
W2. **Same options as play**: seats 6 · 7 · 8, level Easy / Medium / Hard; **🎲 Mixed** puts all three levels at one table (kept as `mosWatchMix`).
W3. **Same game**: the engine, the rules 1–23 and the bots are exactly the play mode's — watching changes nothing.
W4. **Runs by itself**: choose and bid end as soon as every bot has acted (no 20 s / 25 s wait); the reveal shows 4 game-seconds, then the next round.
W5. **⏸ Pause** freezes the bots, the clock, the reveal and the booth; **▶ Resume** goes on from the same point.
W6. **Speed 1x / 2x / 4x**: one game-second = 1000 / 500 / 250 ms (kept as `mosWatchSpeed`, default 1x); changes any time, even while paused.
W7. **What the watcher sees — the TV view** (owner: "ดูแบบถ่ายทอดสด"):
   - during choose / bid: only what a player sees (shapes locked, Sealed) — the bids stay hidden until the reveal, so the reveal is still a surprise;
   - at the reveal: who won each shape, every bot's bid, coins left, tiles won so far, and its best lines so far;
   - the round's Secret price stays Secret in the reveal row (rule 12), but the watch table already shows who paid it.

### The booth (🎙️ Max + 📊 Mai + 🎓 the guru)
C1. **Two commentators + one guru** (owner: "พากย์ 2 เสียง + 1 กูรู"): 🎙️ **Max** calls the play (play-by-play, ครับ), 📊 **Mai** reads it (the analyst, ค่ะ / คะ), each on their own card with their name; 🎓 **Ajarn Niwat** the guru (ครับ / ผม) speaks only in an interview. EN first, TH under, KO on hover.
C2. Real events only: **the opening**, **a crowded shape** (≥ half the table on one shape), **a lone shape** (one bot alone — it wins cheap), **the reveal** (the dearest price of the round, a tie that loses tiles, **a big bid** ≥ 8 coins, **a bid that won nothing**), **a lead change** (a new sole leader in best lines so far), **a bot low on coins** (fewer coins than rounds left), **a 0 bid** (the bottom group), and **the end** (winner, lines, the dearest Secret price of the game).
C3. Every line names real things: the bot, the shape, the coins, the round.
C4. ≥ 3 templates per event and voice, no template back-to-back.
C5. At most 4 lines per reveal, at most one big-bid line per round.
C6. **No spoiler before the reveal**: during choose / bid the booth never says a bot's bid or coins spent this round.
C7. The booth is docked in the page flow (phone) / its own column (PC ≥ 900 px + mouse), never over the seats, the reveal or the table.

### The voice
D1. Each voice reads **its Thai line on screen** (names, shapes, numbers), built from short recorded pieces (Microsoft edge-tts, the owner's approved route): 🎙️ Max = Niwat +10 % (`M.mp3`), 📊 Mai = Premwadee (`F.mp3`), 🎓 the guru = Niwat −12 % / −12 Hz, slower and lower (`G.mp3`), in `public/mosaic-booth-voice/` with `pieces.json`, built by `scripts/mosaic-booth-voice-build.cjs`. A sample goes to the owner to hear before the PR (Max and the guru share the Niwat voice; if they sound too alike, the owner picks another).
D2. The rules of the Signal booth apply as written there: one voice at a time, the text waits for the voice, ⏸ holds, ⬅ Lobby / ✕ stop, 🔇 silent, the music ducks, a failed load is skipped silently (signal-watch.md V4–V8, D3–D5).
G1. **Interviews**: after the round-4 reveal and after the end; Max asks about the leader and the prices, the guru answers from what the watcher sees only (W7) and frames a guess as a guess. 1x: the game waits for the interview (⏭ skips); 2x: one question + one answer; 4x: none.

### Nothing is saved
N1. No points, no `game_plays` row, no 🏆 Top 5, no `awardAct`, no Firestore write.
N2. The play stats and the tutorial flag (`mosAnimSeen`) are not touched.

### The shared watch kit
K1. The watch parts both games use (the 👀 button + bot-level row, ⏸ / speed row, the booth box, the voice player, the interview hold) move into one shared file `public/watch-kit.js`; Signal keeps the same screen and passes all its watch scripts unchanged.

## Scripts that drive it
- `scripts/mosaic-watch-check.cjs` (no browser): W1–W4, W6 on seeded games, C2–C6 (every event fires in 200 seeded games, 3 languages filled, no repeat, no spoiler before the reveal), D1 / D4 every template's pieces in `pieces.json`, G1, N1 (`log()` null, no record, no `awardAct`, no db).
- `scripts/mosaic-watch-qa.cjs` (real `index.html`, 390 × 844 + 1280 × 800): the 👀 button, an 8-bot 🎲 Mixed game at 4x, W5 pause, W6 chips, W7 the reveal table, C7 no overlap, the end page, N1. `MOSAIC_WATCH_SHOTS=<dir>` saves the screens.
- Unchanged and green: `scripts/mosaic-rules-check.cjs`, `scripts/mosaic-qa.cjs`, the Mosaic tutorial QA, and all Signal watch scripts (K1).

## What usually lies
- **A leaked bid before the reveal** — in the booth text, an aria-live line or the watch table (C6).
- **"You" sneaking back** into seat 1 or the places table (the kit's default names).
- **A game_plays row from a re-render** — `log()` must be null on every render, the end page too.
- **Speed that only changes the clock** — the bots' think time, the reveal and the booth must follow it, and ⏸ must hold all of them.
- **The Signal screen changing** when the watch parts move into the shared kit (Signal stays Mai + the guru; Mosaic has Max + Mai + the guru — the cast is per game).
- **Two voices that sound alike.** Max and the guru are both built on Niwat; the speed and pitch must keep them apart, or the listener cannot tell who talks.
