// V101.457 📱 iPad round A (owner 2026-12-04: "ขยายหน้าเกม ขยายปุ่ม และแก้ฟอนต์ที่ส่วนกลางใน PR เดียว", docs/features/ipad.md) on the
// REAL index.html: public/game-tablet.css + game-tablet.js scale the 15 game popups with CSS zoom on a tablet-size touch screen.
// Chromium touch tablet (isMobile, hasTouch → pointer: coarse), every game, its lobby and its play screen (the games' own hooks):
//   820 × 1180 portrait  — the popup ≥ 70 % of the width, nothing sideways, the header buttons (❓ 🔊 ✕ …) ≥ 44 × 44 on screen,
//                          the screen fits without scrolling inside the popup;
//   1180 × 820 landscape — the popup wider than the phone column (the value is printed), the same checks.
// A tap on the ✕ at the middle of its on-screen box closes the popup (taps land where they are drawn under zoom).
// Buttons / inputs take the page font on the tablet. Phone 390 × 844 (touch) and PC 1366 × 768 (mouse): with the tablet file and
// without it (the <link> turned off) every popup measures the same — width, height, zoom 1, the header button sizes, the button
// font — and nothing is written on <html>, i.e. phones and PCs look exactly as before.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const PW = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const BROWSER = process.env.IPAD_QA_BROWSER || 'chromium';   // CI installs Chromium only; locally IPAD_QA_BROWSER=webkit runs the same checks in Safari's engine

const SEEN = ['bwAnimSeen', 'spotAnimSeen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'countAnimSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'r13TourSeen', 'r13AnimSeen', 'spotTourSeen',
  'mmTourSeen', 'mmAnimSeen', 'sbTourSeen', 'sbAnimSeen', 'llTourSeen', 'llAnimSeen', 'bgrTourSeen', 'bgrAnimSeen', 'hrTourSeen', 'hrAnimSeen', 'escTourSeen', 'ptTourSeen', 'ptAnimSeen', 'sgTourSeen', 'sgAnimSeen', 'mosAnimSeen', 'escAnimSeen', 'tvAnimSeen'];   // V101.470 📈
// id, header prefix, phone-column width (before), open, play (the games' own test hooks), close
const GAMES = [
  ['cerealModal', 'ck', 560, 'cerealOpen()', "CK.botDelay(10); CK.vs('bot'); CK.me('killer'); CK.start();", 'CK.close()'],
  ['wolfModal', 'ww', 430, 'wolfOpen()', 'WW.start(); WW.night();', 'WW.close()'],
  ['countModal', 'cg', 400, 'countOpen()', "CG.start('rect')", 'CG.close()'],
  ['bwModal', 'bw', 440, 'bwOpen()', 'BW.start()', 'BW.close()'],
  ['snModal', 'sn', 420, 'secretOpen()', "SN.start(); SN.pick('gt');", 'SN.close()'],
  ['r13Modal', 'r13', 440, 'rock13Open()', 'R13._speed(5); R13.start();', 'R13.close()'],
  ['spModal', 'sp', 440, 'spotOpen()', 'SP._step(1e9); SP.start();', 'SP.close()'],
  ['mmModal', 'mm', 440, 'midnightOpen()', 'MM._step(15); MM._clock(999, 1e7); MM.start();', 'MM.close()'],
  ['sbModal', 'sb', 440, 'sealedOpen()', 'SB._bots(10, 30); SB._clock(999, 1e7); SB.start();', 'SB.close()'],
  ['llModal', 'll', 440, 'liarOpen()', 'LL._bots(10, 30); LL._clock(999, 1e7); LL.start();', 'LL.close()'],
  ['bgrModal', 'bgr', 440, 'gridOpen()', 'BGR._flip(0); BGR.K._bots(10, 30); BGR.K._clock(999, 1e7); BGR.K.start();', 'BGR.K.close()'],
  ['hrModal', 'hr', 440, 'houseOpen()', 'HR.K._bots(10, 30); HR.K._clock(999, 1e7); HR.K.start(12345);', 'HR.K.close()'],
  ['escModal', 'esc', 440, 'escapeOpen()', 'ESC.K._clock(999, 1e7); ESC.K.start(1);', 'ESC.K.close()'],
  ['ptModal', 'pt', 440, 'partyOpen()', 'PT._ms({ card: 60000 }); PT.K._bots(60000, 60001); PT.K.start(1);', 'PT.K.close()'],
  ['sgModal', 'sg', 440, 'signalOpen()', 'SG._ms({ close: 600000 }); SG.K.start(1); SG._close();', 'SG.K.close()'],   // V101.472 📈 a held close = the still play screen (paused/read now show the whole board, which scrolls by design)
];

async function load(browser, opts) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript((seen) => {
    localStorage.setItem('intern_theme', 'off');
    for (const k of seen) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all'); localStorage.setItem('bgrLang', 'en');   // V101.540 ♟ language already chosen (no picker)
    window.Audio = function (src) { this.src = String(src || ''); this.paused = true; this.loop = false; this.volume = 1; this.onended = null; };
    window.Audio.prototype.play = function () { this.paused = false; return Promise.resolve(); };
    window.Audio.prototype.pause = function () { this.paused = true; };
    window.Audio.prototype.load = function () { };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({ collection: () => ({ doc: () => ({ get: () => Promise.reject(new Error('off')), onSnapshot: () => () => {} }) }) }), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  }, SEEN);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => { if (!/access control checks/.test(e.message)) errors.push(e.message); });   // WebKit on file:// only
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    const a = document.getElementById('achievementUnlockModal'); if (a) a.style.display = 'none';
  });
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}
const run = (page, js) => page.evaluate((s) => (0, eval)('(function(){' + s + '\n})()'), js);
const shut = (page, js) => page.evaluate((s) => { try { (0, eval)(s); } catch (e) { /* already closed */ } document.querySelectorAll('.modal').forEach((m) => { if (getComputedStyle(m).display !== 'none') m.style.display = 'none'; }); }, js);

/** the open popup: on-screen box, zoom, scroll, the header buttons' on-screen sizes, the font of its buttons */
const measure = (page, [id, pre]) => page.evaluate(([id, pre]) => {
  const c = document.querySelector('#' + id + ' > .modal-content'), r = c.getBoundingClientRect();
  const vis = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
  const head = [...c.querySelectorAll('.' + pre + '-top button')].filter(vis).map((e) => { const b = e.getBoundingClientRect(); return { k: e.id || e.getAttribute('aria-label') || e.textContent.trim(), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; });
  const btn = c.querySelector('button');
  return { vw: innerWidth, vh: innerHeight, w: +r.width.toFixed(1), h: +r.height.toFixed(1), left: r.left, right: r.right, top: r.top, bottom: r.bottom, zoom: getComputedStyle(c).zoom,
    scrolls: c.scrollHeight > c.clientHeight + 1, side: c.scrollWidth > c.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1,
    head, font: btn ? getComputedStyle(btn).fontFamily : '', bodyFont: getComputedStyle(document.body).fontFamily,
    vars: document.documentElement.style.cssText,
    // every box in the popup and the font of every control: the whole layout, for the phone / PC "the same" check
    layout: [...c.querySelectorAll('*')].map((e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 10)).join(',') + (/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) ? ' ' + s.fontFamily + ' ' + s.fontSize + ' ' + s.minWidth + ' ' + s.minHeight : ''); }).join('|') };
}, [id, pre]);
const minHead = (m) => Math.min(...m.head.map((b) => Math.min(b.w, b.h)));

(async () => {
  const browser = await PW[BROWSER].launch();
  const report = [];
  // ---- tablet ------------------------------------------------------------------------------------------------------------
  {
    const { ctx, page, errors } = await load(browser, { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true });
    assert.equal(await page.evaluate(() => matchMedia(GameTablet.query).matches), true, 'the tablet query matches a touch 820 × 1180');
    for (const G of GAMES) {
      const [id, pre, W, open, play, close] = G, row = { id };
      const check = async (screen, orient) => {
        const [w, h] = orient === 'portrait' ? [820, 1180] : [1180, 820];
        await page.setViewportSize({ width: w, height: h });
        // the resize handler (60 ms later) writes this size's factor; a busy runner can be slow, so wait for it, then for a frame
        await page.waitForFunction((id) => getComputedStyle(document.documentElement).getPropertyValue('--gz-' + id).trim() === String(GameTablet.zoomFor(id, document.documentElement.clientWidth, innerHeight)), id, { timeout: 5000 });
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.waitForTimeout(150);
        const m = await measure(page, G), tag = id + ' ' + screen + ' ' + w + '×' + h;
        assert.ok(+m.zoom > 1, tag + ': zoomed (' + m.zoom + ')');
        assert.ok(!m.side && m.left >= -1 && m.right <= w + 1, tag + ': nothing sideways ' + JSON.stringify(m));
        assert.ok(m.head.length >= 2 && minHead(m) >= 43.5, tag + ': the header buttons ≥ 44 px ' + JSON.stringify(m.head));
        assert.ok(!m.scrolls && m.top >= -1 && m.bottom <= h + 1, tag + ': fits the screen without scrolling (' + m.h + ' px, zoom ' + m.zoom + ')');
        if (orient === 'portrait') assert.ok(m.w >= 0.7 * w, tag + ': ≥ 70 % of the width (' + m.w + ')');
        else assert.ok(m.w >= W + 4, tag + ': wider than the ' + W + ' px phone column (' + m.w + ')');
        assert.equal(m.font, m.bodyFont, tag + ': buttons use the page font');
        row[screen + '-' + orient] = Math.round(m.w / w * 100) + '% ×' + m.zoom;
      };
      await run(page, open); await page.waitForTimeout(400);
      await check('lobby', 'landscape'); await check('lobby', 'portrait');
      // a tap at the middle of the ✕'s on-screen box closes the popup
      const x = await page.evaluate((id) => { const b = [...document.querySelectorAll('#' + id + ' button')].find((e) => /^(Close|ปิด)$/.test(e.getAttribute('aria-label') || '') && e.getBoundingClientRect().width); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
      assert.ok(x, id + ': a ✕ in the lobby');
      await page.touchscreen.tap(x[0], x[1]); await page.waitForTimeout(300);
      assert.equal(await page.evaluate((id) => getComputedStyle(document.getElementById(id)).display, id), 'none', id + ': a tap on the ✕ where it is drawn closes the popup');
      await run(page, open); await page.waitForTimeout(200); await run(page, play);
      if (id === 'spModal') await page.waitForFunction(() => SP._g() && SP._g().phase === 'look', null, { timeout: 8000 });
      await page.waitForTimeout(500);
      await check('play', 'portrait'); await check('play', 'landscape');
      await shut(page, close); await page.setViewportSize({ width: 820, height: 1180 });
      report.push(row);
    }
    assert.deepEqual(errors, [], 'tablet: no page errors');
    await ctx.close();
  }
  console.table(report);
  // ---- phone and PC: exactly as without the tablet file -----------------------------------------------------------------
  for (const [label, opts] of [['phone 390 × 844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['PC 1366 × 768 mouse', { viewport: { width: 1366, height: 768 } }],
    ['phone on its side 844 × 390', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }]]) {
    const { ctx, page, errors } = await load(browser, opts);
    assert.equal(await page.evaluate(() => matchMedia(GameTablet.query).matches), false, label + ': not a tablet');
    const home = () => page.evaluate(() => [...document.querySelectorAll('#main-app button, #main-app input')].slice(0, 400).map((e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return [b.left, b.top, b.width, b.height].map(Math.round).join(',') + ' ' + s.fontFamily + ' ' + s.fontSize; }).join('|'));
    const h1 = await home(); await page.evaluate(() => { document.querySelector('link[href^="game-tablet.css"]').disabled = true; });
    const h2 = await home(); await page.evaluate(() => { document.querySelector('link[href^="game-tablet.css"]').disabled = false; });
    assert.equal(h1, h2, label + ': the home buttons / inputs are the same with and without the tablet file');
    for (const G of GAMES) {
      await run(page, G[3]); await page.waitForTimeout(300);
      // with / without the file, back to back; a running animation or clock can move a box between two reads, so up to 3 tries
      const toggle = (off) => page.evaluate((o) => { document.querySelector('link[href^="game-tablet.css"]').disabled = o; }, off);
      let a, b;
      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => document.getAnimations().forEach((x) => x.pause()));
        a = await measure(page, G); await toggle(true); b = await measure(page, G); await toggle(false);
        if (JSON.stringify(a) === JSON.stringify(b)) break;
        await page.waitForTimeout(300);
      }
      assert.equal(a.vars, '', label + ' ' + G[0] + ': nothing written on <html>');
      assert.equal(a.zoom, '1', label + ' ' + G[0] + ': not zoomed');
      assert.deepEqual(a, b, label + ' ' + G[0] + ': the same with and without the tablet file (every box, every control font)');
      await shut(page, G[5]);
    }
    assert.deepEqual(errors, [], label + ': no page errors');
    await ctx.close();
    console.log('✓ ' + label + ': all ' + GAMES.length + ' popups unchanged');
  }
  await browser.close();
  console.log('PASS ipad-layout-qa: 15 game popups bigger on a touch tablet (portrait ≥ 70 %, landscape wider), header ≥ 44 px, page font; phone / PC unchanged');
})().catch((e) => { console.error(e); process.exit(1); });
