# 💰 Sealed Bid · 👀 Watch bots (V101.562 · voice reactions V101.618)

Status: **ordered by the owner 2026-12-19** — "เริ่มทำเกมต่อไปได้เลย Mode ดูบอท" (start the next game's watch-bots mode); Organizer picked 💰 Sealed Bid. Mockup: `C:\Users\HP\OpenBot\Shared\ux-sealed-watch\sealed-watch-mockup.html`. Text commentary only, **no audio at all** (owner is still comparing Microsoft vs VoxCPM2 for any voice later; watch mode must never play `sealed-voice` or new commentary clips).

Builds on [sealed.md](sealed.md) — the engine (`public/sealed-rules.js`), the bots (`botBid`), the 8 prizes, 💰 25 and the ⭐ +3 bonus are unchanged. This is a spectator seat on the same game, following the watch pattern of [signal-watch.md](signal-watch.md) and [fume-watch.md](fume-watch.md).

Screens (bots only, mock run): [320](img/sealed-watch-320.png) · [390](img/sealed-watch-390.png) · [768](img/sealed-watch-768.png) · [end 390](img/sealed-watch-end-390.png) · [TH 390](img/sealed-watch-th-390.png).

## How to get to it (user POV)

1. Games ▸ **💰 Sealed Bid** (LV.5, as before) ▸ the lobby.
2. Pick the usual options — 👥 **3–6 players**, 🥄 **Easy / Medium / Hard** (remembered as `sbSeats`, `sbLevel`) — and, for watching only, the row **"👀 Watch · bot levels"**: **🥄 As picked** (every bot at the 🥄 level above) or **🎲 Mixed** (Easy, Medium and Hard bots at one table, kept as `sbWatchMix`).
3. Tap **👀 Watch bots** (Thai: **👀 ดูบอทเล่น**), the full-width button under the levels. The run starts at once with **every seat a bot** — you do not play. Tapping the small **👀** in the top-right corner of the 💰 Sealed Bid game card (phone row or PC Games) jumps straight into the same watch run, skipping the lobby and the tour/tutorial.
4. The watch screen, top to bottom:
   - the head (**👀 Watch · 💰 Sealed Bid** / **Round n/8**)
   - the control row: **⏸ Pause/▶ Resume · 1x · 2x · 4x · ⏭ Next · ⏩ Result**
   - the **🎙️ narrator box** above the board: the line now — English lead, Thai underneath, Korean on hover — and the 2 lines before it
   - every bot's seat (face, name, 💰 chips, ⭐ stars, ⏳ → ✅ when sealed → 🔓 when opened)
   - the prize card (⭐ stake, next prize / last prize, any roll-over)
   - the envelopes: 🔒 while sealed, 💰 value as each opens, lowest bid first
   - the result line when all are open (🏆 winner and what they paid · 💥 tie at the top pays and rolls over · nobody bid)
5. The run plays by itself, beat by beat, through all 8 prizes: **prize → each bot seals an envelope → each envelope opens (lowest bid first, highest last) → result → next prize**.
6. The end page: the winner line, the ranking table with 💰 left, ⭐ final and the ⭐ +3 bonus, then **👀 Watch again** and **▸ Play it yourself** (plus **⬅ Lobby**).

## Rules (กติกา) — each line is checked by a script

### The watch match

W1. **Every seat is a bot.** The table has exactly the picked 3–6 seats: Baron, Duchess, Broker, Collector, Heiress and Magnate for a 6th seat, all at the picked 🥄 level. No seat is "You" / "คุณ", no seat is lit as "me", and no seat shows my face.
W2. **Same options as play.** Seats 3–6 and 🥄 Easy / Medium / Hard as picked; **👀 Watch · bot levels** offers **🥄 As picked** (every bot at the 🥄 level above) or **🎲 Mixed** (kept as `sbWatchMix`; whenever there are ≥ 3 seats the table has all three levels, one level per seat cycling Easy · Medium · Hard).
W3. **Same game.** The run uses the same `SealedRules` engine and the same bots (`botBid`) — 8 prizes ⭐ 1 1 2 3 3 4 5 6, 💰 25 each, 20 s is replaced by the watch beat but the bids are the engine's, top bid wins and pays, a tie at the top pays and rolls over, nobody bid rolls over, ⭐ +3 for the most 💰 left, most ⭐ wins.
W4. **It runs by itself, beat by beat.** Each round is `2n + 2` beats:
   1. **prize** — the round opens: Round n/8, the prize and stake, the next prize (or last prize), any roll-over;
   2. **seal** — one bot per beat seals one envelope (`R().bid`), n beats; the sealed amount is not told yet;
   3. **open** — one envelope per beat, n beats, **lowest bid first** (tie: lower seat first); the value is named when it opens;
   4. **result** — who won and pays, or the tie at the top and the roll-over, or nobody bid; then the next prize starts.

   After the 8th result the end beat shows the result page. A beat lasts 2.2 s at 1x, 1.1 s at 2x and 0.55 s at 4x.
W5. **Controls.**
   - **⏸ Pause** stops the beats and the timer; **▶ Resume** goes on. The button shows ▶ and is lit while paused.
   - **1x / 2x / 4x** set the speed (kept as `sbWatchSpeed`, default 1x) and can change at any time, even while paused.
   - **⏭ Next** plays one beat now, even while paused.
   - **⏩ Result** plays the rest of the run at once and shows the end page.
   - Every control is at least 44 px tall.
W6. **Entry points and lock.** The lobby's **👀 Watch bots** (`#sb-watch`) starts a watch run. The game cards carry a small round **👀** in the top-right corner — phone `#sch-sb-watch`, PC `#gs-sb-watch`, sibling of the card button, `data-game="sealed"`, `onclick="event.stopPropagation();sealedWatch()"`, label `Watch bots · ดูบอทเล่น · 봇 관전` — and `sealedWatch()` skips the lobby, tour and animated tutorial to start the watch run at once. A locked game (`GameLock.locked('sb')`) hides its 👀 (`.gl-lock + .gw-watch`) and `sealedWatch()` returns without opening; tapping the card itself still opens the normal lobby as before.
W7. **No music and no cues; only the 4 voice reactions (V101.618, see V1–V6).** Watch mode plays no cues and no background music: no `AudioContext` is created, starting a watch run stops any music, and the play tour clips `sealed-voice/t1…t5.mp3` never play. The only sound is the short voice reactions `sealed-voice/w1…w4.mp3` below. *(V101.562–V101.603: no audio at all.)*
W8. **Nothing is saved.** `render()` skips `GameLog.see` in watch mode (no `game_plays` row: no score, no res, no win/loss), `record()` is never called (the 🏆 "won X of Y" `sbStats` count stays as it was), no `awardAct`, no Firestore write, no points or beri, no 🏆 Top 3 / Top 5 board.
W9. **Fits a phone.** At 320 and 390 px the narrator box sits above the board (in the page flow, never sticky/over the board), the controls, box, seats and prize card fit on screen without scrolling, and nothing scrolls sideways. At 768 px the same layout: one column inside the modal.

### The narrator

C1. **One text voice in the box** (`.sb-wbox.lang-no-toggle`, so the site's EN mode does not hide the Thai): the current line is English lead (`<p class="en" lang="en">`) with the Thai line underneath (`<small class="tth" lang="th">`) and Korean in the `title` hover; the 2 lines before stay under it in the same EN + TH + KO pattern. No separate analyst voice and **no audio**.
C2. **Real game numbers only.** Lines name the real round, prize/stake, next prize, roll-over, bot names, how many sealed, each opened bid, who won and what they paid, who tied and paid, what rolled over, and at the end the winner with ⭐ and the most 💰 left with ⭐ +3 — all read from the engine's state.
C3. **No spoilers.** A seal beat only says that the bot sealed an envelope (not the amount); each bid value appears on its own open beat, lowest first, highest last.
C4. **The narrator follows the site's language switch** for the interface labels (buttons, end page, lobby watch row): English by default, Thai when `body.lang-th-on` is on; a `lang-changed` event redraws an open watch screen and every line already shown. The commentary line itself always keeps English lead + Thai underneath + Korean on hover.

### 🎙️ Voice reactions (V101.618 · K68)

Owner 2026-12-23 (K68, after listening to both systems): "เสียงผู้ชาย ms เสียงผู้หญิง vox" — Max (male) is Microsoft `th-TH-NiwatNeural`, Mai (female) is VoxCPM2 (the K02 v3 voice); "ทำเป็นฉบับร่าง 1 เกมก่อน" — a draft in one game first. Owner 2026-12-23 ~22:15 after the preview file: "ผ่าน" and "ขึ้นเมื่อทดสอบผ่านครบ" → released as V101.618. Sealed Bid is the one: it is the only one of the six K68 games (blind, carry, house, midnight, party, sealed) with a 👀 watch-bots mode. Two systems are mixed **per speaker** by the owner's choice (the old no-mixing rule is about Gemini TTS vs Botnoi). Lines drafted by Gemma on the Mac (K68 RESULT); they are spoken only, not shown in the narrator box.

| file | speaker · system | line | when |
|---|---|---|---|
| `w1.mp3` | Max · Microsoft | มาดูซิจะเปิดเจออะไรครับ | odd rounds: the first envelope opens |
| `w2.mp3` | Mai · VoxCPM2 | ลุ้นมากตอนเปิดซองค่ะ | even rounds: the last envelope opens |
| `w3.mp3` | Max · Microsoft | ยินดีด้วยที่ประมูลได้ครับ | a result with a winner |
| `w4.mp3` | Mai · VoxCPM2 | เสียใจด้วยที่ประมูลแพ้ค่ะ | a result with a tie at the top (the tied bots pay and get nothing) |

V1. **Odd lines Max (Microsoft), even lines Mai (VoxCPM2)**, in the order above; a result where nobody bid has no voice.
V2. **One clip at a time.** A new clip stops the one playing; ⏸ Pause, ⬅ Lobby, ✕ and ▸ Play it yourself stop it; ⏩ Result skips to the end without speaking; ⏭ Next speaks the beat it plays, also while paused (a tap = you want to hear it).
V3. **Mute.** A 🔊 / 🔇 button in the watch header (`#sb-wsnd`, ≥ 44 px) uses the game's own sound switch `sbSound` (the lobby 🔊): 🔇 = no clip plays, and turning it off stops the clip now. The page hidden (another app) = no clip.
V4. **Level.** The 4 clips are set to the same loudness (−19.4 ± 0.1 LUFS, peaks ≤ −3 dBFS) so the two systems do not jump; mono 64 kbps, each ≤ 20 KB.
V5. **Nothing else changes.** Play mode, the tour voice `t1…t5`, the tutorial `a*/b*/p*`, the other games' voice folders and the narrator text are untouched; nothing is saved (W8).
V6. **Same at every speed.** At 2x / 4x a beat is shorter than a clip; the next clip cuts the previous one.

## End page

E1. The ranking table lists every bot best first (🥇🥈🥉 / place), with 💰 left, ⭐ final and the ⭐ +3 bonus for the most 💰 left, same rules as play (a tie on ⭐ at the top is settled by 💰 left and a note says so). Below it are **👀 Watch again** (`#sb-wagain`), **▸ Play it yourself** (`#sb-play`, starts a normal game with you at seat 0) and **⬅ Lobby**.

## รอเจ้าของเลือก (defaults until the owner picks)

These details were not fixed by the order; each follows the closest Signal / Fume behaviour and can be changed in one place later:

- **6th watch bot** is `Magnate` (pixel `2431205`), added after the 5 play bots so play mode's seats are unchanged.
- **Opening order** is lowest bid first, highest last (more suspense); tie opens by lower seat.
- **Beat length** is 2.2 s at 1x (Signal line pace 2.6 s, Fume beat 2.6 s).
- **Single narrator** (no 🎙️ Max + 📊 Mai style pair); text only, no voice.
- **Commentary box** always shows EN lead + Thai underneath + KO hover (like Signal's booth); interface labels switch EN/TH with the site switch (like Fume).
- ~~**No sound button** in the watch header; watch is silent.~~ V101.618: 🔊 / 🔇 in the watch header for the 4 voice reactions (V3).

## Scripts that drive it

- `scripts/sealed-watch-voice-qa.cjs` — V1–V6: the moment → clip map over full runs (odd = Microsoft Max, even = VoxCPM2 Mai), one clip at a time, pause / lobby / skip stop or skip, 🔇 = none, files exist ≤ 20 KB, other games' voice folders and `t*.mp3` untouched.
- `scripts/sealed-watch-qa.cjs` — on the real `index.html` through Playwright: lobby **👀 Watch bots** + 🥄 As picked / 🎲 Mixed (`sbWatchMix`), 3–6 bot seats (all bot names/faces, no "You"/"me"), every watch control ≥ 44 px, pause freezes / resume continues / next steps while paused / speed chips 1x 2x 4x kept as `sbWatchSpeed` / ⏩ Result jumps to the end, full beat flow (prize → one seal per beat → one open per beat lowest first → result → next round) for all 8 rounds, end page ranking with 💰 + ⭐ +3 + Watch again + Play it yourself, Watch again restarts, Play it yourself opens the normal game, EN default / TH via `toggleLang('th')` and `lang-changed` redraw, narrator box above the board and no sideways scroll at 320 / 390 / 768, **zero Audio/AudioContext calls** with `sbSound` on, no `GameLog.see` / `db` / `awardAct` / `sbStats` writes. `SEALED_WATCH_SHOTS=<dir>` saves the screens (EN + TH at 320 / 390 / 768).
- `scripts/watch-bots-card-qa.cjs` — updated for **3 watchable games** (Signal, Fume, Sealed): 6 👀 buttons (phone + PC), top-right corner, 44 px tap area, lean heights, clear of icon/name/room count/NEW, separate tap starts watch directly (Sealed skips lobby/tour/tutorial), card tap still opens the normal game, locked hides 👀 and `signalWatch/fumeWatch/sealedWatch` refuse, one TH/EN/KO label, Tab order, focus ring, light skin on a dark-mode phone.
- `scripts/sealed-qa.cjs`, `scripts/sealed-rules-check.cjs`, `scripts/sealed-anim-qa.cjs`, `scripts/sealed-try-qa.cjs`, `scripts/sealed-online-qa.cjs` — play mode unchanged and still green.
- `scripts/game-lock-qa.cjs`, `scripts/games-row-qa.cjs`, `scripts/games-section-qa.cjs`, `scripts/game-names-qa.cjs`, `scripts/game-patch-qa.cjs`, `scripts/update-version-qa.cjs` — card / lock / list / version checks.

## What usually lies

- **The lock key is `sb`, not `sealed`.** `GameLock` names the game `sb` (NEED, ORDER); `GameLock.locked('sealed')` is always false and would let a locked player watch.
- **A watch run that survives ✕.** `stop()` (✕, ⬅ Lobby, opening the game, ▸ Start) drops `ui.watch`, so the next open is the normal lobby / game, not a frozen watch screen.

- **"You" sneaking back in.** `seats()` draws seat 0 as `You` with my face; in watch mode seat 0 must be a bot's name and its own face, and no row is highlighted as me.
- **A game_plays row from a re-render.** `render()` logs through `GameLog.see`; watch mode must skip it on every draw, including the end page, and never call `record()`.
- **Audio sneaking in from the play engine.** `cue()` / `music()` / `seal()` / `reveal()` belong to play mode; watch mode reuses only the engine (`SealedRules.bid/next/botBid`) and must not start the bgm, create an `AudioContext`, or play `sealed-voice/t*` (only `w1…w4`, V1–V6). A clip still talking after ✕ / Lobby / ⏸ is the V101.618 trap: `stop()` and ⏸ must end it.
- **A bid revealed while sealing.** The engine resolves as soon as the last bid is placed; the narrator must keep the value hidden until that bot's open beat.
- **A timer that keeps running after ✕ / Lobby / Watch again.** Beats run on one watch timer that stops with the screen and with ⏸; resuming continues from the same beat.
- **A commentary box that covers the board on a phone.** It stays in the page flow above the seats and prize card; never sticky or floating.
- **English only after switching TH.** The watch labels/end page read `body.lang-th-on` and redraw on `lang-changed`; the commentary lines are stored as EN + TH + KO triples, never built once in one language.
- **A stale GameLock on the card.** The 👀 button is hidden while the sibling card has `gl-lock`, and `sealedWatch()` itself checks `GameLock.locked('sb')`.
