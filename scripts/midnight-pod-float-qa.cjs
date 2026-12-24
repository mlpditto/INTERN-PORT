// V101.623 🎧 the Midnight podcast player is a lean floating pill you can move (docs/features/midnight.md § lean + float, F1–F12) on the REAL index.html.
// Owner 2026-12-24 via PO: "Podcast ปรับให้ lean และ float ย้ายตำแหน่งได้". Fake Audio; normal motion (not reduced) so :active effects count.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOT = process.env.SHOT || '';
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

async function open(ctx) {
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const go = async () => {
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); document.body.classList.add('lang-th-on'); });
  };
  await go();
  return { page, errors, go };
}
async function context(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('qa-seeded')) { sessionStorage.setItem('qa-seeded', '1'); for (const k of ['internGuideSeen', 'journalTourSeen', 'mmTourSeen', 'mmAnimSeen', 'gamesRowOpen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off'); }
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
    window.__pods = [];
    window.Audio = function (src) { this.src = src; this.paused = true; this.ended = false; this.currentTime = 72; this.duration = 309.1; if (/podcast/.test(src)) window.__pods.push(this); };
    window.Audio.prototype.play = function () { this.paused = false; return Promise.resolve(); };
    window.Audio.prototype.pause = function () { this.paused = true; };
  });
  return ctx;
}
const pill = (page) => page.evaluate(() => {
  const b = document.getElementById('mm-podbar'); if (!b || b.hidden) return null;
  const r = b.getBoundingClientRect(), f = document.getElementById('unified-fab-btn'), fr = { l: f.offsetLeft, t: f.offsetTop, r: f.offsetLeft + f.offsetWidth, b: f.offsetTop + f.offsetHeight };
  const tm = document.getElementById('mm-podbar-tm').getBoundingClientRect(), pp = document.getElementById('mm-podbar-pp').getBoundingClientRect();
  let saved = null; try { saved = JSON.parse(localStorage.getItem('mmPodPos')); } catch (e) { }
  return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: Math.round(r.width), h: Math.round(r.height), iw: innerWidth, ih: innerHeight,
    onFab: !(r.right <= fr.l || r.left >= fr.r || r.bottom <= fr.t || r.top >= fr.b), inside: r.left >= 8 - 0.5 && r.top >= 8 - 0.5 && r.right <= innerWidth - 8 + 0.5 && r.bottom <= innerHeight - 8 + 0.5,
    tm: { x: tm.left + tm.width / 2, y: tm.top + tm.height / 2 }, pp: { x: pp.left + pp.width / 2, y: pp.top + pp.height / 2 },
    paused: window.__pods[0].paused, saved, z: getComputedStyle(b).zIndex, pad: document.body.classList.contains('mm-podbar-on'), sw: document.documentElement.scrollWidth,
    aria: b.getAttribute('aria-label'), desc: b.getAttribute('aria-description'), ppAria: document.getElementById('mm-podbar-pp').getAttribute('aria-label'), xAria: document.getElementById('mm-podbar-x').getAttribute('aria-label') };
});
const start = async (page) => {   // 🎧 on the 🌙 card → the pill
  await page.evaluate(() => document.getElementById('sch-mm-btn').scrollIntoView({ block: 'center' }));
  await page.click('#sch-mm-pod');
};
const drag = async (page, from, to, shot) => {   // a mouse drag in steps; shot = a picture while the finger is still down
  await page.mouse.move(from.x, from.y); await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  if (shot) await page.screenshot({ path: shot });
  await page.mouse.up();
};

(async () => {
  const browser = await chromium.launch();
  try {
    if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
    for (const [w, h] of [[320, 568], [390, 844]]) {
      const ctx = await context(browser, w, h);
      const { page, errors, go } = await open(ctx);
      await start(page);
      let p = await pill(page);
      ok(!!p && p.h <= 48 && p.w <= 150, `F1 ${w}: lean pill ${p && p.w} × ${p && p.h} (≤ 150 × 48)`);
      ok(p.inside && !p.onFab && Math.round(p.l) === 8 && Math.round(p.ih - p.b) === 20, `F1 ${w}: bottom-left by default (left ${Math.round(p.l)}, ${Math.round(p.ih - p.b)} px from the bottom), clear of ➕`);
      ok(!p.pad && p.sw <= p.iw, `F1 ${w}: no extra page room, no side scroll`);
      ok(/·.*·/.test(p.aria) && /·.*ลาก.*·/.test(p.desc) && /·.*·/.test(p.ppAria) && /·.*·/.test(p.xAria), `F12 ${w}: 3-language labels on the pill, ▶/⏸, ✕ + how to move it`);
      ok(!p.paused, `F1 ${w}: playing`);
      if (SHOT) await page.screenshot({ path: path.join(SHOT, `float-th-${w}-default.png`) });
      // F2 mouse drag from the time → up to the middle of the screen; the play state stays; the place is saved
      const to = { x: w / 2, y: 140 };
      await drag(page, p.tm, to, SHOT && path.join(SHOT, `float-th-${w}-dragging.png`));
      let q = await pill(page);
      ok(Math.abs((q.tm.x) - to.x) < 3 && Math.abs(q.tm.y - to.y) < 3, `F2 ${w}: a mouse drag moves the pill (time now at ${Math.round(q.tm.x)},${Math.round(q.tm.y)})`);
      ok(!q.paused, `F2 ${w}: the drag did not press anything (still playing)`);
      ok(q.saved && q.saved.x > 0 && q.saved.x < 1 && q.saved.y > 0 && q.saved.y < 0.5, `F10 ${w}: the place is kept in localStorage.mmPodPos ${JSON.stringify(q.saved)}`);
      if (SHOT) await page.screenshot({ path: path.join(SHOT, `float-th-${w}-moved.png`) });
      // F3 a drag that starts on ⏸ moves, and does not pause
      await drag(page, q.pp, { x: q.pp.x + 40, y: q.pp.y + 60 });
      const q2 = await pill(page);
      ok(Math.round(q2.l - q.l) === 40 && Math.round(q2.t - q.t) === 60 && !q2.paused, `F3 ${w}: a drag that starts on ⏸ moves the pill (+40, +60) and does not pause`);
      // F4 a tap with a small wobble (< 8 px) is a tap: it pauses, nothing moves
      await page.mouse.move(q2.pp.x, q2.pp.y); await page.mouse.down(); await page.mouse.move(q2.pp.x + 3, q2.pp.y + 2); await page.mouse.up();
      const q3 = await pill(page);
      ok(q3.paused && q3.l === q2.l && q3.t === q2.t, `F4 ${w}: a short tap (3 px wobble) presses ⏸ and does not move the pill`);
      await page.click('#mm-podbar-pp');
      // F5 past the screen edges: it stops 8 px inside
      await drag(page, (await pill(page)).tm, { x: -200, y: -200 });
      q = await pill(page);
      ok(Math.round(q.l) === 8 && Math.round(q.t) === 8 && q.inside, `F5 ${w}: dragged past the top-left, it stays inside (${Math.round(q.l)},${Math.round(q.t)})`);
      await drag(page, q.tm, { x: w + 200, y: h + 200 });
      q = await pill(page);
      ok(q.inside && !q.onFab, `F5 ${w}: dragged past the bottom-right, it stays inside and off ➕ (${Math.round(q.l)},${Math.round(q.t)})`);
      // F6 dropped on ➕: it moves off it
      const fab = await page.evaluate(() => { const f = document.getElementById('unified-fab-btn'); return { x: f.offsetLeft + f.offsetWidth / 2, y: f.offsetTop + f.offsetHeight / 2 }; });
      await drag(page, q.tm, fab);
      q = await pill(page);
      ok(q.inside && !q.onFab, `F6 ${w}: dropped on ➕, it ends clear of it (${Math.round(q.l)},${Math.round(q.t)})`);
      // F7 a finger drag (real touch events) moves it too, without a tap
      const cdp = await ctx.newCDPSession(page);
      const tp = (await pill(page)).tm, tgt = { x: Math.round(w / 2), y: Math.round(h / 2) };
      const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      const sy0 = await page.evaluate(() => scrollY);
      await touch('touchStart', tp.x, tp.y); for (let k = 1; k <= 6; k++) await touch('touchMove', tp.x + (tgt.x - tp.x) * k / 6, tp.y + (tgt.y - tp.y) * k / 6); await touch('touchEnd');
      await page.waitForTimeout(100);
      q = await pill(page);
      ok(Math.abs(q.tm.x - tgt.x) < 3 && Math.abs(q.tm.y - tgt.y) < 3 && !q.paused, `F7 ${w}: a finger drag moves it (time at ${Math.round(q.tm.x)},${Math.round(q.tm.y)}), still playing`);
      ok((await page.evaluate(() => scrollY)) === sy0, `F7 ${w}: the page does not scroll under the finger (touch-action: none)`);
      // F8 keyboard: focus the pill, arrows move it (Shift = 64 px), Tab reaches ▶/⏸ and ✕, Enter presses
      await page.focus('#mm-podbar');
      const k0 = await pill(page);
      await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft');
      let k1 = await pill(page);
      ok(Math.round(k0.t - k1.t) === 16 && Math.round(k0.l - k1.l) === 16, `F8 ${w}: ↑ and ← move it 16 px`);
      await page.keyboard.press('Shift+ArrowDown');
      k1 = await pill(page);
      ok(Math.round(k1.t - (k0.t - 16)) === 64 && k1.inside, `F8 ${w}: Shift+↓ moves it 64 px`);
      await page.keyboard.press('Tab');
      ok((await page.evaluate(() => document.activeElement.id)) === 'mm-podbar-pp', `F8 ${w}: Tab from the pill reaches ▶/⏸`);
      await page.keyboard.press('Enter');
      ok((await pill(page)).paused, `F8 ${w}: Enter on ⏸ pauses`);
      await page.keyboard.press('Enter');
      // F9 turn the phone and back: inside, off ➕, the same side
      const before = await pill(page);
      await page.setViewportSize({ width: h, height: w }); await page.waitForTimeout(150);
      q = await pill(page);
      ok(q.inside && !q.onFab, `F9 ${w}: turned to ${h} × ${w}, the pill stays on screen and off ➕ (${Math.round(q.l)},${Math.round(q.t)})`);
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
      q = await pill(page);
      ok(q.inside && Math.abs(q.l - before.l) <= 2 && Math.abs(q.t - before.t) <= 2, `F9 ${w}: turned back, it is where it was (${Math.round(q.l)},${Math.round(q.t)} vs ${Math.round(before.l)},${Math.round(before.t)})`);
      // F10 remembered: ✕ then 🎧 again, and after a reload
      await page.click('#mm-podbar-x'); await start(page);
      q = await pill(page);
      ok(Math.abs(q.l - before.l) <= 2 && Math.abs(q.t - before.t) <= 2, `F10 ${w}: ✕ then 🎧 again, the pill comes back at its place`);
      await go(); await start(page);
      q = await pill(page);
      ok(Math.abs(q.l - before.l) <= 2 && Math.abs(q.t - before.t) <= 2, `F10 ${w}: after a reload it comes back at its place (${Math.round(q.l)},${Math.round(q.t)})`);
      // F11 the 🎄 snow (z 2147483000) does not cover it on the hub; in a game the pill drops under game windows again
      const z = await page.evaluate(() => { const H = document.documentElement, b = document.getElementById('mm-podbar'); H.classList.add('xm'); const a = +getComputedStyle(b).zIndex; H.classList.add('xm-game'); const g = +getComputedStyle(b).zIndex; H.classList.remove('xm', 'xm-game'); return { a, g, off: +getComputedStyle(b).zIndex }; });
      ok(z.a > 2147483000 && z.g === 9998 && z.off === 9998, `F11 ${w}: above the snow on the hub (${z.a}), ${z.g} while a game is open, ${z.off} with no theme`);
      // F12 🎧 keeps its whole 44 px tap area while pressed (no shrink): a press at the corner of that area still counts
      await page.click('#mm-podbar-x');
      await page.evaluate(() => document.getElementById('sch-mm-btn').scrollIntoView({ block: 'center' }));
      const c = await page.evaluate(() => { const r = document.getElementById('sch-mm-pod').getBoundingClientRect(); return { x: r.left - 9, y: r.top - 9 }; });
      const was = await page.evaluate(() => window.__pods[0].paused);
      await page.mouse.click(c.x, c.y);
      ok((await page.evaluate(() => window.__pods[0].paused)) === !was && !(await page.evaluate(() => { const m = document.getElementById('mmModal'); return !!(m && m.style.display !== 'none'); })), `F12 ${w}: a press at the corner of the 44 px area (normal motion) toggles the podcast, the game stays shut`);
      ok(!errors.length, `${w}: no page errors (${errors.join(' | ')})`);
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`midnight-pod-float-qa: OK — lean pill (≤ 150 × 48, bottom-left), drag by mouse and finger (8 px = drag, less = tap; a drag from ⏸ does not press), stays 8 px inside and off ➕, arrows / Shift+arrows, Tab + Enter, turn and back, remembered in mmPodPos (✕ + reload), above the 🎄 snow only on the hub, 🎧 keeps its 44 px area pressed · ${n} checks`);
})().catch((e) => { console.error(e); process.exit(1); });
