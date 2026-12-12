# 🧪 Fume Hall · 👀 Watch bots + 🇹🇭 Thai + a clear Fork (V101.538)

Status: **ordered by the owner 2026-12-12**:
- "Fume Hall เพิ่ม version ภาษาไทย มีเสียงบรรยายด้วย แต่เป็นภาษาอังกฤษ" (add a Thai version).
- "UI เสียง ซ้ำซ้อน?" (are the two sound buttons the same thing?).
- "Fume Hall ควรมี version ภาษาไทย และควรมีดูบอทเล่นพร้อมเสียงพากย์" (a Thai version, plus a mode where you watch the bots play, with a narrator).
- The owner was confused by the Left / Right choice at the 🚪 Fork.

**Voice (owner approved 2026-12-13, Thai only):** 18 new Thai clips recorded with Gemini TTS voice **Kore**, the same voice and generator as the existing tour clips `fume-voice/t1–t6` (which are Thai too). Never Botnoi. No English audio: English stays subtitles only. The script and the take measurements are in `Shared/Transfers/fume-thai/voice-plan.md`.

The engine is unchanged: the rules, the bots and the forks stay exactly as in [fume-hall.md](fume-hall.md). Watch mode reuses the structure of [signal-watch.md](signal-watch.md).

## How to get to it (user POV)

1. Go to Games ▸ **🧪 Fume Hall** (LV.6) ▸ the lobby.
2. Pick 👥 **3–6 players** and 🥄 **Easy / Medium / Hard** as usual.
3. Tap **👀 Watch bots** (in Thai: **👀 ดูบอทเล่น**), the full-width button under the levels. The run starts at once. **Every seat is a bot**, so you do not play.
4. The screen, top to bottom:
   - the room head
   - the control row: **⏸ Pause · 1x · 2x · 4x · ⏭ Next · ⏩ Result**
   - the **🎙️ narrator box**: the line being said now, big, with the 2 lines before it under it
   - the 9 doors and the wing signs
   - every bot's seat
   - the room or fork card

   The narrator sits above the board so a phone shows it without scrolling.
5. The run plays by itself, one *beat* at a time, through all 9 rooms and the 3 forks. No tap is needed.
6. At the end you see the winner line, the places table and **👀 Watch again**, then the kit row: **⬅ Lobby · ▸ Play it yourself**.

## Rules (กติกา) — each line is checked by `scripts/fume-qa.cjs`

### The watch run
W1. **Every seat is a bot.** The table has the picked 3–6 seats: Fox, Owl, Cat, Bear, Duck, and Yak for a 6th seat, all at the picked 🥄 level. No seat is "You" / "คุณ", and no seat is lit as "me".
W2. **Same game.** It runs the same `FumeRules` engine, with the same `botPick` / `botDoor` bots and the same seeded run: 9 rooms, 4 leaks and forks after rooms 3, 6 and 9.
W3. **It runs by itself, beat by beat.** A room is 4 beats:
   1. the room opens, with the 🧭 Scout named
   2. the Scout reads its strip and picks, in public
   3. the other bots read their strips and pick
   4. the reveal: ☣ / 🟢, 🫁 lost, 🧪 shared, 🏥

   A fork is 4 beats:
   1. the fork opens: what it is, and what each door costs or gives
   2. the clue, read as plain *if → then*, and what the opened rooms say
   3. every bot's door
   4. the fork reveal: 🧪 +3 / −3

   The end is one more beat, then the end page. A beat lasts 2.6 s at 1x, 1.3 s at 2x and 0.65 s at 4x.
W4. **Nothing is secret from the watcher.** Watch mode is a lesson, so the narrator says each bot's strip (🟣 / 🟢) next to its pick.
W5. **Controls.**
   - **⏸ Pause** stops the beats and **▶ Resume** goes on.
   - **1x / 2x / 4x** set the speed, kept as `fhWatchSpeed` (default 1x).
   - **⏭ Next** plays one beat now, even while paused.
   - **⏩ Result** plays the rest of the run at once and shows the end page.
   - Every control is ≥ 44 px tall.
W6. **The narrator follows the site's language.** English when the switch is EN, Thai when it is TH. Every line is kept as an EN + TH pair, so flipping the switch mid-run redraws every line already shown in the new language.
W7. **The numbers are real.** Each line names the real bot, room, strip, pick, 🫁, 🧪 share, clinic seat, clue and door. The fork lines use the engine's own cost / gain (`FumeRules.COST` / `GAIN` = 3).
W8. **Nothing is saved.**
   - `log()` is null on every draw, so no `game_plays` row is written.
   - `K.record` is never called, so the 🏆 "won X of Y" count and Top 5 stay as they were.
   - No points are given.
W9. **Sound.** The kit's effects follow 🔊 as in play.
   - **Thai mode with 🔊 on:** each beat plays one short fixed Thai clip for its event, from `public/fume-voice/w/w01.mp3` to `w17.mp3`. The subtitle still carries the names and numbers.
   - **Events:** w01 room opens · w02 Scout 😷 · w03 Scout 🙂 · w04 the others pick · w05 ☣ 🫁 lost · w06 ☣ all masked · w07 🟢 🧪 shared · w08 🟢 nobody bare · w09 🏥 clinic · w10 fork opens · w11 clue if → then · w12 two signs · w13 doors picked · w14 someone right · w15 all wrong · w16 the end · w17 shared 1st.
   - **One clip at a time.** The music ducks under it.
     - A beat that comes while a clip plays waits in one slot, and the newest wins.
     - The end clip cuts in.
     - ⏩ is silent except for the end clip.
     - ⏸, ⬅ Lobby, ✕, a new run and switching to English all stop the clip.
   - **English mode:** no clip at all.
   - **❓ 🔈 Listen:** reads line 7 (`fume-voice/t7.mp3`, Thai) in Thai mode only. English still reads t1–t6, as before.
   - Every clip line ends politely (ค่ะ / นะคะ). The on-screen text is unchanged.

### Thai text (T) and the Fork (FK)
T1. With the site switch on TH (`body.lang-th-on`, kept as `uiLangTH`), every Fume Hall line is in Thai: the lobby, the room, the reveal, the room log, 📄 Rules and the end. English stays exactly as it was, and Korean stays on hover.
T2. 🎵 and 🔊 keep their places, but each now has its own caption, hover text and aria-label in EN / TH:
   - 🎵 **Music / เพลง** = the background music only.
   - 🔊 **All sound / เสียงทั้งหมด** = effects, clock ticks and music.

   The ❓ rules voice plays only from 🔈 Listen.
FK1. In Thai the Fork shows a heading: **"ทางแยก: เลือกประตูซ้ายหรือขวา ประตูหนึ่งมีแก๊ส"**.
FK2. The Thai clue reads as plain cause → effect and is built from the real clue, for example **"ถ้าห้อง 7 รั่ว แก๊สอยู่ประตูขวา ไม่งั้นอยู่ประตูซ้าย"**.
FK3. A plain outcome line uses the engine's numbers: **"เข้าประตูที่มีแก๊ส เสีย 🧪 3 · เข้าประตูที่ไม่มีแก๊ส ได้ 🧪 3"**.

## What usually lies
- **"You" sneaking back in.** The kit names seat 0 "You" and draws my face there. In watch mode seat 0 is a bot with its own name and face.
- **A game_plays row from a re-render.** The kit logs every draw through `spec.log`, so watch mode must return null every time, including on the end page.
- **A narrator that runs after ⬅ Lobby / ✕.** Beats run on the kit's timers, which stop with the screen.
- **A half-translated line.** Building a line in one language and swapping it later leaves English in Thai mode, so every line is built as a pair.
