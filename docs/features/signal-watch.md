# 📈 Signal Market · 👀 Watch bots + 🎙️ commentary (V101.529 · 🔊 voiced V101.531 · bot moves + one control row V101.535)

Status: **ordered by the owner 2026-12-12** — "เพิ่ม Version ดูบอต แข่งแล้วมีทีมบรรยายให้ฟัง" (add a version where you watch the bots compete, with a commentary team). Text only in this PR; a voiced commentary (TTS / recorded voices) is a later phase that needs the owner's OK.
Builds on [signal-market.md](signal-market.md) — the market, the 22-rule pool, the price engine and the bots are unchanged; this is a spectator seat on the same game.

## How to get to it (user POV)

1. Games ▸ **📈 Signal Market** (LV.4, as before) ▸ the lobby.
2. Pick the usual options — 👥 **4–10 players**, 🥄 **Easy / Medium / Hard**, **12 · 16 · 20 · 24 rounds** — and, for watching only, the row **"👀 Watch · bot levels"**: **🥄 As picked** (every bot at the 🥄 level above) or **🎲 Mixed** (a mix of Easy, Medium and Hard at one table).
3. Tap **👀 Watch bots** (left of ▸ Start). The match starts at once with **every seat a bot** — you do not play.
4. The screen: **one control row** (the ring clock = ⏸ / ▶ · Round n/R · seconds · a **1x 2x 4x** pill · 📜) with a **strip of round dots** under it (🔔 on the hint rounds), the **commentary booth** (🎙️ Max, play-by-play · 📊 Mai, analyst), the 7 stock cards (price, ▲▼, mini graph, last-round 🛒/💸, total held — no Buy/Sell/Peek buttons), and **every bot's portfolio** (rank, face, name, level, cash, shares per stock, wealth, and a chip with what the bot bought / sold this round).
5. Rounds run on their own: trade → the close (prices move, the cards show ▲▼) → a short break → the next round. No ▶ Next round tap is needed.
6. The end: the podium, the winner line, the booth's closing summary, the 7 rules revealed on the graphs, and **⬅ Lobby · 👀 Watch again**.

## Rules (กติกา) — each line is checked by a script

### The watch match
W1. **Every seat is a bot**: the table has exactly the picked 4–10 seats and all of them are bots (seat 1 is a bot too — no "You").
W2. **Same options as play**: players 4–10, rounds 12 · 16 · 20 · 24, bot level Easy / Medium / Hard as picked; **🎲 Mixed** gives a table with all three levels whenever there are ≥ 3 seats (kept as `sgWatchMix`).
W3. **Same game**: the rules, the price engine, the hints at 25 / 50 / 75 % and the bots' trading are exactly the play mode's — watching changes nothing in the market.
W4. **Runs by itself**: no read-break tap; the close and the break each last 3 game-seconds, then the next round starts.
W5. **⏸ Pause** freezes the clock, the bots, the prices and the commentary; **▶ Resume** goes on from the same second.
W6. **Speed 1x / 2x / 4x**: one game-second lasts 1000 / 500 / 250 ms (kept as `sgWatchSpeed`, default 1x); the speed can change at any time, even while paused.
W7. **Every bot's cash and holdings are visible** to the watcher all game, plus each bot's wealth and rank.
W8. **No peeking for a bot**: the watcher cannot spend a bot's 🔍 Peek; the 📜 hint sheet shows the shared hints only (and pauses the clock while open, as in play).

### The commentary team
C1. Two voices in text: **🎙️ Max** (play-by-play) and **📊 Mai** (analyst). Lines are **English first**, the Thai line under it, Korean on hover (the game's usual EN + TH/KR pattern).
C2. They react to real game events only: **the opening**, **prices moving at the round close** (the biggest mover, or a calm close), **the 25 / 50 / 75 % hints**, **a bot's big trade** (one trade worth ≥ 400 🪙), **a lead change** (a new sole leader in wealth), **a bot that read the hidden rule right** (bought ≥ 2 shares of a stock just before it rose ≥ 8 %, or sold ≥ 2 just before it fell ≥ 8 %), and **the end-of-game summary** (winner, margin, best stock, how many reads).
C3. Every play-by-play line names real things from the game: the bot's name, the stock, the % or 🪙 numbers, the round, the hint mark; the analyst's line adds colour on the same event (and names them too wherever it can).
C4. Lines vary: every event has a **pool of at least 3 templates per voice**, picked at random, and **no template repeats back-to-back** for the same voice.
C5. At most **one big-trade line per round**, and at most **4 event lines per close** plus the one **moves line** (M1) — the booth never floods (≤ 5 lines wait).
C6. The **hidden rule is never named** during the game; a "read" line only says the bot played the stock right. The rules are named on the end page only (as in play).
C7. The booth is **docked, never over the board**: on a phone it sits in its own block between the control row and the cards; on a PC browser (≥ 900 px + mouse) it sits in a column beside the cards. No commentary box overlaps a stock card or a portfolio row.

### The voiced booth (เสียงพากย์) (V101.531)
Owner 2026-12-12: "เสียงจาก Microsoft พอใช้ได้ ค่อยเพิ่มการเลือกเสียงพากย์ในเกมภายหลัง". Voices: Microsoft Thai neural — 🎙️ Max = Niwat (male, +10 % speed), 📊 Mai = Premwadee (female); 34 short Thai clips `public/signal-booth-voice/M01–M18.mp3 · F01–F16.mp3` (+ M19 · M20 for the moves line, V101.535 — 36 in all) (trimmed, −16 LUFS, the owner heard all 34).

V1. **Watch mode only.** The play mode, the tutorial and the ❓ tour keep their own voices; nothing new is heard there.
V2. **A clip is a short reaction, not the text read aloud.** The booth text stays as it is (names, stocks, numbers); the clip is a fixed Thai line for the same event, e.g. text "NOVA rockets up 12 %!" + voice "กระดานเขียวเลยครับ หุ้นพุ่งแรง!". No number or bot name is spoken.
V3. **Event → clips** (one picked at random from the voice's list, never the same clip twice in a row for that voice; an event with one clip stays silent rather than repeat, except the end):

| Event (C2) | 🎙️ Max | 📊 Mai |
|---|---|---|
| the opening | M01 · M02 | F01 · F02 |
| a big rise at the close | M03 · M04 | F03 · F04 |
| a big fall at the close | M05 · M06 | F05 · F06 |
| a calm close | M07 | F07 · F08 |
| a hint opens | M08 | F09 |
| a big buy | M09 · M10 | F10 · F11 |
| a big sell | M11 | F12 |
| a lead change | M12 · M13 | F13 |
| the first leader | M13 | F13 |
| a bot read the rule right | M14 (bought before a rise) · M15 (sold before a fall) | F14 (looks like a cracked rule) · F15 (a good read or luck?) |
| the end | M16 · M17 | F16 |
| a tie at the top | M18 | F16 |
| the moves line, ≥ 3 bots traded (1x only) | M19 · M20 | — |

V4. **One voice at a time.** A clip waits for the one playing to finish; at most 2 clips wait and the oldest waiting drops (the end clips never drop). The text lines still appear on time.
V5. **Speed:** at 1x every event above is voiced; at 2x the big buy / sell clips and the moves clips are skipped; at 4x only the opening, lead changes and the end are voiced.
V6. **⏸ Pause** pauses the clip and the queue; **▶ Resume** continues it. Leaving the screen (⬅ Lobby, ✕, a hidden page) stops the voice and clears the queue.
V7. **🔊 off = silent** (the game's usual switch; 🎵 is music only). While a clip plays the 🎵 music ducks, as with the tutorial voices.
V8. **Phone / LINE:** the 👀 Watch bots tap unlocks audio, so the first clip plays on iPhone. A clip that fails to load is skipped silently; the text booth is never held up.
V9. **Later (not in this PR):** a voice picker in the lobby (owner: "ค่อยเพิ่มการเลือกเสียงพากย์ในเกมภายหลัง").

### Bot moves + one control row (V101.535)
Owner 2026-12-12: "ยังไม่มีพากย์ action ของ รายบอท" + "ลองปรับ UI ส่วนนี้" → picked **P1 + P2** and **U1 + U2**.

M1. **The moves line:** at every close 🎙️ Max says ONE line that covers **every bot's net trades of the round**, before the close events: `This round: Fox +1✈️ · Cat −2⚡ · Owl holds` (Thai `รอบนี้: Fox +1✈️ · Owl ถือรอ`, Korean `이번 라운드: … · Owl 관망`). Net = shares bought − sold per stock in the round; a bot with no net change "holds". Nobody traded → `All bots held this round` (ทุกบอทถือรอ). It is extra to the ≤ 4 event lines; the big-trade line (C2) stays.
M2. **Moves voice:** M19 / M20 (Max, "ซื้อขายกันคึกคักครับ" · "บอทขยับกันหลายตัวเลยครับ") play with the moves line only when **≥ 3 bots traded** that round, and only at 1x (V5); otherwise the line is text only.
M3. **The row chip:** each portfolio row shows a chip with that bot's net trades this round — `🛒+2✈️` for a buy, `💸−1⚡` for a sell (up to 3 stocks, then `…`). The chip flashes once when it changes, stays through the close and the break, and clears when the next round starts.
U1. **One control row:** the ring clock is the **⏸ / ▶ button** (tap = pause / resume, same W5), then `Round n/R · s`, the speed **pill 1x · 2x · 4x** (W6), then 📜. Paused: the ring shows ▶ and blinks yellow, the row gets a yellow edge and a small `⏸ Paused` tag. There is no full-width Pause bar.
U2. **Round strip:** R dots under the control row — done = green, current = yellow, 🔔 on the hint rounds (25 / 50 / 75 %). It replaces the "🔔 hints 3 · 6 · 9" text in watch mode.
U3. **Still fits:** the row and the strip stay one line each at 320 px (24 dots wrap to 2 rows at most), and C7 docking is unchanged.

### Nothing is saved
N1. **Watch mode gives no points and writes nothing to Firestore**: no `game_plays` row (no score, no beri, no user data), so no 🏆 Top 5 / Top 3 entry; it never calls `awardAct`.
N2. Watching does not touch the "🏆 won X of Y at this table" stats (`sgStats`).

## Scripts that drive it

- `scripts/signal-commentary-check.cjs` (no browser): the event detection and line picking in `public/signal-commentary.js` (C2–C6, every template filled in 3 languages, no back-to-back repeat over 300 picks), seeded watch nights through the engine (every event type fires, W3 the market is the same as a bot night), and `public/signal.js` run in `vm` with a fake kit: W1, W2 (🎲 Mixed has all 3 levels), W4, W6, W8, N1 (`log()` is null, no `record`, no `awardAct`, no `db`), N2.
- `scripts/signal-watch-qa.cjs` (the kit harness on the real `index.html`, 390 × 844 + a 1280 × 800 PC): 👀 Watch bots in the lobby, a 10-bot 🎲 Mixed match at 4x: W5 pause (clock + bots frozen), W6 speed chips, W7 every portfolio, C1 the booth lines with Thai + Korean, C7 the booth's box does not intersect any card or portfolio row (phone and PC), the end page, N1 no `game_plays`, no `db` write and no `awardAct` call. `SIGNAL_WATCH_SHOTS=<dir>` saves the screens.
- Bot moves + control row (V101.535): `scripts/signal-commentary-check.cjs` — M1 (the moves line names every bot, the net per stock, "holds", the all-held line, EN/TH/KO, first in the close lines, ≤ 4 event lines besides), M2 (M19/M20 only with ≥ 3 traders at 1x), M3 (`booth.moves` kept through the close, cleared at the next round); `scripts/signal-watch-qa.cjs` — U1 (the ring is the pause button, `⏸ Paused` tag, no `#sg-wpause` bar, the pill), U2 (R dots, 🔔 on the hint rounds, the current dot yellow), M3 (a chip on a row after a trade), U3 (the row fits 320 / 390 px).
- The play-mode scripts stay green: `scripts/signal-rules-check.cjs`, `scripts/signal-qa.cjs`, `scripts/signal-anim-qa.cjs`, `scripts/quiz-feedback-lean-signal-qa.cjs`.

- Voiced booth (V101.531): `scripts/signal-commentary-check.cjs` — V3 (every event → real clips, all 34 used and on disk, no back-to-back repeat), V4 (≤ 2 wait, the end never drops, one voice at a time), V5 (the 1x / 2x / 4x filter, a whole 4x match), V6 (⏸ holds, ▶ goes on, ⬅ Lobby / ✕ stop) and V7 (🔇 silent, the music ducks and comes back) on a stand-in `<audio>`; `scripts/signal-watch-qa.cjs` on the real page — V1 (a play game starts no clip), V3 / V8 (the 👀 tap starts Max's opening clip, the 34 public paths), V6 (⏸ holds, ⬅ Lobby stops), V7 (a whole match with 🔇 starts no clip).

## What usually lies
- **A moves line from the wrong round.** The net book resets at the close; the line and the chips must read it before the reset, and the chips must not clear until the next round starts.
- **Voice that falls behind the board.** At 4x the events come faster than the clips; without the queue cap and the speed filter the booth talks about round 3 in round 9.
- **A voice that keeps talking after ⬅ Lobby.** The clip must stop with the screen, not with the page.

- **"You" sneaking back in.** The kit names seat 1 "You" and draws my face there; in watch mode seat 1 must be a bot's name and face, and nothing is highlighted as "me".
- **A game_plays row from a re-render.** The kit logs every render through `spec.log`; watch mode must return null there on every render, including the end page.
- **Speed that only changes the clock.** The close, the break and the commentary pace must follow the speed too, and ⏸ must hold all of them.
- **Commentary that spoils.** A "read" line must not quote the rule; the rule names appear only on the end page.
- **A booth that covers the board on a phone.** A sticky / floating bubble looks fine at the top of the page and covers cards once scrolled — the booth stays in the page flow.
- **Lines that repeat.** A random pick from 3 templates repeats a third of the time unless the last one is excluded.
