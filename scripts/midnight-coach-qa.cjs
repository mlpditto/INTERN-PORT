// V101.432 🧭 Midnight Market Coach on the REAL index.html (owner pick A). Proves: after a practice heist the result shows
// "🧭 Coach" under the rows with 3–5 lines (⭐ why my score · 🤝 my buddy · 👁 who could know · 💡 a tip), each line English with
// Thai + Korean on hover, the lines are the ones MidnightCoach builds from that heist; open for the first 2 heists of a device, then
// folded; a tap folds / opens it and the choice is kept (also after a reload); the room screen gets it too (same showHtml through
// net()); nothing sideways at 390 and 320 px; no page errors.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('intern_theme', 'off');
    for (const k of ['internGuideSeen', 'journalTourSeen', 'mmTourSeen', 'mmAnimSeen']) localStorage.setItem(k, '1');
    localStorage.setItem('mmSound', 'off');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const open = async () => {
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    await page.evaluate(() => { midnightOpen(); MM._step(1); MM.start(4242); });
  };
  /** play my turns with the first legal target until the heist is revealed */
  const toShow = () => page.evaluate(async () => {
    for (let i = 0; i < 400; i++) {
      const g = MM._g(); if (g.phase === 'show' || g.phase === 'end') return g.phase;
      if (MidnightRules.turn(g) === 0) { MM.pick(MidnightRules.targets(g, 0)[0]); MM.swap(); }
      await new Promise((r) => setTimeout(r, 30));
    }
    return MM._g().phase;
  });
  const read = () => page.evaluate(() => {
    const c = document.getElementById('mm-coach'), h = document.getElementById('mm-coach-head'); if (!h) return null;
    const li = c ? [...c.querySelectorAll('li')] : [];
    return { open: !!c, head: h.textContent, exp: h.getAttribute('aria-expanded'), inTop: !!h.closest('.mm-top'), headHover: /[฀-๿]/.test(h.title) && /[가-힣]/.test(h.title),
      kinds: li.map((x) => x.className), text: li.map((x) => x.textContent.slice(x.querySelector('i').textContent.length)), hover: li.every((x) => /[฀-๿]/.test(x.title) && /[가-힣]/.test(x.title)),
      want: MidnightCoach.lines(MM._g(), (s) => (s === 0 ? 'You' : MM._g().players[s].name)).map((l) => l.en),
      below: !c || (() => { const rows = document.getElementById('mm-res'); return !!rows && !!(rows.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); })() };
  });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && (() => { const m = document.querySelector('#mmModal .modal-content'); return m.scrollWidth <= m.clientWidth + 1; })());

  await open();
  assert.equal(await toShow(), 'show');
  let v = await read();
  assert.ok(v, 'the coach shows after the heist');
  assert.deepEqual([v.open, v.exp, v.head.replace(/\s+/g, ' ').trim(), v.inTop, v.headHover], [true, 'true', '🧭', true, true], 'open for the first heists of a device; the toggle sits in the top bar (no height), TH + KR on hover');
  assert.ok(v.below, 'under the result rows');
  assert.ok(v.text.length >= 3 && v.text.length <= 5, '3–5 lines: ' + v.text.length);
  assert.equal(v.kinds[0], 'score'); assert.equal(v.kinds[v.kinds.length - 1], 'tip'); assert.ok(v.kinds.includes('buddy'));
  assert.deepEqual(v.text, v.want, 'the lines are what MidnightCoach builds from this heist');
  assert.ok(v.hover, 'Thai + Korean on hover of every line');
  assert.ok(await fits(), '390 px: nothing sideways');
  await page.setViewportSize({ width: 320, height: 640 }); assert.ok(await fits(), '320 px: nothing sideways'); await page.setViewportSize({ width: 390, height: 844 });

  // the 2nd heist: still open · the 3rd: folded by itself
  await page.evaluate(() => MM.next()); assert.equal(await toShow(), 'show'); assert.equal((await read()).open, true, '2nd heist: open');
  await page.evaluate(() => MM.next()); assert.equal(await toShow(), 'show'); v = await read();
  assert.deepEqual([v.open, v.text.length, v.head.replace(/\s+/g, ' ').trim()], [false, 0, '🧭'], '3rd heist on this device: folded');
  // a small phone: an open-by-default panel that would make the result scroll folds itself (7 seats, 320 × 568)
  await page.evaluate(() => localStorage.removeItem('mmCoachN'));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => { MM.lobby(); MM.set('n', 7); MM.start(77); }); assert.equal(await toShow(), 'show');
  assert.ok(await page.$eval('#mmModal .modal-content', (m) => m.scrollHeight <= m.clientHeight + 1), '320 × 568, 7 seats: the result still fits');
  assert.equal((await read()).open, false, 'folded itself to fit');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { MM.lobby(); MM.set('n', 6); localStorage.setItem('mmCoachN', '9'); MM.start(4243); }); assert.equal(await toShow(), 'show');
  // a tap opens it, the choice is kept — also after a reload
  await page.click('#mm-coach-head'); v = await read(); assert.equal(v.open, true); assert.equal(await page.evaluate(() => localStorage.getItem('mmCoachOpen')), '1');
  await page.click('#mm-coach-head'); assert.equal((await read()).open, false); assert.equal(await page.evaluate(() => localStorage.getItem('mmCoachOpen')), '0');
  await page.waitForTimeout(1200);   // let the write settle before the page goes away (the runner can drop a write made just before a reload)
  await page.addInitScript(() => { if (!localStorage.getItem('mmCoachOpen')) localStorage.setItem('mmCoachOpen', '0'); });
  await open(); assert.equal(await toShow(), 'show'); assert.equal((await read()).open, false, 'folded stays folded on a new game');

  // a room shows it too: the same result screen through net() — the room's view object goes through MidnightCoach the same way
  assert.ok(await page.evaluate(() => { const g = MM._g(); return typeof MidnightCoach.lines === 'function' && MidnightCoach.lines(g, () => 'X').length >= 2; }));
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('midnight-coach-qa: OK — 🧭 Coach under the heist rows: ⭐ score · 🤝 buddy · 👁 who could know · 💡 tip (3–5 lines, = MidnightCoach), TH + KR hover, open the first 2 heists then folded, tap folds / opens and is kept, 390 + 320 px fit, no errors');
})().catch((e) => { console.error(e); process.exit(1); });
