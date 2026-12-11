# 🎮 Game time for the admin

Owner 2026-11-25: "เก็บ stat ให้ ADMIN ทราบว่าแต่ละเกม user ใช้เวลามาก-น้อย แต่ละตา" — all 4 games, admin view pick B (a table per person, mockup-game-time-admin/).

**Intern side** (`public/game-log.js`, V101.370): each game's render calls `GameLog.see(game, state)`. When a game ends, one `game_plays` doc is added:
`userId, authUid, game ('bw' | 'count' | 'cereal' | 'wolf'), mode, rounds [seconds…], from, sec, win ('w' | 'l' | 'd' | null), score, res [per round], startedAt, endedAt, v, at`.
A round = ไพ่เงา: until ▸ ลง · นับไว: a question · Cereal: a day (online: includes waiting for the others) · หมาป่า: a night + a day.
The clock only moves between taps and renders; a gap of more than 3 minutes (popup closed, phone away, app in the background) counts as 3 minutes. A game left unfinished, or played while not signed in, writes nothing. A saved game resumed after a reload is timed from where it was picked up (`from`).

**Rooms (🌐 Friends)**: `GameLog` writes a game only when it saw it being played, so a room must call `GameLog.see(…, done: false)` while the game runs, not only at the end. ⚫ and 🌙 did; 🔢 Secret number, 🪨 Carry 13 and 🪞 Memory Fracture told it only the end, so their room games were never written and the admin saw none (fixed V101.409 in `secret-online.js`, `rock13-online.js`, `spot-online.js`; room games played before that are not in `game_plays`). A round in a room = 🪨 🪞 a round of the game · 🔢 a turn I took (waiting for the others included). mode `live` (🔢 with 1 h turns: `online`). Only a phone that has the room open when it ends writes its doc. QA: the `*-online-qa.cjs` of the three games assert the written doc.

**Admin side** (`public/game-admin.js`, V102.704): a card `#gt-admin` under the 🥣 Cereal line on the Dashboard. In ⏱ เวลา there is one chip per game that has plays (🏆 อันดับ lists every game since V102.742). The table shows one row per person, slowest first:
- 🎮 games played
- ⌛ average seconds per round. 🐢 means much slower than the median of the others, ⚡ much faster (only with 3+ people).
- the last game as small bars, with 🟧 on its longest round
- 🏆 wins / games (นับไว: average ✓ / 5)

The card covers the last 7 days in one query, at most every 5 minutes, and is hidden when empty or when the read fails.

**Rules** (`firestore.rules`, `game_plays`): an intern creates only their own (authUid = login, userId linked), for the 4 games, ≤ 40 rounds, known fields only. Nobody edits it; only admins read or delete. Needs `firebase deploy --only firestore:rules` (owner).

**Anti-cheat** (owner 2026-12-12, pick ก): a play must also look like one `game-log.js` writes, so a hand-made doc cannot top a 🏆 board:
- shape: `win` is w / l / d / none, `score` and `mode` are short text, `sec` a whole number, at least 1 round, ≤ 40 `res`
- clock: `at` is the server time; `endedAt` from 7 days before it (a play sent late, offline) to 1 h after it (a phone clock ahead); one game ≤ 12 h; `sec` ≤ the time from `startedAt` to `endedAt` (+1 s rounding)
- ranked values: 🧊 ยาก has 5 questions and ≥ 1 s a question · 🔢 🧠 a win uses 1–999 🎫 · 🔦 an escape takes 1–86400 s · 🎤 a score is a whole number ≤ the top score of a song (Easy 460, Medium / Hard 1080; `scripts/game-plays-rules-check.cjs` fails when a longer song needs more)
- What it cannot stop: a doc that claims a win it never had, with believable numbers. The phone is still the referee outside 🌐 rooms; an admin can delete such a play.
- A play the rule refuses is lost quietly (the game goes on), as before.

## 🏆 Top 3 per game (V101.375 / V102.705)

Owner 2026-11-26: "แต่ละเกม ให้เก็บคะแนนผู้ชนะไว้ด้วย ประกาศ Top 3 แต่ละเกม ให้แต่ละ user ทราบ ส่วน ADMIN จะทราบทั้งหมด". Picks: count wins · this week + all time · line B (mockup-game-top3/).
- **Ranking** (`game-top-rank.js`, the same file in `functions/` and `public/`): 🥣 🐺 ⚫⚪ = games won; 🧊 นับไว = best total seconds of a 5/5 game at 🥄🥄🥄 ยาก only (owner pick; the board says so). 🔢 เลขลับ (V101.378) = the fewest 🎫 of a 🧠 (no help) game. A tie goes to who got there first. The week starts Monday 00:00 Bangkok. Users with `isIgnored` never rank.
- **Intern** (`public/game-top.js`): one 🏆 line under each game's title — three faces with 🥇🥈🥉 and the value, plus "คุณ #n". A tap opens the board (สัปดาห์นี้ │ ตลอดกาล); a second tap folds it. Data comes from the `gameTop` callable (nickname + LINE photo of the top 3, and your own place). It asks at most every 2 min, and again after a finished game. Nothing shows when the call fails.
- **Admin** (`game-admin.js`): ⏱ เวลา │ 🏆 อันดับ on the 🎮 card. It lists every player of the chosen game, best first, including players with 0 wins. ตลอดกาล reads all of `game_plays` once (5 min). V102.742 (owner 2026-12-12): 🏆 shows a chip for **every** game, an unplayed one says ยังไม่มีใครเล่น; 🎤 KARA-O ranks by best score with a sub-chip per song · level board (the 9 `karaoke-<song>-<lv>` boards).
- **Deploy**: `firebase deploy --only functions:gameTop` (no rules change).

## 🎮 Games tab for one person (V102.717)

Owner 2026-11-30: "แต่ละเกมควรแสดง Stat ของ user ให้ ADMIN ทราบด้วย" (the screenshot was the per-user Insight popup `#lbChartModal`). Three layouts were drawn in the real popup (`mock-admin-games/` in the agent workspace); the owner picked **mixed**: the cards of B plus the days grid of C.

- A 6th tab **🎮 Games** after 🏅 Badges; `switchInsightTab('games')` calls `gameAdmin.user(userId)`. The tab bar now wraps, so the tab is reachable on a narrow screen.
- One read per person: `game_plays` where `userId == id`, kept 5 minutes. `7d │ 30d │ All` only filters what was read (30d is the default).
- **Totals**: games played · time in games · wins / games that have a winner (🧊 has none) · the game played most.
- **A card per game played**, most played first: plays, the last game's bars (🟧 = its longest round), 🏆 wins with a bar (🧊: ✓ right on average), ⌛ seconds per round with 🐢 / ⚡ against the other interns in the Dashboard's 7-day read (3+ people in that game), the best result, the last time played.
- **Best** per game: 🧊 the fastest game with every answer right (else the most right) · ⚫ the widest margin · 🔢 the fewest 🎫 · 🪨 the fewest stones · 🪞 🌙 🔢🌐 the highest score · 🥣 🐺 none.
- **Days played**: the last 14 days, a row per game, darker = more games that day.
- An empty window and a failed read say so (a failed read is tried again on the next open).
- Limits: plays are logged since V101.370 (2026-11-25), only for games played to the end while signed in.
- QA: `scripts/game-admin-user-qa.cjs`.

## QA

- `scripts/game-log-qa.cjs`: real index.html with a fake clock and a fake Firestore. Covers seconds per round for all 4 games, the 3-min cap, one doc per game, closed half-way = none, not signed in = none.
- `scripts/game-admin-qa.cjs`: the admin.html wiring and the rules, checked as text, plus the real game-admin.js on a fake db. Covers the query, chips, rows, 🐢/⚡, bars, wins / ✓, the chip switch, the throttle, and the empty / failed states.
- `scripts/game-top-qa.cjs`: the ranking in node (both copies the same), the 🏆 line in the 4 real lobbies with a fake `gameTop`, the board, an empty week, a failing call, asking again after a game, 320 px; admin 🏆 อันดับ on a fake db.
- `scripts/rules-game-plays.emu.cjs`: emulator only, not in CI (own create, shape, clock, ranked values).
- `scripts/game-plays-rules-check.cjs`: CI; the rule's 3 parts, the 🎤 ceilings against the songs, and that `game-log.js` writes what the rule asks.
