// V101.622 🎧 the 🌙 Midnight podcast on its card + a bottom player (docs/features/midnight.md § 🎧 on the card, P1–P9) on the REAL index.html.
// Owner 2026-12-24 via PO: pick "A" (corner 🎧 on the 🌙 card in the Games row + a now-playing bar at the bottom).
// Fake Audio (no sound): the test moves currentTime / duration and fires the media callbacks itself.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOT = process.env.SHOT || '';
const TOURS = ['internGuideSeen', 'journalTourSeen', 'mmTourSeen'];
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

async function open(browser, w, h, store) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 768, reducedMotion: 'reduce', deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([keys, store]) => {
    for (const k of keys) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('gamesRowOpen', '1');
    for (const k of Object.keys(store)) localStorage.setItem(k, store[k]);
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
    window.__made = []; window.__pods = [];
    window.Audio = function (src) { this.src = src; this.paused = true; this.ended = false; this.currentTime = 0; this.duration = NaN; this.volume = 1; window.__made.push(src); if (/podcast/.test(src)) window.__pods.push(this); };
    window.Audio.prototype.play = function () { this.paused = false; if (this.onplay) this.onplay(); return Promise.resolve(); };
    window.Audio.prototype.pause = function () { this.paused = true; if (this.onpause) this.onpause(); };
    window.Audio.prototype.load = function () {};
    window.__tick = (t, d) => { const a = window.__pods[0]; a.duration = d; a.currentTime = t; if (a.onloadedmetadata) a.onloadedmetadata(); if (a.ontimeupdate) a.ontimeupdate(); };
    window.__end = () => { const a = window.__pods[0]; a.paused = true; a.ended = true; if (a.onended) a.onended(); };
  }, [TOURS, store || {}]);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
  return { page, ctx, errors };
}
const lang = (page, l) => page.evaluate((l) => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); if (l !== 'en') document.body.classList.add('lang-' + l + '-on'); }, l);
const modal = (page) => page.evaluate(() => { const m = document.getElementById('mmModal'); return !!(m && m.style.display !== 'none'); });
const corner = (page, id) => page.evaluate((id) => {
  const b = document.getElementById(id), card = b.previousElementSibling, r = b.getBoundingClientRect(), cr = card.getBoundingClientRect(), bs = getComputedStyle(b, '::before');
  const inter = (a, c) => !(a.right <= c.left + 0.5 || a.left >= c.right - 0.5 || a.bottom <= c.top + 0.5 || a.top >= c.bottom - 0.5);
  const parts = [card.querySelector('span[aria-hidden], .e'), ...card.querySelectorAll('small, b'), card.querySelector('.n')].filter((e) => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0);
  return { w: Math.round(r.width), h: Math.round(r.height), tapW: Math.round(r.width + parseFloat(bs.left) * -1 + parseFloat(bs.right) * -1), tapH: Math.round(r.height - parseFloat(bs.top) - parseFloat(bs.bottom)),
    x: r.left, y: r.top, r: r.right, b: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2,
    nested: !!b.closest('.u-game, .gs-tile'), cardId: card.id, inside: r.left >= cr.left - 0.5 && r.right <= cr.right + 0.5 && r.top >= cr.top - 0.5 && r.bottom <= cr.bottom + 0.5,
    overlap: parts.filter((e) => inter(r, e.getBoundingClientRect())).map((e) => e.className || e.tagName), shown: getComputedStyle(b).display !== 'none',
    aria: b.getAttribute('aria-label'), title: b.title, pressed: b.getAttribute('aria-pressed'), text: b.textContent.trim() };
}, id);
const barInfo = (page) => page.evaluate(() => {   // V101.623: the player is a floating pill (▶/⏸ in a ring · 🌙 time · ✕)
  const b = document.getElementById('mm-podbar'); if (!b || b.hidden) return { shown: false, pad: document.body.classList.contains('mm-podbar-on') };
  const r = b.getBoundingClientRect(), fab = document.getElementById('unified-fab-btn'), fr = { left: fab.offsetLeft, top: fab.offsetTop, right: fab.offsetLeft + fab.offsetWidth, bottom: fab.offsetTop + fab.offsetHeight };
  const hit = (x) => { const q = x.getBoundingClientRect(), bs = getComputedStyle(x, '::before'); const e = bs.content !== 'none' && bs.position === 'absolute' ? -parseFloat(bs.top) || 0 : 0; return { w: Math.round(q.width + 2 * e), h: Math.round(q.height + 2 * e) }; };
  const btns = [...b.querySelectorAll('button')].map((x) => { const q = hit(x); return { id: x.id, w: q.w, h: q.h, aria: x.getAttribute('aria-label'), t: x.textContent.trim() }; });
  const tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let t, spill = [];
  while ((t = tw.nextNode())) { if (!t.textContent.trim() || getComputedStyle(t.parentElement).display === 'none' || t.parentElement.closest('.pb-sr')) continue; const rg = document.createRange(); rg.selectNodeContents(t); for (const q of rg.getClientRects()) if (q.width && (q.left < r.left - 0.5 || q.right > r.right + 0.5)) spill.push(t.textContent.trim()); }
  const pr = document.getElementById('mm-podbar-p');
  return { shown: true, l: r.left, r: r.right, t: r.top, b: r.bottom, w: Math.round(r.width), h: Math.round(r.height), iw: innerWidth, ih: innerHeight, fabL: fr.left,
    hitsFab: !(r.right <= fr.left || r.left >= fr.right || r.bottom <= fr.top || r.top >= fr.bottom), btns, spill,
    time: document.getElementById('mm-podbar-tm').textContent, pct: pr.getAttribute('aria-valuenow'), vt: pr.getAttribute('aria-valuetext'),
    ring: +document.getElementById('mm-podbar-ring').getAttribute('stroke-dashoffset'),
    role: b.getAttribute('role'), aria: b.getAttribute('aria-label'), desc: b.getAttribute('aria-description'), tab: b.tabIndex, pad: document.body.classList.contains('mm-podbar-on'), sw: document.documentElement.scrollWidth };
});
const LBL = 'Listen to the podcast · ฟังพอดแคสต์วิธีเล่น · 팟캐스트 듣기';

(async () => {
  const browser = await chromium.launch();
  try {
    if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
    for (const [w, h] of [[320, 568], [390, 844]]) {
      const { page, ctx, errors } = await open(browser, w, h);
      await page.locator('#sch-mm-btn').scrollIntoViewIfNeeded();
      let c = await corner(page, 'sch-mm-pod');
      ok(c.shown && !c.nested && c.cardId === 'sch-mm-btn' && c.text === '🎧', `P1 ${w}: 🎧 sits on the 🌙 card as its own button (not inside the card button)`);
      ok(c.w === 22 && c.h === 22 && c.tapW >= 44 && c.tapH >= 44, `P1 ${w}: 22 px seen, tap area ${c.tapW} × ${c.tapH} (≥ 44)`);
      ok(c.inside && !c.overlap.length, `P1 ${w}: inside the card, clear of 🌙 / name / room count (${c.overlap.join(',')})`);
      ok(c.aria === LBL && c.title === LBL && c.pressed === 'false', `P1 ${w}: aria-label + title in English · Thai · Korean, aria-pressed=false`);
      ok(!(await page.evaluate(() => window.__made)).some((s) => /podcast/.test(s)), `P2 ${w}: nothing loads before the tap`);
      if (SHOT && w === 390) await page.locator('#u-games-card').screenshot({ path: path.join(SHOT, `card-${w}.png`) });
      await page.locator('#sch-mm-btn').scrollIntoViewIfNeeded(); c = await corner(page, 'sch-mm-pod');   // the shot may scroll
      // P3 the corner and the edges of its tap area play / pause, the game stays shut
      // the card is centred before each tap: once it plays, the bottom player covers whatever sits at the bottom of the screen (by design)
      const mid = async () => { await page.evaluate(() => document.getElementById('sch-mm-btn').scrollIntoView({ block: 'center' })); return corner(page, 'sch-mm-pod'); };
      for (let i = 0; i < 5; i++) {
        c = await mid();
        const [x, y] = [[c.cx, c.cy], [c.x - 9, c.y - 9], [c.r + 9, c.y - 9], [c.x - 9, c.b + 9], [c.r + 9, c.b + 9]][i];
        ok(await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && e.id === 'sch-mm-pod'; }, [x, y]), `P3 ${w}: point ${i} (${Math.round(x)},${Math.round(y)}) belongs to 🎧`);
        await page.mouse.click(x, y);
        const st = await page.evaluate(() => ({ n: window.__pods.length, paused: window.__pods[0] && window.__pods[0].paused, src: window.__pods[0] && window.__pods[0].src }));
        ok(!(await modal(page)) && st.n === 1 && st.paused === (i % 2 === 1) && st.src === 'midnight-voice/podcast.mp3?v=k50-v9', `P3 ${w}: tap ${i} ${i % 2 ? "pauses" : "plays"} the one podcast, the game does not open ${JSON.stringify(st)} modal=${await modal(page)}`);
      }
      // a tap just outside the 44 px area (on the card) opens the game as before
      c = await mid();
      await page.mouse.click(c.cx + 30, c.cy + 30);
      ok(await modal(page), `P3 ${w}: a tap on the card away from 🎧 still opens the game`);
      await page.evaluate(() => MM.close());
      // P4 the floating pill (V101.623 lean): ≤ 48 px high, short, bottom-left by default
      let b = await barInfo(page);
      ok(b.shown && b.role === 'region' && /Midnight Market podcast · พอดแคสต์/.test(b.aria) && /·.*ลาก.*·/.test(b.desc) && b.tab === 0, `P4 ${w}: the pill shows (region, 3-language label + how to move it, focusable)`);
      ok(b.h <= 48 && b.w <= 150, `P4 ${w}: lean — ${b.w} × ${b.h} px (≤ 150 × 48)`);
      ok(!b.hitsFab && b.b <= b.ih && b.l >= 8 && b.r <= b.iw - 8, `P4 ${w}: clear of the ➕ tab, inside the screen (bottom-left)`);
      ok(b.btns.length === 2 && b.btns.every((x) => x.w >= 44 && x.h >= 44 && /·.*·/.test(x.aria)), `P4 ${w}: ▶/⏸ and ✕ tap areas ≥ 44 px with 3-language labels (${JSON.stringify(b.btns.map((x) => [x.t, x.w, x.h]))})`);
      ok(b.time === '🌙 0:00' && b.vt === '0:00 / 5:09' && b.btns[0].t === '▶', `P4 ${w}: short time "${b.time}" (full "${b.vt}" for screen readers), paused → ▶`);
      // P5 V101.623: no bottom room any more (the pill is small and can be moved)
      ok(!b.pad, `P5 ${w}: the page gets no extra bottom room`);
      // play + time
      await page.click('#mm-podbar-pp');
      await page.evaluate(() => window.__tick(72, 309.1));
      b = await barInfo(page);
      ok(b.time === '🌙 1:12' && b.vt === '1:12 / 5:09' && b.pct === '23' && Math.abs(b.ring - 125.66 * 0.77) < 0.5 && b.btns[0].t === '⏸' && /^Pause/.test(b.btns[0].aria), `P4 ${w}: ▶ plays, time ${b.time}, progress ${b.pct}% (ring ${b.ring}), ⏸ Pause`);
      ok((await corner(page, 'sch-mm-pod')).pressed === 'true', `P4 ${w}: the 🎧 corner shows it is on (aria-pressed=true)`);
      for (const l of ['en', 'th', 'kr']) {
        await lang(page, l); b = await barInfo(page);
        ok(b.time === '🌙 1:12' && /·.*·/.test(b.aria) && !b.spill.length && b.sw <= b.iw, `P6 ${w} ${l}: the same short pill in every language (the 3-language name is in aria-label), nothing spills, no side scroll (${b.sw}/${b.iw})`);
        if (SHOT) await page.screenshot({ path: path.join(SHOT, `bar-${l}-${w}.png`) });
      }
      await lang(page, 'en');
      // P7 open the game while it plays: it goes on, one Audio, the lobby button controls it, the bar hides
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => midnightOpen());
      let s = await page.evaluate(() => ({ n: window.__pods.length, paused: window.__pods[0].paused, lobby: document.getElementById('mm-pod').textContent }));
      b = await barInfo(page);
      ok(s.n === 1 && !s.paused && s.lobby === '⏸ Podcast' && !b.shown, `P7 ${w}: opening 🌙 keeps the one podcast playing, lobby shows ⏸ Podcast, the bar hides (${JSON.stringify(s)})`);
      await page.click('#mm-pod');
      s = await page.evaluate(() => ({ n: window.__pods.length, paused: window.__pods[0].paused }));
      ok(s.n === 1 && s.paused, `P7 ${w}: the lobby button pauses the same podcast (no second copy)`);
      await page.click('#mm-pod'); await page.evaluate(() => MM.start());
      ok(await page.evaluate(() => window.__pods[0].paused), `P7 ${w}: ▸ Start pauses it as before`);
      await page.evaluate(() => MM.close());
      b = await barInfo(page);
      ok(b.shown && b.btns[0].t === '▶' && b.time === '🌙 1:12', `P7 ${w}: back on the hub the pill shows again, paused at ${b.time}`);
      // P8 ✕ closes the bar; the end of the episode hides it too
      await page.click('#mm-podbar-x');
      b = await barInfo(page);
      ok(!b.shown && !b.pad && (await page.evaluate(() => window.__pods[0].paused)), `P8 ${w}: ✕ pauses and hides the pill`);
      await page.locator('#sch-mm-btn').scrollIntoViewIfNeeded(); c = await corner(page, 'sch-mm-pod');
      await page.mouse.click(c.cx, c.cy);
      ok((await barInfo(page)).shown, `P8 ${w}: 🎧 again brings the bar back`);
      await page.evaluate(() => window.__end());
      ok(!(await barInfo(page)).shown && (await corner(page, 'sch-mm-pod')).pressed === 'false', `P8 ${w}: the end of the episode hides the bar, 🎧 is off`);
      // P9 a locked 🌙 hides 🎧
      await page.evaluate(() => document.getElementById('sch-mm-btn').classList.add('gl-lock'));
      ok(!(await corner(page, 'sch-mm-pod')).shown, `P9 ${w}: a locked 🌙 card shows no 🎧`);
      await page.evaluate(() => document.getElementById('sch-mm-btn').classList.remove('gl-lock'));
      ok(!errors.length, `${w}: no page errors (${errors.join(' | ')})`);
      await ctx.close();
    }
    // P1b the first open of 🌙 (tutorial not seen yet) pauses a playing podcast, so the tutorial voice is alone
    {
      const { page, ctx, errors } = await open(browser, 390, 844);
      await page.evaluate(() => localStorage.removeItem('mmAnimSeen'));
      await page.locator('#sch-mm-btn').scrollIntoViewIfNeeded();
      await page.click('#sch-mm-pod');
      ok(!(await page.evaluate(() => window.__pods[0].paused)), 'P7 first open: 🎧 plays');
      await page.evaluate(() => midnightOpen());
      ok(await page.evaluate(() => window.__pods[0].paused), 'P7 first open: opening 🌙 for the first time (tutorial) pauses the podcast');
      ok(!errors.length, `first open: no page errors (${errors.join(' | ')})`);
      await ctx.close();
    }
    // PC 1024: 🎧 top-right on the 🌙 tile, room count moved left like 👀, the bar keeps a short width
    {
      const { page, ctx, errors } = await open(browser, 1024, 800);
      await page.locator('#gs-mm').scrollIntoViewIfNeeded();
      const c = await corner(page, 'gs-mm-pod');
      ok(c.shown && !c.nested && c.cardId === 'gs-mm' && c.inside && !c.overlap.length && c.tapW >= 44, `P1 1024: 🎧 on the PC 🌙 tile, inside, clear of icon / name / room count (${c.overlap.join(',')})`);
      await page.click('#gs-mm-pod');
      const b = await barInfo(page);
      ok(!(await modal(page)) && b.shown && b.w <= 150 && !b.hitsFab, `P4 1024: plays without opening, pill ${b.w} px wide, clear of ➕`);
      if (SHOT) { await page.locator('#section-games').screenshot({ path: path.join(SHOT, 'pc-1024.png') }); }
      ok(!errors.length, `1024: no page errors (${errors.join(' | ')})`);
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`midnight-pod-card-qa: OK — 🎧 on the 🌙 card (22 px, 44 × 44 tap, edges never open the game), loads on tap only, floating pill (≤ 150 × 48) clear of ➕ with 🌙 time / ring / ▶⏸ / ✕, EN / TH / KR, one Audio with the lobby button (opening 🌙 keeps it, Start / first tutorial pause it), ✕ and the end hide it, locked hides 🎧, PC tile · ${n} checks`);
})().catch((e) => { console.error(e); process.exit(1); });
