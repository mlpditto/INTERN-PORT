# 🫘 Kidney Rescue · ไตกู้ภัย · 신장 구조대 (V101.574, sounds V101.580, music V101.586)

Game key `kidney` · the **22nd game** · K64.

Status: **owner "ทำต่อ" 2026-12-20 (via PO)**; PR open, waiting for the owner's "Merge". The content is prototype v2 from PO
(`C:\Users\HP\OpenBot\Shared\k64-kidney-rescue\kidney-rescue-proto-v2.html`), kept **word for word**. PO checked every answer by hand
against the sources: [kidney-rescue-sources.md](kidney-rescue-sources.md) (US label on DailyMed, KDIGO 2022, ADA/KDIGO consensus 2022,
ADA Standards of Care 2026). Already decided by PO and the owner: the 4 choices include "reduce dose" (not "reassess"), 1 dehydration /
sick-day case (answer "hold", sources C + L), 14 cases with 8 dealt per game, every answer has a source, and the start and result pages
carry a sources box with links. The Korean text shows its own on-screen note that a native speaker has not checked it yet. That note stays.

## How to get to it (user POV)

1. Games row (phone) / 🎮 Games (PC) / the PC 🎮 menu → **🫘 Kidney Rescue** (the last tile, after 🚨 CODE ICH). Hover: EN · TH · KO + `👥 1`, with the grey 👤 1 badge like 🎤 KARA-O. It opens at **LV.1**, as a learning game.
2. A full-screen sheet opens: a top bar with **✕ Back** (กลับ / 뒤로) and the game below it, in the site language (EN by default, TH when the site is in TH, KO in KR mode). The game's own **TH · EN · KO** buttons still switch it.
3. Start page (UI v2): the hero picture, the title, the intro, 4 rule chips (✅ right +10 · ⚡ speed up to +5 · 🔥 streak +2 · ⏱️ 15 s each), the full rules folded under 📋, the "fictional patients, not clinical advice" line and the **References** box (6 sources, each link opens in a new tab) → **Start**.
4. 8 random fictional patients, one at a time: context (new patient / already on metformin), **eGFR** in mL/min/1.73 m², and an event, with the patient picture beside the big eGFR number → pick 1 of 4, each with an icon (▶️ ⬇️ ⏸️ ⛔): **Start / continue same dose · Reduce dose and monitor kidneys more often · Hold temporarily · Do not start / stop**. 15 s each.
5. After each pick: right / wrong / time-up, the right choice turns green with ✓, a wrong pick red with ✗, the other two dim, the answer note, and its **source line**, then ▸ Next.
6. Result page: the win picture, a big score, a message, right count, the best streak, ▸ Play again, the References box again.
7. ✕ Back or Esc closes the sheet and returns focus to the tile.

## Rules (each line checked by `scripts/kidney-rescue-qa.cjs`)

K1. **Content lock.** The content block of `public/kidney-rescue.html` (from `/* Answer keys` to the UI v2 words: `A`, `REFS`, `T`, `S`) is prototype v2 word for word; the test pins its sha256 (`CONTENT_LOCK`, the same bytes as the reviewed page of V101.566) and a second sha256 of the whole page without `<title>` (`LOCK`, the UI v2 look). Review fixes 2026-12-20 (HP-Gemini-Reviewer): the script keeps the version in `document.title` instead of "(prototype v2)", and case 4's Korean reason uses "eGFR이" like its event line. Second review 2026-12-20 (Gemini Carbon): the answer buttons show ✓ / ✗ beside the colour, each source link says what it opens in the page language (with the reference in its label), and ▶ Play again clears the score bar (nothing moves on before ▶ Start). No drug text, answer, number or source changed. A change to any drug text, answer, number or source must go back to PO for the source check first.
K2. **The door.** Three doors (`#sch-kidney-btn`, `#gs-kidney`, `#u-kidney-chip`) call `kidneyOpen()`. GameLock: `NEED.kidney = 1` (LV.1), `ORDER` after `ich` (🚨 CODE ICH took game 21 first, V101.572), `SOLO.kidney = 1` (grey 👤 1 badge, no 🌐 / 🤖).
K3. **The sheet.** `public/kidney-rescue-open.js` adds `#kidneyModal` (role dialog, z-index 10000 like the game popups) with the ✕ Back bar (≥ 44 px) and an iframe `kidney-rescue.html?v=…&lang=th|en|ko`. The page behind does not scroll. Esc (also inside the game) or ✕ removes the sheet and gives focus back. While it is open the rest of the page is `inert` (aria-modal: Tab and screen readers stay in the sheet); closing gives it back. While it is open, christmas.js treats it like any game: music paused, no snow, no candy-cane tape, no "hold your photo" hint over it.
K4. **The data** (from the page itself): 14 cases, choices `go · reduce · hold · stop`, every case has a TH · EN · KO event and answer note and a source, and every choice is the right answer in at least one case. 6 references with https links. 8 different cases per game.
K5. **A whole game** (right / time-up / wrong feedback with the note and its source, the result page with the sources box).
K6. **Fit** at 320 / 390 / 768 / 1024 in TH · EN · KO (start, play, feedback): nothing sideways, every button ≥ 44 px.
K7. **No network, no saved data, no page error.** The page loads nothing and writes nothing (V101.580: except the 🔊 choice, K9): no score, no `game_plays`, no Top 5, no pts / beri (the 💊 games give no rewards, owner 2026-12-04).
K8. **UI v2** (owner 2026-12-20: "เกมดูขาดสีสัน ทำภาพจาก AI มาเสนอ UI ด้วยครับ" → mockup v2 → "UI ดีขึ้นมากครับ" → "ok"): cream page `#fffaf0`, sea-green bar `#0b7476` (the sheet bar a shade darker), orange main buttons `#d9452f` (white text, 19 px bold), the three AI pictures (Nano Banana 3, no text in them) as small webp files under 40 KB each (`kidney-rescue-hero.webp` 720×406, `-patient.webp` 192×192, `-win.webp` 320×320), 4 rule chips with the full rules kept, an icon on every choice, ✓ / ✗ and the rest dimmed, a big score and the best streak. The mockup's eGFR colour bar is **left out** until a pharmacist sets its cut-offs. The new words (chips, "Full rules", "Best streak") sit outside the content block and carry no drug content.
K9. **Sounds** (V101.580, owner 2026-12-22: "ขาดเสียง เมื่อตอบผิด หรือถูก"): a short rising chime on a right answer, a low buzz on a wrong pick and on ⏱ time up.
   Made with Web Audio in the page (no sound files, no paid voice, no TTS), quiet next to the site music. **🔊 / 🔇** at the right of the score bar turns them off and on;
   this device remembers it (`localStorage kidneySound = 'off'`, the page's only saved value). Phones play sound only after a tap, so **▶ Start** (and 🔊) wakes the sound;
   the time-up buzz then plays without a tap. The button name is TH เสียง · EN Sound · KO 소리, 44 px.
K10. **Music** (V101.586, owner 2026-12-22 picked **B `bgm-b-brisk-rescue`**: 124 BPM, a 15.5 s loop made on our own machine, no licence): `public/assets/sounds/kidney-bgm.mp3`,
   the owner's file unchanged (it loops cleanly: both ends at zero; re-encoding would add a gap). It starts on **▶ Start** and loops. It measures −18.5 LUFS, 5.8 dB louder than
   the other games' music (−24.3 LUFS at GameKit's 0.25), so it plays at **0.13** (as loud as theirs) and dips to **0.04 for 0.6 s** under each right / wrong sound (K9).
   The same **🔊 / 🔇** stops music and sounds together (one control, `kidneySound`). It pauses while the app is in the background (`visibilitychange`) and stops when ✕ closes the sheet.

## Not in this version

- No score saving, Top 5 or history row (the prototype has none. Add it later only if the owner asks).
- No separate music switch: 🔊 / 🔇 controls music and sounds together.
- The site's EN / TH toggle is read when the sheet opens. Switching the site language while the game is open does not change the game (use its own buttons).

## Files

- `public/kidney-rescue.html`: the game (prototype v2 content, UI v2 look).
- `public/kidney-rescue-{hero,patient,win}.webp`: the UI v2 pictures (from the owner-approved mockup, resized and compressed).
- `public/kidney-rescue-open.js`: the sheet.
- `public/index.html`: the 3 doors and the script, version V101.574 (V101.580: the sounds, `kidney-rescue-open.js?v=`).
- `public/game-lock.js`: LV.1, order, solo badge.
- `public/christmas.js`: `kidneyModal` added to the quiet / no-snow lists.
- `docs/features/kidney-rescue-sources.md`: PO's source check (copied as is).
- `docs/features/img/kidney-rescue-*.png`: PO's QA shots of v2 (the old dark look, before UI v2).
- Tests: `scripts/kidney-rescue-qa.cjs` (new). The lists of games are updated in `games-row-qa`, `games-section-qa`, `game-lock-qa`, `game-names-qa` and `christmas-snow-music-qa`, plus the tile count of 22 in each game's own qa.
