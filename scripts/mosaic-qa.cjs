// V101.477 ◈ Mosaic Auction · a sealed-bid tile auction on a 3×3 board vs bots (docs/features/mosaic-auction.md) on the REAL
// index.html through the 🧰 kit harness, phone 390 × 844 + 320 / 360 px. Proves: the 16th tile (phone row after 📈, PC 🎮 Games
// tile and 🎮 menu, all mosaicOpen()), English first, Thai + Korean + 👥 🤖 6–8 on hover, 🔒 LV.5 (owner 2026-12-06); the first open =
// the one-page tour with the doc's 6 rules-page lines (EN + TH), silent until 🔈 Listen; the header 🎵 🔊 ❓ ✕ (rule 24); the lobby
// (seats 6 · 7 · 8, 🥄 levels, ▸ Play with bots, 📄 Rules with the rule-14 note); a full seeded game vs bots with the kit's speed
// hooks — choose (lock, the locked shapes public), bid (tap / take back / Clear / Seal bid · n, Bidding / Sealed), reveal (n chose +
// the winning price / Secret / No bids); the secret-keeping on screen, in the DOM and in aria (rules 11–14: the screen is the same
// when the hidden state changes under it, no win cue / text / colour during play, My board stays empty); timeouts (rule 9) and
// out of coins (rule 10); Placing tiles… → the result (my board, places, every Secret price, my bid history), 🏆, game_plays;
// 320 / 360 px fit, targets ≥ 44 px, 7–8 seats wrap to 2 rows (rule 26); English on screen + TH / KR titles (rule 25); never
// "night" / "คืน" (rule 27). Every assert's message quotes the doc's rule it checks. MOSAIC_SHOTS=<dir> saves the screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.MOSAIC_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const read = (f) => fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');
const MosaicRules = require(path.resolve(H.ROOT, 'public/mosaic-rules.js'));

// ---- the wiring (static) ---------------------------------------------------------------------------------------------------------
const html = read('public/index.html');
assert.ok(/<title>Internship Portfolio \(V101\.\d+\)<\/title>/.test(html), 'the title carries an intern V101.x version');
for (const f of ['mosaic-rules', 'mosaic']) assert.ok(new RegExp('<script src="' + f + '[.]js[?]v=V101[.][0-9]+" defer></script>').test(html), f + '.js is loaded with ?v=V101.x');
assert.ok(html.indexOf('"game-kit.js') < html.indexOf('"mosaic-rules.js') && html.indexOf('"signal-anim.js') < html.indexOf('"mosaic-rules.js') && html.indexOf('"mosaic-rules.js') < html.indexOf('"mosaic.js'), 'the kit → signal → mosaic-rules → mosaic');
assert.ok(/'signal', 'mosaic'(, 'tide')?(, 'fume')?(, 'karaoke')?(, 'snap')?\]/.test(read('firestore.rules')), 'game_plays: game mosaic (firestore.rules — deploy rules)');
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) {
  const T = require(path.resolve(H.ROOT, f)); assert.ok(T.GAMES.includes('mosaic'), f + ': a 🏆 board for mosaic');
  const ps = [{ userId: 'a', game: 'mosaic', mode: '6p-l3', win: 'w', endedAt: 1 }, { userId: 'a', game: 'mosaic', mode: '6p-l2', win: 'w', endedAt: 2 }, { userId: 'b', game: 'mosaic', mode: '8p-l3', win: 'l', endedAt: 3 }];
  assert.deepEqual(T.board(ps, 'mosaic').map((r) => [r.userId, r.v]), [['a', 1]], '🏆 Top 5 counts games won against 🥄🥄🥄 Hard bots (<n>p-l3)');
}
assert.equal(read('public/game-top-rank.js'), read('functions/game-top-rank.js'), 'the two GameTopRank copies stay identical');
assert.match(read('public/christmas.js'), /'sgModal', 'mosModal'(, 'tvModal')?(, 'fhModal')?(, 'karModal')?(, 'snapModal')?(, 'ichModal')?(, 'kidneyModal')?\]/, 'the season music / snow go quiet while ◈ is open');
const src = read('public/mosaic.js') + read('public/mosaic-rules.js');
assert.ok(!/\bnight|คืน/i.test(src), 'rule 27: the words are "game" and "round" — never "night" / "คืน" (code and UI)');
assert.ok(!/bingo|devil|genius|tv show/i.test(src), 'our own name and theme — no TV show in code or UI');
assert.match(read('public/mosaic.js'), /mosaic-voice\/t/, 'the tour voice mosaic-voice/t1…t6 referenced (recorded later)');

(async () => {
  const t = await H.open({ local: { mosSound: 'on', mosAnimSeen: '1' } });   // V101.494: the step tutorial has its own test (mosaic-tutorial-qa)
  const p = t.page, G = () => p.evaluate(() => JSON.parse(JSON.stringify(MOS._g()))), ph = () => p.evaluate(() => MOS._ui().phase);
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);
  const words = [];   // rule 27: every text + title seen in the popup
  const grab = async () => words.push(await p.$eval('#mosModal', (m) => m.innerText + ' ' + [...m.querySelectorAll('[title],[aria-label]')].map((e) => (e.title || '') + ' ' + (e.getAttribute('aria-label') || '')).join(' ')));

  // ---- the doorway: 16th tile, hover, menu + PC tile, 🔒 LV.5 --------------------------------------------------------------------
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 23); const last = tiles[15];   // V101.478 ⛵ is the 17th
  assert.equal(last.id, 'sch-mosaic-btn', 'Games grid ▸ ◈ Mosaic Auction (16th tile, after 📈)'); assert.equal(last.t, '◈Mosaic'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^Mosaic Auction · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 🤖 6–9', 'rule 25: hover = English · Thai, Korean, 👥 🤖 6–9');
  assert.deepEqual(await p.$eval('#u-mosaic-chip', (b) => [b.textContent, b.getAttribute('onclick')]), ['◈Mosaic Auctionsealed tile auction', 'mosaicOpen()'], '🎮 menu ▸ ◈ Mosaic Auction');
  assert.deepEqual(await p.$eval('#gs-mosaic', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['◈MosaicAuctionsealedtileauction', 'mosaicOpen()'], '🎮 Games ▸ ◈ Mosaic Auction');
  assert.equal(await p.evaluate(() => GameLock.need('mosaic')), 5, 'Below LV.5: 🔒 (owner 2026-12-06)');
  assert.equal(await p.evaluate(() => GameLock.opens(5)), '💰 Sealed Bid · ◈ Mosaic Auction', 'LV.5 opens 💰 · ◈');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 24; updateGrandLineDashboard(); return lvNow; }), 3);
  assert.equal(await p.$eval('#sch-mosaic-btn', (e) => e.classList.contains('gl-lock') && e.querySelector('.gl-b').textContent), '🔒 LV.5', 'Below LV.5: `🔒 LV.5`');
  await p.evaluate(() => { const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });
  await p.click('#sch-mosaic-btn');
  assert.equal(await p.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent].join()), 'flex,🔒 Mosaic Auction', '… and the lock sheet, not the game');
  await p.click('#gl-close');

  // ---- rules 24–25: the first open = the one-page rules (6 lines, EN then TH), silent until 🔈 Listen ------------------------------
  await p.evaluate(() => mosaicOpen());
  assert.equal(await p.textContent('#mos-tour h3'), '◈ Mosaic Auction');
  await H.tour(t, { key: 'mos', lines: 6, voice: 'mosaic-voice/t' });
  assert.deepEqual(await p.$$eval('#mos-tour .mos-rule b', (b) => b.map((x) => x.textContent)), [
    '7 rounds. Each round: pick a shape ● ▲ ■, then bid coins for it in secret.',
    'Every coin you bid is paid, win or lose. Bid at least 1 each round — a 0 puts you at the bottom.',
    'The top bid on a shape wins one tile for each player who picked it. Ties share, rounded down.',
    'Nobody is told who won. Only the price shows — and the dearest price of the round stays Secret.',
    'At the end your tiles are laid for the most lines (rows, columns, diagonals).',
    'Most lines → most cells → most coins left wins.'], 'rule 25: the 📄 rules page = the doc\'s 6 lines, English first');
  assert.ok(await p.$$eval('#mos-tour .mos-rule', (r) => r.every((x) => /[฀-๿]/.test(x.querySelector('small').textContent) && /[가-힯]/.test(x.title))), 'rule 25: Thai under each line, Korean in title');
  await grab();
  await shot('mosaic-tour');
  await p.click('#mos-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('mosTourSeen')), '1', 'the tour is seen once (mosTourSeen)');

  // ---- rule 24: the header 🎵 🔊 ❓ ✕ + the music ---------------------------------------------------------------------------------
  await H.shell(t, { key: 'mos', name: 'Mosaic Auction' });
  assert.ok(await p.isVisible('#mos-mus'), 'rule 24: 🎵 music in the header');
  await H.music(t, { key: 'mos', src: 'assets/sounds/mosaic-bgm.mp3' });
  await p.click('#mos-mus'); assert.equal((await t.music('mos')).on, false, 'rule 24: 🎵 off stops the music alone');
  assert.equal(await p.evaluate(() => localStorage.getItem('mosMusic')), 'off'); await p.click('#mos-mus');

  // ---- the lobby (rule 2 + user POV 2) -----------------------------------------------------------------------------------------------
  assert.deepEqual(await p.$$eval('#mosModal .mos-pick button', (b) => b.map((x) => x.id)), ['mos-n6', 'mos-n7', 'mos-n8', 'mos-n9', 'mos-lv1', 'mos-lv2', 'mos-lv3'], 'rule 2: seats 6 · 7 · 8 · 9 + 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard');
  assert.equal(await p.$eval('#mos-n6', (e) => e.classList.contains('on')), true, 'rule 2: 6 seats by default');
  assert.equal(await p.textContent('#mos-start'), '▸ Play with bots', 'Lobby: ▸ Play with bots');
  await p.click('#mos-n8'); await p.click('#mos-lv3');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('mosSeats'), localStorage.getItem('mosLevel')]), ['8', '3'], 'the lobby picks are kept (mosSeats, mosLevel)');
  await p.click('#mos-n6'); await p.click('#mos-lv2');
  assert.match(await p.$eval('#mos-rule1', (e) => e.innerText), /^7 rounds · pick ● ▲ ■ · bid coins in secret\nevery coin is paid · most lines wins$/, 'Lobby: the rule in 2 lines');
  assert.equal(await p.textContent('#mos-clock'), '⏱ choose 20 s · bid 25 s · 7 rounds · about 6 min', 'rule 1: choose 20 s · bid 25 s · 7 rounds ≈ 6 minutes');
  assert.ok(await p.$('#mosModal [data-gtop="mosaic"]'), 'the 🏆 line (GameTop board mosaic)');
  { const r = await p.evaluate(() => { const a = document.getElementById('mos-rules').getBoundingClientRect(), b = document.getElementById('mos-start').getBoundingClientRect(); return { row: document.getElementById('mos-rules').parentElement === document.getElementById('mos-start').parentElement && document.getElementById('mos-start').parentElement.id === 'mos-gorow', sameLine: Math.abs(a.top - b.top) < 2 && Math.abs(a.height - b.height) < 2, left: a.right <= b.left, wider: b.width > a.width }; });
    assert.deepEqual(r, { row: true, sameLine: true, left: true, wider: true }, 'V101.484 owner: 📄 Rules │ ▸ Start in one row, Rules left, Start wider'); }
  await p.click('#mos-rules');
  assert.equal(await p.$$eval('#mos-rulelist li', (l) => l.length), 6, 'rule 25: 📄 Rules = 6 lines');
  assert.ok(await p.$$eval('#mos-rulelist li', (l) => l.every((x) => !/[฀-๿]/.test(x.querySelector('b').textContent) && /[฀-๿]/.test(x.querySelector('small').textContent))), 'rule 25: the 📄 Rules page shows EN then TH');
  assert.match(await p.textContent('#mos-rule14 '), /a shape only one player picked still shows its price — the table can work out who won it/, 'rule 14: 📄 Rules says so plainly');
  await grab(); await shot('mosaic-rules');
  await p.click('#mos-rback');
  assert.ok(await p.isVisible('#mos-start'), 'back to the lobby');
  await grab(); await shot('mosaic-lobby');
  await H.fit(t, { key: 'mos', cut: '.mos-pick button, .mos-top h3, #mos-start' });

  // ---- a full seeded game vs 5 🥄🥄 bots (6 seats) --------------------------------------------------------------------------------
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => GameTop._set({ mosaic: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }), P5);
  await p.evaluate(() => {
    window.__cues = []; const c = MOS.K.cue; MOS.K.cue = function (k) { window.__cues.push([MOS._ui() && MOS._ui().phase, k]); return c.apply(this, arguments); };
    MOS.K._clock(999, 1e7); MOS.K._bots(20, 60); MOS._ms({ gap: 40, reveal: 600000, place: 300 }); MOS.K.start(4242);
  });
  await p.waitForFunction(() => MOS._g().choice.slice(1).every((x) => x >= 0), null, { timeout: 10000 });   // the bots locked (no re-render under the measures)
  let g = await G();
  assert.deepEqual([g.n, g.R, g.r, g.purse[0]], [6, 7, 0, [1, 1, 1, 2, 2, 2, 3, 3, 5, 10]], 'rules 1–3: 6 seats · 7 rounds · the same 30 in coins');
  assert.equal(await p.textContent('#mos-title'), 'Round 1 of 7');
  assert.equal(await p.textContent('#mos-phase'), 'Choose a shape', 'user POV 3: Choose a shape');
  assert.equal(await p.textContent('#mos-live'), 'Round 1 of 7 · Choose a shape', 'aria-live: the phase for everyone');
  assert.equal(await p.$eval('#mos-sec', (e) => e.textContent), '⏱ 0:20', 'rule 1: choose = 20 s');
  const seatLine = () => p.$eval('#mos-seats', (s) => ({ n: s.children.length, rows: new Set([...s.children].map((c) => Math.round(c.getBoundingClientRect().top))).size }));
  assert.deepEqual(await seatLine(), { n: 6, rows: 1 }, 'rule 26: the 6-seat row is one line');
  const big = async (sel) => { const bad = await p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getBoundingClientRect().height < 44 || x.getBoundingClientRect().width < 44).map((x) => x.id), sel); if (bad.length) console.log('small targets', bad); return !bad.length; };
  assert.ok(await big('#mos-sh0, #mos-sh1, #mos-sh2, #mos-lock, #mos-tboard, #mos-thist, #mos-trules'), 'rule 26: targets ≥ 44 px (shapes, Lock, the three panels)');
  assert.ok(await p.$eval('#mos-lock', (b) => b.disabled), 'rule 5: Lock waits for a shape');
  await p.click('#mos-sh0'); await p.click('#mos-sh2');
  assert.deepEqual(await p.$$eval('.mos-shapes button', (b) => b.map((x) => x.getAttribute('aria-pressed'))), ['false', 'false', 'true'], 'rule 5: one shape at a time — it may be changed until locked');
  assert.equal(await p.textContent('#mos-lock'), 'Lock ■', 'user POV 3: Lock ■');
  assert.ok(await p.$$eval('#mos-sh0, #mos-lock', (b) => b.every((x) => /[฀-๿]/.test(x.title) && /[가-힯]/.test(x.title))), 'rule 25: Thai + Korean in title');
  await grab(); await shot('mosaic-choose');
  // rule 5: each locked seat shows its shape to everyone at once; an unlocked one shows nothing
  const pub = await p.evaluate(() => { const g2 = MOS._g(); return g2.choice.map((x, s) => [x, document.querySelector('#mos-seat' + s + ' .st').textContent]); });
  pub.forEach(([x, txt], s) => assert.equal(txt, x >= 0 ? MosaicRules.SHAPES[x].icon : '·', 'rule 5: seat ' + s + ' shows its locked shape (or nothing yet)'));
  await p.click('#mos-lock');
  assert.equal(await p.textContent('#mos-msg'), 'Choice locked · waiting…', 'rule 5: locked');
  assert.equal(await p.$eval('#mos-seat0 .st', (e) => e.textContent), '■', 'rule 5: my locked shape shows on my seat');
  assert.ok(await p.$eval('#mos-sh0', (b) => b.disabled), 'rule 5: no change after Lock');
  await p.waitForFunction(() => MOS._ui().phase === 'bid', null, { timeout: 10000 });

  // the bid (rules 3, 6, 13)
  await p.waitForFunction(() => MOS._g().bid.slice(1).every(Boolean), null, { timeout: 10000 });   // the bots sealed
  assert.equal(await p.textContent('#mos-phase'), 'Place your bid');
  assert.equal(await p.$eval('#mos-sec', (e) => e.textContent), '⏱ 0:25', 'rule 1: bid = 25 s');
  g = await G();
  assert.match(await p.textContent('#mos-for'), new RegExp('^Your shape ■ · ' + g.choice.filter((x) => x === 2).length + ' chose it'), 'user POV 4: my shape and how many chose it');
  assert.equal(await p.$$eval('#mos-coins .mos-coin', (b) => b.length), 10, 'rule 13: my 10 coins');
  assert.ok(await big('#mosModal .mos-coin, #mos-clear, #mos-seal'), 'rule 26: coins, Clear and Seal ≥ 44 px');
  assert.ok(await p.$eval('#mos-seal', (b) => b.disabled), 'rule 6: the minimum is 1 — Seal waits for a coin');
  await p.click('#mos-c8'); await p.click('#mos-c0'); await p.click('#mos-c3');
  assert.equal(await p.textContent('#mos-seal'), 'Seal bid · 8', 'user POV 4: tap coins — 5 + 1 + 2 = Seal bid · 8');
  await p.click('#mos-c3');
  assert.equal(await p.textContent('#mos-seal'), 'Seal bid · 6', 'user POV 4: tap again to take back');
  await p.click('#mos-clear');
  assert.equal(await p.textContent('#mos-seal'), 'Seal bid · 0', 'user POV 4: Clear');
  await p.click('#mos-c8');
  const st = await p.$$eval('#mos-seats .bs', (b) => b.map((x) => x.textContent));
  assert.ok(st.every((x) => x === 'Bidding' || x === 'Sealed') && st[0] === 'Bidding', 'user POV 4: the row shows Bidding / Sealed per seat');
  await grab(); await shot('mosaic-bid');
  // rule 13: other seats' bids and coins are never on my screen — the screen does not change when they change under it
  const same = async (label) => {
    const before = await p.$eval('#mosModal .modal-content', (c) => c.innerHTML);
    const after = await p.evaluate(() => {
      const g2 = MOS._g(), keep = JSON.stringify({ tiles: g2.tiles, purse: g2.purse, bid: g2.bid, hist: g2.hist, zero: g2.zero });
      g2.tiles = g2.tiles.map((x, s) => s ? [9, 9, 9] : [7, 7, 7]);
      g2.purse = g2.purse.map((x, s) => s ? [10] : x);
      g2.bid = g2.bid.map((b, s) => s && b ? { coins: [10, 10], total: 99 } : b);
      g2.hist.forEach((h) => { h.bids = h.bids.map((b, s) => s ? { coins: [10], total: 77 } : b); h.shapes.forEach((x) => { x.winners = [0]; x.each = 9; }); });
      MOS.K.render(); const out = document.querySelector('#mosModal .modal-content').innerHTML;
      const k = JSON.parse(keep); Object.assign(g2, k); MOS.K.render(); return out;
    });
    assert.equal(after, before, label);
  };
  await same('rule 13: others\' bids / coins and everyone\'s won tiles change under the bid screen — not one character of it changes');
  await p.click('#mos-seal');
  assert.equal(await p.textContent('#mos-msg'), 'Bid sealed · 5 · waiting…', 'user POV 4: Bid sealed · 5');
  await p.waitForFunction(() => MOS._ui().phase === 'reveal', null, { timeout: 10000 });

  // the reveal (rules 8, 11, 12) — and every round after it
  const wonRounds = [], lostRounds = [];
  const myBoard = async () => { await p.click('#mos-tboard'); const n = await p.$$eval('#mos-board .mos-cell.on', (c) => c.length); await p.click('#mos-back'); return n; };
  for (let r = 1; r <= 7; r++) {
    if (r > 1) await p.waitForFunction(() => MOS._ui().phase === 'choose', null, { timeout: 10000 });
    if (r > 1 && r !== 3) {
      await p.click('#mos-sh' + (r % 3)); await p.click('#mos-lock');
      await p.waitForFunction(() => MOS._ui().phase === 'bid', null, { timeout: 10000 });
      const purse = (await G()).purse[0];
      await p.click('#mos-c' + purse.indexOf(Math.min(...purse)));
      await p.click('#mos-seal');
    }
    if (r === 3) {   // rule 9: the real round clock runs out (1 s, a 300 ms tick) — I lock nothing and seal nothing
      assert.equal(await p.$eval('#mos-sec', (e) => e.textContent), '⏱ 0:01');
      await p.waitForFunction(() => MOS._ui().phase === 'bid', null, { timeout: 10000 });
      assert.ok((await G()).choice[0] >= 0, 'rule 9: no shape locked → the system picks one at random');
      await p.waitForFunction(() => MOS._ui().phase === 'reveal', null, { timeout: 10000 });
      g = await G();
      assert.deepEqual([g.hist[2].bids[0].total, g.zero[0]], [0, true], 'rule 9: no bid sealed → the bid is 0 → the bottom group');
      assert.ok(!g.zero.slice(1).some(Boolean), 'rule 22: the bots sealed in time (≥ 1 coin)');
      await p.evaluate(() => { MOS.K._clock(999, 1e7); MOS._sec({ choose: 20, bid: 25 }); });
    }
    await p.waitForFunction(() => MOS._ui().phase === 'reveal', null, { timeout: 10000 });
    g = await G();
    const h = g.hist[r - 1], v = await p.evaluate(() => MosaicRules.view(MOS._g(), 0));
    assert.equal(await p.textContent('#mos-phase'), 'Round reveal');
    assert.equal(await p.textContent('#mos-live'), 'Round ' + r + ' of 7 · Round reveal', 'rule 11: the same aria-live line for every seat');
    const cards = await p.$$eval('#mos-rv > div', (d) => d.map((x) => [x.querySelector('small').textContent, x.querySelector('.pr').textContent]));
    h.shapes.forEach((x, i) => {
      assert.equal(cards[i][0], x.n + ' chose', 'rule 11: per shape how many chose it (round ' + r + ')');
      assert.equal(cards[i][1], x.none ? 'No bids' : x.secret ? 'Secret' : String(x.price), 'rules 11–12: the winning price / Secret (dearest) / No bids (round ' + r + ')');
    });
    const hi = Math.max(...h.shapes.filter((x) => !x.none).map((x) => x.price));
    assert.ok(h.shapes.every((x) => x.none || (x.secret === (x.price === hi))), 'rule 12: the dearest winning price(s) — all of them when equal — are Secret');
    const won = h.shapes.some((x) => x.winners.includes(0));
    (won ? wonRounds : lostRounds).push(r);
    // rule 11: never who won — no win word, colour or class on screen / in aria; the same cue; My board stays empty
    const txt = await p.$eval('#mosModal', (m) => (m.innerText + ' ' + [...m.querySelectorAll('*')].map((e) => [e.className && e.className.baseVal == null ? e.className : '', e.title, e.getAttribute('aria-label') || ''].join(' ')).join(' ')));
    assert.ok(!/\byou won\b|\bwinner\b|\bwon\b|\bwin\b|\blost\b/i.test(txt.replace(/win or lose|wins\b/gi, '')), 'rule 11: no win / lose word on screen or in aria (round ' + r + ')');
    assert.equal(await myBoard(), 0, 'rule 11: "My board" never fills in during play (round ' + r + ', ' + (won ? 'a round I won' : 'a round I did not win') + ')');
    await same('rules 11 + 13: the reveal screen is the same whatever the hidden winners / tiles / bids are (round ' + r + ')');
    if (r === 1) {
      await grab(); await shot('mosaic-reveal');
      await H.fit(t, { key: 'mos', cut: '#mos-rv small, #mos-rv .pr, .mos-seat .nm, .mos-seat .bs, .mos-tabs button, .mos-top h3' });
      await p.click('#mos-thist');
      assert.deepEqual(await p.$$eval('#mos-hist tbody tr', (tr) => tr.length), 1, 'Round history: one row a revealed round');
      assert.ok(!/\b(won|winner)\b/i.test(await p.textContent('#mos-hist')), 'rule 11: Round history shows prices, never who won');
      await grab(); await shot('mosaic-history'); await p.click('#mos-back');
      await p.click('#mos-tboard'); await grab(); await shot('mosaic-myboard');
      assert.match(await p.textContent('#mos-pcoins'), /= 25$/, 'rule 7 + 13: my coins left (30 − the sealed 5) in My board');
      await p.click('#mos-back');
    }
    if (r === 2) await p.evaluate(() => { MOS._sec({ choose: 1, bid: 1 }); MOS.K._clock(1, 300); });   // round 3 runs on a short real clock
    if (r < 7) await p.click('#mos-next');
    else { assert.equal(await p.textContent('#mos-next'), 'See final boards'); await p.click('#mos-next'); }
  }
  const cues = await p.evaluate(() => window.__cues.slice());
  assert.ok(cues.every(([phase, k]) => phase === 'end' || ['tap', 'lock', 'seal', 'reveal', 'tick', 'no'].includes(k)), 'rule 11: during play no win / lose sound — only tap · lock · seal · reveal ' + JSON.stringify(cues));
  assert.equal(cues.filter(([, k]) => k === 'reveal').length, 7, 'rule 11: the one reveal cue every round, the winner\'s too (won ' + wonRounds.join(',') + ' · not ' + lostRounds.join(',') + ')');

  // rules 16–20: Placing tiles… → the result
  assert.equal(await p.textContent('#mos-placing'), 'Placing tiles…', 'user POV 6: Placing tiles…');
  await p.waitForFunction(() => MOS._ui().phase === 'end', null, { timeout: 10000 });
  g = await G();
  const v = await p.evaluate(() => MosaicRules.view(MOS._g(), 0));
  assert.equal(g.hist.length, 7, 'rule 1: 7 rounds');
  const me = v.over.mine;
  assert.match(await p.textContent('#mos-score'), new RegExp('^' + me.lines + ' lines · ' + me.cells + ' cells filled · ' + me.coins + ' coins left'), 'rule 17: lines · cells filled · coins left');
  assert.match(await p.textContent('#mos-score'), /bottom group/, 'rule 18: my 0-bid round (rule 9) puts me in the bottom group');
  assert.deepEqual(await p.$$eval('#mos-board .mos-cell', (c) => c.map((x) => x.classList.contains('on'))), v.over.board.cells.map((x) => x >= 0), 'rule 16 + 20: my board as the system laid it');
  assert.equal(await p.$$eval('#mos-board .mos-cell.on', (c) => c.length), me.cells, 'rule 16: the cells filled');
  const rows = await p.$$eval('#mos-places tbody tr', (tr) => tr.map((x) => [...x.children].map((c) => c.textContent)));
  assert.equal(rows.length, 6, 'rule 17: the places of the whole table');
  const pl = v.over.places;
  assert.ok(rows.every((r2, i) => i === 0 || parseInt(r2[0], 10) >= parseInt(rows[i - 1][0], 10)), 'rule 17: best first');
  const meRow = rows.find((r2) => r2[1] === 'You');
  assert.equal(meRow[0], pl[0] + '⬇', 'rule 18: my place, marked ⬇ (bottom group)');
  assert.ok(rows.filter((r2) => r2[1] !== 'You').every((r2) => r2[4] === '—'), 'rule 13: other seats\' coins stay hidden at the end too');
  assert.equal(parseInt(meRow[0], 10), Math.max(...pl), 'rule 18: the bottom group places below every seat without a 0 bid');
  const secrets = g.hist.reduce((a, h2) => a + h2.shapes.filter((x) => x.secret).length, 0);
  assert.equal(await p.$$eval('#mos-hist .sec', (s) => s.filter((x) => x.textContent.startsWith('🔓')).length), secrets, 'rule 20: every Secret price of the game shows (🔓)');
  assert.ok(!(await p.textContent('#mos-hist')).includes('Secret'), 'rule 20: no Secret left at the end');
  assert.equal(await p.$$eval('#mos-mybids tbody tr', (tr) => tr.length), 7, 'rule 20: my bid history');
  assert.deepEqual(await p.$$eval('#mos-mybids tbody tr', (tr) => tr.map((x) => x.children[3].textContent)), v.mine.map((m) => String(m.total)), 'rule 20: my bids round by round');
  await H.endRow(t, { key: 'mos' });
  assert.equal(await p.$$eval('#mosModal [data-gtop-end="mosaic"] .gtop-r', (r2) => r2.length), 5, '🏆 All time Top 5');
  await grab(); await shot('mosaic-end');
  await H.fit(t, { key: 'mos', cut: '.mos-top h3, #mos-final, .mos-tbl td.nm' });
  const play = await t.lastPlay();
  assert.deepEqual([play.g, play.mode, play.n, play.win, play.score], ['mosaic', '6p-l2', 7, pl[0] === 1 ? 'w' : 'l', String(me.lines)], 'game_plays: game mosaic, mode <n>p-l<lv>, score = my lines');
  assert.deepEqual(play.res, ['p' + pl[0], 'l' + me.lines, 'c' + me.cells, 'k' + me.coins, 'z'], 'game_plays res: place · lines · cells · coins · z (bottom group)');
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('mosStats'))['6p-l2'].n === 1), '🏆 won X of Y at this table (mosStats)');

  // ---- rule 10: out of coins ----------------------------------------------------------------------------------------------------
  await p.evaluate(() => { MOS.K._clock(999, 1e7); MOS.K._bots(20, 60); MOS.K.start(99); const g2 = MOS._g(); g2.purse[0] = [1, 2]; MOS.K.render(); });
  await p.click('#mos-sh0'); await p.click('#mos-lock');
  await p.waitForFunction(() => MOS._ui().phase === 'bid', null, { timeout: 10000 });
  assert.equal(await p.textContent('#mos-warn'), '⚠ 2 coins left for 7 rounds', 'rule 10: a warning when the coins left are fewer than the rounds left');
  assert.ok(H.TH.test(await p.$eval('#mos-warn', (e) => e.title)), 'rule 25: Thai on hover');
  await p.click('#mos-c0'); await p.click('#mos-c1'); await p.click('#mos-seal');
  await p.waitForFunction(() => MOS._ui().phase === 'reveal', null, { timeout: 10000 });
  await p.click('#mos-next');
  await p.waitForFunction(() => MOS._ui().phase === 'choose', null, { timeout: 10000 });
  await p.click('#mos-sh1'); await p.click('#mos-lock');
  await p.waitForFunction(() => MOS._ui().phase === 'bid', null, { timeout: 10000 });
  assert.equal(await p.textContent('#mos-nocoins'), 'No coins left · this round counts as 0', 'rule 10: No coins left shows to that player');
  await p.waitForFunction(() => MOS._ui().phase === 'reveal', null, { timeout: 10000 });
  g = await G();
  assert.ok(g.zero[0] && !g.over, 'rule 10: play goes on; a round with no coins is a 0 bid → bottom group');
  assert.ok(!g.zero.slice(1).some(Boolean), 'rule 22: the bots kept a coin for the round');

  // ---- rule 26: 320 / 360 px, 6 seats on one line, 7–8 seats on 2 rows --------------------------------------------------------------
  for (const n of [6, 7, 8, 9]) {
    await p.evaluate((k) => { MOS.K.set('n', k); MOS.K._clock(999, 1e7); MOS.K._bots(60000, 60001); MOS.K.start(5); }, n);
    for (const [w, hh] of [[320, 568], [360, 640]]) {
      await p.setViewportSize({ width: w, height: hh });
      assert.deepEqual(await seatLine(), { n, rows: n === 6 ? 1 : 2 }, 'rule 26: ' + n + ' seats at ' + w + ' px — ' + (n === 6 ? 'one line' : '2 rows'));
      assert.ok(await p.$eval('.mos-shapes', (s) => new Set([...s.children].map((c) => Math.round(c.getBoundingClientRect().top))).size === 1), 'rule 26: the three shapes on one line');
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await H.fit(t, { key: 'mos', cut: '.mos-seat .nm, .mos-seat .bs, .mos-shapes button small, .mos-tabs button, .mos-top h3, #mos-lock' });
    if (n === 8) await shot('mosaic-8seats');
  }
  await p.evaluate(() => { MOS.K.set('n', 6); MOS.K._bots(10, 20); MOS.K.start(5); });
  await p.click('#mos-sh0'); await p.click('#mos-lock');
  await p.waitForFunction(() => MOS._ui().phase === 'bid', null, { timeout: 10000 });
  await H.fit(t, { key: 'mos', cut: '.mos-coin, #mos-seal, #mos-clear, #mos-for, .mos-seat .bs' });
  // the board's three columns fit 320 px (rule 26) — the end screen of a quick bot game
  await p.evaluate(() => { const g2 = MOS._g(); MOS.K.stop(); while (!g2.over) { if (g2.phase === 'choose') MosaicRules.closeChoose(g2); if (g2.phase === 'bid') MosaicRules.settle(g2); if (g2.phase === 'reveal' && !g2.over) MosaicRules.next(g2); } MosaicRules.next(g2); MOS._ui().phase = 'end'; MOS.K.render(); });
  await p.setViewportSize({ width: 320, height: 568 });
  assert.ok(await p.$eval('#mos-board', (b) => { const r2 = [...b.children].slice(0, 3).map((c) => c.getBoundingClientRect()); return Math.abs(r2[0].top - r2[2].top) < 2 && r2[2].right <= b.getBoundingClientRect().right + 1; }), 'rule 26: the board\'s three columns fit 320 px');
  await p.setViewportSize({ width: 390, height: 844 });
  await H.fit(t, { key: 'mos', cut: '.mos-top h3, #mos-final, .mos-tbl td.nm' });

  // rule 27: never "night" / "คืน" anywhere the player read
  assert.ok(words.length >= 8 && words.every((w) => !/\bnight|คืน/i.test(w)), 'rule 27: "game" and "round" — never "night" / "คืน" on any screen or hover');

  await p.click('#mos-close');
  assert.equal(await p.isVisible('#mosModal'), false); assert.equal((await t.music('mos')).on, false, '✕ stops the music');
  await t.done('mosaic-qa: OK — 16th tile (EN + TH + KR + 👥 🤖 6–8, menu + PC tile), 🔒 LV.5 after 💰; one-page rules 6 lines EN→TH silent until 🔈 Listen; 🎵 🔊 ❓ ✕ + music hook; lobby 6·7·8 · 🥄 1–3 · ▸ Play with bots · 📄 Rules with the rule-14 note; a full 7-round game vs bots (lock + public locked shapes, coins tap/take back/Clear/Seal, Bidding/Sealed, reveal n + price / Secret / No bids); the screen unchanged when hidden winners/tiles/bids change (rules 11 + 13), no win word/cue, My board empty in play; timeouts → random shape + 0 bid → bottom group; out of coins warning + No coins left; Placing tiles… → my board, places (bottom ⬇, others\' coins hidden), every Secret 🔓, my bids, Top 5, game_plays mosaic 6p-l2; 320/360 fit, ≥ 44 px targets, 6 seats one line / 7–8 two rows; never "night"');
})().catch((e) => { console.error(e); process.exit(1); });
