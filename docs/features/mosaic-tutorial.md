# ◈ Mosaic Auction · step tutorial (V101.494)

**Status: approved by the owner 2026-12-08** ("อนุมัติตามร่าง (แนะนำ)"). Code `public/mosaic-anim.js`, checked by `scripts/mosaic-tutorial-qa.cjs`.

Owner 2026-12-08: "ทยอยทำ step by step ทีละเกม" — plan "ทุกเกมมีสอนเล่นแบบ step by step" (2026-12-04). ◈ is the first of the 7 games still on a one-page ❓ tour.
Built on the shared engine ([game-tutor](game-tutor.md)), like 🎲 House Rule and 📈 Signal Market.

- `public/mosaic-anim.js` (`window.MOSAnim`) on `public/game-tutor.js`; `mosaic.js` paints the REAL screens from a demo state through `MOS._demo` — the same header, ⏱ bar, seats row, shapes, coins, reveal and tabs a player sees.
- Opens on the first open of ◈ (`mosAnimSeen` not set) **paused on step 1** with ▶ Start tutorial (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **❓** replays it. **📄 Rules** = today's one-page rules page (6 lines, unchanged).
- Each step puts a glowing outline (`mosa-hl`) on the part of the screen it explains.
- Voice: the teacher (Kore) in Thai, polite and friendly, ending นะคะ / ค่ะ; captions on screen in English (Thai + Korean on hover). 6 seats: You + the 5 bots of the game. Music ducks under a voice.
- The demo is one fixed round (round 1 of 7) so every number is easy to follow. In the demo the buttons start nothing (no game, no log, no 🏆, no game_plays row).

## A · the demo: what each place on the screen is (the teacher plays)

The demo round: You + 2 bots pick ●, 2 bots pick ▲, 1 bot picks ■. Reveal: ● 3 chose · **4**, ▲ 2 chose · **Secret** (the dearest, 6), ■ 1 chose · **2**.

| Step | On screen (highlighted) · what moves | The teacher says (voice) |
|---|---|---|
| 1 | **the header + ⏱**: "Round 1 of 7 · Choose a shape", the time bar | เกมนี้มีเจ็ดรอบนะคะ แต่ละรอบมีสามช่วง คือเลือกทรง ยื่นประมูล และเปิดผล แถบด้านบนบอกเวลาที่เหลือค่ะ |
| 2 | **My board** tab opens the 3×3 preview: ● ▲ ■ / ■ ■ ● / ▲ ▲ ●; the 8 lines light one by one | กระดานเก้าช่องนี้ทุกคนเหมือนกันค่ะ มีวงกลม สามเหลี่ยม สี่เหลี่ยม อย่างละสามช่อง เป้าหมายคือเติมให้ครบหลายแถวที่สุด แนวนอน แนวตั้ง แนวทแยง รวมแปดแถวนะคะ |
| 3 | **the seats row**: 6 seats; one by one a shape appears on a seat with `Locked` | แถวนี้คือผู้เล่นทั้งหกคนนะคะ ใครล็อกทรงแล้ว ทุกคนจะเห็นทันทีว่าเขาเลือกทรงไหนค่ะ |
| 4 | **the shapes**: the teacher taps ● → `Lock ●` → "Choice locked · waiting…" | ช่วงแรก แตะทรงที่อยากได้ แล้วกดล็อกภายในยี่สิบวินาทีค่ะ ถ้าไม่ล็อก ระบบจะสุ่มให้นะคะ |
| 5 | **My coins**: 1 1 1 · 2 2 2 · 3 3 · 5 · 10 = 30; the teacher taps 3 and 1 → `Seal bid · 4` | ช่วงที่สอง แตะเหรียญเพื่อยื่นราคาแบบลับค่ะ ทุกคนเริ่มที่สามสิบเหรียญเท่ากัน เหรียญไม่มีทอน อยากจ่ายสี่ต้องรวมให้ได้สี่พอดีนะคะ |
| 6 | the seats show `Bidding` → `Sealed`; a small line: "every coin you seal is paid" · "0 = bottom group" | เหรียญที่ยื่นต้องจ่ายทุกเหรียญ ไม่ว่าจะชนะหรือแพ้ค่ะ และต้องยื่นอย่างน้อยหนึ่งเหรียญทุกรอบ ถ้ายื่นศูนย์ จะไปอยู่กลุ่มท้ายสุดนะคะ |
| 7 | **the reveal**: ● 3 chose · 4 · ▲ 2 chose · Secret · ■ 1 chose · 2 | ช่วงเปิดผล จะเห็นว่าแต่ละทรงมีกี่คนเลือก และราคาที่ชนะค่ะ แต่ไม่มีใครรู้ว่าใครชนะ แม้แต่ตัวเราเองนะคะ |
| 8 | **Secret** on ▲ glows; then ● "3 chose" → 3 ● tiles fly to one hidden seat (a ? badge) | ราคาที่แพงที่สุดของรอบจะเป็นความลับจนจบเกมค่ะ คนที่ให้ราคาสูงสุดได้ป้ายเท่ากับจำนวนคนที่เลือกทรงนั้น ราคาเท่ากันแบ่งกัน ปัดเศษลงนะคะ |
| 9 | **Round history** tab, then a small end picture: tiles laid on the board for the most lines, the places | ดูราคาย้อนหลังได้ที่ประวัติรอบค่ะ จบเจ็ดรอบ ระบบวางป้ายให้ได้แถวมากที่สุด ใครได้แถวมากสุดชนะ ถ้าเท่ากันดูช่องที่เติม แล้วดูเหรียญที่เหลือค่ะ |

The last step: ▸ Play and ▸ Try it. ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕ as in every tutorial.

## B · ▸ Try it (you play; no score, nothing saved, no game_plays row)

The same demo round; no clock runs.

| Stage | What you do | Right | Wrong |
|---|---|---|---|
| 1 | "ลองเลือกทรงสามเหลี่ยม แล้วกดล็อก" — tap ▲ ▸ `Lock ▲` | ▲ locked (voice b2) | another shape → hint "สามเหลี่ยมคือทรงที่มีสามมุม" (voice b3), the lock stays open — try again |
| 2 | "ยื่นราคาสี่เหรียญพอดี" — tap coins ▸ `Seal bid · n` | total = 4 (3+1, 2+2, 2+1+1 …) → sealed (voice b4) | total ≠ 4 → hint "ไม่มีทอนนะคะ รวมให้ได้สี่พอดี" (voice b5), coins come back; the 2nd miss → the game taps 3 + 1 for you, Next ▸ |
| 3 | the reveal shows ● 4 · ▲ Secret · ■ 2 — "ทรงไหนมีราคาแพงที่สุดในรอบนี้" — tap a shape | ▲ (the Secret one) → 🎉 (voice b6) | ● or ■ → hint "ราคาที่แพงที่สุดจะถูกซ่อนไว้" (voice b7); the 2nd miss → ▲ glows, Next ▸ |
| done | "Ready!" — ▸ Play starts a real game, ✕ back to the lobby | — | — |

## Try it voices (b1–b7)

| File | The teacher says |
|---|---|
| b1 | ลองเล่นเองบ้างนะคะ ไม่นับคะแนนค่ะ เริ่มจากเลือกทรงสามเหลี่ยม แล้วกดล็อกได้เลยค่ะ |
| b2 | เยี่ยมเลยค่ะ ต่อไปแตะเหรียญ ยื่นราคาสี่เหรียญพอดีนะคะ |
| b3 | ยังไม่ใช่นะคะ สามเหลี่ยมคือทรงที่มีสามมุมค่ะ |
| b4 | ถูกต้องค่ะ ทีนี้ดูผลแล้วแตะทรงที่ราคาแพงที่สุดในรอบนี้นะคะ |
| b5 | ยังไม่พอดีนะคะ เหรียญไม่มีทอน ลองรวมให้ได้สี่พอดีค่ะ |
| b6 | ถูกต้องค่ะ ทรงที่ขึ้นว่าความลับ คือทรงที่ราคาแพงที่สุด พร้อมเล่นจริงแล้วนะคะ |
| b7 | ยังไม่ใช่นะคะ ราคาที่แพงที่สุดของรอบจะถูกซ่อนไว้ค่ะ |

## Voices

`public/mosaic-voice/a1…a9.mp3` (steps) and `b1…b7.mp3` (Try it): Google Cloud TTS, Gemini `gemini-2.5-flash-tts`, Thai, voice Kore, about −16 LUFS, 24 kHz mono 64 kbps, made with the 🎙️ teacher-voice skill (several takes; the owner listens before the merge).

## Scripts that drive it

- `scripts/mosaic-tutorial-qa.cjs` (new) — first open paused (no voice for 3 s) with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1; steps 1–9 with a1…a9 in order and each highlight on the right element of the real screen (header + ⏱, board preview, seats, shapes, coins, Sealed, reveal, Secret, history); music ducked; ⏸ ▶ ⏭ ↺; the demo inert (no game_plays); Try it right / wrong / hint / reveal for the 3 stages; 320 / 390 px and iPad, nothing covering anything.
- `scripts/mosaic-qa.cjs` and the other suites that open ◈ set `mosAnimSeen`; `ipad-layout-qa` SEEN gets `mosAnimSeen`.

## What usually lies

- **The winner leaking** in the demo: step 8 must show tiles going to a hidden seat (?), never to "You" — the game's rule 11 holds in the tutorial too.
- **Coins**: stage 2 must accept every set that sums to 4 and refuse 5 (no change), not only 3 + 1.
- **The demo round in the real game**: no seat, coin or reveal from the demo may stay in `g` after ✕ / ▸ Play.
- **The clock** must not run (or time out a demo seat) while the tutorial is open.
