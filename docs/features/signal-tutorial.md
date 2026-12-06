# 📈 Signal Market · the step tutorial (signal-anim.js)

Status: **script + voices approved by the owner 2026-12-06** (ร่างเต็ม: games-plan/signal-tutorial-draft.md ของ agent; เสียงอัดผ่าน skill อัดเสียงครูแล้ว — ห้าม regenerate). V101.471, on the shared engine `public/game-tutor.js` (as 🔢 secret-anim.js / 🧊 count-anim.js). Stage-1 game: docs/features/signal-market.md (PR #2592).

## How it opens

- The first open of 📈 waits PAUSED on step 1 with **▶ Start tutorial** (owner rule V101.460 — no auto-play; the tap plays a1 inside it for iPhone/LINE). The kit's `open()` gates it on `sgAnimSeen` (`spec.tutorial`).
- ❓ replays it any time (`K.help` → `spec.tutorial`). **📄 Rules** opens the old one-page ❓ tour (voices t1…t7 untouched); its ▸ Start comes back to the tutorial.
- ✕ / ▸ Play / closing the game writes `sgAnimSeen` — it never comes back on its own.
- **V101.473 (owner "กดบทสอนแล้วไม่มีเสียงสอน")**: the kit's 🔇 never muted the teacher's voice in code, but a muted game misled — so a tap on **▶ Start tutorial / ▸ Try it while 🔇** turns the game sound back on (the user just asked to hear the teacher): sgSound → on, the 🔊 icon repaints and the music returns, ducking under the voice as usual. A browser that still refuses `play()` keeps the engine's silent-timer fallback (caption-paced) — a tap-to-listen nudge for that case lives in the shared game-tutor.js — added there in **V101.474** (🔈 Listen replays the refused line; the silent timer stays as the fallback, see [game-tutor](game-tutor.md)).
- **V101.474 theme A + A2 (owner picked mockups theme-a / theme-a2 — "แยกสามสถานะชัดสุด")**: the tutorial wears its own look so the three states never blur — the **demo** fades the board (saturate .7 · brightness .85; the teacher's highlighted piece stays full colour) inside a 3 px **amber** frame with a "🎓 Tutorial" tag by the game's name; **▸ Try it** goes full colour inside a 3 px **green** frame with a "✋ Try it · not scored" strip above the board; a **real night** keeps the plain theme (no `.sga`, nothing applies). Signal-scoped CSS in signal-anim.js; plain colours, no animation (reduced-motion safe); browsers without `:has()` simply skip the frames.
- While the tutorial is set: signal.js paints `demo.html()`, `log()` returns **null** (no `game_plays` row), a running night is frozen (`frozen()`), and the demo's game buttons are inert outside ▸ Try it (V101.473: including the hint sheet's small 🔍 — live inside ▸ Try it, where it counts as the peek beat).

## A · the demo (8 steps · voices a1…a8, teacher Kore)

A scripted short night with 🤖 Fox · Owl · Cat on the REAL game screens (signal.js paints them from the tutorial's state through `SG._demo`). The demo night **locks the deal** so the picture reads at a glance: **⚡ Energy = 🫣 Shy · 💊 Health = 📣 Crowd** (the other five lock to history rules too — 💻 🤝 Loyal · 🛒 🥇 Leader · 🍜 🤫 Quiet · ✈️ ☯️ Balance · 🎬 🔥 Hot — so close 1 is flat, exactly rule 8).

| step | on screen (highlight) | voice |
|---|---|---|
| 1 | the 7 cards + 500 🪙 (#sg-grid, #sg-cash) | a1 |
| 2 | the teacher taps + and buys ⚡ ×3 — cash down, shares on the card | a2 |
| 3 | the close of round 3: every price at once, **⚡ +15 % up** (nobody bought it in round 2) · **💊 −10 % down** (Fox dumped it) | a3 |
| 4 | the round-3 hint sheet: all 7 sentences with ▢▢▢ | a4 |
| 5 | 🔍 Peek on ⚡ → the "🔍 used" badge (public) + the next piece on the sheet (private) | a5 |
| 6 | she sells ⚡ at 115 — cash up, the wealth strip moves | a6 |
| 7 | ⏸ Pause: the clock, the bots and the prices all stand still | a7 |
| 8 | the end screen: podium + the 7 rules revealed on the graphs (15 stay sealed) | a8 |

Last step: **▸ Play** and **▸ Try it**. **V101.472**: while the tutorial paints, the game’s own ⬅ Games / ↻ Play again row hides (owner: "มี Play กับ Play again ชวนงง") — a REAL night’s end keeps both; and on the very FIRST open (no `sgAnimSeen`) the modal gets `.sga-first`: a dark sheet dims the board (its taps blocked), ▶ Start tutorial pulses above it (owner: "อาจต้องมี animation นำสายตา"; reduced motion = a still glow), and ▶ / ✕ / ▸ drop it at once — never on a replay. Step 3 follows the V101.472 read break (the teacher taps ▶ Next round) and the sheet labels follow the piece-1-from-the-deal reveal (step 4 = piece 2/4 · the peek = piece 3/4). ⏸ ▶ · ⏭ · ↺ · 📄 Rules · ✕ come from game-tutor.js; captions EN with TH + KR on hover; the music ducks under a voice; reduced motion = still and waits too.

## B · ▸ Try it (no score · nothing saved · no game_plays)

A fresh locked night (⚡ = 🫣 Shy), round 4 of 12, the first hint open. No clock runs — a beat left alone for **14 s** counts as a miss (the host routes a `timeout` tap).

| beat | do | miss |
|---|---|---|
| 1 | buy ≥ 1 share — tap + on any card | b1 "ลองกดบวกที่หุ้นสักตัวก่อนหมดรอบนะคะ" · the 2nd miss points at the + button |
| 2 | use the revealed hint: buy or sell **⚡** (📜 opens the sheet, neutral) | b2 "ใบ้บอกว่าหุ้นตัวนี้ชอบตอนเงียบนะคะ ลองใช้มันดูค่ะ" (idle or the wrong stock) |
| 3 | tap 🔍 Peek on any card | b3 "กดแว่นขยายบนการ์ดหุ้นได้เลยนะคะ ไม่เสียอะไรค่ะ" · the 2nd miss the teacher peeks ⚡ with **Next ▸** |
| จบ | "พร้อมแล้ว!" → ▸ Play | — |

## Files

- `public/signal-anim.js` (`window.SGAnim`, `GameTutor.create`): the locked night, the 8 steps, the Try-it stages, the sga CSS.
- `public/signal.js` hooks (minimal): `demo` var · `spec.tutorial` / `spec.after` · `view()`/`log()` guards · `frozen()` holds the night · `SG.buy/sell/peek/hints/sheetEnd/pause/go` route to `demo.tap` · `SG._demo = { set, render, duck, cue, put, resume, tap, view(state) }`.
- `public/signal-voice/a1…a8 · b1…b3.mp3` (owner ✓ 2026-12-06; t1…t7 untouched).
- `public/index.html`: title V101.471 · `signal.js?v=V101.471` · `signal-anim.js?v=V101.471` after signal.js (game-tutor.js already loads earlier).

## Scripts that drive it

- `scripts/signal-anim-qa.cjs`: first open paused (no voice, still) with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1; the 8 steps with a1…a8 in order on the real screens (⚡ up / 💊 down at the close, ▢▢▢ sheet, 🔍 used badge, sell + strip, ⏸, end reveal); demo buttons inert; ⏸ ▶ ⏭ ↺; 📄 Rules = the tour and back; ✕ = sgAnimSeen, the next open = the lobby; ❓ replays; ▸ Try it all 3 beats + the miss hints (timeout b1 + the pointed +, wrong stock b2, timeout b3 + the teacher's reveal with Next ▸); no game_plays during the whole tutorial; 320 px; reduced motion.
- Updated: `scripts/signal-qa.cjs` (opens with `sgAnimSeen` preset; `signal.js?v=V101.471`), the games-row / games-section / christmas seen-key lists.

## What usually lies

- **The tutorial writing a game_plays row.** The kit logs on every render — `log()` must return null the whole time `demo` is set (asserted).
- **A night running under the tutorial.** ❓ mid-night opens the tutorial; `frozen()` must hold the clock, the bots and the prices until ▸ Play.
- **The locked night drifting.** `stateAt(k)` rebuilds from the top so ⏭ / ↺ always land on the same picture; the hint-word order is redrawn for the forced sentences (g.order must match the forced deal's word counts).
