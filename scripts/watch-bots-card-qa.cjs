// V101.555 K43 👀 Watch bots from the game card (docs/features/watch-bots-card.md) on the REAL index.html.
// Owner pick C (2026-12-17, "lean height"): a small round 👀 button in the TOP-RIGHT corner of the Sealed Bid (V101.562), Signal Market and
// Fume Hall game cards (phone row + PC Games section), same spot, size and label on both games. Visible 22 px, 44 x 44
// tap area from ::before. Tapping 👀 starts watch mode straight away (stopPropagation, no lobby, no picker, no
// tutorial); tapping the card still opens the normal game. Locked cards hide their 👀. Every game card is trimmed
// (50 px phone / 60 px PC) and the 👀 cards are no taller than the rest. Fits 320/390/768/1024/1280. No dark skin: the hub has no dark theme.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const URL = pathToFileURL(path.resolve('public/index.html')).href;
const TOURS = ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen'];

async function open(browser, width, height, dark) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768, reducedMotion: 'reduce', colorScheme: dark ? 'dark' : 'light' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((keys) => {
    for (const k of keys) localStorage.setItem(k, '1');
    localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  }, TOURS);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
  return { page, errors };
}

const READ = (scope) => {
  const root = document.getElementById(scope === 'pc' ? 'section-games' : 'u-games-row');
  const mainTag = scope === 'pc' ? '.gs-tile' : '.u-game';
  const wraps = [...root.querySelectorAll('.gw-wrap')];
  // the room count (.n) and ✨ NEW (.gl-new) appear only with live rooms / a fresh unlock: add sample ones so the corner is checked against them
  for (const w of wraps) {
    const card = w.querySelector(mainTag);
    if (!card.querySelector('.n')) { const n = document.createElement('span'); n.className = 'n qa-sample'; n.textContent = '12'; card.appendChild(n); }
    if (!card.querySelector('.gl-new')) { const g = document.createElement('span'); g.className = 'gl-new qa-sample'; g.textContent = 'NEW'; card.appendChild(g); }
  }
  const inter = (a, c) => !(a.right <= c.left + 0.5 || a.left >= c.right - 0.5 || a.bottom <= c.top + 0.5 || a.top >= c.bottom - 0.5);
  const vis = (e) => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
  const info = (b) => {
    const r = b.getBoundingClientRect(), card = b.previousElementSibling, cr = card.getBoundingClientRect();
    const parts = [card.querySelector(scope === 'pc' ? '.e' : 'span[aria-hidden]'), ...card.querySelectorAll(scope === 'pc' ? 'b, small' : 'small'), card.querySelector('.n'), card.querySelector('.gl-new'), card.querySelector('.gl-b')].filter(vis);
    const bs = getComputedStyle(b, '::before');
    const names = [...card.querySelectorAll(scope === 'pc' ? 'b, small' : 'small')];
    return { id: b.id, tag: b.tagName, type: b.getAttribute('type'), cls: b.className, game: b.dataset.game, onclick: b.getAttribute('onclick'), title: b.title, aria: b.getAttribute('aria-label'), text: b.textContent.trim(),
      cardId: card.id, nested: !!b.closest('.u-game, .gs-tile'), w: Math.round(r.width), h: Math.round(r.height),
      tap: [bs.content, bs.position, bs.top, bs.right, bs.bottom, bs.left].join(' '),
      inside: r.left >= cr.left - 0.5 && r.right <= cr.right + 0.5 && r.top >= cr.top - 0.5 && r.bottom <= cr.bottom + 0.5,
      cornerR: Math.round(cr.right - r.right), cornerT: Math.round(r.top - cr.top),
      overlap: parts.filter((e) => inter(r, e.getBoundingClientRect())).map((e) => e.className || e.tagName),
      partsSeen: parts.length,
      shown: getComputedStyle(b).display !== 'none',
      titleCut: names.some((t) => t.scrollWidth > t.clientWidth + 1) };
  };
  const hs = (sel) => [...root.querySelectorAll(sel)].filter((c) => c.offsetParent && !c.closest('.gw-wrap')).map((c) => Math.round(c.getBoundingClientRect().height));
  const out = {
    wrapCount: wraps.length,
    mainIds: wraps.map((w) => (w.querySelector(mainTag) || {}).id || null),
    watch: wraps.map((w) => w.querySelector('.gw-watch')).filter(Boolean).map(info),
    watchIds: [...root.querySelectorAll('.gw-watch')].map((b) => b.id),
    nestedBtn: root.querySelectorAll(mainTag + ' button').length,
    wrappedH: wraps.map((w) => Math.round(w.querySelector(mainTag).getBoundingClientRect().height)),
    otherH: hs(mainTag),
    sideways: document.documentElement.scrollWidth > innerWidth + 1,
  };
  document.querySelectorAll('.qa-sample').forEach((e) => e.remove());
  return out;
};

const LABEL = 'Watch bots · ดูบอทเล่น · 봇 관전';
const TAP = '"" absolute -11px -11px -11px -11px';
// the 👀 corner: 22 px, 6 px from the top-right, inside the card, clear of icon, names, room count, NEW and lock
const CORNER = (x) => [x.w, x.h, x.cornerR, x.cornerT, x.inside, x.overlap.join(','), x.shown, x.titleCut, x.tap];
const CORNER_OK = [22, 22, 6, 6, true, '', true, false, TAP];
// lean height: the 👀 cards are no taller than the other game cards, and every card is trimmed
const LEAN = (v, cap, where) => {
  assert.ok(v.otherH.length >= 3, where + ': other game cards measured');
  for (const h of v.wrappedH) assert.ok(h <= Math.max(...v.otherH), where + ': 👀 card ' + h + ' px is no taller than the others ' + JSON.stringify(v.otherH));
  for (const h of [...v.wrappedH, ...v.otherH]) assert.ok(h <= cap, where + ': card ' + h + ' px <= ' + cap + ' (lean)');
};

(async () => {
  const browser = await chromium.launch();
  let page, errors;

  // ---------- phone 390 + 320 ----------
  ({ page, errors } = await open(browser, 390, 844, false));
  let a = await page.evaluate(READ, 'phone');
  assert.deepEqual({ wrapCount: a.wrapCount, mainIds: a.mainIds, watchIds: a.watchIds, nestedBtn: a.nestedBtn }, { wrapCount: 3, mainIds: ['sch-sb-btn', 'sch-signal-btn', 'sch-fume-btn'], watchIds: ['sch-sb-watch', 'sch-signal-watch', 'sch-fume-watch'], nestedBtn: 0 }, 'phone: only Sealed + Signal + Fume are wrapped, 👀 is a sibling button, never nested');
  assert.deepEqual(await page.evaluate(() => ({ total: document.querySelectorAll('.gw-watch').length, other: [...document.querySelectorAll('.gw-watch')].filter((b) => !/^(sch|gs)-(sb|signal|fume)-watch$/.test(b.id)).map((b) => b.id) })), { total: 6, other: [] }, 'exactly 6 👀 buttons: Sealed + Signal + Fume on phone + PC');
  assert.deepEqual(a.watch.map((x) => [x.id, x.tag, x.type, x.cls, x.game, x.onclick, x.text]), [
    ['sch-sb-watch', 'BUTTON', 'button', 'gw-watch', 'sealed', 'event.stopPropagation();sealedWatch()', '👀'],
    ['sch-signal-watch', 'BUTTON', 'button', 'gw-watch', 'signal', 'event.stopPropagation();signalWatch()', '👀'],
    ['sch-fume-watch', 'BUTTON', 'button', 'gw-watch', 'fume', 'event.stopPropagation();fumeWatch()', '👀'],
  ]);
  for (const x of a.watch) {
    assert.deepEqual([x.title, x.aria], [LABEL, LABEL], x.id + ': same TH/EN/KO label on both games');
    assert.ok(!x.nested, x.id + ' is not inside the game card button');
    assert.ok(x.partsSeen >= 4, x.id + ': icon, name, room count and NEW were measured');
    assert.deepEqual(CORNER(x), CORNER_OK, '390 px ' + x.id + ': 22 px 👀 6 px from the top-right, 44 px tap area, clear of every badge, name not cut');
  }
  LEAN(a, 52, 'phone 390');
  assert.equal(a.sideways, false, '390 px: nothing sideways');
  await page.setViewportSize({ width: 320, height: 640 });
  let n = await page.evaluate(READ, 'phone');
  for (const x of n.watch) assert.deepEqual(CORNER(x), CORNER_OK, '320 px ' + x.id + ': top-right, inside, clear, name not cut');
  LEAN(n, 52, 'phone 320');
  assert.equal(n.sideways, false, '320 px: nothing sideways');
  await page.setViewportSize({ width: 390, height: 844 });

  // 👀 starts watch mode straight away (sgLang / sfLang were never chosen; no picker, no tutorial, no lobby)
  await page.click('#sch-signal-watch');
  assert.equal(await page.$eval('#sgModal', (m) => getComputedStyle(m).display), 'flex', 'phone: 👀 opens Signal');
  assert.deepEqual(await page.evaluate(() => { const u = SG._ui(); return { watch: !!(u && u.watch), start: !!document.getElementById('sg-start'), lobbyWatch: !!document.getElementById('sg-watch'), picker: !!document.querySelector('#sgModal .sg-pick') }; }), { watch: true, start: false, lobbyWatch: false, picker: false }, 'phone: Signal opens in watch mode, not the lobby or language picker');
  await page.evaluate(() => SG.K.close());
  assert.equal(await page.$eval('#sgModal', (m) => getComputedStyle(m).display), 'none');

  await page.click('#sch-fume-watch');
  assert.equal(await page.$eval('#fhModal', (m) => getComputedStyle(m).display), 'flex', 'phone: 👀 opens Fume');
  assert.equal(await page.evaluate(() => !!FH._w()), true, 'phone: Fume opens in watch mode');
  assert.equal(await page.$$eval('.fh-seat.me', (x) => x.length), 0, 'phone: Fume watch table has no "me" seat');
  assert.ok(await page.$$eval('#fhModal .fh-seat .nm', (x) => x.length) >= 3, 'phone: Fume watch table seats are drawn');
  await page.evaluate(() => FH.K.close());
  assert.equal(await page.$eval('#fhModal', (m) => getComputedStyle(m).display), 'none');

  // V101.562 💰 Sealed Bid: 👀 skips the lobby, the tour and the animated tutorial (sbAnimSeen / sbTourSeen never set here)
  await page.click('#sch-sb-watch');
  assert.equal(await page.$eval('#sbModal', (m) => getComputedStyle(m).display), 'flex', 'phone: 👀 opens Sealed Bid');
  assert.deepEqual(await page.evaluate(() => ({ watch: !!SB._w(), start: !!document.getElementById('sb-start'), pad: !!document.getElementById('sb-watchpad') })), { watch: true, start: false, pad: true }, 'phone: Sealed opens in watch mode, not the lobby or the tutorial');
  assert.ok(await page.$$eval('#sbModal .sb-seat .nm', (x) => x.length) >= 3, 'phone: Sealed watch seats are drawn');
  assert.equal(await page.$$eval('#sbModal .sb-seat .nm', (x) => x.filter((e) => /^(You|คุณ)$/.test(e.textContent.trim())).length), 0, 'phone: Sealed watch has no "You" seat');
  await page.evaluate(() => SB.close());
  assert.equal(await page.$eval('#sbModal', (m) => getComputedStyle(m).display), 'none');

  // the card itself still opens the normal game (not watch mode)
  await page.click('#sch-signal-btn');
  assert.equal(await page.$eval('#sgModal', (m) => getComputedStyle(m).display), 'flex', 'phone: card tap opens Signal');
  assert.ok(!(await page.evaluate(() => { const u = SG._ui(); return !!(u && u.watch); })), 'phone: card tap does not start watch mode');
  await page.evaluate(() => SG.K.close());
  await page.click('#sch-fume-btn');
  assert.equal(await page.$eval('#fhModal', (m) => getComputedStyle(m).display), 'flex', 'phone: card tap opens Fume');
  assert.ok(!(await page.evaluate(() => !!FH._w())), 'phone: card tap does not start watch mode');
  await page.evaluate(() => FH.K.close());
  await page.click('#sch-sb-btn');
  assert.equal(await page.$eval('#sbModal', (m) => getComputedStyle(m).display), 'flex', 'phone: card tap opens Sealed');
  assert.ok(!(await page.evaluate(() => !!SB._w())), 'phone: card tap does not start Sealed watch mode');
  await page.evaluate(() => SB.close());

  // locked games hide their 👀 and the watch entry refuses to open them
  await page.evaluate(() => { window.isPreview = false; window.lvNow = 1; GameLock.refresh(); });
  assert.equal(await page.$eval('#sch-signal-btn', (b) => b.classList.contains('gl-lock')), true, 'LV.1: Signal card is locked');
  assert.deepEqual(await page.evaluate(() => ['sch-sb-watch', 'sch-signal-watch', 'sch-fume-watch'].map((id) => getComputedStyle(document.getElementById(id)).display)), ['none', 'none', 'none'], 'locked cards hide their 👀 button');
  await page.evaluate(() => { window.signalWatch(); window.fumeWatch(); window.sealedWatch(); });
  assert.notEqual(await page.$eval('#sbModal', (m) => getComputedStyle(m).display), 'flex', 'locked: direct sealedWatch() does not open');
  assert.notEqual(await page.$eval('#sgModal', (m) => getComputedStyle(m).display), 'flex', 'locked: direct signalWatch() does not open');
  assert.notEqual(await page.$eval('#fhModal', (m) => getComputedStyle(m).display), 'flex', 'locked: direct fumeWatch() does not open');
  await page.evaluate(() => { window.lvNow = 99; GameLock.refresh(); });
  assert.deepEqual(await page.evaluate(() => ['sch-sb-watch', 'sch-signal-watch', 'sch-fume-watch'].map((id) => getComputedStyle(document.getElementById(id)).display)), ['grid', 'grid', 'grid'], 'unlocked: 👀 is back');

  assert.deepEqual(errors, [], 'phone: no page errors');
  await page.close();

  // ---------- PC 1280 ----------
  ({ page, errors } = await open(browser, 1280, 900, false));
  let p = await page.evaluate(READ, 'pc');
  assert.deepEqual({ wrapCount: p.wrapCount, mainIds: p.mainIds, watchIds: p.watchIds, nestedBtn: p.nestedBtn }, { wrapCount: 3, mainIds: ['gs-sb', 'gs-signal', 'gs-fume'], watchIds: ['gs-sb-watch', 'gs-signal-watch', 'gs-fume-watch'], nestedBtn: 0 }, 'PC: Sealed + Signal + Fume tiles are wrapped, 👀 is a sibling button');
  for (const x of p.watch) {
    assert.deepEqual(CORNER(x), CORNER_OK, 'PC 1280 ' + x.id + ': top-right of the tile, inside, clear of icon, name, room count, NEW');
    assert.deepEqual([x.title, x.aria, x.onclick.startsWith('event.stopPropagation();')], [LABEL, LABEL, true], 'PC ' + x.id + ': same label, stops the card tap');
  }
  LEAN(p, 61, 'PC 1280');
  assert.equal(p.sideways, false, 'PC: nothing sideways');
  await page.click('#gs-signal-watch');
  assert.equal(await page.evaluate(() => { const u = SG._ui(); return getComputedStyle(document.getElementById('sgModal')).display === 'flex' && !!(u && u.watch) && !document.getElementById('sg-start'); }), true, 'PC: 👀 opens Signal in watch mode');
  await page.evaluate(() => SG.K.close());
  await page.click('#gs-fume-watch');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('fhModal')).display === 'flex' && !!FH._w()), true, 'PC: 👀 opens Fume in watch mode');
  await page.evaluate(() => FH.K.close());
  await page.click('#gs-sb-watch');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('sbModal')).display === 'flex' && !!SB._w() && !document.getElementById('sb-start')), true, 'PC: 👀 opens Sealed in watch mode');
  await page.evaluate(() => SB.close());
  await page.click('#gs-signal');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('sgModal')).display === 'flex' && !(SG._ui() && SG._ui().watch)), true, 'PC: tile tap opens Signal normally');
  await page.evaluate(() => SG.K.close());
  for (const w of [1024, 768]) {
    await page.setViewportSize({ width: w, height: 800 });
    p = await page.evaluate(READ, 'pc');
    for (const x of p.watch) assert.deepEqual(CORNER(x), CORNER_OK, 'PC ' + w + ' ' + x.id + ': still top-right, inside, clear, name not cut');
    LEAN(p, 61, 'PC ' + w);
    assert.equal(p.sideways, false, w + ' px: nothing sideways');
  }
  // keyboard focus ring on the 👀 button
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.focus('#gs-signal');
  await page.keyboard.press('Tab');
  const foc = await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { id: e.id, fv: e.matches(':focus-visible'), outline: s.outlineStyle + ' ' + s.outlineWidth }; });
  assert.equal(foc.id, 'gs-signal-watch', 'Tab from the Signal tile reaches its 👀 button');
  assert.equal(foc.outline, 'solid 3px', '👀 has a visible :focus-visible outline, saw ' + JSON.stringify(foc));
  assert.deepEqual(errors, [], 'PC: no page errors');
  await page.close();

  // ---------- a phone in dark mode (390): the hub has no dark theme, so the cards must stay light like the page ----------
  ({ page, errors } = await open(browser, 390, 844, true));
  const dark = await page.evaluate(() => { const b = document.getElementById('sch-signal-watch'), c = document.getElementById('sch-signal-btn'), o = document.getElementById('sch-snap-btn'); return { btn: getComputedStyle(b).backgroundColor, card: getComputedStyle(c).backgroundColor, other: getComputedStyle(o).backgroundColor }; });
  assert.deepEqual(dark, { btn: 'rgb(212, 238, 232)', card: 'rgb(255, 255, 255)', other: 'rgb(255, 255, 255)' }, 'OS dark mode: the game cards and 👀 keep the light skin (no dark cards on a light page)');
  assert.deepEqual(errors, [], 'dark: no page errors');
  await page.close();

  await browser.close();
  console.log('watch-bots-card-qa: OK — 👀 top-right on Sealed + Signal + Fume cards (owner pick C, phone 320/390 + PC 768/1024/1280): 22 px, 44 px tap area, clear of icon/name/room count/NEW, lean cards (no taller than the rest), separate tap starts watch mode, card tap keeps normal open, locked hides 👀, one TH/EN/KO label, Tab order card → 👀, focus ring, light skin kept on a dark-mode phone');
})().catch((e) => { console.error(e); process.exit(1); });
