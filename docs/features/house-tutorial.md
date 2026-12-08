# 🎲 House Rule · step tutorial (V101.485)

**Owner approved the script ✓ on 2026-12-08** (9 steps as drafted · Try it 3 stages · demo rule "The same colour as the last").

Owner 2026-12-07: "ปรับให้มี step by step tutorial แบบ animation ด้วยครับ อธิบาย UI ของเกม แต่ละตำแหน่งในพื้นเล่นเกม คืออะไรบ้าง" — plan "ทุกเกมมีสอนเล่นแบบ step by step" (2026-12-04). Built on the shared engine ([game-tutor](game-tutor.md)), like 🧊 Count Fast.

- `public/house-anim.js` (`window.HRAnim`) on `public/game-tutor.js`; `house.js` paints the REAL table from a demo state through `HR._demo` — the same seats bar, row, 💡 Rules list, hand and buttons a player sees.
- Opens on the first open of 🎲 (`hrAnimSeen` not set) **paused on step 1** with ▶ Start tutorial (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **❓** replays it. **📄 Rules** = today's one-page ❓ page (5 lines, 🔈 Listen, unchanged).
- Each step puts a glowing outline (`hra-hl`) on the part of the screen it explains, so the player sees **where** it is.
- Voice: the teacher (Kore) in Thai, polite and friendly, ending นะคะ / ค่ะ; captions on screen in English (Thai + Korean on hover). Bots Fox · Owl · Cat as in the game. Music ducks under a voice.
- The demo uses a fixed secret rule from the 🥄 list — **"The same colour as the last"** — so every ✓ / ✗ in the demo is easy to follow.

## A · the demo: what each place on the table is (the teacher plays)

| Step | On screen (highlighted) · what moves | The teacher says (voice) |
|---|---|---|
| 1 | **the seats bar** (top): You · Fox · Owl · Cat — 🃏 cards left, ❤❤, ⏳ on the seat whose turn it is | แถวบนคือผู้เล่นทุกคนนะคะ ตัวเลขข้างไพ่คือจำนวนไพ่ในมือ หัวใจคือสิทธิ์ทายกฎ ส่วนนาฬิกาทรายบอกว่าตาใครค่ะ |
| 2 | **the row** (middle): the first card 🔴1 flips in; it always counts ✓ | ตรงกลางคือแถวไพ่นะคะ เกมเปิดไพ่ใบแรกให้ ใบนี้ถูกเสมอค่ะ |
| 3 | **the last ✓ card** — the yellow outline on the end of the row | ใบท้ายแถวที่มีกรอบสีเหลือง คือใบล่าสุดนะคะ กฎลับจะเทียบกับใบนี้ทุกครั้งค่ะ |
| 4 | **your hand + ⏱** (bottom): the 7 cards and the 30 s bar; a card lifts when tapped, ▶ Play shows it | ด้านล่างคือไพ่ในมือเรานะคะ แตะไพ่หนึ่งใบ แล้วกดเล่น มีเวลาตาละสามสิบวินาทีค่ะ |
| 5 | the teacher plays 🔴6 → it slides to the end of the row **✓**, the outline moves to it | ถ้าไพ่เข้ากฎ จะต่อท้ายแถว และกลายเป็นใบล่าสุดค่ะ |
| 6 | Fox plays 🔵4 → it drops **tilted with ✗ under** the last card; Fox's 🃏 count goes up by 1 | ถ้าไม่เข้ากฎ ไพ่จะไปอยู่ใต้แถวพร้อมกากบาท และต้องจั่วเพิ่มหนึ่งใบนะคะ ไพ่ใต้แถวเป็นเบาะแสว่าอะไรผิดค่ะ |
| 7 | **💡 Rules (8)** opens: the 8 possible rules; one is the secret | ปุ่มกฎแปดข้อ เปิดดูกฎที่เป็นไปได้ทั้งหมดนะคะ กฎลับคือหนึ่งในนี้ค่ะ |
| 8 | **💡 Guess** → Owl picks a wrong rule → it is crossed out for everyone, Owl ❤❤ → ❤ | กดทายกฎเมื่อมั่นใจนะคะ ทายผิดเสียหัวใจหนึ่งดวง และข้อนั้นถูกขีดฆ่าให้ทุกคนเห็นค่ะ |
| 9 | you 💡 "The same colour as the last" → ✓ **win**; then a small picture: an empty hand also wins | ทายถูกชนะทันทีค่ะ หรือวางไพ่ให้หมดมือก็ชนะเหมือนกันนะคะ |

The last step: ▸ Play and ▸ Try it. ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕ as in every tutorial. In the demo the cards and buttons start nothing (no game, no log, no 🏆).

## B · ▸ Try it (you play; no score, nothing saved, no game_plays row)

The same demo table; the secret rule is again "The same colour as the last" (the row is all 🔴 so far).

| Stage | What you do | Right | Wrong |
|---|---|---|---|
| 1 | "ลองเล่นไพ่ที่น่าจะเข้ากฎ" — tap a card ▸ ▶ Play | a 🔴 card → ✓ joins the row (voice b2) | another colour → ✗ under the row + draw 1, hint "ดูสีของไพ่ในแถว" (voice b3) — then try again |
| 2 | "เปิดดูกฎแปดข้อ" — tap 💡 Rules (8) | the list opens (voice b4) | — |
| 3 | "ทายกฎ" — 💡 Guess ▸ pick ▸ Confirm | "The same colour as the last" → 🎉 win (voice b6) | another rule → it is crossed out, ❤ −1, hint "ทุกใบในแถวมีอะไรเหมือนกัน" (voice b7); the 2nd miss → the answer is shown |
| done | V101.492: "Ready! ↻ Play again = a real game" on the end screen — no ▸ Play in the Coach bar; ↻ Play again starts a real game, ⬅ Players goes to the lobby (both end the tutorial) | — | — |

V101.492 (owner "UI มี Play ซ้ำหลายจุด", [house-rule](house-rule.md) rule 30): whenever the tutorial shows the end screen (step 9 after the win, and ▸ Try it done), the end screen's own ⬅ Players · ↻ Play again are the only Play — the Coach bar drops its ▸ Play there (▸ Try it stays on step 9). Steps 1–6 show the 💡 Rules panel folded so step 7 can open it, and ▸ Try it stage 2 starts it folded (the voices b4 / a7 are unchanged); a real game opens it.

## Voices (owner listened ✓ 2026-12-08)

Recorded 6–10 takes a line, picked nearest the count-voice a6 / b3 reference (pitch 203–231 Hz, all −16 LUFS ±1); the owner listened and passed all 16. a3 was re-recorded: the TTS misread "กฎลับ", so its text to the voice spells it "กดลับ" (same sound; the caption keeps กฎลับ).

### How they were made

`public/house-voice/a1…a9.mp3` (steps) and `b1…b7.mp3` (Try it): Google Cloud TTS, Gemini `gemini-2.5-flash-tts`, Thai, voice Kore, about −16 LUFS, 24 kHz mono 64 kbps, made with the 🎙️ teacher-voice skill (several takes, the owner listens before the merge). The tour's existing files in `house-voice/` are not touched.

## Try it voices (b1–b7)

| File | The teacher says |
|---|---|
| b1 | ลองเล่นเองบ้างนะคะ ไม่นับคะแนนค่ะ เลือกไพ่ที่น่าจะเข้ากฎ แล้วกดเล่นได้เลยค่ะ |
| b2 | เยี่ยมเลยค่ะ ไพ่เข้ากฎ ต่อท้ายแถวแล้วนะคะ |
| b3 | ยังไม่เข้ากฎนะคะ ลองดูสีของไพ่ในแถว แล้วเลือกใหม่ค่ะ |
| b4 | ต่อไปกดปุ่มกฎแปดข้อ เพื่อเปิดดูกฎที่เป็นไปได้นะคะ |
| b5 | ทีนี้ลองทายกฎดูค่ะ กดทายกฎ เลือกข้อที่คิดว่าใช่ แล้วกดยืนยันนะคะ |
| b6 | ถูกต้องค่ะ กฎลับคือสีเดียวกับใบล่าสุด ชนะแล้วนะคะ พร้อมเล่นจริงแล้วค่ะ |
| b7 | ยังไม่ใช่นะคะ ลองดูว่าทุกใบในแถวมีอะไรเหมือนกันค่ะ |

Note: step 3 said "กรอบเขียว" in the draft; the real outline of the last ✓ card is yellow (`#fbbf24`), so the line says กรอบสีเหลือง.

## QA (after approval)

- `scripts/house-tutorial-qa.cjs` — first open paused (no voice for 3 s) with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1; steps 1–9 with a1…a9 in order and each step's highlight on the right element of the real table (seats bar, row, last ✓, hand + ⏱, ✓ slide, ✗ under + draw, 💡 list, crossed-out guess, win); music ducked; ⏸ ▶ ⏭ ↺; the demo inert; Try it right / wrong / hint / reveal; 320 / 390 px and iPad, no part covering another.
- The other house tests set `hrAnimSeen`.
