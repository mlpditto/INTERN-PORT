// V101.550 K43 👀 Watch bots from the game card (docs/features/watch-bots-card.md) on the REAL index.html.
// Owner pick A: a small round 👀 button in the bottom-left corner of the Signal Market and Fume Hall game cards
// (phone row + PC Games section). Tapping 👀 starts that game's watch mode straight away (no lobby, no language
// picker, no tutorial); tapping the card still opens the normal game. Locked cards hide their 👀. Fits 320/390 px,
// TH/EN/KO labels, keyboard focus ring, reduced motion, dark tokens.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const URL = pathToFileURL(path.resolve('public/index.html')).href;
const TOURS = ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen'];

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
  const wraps = [...root.querySelectorAll('.gw-wrap')];
  const inter = (a, c) => !(a.right <= c.left + 0.5 || a.left >= c.right - 0.5 || a.bottom <= c.top + 0.5 || a.top >= c.bottom - 0.5);
  const info = (b) => {
    const r = b.getBoundingClientRect(), card = b.previousElementSibling, cr = card.getBoundingClientRect();
    const icon = card.querySelector(scope === 'pc' ? '.e' : 'span[aria-hidden]'), title = card.querySelector(scope === 'pc' ? 'b' : 'small');
    const ir = icon && icon.getBoundingClientRect(), tr = title && title.getBoundingClientRect();
    return { id: b.id, tag: b.tagName, type: b.getAttribute('type'), cls: b.className, game: b.dataset.game, onclick: b.getAttribute('onclick'), title: b.title, aria: b.getAttribute('aria-label'), text: b.textContent.trim(),
      cardId: card.id, cardTag: card.tagName, nested: !!b.closest('.u-game, .gs-tile'), w: Math.round(r.width), h: Math.round(r.height),
      inside: r.left >= cr.left - 0.5 && r.right <= cr.right + 0.5 && r.top >= cr.top - 0.5 && r.bottom <= cr.bottom + 0.5,
      cornerL: Math.round(r.left - cr.left), cornerB: Math.round(cr.bottom - r.bottom),
      overlap: !!((ir && inter(r, ir)) || (tr && inter(r, tr))),
      shown: getComputedStyle(b).display !== 'none', cardBg: getComputedStyle(card).backgroundColor, btnBg: getComputedStyle(b).backgroundColor,
      titleCut: title ? title.scrollWidth > title.clientWidth + 1 : false };
  };
  const mainTag = scope === 'pc' ? '.gs-tile' : '.u-game';
  return {
    wrapCount: wraps.length,
    mainIds: wraps.map((w) => (w.querySelector(mainTag) || {}).id || null),
    watch: wraps.map((w) => w.querySelector('.gw-watch')).filter(Boolean).map(info),
    watchIds: [...root.querySelectorAll('.gw-watch')].map((b) => b.id),
    nestedBtn: root.querySelectorAll(mainTag + ' button').length,
    sideways: document.documentElement.scrollWidth > innerWidth + 1,
  };
};

(async () => {
  const browser = await chromium.launch();
  let page, errors;

  // ---------- phone 390 + 320 ----------
  ({ page, errors } = await open(browser, 390, 844, false));
  let a = await page.evaluate(READ, 'phone');
  assert.deepEqual({ wrapCount: a.wrapCount, mainIds: a.mainIds, watchIds: a.watchIds, nestedBtn: a.nestedBtn }, { wrapCount: 2, mainIds: ['sch-signal-btn', 'sch-fume-btn'], watchIds: ['sch-signal-watch', 'sch-fume-watch'], nestedBtn: 0 }, 'phone: only Signal + Fume are wrapped, 👀 is a sibling button, never nested');
  assert.deepEqual(await page.evaluate(() => ({ total: document.querySelectorAll('.gw-watch').length, other: [...document.querySelectorAll('.gw-watch')].filter((b) => !/^(sch|gs)-(signal|fume)-watch$/.test(b.id)).map((b) => b.id) })), { total: 4, other: [] }, 'exactly 4 👀 buttons: Signal + Fume on phone + PC');
  assert.deepEqual(a.watch.map((x) => [x.id, x.tag, x.type, x.cls, x.game, x.onclick, x.text]), [
    ['sch-signal-watch', 'BUTTON', 'button', 'gw-watch', 'signal', 'signalWatch()', '👀'],
    ['sch-fume-watch', 'BUTTON', 'button', 'gw-watch', 'fume', 'fumeWatch()', '👀'],
  ]);
  for (const x of a.watch) {
    for (const lang of ['ดูบอทแข่งกันเอง', 'Watch bots', '봇 경기 관전']) { assert.ok(x.title.includes(lang), x.id + ' title has ' + lang); assert.ok(x.aria.includes(lang), x.id + ' aria-label has ' + lang); }
    assert.ok(!x.nested, x.id + ' is not inside the game card button');
    assert.deepEqual([x.w, x.h, x.cornerL, x.cornerB, x.inside, x.overlap, x.shown], [22, 22, 5, 5, true, false, true], x.id + ' is a 22 px pill 5 px from the bottom-left corner, inside the card and clear of icon + title');
    assert.equal(x.titleCut, false, x.id + ': the card name is not cut');
  }
  assert.equal(a.sideways, false, '390 px: nothing sideways');
  await page.setViewportSize({ width: 320, height: 640 });
  let n = await page.evaluate(READ, 'phone');
  for (const x of n.watch) assert.deepEqual([x.w, x.h, x.cornerL, x.cornerB, x.inside, x.overlap, x.shown, x.titleCut], [22, 22, 5, 5, true, false, true, false], '320 px ' + x.id + ': bottom-left, inside, clear of icon + title, title not cut');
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

  // the card itself still opens the normal game (not watch mode)
  await page.click('#sch-signal-btn');
  assert.equal(await page.$eval('#sgModal', (m) => getComputedStyle(m).display), 'flex', 'phone: card tap opens Signal');
  assert.ok(!(await page.evaluate(() => { const u = SG._ui(); return !!(u && u.watch); })), 'phone: card tap does not start watch mode');
  await page.evaluate(() => SG.K.close());
  await page.click('#sch-fume-btn');
  assert.equal(await page.$eval('#fhModal', (m) => getComputedStyle(m).display), 'flex', 'phone: card tap opens Fume');
  assert.ok(!(await page.evaluate(() => !!FH._w())), 'phone: card tap does not start watch mode');
  await page.evaluate(() => FH.K.close());

  // locked games hide their 👀 and the watch entry refuses to open them
  await page.evaluate(() => { window.isPreview = false; window.lvNow = 1; GameLock.refresh(); });
  assert.equal(await page.$eval('#sch-signal-btn', (b) => b.classList.contains('gl-lock')), true, 'LV.1: Signal card is locked');
  assert.deepEqual(await page.evaluate(() => ['sch-signal-watch', 'sch-fume-watch'].map((id) => getComputedStyle(document.getElementById(id)).display)), ['none', 'none'], 'locked cards hide their 👀 button');
  await page.evaluate(() => { window.signalWatch(); window.fumeWatch(); });
  assert.notEqual(await page.$eval('#sgModal', (m) => getComputedStyle(m).display), 'flex', 'locked: direct signalWatch() does not open');
  assert.notEqual(await page.$eval('#fhModal', (m) => getComputedStyle(m).display), 'flex', 'locked: direct fumeWatch() does not open');
  await page.evaluate(() => { window.lvNow = 99; GameLock.refresh(); });
  assert.deepEqual(await page.evaluate(() => ['sch-signal-watch', 'sch-fume-watch'].map((id) => getComputedStyle(document.getElementById(id)).display)), ['grid', 'grid'], 'unlocked: 👀 is back');

  assert.deepEqual(errors, [], 'phone: no page errors');
  await page.close();

  // ---------- PC 1280 ----------
  ({ page, errors } = await open(browser, 1280, 900, false));
  let p = await page.evaluate(READ, 'pc');
  assert.deepEqual({ wrapCount: p.wrapCount, mainIds: p.mainIds, watchIds: p.watchIds, nestedBtn: p.nestedBtn }, { wrapCount: 2, mainIds: ['gs-signal', 'gs-fume'], watchIds: ['gs-signal-watch', 'gs-fume-watch'], nestedBtn: 0 }, 'PC: Signal + Fume tiles are wrapped, 👀 is a sibling button');
  for (const x of p.watch) {
    assert.deepEqual([x.w, x.h, x.cornerL, x.cornerB, x.inside, x.overlap, x.shown], [22, 22, 5, 5, true, false, true], 'PC ' + x.id + ': bottom-left of the tile, inside, clear of icon + name');
    for (const lang of ['ดูบอทแข่งกันเอง', 'Watch bots', '봇 경기 관전']) assert.ok(x.title.includes(lang) && x.aria.includes(lang), 'PC ' + x.id + ' labels have ' + lang);
  }
  assert.equal(p.sideways, false, 'PC: nothing sideways');
  await page.click('#gs-signal-watch');
  assert.equal(await page.evaluate(() => { const u = SG._ui(); return getComputedStyle(document.getElementById('sgModal')).display === 'flex' && !!(u && u.watch) && !document.getElementById('sg-start'); }), true, 'PC: 👀 opens Signal in watch mode');
  await page.evaluate(() => SG.K.close());
  await page.click('#gs-fume-watch');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('fhModal')).display === 'flex' && !!FH._w()), true, 'PC: 👀 opens Fume in watch mode');
  await page.evaluate(() => FH.K.close());
  await page.click('#gs-signal');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('sgModal')).display === 'flex' && !(SG._ui() && SG._ui().watch)), true, 'PC: tile tap opens Signal normally');
  await page.evaluate(() => SG.K.close());
  await page.setViewportSize({ width: 900, height: 800 });
  p = await page.evaluate(READ, 'pc');
  for (const x of p.watch) assert.deepEqual([x.inside, x.overlap, x.cornerL, x.cornerB], [true, false, 5, 5], 'PC 900 ' + x.id + ': still bottom-left, inside, clear');
  // keyboard focus ring on the 👀 button
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.focus('#gs-signal');
  await page.keyboard.press('Tab');
  const foc = await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { id: e.id, fv: e.matches(':focus-visible'), outline: s.outlineStyle + ' ' + s.outlineWidth }; });
  assert.equal(foc.id, 'gs-signal-watch', 'Tab from the Signal tile reaches its 👀 button');
  assert.equal(foc.outline, 'solid 3px', '👀 has a visible :focus-visible outline, saw ' + JSON.stringify(foc));
  assert.deepEqual(errors, [], 'PC: no page errors');
  await page.close();

  // ---------- dark mode tokens (390) ----------
  ({ page, errors } = await open(browser, 390, 844, true));
  const dark = await page.evaluate(() => { const b = document.getElementById('sch-signal-watch'), c = document.getElementById('sch-signal-btn'); return { btn: getComputedStyle(b).backgroundColor, card: getComputedStyle(c).backgroundColor, border: getComputedStyle(c).borderColor }; });
  assert.deepEqual(dark, { btn: 'rgb(35, 73, 70)', card: 'rgb(24, 46, 48)', border: 'rgb(58, 104, 98)' }, 'dark mode: 👀 + cards use the mockup dark tokens');
  assert.deepEqual(errors, [], 'dark: no page errors');
  await page.close();

  await browser.close();
  console.log('watch-bots-card-qa: OK — 👀 bottom-left on Signal + Fume cards (phone 390/320 + PC 1280/900): separate tap starts watch mode directly, card tap keeps normal open, locked hides 👀, 22 px inside card clear of icon/title, TH/EN/KO labels, focus ring, dark tokens');
})().catch((e) => { console.error(e); process.exit(1); });
