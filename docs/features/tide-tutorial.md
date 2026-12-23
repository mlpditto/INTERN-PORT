# ⛵ Tide Vault · step tutorial (V101.533)

**Status: approved by the owner 2026-12-08** ("อนุมัติตามร่าง (แนะนำ)"): Try it reuses the demo dive; stage 2 counts ⚓ as wrong.

Owner 2026-12-08: "ทยอยทำ step by step ทีละเกม" — ⛵ is the 2nd of the 7 games still on a one-page ❓ tour (after ◈ Mosaic, V101.494).
Built on the shared engine ([game-tutor](game-tutor.md)), like ◈ Mosaic Auction ([mosaic-tutorial](mosaic-tutorial.md)) and 🎲 House Rule.

- `public/tide-anim.js` (`window.TVAnim`, prefix `tida`) on `public/game-tutor.js`; `tide.js` paints the REAL screens from a demo state through `TV._demo` — the same header, ⏱ bar, 🌊 Tide bar, Tide Bag, chambers, seats, 🤿 ⚓ 🫧 buttons, reveal and Dive log a player sees.
- Opens on the first open of ⛵ (`tvAnimSeen` not set) **paused on step 1** with ▶ Start tutorial (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **❓** replays it. **📄 Rules** = today's one-page rules page (6 lines, unchanged).
- Each step puts a glowing outline (`tida-hl`) on the part of the screen it explains.
- Voice: a male teacher (OpenAI GPT voice **cedar**) in Thai, polite and friendly, ending นะครับ / ครับ (owner 12 Dec 2026: "Cedar1 ใช้ได้", "เอา Cedar ก่อน"); the whole set t1–t6, a1–a9, b1–b7 is cedar, never mixed with another voice. Only the voice ends in ครับ; the words on screen are unchanged. Captions on screen in English (Thai + Korean on hover). 4 seats (the lobby default): You + 🤖 Fox · Owl · Cat. Music ducks under a voice.
- The demo is one fixed dive (Dive 1 of 4) from the real rules (`TideRules.create`, seed 1004 — the bag draws +1, +2, +3, +4, +3), so every number on screen is what the engine gives. The buttons start nothing (no game, no log, no 🏆, no game_plays row); the ⏱ clock stands still.

## A · the demo: what each place on the screen is (the teacher plays)

The demo dive (checked with `public/tide-rules.js` in node): Chamber 1 gives everyone +1 🦪 (2 to the floor), surge +1 → 🌊 1.
Depth 2 all 🤿 → +2 → 🌊 3, +2 each · Depth 3 Fox ⚓ alone (3 + floor 2 + 🐚 3 = **+8**), the rest 🤿 → +3 → 🌊 6, +3 each, 1 to the floor ·
Depth 4 You 🫧 → +4 halved to **+2** → 🌊 8, You 🎒 12, Owl / Cat 🎒 10 · Depth 5 You ⚓ alone (12 + floor 1 + 🐚 3 = **+16**), Owl and Cat 🤿 → +3 → 🌊 **11 FLOODED!** Owl −10 · Cat −10.
Dive 1: You +16 · Fox +8 · Owl 💥0 · Cat 💥0.

| Step | On screen (highlighted) · what moves | The teacher says (voice) |
|---|---|---|
| 1 | **the header + ⏱**: "Dive 1 of 4 · Depth 2 · Choose", the time bar | เกมนี้ดำน้ำสี่รอบนะครับ แต่ละรอบมีถ้ำหกห้อง ทุกขั้นเลือกแบบลับภายในสิบห้าวินาที แถบด้านบนบอกเวลาที่เหลือครับ |
| 2 | **the chambers** D1–D6 · 6 8 10 12 16 20; the start line "Chamber 1: +1 🦪 each · 2 to the floor"; **Floor 🦪 2** | ไข่มุกของแต่ละห้องเห็นตั้งแต่ต้นครับ ห้องแรกทุกคนเข้าพร้อมกัน แบ่งไข่มุกเท่ากัน เศษที่แบ่งไม่ลงตัวจะตกอยู่บนพื้นถ้ำนะครับ |
| 3 | **the 🌊 Tide bar** (1/10) and **the Tide Bag**: 8 tokens, the drawn +1 crossed | นี่คือระดับน้ำครับ ทุกขั้นจะจับเหรียญหนึ่งเหรียญจากถุงที่ทุกคนเห็น บวกหนึ่งถึงบวกสี่ ส่วนน้ำวนจะซ้ำค่าก่อนหน้า ถ้าน้ำถึงสิบ ถ้ำท่วมนะครับ |
| 4 | **the seats**: 🏦 banked · 🎒 pouch · 🫧; ⏳ → ✅ one by one | แถวนี้คือผู้เล่นทั้งสี่คนครับ ไข่มุกในถุงยังไม่ปลอดภัย ต้องเก็บเข้าคลังก่อน ใครเลือกแล้วจะขึ้นเครื่องหมายถูก แต่ไม่มีใครเห็นว่าเลือกอะไรนะครับ |
| 5 | **the 3 buttons**: the teacher taps 🤿 Push → "You chose 🤿 Push · waiting…"; the reveal "Surge +2 · 🌊 3/10 · Chamber 2: +2 🦪 each" | ดำต่อ คือเข้าห้องถัดไปเพื่อแบ่งไข่มุกครับ น้ำยังต่ำ ดำต่อได้อย่างปลอดภัยนะครับ |
| 6 | **the reveal** of Depth 3: "⚓ Fox anchored · Fox +8 · floor 2 each · 🐚 lone bonus +3" | ทอดสมอ คือออกจากถ้ำก่อนน้ำขึ้นครับ ไข่มุกในถุงเข้าคลังทันที ได้แบ่งไข่มุกบนพื้น และถ้าออกคนเดียว ได้โบนัสเปลือกหอยบวกสามนะครับ |
| 7 | the teacher taps **🫧 Vent**; the reveal "🫧 You vented · Surge +4 → halved +2 · 🌊 8/10"; my 🫧 gone from my seat | ระบายฟองใช้ได้ครั้งเดียวต่อเกมครับ อยู่ต่อได้ รับไข่มุกเพิ่มสองเม็ด และน้ำขั้นนี้ขึ้นแค่ครึ่งเดียว สำหรับทุกคนในถ้ำนะครับ |
| 8 | the teacher taps **⚓ Anchor** at 🌊 8; the reveal "You +16 · 🐚" → "Surge +3 · 🌊 11/10 · 🌊 FLOODED! Owl −10 · Cat −10"; Dive 1 result | น้ำแปดแล้ว เหรียญที่เหลือส่วนใหญ่ทำให้ถึงสิบ ครูจึงทอดสมอครับ คนที่ยังอยู่ในถ้ำตอนน้ำท่วม เสียไข่มุกในถุงทั้งหมด แต่ไข่มุกในคลังไม่หายนะครับ |
| 9 | **Dive log** tab (D1 +16 · +8 · 💥 · 💥), then the end picture: You 🏆 38 · Fox 38 (💥 1) · Owl 22 · Cat 15 | จบสี่รอบ ใครมีไข่มุกในคลังมากที่สุดชนะครับ ถ้าเท่ากัน คนที่โดนน้ำท่วมน้อยกว่าชนะ ถ้ายังเท่ากันอีก ได้อันดับร่วมกันนะครับ |

The end picture (step 9): dives 2–4 played by the engine with fixed bot moves (Medium bots, `TideRules.rng(12)`, never the game's own random): You +16 · +7 · +9 · +6 = **38**, 💥 0; Fox +8 · 💥 · +9 · +21 = **38**, 💥 1 → **You win on fewer floods** (rule 13 shown on a real tie); Owl 22 · Cat 15.

The last step: ▸ Play and ▸ Try it. ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕ as in every tutorial.

## B · ▸ Try it (you play; no score, nothing saved, no game_plays row)

The same demo dive (same bag draws); now **you** choose at the 3 key steps; no clock runs. Between stages the game plays Depth 3 for you (🤿, Fox ⚓ alone) so the numbers stay those of part A. The ▸ Next tap moves on after each reveal.

| Stage | Screen · what you do | Right | Wrong |
|---|---|---|---|
| 1 | Depth 2 · 🌊 1 · bag left +1 +2 +3 +3 +4 🌀 — "น้ำยังต่ำ เลือกให้ได้ไข่มุกเพิ่ม" | 🤿 Push (the biggest token, +4, makes only 🌊 5) → voice b2 | ⚓ or 🫧 → hint b3 "ตอนนี้ยังไม่มีเหรียญไหนทำให้น้ำถึงสิบ"; 2nd miss → 🤿 is tapped for you, Next ▸ |
| 2 | Depth 4 · 🌊 6 · bag left +1 +2 +3 +4 🌀 (🌀 = +3) — "อยู่ต่อให้ปลอดภัยแน่นอน" | 🫧 Vent (halved, the most is +2 → 🌊 8, never 10) → voice b4 | 🤿 → hint b5 "ถ้าจับได้บวกสี่ น้ำถึงสิบพอดี"; ⚓ → the same hint (it leaves the cave; the task is to stay); 2nd miss → 🫧 tapped for you, Next ▸ |
| 3 | Depth 5 · 🌊 8 · 🎒 12 · 🫧 used (greyed) · bag left +1 +2 +3 🌀 (🌀 = +4) — "รักษาไข่มุกในถุงไว้" | ⚓ Anchor (3 of the 4 tokens flood) → +16 into 🏦, then Owl / Cat flood → voice b6 "Ready!" | 🤿 → hint b7 "สามในสี่เหรียญทำให้น้ำถึงสิบ"; 2nd miss → ⚓ glows, Next ▸ |
| done | "Ready!" — ▸ Play starts a real game, ✕ back to the lobby | — | — |

## Try it voices (b1–b7)

| File | The teacher says |
|---|---|
| b1 | ลองเล่นเองบ้างนะครับ ไม่นับคะแนนครับ ตอนนี้น้ำยังต่ำ เลือกทางที่ได้ไข่มุกเพิ่มได้เลยครับ |
| b2 | เยี่ยมเลยครับ ต่อไปน้ำหกแล้ว ลองเลือกทางที่อยู่ต่อได้แบบปลอดภัยแน่นอนนะครับ |
| b3 | ยังไม่ต้องรีบนะครับ ตอนนี้ยังไม่มีเหรียญไหนทำให้น้ำถึงสิบ ดำต่อได้เลยครับ |
| b4 | ถูกต้องครับ ทีนี้น้ำแปดแล้ว ระบายฟองก็ใช้ไปแล้ว ลองรักษาไข่มุกในถุงไว้นะครับ |
| b5 | ยังไม่ใช่นะครับ ถ้าจับได้บวกสี่ น้ำจะถึงสิบพอดี ลองใช้ระบายฟองดูครับ |
| b6 | ถูกต้องครับ ทอดสมอทันเวลา ไข่มุกเข้าคลังหมด พร้อมเล่นจริงแล้วนะครับ |
| b7 | ยังไม่ใช่นะครับ เหรียญที่เหลือสามในสี่ ทำให้น้ำถึงสิบ ลองทอดสมอดูครับ |

## Voices

`public/tide-voice/a1…a9.mp3` (steps), `b1…b7.mp3` (Try it) and the one-page tour's `t1…t6.mp3`: OpenAI `gpt-audio-mini` (via OpenRouter), voice **cedar**, Thai, a male teacher (ครับ). 3–5 takes a line; the take kept is the one a second model transcribes back word for word, median pitch 123–141 Hz (set 132 Hz), silence trimmed, −16.5 LUFS ±0.3, 24 kHz mono 64 kbps. Cost of the whole set about $0.05. The voice says ครับ / นะครับ and "ห้องหนึ่ง" for "ห้อง 1"; the on-screen text is not changed.

## Scripts that drive it

- `scripts/tide-tutorial-qa.cjs` (new) — first open paused (no voice for 3 s) with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1; steps 1–9 with a1…a9 in order and each highlight on the right element of the real screen (header + ⏱, chambers + floor, 🌊 bar + bag, seats, 🤿, Fox ⚓ + 🐚, 🫧 halved surge, ⚓ + FLOODED!, Dive log + the end); every number above (from the real engine); music ducked; ⏸ ▶ ⏭ ↺; the demo inert (no game_plays); Try it right / wrong / hint / reveal for the 3 stages; 320 / 390 px and iPad, nothing covering anything.
- `scripts/tide-qa.cjs` and the other suites that open ⛵ set `tvAnimSeen`; `ipad-layout-qa` SEEN gets `tvAnimSeen`.

## What usually lies

- **The Coach bar on a small phone**: since the Thai subtitle (V101.521) the bar is taller; on a 320 px phone a Try it reveal scrolls just enough that the lit result and its Next ▸ stay above the bar (`tide-tutorial-qa` checks 320 / 390 / iPad).
- **The picks leaking**: the seats show ⏳ / ✅ only while choosing — in the demo too, the bots' 🤿 / ⚓ shows only in the reveal (the game's rule 11).
- **The bag**: the demo must draw from the real engine (seed 1004), never paint a token the bag could not give; 🌀 in a try stage counts as the previous raw surge (stage 2: +3, stage 3: +4), as rule 9 says.
- **Vent halves once**: stage 2's "safe for sure" holds only because +4 halved is +2 (🌊 8); the hint must not say Vent stops the tide.
- **The demo dive in the real game**: no pouch, 🫧 use, floor pearl or dive result from the demo may stay in `g` after ✕ / ▸ Play; my real 🫧 is 1 at the start of a game.
- **The clock** must not run (or Anchor a demo seat by time-out, rule 8) while the tutorial is open.

## Open for the owner

1. **Try it on the same dive as the demo** (A, recommended: the numbers are already known, the lesson is "now you choose") — or **B** a different dive (another seed), harder but new.
2. **Stage 2's ⚓ counts as wrong** because the task says "stay in safely" (A, recommended) — or **B** accept ⚓ too and only refuse 🤿.
