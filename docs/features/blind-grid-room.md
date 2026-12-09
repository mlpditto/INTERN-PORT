# ♟ Blind Grid · 🌐 Friends room

**Status — Approved by the owner 2026-12-09 · V101.507** (502 = 🧪 Fume; 503–506 kept for GM-Reviewer)

A 2-person online duel on the same board as the bot game: both pick a square and the 🛡 in secret, then both picks flip together.
The owner decided: two real people in a room, a player who drops out gets the out-of-time rule every round, and a confirmed
**Leave game** loses at once.
(ไทย: ห้องดวลสองคนจริง เลือกช่องและโล่แบบลับแล้วเปิดพร้อมกัน หลุดใช้กติกาหมดเวลา กด Leave game ยืนยันแล้วแพ้ทันที)

Owner decisions 2026-12-09 (they replace the draft's open points):

- **Rule 8:** out of time = the last tapped square (the phone sends each tap as a backup, debounced 300 ms; the server keeps the newest one it accepted), else a random empty square. It never uses or spends a 🛡.
- **Rule 3:** the host leaving the waiting room **closes** the room, the same as every other room (✕ Close room = cancel). No host transfer.
- **Rule 15:** `game_plays` (mode `live`) only for members who finished all 12 rounds. Nothing for **Opponent left** or a room closed before the start. Guests never write stats.

Built on the bot game (`docs/features/blind-grid.md`), the Half-Lit room client (`docs/features/escape.md`, `public/escape-online.js`) and the Sealed Bid secret / hand split (`functions/room-sealed.js`).

## Scope

- A duel room of **2 real people / 2 seats** under 🌐 Friends in the GameKit popup. It uses the bot game's rules: 5 × 5, 12 rounds, 2 🛡 each, 20 s a round. Solo play stays on **🤖 Bots**. A room has no bot seats, no bot stand-in, no spectators and no joining after the start.
- 🔒 LV.7 at the catalogue stays. An invite link opens the room the same way as the other rooms. The three doors show 👥 🤖 2 · 🌐 2. The bot game and its 🏆 Top 5 (wins vs 🧠 Hard) are unchanged.

## How to get to it (user POV)

1. **Games → ♟ Blind Grid → 🌐 Friends.** Press **＋ New room**, or type a 4-digit **Room code** and press **Join**. A room you are in shows in the list (Waiting… or ▶ Round n/12) and opens again.
2. **Waiting room.** The room code, **📤 Invite** (LINE share, else the `?grid=<code>` link copied), the two seats with (host) and · guest tags, the host's ✕ on the friend (asks first). The host has **▸ Start** (needs 2) and **✕ Close room**; the friend sees ⏳ Waiting for the host.
3. **Round n/12.** Each phone paints itself 🔵 **You** and the other 🟠 with their name. Tap an empty square (gold ring), turn **🛡 Shield** on if you want, then **🔒 Seal C3**. While the referee answers the button says 🔒 Sealing C3…, then **✅ Sealed C3 · waiting for Poom…**. The other phone shows only ✅ next to your name, never where. The clock is the server's.
4. **The flip.** When both sealed, or at the deadline, both picks flip together on both phones for 1.7 s: each took its square, a 🧱 wall, or a 🛡 won the clash. The last-round line says ⏱ Out of time for a side the referee picked for. The next round starts by itself.
5. **Back in / leave.** **✕** goes back to the rooms; the game goes on and opens again from the list. **🏳** (in the header) = Leave game: it asks *"Leave the game? It counts as a loss and Poom wins."*. OK → **🏳 You left** on your phone and **🏆 You win · Opponent left** on theirs; Cancel → back to the board, the game goes on.
   If the connection drops, a small **Reconnecting…** pill takes the round's place in the header (hover: TH / KR); 🔒 Seal is locked and the tapped square waits until the room comes back.
6. **Result.** After round 12 both phones show the board with the biggest groups outlined, `You n · 🟠 Poom m` from their own side, 🏆 You win / 🟠 Poom wins / 🤝 Draw with the reason, and **⬅ Rooms**. No bots' Top 5 here.

## Rules (กติกา) — each one is checked

### The waiting room and who you are

1. The referee uses the LINE identity of the `roomAct` entry, members and guests as in the other rooms. The code is a 4-digit string (a leading 0 is kept) and opens `grid` rooms only. (ไทย: รหัส 4 หลักเก็บศูนย์นำหน้า เข้าได้เฉพาะห้อง grid)
2. The creator takes seat 0; the person who joins by the code takes seat 1. One seat per login; a 3rd person is refused **Room full (2)**, a removed person is refused. A member who joins again gets the same room back (no new seat), also after the start.
3. Only the host starts, with 2 people. Joining never starts the game. The host's ✕ removes the other person in the waiting room only. **The host leaving the waiting room closes the room** (status done, reason `cancelled`); leaving the waiting room is never a win or a loss.
4. After the start both seats are locked to their logins until the end. Either member may send their own seat's moves and `claim`; nobody waits for the host. No kick during the game.

### Picking, time and secrets

5. An empty 5 × 5 board, 2 🛡 each, 12 rounds. The squares A1–E5 are the same on both phones; the board never turns. Each phone only swaps the colours, names, scores and the You label so that it is 🔵. Both pick from the same start-of-round board.
6. The server clock: **20 s** a round. A round closes at once when both sealed, or at the deadline. ❓ or a hidden app does not stop the clock. `claim` asks the referee to check the time; before the deadline it is refused (`early`). A tap or a seal never moves the deadline.
7. Only an empty square. Before sealing you may change the square and the 🛡. **🔒 Seal** sends the square and the 🛡 together. The referee checks the member, the seat, the round number, the square and the 🛡 left. One seal a seat a round, only while server time is **before** the deadline. The same seal again returns the same answer and spends nothing more; a different one is refused `sealed`.
8. **(owner decision)** Every tap sends a private backup square for that round (debounced 300 ms, with a sequence number). The referee keeps the newest accepted one and ignores an older message that arrives later. A 🛡 turned on is only a screen setting until Seal. At the deadline a side that has not sealed gets its backup square if it is still empty, else a random empty square chosen on the server; **neither case uses or spends a 🛡**. A seal arriving exactly at the deadline is out of time.
9. Before the flip the room doc shows only: the players, the board decided so far, the 🛡 counts, the round, the phase, the deadline, who has sealed (true/false) and the last round's flip. The backup, the seal and its 🛡 live in the referee's secret doc (`rooms/{id}/secret/grid`) and in the seat's own hand doc (`rooms/{id}/hand/{login}`). Replies and errors never carry the other side's pick. The public 🛡 count changes only with the flip.
10. A side that drops out keeps its seat; rule 8 plays for it every round. Back in, the phone shows the round or result from the server. If both phones were gone, the first call from a member catches the room up along the old deadlines (bounded by 12 rounds) and then shows the present. No clock restarts, no new random draw for a round already decided.
    **Reconnecting… (owner 2026-12-09):** while playing, the header shows **Reconnecting…** when the phone is offline, the room listener failed (it listens again after 3 s), the room is served from the phone's cache after it had a server copy, or a deadline (or the flip's end + 20 s) is 5 s gone with no new room snapshot. It hides only when a fresh room snapshot (or any referee reply) arrives. While it shows, 🔒 Seal is disabled and the backup is not sent; the last tap goes as the backup when the room is back. The server clock never stops for it. (ไทย: หลุดเน็ตขึ้น Reconnecting… ปุ่ม Seal ใช้ไม่ได้ ช่องที่แตะรอส่งเมื่อกลับมา เวลาบนเซิร์ฟเวอร์ยังเดิน)

### The flip, the end, the record

11. Both picks settle in the one transaction that updates the board and the 🛡. **Different squares:** each takes its own. **The same square with one 🛡:** that side takes it. **The same square with both or no 🛡:** 🧱. A sealed 🛡 is spent at the flip even when the squares differ. A round settles once even when both phones seal or claim together.
12. Both phones show the same flip for **1.7 s** (`showUntil`). The next round's 20 s run from the flip's end (`deadline = showUntil + 20 s`), so a phone that was away does not replay the flip. Any member's call moves the room on; after the flip's end + 20 s either phone asks `claim` too, so a round nobody touches still settles.
13. After round 12 the biggest group joined up / down / left / right wins; equal → more squares; still equal → **🤝 Draw**. Diagonals do not join; walls belong to nobody. The referee writes the final result once.
14. **Leave game → OK** from a member still playing: the leaver loses, the other wins, reason **Opponent left** (`left`). The clock stops and the board keeps only the decided rounds; the open round's picks are never shown. A decided result is never replaced: if both leave together the first one the referee saved stands, and if round 12 settled before the leave the score result stays. Closing the window or dropping out is rule 10.
15. **(owner decision)** No pts, no beri, not in the bots' 🏆 Top 5. A member who finished all 12 rounds writes one `game_plays` row per room: game `grid`, mode `live`, win `w` / `l` / `d` from their seat, score = their largest group, res = the round codes (t c s x o) from their side. Nothing for **Opponent left** or a room closed before the start. Guests never write stats.

## Files

| File | What it does |
|---|---|
| `functions/room-grid.js` | The referee for `game: 'grid'`: create / join / cancel / start / draft / seal / claim / resign, the catch-up `advance()`, `settle()` |
| `functions/room-act.js` | The whitelist and the route `game === 'grid'` → `room-grid.js`; the shared ✕ `kick` |
| `functions/grid-rules.js` | An identical copy of `public/grid-rules.js` (the check compares them) |
| `public/grid-online.js` | `window.GridOnline`: the 🌐 Friends tab, waiting room, 📤 `?grid=` invite, listeners on the room and my hand, the clock and `claim`, the Reconnecting… state |
| `public/grid.js` | `spec.net`, `BGR.live` (the room drawn from my seat), the backup taps, 🔒 Seal through the referee, 🏳 Leave game, the live end screen and the rule-15 log |
| `public/index.html` | `grid-online.js`, the `?grid=<code>` deep link, 🌐 2 on the three doors, the version |
| `public/game-lock.js` | `ROOM.grid = 2` (the 🌐 badge on the doors) |

`firestore.rules` needs no change: `rooms`, `rooms/*/secret/*` (no client) and `rooms/*/hand/{login}` (the owner only) are generic, and `game_plays` already takes `grid`.

Server replies: a seal or draft that arrives after the catch-up moved the round on gets a soft `{ ok: false, code: 'moved' }` (the catch-up is saved), and after the game ended `{ ok: false, code: 'not-playing' }`; other refusals are `failed-precondition` errors with `details.code`.

## Scripts that drive it

- **`scripts/room-grid-check.cjs`** — the referee in node with a fake Firestore whose transactions queue: every rule 1–15 has an assert quoting the rule. Code with a leading 0, an escape code refused, a guest, the 3rd person `full`, cancel closes the waiting room, start only by the host with 2, the shield table, backup order by `seq`, a seal exactly at the deadline, claim before / after the deadline, 3 rounds caught up, round 12 capped, the result, a simultaneous seal settles once, resign → `left` and the first leave stands, the last round settled before a leave keeps the score, no `game_plays` from the server, the two copies of grid-rules.js the same, and the shared kick checks (`scripts/room-kick-lib.cjs` with `seats: 2`).
- **`scripts/grid-online-qa.cjs`** — the real index.html on two phones (390 px and 320 px) and a guest, through the real referee: 🤖 Bots │ 🌐 Friends, room code and 📤 `?grid=`, join by code, a 3rd phone *Room full (2)*, only the host starts, 🔵 on each phone with the other's name, the backup tap on the referee, ✅ on the other phone and never where, the flip on both, out of time = the tapped square without 🛡, the play screen fits 320 px with squares ≥ 48 px, ✕ and back = the same round, 12 rounds → the result on both with one `game_plays` grid · live each, 🏳 → Cancel keeps the board and the game on both phones, a 24-letter Thai name at 320 px (header, sides, the waiting line — no box overflows), ❓ in a round (the deadline unchanged, the round settles on time, ✕ the tour = the board), offline (`setOffline`) → **Reconnecting…** in the header with TH / KR hover, 🔒 Seal locked, the backup not sent, still shown when online without a fresh snapshot, gone with one and the waiting backup sent; 🏳 → OK → You left / You win · Opponent left with nothing logged, a guest by the link logs nothing, ✕ Close room closes the waiting room.
- `scripts/grid-rules-check.cjs` and `scripts/grid-qa.cjs` keep the rules and the 🤖 Bots path; `scripts/game-names-qa.cjs` and `scripts/games-section-qa.cjs` check the 🌐 2 titles and the "· with friends" label.

## What usually lies

- **"Out of time is always random."** If the referee accepted a backup in time, that square is used. A 🛡 turned on but not sealed is not used.
- **"Sealed means the square is known."** The other phone sees ✅ only. Watch the room doc and the hand arriving at different moments, and replies that might carry the other side.
- **"The faster tap wins the same square."** Both pick from the board before the flip; a clash goes by the 🛡 table only.
- **"A different You colour turns the board."** A1–E5 is the same for the room; only colours and labels follow the viewer.
- **"The host dropped out, so the room is stuck or lost."** One deadline runs the room; the one still there moves it on. **Opponent left** comes only from a confirmed Leave game.
- **"A second tap is another turn."** The referee checks the round, the phase and the final state in the transaction, most of all at round 12 and with claims from both phones.
- **"There is room because Fox fits."** Real names are longer; the seal and waiting lines must fit 320 px next to 🛡 Shield, 🔒 Seal, 🏳 and ✕ (the waiting line already wraps since V101.501; the QA uses a 24-letter Thai name).
- **"Online again means connected."** The pill waits for a fresh room snapshot, not for the `online` event.
- **"Every member gets a stats row."** Not yet: only a phone that saw the end writes it (see below).

## Not done yet / known gaps (for the owner)

- The rule-15 row is written only by a phone that saw the room in play and then the end. A member whose phone was closed at the end writes nothing (Half-Lit has a rooms-list backfill; Blind Grid does not yet).
- **Not yet (owner 2026-12-09: keep it out for now):** a stats backfill for a phone that was closed at the end.
- Before release, try an invite, app switching and a real network drop in LINE / Safari on two real phones (the QA drops the network with Playwright only).
