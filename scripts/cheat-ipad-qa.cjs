// V101.493 📲 iPad Quiz round 1A (docs/features/ipad-quiz.md R5–R8) on the REAL index.html + cheat-detector.js, an iPad
// (820 × 1180 touch, iPadOS Safari UA that says "Macintosh"), Firebase stubbed, the quiz popup open:
//   R5 the page made 400 wide → one split_view with the width; wide again → split_view_end with seconds; hidden 5 s + blurred
//      3 s → awayTotalSec 8; summary.device "iPad · Safari".
//   R6 one split_view alone scores 3 → Low.
//   R7 portrait → landscape (1180 × 820) and a 300 px keyboard (height only) → no split_view.
//   R8 the red overlay says "Split screen recorded", the quiz is still running (monitor active, popup open).
//   Hidden + blurred at the same time (switching apps) counts the seconds once. A PC window resize is not a split_view.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const UA_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';

async function load(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen']) localStorage.setItem(k, '1');
    localStorage.setItem('wolfCoachSeen', 'all');
    let off = 0; const rn = Date.now; Date.now = () => rn() + off; window.__adv = (ms) => { off += ms; };
    window.__writes = [];
    const doc = (p) => ({ set: (d) => { if (p.startsWith('quiz_attempts/')) window.__writes.push(d); return Promise.resolve(); }, update: () => Promise.resolve(), get: () => Promise.resolve({ exists: false, data: () => ({}) }), onSnapshot: () => () => {}, collection: (c) => col(p + '/' + c) });
    const col = (c) => ({ doc: (id) => doc(c + '/' + id), where: () => col(c), orderBy: () => col(c), limit: () => col(c), get: () => Promise.resolve({ docs: [], empty: true, forEach() {} }), onSnapshot: () => () => {}, add: () => Promise.resolve({ id: 'x' }) });
    window.firebase = { auth: () => ({ currentUser: { uid: 'anon1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }),
      firestore: Object.assign(() => ({ collection: col, batch: () => ({ set() {}, commit: () => Promise.resolve() }) }), { FieldValue: { serverTimestamp: () => 0, arrayUnion: (...e) => ({ union: e }) } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...x) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...x); };
  });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  return { ctx, page, errors };
}

const start = (page) => page.evaluate(() => {
  userId = 'U1'; currentQuiz = { id: 'q1' }; window.__writes = [];
  document.getElementById('quizModal').style.display = 'flex';
  initCheatDetector();
});
// stop → one forced flush; every event written and the last summary
const stop = async (page) => {
  await page.evaluate(() => stopCheatDetector());
  await page.waitForTimeout(100);
  return page.evaluate(() => {
    const ev = []; let summary = null;
    for (const w of window.__writes) { const c = w.cheatMonitoring; if (c.events) ev.push(...c.events.union); summary = c.summary; }
    document.getElementById('quizModal').style.display = 'none';
    return { types: ev.map((e) => e.type), ev, summary };
  });
};
// Chromium ties screen.width to the viewport, so a real iPad screen (fixed 820 × 1180, rotating) with a narrower page is set
// through the DevTools protocol: the page size, the screen size and its orientation.
async function view(page, w, h, land) {
  const cdp = page.__cdp || (page.__cdp = await page.context().newCDPSession(page));
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true,
    screenWidth: land ? 1180 : 820, screenHeight: land ? 820 : 1180, screenOrientation: land ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
  await page.waitForTimeout(200);
}
const setHidden = (page, h) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { get: () => v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);

(async () => {
  const browser = await chromium.launch();
  try {
    const { ctx, page, errors } = await load(browser, { viewport: { width: 820, height: 1180 }, screen: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, userAgent: UA_IPAD });

    // R5 / R6 / R8: one split
    await view(page, 820, 1180, false);
    await start(page);
    await view(page, 400, 1180, false);
    await page.waitForFunction(() => window.cheatMonitor.splitViewCount === 1, null, { timeout: 3000 });
    assert.match(await page.evaluate(() => document.getElementById('cheat-monitoring-overlay').textContent), /Split screen recorded · บันทึกการแบ่งจอแล้ว/, 'R8: the overlay says the split was recorded');
    assert.ok(await page.evaluate(() => window.cheatMonitor.active && document.getElementById('quizModal').style.display === 'flex'), 'R8: the quiz goes on');
    await page.evaluate(() => window.__adv(7000));
    await view(page, 820, 1180, false);
    await page.waitForFunction(() => !window.cheatMonitor.splitAt, null, { timeout: 3000 });
    let r = await stop(page);
    const split = r.ev.filter((e) => e.type === 'split_view');
    assert.equal(split.length, 1, 'R5: one split_view per time it goes narrow');
    assert.equal(split[0].details.width, 400, 'R5: with the width');
    const end = r.ev.find((e) => e.type === 'split_view_end');
    assert.ok(end && end.details.seconds >= 7, 'R5: split_view_end with the seconds');
    assert.equal(r.summary.splitViewCount, 1);
    assert.equal(r.summary.riskScore, 3, 'R6: one split_view counts 3');
    assert.equal(r.summary.riskLabel, 'Low', 'R6: 3 → Low');
    assert.equal(r.summary.device, 'iPad · Safari', 'R5: device, an iPadOS UA with touch is an iPad');

    // R7: rotate + keyboard
    await start(page);
    await view(page, 1180, 820, true);
    await page.waitForTimeout(300);
    await view(page, 820, 1180, false);
    await page.waitForTimeout(300);
    await view(page, 820, 880, false);
    await page.waitForTimeout(300);
    await view(page, 820, 1180, false);
    await page.waitForTimeout(300);
    r = await stop(page);
    assert.ok(!r.types.includes('split_view'), 'R7: rotating and the keyboard are not a split_view: ' + r.types.join(','));

    // R5 away_total_sec: hidden 5 s, then blurred 3 s → 8; hidden + blurred together (switching apps) → counted once
    await start(page);
    await setHidden(page, true); await page.evaluate(() => window.__adv(5000)); await setHidden(page, false);
    await page.evaluate(() => { window.dispatchEvent(new Event('blur')); window.__adv(3000); window.dispatchEvent(new Event('focus')); });
    await page.evaluate(() => { window.dispatchEvent(new Event('blur')); });
    await setHidden(page, true); await page.evaluate(() => window.__adv(4000)); await setHidden(page, false);
    await page.evaluate(() => { window.dispatchEvent(new Event('focus')); });
    r = await stop(page);
    assert.equal(r.summary.awayTotalSec, 12, 'R5: 5 + 3 + (4 hidden and blurred at once) = 12 seconds away');
    assert.equal(r.summary.splitViewCount, 0);
    assert.deepEqual(errors, [], 'iPad: no page errors');
    await ctx.close();

    // a PC window made narrow is not a split_view
    const pc = await load(browser, { viewport: { width: 1366, height: 768 }, screen: { width: 1920, height: 1080 } });
    await start(pc.page);
    await pc.page.setViewportSize({ width: 700, height: 768 });   // a PC is never checked for split screen (resize happens all the time)
    await pc.page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await pc.page.waitForTimeout(300);
    r = await stop(pc.page);
    assert.ok(!r.types.includes('split_view'), 'PC: a narrow window is not a split_view');
    assert.equal(r.summary.device, 'PC · other browser');
    await pc.ctx.close();
  } finally {
    await browser.close();
  }
  console.log('cheat-ipad-qa: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
