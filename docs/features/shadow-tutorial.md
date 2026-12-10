# ⚫⚪ Shadow tiles · step tutorial (V101.516)

**Status: approved by the owner 2026-12-08** (recommended options). Code `public/shadow-anim.js`, checked by `scripts/shadow-tutorial-qa.cjs`.

On the shared GameTutor engine, following Mosaic Auction and House Rule. The demo uses the real Shadow tiles screens inside `#bwModal` and a fixed 🥄 Easy game against 🤖. All captions below are English on screen, with the Thai line and Korean in the title. The teacher reads the Thai line.

- First open waits on step 1 with `▶ Start tutorial`. A tap starts the first voice. `❓` on the lobby (`#bw-help`) replays it. `📄 Rules` opens the existing four-scene tour, silent until `🔈 Listen`. Its `t1…t4` and `bwTourSeen` stay available. The proposed step-tutorial seen flag is `bwAnimSeen`.
- Reuse the game's board, buttons and labels. The active play and result screens use Thai labels today. The Coach captions explain them in English without relabelling the game.
- Each step outlines the named part of the screen. The Coach rail uses `⏸ / ▶` · `⏭` · `↺` · `📄 Rules` · `✕`. After a9 show `▸ Play` and `▸ Try it`. Both `▸ Play` and `✕` return to the lobby. The real `▸ Start` (`#bw-start`) uses the selected mode and level.
- Demo and practice sit outside real game state. Their buttons affect only the scripted picture. No play log, stats, leaderboard, invite, share, bot turn or room call comes from the tutorial. The demo level never changes the saved or selected level.

## A · the demo: what each place on the screen is (the teacher plays)

Bot leads round 1 with a white tile. Coach replies with black 8, checks the notebook, then leads with black 2 in round 2. The rest of the demo jumps to the result after round 8. Every number on the bot side is hidden until the end.

| Step | On screen (highlighted) · what moves | English caption / Korean title | The teacher says (voice) |
|---|---|---|---|
| a1 | `.bw-top`, `#bw-score` and `.bw-dots`. Round `1/9`, score `คุณ 0 : 0 🤖` and the first dot outlined. | Round and score are at the top.<br>위쪽에서 라운드와 점수를 확인하세요. | ด้านบนมีรอบที่กำลังเล่นและคะแนนของทั้งสองฝั่งนะคะ จุดแถวถัดลงมาใช้ดูผลของแต่ละรอบค่ะ |
| a2 | `#bw-hand`, 3 × 3 tiles 0–8. Sweep across even ● and odd ○. | Each side has 0–8. Even ⚫, odd ⚪. Use each tile once.<br>각자 0–8을 한 번씩 써요. 짝수는 검정, 홀수는 흰색이에요. | ทั้งสองฝั่งมีไพ่เลขศูนย์ถึงแปดคนละชุด ใช้ได้ใบละครั้งค่ะ เลขคู่สีดำ ส่วนเลขคี่สีขาวนะคะ |
| a3 | `#bw-table` and `#bw-say`. Face-down ⚪ and `🤖 ลง ⚪ · ตาคุณ`. The tile glows white. | The first tile is face down. White means an odd number.<br>먼저 낸 패는 뒤집어 두어요. 흰색은 홀수예요. | คนลงก่อนวางไพ่คว่ำไว้ค่ะ เราเห็นแค่สีของอีกฝั่ง ไพ่ขาวใบนี้เป็นเลขคี่ แต่ยังไม่รู้เลขนะคะ |
| a4 | `#bw-hand [data-n="8"]` → `#bw-play` `▸ ลง` (with selected tile). After the simulated tap, `#bw-res` `🏆 ชนะ` and `1 : 0`. The bot tile stays ⚪. | Select a tile, then place it. The higher number scores.<br>패를 골라 내세요. 숫자가 더 큰 쪽이 점수를 얻어요. | แตะเลขแปด แล้วกดลงค่ะ เลขที่สูงกว่าได้หนึ่งแต้ม แปดชนะเลขคี่ทุกใบในชุดนี้ จึงชนะรอบนี้แน่นอนนะคะ |
| a5 | `#bw-nb` opens `#bw-sheet` from the bottom. One row: ⚫ 8 vs ⚪, `🏆 ชนะ`. `#bw-left` shows `🤖 เหลือ ⚫ 5 · ⚪ 3`. | The notebook shows past rounds and bot colours left.<br>기록장에서 지난 라운드와 봇에게 남은 색을 확인하세요. | แตะสมุดด้านล่างเพื่อดูไพ่ของเรา สีของบอท และผลรอบที่ผ่านมาค่ะ รอบนี้บอทใช้ไพ่ขาวไปหนึ่งใบ จึงเหลือดำห้า ขาวสามนะคะ |
| a6 | Close the notebook. `#bw-next` `▸ ต่อ` → `2/9` and `คุณลงก่อน · 🤖 จะเห็นแค่สี`. Coach places ⚫ 2. `#bw-res` `🤝 เสมอ`. Tap `▸ ต่อ` → `3/9` still `คุณลงก่อน`. The score stays `1 : 0`. Bot numbers stay covered throughout. | The winner leads next. A tie scores nothing and keeps the same leader.<br>이긴 쪽이 다음에 먼저 내요. 비기면 점수와 선공이 그대로예요. | คนชนะได้ลงก่อนในรอบถัดไปค่ะ ถ้าเสมอ ทั้งสองฝั่งไม่ได้แต้ม และคนที่ลงก่อนยังเป็นคนเดิมนะคะ |
| a7 | `#bw-score` and `.bw-dots`. Briefly advance past the middle rounds to round 8, `4 : 2` before the last throw. Coach places ⚫ 6. The score reaches 5 and the real end layout opens. | First to 5 wins. After 9 rounds, compare the score.<br>먼저 5점을 내면 이겨요. 9라운드가 끝나면 점수를 비교해요. | ใครถึงห้าแต้มก่อนชนะเลยค่ะ ถ้าเล่นครบเก้ารอบก่อน ก็ดูว่าใครมีแต้มมากกว่า ถ้าแต้มเท่ากัน เกมเสมอนะคะ |
| a8 | `#bw-final` `🏆 5 : 2`. `#bw-reveal` opens the played bot tiles in order. Tap it to open the rest. Point to `#bw-again` `↺ อีกตา` and `#bw-lvl` 🥄. Leave `#bw-share` 📤 inert in this scene. | At the end, turn over the played tiles and review the rounds.<br>게임이 끝나면 낸 패를 뒤집어 라운드를 돌아보세요. | พอเกมจบจะเปิดเลขไพ่ที่บอทลงไปทีละใบค่ะ แตะที่ชุดไพ่เพื่อเปิดทั้งหมดได้ แล้วค่อยเลือกเล่นอีกเกมหรือเปลี่ยนระดับนะคะ |
| a9 | Lobby rails `.bw-who` and `#bw-lv1`–`#bw-lv3`. Show `🤖 Bot` · `📱 2 players` · `🌐 Friends`. Point to `Hard 🧠` and `#bw-l3-note`. Friends' `#bw-how` may be shown briefly as a static view of its two play speeds. | Choose a level or play with a friend. Hard hides used marks and your notebook numbers.<br>난이도를 고르거나 친구와 하세요. 어려움에서는 사용 표시와 내 기록 숫자가 숨겨져요. | เลือกความยากของบอทได้สามระดับค่ะ ระดับยากต้องจำเอง ไพ่ที่ลงแล้วไม่จาง สมุดก็เก็บไว้แค่สีไพ่ของเรา หรือจะส่งเครื่องให้เพื่อนเล่นด้วยกัน หรือเปิดห้องออนไลน์ก็ได้ค่ะ |

**Authoring only · the complete fixture.** Rounds 1–8, You/🤖: `8/5, 2/2, 0/4, 4/1, 3/7, 1/0, 7/6, 6/3`. Outcomes `W D L W L W W W`. Round 8 is the fifth win. Your 5 and the bot's 8 stay unused. Only the played bot values enter the real end-layout reveal. `📄 Rules` uses its own existing static 6 vs 3 illustration.

## B · ▸ Try it (you play · no score, nothing saved, no game_plays row)

Start at the same white opener, before a4. No countdown. On every first miss, retain the stage and play its hint. On the second miss demonstrate the answer, then wait for `Next ▸`. Continue from the same state whether the player solved it or watched the example.

| Stage | On-screen prompt and real controls | Right | Wrong, then reveal after the second miss |
|---|---|---|---|
| 1 | **Which tile always beats a white opener?** / 흰색 선공을 항상 이기는 패를 내세요. Choose in `#bw-hand` and submit with `#bw-play` `▸ ลง`. Voice b1. | Only `8` beats every possible white opening, `1/3/5/7`. Play it, show `🏆 ชนะ` and keep bot's tile face down. | Any other submitted tile is a practice miss (b2). Preserve both hands and score, clear the selection. Second miss: highlight 8 and demonstrate `▸ ลง`, then `Next ▸` carries the round-1 result forward. |
| 2 | **Open the notebook and check the bot’s colours left.** / 기록장을 열고 봇에게 남은 색을 확인하세요. Voice b3. | Tap `#bw-nb`. Open `#bw-sheet` and highlight `🤖 เหลือ ⚫ 5 · ⚪ 3`. Keep the sheet visible into the start of stage 3 so it can be read. | Pressing `#bw-next` first is a miss (b4), and round 1 remains on screen. Second miss: open the notebook and highlight the counts, then `Next ▸`. |
| 3 | **Go to round 2 and lead with black 2.** / 2라운드로 넘어가 검정 2를 먼저 내세요. Close the notebook, tap `#bw-next` `▸ ต่อ`, choose 2 and tap `#bw-play`. Voice b5. | Submit `2` after advancing to round 2. Show `🤝 เสมอ` and the unchanged score, then the same leader at the start of round 3. The bot's number stays covered. Voice b7. | Another submitted tile is a miss (b6). Clear the practice pick without spending it. Second miss: highlight 2, show the scripted draw and same leader, then `Next ▸`. |
| Done | **Ready!** / 준비됐어요! `▸ Play` or `✕` returns to the lobby. Use `▸ Start` there when ready. | — | — |

Highlight and navigation taps (including selecting a tile or closing the notebook) are neutral until the named action is taken. During stage 3 the demonstration of a tie may advance its picture to round 3, with no change to the real game.

## Try it feedback captions

| Stage | First miss · English / Korean | Second miss · English / Korean |
|---|---|---|
| 1 | White goes up to 7. Find a higher tile.<br>흰 패는 최대 7이에요. 더 큰 패를 찾으세요. | Black 8 beats every white tile.<br>검정 8은 모든 흰 패를 이겨요. |
| 2 | Open 📓 before going on.<br>넘어가기 전에 📓를 열어 보세요. | The bot has ⚫ 5 and ⚪ 3 left.<br>봇에게 ⚫ 5장, ⚪ 3장이 남았어요. |
| 3 | Select black 2 and place it.<br>검정 2를 골라 내세요. | Black 2 ties here. The same side leads again.<br>이 예에서 검정 2는 비겨요. 같은 쪽이 다시 먼저 내요. |

## Try it voices (b1–b7)

| File | The teacher says |
|---|---|
| b1 | ลองเล่นเองนะคะ เลือกไพ่ที่ชนะไพ่ขาวได้แน่นอน แล้วกดลงค่ะ |
| b2 | ไพ่ขาวออกได้ถึงเลขเจ็ดนะคะ ลองหาไพ่ที่สูงกว่าเจ็ดค่ะ |
| b3 | ชนะรอบนี้แล้วค่ะ ลองเปิดสมุดด้านล่าง ดูว่าบอทเหลือไพ่แต่ละสีกี่ใบนะคะ |
| b4 | แตะแถบรูปสมุดใต้ปุ่มต่อก่อนนะคะ ตัวเลขบนแถบบอกจำนวนไพ่ดำกับไพ่ขาวที่บอทเหลือค่ะ |
| b5 | ปิดสมุดแล้วกดต่อค่ะ รอบนี้เราลงก่อน ลองเลือกไพ่ดำเลขสองแล้วกดลงนะคะ |
| b6 | มองหาไพ่ดำเลขสองในมือ แล้วกดลงอีกครั้งนะคะ |
| b7 | รอบนี้เสมอค่ะ คะแนนและคนลงก่อนจึงเหมือนเดิม พร้อมเล่นจริงแล้วนะคะ |

## Rules (checkable)

1. Both sides start with one each of 0–8, five black even and four white odd. A play uses one tile per side. In real Bot play the first leader is random, with no turn countdown.
2. The higher tile earns one point and leads next. Equal tiles earn zero points and keep the last leader. The game ends at 5 points or after 9 rounds, whichever comes first. Higher final score wins, and equal final scores draw.
3. `#bw-play` is disabled without a selection. `#bw-next` follows a nonfinal result. The round dots show win/loss/draw and the bot's colour. `#bw-nb` first appears after one resolved round and counts the bot's remaining colours after subtracting any face-down bot tile already committed.
4. On 🥄🥄🥄 `Hard 🧠` used tiles look unused, but tapping one shows `🧠 n ลงไปแล้ว` and clears selection. Notebook shows your played colours in place of numbers. This example uses Easy. The lobby explains memory mode.
5. The end view opens played opposing numbers only after the game ends. Reduced motion opens the whole played grid at once. Pass-and-play shows colours for both sides in its shared result between rounds.
6. The tutorial first opens paused. Skip, restart, reveal and the practice's fake progression reconstruct the same demo state. Only the real lobby's `▸ Start` starts a game. At 320/390 px and on iPad keep the real button and its caption both reachable, and let the notebook keep its own scroll without a second bottom action bar.

## Voices

Proposed `public/shadow-voice/a1…a9.mp3` and `b1…b7.mp3`, Thai teacher Kore, as in Mosaic. Music ducks while a voice plays. `🔈 Listen` is the engine's retry if audio needs another tap. Existing `t1…t4.mp3` belong to `📄 Rules`. Recording and version TBD after the owner's ✓.

## Scripts that drive it

- Current game `public/shadow.js` (`BW`, `bwOpen`, `playHtml`, `endHtml`, `tourHtml`) and `public/shadow-sound.js`. Proposed adapter `BW._demo` and `public/shadow-anim.js` on `public/game-tutor.js`. `public/shadow-online.js` continues to own rooms.
- Existing references `docs/features/shadow.md`, `mosaic-tutorial.md`, `house-tutorial.md` and `game-tutor.md`. Existing checks `scripts/shadow-qa.cjs`, `shadow-tour-qa.cjs`, `shadow-two-qa.cjs` and `game-tutor-qa.cjs` cover the rules, old tour, handoff privacy and shared controls. No tutorial-specific script has been written.
- Draft arithmetic checked in Node with the shipped `BW` module, fixed random inputs and a minimal DOM. The example reaches `5 : 2` after 8 rounds, the draw keeps the leader, the first notebook shows ⚫5/⚪3, and 8 alone beats every possible white opener.

## What usually lies

- The older rules tour shows 6 vs 3 as an illustration. During this demo, the opposing numbers never appear in pre-end captions, the caption title, sound cues, card text, tooltips, ARIA or hidden HTML. The demonstration of a draw leaves the tile face down too.
- B1 checks a guarantee against four possible values. Evaluating against the demo's actual white number would let a merely lucky choice pass. A wrong practice answer never advances or consumes a tile.
- If the notebook is already open, repainting B3 must still leave the notebook and `▸ ต่อ` individually usable. `⏭` / `↺` must rebuild the sheet, score, outcome and used tiles from the chosen step, even under reduced motion.
- Demo end buttons can share the real styling, with demo-only taps. `📤` never opens LINE or touches the clipboard. Demo completion never reaches `finish()`, the stats write or `GameLog.see` for a real round.

## Open for the owner

- **Try it depth.** Recommend the three stages above to teach certainty, the notebook and a tie. A shorter option ends after the notebook and keeps the tie in a6 only.
- **End action.** Recommend the Coach `▸ Play` returns to the lobby after a9 and practice. The only real start is `▸ Start` in the lobby. An alternative is the House Rule pattern: put `↺ อีกตา` on the practice end and drop the Coach Play there. Either way, keep one action that starts real play.
- **Scope.** Recommend teaching Bot on the first pass, with 📱 and 🌐 only in a9. A separate later lesson can cover the phone handoff or live-room timer. Actual 320 px fit, audio and button routing await implementation.

