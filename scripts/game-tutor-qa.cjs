// V101.462 🎓 GameTutor (public/game-tutor.js), the shared step-by-step tutorial engine, on its own: a blank page, a fake game (host)
// with 3 steps and 3 Try-it stages, a fake <audio> the test ends by hand. Proves: start() opens PAUSED on step 1 (no voice, no timer,
// 3 s later the same) with ▶ Start tutorial · ✕ · 📄 Rules; begin() (the tap) plays the first line inside it; the voice queue (a line
// ends → the next line → beat → 0.7 s → the next step); a refused voice waits 1.2 s + 45 ms a Thai letter, then goes on; ⏸ / ▶ ⏭ ↺
// 📄 Rules ✕ and the seen flag; the music ducked while a line plays; the last step's ▸ Play + ▸ Try it; Try it: a right tap → the next
// stage, a wrong one → the hint + its voice, the 2nd wrong (a stage with reveal) → the answer + Next ▸, a stage without reveal keeps
// hinting; ▸ Play on the end stage; reduced motion = class still; the CSS goes in once. (Real games: sealed-anim-qa, count-tutorial-qa.)
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const mk = async (reduced, refuse) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve('scripts/game-tutor-qa.cjs')).href);   // a file:// page, so localStorage works
    await page.setContent('<div id="pop"><div id="body"></div></div>');
    await page.evaluate((refuse) => {
      window.__refuse = refuse;   // V101.474: flip it live — a 🔈 Listen tap is a fresh gesture, so the test lets play() through then
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), paused: true, onended: null, play() { this.paused = false; return window.__refuse ? Promise.reject(new Error('blocked')) : Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__log = [];
    }, !!refuse);
    await page.addScriptTag({ path: path.resolve('public/game-tutor.js') });
    await page.evaluate(() => {
      let demo = null, ducks = 0; window.__ducks = () => ducks; window.__store = {};
      const host = { set: (d) => { demo = d; host.render(); }, render: () => { document.getElementById('body').innerHTML = demo ? demo.html() : '<div id="lobby">lobby</div>'; if (demo && demo.after) demo.after(); },
        duck: (on) => { ducks += on ? 1 : -1; }, put: (k, v) => { window.__store[k] = v; }, resume: () => { demo = null; host.render(); window.__log.push('resume'); }, cue: (k) => window.__log.push('cue:' + k) };
      window.__host = host; window.__tap = (k, v) => demo && demo.tap(k, v);
      window.T1 = GameTutor.create({
        name: 'T1', pre: 'tt', scope: '#pop', dir: 'v/', seen: 'ttSeen', host: () => host,
        steps: [{ say: ['a1'], cap: ['One', 'หนึ่งสองสาม', 'KR1'], scene: 's1' }, { say: ['a2', 'p2'], cap: ['Two', 'สอง', 'KR2'], scene: 's2', fx: 'tt-pop' }, { say: ['a3'], cap: ['Three', 'สาม', 'KR3'], scene: 's3' }],
        stateAt: (k) => ({ k, n: 0 }), view: (st) => '<div id="scr">screen ' + st.k + ' n' + st.n + '</div>',
        enter: (k, T) => { if (k === 1) T.later(500, () => { T.st().n = 9; T.paint(); }); },
        beat: (f, T) => { window.__log.push('beat:' + f); }, mark: (T) => T.hl('#scr'), rules: () => window.__log.push('rules'),
        tryIt: { state: () => ({ k: 't', n: 0 }), stages: [
          { cap: ['Tap 3', 'กด 3', 'KR'], say: 'b1', tap: (kind, v) => (kind === 'n' ? v === 3 : undefined), hint: { cap: ['Not that', 'ไม่ใช่', 'KR'], say: 'b2' }, reveal: { cap: (T) => ['It was 3', 'คือ 3', 'KR'], show: (T) => { T.st().n = 3; } } },
          { cap: ['Tap 5', 'กด 5', 'KR'], say: 'b3', tap: (kind, v) => (kind === 'n' ? v === 5 : undefined), hint: { cap: ['Try 5', 'ลอง 5', 'KR'], say: 'b4' } },
          { cap: ['Done', 'เสร็จ', 'KR'], say: null, end: true }] }
      });
    });
    return page;
  };
  const page = await mk(false);
  const s = () => page.evaluate(() => ({ i: T1._i(), wait: T1._wait(), paused: T1._paused(), played: T1._played().join(' '), voice: (window.__voice() || {}).src || null, cap: (document.getElementById('tt-cap') || {}).textContent, scr: (document.getElementById('scr') || {}).textContent, ducks: window.__ducks() }));

  // ---- opens paused on step 1
  assert.equal(await page.evaluate(() => T1.start()), true);
  let v = await s(); assert.deepEqual(v, { i: 0, wait: true, paused: true, played: '', voice: null, cap: 'One', scr: 'screen 0 n0', ducks: 0 }, 'opens paused on step 1, no voice');
  assert.ok(await page.$eval('#tt', (e) => e.classList.contains('still')), 'waiting = still');
  assert.ok(await page.isVisible('#tt-start') && await page.isVisible('#tt-rules') && await page.isVisible('#tt-skip') && !(await page.$('#tt-pause')), '▶ Start tutorial · 📄 Rules · ✕, no ⏸');
  assert.equal(await page.textContent('#tt-start'), '▶ Start tutorial');
  assert.equal(await page.$eval('#tt-cap', (e) => e.title), 'หนึ่งสองสาม\nKR1', 'Thai + Korean on hover');
  // V101.521 the Thai subtitle: on screen under the English caption, brighter (class say) only while a voice plays
  assert.deepEqual(await page.$eval('#tt-sub', (e) => [e.textContent, e.lang, e.className, e.previousElementSibling.id]), ['หนึ่งสองสาม', 'th', 'tt-sub', 'tt-cap'], 'V101.521 Thai subtitle under the caption, dim while waiting');
  assert.equal(await page.textContent('#tt-who'), '🎓 Coach');
  assert.equal(await page.evaluate(() => document.querySelectorAll('style#tt-css').length), 1, 'the CSS is in');
  await page.waitForTimeout(3000); assert.deepEqual(await s(), v, '3 s later: still step 1, nothing played');
  // ---- the tap plays the first voice inside it
  const tap = await page.evaluate(() => { document.getElementById('tt-start').click(); return (window.__voice() || {}).src; });
  assert.equal(tap, 'v/a1.mp3', 'the tap plays a1 inside it');
  v = await s(); assert.deepEqual([v.wait, v.paused, v.ducks], [false, false, 1], 'playing, the music ducked');
  assert.ok(await page.$eval('#scr', (e) => e.classList.contains('tt-hl')), 'the highlight');
  assert.equal(await page.$eval('#tt-sub', (e) => e.className), 'tt-sub say', 'V101.521 the subtitle is bright while a1 plays');
  // ---- the voice queue: a1 ends → (0.7 s) step 2: a2 → beat → p2 → beat → step 3
  await page.evaluate(() => window.__end()); v = await s(); assert.deepEqual([v.i, v.voice, v.ducks], [0, null, 0], 'a1 ended: un-ducked, the pause before the next step');
  assert.equal(await page.$eval('#tt-sub', (e) => e.className), 'tt-sub', 'V101.521 a1 ended: the subtitle is dim again');
  await page.waitForTimeout(400); assert.equal((await s()).i, 0, 'still step 1 at 0.4 s');
  await page.waitForTimeout(500); v = await s(); assert.deepEqual([v.i, v.voice, v.cap], [1, 'v/a2.mp3', 'Two'], '0.7 s: step 2, a2');
  assert.ok(await page.$eval('#tt', (e) => e.classList.contains('tt-pop') && e.classList.contains('tt-s2')), 'the step fx + scene class');
  await page.waitForTimeout(600); assert.equal((await s()).scr, 'screen 1 n9', 'the step timer moved the scene');
  await page.evaluate(() => window.__end()); v = await s(); assert.equal(v.voice, 'v/p2.mp3', 'a2 ends → p2 at once');
  assert.deepEqual(await page.evaluate(() => window.__log), ['beat:a1', 'beat:a2'], 'a beat after each line');
  // ---- ⏸ / ▶ · ⏭ · ↺
  await page.click('#tt-pause'); v = await s(); assert.deepEqual([v.paused, v.voice, v.ducks], [true, null, 0], '⏸ stops the voice');
  assert.equal(await page.textContent('#tt-pause'), '▶');
  await page.click('#tt-pause'); assert.equal((await s()).voice, 'v/a2.mp3', '▶ says the step again');
  await page.click('#tt-next'); v = await s(); assert.deepEqual([v.i, v.voice, v.cap], [2, 'v/a3.mp3', 'Three'], '⏭');
  assert.ok(await page.isVisible('#tt-play') && await page.isVisible('#tt-try'), 'the last step: ▸ Play + ▸ Try it');
  await page.evaluate(() => window.__end()); await page.waitForTimeout(900); assert.equal((await s()).i, 2, 'the last step waits');
  await page.click('#tt-again'); v = await s(); assert.deepEqual([v.i, v.voice], [0, 'v/a1.mp3'], '↺ from the top');
  // ---- 📄 Rules: paused, seen
  await page.click('#tt-rules'); v = await s(); assert.deepEqual([v.paused, v.voice], [true, null]);
  assert.deepEqual([await page.evaluate(() => window.__log.slice(-1)[0]), await page.evaluate(() => window.__store.ttSeen)], ['rules', '1'], '📄 Rules: the game\'s rules, seen');
  // ---- ▸ Try it
  await page.evaluate(() => { T1.next(); T1.next(); T1.tryIt(); });
  const t = () => page.evaluate(() => ({ tri: T1._try(), hints: T1._hints(), miss: T1._miss(), shown: T1._shown(), voice: (window.__voice() || {}).src || null, cap: document.getElementById('tt-cap').textContent, scr: document.getElementById('scr').textContent, next: !!document.getElementById('tt-tnext'), play: !!document.getElementById('tt-play') }));
  let x = await t(); assert.deepEqual(x, { tri: 0, hints: 0, miss: 0, shown: false, voice: 'v/b1.mp3', cap: 'Tap 3', scr: 'screen t n0', next: false, play: false }, 'stage 1, voice b1');
  assert.ok(await page.$eval('#tt', (e) => e.classList.contains('tt-try') && e.classList.contains('tt-t0')));
  await page.evaluate(() => window.__tap('other')); assert.equal((await t()).hints, 0, 'a neutral tap: nothing');
  await page.evaluate(() => window.__tap('n', 1)); x = await t(); assert.deepEqual([x.hints, x.miss, x.voice, x.cap], [1, 1, 'v/b2.mp3', 'Not that'], 'wrong → the hint + b2');
  await page.evaluate(() => window.__tap('n', 2)); x = await t(); assert.deepEqual([x.miss, x.shown, x.voice, x.cap, x.scr, x.next], [2, true, null, 'It was 3', 'screen t n3', true], '2nd wrong → the answer + Next ▸');
  await page.evaluate(() => window.__tap('n', 3)); assert.equal((await t()).tri, 0, 'after the answer, taps do nothing');
  await page.click('#tt-tnext'); x = await t(); assert.deepEqual([x.tri, x.miss, x.shown, x.voice], [1, 0, false, 'v/b3.mp3'], 'Next ▸ → stage 2');
  await page.evaluate(() => { window.__tap('n', 1); window.__tap('n', 1); window.__tap('n', 1); }); x = await t();
  assert.deepEqual([x.tri, x.miss, x.shown, x.voice, x.cap], [1, 3, false, 'v/b4.mp3', 'Try 5'], 'no reveal: keeps hinting');
  await page.evaluate(() => window.__tap('n', 5)); x = await t(); assert.deepEqual([x.tri, x.voice, x.cap, x.play], [2, null, 'Done', true], 'right → the end stage, ▸ Play');
  await page.evaluate(() => { window.__store = {}; window.__log = []; }); await page.click('#tt-play');
  assert.deepEqual([await page.evaluate(() => T1.active()), await page.evaluate(() => window.__store.ttSeen), await page.evaluate(() => window.__log.join())], [false, '1', 'resume'], '▸ Play: over, seen, back to the game');
  assert.ok(await page.isVisible('#lobby'));
  // ---- first(): only when not seen; stop(true) = quiet; ✕ while waiting
  await page.evaluate(() => localStorage.clear()); assert.equal(await page.evaluate(() => T1.first()), true, 'first open: shown');
  await page.evaluate(() => { window.__log = []; T1.stop(true); }); assert.deepEqual(await page.evaluate(() => window.__log), [], 'stop(true): no resume');
  await page.evaluate(() => localStorage.setItem('ttSeen', '1')); assert.equal(await page.evaluate(() => T1.first()), false, 'seen: not again');
  await page.evaluate(() => T1.start()); await page.click('#tt-skip'); assert.ok(await page.isVisible('#lobby'), '✕ while waiting');
  await page.evaluate(() => { T1.start(); T1.pause(); }); assert.equal((await s()).voice, 'v/a1.mp3', '⏸ / ▶ while waiting = the tap');
  assert.equal(await page.evaluate(() => document.querySelectorAll('style#tt-css').length), 1, 'the CSS once');
  assert.deepEqual(page.errors, []);

  // ---- a refused voice (the phone wants a tap / no file): 1.2 s + 45 ms a Thai letter, then on
  const rp = await mk(true, true);
  await rp.evaluate(() => { T1.start(); T1.begin(); });
  assert.ok(await rp.$eval('#tt', (e) => e.classList.contains('still')), 'reduced motion: still');
  assert.ok(await rp.isVisible('#tt-listen') && await rp.evaluate(() => T1._deaf()), 'V101.474: the refused line paints 🔈 Listen on the bar at once');
  const wait1 = 1200 + 'หนึ่งสองสาม'.length * 45;   // 1.74 s, then 0.7 s to the next step
  await rp.waitForTimeout(wait1 - 400); assert.equal(await rp.evaluate(() => T1._i()), 0, 'refused: waiting the fallback time');
  await rp.waitForTimeout(400 + 700 + 300); assert.equal(await rp.evaluate(() => T1._i()), 1, 'then the next step');
  assert.equal(await rp.evaluate(() => window.__ducks()), 0, 'no duck left behind');
  assert.deepEqual(rp.errors, []);

  // ---- V101.474 🔈 Listen: refusal → the button → the tap (a fresh gesture) replays the line → the step walks on
  const lp = await mk(false, true);
  await lp.evaluate(() => { T1.start(); T1.begin(); });
  assert.ok(await lp.isVisible('#tt-listen'), 'a1 refused → 🔈 Listen shows');
  await lp.evaluate(() => { window.__refuse = false; });   // the user's tap unlocks autoplay
  await lp.click('#tt-listen');
  assert.deepEqual(await lp.evaluate(() => [((window.__voice() || {}).src || ''), T1._deaf(), !!document.getElementById('tt-listen'), window.__ducks(), T1._i()]),
    ['v/a1.mp3', false, false, 1, 0], 'V101.474: the tap replays the refused line (ducked), the button gone, the fallback timer dropped');
  await lp.waitForTimeout(2600);   // past the old 1.74 s fallback — the step must WAIT for the replayed line, not double-advance
  assert.equal(await lp.evaluate(() => T1._i()), 0, 'V101.474: no double walk-on while the replay speaks');
  await lp.evaluate(() => window.__end());
  await lp.waitForTimeout(1000);   // the 0.7 s step gap
  assert.deepEqual(await lp.evaluate(() => [T1._i(), (window.__voice() || {}).src, window.__ducks()]), [1, 'v/a2.mp3', 1], 'V101.474: the line ends → step 2, a2 plays normally (ducked once)');
  assert.deepEqual(lp.errors, []);
  await browser.close();
  console.log('game-tutor-qa: OK — opens paused (no voice 3 s), the tap plays a1 inside it, the voice queue (line → line → beat → 0.7 s → step), step timers, ducking, ⏸ ▶ ⏭ ↺ 📄 Rules ✕ + seen flag, first(), ▸ Play / ▸ Try it, Try it right / hint / 2nd wrong = answer + Next ▸ / keeps hinting without reveal, refused voice = 1.2 s + 45 ms a letter, reduced motion, CSS once; V101.474 refused → 🔈 Listen replays the line (no double advance) then the step walks on');
})().catch((e) => { console.error(e); process.exit(1); });
