// V101.470 📈 Signal Market · hidden-rule stock market vs bots (docs/features/signal-market.md) on the REAL index.html through the
// 🧰 kit harness, phone 390 × 844 + 320 / 360 px. Proves: the 15th tile (phone row after 🎪, PC 🎮 Games tile and 🎮 menu, all
// signalOpen()), English first, Thai + Korean + 👥 🤖 1–10 on hover (owner 2026-12-05: up to 10 players), 🔒 LV.4 (rule 43); the first open = the ONE-page tour, 7 lines,
// English first + Thai under (rule 44; the 🎬 step tutorial is the next PR; voice signal-voice/t1…t7 are recorded later — referenced,
// silent fallback); header 🔊 ❓ ✕; music hooks at assets/sounds/signal-bgm.mp3 (the file lands later — the fake Audio plays the
// path); the lobby: 👥 4–10, 🥄 1–3 and ROUNDS 12 · 16 · 20 · 24 kept (sgSeats, sgLevel, sgRounds — rules 1, 43), the rule-49
// iPad/PC tip at 7+ seats, the 🏆 line, the clock note; a seeded night: the trading board (7 sector cards ⚡ 💻 💊 🛒 🍜 ✈️ 🎬 with
// ticker / price / mini graph / − + / last-round 🛒 💸 / totals, the 7th card full-width — rules 3,
// 4, 35), buys and sells move my cash and shares, no shorting; ⏸ Pause freezes the clock AND the bots and disables trading, ❓
// pauses too, ▶ resumes (rule 46); 🔍 Peek = my hint one reveal early, the use public ("🔍 used"), the content private, ×2
// (rule 11); the round close shows all 7 moves at once (rule 5); the hint sheet at 25 / 50 / 75 % with ▢▢▢ keeping the word count
// (rule 10); no drawn rule's name in the DOM before the end; the end: podium, the 7 rules revealed on graphs with fired rounds
// (rule 12), 🏆 All time Top 5, ⬅ Games · ↻ Play again; a 🤝 shared win counts as a win; one game_plays row (signal,
// <n>p-l<lv>-r<rounds>, score = my wealth, res p<place> c<cracked> — rule 38); "won X of Y"; a seeded 10-player night (10 wealth
// rows, the strip wraps to 2 rows, podium + mode 10p); 320 / 360 px at 6 AND 10 seats.
// Every assert's message quotes the doc's rule it checks. SIGNAL_SHOTS=<dir> also saves the screens for the owner.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.SIGNAL_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const SignalRules = require(path.resolve(H.ROOT, 'public/signal-rules.js'));
const read = (f) => fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');

const html = read('public/index.html');
for (const [f, v] of [['signal-rules.js', 'V101.470'], ['signal.js', 'V101.471'], ['signal-anim.js', 'V101.471']]) assert.ok(html.includes('<script src="' + f + '?v=' + v + '" defer></script>'), f + ' is loaded with ?v=' + v);   // V101.471 the step tutorial
assert.ok(html.indexOf('"game-kit.js') < html.indexOf('"signal.js'), 'the kit before the game');
assert.ok(/'party', 'signal'\]/.test(read('firestore.rules')), "rule 38: game_plays: game signal (add to firestore.rules — deploy rules)");
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) {
  const T = require(path.resolve(H.ROOT, f)); assert.ok(T.GAMES.includes('signal'), f + ': a 🏆 board for signal');
  const ps = [{ userId: 'a', game: 'signal', mode: '4p-l3-r12', win: 'w', endedAt: 1 }, { userId: 'a', game: 'signal', mode: '4p-l2-r16', win: 'w', endedAt: 2 }, { userId: 'b', game: 'signal', mode: '5p-l3-r24', win: 'l', endedAt: 3 }];
  assert.deepEqual(T.board(ps, 'signal').map((r) => [r.userId, r.v]), [['a', 1]], 'rule 37: 🏆 Top 5 counts nights won against 🧠 Hard bots (<n>p-l3-r<rounds>)');
}
assert.match(read('public/game-admin.js'), /\['signal', '📈', 'Signal Market'/, 'rule 43: Admin 🎮: a 📈 chip');
assert.match(read('public/game-admin.js'), /signal: 'night'/, 'rule 43: unit "night"');
assert.match(read('public/signal.js'), /signal-voice\/t/, 'rule 44: voice signal-voice/t1…t7 referenced (files recorded later)');
assert.match(read('public/signal.js'), /assets\/sounds\/signal-bgm\.mp3/, 'rule 43: 🎵 wired to assets/sounds/signal-bgm.mp3 (the owner picks the track later)');

(async () => {
  const t = await H.open({ local: { sgSound: 'on', sgAnimSeen: '1' } });   // V101.471: the step tutorial has its own test (signal-anim-qa); here the tour flow
  const p = t.page, G = () => p.evaluate(() => JSON.parse(JSON.stringify(SG._g()))), U = () => p.evaluate(() => JSON.parse(JSON.stringify(SG._ui())));
  const phase = (ph) => p.waitForFunction((x) => SG._ui() && SG._ui().phase === x, ph, { timeout: 20000 });
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

  // the doorway: the 15th tile (after 🎪), hover, the PC tile and menu, 🔒 LV.4 (rule 43)
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  const last = tiles[14];
  assert.equal(tiles.length, 15); assert.equal(last.id, 'sch-signal-btn', 'rule 43: Games grid ▸ 📈 Signal Market (15th tile, after 🎪)'); assert.equal(last.t, '📈Signal'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^Signal Market · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 🤖 1–10', 'rule 43: hover: Thai, Korean, 👥 🤖 1–10 (owner 2026-12-05)');
  assert.deepEqual(await p.$eval('#u-signal-chip', (b) => [b.textContent, b.getAttribute('onclick')]), ['📈Signal Markethidden-rule market', 'signalOpen()']);
  assert.deepEqual(await p.$eval('#gs-signal', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['📈SignalMarkethidden-rulemarket', 'signalOpen()']);
  assert.equal(await p.evaluate(() => GameLock.need('signal')), 4, 'rule 43: 🔒 opens at LV.4 (owner 2026-12-05)');
  assert.equal(await p.evaluate(() => GameLock.opens(4)), '🌙 Midnight Market · 📈 Signal Market', 'rule 43: ORDER gets signal after mm (LV.4)');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 24; updateGrandLineDashboard(); return lvNow; }), 3);
  assert.equal(await p.$eval('#sch-signal-btn', (e) => e.classList.contains('gl-lock') && e.querySelector('.gl-b').textContent), '🔒 LV.4', 'Below LV.4: 🔒 LV.4 and the lock sheet');
  await p.evaluate(() => { const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });
  await p.click('#sch-signal-btn');
  assert.equal(await p.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent].join()), 'flex,🔒 Signal Market', 'the lock sheet, not the game');
  await p.click('#gl-close');

  // rule 44: the first open = the one-page tour, 7 lines, silent until 🔈 Listen (the 🎬 tutorial is the next PR)
  await p.evaluate(() => signalOpen());
  assert.equal(await p.textContent('#sg-tour h3'), '📈 Signal Market');
  await H.tour(t, { key: 'sg', lines: 7, voice: 'signal-voice/t' });
  assert.deepEqual(await p.$$eval('#sg-tour .sg-rule b', (b) => b.map((x) => x.textContent)), [
    'A market of 7 stocks · 12–24 rounds · 25 s each',
    'Start with 500 🪙 · buy and sell any time during the round',
    'Prices move only at the round close · each stock follows its own hidden rule',
    'Hints at 25 · 50 · 75% of the night fill the rule in word by word',
    '🔍 Peek twice a night · see one stock’s next hint early',
    '⏸ Pause any time · the clock, the bots and the prices wait (no trading while paused)',
    'Richest at the end wins · cash + shares × the closing price'], 'rule 44: ❓ 📄 Rules: one page, 7 lines (the doc\'s table)');
  assert.equal(await p.$eval('#sg-tour .sg-rule:nth-child(6) small', (e) => e.textContent), 'กดพักได้ไม่จำกัด นาฬิกา บอท และราคาจะหยุดรอ แต่ซื้อขายไม่ได้ระหว่างพักค่ะ', 'rule 44: the Thai voice line under each (t6 ⏸)');
  await p.click('#sg-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('sgTourSeen')), '1', 'rule 44: localStorage sgTourSeen');

  // the header and the music (rule 43)
  await H.shell(t, { key: 'sg', name: 'Signal Market' });
  assert.equal(await p.evaluate(() => localStorage.getItem('sgSound')), 'on', 'rule 44: localStorage sgSound (🔇 kept)');
  await H.music(t, { key: 'sg', src: 'assets/sounds/signal-bgm.mp3' });

  // the lobby: 👥 4–6, 🥄 1–3, ROUNDS 12 · 16 · 20 · 24 — all kept (rules 1–2, 44)
  assert.deepEqual(await p.$$eval('#sgModal .sg-pick button', (b) => b.map((x) => x.id)), ['sg-n4', 'sg-n5', 'sg-n6', 'sg-n7', 'sg-n8', 'sg-n9', 'sg-n10', 'sg-lv1', 'sg-lv2', 'sg-lv3', 'sg-r12', 'sg-r16', 'sg-r20', 'sg-r24'], 'rules 1 + 2: 👥 4…10 seats (owner 2026-12-05; bots fill to ≥ 4), 🥄 chips, rounds 12 · 16 · 20 · 24');
  await p.click('#sg-n5'); await p.click('#sg-lv3'); await p.click('#sg-r16');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('sgSeats'), localStorage.getItem('sgLevel'), localStorage.getItem('sgRounds')]), ['5', '3', '16'], 'rules 1 + 44: localStorage sgSeats, sgLevel, sgRounds (all kept)');
  assert.equal(await p.$eval('#sg-r16', (e) => e.classList.contains('on')), true);
  // rule 49 (owner 2026-12-05): at 7+ seats a one-line iPad / PC tip; hidden at ≤ 6
  assert.ok(!(await p.$('#sg-bigtip')), 'rule 49: no tip at ≤ 6 seats');
  await p.click('#sg-n7');
  assert.equal(await p.textContent('#sg-bigtip'), '👥 7+ players · best on an iPad or a PC browser', 'rule 49: the tip at 7+ seats');
  const bt = await p.$eval('#sg-bigtip', (e) => e.title);
  assert.ok(H.TH.test(bt) && H.KO.test(bt) && /iPad/.test(bt), 'rule 49: Thai + Korean on hover');
  assert.ok(await p.$('#sgModal [data-gtop="signal"]'), 'rule 37: the 🏆 line');
  const rule = await p.$eval('#sg-rule1', (e) => [e.innerText, e.title]);
  assert.match(rule[0], /^7 stocks · each follows a hidden rule · prices move at the round close\nhints at 25 · 50 · 75% · richest at the end wins$/, 'Lobby: 2 rule lines'); assert.ok(H.TH.test(rule[1]) && H.KO.test(rule[1]));
  assert.equal(await p.textContent('#sg-clock'), '⏱ 25 s a round · prices move at the close · ⏸ pause any time', 'rules 1 + 46: the clock note');
  await p.click('#sg-n4'); await p.click('#sg-lv2'); await p.click('#sg-r12');
  assert.ok(!(await p.$('#sg-bigtip')), 'rule 49: hidden again below 7 seats');
  await shot('signal-lobby');

  // a seeded night (4 seats, 🥄🥄, 12 rounds)
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => GameTop._set({ signal: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }), P5);
  await p.evaluate(() => { SG._ms({ close: 150 }); SG.K.start(4242); });
  let g = await G();
  assert.deepEqual([g.n, g.R, g.r, g.cash, g.hist[0]], [4, 12, 0, [500, 500, 500, 500], new Array(7).fill(100)], 'rules 1–3: 4 seats · 12 rounds · 500 🪙 · 7 stocks at 100');
  assert.equal(new Set(g.deal).size, 7, 'rule 6: 7 different rules of the 22 (owner 2026-12-05, was 4)');
  assert.equal(await p.textContent('#sg-title'), 'Round 1 of 12');
  assert.deepEqual(await p.$$eval('#sg-grid .sg-st .tp', (b) => b.map((x) => x.textContent.replace(/\s+/g, ''))), ['⚡Energy·VOLT', '💻Tech·NOVA', '💊Health·MEDI', '🛒Retail·MART', '🍜Food·BITE', '✈️Travel·TRIP', '🎬Media·SHOW'], 'rule 3 (owner 2026-12-05 "ควรมีถึง 7"): the 7 sector cards, emoji + name + a small ticker');
  assert.deepEqual(await p.$$eval('#sg-grid .sg-st .pp', (b) => b.map((x) => x.textContent.replace(/\s+/g, ''))), new Array(7).fill('100🪙·'), 'rule 3: each at 100 🪙 (the price line under the title)');
  assert.equal(await p.$eval('#sg-st6', (e) => { const r = e.getBoundingClientRect(), r0 = e.parentElement.getBoundingClientRect(); return r.width > r0.width * 0.9; }), true, 'rule 3: the 7th card sits full-width under the 2-column grid');
  const stkTip = await p.$eval('#sg-st0 .tp', (e) => e.title);
  assert.ok(/^Energy · VOLT\n/.test(stkTip) && stkTip.includes('พลังงาน'), 'rule 3: the Thai sector word on hover (พลังงาน)');
  assert.deepEqual(await p.$$eval('#sg-strip .nm', (n) => n.map((x) => x.textContent)), ['You', 'Fox', 'Owl', 'Cat'], 'rule 35: the board strip (faces + wealth)');
  assert.match(await p.textContent('#sg-bd0'), /^last 🛒— 💸—/, 'rule 8: round 1 has no "last round" on the board');

  // rule 4: − / + trade at the shown price; cash ≥ 0; no shorting
  assert.ok(await p.$eval('#sg-sell0', (b) => b.disabled), 'rule 4: no shorting — − is off with 0 shares');
  await p.click('#sg-buy0'); await p.click('#sg-buy0');
  assert.equal(await p.textContent('#sg-mine0'), '2', 'rule 4: + buys 1 share at the shown price');
  assert.match(await p.textContent('#sg-cash'), /^🪙 300/, 'rule 4: 2 × 100 left 300 🪙');
  await p.click('#sg-sell0');
  assert.equal(await p.textContent('#sg-mine0'), '1'); assert.match(await p.textContent('#sg-cash'), /^🪙 400/, 'rule 4: − sells 1 back');
  await shot('signal-trade');

  // rule 46: ⏸ freezes the clock AND the bots, disables trading; ▶ resumes; ❓ pauses too
  await p.evaluate(() => SG._speed(20, 150));
  await p.click('#sg-pause');
  let u = await U(); assert.equal(u.paused, true, 'rule 46: ⏸ paused');
  const frozenLeft = u.left, curBefore = JSON.stringify((await G()).cur);
  assert.ok(await p.isVisible('#sg-paused'), 'rule 46: the pause screen');
  await p.waitForTimeout(600);
  u = await U(); g = await G();
  assert.equal(u.left, frozenLeft, 'rule 46: the round clock stands still while paused');
  assert.equal(JSON.stringify(g.cur), curBefore, 'rule 46: the bots stand still while paused (no new trades)');
  assert.equal(await p.evaluate(() => { SG.buy(0); return SG._g().hold[0][0]; }), 1, 'rule 46: trading is disabled while paused');
  await shot('signal-pause');
  await p.click('#sg-pause');
  assert.equal((await U()).paused, false, 'rule 46: ▶ resumes instantly');
  await p.waitForFunction((fl) => SG._ui().left < fl, frozenLeft, { timeout: 5000 });
  assert.ok((await U()).left < frozenLeft, 'the clock runs again after ▶');
  await p.click('#sg-help'); assert.ok(await p.isVisible('#sga-start'), 'V101.471: ❓ replays the step tutorial');
  const l0 = (await U()).left; await p.waitForTimeout(500);
  assert.equal((await U()).left, l0, 'rule 46: the tutorial over a night also pauses the clock');
  await p.click('#sga-rules'); assert.ok(await p.isVisible('#sg-tour'), 'its 📄 Rules = the one-page ❓ tour');
  await p.click('#sg-tour [aria-label="Close the tour"]');
  await p.evaluate(() => { SG._speed(20, 600000); SGAnim.stop(); });   // a slow tick: the round must not close under the next asserts
  assert.ok(await p.isVisible('#sg-grid') && !(await p.$('#sga')), '▸ back to the live night');

  // rule 11: 🔍 Peek — my next hint piece early; the use is public, the content private; ×2 a night
  await p.click('#sg-peek2');
  assert.ok(await p.isVisible('#sg-sheet'), 'rule 11: 🔍 opens my hint sheet');
  const hint2 = await p.textContent('#sg-hint2');
  assert.match(hint2, /piece 1\/4/, 'rule 11: the peeked stock reads one reveal early (piece 1/4 before the first reveal)');
  assert.ok((await p.textContent('#sg-hint0')).includes('sealed'), 'the others are still sealed');
  g = await G();
  assert.deepEqual([g.peeksLeft[0], g.peekAt[0][2]], [1, 1], 'rule 11: one of my 2 peeks is used');
  const sent2 = await p.evaluate(() => SignalRules.sentence(SG._g(), 2));
  const line2 = await p.$eval('#sg-hint2 small', (e) => e.textContent);
  assert.equal(line2.split(' ').length, sent2.split(' ').length, 'rule 10: ▢▢▢ keeps the word count visible');
  assert.ok(line2.includes('▢▢▢') && line2.split(' ').some((w, i) => w !== '▢▢▢' && w === sent2.split(' ')[i]), 'rule 11: a real piece of the sentence shows, the rest ▢▢▢');
  await p.click('#sg-cont');
  assert.equal(await p.textContent('#sg-pk0'), '🔍1 used', 'rule 11: a used peek is public (the 🔍 badge on my seat)');
  // the pairing never leaks: no drawn rule's name in the DOM before the end (rule 12)
  const names = await p.evaluate(() => SG._g().deal.map((i) => SignalRules.POOL[i].name));
  assert.ok(await p.evaluate((ns) => ns.every((n) => !document.getElementById('sgModal').innerText.includes(n)), names), 'rule 12: no drawn rule\'s name is in the popup before the end');

  // the night runs: closes move all 4 prices at once; the hint sheet comes after rounds 3 · 6 · 9 (25/50/75 % — rule 10)
  const reveals = [];
  await p.evaluate(() => SG._speed(2, 30));
  for (let round = 1; round <= 12; round++) {
    await p.waitForFunction(() => ['trade', 'hint', 'end'].includes(SG._ui().phase), null, { timeout: 20000 });
    u = await U();
    if (u.phase === 'end') break;
    if (u.phase === 'hint') {
      reveals.push((await G()).r);
      const lv = await p.evaluate(() => SignalRules.revealLevel(SG._g()));
      const texts = await p.$$eval('#sg-sheet .sg-hint small', (e) => e.map((x) => x.textContent));
      const full = await p.evaluate(() => [0, 1, 2, 3, 4, 5, 6].map((j) => SignalRules.sentence(SG._g(), j)));
      assert.equal(texts.length, 7, 'rule 10: the hint sheet lists all 7 stocks');
      texts.forEach((txt, j) => {
        assert.equal(txt.split(' ').length, full[j].split(' ').length, 'rule 10: ▢▢▢ keeps the word count (reveal ' + lv + ')');
        const shown = txt.split(' ').filter((w) => w !== '▢▢▢').length;
        assert.ok(shown >= lv && shown < full[j].split(' ').length, 'rule 10: more filled each reveal, never all before the end');
      });
      if (reveals.length === 1) await shot('signal-hint');
      await p.click('#sg-cont');
      await p.waitForFunction(() => SG._ui().phase === 'trade');
    }
    const before = (await G()).r;
    await p.evaluate(() => SG._close());
    assert.equal((await U()).phase, 'close', 'rule 5: the round close screen');
    const out = await p.evaluate(() => SG._ui().out);
    assert.equal(out.to.length, 7, 'rule 5: all seven prices move at once, only at the close');
    assert.ok(out.to.every((x) => x >= 10), 'rules 3 + 9: the floor is 10 🪙');
    await p.waitForFunction((b) => SG._ui().phase !== 'close', before, { timeout: 5000 });
  }
  assert.deepEqual(reveals, [3, 6, 9], 'rule 10: the hint sheet at the close of rounds 3 · 6 · 9 of 12 (25 · 50 · 75 %)');
  await p.waitForFunction(() => SG._ui().phase === 'end');
  g = await G();
  assert.equal(g.r, 12, 'rule 1: 12 rounds'); assert.ok(g.over, 'the night ends after the last close');

  // the end (rules 12, 36–38): podium, the 7 rules revealed on graphs with fired rounds, Top 5, game_plays
  assert.ok(await p.isVisible('#sg-pod'), 'rule 37: the podium with faces and totals');
  const wealth = await p.evaluate(() => SignalRules.wealth(SG._g()));
  const places = SignalRules.places(wealth);
  assert.match(await p.textContent('#sg-mine'), new RegExp('^You: ' + places[0] + '(st|nd|rd|th) place · ' + wealth[0] + ' 🪙$'), 'rule 36: wealth = cash + shares × closing price; my place');
  const revs = await p.$$eval('#sgModal .sg-rul', (e) => e.map((x) => ({ head: x.querySelector('b').textContent, text: x.querySelector('small').textContent, dots: x.querySelectorAll('circle').length })));
  assert.equal(revs.length, 7, 'rule 12: the end reveals the 7 drawn rules in full (owner 2026-12-05, was 4)');
  const full = await p.evaluate(() => [0, 1, 2, 3, 4, 5, 6].map((j) => SignalRules.sentence(SG._g(), j)));
  revs.forEach((r2, j) => {
    assert.equal(r2.text, full[j], 'rule 12: the exact rule sentence on stock ' + j);
    assert.ok(r2.head.includes(names[j]), 'rule 12: the rule\'s name shows at the end');
    assert.equal(r2.dots, g.fired[j].length, 'rule 12: the rounds where the rule fired are marked on the graph');
  });
  const undrawn = await p.evaluate(() => SignalRules.POOL.filter((x, i) => !SG._g().deal.includes(i)).map((x) => x.name));
  assert.equal(undrawn.length, 15, 'rule 12: 15 rules stay undrawn (22 − 7)');
  assert.ok(await p.evaluate((ns) => ns.every((n) => !document.getElementById('sgModal').innerText.includes(n)), undrawn), 'rule 12: the 15 undrawn rules stay secret');
  await H.endRow(t, { key: 'sg' });
  assert.equal(await p.$$eval('#sgModal [data-gtop-end="signal"] .gtop-r', (r) => r.length), 5, 'rule 37: 🏆 All time Top 5');
  await shot('signal-end');
  await H.fit(t, { key: 'sg', cut: '.sg-rul b, .sg-pod .nm' });   // the end reveal wraps (the kit's .sg-rev nowrap must not catch it)
  const play = await t.lastPlay(), me = g.over.win.includes(0);
  assert.deepEqual([play.g, play.mode, play.n, play.win, play.score], ['signal', '4p-l2-r12', 12, me ? 'w' : 'l', String(wealth[0])], 'rule 38: game_plays: game signal, mode <n>p-l<lv>-r<rounds>, score = my final wealth');
  assert.ok(/^p[1-4]$/.test(play.res[0]) && /^c[0-7]$/.test(play.res[1]), 'rule 38: res = final rank + rules cracked count (0–7)');
  assert.equal(play.res[0], 'p' + places[0]);
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('sgStats'))['4p-l2'].n === 1), 'rule 44: localStorage sgStats');

  // rule 36: equal wealth = 🤝 a shared win (a night with no trades ends all square) and game_plays counts it as a win
  await p.evaluate(() => { SG.K.start(777); SG.K.stop(); const ui = SG._ui(); ui.plan = []; const g2 = SG._g(); while (!g2.over) SignalRules.close(g2); ui.phase = 'end'; SG.K.render(); });
  assert.match(await p.textContent('#sg-final'), /^🤝 You · Fox · Owl · Cat share the win/, 'rule 36: equal wealth shares the place (🤝 shared win)');
  const sp = await t.lastPlay(); assert.equal(sp.win, 'w', 'rule 38: a 🤝 shared win counts as w');

  // 320 / 360 px, 6 seats: the strip on one line, nothing sideways (trade screen)
  await p.evaluate(() => { SG.K.set('n', 6); SG._ms({ close: 60000 }); SG.K.start(5); SG._speed(60000, 60000); });
  for (const sz of [[320, 568], [360, 640]]) {
    await p.setViewportSize({ width: sz[0], height: sz[1] });
    const one = await p.$eval('#sg-strip', (s) => { const tops = [...s.children].map((c) => c.getBoundingClientRect().top); return Math.max(...tops) - Math.min(...tops) < 2 && s.children.length === 6; });
    assert.ok(one, '320 px with 6 seats: the strip fits one line — ' + sz[0]);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await H.fit(t, { key: 'sg', cut: '.sg-sc .nm, .sg-acts button, .sg-top h3' });

  // owner 2026-12-05: up to 10 players — a seeded 10-player night: 10 wealth rows, the strip wraps to 2 rows, podium + mode 10p
  await p.evaluate(() => { SG.K.set('n', 10); SG._ms({ close: 60000 }); SG.K.start(909); SG._speed(60000, 60000); });
  g = await G();
  assert.equal(g.n, 10, 'rule 2: a full table of 10 (you + 9 bots)');
  assert.deepEqual(await p.$$eval('#sg-strip .nm', (n) => n.map((x) => x.textContent)), ['You', 'Fox', 'Owl', 'Cat', 'Bear', 'Duck', 'Hen', 'Frog', 'Mole', 'Swan'], 'rule 35: 10 wealth rows on the public board');
  assert.equal(await p.$eval('#sg-strip', (s) => new Set([...s.children].map((c) => Math.round(c.getBoundingClientRect().top))).size), 2, 'rule 2: past 6 seats the strip wraps to 2 rows (the wolf.js seat-grid pattern)');
  await shot('signal-board10');
  for (const sz of [[320, 568], [360, 640]]) {
    await p.setViewportSize({ width: sz[0], height: sz[1] });
    await H.fit(t, { key: 'sg', cut: '.sg-sc .nm, .sg-acts button, .sg-top h3' });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => { SG.K.stop(); const ui = SG._ui(); ui.plan = []; const g2 = SG._g(); while (!g2.over) { SignalRules.botRound(g2); SignalRules.close(g2); } ui.phase = 'end'; SG.K.render(); });
  assert.ok(await p.isVisible('#sg-pod'), 'rule 37: the podium holds a 10-seat night');
  const play10 = await t.lastPlay();
  assert.equal(play10.mode, '10p-l2-r12', 'rule 38: game_plays mode <n>p with n = 10');
  assert.ok(/^p(10|[1-9])$/.test(play10.res[0]), 'rule 38: res p<place> runs 1…10');

  await p.click('#sg-close');
  assert.equal(await p.isVisible('#sgModal'), false); assert.equal((await t.music('sg')).on, false, '✕ stops the music');
  await t.done('signal-qa: OK — 15th tile (EN + TH + KR + 👥 🤖 1–10), 🔒 LV.4 after 🌙; one-page tour 7 lines (7 stocks · 12–24 rounds) silent until 🔈 Listen; 🔊 ❓ ✕; music hook signal-bgm; 👥 4–10 · 🥄 1–3 · rounds 12/16/20/24 kept; rule-49 iPad/PC tip at 7+ seats only; board = 7 sector cards ⚡💻💊🛒🍜✈️🎬 with tickers at 100 🪙 (Thai hover, the 7th full-width), −/+ trades, no shorting; ⏸ freezes clock + bots + prices and blocks trading, ❓ pauses too; 🔍 ×2 public-use private-content with ▢▢▢ word counts; closes move all 7 at once with floor 10; hint sheet (7 stocks) after 3/6/9; end podium + 7 rules on graphs with fired rounds + Top 5, 15 sealed; game_plays signal 4p-l2-r12 p/c res; 🤝 shared win = w; 10-player night (strip 2 rows, podium, 10p-l2-r12); 6 and 10 seats fit 320/360');
})().catch((e) => { console.error(e); process.exit(1); });
