# 🎪 Party Night · 🌐 Friends room (intern V101.509)

Owner order 2026-12-09 "Party Night เตรียมสร้างห้องเล่นกับ user อื่นๆ ด้วย"; spec approved 2026-12-09 with Q1–Q4 on the recommended picks
(2–9 people + 🤖 fill · no move = 0 points · title / result 5 s, no skip · logged, not in 🏆 Top 5). Owner 2026-12-26: a friends room holds up to 9. Places 4–9 still score 0. Practice chips stay 3–6.
Same shape as the other rooms (💰 Sealed Bid, 🃏 Liar's Ledger, ♟ Blind Grid): the referee `functions/room-party.js` inside the `roomAct`
callable (`functions/room-act.js` route `party`), the rules `functions/party-rules.js` = a copy of `public/party-rules.js`, the page side
`public/party-online.js` (`window.PTOnline`) drawn by the real `public/party.js` screens. Practice vs 🤖 is unchanged: [party-night](party-night.md).

## How to get to it
1. Games ▸ 🎪 Party Night (tile badge `👥 🤖 3–6 · 🌐 2–9`) ▸ lobby rail **🤖 Bots | 🌐 Friends** ▸ 🌐.
2. **＋ New room** = a 4-digit code + **📤 Invite** (LINE share, else the clipboard: `…?party=<code>`). Friends open the link or type the code ▸ **Join**. LINE guests may join (`· guest`, never logged).
3. The host picks **Seats at the table 3 · 4 · 5 · 6 · 7 · 8 · 9** (never fewer than the people in the room) and taps **▸ Start (n + k 🤖)**; it needs 2 people. Empty seats are 🤖 🥄🥄.
4. The night is the practice night: 5 rounds of the 4 mini-games (🎈 🐑 ⏱ 🎯), round 5 ×2, podium. Each phone draws itself as seat 0 ("You", first in the strip).
5. End: the podium with "🌐 A friends room · not in the 🏆 Top 5" and **⬅ Rooms**. A night in play stays in the 🌐 list as "▶ Round x/5" and opens again in your seat.

## Rules
- **R1 Seats:** 2–9 people; 🤖 🥄🥄 fill to at least 3 seats; the host may pick up to 9. The 10th person is refused "Room full (9)". The host leaving the waiting room closes it. Places 1–3 still score 3, 2, 1. Places 4–9 score 0.
- **R2 One rule book:** `functions/party-rules.js` must equal `public/party-rules.js` byte for byte (the check fails otherwise; copy the file when the game changes).
- **R3 Server clock:** title card 5 s · 🎈 25 s · 🐑 3 × 11 s (+ 2.5 s reveal after picks 1–2) · ⏱ 20 s · 🎯 25 s · result 5 s, all on `room.turnDeadline`. Any phone may `claim` after it; the server moves on only when `now >= deadline` ("early" otherwise). Phones claim 0.5 s late plus 0.4 s per seat, at most every 3 s.
- **R4 Secrets:** the 🎈 pop points, the 🐑 / 🎯 picks in play, the bots' habits and dice live in `rooms/{id}/secret/party` (rules: no reads, no writes). The room doc shows only who has moved (⏳ / ✋ / ✅) until the round result; each phone reads its own `hand/{authUid}`.
- **R5 🎈:** one `pump` call per tap; the balloon grows at once and turns 💥 if the server says so. Pumps after 💥 / ✋ / the deadline are ignored.
- **R6 ⏱:** the phone sends its own Go → Stop time; when it differs from the server's two stamps by more than 0.5 s the server's time counts.
- **R7 🐑 / 🎯:** a pick can change until the deadline; the newest one counts (one call in flight, the newest waits).
- **R8 Rejoin:** reload / ✕ and back / the link again = the same seat in the current round. Offline or a stale snapshot shows **Reconnecting…** in the header (hover: TH + KR) and taps wait; it clears on a fresh server snapshot.
- **R9 No move:** a person who never moved in a mini-game is last with 0 points that round ("⏳ no move", 🐑 "⏳ No gate this pick"). 🎈 pumped without ✋ keeps the size, as practice.
- **R10 Leaving:** 🏳 Leave game (asks first) turns the seat into a 🤖 🥄🥄 (name + " 🤖" on the others' phones); the night goes on, also when the host leaves. Nobody left → the room ends.
- **R11 Pacing:** title card and round result 5 s each for everyone; no tap-to-skip (practice keeps 3 s and the skip).
- **R12 Logged:** each registered person's night is one `game_plays` party, mode `room-<n>p`, 5 rounds; 🏆 Top 5 stays nights won vs 🧠 Hard bots.
- **R13 Tile + tour:** the tile, the schedule button and the chip say `👥 🤖 3–6 · 🌐 2–9`, screen-reader name "Party Night game · with friends"; tutorial step 8 says "🌐 friends room or 🤖" (EN / TH / KR, the voice `a8` unchanged). The 🤖 3–6 is the practice table. The 🌐 2–9 is the friends room.

Changed from the spec draft: no ↻ Play again in the same room (the podium has ⬅ Rooms, as the other rooms); a `?party=<code>` link marks the first-open tutorial as seen.

## Scripts that drive it
- `scripts/room-party-check.cjs` (no browser, the real referee on a fake Firestore): one assert per R1–R13, a 6-person night end to end, no secret in any of the room writes.
- `scripts/party-online-qa.cjs` (real `index.html`, phones on one in-memory server through the real `roomAct`): Bots │ Friends, code + 📤, seats, the 4 mini-games, Reconnecting… with `setOffline`, ✕ and back, podium + `game_plays room-4p`, 9 long Thai names at 320 px, the 10th refused, 🏳 → 🤖.
- Also re-run: `scripts/party-*`, every `scripts/room-*-check*` (all rooms share `roomAct`), `games-section-qa`, `game-names-qa`.
- Deploy: `firebase deploy --only functions:roomAct`, then a call without sign-in must answer "Login required".

## What usually lies
- A phone closing a phase early: only the server's `now >= deadline` moves the night.
- 🎈 pump spam: calls go in order; one after 💥 / ✋ must change nothing.
- ⏱ on a slow LINE webview: the 0.5 s guard must keep an honest time (normal lag is far below it).
- Bots must decide only on what everyone can see.
- A "passing" log count: `GameLog.see` is called on every redraw and writes once per id; count ids, not calls.
- 320 px: the room-code row and the header with Reconnecting… are the tight spots.
