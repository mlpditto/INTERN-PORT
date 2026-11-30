# 🔒 Games by LV (V101.406)

Owner 2026-11-30: "เตรียมปรับให้ user เล่นได้ตาม LV ด้วย เพิ่มแรงจูงใจในการทำ Quiz". Three schemes were proposed with mockups (`mock-lv-lock/` in the agent workspace); the owner picked **X = by LV**, "ปลดแล้วปลดเลย" (once open, always open) and "เข้าได้ เพราะเป็นการชวนกันเล่น" (a friend's invite still gets you in).

LV = 10 points a level (`getCrewRankByScore`, `lvNow`). When the pick was made the highest interns were at LV.2–3, so the table is short.

| LV | Opens |
|---|---|
| 1 | 🧊 Count Fast · 🔢 Secret number · ⚫ Shadow tiles |
| 2 | 🪨 Carry 13 · 🥣 Cereal |
| 3 | 🪞 Memory Fracture · 🐺 Werewolf |
| 4 | 🌙 Midnight Market |

The table is `NEED` in `public/game-lock.js` (`window.GameLock`).

- **Where the lock sits**: on the doors only — the phone row (`#u-games-row`), the PC 🎮 Games section (`#section-games`) and the PC 🎮 menu. A click on a locked door is caught before the door's own `onclick`.
- **A locked door**: grey, `🔒 LV.n` (Thai + Korean on hover); its label says "locked, opens at level n". It is not `aria-disabled`, because a tap does something.
- **A tap on it**: a small sheet — the game, `Opens at LV.n · you are LV.m`, a bar, `x pts to go`, `▸ Do a quiz` (opens the Mission section and scrolls to it), `Not now`. Esc and a tap outside close it.
- **The way to the next game**: `LV.2 ▬ 6 pts → 🔓 🐺 🪞` — on PC in the section header (it takes the place of the `🌐 with friends` key until every game is open), on phones under the row.
- **LEVEL UP card**: a line names the games that LV opens (`🔓 🐺 Werewolf · 🪞 Memory Fracture`).
- **Once open, always open**: the highest LV counts — the current LV, the LV the user has acknowledged (`lvSeen()`: `users/{id}.lvSeen` + the device) and this device's own record (`gameLvMax` in localStorage). A LV reached on one device and never acknowledged there is not known on another device.
- **Invites**: the games' open functions are not locked, so `?spot=<code>`, `?mm=<code>` and the other invite links join a friend's room at any LV.
- **Never locked**: before the LV is known (the score has not loaded) and in an admin preview.
- The lock is on the page only, like the LV.4 🌊 theme: it is a nudge, not a wall. A room referee check would be needed to enforce it for rooms.

QA: `scripts/game-lock-qa.cjs` (the real page: every LV step on the phone row, the PC section and the PC menu; the sheet; the line; once open always open; invites; preview; the LEVEL UP line).

## 🎮 GM (V101.412 · admin V102.718)

Owner 2026-11-30: "เพิ่มปุ่ม GM ให้ user ที่ได้รับเข้าได้ทุกเกม ไม่สน LV". Admin → User Hub → a row's ⋯ → **🎮 GM · open every game** writes `users.gm = true`; the row shows a 🎮 GM tag; the same item (**GM ✓ · remove**) deletes the field. In the app `game-lock.js` locks nothing for a GM and hides the LV line. **Only an admin writes `users.gm`** (owner: "user ตั้งให้ตัวเองเป็น GM ไม่ได้ ต้องให้ ADMIN ตั้งให้เท่านั้น"): firestore.rules refuses `gm` in a user's own create or update (also on a doc with a score, and deleting it) — `scripts/rules-users-gm.emu.cjs` (emulator; the old rules let a user set it).
