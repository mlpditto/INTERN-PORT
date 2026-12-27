# 🧪 Fume Hall · walk 9 lab rooms, read your test strip and the Scout's mask, share the clean rooms' samples (V101.496)

Status: **APPROVED by the owner 2026-12-08** (first draft "อนุมัติตามร่าง", 9 rooms / 4 leaks, **LV.6**, name 🧪 Fume Hall; then, after the
2,000-game sim showed the first draft ended in a shared 1st 97 % of the time with 64 % of seats sent to the clinic, **fix B**: a private
strip for every seat, 🧪 samples in clean rooms, 🫁 3).
**Nobody left — APPROVED 2026-12-08** ("คนอยู่นานสุดชนะ"): a live game ended with every seat in the clinic and everyone on 0; the sim puts that at 14–18 % of all-Medium games. Now the seats that lasted longest win by most `🧪` and keep it (rule 9b). 🫁 4 was turned down: the clinic would fall to 0.7 % and the run would lose its edge.
**Clue B1 — wing signs: APPROVED 2026-12-08** ("B1 ป้ายปีก 3×3", then "อนุมัติตามร่าง"). The sim then showed the signs alone made the run too safe and too even
(clinic 3.6 %, a shared 1st in 83 % of games), so the owner approved **"ป้าย + 🧯2 + โบนัส Scout"**: start with `🧯 2`, a Scout who chose `🙂` in a clean room gets **+3 `🧪`**, and the Hard gate floor is 33 %.
Owner request 2026-12-08: "นำเกมหน้ากากแก๊ส ใน Alice in Borderland มาพัฒนา".
**V101.538 (owner 2026-12-12):** Thai text through the site EN/TH switch, clear 🎵 Music / 🔊 All sound captions, a plainer Thai fork screen (heading, the clue as if → then, what each door costs / gives) and **👀 Watch bots** — see [fume-watch.md](fume-watch.md) (W1–W9, T1–T2, FK1–FK3). Thai voice (Kore, Thai mode only): rules line 7 `fume-voice/t7.mp3` and the watch narrator `fume-voice/w/w01–w17`.

**Originality line:** the show's gas game (a train, 8 cars, 4 with gas, 5 canisters, a canary in each car) is the inspiration for a
mechanic family only — hidden hazard rooms + a known hazard count + a limited supply of protection. We keep none of its setting,
numbers, props, names or story: a hospital lab wing, 9 rooms / 4 leaks in 3 wings, 🫁 3 lungs + 🧯 2 filters, a private test strip for every
seat, a rotating 🧭 Scout who must show their mask first, and 🧪 samples shared by the brave in clean rooms. No death, no gore: a hit
costs a `🫁` lung; at 0 you are "sent to the clinic" (out of the run).

## 🚪 Forks — logic doors — APPROVED 2026-12-09 ("อนุมัติตามร่าง", then tune **A** after the sim)
Owner request 2026-12-08: "เพิ่มความท้าทายให้รวมเกมใน Alice in Borderland เกมแรกที่พระเอกเล่น", then picked **"ประตูคำใบ้ตรรกะ"**.
**Originality line:** the show's first game (pick one of two doors, a clue says which one is safe, a clock) inspires the mechanic only.
We keep none of its names, door words, props, numbers or story: here it is a lab corridor fork, the clue is a logic line built from
**this run's own public history**, and a wrong door costs `🧪` samples, never a lung.

### How it looks (user POV)
1. After the last room of each wing (after rooms **3, 6 and 9**) the hall shows **`🚪 Fork · Wing A`**: two doors `🚪 Left` and `🚪 Right`
   and one clue card. ⏱ **15 s**.
2. Every seat still in picks a door **in secret, at once** (the Scout has no special turn at a fork). Masks are not offered.
3. Reveal: which door had fumes, everyone's door, `🧪 −3` for the wrong door, `🧪 +3` for the right one.

### Rules (each line checked by a script)
F1. **3 forks a run**, after rooms 3, 6, 9 (a fork is not a room: it does not count in the 9 rooms, the 4 leaks or the wing signs).
    The run still ends at once when ≤ 1 seat is in (no fork is played then).
F2. Each fork has **exactly one fumes door** (seeded, 50/50). The clue **always** decides it: a player who reads the public history correctly is never wrong.
F3. The clue is built **only from public facts of the run so far** (opened rooms, the wing signs, everyone's revealed picks) — never from strips or closed rooms. One of three kinds, seeded:
    - **Memory**: `Fumes are behind Left if room 2 leaked — otherwise Right.`
    - **Count**: `Fumes are behind Right if 2 or more seats went 🙂 in room 5 — otherwise Left.`
    - **Two signs, one lies**: each door has a sign (`I am clean` · `The other door has fumes` · `Room 4 was clean` …) and the card says
      `Exactly one sign tells the truth.` The engine keeps a pair of signs only when exactly one of the two worlds fits.
F4. Wrong door = **−3 `🧪`** (never below 0; a mask never helps at a fork; no `🫁` is lost). Right door = **+3 `🧪`** each (not shared). Out of time = **the wrong door** (shown `⏱💥`).
    *Tune A (owner 2026-12-09):* the first draft (wrong = −1 `🫁`) sent 69.7 % of all-Medium seats to the clinic (gate 15–40 %); −3 `🧪` keeps it at 33.5 %.
F5. Places, rule 9b and `game_plays` keep their rules; `res` adds one code per fork walked: `d` + `r` / `w` / `t` (right / wrong / timed out), e.g. `'dr'`.
F6. `view(g, s)` carries the clue and both doors, never which door has fumes until the reveal.
F7. **Bots** read the same public clue: 🥄 Easy right **55 %**, 🥄🥄 Medium **75 %**, 🥄🥄🥄 Hard **95 %** (seeded), so the human who reads well has an edge.
F8. Balance gate (rule 16) is rerun with forks and must still pass; if not, the fork reward/cost is tuned and shown to the owner before shipping.
F9. Rules page gets a 7th line: `🚪 After each wing, a fork: read the clue, pick a door. Wrong door −3 🧪, right door +3 🧪.`
    (voice line t7 recorded later, the other six stay as they are).

## Scope (ขอบเขต)
Stage 1 (this doc, one PR): ▸ play **you + 🤖 bots** on the 🧰 game kit, **4 seats** by default (lobby chips 3 · 4 · 5 · 6), 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard.
Stage 2 (own PR, later): 🌐 friends rooms with the strips and secret picks kept server-side.
The 🎬 step tutorial and its Thai voice come after stage 1 (script to the owner for ✓ first, as the other games).

## How to get to it (user POV)
1. Games grid / 🎮 Games / 🎮 menu ▸ **🧪 Fume Hall** (18th tile, after ⛵). Below LV.6: `🔒 LV.6` and the lock sheet.
2. **Lobby**: 2-line EN rule summary (TH/KR on hover), seats `3 · 4 · 5 · 6 · 7 · 8 · 9`, bot level `🥄 · 🥄🥄 · 🥄🥄🥄`, 🏆 Top 5 line, ❓ tutorial; last row `📄 Rules │ ▸ Start`.
3. **The hall**: a row of 9 doors in **3 wings** `A │ B │ C` (opened ones show `🟢` or `☣`); each wing shows its sign `☣ 1` once you reach it (`☣ ?` before); the top line says `Room 3 of 9 · Wing A ☣ 1 in 1 room left · ☣ 3 leaks in 7 rooms left`. Every seat card shows `🫁` lungs, `🧯` filters and `🧪` samples.
4. **Each room**: your private strip shows `🟢 clean` or `🟣 fumes` ("right 7 times in 10"). The `🧭` badge marks the Scout.
   - When **you** are Scout: tap `😷 Mask` or `🙂 No mask` — everyone then sees your choice.
   - When a bot is Scout: its choice shows (`🧭 Owl: 😷`), then you pick (⏱ 12 s); the seat strip shows `⏳` / `✅` only.
5. **Reveal** (`▸ Next` with bots): the door opens `🟢 Clean` or `☣ Fumes`, everyone's pick, who spent a `🧯`, who lost a `🫁`, who went to the clinic, and in a clean room `🧪 +4 each` for the seats that went bare (`🧭 +3` for a bare Scout).
6. **End** (after room 9, or once ≤ 1 seat is still in): places, the per-room line (`🟢🙂 ☣😷 ☣🙂💥 …`), 🏆 Top 5, `⬅ Lobby · ↻ Play again`.

## Rules (กติกา) — each line is checked by a script

### The game
1. 1 game = **1 run of 9 rooms**, ~3–4 min. **3–9 seats** (default 4: You + 🤖 Fox · Owl · Cat · Bear · Duck). Owner 2026-12-26: the bot table holds up to 9. The 👀 watch table stays 6. Bots fill every seat that is not you.
2. Every seat starts with **`🫁 3` lungs**, **`🧯 2` filters** and **`🧪 0` samples**. Exactly **4 of the 9 rooms leak** (a seeded shuffle); the count is public, which rooms is hidden.
3. **Each room**, every seat still in gets its own **private test strip**: `🟣 fumes` or `🟢 clean`, the truth with **70 %** probability (drawn per seat, per room).
2b. **Wing signs (clue B1)**: the 9 rooms are **3 wings of 3** (A = 1–3, B = 4–6, C = 7–9). On entering a wing its sign shows, **to all**, how many of its 3 rooms leak (0–3; the 4 leaks are shuffled over all 9 rooms, so any split such as `2 · 1 · 1` or `3 · 0 · 1` can happen). Room 1 shows wing A; room 4 shows wing B **and** wing C (C = 4 − A − B, so it is shown rather than left for players to work out). Which room inside a wing leaks stays hidden. When a wing's leaks left = 0 or = its rooms left, the room is certain — that is part of the game.
3b. The **🧭 Scout** rotates: room 1 = a random seat, then the next seat still in, clockwise.

### A room
4. **The Scout picks first, in public**: `😷 Mask` or `🙂 No mask`; the choice binds the Scout and is shown to all. A strip is **never** shown to anyone but its owner, not even after the reveal.
5. **Everyone else picks in secret, at once** (⏱ 12 s). Out of time = **`🙂 No mask`** (the clock never spends a filter); a Scout out of time is `🙂` too. A seat with `🧯 0` can only pick `🙂`.
6. **Reveal**:
   - `😷` spends 1 `🧯`, whatever the room is.
   - `☣` room: every `🙂` seat loses **1 `🫁`**.
   - `🟢` room: **12 `🧪`** split evenly among the seats that went `🙂` (`Math.floor(12 / k)` each, the rest lost); nobody bare → nobody gets any.
   - **Scout bonus**: in a `🟢` room a Scout who **chose** `🙂` gets **+3 `🧪`** on top of the share (not when the clock picked for it).
7. `🫁 0` = **sent to the clinic**: out of the rest of the run (no picks, never Scout), keeps its `🧪` and the room it reached.
8. The run ends after room 9, or at once when **≤ 1 seat** is still in.

### Places
9. Rank: **still in** before the clinic → **most `🧪`** → more `🫁` → more `🧯`; clinic seats after them by the later room reached → most `🧪` → more `🧯`; else a **🤝 shared place** (`1, 2, 2, 4`; a shared 1st counts as a win).
9b. **Nobody left**: if every seat ends in the clinic, the rule above already puts the seats sent there in the latest room first, by most `🧪`; that 1st place (or a 🤝 shared 1st) **wins** and keeps its `🧪` as the score. The end card says `🏥 Nobody left · the last ones standing win by 🧪`.
10. `game_plays`: game `'fume'`, mode `'<n>p-l<lv>'`, `rounds` = rooms played, `score` = my `🧪` (0 from the clinic, except a rule-9b winner, who keeps it), `win = 'w' | 'l'`, `res` = one code per room I walked (`c`/`f` = clean/fumes + `m`/`n` = mask/no mask, e.g. `'fn'`).

### What is shown vs hidden
11. **Public**: room number, leaks left / rooms left, the signs of the wings reached so far, every seat's `🫁` `🧯` `🧪` and in / clinic, who is Scout and (once picked) the Scout's choice, every opened room and everyone's picks in it.
12. **Hidden**: other seats' strips (always), the rooms still closed, other seats' current secret pick until the reveal. `view(g, s)` carries only seat s's own strip, never the room order.

### Bots (public view + their own strip only)
13. **🥄 Easy**: as Scout follows its strip; otherwise copies the Scout half the time, else a coin flip; never counts leaks.
14. **🥄🥄 Medium**: p(leak) = **this wing's** leaks left / this wing's rooms left (a certain room is played as certain), then updated by its own strip and the Scout's choice (taken as an honest 70 % strip; a Scout with `🧯 0` says nothing); masks when p ≥ 0.5 (0.3 when it holds a `🧯` for every leak left, 0.15 lower on its last `🫁`); as Scout it is honest.
15. **🥄🥄🥄 Hard**: the same reading, plus it knows when a Scout's choice says nothing (a fair Scout would pick it on either strip) and keeps each Scout's record; counts how many others will go bare for this room's `🧪` share; plans the rooms left exactly with every wing sign it has seen (keeps `🧯` for the wing that needs them; stay in → `🧪` → `🫁` → `🧯`); as Scout it may **bluff `😷` on a `🟢` strip** at most once a run, with a spare `🧯`, when another seat is level or ahead.
16. **Balance gate (script, 2,000 seeded 4-seat games a cell, a shared 1st = 1/k of a win; unchanged by clue B1, rerun with the signs):** Hard vs 3 Medium **33–60 %** · Easy vs 3 Medium **≤ 18 %** · Medium vs 3 Medium **22–28 %** · seats sent to the clinic (all Medium) **15–40 %**.

### Shell (มาตรฐานโปรเจกต์)
17. Game kit header `🎵` `🔊` `❓` `✕`; English on screen, Thai + Korean in `title`; the 📄 Rules page shows EN then TH.
18. Phone 320 px: the 9 doors fit one row, the seat strip fits 3–6 seats, nothing sideways or cut, buttons ≥ 44 px tall; words "game" / "room", never "night" / "คืน"; no pts and no beri (owner decision 2026-12-04); no death words, "clinic" only.

## The rules page (📄, 7 lines — line 7 voice recorded later)
1. Walk through 9 lab rooms in 3 wings. 4 rooms leak — each wing's sign says how many inside it.
2. You have 🫁 3 lungs and 🧯 2 filters. Fumes without a mask cost 1 🫁. At 0 you go to the clinic.
3. Each room you get your own test strip. It is right 7 times in 10. Nobody else sees it.
4. The 🧭 Scout chooses 😷 or 🙂 first, out loud. Then everyone else chooses in secret.
5. A mask uses a filter. Clean rooms share 12 🧪 among everyone without a mask — a bare Scout gets 3 more.
6. Stay out of the clinic with the most 🧪 to win. ⏱ 12 s a room — out of time means no mask.
7. 🚪 After each wing, a fork: read the clue, pick a door. Wrong door −3 🧪, right door +3 🧪.

## Files
- `public/fume-rules.js` — pure engine + bots (`window.FumeRules`, `module.exports`).
- `public/fume.js` — screens on the 🧰 game kit (`window.Fume`, `window.fumeOpen`).
- `public/index.html` — tile, menu, schedule row + `<script>` tags.
- `public/game-lock.js` / `public/game-top-rank.js` / `functions/game-top-rank.js` / `public/game-top.js` — LV.6 lock (ORDER after ⛵) and 🏆 Top 5 (wins vs 🥄🥄🥄 Hard).

## Scripts that drive it
- `scripts/fume-rules-check.cjs` — rules 1–16 on hand-made states (Scout rotation skips the clinic, a mask spends a filter in a clean room, `🧯 0` forces `🙂`, timeouts are `🙂`, the 12 `🧪` split + remainder lost, no strip or room order in another seat's `view()`, the end at ≤ 1 seat, places) + the 2,000-game balance sim (`FUME_SIM=1` prints the table).
- `scripts/fume-qa.cjs` — tile, lobby, a seeded full run vs bots (you as Scout and a bot as Scout), the reveal, `game_plays`, 320 / 360 / 390 fit for 3–6 seats, rules 17–18. `FUME_SHOTS=<dir>` saves the screens.

## What usually lies
- **Strip leak**: a strip lives only in its owner's view; logging it in `res`, the reveal, the DOM of another seat or `view()` breaks the game.
- **Scout order** must skip clinic seats, and a Scout who just went to the clinic is not Scout next room.
- **Timeout** must default to `🙂` — defaulting to `😷` would burn filters silently.
- **Counting**: "leaks left" drops only on an opened `☣` room, never on a mask choice; a wing's count drops the same way.
- **Wing signs**: wing B/C signs must not reach `view()` before room 4; the sign is a count, never which room.
- **Scout bonus** goes only to a Scout who picked `🙂` itself; a timed-out Scout gets the share but no `+3`.
- **Sample split**: only the `🙂` seats share a clean room; a `😷` seat in a clean room gets nothing and still spends its `🧯`.

## Stage 1 build notes
- Sim (scripts/fume-rules-check.cjs, `FUME_SIM=1`, 2,000 seeded 4-seat games a cell): Hard vs 3 Medium 35.3 % ✓ · Easy vs 3 Medium 15.8 % ✓ · Medium vs 3 Medium 25.7 % ✓ · all-Medium clinic 26.7 % a seat ✓. Hard sits close to its 35 % floor: the game is luck-heavy by nature (one strip and one Scout a room).
- First draft vs fix B (all Medium): shared 1st 97 % → 58 %, clinic 64 % → 27 %.
- Built in V101.496 (stage 1, you + 🤖 bots): the 18th game, 🔒 LV.6 after ⛵ (game-lock ORDER `… 'liar', 'tide', 'fume', 'grid' …`), `game_plays` game `'fume'` in firestore.rules (deploy rules + functions after merge). The tour has no voice yet (no 🔈 Listen until the 6 lines are recorded); the BGM file `assets/sounds/fume-bgm.mp3` is picked later (the 🎵 hook is in).
- Stage 2 (own PR): 🌐 friends rooms with every strip kept server-side.
- Clue B1 sim (2,000 seeded 4-seat games a cell): signs alone → Hard 34.0 % · Easy 12.0 % · Medium 24.7 % · clinic 3.6 % · shared 1st 83 %; signs + `🧯 2` + Scout bonus +3 → Hard 33.9 % · Easy 12.5 % · Medium 24.8 % · clinic 34.2 % · shared 1st 44 % (stage 1 without signs: 56 %). Medium reads the signs as well as Hard, so Hard's edge narrows; the floor moved 35 → 33 %.
- 🚪 Forks (V101.498): 3 forks after rooms 3 · 6 · 9 while ≥ 2 seats are in, tune A (wrong door or out of time −3 🧪, never below 0, no 🫁; right door +3 🧪); bots right 55 / 75 / 95 %. Sim (`FUME_SIM=1`, 2,000 seeded 4-seat games a cell): Hard vs 3 Medium 49.7 % ✓ (33–60 %) · Easy vs 3 Medium 7.9 % ✓ (≤ 18 %) · Medium vs 3 Medium 24.9 % ✓ (22–28 %) · all-Medium clinic 33.5 % a seat ✓ (15–40 %) · shared 1st 25.3 % (was 44 %). The first draft (a wrong door cost 1 🫁) failed the clinic gate at 69.7 %. 🔈 Listen reads t1–t6 only (game-kit `voices: 6`) until line 7 is recorded.
