// V101.410 🧑‍🎨 Pixel │ 🖼 LINE photo (owner 2026-11-29: "ให้ user เลือกภาพจาก LINE PROFILE แทน Pixel ได้ หากต้องการ") on the REAL
// index.html, 390×844. Proves: without a LINE photo the ✏️ sheet has no switch; with one it has 🧑‍🎨 Pixel │ 🖼 LINE photo (Thai +
// Korean on hover), Pixel first; 🖼 shows the photo, no part rails, no 🎲, the Name stays; 💾 writes face 'line', pixel '' and the
// pixel set aside (pixelKeep) — with no pixel the rooms and the Top 3 fall back to the LINE photo (the server code is not
// changed); the lobby row (⚫ 🔢), the title-row face (🪨 🐺) and my 🐺 seat show the photo; a lobby visit makes or saves no new
// pixel; back to 🧑‍🎨 puts the same pixel back; a LINE photo that is gone brings the pixel back by itself; before the user doc
// loads the phone remembers the pick; 320 px fits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const PHOTO = 'https://profile.line-scdn.net/sample-photo', PX = '1011104';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#f472b6"/></svg>';
// the server hands on the pixel only when it is 7 digits, else the LINE photo: an empty users.pixel = the photo
assert.match(fs.readFileSync('functions/room-act.js', 'utf8'), /pic: \/\^https:\\\/\\\/\/\.test\(x\.pictureUrl \|\| ''\) \? String\(x\.pictureUrl\)\.slice\(0, 500\) : '', px: \/\^\\d\{7\}\$\/\.test\(x\.pixel \|\| ''\) \? x\.pixel : ''/, 'roomAct me(): no pixel → the LINE photo');
assert.match(fs.readFileSync('functions/index.js', 'utf8'), /px: \/\^\\d\{7\}\$\/\.test\(u\.pixel \|\| ''\) \? u\.pixel : ''/, 'gameTop: no pixel → the LINE photo');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['bwAnimSeen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'r13AnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    window.Audio = function () {}; window.Audio.prototype.play = function () { return Promise.resolve(); }; window.Audio.prototype.pause = function () {};
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith('file:')) return r.continue(); if (u === PHOTO) return r.fulfill({ contentType: 'image/svg+xml', body: SVG }); return r.abort(); });
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate((PX) => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    window.myUserDoc = { nickName: 'Ditto', pixel: PX }; window.__w = [];
    userId = 'U1'; isPreview = false;   // eslint-disable-line no-undef
    db.collection = ((c) => ({ doc: (id) => ({ update: (x) => { window.__w.push(['update', c, id, x]); return Promise.resolve(); }, set: (x) => { window.__w.push(['set', c, id, x]); return Promise.resolve(); } }) }));   // eslint-disable-line no-undef
  }, PX);
  const writes = () => page.evaluate(() => window.__w);
  const rowFace = (m) => page.$eval('#' + m + ' #pxa-row', (r) => ({ svg: !!r.querySelector('.pxa svg'), img: (r.querySelector('img.pxa-ph') || {}).src || '' }));

  // no LINE photo (none, a placeholder, not https): no switch
  await page.evaluate(() => bwOpen());
  for (const u of ['', 'https://via.placeholder.com/150/000000/FFFFFF/?text=User', 'http://profile.line-scdn.net/x']) {
    await page.evaluate((u) => { window.myUserDoc.pictureUrl = u; PixelAvatar.edit(); }, u);
    assert.deepEqual(await page.evaluate(() => [!!document.getElementById('pxa-use'), PixelAvatar.photo(), PixelAvatar.line(), document.querySelectorAll('#pxModal .pxa-rl').length]), [false, '', false, 7], 'no LINE photo (' + u + '): no switch');
    await page.evaluate(() => PixelAvatar.close());
  }

  // with a LINE photo: 🧑‍🎨 Pixel │ 🖼 LINE photo, Pixel first
  await page.evaluate((u) => { window.myUserDoc.pictureUrl = u; BW.lobby(); }, PHOTO);
  assert.deepEqual(await rowFace('bwModal'), { svg: true, img: '' }, 'the pixel is the face until I pick the photo');
  await page.click('#pxa-edit');
  assert.deepEqual(await page.$$eval('#pxa-use button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''))), ['🧑‍🎨 Pixel*', '🖼 LINE photo']);
  assert.ok(await page.$$eval('#pxa-use button', (b) => b.every((x) => /[฀-๿]/.test(x.title) && /[가-힯]/.test(x.title))), 'Thai + Korean on hover');
  assert.equal(await page.$$eval('#pxModal .pxa-rl', (e) => e.length), 7);
  await page.click('#pxa-use-line');
  assert.deepEqual(await page.evaluate(() => ({ photo: document.getElementById('pxa-photo').src, rails: document.querySelectorAll('#pxModal .pxa-rl').length, dice: !!document.getElementById('pxa-dice'), note: document.getElementById('pxa-line').innerText.replace(/\s+/g, ' '), hover: /[฀-๿]/.test(document.getElementById('pxa-line').title) && /[가-힯]/.test(document.getElementById('pxa-line').title), name: document.getElementById('pxa-name').value, on: [...document.querySelectorAll('#pxa-use button')].map((b) => b.getAttribute('aria-pressed')) })),
    { photo: PHOTO, rails: 0, dice: false, note: 'Your LINE photo is your face in the games. Friends in a room see it.', hover: true, name: 'Ditto', on: ['false', 'true'] }, '🖼: the photo, no rails, no 🎲, the name stays');
  await page.waitForFunction(() => { const i = document.getElementById('pxa-photo'); return i.complete && i.naturalWidth > 0; });
  assert.deepEqual(await page.$eval('#pxa-photo', (i) => { const r = i.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(i).borderRadius]; }), [120, 120, '50%'], 'a round photo, 120 px');
  assert.equal((await writes()).length, 0, 'nothing is written before 💾');
  await page.click('#pxa-save');
  assert.deepEqual((await writes()).slice(-1), [['update', 'users', 'U1', { face: 'line', pixel: '', pixelKeep: PX }]], '💾 = face line, no pixel (rooms + Top 3 fall back to the photo), the pixel set aside');
  assert.deepEqual(await page.evaluate(() => [window.myUserDoc.face, window.myUserDoc.pixel, window.myUserDoc.pixelKeep, localStorage.getItem('pxFace'), PixelAvatar.line(), PixelAvatar.mine()]), ['line', '', PX, 'line', true, '']);
  assert.deepEqual(await rowFace('bwModal'), { svg: false, img: PHOTO }, '⚫ the lobby row shows the photo');
  assert.deepEqual(await page.$eval('#bwModal #pxa-row img.pxa-ph', (i) => { const r = i.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(i).objectFit, getComputedStyle(i).borderRadius]; }), [52, 52, 'cover', '50%']);

  // the other places: 🔢 row, 🪨 + 🐺 title-row face, my 🐺 seat; a visit makes or saves nothing
  const n = (await writes()).length;
  await page.evaluate(() => { BW.close(); secretOpen(); });
  assert.deepEqual(await rowFace('snModal'), { svg: false, img: PHOTO }, '🔢 row');
  await page.evaluate(() => { SN.close(); rock13Open(); });
  assert.equal(await page.$eval('#r13Modal .r13-top #pxa-face img.pxa-ph', (i) => i.src), PHOTO, '🪨 title-row face');
  assert.equal(!!(await page.$('#pxa-ready')), false, 'no "🎲 Your pixel is ready"');
  await page.evaluate(() => { R13.close(); wolfOpen(); });
  assert.equal(await page.$eval('#wolfModal .ww-top #pxa-face img.pxa-ph', (i) => i.src), PHOTO, '🐺 title-row face');
  await page.evaluate(() => { WW.start(); WW.night(); });
  assert.equal(await page.$eval('#wolfModal .ww-seat.me .f img.pxa-ph', (i) => i.src), PHOTO, '🐺 my seat');
  await page.evaluate(() => WW.close());
  assert.equal((await writes()).length, n, 'the visits wrote nothing: no new pixel is made');
  assert.equal(await page.evaluate(() => window.myUserDoc.pixel), '');

  // ✏️ again: 🖼 is on; back to 🧑‍🎨 = the same pixel
  await page.evaluate(() => bwOpen()); await page.click('#pxa-edit');
  assert.deepEqual(await page.$$eval('#pxa-use button', (b) => b.map((x) => x.classList.contains('on'))), [false, true]);
  await page.click('#pxa-use-pixel');
  assert.deepEqual(await page.evaluate(() => [PixelAvatar._draft(), document.querySelectorAll('#pxModal .pxa-rl').length, !!document.getElementById('pxa-dice'), !!document.getElementById('pxa-photo')]), [PX, 7, true, false], 'the rails are back with my pixel');
  await page.click('#pxa-save');
  assert.deepEqual((await writes()).slice(-1), [['update', 'users', 'U1', { face: 'pixel', pixel: PX, pixelKeep: '' }]]);
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('pxFace'), PixelAvatar.line(), PixelAvatar.mine()]), ['pixel', false, PX]);
  assert.deepEqual(await rowFace('bwModal'), { svg: true, img: '' });
  await page.click('#pxa-edit'); await page.click('#pxa-save');
  assert.deepEqual((await writes()).slice(-1), [['update', 'users', 'U1', { pixel: PX }]], 'staying on 🧑‍🎨 writes the pixel only, as before');

  // the LINE photo is gone → the pixel comes back by itself
  await page.evaluate((PX) => { window.myUserDoc = { nickName: 'Ditto', face: 'line', pixel: '', pixelKeep: PX, pictureUrl: '' }; BW.lobby(); }, PX);
  assert.deepEqual(await rowFace('bwModal'), { svg: true, img: '' });
  assert.deepEqual((await writes()).slice(-1), [['update', 'users', 'U1', { face: 'pixel', pixel: PX, pixelKeep: '' }]], 'no photo any more: back to the pixel, written');

  // before the user doc loads, the phone remembers the pick
  await page.evaluate((u) => { window.myUserDoc = null; localStorage.setItem('pxFace', 'line'); userProfile = { pictureUrl: u }; BW.lobby(); }, PHOTO);   // eslint-disable-line no-undef
  assert.deepEqual(await rowFace('bwModal'), { svg: false, img: PHOTO }, 'no doc yet: the photo from the phone\'s memory');
  await page.evaluate(() => { localStorage.setItem('pxFace', 'pixel'); BW.lobby(); });
  assert.deepEqual(await rowFace('bwModal'), { svg: true, img: '' });

  // 320 px: the sheet with the switch fits sideways
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate((a) => { window.myUserDoc = { nickName: 'Ditto', pixel: a[0], pictureUrl: a[1] }; PixelAvatar.edit(); }, [PX, PHOTO]);
  for (const k of ['pixel', 'line']) {
    await page.click('#pxa-use-' + k);
    assert.ok(await page.$eval('#pxModal .modal-content', (el) => el.scrollWidth <= el.clientWidth + 1), '320 px ' + k + ': nothing sideways');
    assert.ok(await page.$$eval('#pxa-use button', (b) => b.every((x) => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().height >= 32)), '320 px: the switch fits');
  }
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('face-line-qa: OK — no LINE photo: no switch; 🧑‍🎨 Pixel │ 🖼 LINE photo (TH + KR); 🖼 = the photo, no rails; 💾 face line + pixel \'\' + pixelKeep (server falls back to the photo); ⚫ 🔢 rows, 🪨 🐺 title face, 🐺 seat show it; visits write nothing; back to 🧑‍🎨 = the same pixel; photo gone → pixel back; phone memory before the doc; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
