# 🪞 Memory Fracture · step tutorial (V101.504)

**Status: approved by the owner 2026-12-08** (recommended options). Code `public/spot-anim.js`, checked by `scripts/spot-tutorial-qa.cjs`.

Owner plan "ทุกเกมมีสอนเล่นแบบ step by step" (2026-12-04) + "ร่างบทให้ครบทุกเกม" (2026-12-08) after ◈ Mosaic Auction was approved.
Built on the shared engine ([game-tutor](game-tutor.md)), like ◈ Mosaic Auction, 🎲 House Rule and 📈 Signal Market.

- `public/spot-anim.js` (`window.SPAnim`) on `public/game-tutor.js`; `public/spot.js` paints the REAL screens from a demo state through `SP._demo` — the same header (`#sp-gem`), steps rail (`#sp-rail`, `#sp-left`), SVG shelf (`.sp-shelf`, `.sp-cell`), blurred bet screen (`.sp-gone`, `.sp-bets`), find taps (`#sp-find`, `#sp-taps`, `#sp-done`), reveal (`#sp-list`, `#sp-sum`), end summary (`#sp-final`, `#sp-rounds`), and lobby selectors (`#sp-cat`, `#sp-lv1..3`) a player sees.
- Opens on the first open of 🪞 (`spotAnimSeen` not set) **paused on step 1** with `▶ Start tutorial` (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **❓** (`#sp-help`) replays it. **📄 Rules** = today's one-page `#sp-tour` (5 lines, `spot-voice/t1…t5.mp3`, unchanged).
- Each step puts a glowing outline (`spa-hl`) on the part of the screen it explains.
- **Follows live code (`public/spot-scene.js` V101.423 & V101.482 fact-checked drug data):** teaches real shelf changes (`🎨` colour, `🔀` swap, `📦` count, `✍️` SIG directions, plus `💊` strength and `🔤` LASA on 🥄🥄/🥄🥄🥄) and `⚠️` dangerous changes (+2 points). Does **not** mention removed `➖` gone / `➕` added.
- **No hidden info leaked:** during 👀 Look, only the original shelf (`sc.orig`) is shown (never which slots will change); during 🎲 Bet, the shelf stays blurred (`🫥`, `.sp-gone`); during 🔍 Find, only the player's own amber tap rings appear (no reveal marks before 📊).
- Voice: the teacher (Kore) in Thai, polite and friendly, ending นะคะ / ค่ะ (all spoken numbers written as Thai words); captions on screen in English (Thai + Korean on hover). Single-player practice demo (no bots). Background music (`assets/sounds/spot-bgm.mp3`) ducks under a voice (`duck(on)`).
- The demo uses one fixed, real **💊 Shelf** round — **Level 1 (🥄, 3×4, 10 items, 4 changes), `SpotScene.make(1, 143)`** (verified in Node against `public/spot-scene.js`) — so it renders instantly with zero network image loading and demonstrates all 4 Level-1 change types plus a `⚠️` dangerous change in one round. In the demo no clock ticks and buttons start nothing (no real game, no `GameLog.see('spot', ...)`, no `game_plays` row).

## A · the demo: what each place on the screen is (the teacher plays)

**Verified demo round (`SpotScene.make(1, 143)`, Round 1 of 3, starting `💎 3`):**
- **4 real changes on the 3×4 shelf (all V101.482 fact-checked drugs):**
  1. Slot 6 (`🎨`): `predniSONE: orange box → green`
  2. Slots 7 & 0 (`🔀`): `metroNIDAZOLE ⇄ rOPINIRole` (tapping either slot finds it)
  3. Slot 8 (`✍️` + `⚠️` danger = **2 pts**): `glipiZIDE: 1×1 ac → 1×1 pc · ⚠️ a sulfonylurea off "before meals": low sugar`
  4. Slot 2 (`📦`): `Amoxicillin ×1 → ×2`
- **Teacher's play:** bets `×1.5` (`💎1`), taps slots `[6, 8, 2, 1]` (`1` = untouched `Atenolol` → 1 wrong tap; misses swap `7 ⇄ 0`).
- **Verified `SpotScene.score(sc, [6, 8, 2, 1], 1.5)`:** `found: 3` (`⚠️ +1`), `wrong: 1`, `raw = (1 + 2 + 1) − 1 = 3`, `pts = 3 × 1.5 = 4.5`, `gem = −1` (`💎 3 → 💎 2`). Exact `#sp-sum` line: `✅ 3 (⚠️ +1) ❌ 1 → 3 × 1.5 = 4.5 · 💎 −1`.

| Step | On screen (highlighted) · what moves | On-screen caption (EN · TH · KO hover) | The teacher says (voice `a1`–`a9`) |
|---|---|---|---|
| 1 | **header (`🪞 Round 1/3`, `#sp-gem` `💎 3`) + steps rail (`#sp-rail`: `👀 60 → 🎲 → 🔍 → 📊`)** over `sc.orig` | **EN:** 3 rounds · 4 steps each: 👀 Look (60 s) → 🎲 Bet (10 s) → 🔍 Find (90 s) → 📊 Reveal · start with 💎 3<br>**TH:** เล่น 3 รอบ · รอบละ 4 ขั้น: 👀 จำ (60 วิ) → 🎲 เดิมพัน (10 วิ) → 🔍 จับผิด (90 วิ) → 📊 เฉลย · เริ่มที่ 💎 3<br>**KO:** 3라운드 · 각 4단계: 👀 기억(60초) → 🎲 베팅(10초) → 🔍 찾기(90초) → 📊 결과 · 💎 3으로 시작 | เกมนี้เล่นกันสามรอบค่ะ แต่ละรอบมีสี่ขั้นตามแถบด้านบน คือจำภาพ เดิมพัน จับผิด และเฉลย ทุกคนเริ่มด้วยสามเพชรนะคะ |
| 2 | **👀 Look shelf (`.sp-pic` showing `sc.orig`) + `#sp-ready` (`▸ Ready`)**: shelf highlights, then `#sp-ready` glows | **EN:** 👀 60 s to remember the shelf: name, strength, colour, count (×1/×2) and directions (SIG) · tap ▸ Ready early<br>**TH:** 👀 60 วิ จำชั้นยาให้แม่น ทั้งชื่อยา ขนาด สี จำนวน และวิธีใช้ · จำได้แล้วกด ▸ Ready ได้เลย<br>**KO:** 👀 60초 동안 약 이름·용량·색·수량·용법을 기억해요 · 준비되면 ▸ Ready로 바로 이동 | ขั้นแรกมีเวลาหกสิบวินาทีให้จำชั้นยาให้แม่นค่ะ ดูชื่อยา ขนาดยา สี จำนวนชิ้น และวิธีใช้บนฉลาก ถ้าจำได้แล้วกดปุ่มพร้อมเพื่อไปต่อก่อนหมดเวลาได้เลยนะคะ |
| 3 | **🎲 Bet screen (`.sp-pic.sp-gone` blurred `🫥` + `.sp-bets`: `#sp-bet-1`, `#sp-bet-15`, `#sp-bet-2`)**: teacher taps `#sp-bet-15` (`×1.5 💎1`) | **EN:** 🎲 Shelf hides (10 s) — pick a multiplier: ×1 free · ×1.5 (💎1) · ×2 (💎2) · no tap = ×1<br>**TH:** 🎲 ชั้นยาหายไป (10 วิ) · เลือกตัวคูณ: ×1 ฟรี · ×1.5 (💎1) · ×2 (💎2) · ไม่กด = ×1<br>**KO:** 🎲 선반이 숨겨져요(10초) · 배수 선택: ×1 무료 · ×1.5(💎1) · ×2(💎2) · 미선택 = ×1 | ขั้นที่สองชั้นยาจะหายไป มีเวลาสิบวินาทีเลือกตัวคูณเดิมพันค่ะ คูณหนึ่งฟรี คูณหนึ่งจุดห้าใช้หนึ่งเพชร และคูณสองใช้สองเพชร ถ้าไม่กดระบบจะลงคูณหนึ่งให้นะคะ |
| 4 | **🔍 Find shelf (`#sp-find` showing `sc.changed`)**: teacher taps slots `6`, `8`, `2`, `1` → amber rings appear (`t: 'tap'`); slot `6` briefly toggles off and back on to show undo | **EN:** 🔍 90 s to tap slots that changed (tap a ring again to undo) · swaps count on either slot<br>**TH:** 🔍 90 วิ แตะช่องที่เปลี่ยน (แตะวงซ้ำเพื่อยกเลิก) · คู่สลับที่แตะช่องไหนก็นับว่าเจอ<br>**KO:** 🔍 90초 안에 바뀐 칸을 눌러요(다시 누르면 취소) · 자리 바꿈은 둘 중 하나만 눌러도 인정 | ขั้นที่สามชั้นยากลับมาพร้อมจุดที่เปลี่ยนไปค่ะ มีเวลาเก้าสิบวินาทีแตะช่องที่ต่างจากเดิม แตะวงซ้ำเพื่อยกเลิกได้ และถ้าสลับที่กัน แตะแค่ช่องใดช่องหนึ่งก็นับว่าเจอแล้วนะคะ |
| 5 | **taps bar (`#sp-taps`, 6 dots = 4 changes + 2 extra; 4 amber `.u`) + `#sp-done` (`✓ Done`)**: teacher taps `✓ Done` | **EN:** You get (changes + 2) taps — amber dots count them · tap ✓ Done when finished<br>**TH:** ได้สิทธิ์แตะเท่าจำนวนจุดเปลี่ยนบวกเพิ่มอีก 2 ครั้ง (จุดสีส้ม) · เสร็จแล้วกด ✓ Done<br>**KO:** 바뀐 개수 + 2번까지 누를 수 있어요(주황 점) · 끝나면 ✓ Done을 눌러요 | จุดสีส้มด้านล่างคือสิทธิ์แตะทั้งหมดค่ะ จะได้เท่าจำนวนจุดเปลี่ยนบวกเพิ่มอีกสองครั้ง เสร็จแล้วกดปุ่มเสร็จสิ้นเพื่อดูเฉลยได้เลยนะคะ |
| 6 | **📊 Reveal marks (`.sp-pic.sp-small`: green rings on `6, 8, 2`, purple dashed on `0, 7`, red `✗` on `1`) + `#sp-list`** (4 change lines) | **EN:** 📊 Green = found · dashed = missed · ✗ = wrong · every change is named below<br>**TH:** 📊 เขียว = เจอ · เส้นประ = พลาด · ✗ = ผิด · ด้านล่างบอกทุกจุดที่เปลี่ยน<br>**KO:** 📊 초록 = 정답 · 점선 = 놓침 · ✗ = 오답 · 아래 목록에 모든 변화가 표시돼요 | หน้าเฉลยจะขึ้นวงสีเขียวเมื่อเจอ เส้นประเมื่อพลาด และกากบาทสีแดงเมื่อแตะผิดค่ะ ด้านล่างจะบอกทุกจุดที่เปลี่ยน ทั้งสี จำนวน สลับที่ วิธีใช้ยา และในระดับสูงจะมีขนาดยากับชื่อยาคล้ายกันด้วยนะคะ |
| 7 | **⚠️ danger row in `#sp-list` (`glipiZIDE … ⚠️`) + `#sp-sum` (`✅ 3 (⚠️ +1) ❌ 1 → 3 × 1.5 = 4.5 · 💎 −1`) + `#sp-gem` (`💎 2`)** | **EN:** Found +1 (⚠️ danger = +2), wrong −1 (min 0), × bet · all found & 0 wrong = +💎1 · ×2 with >2 wrong = −💎1 extra<br>**TH:** เจอ +1 (⚠️ อันตราย +2) ผิด −1 (ไม่ติดลบ) แล้วคูณเดิมพัน · ครบไม่ผิดเลยได้ 💎 คืน 1 · ×2 ผิดเกิน 2 เสีย 💎 เพิ่ม 1<br>**KO:** 정답 +1(⚠️ 위험 +2), 오답 −1(최소 0) × 배수 · 완벽 시 💎 +1 · ×2에서 오답 3개 이상 💎 −1 추가 | เจอหนึ่งจุดได้หนึ่งแต้ม แต่จุดเปลี่ยนอันตรายที่มีป้ายเตือนจะได้สองแต้มค่ะ หักแตะผิดจุดละหนึ่งแล้วคูณเดิมพัน คะแนนจะไม่ติดลบ ถ้าเจอครบไม่ผิดเลยจะได้เพชรคืนหนึ่งเม็ด แต่ถ้าลงคูณสองแล้วแตะผิดเกินสองครั้งจะเสียเพชรเพิ่มอีกหนึ่งเม็ดนะคะ |
| 8 | **end summary (`#sp-final` `🏆 ⭐ 14.5 / 🎯 12` + `#sp-rounds` 3 rows, without duplicate `↻ Again` / `⬅ Levels`)** | **EN:** After 3 rounds, total ⭐ is checked against 🎯 (total changes) · reach 🎯 for 🏆<br>**TH:** ครบ 3 รอบรวมคะแนน ⭐ เทียบเป้าหมาย 🎯 (จำนวนจุดเปลี่ยนรวม) · ถึงเป้าได้ 🏆<br>**KO:** 3라운드 합계 ⭐를 목표 🎯(총 변화 수)과 비교해요 · 달성하면 🏆 | เล่นครบสามรอบจะรวมคะแนนทั้งหมดเทียบกับเป้าหมายคือจำนวนจุดเปลี่ยนรวมค่ะ ถ้าคะแนนถึงเป้าก็รับถ้วยรางวัลไปเลยนะคะ |
| 9 | **lobby preview (`.sp-lv` 🥄/🥄🥄/🥄🥄🥄 + `#sp-cat` `💊 Shelf │ 🖼 Art` + `.sp-mode` `🤖 Practice │ 🌐 Friends`, without duplicate `#sp-start`)** | **EN:** Choose 🥄 / 🥄🥄 / 🥄🥄🥄, switch to 🖼 Art (wall → jars → tiles), or play 🌐 Friends<br>**TH:** เลือกความยากได้ 3 ระดับ · ลองหมวด 🖼 Art (ผนังภาพ → โถยา → ภาพแบ่งช่อง) หรือแข่งห้อง 🌐 Friends<br>**KO:** 난이도 3단계 · 🖼 명화 모드(갤러리→약병→타일)와 🌐 친구 방도 있어요 | ก่อนเริ่มเลือกความยากได้สามระดับค่ะ นอกจากชั้นยายังมีหมวดภาพศิลปะสามแบบ และโหมดห้องออนไลน์ไว้แข่งกับเพื่อนด้วยนะคะ |

The last step: `▸ Play` and `▸ Try it`. `⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕` as in every tutorial.

## B · ▸ Try it (you play; no score, nothing saved, no `game_plays` row)

The same verified `SpotScene.make(1, 143)` shelf; no clock runs.

| Stage | What you do (prompt caption) | Right | Wrong (hint + 2nd-miss reveal) |
|---|---|---|---|
| 1 | **👀 Look & Ready** (`sc.orig` shown, no clock): "Remember `predniSONE` (orange box, row 3 left) and `Amoxicillin` (×1, top right), then tap `▸ Ready`" (`จำกล่อง predniSONE สีส้ม กับ Amoxicillin หนึ่งกล่องไว้ แล้วกด ▸ Ready`) — tap `#sp-ready` | `#sp-ready` → shelf blurs (`🫥`) and advances to stage 2 (voice `b2`) | tapping a shelf cell instead of `#sp-ready` → hint "Look first, then tap ▸ Ready below to move to Bet" (voice `b3`); **2nd miss** → `#sp-ready` glows (`spa-hl`), `Next ▸` |
| 2 | **🎲 Bet** (`.sp-gone` blurred shelf, `💎 3`): "Pick the `×1.5` bet (`💎1`)" (`แตะปุ่มเดิมพัน ×1.5 ที่ใช้หนึ่งเพชร`) — tap `#sp-bet-15` | `#sp-bet-15` → advances to stage 3 with `bet = 1.5` (voice `b4`) | `#sp-bet-1` or `#sp-bet-2` → hint "Tap the middle ×1.5 button (costs 💎1)" (voice `b5`), stays on Bet; **2nd miss** → `#sp-bet-15` glows (`spa-hl`), `Next ▸` |
| 3 | **🔍 Find & Done** (`sc.changed` shown, `#sp-taps` 6 dots, `#sp-done`): "Tap at least 1 changed slot (e.g. `predniSONE` colour or `Amoxicillin` ×2), then tap `✓ Done`" (`แตะช่องที่เปลี่ยนอย่างน้อยหนึ่งช่อง แล้วกด ✓ Done`) — tap `.sp-cell` (toggles amber ring; undo allowed), then `#sp-done` | `#sp-done` when `SpotScene.judge(sc, taps).n >= 1` (any of slots `6, 2, 8, 0, 7` tapped) → shows green reveal ring(s) 🎉 (voice `b6`) | tapping `.sp-cell` = neutral (adds/removes ring); tapping `#sp-done` with 0 hits (`n === 0`) → hint "No changed slot tapped yet — check `predniSONE`'s box colour or `Amoxicillin`'s count" (voice `b7`); **2nd miss** → rings slot `6` (`🎨 predniSONE: orange box → green`) and shows `Next ▸` |
| done | "Ready!" (`พร้อมเล่นจริงแล้วค่ะ`) — `▸ Play` starts a real game, `✕` back to the lobby | — | — |

## Try it voices (`b1`–`b7`)

| File | The teacher says |
|---|---|
| `b1` | ลองเล่นเองบ้างนะคะ ไม่นับคะแนนค่ะ ลองจำกล่องยาเพรดนิโซนสีส้ม กับอะม็อกซีซิลลินหนึ่งกล่องไว้ แล้วกดปุ่มพร้อมได้เลยค่ะ |
| `b2` | เยี่ยมเลยค่ะ ต่อไปชั้นยาหายไปแล้ว ลองแตะปุ่มคูณหนึ่งจุดห้าที่ใช้หนึ่งเพชรนะคะ |
| `b3` | ช่วงนี้ดูภาพจำก่อนนะคะ แตะปุ่มพร้อมด้านล่างเพื่อไปขั้นเดิมพันค่ะ |
| `b4` | ถูกต้องค่ะ ทีนี้แตะช่องที่เปลี่ยนไปอย่างน้อยหนึ่งช่อง แล้วกดปุ่มเสร็จสิ้นได้เลยนะคะ |
| `b5` | ยังไม่ใช่นะคะ ลองแตะปุ่มคูณหนึ่งจุดห้าตรงกลางที่ใช้หนึ่งเพชรค่ะ |
| `b6` | เก่งมากค่ะ จับจุดเปลี่ยนได้แล้ว พร้อมเล่นจริงแล้วนะคะ |
| `b7` | ยังไม่โดนช่องที่เปลี่ยนนะคะ ลองดูสีกล่องเพรดนิโซน หรือจำนวนกล่องอะม็อกซีซิลลิน แล้วแตะใหม่ค่ะ |

## Checkable rules

1. **Paused start (V101.460):** first open of 🪞 (when `spotAnimSeen` is unset) opens on step 1 paused (`still`), with `▶ Start tutorial`, `📄 Rules`, and `✕`; zero voices play for at least 3 s until the user taps `▶ Start tutorial` (which plays `a1` inside that gesture).
2. **Re-entry & legacy tour:** `❓` (`#sp-help`) starts `SPAnim.start()`. `📄 Rules` opens the unchanged one-page `#sp-tour` (5 lines, `spot-voice/t1…t5.mp3` untouched) and its `✕` / `▸ Start` returns cleanly through `host.render`.
3. **Real UI & accurate highlights:** every step renders through `SP._demo` using `spot.js`'s real markup (`#sp-gem`, `#sp-rail`, `.sp-pic`, `#sp-ready`, `.sp-gone`, `.sp-bets`, `#sp-find`, `#sp-taps`, `#sp-done`, `#sp-list`, `#sp-sum`, `#sp-final`, `#sp-rounds`, `.sp-lv`, `#sp-cat`, `.sp-mode`), with `spa-hl` on the explained element.
4. **Demo legality & fact-checked drugs:** the demo shelf and every score/diff string come directly from `SpotScene.make(1, 143)` and `SpotScene.score()` (verified in Node against V101.482 fact-checked `DRUGS`/`SIG`).
5. **No hidden info leaked:** `sc.changed` never appears during Look or Bet; Bet always renders `.sp-gone` (blurred + `🫥`); reveal marks (`ok`/`miss`/`no`) never appear during Find.
6. **Inert demo & no timer leak:** while `SPAnim.active()` is true, `tick` (`setInterval`) never runs, no phase auto-advances on a clock, and `GameLog.see('spot', ...)` never fires; closing (`✕`) or `▸ Play` leaves `g = null` (or starts a fresh real game) with `cat` and `level` untouched.
7. **Audio & ducking:** `public/spot-voice/a1…a9.mp3` and `b1…b7.mp3` (Kore, −16 LUFS, 24 kHz mono 64 kbps); `bgm` (`assets/sounds/spot-bgm.mp3`) ducks `0.25 → 0.08` during speech and restores after.
8. **No duplicate Play buttons:** step 8 omits `#sp-again` / `⬅ Levels` and step 9 omits `#sp-start` so the Coach bar's `▸ Play` is the single Play button (matching V101.492).
9. **Fit:** 320 px, 390 px, and iPad — the shelf SVG shrinks cleanly inside `#spModal` while the Coach caption box is shown, with zero overlapping elements and no horizontal overflow.

## Voices

`public/spot-voice/a1…a9.mp3` (steps) and `b1…b7.mp3` (Try it): Google Cloud TTS, Gemini `gemini-2.5-flash-tts`, Thai, voice Kore, about −16 LUFS, 24 kHz mono 64 kbps, made with the 🎙️ teacher-voice skill (several takes; the owner listens before the merge). Existing `public/spot-voice/t1…t5.mp3` (one-page `📄 Rules`) are untouched.

## Scripts that drive it

- `scripts/spot-tutorial-qa.cjs` (new, after approval) — first open paused (no voice for 3 s) with `▶ Start tutorial · 📄 Rules · ✕`; tap plays `a1`; steps 1–9 with `a1…a9` in order and `spa-hl` on the right real elements (header + `#sp-rail`, 👀 shelf + `#sp-ready`, 🎲 blurred shelf + `.sp-bets`, 🔍 Find taps + undo, `#sp-taps` + `#sp-done`, 📊 reveal marks + `#sp-list`, ⚠️ danger row + `#sp-sum` + `#sp-gem`, end summary, lobby preview); no clock ticks while open; `bgm` ducked; `⏸ ▶ ⏭ ↺`; demo inert (no `game_plays`); Try it right / wrong / hint / 2nd-miss reveal for all 3 stages (including tapping & undoing cells in stage 3); 320 / 390 px and iPad with zero overlap.
- `scripts/spot-qa.cjs`, `scripts/spot-art-qa.cjs`, `scripts/spot-online-qa.cjs`, and `ipad-layout-qa` set `spotAnimSeen` (while `spot-qa.cjs` still checks `📄 Rules` / `SP.tour()` works).

## What usually lies

- **Popup height on short phones (320×568 / 360×640):** `spot.js:158` sizes `.sp-pic svg` with `max-height: calc(100dvh - 192px)` assuming no Coach box. `spot-anim.js` CSS must tighten `.sp-pic svg` `max-height` while the tutorial is active so the shelf, action row, and Coach bar all fit without overlapping or pushing buttons off-screen.
- **Clock leaking during tutorial:** `spot.js:203` starts `setInterval(second, STEP)` inside `phase()`. Demo states must bypass `phase()` (paint via `SP._demo`) so `sp-left` stays frozen and never auto-triggers `toBet()` / `SP.bet(1)` / `SP.done()`.
- **Blurred shelf leaking in DOM/screenshot:** during step 3 and Try it stage 2 (🎲 Bet), keep `.sp-pic.sp-gone` with `sc.orig` (never `sc.changed`), matching `spot.js:126`.
- **Swap tap check in Try it stage 3:** `SpotScene.judge(sc, taps)` already counts tapping either slot `0` or slot `7` as finding the swap; stage 3 must call `SpotScene.judge` rather than hardcoding a single cell list.
- **Opening an invite link (`?spot=<code>`):** must call `SPAnim.stop(true)` before entering the 🌐 room. (`?sp=` is only a legacy alias accepted by `public/spot.js`; the shared link always uses `?spot=`.)
- **Thai drug pronunciation in TTS (`b1`, `b7`):** test whether Gemini TTS reads `เพรดนิโซน` and `อะม็อกซีซิลลิน` naturally, or adjust spelling/phonetics during voice recording.

## Open for the owner

1. **Legacy `📄 Rules` (`spot.js:83` & `spot-voice/t5.mp3`) still mentions removed `➖ หาย · ➕ เพิ่ม`:** our new step tutorial teaches live V101.423 rules (`✍️` SIG + `⚠️` danger = +2, no `➖`/`➕`) and leaves `t1…t5.mp3` untouched as ordered. Should `📄 Rules` line 5 stay unchanged for now (**recommended** to avoid re-recording `t5.mp3` in this PR), or update `TOUR[4]` text + re-record `t5.mp3` in a follow-up?
2. **Try it Stage 3 target:** currently accepts **any** of the 4 real changed slots (`predniSONE` colour, `Amoxicillin` count, `glipiZIDE` SIG, or `metroNIDAZOLE ⇄ rOPINIRole` swap) with at least 1 hit — **recommended**, or would you prefer requiring a specific slot (e.g. `predniSONE` colour only)?
3. **Art mode (`🖼 Art`):** the step tutorial demonstrates **💊 Shelf** (zero image load delay, teaches `⚠️` + SIG) and introduces `🖼 Art` in step 9 — **recommended**, or should `🖼 Art` get its own separate tutorial later?
4. **Legacy `spotTourSeen` users:** should players who already saw the old one-page tour (`spotTourSeen = '1'`) automatically see the new step tutorial once (using a new flag `spotAnimSeen`, same as ◈ Mosaic and 🎲 House Rule — **recommended**), or only via `❓`?
