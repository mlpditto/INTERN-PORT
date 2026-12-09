// V101.408 the 🌐 Friends rooms list of five games (🪞 Memory Fracture, 🌙 Midnight Market, 🪨 Carry 13, 🔢 Secret number, ⚫ Black &
// White) on the REAL index.html with nobody signed in and a sign-in check that answers at once. It used to ask for the sign-in
// again inside its own redraw: without end, and the page froze. Proves, for each game: opening the tab asks once, says "open in
// LINE", and the page stays alive; more redraws right after ask nothing; a redraw later than RETRY_MS asks once more; with the
// popup closed nothing asks on its own. Then, on one game: while the list stays on screen it looks again by itself about every
// 5 s; when the sign-in arrives the rooms load on the next look, the "open in LINE" line goes away and the asking stops.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const GAMES = [
  { n: '🪞', open: 'spotOpen()', tab: 'SP.online(1)', draw: 'SP._render()', close: 'SP.close()', on: 'SPOnline', err: '#spModal .spo-err', box: '#spo-code' },
  { n: '🌙', open: 'midnightOpen()', tab: 'MM.online(1)', draw: 'MM._render()', close: 'MM.close()', on: 'MMOnline', err: '#mmModal .mm-err', box: '#mmo-code' },
  { n: '🪨', open: 'rock13Open()', tab: 'R13.online(1)', draw: 'R13._render()', close: 'R13.close()', on: 'R13Online', err: '#r13Modal .r13o-err', box: '#r13o-code' },
  { n: '🔢', open: 'secretOpen()', tab: 'SN.multi(1)', draw: 'SN._render()', close: 'SN.close()', on: 'SNOnline', err: '#snModal .sno-err', box: '#sno-code' },
  { n: '⚫', open: 'bwOpen()', tab: 'BW.online()', draw: 'BW._render()', close: 'BW.close()', on: 'BWOnline', err: '#bwModal #bwo-err', box: '#bwo-code' },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['bwAnimSeen', 'spotAnimSeen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'r13AnimSeen', 'spotTourSeen', 'mmTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    for (const k of ['spotSound', 'mmSound', 'r13Sound', 'snSound', 'bwSound']) localStorage.setItem(k, 'off');
    window.__user = null; window.__subs = 0;
    const rooms = { where: () => ({ onSnapshot: (ok) => { window.__subs++; setTimeout(() => ok({ docs: [] }), 0); return () => {}; } }) };
    window.firebase = {
      auth: () => ({ get currentUser() { return window.__user; }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }),
      functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }),
      firestore: Object.assign(() => ({ collection: (name) => { if (name === 'rooms') return rooms; throw new Error('off'); } }), { FieldValue: { serverTimestamp: () => 0 } }),
    };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };   // the page's own sign-in watchdog would reload it
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    // the sign-in check answers "nobody" at once (the case that froze the page); only the asks of the rooms lists are counted
    window.__asks = 0; window.ensureFirebaseAuthReady = () => { if (/-online\.js/.test(new Error().stack || '')) window.__asks++; return Promise.resolve(null); };
  });
  const asks = () => page.evaluate(() => window.__asks);
  const run = (code) => page.evaluate(code);
  const RETRY = 5000;

  for (const G of GAMES) {
    const a0 = await asks();
    await run(G.open + '; ' + G.tab); await page.waitForSelector(G.err, { timeout: 5000 });
    await page.waitForTimeout(300);
    assert.equal(await run('1 + 1'), 2, G.n + ': the page is alive');
    assert.equal(await asks() - a0, 1, G.n + ': the tab asks for the sign-in once, not without end');
    assert.match(await page.$eval(G.err, (e) => e.textContent), /LINE/, G.n + ': says to open in LINE');
    assert.ok(await page.$(G.box), G.n + ': the rooms list is on screen');
    await run(G.draw + '; ' + G.draw + '; ' + G.draw); await page.waitForTimeout(100);
    assert.equal(await asks() - a0, 1, G.n + ': redraws right after ask nothing');
    await run(G.on + '._st().failAt -= ' + (RETRY + 500) + '; ' + G.draw); await page.waitForTimeout(100);
    assert.equal(await asks() - a0, 2, G.n + ': a redraw later than ' + RETRY + ' ms asks once more');
    await run(G.draw); await page.waitForTimeout(100);
    assert.equal(await asks() - a0, 2, G.n + ': and then waits again');
    await run(G.close);
    assert.equal(await page.$eval(G.box, (e) => e.getClientRects().length).catch(() => 0), 0, G.n + ': closed');
  }
  // every popup is closed: the waiting retries find no list on screen and ask nothing
  const closed = await asks();
  await page.waitForTimeout(RETRY + 400);
  assert.equal(await asks(), closed, 'with the popups closed nothing asks on its own');

  // one game, the list left on screen: it looks again by itself; the sign-in arrives → the rooms load, the line goes, the asking stops
  const G = GAMES[0];
  await run(G.on + '._st().failAt = 0; ' + G.open + '; ' + G.tab); await page.waitForSelector(G.err);
  assert.equal(await asks() - closed, 1, 'open again: one ask');
  await page.waitForTimeout(RETRY + 400);
  assert.equal(await asks() - closed, 2, 'the list on screen looks again by itself after ' + RETRY + ' ms — once');
  assert.ok(await page.$(G.err), 'still nobody: the line stays');
  await run('window.__user = { uid: "u1" }');
  await page.waitForFunction((on) => !!window[on]._st().unList, G.on, { timeout: RETRY + 3000 });
  await page.waitForTimeout(200);
  assert.equal(await asks() - closed, 3, 'the next look finds the sign-in');
  assert.equal(await run('window.__subs'), 1, 'the rooms are listened to once');
  assert.equal(!!(await page.$(G.err)), false, 'the "open in LINE" line is gone');
  assert.ok(await page.$(G.box), 'the rooms list is on screen');
  await page.waitForTimeout(RETRY + 400);
  assert.equal(await asks() - closed, 3, 'signed in: no more asks');
  assert.equal(await run('window.__subs'), 1);

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('rooms-signin-retry-qa: OK — 🪞 🌙 🪨 🔢 ⚫ with nobody signed in: the 🌐 Friends tab asks once (the page stays alive), says "open in LINE", redraws ask nothing, a redraw after 5 s asks once more; closed popups ask nothing; a list left on screen looks again by itself every 5 s; the sign-in arrives → rooms load, the line goes, the asking stops.');
})().catch((e) => { console.error(e); process.exit(1); });
