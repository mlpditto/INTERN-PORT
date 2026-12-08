# 🔦 Half-Lit Room · step tutorial (V101.499)

**Status: approved by the owner 2026-12-09** ("อนุมัติตามร่าง"). Code `public/escape-anim.js`, checked by `scripts/escape-tutorial-qa.cjs`.

Owner 2026-12-09: "ควรมี Step by Step tutorial" (screenshot: ⚖ Balance Shelf, lock 1/4, solo with Pip).
Same pattern as ◈ [Mosaic tutorial](mosaic-tutorial.md), on the shared engine ([game-tutor](game-tutor.md)).

- `public/escape-anim.js` (`window.ESCAnim`) on `public/game-tutor.js`; `escape.js` paints the REAL room from a demo state through `ESC._demo`
  (the same header, lock strip, ⏱, 💡, `YOUR SHELVES`, wheels, ▸ Try, Pip's bubble and chips, 🔑 line).
- Opens on the first open of 🔦 (`escAnimSeen` not set) **paused on step 1** with ▶ Start tutorial (owner rule V101.460). **❓** replays it.
  **📄 Rules** = today's one-page tour (5 lines, unchanged).
- Each step puts a glowing outline on the part of the screen it explains.
- Voice: the teacher (Kore), Thai, polite, ending ค่ะ / นะคะ; captions on screen in English (Thai + Korean on hover). Music ducks under a voice.
- The demo is 🥄 solo with Pip, **⚖ Balance Shelf + a second ⚖ lock + the door** (strip ⚖ 🔒 🚪, `Lock 1/3`), fixed numbers built in
  EscapeGen's own lock shape. The second lock is the one that drops Pip's 🔑 (tokens go you, Pip, as in the game); it opens between steps 9 and 10.
  The clock is shown (10:00, full bar) but does not run.
  No game, no log, no 🏆, no `game_plays` row, nothing in `escStats` / `escLast`.

## A · the demo (the teacher plays)

Demo lock: symbols ◆ ●. **Your shelf**: `◆ + ● = 10`. **Pip's shelf**: `●● ⚖ ◆◆◆` (level). Answer **◆ 4 · ● 6** → 🔑 `🟥 6` on your phone.
Second lock: yours `◆ + ● = 8`, Pip's `◆ ⚖ ●●●` → 6 2 → 🔑 `🟨 2` to Pip.
Door plate (on Pip): `Order: 🟨 🟥`; Pip's token `🟨 2` → door answer **2 6**.
Every Pip bubble is `EscapeGen.pip` over Pip's own share (`ESC._demo.ask`); Pip's first bubble is "Ask me — I hold the other half."
(the real 🥄 Pip reads its whole half by itself; the demo waits so the chip can be taught).

| Step | On screen (highlighted) · what moves | The teacher says (voice) |
|---|---|---|
| 1 | **the lock strip** ⚖ 🔒 🚪 (+ `Lock 1/3`), the first lit | ห้องนี้มีกุญแจหลายดอก ต้องเปิดทีละดอกตามลำดับ ดอกสุดท้ายคือประตูค่ะ |
| 2 | **⏱ the clock** + bar | ทั้งห้องมีเวลาเดียว ง่ายสิบนาที กลางสิบสองนาที ยากสิบสี่นาที หมดเวลาไฟดับ แพ้ทันทีนะคะ |
| 3 | **YOUR SHELVES**: `◆ + ● = 10` | ตรงนี้คือคำใบ้ครึ่งของเราค่ะ ครึ่งเดียวยังตอบไม่ได้ ต้องได้ครึ่งของพิปมาด้วยนะคะ |
| 4 | **Pip's chips**; the teacher taps `Read me your shelves` → bubble `My shelves: ●● ⚖ ◆◆◆ (level)` | แตะคำถามเพื่อถามพิปค่ะ พิปไม่เคยโกหก ถ้าเรื่องไหนไม่อยู่ในคำใบ้ของพิป พิปจะบอกตรงๆ ค่ะ |
| 5 | YOUR SHELVES + Pip's bubble, and a **BOTH HALVES** box line by line: `●● ⚖ ◆◆◆ → 2● = 3◆` · `◆ + ● = 10` · `◆ 4 · ● 6` ✓ | เอาสองครึ่งมารวมกันค่ะ ตาชั่งเท่ากันแปลว่าน้ำหนักเท่ากัน ลองคิดทีละขั้นจะได้คำตอบเดียวนะคะ |
| 6 | **the wheels** ▲▼ turn to 4 and 6 → **▸ Try** → ✅ the lock clicks open | หมุนตัวเลขด้วยลูกศรขึ้นลง แล้วกดลองค่ะ |
| 7 | a wrong try shown first (◆ 5 · ● 5): `✗ Not yet · −0:30`, the input rests 3 s | ถ้าตอบผิด เวลาลดสามสิบวินาที แล้วต้องรอสามวินาทีก่อนลองใหม่นะคะ |
| 8 | **💡** then `❗ Use a hint? −1:00` (nothing is used) | ปุ่มหลอดไฟคือคำใบ้ค่ะ ทั้งเกมได้สามครั้ง ใช้ครั้งละหนึ่งนาที ครั้งแรกบอกว่าคำใบ้ไหนสำคัญ ครั้งที่สองเปิดคำตอบให้หนึ่งส่วนค่ะ |
| 9 | **🔑 yours: 🟥 6** drops; the next ⚖ lock lights ("Next lock. Ask me.") | ทุกกุญแจที่เปิดได้ให้ตัวเลขหนึ่งตัว บางตัวอยู่ที่เรา บางตัวอยู่ที่พิปนะคะ |
| 10 | **🚪 the door**: the teacher taps `What are your 🔑?` → `My 🔑: 🟨 2`, then `Read me the plate` → `The plate: Order: 🟨 🟥` → keypad `2 6` → `🚪✨ Escaped · You + 🤖 Pip` (no end screen / Top 5) | ประตูต้องใช้ตัวเลขทุกตัวเรียงตามป้ายค่ะ ถามพิปว่าป้ายเรียงยังไง แล้วใส่ให้ครบ ก็หนีออกได้แล้วค่ะ |

The last step: ▸ Play and ▸ Try it. ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕ as in every tutorial. ▸ Play and ✕ both end it for good and go back to the lobby
(the engine's stop, as in ◈ / 🎲). ❓ replays it outside a game; mid-game ❓ keeps the one-page tour.

## B · ▸ Try it (you play; no clock, no score, nothing saved)

A new demo lock (◆ ● again, other numbers) so the answers of part A cannot be copied:
your shelf `◆ + ● = 9`, Pip's shelf `◆◆ ⚖ ● (level)` → **◆ 3 · ● 6**; your token `🟥 6`, Pip's `🟨 1` (from a second lock that opens off-screen
when stage 3 starts), plate `Order: 🟥 🟨` → door **6 1**.

| Stage | What you do | Right | Wrong |
|---|---|---|---|
| 1 | "ลองถามพิปดูค่ะ" — tap a chip | `Read me your shelves` (or `Read me a shelf`) → Pip's shelf shows (voice b2) | another chip → Pip answers truly, then hint "ลองขอให้พิปอ่านตาชั่งของพิปค่ะ" (voice b3) |
| 2 | set the wheels ▸ Try | ◆ 3 · ● 6 → ✅ (voice b4) | other → `✗ Not yet` (no time taken in Try it) + hint "ตาชั่งเท่ากัน ◆ สองอันหนักเท่า ● หนึ่งอัน" (voice b5); 2nd miss → the wheels turn for you, Next ▸ |
| 3 | the door: ask Pip, type the digits | `6 1` → 🎉 escaped (voice b6) | other → hint "ดูสีบนป้ายแล้วเรียงตามนั้นค่ะ" (voice b7); 2nd miss → the keypad fills, Next ▸ |
| done | "Ready!" — ▸ Play and ✕ both go back to the lobby (▸ Start there = a real room at the lobby's level) | — | — |

## Try it voices (b1–b7)

| File | The teacher says |
|---|---|
| b1 | ลองเล่นเองบ้างนะคะ ไม่จับเวลาค่ะ เริ่มจากถามพิปก่อนนะคะ |
| b2 | เยี่ยมเลยค่ะ ทีนี้เอาตาชั่งสองอันมารวมกัน แล้วหมุนตัวเลขนะคะ |
| b3 | ลองขอให้พิปอ่านตาชั่งของพิปดูค่ะ |
| b4 | ถูกต้องค่ะ ได้ตัวเลขกุญแจแล้ว ต่อไปคือประตูนะคะ |
| b5 | ยังไม่ใช่นะคะ ตาชั่งเท่ากันแปลว่าน้ำหนักเท่ากันค่ะ |
| b6 | หนีออกมาได้แล้วค่ะ พร้อมเล่นจริงแล้วนะคะ |
| b7 | ยังไม่ใช่นะคะ ดูสีบนป้ายแล้วเรียงตามนั้นค่ะ |

## Voices

`public/escape-voice/a1…a10.mp3` (steps) and `b1…b7.mp3` (Try it): Gemini TTS, Thai, voice Kore, about −16 LUFS, 24 kHz mono 64 kbps,
made with the 🎙️ teacher-voice skill (several takes; the owner listens before the merge). The tour's `t1…t5` stay.

## Scripts that drive it

- `scripts/escape-tutorial-qa.cjs` (new) — first open paused (no voice for 3 s) with ▶ Start tutorial · 📄 Rules · ✕; steps 1–10 with a1…a10 in order and each
  highlight on the right element of the real room; the clock frozen; the demo inert (no `game_plays`, `escStats`, `escLast`); Try it right / wrong / hint / auto-fill for the 3 stages;
  320 / 390 px and iPad, nothing covering anything (Pip's chips stay ≤ 2 rows at 320 px: slightly smaller chips under the tutorial only);
  every demo lock has one answer (`EscapeGen.solve`); never over 🌐 Friends or a `?esc=` link.
- `scripts/escape-qa.cjs` and other suites that open 🔦 set `escAnimSeen`; `ipad-layout-qa` SEEN gets `escAnimSeen`.

## What usually lies

- **The demo leaking into a real room**: no lock, token or penalty from the demo may stay after ✕ / ▸ Play; the first real lock still follows rule 2 (`escLast` untouched).
- **Pip in the demo** must answer from the same answer engine as the game (never a hard-coded bubble that could say something Pip's share does not).
- **Friends rooms**: the tutorial opens only from the solo lobby / ❓; it never pauses or covers a live friends room (the room clock is the server's).
  It stays away when EscOnline is open, the URL has `?esc=<code>`, or 🌐 Friends is picked in the lobby; picking 🌐 Friends ends it quietly.
- **Chip names** in the steps must match the real chips at 🥄 (step 4 / stage 1 use `Read me your shelves` as on today's screen).
