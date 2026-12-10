# ⛵ Tide Vault · step tutorial — DRAFT script (no code)

**Status: DRAFT, waiting for the owner's ✓ (2026-12-10).** No code, no voice files, no version number yet.
Written by MC-GM (OB-MAC) from the approved rules in [`tide-vault.md`](tide-vault.md) and the owner-approved template
[`mosaic-tutorial.md`](mosaic-tutorial.md) (V101.494). Built on the shared engine ([game-tutor](game-tutor.md)), like
🎲 House Rule, 📈 Signal Market, ◈ Mosaic Auction and ♟ Blind Grid.

- Screens are the real ones: `tide.js` paints the actual header, seat strip, 6 chamber pools, 🌊 Tide bar, public Tide Bag,
  and the 🤿 / ⚓ / 🫧 row from a demo state through `Tide._demo` (the same pattern as `MOS._demo` / `BGR._demo`).
- Opens on the first open of ⛵ (`tideAnimSeen` not set) **paused on step 1** with `▶ Start tutorial` (owner rule V101.460:
  it never plays by itself; the first voice plays inside that tap). **❓** replays it. **📄 Rules** keeps today's one-page rules.
- Each step puts a glowing outline (`tida-hl`) on the part of the real screen it explains.
- Voice: the teacher (Kore), Thai, polite and friendly, ending **นะคะ / ค่ะ** on every line (numbers written in Thai words);
  captions on screen in English (Thai + Korean on hover). BGM ducks under a voice.
- The demo is **Dive 1 of 4** with 4 seats, one fixed sequence, so every number below is the number on the screen.
  In the demo the buttons start nothing (no game, no 🏆 Top 5 write, no `game_plays` row).

## A · the demo: what each place on the screen is (the teacher plays)

Demo state (4 seats: 🔵 You · 🟠 Fox · 🟢 Owl · 🟣 Cat), all numbers follow the rules in `tide-vault.md`:

| Point | State on screen |
|---|---|
| Dive start | Chamber 1 auto-entered: 6 🦪 split 4 ways → `🎒 1` each, `2` left on the floor; first token `+2` → `🌊 2` |
| Depth 2 | You 🤿 Push · Fox ⚓ Anchor · Owl 🤿 Push · Cat 🤿 Push |
| Depth 2 resolves | Fox alone: banks `🎒 1` + the 2 floor pearls + the `🐚 3` lone bonus → `🏦 6`; surge `+3` → `🌊 5`; chamber 2 (8 🦪) splits 3 ways (+2 each) → pouches `🎒 3` each, `2` left on the floor |
| Depth 3 | You 🫧 Vent · Owl ⚓ Anchor · Cat ⚓ Anchor |
| Depth 3 resolves | Owl and Cat bank `🎒 3` + `+1` floor each → `🏦 4` (two anchors, so no lone bonus); raw `+4` halved to `+2` by the Vent → `🌊 7`; You `+2` then chamber 3 (10 🦪) alone (+10) → pouch `🎒 15` |
| Depth 4 | You ⚓ Anchor alone → `🏦 15` + `🐚 3` = `18`, no active seat left → the dive ends with no surge |
| Dive result | You `18` · Fox `6` · Owl `4` · Cat `4` |

| Step | On screen (highlighted) · what moves | Caption on screen (EN) | The teacher says (voice) |
|---|---|---|---|
| 1 (`a1`) | **header + dive line**: `Dive 1 of 4 · Depth 2` and the `🌊 2/10` bar (Chamber 1 is already entered and the first token drawn; the engine's `title()` shows `step = depth + 1` in the choose phase) | `4 dives · each dive is up to 6 chambers · everyone starts in Chamber 1` | เกมนี้มีสี่ไดฟ์นะคะ แต่ละไดฟ์ดำลงถ้ำทะเลได้ถึงหกห้อง ทุกคนเริ่มที่ห้องแรกพร้อมกันค่ะ |
| 2 (`a2`) | **the `🌊 Tide` bar**: `0 → 2` as the first token is drawn; the bar is the flood meter | `🌊 Tide is public: 0 to 10 · at 10 the cave floods` | แถบนี้คือระดับน้ำขึ้น หรือไทด์ค่ะ เริ่มที่ศูนย์ และถ้าถึงสิบ ถ้ำจะท่วมนะคะ |
| 3 (`a3`) | **the seat strip**: `🔵 You · 🟠 Fox · 🟢 Owl · 🟣 Cat`, each with `🏦 0`, `🎒 1`, `🫧 1`, `⏳` | `🏦 banked · 🎒 pouch (lost if flooded) · 🫧 one Vent per game · ⏳ = still choosing` | ในแถวนี้เห็นสามอย่างของทุกคนค่ะ ไข่มุกที่ฝากแล้ว ไข่มุกในกระเป๋า และบับเบิ้ลที่เหลือคนละหนึ่งครั้งต่อเกมค่ะ |
| 4 (`a4`) | **the 6 chamber pools** (`6 8 10 12 16 20`) then **Chamber 1 auto-entry**: the 6 🦪 split, `🎒 1` each, `2` on the floor | `All 6 chambers are public · Chamber 1 is free for everyone · leftover pearls stay on the floor` | ห้องทั้งหกมีไข่มุกเท่าไร เห็นล่วงหน้าหมดเลยค่ะ เริ่มไดฟ์ทุกคนเข้าห้องแรกฟรี แบ่งกันแล้วเศษที่หารไม่ลงตัวจะตกอยู่ที่พื้นถ้ำค่ะ |
| 5 (`a5`) | **the Tide Bag**: 8 tokens `+1 +1 +2 +2 +3 +3 +4 🌀`; one turns `spent`, `🌀 Undertow` = repeat the last raw value | `The bag is public and finite: +1 to +4 and 🌀 repeat · every spent token stays visible` | ถุงน้ำขึ้นมีแปดโทเคน และทุกคนเห็นเหมือนกันค่ะ สุ่มทีละอันทุกขั้น ส่วน🌀คือน้ำย้อนกลับมาเท่าค่าเดิมของขั้นก่อนนะคะ |
| 6 (`a6`) | **the choice row**: `🤿 Push │ ⚓ Anchor │ 🫧 Vent` (Vent greyed for seats that used it), `⏱ 0:15` ticking; the strip shows `✅ ⏳ ⏳ ⏳` (Fox locked in first) | `Everyone chooses at the same time in 15 s · nobody sees the others' picks · out of time = ⚓ Anchor` | จากนั้นทุกคนเลือกพร้อมกันภายในสิบห้าวินาทีค่ะ ผลักดำต่อ กอดสมอ หรือเปิดวาล์ว และจะยังไม่เห็นว่าใครเลือกอะไรจนครบทุกคน ถ้าหมดเวลาจะกอดสมอให้อัตโนมัติค่ะ |
| 7 (`a7`) | **Anchor resolves first**: Fox flips to `🏦 6` (`🎒 1` + `2` floor + `🐚 3`), pouch → `0`; the `🐚 +3` badge glows | `⚓ Anchor banks your pouch and splits the floor pearls before the surge · alone = 🐚 +3` | กอดสมอตัดสินก่อนน้ำขึ้นค่ะ ไข่มุกในกระเป๋าเข้าธนาคารทันที และได้แบ่งไข่มุกที่พื้นด้วย ถ้ากอดคนเดียวจะได้โบนัสสามเม็ดค่ะ |
| 8 (`a8`) | **the Vent**: You tap `🫧 Vent` (`🫧 1 → 0`), the drawn `+4` shows as `+2`, the bar moves `5 → 7`; then `+2 🦪` and chamber 3 (10 🦪) into `🎒` → `15` | `🫧 Vent: +2 pearls now and this step's surge is halved for everyone still inside (once per game)` | เปิดวาล์วได้คนละครั้งต่อเกมค่ะ ได้ไข่มุกเพิ่มสองเม็ด และลดน้ำขึ้นของขั้นนั้นลงครึ่งหนึ่งให้ทุกคนที่ยังอยู่ในถ้ำค่ะ |
| 9 (`a9`) | **the flood rule** — a separate *what-if* frame painted for this step only (the fixed demo never floods; it ends at `🌊 7`): the bar fills to `10`, the cave flashes `🌊 FLOODED!`, three pouches drop to `0` while `🏦` stays | `At 🌊 10 the cave floods · everyone still inside loses their 🎒 pouch · 🏦 is safe` | ถ้าน้ำขึ้นถึงสิบ ถ้ำจะท่วมค่ะ ทุกคนที่ยังอยู่จะเสียไข่มุกในกระเป๋าทั้งหมด แต่ที่ฝากเข้าธนาคารแล้วปลอดภัยค่ะ ถ้าถึงห้องที่หกแล้วน้ำยังไม่ถึงสิบ ทุกคนที่เหลือจะฝากไข่มุกอัตโนมัติค่ะ |
| 10 (`a10`) | **the end screen**: 4 dives listed `+18 · …`, places by `🏦`, `🏆 Top 5` line | `4 dives, most 🏦 banked wins · tie → fewer flooded dives · still tied → 🤝 shared place` | ครบสี่ไดฟ์ ใครฝากไข่มุกได้มากที่สุดชนะค่ะ ถ้าเท่ากันดูว่าใครถูกน้ำท่วมน้อยกว่า ถ้ายังเท่ากันอีกก็เสมอกันนะคะ |

The last step: `▸ Play` and `▸ Try it`. `⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕` as in every tutorial.

## B · ▸ Try it (you play; no score, nothing saved, no game_plays row)

Three short scenarios, each on its own **3-seat** board (the engine's minimum: 🔵 You + 2 bots); no clock runs.
Each board is painted from a real state, so every number below is one the rules allow.

| Stage | What you do | Right | Wrong |
|---|---|---|---|
| 1 | "มีไข่มุกในกระเป๋าสี่เม็ด ลองกดกอดสมอ" — tap `⚓ Anchor` (a bot Anchors on the same step, so there is **no** `🐚 +3`) | pouch `4` banks, `🏦 4` (voice `b2`) | `🤿 Push` or `🫧 Vent` → hint "ต้องกดกอดสมอก่อน ไข่มุกในกระเป๋าจะได้ไม่หาย" (voice `b3`); the 2nd miss → the game taps `⚓ Anchor` for you, `Next ▸` |
| 2 | "น้ำขึ้นเจ็ด โทเคนถัดไป +4 จะดันถึงสิบเอ็ด ลองเปิดวาล์ว" — tap `🫧 Vent` | surge `+4` halved to `+2` → `🌊 9`, still inside (voice `b4`) | `🤿 Push` or `⚓ Anchor` → hint "ขั้นนี้ต้องเปิดวาล์วเพื่อลดน้ำขึ้นก่อน" (voice `b5`), the step is replayed; the 2nd miss → the game vents for you, `Next ▸` |
| 3 | "ถึงห้องที่หกแล้ว น้ำขึ้นห้า — ลองผลักดำต่อ" — tap `🤿 Push` | token `+4` → `🌊 9` (< 10, no flood), chamber 6 (20 🦪) splits, then everything banks automatically (voice `b6`) | `⚓ Anchor` → hint "ลองผลักดำต่อรับไข่มุกห้องสุดท้าย" (voice `b7`); the 2nd miss → Push for you, `Next ▸` |
| done | "Ready!" — `▸ Play` starts a real game, `✕` back to the lobby | — | — |

## Voices (draft — record only after the owner's ✓)

### Steps (a1–a10)

| File | The teacher says |
|---|---|
| `a1` | เกมนี้มีสี่ไดฟ์นะคะ แต่ละไดฟ์ดำลงถ้ำทะเลได้ถึงหกห้อง ทุกคนเริ่มที่ห้องแรกพร้อมกันค่ะ |
| `a2` | แถบนี้คือระดับน้ำขึ้น หรือไทด์ค่ะ เริ่มที่ศูนย์ และถ้าถึงสิบ ถ้ำจะท่วมนะคะ |
| `a3` | ในแถวนี้เห็นสามอย่างของทุกคนค่ะ ไข่มุกที่ฝากแล้ว ไข่มุกในกระเป๋า และบับเบิ้ลที่เหลือคนละหนึ่งครั้งต่อเกมค่ะ |
| `a4` | ห้องทั้งหกมีไข่มุกเท่าไร เห็นล่วงหน้าหมดเลยค่ะ เริ่มไดฟ์ทุกคนเข้าห้องแรกฟรี แบ่งกันแล้วเศษที่หารไม่ลงตัวจะตกอยู่ที่พื้นถ้ำค่ะ |
| `a5` | ถุงน้ำขึ้นมีแปดโทเคน และทุกคนเห็นเหมือนกันค่ะ สุ่มทีละอันทุกขั้น ส่วน🌀คือน้ำย้อนกลับมาเท่าค่าเดิมของขั้นก่อนนะคะ |
| `a6` | จากนั้นทุกคนเลือกพร้อมกันภายในสิบห้าวินาทีค่ะ ผลักดำต่อ กอดสมอ หรือเปิดวาล์ว และจะยังไม่เห็นว่าใครเลือกอะไรจนครบทุกคน ถ้าหมดเวลาจะกอดสมอให้อัตโนมัติค่ะ |
| `a7` | กอดสมอตัดสินก่อนน้ำขึ้นค่ะ ไข่มุกในกระเป๋าเข้าธนาคารทันที และได้แบ่งไข่มุกที่พื้นด้วย ถ้ากอดคนเดียวจะได้โบนัสสามเม็ดค่ะ |
| `a8` | เปิดวาล์วได้คนละครั้งต่อเกมค่ะ ได้ไข่มุกเพิ่มสองเม็ด และลดน้ำขึ้นของขั้นนั้นลงครึ่งหนึ่งให้ทุกคนที่ยังอยู่ในถ้ำค่ะ |
| `a9` | ถ้าน้ำขึ้นถึงสิบ ถ้ำจะท่วมค่ะ ทุกคนที่ยังอยู่จะเสียไข่มุกในกระเป๋าทั้งหมด แต่ที่ฝากเข้าธนาคารแล้วปลอดภัยค่ะ ถ้าถึงห้องที่หกแล้วน้ำยังไม่ถึงสิบ ทุกคนที่เหลือจะฝากไข่มุกอัตโนมัติค่ะ |
| `a10` | ครบสี่ไดฟ์ ใครฝากไข่มุกได้มากที่สุดชนะค่ะ ถ้าเท่ากันดูว่าใครถูกน้ำท่วมน้อยกว่า ถ้ายังเท่ากันอีกก็เสมอกันนะคะ |

### Try it (b1–b7)

| File | The teacher says |
|---|---|
| `b1` | ลองเล่นเองบ้างนะคะ ไม่นับคะแนนค่ะ ตอนนี้มีไข่มุกในกระเป๋าสี่เม็ด ลองกดกอดสมอเพื่อฝากเข้าธนาคารเลยค่ะ |
| `b2` | เยี่ยมเลยค่ะ ไข่มุกเข้าธนาคารแล้ว ต่อไปน้ำขึ้นเจ็ด และโทเคนถัดไปอาจดันถึงสิบเอ็ด ลองเปิดวาล์วดูค่ะ |
| `b3` | ยังไม่ใช่ค่ะ ต้องกดกอดสมอก่อน ไข่มุกในกระเป๋าจะได้ไม่หายค่ะ |
| `b4` | ถูกต้องค่ะ วาล์วลดน้ำขึ้นลงครึ่งหนึ่ง เหลือเก้าปลอดภัย ยังอยู่ในถ้ำต่อได้ค่ะ |
| `b5` | ขั้นนี้ต้องเปิดวาล์วก่อนค่ะ ถ้าน้ำขึ้นถึงสิบจะท่วมและเสียไข่มุกในกระเป๋าทั้งหมดนะคะ |
| `b6` | เยี่ยมมากค่ะ ถึงห้องที่หกแล้วน้ำยังไม่ถึงสิบ ไข่มุกทั้งหมดเข้าธนาคารอัตโนมัติ พร้อมเล่นจริงแล้วนะคะ |
| `b7` | ยังไม่ใช่ค่ะ ขั้นนี้ต้องผลักดำต่อเพื่อรับไข่มุกห้องสุดท้ายค่ะ |

## When the owner says ✓ (what the PR will contain)

- `public/tide-anim.js` (`window.TIDAAnim`) on `public/game-tutor.js`, `tide.js` paints the real screens from `Tide._demo`,
  `scripts/tide-tutorial-qa.cjs` — the same shape as `grid-anim.js` / `mosaic-anim.js`.
- `public/tide-voice/a1…a10.mp3`, `b1…b7.mp3` — Gemini `gemini-2.5-flash-tts`, Kore, ~−16 LUFS, 24 kHz mono 64 kbps,
  several takes per line, median F0 within ~15 Hz of the existing tide files; the owner listens before the merge.
- The tutorial opens by itself on the first open of ⛵ only; `❓` replays it; `📄 Rules` keeps the 6-line page.
- No change to the rules, the bots, the Top 5, or `game_plays`.

## Open for the owner (choosing these is the ✓)

1. **Wording** — is the script above OK, or should any line be simpler?
2. **Demo length** — 10 steps (A) or merge 2 + 3 (tide bar + seat strip) into one and use 9?
3. **Voices** — record `a1–a10` and `b1–b7` now, and add `t1–t6` for the 📄 Rules page in the same batch (like Mosaic)?
4. **Version** — the number stays with HP-CC-INT-GAME; this doc takes none.
