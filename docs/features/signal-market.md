# 📈 Signal Market · a hidden-rule stock market

Status: **APPROVED by the owner "Ok" 2026-12-05** (ชื่อเกม · เริ่ม 12 รอบ + ตัวเลือก 16/20/24 · คลังกฎใหญ่กว่าที่ใช้จริง สุ่มมาใช้ · LV.4). Game 15 on the grid.
แนวคิดสาธารณะ: ตลาดที่ราคาขยับจากพฤติกรรมผู้เล่นตามกฎลับซึ่งค่อยๆ เผย — กลไก ชื่อ หุ้น และกฎทุกข้อออกแบบเอง (nothing from a commercial game).
เจ้าของ 2026-12-05: "คิดกฎไว้เผื่อให้ระบบสุ่มมาใช้" — the pool is bigger than a night uses (22 drawn 7 — owner 2026-12-05 "ควรมีถึง 7", was drawn 4), so a pattern learned tonight rarely returns tomorrow.

## Stage 1 changes (code forced, 2026-12-05)

- **Rules 13–34, trade timing read precisely (rules 7 + 8 + 35 together):** at the close of round k a rule's "last round" buys / sells / trade counts are those of **round k−1 — exactly the numbers the board shows during round k** — so a sharp player can work the close out from the board; round 1 is idle for them (rule 8's "no last round"). Holdings rules (⚖️ 🏠 💎) read the live totals at the close. Price-history rules read the move applied at the previous close (🔁 two closes ago, idle rounds 1–2). The last round's trades never price (the night ends first).
- **Three rules sat at a fixed point as drafted** (their own price is the only thing they read, and it starts in equilibrium, so they could never move — rule 41 demands every rule fires). Each got a deterministic, public-state tie-break, formulas otherwise unchanged:
  - 🔁 **Echo**: echoing only itself would echo its own idle rounds 1–2 forever → a zero of its own echoes **the other stocks' average move** of two rounds ago instead.
  - ⛑️ **Rebound**: "flat → 0" would hold it flat all night → when its own price was still it reads **the other stocks' average move** last round (fell → +12, rose → −4, flat → 0).
  - ⚓ **Anchor**: it starts at exactly 100 → exactly at home it **leans against the market** (the other stocks' average above 100 → −7, below → +7, at 100 → 0).
- **Ties read precisely:** 🥇 Leader with every stock's buys equal = no leader (0). 🐱 Copycat ties on magnitude take the lowest stock index. 🌅 Early bird's first half = rounds 1…R/2.
- **Rule 42 tuning** (`scripts/signal-rules-check.cjs`, 2000 nights a cell over the whole pool, rounds cycling 12/16/20/24; `SIGNAL_SIM=1` prints it): 🧠 Hard works its known stock's close out on **75 %** of its rounds (else Medium momentum, buy up to 6 / dump before a move ≥ ±4 %); a Medium trades a random **1–5** shares, sells at most 1 and sits out **20 %** of rounds, so three Mediums do not march in step. Landed: **🧠 Hard vs 3 Medium 50.1 %** (35–60) · **🥄 Easy vs 3 Medium 18.3 %** (≤ 20).
- Rule 41 landed (10 000 seeded nights, **7 stocks**, tables cycling **4…10 seats** — owner 2026-12-05: up to 10 players and 7 sector stocks; the holdings rules 🏠 💎 ⚖️ pass unchanged at every table size, **no threshold scaling was needed**): every rule drawn + fires; average effects −8.0…+8.4 %/round (🔥 −7.97 · 🤝 +8.35); floor-pinned **6.8 %** of nights (< 30); max final price **4 503 🪙** (< 100× start). Rule 42 with 7 stocks: **🧠 Hard vs 3 Medium 44.2 %** (35–60) · **🥄 Easy vs 3 Medium 12.3 %** (≤ 20).
- **Rule 44**: the 🎬 step tutorial is the next PR (script to the owner for ✓ first, as Party Night); stage 1's first open and ❓ show the one-page tour. Voice `signal-voice/t1…t7.mp3` are recorded later — 🔈 Listen is silent until the files land. 🎵 `assets/sounds/signal-bgm.mp3` is picked by the owner with the BGM skill (the kit stays silent while the file is missing).

## Scope (ขอบเขต)

Stage 1 (this doc, one PR): ▸ play **you + 3–9 🤖** (4–10 seats, owner 2026-12-05; the engine takes 2–10 for stage 2), 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠 — on the 🧰 game kit; the pool of 22 rules; hints + 🔍 peeks; ⏸ solo pause; ❓ one-page rules + voice refs · 🎵 music · 🏆 Top 5 · `game_plays` · 🔒 LV.4.
Stage 2 (own PR, after the owner tries stage 1): 🌐 **friends rooms** (`functions/room-signal.js`) **with the group pause of rules 47–48** — not built in stage 1.
Later (owner picks): more rules for the pool, one small PR each (a new rule never touches an old one).
**V101.529 👀 Watch bots + 🎙️ commentary** (owner 2026-12-12 "เพิ่ม Version ดูบอต แข่งแล้วมีทีมบรรยายให้ฟัง"): a spectator mode on the same engine — see [signal-watch.md](signal-watch.md).

## How to get to it (user POV)

1. Games grid / 🎮 Games / 🎮 menu ▸ **📈 Signal Market** (15th tile, after 🎪). Below LV.4: `🔒 LV.4` and the lock sheet.
2. First open: the ❓ one-page tour (7 lines; the 🎬 tutorial is the next PR). 📄 Rules = the same page.
3. **Lobby**: 2 rule lines, 👥 4…10 seats (owner 2026-12-05, was 4 · 5 · 6), 🥄 chips, **rounds chips 12 · 16 · 20 · 24** (kept as `sgRounds`), 🏆 line, ▸ Start.
4. **A round**: the board (7 sector cards: price, mini graph, last-round 🛒/💸, totals, − / + and 🔍; 2 columns, the 7th full-width), my cash, the shared 25 s clock, ⏸ Pause · 📜 Hints → the **close** (all 7 moves shown) → at 25/50/75 % the **hint sheet** → the next round.
 **V101.472 (owner: "ควรมีปุ่ม buy sell สีให้ชัดเจน")**: + (buy) is clear green, − (sell) is clear red — the glyphs and the Buy/Sell titles stay, so colour is never the only signal; disabled states only fade.
5. **End**: podium, 🤝 shared win line, the 7 drawn rules on the price graphs with 🟡 fired rounds, 🏆 All time Top 5, ⬅ Games · ↻ Play again.

## Rules (กติกา) — each line is checked by a script

### The night
1. 1 game = **12 rounds** (lobby chips **12 · 16 · 20 · 24**, default 12, kept as `sgRounds`) · each round **25 s** on one shared clock. **V101.472 (owner: "หน้าแต่ละก่อนเข้า round ปิดเร็วมาก")**: after every close (except the last) the game holds on a **read break** — the clock and the bots wait with no time limit, the whole board shows the fresh ▲▼, trading + 🔍 stay disabled, and the player taps **▶ Next round** when ready; a reveal round opens the hint sheet right in the break (close it, then ▶). The last close goes straight to the result. **V101.473 (proposal C2)**: the clock is a small **ring** on the round-head line — teal, turning yellow under 10 s and red + blink under 5 s (reduced motion: red, no blink); while paused or on a read break the ring holds still with ⏸ in its centre. The timing itself is unchanged.
2. Players 1–10 (owner 2026-12-05, was 1–6; bots fill to at least 4 seats) · everyone trades at the same time, no turns. Past 6 seats the wealth strip wraps to 2 rows (the wolf.js seat-grid pattern) so 10 players fit 320 px.
3. Start: **500 🪙** cash · **7 sector stocks** (owner 2026-12-05 "ควรมีถึง 7", was the 4-animal set; our own fictional sectors, NOT a TV show's list) **⚡ Energy VOLT · 💻 Tech NOVA · 💊 Health MEDI · 🛒 Retail MART · 🍜 Food BITE · ✈️ Travel TRIP · 🎬 Media SHOW** — the card shows emoji + sector name with the ticker small, Thai on hover: พลังงาน · เทคโนโลยี · สุขภาพ · ค้าปลีก · อาหาร · ท่องเที่ยว · สื่อบันเทิง — each at **100 🪙** · price floor **10 🪙** (never below). On the phone the cards sit in a 2-column grid with the 7th full-width.
4. During a round: buy/sell any whole number of shares at the shown price, any number of times (− / + chips per stock); cash can't go below 0; you can't sell shares you don't hold (no shorting).
5. Prices change only at the **round close**, all at once, from each stock's hidden rule — **no randomness after the deal** (the whole night can be replayed from the log). The V101.472 read break only stops time between rounds — it never changes a price or a bot trade.

### Hidden rules
6. At the deal, each of the **7 stocks** draws **one rule from the pool of 22** (no duplicates, uniform random — owner 2026-12-05, was 4 of 22); the pairing is secret — **15 rules sit unused every night**, so a pattern learned tonight rarely returns tomorrow (เจ้าของ 2026-12-05).
7. Every rule reads only **public state** (prices and their history, last-round buys/sells per stock, total holdings per stock, trade counts, the round number) — never a single player's private data.
8. A rule that needs history is **idle (price unchanged)** until the data it reads exists (e.g. round 1 has no "last round"). *(Read precisely: see Stage 1 changes — "last round" trades = the previous round's, the board's own numbers.)*
9. Price moves are % of the current price, rounded to a whole 🪙, then clamped to the floor.
10. **Hints**: **V101.472 (owner: "ควรแสดงคำใบ้บางส่วนให้เดาได้บ้าง?")** piece 1 of every stock's rule sentence (≈ 20–25 % of the words, deterministic, the same for everyone) opens **with the deal** — the sheet is never all ▢▢▢. The closes at **25% · 50% · 75%** of the night (12 → 3/6/9 · 16 → 4/8/12 · 20 → 5/10/15 · 24 → 6/12/18) each open the **next** piece (shared levels 1–4; level 4 still keeps ≥ 1 word hidden) — the full sentence shows only on the result page (or a 🔍 after the last reveal, rule 11). Blank = ▢▢▢ keeping the word count visible; labels run "piece 1/4…4/4", then "in full". **V101.475 (owner "เพิ่ม version คำใบ้ภาษาไทยด้วย")**: every pool rule carries a Thai sentence (`th`); it shows under the English one only where that is already IN FULL — the end-reveal cards and a sheet line at level 5 — never on a part-hidden line (a translation would leak the ▢▢▢ words), so the word-by-word reveal itself stays English.
11. **🔍 Peek — 2 per player per game** *(V101.474 owner: every on-screen quota line reads "per game" — อาจเล่นกลางวัน; V101.475 owner "ยังมีคำว่า คืน?": no night/คืน wording anywhere on screen or in the voices — "night" below is design shorthand for one game)*: pick one stock, see its **next hint piece one reveal early**; a used peek is public ("🔍 used" badge), the content is not. **V101.475 (owner "Peek 2 มีแสดงที่ทุก card เลย?")**: the card buttons read just "🔍 Peek" (no number — 7 cards × "·2" read as 2 per card); the one shared quota sits in the round head as "· 🔍 ×2" → "×1" → "×0" (still 2 per game at every round count), buttons faded + disabled when spent. **V101.475 (owner "มีแต่กดเพิ่มจำนวนหุ้น ไม่มีกดซื้อ?")**: the trade buttons carry their words — green "+ Buy" buys 1 share now, red "− Sell" sells 1 now; the middle number is the shares I hold (the bare −/+ read as a quantity stepper waiting for a confirm). **V101.473 (proposal C3)**: on the hint sheet the **just-opened words glow pale yellow ~2 s** (reduced motion: a still highlight), and each stock's line carries its own **mini 🔍 Peek** — the same peek, same count, same conditions as the card button (trade phase only, not paused/read, never past the last piece).
12. End screen reveals the 7 drawn rules in full, on each stock's price graph with the rounds where the rule fired marked — the 15 undrawn rules stay secret (คลังกฎไม่ถูกเฉลย).

### The rule pool (22) — ระบบสุ่มหยิบ 4 ต่อคืน
13. **Shy** 🫣: nobody bought it last round → **+15%**, else **−5%**.
14. **Crowd** 📣: last round buys > sells → **+10%**; sells > buys → **−10%**; equal → 0.
15. **Mirror** 🪞 (names a partner stock at the deal): partner rose last round → **−10%**; partner fell → **+10%**; flat → 0.
16. **Echo** 🔁: repeats its own move of two rounds ago (idle rounds 1–2). *(Read precisely: its own zero echoes the other stocks' average move instead — see Stage 1 changes.)*
17. **Even keel** ⚖️: total shares held (all players) is even → **+12%**, odd → **−8%** (zero counts as even).
18. **Full house** 🏠: every player holds ≥1 → **+20%**; exactly one player holds it → **−15%**; else 0.
19. **Wave** 🌊: **+8%** each round, but after 3 rises in a row → **−20%** and the count restarts.
20. **Loyal** 🤝: no one sold it last round → **+10%**, any sell → **−10%**.
21. **Scarce** 💎: total held ≤5 → **+15%**; total held ≥15 → **−10%**; else 0.
22. **Leader** 🥇: it took the most buys last round → **+12%**; the fewest → **−8%**; else 0 (ties: both count; everything equal = no leader).
23. **Underdog** 🐾: it is the cheapest stock at the close → **+15%**; the dearest → **−5%**; else 0 (ties: no move).
24. **Quiet market** 🤫: fewer than 3 trades in total (all stocks) last round → **+18%**, else **−6%**.
25. **Rebound** ⛑️: it fell last round → **+12%**; it rose → **−4%**; flat → 0. *(Read precisely: its own flat follows the other stocks' average — see Stage 1 changes.)*
26. **Sticky** 🧲: its price did not change last round → **+14%**, else **−4%**.
27. **Copycat** 🐱: copies the biggest % move among the **other** stocks last round, capped at **±12%**.
28. **Contrarian** 🙃: more of the other stocks rose than fell last round → **−10%**; more fell → **+10%**; tie → 0.
29. **Odd rounds** 🎭: **+9%** on odd rounds, **−6%** on even rounds.
30. **Burst** 💥: every 4th round (4, 8, 12, …) → **+25%**; other rounds → **−5%**.
31. **Balance** ☯️: last round its buys = sells with both > 0 → **+16%**, else **−4%**.
32. **Hot streak** 🔥: ≥6 trades on it last round → **+12%**; 0 trades → **−10%**; else 0.
33. **Anchor** ⚓: drifts home — price above 100 → **−7%**; below 100 → **+7%**; at 100 → 0. *(Read precisely: exactly at 100 it leans against the market — see Stage 1 changes.)*
34. **Early bird** 🌅: **+10%** in the first half of the game, **−5%** in the second half.

### The board (public, start of every round)
35. Everyone sees the same board: each stock's price + mini graph, last-round buys/sells, total held, and every player's total wealth and rank. No private info beyond your own cash/holdings detail. **V101.473 (proposal C1, PC ≥ 1200 px + mouse only)**: the modal widens to ~1180 px with a fixed ~260 px **left panel** — the wealth **rankings** top-down for every seat (face · name · wealth, You highlighted, 👑 on a sole leader) + a big **MY CASH** box — while the board takes the right side and the top wealth strip hides (no double). 900–1199 px keeps the V101.472 wide layout; phones and iPads are untouched.

### End of the night
36. After the last round: wealth = cash + shares × closing price · highest wins · equal wealth shares the place (🤝 shared win).
37. End row: podium with faces and totals, **🏆 All-time Top 5** counting only nights won against 🧠 Hard bots, play again / lobby. **V101.473 (proposal C5)**: a "🧩 You cracked n/7 rules" line (the same count as `res c`, rule 38) and a **📤 Share** button — plain text only (Web Share where it exists, else the clipboard): my place, my wealth and cracked n/7 with the player/round counts — **no other player's name, no links, no tracking**. **V101.474 (owner "พยายาม lean เพื่อลด scroll down")**: the verdict line, my place, the 🧩 n/7 chip (full story on hover) and a small 📤 Share merge into **one bar** under the podium (a phone may wrap it to two lines); "The 7 rules revealed" becomes a one-line head; the 7 graphs shrink to 36 px and sit **2-up on a PC ≥ 900 px** (the odd last one full-width) — the 🟡 fired dots still read. The podium and ⬅ Games · ↺ Play again stay as they were; the tutorial's step 8 shows the same lean page.
38. `game_plays`: game `signal`, mode `<n>p-l<lv>-r<rounds>`, score = my final wealth, win `w` on a (shared) win, res = final rank + rules cracked count (`p<place>`, `c<count>`; cracked = seen in full before the end via a late 🔍).

### Bots
39. 🥄 Easy: small random trades, ~40% of rounds idle. 🥄🥄 Medium: momentum — buys last round's biggest riser, sells its own biggest faller. 🧠 Hard: knows **one** stock's rule from the deal (random) and plays it; trades the rest like Medium. No bot ever knows more than one rule.
40. Bots act from the public view only (never the hidden pairing beyond rule 39) and on their own clocks within the 25 s.

### Fairness checks (script-enforced before PR)
41. 10,000 simulated nights: **every rule in the pool of 22 is drawn and fires** (moves a price at least once) across the run; no stock's expected final price explodes past 100× start or pins to the floor in >30% of nights; every rule's average effect stays inside a band (ไม่มีกฎที่ถือแล้วรวยแน่/จนแน่โดยไม่ต้องอ่านตลาด).
42. 🧠 Hard (1 vs 3 Medium) wins 35–60% · Easy vs 3 Medium ≤20% (เกณฑ์เดียวกับ Party Night ที่ผ่อนแล้ว) — วัดเฉลี่ยทั้งคลังกฎ ไม่ใช่ชุดเดียว.

### Shell (มาตรฐานโปรเจกต์)
43. 15th game tile + PC menu + admin chip (`['signal','📈','Signal Market']`, unit 'night') · EN first, TH/KR on hover · 🔒 opens at **LV.4** (อนุมัติ 2026-12-05) · GameKit popup, 🎵 new BGM (ให้เจ้าของเลือกตาม skill BGM), 🔊/❓/✕ **V101.474 (owner "ควรมีปุ่มให้ปิด BGM ของเกมได้ด้วย")**: a 🎵 button in the header toggles the BGM alone (kept as `sgMusic`, kit `spec.musicBtn` — other games' headers unchanged until the owner asks); 🔊 still rules cues + voices.
44. First open = step tutorial (next PR — ร่างสคริปต์แยกให้ ✓ ก่อนอัดเสียง, แบบ Party Night; stage 1 shows the one-page tour) · 📄 Rules one page ~7 lines + voice · keys: `sgTourSeen, sgAnimSeen, sgSound, sgMusic (V101.474), sgRounds, sgStats` (+ the kit's `sgSeats, sgLevel`).
45. No pts / beri · 🌐 friends rooms = stage 2 (own PR, functions/room-signal.js).
49. **(owner 2026-12-05, numbered 49 so the pause rules 46–48 keep their numbers)** Lobby tip at **7+ seats**: one line under the seat/round chips — EN "👥 7+ players · best on an iPad or a PC browser", TH/KO on hover ("ผู้เล่น 7 คนขึ้นไป แนะนำ iPad หรือเบราว์เซอร์บนคอมพิวเตอร์" · "7명 이상은 iPad나 PC 브라우저 권장"); hidden at ≤ 6 seats (`#sg-bigtip`).

### ⏸ Pause (เจ้าของสั่งเพิ่ม 2026-12-05)
46. **Solo vs bots**: a ⏸ Pause button is always available — the round clock, the bots and the prices all freeze; trading is disabled while paused (พักไว้คิด ไม่ใช่พักไว้กดซื้อ); ▶ resumes instantly; no limit on pauses; ❓/📄 while open also pause the clock (เหมือน Party Night). **V101.472 (owner: "เล่นกับ bot ควรมีให้กดหยุดดูกราฟได้")**: the whole board stays on screen while paused — all 7 cards, graphs and last/all/me numbers readable (scrolling works), −/+/🔍 faded + disabled (not hidden), the Paused panel is a thin sticky bar ("⏸ Paused · no trading…" + ▶ Resume) that never covers the cards, and 📜 opens the hint sheet for thinking during the pause. **V101.473 (proposal C4)**: the bar also shows **how long** the pause has run — "⏸ Paused · no trading · tap ▶ to go on · 01:23", ticking mm:ss.
47. **(stage 2 — not in this PR)** 🌐 Friends: any player can **request** a pause → everyone else sees "⏸?" and must approve within **10 s**; the game pauses only when **every player approves**; **no time cap** (เจ้าของ 2026-12-05: พักนานได้ตามต้องการ); it resumes when the requester taps ▶, or — in case the requester is gone — when **all the other players** tap "▶ ขอกลับ", with a 10 s "resuming…" countdown shown to everyone either way.
47①. **(stage 2 — not in this PR)** 🌐 Friends + the V101.472 read break: the next round starts when **everyone taps "พร้อม"**, or after a shared reading cap (เช่น 3 นาที) runs out — whichever comes first. *(ตัวเลขปรับได้)*
48. **(stage 2 — not in this PR)** กันใช้ pause ถ่วงเกม (เสนอ): in friends rooms each player can request **1 pause per night**; a declined request is not used up; the pause screen shows who requested and how long it has run. *(ตัวเลขข้อ 47–48 ปรับได้)*

## The rules page (❓ 📄, 7 lines; voice `signal-voice/t1…t7.mp3` — recorded later)

| # | Line (EN) | Thai (voice) |
|---|---|---|
| 1 | A market of 7 stocks · 12–24 rounds · 25 s each | ตลาดหุ้นเจ็ดตัว เลือกเล่นสิบสองถึงยี่สิบสี่รอบ รอบละยี่สิบห้าวินาทีนะคะ |
| 2 | Start with 500 🪙 · buy and sell any time during the round | เริ่มด้วยเหรียญห้าร้อย ซื้อและขายได้ตลอดรอบค่ะ |
| 3 | Prices move only at the round close · each stock follows its own hidden rule | ราคาขยับตอนปิดรอบเท่านั้น หุ้นแต่ละตัวทำตามกฎลับของตัวเองนะคะ |
| 4 | Hints at 25 · 50 · 75% of the game fill the rule in word by word | มีคำใบ้ตอนหนึ่งส่วนสี่ ครึ่งทาง และสามส่วนสี่ของเกม ค่อยๆ เผยกฎทีละคำค่ะ |
| 5 | 🔍 Peek twice a game · see one stock's next hint early | กดส่องได้สองครั้งต่อเกม เห็นคำใบ้ถัดไปของหุ้นหนึ่งตัวก่อนเวลานะคะ |
| 6 | ⏸ Pause any time · the clock, the bots and the prices wait (no trading while paused) | กดพักได้ไม่จำกัด นาฬิกา บอท และราคาจะหยุดรอ แต่ซื้อขายไม่ได้ระหว่างพักค่ะ |
| 7 | Richest at the end wins · cash + shares × the closing price | จบเกมใครรวยสุดชนะ นับเงินสดรวมหุ้นคูณราคาปิดนะคะ |

*(V101.474: the t5 / a5 voices were re-recorded to "ต่อเกม" — the owner listened and approved; the files were copied in byte-for-byte, never regenerated.)*

## Files

- `public/signal-rules.js` (`window.SignalRules`, module.exports): the deal, the pool of 22 with exact formulas, the price engine, hints/▢▢▢, peeks, wealth/places/shared win, the bots, `view()` that never leaks the pairing; a header comment maps doc rule → code.
- `public/signal.js` (`window.signalOpen`, `window.SG` for tests): kit key `sg` → `#sgModal`; the lobby rounds chips, the trading board, the close animation, the hint sheet, 🔍, ⏸, the end reveal graphs.
- Wiring: three tiles in `index.html` (`sch-signal-btn`, `gs-signal`, `u-signal-chip`), `game-lock.js` (`signal: 4`, ORDER after `mm`), `firestore.rules` (`game_plays` game `signal`), `game-top-rank.js` both copies (wins at `<n>p-l3-r<rounds>`), `game-top.js`, `game-admin.js` (📈 chip, unit night, best = the richest night), `christmas.js` (quiet + no snow in `sgModal`), `game-tablet.js` (`sgModal`), `game-patch-gen.cjs`.

## Scripts that drive it

- `scripts/signal-rules-check.cjs` (no browser): the night shape, the deal, trading limits, deterministic closes, idle rules, %+floor, hints/▢▢▢ at the right rounds, peeks, the end reveal, all 22 formulas, the board view and its leaks, shared win, the bots' blindness, rule 41 over 10 000 nights and rule 42 win rates (`SIGNAL_SIM=1` prints the numbers).
- `scripts/signal-qa.cjs` (the kit harness, 390 × 844 + 320 / 360 px): the 15th tile + hover + 🔒 LV.4 + PC chips; first open = the one-page tour (7 lines); lobby chips incl. rounds; a seeded night driving trade / board / hint ▢▢▢ / peek badge / ⏸ pause (clock + bots frozen, trading disabled, ❓ pauses too) / close / end podium + revealed rules + Top 5 + the `game_plays` row; 320 / 360 px fit.
- Lists of games updated: `games-row-qa`, `game-names-qa`, `game-lock-qa`, `games-section-qa`, `ipad-layout-qa`, `game-patch-check`, the tile counts in `party-qa` / `grid-qa`.

## What usually lies

- **The pairing leaking.** The drawn rule names must never be in `view()` or the DOM before the end; the hint text is the only window, and only at my own level.
- **⏸ that pauses the clock but not the bots (or the reverse).** One loop owns the clock, the bot plan and the close — freezing it freezes all three; trading buttons must disable too.
- **"Same time" with bots.** Bots plan their trades at their own random moments inside the round; they never read my unclosed trades (rules price on the *previous* round).
- **Hints that change the word count.** ▢▢▢ must keep the sentence's word count; the reveal order is drawn at the deal, so a replayed night shows the same blanks.
- **Ties.** Equal wealth shares the place and the win — both have their own asserts.
- Fake `Audio` in tests: voice and music are not heard; the owner listens once by ear (the BGM and t1…t7 files land later).
