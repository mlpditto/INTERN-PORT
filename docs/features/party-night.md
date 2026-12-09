# 🎪 Party Night · a family party of mini-games

Status: **APPROVED by the owner 2026-12-04** (อนุมัติแล้ว ตามร่าง: LV.3, 5 rounds, the times above). Game 14 on the grid.
**Mini-game 4 added (owner approved 2026-12-05, ×0.8): 🎯 Point Eight** (rules 26–29 below; from `plans/point-eight-draft.md` — the
public "guess a fraction of the average" idea (Keynesian beauty contest), our own game: no names, scenes or punishments from anywhere).

Owner 2026-12-04: "เตรียมเกมแนว Family party" → picked **ก. Party Night** from `plans/family-party-plan.md` (ข. dice boss battle and ค. simultaneous pick-up & delivery wait for later; both are our own games, not the commercial ones in the owner's photos).
A night is a few short mini-games everyone plays **at the same time** — no waiting for turns — with points after each one and a podium at the end. Easy for any age: every mini-game is one button or one tap, explained in one line.
The mini-games are our own: 🎈 and 🐑 come from the concept cards 🎈 Balloon Pass and 🐑 Odd Flock (`games-plan/ideas-13-32.md`), ⏱ is a classic stopwatch idea.

## Stage 1 changes (code forced, 2026-12-04)

- **Rule 18 (fairness).** The drafted targets could not be met by any bot: in 🎈 the pop point (rule 6) and Easy's random 6–14 (rule 17) cap Hard vs Easy at **59.1 %** (tie = ½) whatever size Hard stops at; and with the bots as drafted (Medium 🎈 10–12, Medium 🐑 always avoiding the last crowded gate) Hard won **82.3 %** of nights against 3 Medium and Easy **22.1 %** (three Mediums herd into the same two gates, which a random pick beats). The owner relaxed the targets (2026-12-04, no player-facing rule changed): Hard vs 3 Medium **35–60 %** (was 35–55), per mini-game Hard beats Easy **≥ 55 %** with a tie as half (was ≥ 60). Easy ≤ 20 % and Medium 20–30 % are unchanged.
- **Rule 17 (bots), tuned:** Medium 🎈 stops at a random **10–13** (was "around 11", drafted 10–12); Medium 🐑 follows its rule on **30 %** of picks, else a random gate; Hard 🐑 reads the habits on **70 %** of picks (else random), starting from "people lean away from a crowd".
- Results (`scripts/party-rules-check.cjs`, 2000 nights a cell, 4 seats; `PARTY_SIM=1` prints them):

  | | Target (new) | Drafted bots | Stage 1 bots |
  |---|---|---|---|
  | Hard vs 3 Medium | 35–60 % | 82.3 % | **59.4 %** |
  | Easy vs 3 Medium | ≤ 20 % | 22.1 % | **12.5 %** |
  | Medium vs 3 Medium | 20–30 % | 26.7 % | **27.2 %** |
  | 🎈 Hard beats Easy (tie ½) | ≥ 55 % | 59.2 % | **59.2 %** |
  | 🐑 Hard beats Easy (tie ½) | ≥ 55 % | 57.8 % | **56.0 %** |
  | ⏱ Hard beats Easy (tie ½) | ≥ 55 % | 92.8 % | **92.9 %** |

  (Hard beats Easy = a table of 1 Hard + 1 Easy + 2 Medium, 2000 rounds of each mini-game.)
- **Rule 24** (🎬 step tutorial) shipped in its own PR (V101.469, owner-approved script 2026-12-05, `party-anim.js`): stage 1 shipped only the ❓ one-page tour (rule 25), and the first open showed the tour until then.
- **Rule 23**: the owner picked party-a 'Balloon Pop Groove' (2026-12-04); b and c stay in the agent's tools/party/bgm.
- **Rule 11, read precisely**: the non-empty gates are placed by their count, fewest first, equal counts share the higher place; place 1 = 🌿 3, place 2 = 🌿 1, place 3 = 0. So with two non-empty gates the bigger one gets 🌿 1 (it is the "middle" place; the empty gate is not counted).
- **🎈 / ⏱ "last"**: popped balloons (and ⏱ with no stop) all take the last place n (with 3 seats that is 3rd = 1 point, as rule 2 says).

## Scope (ขอบเขต)

Stage 1 (this doc, one PR):
- ▸ play **you + 2–5 🤖** (3–6 seats), 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard 🧠 — on the 🧰 game kit, like ♟ 🎲
- 3 mini-games: 🎈 Pop Last · 🐑 Lonely Gate · ⏱ Ten Seconds *(+ mini-game 4, 🎯 Point Eight, its own PR — owner approved 2026-12-05)*
- 🎬 step tutorial (A demo + B ▸ Try it, the a6/b3 teacher voice) + ❓ one-page rules · 🎵 music · 🏆 Top 5 · `game_plays` · 🔒 LV
Stage 2 (V101.509, see [party-room](party-room.md)): 🌐 **Friends room 2–6 + 🤖** (room code / 📤 link, the host starts, empty seats filled by 🤖), with its referee in `functions/room-party.js`.
Later (owner picks): more mini-games, one PR each (ideas: 🎨 colour reflex, 🔍 blurred picture guess, ✋ fastest finger on a sign).

## How to get to it (user POV)

1. Games grid / 🎮 Games / 🎮 menu ▸ **🎪 Party Night** (14th tile). Below its LV: `🔒 LV.n` and the lock sheet.
2. First open: the 🎬 step tutorial (`party-anim.js`, V101.469), paused on step 1 until **▶ Start tutorial** (as 🧊); ✕ / ▸ Play / its 📄 Rules write `ptAnimSeen`. ❓ replays it outside a night (mid-night ❓ shows the one-page tour, whose clock-pause the night needs); its 📄 Rules = the one page.
3. **Lobby**: 2 rule lines, 👥 3 · 4 · 5 · 6 seats, 🥄 chips (both kept), 🏆 line, ▸ Start.
4. **The night**: a strip of 5 dots (rounds) and the score strip (faces + points). Each round: a **title card** (🎈 / 🐑 / ⏱ + its one-line rule, 3 s, tap to skip) → the mini-game → the **round result** (who placed 1st · 2nd · 3rd and the points they got, 3 s) → the next round.
5. **End**: the podium 🥇🥈🥉 with faces and totals, my place, 🏆 All time Top 5, ⬅ Games · ↻ Play again.

## Rules (กติกา) — each line is checked by a script

### The night
1. A night has **5 rounds**. The mini-games (all 4 since 2026-12-05) each come **at least once**; the same mini-game never comes **twice in a row**; the order is random per night.
2. After each round the places give points: **1st = 3 · 2nd = 2 · 3rd = 1**, the rest 0. Players who tie share the **higher** place (two 1sts both get 3, the next is 3rd).
3. **Round 5 counts double** (🔥 ×2 on its dot and title card), so the night stays open to the end.
4. Most points after round 5 wins the night. A tie at the top: **all of them win** (🤝 shared win).
5. Every mini-game is played by everyone **at the same time**; nobody sees another player's move until the round result (🐑 shows the picks only after the gate closes).

### 🎈 Pop Last (25 s · 15→25 owner 2026-12-05)
6. Everyone gets the same balloon with the same **hidden pop point**, drawn each round from **8–20 pumps** (weighted towards the middle: 8–10 ⅙ · 11–17 ⅔ · 18–20 ⅙).
7. **🎈 Pump** = +1 size. Reach the pop point → 💥 it pops: size **0** for this round.
8. **✋ Stop** keeps the size. Out of time (25 s) = stops where it is.
9. Place = biggest kept size (popped = last, all popped share last).

### 🐑 Lonely Gate (3 picks × 11 s · 8→11 owner 2026-12-05)
10. 3 gates (🟥 🟨 🟦). Each pick, everyone taps a gate in secret; then the gates open together.
11. A pick scores: the gate with the **fewest** sheep **🌿 3** each, the middle **🌿 1**, the most **0**; gates with the same count share the **higher** score; an empty gate is not counted.
12. Out of time (11 s) = a random gate.
13. Place = most 🌿 over the 3 picks.

### ⏱ Ten Seconds (20 s)
14. Tap **▶ Go** to start your own clock (everyone starts on their own tap); the time shows for the **first 3 s**, then hides (`?.??`).
15. Tap **✋ Stop** as close to **10.00 s** as you can; your time and the gap (`+0.42` / `−0.17`) show at the round result.
16. Place = smallest gap (early and late are the same). Never tapped ▶ Go, or no ✋ Stop by 20 s = last.

### 🎯 Point Eight (25 s · 15→25 owner 2026-12-05) — mini-game 4 (owner approved 2026-12-05, ตัวคูณ 0.8)

26. Everyone picks a whole number **0–100** at the same time in **25 s** (a number pad + **−/+** buttons; the pick is secret and can change until the time ends). Out of time = **a random number**.
27. 🎯 target = **0.8 × the average** of everyone's numbers (**2 decimals**).
28. Place = **nearest to the target**; equal distance shares the **higher** place (rule 2's tie rule).
29. The round result: everyone's number on a **0–100 line**, the average, the 🎯 target, and who was nearest.

### 🤖 levels
17. Bots play by the same rules with no peeking (they never get the pop point or the other picks before the gate opens).
    - 🎈: Easy stops at a random 6–14 (often pops) · Medium stops around 11 (a random 10–13) · Hard 🧠 stops where it would win most against the others' usual sizes.
    - 🐑: Easy random · Medium avoids the gate that was most crowded last pick on 30 % of picks, else random · Hard 🧠 picks from each bot's habit so far (on 70 % of picks, else random).
    - ⏱: gap spread Easy ±0.9 s · Medium ±0.4 s · Hard 🧠 ±0.15 s.
    - 🎯: 🥄 Easy a random **20–80** · 🥄🥄 Medium thinks one step (**≈ 0.8 × 50 = 40 ± 6**) · 🧠 Hard models what each player picked in the earlier 🎯 rounds tonight (the prior 40 until seen) and solves n = 0.8 × Σothers / (seats − 0.8) — on **30 %** of its picks, else one step (as 🐑's 70 % read; a Hard that always solves won 76.9 % of nights vs 3 Medium, over rule 18's cap). Bots never see my pick before the lock-in.
18. Fairness target (stage 1 check, 2000 nights a cell, 4 seats; **since 2026-12-05 over nights WITH the 4th game**): Hard vs 3 Medium wins **35–60 %** of nights (fair 25), Easy vs 3 Medium **≤ 20 %**, Medium vs 3 Medium **20–30 %**; no mini-game is decided by luck alone (Hard beats Easy in each one ≥ 55 %, a tie counting as half — in 🎯 that is one-step thinking beating random). *(Stage 1 change, owner 2026-12-04: was 35–55 % and ≥ 60 %.)*
    With the 4 games (2026-12-05): Hard vs 3 Medium **58.7 %** · Easy **11.3 %** · Medium **25.2 %** · Hard beats Easy 🎈 **59.5 %** · 🐑 **55.4 %** · ⏱ **92.8 %** · 🎯 **73.8 %**.

### Kept, logged, lock, music, tutorial
19. `localStorage`: `ptSeats`, `ptLevel`, `ptSound`, `ptStats`, `ptTourSeen`, `ptAnimSeen`.
20. `game_plays`: game **`party`** (add to `firestore.rules` — deploy rules), mode `<seats>p-l<level>`, **5 rounds** (seconds each), score = my points, win `w` when I win (a 🤝 shared win counts), res per round = the mini-game + my place (`b1` 🎈 1st · `g2` 🐑 2nd · `t4` ⏱ 4th). Admin 🎮: a 🎪 chip, unit "night", best = most points.
21. 🏆 Top 5 counts **nights won against 🧠 Hard bots** (`<n>p-l3`), as 🎲 🃏 💰.
22. 🔒 opens at **LV.3** (proposed: a light game for the start — the owner may pick another LV). ORDER gets `party` after `spot`.
23. 🎵 `public/assets/sounds/party-bgm.mp3` = party-a 'Balloon Pop Groove' — owner's pick 2026-12-04 (19.2 s loop, 48 kHz mono 96 kbps, −24.3 LUFS), 0.25 / 0.08 under a voice / 🔇 kept / hidden page / ✕ — the kit's player.
24. 🎬 Step tutorial `party-anim.js` (`PTAnim` on `game-tutor.js`; owner-approved script 2026-12-05, V101.469): A = **8 steps** on the real screens through `PT._demo` — the teacher plays one night with 3 bots, the demo order forced to 🎈 → 🐑 → ⏱ → 🎯 → 🎈: 1 the seat row + round dots ○○○○○ · 2 🎈 she pumps 3×, stops, a bot pops · 3 the 🎈 result + points 3·2·1 · 4 🐑 the picks and the gates opening · 5 ⏱ the clock runs 3 s then `?.??`, she stops · 6 🎯 she types 32 → the 0–100 result line with the average + target · 7 the dots ✓✓✓✓🔥 + the round-5 card ×2 · 8 the podium + Top 5. One voice a step, `public/party-voice/a1…a8.mp3` (recorded separately by the owner; a missing file just waits the fallback time). B = ▸ **Try it** (nothing counted or saved, no `game_plays`): 1 🎈 pump ≥ 2× then ✋ Stop (a pop = hint `b1`; the 2nd miss points at ✋) · 2 🐑 tap a gate before the time ends, then the gates open (time-out = hint `b2`) · 3 🎯 type a number, then the result line (time-out = hint `b3`; the 2nd miss: the teacher types 40 + Next ▸) · then "พร้อมแล้ว!" → ▸ Play. Opens paused on step 1 (**▶ Start tutorial**); the first open keys on `ptAnimSeen`; ❓ replays it outside a night; its 📄 Rules = the one-page tour (rule 25, t1–t6 untouched). Voice: teacher Kore, polite นะคะ/ค่ะ, matched to Count a6/b3.
25. ❓ 📄 Rules: one page, **6 lines** in this order: intro · 🎈 · 🐑 · ⏱ · 🎯 · points (🎯 sits with the mini-games, the points line last — owner 2026-12-05), voice `public/party-voice/t1…t6.mp3` one per line in order, silent until 🔈 Listen. All six voices approved by the owner (t1–t4 and the points line 2026-12-04; the 🎯 line 2026-12-05 — teacher Kore, matched to Count a6/b3, −16 LUFS, 24 kHz mono 64 kbps); t5/t6 renamed 2026-12-05 to follow the new line order.

    | # | Line (EN) | Thai (voice) |
    |---|---|---|
    | 1 | 5 quick mini-games · everyone plays at the same time | ห้ามินิเกมสั้น ๆ ทุกคนเล่นพร้อมกันนะคะ |
    | 2 | 🎈 Pump the balloon and stop before it pops · biggest wins | สูบลูกโป่งแล้วหยุดก่อนแตก ลูกใหญ่สุดชนะค่ะ |
    | 3 | 🐑 Pick the gate the fewest others pick | เลือกประตูที่คนเลือกน้อยที่สุดนะคะ |
    | 4 | ⏱ Stop the hidden clock at 10.00 s | หยุดนาฬิกาที่ซ่อนอยู่ให้ตรงสิบวินาทีค่ะ |
    | 5 | 1st 3 · 2nd 2 · 3rd 1 points · the last round counts double | ที่หนึ่งได้สาม ที่สองได้สอง ที่สามได้หนึ่ง รอบสุดท้ายคะแนนคูณสองค่ะ |
    | 6 | 🎯 Pick 0–100 · nearest to 0.8 × the average wins | เลือกเลขศูนย์ถึงร้อย ใกล้แปดสิบเปอร์เซ็นต์ของค่าเฉลี่ยที่สุดชนะค่ะ |

## Screens

- **Night bar** (top, every round): 5 dots (done ✓ · now ● · 🔥 on round 5), the score strip (faces + points, leader 👑), ❓ 🔊 ✕.
- **🎈**: one big balloon that grows with each pump (it wobbles more near the middle sizes, the same for everyone — no hint of the pop point), size number, ⏱ bar, 🎈 Pump (big) · ✋ Stop; the others as small faces with ⏳ / ✋ (sizes hidden until the result).
- **🐑**: 3 big gates, pick 1/3 · 2/3 · 3/3, ⏱ bar; after the gates open: sheep faces under each gate and the 🌿 each scored.
- **⏱**: one big ▶ Go / ✋ Stop button, the clock (visible 3 s, then `?.??`), the others' ⏳ / ✋.
- **🎯**: my number big (or `—`), a 1–9 / − 0 + pad, ⏱ bar, the others' ⏳ / ✅ (numbers hidden until the result); its round result adds the 0–100 line with every number, the average `|`, the 🎯 target and the nearest highlighted.
- **Round result**: places with faces, the round's numbers (sizes / 🌿 / gaps), +points (×2 on round 5).
- **End**: podium, totals, my place line, Top 5, ⬅ Games · ↻ Play again.

## Mockup at 390 px (🎈 round)

```
┌──────────────────────────────────────┐
│ 🎪 Party Night  ✓ ✓ ● ○ 🔥   ❓ 🔊 ✕ │
│ 🙂You 5  🦊Fox 7👑  🦉Owl 3  🐱Cat 4   │
├──────────────────────────────────────┤
│ Round 3 · 🎈 Pop Last                 │
│ Pump · stop before it pops            │
│                                      │
│               .-""-.                 │
│              /      \                │
│             |   12   |               │
│              \      /                │
│               `-..-'                 │
│                  )                   │
│ ⏱ ▓▓▓▓▓▓▓▓░░░░ 9 s                  │
│ 🦊 ⏳   🦉 ✋   🐱 ⏳                   │
│                                      │
│ [   🎈 Pump   ]     [ ✋ Stop ]      │
└──────────────────────────────────────┘
```

## Files

- `public/party-rules.js` (`window.PartyRules`): the night (rounds, order, points, ties, ×2), the 3 mini-games' scoring, the bots, `view()` without hidden values (no pop point before the result).
- `public/party.js` (`window.partyOpen`, `window.PT` for tests): kit key `pt` → `#ptModal`.
- `public/party-anim.js` (the 🎬 tutorial on `game-tutor.js`), `public/party-voice/a*.mp3 b*.mp3 t1…t6.mp3`, `public/assets/sounds/party-bgm.mp3`.
- Wiring: three tiles in `index.html` (`sch-party-btn`, `gs-party`, `u-party-chip`), `game-lock.js` (`party: 3`, ORDER after `spot`), `firestore.rules` (`game_plays` game `party`), `game-top-rank.js` both copies, `game-top.js`, `game-admin.js` (🎪 chip, unit night, best = most points), `christmas.js` (quiet + no snow in `ptModal`), `game-patch-gen.cjs` (paths for v1.N).

## Scripts that drive it

- `scripts/party-rules-check.cjs` (no browser): rule 1 over 10 000 nights (each game ≥ 1, never twice in a row); points + ties (rule 2) on hand-made places; ×2 on round 5; shared win; 🎈 pop point range + weights, pop = 0, time-out keeps the size, all popped share last; 🐑 scoring incl. equal and empty gates, random time-out; ⏱ gap both ways, no tap = last; 🎯 whole number 0–100, target 0.8 × the average (2 dec), nearest wins, equal distance shares, a random number on time-out, the bots' 🎯 levels; bots never read hidden values (a view without them); rule 18 over 2000 nights a cell (with the 4th game since 2026-12-05), numbers printed with `PARTY_SIM=1` and written in the header of `party-rules.js`.
- `scripts/party-qa.cjs` (the kit harness, 390 × 844 + 320 / 360 px): tile + 🔒 LV.3; first open = the 🎬 tutorial paused on step 1 (its 📄 Rules = the one-page tour, 6 lines; ✕ writes `ptAnimSeen`); lobby chips kept; a seeded night: 🎈 pump + stop, a 💥 pop, 🐑 3 picks + a time-out, ⏱ Go/Stop with the hidden clock after 3 s, 🎯 the pad + −/+ (secret until the result, 🎲 random on time-out, the 0–100 result line with the average and target, in round 5 with 🔥 ×2); round results and points; podium + a shared win; `game_plays` row (5 rounds, res codes b/g/t/p); music duck; 320 px nothing sideways at 6 seats.
- `scripts/party-anim-qa.cjs` (the 🎬 tutorial, V101.469, on the real `index.html`): first open paused on step 1 (no voice, still) with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1 inside it; the 8 steps a1…a8 in order on the real screens with their captions (EN; TH + KR on hover) and highlights; ⏸ ▶ ⏭ ↺; 📄 Rules = the one-page tour and back; ✕ = `ptAnimSeen`, the next open = the lobby; ❓ replays it; ▸ Try it: 🎈 (a pop = hint b1, the 2nd miss points at ✋), 🐑 (time-out = hint b2), 🎯 (time-out = hint b3, the 2nd miss types 40 + Next ▸), "พร้อมแล้ว!" ▸ Play; the hint captions show even with no mp3; nothing logged (no `game_plays`), nothing saved.
- Lists of games updated (`game-lock-qa`, `game-names-qa`, `games-row-qa`, `games-section-qa`, `settings-in-info-qa`, `cereal-header-qa`, `christmas-snow-music-qa`, the tile counts in the games' own tests, `game-patch-check`).

## What usually lies

- **"Same time" with bots.** Bots must not wait for my move or react to it; they decide on their own clock. A bot that stops 🎈 right after I do is peeking.
- **The pop point leaking.** It must not be in the DOM, the view, or the balloon's look before the result (the wobble is the same for every point).
- **Ties.** Shared places (rule 2) and the shared win (rule 4) are the easy bugs; both have their own asserts.
- **⏱ on a slow phone.** Use `performance.now()` between the two taps, not the timer that draws the clock.
- **Ten Seconds while ❓ is open.** The kit's clock stands still, but my own ⏱ must also pause (or the round restarts) — check it.
- **320 px with 6 seats.** The score strip must fit in one line (`K.seatName`).
- Fake `Audio` in tests: voice and music are not heard; the owner listens once by ear.
