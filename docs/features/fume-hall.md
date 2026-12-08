# 🧪 Fume Hall · walk 9 lab rooms, read your test strip and the Scout's mask, share the clean rooms' samples (V101.496)

Status: **APPROVED by the owner 2026-12-08** (first draft "อนุมัติตามร่าง", 9 rooms / 4 leaks, **LV.6**, name 🧪 Fume Hall; then, after the
2,000-game sim showed the first draft ended in a shared 1st 97 % of the time with 64 % of seats sent to the clinic, **fix B**: a private
strip for every seat, 🧪 samples in clean rooms, 🫁 3).
Owner request 2026-12-08: "นำเกมหน้ากากแก๊ส ใน Alice in Borderland มาพัฒนา".

**Originality line:** the show's gas game (a train, 8 cars, 4 with gas, 5 canisters, a canary in each car) is the inspiration for a
mechanic family only — hidden hazard rooms + a known hazard count + a limited supply of protection. We keep none of its setting,
numbers, props, names or story: a hospital lab wing, 9 rooms / 4 leaks, 🫁 3 lungs + 🧯 3 filters, a private test strip for every
seat, a rotating 🧭 Scout who must show their mask first, and 🧪 samples shared by the brave in clean rooms. No death, no gore: a hit
costs a `🫁` lung; at 0 you are "sent to the clinic" (out of the run).

## Scope (ขอบเขต)
Stage 1 (this doc, one PR): ▸ play **you + 🤖 bots** on the 🧰 game kit, **4 seats** by default (lobby chips 3 · 4 · 5 · 6), 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard.
Stage 2 (own PR, later): 🌐 friends rooms with the strips and secret picks kept server-side.
The 🎬 step tutorial and its Thai voice come after stage 1 (script to the owner for ✓ first, as the other games).

## How to get to it (user POV)
1. Games grid / 🎮 Games / 🎮 menu ▸ **🧪 Fume Hall** (18th tile, after ⛵). Below LV.6: `🔒 LV.6` and the lock sheet.
2. **Lobby**: 2-line EN rule summary (TH/KR on hover), seats `3 · 4 · 5 · 6`, bot level `🥄 · 🥄🥄 · 🥄🥄🥄`, 🏆 Top 5 line, ❓ tutorial; last row `📄 Rules │ ▸ Start`.
3. **The hall**: a row of 9 doors (opened ones show `🟢` or `☣`); the top line says `Room 3 of 9 · ☣ 3 leaks in 7 rooms left`. Every seat card shows `🫁` lungs, `🧯` filters and `🧪` samples.
4. **Each room**: your private strip shows `🟢 clean` or `🟣 fumes` ("right 7 times in 10"). The `🧭` badge marks the Scout.
   - When **you** are Scout: tap `😷 Mask` or `🙂 No mask` — everyone then sees your choice.
   - When a bot is Scout: its choice shows (`🧭 Owl: 😷`), then you pick (⏱ 12 s); the seat strip shows `⏳` / `✅` only.
5. **Reveal** (`▸ Next` with bots): the door opens `🟢 Clean` or `☣ Fumes`, everyone's pick, who spent a `🧯`, who lost a `🫁`, who went to the clinic, and in a clean room `🧪 +4 each` for the seats that went bare.
6. **End** (after room 9, or once ≤ 1 seat is still in): places, the per-room line (`🟢🙂 ☣😷 ☣🙂💥 …`), 🏆 Top 5, `⬅ Lobby · ↻ Play again`.

## Rules (กติกา) — each line is checked by a script

### The game
1. 1 game = **1 run of 9 rooms**, ~3–4 min. **3–6 seats** (default 4: You + 🤖 Fox · Owl · Cat · Bear · Duck). Bots fill every seat that is not you.
2. Every seat starts with **`🫁 3` lungs**, **`🧯 3` filters** and **`🧪 0` samples**. Exactly **4 of the 9 rooms leak** (a seeded shuffle); the count is public, which rooms is hidden.
3. **Each room**, every seat still in gets its own **private test strip**: `🟣 fumes` or `🟢 clean`, the truth with **70 %** probability (drawn per seat, per room).
   The **🧭 Scout** rotates: room 1 = a random seat, then the next seat still in, clockwise.

### A room
4. **The Scout picks first, in public**: `😷 Mask` or `🙂 No mask`; the choice binds the Scout and is shown to all. A strip is **never** shown to anyone but its owner, not even after the reveal.
5. **Everyone else picks in secret, at once** (⏱ 12 s). Out of time = **`🙂 No mask`** (the clock never spends a filter); a Scout out of time is `🙂` too. A seat with `🧯 0` can only pick `🙂`.
6. **Reveal**:
   - `😷` spends 1 `🧯`, whatever the room is.
   - `☣` room: every `🙂` seat loses **1 `🫁`**.
   - `🟢` room: **12 `🧪`** split evenly among the seats that went `🙂` (`Math.floor(12 / k)` each, the rest lost); nobody bare → nobody gets any.
7. `🫁 0` = **sent to the clinic**: out of the rest of the run (no picks, never Scout), keeps its `🧪` and the room it reached.
8. The run ends after room 9, or at once when **≤ 1 seat** is still in.

### Places
9. Rank: **still in** before the clinic → **most `🧪`** → more `🫁` → more `🧯`; clinic seats after them by the later room reached; else a **🤝 shared place** (`1, 2, 2, 4`; a shared 1st counts as a win).
10. `game_plays`: game `'fume'`, mode `'<n>p-l<lv>'`, `rounds` = rooms played, `score` = my `🧪` (0 from the clinic), `win = 'w' | 'l'`, `res` = one code per room I walked (`c`/`f` = clean/fumes + `m`/`n` = mask/no mask, e.g. `'fn'`).

### What is shown vs hidden
11. **Public**: room number, leaks left / rooms left, every seat's `🫁` `🧯` `🧪` and in / clinic, who is Scout and (once picked) the Scout's choice, every opened room and everyone's picks in it.
12. **Hidden**: other seats' strips (always), the rooms still closed, other seats' current secret pick until the reveal. `view(g, s)` carries only seat s's own strip, never the room order.

### Bots (public view + their own strip only)
13. **🥄 Easy**: as Scout follows its strip; otherwise copies the Scout half the time, else a coin flip; never counts leaks.
14. **🥄🥄 Medium**: p(leak) = leaks left / rooms left, then updated by its own strip and the Scout's choice (taken as an honest 70 % strip; a Scout with `🧯 0` says nothing); masks when p ≥ 0.5 (0.3 when it holds a `🧯` for every leak left, 0.15 lower on its last `🫁`); as Scout it is honest.
15. **🥄🥄🥄 Hard**: the same reading, plus it knows when a Scout's choice says nothing (a fair Scout would pick it on either strip) and keeps each Scout's record; counts how many others will go bare for this room's `🧪` share; plans the rooms left exactly (stay in → `🧪` → `🫁` → `🧯`); as Scout it may **bluff `😷` on a `🟢` strip** at most once a run, with a spare `🧯`, when another seat is level or ahead.
16. **Balance gate (script, 2,000 seeded 4-seat games a cell, a shared 1st = 1/k of a win):** Hard vs 3 Medium **35–60 %** · Easy vs 3 Medium **≤ 18 %** · Medium vs 3 Medium **22–28 %** · seats sent to the clinic (all Medium) **15–40 %**.

### Shell (มาตรฐานโปรเจกต์)
17. Game kit header `🎵` `🔊` `❓` `✕`; English on screen, Thai + Korean in `title`; the 📄 Rules page shows EN then TH.
18. Phone 320 px: the 9 doors fit one row, the seat strip fits 3–6 seats, nothing sideways or cut, buttons ≥ 44 px tall; words "game" / "room", never "night" / "คืน"; no pts and no beri (owner decision 2026-12-04); no death words, "clinic" only.

## The rules page (📄, 6 lines — voice recorded later)
1. Walk through 9 lab rooms. 4 of them leak fumes — nobody knows which.
2. You have 🫁 3 lungs and 🧯 3 filters. Fumes without a mask cost 1 🫁. At 0 you go to the clinic.
3. Each room you get your own test strip. It is right 7 times in 10. Nobody else sees it.
4. The 🧭 Scout chooses 😷 or 🙂 first, out loud. Then everyone else chooses in secret.
5. A mask uses a filter. Clean rooms share 12 🧪 samples among everyone without a mask.
6. Stay out of the clinic with the most 🧪 to win. ⏱ 12 s a room — out of time means no mask.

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
- **Counting**: "leaks left" drops only on an opened `☣` room, never on a mask choice.
- **Sample split**: only the `🙂` seats share a clean room; a `😷` seat in a clean room gets nothing and still spends its `🧯`.

## Stage 1 build notes
- Sim (scripts/fume-rules-check.cjs, `FUME_SIM=1`, 2,000 seeded 4-seat games a cell): Hard vs 3 Medium 35.3 % ✓ · Easy vs 3 Medium 15.8 % ✓ · Medium vs 3 Medium 25.7 % ✓ · all-Medium clinic 26.7 % a seat ✓. Hard sits close to its 35 % floor: the game is luck-heavy by nature (one strip and one Scout a room).
- First draft vs fix B (all Medium): shared 1st 97 % → 58 %, clinic 64 % → 27 %.
- Built in V101.496 (stage 1, you + 🤖 bots): the 18th game, 🔒 LV.6 after ⛵ (game-lock ORDER `… 'liar', 'tide', 'fume', 'grid' …`), `game_plays` game `'fume'` in firestore.rules (deploy rules + functions after merge). The tour has no voice yet (no 🔈 Listen until the 6 lines are recorded); the BGM file `assets/sounds/fume-bgm.mp3` is picked later (the 🎵 hook is in).
- Stage 2 (own PR): 🌐 friends rooms with every strip kept server-side.
