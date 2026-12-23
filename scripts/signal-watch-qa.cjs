// V101.529 (+ V101.531 🔊 the voiced booth V1/V3/V6/V7/V8, + V101.543 L1–L3 the rank bar + compact phone cards) 📈 Signal Market · 👀 Watch bots + 🎙️ commentary (docs/features/signal-watch.md) on the REAL index.html through the 🧰 kit
// harness. Proves: the lobby's 👀 Watch bots button + 🥄 As picked / 🎲 Mixed (W1, W2); a 10-bot Mixed match at 4x runs by itself to the
// end (W4); ⏸ freezes clock, bots, prices and the booth (W5); 1x / 2x / 4x chips, kept, changeable while paused (W6); every bot's
// cash + holdings on screen (W7); no Buy / Sell / Peek (W8); the booth: 🎙️ Max + 📊 Mai, English first with Thai under and Korean
// on hover (C1); the booth never covers a stock card or a portfolio row — bounding boxes on a 390 × 844 phone and a 1280 × 800 PC
// (C7); the end page (podium, booth summary, the 7 rules, ⬅ Lobby · 👀 Watch again, no 🏆 Top 5); and N1 + N2: no GameLog row, no
// awardAct call, no db call, no sgStats. SIGNAL_WATCH_SHOTS=<dir> also saves the screens (and a .webm clip) for the owner.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.SIGNAL_WATCH_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// N1 spies: awardAct and every db.* call are counted on the page
const SPY = `window.__award = 0; window.__db = 0;
  const aw = window.awardAct; window.awardAct = function () { window.__award++; return aw && aw.apply(this, arguments); };
  if (window.db) for (const k of ['collection', 'doc', 'batch', 'runTransaction']) { const f = window.db[k]; window.db[k] = function () { window.__db++; return f ? f.apply(this, arguments) : { doc: () => ({ set: () => Promise.resolve(), update: () => Promise.resolve() }), add: () => Promise.resolve() }; }; }`;

const box = (p, sel) => p.$$eval(sel, (els) => els.filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }; }));
const hit = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;

async function noOverlap(p, label) {
  const [booth] = await box(p, '#sg-booth');
  assert.ok(booth && booth.h > 40 && booth.w > 200, 'C7: the booth is on screen (' + label + ')');
  const cards = await box(p, '.sg-st'), rows = await box(p, '.sg-pfr'), bar = await box(p, '.sg-wbar'), rk = await box(p, '.sg-rk');
  assert.equal(cards.length, 7, 'the 7 stock cards (' + label + ')');
  for (const c of cards.concat(rows, bar, rk)) assert.ok(!hit(booth, c), 'C7: the booth never covers the board — no card, rank chip, portfolio row or control under it (' + label + ')');
  return booth;
}

(async () => {
  const shotsDir = SHOTS || null;
  // ---- phone 390 × 844 --------------------------------------------------------------------------------------------------------------
  const t = await H.open({ local: { sgSound: 'off', sgMusic: 'off', sgAnimSeen: '1', sgTourSeen: '1', sgSeats: '10', sgLevel: '2', sgRounds: '12' }, script: SPY });
  const p = t.page, U = () => p.evaluate(() => JSON.parse(JSON.stringify(SG._ui()))), G = () => p.evaluate(() => JSON.parse(JSON.stringify(SG._g())));
  const shot = (n) => (shotsDir ? p.screenshot({ path: path.join(shotsDir, n + '.png') }) : null);
  await p.evaluate(() => signalOpen());
  await p.waitForSelector('#sg-watch');
  assert.ok(await p.$('#sg-start'), 'the lobby keeps ▸ Start');
  assert.equal((await p.$eval('#sg-watch', (b) => b.textContent)).trim(), '👀 Watch bots', 'W1: the lobby has 👀 Watch bots next to ▸ Start');
  await p.click('#sg-wm1');
  assert.equal(await p.evaluate(() => localStorage.getItem('sgWatchMix')), '1', 'W2: 🎲 Mixed is kept as sgWatchMix');
  await p.evaluate(() => localStorage.setItem('sgWatchSpeed', '4'));
  await shot('phone-0-lobby');
  await p.click('#sg-watch');
  await p.waitForSelector('#sg-booth');
  let g = await G(), ui = await U();
  assert.ok(ui.watch && g.n === 10 && g.players.every((x) => x.bot), 'W1: every seat is a bot (10 seats)');
  assert.ok([1, 2, 3].every((l) => g.players.some((x) => x.level === l)), 'W2: 🎲 Mixed — Easy, Medium and Hard at one table');
  assert.equal(ui.speed, 4, 'W6: the kept speed (4x)');
  assert.ok(!(await p.$('[id^="sg-buy"], [id^="sg-sell"], [id^="sg-peek"], #sg-cont')), 'W8: no Buy / Sell / 🔍 Peek / ▶ Next round on a watch table');
  for (let s = 0; s < 10; s++) assert.ok(await p.$('#sg-pf' + s), 'W7: every bot\'s portfolio is visible (seat ' + s + ')');
  assert.match(await p.$eval('#sg-pf0', (e) => e.textContent), /🪙 500/, 'W7: cash on every row');
  const body = await p.$eval('#sgModal', (e) => e.textContent);
  assert.ok(!/\bYou\b/.test(body), 'W1: no "You" on a watch table');
  // C1: the cast, English first, Thai under, Korean on hover
  await p.waitForFunction(() => document.querySelectorAll('#sg-booth .tth').length === 2, null, { timeout: 10000 });   // the 2nd opening line comes from the queue
  const say = await p.$$eval('.sg-say', (els) => els.map((e) => ({ t: e.textContent, en: (e.querySelector('[lang=en]') || {}).textContent || '', ko: (e.querySelector('[lang=en]') || { title: '' }).title, th: (e.querySelector('.tth') || {}).textContent || '' })));
  assert.equal(say.length, 2, 'C1: two voices in the booth');
  assert.ok(/🎙️/.test(say[0].t) && /Max/.test(say[0].t) && /📊/.test(say[1].t) && /Mai/.test(say[1].t), 'C1: 🎙️ Max (play-by-play) and 📊 Mai (analyst)');
  assert.ok(say.every((s) => s.en.length > 10 && H.TH.test(s.th) && H.KO.test(s.ko) && !H.TH.test(s.en)), 'C1: English first, Thai under, Korean on hover');
  await noOverlap(p, 'phone 390, round 1');
  // V101.535 U1 one control row · U2 the round strip · U3 still fits
  const row = await p.evaluate(() => { const b = document.getElementById('sg-wbar'), kids = [...b.children].map((e) => e.getBoundingClientRect()), r = b.getBoundingClientRect();
    return { ring: !!document.querySelector('#sg-wpause > #sg-ring'), top: Math.max(...kids.map((k) => k.top + k.height / 2)) - Math.min(...kids.map((k) => k.top + k.height / 2)), w: r.width, sw: b.scrollWidth, cw: b.clientWidth,
      dots: document.querySelectorAll('#sg-wstrip i').length, hints: [...document.querySelectorAll('#sg-wstrip i')].map((e, i) => (e.classList.contains('h') ? i + 1 : 0)).filter(Boolean), cur: [...document.querySelectorAll('#sg-wstrip i')].findIndex((e) => e.classList.contains('c')) + 1,
      curBg: getComputedStyle(document.querySelector('#sg-wstrip i.c')).backgroundColor, marks: !!document.getElementById('sg-marks') }; });
  assert.ok(row.ring && !(await p.$('#sg-wpause:not(.sg-wring)')), 'U1: the ring clock IS the ⏸ / ▶ button (no full-width Pause bar)');
  assert.ok(row.top < 6 && row.sw <= row.cw + 1, 'U1 + U3: ring · Round · pill · 📜 sit on ONE row with no overflow at 390 px (' + JSON.stringify(row) + ')');
  assert.ok(row.dots === 12 && row.hints.join() === '3,6,9' && row.cur === 1 && /251, 191, 36/.test(row.curBg) && !row.marks, 'U2: 12 round dots, 🔔 on 3 · 6 · 9, the current one yellow, no "hints 3 · 6 · 9" text');
  await shot('phone-1-watch');

  // shorten the rounds (6 s at 4x) so the 12 rounds fit the CI budget
  await p.evaluate(() => SG._speed(6));
  // W5 ⏸ freeze
  await p.waitForFunction(() => SG._ui().left <= 4, null, { timeout: 15000 });
  await p.click('#sg-wpause');
  const freeze = () => p.evaluate(() => JSON.stringify([SG._ui().left, SG._ui().phase, SG._g().hist, SG._g().cash, SG._g().hold, SG._ui().log.length, document.getElementById('sg-say-pbp').textContent]));
  const f0 = await freeze();
  await p.waitForTimeout(1500);
  assert.equal(await freeze(), f0, 'W5: ⏸ freezes the clock, the bots, the prices and the commentary');
  assert.deepEqual(await p.evaluate(() => [document.getElementById('sg-wpause').getAttribute('aria-label'), document.getElementById('sg-rtx').textContent, document.getElementById('sg-wbar').classList.contains('pz'), (document.getElementById('sg-wpz') || {}).textContent, getComputedStyle(document.getElementById('sg-ring')).animationName]), ['Resume', '▶', true, '⏸ Paused', 'sg-blink'], 'U1: paused = ▶ in a blinking yellow ring, a yellow edge on the row, a small "⏸ Paused" tag');
  await shot('phone-2-paused');
  // W6 speed chips (while paused too)
  await p.click('#sg-sp1');
  assert.deepEqual(await p.evaluate(() => [SG._ui().speed, SG._ui().tickMs, localStorage.getItem('sgWatchSpeed'), SG._ui().paused]), [1, 1000, '1', true], 'W6: 1x while paused — kept as sgWatchSpeed');
  assert.ok(await p.$eval('#sg-sp1', (b) => b.classList.contains('on')), 'W6: the chip shows the speed');
  await p.click('#sg-sp2'); assert.equal((await U()).tickMs, 500, 'W6: 2x = 500 ms a game-second');
  await p.click('#sg-sp4'); assert.equal((await U()).tickMs, 250, 'W6: 4x = 250 ms a game-second');
  await p.click('#sg-wpause');
  // W4: the round closes and the next starts by itself; the booth reacts
  await p.waitForFunction(() => SG._ui().phase === 'close' || SG._ui().phase === 'read', null, { timeout: 15000 });
  await p.waitForFunction(() => SG._ui().log.length >= 4, null, { timeout: 15000 });
  await noOverlap(p, 'phone 390, at a close');
  // V101.543 L1 the rank bar: every bot, richest first, with Δ and ▲▼ after a close, 2 a row on a phone
  await p.waitForFunction(() => SG._ui().rk && document.querySelectorAll('#sg-rank .sg-rk .dl').length === 10 && !/·/.test(document.querySelector('#sg-rank .sg-rk .dl').textContent), null, { timeout: 15000 });
  const rk = await p.evaluate(() => { const els = [...document.querySelectorAll('#sg-rank .sg-rk')];
    return { n: els.length, ids: els.map((e) => +e.id.slice(5)), w: els.map((e) => +(e.querySelector('b').textContent.match(/\d+/) || [0])[0]), dl: els.map((e) => e.querySelector('.dl').textContent),
      rows: new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size }; });
  assert.ok(rk.n === 10 && new Set(rk.ids).size === 10, 'L1: the rank bar lists every bot (' + rk.n + ')');
  assert.ok(rk.w.every((x, i) => i === 0 || rk.w[i - 1] >= x), 'L1: richest first (' + rk.w.join() + ')');
  assert.ok(rk.dl.every((x) => /^([+\u2212]\d+|±0)$/.test(x)), 'L1: each chip shows its Δ since the last close (' + rk.dl.join(' ') + ')');
  assert.equal(rk.rows, 5, 'L1: 2 bots a row on a 390 phone (10 bots = 5 rows)');
  // V101.543 L2 compact cards: 4 a row, icon · name · price · ▲▼ only
  const cc = await p.evaluate(() => { const els = [...document.querySelectorAll('.sg-st')], vis = (q) => els.filter((e) => { const x = e.querySelector(q); return x && x.getBoundingClientRect().width > 0; }).length;
    return { rows: new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size, first: els.filter((e) => Math.abs(e.getBoundingClientRect().top - els[0].getBoundingClientRect().top) < 2).length, svg: vis('svg'), bd: vis('.bd'), tk: vis('.tk'), pr: vis('.pr') }; });
  assert.ok(cc.first === 4 && cc.rows === 2, 'L2: 4 stock cards a row on a 390 phone in Watch (' + JSON.stringify(cc) + ')');
  assert.ok(cc.svg === 0 && cc.bd === 0 && cc.tk === 0 && cc.pr === 7, 'L2: no mini chart, no last / all line on a phone Watch card; the price stays (' + JSON.stringify(cc) + ')');
  // V101.535 M1 the moves line + M3 the row chips through the close
  await p.waitForFunction(() => SG._ui().log.concat(SG._ui().q).some((l) => l.key === 'moves'), null, { timeout: 15000 });
  const chips = await p.evaluate(() => ({ want: SG._ui().booth.moves.filter((a) => a.some((x) => x)).length, got: document.querySelectorAll('[id^="sg-mv"]').length, txt: [...document.querySelectorAll('[id^="sg-mv"]')].map((e) => e.textContent) }));
  assert.ok(chips.got === chips.want && chips.txt.every((x) => /^(🛒\+\d|💸\u2212\d)/.test(x)), 'M3: every bot that traded this round shows its 🛒 / 💸 chip through the close (' + chips.got + ' of ' + chips.want + ')');
  await shot('phone-3-close');
  await p.waitForFunction(() => SG._g().r >= 1 && SG._ui().phase === 'trade', null, { timeout: 15000 });
  assert.equal((await U()).paused, false, "W4: no tap needed between rounds — the next round started by itself");
  assert.ok(await p.evaluate(() => document.querySelectorAll('#sg-wstrip i.d').length >= 1), 'U2: the closed rounds turn green');
  // the hint sheet (25 %) opens and closes on a watch table
  await p.waitForFunction(() => SG._g().r >= 3, null, { timeout: 30000 });
  await p.click('#sg-whints');
  assert.ok(await p.$('#sgModal .sg-sheet, #sg-cont'), 'the 📜 shared hints open');
  assert.ok(!(await p.$('[id^="sg-speek"]:not([disabled])')), 'W8: no live 🔍 in the watch sheet');
  await p.evaluate(() => { SG.sheetEnd(); SG._speed(3); });
  // the end
  await p.waitForFunction(() => SG._ui().phase === 'end', null, { timeout: 90000 });
  for (const id of ['sg-pod', 'sg-booth', 'sg-ruls', 'sg-wlobby', 'sg-wagain']) assert.ok(await p.$('#' + id), 'the end page has #' + id);
  const end = await p.$eval('#sgModal', (e) => e.textContent);
  assert.ok(/no points/.test(end) && !/Top 5/.test(end), 'N1: the end says "no points" and shows no 🏆 Top 5');
  ui = await U();
  assert.ok(ui.log.length > 12 && ui.log.slice(-2).every((l) => /^end/.test(l.key)), 'C2: the booth spoke all match and closed with the summary');
  await shot('phone-4-end');
  // N1 + N2
  assert.deepEqual(await t.logs(), [], 'N1: watch mode writes nothing — no GameLog / game_plays row');
  assert.deepEqual(await p.evaluate(() => [window.__award, window.__db, localStorage.getItem('sgStats')]), [0, 0, null], 'N1 + N2: no awardAct call, no db call, no sgStats');
  assert.deepEqual(await p.evaluate(() => SG._voice().log), [], 'V7: 🔇 = silent — a whole watch match with the sound off starts no clip');
  // 👀 Watch again, then ⬅ Lobby → ▸ Start is a normal game
  await p.click('#sg-wagain');
  assert.ok((await U()).watch && (await U()).phase === 'trade', '👀 Watch again starts a new watch match');
  await p.evaluate(() => SG.K.lobby());
  await p.click('#sg-start');
  assert.ok(!(await U()).watch && (await G()).players[0].bot === false, '▸ Start after watching is a normal play game');
  const pc = await p.evaluate(() => { const els = [...document.querySelectorAll('.sg-st')]; return { svg: els.filter((e) => { const x = e.querySelector('svg'); return x && x.getBoundingClientRect().width > 0; }).length, first: els.filter((e) => Math.abs(e.getBoundingClientRect().top - els[0].getBoundingClientRect().top) < 2).length }; });
  assert.ok(pc.svg === 7 && pc.first <= 2, 'L2: a play game keeps the full cards — mini chart on, 2 a row (' + JSON.stringify(pc) + ')');
  await p.evaluate(() => SG.K.close());
  await t.done();

  // ---- V101.543 L3 4 bots at 390 × 844: the 7 cards + the rank bar fit one screen -------------------------------------------------
  const t5 = await H.open({ local: { sgSound: 'off', sgMusic: 'off', sgAnimSeen: '1', sgTourSeen: '1', sgSeats: '4', sgLevel: '2', sgRounds: '12', sgWatchSpeed: '4' }, script: SPY });
  await t5.page.evaluate(() => { signalOpen(); SG.watch(); });
  await t5.page.waitForSelector('#sg-booth');
  await t5.page.evaluate(() => SG._speed(6));
  await t5.page.waitForFunction(() => SG._ui().phase === 'close', null, { timeout: 20000 });
  await noOverlap(t5.page, 'phone 390, 4 bots at a close');
  const fit = await t5.page.evaluate(() => { const b = (q) => [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect().bottom + scrollY); return { vh: innerHeight, cards: Math.max(...b('.sg-st')), rank: Math.max(...b('.sg-rk')), n: document.querySelectorAll('.sg-rk').length }; });
  assert.ok(fit.n === 4 && fit.cards <= fit.vh && fit.rank <= fit.vh, 'L3: all 7 stocks and the 4-bot rank bar fit one 390 × 844 screen, no scroll (' + JSON.stringify(fit) + ')');
  if (shotsDir) await t5.page.screenshot({ path: path.join(shotsDir, 'phone-4bots-close.png') });
  await t5.page.evaluate(() => SG.K.close());
  await t5.done();

  // ---- V101.535 U3 the control row at 320 px --------------------------------------------------------------------------------------
  const t4 = await H.open({ viewport: { width: 320, height: 700 }, local: { sgSound: 'off', sgMusic: 'off', sgAnimSeen: '1', sgTourSeen: '1', sgSeats: '10', sgLevel: '2', sgRounds: '24' }, script: SPY });
  await t4.page.evaluate(() => { signalOpen(); SG.watch(); SG.pause(); });
  const r320 = await t4.page.evaluate(() => { const b = document.getElementById('sg-wbar'), kids = [...b.children].map((e) => e.getBoundingClientRect()), s = [...document.querySelectorAll('#sg-wstrip i')].map((e) => Math.round(e.getBoundingClientRect().top));
    return { top: Math.max(...kids.map((k) => k.top + k.height / 2)) - Math.min(...kids.map((k) => k.top + k.height / 2)), over: b.scrollWidth - b.clientWidth, rows: new Set(s.map((y) => Math.round(y / 6))).size, n: s.length, tw: (() => { const t = document.getElementById('sg-title'), rt = t.parentElement; return t.getBoundingClientRect().right <= rt.getBoundingClientRect().right + 0.5; })() }; });
  assert.ok(r320.top < 6 && r320.over <= 1, 'U3: the paused control row still fits ONE line at 320 px');
  assert.ok(r320.tw, 'U3: the round "1/24" is never cut off by the ellipsis at 320 px');
  assert.ok(r320.n === 24 && r320.rows <= 2, 'U3: 24 round dots wrap to 2 rows at most at 320 px');
  if (shotsDir) await t4.page.screenshot({ path: path.join(shotsDir, 'phone320-paused.png') });
  await t4.page.evaluate(() => SG.K.close());
  await t4.done();

  // ---- PC 1280 × 800 (mouse): the booth is a column beside the cards ---------------------------------------------------------------
  const t2 = await H.open({ pc: true, viewport: { width: 1280, height: 800 }, local: { sgSound: 'off', sgMusic: 'off', sgAnimSeen: '1', sgTourSeen: '1', sgSeats: '8', sgLevel: '2', sgRounds: '12', sgWatchMix: '1', sgWatchSpeed: '2' }, script: SPY });
  const q = t2.page;
  await q.evaluate(() => { signalOpen(); SG.watch(); });
  await q.waitForSelector('#sg-booth');
  const b = await noOverlap(q, 'PC 1280');
  const [first] = await box(q, '.sg-st');
  assert.ok(b.x > first.x + first.w - 1, 'C7: on a PC the booth is its own column beside the cards');
  await q.waitForFunction(() => SG._ui().log.length >= 4, null, { timeout: 30000 });
  if (shotsDir) await q.screenshot({ path: path.join(shotsDir, 'pc-1-watch.png') });
  await q.evaluate(() => { SG._speed(3); SG.speed(4); });
  await q.waitForFunction(() => SG._ui().phase === 'end', null, { timeout: 90000 });
  await noOverlapEnd(q);
  const sum = await q.evaluate(() => ['#sg-booth', '#sg-why'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top)]; }));
  assert.ok(sum[0][1] <= sum[1][0] && Math.abs(sum[0][2] - sum[1][2]) < 2, 'V101.554: on a PC result the booth and 📊 Match analysis sit side by side (' + JSON.stringify(sum) + ')');
  if (shotsDir) await q.screenshot({ path: path.join(shotsDir, 'pc-2-end.png'), fullPage: true });
  assert.deepEqual([await t2.logs(), await q.evaluate(() => [window.__award, window.__db, localStorage.getItem('sgStats')])], [[], [0, 0, null]], 'N1 + N2 on PC too');
  await t2.done();

  // ---- V101.554 PC 1500 × 900: 📜 docks the sheet as a third column and the match goes on; at 1280 it still takes the page and pauses
  const t6 = await H.open({ pc: true, viewport: { width: 1500, height: 900 }, local: { sgSound: 'off', sgMusic: 'off', sgAnimSeen: '1', sgTourSeen: '1', sgSeats: '4', sgLevel: '2', sgRounds: '12', sgWatchSpeed: '4' }, script: SPY });
  const d = t6.page;
  await d.evaluate(() => { signalOpen(); SG.watch(); });
  await d.waitForSelector('#sg-booth');
  await d.click('#sg-whints');
  assert.equal(await d.getAttribute('#sg-whints', 'aria-pressed'), 'true', 'dock: 📜 shows as pressed');
  assert.deepEqual(await d.evaluate(() => [SG._ui().sheet, SG._ui().paused]), [false, false], 'dock: nothing pauses');
  const cols = await d.evaluate(() => ['.sg-wbd', '#sg-booth', '#sg-sheet'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top)]; }));
  assert.ok(cols[0][1] <= cols[1][0] && cols[1][1] <= cols[2][0], 'dock: board · booth · sheet are three columns side by side (' + JSON.stringify(cols) + ')');
  assert.ok(Math.abs(cols[1][2] - cols[2][2]) < 2 && cols[2][1] <= 1500, 'dock: the sheet starts level with the booth and fits the screen');
  assert.equal(await d.locator('#sg-sheet .sg-hint').count(), 7, 'dock: all 7 shared hints');
  assert.ok(!(await d.$('[id^="sg-speek"]:not([disabled])')), 'W8: no live 🔍 in the docked sheet');
  const r0 = await d.evaluate(() => SG._g().r);
  await d.waitForFunction((r) => SG._g().r > r && !!document.querySelector('.sg-wgrid.dk #sg-sheet'), r0, { timeout: 30000 });   // the match went on, the sheet stayed
  if (shotsDir) await d.screenshot({ path: path.join(shotsDir, 'pc-3-dock.png') });
  await d.click('#sg-cont');
  assert.ok(!(await d.$('#sg-sheet')) && await d.$('#sg-booth'), 'dock: ✕ Close hints takes the column away');
  await d.setViewportSize({ width: 1280, height: 800 });
  await d.click('#sg-whints');
  assert.ok(await d.evaluate(() => SG._ui().sheet === true && !document.querySelector('#sg-booth')), 'under 1400 px the sheet still takes the page (and pauses, as before)');
  await t6.done();

  // ---- V101.531 🔊 the voiced booth with the sound ON (1x) ------------------------------------------------------------------------
  const t3 = await H.open({ local: { sgSound: 'on', sgMusic: 'off', sgAnimSeen: '1', sgTourSeen: '1', sgSeats: '5', sgLevel: '2', sgRounds: '12', sgWatchSpeed: '1' }, script: SPY });
  const v = t3.page;
  await v.evaluate(() => signalOpen());
  await v.waitForSelector('#sg-start');
  await v.click('#sg-start');
  await v.waitForTimeout(1500);
  assert.deepEqual(await v.evaluate(() => SG._voice().log), [], 'V1: watch mode only — a play game starts no booth clip');
  await v.evaluate(() => SG.K.lobby());
  await v.click('#sg-watch');
  await v.waitForFunction(() => SG._voice().log.length >= 1, null, { timeout: 10000 });
  let vs = await v.evaluate(() => SG._voice());
  assert.ok(vs.log[0] === 'start.pbp' && /^M\/[0-9a-f]{8}\.mp3$/.test(vs.src) && vs.cur.length >= 4, 'V3 / V8: the 👀 tap starts Max reading the opening line (' + vs.cur.join(' | ') + ')');
  // V101.588 the page runs from file:// (the harness): every piece path the page plays resolves to a real file next to index.html
  // the harness <audio> never ends by itself: end the pieces one by one until Mai's line starts
  await v.evaluate(() => { const a = window.__auds.find((x) => x.src.indexOf('signal-booth-voice/') === 0); for (let i = 0; i < 60 && SG._voice().log.length < 2; i++) if (a && a.onended) a.onended(); });
  const played = await v.evaluate(() => window.__played.filter((x) => x.indexOf('signal-booth-voice/') === 0));
  assert.ok(played.length >= 3, 'V3: the page plays the line piece by piece (' + played.length + ' pieces so far)');
  for (const f of played) assert.ok(fs.existsSync(path.resolve('public', f)) && fs.statSync(path.resolve('public', f)).size > 600, 'V3: the piece is there — public/' + f);
  assert.ok((await v.evaluate(() => SG._voice().log)).length >= 2, 'V4: Max ends, then Mai reads her opening line');
  await v.click('#sg-wpause');
  await v.waitForTimeout(600);
  vs = await v.evaluate(() => SG._voice());
  const nPaused = vs.log.length;
  assert.ok(!vs.on || vs.paused, 'V6: ⏸ Pause holds the clip');
  await v.waitForTimeout(1500);
  assert.equal((await v.evaluate(() => SG._voice())).log.length, nPaused, 'V6: no new clip starts while paused');
  await v.click('#sg-wpause');
  await v.evaluate(() => SG.K.lobby());
  vs = await v.evaluate(() => SG._voice());
  assert.ok(!vs.on && vs.q.length === 0 && vs.paused, 'V6: ⬅ Lobby stops the voice and clears the queue');
  await v.evaluate(() => SG.K.close());
  await t3.done();

  // ---- a short clip for the owner (phone, 4x) -------------------------------------------------------------------------------------
  if (shotsDir) await clip(shotsDir);
  console.log('signal-watch-qa: OK — 👀 Watch bots + 🎲 Mixed in the lobby (W1, W2); 10 bots at 4x run by themselves (W4); ⏸ freezes clock/bots/prices/booth (W5); 1x/2x/4x kept, live while paused (W6); every portfolio (W7); no trade/peek controls (W8); 🎙️ Max + 📊 Mai EN/TH/KO (C1); booth never covers the board on 390 phone + 1280 PC (C7); end page; no GameLog, awardAct, db, sgStats (N1, N2); 🔊 voiced booth: watch only, Max reads the opening on the tap, every piece played is on disk, ⏸ holds, ⬅ Lobby stops, 🔇 silent (V1, V3, V6, V7, V8); V101.535 one control row + round strip + bot chips (U1–U3, M1, M3); V101.543 rank bar + compact phone cards, 7 stocks + 4 bots on one screen (L1–L3)');
})().catch((e) => { console.error(e); process.exit(1); });

async function noOverlapEnd(q) {
  assert.ok(await q.$('#sg-wagain') && await q.$('#sg-booth'), 'the PC end page has the booth summary and 👀 Watch again');
}

/** a ~25 s phone clip (recordVideo) of a 4x Mixed watch match → <dir>/signal-watch-phone.webm */
async function clip(dir) {
  const t = await H.open({ video: { dir, size: { width: 390, height: 844 } }, local: { sgSound: 'off', sgMusic: 'off', sgAnimSeen: '1', sgTourSeen: '1', sgSeats: '6', sgLevel: '2', sgRounds: '12', sgWatchMix: '1', sgWatchSpeed: '4' } });
  const p = t.page;
  await p.evaluate(() => { signalOpen(); SG.watch(); });
  await p.waitForSelector('#sg-booth');
  await p.evaluate(() => SG._speed(8));
  await p.waitForTimeout(25000);
  const v = p.video();
  await p.close();
  const out = path.join(dir, 'signal-watch-phone.webm');
  if (fs.existsSync(out)) fs.unlinkSync(out);
  fs.renameSync(await v.path(), out);
  await t.done();
}
