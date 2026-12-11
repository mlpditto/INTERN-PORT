# 🎤 KARA-O · step tutorial (V101.522, approved 2026-12-11)

**Status: approved by the owner 2026-12-11** (owner: "ทำ Step by Step Tutorial"); voice Botnoi Ava; shipped in V101.522 (`public/karaoke-anim.js`, the `KAR._demo` host in `public/karaoke.js`, `scripts/karaoke-tutorial-qa.cjs`). On the shared GameTutor engine ([game-tutor](game-tutor.md)), following Shadow tiles and Mosaic Auction. Game rules: [karaoke](karaoke.md) K1–K14.

The demo uses the real KARA-O song screen inside `#karModal` with song 🏷️ **Read It First** (`label`, 96 BPM) on 🥄 Easy. Captions are English on screen with the Thai line as a subtitle under them (the game-tutor subtitle, V101.521; brighter while the voice plays); Thai and Korean are in the title. The teacher reads the Thai line.

## How to get to it (user POV)

1. Open 🎤 KARA-O. The first open waits on step 1 with `▶ Start tutorial` (the engine never plays by itself). A tap starts the first voice.
2. `❓` on the lobby replays the tutorial. `📄 Rules` opens the existing one-page tour (t1…t6), silent until `🔈 Listen`. The seen flag is `karAnimSeen` (the old `karTourSeen` stays).
3. The Coach rail: `⏸ / ▶` · `⏭` · `↺` · `📄 Rules` · `✕`. After a8: `▸ Play` and `▸ Try it`. `▸ Play` and `✕` go back to the lobby; only the lobby's real `▸ Start` starts a song.

## Why this game needs a different demo

KARA-O runs on the music's clock (K9): a blank closes when the song reaches it. A tutorial that talks over a running song would miss its own blank. So:

- **The demo is frozen music.** The backing track does not play during A. Each step paints the song screen at a fixed song time (the "freeze frame"), and a soft beat tick plays only where a step shows the 3·2·1 count.
- **Try it starts with no clock.** Stage 1 and 2 wait for the tap (the window never closes). Stage 3 is one real line with the real clock, so the player feels the beat once before playing.

## A · the demo (the teacher plays)

| Step | On screen (highlighted) · what moves | English caption / Korean title | The teacher says (voice) |
|---|---|---|---|
| a1 | Lobby: `#kar-songs` (3 songs) then the 🥄 level rail. Read It First is picked. | Pick a song and a level.<br>노래와 난이도를 골라요. | เลือกเพลงหนึ่งเพลงก่อนนะคะ แต่ละเพลงสอนเรื่องยาคนละเรื่อง แล้วเลือกระดับความยากค่ะ |
| a2 | Song screen, line 1 time. `#kar-lyr`: 2 lines, the sung word lights. `#kar-beat` pulses. | Lyrics show two lines. The lit word follows the music.<br>가사는 두 줄씩 나와요. 빛나는 단어가 음악을 따라가요. | เนื้อเพลงขึ้นทีละสองบรรทัดค่ะ คำที่สว่างคือคำที่เพลงกำลังร้อง จุดด้านล่างเต้นตามจังหวะนะคะ |
| a3 | Line 1 starts: `[____]` in place of "อ่านฉลาก"; `#kar-ch` shows 3 buttons (อ่านฉลาก · ทิ้งซอง · อ่านราคา). | A blank comes. Word buttons show when its line starts.<br>빈칸이 있는 줄이 시작되면 단어 버튼이 나와요. | บางคำเป็นช่องว่างค่ะ พอถึงบรรทัดที่มีช่องว่าง ปุ่มคำตอบจะขึ้นใต้เนื้อเพลงทันทีนะคะ |
| a4 | The blank shows **3 · 2 · 1** (`.kar-bk.cnt`), one soft tick per count. | 3 · 2 · 1 counts down to the blank. Tap before it ends.<br>3·2·1이 끝나기 전에 눌러요. | ช่องว่างจะนับสาม สอง หนึ่ง ตามจังหวะค่ะ ต้องแตะคำตอบก่อนนับจบนะคะ |
| a5 | Coach taps อ่านฉลาก: the word fills green, ✓, `#kar-msg` +100, combo 1. | Right: +100, and the combo grows.<br>맞으면 100점, 콤보가 올라가요. | ตอบถูกได้ร้อยแต้มค่ะ และคอมโบเพิ่มขึ้น ตอบถูกติดกันโบนัสจะมากขึ้นเรื่อยๆ นะคะ |
| a6 | Line 4 (ห้ามขับ). Coach waits: the count ends, the right word fills **red**, ⏱, combo 0. | Late or wrong: the right word shows in red. Combo goes back to 0.<br>늦거나 틀리면 정답이 빨간색으로 나오고 콤보는 0이 돼요. | ถ้าช้าหรือตอบผิด คำที่ถูกจะขึ้นเป็นสีแดงให้จำไว้ค่ะ แต่คอมโบจะกลับเป็นศูนย์นะคะ |
| a7 | End layer 1: `#kar-score`, `✓ 3 / 4`, best combo, ⭐, 🏆, then `#kar-missbtn` 📜 opens layer 2 with the ห้ามขับ line. | At the end, 📜 shows the words you missed.<br>끝나면 📜에서 놓친 단어를 봐요. | จบเพลงแล้วจะเห็นคะแนน กดปุ่มคำที่พลาดเพื่อดูบรรทัดที่ตอบไม่ทันได้ค่ะ |
| a8 | Layer 2: `#kar-practice` ↻ Missed only, then the 🥄🥄🥄 level in the lobby. | ↻ Missed only practises those lines, no score. Hard has closer choices.<br>↻는 놓친 줄만 연습해요. 어려움은 보기가 더 비슷해요. | กดฝึกเฉพาะบรรทัดที่พลาดได้ ไม่นับคะแนนค่ะ ระดับยากตัวเลือกจะคล้ายกันมากขึ้น ต้องจำให้แม่นนะคะ |

**Fixture:** Read It First, Easy, 4 blanks: lines 1 ✓, 4 ⏱, 6 ✓, 7 ✓ → score 100 + 0 + 100 + 110 = 310, `✓ 3 / 4`, best combo 2. a7 shows these numbers; nothing is saved.

## B · ▸ Try it (you play · no score, nothing saved, no game_plays row)

| Stage | Prompt and real controls | Right | First miss → second miss |
|---|---|---|---|
| 1 | **Fill the blank: line 6.** / 6번째 줄 빈칸을 채워요. "ยาที่เขียนว่า [____] ห้ามเอามากิน", 3 buttons, no clock. Voice b1. | ใช้ภายนอก → green, +100. Voice b2. | Hint b3 (it is not for eating). Second miss: highlight ใช้ภายนอก, fill it, `Next ▸`. |
| 2 | **Watch the 3 · 2 · 1, then tap.** / 3·2·1을 보고 눌러요. Line 7 (วันหมดอายุ); the count loops slowly and waits. Voice b4. | Tap วันหมดอายุ → green, combo 2. | Hint b5. Second miss: show it, `Next ▸`. |
| 3 | **Now on the beat.** / 이제 박자에 맞춰요. Line 8 (พ้นมือ) with the real music and the real clock, one time. Voice b6. | In time → green. Voice b7 "Ready". | Late or wrong → red as in the game, b8, and `↺ Again` once more or `Next ▸`. |
| Done | **Ready!** / 준비됐어요! `▸ Play` or `✕` → lobby. | — | — |

## Try it voices (b1–b8)

| File | The teacher says |
|---|---|
| b1 | ลองเล่นเองนะคะ บรรทัดนี้เพลงจะรอเรา เลือกคำที่ถูกแล้วแตะได้เลยค่ะ |
| b2 | ถูกต้องค่ะ ยาที่เขียนว่าใช้ภายนอก ห้ามเอามากินนะคะ |
| b3 | ลองอ่านท้ายประโยคอีกครั้งนะคะ ยาแบบไหนที่ห้ามเอามากินคะ |
| b4 | ต่อไปดูช่องว่างนับสาม สอง หนึ่ง แล้วแตะคำที่ถูกนะคะ |
| b5 | ก่อนใช้ยาต้องดูวันที่ยาหมดอายุนะคะ ลองอีกครั้งค่ะ |
| b6 | คราวนี้เพลงเล่นจริงแล้วค่ะ ฟังจังหวะ แล้วแตะคำตอบให้ทันก่อนนับจบนะคะ |
| b7 | ทันจังหวะพอดีค่ะ พร้อมเล่นจริงแล้วนะคะ |
| b8 | ช้าไปนิดเดียวค่ะ ลองอีกรอบ หรือไปต่อก็ได้นะคะ |

## Rules (checkable)

T1. The tutorial never starts by itself: first open waits on `▶ Start tutorial`.
T2. During A no backing track plays; the screen shows fixed song times; `⏭` / `↺` rebuild the same picture from the step (score, combo, colours, count).
T3. Demo and Try it write nothing: no `game_plays`, no ⭐ best, no 🏆, no `GameLog`, and the picked song and level stay as they were.
T4. Try it stages 1–2 have no clock; stage 3 uses the real clock for one line only.
T5. A wrong Try it tap never advances; the second miss shows the answer.
T6. 320 / 390 px and iPad: the caption box and the word buttons are both reachable; buttons stay ≥ 44 px.
T7. Captions English, the Thai subtitle under each = the teacher's line; every caption title Thai · Korean; the voice is Thai.

## Voices

`public/karaoke-voice/a1…a8.mp3` and `b1…b8.mp3` (16 files). **Open: which voice** (see below). Music ducks while a voice plays.

## Scripts that drive it

- `public/karaoke-anim.js` (new) on `public/game-tutor.js`, with a `KAR._demo` host in `public/karaoke.js`.
- `scripts/karaoke-tutorial-qa.cjs` (new): T1–T7 on the real index.html; plus `game-tutor-qa.cjs` for the shared controls and `karaoke-qa.cjs` stays green.

## What usually lies

- **A frozen screen that drifts.** If the demo reads `aud.currentTime`, a stray play makes steps differ; the demo must use its own fixed time.
- **Stage 3 sound in LINE.** It is the only part with real music; a phone that blocks sound still runs it on the silent clock (as 🔇 does), so it must still be passable.
- **Logging leak.** Ending Try it must not reach the real `finish()` path.

## Open for the owner

- **Voice:** Botnoi Ava (same voice as the ❓ tour of this game; uses Botnoi points) or teacher Kore (same as the other games' tutorials; recorded on the Mac).
- **Try it stage 3 (real beat):** keep (recommended) or drop and stay clock-free.
