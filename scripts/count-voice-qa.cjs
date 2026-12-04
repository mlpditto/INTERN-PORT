// V101.373 🧊 นับไว ❓ tour voice (owner "tutorial ครบ? ขอเสียงบรรยายไทยด้วย") on the REAL index.html, 390×844 touch phone. Audio is stubbed
// (real sound needs a phone): each scene plays its clip, 🔊/🔇 is remembered, ถัดไป / ข้าม / ✕ stop the clip.
// V101.442 🎵 music (owner pick count-a2), as in liar-anim-qa: starts on the open (a tap), assets/sounds/count-bgm.mp3, loops, 0.25,
// 0.08 while the ❓ voice plays, the new 🔊/🔇 in the header stops it (kept as countSound) and starts it again, the page hidden pauses
// it, ✕ closing the game stops it; the file is there; the header still fits at 320 px. (🌐 rooms: count-online-qa.cjs.)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function open(browser, motion) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: motion ? 'no-preference' : 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.__played = []; window.Audio = function (src) { this.src = src; this.paused = true; this.volume = 1; this.loop = false; if (/count-bgm/.test(src)) window.__bgm = this; else window.__aud = this; };   /* the music is kept apart from __played */ window.Audio.prototype.play = function () { this.paused = false; if (this !== window.__bgm) window.__played.push(this.src); return Promise.resolve(); }; window.Audio.prototype.pause = function () { if (!this.paused && this !== window.__bgm) window.__played.push('stop'); this.paused = true; };
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countAnimSeen']) localStorage.setItem(k, '1');   /* V101.462 the step tutorial: count-tutorial-qa */
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
  return { page, errors };
}

const played = (page) => page.evaluate(() => window.__played.slice());
(async () => {
  const browser = await chromium.launch();
  const { page, errors } = await open(browser, true);
  // V101.411 (owner: "tutorial ไม่ auto play ทันที ให้ user กด หากต้องการฟัง"): first open = silent, 🔈 Listen beside ✕, scene 1 still
  await page.evaluate(() => countOpen());
  const bgm = () => page.evaluate(() => window.__bgm && { src: window.__bgm.src, loop: window.__bgm.loop, paused: window.__bgm.paused, vol: window.__bgm.volume });
  assert.deepEqual(await bgm(), { src: 'assets/sounds/count-bgm.mp3', loop: true, paused: false, vol: 0.25 }, 'the music starts on the open, loops at 0.25');
  const ear = () => page.$eval('#cg-voice', (b) => [b.textContent, b.getAttribute('aria-pressed'), /[\u0E00-\u0E7F]/.test(b.title) && /[\uAC00-\uD7AF]/.test(b.title)]);
  assert.deepEqual(await played(page), [], 'the tour opens silent'); assert.deepEqual(await ear(), ['🔈 Listen', 'false', true]);
  // V101.460 (owner 2026-12-04): nothing moves before a tap — scene 1 shows ③ (the whole picture) and stays
  assert.match(await page.textContent('#cg-tcap'), /^③ รวมทั้งกรอบ/); await page.waitForTimeout(2000); assert.match(await page.textContent('#cg-tcap'), /^③ รวมทั้งกรอบ/, 'silent: scene 1 does not step by itself');
  // 🔈 Listen: t1, and scene 1 starts again at the voice's pace
  await page.click('#cg-voice');
  assert.deepEqual(await played(page), ['count-voice/t1.mp3']); assert.deepEqual(await ear(), ['⏹ Stop', 'true', true]);
  assert.equal((await bgm()).vol, 0.08, 'ducked under the voice');
  await page.evaluate(() => window.__aud.onended && window.__aud.onended()); assert.equal((await bgm()).vol, 0.25, 'the voice ended: back to 0.25');
  await page.click('#cg-voice'); await page.click('#cg-voice'); assert.equal((await bgm()).vol, 0.08, '🔈 again: ducked');
  await page.evaluate(() => { window.__played = ['count-voice/t1.mp3']; });
  assert.match(await page.textContent('#cg-tcap'), /^① ช่องซ้าย/, '🔈 Listen starts the scene again');
  await page.waitForTimeout(1500); assert.match(await page.textContent('#cg-tcap'), /^① ช่องซ้าย/, 'listening: still ① after 1.5 s (2.6 s a step, not 0.9 s)');
  await page.waitForFunction(() => /^③/.test(document.getElementById('cg-tcap').textContent), null, { timeout: 7000 });
  // ถัดไป: the last clip stops, t2 plays; then t3
  await page.click('#cg-tnext'); await page.click('#cg-tnext');
  assert.deepEqual(await played(page), ['count-voice/t1.mp3', 'stop', 'count-voice/t2.mp3', 'stop', 'count-voice/t3.mp3']);
  // ⏹ Stop: stops, nothing is remembered; a new tour is silent
  await page.click('#cg-voice');
  assert.deepEqual(await ear(), ['🔈 Listen', 'false', true]); assert.equal(await page.evaluate(() => localStorage.getItem('countVoice')), null, 'nothing is remembered');
  assert.equal((await bgm()).vol, 0.25, '⏹ Stop: back to 0.25');
  assert.equal((await played(page)).slice(-1)[0], 'stop');
  await page.click('#cg-tnext'); await page.evaluate(() => { window.__played = []; CG.tour(); });
  assert.deepEqual(await played(page), [], 'a new tour is silent');
  // 🔈 again: reads the scene it is on; ข้าม stops it
  await page.click('#cg-voice'); assert.deepEqual(await played(page), ['count-voice/t1.mp3']);
  await page.click('.cg-tskip'); assert.deepEqual(await played(page), ['count-voice/t1.mp3', 'stop'], 'ข้าม stops the voice');
  // ✕ on the popup mid-tour stops it too; the next tour is silent again
  await page.evaluate(() => { CG.tour(); CG.voice(); window.__played = []; CG.close(); });
  assert.deepEqual(await played(page), ['stop']);
  assert.deepEqual([(await bgm()).paused, (await bgm()).vol], [true, 0.25], '✕ closing the game stops the music (and the duck is undone)');
  await page.evaluate(() => { window.__played = []; countOpen(); CG.tour(); }); assert.deepEqual(await played(page), [], 'after a tour that was listened to, the next one is silent'); await page.evaluate(() => CG.close());
  // 🎵 🔊 / 🔇 in the header (Count Fast had no sound switch): stops it, kept, starts it again; the hidden page pauses it
  await page.evaluate(() => countOpen()); assert.equal((await bgm()).paused, false, 'the next open starts it again');
  assert.deepEqual(await page.evaluate(() => CG._music()), { on: true, vol: 0.25, loop: true, src: 'assets/sounds/count-bgm.mp3' }, 'CG._music()');
  assert.deepEqual(await page.$eval('#cg-snd', (b) => [b.textContent, b.getAttribute('aria-pressed')]), ['🔊', 'true']);
  await page.click('#cg-snd'); assert.equal((await bgm()).paused, true, '🔇 stops the music');
  assert.deepEqual([await page.evaluate(() => localStorage.getItem('countSound')), await page.textContent('#cg-snd')], ['off', '🔇']);
  await page.evaluate(() => { CG.close(); countOpen(); }); assert.equal((await bgm()).paused, true, '🔇 is kept: the next open stays quiet');
  await page.click('#cg-snd'); assert.equal((await bgm()).paused, false, '🔊 starts it again');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'the page hidden pauses it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, false, 'and it comes back');
  // a timed question and the end: 🔊 in the header, 320 px still fits
  await page.setViewportSize({ width: 320, height: 640 });
  const fits = () => page.evaluate(() => { const c = document.querySelector('#countModal .modal-content'), t = document.querySelector('#countModal .cg-top'); return document.documentElement.scrollWidth <= innerWidth && c.scrollWidth <= c.clientWidth + 1 && t.scrollWidth <= t.clientWidth + 1; });
  await page.evaluate(() => { localStorage.setItem('countFree', '0'); CG.start('rect'); }); assert.ok(await page.$('#countModal .cg-top #cg-snd'), '🔊 on the question screen'); assert.ok(await fits(), '320 px: the question header fits');
  await page.evaluate(() => { localStorage.setItem('countFree', '1'); CG.start('cube'); }); assert.ok(await fits(), '320 px: the 🧘 header fits');
  await page.evaluate(() => CG.close()); assert.equal((await bgm()).paused, true, '✕ closing the game stops it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'and the page coming back does not start it while the game is closed');
  assert.ok(fs.statSync('public/assets/sounds/count-bgm.mp3').size > 50000, 'the music file is there');
  // the clips exist and are small
  for (const n of [1, 2, 3]) { const b = fs.statSync('public/count-voice/t' + n + '.mp3').size; assert.ok(b > 20000 && b < 100000, 't' + n + ' ' + b); }
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('count-voice-qa: OK — silent until 🔈 Listen; then each ❓ scene reads t1…t3 (Paxa foithong); ⏹ Stop / next / ข้าม / ✕ stop it; nothing remembered; scene 1 keeps the voice pace while listening; music count-bgm loops at 0.25, 0.08 under the voice, 🔇 (kept) / 🔊 / hidden / close');
})().catch((e) => { console.error(e); process.exit(1); });
