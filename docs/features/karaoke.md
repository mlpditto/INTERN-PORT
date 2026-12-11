# 🎤 KARA-O · fill the missing word of a drug song on the beat (V101.519)

Name: **KARA-O** since V101.520 (owner 2026-12-11: "Rx Karaoke เปลี่ยนชื่อ เป็น KARA-O"); shipped as Rx Karaoke in V101.519. Thai name คาราโอเกะยา stays.

Status: **approved by the owner 2026-12-11** ("อนุมัติ เริ่มเขียนโค้ด"), with the lyrics v2 (GM-Reviewer) and the owner's fact-check picks (F1-5 ยาน้ำแขวนตะกอน, F2-6 เป็นซ้ำ, F2-7 keep the line + the 1669 note). 2026-12-11: owner accepted 5 design changes (Hard by knowledge K4–K6, 3-2-1 cue K6, beat bar K9, two-layer end + Missed only K11, resume drift in "What usually lies"). Owner request 2026-12-10: "อยากได้เกมแนว Karaoke".
Owner picks 2026-12-10: **fill in the lyrics** (no microphone) · **solo first** (a 🌐 friends room = later).
Song content: no answer yet, so the draft uses the recommended default: **original songs that help remember drug facts**.

**Originality line:** every song is new (our own words, our own music). No real song, melody, artist, lyric or karaoke brand is used or copied.
Nothing is recorded: the game never asks for the microphone.

## How to get to it (user POV)

1. Games row (phone) / 🎮 Games (PC) → **🎤 KARA-O** (opens at **LV.2**, after 🪨; locked doors show what they need, as every game). The tile carries a grey **👤 1** badge (solo), so like every other door it says how many play; hover: EN · TH · KR + `👥 1`.
2. The first open shows the one-page ❓ tour (silent until 🔈 Listen), then the lobby.
3. Lobby: 🏆 Top 5 of the picked song · the song list (title, topic, length, ⭐ my best) · 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard · ▸ Start.
4. The song plays (music only, no singer: it is karaoke). The lyrics show 2 lines at a time; the word being sung lights up in time with the music.
5. Some words are blanks `____`. When the line with a blank comes up, word buttons show under the lyrics. A **3 · 2 · 1** count lights on the blank on the last 3 beats. Tap the right word **before the music reaches the blank**.
6. Right → the word fills in green, ✓ cue, combo +1. Wrong or too late → the right word fills in red (so the line is still learned), ✗ cue, combo back to 0.
7. The song ends → **first layer:** the score, `✓ n / N`, the best combo, ⭐ my best · 🏆 Top 5 · ⬅ Games · ↻ Play again. **Second layer (tap 📜 Missed words):** only the lines with a ✗ / ⏱ blank, right word shown, and **↻ Missed only** to practise just those lines.

## Rules (each line checked by a script)

K1. **Solo.** One player, no bots, no seats. Nothing waits for anyone else.
K2. **Songs at launch: 3**, each 60–90 s, 8 lyric lines, Thai lyrics (a drug name may stay in English). Each song has a topic (e.g. paracetamol dose, antibiotics: finish the course, drugs not to take together). More songs later = data only, no code change.
K3. **Every lyric line is a drug fact checked before it ships** (the multi-model fact check with sources, then the owner or a pharmacist reads every line). A song that fails a line does not ship.
K4. **Blanks per song:** Easy **4** · Medium **8** · Hard **8**. Each blank hides one key word (a number, a drug name, a do / don't word), never a filler word (not "ดู", "ให้", "กัน"). **Hard is harder by knowledge, not by speed:** at least **3** of its 8 blanks hide a two-word phrase (e.g. "ก่อนอาหาร", "ให้ครบ"), shown as one button.
K5. **Choices:** Easy **3** buttons · Medium **4** · Hard **4**. The wrong choices are words of the same kind (a time for a time, a drug for a drug), so the answer is not given away by its shape. **Hard:** every wrong choice differs from the answer by one detail only (e.g. "ก่อนอาหาร" vs "หลังอาหาร").
K6. **When the buttons show:** every level, when the line with the blank starts (no "late buttons" level: 2 s is too short to read on a 320 px phone). **3-2-1 cue:** the blank shows 3 · 2 · 1 on the last 3 beats before it is sung (from the song's BPM); with 🔊 on, a soft tick per count.
K7. **The window closes when the music reaches the blank.** No answer by then = ⏱ late = wrong. Only the first tap counts.
K8. **Points:** right = **100 + 10 × combo before this answer** (combo cap 10, so at most 200 a blank). Wrong / late = 0 and combo = 0.
K9. **The music is the clock.** The lyrics follow the song's real play time, not a separate timer, so a slow phone cannot drift. 🔇 mutes the music but the song still runs silently and the lyrics still move, and a **beat bar** under the lyrics pulses on every beat, so a muted song never looks frozen.
K10. **❓ during a song pauses the music and the lyrics;** closing ❓ goes on from the same place. Leaving the popup (✕ / ⬅) ends the song with no score.
K11. **End screen, two layers.** Layer 1: score, `✓ n / N`, best combo, ⭐ my best for this song + level (this phone), 🏆 Top 5, ⬅ Games · ↻ Play again on one row, and 📜 Missed words (hidden when every blank is ✓). Layer 2 (📜): only the lines with a ✗ / ⏱ blank, each with the right word and, when the song data has one, a short safety note under it (e.g. swelling of the face / trouble breathing → call 1669 now; the note is fact-checked like a lyric line, K3), ⬅ back to layer 1, and **↻ Missed only**: plays just those lines (music from each line's start), same rules, **practice: no score, no ⭐, no 🏆, no log**.
K12. **Logging and 🏆:** one `game_plays` doc per finished song (`game: 'karaoke'`, `mode: '<song>-l<level>'`, score, right count, combo); 🏆 Top 5 = the best score **per song + level**. A song left early is not logged.
K13. **Phone first:** lobby, song screen and end screen fit 320 px with no side scroll; word buttons ≥ 44 px high; the two lyric lines never jump when a word lights.
K14. **Words:** English on screen like the other games; every hover title is English · Thai · Korean. The lyrics themselves are Thai.

## Files (planned)

- `public/karaoke-songs.js` — the songs as data: title, topic, music file, and every word with its time in the song (ms) and which words are blanks + their wrong choices per level.
- `public/karaoke.js` — the game on the 🧰 game kit (popup, 🔊 / ❓ / ✕, tour, end row, 🏆, GameLog).
- `public/karaoke/<song>.mp3` — the music (no voice), mono, loudness −16 LUFS like the BGM files.
- `game-lock.js` (LV.2), the 3 tiles in `index.html`, `firestore.rules` (`game_plays` list, deploy), `functions/game-top-rank.js` (deploy: the `gameTop` callable), `game-top.js` (the board's header line), season quiet (`christmas.js`), patch notes.
- `scripts/karaoke-music-gen.py` — makes the 3 backing tracks on the songs' own beat grid (BPM, intro, 4 / 3 bars a line, outro), so the music and the word times come from the same numbers. **Placeholder tracks**: the owner listens before ship; a better arrangement can replace a file as long as it keeps the grid.

**The ❓ tour voice:** `public/karaoke-voice/t1…t6.mp3` — 🔈 Listen reads the 6 Thai tour lines (Botnoi Voice V4, voice Ava, 24 kHz mono, about −16 LUFS; owner listened and approved 2026-12-11). It is not the teacher voice Kore of the other games: the owner asked for Botnoi here.

**Not in V101.519 (later, owner told):** the admin 🎮 chip / plays view (`game-admin.js`, V102.x is CC-INT-ADMIN's) — the plays are logged from day one, the admin view follows in an admin PR.

## Scripts that drive it

- `scripts/karaoke-songs-check.cjs` — K2 K4 K5: every song has 8 lines, 60–90 s, a BPM, word times rising and inside the music length, the right blank count per level, Hard has ≥ 3 two-word blanks, no blank on the filler-word list, the wrong choices are unique and not the answer.
- `scripts/karaoke-songs-check.cjs` also checks K3's trace: every line carries its fact id, and the 1669 note sits on course line 7.
- `scripts/karaoke-qa.cjs` (kit harness, fake Audio with a controllable clock) — K1 K6–K14: lyrics follow the audio time, buttons at line start on every level, 3-2-1 on the last 3 beats, window closes at the blank, points + combo, ❓ pauses and resumes from the audio time, 🔇 still runs with the beat bar pulsing, ✕ = no log, end layer 1 / layer 2, ↻ Missed only plays only missed lines and writes no `game_plays`, one `game_plays` for a full song, 320 px.
- Plus the 19th tile in every QA script that counts the game tiles (`game-lock-qa`, `game-names-qa`, `games-row-qa`, `games-section-qa`, `game-patch-check`, …).

## What usually lies

- **"The lyrics are in time."** A test with a fake clock proves the code follows the audio time; it does not prove the word times match what the ear hears. The owner listens to every song once with the lyrics before it ships.
- **Sound in LINE.** Phones block sound until a tap: the song starts from the ▸ Start tap. A real phone in LINE is still the only proof.
- **The drug facts.** A song that sounds fun can still teach a wrong dose. K3 is a gate, not a nice-to-have.
- **Pause, then resume.** After ❓ or a phone call / app switch, some phones restart the audio a little off from where it stopped, and lyrics that follow a saved time drift from the music. The lyrics must re-read the audio's own time on every frame after resume (K9); the QA fake clock cannot show the real drift, so test a ❓ pause on a real phone in LINE.
- **Hard by knowledge.** If Hard feels like Medium, the fix is closer wrong choices (K5) in the song data, not a faster timer.

## Later (not in this PR)

- 🎬 step tutorial: shipped in V101.522 ([karaoke-tutorial](karaoke-tutorial.md), `public/karaoke-anim.js` on game-tutor.js).
- 🌐 friends room (everyone answers the same blank at once) · 🎙 sing-into-the-mic mode, only after a mic test in LINE on real phones · more songs.
