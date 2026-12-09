// V101.374 ⚫⚪ ไพ่เงา ❓ วิธีเล่น (owner pick A, mockup-shadow-tutorial/tutorial-ABC.png) on the REAL index.html, 390×844 touch phone.
// Proves: the first open plays a 4-scene tour inside the popup (not the lobby) and reads scene 1 aloud; ถัดไป ▸ stays in one place and
// each scene plays its own clip (the last one stops first); ▸ เริ่ม lands on the lobby and the tour never opens by itself again; ❓ in
// the lobby replays it; 🔇 (the game's own sound switch) stops the voice and nothing plays while muted; ข้าม / ✕ stop it; it fits
// 320 px; the 4 clips exist and are small. Audio is stubbed — real sound needs a phone.
// V101.444 🎵 music (owner pick shadow-b), as in liar-anim-qa / count-voice-qa: starts on the open (a tap), assets/sounds/shadow-bgm.mp3,
// loops, 0.25, 0.08 while the ❓ voice plays, back to 0.25 when it ends / ⏹; the game's one 🔇 (shadowSound, the same switch as the 8-bit
// cues) stops it, kept, 🔊 starts it again with its blip; the page hidden pauses it, ✕ closing the game stops it; the file is there.
// (🌐 rooms: shadow-online-qa.cjs.)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('intern_theme', 'off');   /* no season theme: 🎄 / 🎃 turn on by the date (music, photo hold) */
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    window.__played = []; window.Audio = function (src) { this.src = src; this.paused = true; this.volume = 1; this.loop = false; if (/shadow-bgm/.test(src)) window.__bgm = this; else window.__aud = this; };   /* the music is kept apart from __played */
    window.Audio.prototype.play = function () { this.paused = false; if (this !== window.__bgm) window.__played.push(this.src); return Promise.resolve(); };
    window.Audio.prototype.pause = function () { if (!this.paused && this !== window.__bgm) window.__played.push('stop'); this.paused = true; };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
  const played = () => page.evaluate(() => window.__played.slice());

  // first open → the tour, silent (V101.411, owner: "tutorial ไม่ auto play ทันที ให้ user กด หากต้องการฟัง"); 🔈 Listen reads this scene and the next ones
  await page.evaluate(() => bwOpen());
  const bgm = () => page.evaluate(() => window.__bgm && { src: window.__bgm.src, loop: window.__bgm.loop, paused: window.__bgm.paused, vol: window.__bgm.volume });
  assert.deepEqual(await bgm(), { src: 'assets/sounds/shadow-bgm.mp3', loop: true, paused: false, vol: 0.25 }, 'the music starts on the open, loops at 0.25');
  assert.ok(await page.$('#bw-tour'), 'first open = the tour'); assert.equal(!!(await page.$('#bw-start')), false, 'not the lobby');
  assert.match(await page.textContent('#bw-tcap'), /^คุณมีไพ่ 0–8/);
  assert.equal(await page.$$eval('#bw-tour .bw-hand button', (b) => b.length), 9, 'scene 1 shows the 3×3 hand');
  assert.deepEqual(await played(), [], 'the tour opens silent');
  const ear = () => page.$eval('#bw-listen', (b) => [b.textContent, b.getAttribute('aria-pressed'), /[\u0E00-\u0E7F]/.test(b.title) && /[\uAC00-\uD7AF]/.test(b.title)]);
  assert.deepEqual(await ear(), ['🔈 Listen', 'false', true]); assert.equal(!!(await page.$('#bw-tour #bw-snd')), false, 'the game\'s 🔊 is not the tour\'s button');
  await page.click('#bw-listen'); assert.deepEqual(await ear(), ['⏹ Stop', 'true', true]); assert.deepEqual(await played(), ['shadow-voice/t1.mp3'], '🔈 Listen reads the scene');
  assert.equal((await bgm()).vol, 0.08, 'ducked under the voice');
  await page.evaluate(() => window.__aud.onended && window.__aud.onended()); assert.equal((await bgm()).vol, 0.25, 'the voice ended: back to 0.25');
  await page.click('#bw-listen'); await page.click('#bw-listen'); assert.equal((await bgm()).vol, 0.08, '🔈 again: ducked');
  await page.evaluate(() => { window.__played = ['shadow-voice/t1.mp3']; });
  // ถัดไป ▸ fixed; listening: each scene its clip
  const tops = [], caps = [];
  for (let i = 0; i < 4; i++) {
    tops.push(await page.$eval('#bw-tnext', (b) => Math.round(b.getBoundingClientRect().top)));
    caps.push((await page.textContent('#bw-tcap')).slice(0, 12));
    if (i < 3) await page.click('#bw-tnext');
  }
  assert.equal(new Set(tops).size, 1, 'ถัดไป ▸ does not move ' + tops);
  assert.match(caps[1], /^ลงคว่ำ/); assert.match(caps[2], /^เลขสูงกว่า/); assert.match(caps[3], /^📓/);
  assert.deepEqual(await played(), ['shadow-voice/t1.mp3', 'stop', 'shadow-voice/t2.mp3', 'stop', 'shadow-voice/t3.mp3', 'stop', 'shadow-voice/t4.mp3']);
  assert.equal(await page.textContent('#bw-tnext'), '▸ เริ่ม');
  await page.click('#bw-tnext');
  assert.ok(await page.isVisible('#bw-start'), '▸ เริ่ม → the lobby'); assert.equal((await played()).slice(-1)[0], 'stop', 'the voice stops');
  assert.equal(await page.evaluate(() => localStorage.getItem('bwTourSeen')), '1');
  await page.evaluate(() => { BW.close(); bwOpen(); });
  assert.ok(await page.isVisible('#bw-start'), 'never opens by itself again');
  // ❓ opens silent again; 🔈 reads, ⏹ stops, nothing is remembered; after ⏹ the next scene is silent, 🔈 reads the scene it is on
  await page.evaluate(() => { window.__played = []; }); await page.click('#bw-help'); await page.click('#bwa-rules');   /* V101.505 ❓ = step tutorial; 📄 Rules = 4-scene tour */
  assert.ok(await page.$('#bw-tour')); assert.deepEqual(await played(), [], '❓ opens silent again'); assert.deepEqual(await ear(), ['🔈 Listen', 'false', true]);
  await page.click('#bw-listen'); assert.deepEqual(await played(), ['shadow-voice/t1.mp3']);
  await page.click('#bw-listen');
  assert.equal((await played()).slice(-1)[0], 'stop', '⏹ stops it'); assert.equal((await bgm()).vol, 0.25, '⏹ Stop: back to 0.25'); assert.deepEqual(await ear(), ['🔈 Listen', 'false', true]); assert.equal(await page.evaluate(() => localStorage.getItem('shadowSound')), null, 'the game\'s sound switch is not touched');
  await page.evaluate(() => { window.__played = []; }); await page.click('#bw-tnext');
  assert.deepEqual(await played(), [], 'after ⏹ the next scene is silent');
  await page.click('#bw-listen'); assert.deepEqual(await played(), ['shadow-voice/t2.mp3'], '🔈 reads the scene it is on');
  await page.click('.bw-tskip'); assert.deepEqual((await played()).slice(-1), ['stop'], 'ข้าม stops it'); await page.click('#bwa-skip'); assert.ok(await page.isVisible('#bw-start'));
  await page.evaluate(() => { window.__played = []; BW.tour(); }); assert.deepEqual(await played(), [], 'a new tour is silent after one that was listened to');
  await page.evaluate(() => { BW.listen(); window.__played = []; BW.close(); });
  assert.deepEqual(await played(), ['stop'], 'closing the popup stops it');
  assert.deepEqual([(await bgm()).paused, (await bgm()).vol], [true, 0.25], '✕ closing the game stops the music (and the duck is undone)');
  // 🎵 the game's one 🔊 / 🔇 (shadowSound, the same switch as the 8-bit cues): stops it, kept, starts it again; the hidden page pauses it
  await page.evaluate(() => bwOpen()); assert.equal((await bgm()).paused, false, 'the next open starts it again');
  assert.deepEqual(await page.evaluate(() => BW._music()), { on: true, vol: 0.25, loop: true, src: 'assets/sounds/shadow-bgm.mp3' }, 'BW._music()');
  assert.equal(await page.$$eval('#bwModal .bw-top #bw-snd', (b) => b.length), 1, 'one 🔊 in the header, no second button');
  await page.click('#bw-snd'); assert.equal((await bgm()).paused, true, '🔇 stops the music');
  assert.deepEqual([await page.evaluate(() => localStorage.getItem('shadowSound')), await page.textContent('#bw-snd'), await page.evaluate(() => BWSound.on())], ['off', '🔇', false], 'the same switch as the 8-bit cues');
  await page.evaluate(() => { BW.close(); bwOpen(); }); assert.equal((await bgm()).paused, true, '🔇 is kept: the next open stays quiet');
  const k0 = await page.evaluate(() => BWSound.log.length);
  await page.click('#bw-snd'); assert.equal((await bgm()).paused, false, '🔊 starts it again');
  assert.deepEqual(await page.evaluate((k) => BWSound.log.slice(k), k0), ['pick'], 'and the 8-bit blip still plays over it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'the page hidden pauses it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, false, 'and it comes back');
  await page.evaluate(() => { BW.start(); }); assert.equal((await bgm()).paused, false, 'on through a game');
  await page.evaluate(() => BW.close()); assert.equal((await bgm()).paused, true, '✕ closing the game stops it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'and the page coming back does not start it while the game is closed');
  assert.ok(fs.statSync('public/assets/sounds/shadow-bgm.mp3').size > 50000, 'the music file is there');
  // 320 px
  await page.setViewportSize({ width: 320, height: 640 }); await page.evaluate(() => { bwOpen(); BW.tour(); });
  for (let i = 0; i < 4; i++) {
    assert.ok(await page.$eval('#bwModal .modal-content', (e) => e.scrollWidth <= e.clientWidth + 1), 'scene ' + (i + 1) + ' fits 320 px');
    if (i < 3) await page.click('#bw-tnext');
  }
  for (const n of [1, 2, 3, 4]) { const b = fs.statSync('public/shadow-voice/t' + n + '.mp3').size; assert.ok(b > 20000 && b < 100000, 't' + n + ' ' + b); }
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('shadow-tour-qa: OK — first open = 4-scene tour read aloud (t1…t4, Paxa foithong), ถัดไป fixed, ▸ เริ่ม → lobby and never again, ❓ replays, 🔇/🔊 stops / resumes the voice, ข้าม / ✕ stop it, 320 px; music shadow-bgm loops at 0.25, 0.08 under the voice, the one 🔇 (shadowSound, kept) / 🔊 / hidden / close');
})().catch((e) => { console.error(e); process.exit(1); });
