# 🧊 Count Fast · step tutorial (V101.462)

**Owner approved the script ✓ on 2026-12-04 ("ตามร่าง" — as drafted).** Plan "ทุกเกมมีสอนเล่นแบบ step by step", the first game after the shared engine ([game-tutor](game-tutor.md)).

- `public/count-anim.js` (`window.CGAnim`) on `public/game-tutor.js`; `count.js` paints the real screens from its state through `CG._demo`.
- Opens on the first open of 🧊 (`countAnimSeen` not set) **paused on step 1** with ▶ Start tutorial (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **?** replays it (also mid-question: the clock waits, the same question comes back). **📄 Rules** = the old one-page ❓ tour (3 scenes, 🔈 Listen, `t1…t3.mp3`, unchanged). A 🌐 friends invite link (`?count=`) skips it.
- Voice: the teacher (Kore) reads each step in Thai; captions on screen in English (Thai + Korean on hover). No bots — Count Fast is solo, the teacher plays.
- Voices `public/count-voice/a1…a7.mp3` (steps) and `b1…b4.mp3` (Try it): Google Cloud TTS, Gemini `gemini-2.5-flash-tts`, Thai, voice Kore, normalised to about −16 LUFS, 24 kHz mono 64 kbps (the same as `sealed-voice/`). The tour's `t1…t3.mp3` are not touched. No music change (the game's own `count-bgm.mp3` ducks to 0.08 under a voice).


เสียงครู: สุภาพ เป็นกันเอง ลงท้าย นะคะ/ค่ะ (เจ้าของขอ 2026-12-04) · Try it (b1–b4) ใช้น้ำเสียงเดียวกัน

## A · the demo (the teacher plays on the real game screens)

| Step | On screen (highlighted) | The teacher says (voice) |
|---|---|---|
| 1 | the 🟥 Rectangles and 🧊 Cubes cards (the real lobby) | เกมนี้มีสองแบบนะคะ นับสี่เหลี่ยม หรือนับลูกบาศก์ เลือกได้เลยค่ะ |
| 2 | the 🥄 ง่าย · กลาง · ยาก and ⏱ / 🧘 rails | เลือกระดับก่อนนะคะ แล้วเลือกว่าจะแข่งเวลา 30 วินาที หรือเล่นแบบไม่จับเวลาก็ได้ค่ะ |
| 3 | a small rectangle drawing (8 × 6, 5 rectangles) — they light one by one | นับทุกสี่เหลี่ยมที่มีเส้นครบสี่ด้านนะคะ รวมรูปที่ซ้อนกัน และกรอบนอกด้วยค่ะ |
| 4 | the pad → the teacher types 5 → ✓ | พิมพ์จำนวนที่นับได้ แล้วกด ✓ ได้เลยค่ะ |
| 5 | the answer screen: every rectangle numbered + the sum line | เฉลยจะแสดงทุกรูปพร้อมเลข และบอกวิธีรวมนะคะ ลองดูว่าพลาดตรงไหนค่ะ |
| 6 | a cube stack → each column's height comes up on it | นับลูกบาศก์ ต้องรวมก้อนที่ถูกบังด้วยนะคะ นับความสูงของแต่ละเสา แล้วบวกกันค่ะ |
| 7 | the 5 round dots + ⏱ + 🏆 (question 3, 🏆 410) | หนึ่งรอบมีห้าข้อ ยากขึ้นเรื่อยๆ นะคะ ตอบถูกได้ 100 บวกห้าเท่าของวินาทีที่เหลือค่ะ |

The last step: ▸ Play and ▸ Try it. ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕ as in every tutorial. The demo's cards, rails, pad and ✓ start nothing and change no setting.

## B · ▸ Try it (you count; no score, nothing saved, no game_plays row)

| Stage | The puzzle | A wrong ✓ |
|---|---|---|
| 1 | an easy rectangle drawing (6 × 4 frame + 1–2 boxes), kept only when the game's counter (`CountRules.rectsIn`) finds **3–5** rectangles — voice b1 "ลองนับเองบ้าง ไม่นับคะแนน ภาพนี้มีสี่เหลี่ยมกี่รูป พิมพ์คำตอบ แล้วกดเครื่องหมายถูก" | hint b2 "อย่าลืมกรอบนอก และรูปที่ซ้อนกัน ลองอีกครั้ง"; the 2nd wrong = the game's own answer screen (every rectangle numbered + the sum) and Next ▸ |
| 2 | a 2 × 2 cube stack (a staircase, like the game's), **5–7** cubes, the answer = the sum of its heights — voice b3 "ต่อไปนับลูกบาศก์ กองนี้มีกี่ก้อน อย่าลืมก้อนที่ถูกบัง" | hint b4 "ดูความสูงของแต่ละเสา แล้วบวกกัน"; the 2nd wrong = the answer screen with the height on each column (+ the top-view table) and Next ▸ |
| done | "Ready! ▸ Play" (พร้อมแล้ว!) → ▸ Play | — |

You type on the real pad (or the keyboard) and press ✓. The answers are computed each time, never typed in the code. Nothing is played as a game: `GameLog` is not called while the tutorial is open, so no game_plays row and no best score.

## Notes

- The friends mode 🌐 is not in the tutorial (same rules).
- The "Ready!" end has no voice of its own (the approved voice list is a1–a7 + b1–b4).
- The tests replace `Audio` with a fake, so they cannot hear the files; they were checked by duration and loudness only (listen once by ear before merging) (a1 6.4 s · a2 8.0 · a3 8.6 · a4 3.8 · a5 7.7 · a6 7.2 · a7 9.1 · b1 8.5 · b2 5.4 · b3 6.6 · b4 4.3).

## QA

- `scripts/count-tutorial-qa.cjs` — first open paused (no voice for 3 s) with ▶ Start tutorial · 📄 Rules · ✕ on the real lobby; the tap plays a1 inside it; the 7 steps with a1…a7 in order and the screens moving (rectangles lighting one by one, 5 typed then ✓, the numbered answer, the heights coming up, dots ⏱ 🏆); music ducked; ⏸ ▶ ⏭ ↺; the demo inert; 📄 Rules and back; ✕ = `countAnimSeen` and the next open is the lobby; ? replays it mid-question (the clock waits); Try it: 3–5 rectangles / 2 × 2 with 5–7 cubes checked against the game's counter, right passes, wrong = hint b2 / b4, 2nd wrong = the answer + Next ▸, Ready! ▸ Play; no GameLog; `?count=` skips it; reduced motion; 320 px, 390 px, iPad 820 × 1180.
- The other count tests set `countAnimSeen`; `count-tour-qa` reaches the tour through ? → 📄 Rules.
