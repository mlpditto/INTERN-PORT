// V101.620 🎮 Games row folds on phones (docs/features/games-row-fold.md G1–G8) on the REAL index.html.
// Owner 2026-12-24 via PO: "พับได้ ค่าเริ่มต้นพับ". Phone (320 / 390, EN / TH / KR): a Games bar over #u-games-row, folded by default,
// tap / Enter / Space toggles, aria-expanded follows, remembered in localStorage.gamesRowOpen (not the PC's gamesSectionOpen),
// folded it shows 🔓 open / all · ✨ new, ≥ 44 px, one line, no side scroll. PC (1024): the bar hides, the PC card is unchanged.
// SHOT=<dir> writes folded / open PNGs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOT = process.env.SHOT || '';
const TOURS = ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen'];
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

async function open(browser, w, store) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, isMobile: w < 768, hasTouch: w < 768, reducedMotion: 'reduce', deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([keys, store]) => {
    if (!sessionStorage.getItem('qa-seeded')) {   // seed once: a reload must keep what the page saved
      sessionStorage.setItem('qa-seeded', '1');
      for (const k of keys) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all'); localStorage.setItem('intern_theme', 'off');
      for (const k of Object.keys(store)) localStorage.setItem(k, store[k]);
    }
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  }, [TOURS, store || {}]);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const go = async () => {
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
  };
  await go();
  return { page, ctx, errors, go };
}
const lang = (page, l) => page.evaluate((l) => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); if (l !== 'en') document.body.classList.add('lang-' + l + '-on'); }, l);
const bar = (page) => page.evaluate(() => {
  const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
  const card = document.getElementById('u-games-card'), h = document.getElementById('u-games-header'), body = document.getElementById('u-games-body'), sum = document.getElementById('u-games-sum'), t = h.querySelector('h4'), ic = document.getElementById('u-games-icon');
  const hr = h.getBoundingClientRect(), tr = t.getBoundingClientRect(), ir = ic.getBoundingClientRect(), sr = sum.getBoundingClientRect();
  const hist = document.getElementById('section-general-work'), foot = document.getElementById('intern-footer-line');
  let nx = card.nextElementSibling; while (nx && nx.tagName === 'SCRIPT') nx = nx.nextElementSibling;
  return {
    card: vis(card), open: vis(body), exp: h.getAttribute('aria-expanded'), role: h.getAttribute('role'), tab: h.tabIndex, ctrl: h.getAttribute('aria-controls'),
    h: Math.round(hr.height), w: Math.round(hr.width), title: t.innerText.replace(/\s+/g, ' ').trim(), sum: vis(sum) ? sum.innerText.replace(/\s+/g, ' ').trim() : '',
    sumTitles: [...sum.querySelectorAll('i')].map((i) => i.title), oneLine: Math.abs((tr.top + tr.height / 2) - (ir.top + ir.height / 2)) < 6 && (!vis(sum) || Math.abs((sr.top + sr.height / 2) - (ir.top + ir.height / 2)) < 6),
    inside: tr.left >= hr.left - 1 && ir.right <= hr.right + 1 && (!vis(sum) || (sr.left >= tr.right - 1 && sr.right <= ir.left + 1)),
    turn: getComputedStyle(ic).transform, sw: document.documentElement.scrollWidth, iw: innerWidth,
    tiles: document.querySelectorAll('#u-games-row .u-game').length, locked: document.querySelectorAll('#u-games-row .u-game.gl-lock').length, fresh: document.querySelectorAll('#u-games-row .u-game .gl-new').length,
    afterHistory: !!(hist.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING), beforeFooter: nx === foot, rowInBody: !!document.querySelector('#u-games-body > #u-games-row'),
    pc: vis(document.getElementById('section-games')), pcOpen: vis(document.getElementById('games-section-content'))
  };
});

(async () => {
  const browser = await chromium.launch();
  try {
    if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
    for (const w of [320, 390]) {
      const { page, ctx, errors, go } = await open(browser, w);
      let b = await bar(page);
      ok(b.card && !b.pc, `G1 ${w}: the phone Games bar shows, the PC card does not`);
      ok(b.afterHistory && b.beforeFooter && b.rowInBody, `G1 ${w}: the bar sits under History, above the version, and holds #u-games-row`);
      ok(!b.open && b.exp === 'false', `G2 ${w}: folded by default (grid hidden, aria-expanded=false)`);
      ok(b.role === 'button' && b.tab === 0 && b.ctrl === 'u-games-body', `G3 ${w}: the bar is a button in the tab order that controls #u-games-body`);
      ok(await page.evaluate(() => localStorage.getItem('gamesRowOpen')) === null, `G4 ${w}: nothing saved before the first tap`);
      // G5 summary: no locks known in the harness yet → 🔓 all / all
      ok(b.sum === `🔓 ${b.tiles - b.locked} / ${b.tiles}` + (b.fresh ? ` ✨ ${b.fresh}` : '') && b.tiles >= 20, `G5 ${w}: folded summary "🔓 open / all" from the phone tiles (${b.sum}, ${b.tiles} tiles)`);
      ok(b.sumTitles.length >= 1 && b.sumTitles.every((t) => t.split('\n').length === 3), `G5 ${w}: every chip has an English · Thai · Korean title`);
      // G5 with locks + a new unlock: lock 3 tiles and mark one new, recount
      await page.evaluate(() => { const t = [...document.querySelectorAll('#u-games-row .u-game')]; t.slice(-3).forEach((x) => x.classList.add('gl-lock')); const s = document.createElement('span'); s.className = 'gl-new'; s.textContent = 'NEW'; t[0].appendChild(s); hubFoldSum(); });
      b = await bar(page);
      ok(b.sum === `🔓 ${b.tiles - 3} / ${b.tiles} ✨ 1`, `G5 ${w}: locks and a new unlock show in the chips (${b.sum})`);
      await page.evaluate(() => { const t = [...document.querySelectorAll('#u-games-row .u-game')]; t.forEach((x) => x.classList.remove('gl-lock')); t[0].querySelector('.gl-new').remove(); hubFoldSum(); });
      for (const l of ['en', 'th', 'kr']) {
        await lang(page, l); b = await bar(page);
        const want = { en: 'Games', th: 'Games · เกม', kr: 'Games · 게임' }[l];
        ok(b.title === want, `G6 ${w} ${l}: bar label "${b.title}"`);
        ok(b.h >= 44 && b.oneLine && b.inside && b.sw <= b.iw, `G7 ${w} ${l}: bar ≥ 44 px (${b.h}), title · chips · chevron on one line inside it, no side scroll (${b.sw}/${b.iw})`);
        if (SHOT && (w === 320 || l === 'en' || w === 390)) await page.locator('#u-games-card').screenshot({ path: path.join(SHOT, `after-folded-${l}-${w}.png`) });
      }
      await lang(page, 'en');
      // G3 tap opens
      await page.click('#u-games-header');
      b = await bar(page);
      ok(b.open && b.exp === 'true' && b.sum === '' && b.turn !== 'none', `G3 ${w}: a tap opens the grid, aria-expanded=true, chevron turns, chips hide`);
      ok(await page.evaluate(() => localStorage.getItem('gamesRowOpen')) === '1', `G4 ${w}: the choice is saved (gamesRowOpen = '1')`);
      ok(await page.evaluate(() => localStorage.getItem('gamesSectionOpen')) === null, `G4 ${w}: the PC key gamesSectionOpen is not touched`);
      // G8 inside works: a tile opens its game, the watch corner is there
      await page.click('#sch-count-btn');
      ok(await page.$eval('#countModal', (m) => getComputedStyle(m).display) === 'flex', `G8 ${w}: a tile in the opened grid still opens its game (🧊 → countModal)`);
      await page.evaluate(() => { document.getElementById('countModal').style.display = 'none'; });
      ok(await page.$$eval('#u-games-row .gw-watch', (x) => x.filter((e) => e.getClientRects().length).length) === 3, `G8 ${w}: the 3 👀 watch corners show in the opened grid`);
      if (SHOT) for (const l of (w === 390 ? ['en', 'th', 'kr'] : ['en'])) { await lang(page, l); await page.locator('#u-games-card').screenshot({ path: path.join(SHOT, `after-open-${l}-${w}.png`) }); }
      await lang(page, 'en');
      // G4 remembered after reload (open)
      await go(); b = await bar(page);
      ok(b.open && b.exp === 'true', `G4 ${w}: open stays open after a reload`);
      // G3 keyboard: Enter folds, Space opens, Enter folds again → saved '0', folded after reload
      await page.focus('#u-games-header'); await page.keyboard.press('Enter');
      ok(!(await bar(page)).open, `G3 ${w}: Enter on the bar folds it`);
      await page.keyboard.press(' ');
      ok((await bar(page)).open, `G3 ${w}: Space on the bar opens it`);
      await page.keyboard.press('Enter');
      ok(await page.evaluate(() => localStorage.getItem('gamesRowOpen')) === '0', `G4 ${w}: folding saves gamesRowOpen = '0'`);
      await go(); b = await bar(page);
      ok(!b.open && b.exp === 'false', `G4 ${w}: folded stays folded after a reload`);
      ok(!errors.length, `${w}: no page errors (${errors.join(' | ')})`);
      await ctx.close();
    }
    // G1 PC: the phone bar hides, the PC card keeps its own fold (open by default) — even when the phone key says open
    {
      const { page, ctx, errors } = await open(browser, 1024, { gamesRowOpen: '1' });
      const b = await bar(page);
      ok(!b.card && b.pc && b.pcOpen, `G1 1024: the phone bar hides; the PC Games card shows, open by default (${JSON.stringify({ card: b.card, pc: b.pc, pcOpen: b.pcOpen })})`);
      ok(!errors.length, `1024: no page errors (${errors.join(' | ')})`);
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`games-row-fold-qa: OK — phone Games bar under History, folded by default, tap / Enter / Space, aria-expanded, gamesRowOpen remembered (PC key untouched), 🔓 open / all · ✨ new while folded, EN / TH / KR label, ≥ 44 px one line at 320 / 390, tiles + 👀 work when open, PC unchanged · ${n} checks`);
})().catch((e) => { console.error(e); process.exit(1); });
