# ♟ Blind Grid · step tutorial (V101.511 · Lock wording, Skip button, one language V101.540)

**Status: approved by the owner 2026-12-09** (recommended options). Code `public/grid-anim.js`, checked by `scripts/grid-tutorial-qa.cjs`.

Owner 2026-12-08: "ร่างบทให้ครบทุกเกม" — plan "ทุกเกมมีสอนเล่นแบบ step by step" (2026-12-04), following the owner-approved template `docs/features/mosaic-tutorial.md` (V101.494).
Built on the shared engine ([game-tutor](game-tutor.md)), like 🎲 House Rule, 📈 Signal Market and ◈ Mosaic Auction.

- `public/grid-anim.js` (`window.BGRAnim`) on `public/game-tutor.js`; `public/grid.js` paints the REAL screens from a demo state through `BGR._demo` — the same header (`#bgr-rd`), score strip (`#bgr-side0`, `#bgr-side1`), 5×5 board (`#bgr-board`, `#bgr-c0`…`#bgr-c24`), last-round line (`#bgr-last`), `🛡 Shield` toggle (`#bgr-shield`), ⏱ clock (`#bgr-tm`), `🔒 Lock` button (`#bgr-seal`), and end screen (`#bgr-score`, `#bgr-final`) a player sees.
- Opens on the first open of ♟ (`bgrAnimSeen` not set) **paused on step 1** with `▶ Start tutorial` (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **❓** (`#bgr-help`) replays it. **📄 Rules** = today's one-page ❓ tour (`#bgr-tour`, 5 lines, `🔈 Listen` `#bgr-voice`, `public/grid-voice/t1…t5.mp3` unchanged).
- Each step puts a glowing outline (`bgra-hl`) on the part of the real screen it explains.
- Voice: the teacher (**Kore**) in Thai, polite and friendly, ending **นะคะ / ค่ะ** on every line (numbers written in Thai words); captions on screen in English (Thai + Korean on hover). 2 seats (a duel): **🔵 You** (`●` teal-blue squares) vs **🟠 Fox** (`◆` orange squares, `BOT = ['Fox', '1320211']` in `public/grid.js`). Music (`assets/sounds/grid-bgm.mp3`) ducks from `0.25` to `0.08` under a voice.
- The demo runs one fixed sequence of real `GridRules` moves on its own demo state (`g` / `ui` of the real game are never touched), so `⏭` and `↺` always land on the exact same picture. In the demo the board, `🛡 Shield` and `🔒 Lock` start nothing (no real game, no auto-pick timer, no `bgrStats`, no 🏆 Top 5 write, no `game_plays` row).

## A · the demo: what each place on the screen is (the teacher plays)

Verified in Node with `public/grid-rules.js` (`GridRules.create(42)` + `GridRules.play` + `GridRules.result`):
- **Round 1** (steps 1–4): You seal `C3` (`#bgr-c12`), Fox seals `D2` (`#bgr-c8`) → different squares, each takes its own (`Last: You took C3 · Fox took D2`).
- **Round 2** (step 5): Both seal `C2` (`#bgr-c7`) with no `🛡` → `🧱` wall (`Last: Clash at C2 → 🧱`).
- **Round 3** (step 6): Both seal `B3` (`#bgr-c11`), only You turned on `🛡` → You take `B3` (`Last: Your 🛡 took B3`, shields left: You `1`, Fox `2`).
- **Round 4** (step 7): You turn on your 2nd `🛡` and seal `B4` (`#bgr-c16`), Fox seals `D3` (`#bgr-c13`) → no clash, **your `🛡` is still spent** (`Last: You took B4 · Fox took D3 · your 🛡 spent`, shields left: You `0`).
- **Round 5** (step 8): You seal `A5` (`#bgr-c20`, touching `B4` **only diagonally**), Fox seals `E3` (`#bgr-c14`) → your strip shows **`▣ 3 · total 4`** (`B3–C3–B4` join orthogonally = `3`; diagonal `A5` does not join).
- **Rounds 6–12** (step 9 fast-forward): `C4/D4🛡`, `C5/E2`, `B5/A1`, `A3/E5`, `D1/B1🛡`, `E1/A2`, `D5/D5→🧱` → end screen `You 8 · 🤖 Fox 5` (`🏆 You win`, `<small>biggest group</small>`), with your 8-square group (`A3,B3,C3,B4,C4,A5,B5,C5`) lit `.g0`, Fox's 5-square group (`D2,E2,D3,E3,D4`) lit `.g1`, and separate islands (`D1,E1` and `A1,B1,A2`, `E5`, walls `C2,D5`) dimmed (`opacity: .55`).

```
Step 8 (after Round 5/12)            Step 9 (♟ Result after Round 12/12)
    A   B   C   D   E                    A   B   C   D   E
1 [ · | · | · | · | · ]              1 [ ◆ | ◆ | · | ● | ● ]   (D1,E1 dimmed: island of 2)
2 [ · | · | 🧱| ◆ | · ]              2 [ ◆ | · | 🧱| ◆*| ◆*]
3 [ · | ●*| ●*| ◆ | ◆ ]              3 [ ●*| ●*| ●*| ◆*| ◆*]
4 [ · | ●*| · | · | · ]              4 [ · | ●*| ●*| ◆*| · ]
5 [ ● | · | · | · | · ]              5 [ ●*| ●*| ●*| 🧱| ◆ ]
You: ▣ 3 · total 4 (A5 diagonal!)    You 8 (*) · 🤖 Fox 5 (*) → 🏆 You win
```

| Step | On screen (highlighted) · what moves | Caption on screen (EN) | The teacher says (voice) |
|---|---|---|---|
| 1 (`a1`) | **header `#bgr-rd` + `#bgr-board`**: `Round 1/12` and the empty 5×5 grid (`A–E`, `1–5`) | `12 rounds on a 5×5 board · each round both sides pick 1 empty square in secret` | เกมนี้ดวลกันสิบสองรอบ บนกระดานห้าคูณห้านะคะ แต่ละรอบ ต่างฝ่ายจะแอบเลือกช่องว่างคนละหนึ่งช่องพร้อมกันค่ะ |
| 2 (`a2`) | **the score strip** (`#bgr-side0`, `#bgr-side1`): `🔵 You` and `🟠 Fox` showing `▣ Biggest 0 · Total 0 · 🛡 2 left`, `⏳ Not locked yet`; Fox's `#bgr-st1` flips to `✅ Locked (hidden)` while the board stays blank | `Biggest group (▣) · total squares · 🛡 left · ✅ means Fox locked (the square stays hidden)` | แถบบนบอกกลุ่มใหญ่สุด จำนวนช่องรวม และโล่ที่เหลือค่ะ ถ้าฟ็อกซ์ล็อกแล้วจะขึ้นเครื่องหมายถูก แต่เราจะยังไม่เห็นว่าเขาเลือกช่องไหนนะคะ |
| 3 (`a3`) | **board tap + `#bgr-tm` + `#bgr-seal`**: the teacher taps `C3` (`#bgr-c12` gets gold ring `.tap`); `#bgr-seal` turns `🔒 Lock C3`; the 20 s bar (`⏱ 0:20` → `0:17`) ticks | `Tap an empty square (gold ring), then 🔒 Lock in 20 s · out of time = tapped or random square, no 🛡` | แตะช่องว่างให้ขึ้นกรอบสีเหลือง แล้วกดล็อกภายในยี่สิบวินาทีค่ะ ถ้าหมดเวลา ระบบจะล็อกช่องที่แตะไว้ หรือสุ่มช่องว่างให้โดยไม่ใช้โล่นะคะ |
| 4 (`a4`) | **Round 1 flip** (`#bgr-c12`, `#bgr-c8`, `#bgr-last`): the teacher taps `🔒 Lock C3` → both flip at once (`.nw`): `C3` = teal-blue `●`, `D2` = orange `◆`; `Last: You took C3 · Fox took D2` | `Both picks flip together · different squares = each side takes its own (● yours, ◆ Fox’s)` | พอล็อกครบทั้งคู่ ช่องที่เลือกจะเปิดพร้อมกันค่ะ ถ้าเลือกคนละช่อง ต่างฝ่ายก็ได้ช่องของตัวเองไปครองนะคะ |
| 5 (`a5`) | **Round 2 clash** (`#bgr-c7`, `#bgr-last`): `Round 2/12`; both seal `C2` without `🛡` → `C2` flips to `🧱` (`.wall`); `Last: Clash at C2 → 🧱` | `Same square with no 🛡 = a 🧱 wall · nobody takes it and it stays blocked all game` | แต่ถ้าใจตรงกัน เลือกช่องเดียวกันโดยไม่มีโล่ ช่องนั้นจะกลายเป็นกำแพง ไม่มีใครได้ และเลือกซ้ำไม่ได้อีกตลอดเกมค่ะ |
| 6 (`a6`) | **Round 3 shield clash** (`#bgr-shield`, `#bgr-seal`, `#bgr-c11`): the teacher taps `#bgr-shield` (`🛡 Use shield: On`), taps `B3`, `🔒 Lock B3 🛡` → clash at `B3`, You win `B3` (`●` + corner `🛡`); `Last: Your 🛡 took B3` | `🛡 Shield ×2: turn it on before locking · if you clash and only you used 🛡, you take the square` | เรามีโล่คนละสองอันค่ะ กดเปิดโล่ก่อนล็อกได้เลย ถ้าเลือกชนกันแล้วมีเราใช้โล่ฝ่ายเดียว เราจะชนะและได้ช่องนั้นไปครองค่ะ |
| 7 (`a7`) | **Round 4 shield cost** (`#bgr-shield`, `#bgr-side0`, `#bgr-last`): the teacher turns `🛡` on (`🛡 1 left` in the strip) and seals `B4` (`#bgr-c16`); Fox seals `D3` (`#bgr-c13`) → `Last: You took B4 · Fox took D3 · your 🛡 spent`; `#bgr-side0` shows `🛡 0 left` | `A turned-on 🛡 is always spent, clash or not · if both sides use 🛡 on the same square, it still turns to 🧱` | โล่ที่เปิดใช้แล้วจะเสียไปทันที แม้รอบนั้นจะไม่ชนกันนะคะ และถ้าเปิดโล่ชนกันทั้งสองฝ่าย ช่องนั้นก็ยังกลายเป็นกำแพงค่ะ |
| 8 (`a8`) | **Round 5 orthogonal group vs diagonal** (`#bgr-board`, `#bgr-side0`): the teacher takes `A5` (`#bgr-c20`, diagonal to `B4`); `B3–C3–B4` glow together while `#bgr-side0` highlights **`▣ Biggest 3 · Total 4`** | `Score = your biggest group joined up, down, left or right · diagonals do not join (▣ biggest 3, total 4)` | แต้มหลักดูจากกลุ่มช่องของเราที่ติดกันใหญ่ที่สุดค่ะ นับเฉพาะติดกันขึ้น ลง ซ้าย ขวา แนวทแยงไม่นับนะคะ อย่างตอนนี้กลุ่มใหญ่สุดคือสาม จากสี่ช่องรวมค่ะ |
| 9 (`a9`) | **end screen `♟ Result`** (`.bgr-end #bgr-board`, `#bgr-score`, `#bgr-final`): largest groups outlined (`.g0` cyan `8`, `.g1` orange `5`; islands dimmed), `You 8 · 🤖 Fox 5`, `🏆 You win` (`biggest group`) | `After round 12: biggest group wins · tie → more total squares · still tied → 🤝 Draw` | ครบสิบสองรอบ ใครมีกลุ่มใหญ่สุดชนะค่ะ ถ้ากลุ่มใหญ่สุดเท่ากัน จะตัดสินที่จำนวนช่องรวมทั้งหมด ถ้ายังเท่ากันอีกก็เสมอกันนะคะ |

*(Hover on every caption shows the matching Thai + Korean lines, as in `mosaic-anim.js`.)*

The last step: `▸ Play` and `▸ Try it`. `⏸ / ▶ · ⏭ · ↺ · 📄 Rules · Skip` (V101.540: in ♟ the leave button is the word **Skip** / **ข้าม** in the chosen language, not a bare ✕, so it cannot be mistaken for closing the game; every Coach button is **at least 44 × 44 px with 8 px between**, and the Coach highlight is sky blue so gold stays only on the tapped square).

## B · ▸ Try it (you play; no score, nothing saved, no game_plays row)

A fresh practice board starting at **Round 2/12** (`GridRules.create(7)` after Round 1: You `●` at **`A3`** `#bgr-c10`, Fox `◆` at **`D2`** `#bgr-c8`; `🛡🛡` each; `#bgr-st1` shows `✅`). No clock runs.
Fox's moves in Stages 2–3 come from `GridRules.botPick(GridRules.view(g, 1), 2)` — Fox never sees `you.pick`, and Fox's target square is never marked on the board before you press `🔒 Lock`.

| Stage | What you do | Right | Wrong |
|---|---|---|---|
| 1 | "แตะช่องว่างที่ติดกับช่องสีฟ้า A3 แล้วกดล็อก" — tap an empty square + `#bgr-seal` (`#bgr-shield` stays off here) | **`A2`, `A4` or `B3`** (any orthogonal neighbor of `A3`) → Fox takes `D4` (`#bgr-c18`), your group grows to `▣ 2 · total 2` (voice `b2`) | a diagonal (`B2`, `B4`) or unjoined square → hint "ต้องอยู่ขึ้น ลง ซ้าย หรือขวา แนวทแยงไม่นับ" (voice `b3`), pick stays unsealed — try again; **2nd miss** → seals **`B3`** (`A3–B3`, `▣ 2`), `Next ▸` |
| 2 | Fox now holds **`D2` and `D4`** (so `D3` `#bgr-c13` is the bridge square between them) — "กดเปิดโล่ แล้วล็อกช่อง D3 เพื่อชิงตัดหน้า" — toggle `#bgr-shield` **on**, tap `D3` ▸ `🔒 Lock D3 🛡` | `#bgr-shield` **on** + seal **`D3`** → Fox also seals `D3` (no `🛡`), clash won: `Last: Your 🛡 took D3` (voice `b4`) | `D3` without `🛡` (or another square) → hint "เปิดปุ่มโล่ก่อน แล้วเลือก D3 กดล็อก" (voice `b5`), shields & board stay untouched; **2nd miss** → turns `#bgr-shield` on and seals **`D3 🛡`** (`Your 🛡 took D3`), `Next ▸` |
| 3 | You now have `▣ 2 · total 3` (a 2-square group on the left + lone `D3`) — "ล็อกอีกหนึ่งช่อง เพื่อขยายกลุ่มใหญ่สุดให้เป็นสามช่องขึ้นไป" — tap an empty square ▸ `🔒 Lock` | any empty square with `GridRules.reach(g.board, 1, 5).at[sq].gain > 0` (`A1/B2/B3/A4` after `A2`; `A2/B3/B4/A5` after `A4`; `A2/B2/C3/A4/B4` after `B3`, where `C3` bridges to `▣ 4`!) → `▣ ≥ 3` 🎉 (voice `b6`) | a square that keeps `▣ 2` (`gain === 0`, e.g. extending lone `D3` to size 2 or an isolated cell) → hint "ต่อจากกลุ่มสองช่องทางซ้ายให้เป็นสามช่องติดกัน" (voice `b7`); **2nd miss** → seals **`C3`** (if `B3` is yours, making `▣ 4`) else **`B3`** (`▣ 3`), `Next ▸` |
| done | "Ready!" — `▸ Play` returns to the clean lobby for a real game, `✕` closes the tutorial | — | — |

## Try it voices (b1–b7)

| File | The teacher says |
|---|---|
| `b1` | ลองเล่นเองบ้างนะคะ ไม่นับคะแนนค่ะ แตะช่องว่างที่ติดกับช่องสีฟ้าของเรา แล้วกดล็อกได้เลยค่ะ |
| `b2` | เยี่ยมเลยค่ะ ตอนนี้ฟ็อกซ์เล็งช่อง ดี สาม ตรงกลางระหว่างช่องสีส้ม กดเปิดโล่ แล้วล็อกช่องนั้นเพื่อชิงตัดหน้าเลยนะคะ |
| `b3` | ยังไม่ติดกันนะคะ ต้องเลือกช่องที่อยู่ขึ้น ลง ซ้าย หรือขวาของช่องสีฟ้า แนวทแยงไม่นับค่ะ |
| `b4` | ถูกต้องค่ะ ตอนนี้เรามีสามช่องรวม แต่กลุ่มใหญ่สุดคือสอง ลองล็อกอีกหนึ่งช่อง เพื่อขยายกลุ่มใหญ่สุดให้เป็นสามช่องขึ้นไปนะคะ |
| `b5` | ต้องกดเปิดปุ่มโล่ก่อน แล้วเลือกช่อง ดี สาม ตรงกลางระหว่างช่องสีส้ม จากนั้นกดล็อกนะคะ |
| `b6` | ถูกต้องค่ะ แต้มหลักคิดจากกลุ่มที่ติดกันใหญ่ที่สุด พร้อมเล่นจริงแล้วนะคะ |
| `b7` | ช่องนั้นยังไม่เพิ่มขนาดกลุ่มใหญ่สุดนะคะ ลองต่อจากกลุ่มสองช่องทางซ้าย ให้ติดกันเป็นสามช่องค่ะ |

*(Caption text writes `D3` and `Fox`; TTS input in `b2` / `b5` spells `ดี สาม` so Thai TTS pronounces the coordinate cleanly.)*

## Voices

`public/grid-voice/a1…a9.mp3` (steps) and `b1…b7.mp3` (Try it): Google Cloud TTS, Gemini `gemini-2.5-flash-tts`, Thai, voice **Kore**, normalised to about `−16 LUFS`, 24 kHz mono 64 kbps, made with the `🎙️ teacher-voice` skill (several takes per line; the owner listens before any merge). Today's one-page tour files `public/grid-voice/t1…t5.mp3` are not touched.

## One language (V101.540, owner on PR #2674)

The Coach follows ♟'s language (`bgrLang`, picked before the first game, see [blind-grid.md](blind-grid.md)) through the engine's `lang` option:
- **ไทย:** the Thai caption only, Thai buttons (▶ เริ่มสอน · 📄 กติกา · ข้าม · ▸ เล่นเลย · ▸ ลองเล่น · ต่อไป ▸ · 🎓 โค้ช), the Thai voice as before. Thai captions name the Thai buttons (กด ต่อไป ▸, กด ▸ เล่นเลย), and the Last: line inside them is Thai (โล่ของเรายึด D3).
- **English:** the English caption only, English buttons (▶ Start tutorial · 📄 Rules · Skip · ▸ Play · ▸ Try it · Next ▸ · 🎓 Coach) and **no voice** (the recordings are Thai): each step waits a reading pause instead (1.2 s + 45 ms a letter), no 🔈 Listen.
- Nothing is stacked: no Thai line under the English one in either mode.

## Checkable rules (กติกาที่ตรวจได้)

1. **Paused start (V101.460):** First open of ♟ without `bgrAnimSeen` opens on step 1 with class `still`, `▶ Start tutorial` (`#bgra-start`), `📄 Rules` (`#bgra-rules`) and `Skip` / `ข้าม` by language (`#bgra-skip`, V101.540; it was `✕`) — 0 audio plays and step stays `0` for ≥ 3 s until `▶ Start tutorial` is tapped; that tap plays `grid-voice/a1.mp3` inside the user gesture.
2. **Refused-audio fallback (V101.474):** If `Audio.play()` rejects, `GameTutor` shows `🔈 Listen` (`#bgra-listen`) and arms the `1.2 s + 45 ms × Thai chars` fallback without double-advancing.
3. **Real screen + exact highlights:** Steps 1–9 paint through `grid.js`'s real `playHtml()` / `endHtml(true)` and place `.bgra-hl` on the exact target element(s): `#bgr-rd` + `#bgr-board` (1), `#bgr-side0` + `#bgr-side1` (2), `#bgr-c12` + `#bgr-tm` + `#bgr-seal` (3), `#bgr-c12` + `#bgr-c8` + `#bgr-last` (4), `#bgr-c7` + `#bgr-last` (5), `#bgr-shield` + `#bgr-seal` + `#bgr-c11` (6), `#bgr-shield` + `#bgr-side0` + `#bgr-last` (7), `#bgr-board` + `#bgr-side0` (8), `.bgr-end #bgr-board` + `#bgr-score` + `#bgr-final` (9).
4. **No hidden information leaked (rules 4, 7, 14–16):** While a round is in `pick` phase (demo steps 1–3 and Try-it stages 1–3 before `🔒 Lock`), Fox's `#bgr-st1` may show `✅`, **never** which square Fox chose or whether Fox used `🛡`; Fox's `botPick` receives only `GridRules.view(g, 1)` (no `you.pick` field).
5. **Pure `GridRules` legality:** Every demo round (1–12) and every Try-it round settles through `GridRules.play` with non-null return; `stateAt(k)` rebuilds from `GridRules.create(42)` so `⏭` and `↺` always land on the identical board, shields and `#bgr-last` text.
6. **Try-it Stage 1 multi-answer check:** Accepts all 3 orthogonal neighbors of `A3` (`A2`, `A4`, `B3`) and rejects every diagonal (`B2`, `B4`) or distant square (1st miss = `b3` hint, board unsealed; 2nd miss = seals `B3` + `Next ▸`).
7. **Try-it Stage 2 deterministic clash without cheating:** Across all 3 Stage-1 outcomes (`A2`, `A4`, `B3`), `GridRules.botPick(GridRules.view(g, 1), 2)` returns `{ sq: 13 /* D3 */, sh: false }`. Sealing `D3` with `#bgr-shield` on wins the clash (`Your 🛡 took D3`); sealing without `🛡` or on another square gives `b5` (1st miss) and auto-demonstrates `🛡 + D3` with `Next ▸` (2nd miss).
8. **Try-it Stage 3 live `GridRules.reach` check:** Accepts every empty square where `GridRules.reach(g.board, 1, 5).at[sq].gain > 0` (4–5 valid squares depending on Stage 1, 0 collision overlap with Fox's level-2 greedy set) and rejects `gain === 0` moves (1st miss = `b7`; 2nd miss = seals `C3` or `B3` + `Next ▸`).
9. **Completely inert & zero writes:** While `BGRAnim.active()` is true, `spec.log()` returns `null` (0 `game_plays` calls), `K.record()` is never called (`bgrStats` unchanged), `GameTop` writes nothing, and closing via `✕` or `▸ Play` sets `bgrAnimSeen = '1'` and leaves `BGR.state()` clean (`g === null`, back at the lobby).
10. **`📄 Rules` round-trip:** `#bgra-rules` pauses the tutorial and opens `#bgr-tour` (`t1…t5.mp3`, silent until `🔈 Listen`); closing `#bgr-tour` returns to the paused tutorial step.
11. **Music ducking & reduced motion:** `grid-bgm.mp3` ducks `0.25 → 0.08` while any voice line plays and restores `0.25` after; `prefers-reduced-motion: reduce` adds `.still` (no `.nw` flip or pulse animations, captions and voices unchanged).
12. **Layout (320 px, 390 px, iPad):** No horizontal overflow (`scrollWidth <= clientWidth`), all 25 squares remain ≥ 48 px at 320 px (`≥ 56 px` at 390 px), and the sticky `.bgra-bar` never blocks the active Try-it controls (`#bgr-board`, `#bgr-shield`, `#bgr-seal`).

## Files (after the owner's ✓)

- `public/grid-anim.js` (new, `window.BGRAnim` via `GameTutor.create`): fixed 12-round demo state, 9 steps (`a1…a9`), 3 Try-it stages (`b1…b7`), `.bgra-*` theme/CSS matching `#bgrModal`'s dark slate + teal/amber palette (`#0f172a` / `#0e7490` / `#fbbf24`).
- `public/grid.js` (minimal hooks, same pattern as `mosaic.js` V101.494): `demo` var · `spec.tutorial` / `spec.after` / `spec.onClose` · `view()` delegates to `demo.html()` · `log()` returns `null` while `demo` is set · `tap` / `shield` / `seal` route to `demo.tap` · `playHtml()` passes `K.clockHtml(demo ? ui.clk : undefined)` · `endHtml(bare)` omits `K.endBoard()` and `K.endRow()` when `bare === true` · `BGR._demo = { set, render, duck, cue, put, resume, tap, view }`.
- `public/grid-voice/a1…a9.mp3` and `b1…b7.mp3` (new, after script ✓; `t1…t5.mp3` untouched).
- `public/index.html`: load `grid-anim.js` right after `grid.js` (`game-tutor.js` already loads earlier).

## Scripts that drive it

- `scripts/grid-tutorial-qa.cjs` (new) — first open paused (no voice for 3 s) with `▶ Start tutorial` · `📄 Rules` · `ข้าม / Skip`; the tap plays `a1`; steps 1–9 with `a1…a9` in order and each `.bgra-hl` highlight on the right element of the real screen (`#bgr-rd` + `#bgr-board`, strip + `#bgr-st1` `✅` without revealing Fox's square, `.tap` gold ring + `#bgr-tm` + `#bgr-seal`, different-square flip, `🧱` clash, `🛡` clash win, spent `🛡` without clash, `▣ 3 · total 4` orthogonal-vs-diagonal board, `♟ Result` with `.g0`/`.g1`); music ducked (`0.25 → 0.08`); `⏸ ▶ ⏭ ↺`; `📄 Rules` → 5-line tour and back; demo inert (0 `game_plays`, `bgrStats` unchanged, clean `BGR.state()` after `✕` / `▸ Play`); Try it right / wrong / hint / 2nd-miss reveal + `Next ▸` across all 3 stages (including multi-answer acceptance in Stages 1 & 3 and diagonal rejection); `320 × 568`, `390 × 844` and iPad `820 × 1180`, nothing overlapping or overflowing.
- Existing suites updated: `scripts/grid-qa.cjs` presets `bgrAnimSeen = '1'` for its existing flow (and checks `❓` → `📄 Rules` reaches `#bgr-tour`); `scripts/ipad-layout-qa.cjs` `SEEN` list adds `bgrAnimSeen`.

## What usually lies

- **Fox's hidden pick leaking before `🔒 Lock`:** In Step 2 (`#bgr-st1` turning `✅`) and in Try-it Stage 2 (`D3` between Fox's `D2` and `D4`), the board must **never** mark Fox's chosen square or Fox's `🛡` state before the player seals. In Stage 2 the player spots `D3` from Fox's *visible* `D2` + `D4` tiles, and Fox chooses `D3` independently via `GridRules.botPick(GridRules.view(g, 1), 2)`.
- **`K.clockHtml()` showing `⏱ 0:00` in the demo:** `public/grid.js:331` currently calls `K.clockHtml()` with no argument. Because the real `clockStart` never runs during the tutorial, `GameKit`'s internal `left` is `0`; `playHtml()` must pass `K.clockHtml(demo ? ui.clk : undefined)` (like `mosaic.js:230` and `house.js:165`) so Step 3 shows `⏱ 0:20`.
- **Hardcoding a single "correct" square when several fit the rule:** Stage 1 has **3** orthogonal neighbors of `A3` (`A2`, `A4`, `B3`), and Stage 3 has **4–5** squares with `gain > 0`. Refusing a legal neighbor feels broken — validate with `GridRules.near` (Stage 1) and `GridRules.reach` (Stage 3), and test all branches so Stage 2's `D3` clash still holds regardless of which neighbor the player chose in Stage 1.
- **Duplicate Play buttons on Step 9 (V101.472 / V101.492 / V101.494):** A real `K.endHtml()` includes `⬅ Lobby · ↻ Play again` (`#bgr-games`, `#bgr-again`), which clashes with the Coach bar's `▸ Play · ▸ Try it`. Rendering `endHtml(true)` (bare end screen, as in `mosaic.js:238–254`) keeps a single `▸ Play · ▸ Try it` bar and fits 320 px height cleanly.
- **The tutorial writing a `game_plays` row or mutating `g`:** `GameKit.render()` calls `spec.log()` on every render (`game-kit.js:297`); `log()` must return `null` whenever `demo` is set, and `BGR._demo.view(s)` must restore `g` and `ui` in `finally` (`house.js:116–119`).
- **A live round or `FLIP` timer running underneath:** Neither `K.clockStart`, `K.bot`, nor the `1700 ms` `FLIP` timer (`grid.js:279`) may run while `demo` is active.

## Open for the owner

1. **Pressing `❓` (`#bgr-help`) during an active round (`g` in progress):**
   - **(Recommended) Option A — Match ◈ Mosaic & 🎲 House Rule:** In the lobby (`!g`), `❓` opens this step-by-step tutorial (`BGRAnim.start()`), with `📄 Rules` inside its bar. Mid-round (`g` active), `❓` opens the quick 5-line one-page tour (`K.tour()`, clock paused) so a live duel is not replaced by a 9-step demo board.
   - **Option B — Match 📈 Signal Market:** `❓` opens the step-by-step tutorial mid-round too, freezing the live board and resuming the exact round on `✕` / `▸ Play`.
2. **Step 9 end-screen buttons (avoiding duplicate Play buttons):**
   - **(Recommended) Option A — Bare end picture (`endHtml(true)`, as in ◈ Mosaic V101.494):** Step 9 shows the result board (`.g0`/`.g1`), `You 8 · 🤖 Fox 5`, and `🏆 You win`, omitting Top 5 and `⬅ Lobby · ↻ Play again` so the Coach bar's `▸ Play · ▸ Try it` are the only buttons (and Try-it finishes on Round 4 with `▸ Play` in the same Coach bar).
   - **Option B — Live `⬅ Lobby · ↻ Play again` (as in 🎲 House Rule V101.492):** Keep `K.endRow()` on Step 9 and hide `▸ Play` in the Coach bar on that screen.
3. **Lobby `📄 Rules` button beside `▸ Start` (`spec.startWith`, V101.484):**
   - **(Recommended) Option A:** Keep today's single `▸ Start` button in the Blind Grid lobby (`❓` in the header + `📄 Rules` inside the tutorial bar already reach the 5-line rules).
   - **Option B:** Add `📄 Rules │ ▸ Start` side-by-side in the lobby (`spec.startWith`, as in ◈ Mosaic).
