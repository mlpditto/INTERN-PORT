# 🔢 Secret number · step tutorial (V101.465)

**Owner approved the script ✓ on 2026-12-05 ("ตามร่าง" — as drafted).** Plan "ทุกเกมมีสอนเล่นแบบ step by step", the second game on the shared engine ([game-tutor](game-tutor.md)), after 🧊 [count-tutorial](count-tutorial.md).

- `public/secret-anim.js` (`window.SNAnim`) on `public/game-tutor.js`; `secret.js` paints the real screens from its state through `SN._demo` (the game's own `live()`, `used()`, `playHtml` / `lobbyHtml` / `endHtml`).
- Opens on the first open of 🔢 (`snAnimSeen` not set) **paused on step 1** with ▶ Start tutorial (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **❓** replays it. **📄 Rules** = the old one-page ❓ tour (5 lines, 🔈 Listen, `t1…t5.mp3`, unchanged). A 🌐 friends invite link (`?sn=`) skips it.
- Voice: the teacher (Kore) reads each step in Thai; captions on screen in English (Thai + Korean on hover). The teacher plays vs 🤖 at level 🟩 (the app crosses out for her), so every cut shows on the board.
- Voices `public/secret-voice/a1…a7.mp3` (steps) and `b1…b4.mp3` (Try it): Google Cloud TTS, Gemini `gemini-2.5-flash-tts`, Thai, voice Kore, normalised to about −16 LUFS, 24 kHz mono 64 kbps (the same as `count-voice/`). The tour's `t1…t5.mp3` are not touched. No music change (the game's own `secret-bgm.mp3` ducks to 0.08 under a voice).

เสียงครู: สุภาพ เป็นกันเอง ลงท้าย นะคะ/ค่ะ ทุกบรรทัด ตัวเลขอ่านเป็นคำไทย (แบบเดียวกับ 🧊 Count) · Try it (b1–b4) ใช้น้ำเสียงเดียวกัน

## A · the demo (the teacher plays vs 🤖 on the real game screens; the demo's secret = 67)

| Step | On screen (highlighted) | The teacher says (voice) |
|---|---|---|
| 1 | the 1–100 board + 🎫 (a fresh 🟩 game) | บอทแอบเลือกเลขไว้หนึ่งตัวนะคะ ตั้งแต่หนึ่งถึงหนึ่งร้อย เราต้องหาให้เจอ โดยใช้ตั๋วให้น้อยที่สุดค่ะ |
| 2 | the help rail 🟩 ✏️ 📏 🧠 (the real lobby) | เลือกระดับตัวช่วยก่อนนะคะ ระดับเขียว แอปจะขีดเลขที่ตัดทิ้งให้ค่ะ ส่วนระดับสมอง ไม่มีตัวช่วยเลยนะคะ |
| 3 | the question menu → she picks > __?, types 50, asks → 🤖 ✓ → 1–50 crossed out · 🎫 1 | ถามคำถามได้ทีละข้อ ข้อละหนึ่งตั๋วนะคะ บอทตอบตามจริงเสมอค่ะ เช่น มากกว่าห้าสิบไหม ถ้าใช่ เลขครึ่งล่างก็ถูกตัดทิ้งค่ะ |
| 4 | the chips Even? · ÷3? · Prime? · Ends in __? · In __–__? (Even? asked → ✗ and off) | ยังมีคำถามแบบอื่นอีกนะคะ เลขคู่ หารสามลงตัว จำนวนเฉพาะ หลักหน่วย หรือช่วงตัวเลขค่ะ คำถามที่ไม่มีตัวเลข ถามได้ครั้งเดียวนะคะ |
| 5 | she taps a live number (71) → wrong → the cell flashes ✗ · 🎫 +1 | พร้อมแล้วก็แตะเลขเพื่อทายได้เลยนะคะ ถ้าทายผิด จะเสียตั๋วเพิ่มหนึ่งใบค่ะ |
| 6 | the right guess → the end screen: 🎫 4 used + 🏅 New best | ทายถูกเกมก็จบค่ะ ยิ่งใช้ตั๋วน้อยยิ่งเก่งนะคะ สถิติดีสุดเก็บแยกตามระดับ และอันดับท็อปห้า นับเฉพาะระดับสมองค่ะ |
| 7 | the 🤖 Practice │ 🌐 Friends rail | เล่นกับเพื่อนได้ด้วยนะคะ ทุกคนมีเลขลับของตัวเอง ผลัดกันถาม ทายถูกได้สามดาวค่ะ |

The last step: ▸ Play and ▸ Try it. ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕ as in every tutorial. The demo's chips, board, rails and inputs start nothing and change no setting.

## B · ▸ Try it (you play; no score, nothing saved, no game_plays row)

The secret is really random; **every answer comes from the game's own question table** (`SN._qs`), never typed in the code.

| Stage | What to do | A wrong move |
|---|---|---|
| 1 | ask **"> 50 ?"** — tap the > __? chip, type 50, Ask 🎫 — voice b1 "ถึงตาเราแล้วนะคะ ลองแตะคำถามมากกว่า ใส่เลขห้าสิบ แล้วกดถามได้เลยค่ะ" | hint b2 "ลองถามว่ามากกว่าห้าสิบไหมนะคะ จะตัดเลขออกได้ครึ่งหนึ่งทันทีเลยค่ะ"; from the **2nd** miss the teacher points at the > __? chip (highlighted) — you still ask it yourself |
| 2 | ask **one more question, any kind** (a no-number chip asks at once; Already asked / a bad number just says so) — caption only, no voice (the approved voices are a1–a7 + b1–b4) | tapping the board instead = the caption hint "ถามอีก 1 ข้อก่อน" |
| 3 | the app answers **2–3 more** for you (the unit digit, then > the median — each from the game's own table) until **2–3 numbers are left**, then **tap your guess** — voice b3 "ครูช่วยถามต่อให้อีกสองสามข้อแล้วนะคะ ตอนนี้เหลือเลขไม่กี่ตัว แตะเลขที่คิดว่าใช่ได้เลยค่ะ" | hint b4 "ไม่เป็นไรนะคะ เสียตั๋วหนึ่งใบ ลองแตะตัวที่ยังเหลืออยู่ค่ะ" (the tap really costs 🎫 1, like the game); the **2nd** wrong shows the number ("It was n!") with Next ▸ |
| done | "Ready! ▸ Play" (พร้อมแล้ว!) on the end screen → ▸ Play | — |

Nothing is played as a game: `GameLog` is not called while the tutorial is open, so no game_plays row, no best score, no stats.

## Notes

- The friends mode 🌐 is not in the tutorial beyond step 7 (same rules).
- Stage 2 and the "Ready!" end have no voice of their own (the approved voice list is a1–a7 + b1–b4; the draft's two hint lines took b2 and b4).
- The tests replace `Audio` with a fake, so they cannot hear the files; they were checked by duration, loudness and pitch against `count-voice/a6` + `b3` only (listen once by ear before merging).

## QA

- `scripts/sn-tutorial-qa.cjs` — first open paused (no voice for 3 s) with ▶ Start tutorial · 📄 Rules · ✕ on the real board; the tap plays a1 inside it; the 7 steps with a1…a7 in order and the screens moving (> 50 ? asked and 1–50 crossed, Even? chip done, the wrong cell flashing + 🎫 +1, the end 🏅, the rails); music ducked; ⏸ ▶ ⏭ ↺; the demo inert; 📄 Rules = the one-page tour and back; ✕ = `snAnimSeen` and the next open is the lobby; ❓ replays it; Try it: the > 50 ? flow (wrong chip = hint b2, 2nd miss points at the chip), any question (Already asked / bad numbers neutral), the app's 2–3 extra answers leave 2–3 live, the guess (wrong = hint b4 + 🎫 +1, 2nd wrong = the number + Next ▸), Ready! ▸ Play; nothing saved (no GameLog, no snBest change); `?sn=` skips it; reduced motion; 320 px and 390 px.
- The other secret tests set `snAnimSeen` (like `countAnimSeen` in PR #2583); `secret-qa` reaches the old tour as the first open (its `snAnimSeen` pre-set) and through ❓ → 📄 Rules.
