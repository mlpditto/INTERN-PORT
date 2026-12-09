# 🪨 Carry 13 · step tutorial (V101.503)

**Status: approved by the owner 2026-12-08** (recommended options). Code `public/rock13-anim.js`, checked by `scripts/rock13-tutorial-qa.cjs`.

Owner plan "ทุกเกมมีสอนเล่นแบบ step by step" (2026-12-04) + "ร่างบทให้ครบทุกเกม" (2026-12-08) after ◈ Mosaic Auction was approved.
Built on the shared engine ([game-tutor](game-tutor.md)), like ◈ Mosaic Auction, 🎲 House Rule and 📈 Signal Market.

- `public/rock13-anim.js` (`window.R13Anim`) on `public/game-tutor.js`; `public/rock13.js` paints the REAL screens from a demo state through `R13._demo` — the same header (`#r13-round`), players bar (`#r13-pl`), placing queue (`#r13-q`), 3 Greek carriers (`#r13-st-r`, `#r13-st-g`, `#r13-st-b`), hand (`.r13-hand`), turn box (`#r13-turn`), news banner (`#r13-news`), and end ranking (`#r13-final`, `#r13-rank`) a player sees.
- Opens on the first open of 🪨 (`r13AnimSeen` not set) **paused on step 1** with `▶ Start tutorial` (owner rule V101.460: never plays by itself; the first voice plays inside that tap). **❓** (`#r13-help`) replays it. **📄 Rules** = today's one-page `#r13-tour` (5 rules, `rock13-voice/t1…t5.mp3`, unchanged).
- Each step puts a glowing outline (`r13a-hl`) on the part of the screen it explains.
- **Rules only — no tactics** (owner rule in [rock13](rock13.md): "ไม่เผยเทคนิคของเกม"). The script teaches every rule and button without hinting how to save `0`/`1`, hold `🌈`, or trap carriers at 11–12.
- **No hidden info leaked:** during `submit` (step 2 and Try it stage 1), the bots' secret cards and chips are never shown until everyone submits.
- Voice: the teacher (Kore) in Thai, polite and friendly, ending นะคะ / ค่ะ (all spoken numbers written as Thai words); captions on screen in English (Thai + Korean on hover). 4 seats: `คุณ` + `🤖1 · 🤖2 · 🤖3` (the real bot names from `public/rock13.js:310`). Background music (`assets/sounds/rock13-bgm.mp3`) ducks under a voice (`duck(on)`); the turn music-box loop (`R13Sound.music`) stays off during the tutorial so it does not compete with the teacher's voice.
- The demo is one fixed, legal round (**Round 3 of 7**, verified with `public/rock13-rules.js` in Node) so every carrier weight, `0`-stone penalty, tie-break and `👑` move can genuinely happen. In the demo the buttons start nothing (no real game, no `GameLog.see('rock13', ...)`, no 🏆, no `game_plays` row).

## A · the demo: what each place on the screen is (the teacher plays)

**Verified demo state (Round 3 of 7, 4 seats `คุณ · 🤖1 · 🤖2 · 🤖3`, `👑` starts on `🤖2`):**
- After legal Rounds 1–2 (`R1: คุณ 5🔴, 🤖1 6🟢, 🤖2 0🟢, 🤖3 2🔵`; `R2: คุณ 1🔵, 🤖1 4🟢, 🤖2 3🔴, 🤖3 0🔴`):
  - Carriers: 🔴 `[5, 3, 0]` = **8/13** (`5 left`, `.warm`), 🟢 `[6, 0, 4]` = **10/13** (`3 left`, `.warm`), 🔵 `[2, 1]` = **3/13** (`10 left`). All penalties `🪨0`.
  - `คุณ` hand: cards `[0, 2, 3, 4, 6]` (cards `1, 5` disabled), chips `🔴 🟢🟢 🔵 🌈` (1 🔴 and 1 🔵 disabled).
- Round 3 secret picks: `คุณ` `4 🟢`, `🤖1` `2 🌈`, `🤖2` `4 🔴`, `🤖3` `3 🔴`.
- Queue (`#r13-q`): `🌈 2 🤖1 → 🔴 4 🤖2 → 🟢 4 คุณ → 🔴 3 🤖3` (`🤖2` precedes `คุณ` on the card-4 tie because `🤖2` holds `👑`).
- Sequence: `🤖1` places `2` on 🟢 → `12/13` (`.hot`, `⚠ 1 left`) → `🤖2` places `4` on 🔴 → `12/13` (`.hot`, `⚠ 1 left`) → `คุณ` sees red `▸ วาง 💥 🪨4` and taps `⏭ Pass` → `🤖3` places `3` on 🔴 → `15 ≥ 13` 💥 (`🤖3` takes `🪨 +4` including `0`, `3` stays on 🔴) → `คุณ` is last (`⏭ Pass` gone), places `4` on 🟢 → `16 ≥ 13` 💥 (`คุณ` takes `🪨 +4` including `0`, `4` stays on 🟢) → `👑` moves from `🤖2` to `คุณ`.

| Step | On screen (highlighted) · what moves | On-screen caption (EN · TH · KO hover) | The teacher says (voice `a1`–`a9`) |
|---|---|---|---|
| 1 | **header (`#r13-round` `3/7`) + players (`#r13-pl`: `คุณ 🪨0 · 🤖1 🪨0 · 👑 🤖2 🪨0 · 🤖3 🪨0`) + 3 carriers (`.r13-st`: `#r13-st-r` `8/13`, `#r13-st-g` `10/13`, `#r13-st-b` `3/13`)** | **EN:** 3 carriers 🔴 🟢 🔵 — never let one reach 13; fewest 🪨 wins<br>**TH:** คนแบกกระดานหินสามคน 🔴 🟢 🔵 · ห้ามให้ใครแบกถึง 13 · 🪨 น้อยสุดชนะ<br>**KO:** 짐꾼 3명 🔴 🟢 🔵 — 13 이상이 되지 않게 놓아요 · 🪨가 가장 적으면 승리 | เกมนี้มีคนแบกกระดานหินสามคนนะคะ สีแดง สีเขียว และสีน้ำเงิน ห้ามวางหินจนคนไหนแบกถึงสิบสาม แถวบนแสดงหินโทษของแต่ละคน ใครน้อยที่สุดชนะค่ะ |
| 2 | **hand (`.r13-hand` cards `0–6` + chips `🔴🔴🟢🟢🔵🔵🌈`) + `#r13-send`**: teacher taps `.r13-card[data-card="4"]` and `.r13-chip[data-chip="g"]` → `#r13-send` lights up `▸ ส่ง 4 · 🟢` (bots' picks stay hidden) | **EN:** Pick 1 card (0–6) and 1 chip in secret, then tap Send — each is used once per 7 rounds<br>**TH:** ทุกรอบแอบเลือกการ์ด 1 ใบกับชิป 1 อันแล้วกดส่ง · ใช้ได้ครั้งเดียวในชุด 7 รอบ<br>**KO:** 매 라운드 카드(0–6) 1장과 칩 1개를 비밀로 골라 제출해요 · 7라운드 동안 한 번씩만 사용 | ทุกรอบทุกคนจะแอบเลือกการ์ดเลขศูนย์ถึงหกหนึ่งใบ คู่กับชิปหนึ่งอันแล้วกดส่งพร้อมกันค่ะ การ์ดและชิปแต่ละอันใช้ได้แค่ครั้งเดียวในหนึ่งชุดเจ็ดรอบนะคะ |
| 3 | **placing queue (`#r13-q`)**: everyone reveals at once → `🌈 2 🤖1 → 🔴 4 🤖2 → 🟢 4 คุณ → 🔴 3 🤖3`; `👑 🤖2` on `#r13-pl` also glows | **EN:** Placing order: 🌈 first, then higher cards · ties go clockwise from 👑<br>**TH:** คิววาง: 🌈 ก่อน แล้วเลขมากไปน้อย · เลขเท่ากันเริ่มจาก 👑 วนตามเข็ม<br>**KO:** 놓는 순서: 🌈 먼저, 그다음 큰 숫자 · 동률이면 👑부터 시계 방향 | พอส่งครบทุกคน ระบบจะเปิดพร้อมกันและเรียงคิววางด้านบนค่ะ ชิปสายรุ้งได้วางก่อน ตามด้วยเลขมากไปน้อย ถ้าเลขเท่ากันจะเริ่มจากคนที่มีมงกุฎวนตามเข็มนาฬิกา อย่างรอบนี้เลขสี่เท่ากัน บอทสองที่มีมงกุฎจึงได้วางก่อนนะคะ |
| 4 | **`🤖1` (`🌈 2`, `.now` in `#r13-q`) + `#r13-st-g`**: `🤖1` picks 🟢; stone `2` drops onto `[6, 0, 4]` → `12/13` (`.hot`, `⚠ 1 left`) | **EN:** 🌈 picks any carrier 🔴 🟢 🔵 when its turn comes · 11+ shakes with ⚠ left<br>**TH:** ชิป 🌈 เลือกคนแบกสีไหนก็ได้ตอนถึงตา · 11 ขึ้นไปกระดานจะสั่นเตือน<br>**KO:** 🌈 칩은 자기 차례에 원하는 짐꾼을 골라요 · 11 이상이면 경고 표시 | คนที่ลงชิปสายรุ้งจะได้เลือกเองตอนถึงตาว่าจะวางหินลงคนแบกสีไหนค่ะ อย่างตอนนี้บอทหนึ่งวางเลขสองลงสีเขียว รวมเป็นสิบสอง เหลืออีกแค่หนึ่งก็เต็มแล้วนะคะ |
| 5 | **`🤖2` (`🔴 4`) + `#r13-st-r`**: stone `4` drops (`r13-drop`) onto `[5, 3, 0]` → `12/13` (`.hot`, `⚠ 1 left`) | **EN:** Under 13 is safe — the stone stays on the board and the carrier bends lower<br>**TH:** รวมไม่ถึง 13 วางได้ปลอดภัย · หินอยู่บนกระดานและคนแบกจะย่อเข่าลง<br>**KO:** 합이 13 미만이면 안전해요 · 돌이 보드에 남고 짐꾼이 더 숙여져요 | ถ้าน้ำหนักรวมยังไม่ถึงสิบสาม หินจะวางต่อบนกระดานได้อย่างปลอดภัยค่ะ ยิ่งหนักขึ้นคนแบกก็จะยิ่งย่อเข่าลงเมื่อใกล้เต็มสิบสามนะคะ |
| 6 | **your turn (`#r13-turn`)**: `👉 ตาคุณ`, red `#r13-put` (`▸ วาง 💥 🪨4`), `#r13-pass` (`⏭ Pass`) → teacher taps `⏭ Pass` → `#r13-news` `⏭ คุณ Pass · วางท้าย`, `คุณ` moves to end of `#r13-q` as `⏭ 🟢 4 คุณ` | **EN:** Place previews the weight (red on 💥) · tap ⏭ Pass once a round (never last) to place after everyone else<br>**TH:** ปุ่มวางบอกผลล่วงหน้า (สีแดงเมื่อ 💥) · กด ⏭ Pass ได้รอบละครั้ง (ห้ามข้ามเป็นคนสุดท้าย)<br>**KO:** 놓기 버튼에 예상 합계(💥 시 빨간색)가 떠요 · 라운드당 한 번 ⏭ Pass 가능(마지막 차례 제외) | พอถึงตาเรา ปุ่มวางจะบอกผลรวมล่วงหน้า หรือขึ้นสีแดงถ้าจะทำหินหล่นค่ะ เรากดข้ามได้รอบละหนึ่งครั้งเพื่อไปวางท้ายคิว แต่ห้ามข้ามถ้าเหลือเราเป็นคนสุดท้าย และคนที่ข้ามก่อนจะต้องวางหลังสุดนะคะ |
| 7 | **`🤖3` (`🔴 3`) + `#r13-st-r` + `#r13-news`**: `12 + 3 = 15 ≥ 13` → 💥 old stones `5, 3, 0, 4` tumble off (`r13-fall`), `3` stays (`3/13`), `#r13-news` `💥 🤖3 ทำหินหล่น · 🪨 +4`, `#r13-pl` updates `🤖3 🪨4` | **EN:** Reach 13+: you take every old stone at 🪨 1 each (0 counts too) · your stone stays<br>**TH:** ถึง 13 ขึ้นไป: รับหินเก่าทุกก้อนเป็น 🪨 ก้อนละ 1 (เลข 0 ก็นับ) · ก้อนของเราอยู่ต่อ<br>**KO:** 13 이상이면 기존 돌을 모두 🪨 1개씩(0도 포함) 가져가요 · 내가 놓은 돌은 남아요 | ถ้าน้ำหนักรวมถึงสิบสามขึ้นไป หินเก่าทุกก้อนบนกระดานจะหล่นมาเป็นหินโทษของเรา ก้อนละหนึ่งแม้แต่เลขศูนย์ค่ะ ส่วนก้อนที่เพิ่งวางจะอยู่บนกระดานต่อนะคะ |
| 8 | **last turn (`#r13-turn` without `#r13-pass`) + `#r13-st-g` + `#r13-pl`**: `คุณ` (`⏭ 🟢 4`) is last so `⏭ Pass` is hidden → teacher taps `#r13-put` (`▸ วาง 💥 🪨4`) → `16 ≥ 13` 💥 (`คุณ` takes `🪨4`, `4` stays) → round ends and `👑` moves to `👑 คุณ` | **EN:** No Pass when last · the last player to take stones holds 👑 next round<br>**TH:** เหลือคนสุดท้ายกด Pass ไม่ได้ · คนสุดท้ายที่รับหินจะได้ 👑 รอบถัดไป<br>**KO:** 마지막 차례엔 Pass 불가 · 라운드에서 마지막으로 돌을 받은 사람이 다음 라운드 👑 | พอเหลือเราเป็นคนสุดท้ายจะกดข้ามไม่ได้แล้วค่ะ ถ้าทำหินหล่นเป็นคนสุดท้ายของรอบ รอบถัดไปมงกุฎจะย้ายมาอยู่ที่เรานะคะ |
| 9 | **end picture (`#r13-final` + `#r13-rank`)**: `🥇 🤖1 🪨0`, `🥈 🤖2 🪨0`, `🥉 🤖3 🪨4`, `4 คุณ 🪨4` (without duplicate `↻ อีกรอบ` / `⬅ ตั้งค่า` buttons, so Coach bar holds the only `▸ Play`) | **EN:** 7 or 14 rounds (new hand after round 7, stones stay) · fewest 🪨 wins, ties favour earlier take<br>**TH:** เล่น 7 หรือ 14 รอบ (หลังรอบ 7 แจกการ์ดกับชิปใหม่ หินอยู่ต่อ) · 🪨 น้อยสุดชนะ เสมอดูคนรับหินนานกว่า<br>**KO:** 7 또는 14라운드(7라운드 후 손패 리필, 돌은 유지) · 🪨 최소 승리, 동률은 먼저 받은 쪽 우위 | เกมเลือกเล่นได้เจ็ดรอบหรือสิบสี่รอบค่ะ ถ้าเล่นสิบสี่รอบ จบรอบเจ็ดทุกคนจะได้การ์ดกับชิปชุดใหม่ แต่หินบนกระดานยังอยู่ต่อ จบเกมใครมีหินโทษน้อยที่สุดชนะ ถ้าเท่ากันคนที่รับหินนานกว่าจะอยู่อันดับดีกว่านะคะ |

The last step: `▸ Play` and `▸ Try it`. `⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕` as in every tutorial.

## B · ▸ Try it (you play; no score, nothing saved, no `game_plays` row)

Fixed legal states verified with `Rock13Rules`; no clock runs.

| Stage | What you do (prompt caption) | Right | Wrong (hint + 2nd-miss reveal) |
|---|---|---|---|
| 1 | **Secret pick** (Round 3 `submit` screen; `คุณ` holds `[0, 2, 3, 4, 6]` and `🔴 🟢🟢 🔵 🌈`): "Pick card 2 and chip 🔵, then tap ▸ ส่ง" (`เลือกการ์ดเลข 2 กับชิป 🔵 แล้วกด ▸ ส่ง`) — tap `.r13-card[data-card="2"]`, `.r13-chip[data-chip="b"]`, `#r13-send` | card `2` + chip `🔵` sent → advances to stage 2 (voice `b2`) | neutral taps when selecting cards/chips; tapping `#r13-send` with another card/chip → hint "Pick card 2 and chip 🔵, then tap Send" (voice `b3`), pick stays open; **2nd miss** → selects `2` + `🔵` and highlights `#r13-send`, `Next ▸` |
| 2 | **Pass once** (Round 3 `place` screen; `คุณ` has `🟢 4`, 🟢 is `[6, 0, 4, 2]` `12/13`, `🤖3` still left in queue so `canPass === true`): "Try tapping ⏭ Pass to wait until the end" (`ลองกด ⏭ Pass เพื่อย้ายไปวางท้ายคิว`) — tap `#r13-pass` | `#r13-pass` → `คุณ` moves to end of `#r13-q` with `⏭`, advances to stage 3 (voice `b4`) | tapping `#r13-put` (`▸ วาง 💥 🪨4`) → hint "Try the ⏭ Pass button next to Place" (voice `b5`), turn does not resolve; **2nd miss** → `#r13-pass` glows (`r13a-hl`), `Next ▸` |
| 3 | **Rainbow 🌈 pick** (legal Round 3 state: `คุณ` holds `🌈 3`, `#r13-turn` shows `👉 ตาคุณ · 🌈 แตะคนแบก`; carriers: 🔴 `[5, 2, 3]` `= 13 💥3`, 🟢 `[6, 4, 1]` `= 14 💥3`, 🔵 `[2, 1]` `= 6`): "Tap a carrier that stays under 13" (`แตะคนแบกที่วางแล้วยังไม่ถึง 13`) — tap `#r13-st-b` | `#r13-st-b` (🔵 → `3 + 3 = 6`) → stone drops cleanly, 🎉 (voice `b6`) | `#r13-st-r` or `#r13-st-g` (both `≥ 13`) → hint "That carrier reaches 13 — check the totals under each carrier" (voice `b7`); **2nd miss** → `#r13-st-b` glows (`r13a-hl`), `Next ▸` (Note: `#r13-pass` is hidden/ignored in stage 3 so the player practices tapping a carrier) |
| done | "Ready!" (`พร้อมเล่นจริงแล้วค่ะ`) — `▸ Play` starts a real game, `✕` back to the lobby | — | — |

## Try it voices (`b1`–`b7`)

| File | The teacher says |
|---|---|
| `b1` | ลองเล่นเองบ้างนะคะ ไม่นับคะแนนค่ะ เริ่มจากแตะการ์ดเลขสอง คู่กับชิปสีน้ำเงิน แล้วกดส่งได้เลยค่ะ |
| `b2` | เยี่ยมเลยค่ะ ต่อไปถึงตาเราวาง ลองกดปุ่มข้าม เพื่อย้ายไปวางท้ายคิวดูก่อนนะคะ |
| `b3` | ยังไม่ใช่นะคะ ลองแตะการ์ดเลขสองกับชิปสีน้ำเงิน แล้วกดปุ่มส่งค่ะ |
| `b4` | เก่งมากค่ะ ทีนี้คุณถือชิปสายรุ้ง ลองแตะคนแบกที่วางแล้วยังไม่ถึงสิบสามนะคะ |
| `b5` | ปุ่มนั้นคือวางหินค่ะ ลองแตะปุ่มข้ามที่อยู่ข้างกันแทนนะคะ |
| `b6` | ถูกต้องค่ะ สีน้ำเงินรวมเป็นหก ยังไม่ถึงสิบสาม พร้อมเล่นจริงแล้วนะคะ |
| `b7` | คนแบกนี้รวมถึงสิบสามแล้วนะคะ ลองดูตัวเลขข้างใต้ที่ยังไม่ถึงสิบสามค่ะ |

## Checkable rules

1. **Paused start (V101.460):** first open of 🪨 (when `r13AnimSeen` is unset) opens on step 1 paused (`still`), with `▶ Start tutorial`, `📄 Rules`, and `✕`; zero voices play for at least 3 s until the user taps `▶ Start tutorial` (which plays `a1` inside that gesture).
2. **Re-entry & legacy tour:** `❓` (`#r13-help`) starts `R13Anim.start()`. `📄 Rules` opens the unchanged one-page `#r13-tour` (5 rules, `t1…t5.mp3` untouched) and its `✕` / `▸ Start` returns cleanly through `host.render`.
3. **Real UI & accurate highlights:** every step renders through `R13._demo` using `rock13.js`'s real markup (`#r13-round`, `#r13-pl`, `#r13-q`, `.r13-st`, `#r13-st-r/g/b`, `.r13-hand`, `#r13-send`, `#r13-turn`, `#r13-put`, `#r13-pass`, `#r13-news`, `#r13-final`, `#r13-rank`), with `r13a-hl` on the explained element.
4. **Demo legality:** every number in steps 1–9 and Try it stages 1–3 is produced by `Rock13Rules` (verified by Node script against `public/rock13-rules.js`).
5. **No hidden-info leak & no tactics:** bots' secret picks never appear in step 2 or Try it stage 1; no caption or voice line teaches strategy/tactics.
6. **Inert demo & clean exit:** while `R13Anim.active()` is true, no bot timer (`run()`), no turn music-box (`R13Sound.music`), and no `GameLog.see('rock13', ...)` fires; closing (`✕`) or `▸ Play` leaves `g`, `pick`, `news`, and `seen` (carrier diff cache) clean so no phantom drop/fall animation plays in the first real game.
7. **Audio & ducking:** `public/rock13-voice/a1…a9.mp3` and `b1…b7.mp3` (Kore, −16 LUFS, 24 kHz mono 64 kbps); `bgm` ducks `0.25 → 0.08` during speech and restores after.
8. **No duplicate Play buttons:** step 9's end picture omits `#r13-again` / `⬅ ตั้งค่า` so the Coach bar's `▸ Play` is the single Play button (matching V101.492).
9. **Fit:** 320 px, 390 px, and iPad — zero horizontal overflow, zero overlapping buttons or caption box covering carriers/hand.

## Voices

`public/rock13-voice/a1…a9.mp3` (steps) and `b1…b7.mp3` (Try it): Google Cloud TTS, Gemini `gemini-2.5-flash-tts`, Thai, voice Kore, about −16 LUFS, 24 kHz mono 64 kbps, made with the 🎙️ teacher-voice skill (several takes; the owner listens before the merge). Existing `public/rock13-voice/t1…t5.mp3` (one-page `📄 Rules`) are untouched.

## Scripts that drive it

- `scripts/rock13-tutorial-qa.cjs` (new, after approval) — first open paused (no voice for 3 s) with `▶ Start tutorial · 📄 Rules · ✕`; tap plays `a1`; steps 1–9 with `a1…a9` in order and `r13a-hl` on the right real elements (carriers + `#r13-pl`, hand + `#r13-send`, `#r13-q`, `#r13-st-g` 🌈 drop, `#r13-st-r` safe drop, `#r13-turn` + `#r13-pass`, 💥 `#r13-st-r` + `#r13-news`, last-turn `#r13-put` + `👑` move, end ranking); `bgm` ducked and `R13Sound.music` off during demo; `⏸ ▶ ⏭ ↺`; demo inert (no `game_plays`); Try it right / wrong / hint / 2nd-miss reveal for all 3 stages; 320 / 390 px and iPad with zero overlap.
- `scripts/rock13-qa.cjs`, `scripts/rock13-online-qa.cjs`, and `ipad-layout-qa` set `r13AnimSeen` (while `rock13-qa.cjs` still verifies `📄 Rules` / `R13.tour()` one-page tour works).

## What usually lies

- **Phantom carrier animation (`seen` cache):** `rock13.js:62` keeps a module-level `seen` snapshot of carrier stones to trigger `r13-drop` / `r13-fall`. If `seen` is not reset between `⏭` / `↺` / `stop()`, stepping backwards or exiting into a real game will fire a fake tumble animation.
- **Hidden secret picks leaking:** in step 2 (`submit`), bots' picks must live only in the tutorial's next-step state (`stateAt(2)`), never in `g.subs` while `phase === 'submit'`.
- **Two music loops fighting:** `rock13.js:271` turns on `R13Sound.music(mine)` whenever it looks like your turn (`submit` or `turn === 0`). If the demo does not suppress `R13Sound.music`, the 13 s music-box + heartbeat loop plays on top of the teacher's voice.
- **Opening an invite link (`?r13=<code>`):** must call `R13Anim.stop(true)` before entering the 🌐 room so the tutorial does not cover a live room.
- **Thai wording / TTS pronunciation:** test whether Gemini TTS reads `ชิป`, `บอทหนึ่ง`, `บอทสอง`, and `มงกุฎ` cleanly across takes before merging.

## Open for the owner

1. **Try it Stage 2 (`⏭ Pass`):** keeps the rule "no tactics" by asking explicitly to test the `⏭ Pass` button ("ลองกด ⏭ Pass เพื่อย้ายไปวางท้ายคิว"), rather than asking "should you place or pass?" — **recommended**, or would you prefer Stage 2 to ask the player to tap `▸ วาง` on a safe carrier instead?
2. **Legacy `r13TourSeen` users:** should players who already saw the old one-page tour (`r13TourSeen = '1'`) automatically see the new step tutorial once (using a new flag `r13AnimSeen`, same as ◈ Mosaic and 🎲 House Rule — **recommended**), or only via `❓`?
