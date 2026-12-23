// V101.562 💰 Sealed Bid · 👀 Watch bots (docs/features/sealed-watch.md W1–W9, C1–C4, E1) on the REAL index.html.
// Proves: lobby 👀 Watch bots + 🥄 As picked / 🎲 Mixed (sbWatchMix); every seat a bot (3–6, no "You"); the beat flow
// prize → one seal per beat (no amount) → one open per beat (lowest first) → result → next prize, for all 8 prizes;
// ⏸ freezes, ⏭ steps while paused, ▶ resumes, 1x/2x/4x kept as sbWatchSpeed, ⏩ jumps to the end; end page ranking with
// 💰 left + ⭐ +3, 👀 Watch again, ▸ Play it yourself; controls ≥ 44 px; narrator box above the board, Thai visible in the
// site's EN mode (.lang-no-toggle), labels follow the TH switch; fits 320 / 390 / 768 with nothing sideways; no Audio /
// AudioContext at all (sbSound on), no GameLog.see, sbStats untouched; no page errors.
// SEALED_WATCH_SHOTS=<dir> saves EN + TH screens at 320 / 390 / 768.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const URL = pathToFileURL(path.resolve('public/index.html')).href;
const SHOTS = process.env.SEALED_WATCH_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const TOURS = ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen', 'sbTourSeen', 'sbAnimSeen'];
const BOTS = ['Baron', 'Duchess', 'Broker', 'Collector', 'Heiress', 'Magnate'];

async function open(browser, width, height, th) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([keys, th]) => {
    for (const k of keys) localStorage.setItem(k, '1');
    localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
    localStorage.setItem('sbSound', 'on'); localStorage.setItem('uiLangTH', th ? '1' : '0'); localStorage.setItem('uiLangKR', '0');
    localStorage.setItem('sbStats', JSON.stringify({ '4-2': { n: 3, w: 1 } }));
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
    // count every sound object: watch mode must create none
    window.__snd = 0;
    const A = window.Audio; window.__auds = []; window.Audio = function (...a) { if (!/sealed-voice\/w[1-4]\.mp3$/.test(String(a[0] || ''))) window.__snd++; const x = new A(...a); window.__auds.push(x); return x; };   // V101.618: the 4 voice reactions are allowed (sealed-watch-voice-qa) window.Audio.prototype = A.prototype;
    const AC = window.AudioContext; if (AC) { window.AudioContext = function (...a) { window.__snd++; return new AC(...a); }; window.AudioContext.prototype = AC.prototype; }
    window.webkitAudioContext = window.AudioContext;
  }, [TOURS, !!th]);
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    window.__see = 0; if (window.GameLog && GameLog.see) { const s = GameLog.see; GameLog.see = function () { window.__see++; return s.apply(this, arguments); }; }
  });
  return { page, errors };
}
const W = (page) => page.evaluate(() => { const w = SB._w(); return w ? { stage: w.stage, lines: w.lines.map((l) => l.en), th: w.lines.map((l) => l.th), ko: w.lines.map((l) => l.ko), paused: w.paused, speed: w.speed } : null; });
const layout = (page) => page.evaluate(() => {
  const r = (id) => { const e = document.getElementById(id); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
  const box = document.getElementById('sb-wbox');
  return { box: r('sb-wbox'), ctl: r('sb-wctl'), seats: r('sb-seats'), prize: r('sb-prize'), envs: r('sb-envs'), pos: box ? getComputedStyle(box).position : '', vh: innerHeight,
    sideways: document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('#sbModal *')].some((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }),
    ctlH: [...document.querySelectorAll('#sb-wctl button')].map((b) => Math.round(b.getBoundingClientRect().height)) };
});

(async () => {
  const browser = await chromium.launch();
  let { page, errors } = await open(browser, 390, 844, false);

  // ---------- lobby: 👀 Watch bots + 🥄 As picked / 🎲 Mixed ----------
  await page.evaluate(() => window.sealedOpen());
  assert.ok(await page.$('#sb-start'), 'lobby is open');
  assert.ok(await page.$('#sb-watch'), 'lobby has 👀 Watch bots');
  assert.deepEqual(await page.$$eval('#sb-wm0, #sb-wm1', (b) => b.map((x) => x.getAttribute('aria-pressed'))), ['true', 'false'], 'default 🥄 As picked');
  await page.click('#sb-wm1');
  assert.equal(await page.evaluate(() => localStorage.getItem('sbWatchMix')), '1', '🎲 Mixed is kept as sbWatchMix');
  assert.deepEqual(await page.$$eval('#sb-wm0, #sb-wm1', (b) => b.map((x) => x.getAttribute('aria-pressed'))), ['false', 'true'], '🎲 Mixed is lit');
  await page.click('#sb-wm0');
  assert.equal(await page.evaluate(() => localStorage.getItem('sbWatchMix')), '0');

  // the lobby itself may start the play-mode music (a normal open); count sound objects from the first watch run on
  await page.evaluate(() => { window.__snd = 0; window.__playing = () => [...document.querySelectorAll('audio')].concat(window.__auds || []).filter((a) => !a.paused).length; });
  // ---------- W1: every seat a bot, 3–6 seats ----------
  for (const n of [3, 6]) {
    await page.evaluate((n) => { SB.lobby(); SB.set('n', n); }, n);
    await page.click('#sb-watch');
    const names = await page.$$eval('#sb-seats .sb-seat .nm', (x) => x.map((e) => e.textContent.trim()));
    assert.deepEqual(names, BOTS.slice(0, n), n + ' seats, every seat a named bot (no "You")');
    assert.equal(await page.$$eval('#sbModal .sb-seat.me', (x) => x.length), 0, 'no seat lit as me');
    await page.evaluate(() => SB.wpause());
  }

  // W2: 🎲 Mixed puts Easy, Medium and Hard at one table; 🥄 As picked puts every bot at the picked level
  await page.evaluate(() => { SB.lobby(); SB.set('n', 5); SB.set('lv', 3); SB.wMix(1); SB.watch(); SB.wpause(); });
  assert.deepEqual(await page.evaluate(() => SB._w().levels), [1, 2, 3, 1, 2], '🎲 Mixed: Easy · Medium · Hard cycle by seat');
  await page.evaluate(() => { SB.lobby(); SB.wMix(0); SB.watch(); SB.wpause(); });
  assert.deepEqual(await page.evaluate(() => SB._w().levels), [3, 3, 3, 3, 3], '🥄 As picked: every bot at the picked level');
  await page.evaluate(() => { SB.lobby(); SB.set('lv', 2); });

  // ---------- W4 / C2 / C3: the beat flow for all 8 prizes (4 seats, paused, ⏭ one beat at a time) ----------
  await page.evaluate(() => { SB.lobby(); SB.set('n', 4); SB.watch(); SB.wpause(); });
  let w = await W(page);
  assert.ok(w.paused && /^Round 1 of 8 · prize ⭐ \d+ · next up ⭐ \d+$/.test(w.lines[0]), 'first beat is the prize line: ' + w.lines[0]);
  const n = 4;
  for (let round = 1; round <= 8; round++) {
    const from = (await W(page)).lines.length;
    for (let i = 0; i < 2 * n + 1; i++) await page.evaluate(() => SB.wnext());
    w = await W(page);
    const ls = w.lines.slice(from);
    assert.equal(ls.length, 2 * n + 1, 'round ' + round + ': n seals + n opens + result');
    const seals = ls.slice(0, n), opens = ls.slice(n, 2 * n), res = ls[2 * n];
    seals.forEach((l, i) => assert.equal(l, BOTS[i] + ' seals an envelope', 'round ' + round + ' seal ' + i + ' names the bot, not the amount'));
    const vals = opens.map((l) => { const m = /^(\w+) opens: 💰 (\d+)$/.exec(l); assert.ok(m, 'open line: ' + l); return +m[2]; });
    for (let i = 1; i < n; i++) assert.ok(vals[i] >= vals[i - 1], 'round ' + round + ': envelopes open lowest first ' + vals.join(','));
    assert.equal(new Set(opens.map((l) => l.split(' ')[0])).size, n, 'round ' + round + ': each bot opens once');
    assert.ok(/^(🏆 \w+ takes ⭐ \d+ and pays 💰 \d+|💥 Tie at the top — .+|Nobody bid · .+)$/.test(res), 'round ' + round + ' result line: ' + res);
    if (/^🏆/.test(res)) assert.equal(+/pays 💰 (\d+)$/.exec(res)[1], vals[n - 1], 'the winner pays the top (last opened) bid');
    // the seats show 🔓 on every opened envelope and the result box is drawn
    assert.ok(await page.$('#sb-wres'), 'round ' + round + ': result box shown');
    await page.evaluate(() => SB.wnext());   // next prize (or the end)
    w = await W(page);
    if (round < 8) assert.ok(new RegExp('^Round ' + (round + 1) + ' of 8 · prize ⭐ \\d+').test(w.lines[w.lines.length - 1]), 'round ' + (round + 1) + ' opens: ' + w.lines[w.lines.length - 1]);
  }
  assert.equal(w.stage, 'next');
  assert.ok(await page.$('#sb-wrank'), 'after the 8th result the end page shows');
  const endLine = w.lines[w.lines.length - 1];
  assert.ok(/^🏆 .+ (wins|share first place) with ⭐ \d+ · .+/.test(endLine), 'end line names the winner: ' + endLine);
  assert.ok(w.th.every((t) => /[\u0E00-\u0E7F]/.test(t)) && w.ko.every((k) => /[\uAC00-\uD7AF]/.test(k)), 'every narrator line has Thai and Korean');

  // ---------- E1: end page ----------
  const rows = await page.$$eval('#sb-wrank tbody tr', (r) => r.map((x) => [...x.children].map((c) => c.textContent.trim())));
  assert.equal(rows.length, 4, 'ranking lists every bot');
  assert.ok(rows.some((r) => r[3] === '+3') || rows.every((r) => r[2] === '0'), 'the most 💰 left earns ⭐ +3: ' + JSON.stringify(rows));
  const fin = rows.map((r) => +r[4].replace(/\D/g, '')); for (let i = 1; i < fin.length; i++) assert.ok(fin[i] <= fin[i - 1], 'ranking best first ' + fin);
  assert.ok(await page.$('#sb-wagain') && await page.$('#sb-play') && await page.$('#sb-wlobby'), 'Watch again · Play it yourself · Lobby');

  // ---------- W5: pause / next / resume / speed / skip ----------
  await page.click('#sb-wagain');
  w = await W(page);
  assert.equal(w.lines.length, 1, '👀 Watch again starts a fresh run');
  await page.click('#sb-wsp4');
  assert.equal(await page.evaluate(() => localStorage.getItem('sbWatchSpeed')), '4', '4x is kept as sbWatchSpeed');
  assert.equal(await page.$eval('#sb-wsp4', (b) => b.getAttribute('aria-pressed')), 'true');
  await page.waitForTimeout(1300);
  const ran = (await W(page)).lines.length;
  assert.ok(ran >= 2, 'at 4x the beats run by themselves (' + ran + ' lines)');
  await page.click('#sb-wpause');
  assert.equal(await page.$eval('#sb-wpause b', (b) => b.textContent), '▶', 'paused shows ▶');
  const frozen = (await W(page)).lines.length;
  await page.waitForTimeout(1300);
  assert.equal((await W(page)).lines.length, frozen, '⏸ freezes the beats');
  await page.click('#sb-wnext');
  assert.equal((await W(page)).lines.length, frozen + 1, '⏭ plays one beat while paused');
  await page.click('#sb-wsp1');
  assert.equal((await W(page)).paused, true, 'changing speed keeps the pause');
  await page.click('#sb-wpause');
  await page.click('#sb-wsp4');
  await page.waitForTimeout(1300);
  assert.ok((await W(page)).lines.length > frozen + 1, '▶ resumes');
  await page.click('#sb-wskip');
  assert.ok(await page.$('#sb-wrank'), '⏩ jumps to the end page');

  // ---------- W7 / W8: silent, nothing saved ----------
  assert.equal(await page.evaluate(() => window.__snd), 0, 'W7: no AudioContext and no Audio but the 4 voice reactions w1…w4 in watch mode (sbSound on)');
  assert.equal(await page.evaluate(() => window.__auds.filter((a) => !a.paused && !/sealed-voice\/w[1-4]\.mp3$/.test(a.src)).length), 0, 'the lobby music is stopped in watch mode');
  assert.equal(await page.evaluate(() => window.__see), 0, 'no GameLog.see in watch mode');
  assert.equal(await page.evaluate(() => localStorage.getItem('sbStats')), JSON.stringify({ '4-2': { n: 3, w: 1 } }), 'sbStats untouched');
  assert.equal(await page.$$eval('#sbModal #sb-snd', (x) => x.length), 0, 'no 🔊 button on the watch screens');

  // ---------- ▸ Play it yourself: a normal game with me at seat 0 ----------
  await page.click('#sb-play');
  assert.equal(await page.evaluate(() => !SB._w()), true, 'Play it yourself leaves watch mode');
  assert.equal(await page.$eval('#sb-seats .sb-seat .nm', (e) => e.textContent.trim()), 'You', 'seat 0 is me again');
  await page.evaluate(() => SB.close());

  // ---------- W9 / C1 / C4: layout at 390 / 320 / 768, Thai in EN mode, TH labels ----------
  for (const [vw, vh] of [[390, 844], [320, 640], [768, 1024]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await page.evaluate(() => { SB.lobby(); SB.set('n', 6); SB.watch(); SB.wpause(); for (let i = 0; i < 9; i++) SB.wnext(); });
    await page.waitForTimeout(150);
    const L = await layout(page);
    assert.ok(L.box && L.seats && L.box.bottom <= L.seats.top + 1, vw + ' px: narrator box above the seats ' + JSON.stringify(L));
    assert.ok(L.ctl.bottom <= L.box.top + 1, vw + ' px: controls above the box');
    assert.notEqual(L.pos, 'sticky'); assert.notEqual(L.pos, 'fixed');
    assert.ok(L.envs.bottom <= L.vh, vw + ' px: controls, box, seats, prize and envelopes fit without scrolling ' + JSON.stringify(L));
    assert.equal(L.sideways, false, vw + ' px: nothing sideways');
    assert.ok(L.ctlH.length === 6 && L.ctlH.every((h) => h >= 44), vw + ' px: every control ≥ 44 px ' + L.ctlH);
    const thv = await page.evaluate(() => { const t = document.getElementById('sb-wth'); return { h: t.getBoundingClientRect().height, txt: t.innerText, wrapped: document.querySelectorAll('#sb-wbox .lang-th').length, th: document.body.classList.contains('lang-th-on') }; });
    assert.ok(!thv.th && thv.h > 0 && /[\u0E00-\u0E7F]/.test(thv.txt) && thv.wrapped === 0, vw + ' px EN mode: the Thai narrator line is visible ' + JSON.stringify(thv));
    assert.equal(await page.$eval('#sb-wpause small', (e) => e.textContent), 'Resume', 'EN labels by default');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'sealed-watch-' + vw + '.png') });
    if (vw === 390) {
      await page.evaluate(() => SB.wskip());
      const E = await page.evaluate(() => ({ side: document.documentElement.scrollWidth > innerWidth + 1, rows: document.querySelectorAll('#sb-wrank tbody tr').length }));
      assert.deepEqual(E, { side: false, rows: 6 }, '390 px end page: 6 rows, nothing sideways');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'sealed-watch-end-390.png') });
    }
  }
  assert.deepEqual(errors, [], 'EN: no page errors');
  await page.close();

  // ---------- TH: labels follow the site switch; lang-changed redraws ----------
  ({ page, errors } = await open(browser, 390, 844, true));
  await page.evaluate(() => { SB.set('n', 4); SB.watch(); SB.wpause(); for (let i = 0; i < 6; i++) SB.wnext(); });
  assert.ok(await page.evaluate(() => document.body.classList.contains('lang-th-on')), 'TH mode on');
  assert.equal(await page.$eval('#sb-wpause small', (e) => e.textContent.trim()), 'เล่นต่อ', 'TH labels');
  assert.ok(/[\u0E00-\u0E7F]/.test(await page.$eval('#sb-wth', (e) => e.innerText)), 'TH: Thai narrator line');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'sealed-watch-th-390.png') });
  await page.evaluate(() => { document.body.classList.remove('lang-th-on'); document.dispatchEvent(new Event('lang-changed')); });
  assert.equal(await page.$eval('#sb-wpause small', (e) => e.textContent.trim()), 'Resume', 'lang-changed redraws the open watch screen in English');
  assert.equal(await page.evaluate(() => window.__snd), 0, 'TH: still silent');
  assert.deepEqual(errors, [], 'TH: no page errors');
  await page.close();

  await browser.close();
  console.log('sealed-watch-qa: OK — lobby 👀 + As picked / Mixed (sbWatchMix); 3–6 bot seats, no You; 8 prizes beat by beat (prize → seals without amounts → opens lowest first → result → next); pause / next / resume / 4x kept / skip; end ranking + ⭐ +3 + Watch again + Play it yourself; 44 px controls; box above the board, fits 320/390/768, nothing sideways; Thai visible in EN mode; TH labels + lang-changed redraw; no audio, no GameLog.see, sbStats untouched; no page errors');
})().catch((e) => { console.error(e); process.exit(1); });
