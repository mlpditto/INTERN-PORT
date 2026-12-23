// 🧰 Game kit test helper (docs/features/game-kit.md). Opens the REAL public/index.html on a 390×844 touch phone the way
// sealed-qa.cjs does — intern_theme off (no season music / theme), every older tour marked seen, a fake Audio that records what
// plays, a fake firebase (signed in as u1, every callable fails), the network blocked, the app shown, GameLog.see recorded —
// then loads public/game-kit.js by path (index.html does not load it until a game uses it) and any game files you give it.
// It also carries the checks every kit game repeats (header, tour, music + duck, lobby, end row, 320 px), so a game's own test
// is a short spec of its rules. Not a test itself (scripts/lib is not run by qa.yml).
//
//   const H = require('./lib/game-kit-harness.cjs');
//   const t = await H.open({ files: ['public/blind-rules.js', 'public/blind.js'], local: { bgSound: 'on' } });
//   await H.shell(t, { key: 'bg', name: 'Blind Grid' });  …  await t.done();
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const SEEN = ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sbTourSeen', 'sbAnimSeen', 'llTourSeen', 'llAnimSeen'];
const TH = /[฀-๿]/, KO = /[가-힯]/;

/** opts: { files: [repo paths loaded after the kit], kit: true, local: { key: value }, viewport, script: 'JS run after the files',
 *  pc: true = a mouse screen (no touch → pointer: fine, as a PC browser; V101.472 Signal's wide PC layout),
 *  video: Playwright recordVideo { dir, size } (V101.529: a clip for the owner) } */
async function open(opts = {}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: opts.viewport || { width: 390, height: 844 }, isMobile: !opts.pc, hasTouch: !opts.pc, recordVideo: opts.video });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([seen, local]) => {
    localStorage.setItem('intern_theme', 'off');
    localStorage.setItem('gamesRowOpen', '1');   // V101.620: the phone Games bar folds by default; the game tests tap its tiles (a test's own `local` can override)   // no season theme: 🎄 / 🎃 turn on by the date (music, photo hold)
    for (const k of seen) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    for (const k of Object.keys(local)) localStorage.setItem(k, local[k]);
    // a fake Audio: every player is kept in __auds, every play() / pause() in __played ('stop')
    window.__played = []; window.__auds = [];
    window.Audio = function (src) { this.src = String(src || ''); this.paused = true; this.loop = false; this.volume = 1; this.preload = ''; this.onended = null; window.__aud = this; window.__auds.push(this); };
    window.Audio.prototype.play = function () { this.paused = false; window.__played.push(this.src); return Promise.resolve(); };
    window.Audio.prototype.pause = function () { if (!this.paused) window.__played.push('stop'); this.paused = true; };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  }, [SEEN, opts.local || {}]);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.join(ROOT, 'public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    window.__logs = []; const see = GameLog.see; GameLog.see = function (gm, s) { window.__logs.push(JSON.parse(JSON.stringify(Object.assign({ g: gm }, s)))); return see.apply(this, arguments); };
  });
  if (opts.kit !== false) await page.addScriptTag({ path: path.join(ROOT, 'public/game-kit.js') });
  for (const f of opts.files || []) await page.addScriptTag({ path: path.join(ROOT, f) });
  if (opts.script) await page.addScriptTag({ content: opts.script });
  const t = {
    browser, page, errors,
    played: () => page.evaluate(() => window.__played.slice()),
    logs: () => page.evaluate(() => window.__logs.slice()),
    /** the last finished game_plays doc this page would write */
    lastPlay: () => page.evaluate(() => window.__logs.filter((x) => x.done).pop() || null),
    /** K._music() of a kit game */
    music: (key) => page.evaluate((k) => GameKit.all[k]._music(), key),
    hidden: (on) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, on),
    /** the last voice clip ends (the fake Audio never ends by itself) */
    endClip: () => page.evaluate(() => { const a = window.__aud; if (a && a.onended) a.onended(); }),
    async done(label) { assert.deepEqual(errors, [], 'no page errors'); await browser.close(); if (label) console.log(label); },
  };
  return t;
}

/** the header: title (English · Thai · Korean hover), 🔊 kept as <key>Sound, ❓, ✕ */
async function shell(t, { key, name, one }) {   // one: 'en' | 'th' = a game with spec.langs (V101.540): the hover is the name only
  const p = t.page, M = '#' + key + 'Modal';
  assert.ok(await p.isVisible(M), M + ' is open');
  const h = await p.$eval(M + ' .' + key + '-top h3', (e) => [e.textContent, e.title]);
  assert.ok(h[0].includes(name), 'the title says ' + name);
  if (one) assert.equal(h[1], name, 'one language: the hover is the name only');
  else assert.ok(h[1].startsWith(name) && TH.test(h[1]) && KO.test(h[1]), 'the title hover is English · Thai · Korean');
  assert.ok(await p.isVisible('#' + key + '-snd') && await p.isVisible('#' + key + '-help') && await p.isVisible('#' + key + '-close'), 'the header has 🔊 ❓ ✕');
  const before = await p.textContent('#' + key + '-snd');
  await p.click('#' + key + '-snd');
  assert.equal(await p.evaluate((k) => localStorage.getItem(k + 'Sound'), key), before === '🔊' ? 'off' : 'on', '🔊 / 🔇 is kept as ' + key + 'Sound');
  assert.equal(await p.textContent('#' + key + '-snd'), before === '🔊' ? '🔇' : '🔊');
  await p.click('#' + key + '-snd');
}

/** the ❓ page: n lines, English first + Thai under, silent until 🔈 Listen, then read line after line, ⏹ Stop stops */
async function tour(t, { key, lines, voice, one }) {   // one: 'en' | 'th' = a game with spec.langs (V101.540): one line a rule in that language
  const p = t.page, R = '#' + key + '-tour .' + key + '-rule';
  assert.ok(await p.isVisible('#' + key + '-tour'), 'the tour is open');
  assert.equal(await p.$$eval(R, (r) => r.length), lines, lines + ' lines');
  if (one) assert.ok(await p.$$eval(R, (r, th) => r.every((x) => !x.querySelector('small') && !x.title && /[฀-๿]/.test(x.querySelector('b').textContent) === th), one === 'th'), 'one language a line: ' + one);
  else assert.ok(await p.$$eval(R, (r) => r.every((x) => !/[฀-๿]/.test(x.querySelector('b').textContent) && /[฀-๿]/.test(x.querySelector('small').textContent))), 'English line first, Thai under it');
  if (!voice) return;
  const LI = one === 'th' ? '🔈 ฟัง' : '🔈 Listen', ST = one === 'th' ? '⏹ หยุด' : '⏹ Stop';
  const n0 = (await t.played()).filter((s) => s.startsWith(voice)).length;
  assert.equal(n0, 0, 'silent until asked');
  assert.equal(await p.textContent('#' + key + '-voice'), LI);
  await p.click('#' + key + '-voice');
  assert.equal((await t.played()).slice(-1)[0], voice + '1.mp3', 'line 1 is read'); assert.equal(await p.textContent('#' + key + '-voice'), ST);
  assert.equal(await p.$$eval(R, (r) => r.findIndex((x) => x.classList.contains('now'))), 0, 'line 1 is lit');
  await t.endClip(); assert.equal((await t.played()).slice(-1)[0], voice + '2.mp3', 'then line 2');
  await p.click('#' + key + '-voice'); assert.equal(await p.textContent('#' + key + '-voice'), LI, '⏹ Stop stops');
}

/** music as #2562: started by the open, loop, 0.25, 0.08 under a voice, 🔇 stops (kept) / 🔊 restarts, hidden pauses, ✕ stops */
async function music(t, { key, src }) {
  const p = t.page;
  let m = await t.music(key);
  assert.deepEqual(m, { on: true, vol: 0.25, loop: true, src }, 'the music plays from the open, loops at 0.25');
  await p.evaluate((k) => GameKit.all[k].duck(true), key); assert.equal((await t.music(key)).vol, 0.08, 'ducked to 0.08 under a voice');
  await p.evaluate((k) => GameKit.all[k].duck(true), key); await p.evaluate((k) => GameKit.all[k].duck(false), key);
  assert.equal((await t.music(key)).vol, 0.08, 'a counter: still ducked while one voice is left');
  await p.evaluate((k) => GameKit.all[k].duck(false), key); assert.equal((await t.music(key)).vol, 0.25, 'back to 0.25');
  await p.click('#' + key + '-snd'); assert.equal((await t.music(key)).on, false, '🔇 stops the music');
  await p.click('#' + key + '-snd'); assert.equal((await t.music(key)).on, true, '🔊 starts it again');
  await t.hidden(true); assert.equal((await t.music(key)).on, false, 'a hidden page pauses it');
  await t.hidden(false); assert.equal((await t.music(key)).on, true, 'back on when the page shows');
}

/** nothing sideways or cut at these sizes (the popup's content box); `down` = also no scroll */
async function fit(t, { key, sizes = [[320, 568], [360, 640]], cut = '', down = false }) {
  const p = t.page, out = [];
  for (const [w, h] of sizes) {
    await p.setViewportSize({ width: w, height: h });
    const f = await p.$eval('#' + key + 'Modal .modal-content', (c, sel) => ({ side: c.scrollWidth <= c.clientWidth + 1, down: c.scrollHeight <= c.clientHeight + 1, inside: c.getBoundingClientRect().right <= innerWidth + 1,
      cut: [...c.querySelectorAll(sel)].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.className) }), cut || '.none');
    assert.ok(f.side && f.inside && !f.cut.length, w + ' px: nothing sideways or cut ' + JSON.stringify(f));
    if (down) assert.ok(f.down, w + ' × ' + h + ': fits without scrolling');
    out.push(f);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  return out;
}

/** the end row: ⬅ Games (or ⬅ Players / ⬅ Lobby) and ↻ Play again side by side */
async function endRow(t, { key }) {
  const r = await t.page.evaluate((k) => { const a = document.getElementById(k + '-games'), b = document.getElementById(k + '-again'); return a && b ? [a.textContent, b.textContent, Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) < 4] : null; }, key);
  assert.ok(r, 'the end row is there'); assert.match(r[0], /^⬅ (Games|Players|Lobby)$/); assert.equal(r[1], '↻ Play again'); assert.equal(r[2], true, 'on one row');
}

module.exports = { open, shell, tour, music, fit, endRow, TH, KO, ROOT };
