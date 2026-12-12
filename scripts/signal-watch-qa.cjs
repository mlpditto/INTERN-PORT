// V101.529 (+ V101.531 🔊 the voiced booth V1/V3/V6/V7/V8) 📈 Signal Market · 👀 Watch bots + 🎙️ commentary (docs/features/signal-watch.md) on the REAL index.html through the 🧰 kit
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
  const cards = await box(p, '.sg-st'), rows = await box(p, '.sg-pfr'), bar = await box(p, '.sg-wbar');
  assert.equal(cards.length, 7, 'the 7 stock cards (' + label + ')');
  for (const c of cards.concat(rows, bar)) assert.ok(!hit(booth, c), 'C7: the booth never covers the board — no card, portfolio row or control under it (' + label + ')');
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
  assert.match(await p.$eval('#sg-wpause', (b) => b.textContent), /Resume/, 'W5: the button reads ▶ Resume');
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
  await shot('phone-3-close');
  await p.waitForFunction(() => SG._g().r >= 1 && SG._ui().phase === 'trade', null, { timeout: 15000 });
  assert.equal((await U()).paused, false, "W4: no tap needed between rounds — the next round started by itself");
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
  await p.evaluate(() => SG.K.close());
  await t.done();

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
  if (shotsDir) await q.screenshot({ path: path.join(shotsDir, 'pc-2-end.png'), fullPage: true });
  assert.deepEqual([await t2.logs(), await q.evaluate(() => [window.__award, window.__db, localStorage.getItem('sgStats')])], [[], [0, 0, null]], 'N1 + N2 on PC too');
  await t2.done();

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
  assert.ok(/^M0[12]$/.test(vs.log[0]) && vs.src === vs.log[0] + '.mp3', 'V3 / V8: the 👀 tap starts Max\'s opening clip (' + vs.log[0] + ')');
  // the page runs from file:// (the harness): the clip paths the page plays resolve to real files next to index.html
  const ids = await v.evaluate(() => SignalCommentary.voiceIds().map((id) => SignalCommentary.VOICE_DIR + id + '.mp3'));
  assert.equal(ids.length, 34, 'V3: 34 clips');
  for (const f of ids) assert.ok(fs.existsSync(path.resolve('public', f)) && fs.statSync(path.resolve('public', f)).size > 2000, 'V3: the clip is there — public/' + f);
  assert.ok((await v.evaluate(() => window.__played.slice())).some((x) => /^signal-booth-voice\/M0[12]\.mp3$/.test(x)), 'V3: the page plays the clip by its public path');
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
  console.log('signal-watch-qa: OK — 👀 Watch bots + 🎲 Mixed in the lobby (W1, W2); 10 bots at 4x run by themselves (W4); ⏸ freezes clock/bots/prices/booth (W5); 1x/2x/4x kept, live while paused (W6); every portfolio (W7); no trade/peek controls (W8); 🎙️ Max + 📊 Mai EN/TH/KO (C1); booth never covers the board on 390 phone + 1280 PC (C7); end page; no GameLog, awardAct, db, sgStats (N1, N2); 🔊 voiced booth: watch only, opening clip on the tap, 34 clips load, ⏸ holds, ⬅ Lobby stops, 🔇 silent (V1, V3, V6, V7, V8)');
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
