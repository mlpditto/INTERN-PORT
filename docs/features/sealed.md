# 💰 Sealed Bid · practice with bots (V101.412) · 🌐 Friends rooms (V101.413)

Owner 2026-11-30: "อยากได้เกมที่มีใน Survival Game Show ของเกาหลี" → a game-show style **sealed-bid auction** with our own name, rules and drawings (no show's name, rules or pictures). Plan: `docs/NEXT-GAMES-PLAN.md` §8 (OneDrive copy, untracked).

Owner picks:
- the game: 💰 Sealed Bid (from 7 proposals)
- the bid screen **A** — − / ＋ and quick picks (`mock-sealed-bid/sheet-1-bid.png` in the agent workspace)
- the voice (5 lines, Kore) "ทำออกมาได้ดี"
- no pts and no beri: a win is the win only (a tournament may come later as its own feature)
- opens at **LV.5**

Entry points: the 9th tile (💰 Sealed) — the phone row is now **3 rows of 3** (was 2 rows of 4); the PC 🎮 Games section is 3 a row (900 px: 2 a row); 💰 in the PC 🎮 menu.

Files:
- `public/sealed-rules.js` (`window.SealedRules`, node `require`): the rules and the bots, pure and seeded; tuning results in its header.
- `public/sealed.js` (`window.SB`, `window.sealedOpen`): lobby, bid, reveal, result, the tour, sound cues made in the phone.
- Voice: `public/sealed-voice/t1…t5.mp3` — Google Cloud TTS, `gemini-2.5-flash-tts`, voice **Kore**, 64 kbps mono.

## Rules

- 3–6 seats (you + 2–5 🤖, 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠). Everyone starts with **💰 25**.
- 8 prizes ⭐ 1 1 2 3 3 4 5 6, shuffled; one a round, the next one is shown.
- Each round all bid in secret, 0 … your 💰, **20 s** (out of time = 0).
- The one top bid takes the prize (+ any roll-over) and pays it; the others pay nothing.
- 💥 A tie at the top: the tied seats all pay, nobody takes it, the prize rolls over. All 0: rolls over. After the last prize a roll-over is lost.
- After 8 prizes the most 💰 left gets **⭐ +3** (shared on a tie, none at 0). Most ⭐ wins; then more 💰 left.

## Tuning (bot games, 1500–3000 a cell)

| | 20 💰 | **25 💰** | 30 💰 |
|---|---|---|---|
| Easy vs 3 Medium (fair 25 %) | 28–34 % | **17 %** | 5–7 % |

⭐ +3 changes the winner in 24 % of games (+2: 15 %, +4: 33 %). Hard vs 3 Medium 38 %, Medium vs 3 Hard 22 %. A tie at the top in about 1 round of 4.

## Screens

- **Lobby**: 🧑‍🎨 face row, the rule in 2 lines, players 3 · 4 · 5 · 6, bots Easy / Medium / Hard 🧠 (both remembered: `sbSeats`, `sbLevel`), "🏆 won X of Y at this table" (this phone, `sbStats`), "⏱ 20 s a round · out of time = bid 0".
- **Bid**: the seats (face, name, 💰, ⭐, ⏳ → ✅ when sealed — the bots seal at random moments), the prize card (+ rolled over), next prize, the clock; − / ＋, 0 · +1 · +3 · +5 · All, 🔒 Seal my bid. After sealing: "🔒 Your bid 💰 n · waiting for …".
- **Reveal**: every bid highest first, the winner green with "pays n", tied seats red; one line says what happened. Next prize ▸.
- **Result**: ranking with 🥇🥈🥉, 💰 left and the ⭐ +3, "🏆 You win" or "#n of N · 🏆 name". ↻ Play again · ⬅ Players.
- **❓ How to play**: one page, 5 lines, English first + Thai; silent until 🔈 Listen (V101.411).

## Animated tutorial (V101.439) · tap to start (V101.460)

`public/sealed-anim.js` (`window.SBAnim`): a 7-step demo on the real round screen (teacher Kore + players Puck), then ▸ Try it; first open (`sbAnimSeen`) and ❓. Since V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ") the animated tutorial **never starts by itself**. Every start — the first open (`sbAnimSeen` not set yet) and ❓ — opens **paused on step 1**: the first picture of the real screen, still (no deal / flip / glow movement), no voice made, no timers, the step stays 1. The caption box shows step 1's caption, 📄 Rules, ✕ skip, and a big **▶ Start tutorial** (Thai + Korean on hover: เริ่มสอน · 튜토리얼 시작). That tap starts it exactly as before (step 1's movement and voice, then voice → next step); the first voice is played inside the tap, so iPhone / LINE allow the sound. After that nothing changed: ⏸ / ▶, ⏭, ↺ (plays at once — the user has already tapped), ▸ Try it. ⏸ / ⏭ / ↺ called while waiting also start it. Reduced motion waits for the tap too. 📄 Rules while waiting comes back still waiting. The `sbAnimSeen` rule is unchanged (the first open still shows the tutorial). Code: `SBAnim.start()` opens waiting, `SBAnim.begin()` is the tap; QA `scripts/sealed-anim-qa.cjs` checks: opened → no voice, step 1 for 3 s with the scene unchanged, ▶ Start tutorial / ✕ / 📄 Rules shown, the tap plays a1 inside it — on the first open, on ❓, and with reduced motion.

Since V101.462 `sealed-anim.js` runs on the shared engine `public/game-tutor.js` ([game-tutor](game-tutor.md)): it keeps the demo game, the steps, the Try-it stages and its CSS; the voice queue, the caption box, ▶ Start tutorial and the controls are the engine's. Same behaviour (the same HTML, voices and pixels in 17 states; `sealed-anim-qa` / `sealed-try-qa` unchanged).

## Stats

`game_plays` game `sealed` (firestore.rules lets it in — **deploy rules**), mode `<seats>p-l<level>`, 8 rounds (seconds each), score = my final ⭐, win `w` when I am first (a shared first counts), res per round `w<bid>` / `t<bid>` / `<bid>`. Admin 🎮 Games: the 💰 chip (V102.718), unit "round", best = most ⭐.

## 🏆 Top 3 (V101.414)

Owner 2026-11-30. The 🏆 line in the lobby (both 🤖 and 🌐): **games won against 🧠 Hard bots (mode `<n>p-l3`) or in a 🌐 room (mode `live`)**; Easy / Medium wins do not count; a shared first place counts. `game-top-rank.js` board `sealed`; the gameTop callable now reads `mode` (before, the 🧊 🔢 🔢🌐 boards were always empty because it did not).

## Not yet

- 🌐 Friends rooms (the room referee + screens) — next PRs.
- 🏆 Top 3 board for this game.

## Tests

`scripts/sealed-rules-check.cjs` (rules, 3000 bot games, level order) · `scripts/sealed-qa.cjs` (the real page: tile, tour, lobby, a round, reveal, time out, result, game_plays, 320 / 360 px). Lists of games updated in `game-lock-qa`, `game-names-qa`, `games-row-qa`, `games-section-qa`, `cereal-header-qa`, `settings-in-info-qa`.

**🎧 Podcast (V101.568, owner 2026-12-20, as 🎲 House Rule):** a 48 px `🎧` button `#sb-pod` at the end of the 👀 Watch bots row (the iPad lobby has no room for one more row) plays `public/sealed-voice/podcast.mp3` (a NotebookLM Audio Overview, Thai, 5:56, 48 kbps mono); the next tap pauses (`⏸`); the music ducks under it; ▸ Start, ❓, 👀 and ✕ stop it. No seek bar. `sealed-qa` checks it with the fake `Audio` (not by ear); `ipad-layout-qa` keeps the lobby on one screen.

## Scripts that drive it

- `room-sealed-check` — functions/room-sealed.js through the roomAct callable on an in-memory Firestore
