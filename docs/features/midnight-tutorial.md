# 🌙 Midnight Market · animated tutorial + ▸ Try it (V101.445)

The same kind of tutorial as 💰 Sealed Bid (`sealed-anim.js`, V101.439) and 🃏 Liar's Ledger (`liar-anim.js`, V101.433): a short demo acted out on the REAL game screens by bot players while a teacher voice explains, then a guided turn where you make the key moves yourself. The old one-page tour (5 lines, 🔈 Listen, `t1…t5.mp3`) is unchanged and is the 📄 Rules button.

Files:
- `public/midnight-anim.js` (`window.MMAnim`): the steps, the scripted heists, the captions, the voices, the caption box and its CSS.
- `public/midnight.js`: the hooks — `MM._demo` (`set`, `view`, `render`, `cue`, `get`, `put`, `resume`), `MM.help` (❓), the first-open check, and the game's taps (`pick`, `peek`, `swap`, `next`) go to the tutorial while it is on.
- Voices: `public/midnight-voice/a1…a7.mp3` (teacher), `p3 p4 p5.mp3` (players), `b1…b5.mp3` (Try it). Google Cloud Text-to-Speech, Gemini TTS `gemini-2.5-flash-tts`, Thai; teacher **Kore**, players **Puck**; normalised to about −16 LUFS, 24 kHz mono 64 kbps (the same as `sealed-voice/`). The tour files `t1…t5.mp3` are not touched.
- 🎵 Music (owner pick `midnight-a2`, our own synth loop, 19.2 s): `public/assets/sounds/midnight-bgm.mp3`, played by `midnight.js` exactly as 🃏 `liar.js` plays `liar-bgm.mp3`.

## How to get to it (user POV)

- The first time you open 🌙 Midnight (games row, PC 🎮 menu or the Games section) it opens on step 1 and waits for ▶ Start tutorial (V101.460).
- ❓ in the game header opens it again (waiting for ▶ Start tutorial), at any time, also during a heist (the heist waits and goes on afterwards).
- 📄 Rules in the caption box opens the one-page tour; ▸ Start or ✕ there comes back to the tutorial.
- A friends-room link (`?mm=<code>`) goes straight to the 🌐 Friends tab; the tutorial does not play.

## Rules

- Shown on its own once per device: ✕, ▸ Play or 📄 Rules set `mmAnimSeen` in localStorage (as `sbAnimSeen` / `llAnimSeen`); closing the game while it plays also sets it.
- 7 steps, each with a caption (English, Thai + Korean on hover) and its voice. One voice ends → the next plays → the next step (0.7 s pause). The last step waits.
- Controls in the caption box: ⏸ / ▶ (▶ says the step again) · ⏭ next step · ↺ from the top · 📄 Rules · ✕ skip. On the last step: ▸ Play and ▸ Try it.
- The round badge on the caption box names who is speaking, on one short line (fits 320 px): `🎓 Coach` for the teacher, `🤖 Cat` for the bot line p3, `🗣 You` for your own lines p4 / p5; `🎓 Coach` throughout Try it.
- The game's own buttons on the demo screens do nothing (no real game starts, no game_plays row). No 🧭 Coach, no ▸ Heist 2, no ↻ Again in the demo.
- Reduced motion: no movement, the same captions and voices.

## Tap to start (V101.460)

Since V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ") the animated tutorial **never starts by itself**. Every start — the first open (`mmAnimSeen` not set yet) and ❓ — opens **paused on step 1**: the first picture of the real screen, still (no deal / flip / glow movement), no voice made, no timers, the step stays 1. The caption box shows step 1's caption, 📄 Rules, ✕ skip, and a big **▶ Start tutorial** (Thai + Korean on hover: เริ่มสอน · 튜토리얼 시작). That tap starts it exactly as before (step 1's movement and voice, then voice → next step); the first voice is played inside the tap, so iPhone / LINE allow the sound. After that nothing changed: ⏸ / ▶, ⏭, ↺ (plays at once — the user has already tapped), ▸ Try it. ⏸ / ⏭ / ↺ called while waiting also start it. Reduced motion waits for the tap too. 📄 Rules while waiting comes back still waiting. The `mmAnimSeen` rule is unchanged (the first open still shows the tutorial). Code: `MMAnim.start()` opens waiting, `MMAnim.begin()` is the tap; QA `scripts/midnight-anim-qa.cjs` checks: opened → no voice, step 1 for 3 s with the scene unchanged, ▶ Start tutorial / ✕ / 📄 Rules shown, the tap plays a1 inside it — on the first open, on ❓, and with reduced motion.

- 🎵 Background music, the same as 🃏 Liar's Ledger: it starts when the game opens (that tap is the gesture phones and LINE need), loops, volume 0.25, ducked to 0.08 while any voice speaks (the tutorial, Try it, the 🔈 Listen tour), back to 0.25 after. 🔇 in the game header stops it and is kept (`mmSound`), 🔊 starts it again; a hidden page pauses it and it comes back; ✕ closing the game stops it. It plays the whole time the game is open (lobby, heists, 🌐 rooms), not only in the tutorial.
- 4 seats: You, Fox, Owl, Cat; your 🤝 buddy is Cat. V101.445 the game's 🤖 are character names (owner): Fox, Owl, Cat, Raven, Bat, Weasel (Thai จิ้งจอก, นกฮูก, แมว, อีกา, ค้างคาว, เพียงพอน), same pixel faces as before; at < 360 px the seat names are 10 % smaller so "Weasel" fits 7 seats.

| # | Screen | Caption (EN) | Teacher / player (Thai) | What moves |
|---|---|---|---|---|
| 1 | table, Fox's turn | One hidden card each · you see only yours · 3 at the 💼 Buyer, 1 in the 🗑 Bin | a1 ทุกคนได้ไพ่คว่ำคนละหนึ่งใบ เห็นได้แค่ใบของตัวเอง อีกสามใบอยู่ที่นายหน้า และอีกหนึ่งใบอยู่ในถัง | cards dealt; your 🖼 3, the 💼 and 🗑 marked |
| 2 | table, queue marked | Everyone must swap twice: ➡ in turn, then ⬅ backwards · all see who swapped, never the card | a2 ทุกคนต้องสลับไพ่สองครั้ง ครั้งแรกเรียงตามคิว ครั้งที่สองย้อนคิว ทุกคนเห็นว่าใครสลับกับอะไร แต่ไม่เห็นหน้าไพ่ | Fox ↔ 🗑 |
| 3 | table, turn box marked | 📡 Tracker = minus · only to a player · Owl took it from Cat, so Cat gets +3 | a3 เครื่องติดตามมีแต้มติดลบ ถืออยู่ต้องสลับกับผู้เล่นเท่านั้น นกฮูกมาสลับเอาเครื่องติดตามไปจากแมว แมวจึงได้บวกสามทันที · p3 (Cat) ขอบใจนะนกฮูก ได้บวกสาม! | Owl ↔ Cat (📡 Cat +3), then Cat ↔ Fox |
| 4 | your turn, swap 1 of 2, 45 s | Your turn · tap a card, then ⇄ Swap · ⏱ 45 s, time out = auto swap | a4 ถึงตาเรา แตะไพ่ใบที่จะสลับ แล้วกดสลับ มีเวลาสี่สิบห้าวินาที ถ้าหมดเวลา ระบบสลับให้เอง · p4 (You) ฝากภาพศิลปะไว้ในถังก่อน! | you tap 🗑, ⇄ Swap → you hold 🪙 4, the 🗑 wears your 🖼 3 tag |
| 5 | your turn again, ⬅ swap 2 of 2 | ⬅ Your turn again · 👁 Peek once a game: 💼 2 is 🖼 · take your 🖼 3 back from the 🗑 | a5 ครั้งที่สองย้อนคิว ถึงตาเราอีก แอบดูไพ่ของนายหน้าหรือถังได้เกมละหนึ่งครั้ง ใบที่สองเป็นภาพศิลปะ นายหน้าต้องการศิลปะ · p5 (You) งั้นเอาคืนมา! | 👁 on, 💼 2 = 🖼 1, tap 🗑, ⇄ Swap → 🖼 3 back |
| 6 | 📊 the reveal | All cards turn · your card = its number × the 💼 cards of its kind: 🖼 3 × 2 = 6 · 📡 is minus | a6 จบรอบ เปิดไพ่ทั้งหมด ไพ่ของเราได้แต้มตามเลข คูณจำนวนใบชนิดเดียวกันที่นายหน้ามี ศิลปะเลขสาม คูณสอง ได้หกแต้ม ส่วนเครื่องติดตามได้ติดลบ | Cat +7 (🪙 4 × 1 + 3), You +6, Fox 0, Owl −3 |
| 7 | the result | 🤝 A secret buddy: final = your total × your buddy's · 3 heists · the most wins · your turn to play! | a7 ทุกคนมีคู่หูลับหนึ่งคน เล่นสามรอบ แต้มสุดท้ายเท่ากับแต้มรวมของเรา คูณแต้มรวมของคู่หู มากที่สุดชนะ พร้อมแล้ว ไปเล่นกันเลย | You 14 × Cat 12 = 168 · 🏆 You win |

▸ Try it (your second swap of a heist; you parked 💎 6 in the 🗑 on your first; you now hold 🪙 3):

| # | You do | Voice | A wrong tap |
|---|---|---|---|
| 1 | 👁 Peek, then 💼 1 → it is 💎 5 | b1 ลองเองบ้าง ถึงตาสลับครั้งที่สองของเรา ก่อนสลับ กดแอบดู แล้วแตะไพ่นายหน้าใบแรก | a card before 👁, or another 💼 / 🗑 → b2 ยังไม่ใช่ กดปุ่มแอบดูก่อน แล้วแตะไพ่นายหน้าใบแรก (the peek is not used) |
| 2 | tap 🗑 (its 💎 6 tag), then ⇄ Swap → the cards turn | b3 นายหน้ามีเพชร เราฝากเพชรเลขหกไว้ในถัง แตะถัง แล้วกดสลับ เอาคืนมา | ⇄ Swap with any other card → b4 ลองแตะถังที่มีป้ายเพชรหก แล้วค่อยกดสลับ (nothing swapped) |
| 3 | ▸ Play → the lobby | b5 เก่งมาก เพชรหก คูณหนึ่ง ได้หกแต้ม จำไว้เสมอว่าไพ่ไปอยู่ไหน พร้อมเล่นจริงแล้ว | — |

✕ in Try it skips it (and also ends the tutorial for good).

## Scripts that drive it

- `midnight-anim-qa` — first open = the tutorial on the real table; 7 steps; captions TH + KR on hover; the speaker badge for every voice (🎓 Coach / 🤖 Cat / 🗣 You, one line at 320 px); voices a1 a2 a3 p3 a4 p4 a5 p5 a6 a7 in order (one ends → the next) with the state moving as they say; the reveal rows and the result; ⏸ / ▶ / ⏭ / ↺; 📄 Rules and back; ✕ = `mmAnimSeen` and the next open is the lobby; ❓ replays it and a real heist is untouched; the demo buttons start nothing; the music: `midnight-bgm.mp3` starts on the open, loops, 0.08 under a voice and 0.25 without, 🔇 / 🔊, hidden page, ✕ close, no other sound file; `applyTabDeepLink(?mm=1234)` shows the Friends tab with no tutorial and no voice; reduced motion; 320 px nothing sideways.
- `midnight-try-qa` — ▸ Try it (badge `🎓 Coach`): the hints (a card before 👁, the wrong 💼, ⇄ with Fox) with b2 / b4 and nothing used or swapped; 👁 💼 1 = 💎 5; 🗑 + ⇄ Swap → 💎 6 × 1 = +6, b5; ▸ Play → lobby, `mmAnimSeen`; ✕ skips; 320 px.
- `midnight-qa`, `midnight-coach-qa`, `midnight-online-qa` seed `mmAnimSeen` so they still see the one-page tour / the lobby first.

## What usually lies

- The demo states are built by `stateAt(k)` from a fixed deal and a list of real `MidnightRules.swap` calls, not from a seed: if the rules file changes how a swap, a 📡 bonus or the reveal works, the captions ("🖼 3 × 2 = 6", "Cat +3") can silently stop matching the screen. `midnight-anim-qa` checks the reveal rows and the result line; read them first when it fails.
- The tests replace `Audio` with a fake that never ends on its own, so they cannot hear the files: a wrong or garbled voice line passes. Listen to new mp3s once by ear.
- A friends link starts and stops the tutorial in the same tick (the Sealed Bid pattern: `MM.online(1)` stops it), so it also sets `mmAnimSeen` — a player who first arrives through a link will not see it on its own later; ❓ still plays it.
- The music is checked through a fake `Audio` too: the tests prove when it plays and at what volume, not how it sounds or that the loop point is seamless. `midnight-qa` / `midnight-try-qa` run with `mmSound` off, so only `midnight-anim-qa` covers it.
- The step timers (Fox's swap, Owl's 📡 swap, 👁 on, 💼 2 looked at) only run while the step is playing; ⏸ then ▶ redoes them through the voice beats, so the picture is the same either way — but a screenshot taken mid-step depends on the waits.
