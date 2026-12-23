# 🎓 GameTutor — the shared step-by-step tutorial engine (V101.462)

Plan "ทุกเกมมีสอนเล่นแบบ step by step" (owner 2026-12-04: "แต่ละเกมต้องมีสอนเล่นแบบ step by step ด้วยนะครับ"), step 0. The three animated tutorials that already existed (🃏 `liar-anim.js`, 💰 `sealed-anim.js`, 🌙 `midnight-anim.js`) each carried the same ~150 lines: the voice queue, the caption box, the controls, ▶ Start tutorial, the highlight, ▸ Try it. That machinery now lives once in `public/game-tutor.js` (`window.GameTutor`); a game writes only its *script* and its scenes.

Used by: 💰 Sealed Bid (`sealed-anim.js`, migrated as the proof — same behaviour, see below), 🧊 Count Fast (`count-anim.js`, [count-tutorial](count-tutorial.md)). 🃏 and 🌙 are unchanged for now (later PRs may move them).

## What the engine does

- **A · the demo:** a list of steps; each has voice lines, a caption (English on screen with the Thai line under it since V101.521; Thai + Korean also on hover) and a scene name. One line ends → the next line → after the last line of a step, 0.7 s, then the next step. A line the phone refuses to play (no gesture yet, no file) waits `1.2 s + 45 ms × the Thai caption's letters` instead, so the steps still move. **V101.474 (owner "กดบทสอนแล้วไม่มีเสียงสอน")**: the refusal also paints a bright **🔈 Listen** button on the bar — the tap (a fresh gesture, which unlocks autoplay) replays that line and the step walks on when it ends; the silent timer stays as the fallback if the player never taps, and ✕ / ⏭ / ↺ / the next line clear the button. The last step waits on ▸ Play / ▸ Try it.
- **Never plays by itself** (owner rule V101.460, 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): `start()` opens paused on step 1 — the first picture, class `still`, no voice, no timers — with a big **▶ Start tutorial**, 📄 Rules and ✕. `begin()` is that tap and plays the first voice inside it (iPhone / LINE). ⏸ while waiting = the tap.
- **The caption box:** the speaker badge (🎓 Coach, or what the game's `who()` says), the caption, the Thai subtitle, the step dots, ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕, and on the last step ▸ Play + ▸ Try it.
- **The highlight:** `T.hl(selector)` puts `<prefix>-hl` (a glowing outline) on an element of the real screen.
- **Music:** `host.duck(true)` while a line plays, `duck(false)` after (the game keeps its own music, 0.25 → 0.08).
- **Reduced motion:** class `still` on the tutorial (the game's CSS stops its animations there); the same captions and voices.
- **Seen flag:** ✕, ▸ Play, 📄 Rules and the game closing it write `<seen> = '1'`. `first()` starts it only when the flag is not set.
- **B · ▸ Try it:** stages the player does himself. A stage says what to do (caption + voice); the player's own taps on the real screen come to the stage's `tap(kind, value, T)`: `true` = right → the next stage; `false` = wrong → the hint caption + its voice; nothing = a neutral tap (typing, moving a bid). A stage with `reveal` shows the answer after the **2nd wrong try** (caption + `reveal.show(T)` changes the screen) with a **Next ▸**; a stage without `reveal` keeps hinting. The `end` stage shows ▸ Play.
- **The Thai subtitle (V101.521,** owner 2026-12-11: "ในบางเกม มี sub ขึ้นตอนสอนด้วยดีไหมครับ", mockup A): `cap[1]` is on screen under the English caption as `<prefix>-sub` (`lang="th"`, smaller, the theme's `ink` colour, 70 % → 100 % with class `say` while a voice line plays). The teacher speaks Thai and a phone has no hover, so a player with the sound off could not read Thai before. Demo steps, Try-it stages, hints and reveals all get it; an empty Thai line shows nothing. Only `signal-anim.js` changed with it (its lean bar is its own flex row: the Thai line keeps its own line on a phone and sits beside the caption in the one PC row).

## API

```js
window.XXAnim = GameTutor.create({
  name: 'XXAnim', pre: 'xxa', scope: '#xxModal',   // the global the buttons call · the id/class prefix · the popup (CSS)
  dir: 'xx-voice/', seen: 'xxAnimSeen',            // voice files dir + 'a1.mp3' · the localStorage flag
  host: () => XX._demo, ready: () => true,         // the game's hook (below) · false = no tutorial
  steps: [{ say: ['a1', 'p1'], cap: [en, th, kr], scene: 'deal', fx: 'xxa-pop' }, …],
  stateAt: (k) => state,                           // the demo state at the start of step k (⏭ / ↺ land on the same picture)
  view: (state, T) => html,                        // the real screen drawn from it
  enter: (k, T) => {}, beat: (line, T) => {},      // step k starts playing (T.later(ms, fn) timers) · after a voice line
  mark: (T) => {}, who: (T) => '🎓 Coach',         // highlights after painting · the speaker badge
  rules: () => XX.tour(),                          // 📄 Rules: the one-page rules (its ✕ returns through host.render)
  cls: { go, back, endrow }, theme: {…}, css: '…', // the game's button classes, caption-box colours, extra CSS
  skip: 'Skip' | (lang) => 'ข้าม' | 'Skip',        // optional (V101.540, ♟ first): words on the leave button instead of ✕ (aria-label stays)
  lang: () => 'th' | 'en',                         // optional (V101.540, ♟ first): ONE language. th = the Thai caption only (cap[1]),
                                                   // en = the English caption only (cap[0]); no stacked sub line; every engine button
                                                   // (▶ Start tutorial, 📄 Rules, ▸ Play, ▸ Try it, Next ▸, 🎓 Coach, ARIA) in that language.
                                                   // voiceLang: 'th' (default with lang) = the voice is Thai: in en mode NO voice plays,
                                                   // each line waits the reading pause (1.2 s + 45 ms a letter of the shown caption)
                                                   // and no 🔈 Listen. Without lang: exactly as before (English + Thai sub, voice always).
  tryIt: { state: (T) => state, stages: [{ cap, say, fx, enter(T), tap(kind, v, T), hint: { cap, say }, reveal: { cap, say, show(T) }, end }] }
});
// → start() · first() · begin() · tryIt() · tryNext() · stop(quiet) · pause() · next() · restart() · rules() · active()
//   test hooks: _i() _try() _hints() _miss() _shown() _paused() _wait() _played() _steps _st()
```

`T` (what the callbacks get): `st() i() tri() line() speaking() paused() wait() shown() miss() scene() fx(v) paint() cue(k) hl(sel) later(ms, fn) reduced()`. A caption may be a function of `T` (a computed answer).

The game's host (`XX._demo`): `set(d)` (paint `d.html()` while `d` is set, call `d.after()` after painting), `render()`, `duck(on)`, `put(k, v)`, `resume()` (✕ / ▸ Play: back to the lobby or the round in progress), optional `cue(k)`. While the tutorial is open the game sends its own buttons to `d.tap(kind, value)` and does not start a game or log one.

## How to add a game

1. Write the script (steps + captions + what moves + the Try-it stages) in `docs/features/<game>-tutorial.md` → **the owner approves it** before any voice is made.
2. Voices: Thai, Google Cloud TTS Gemini `gemini-2.5-flash-tts`, teacher **Kore** (players **Puck**), normalised to about −16 LUFS, 24 kHz mono 64 kbps → `public/<game>-voice/a1…, b1…` (the generator script is kept with the agent's tools, e.g. `count-anim-voice.cjs`; the token comes from `gcloud auth print-access-token` at run time and is never written down).
3. In the game: a `_demo` host, `if (demo) return demo.tap(…)` in the buttons the tutorial uses, `render()` paints `demo.html()` and calls `demo.after()`, no game log while `demo` is set, the first open `XXAnim.first()`, ❓ `XXAnim.start()`, close → `XXAnim.stop(true)`, an invite link → `stop(true)`.
4. `public/<game>-anim.js` with `GameTutor.create({...})`; load it after `game-tutor.js` and the game's file.
5. QA `scripts/<game>-tutorial-qa.cjs`: paused start, the tap plays a1, steps with voices, ❓, 📄 Rules, Try it right / hint / reveal, 320 / 390 px, iPad.

## 💰 Sealed Bid moved onto it (the proof)

`sealed-anim.js` kept its demo game, steps, captions, beats, step timers, highlights, speaker badge and its Try-it logic (now 4 stages with `tap`), its colours (now `GameTutor.THEME`) and its own CSS (deal / pop / flip, what is inert in the demo). Everything else is the engine. `sealed.js` is not touched. Proof: `sealed-anim-qa`, `sealed-try-qa`, `sealed-qa` and `sealed-online-qa` pass unchanged; a before / after snapshot of 17 states (waiting, the 7 steps, ⏸ / ▶, the 4 Try-it stages and both hints) gave the same HTML, the same voices in the same order, the same state flags and 0 changed pixels in the popup.

## QA

- `scripts/game-tutor-qa.cjs` — the engine alone on a blank page with a fake game: paused start (3 s, no voice), the tap plays a1, the queue (line → line → beat → 0.7 s → step), step timers, ducking, ⏸ ▶ ⏭ ↺ 📄 ✕ + the seen flag, `first()`, ▸ Play / ▸ Try it, Try it right / hint / 2nd wrong = answer + Next ▸ / no reveal = keeps hinting, a refused voice = 1.2 s + 45 ms a letter, V101.474 refused → 🔈 Listen replays the line (no double advance) then walks on, reduced motion, CSS once.
- `sealed-anim-qa`, `sealed-try-qa` (Sealed), `count-tutorial-qa` (Count Fast).
