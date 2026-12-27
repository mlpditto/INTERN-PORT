# 🌙 Midnight Market · practice (V101.402 · clear table V101.403)

Owner 2026-11-29. Plan: `docs/VAULT-SWAP-PLAN.md` (OneDrive copy, untracked; draft name "Vault Swap"). It borrows a game-show mechanic (swap face-down cards, guess what the buyer wants, a secret partner) but uses our own name, a heist-film mood and our own drawings — no name, character or picture from a show or a film.

Owner picks:
- heist mood; name **Midnight Market** (the owner asked for the show's name; we do not use it)
- secret partner: the two totals are **multiplied**
- rooms (PR 2): 3–9 people, 🤖 fill up to 4. Owner 2026-12-26: the friends cap is 9. The fill to 4 stays.
- screen A, the dark table (`mock-vault/vault-swap-mockups.png` in the agent workspace)

Entry points: the 8th tile in the games row (🌙 Midnight) and 🌙 in the PC 🎮 menu. With 8 games the phone row is 2 rows of 4 (it was one line of 7) — owner pick A, 2026-11-29 (options A 2 × 4 / B one line of 8 / C one line that scrolls, `shots-midnight/midnight-market-real.png` in the agent workspace).

Files:
- `public/midnight-rules.js` (`window.MidnightRules`, and node `require`): the rules, pure. The dice are one number in `g.rs`, so a seed always deals the same game and the future room referee can store a game and go on.
  - It also keeps what every seat can know (`g.know`) from the public swaps, and holds the bots.
- `public/midnight.js` (`window.MM`, `window.midnightOpen`): the screens, the bots' clock, the CSS, the tour and the sound cues (made in the phone, no audio files).
- Voice: `public/midnight-voice/t1…t5.mp3` — Google Cloud Text-to-Speech, Gemini TTS `gemini-2.5-flash-tts`, voice **Kore** (the same as 🪞), 40 kbps mono, 8–12 s each.

## Rules

- 4–9 seats (you + 3–8 🤖 in practice the chips stay 4–7; a friends room can hold 9). The deck is **seats + 4** cards:

  | Seats | 💎 Jewels | 🪙 Gold | 🖼 Art | 📡 Tracker |
  |---|---|---|---|---|
  | 4 | 5 6 | 3 4 | 1 2 3 | −3 |
  | 5 | 5 6 | 3 4 | 1 2 3 | −3 −2 |
  | 6 | 5 6 | 3 4 5 | 1 2 3 | −3 −2 |
  | 7 | 5 6 | 3 4 5 | 1 2 3 4 | −3 −2 |
  | 8 | 4 5 6 | 3 4 5 | 1 2 3 4 | −3 −2 |
  | 9 | 4 5 6 | 3 4 5 6 | 1 2 3 4 | −3 −2 |

  Deck C, V101.403 (owner pick 2026-11-30). The first deck had 4 kinds (💵 Cash 1 2) and 📡 −6 −4 (−5 at 4 seats).

- 3 heists. A heist: one card each, face down (you see yours); 3 cards at the 🕴 Fence; 1 in the 🗑 Bin.
- Everyone **must swap twice**: ➡ pass 1 clockwise from the starter, ⬅ pass 2 the other way round.
- You swap with another player's card, a Fence slot or the Bin. Everyone sees who swapped with what, never the faces.
- 📡 in your hand: you may only swap with a player. When somebody takes a 📡 from you on their turn: **+3** at once.
- 👁 once a game, on your turn: look at one Fence slot or the Bin.
- 📊 All cards turn. Loot scores its number × the Fence cards of its kind (none: 0). A 📡 scores its minus number.
- The holder of the biggest 📡 starts the next heist; nobody holds one: the next seat.
- 🤝 One ring of secret partners through all seats. **You know your partner; you do not know who has you.**
- Final = your total × your partner's total. Most wins; a tie goes to the higher own total.

Ours, not from the show (the agent's drafts, the owner may change them): the deck per number of seats, the free 👁, who starts when no 📡 is in a hand, the tie rule, and that you know your partner (it gives a reason to protect somebody even against bots).

## Screens

- **Lobby**: one English rules line (Thai + Korean on hover), 👥 4–7, 🤖 🥄 1–3 (kept as `mmSeats`, `mmLevel`), ▸ Start.
- **Table**: the queue strip (➡ 1 / ⬅ 2, the face in turn ringed, done ones faded); the dark table with 🕴 FENCE BUYS (3) + 🗑 BIN (1) and one card per other seat with its face badge, name and what it last swapped with; the last swap in one line; your card large with ⭐ total, 🤝 partner and 👁 Peek.
  - Your turn: tap a card → `⇄ Swap with …`. There is no skip. Cards you may not take are faded.
  - A small tag on a face-down card = a card you know (you held it, or you looked). It moves with the public swaps.
- **📊 Reveal**: Fence + Bin turned, one row per seat (best first): note (`🖼 ×2`, `no buyer`, `+3 📡`, `starts next`), the card, the points.
- **Result**: the ranking, each row `total × partner's total = final`; ↻ Again.
- **❓ Tour**: one page, 5 lines (English, the Thai line the voice reads under it), read aloud line after line; rules only, no tactics.

## V101.403 · the clear table (owner pick E1)

Owner 2026-11-30, after playing the live game: "ไม่ค่อยเข้าใจความหมาย · ไม่มีตัวแสดงเวลานับให้ตัดสินใจ · ควรแสดงให้ทราบว่าใครเป็น buddy", then "ใช้ You · ปรับสีให้ต่างจากคนอื่น แต่ให้สีเชื่อมกับ Buddy". Options A–D and E1–E3 were drawn on the real screens (`mock-midnight-clarity/`, `mock-midnight-clarity2/` in the agent workspace); the owner picked **E1, no confirm sheet, 45 s, auto swap at time out**.

- **Colours**: YOU = teal `#0d9488`, solid — the "You" pill in the queue, the ring and the YOU caption of your card, your rows. Your 🤝 buddy = the same hue as an outline — its card (with a 🤝 corner), its name, its rows. Everyone else stays neutral; gold is still "the card you tapped".
- **Words**: seat 0 is always "You". "Buddy" replaces "secret partner". 💼 BUYER WANTS / BUYER BOUGHT replaces 🕴 FENCE BUYS (the 🕴 glyph was unreadable on some phones); the Thai hover and the voice still say นายหน้า. The 🗑 BIN is dashed red.
- **The turn box** (under the table): `Your turn · swap n of 2` + the seconds and a bar, or `<name> is choosing…`; the small line is the last swap as a sentence (`Tul swapped with Buyer 3`, `Mint took your card`).
- **The sum** `You ⭐ a × 🤝 buddy ⭐ b = a·b`: beside your card, under the reveal (`so far`), on top of the result. The result's big line is your place (`#3 of 7 · 🏆 Nan`, or `🏆 You win`).
- **The clock**: 45 s for each of your swaps (bots answer in under a second). ❓ pauses it. At 0: the card you tapped is swapped; nothing tapped → the Bin; a 📡 in your hand (players only) → a player at random. The lobby says `⏱ 45 s a swap · time out = auto swap` before the game. The box then shows `⏱ You swapped with …`.
- Small phones: under 360 px the queue faces shrink; under 620 px tall the table tightens. 7 seats fit 320 × 568 without scrolling.
- Not done (owner agreed): the confirm sheet (tap → ⇄ Swap is the confirmation), the steps rail.
- **Balance (same release)**: the owner's result screen showed a winner with 0 and almost everyone else below zero. 8000 mixed-level bot games a deck, final = own × buddy:

  | Deck | Avg total a player | Winner ≤ 0 | Players with a minus final |
  |---|---|---|---|
  | first: 4 kinds, 📡 −6 −4 | 0.8 | 9 % | 42 % |
  | B: 4 kinds, 📡 −3 −2 | 3.0 | 7 % | 30 % |
  | **C: 3 kinds, 📡 −3 −2** | 5.2 | 2 % | 23 % |
  | D: 3 kinds, one 📡 −3 | 6.7 | 2 % | 14 % |

  Owner: deck **C**, the final stays own × buddy. Kept in reserve if the game still feels gloomy: "the buddy only lifts" (own > 0 → own × max(1, buddy), else own): winner ≤ 0 in 0 %, minus finals 14 %. A floor at 0 was turned down (37 % of the players end on 0).

## 🤖

- 🥄 swaps at random. 🥄🥄 takes the card worth most to itself from what its seat knows (and sometimes peeks). 🥄🥄🥄 always peeks and weighs its partner's card through the product.
- In 6000 mixed bot games the first place goes to 🥄 14.7 %, 🥄🥄 17.9 %, 🥄🥄🥄 21.9 % of the time: the partner draw keeps luck in the game.

## Data

- `game_plays`: game `midnight`, mode `<seats>p-l<level>`, score = your final, win `w` when you rank first, `res` = your points per heist. `firestore.rules` lists the game — **deploy the rules by hand**. Admin 🎮: a `midnight` chip (admin V102.716).

## QA

- `scripts/midnight-rules-check.cjs`: decks, deal, two passes, 📡, 👁, knowledge, reveal, starter, partners, final, 3000 bot games.
- `scripts/midnight-qa.cjs`: the real page — tile + menu, tour + voice files, lobby, only your card shows, tags, must swap, 📡, 👁, reveal, result, `game_plays`, 7 seats on 320 × 568 and 360 × 640 without scrolling.

## 🌐 Friends — the room referee (functions only)

Owner 2026-11-30: "ห้องเล่นกับเพื่อนของ Midnight Market (3–7 คน เติมบอทให้ครบ 4)". Owner 2026-12-26: the same room holds up to 9. Live rooms only, as 🪞 and 🪨.

- `functions/room-midnight.js` — game `midnight` in the `roomAct` callable (`functions/room-act.js` lists it). `functions/midnight-rules.js` is a copy of `public/midnight-rules.js`; the check fails when they differ.
- **Seats**: 3–9 people (`MIN_PEOPLE` stays 3), 🤖 fill the table up to 4 (`MIN_SEATS`) so the ring of buddies stays a secret; a 🤖 plays at 🥄🥄.
- **Who sees what**

  | Doc | Holds | Read by |
  |---|---|---|
  | `rooms/{id}` `.g` | the queue (`first`, `pass`, `ti`), `log` (who swapped with what, `bonus`, `auto`), totals, 👁 left; at 📊 also `at` + `res`; at the end `partner` + `final` | the players |
  | `rooms/{id}/secret/deal` | every card (`at`), what each seat knows (`know`), the ring (`partner`), the dice (`rs`) | nobody |
  | `rooms/{id}/hand/{login}` | `seat`, `card`, `know` (cards I held or looked at), `partner` (my buddy's seat), `peek`, `heist` | that player |

- **Actions**: `create` · `join {code}` · `cancel` (host, lobby) · `start` (host, 3+ people) · `swap {to}` · `peek {key}` (my turn, a Buyer slot or the Bin, once; the clock does not restart) · `next` (host, at 📊) · `claim` (anyone, after the deadline) · `resign`.
- **Clock**: 45 s a swap; after it a `claim` swaps for the seat in turn — the Bin; holding a 📡 (players only) a player at random — and the log entry carries `auto`. 30 s at 📊, then a `claim` goes on without the host.
- 🏳 `resign` turns the seat into a 🤖; the last person leaving ends the room (`result.reason: 'left'`).
- No Firestore rules change (`rooms`, `secret`, `hand` are already covered). **Deploy by hand**: `firebase deploy --only functions:roomAct`.
- QA: `scripts/room-midnight-check.cjs` (the referee on an in-memory Firestore; 300 rooms played by the clock alone).

## 🌐 Friends — the screens (V101.404)

- Lobby: `🤖 Practice │ 🌐 Friends` (`MM.online`). Friends shows `👥 3–9 · 🤖 fill to 4 · ⏱ 45 s a swap`, my rooms, `＋ New room · ⚡ live`, and a box for a 4-digit code.
- Waiting room: the code, who is in, 📤 Invite (LINE share target, else the system share sheet, else the clipboard; the link is `?mm=<code>`), `▸ Start · needs 3` for the host, ✕ Close room.
- `public/midnight-online.js` (`window.MMOnline`) listens to `rooms/{id}` and `rooms/{id}/hand/{login}` and gives `midnight.js` **the game as I may see it, turned so that my seat is seat 0** (`MMOnline.view()` → `{ g, ui }`). The table, the reveal and the result are therefore the same code and look as practice: You + buddy colours, the turn box, the sum.
  - Faces come from the room (`px` pixel face, else the LINE picture, else the initial; 🤖 for a bot).
  - Taps go to the room: `swap` (the key is turned back to the room's seats), `peek`, `next`.
  - The seconds are the room's deadline, on every phone (also in `<name> is choosing…` and at 📊 for the players who wait on the host).
  - Time out: my phone sends the card I tapped; with nothing tapped it asks the room to swap (the Bin). A waiting phone asks the same 1.5 s + 0.7 s × its seat later, so a closed phone never stops the table.
  - Top bar in a game: 🏳 leaves (a 🤖 takes the seat), ✕ goes back to the rooms (the game goes on). A finished room ends with ⬅ Rooms.
- `game_plays`: game `midnight`, mode `live`; the clock for the admin runs from the first screen of the room, one doc at the end.
- QA: `scripts/midnight-online-qa.cjs` — three phones through the real referee on an in-memory Firestore (`MM_SHOTS=<dir>` saves proof pictures).

## Next

- 💎 bets or a 🏆 board for the rooms, if wanted.


## 🏆 Top 5 (draft for the owner, 2026-12-12)

Owner 2026-12-12 (via HP-Personal Organizer): "เพิ่มกระดาน 🪞 Memory Fracture และ 🌙 Midnight Market แบบนับจำนวนเกมที่ชนะ". Draft rules, waiting for approval:

## How to get to it (user POV)
- Open 🌙 Midnight from the games row. Under the title, one 🏆 line like 💰 🃏 🎲: three faces with 🥇🥈🥉 and their wins, plus "คุณ #n" once you count.
- Tap the line: the board opens (สัปดาห์นี้ │ ตลอดกาล, Top 5). Tap again: it folds. In 🤖 and 🌐 Friends.

## What counts
- M1 A **win** = you rank first at the end (as now) against **🧠 Hard bots** (mode `<n>p-l3`) or in a **🌐 room** (mode `live`) — the same rule as 💰 🃏 🎲 🎪.
- M2 Easy / Medium wins do not count. A shared first place counts (as 💰).
- M3 More wins = higher; a tie goes to who reached it first; the week starts Monday 00:00 Bangkok.
- M4 Older plays in `game_plays` count from day one. The admin 🏆 อันดับ for 🌙 follows the same rule.

## Scripts that drive it
- `scripts/game-top-qa.cjs`: M1–M3 in node (board `midnight`); the 🏆 line in the 🌙 lobby with a fake `gameTop`.
- `scripts/midnight-qa.cjs`: the line fits a 320 × 568 lobby.
- **🎧 Podcast (V101.568, owner 2026-12-20, as 🎲 House Rule):** a lobby button `#mm-pod` (`🎧 Podcast · 5:09`) plays `public/midnight-voice/podcast.mp3` (Thai, 48 kbps mono, 24 kHz); the next tap pauses; the music ducks under it; ▸ Start, ❓ and ✕ stop it. No seek bar. It loads only on the first tap. `scripts/midnight-qa.cjs` checks it with the fake `Audio` (not by ear).
  - **V101.621 the episode (owner 2026-12-24: "ลงแบบไม่มีผู้ชายไปก่อนใน Project"):** K50 `midnight-v9-no-male` (one woman's voice all the way, VoxCPM2, music at the start and end, 5:09; source 192 kbps, MD5 a2a72bfa…, −16.6 LUFS, re-encoded to 48 kbps mono → 1.86 MB, −17.0 LUFS). It replaces the NotebookLM Audio Overview (5:15), which stays in git history (commit c44280a8). **v10 swap:** overwrite `podcast.mp3` and change the one line `var POD = { src: 'midnight-voice/podcast.mp3?v=…', len: '…' }` in `public/midnight.js` (new `?v=` so phones do not play the cached file), then the length in `midnight-qa.cjs`.
- **🎧 on the card (V101.622, owner pick A 2026-12-24: corner 🎧 on the 🌙 card in the Games row + a now-playing bar at the bottom):**
  - How to get to it: the 🎮 Games bar (phone, unfold it) or the PC 🎮 Games card → the small 🎧 on the 🌙 Midnight card (phone top-left, PC top-right). Tap = play, tap again = pause. The game does not open.
  - P1 The 🎧 is its own button next to the card button (like 👀), 22 px seen, 44 × 44 tap area, inside the card, clear of 🌙, the name and the room count. aria-label + title: "Listen to the podcast · ฟังพอดแคสต์วิธีเล่น · 팟캐스트 듣기"; aria-pressed follows play / pause.
  - P2 Nothing loads before the first tap (the same `POD.src`, so the v10 swap is still the one `POD` line).
  - P3 Taps anywhere in the 44 px area (centre and its 4 corners) play / pause and never open the game; a tap on the card away from it opens the game as before.
  - P4 A bottom player shows while it is on: 🌙 Podcast (+ · ฟังวิธีเล่น / · 게임 방법 from 360 px), time `1:12 / 5:09`, a thin progress line, ▶ / ⏸ and ✕ (44 px, 3-language aria-labels). It sits left of the ➕ tab with an 8 px gap or more, same bottom line, max 440 px wide on PC.
  - P5 While it shows, the page gets 84 px of room at the bottom, so the last line can scroll above it.
  - P6 EN / TH / KR: the name is never cut; under 360 px it is just "Podcast" (the second language stays in aria-label).
  - P7 One Audio for the card and the lobby button, so they never play at once. Opening 🌙 while it plays **keeps it playing** (the lobby shows ⏸ Podcast and controls the same audio; the bar hides while the 🌙 window is open). ▸ Start, ❓, 🌐 Friends and ✕ pause it as before; the first open (animated tutorial not seen yet) pauses it, so the tutorial voice is alone. Back on the hub the bar shows again, paused where it was.
  - P8 ✕ on the bar pauses and hides it (the room at the bottom goes); the end of the episode hides it too; 🎧 brings it back.
  - P9 A locked 🌙 (below LV.4) shows no 🎧, like 👀.
  - Script: `scripts/midnight-pod-card-qa.cjs` (fake Audio, 320 / 390 / 1024). Not covered: another game's own sound started while the bar plays is not paused by it.
- **🎧 lean + float (V101.623, owner 2026-12-24 after seeing the V101.622 bar live: "Podcast ปรับให้ lean และ float ย้ายตำแหน่งได้"):** the bottom bar of P4–P6 becomes a small floating pill; P1–P3 and P7–P9 stay.
  - F1 A pill ≤ 150 × 48 px: ▶/⏸ (44 px) inside a progress ring · `🌙 1:12` (time so far) · ✕ (28 px seen, 44 × 44 tap). The name and the full time `1:12 / 5:09` are for screen readers (region aria-label, progressbar aria-valuetext). It first sits bottom-left, 8 px from the left and 20 px from the bottom, the same line as the ➕ tab. The page gets no extra bottom room any more.
  - F2 Drag it with a finger or the mouse, from anywhere on it. A move of 8 px or more is a drag; less is a tap. A drag that starts on ▶/⏸ or ✕ does not press it.
  - F5 It stays 8 px inside the screen and its safe areas (notch, home bar), and 20 px above the bottom edge.
  - F6 Dropped on the ➕ tab, it moves above it, or else to its left. This uses the tab's resting place, also while the tab has slid away on scroll.
  - F8 Keyboard: the pill is in the tab order (Tab, then ▶/⏸, then ✕); the arrow keys move it 16 px, Shift + arrow 64 px. aria-description (EN · TH · KR) says how to move it.
  - F9 Turning the phone or resizing keeps it on screen and off ➕, on the same side. Turning back puts it where it was.
  - F10 The place is remembered in `localStorage.mmPodPos` (new key: `{"x":0–1,"y":0–1}`, fractions of the free room). It is used after ✕ and 🎧 again, and after a reload.
  - F11 With the 🎄 theme on the hub, the pill is above the snow (z 2147483001 over 2147483000). While a game is open the snow hides (`html.xm-game`), and the pill goes back to 9998, under game windows.
  - F12 🎧 on the card no longer shrinks while pressed (it darkens instead). The shrink also shrank its 44 px tap area, so a press near the edge of that area lost the tap with a mouse.
  - Scripts: `scripts/midnight-pod-float-qa.cjs` (normal motion, mouse + real touch events, 320 / 390); `midnight-pod-card-qa` updated for the pill.
- `midnight-coach-check` — 🧭 Coach (public/midnight-coach.js): a revealed heist becomes up to 4 short lines

## What usually lies
- Needs `firebase deploy --only functions:gameTop` after merge, or the line stays empty.
