// V101.410 ⚫⚪ Shadow tiles start screen, layout A (owner pick 2026-11-29 from mock-bw-lobby/: "A · แถบเดียวแบบเกมอื่น") on the REAL
// index.html, 390×844. Proves: English first with Thai + Korean on hover; the rules in two lines; one rail 🤖 Bot │ 📱 2 players │
// 🌐 Friends (no fourth button); 🤖: three levels with their names, the picked one marked, "🏆 won w of n at this level" only for
// a level that was played, the 🧠 line only at Hard; 📱: two name boxes and the pass-the-phone line, no levels; 🌐: a second rail
// ⏱️ A turn each │ ⚡ Live · 30 s, 🌐 stays on for both and comes back to the one that was open, the rooms panel is English (Room
// code · Join · 📤 Invite in LINE · ＋ New live room); nothing Thai is visible on any of the four screens; ▸ Start starts a
// game; 360 and 320 px: the rules stay two lines, no button is cut, nothing sideways.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'bwTourSeen', 'bwAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('shadowSound', 'off');
    if (!localStorage.getItem('shadowStats')) localStorage.setItem('shadowStats', JSON.stringify({ l2: { w: 1, l: 2, d: 0 } }));
    window.Audio = function () {}; window.Audio.prototype.play = function () { return Promise.resolve(); }; window.Audio.prototype.pause = function () {};
    const rooms = { where: () => ({ onSnapshot: (ok) => { setTimeout(() => ok({ docs: [] }), 0); return () => {}; } }) };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }),
      firestore: Object.assign(() => ({ collection: (n) => { if (n === 'rooms') return rooms; throw new Error('off'); } }), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    window.myUserDoc = { nickName: 'Ditto', pixel: '1011104' }; window.db = window.db || firebase.firestore(); bwOpen(); BW.level(2);
  });
  const TH = /[฀-๿]/, KR = /[가-힯]/;
  const rail = (sel) => page.$$eval(sel + ' button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : '')));
  const hover = (sel) => page.$$eval(sel, (e) => e.map((x) => x.title));
  const both = async (sel, what) => { const t = await hover(sel); assert.ok(t.length && t.every((x) => TH.test(x) && KR.test(x)), what + ': Thai + Korean on hover — ' + JSON.stringify(t)); };
  /** what is visible, without my name */
  const seen = () => page.$eval('#bwModal .bw', (b) => b.innerText.replace('Ditto', ''));

  // the rules: two lines, English; Thai + Korean on hover
  assert.deepEqual(await page.$eval('#bw-rule', (r) => r.innerText.split('\n')), ['⚫ even · ⚪ odd — you only see their colour', 'Higher number wins the turn · first to 5 of 9']);
  await both('#bw-rule', 'the rules');
  const lines = (sel) => page.$eval(sel, (r) => Math.round(r.getBoundingClientRect().height / parseFloat(getComputedStyle(r).lineHeight)));
  assert.equal(await lines('#bw-rule'), 2, 'two lines at 390 px');

  // 🤖 Bot: one rail of three, levels with names, the won line, the 🧠 line
  assert.deepEqual(await rail('#bwModal [aria-label="Who"]'), ['🤖 Bot*', '📱 2 players', '🌐 Friends'], 'one rail, three ways (the live room moved into 🌐)');
  await both('#bwModal [aria-label="Who"] button', 'the rail');
  assert.equal(!!(await page.$('#bw-how')), false, 'no second rail with the bot');
  assert.deepEqual(await page.$$eval('#bwModal .bw-lv3 button', (b) => b.map((x) => [x.id, x.innerText.replace(/\s+/g, ' '), x.classList.contains('on'), x.getAttribute('aria-pressed')])),
    [['bw-lv1', '🥄 Easy', false, 'false'], ['bw-lv2', '🥄🥄 Medium', true, 'true'], ['bw-lv3', '🥄🥄🥄 Hard 🧠', false, 'false']]);
  await both('#bwModal .bw-lv3 button', 'the levels');
  assert.equal(await page.$eval('#bw-won', (e) => e.textContent), '🏆 won 1 of 3 at this level'); await both('#bw-won', 'the won line');
  assert.equal(!!(await page.$('#bw-l3-note')), false);
  await page.click('#bw-lv1'); assert.equal(!!(await page.$('#bw-won')), false, 'a level never played has no won line');
  await page.click('#bw-lv3');
  assert.equal(await page.$eval('#bw-l3-note', (e) => e.textContent), '🧠 Played tiles don\'t fade · the notebook hides your numbers'); await both('#bw-l3-note', 'the 🧠 line');
  assert.equal(await page.$eval('#bw-start', (b) => b.textContent), '▸ Start'); await both('#bw-start', 'Start');
  assert.doesNotMatch(await seen(), TH, '🤖 screen: nothing Thai is visible');
  await page.click('#bw-lv2');

  // 📱 2 players
  await page.click('#bw-who-two');
  assert.deepEqual(await rail('#bwModal [aria-label="Who"]'), ['🤖 Bot', '📱 2 players*', '🌐 Friends']);
  assert.deepEqual(await page.evaluate(() => [document.getElementById('bw-n1').placeholder, document.getElementById('bw-n2').placeholder, document.getElementById('bw-two-note').textContent, !!document.querySelector('#bwModal .bw-lv3'), !!document.getElementById('bw-won'), document.getElementById('bw-start').textContent]),
    ['1️⃣ Name', '2️⃣ Name', 'Pass the phone each turn · no internet', false, false, '▸ Start']);
  await both('#bw-two-note', 'the pass-the-phone line');
  assert.doesNotMatch(await seen(), TH, '📱 screen: nothing Thai is visible');

  // 🌐 Friends: the second rail; ⏱️ first; the panel in English
  await page.click('#bw-who-online'); await page.waitForSelector('#bwo-new');
  assert.deepEqual(await rail('#bwModal [aria-label="Who"]'), ['🤖 Bot', '📱 2 players', '🌐 Friends*']);
  assert.deepEqual(await rail('#bw-how'), ['⏱️ A turn each*', '⚡ Live · 30 s']); await both('#bw-how button', 'the second rail');
  assert.deepEqual(await page.evaluate(() => [document.getElementById('bwo-code').placeholder, document.getElementById('bwo-join').textContent, document.getElementById('bwo-new').textContent, !!document.getElementById('bw-start'), !!document.querySelector('#bwModal .bw-lv3')]),
    ['Room code', 'Join', '📤 Invite in LINE', false, false]);
  await both('#bwo-join, #bwo-new, #bwo-code', 'the room buttons');
  await page.click('#bwo-join'); assert.equal(await page.$eval('#bwo-msg', (e) => e.textContent), 'Enter the 4-digit code');
  assert.doesNotMatch(await seen(), TH, '🌐 ⏱️ screen: nothing Thai is visible');
  await page.click('#bw-how-live'); await page.waitForSelector('#bwo-live');
  assert.deepEqual(await rail('#bw-how'), ['⏱️ A turn each', '⚡ Live · 30 s*']);
  assert.deepEqual(await rail('#bwModal [aria-label="Who"]'), ['🤖 Bot', '📱 2 players', '🌐 Friends*'], '🌐 stays on for the live room');
  assert.deepEqual(await page.evaluate(() => [document.getElementById('bwo-live').textContent, document.getElementById('bwo-join').textContent, !!document.getElementById('bwo-new')]), ['＋ New live room', 'Join', false]);
  await both('#bwo-live', 'the live button');
  assert.doesNotMatch(await seen(), TH, '🌐 ⚡ screen: nothing Thai is visible');
  await page.click('#bw-who-online'); assert.deepEqual(await rail('#bw-how'), ['⏱️ A turn each', '⚡ Live · 30 s*'], 'a tap on 🌐 keeps the one that is open');
  await page.click('#bw-who-bot'); await page.click('#bw-who-online'); await page.waitForSelector('#bwo-new');
  assert.deepEqual(await rail('#bw-how'), ['⏱️ A turn each*', '⚡ Live · 30 s'], 'from 🤖, 🌐 opens ⏱️');

  // 360 and 320 px: two lines of rules, nothing cut, nothing sideways — on every screen
  for (const w of [360, 320]) {
    await page.setViewportSize({ width: w, height: 640 });
    for (const k of ['bot', 'two', 'online', 'live']) {
      await page.evaluate((k) => BW.who(k), k);
      assert.equal(await lines('#bw-rule'), 2, w + ' px ' + k + ': the rules stay two lines');
      const cut = await page.$$eval('#bwModal .bw-rail button, #bwModal .bw-lv3 button, #bwModal .bw-go', (b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.id + ' ' + x.scrollWidth + '>' + x.clientWidth));
      assert.deepEqual(cut, [], w + ' px ' + k + ': no button is cut');
      assert.ok(await page.$eval('#bwModal .modal-content', (el) => el.scrollWidth <= el.clientWidth + 1), w + ' px ' + k + ': nothing sideways');
      const r = await page.$$eval('#bwModal .bw-rail', (rs) => rs.every((x) => { const a = x.getBoundingClientRect(), m = document.querySelector('#bwModal .modal-content').getBoundingClientRect(); return a.left >= m.left && a.right <= m.right; }));
      assert.ok(r, w + ' px ' + k + ': the rails sit inside the popup');
    }
  }

  // ▸ Start starts a game
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => BW.who('bot')); await page.click('#bw-start');
  assert.ok(await page.$('#bw-table'), '▸ Start starts the game');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('shadow-lobby-qa: OK — rules in two English lines (TH + KR hover); one rail 🤖 Bot │ 📱 2 players │ 🌐 Friends; levels Easy / Medium / Hard 🧠 + "🏆 won w of n" only when played + the 🧠 line at Hard; 📱 names + pass-the-phone line; 🌐 second rail ⏱️ A turn each │ ⚡ Live · 30 s, English rooms panel; nothing Thai visible on the four screens; 360 + 320 px fit; ▸ Start starts');
})().catch((e) => { console.error(e); process.exit(1); });
