# 📈 Signal Market · 👀 Watch bots + 🎙️ commentary (V101.529 · 🔊 voiced V101.531 · bot moves + one control row V101.535 · every trade called + phone fit V101.543 · every line read aloud V101.576)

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
W8. **No peeking for a bot**: the watcher cannot spend a bot's 🔍 Peek; the 📜 hint sheet shows the shared hints only (and pauses the clock while open, as in play). **V101.554, wide PC only** (1400 px and up, mouse): 📜 docks the sheet as a third column beside the board and the booth, and the match goes on; 📜 again or **✕ Close hints** removes it. Under 1400 px and on phones nothing changed.

### The commentary team
C1. Two voices in text: **🎙️ Max** (play-by-play) and **📊 Mai** (analyst). Lines are **English first**, the Thai line under it, Korean on hover (the game's usual EN + TH/KR pattern).
C2. They react to real game events only: **the opening**, **prices moving at the round close** (the biggest mover, or a calm close), **the 25 / 50 / 75 % hints**, **a bot's big trade** (one trade worth ≥ 400 🪙), **a clue line at 25 / 50 / 75 %** (best and worst stock since the open + the leader's public part-shown clue), **a lead change** (a new sole leader in wealth), **a bot that read the hidden rule right** (bought ≥ 2 shares of a stock just before it rose ≥ 8 %, or sold ≥ 2 just before it fell ≥ 8 %), and **the end-of-game summary** (winner, margin, best stock, how many reads).
C3. Every play-by-play line names real things from the game: the bot's name, the stock, the % or 🪙 numbers, the round, the hint mark; the analyst's line adds colour on the same event (and names them too wherever it can). No line repeats within a match. (V101.576: the voice reads each line as written, names and numbers too, so the voice never repeats either; the V101.549 "a clip already heard is not played again" rule is gone with the fixed clips.)
C4. Lines vary: every event has a **pool of at least 3 templates per voice**, picked at random, and **no template repeats back-to-back** for the same voice.
C5. At most **one big-trade line per round**, and at most **4 event lines per close** plus the **moves line** (M1) and the **recap line** (D3) — the booth never floods: **≤ 8 lines wait**; when more arrive, the oldest **trade lines** (D1) drop first, and the close drops every trade line still waiting (the moves line already counts them). (V101.543; was ≤ 5.)
C6. The **hidden rule is never named** during the game; a "read" line only says the bot played the stock right. The rules are named on the end page only (as in play); the clue line shows only the masked clue (▢▢▢).
C8. The end page has a **📊 Match analysis** block: what the winner finished with, best and worst stock since the open, and how far behind last place came. Portfolio rows do not repeat the rank, wealth or trade chip already on the rank bar.
C7. The booth is **docked, never over the board**: on a phone it sits in its own block between the control row and the cards; on a PC browser (≥ 900 px + mouse) it sits in a column beside the cards. No commentary box overlaps a stock card or a portfolio row.

### The voiced booth (เสียงพากย์) (V101.531 · every line read aloud V101.576)
Owner 2026-12-12: "เสียงจาก Microsoft พอใช้ได้ ค่อยเพิ่มการเลือกเสียงพากย์ในเกมภายหลัง". Owner 2026-12-20 (screenshot of round 1/12, via the organizer): **"ยังพากย์ไม่เต็มระบบ"** — before V101.576 only about 1 line in 4 had a voice (a short fixed reaction clip; the trade, moves, recap and 📍 check lines had none, and a clip played once a match). Voices (unchanged, owner K68 "Microsoft ทุกเกม", no other voice system mixed in): Microsoft Thai neural — 🎙️ Max = **Niwat** (male, +10 % speed), 📊 Mai = **Premwadee** (female). The method is the one the owner picked on 2026-12-12: **ต่อเป็นวลี** (phrases joined).

V1. **Watch mode only.** The play mode, the tutorial and the ❓ tour keep their own voices; nothing new is heard there.
V2. **Every line is read as it reads** — the Thai line, with the bot names, stocks and numbers. The line is cut into short pieces: a phrase of fixed words, a bot name (Fox = ฟ็อกซ์ …; an unknown name = "บอท"), a stock word (พลังงาน …), a number in Thai words (one piece per place: หมื่น · พัน · ร้อย · 1–99, e.g. 1,240 = หนึ่งพัน · สองร้อย · สี่สิบ; a decimal 12.5 = สิบสอง · จุด · ห้า), and the signs (+ บวก, − ลบ, % เปอร์เซ็นต์, 🪙 เหรียญ, ▲ ขึ้น, ▼ ลง). A moves chip `+2✈️` reads "ซื้อ ท่องเที่ยว สอง". Max ends with ครับ, Mai with ค่ะ, when the line does not have one already. The English rule clue of the 📍 check line is not read (a Thai voice); Mai says "ดูคำใบ้กฎบนจอค่ะ" instead (Max has "ดูคำใบ้กฎบนจอครับ" for any quoted text of his). No line says "คืน" in any sense (owner rule; V101.576 review: "ได้เงินคืน" → "ได้เงินกลับมา", "แซง … คืน" → "แซง … กลับขึ้นมา"). Emoji and punctuation are not spoken.
V3. **The pieces:** `public/signal-booth-voice/M/<id>.mp3` (Max) and `…/F/<id>.mp3` (Mai), `<id>` = FNV-1a of the piece's Thai text; `pieces.json` lists them (about 260 a voice, mono 24 kHz 48 kb/s, silence trimmed, −16 LUFS). `scripts/signal-booth-voice-build.cjs` lists every piece the booth can say (numbers below a million, the 9 bot names, the 7 stocks, every template, and the lines of 400 seeded matches with 4–10 bots and 12–24 rounds) and records the missing ones with the free edge-tts voices. The 36 fixed reaction clips (M01–M20 · F01–F16) are removed.
V4. **One voice at a time, text and voice together.** A line's pieces play back to back in the one reused `<audio>`. At 1x the next line that will be voiced waits on screen until the line being read has finished (at most 30 s, the same limit as V10, then it shows anyway); at 2x and 4x the text never waits for the voice (as before V101.576), and lines that are not voiced at this speed show on the normal timer. At most 2 lines wait for the voice and the oldest drops (the end lines never drop). Changing the speed drops the waiting lines the new speed does not read and stops the line being read if the new speed does not read it. The C5 text queue (≤ 8, trade lines drop first) still applies. A piece that fails to load ends that line's voice; the text is never lost. ⏸ / 📜 / ❓ while a piece is still loading keeps the line (the piece plays again on ▶).
V5. **Speed:** at 1x **every line** is voiced; at 2x the trade lines (big buy / sell, every trade, moves), the recap and the 📍 check are text only; at 4x only the opening, lead changes and the end are voiced.
V6. **⏸ Pause** pauses the line being read and the queue; **▶ Resume** continues it. Leaving the screen (⬅ Lobby, ✕, a hidden page) stops the voice and clears the queue.
V7. **🔊 off = silent** (the game's usual switch; 🎵 is music only). While a line is read the 🎵 music ducks, as with the tutorial voices.
V8. **Phone / LINE:** the 👀 Watch bots tap unlocks the one `<audio>`, so the pieces that follow play on iPhone; the next piece is fetched ahead so pieces join without a long gap. A line whose `<audio>` gets stuck (no end, no error) ends after 30 s (paused time does not count), so the voice never goes quiet for the rest of the match. Yak, the 10th seat of a full table, has a Thai name piece (แยค) like the other 9 bots.
V10. **At 1x the match waits for the booth.** Reading every line takes longer than a round (about 47 s of voice a round with 4 bots, about 89 s with 10; a round is 25 s + 3 s close + 3 s break), so at 1x the clock, the bots and the prices hold while a line is still waiting or being read; the row shows `· 12 s 🎙️` while it waits. Nothing is dropped, and a 12-round match with 4 bots takes about 9–10 minutes instead of 6. At 2x / 4x and with 🔊 off the clock never waits (fewer lines are voiced there, V5). A voice that hangs for more than 30 s no longer holds the match (one limit with V4; the longest line, a 10-bot recap, reads in about 24 s).
V9. **Later (not in this PR):** a voice picker in the lobby (owner: "ค่อยเพิ่มการเลือกเสียงพากย์ในเกมภายหลัง"); English / Korean voices (the voice is Thai whatever the page language).

### Bot moves + one control row (V101.535)
Owner 2026-12-12: "ยังไม่มีพากย์ action ของ รายบอท" + "ลองปรับ UI ส่วนนี้" → picked **P1 + P2** and **U1 + U2**.

M1. **The moves line:** at every close 🎙️ Max says ONE line that covers **every bot's net trades of the round**, before the close events: `This round: Fox +1✈️ · Cat −2⚡ · Owl holds` (Thai `รอบนี้: Fox +1✈️ · Owl ถือรอ`, Korean `이번 라운드: … · Owl 관망`). Net = shares bought − sold per stock in the round; a bot with no net change "holds". Nobody traded → `All bots held this round` (ทุกบอทถือรอ). It is extra to the ≤ 4 event lines; the big-trade line (C2) stays.
M2. **Moves voice:** V101.576 Max reads the moves line itself at 1x (V2: "รอบนี้ ฟ็อกซ์ ซื้อ ท่องเที่ยว หนึ่ง … อาวล์ ถือรอ ครับ"); at 2x / 4x it is text only (V5). (Was: M19 / M20 only with ≥ 3 bots trading.)
M3. **The row chip:** each portfolio row shows a chip with that bot's net trades this round — `🛒+2✈️` for a buy, `💸−1⚡` for a sell (up to 3 stocks, then `…`). The chip flashes once when it changes, stays through the close and the break, and clears when the next round starts.
U1. **One control row:** the ring clock is the **⏸ / ▶ button** (tap = pause / resume, same W5), then `Round n/R · s`, the speed **pill 1x · 2x · 4x** (W6), then 📜. Paused: the ring shows ▶ and blinks yellow, the row gets a yellow edge and a small `⏸ Paused` tag. There is no full-width Pause bar.
U2. **Round strip:** R dots under the control row — done = green, current = yellow, 🔔 on the hint rounds (25 / 50 / 75 %). It replaces the "🔔 hints 3 · 6 · 9" text in watch mode.
U3. **Still fits:** the row and the strip stay one line each at 320 px (24 dots wrap to 2 rows at most), and C7 docking is unchanged.

### Every trade called + the phone fit (V101.543)
Owner 2026-12-13 (via the organizer, with iPhone screenshots): Max and Mai should call each bot's decisions — who bought or sold which stock, how many, why, rank changes, who gained or lost this round; on a phone the bots must show without scrolling; 3–4 compact stock cards a row. Voices: the same 36 clips, no new voice (owner: "ห้ามผสมระบบเสียง").

D1. **Every bot trade is called live.** Each time a bot trades, 🎙️ Max says one line: who, buy / sell, how many shares, which stock, and **why** — e.g. `Fox buys 2 ⚡ Energy (chasing last round's top riser) · sells 1 🛒 Retail (cutting a stock that just fell)`, Thai `Fox ซื้อ ⚡ พลังงาน 2 หุ้น (ตามตัวที่ขึ้นแรงสุดรอบก่อน) · ขาย 🛒 ค้าปลีก 1 หุ้น (ตัดขายตัวที่เพิ่งร่วง) ครับ`, Korean on hover. A bot that does nothing says nothing (the moves line M1 still lists it as "holds").
D2. **The why is the bot's real reason**, read from the board before it traded (never from the hidden rule):

| reason | when | EN | TH |
|---|---|---|---|
| chase | it buys last close's biggest riser | chasing last round's top riser | ตามตัวที่ขึ้นแรงสุดรอบก่อน |
| cut | it sells a stock that fell at the last close | cutting a stock that just fell | ตัดขายตัวที่เพิ่งร่วง |
| sure | 🧠 Hard buys the one stock it has worked out | sure it has read this stock | มั่นใจว่าอ่านหุ้นตัวนี้ออก |
| expects a drop | 🧠 Hard sells that stock before a fall | expects it to drop | คาดว่าจะร่วง |
| opening bet | round 1, before any price has moved | an opening bet | วางเดิมพันเปิดเกม |
| hunch | 🥄 Easy, or anything else | on a hunch | ตามดวง |

   C6 still holds: "sure it has read this stock" never says which rule or what it does.
D3. **The recap line at every close:** right after the moves line, 📊 Mai sums up who gained and who lost this close: `Recap: 📈 Fox +36 🪙 (4 × ⚡ Energy +9%) → 2nd ▲1 · 📉 Cat −20 🪙 (2 × 🛒 Retail −10%) → 4th ▼2 · Owl → 3rd ▲1` — the biggest gainer and the biggest loser with their 🪙 change, the stock that did it (shares × the % move), their place now with ▲▼ places moved, then up to 3 other bots whose place changed. Nobody's wealth moved → `Recap: no bot's wealth moved this close.` EN + TH + KO.
D4. **Voice for D1 / D3:** V101.576 every trade line (Max) and every recap (Mai) is read aloud at 1x (V2), with the why; a big trade also gets Mai's big-trade line, read too. V5 speeds apply.
L1. **🏁 The rank bar:** between the round strip and the booth, a compact block with **every bot, richest first**: place, face, name, wealth, the **🪙 change at the last close** (green + / red −) and **▲▼ places moved** at that close, plus the M3 chip. Two bots per row on a phone (4 bots = 2 rows, 10 bots = 5 rows); in the page flow, never sticky (C7).
L2. **Compact stock cards on a phone (< 600 px, watch only):** **4 cards per row** (7 = 4 + 3), each with the icon, the short name, the price and ▲▼ only — the mini graph, the ticker and the `last 🛒 💸 · all` line are hidden. The play mode and the PC layout are unchanged.
L3. **One screen at 390 × 844:** with 4 bots the control row, the strip, the rank bar, the booth and all 7 stock cards are on screen without scrolling; the full portfolios (W7) follow below.

### Nothing is saved
N1. **Watch mode gives no points and writes nothing to Firestore**: no `game_plays` row (no score, no beri, no user data), so no 🏆 Top 5 / Top 3 entry; it never calls `awardAct`.
N2. Watching does not touch the "🏆 won X of Y at this table" stats (`sgStats`).

## Scripts that drive it

- `scripts/signal-commentary-check.cjs` (no browser): the event detection and line picking in `public/signal-commentary.js` (C2–C6, every template filled in 3 languages, no back-to-back repeat over 300 picks), seeded watch nights through the engine (every event type fires, W3 the market is the same as a bot night), and `public/signal.js` run in `vm` with a fake kit: W1, W2 (🎲 Mixed has all 3 levels), W4, W6, W8, N1 (`log()` is null, no `record`, no `awardAct`, no `db`), N2.
- `scripts/signal-watch-qa.cjs` (the kit harness on the real `index.html`, 390 × 844 + a 1280 × 800 PC): 👀 Watch bots in the lobby, a 10-bot 🎲 Mixed match at 4x: W5 pause (clock + bots frozen), W6 speed chips, W7 every portfolio, C1 the booth lines with Thai + Korean, C7 the booth's box does not intersect any card or portfolio row (phone and PC), the end page, N1 no `game_plays`, no `db` write and no `awardAct` call. `SIGNAL_WATCH_SHOTS=<dir>` saves the screens.
- Bot moves + control row (V101.535): `scripts/signal-commentary-check.cjs` — M1 (the moves line names every bot, the net per stock, "holds", the all-held line, EN/TH/KO, first in the close lines, ≤ 4 event lines besides), M2 (V101.576 the moves line is read at 1x, text only at 2x / 4x), M3 (`booth.moves` kept through the close, cleared at the next round); `scripts/signal-watch-qa.cjs` — U1 (the ring is the pause button, `⏸ Paused` tag, no `#sg-wpause` bar, the pill), U2 (R dots, 🔔 on the hint rounds, the current dot yellow), M3 (a chip on a row after a trade), U3 (the row fits 320 / 390 px).
- Every trade + phone fit (V101.543): `scripts/signal-commentary-check.cjs` — D1 (one Max `trade` line per bot action, bot + buy/sell + shares + stock, EN/TH/KO), D2 (each reason on a hand-made board: chase, cut, sure, expects a drop, opening bet, hunch; no rule text), D3 (the recap: biggest gainer + loser, Δ🪙, shares × %, ▲▼ places, the no-change line), D4 (V101.576 every trade line and the recap are read aloud at 1x, text only at 2x), C5 (≤ 8 wait, trade lines drop first); `scripts/signal-watch-qa.cjs` — L1 (`#sg-rank` lists every bot, Δ and ▲▼ after a close, two per row), L2 (4 cards a row, no graph / ticker / last line in watch at 390; the play mode keeps them), L3 (the 7 cards and the rank bar inside 844 px with 4 bots), C7 (the booth still overlaps nothing).
- The play-mode scripts stay green: `scripts/signal-rules-check.cjs`, `scripts/signal-qa.cjs`, `scripts/signal-anim-qa.cjs`, `scripts/quiz-feedback-lean-signal-qa.cjs`.

- Voiced booth (V101.531, every line read aloud V101.576): `scripts/signal-commentary-check.cjs` — V2 (Thai numbers, names, stocks, signs, the moves chip, the 📍 check without the English clue, ครับ / ค่ะ), V3 (pieces.json = the files on disk, no leftovers, the 36 old clips gone; every line of 60 seeded matches with 4–10 bots is voiced at 1x from recorded pieces, Max = M, Mai = F), V4 (≤ 2 wait, the end never drops; at 1x Mai's line waits until Max has finished, then shows and is read; at 2x it shows at once; 1x → 4x mid-line stops a 1x-only line), V6 (⏸ while a piece loads keeps the line), V8 (a stuck `<audio>` ends its line after 30 s and the next lines still play), V5 (the 1x / 2x / 4x filter, a whole 4x match), V6 (⏸ holds, ▶ goes on, ⬅ Lobby / ✕ stop), V7 (🔇 silent, the music ducks and comes back), V10 (at 1x the clock waits while a line is read, at 2x it does not), and a whole 1x match where every line that shows is read (trade, moves and recap too) on a stand-in `<audio>`; `scripts/signal-watch-qa.cjs` on the real page — V1 (a play game starts no voice), V3 / V8 (the 👀 tap starts Max reading the opening, every piece path played is a real file), V6 (⏸ holds, ⬅ Lobby stops), V7 (a whole match with 🔇 starts nothing).

## What usually lies
- **A reason worked out after the trade.** The why must come from the board before the bot acted (the last close's movers, its own holdings); after the trade the holdings already changed.
- **Trade lines that bury the close.** 10 bots each call a trade every round; the queue drops waiting trade lines first, so the close, the recap and the hints still come on time.
- **A rank bar that only fits 4 bots.** At 10 bots it is 5 rows; the 4-bot one-screen check (L3) is the target, 10 bots may scroll a little.
- **A moves line from the wrong round.** The net book resets at the close; the line and the chips must read it before the reset, and the chips must not clear until the next round starts.
- **Voice that falls behind the board.** At 4x the events come faster than the clips; without the queue cap and the speed filter the booth talks about round 3 in round 9.
- **A voice that keeps talking after ⬅ Lobby.** The clip must stop with the screen, not with the page.

- **"You" sneaking back in.** The kit names seat 1 "You" and draws my face there; in watch mode seat 1 must be a bot's name and face, and nothing is highlighted as "me".
- **A game_plays row from a re-render.** The kit logs every render through `spec.log`; watch mode must return null there on every render, including the end page.
- **Speed that only changes the clock.** The close, the break and the commentary pace must follow the speed too, and ⏸ must hold all of them.
- **Commentary that spoils.** A "read" line must not quote the rule; the rule names appear only on the end page.
- **A booth that covers the board on a phone.** A sticky / floating bubble looks fine at the top of the page and covers cards once scrolled — the booth stays in the page flow.
- **Lines that repeat.** A random pick from 3 templates repeats a third of the time unless the last one is excluded.
