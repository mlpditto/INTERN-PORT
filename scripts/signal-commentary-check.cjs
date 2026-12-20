// V101.529 (+ V101.531 🔊 the voiced booth V1–V8, V101.569 every line read aloud) 📈 Signal Market · 👀 Watch bots + 🎙️ commentary (docs/features/signal-watch.md), no browser. Each assert's message
// quotes its rule in the doc: the booth in public/signal-commentary.js (C1–C6: the pools, every template filled in EN/TH/KO, no
// back-to-back repeat over 300 picks, ≤ 1 big-trade line a round, ≤ 4 lines a close, the hidden rule never named), seeded watch
// nights through the real engine (C2 every event type fires; W3 the market is the same with or without the booth), and
// public/signal.js run in `vm` with a fake game kit: W1, W2, W4, W5, W6, W7, W8, N1 (log() null on every render, no record, no
// awardAct, no db, no K.endHtml Top 5 board), N2 (no sgStats).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = require(path.resolve('public/signal-rules.js'));
const C = require(path.resolve('public/signal-commentary.js'));
const TH = /[฀-๿]/, KO = /[가-힯]/;

// ---- C1 / C4: the cast and the pools ---------------------------------------------------------------------------------------------
assert.deepEqual([C.CAST.pbp.icon + ' ' + C.CAST.pbp.name, C.CAST.ana.icon + ' ' + C.CAST.ana.name], ['🎙️ Max', '📊 Mai'], 'C1: two voices — 🎙️ Max (play-by-play) and 📊 Mai (analyst)');
const KEYS = ['start', 'up', 'down', 'calm', 'hint', 'buy', 'sell', 'lead', 'leadNew', 'readUp', 'readDn', 'readKnow', 'readLuck', 'end', 'endTie'];
assert.deepEqual(Object.keys(C.T).sort(), KEYS.slice().sort(), 'C2: one pool per event (opening, close up/down/calm, hint, big buy/sell, lead change, read, end)');
const full = { b: 'Fox', b2: 'Owl', s: C.stockLabel(R, 1), p: 12, v: 480, q: 4, r: 5, R: 12, h: 50, w: 640, m: 35, k: 3, f: 118 };
for (const k of KEYS) for (const who of Object.keys(C.T[k])) {
  const pool = C.T[k][who];
  assert.ok(pool.length >= 3, 'C4: every event has a pool of at least 3 templates per voice — ' + k + '.' + who);
  pool.forEach((t, i) => {
    assert.equal(t.length, 3, 'C1: every template has English, Thai and Korean — ' + k + '.' + who + '#' + i);
    const f = t.map((x, li) => C.fill(x, full, ['en', 'th', 'ko'][li]));
    assert.ok(f.every((x) => !/\{\w+\}/.test(x)), 'C3: every placeholder is filled from the game — ' + k + '.' + who + '#' + i);
    assert.ok(TH.test(f[1]) && KO.test(f[2]) && !TH.test(f[0]) && !KO.test(f[0]), 'C1: English first, the Thai line, the Korean hover — ' + k + '.' + who + '#' + i);
    if (who === 'pbp') assert.ok(/\{\w+\}/.test(t[0]), 'C3: every play-by-play line names real things from the game — ' + k + '.pbp#' + i);
  });
}
assert.ok(['readKnow', 'readLuck'].every((k) => !C.T[k].pbp) && ['readUp', 'readDn'].every((k) => !C.T[k].ana), 'C2 read: Max calls the trade, Mai says whether it looked like a cracked rule');

// ---- C4: random pick, no template twice in a row for a voice -----------------------------------------------------------------------
{
  const g = R.create(new Array(4).fill(0).map((x, i) => ({ id: 'b' + i, name: 'B' + i, bot: true, level: 2 })), 12, 7);
  const booth = C.create(g, 99);
  for (const k of KEYS) for (const who of Object.keys(C.T[k])) {
    let last = -1; const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const ln = C.pick(booth, k, who, full);
      assert.notEqual(ln.i, last, 'C4: no template repeats back-to-back for the same voice (300 picks) — ' + k + '.' + who);
      assert.ok(ln.en && ln.th && ln.ko && ln.who === who && ln.key === k, 'C1: a line = { who, key, en, th, ko }');
      last = ln.i; seen.add(ln.i);
    }
    assert.equal(seen.size, C.T[k][who].length, 'C4: lines vary — every template of ' + k + '.' + who + ' is picked');
  }
}

// ---- W2: 🎲 Mixed --------------------------------------------------------------------------------------------------------------------
for (let n = 4; n <= 10; n++) for (let seed = 1; seed <= 30; seed++) {
  const lv = C.mixLevels(n, R.rng(seed));
  assert.equal(lv.length, n);
  assert.ok([1, 2, 3].every((x) => lv.includes(x)), 'W2: 🎲 Mixed gives a table with all three levels whenever there are ≥ 3 seats (n ' + n + ')');
}

// ---- C2 / C5 / C6 / W3: seeded watch nights through the real engine ------------------------------------------------------------------
const RULE_TEXT = R.POOL.map((p) => p.text), RULE_NAME = R.POOL.map((p) => new RegExp('\\b' + p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b')), RULE_ICON = R.POOL.map((p) => p.icon);
function night(levels, rounds, seed, withBooth) {
  const g = R.create(levels.map((l, i) => ({ id: 'b' + i, name: ['Fox', 'Owl', 'Cat', 'Bear', 'Duck', 'Hen', 'Frog', 'Mole', 'Swan', 'Yak'][i], bot: true, level: l })), rounds, seed);
  const booth = withBooth ? C.create(g, seed * 7 + 1) : null, out = { g, lines: [], perRound: [], closes: [] };
  if (booth) out.lines.push(...C.startLines(booth, g));
  const order = R.rng(seed + 991);   // the page's random moments (Math.random there) — any order the plan makes
  while (!g.over) {
    const seats = g.players.map((p, s) => s).sort(() => order() - 0.5);
    const big = [];
    seats.forEach((s) => {
      const f = () => R.botTrades(g, s, () => R.rand(g));
      if (booth) { const l = C.botAct(booth, g, s, f, R, true); big.push(...l); } else f();   // V101.543 live = the watch page (D1 trade lines)
    });
    out.perRound.push(big.filter((l) => l.key !== 'trade').length);
    out.trades = (out.trades || []).concat(big.filter((l) => l.key === 'trade'));
    const before = R.revealLevel(g), o = R.close(g), rv = R.revealLevel(g) > before;
    if (booth) { const l = C.closeLines(booth, g, o, rv ? 25 * (R.revealLevel(g) - 1) : 0, R); out.closes.push({ o, l, hint: rv }); out.lines.push(...big, ...l); }
  }
  if (booth) out.lines.push(...C.endLines(booth, g, R));
  return out;
}
{
  const fired = new Set(), MIX = [[3, 2, 1, 2], [1, 1, 3, 2, 3, 1], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [2, 2, 2, 2, 2], [1, 2, 3, 1, 2, 3, 1, 2]];
  let n = 0, reads = 0, hintSeen = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const lv = MIX[seed % MIX.length], rounds = R.ROUNDS[seed % 4];
    const a = night(lv, rounds, seed, true), b = night(lv, rounds, seed, false);
    if (seed <= 60) assert.deepEqual([a.g.hist, a.g.cash, a.g.hold, a.g.fired], [b.g.hist, b.g.cash, b.g.hold, b.g.fired], 'W3: same game — the booth changes nothing in the market (prices, cash, holdings, fired rounds)');
    a.perRound.forEach((x) => assert.ok(x <= 1, 'C5: at most one big-trade line per round'));
    a.closes.forEach((c) => {
      assert.ok(c.l.length <= 7 && c.l[0].key === 'moves' && c.l[1].key === 'recap' && c.l.slice(2).every((l) => l.key !== 'moves' && l.key !== 'recap'), 'C5 + M1 + D3: the moves line, the recap line, then at most 4 event lines per close — the booth never floods');
      assert.ok(c.l[1].who === 'ana' && c.l[1].en.startsWith('Recap: ') && TH.test(c.l[1].th) && KO.test(c.l[1].ko) && !TH.test(c.l[1].en), 'D3: the recap line is Mai\'s, EN + TH + KO');
      assert.ok(c.l[0].who === 'pbp' && TH.test(c.l[0].th) && KO.test(c.l[0].ko) && !TH.test(c.l[0].en), 'M1: the moves line is Max\'s, EN + TH + KO');
      if (c.hint) assert.ok(c.l.some((l) => l.key === 'hint'), 'C2: the 25 / 50 / 75 % hints are called at the close that opens them');
      const mv = c.l.find((l) => ['up', 'down'].includes(l.key));
      if (mv) {
        const big = Math.max(...c.o.to.map((x, j) => Math.abs(x - c.o.from[j])));
        assert.ok(c.o.to.some((x, j) => Math.abs(x - c.o.from[j]) === big && mv.en.includes(R.STOCKS[j].name)), 'C2: the close line names the biggest mover');
      }
    });
    for (const t of a.trades || []) {
      assert.ok(t.who === 'pbp' && t.en.startsWith(a.g.players[t.s].name + ' ') && /(buys|sells) \d+ /.test(t.en) && TH.test(t.th) && KO.test(t.ko), 'D1: every bot trade is called live by Max — who, buy / sell, how many, which stock (EN + TH + KO): ' + t.en);
      assert.ok(t.why.length && t.why.every((w) => C.WHY[w]) && t.why.every((w) => t.en.includes('(' + C.WHY[w][0] + ')') && t.th.includes('(' + C.WHY[w][1] + ')')), 'D2: every trade line says why: ' + t.en);
      fired.add('why.' + t.why[0]); t.why.forEach((w) => fired.add('why.' + w));
    }
    for (const l of a.lines) {
      fired.add(l.key); n++;
      assert.ok(!/\{\w+\}/.test(l.en + l.th + l.ko), 'C3: no unfilled placeholder in a live line');
      if (l.key === 'check') {   // the checkpoint analysis quotes the public part-shown clue, never a full rule
        assert.ok(l.en.includes('▢▢▢') && l.th.includes('▢▢▢'), 'C6: checkpoint clue stays the public part-shown one: ' + l.en);
      } else assert.ok(RULE_TEXT.every((t) => !l.en.includes(t)) && RULE_NAME.every((re) => !re.test(l.en)) && RULE_ICON.every((ic) => !l.en.includes(ic)), 'C6: the hidden rule is never named during the game: ' + l.en);
      if (l.key === 'readUp' || l.key === 'readDn') reads++;
      if (l.key === 'hint') hintSeen++;
    }
    // the end summary names the real winner and the margin
    const w = R.wealth(a.g), ends = a.lines.slice(-2), win = a.g.over.win;
    if (win.length === 1) assert.ok(ends[0].en.includes(a.g.players[win[0]].name) && String(ends[0].en + ends[1].en).length > 0, 'C2 end: the summary names the winner');
    assert.ok(ends.every((l) => l.key === (win.length > 1 ? 'endTie' : 'end')), 'C2 end: the summary closes the booth');
    if (win.length === 1) { const o2 = w.slice().sort((x, y) => y - x); assert.ok(ends.some((l) => l.en.includes(String(o2[0] - o2[1])) || l.en.includes(String(o2[0]))), 'C2 end: winner wealth / margin are real numbers'); }
  }
  for (const k of ['start', 'up', 'down', 'calm', 'hint', 'buy', 'sell', 'lead', 'leadNew', 'readUp', 'readDn', 'readKnow', 'readLuck', 'end', 'trade', 'recap', 'why.chase', 'why.cut', 'why.sure', 'why.drop', 'why.first', 'why.hunch'])
    assert.ok(fired.has(k), 'C2: they react to real game events — "' + k + '" fires in 400 seeded watch nights');
  assert.ok(reads > 0 && hintSeen > 0 && n > 1000);
  if (process.env.SIGNAL_SIM) console.log('lines', n, 'reads', reads, 'hints', hintSeen);
}
// the read rule itself on a hand-made close: ≥ 2 shares bought before a ≥ 8 % rise / sold before a ≤ −8 % fall
{
  const g = R.create([{ id: 'a', name: 'Fox', bot: true, level: 3 }, { id: 'b', name: 'Owl', bot: true, level: 1 }, { id: 'c', name: 'Cat', bot: true, level: 2 }, { id: 'd', name: 'Bear', bot: true, level: 2 }], 12, 3);
  const booth = C.create(g, 5);
  g.know[0] = 2;
  C.botAct(booth, g, 0, () => R.trade(g, 0, 2, 2), R);
  C.botAct(booth, g, 1, () => R.trade(g, 1, 4, 1), R);
  const o = { round: 1, pct: [0, 0, 9, 0, 9, 0, 0], from: [100, 100, 100, 100, 100, 100, 100], to: [100, 100, 109, 100, 109, 100, 100] };
  const ev = C.closeEvents(booth, g, o, 0);
  const rd = ev.find((e) => e.type === 'read');
  assert.ok(rd && rd.s === 0 && rd.j === 2 && rd.knows, 'C2 read: bought ≥ 2 shares just before a rise ≥ 8 % = a read (1 share is not)');
  assert.ok(!C.closeEvents(C.create(g, 1), g, { round: 1, pct: [0, 0, 7, 0, 0, 0, 0], from: o.from, to: [100, 100, 107, 100, 100, 100, 100] }, 0).some((e) => e.type === 'read'), 'C2 read: a 7 % rise is not a read');
  const ls = C.closeLines(booth, g, o, 0, R);
  // V101.535 M1 the moves line: every bot's net trades of the round, before the close events
  const I = (j) => R.STOCKS[j].icon, mv = ls[0];
  assert.ok(mv.key === 'moves' && mv.who === 'pbp' && mv.k === 2, 'M1: ONE Max line at the close, first, counting the bots that traded');
  assert.ok(mv.en.startsWith('This round: ') && mv.en.includes('Fox +2' + I(2)) && mv.en.includes('Owl +1' + I(4)) && mv.en.includes('Cat holds') && mv.en.includes('Bear holds'), 'M1: the line names every bot with its net shares per stock, "holds" for no change — ' + mv.en);
  assert.ok(mv.th.startsWith('รอบนี้: ') && mv.th.includes('Cat ถือรอ') && mv.ko.startsWith('이번 라운드: ') && mv.ko.includes('Cat 관망'), 'M1: Thai รอบนี้ … ถือรอ · Korean 이번 라운드 … 관망');
  assert.ok(ls[1].key === 'recap' && ls.slice(2).length <= 4, 'C5 + D3: the moves line and the recap line are extra to the ≤ 4 event lines');
  assert.ok(booth.moves[0][2] === 2 && booth.moves[1][4] === 1 && booth.round.every((a) => a.every((q) => q === 0)), 'M3: the round book is kept for the chips (booth.moves) and the live book resets for the next round');
  { const cm = C.clipFor({}, mv, 1); assert.ok(cm && cm.v === 'M' && cm.say[0] === 'รอบนี้' && cm.say.includes('ฟ็อกซ์') && cm.say.includes('ถือรอ') && cm.say.includes(C.STOCK_TH[2]), 'V101.569 M2: the moves line is read aloud at 1x (names, buy, stock, shares, ถือรอ) — ' + cm.say.join(' | ')); }
  { const b5 = C.create(g, 8); C.botAct(b5, g, 2, () => R.trade(g, 2, 1, 2), R); C.botAct(b5, g, 2, () => R.trade(g, 2, 1, -1), R); C.botAct(b5, g, 3, () => R.trade(g, 3, 0, 1), R); C.botAct(b5, g, 3, () => R.trade(g, 3, 0, -1), R);
    const m5 = C.closeLines(b5, g, o, 0, R)[0];
    assert.ok(m5.en.includes('Cat +1' + I(1)) && m5.en.includes('Bear holds') && m5.k === 1, 'M1: net = bought − sold (buy 2, sell 1 → +1; buy 1, sell 1 → holds)');
    const m6 = C.closeLines(b5, g, o, 0, R)[0];
    assert.ok(m6.k === 0 && m6.en === 'All bots held this round.' && TH.test(m6.th) && KO.test(m6.ko), 'M1: nobody traded → "All bots held this round"');
    assert.ok(b5.moves.every((a) => a.every((q) => q === 0)), 'M3: a quiet round leaves no chip'); }
  { assert.equal(C.clipFor({}, mv, 2), null, 'M2 + V5: no moves voice at 2x');
    assert.equal(C.clipFor({}, mv, 4), null, 'M2 + V5: no moves voice at 4x'); }
  assert.ok(ls.some((l) => l.key === 'readUp' && l.en.includes('Fox')) && ls.some((l) => l.key === 'readKnow'), 'C2 read: Max names the bot, Mai says it looks like a cracked rule');
  assert.ok(ls.every((l) => !l.en.includes(R.sentence(g, 2)) && !RULE_NAME[g.deal[2]].test(l.en)), 'C6: a "read" line only says the bot played the stock right — no rule text');
  // a big trade: one trade worth ≥ 400 🪙 — and only one line per round
  const g2 = R.create([{ id: 'a', name: 'Fox', bot: true, level: 2 }, { id: 'b', name: 'Owl', bot: true, level: 2 }, { id: 'c', name: 'Cat', bot: true, level: 2 }, { id: 'd', name: 'Bear', bot: true, level: 2 }], 12, 4);
  const b2 = C.create(g2, 2);
  assert.equal(C.botAct(b2, g2, 0, () => R.trade(g2, 0, 1, 3), R).length, 0, 'C2: a 300 🪙 trade is not a big trade');
  const l1 = C.botAct(b2, g2, 1, () => R.trade(g2, 1, 1, 4), R);
  assert.ok(l1.length === 1 && l1[0].key === 'buy' && (l1[0].who === 'ana' || l1[0].en.includes('Owl')), 'C2: a big trade = one trade worth ≥ 400 🪙');
  assert.equal(C.botAct(b2, g2, 2, () => R.trade(g2, 2, 3, 5), R).length, 0, 'C5: at most one big-trade line per round');
  // lead change: a NEW sole leader
  const g3 = R.create([{ id: 'a', name: 'Fox', bot: true, level: 2 }, { id: 'b', name: 'Owl', bot: true, level: 2 }, { id: 'c', name: 'Cat', bot: true, level: 2 }, { id: 'd', name: 'Bear', bot: true, level: 2 }], 12, 4);
  const b3 = C.create(g3, 3); b3.lead = 0;
  g3.cash[1] = 900;
  const lc = C.closeEvents(b3, g3, o, 0).find((e) => e.type === 'lead');
  assert.ok(lc && lc.s === 1 && lc.prev === 0, 'C2: a lead change = a new sole leader in wealth');
  g3.cash[2] = 900;
  assert.ok(!C.closeEvents(b3, g3, o, 0).some((e) => e.type === 'lead' || e.type === 'leadNew'), 'C2: a tie at the top is not a lead change');
  // the shared win summary
  const g4 = R.playNight([2, 2, 2, 2], 12, 1); g4.cash = [500, 500, 500, 500]; g4.hold = g4.hold.map(() => [0, 0, 0, 0, 0, 0, 0]);
  const an = C.analysis(g4, R);
  assert.ok(an.length >= 2 && an[0].icon === '🏆' && an.every((l) => !/undefined|NaN|\{\w+\}/.test(l.en + l.th + l.ko)), 'end analysis: winner holding + movers, no gaps: ' + an.map((l) => l.en).join(' | '));
  const e4 = C.endLines(C.create(g4, 1), g4, R);
  assert.ok(e4.every((l) => l.key === 'endTie') && e4[0].en.includes('P0'), 'C2 end: equal wealth = a shared win in the summary');
}

// ---- V101.543 D1–D4 every trade called + the recap, C5 the queue (hand-made boards) ------------------------------------------------
{
  const mk = () => R.create([{ id: 'a', name: 'Fox', bot: true, level: 2 }, { id: 'b', name: 'Owl', bot: true, level: 1 }, { id: 'c', name: 'Cat', bot: true, level: 3 }, { id: 'd', name: 'Bear', bot: true, level: 2 }], 12, 5);
  const g = mk(), b = C.create(g, 11), L = (j) => C.stockLabel(R, j);
  // D2 opening bet: round 1, no price has moved yet
  const t0 = C.botAct(b, g, 0, () => R.trade(g, 0, 5, 1), R, true);
  assert.ok(t0.length === 1 && t0[0].key === 'trade' && t0[0].why[0] === 'first' && t0[0].en === 'Fox buys 1 ' + L(5).en + ' (an opening bet)', 'D1 + D2: round 1 → "an opening bet" — ' + (t0[0] && t0[0].en));
  assert.ok(t0[0].th === 'Fox ซื้อ ' + L(5).th + ' 1 หุ้น (วางเดิมพันเปิดเกม) ครับ' && t0[0].ko.startsWith('Fox: ' + L(5).ko + ' 1주 매수'), 'D1: the Thai line (ซื้อ … หุ้น (…) ครับ) and the Korean hover');
  assert.deepEqual(C.botAct(b, g, 3, () => {}, R, true), [], 'D1: a bot that does nothing says nothing');
  // a close happened: Energy +10 (the top riser), Tech −5
  g.hist.push([110, 95, 100, 100, 100, 100, 100]);
  g.hold[3][1] = 2;
  const t1 = C.botAct(b, g, 3, () => { R.trade(g, 3, 0, 2); R.trade(g, 3, 1, -1); }, R, true);
  assert.ok(t1[0].why.join() === 'chase,cut' && t1[0].en === 'Bear buys 2 ' + L(0).en + ' (chasing last round’s top riser) · sells 1 ' + L(1).en + ' (cutting a stock that just fell)', 'D2: chase (buys last close\'s top riser) + cut (sells a stock that just fell), both in one line — ' + t1[0].en);
  assert.ok(t1[0].th.includes('ขาย ' + L(1).th + ' 1 หุ้น (ตัดขายตัวที่เพิ่งร่วง)'), 'D2: the Thai why');
  const t2 = C.botAct(b, g, 0, () => R.trade(g, 0, 1, 1), R, true);
  assert.equal(t2[0].why[0], 'hunch', 'D2: a Medium bot buying a stock that fell = on a hunch');
  const t3 = C.botAct(b, g, 1, () => R.trade(g, 1, 0, 1), R, true);
  assert.equal(t3[0].why[0], 'hunch', 'D2: 🥄 Easy = on a hunch, even on the top riser');
  const RH = (pct) => Object.assign({}, R, { predict: () => ({ stock: 3, pct }) });
  assert.equal(C.botAct(b, g, 2, () => R.trade(g, 2, 3, 2), RH(9), true)[0].why[0], 'sure', 'D2: 🧠 Hard buys the stock it worked out before a rise = "sure it has read this stock"');
  assert.equal(C.botAct(b, g, 2, () => R.trade(g, 2, 3, -2), RH(-9), true)[0].why[0], 'drop', 'D2: 🧠 Hard sells it before a fall = "expects it to drop"');
  assert.equal(C.botAct(b, g, 2, () => R.trade(g, 2, 0, 1), RH(9), true)[0].why[0], 'chase', 'D2: 🧠 Hard on another stock trades like Medium');
  for (const w of Object.keys(C.WHY)) assert.ok(C.WHY[w].length === 3 && !TH.test(C.WHY[w][0]) && TH.test(C.WHY[w][1]) && KO.test(C.WHY[w][2]) && RULE_NAME.every((re) => !re.test(C.WHY[w][0])), 'D2 + C6: every why in EN / TH / KO, no rule named — ' + w);
  // D4 a big trade: Max's trade line borrows the big buy clip, Mai adds the big-trade line; small trade + recap = silent
  const gb = mk(), bb = C.create(gb, 3);
  const big = C.botAct(bb, gb, 0, () => R.trade(gb, 0, 2, 4), R, true);
  assert.ok(big.length === 2 && big[0].key === 'trade' && big[0].vkey === 'buy' && big[1].key === 'buy' && big[1].who === 'ana', 'D4: a big trade = the Max trade line (vkey buy) + Mai\'s big-trade line');
  { const cb = C.clipFor({}, big[0], 1), cm = C.clipFor({}, big[1], 1);
    assert.ok(cb.v === 'M' && cb.say[0] === 'ฟ็อกซ์' && cb.say.includes('ซื้อ') && cb.say.includes(C.STOCK_TH[2]) && cb.say.includes('สี่') && cm.v === 'F', 'V101.569 D4: the big trade is read aloud — Max: who, buy, the stock, how many; then Mai\'s big-trade line — ' + cb.say.join(' | ')); }
  assert.equal(C.clipFor({}, big[0], 2), null, 'D4 + V5: no trade voice at 2x');
  assert.ok(C.clipFor({}, t1[0], 1).say.length > 3, 'V101.569 D4: a small trade line is read aloud too');
  // D3 the recap
  const gr = mk(), br = C.create(gr, 4);
  gr.cash = [100, 520, 310, 505]; gr.hold[0][0] = 4; gr.hold[2][3] = 2;
  const o = { round: 1, pct: [9, 0, 0, -10, 0, 0, 0], from: [100, 100, 100, 100, 100, 100, 100], to: [109, 100, 100, 90, 100, 100, 100] };
  const rc = C.recapLine(br, gr, o, R), M = '−';
  assert.equal(rc.en, 'Recap: 📈 Fox +36 🪙 (4 × ' + L(0).en + ' +9%) → 1st ▲3 · 📉 Cat ' + M + '20 🪙 (2 × ' + L(3).en + ' ' + M + '10%) → 4th ▼2 · Owl → 2nd ▼1', 'D3: the biggest gainer + loser (Δ🪙, shares × %, place ▲▼) then the others whose place changed — ' + rc.en);
  assert.ok(rc.who === 'ana' && rc.th.startsWith('สรุปรอบ: 📈 Fox +36 🪙 (' + L(0).th + ' 4 หุ้น +9%) → อันดับ 1 ▲3') && rc.th.endsWith('ค่ะ') && rc.ko.startsWith('정리: 📈 Fox +36 🪙') && rc.ko.includes('1위 ▲3'), 'D3: Mai, Thai + Korean');
  assert.ok(!rc.en.includes('Bear'), 'D3: a bot whose place did not change is not listed (unless it gained / lost most)');
  const r0 = C.recapLine(br, gr, { round: 1, pct: [0, 0, 0, 0, 0, 0, 0], from: o.from, to: o.from }, R);
  assert.ok(r0.en === 'Recap: no bot’s wealth moved this close.' && TH.test(r0.th) && KO.test(r0.ko), 'D3: nobody\'s wealth moved → the no-change line');
  { const cr = C.clipFor({}, rc, 1); assert.ok(cr.v === 'F' && cr.say[0] === 'สรุปรอบ' && cr.say.includes('ฟ็อกซ์') && cr.say.includes('สามสิบหก') && cr.say.includes('อันดับ') && cr.say.at(-1) === 'ค่ะ', 'V101.569 D4: the recap is read aloud by Mai — ' + cr.say.join(' | ')); assert.equal(C.clipFor({}, rc, 2), null, 'V5: no recap voice at 2x'); }
  // C5 the queue: ≤ 8 wait, the oldest trade lines drop first
  const tr = (i) => ({ key: 'trade', who: 'pbp', i }), ev = (k) => ({ key: k, who: 'ana' });
  const q = C.sayQueue(new Array(7).fill(0).map((x, i) => tr(i)), [ev('moves'), ev('recap'), ev('up')]);
  assert.ok(q.length === 8 && q.filter((l) => l.key === 'trade').map((l) => l.i).join() === '2,3,4,5,6' && q.slice(-3).map((l) => l.key).join() === 'moves,recap,up', 'C5: ≤ 8 lines wait — the oldest trade lines drop first, the close lines stay');
  assert.equal(C.sayQueue([], new Array(9).fill(0).map((x, i) => ev('e' + i)))[0].key, 'e1', 'C5: with no trade line waiting, the oldest line drops');
  assert.equal(C.QCAP, 8, 'C5: the cap is 8');
}

// ---- signal.js in vm with a fake kit: W1 W2 W4 W5 W6 W7 W8 N1 N2 ---------------------------------------------------------------------
const SRC = fs.readFileSync(path.resolve('public/signal.js'), 'utf8');
for (const f of ['public/signal.js', 'public/signal-commentary.js']) {
  const code = fs.readFileSync(path.resolve(f), 'utf8');
  assert.ok(!/awardAct\s*\(|\bdb\s*\.\s*collection|firestore\s*\(|GameLog\s*\.\s*see/.test(code), 'N1: ' + f + ' never calls awardAct / db / Firestore / GameLog itself (the kit logs through spec.log only)');
}
// V101.531 a stand-in <audio>: play() starts, pause() holds, end() fires onended (the voiced booth player, V4 / V6 / V7)
const AUDIOS = [];
class FakeAudio { constructor() { this.paused = true; this.src = ''; this.muted = false; this.plays = []; AUDIOS.push(this); }
  play() { this.paused = false; this.plays.push(this.src.replace(/^.*\//, '')); return { then: (a) => { a && a(); return this; }, catch: () => this }; }
  pause() { this.paused = true; } end() { this.paused = true; if (this.onended) this.onended(); } }
const CLOCK = { off: 0 };   // moves Date.now() inside signal.js (a stuck <audio>, V8)
class FDate extends Date {} FDate.now = () => Date.now() + CLOCK.off;
function boot(store) {
  const spies = { record: 0, endHtml: 0, award: 0, db: 0, logs: [], views: [], duck: 0 };
  const timers = new Map(); let tid = 0;
  const ctx = {
    console, Math, Date: FDate, JSON, String, Number, Object, Array, Boolean, Error, RegExp,
    setInterval: (fn, ms) => { timers.set(++tid, { fn, ms }); return tid; },
    clearInterval: (id) => timers.delete(id), setTimeout: () => 0, clearTimeout: () => {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} }, navigator: {},
    awardAct: () => { spies.award++; }, db: { collection: () => { spies.db++; return {}; } },
    SignalRules: R, SignalCommentary: C, Audio: FakeAudio
  };
  ctx.window = ctx; ctx.self = ctx;
  let K;
  ctx.GameKit = { create: (spec) => {
    const cfg = { n: +(store.sgSeats || 4), lv: +(store.sgLevel || 2) };
    const BOTS = spec.bots;
    K = { spec, cfg, esc: (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'), tt: (...a) => a.filter(Boolean).join(' · '),
      get: (k) => store[k], put: (k, v) => { store[k] = v; }, top: (t) => '<div class="sg-top"><h3>' + t + '</h3></div>',
      endHtml: (t, inner) => { spies.endHtml++; return '<div class="sg-end">' + t + inner + '</div>'; }, endRow: () => '', record: () => { spies.record++; },
      players: () => [{ id: 'me', name: 'Me' }].concat(BOTS.slice(0, cfg.n - 1).map((b, i) => ({ id: 'bot' + (i + 1), name: b[0], px: b[1], bot: true, level: cfg.lv }))),
      name: (s, ps) => (s === 0 ? 'You' : ps[s].name), face: (s) => (s === 0 ? '<i>ME</i>' : '<i>F</i>'), seatName: (s, ps) => '<span>' + (s === 0 ? 'You' : ps[s].name) + '</span>',
      mode: () => cfg.n + 'p-l' + cfg.lv, newId: () => 'id' + Math.random(), later: () => 0, cue: () => {}, touring: () => false, duck: (on) => { spies.duck += on ? 1 : -1; }, soundOn: () => store.sgSound !== 'off',
      render: () => { const h = spec.view(K); spies.views.push(h); spies.logs.push(spec.log(K)); },
      start: (seed) => { spec.start(K, seed || 12345); K.render(); }, lobby: () => { spec.reset(K); K.render(); }, open: () => {} };
    return K;
  } };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'signal.js' });
  const SG = ctx.SG;
  const tickT = () => [...timers.values()].find((t) => t.fn.name === 'step');
  const tick = (n) => { for (let i = 0; i < n; i++) { const t = tickT(); if (!t) return; t.fn(); [...timers.values()].filter((x) => x.fn.name === 'wShow').forEach((x) => x.fn()); } };
  const vTick = () => [...timers.values()].filter((x) => x.fn.name === 'vTick').forEach((x) => x.fn());
  return { SG, K: () => K, spies, timers, tick, tickT, vTick };
}
{
  // W1 + W2 (As picked) + W7 + N1 over a whole match at 4x
  const store = { sgSeats: '6', sgLevel: '3', sgRounds: '12', sgWatchSpeed: '4' };
  const B = boot(store), SG = B.SG;
  SG.watch();
  const g = SG._g(), ui = SG._ui();
  assert.ok(ui.watch && g.n === 6 && g.players.every((p) => p.bot), 'W1: every seat is a bot — the table has exactly the picked seats, all bots');
  assert.ok(g.players.every((p) => p.name !== 'You' && p.name !== 'Me') && g.players[0].name === 'Fox', 'W1: seat 1 is a bot too — no "You"');
  assert.ok(g.players.every((p) => p.level === 3) && g.R === 12, 'W2: same options as play — bot level as picked (🥄 As picked), rounds 12');
  const h0 = B.spies.views.at(-1);
  assert.ok(!/\bYou\b/.test(h0) && !h0.includes('<i>ME</i>'), 'W1: no "You" name or my face on a watch table');
  for (let s = 0; s < 6; s++) assert.ok(h0.includes('id="sg-pf' + s + '"'), 'W7: every bot\'s portfolio is visible (seat ' + s + ')');
  assert.ok(/🪙 500 cash/.test(h0) && h0.includes('id="sg-booth"') && h0.includes('🎙️') && h0.includes('📊'), 'W7 cash + C1 the booth with both voices');
  assert.ok(!/id="sg-(buy|sell|peek)\d"/.test(h0), 'W8: no Buy / Sell / 🔍 Peek on a watch table');
  // V101.535 U1 one control row · U2 the round strip
  assert.ok(/<button[^>]*id="sg-wpause"[^>]*>\s*<svg[^>]*id="sg-ring"/.test(h0) && !/⏸ Pause<\/button>/.test(h0) && h0.includes('id="sg-sp1"') && h0.includes('id="sg-whints"'), 'U1: the ring clock IS the ⏸ / ▶ button, then the speed pill and 📜 — no full-width Pause bar');
  assert.ok(/id="sg-title"><span class="rw">Round <\/span>1\/12</.test(h0) && /id="sg-wsec">· \d+ s</.test(h0) && !h0.includes('id="sg-marks"'), 'U1: "Round n/R · s" in the row; U2 replaces the "🔔 hints 3 · 6 · 9" text');
  { const st = h0.match(/id="sg-wstrip"[^>]*>(.*?)<\/div>/)[1], dots = st.match(/<i [^>]*>/g);
    assert.equal(dots.length, 12, 'U2: R dots — 12 rounds, 12 dots');
    assert.deepEqual(dots.map((d, i) => /\bh\b/.test(d) ? i + 1 : 0).filter(Boolean), [3, 6, 9], 'U2: 🔔 on the hint rounds (25 / 50 / 75 %)');
    assert.ok(/class="c"/.test(dots[0]) && dots.slice(1).every((d) => !/\b[dc]\b/.test(d.replace(/class="[^"]*\bh\b/, ''))), 'U2: round 1 is the current (yellow) dot, none done yet'); }
  assert.equal(B.tickT().ms, 250, 'W6: 4x = 250 ms a game-second (kept as sgWatchSpeed)');
  // W8: the watcher cannot spend a bot's peek or trade
  const pk = g.peeksLeft.slice(), hd = JSON.stringify(g.hold);
  SG.peek(0); SG.buy(0); SG.sell(0);
  assert.deepEqual([g.peeksLeft, JSON.stringify(g.hold)], [pk, hd], 'W8: no peeking for a bot — SG.peek / buy / sell do nothing in watch mode');
  SG.hints();
  assert.ok(ui.sheet && B.spies.views.at(-1).includes('the shared hints') && !/id="sg-speek\d"(?![^>]*disabled)/.test(B.spies.views.at(-1)), 'W8: the 📜 sheet shows the shared hints only (its 🔍 buttons disabled)');
  const l0 = ui.left; B.tick(5);
  assert.equal(ui.left, l0, 'W8: the open sheet pauses the clock, as in play');
  SG.sheetEnd();
  // W4: no read-break tap — the close and the break last 3 game-seconds each
  B.tick(ui.left);
  assert.equal(ui.phase, 'close', 'the round closes on the clock');
  B.tick(2); assert.equal(ui.phase, 'close'); B.tick(1);
  assert.equal(ui.phase, 'read', 'W4: the close lasts 3 game-seconds');
  { const hc = B.spies.views.at(-1), traded = ui.booth.moves.map((a) => a.some((q) => q)).filter(Boolean).length;
    assert.ok(ui.log.concat(ui.q).some((l) => l.key === 'moves') || ui.q.some((l) => l.key === 'moves'), 'M1: the close queues the moves line');
    assert.equal((hc.match(/id="sg-mv\d"/g) || []).length, traded, 'M3: through the close every bot that traded shows its chip (' + traded + ')');
    assert.ok(/class="d"/.test(hc.match(/id="sg-wstrip"[^>]*>(.*?)<\/div>/)[1]), 'U2: the closed round turns green'); }
  B.tick(2); assert.equal(ui.phase, 'read'); B.tick(1);
  assert.ok(ui.phase === 'trade' && g.r === 1, 'W4: the break lasts 3 game-seconds, then the next round starts by itself (no ▶ Next round)');
  assert.ok(!/id="sg-mv\d"/.test(B.spies.views.at(-1)), 'M3: the chips clear when the next round starts');
  // W5 pause: clock, bots, prices, commentary frozen — in the trade phase and in the close
  B.tick(3);
  SG.pause();
  { const hp = B.spies.views.at(-1);
    assert.ok(/class="sg-wbar pz"/.test(hp) && hp.includes('id="sg-wpz">⏸ Paused') && /class="sg-ring hold pz"/.test(hp) && />▶<\/text>/.test(hp) && /aria-label="Resume"/.test(hp), 'U1: paused = ▶ in a blinking yellow ring, a yellow edge on the row and a small "⏸ Paused" tag'); }
  const snap = JSON.stringify([ui.left, g.hist, g.cash, g.hold, ui.log.length, ui.q.length, ui.phase]);
  B.tick(40);
  assert.equal(JSON.stringify([ui.left, g.hist, g.cash, g.hold, ui.log.length, ui.q.length, ui.phase]), snap, 'W5: ⏸ freezes the clock, the bots, the prices and the commentary');
  // W6 speed while paused
  SG.speed(1);
  assert.ok(ui.paused && B.tickT().ms === 1000 && store.sgWatchSpeed === '1', 'W6: the speed can change while paused (1x = 1000 ms), kept as sgWatchSpeed');
  SG.speed(2); assert.equal(B.tickT().ms, 500, 'W6: 2x = 500 ms a game-second');
  SG.pause();
  B.tick(1); assert.equal(ui.left, JSON.parse(snap)[0] - 1, 'W5: ▶ Resume goes on from the same second');
  SG.speed(4);
  // the whole match to the end
  for (let i = 0; i < 2000 && ui.phase !== 'end'; i++) B.tick(1);
  assert.equal(ui.phase, 'end', 'the watch match runs to the end by itself');
  const he = B.spies.views.at(-1);
  assert.ok(he.includes('id="sg-wagain"') && he.includes('id="sg-wlobby"') && he.includes('id="sg-ruls"') && he.includes('id="sg-pod"') && he.includes('id="sg-booth"'), 'the end: podium, the booth summary, the 7 rules, ⬅ Lobby · 👀 Watch again');
  assert.ok(ui.log.length > 12 && ui.log.some((l) => l.key === 'start') && ui.log.slice(-2).every((l) => /^end/.test(l.key)), 'C2: the booth spoke from the opening to the end summary');
  assert.ok(B.spies.logs.length > 50 && B.spies.logs.every((x) => x === null), 'N1: log() is null on every render, including the end page — no game_plays row, no Top 5 / Top 3');
  assert.deepEqual([B.spies.record, B.spies.award, B.spies.db, B.spies.endHtml], [0, 0, 0, 0], 'N1 + N2: no K.record (sgStats), no awardAct, no db write, no 🏆 Top 5 end board');
  assert.equal(store.sgStats, undefined, 'N2: watching does not touch the "🏆 won X of Y at this table" stats');
  // ⬅ Lobby, then ▸ Start = a normal play game again (the watch flag does not stick)
  B.K().lobby(); B.K().start(77);
  assert.ok(!SG._ui().watch && SG._g().players[0].bot === false && B.spies.logs.at(-1) !== null, 'after watching, ▸ Start is a normal scored play game (log() back on)');
}
{
  // W2 🎲 Mixed at every table size
  for (let n = 4; n <= 10; n++) {
    const store = { sgSeats: String(n), sgLevel: '1', sgRounds: '16', sgWatchMix: '1' };
    const B = boot(store); B.SG.watch();
    const g = B.SG._g();
    assert.ok(g.n === n && g.R === 16 && [1, 2, 3].every((l) => g.players.some((p) => p.level === l)), 'W2: 🎲 Mixed has Easy, Medium and Hard at a table of ' + n + ' (kept as sgWatchMix)');
    assert.equal(new Set(g.players.map((p) => p.name)).size, n, 'W1: ' + n + ' different bots (the 10th is Yak)');
  }
  const B = boot({ sgSeats: '5', sgLevel: '2' }); B.SG.wmix(1);
  assert.equal(B.K().get('sgWatchMix'), '1', 'W2: the 🎲 Mixed pick is kept');
}
{
  // ---- V101.569 🔊 the whole booth read aloud (docs/features/signal-watch.md V2–V5) ------------------------------------------
  // V2 numbers in Thai words, one piece per place
  assert.deepEqual([0, 7, 11, 21, 40, 101, 134, 1240, 35000].map((n) => C.thaiNum(n).join('|')),
    ['ศูนย์', 'เจ็ด', 'สิบเอ็ด', 'ยี่สิบเอ็ด', 'สี่สิบ', 'หนึ่งร้อย|เอ็ด', 'หนึ่งร้อย|สามสิบสี่', 'หนึ่งพัน|สองร้อย|สี่สิบ', 'สามหมื่น|ห้าพัน'], 'V2: numbers are read as Thai words (หมื่น · พัน · ร้อย · 1–99 pieces)');
  // V2 a line is read as it reads: names, stocks, numbers, signs, ▲▼
  assert.deepEqual(C.speech('ระฆังดังแล้วครับ สำหรับ Fox · Owl · Cat · Bear!', 'pbp'), ['ระฆังดังแล้วครับ สำหรับ', 'ฟ็อกซ์', 'อาวล์', 'แคท', 'แบร์'], 'V2: the opening names every bot (the screenshot line, owner 2026-12-20); ครับ is not said twice');
  assert.deepEqual(C.speech('บอท 4 ตัว กฎลับชุดเดียวกัน ใครถอดได้ก่อน คนนั้นคุมเกมค่ะ', 'ana'), ['บอท', 'สี่', 'ตัว กฎลับชุดเดียวกัน ใครถอดได้ก่อน คนนั้นคุมเกมค่ะ'], 'V2: Mai reads the count too');
  assert.deepEqual(C.speech('ปิดรอบ 3 ✈️ ท่องเที่ยว พุ่ง 12% เป็น 134 🪙 ครับ!', 'pbp'), ['ปิดรอบ', 'สาม', 'ท่องเที่ยว', 'พุ่ง', 'สิบสอง', 'เปอร์เซ็นต์', 'เป็น', 'หนึ่งร้อย', 'สามสิบสี่', 'เหรียญ', 'ครับ'], 'V2: the round, the stock word, % and 🪙 are spoken');
  assert.deepEqual(C.speech('รอบนี้: Fox +1✈️ −2⚡ · Owl ถือรอ', 'pbp'), ['รอบนี้', 'ฟ็อกซ์', 'ซื้อ', 'ท่องเที่ยว', 'หนึ่ง', 'ขาย', 'พลังงาน', 'สอง', 'อาวล์', 'ถือรอ', 'ครับ'], 'V2: a moves chip +1✈️ reads "ซื้อ ท่องเที่ยว หนึ่ง"; Max ends with ครับ when the line has none');
  assert.deepEqual(C.speech('📍 วิเคราะห์ช่วง 50%: 💻 เทคโนโลยี +18% จากตอนเปิด · 🍜 อาหาร −7% · คำใบ้กฎ (อังกฤษ): “Rises after a fall”', 'ana'),
    ['วิเคราะห์ช่วง', 'ห้าสิบ', 'เปอร์เซ็นต์', 'เทคโนโลยี', 'บวก', 'สิบแปด', 'เปอร์เซ็นต์', 'จากตอนเปิด', 'อาหาร', 'ลบ', 'เจ็ด', 'เปอร์เซ็นต์', 'ดูคำใบ้กฎบนจอค่ะ'], 'V2: the 📍 check is read; the English rule clue is not (Mai points to the screen)');
  assert.deepEqual(C.speech('Zed ขึ้นนำ', 'pbp'), ['บอท', 'ขึ้นนำ', 'ครับ'], 'V2: a name the voice does not know is read as "บอท"');
  assert.deepEqual(C.speech('Yak ขึ้นนำ', 'pbp'), ['แยค', 'ขึ้นนำ', 'ครับ'], 'V2: Yak, the 10th seat of a full table, is read by name');
  assert.deepEqual(C.speech('ขึ้น 12.5% ครับ', 'pbp'), ['ขึ้น', 'สิบสอง', 'จุด', 'ห้า', 'เปอร์เซ็นต์', 'ครับ'], 'V2: a decimal reads สิบสอง · จุด · ห้า');
  assert.deepEqual(C.speech('Fox “x”', 'pbp'), ['ฟ็อกซ์', 'ดูคำใบ้กฎบนจอครับ'], 'V2: quoted text in a Max line → his own clue piece (M), never Mai\'s');
  { const PJ0 = JSON.parse(fs.readFileSync(path.resolve('public/signal-booth-voice/pieces.json'), 'utf8')), TT = [];
    for (const k of Object.keys(C.T)) for (const w of Object.keys(C.T[k])) C.T[k][w].forEach((t) => TT.push(t[1]));
    Object.keys(C.WHY).forEach((w) => TT.push(C.WHY[w][1]));
    assert.ok(TT.concat(PJ0.M, PJ0.F).every((t) => !t.includes('คืน')), 'V2: no booth line or voice piece says "คืน" (owner rule, any sense)'); }
  // V3 the pieces on disk: pieces.json lists them, every file is there, Max = M (Niwat), Mai = F (Premwadee)
  const PJ = JSON.parse(fs.readFileSync(path.resolve('public/signal-booth-voice/pieces.json'), 'utf8'));
  assert.ok(PJ.M.length > 150 && PJ.F.length > 150, 'V3: pieces.json lists the pieces of both voices');
  for (const v of ['M', 'F']) {
    const have = new Set(fs.readdirSync(path.resolve('public/signal-booth-voice', v)));
    PJ[v].forEach((t) => assert.ok(have.has(C.pieceId(t) + '.mp3') && fs.statSync(path.resolve('public/signal-booth-voice', v, C.pieceId(t) + '.mp3')).size > 600, 'V3: the piece file is there — ' + v + '/' + C.pieceId(t) + '.mp3 «' + t + '»'));
    assert.equal(have.size, PJ[v].length, 'V3: no piece file is left over in ' + v + '/');
  }
  assert.ok(fs.readdirSync(path.resolve('public/signal-booth-voice')).every((f) => !/^[MF]\d\d\.mp3$/.test(f)), 'V3: the 36 fixed reaction clips are gone (every line is read now)');
  // V3 every line of many seeded matches (4–10 bots, 12–24 rounds) can be spoken from the pieces on disk
  {
    const has = { M: new Set(PJ.M), F: new Set(PJ.F) }, NM = Object.keys(C.NAME_TH);
    let lines = 0, spoken = 0;
    for (let seed = 501; seed <= 560; seed++) {
      const n = 4 + (seed % 7), lv = C.mixLevels(n, R.rng(seed));
      const g = R.create(lv.map((l, i) => ({ id: 'b' + i, name: NM[i % NM.length], bot: true, level: l })), R.ROUNDS[seed % R.ROUNDS.length], seed);
      const booth = C.create(g, seed), say = (ls) => ls.forEach((ln) => {
        lines++; const c = C.clipFor({}, ln, 1);
        assert.ok(c && c.say.length, 'V3: at 1x every booth line is voiced — ' + ln.key + '.' + ln.who);
        assert.equal(c.v, ln.who === 'pbp' ? 'M' : 'F', 'V3: Max reads with M pieces, Mai with F pieces');
        c.say.forEach((t) => assert.ok(has[c.v].has(t), 'V3: piece recorded — ' + c.v + ' «' + t + '» in «' + ln.th + '»'));
        spoken++;
      });
      say(C.startLines(booth, g));
      const order = R.rng(seed + 991);
      while (!g.over) {
        g.players.map((p, s) => s).sort(() => order() - 0.5).forEach((s) => say(C.botAct(booth, g, s, () => R.botTrades(g, s, () => R.rand(g)), R, true)));
        const before = R.revealLevel(g), o = R.close(g), rv = R.revealLevel(g) > before;
        say(C.closeLines(booth, g, o, rv ? 25 * (R.revealLevel(g) - 1) : 0, R));
      }
      say(C.endLines(booth, g, R));
    }
    assert.ok(lines > 1000 && spoken === lines, 'V3: ' + spoken + ' of ' + lines + ' booth lines spoken');
  }
  // V5 the speed filter
  const KALL = Object.keys(C.T).concat(['moves', 'trade', 'recap', 'check']);
  for (const k of KALL) {
    assert.ok(C.voiced(k, 1), 'V5: at 1x every line is voiced — ' + k);
    assert.equal(C.voiced(k, 2), !['buy', 'sell', 'moves', 'trade', 'recap', 'check'].includes(k), 'V5: at 2x the trade lines, the recap and the check are not voiced — ' + k);
    assert.equal(C.voiced(k, 4), ['start', 'lead', 'leadNew', 'end', 'endTie'].includes(k), 'V5: at 4x only the opening, lead changes and the end — ' + k);
  }
  // V4 the queue
  const cl = (id, end) => ({ id, end: !!end });
  let q = []; ['a', 'b', 'c', 'd', 'e'].forEach((id) => { q = C.voiceQueue(q, cl(id)); });
  assert.deepEqual(q.map((c) => c.id), ['d', 'e'], 'V4: at most 2 lines wait, the oldest waiting drops');
  q = C.voiceQueue(C.voiceQueue([], cl('end.pbp', 1)), cl('end.ana', 1)); q = C.voiceQueue(q, cl('up.pbp'));
  assert.deepEqual(q.map((c) => c.id), ['end.pbp', 'end.ana'], 'V4: the end lines never drop');
  assert.equal(C.voiceQueue(q, null), q, 'V4: a line with no voice leaves the queue alone');

  // the player (signal.js) on the stand-in <audio>: a line = its pieces back to back
  AUDIOS.length = 0;
  const store = { sgSeats: '6', sgLevel: '2', sgRounds: '12', sgWatchSpeed: '1' };
  const B = boot(store), SG = B.SG;
  B.K().start(55);
  for (let i = 0; i < 60; i++) B.tick(1);
  assert.equal(SG._voice().log.length, 0, 'V1: watch mode only — a play game starts no voice');
  SG.watch();
  const el = AUDIOS[0];
  const endLine = () => { const id = SG._voice().cur.join('|'); for (let n = 0; n < 99 && SG._voice().on && SG._voice().cur.join('|') === id; n++) el.end(); };
  let v = SG._voice();
  assert.ok(el && v.on && v.log[0] === 'start.pbp' && v.piece === 0 && el.src.endsWith('signal-booth-voice/M/' + C.pieceId(v.cur[0]) + '.mp3'), 'V3 / V8: the opening line starts Max reading it at once (inside the 👀 tap), first piece «' + v.cur[0] + '»');
  assert.ok(v.cur.length >= 4 && SG._g().players.some((p) => v.cur.includes(C.NAME_TH[p.name] || 'บอท')), 'V2: Max reads the line with the bots\' names — ' + v.cur.join(' | '));
  assert.equal(AUDIOS.length, 1, 'V8: one reused <audio> for every piece (the tap unlocked it)');
  assert.equal(B.spies.duck, 1, 'V7: the music ducks while a line is read');
  el.end(); v = SG._voice();
  assert.ok(v.on && v.piece === 1 && el.src.endsWith('/M/' + C.pieceId(v.cur[1]) + '.mp3'), 'V3: the next piece plays when one ends');
  B.tick(1); v = SG._voice();
  assert.ok(v.on && v.log.length === 1 && SG._ui().q[0] && SG._ui().q[0].who === 'ana' && SG._ui().q[0].key === 'start', 'V4: one voice at a time — Mai\'s opening line waits until Max has finished');
  { const l0 = SG._ui().left; B.tick(4); assert.ok(SG._ui().left === l0 && SG._voice().on, 'V10: at 1x the clock, the bots and the prices wait while the booth is reading'); }
  endLine(); v = SG._voice();
  assert.ok(v.on && v.log.at(-1) === 'start.ana' && el.src.includes('/F/') && SG._ui().say.ana && SG._ui().say.ana.key === 'start', 'V4: as Max ends, Mai\'s line shows and she reads it (F pieces)');
  SG.pause(); B.vTick();
  assert.ok(el.paused && SG._voice().on, 'V6: ⏸ Pause pauses the line');
  for (let i = 0; i < 5; i++) { B.tick(1); B.vTick(); }
  assert.ok(el.paused && SG._voice().on && SG._voice().log.length === 2, 'V6: while paused nothing new starts');
  SG.pause(); B.vTick();
  assert.ok(SG._voice().on && !el.paused, 'V6: ▶ Resume goes on with the same line');
  { // V6 ⏸ while a piece is still loading: play() is refused (AbortError) — the line stays and goes on after ▶
    const id0 = SG._voice().log.at(-1), play0 = el.play;
    el.play = function () { this.paused = true; return { then: () => this, catch: (f) => { f({ name: 'AbortError' }); return this; } }; };
    if (SG._voice().cur.length > SG._voice().piece + 1) el.end();
    el.play = play0;
    assert.ok(SG._voice().on && SG._voice().log.at(-1) === id0, 'V6: a piece refused with AbortError (⏸ while loading) keeps the line');
    B.vTick(); assert.ok(SG._voice().on && !el.paused, 'V6: the watcher plays the refused piece again');
  }
  { // V8 a stuck <audio> (no ended, no error) ends its line after VOICE_HOLD; the voice does not die for the match
    const id0 = SG._voice().log.at(-1), n0 = SG._voice().log.length;
    CLOCK.off += 31000; B.vTick();
    assert.ok(SG._voice().log.length > n0 || !SG._voice().on, 'V8: a line stuck > 30 s ends (' + id0 + ')');
    for (let i = 0; i < 90 && SG._voice().log.length === n0; i++) { B.tick(1); B.vTick(); }
    assert.ok(SG._voice().log.length > n0, 'V8: after a stuck line the next lines still play');
  }
  endLine(); B.vTick();
  store.sgSound = 'off';
  for (let i = 0; i < 40; i++) { B.tick(1); B.vTick(); }
  v = SG._voice();
  assert.ok(!v.on && v.q.length === 0, 'V7: 🔇 = silent — nothing plays, nothing queues');
  store.sgSound = 'on';
  // to the end at 1x, each line read to its end at every tick: EVERY line that shows is read (owner "ยังพากย์ไม่เต็มระบบ")
  const shown0 = SG._ui().log.length, voiced0 = SG._voice().log.length;
  let shownLog = SG._ui().log.slice(), heardN = 0;
  for (let i = 0; i < 4000 && SG._ui().phase !== 'end'; i++) { B.tick(1); B.vTick(); while (SG._voice().on) { endLine(); B.vTick(); } }
  for (let i = 0; i < 9; i++) { while (SG._voice().on) endLine(); B.vTick(); }
  v = SG._voice();
  const shown = SG._ui().log.length - shown0, said = v.log.length - voiced0;
  assert.ok(shown > 30, 'the match shows its lines (' + shown + ')');
  assert.ok(said >= shown, 'V3: every booth line that shows is read aloud at 1x (' + said + ' read · ' + shown + ' shown)');
  assert.ok(v.log.some((x) => x === 'trade.pbp') && v.log.some((x) => x === 'recap.ana') && v.log.some((x) => x === 'moves.pbp'), 'V3: the trade, moves and recap lines are read too');
  const tail = v.log.slice(-2);
  assert.ok(/^end(Tie)?\.pbp$/.test(tail[0]) && /^end(Tie)?\.ana$/.test(tail[1]), 'V4: the end lines always play — Max\'s call, then Mai\'s summary (' + tail.join(' ') + ')');
  assert.equal(B.spies.duck, 0, 'V7: the music comes back up after the last line');
  // V6 leaving stops the voice
  SG.watch(); assert.ok(SG._voice().on, 'a new watch match speaks again');
  B.K().lobby(); v = SG._voice();
  assert.ok(!v.on && v.q.length === 0 && el.paused && B.spies.duck === 0, 'V6: ⬅ Lobby stops the voice and clears the queue');
  SG.watch(); B.tick(1); B.K().spec.onClose(B.K());
  assert.ok(!SG._voice().on && SG._voice().q.length === 0 && el.paused, 'V6: ✕ stops the voice and clears the queue');
  // V10 at 2x the clock never waits for the voice
  store.sgWatchSpeed = '2'; SG.watch();
  { const l0 = SG._ui().left; assert.ok(SG._voice().on, 'the 2x opening is read'); B.tick(1);
    assert.ok(SG._voice().log.length === 1 && SG._ui().say.ana && SG._ui().say.ana.key === 'start', 'V4: at 2x the text never waits for the voice — Mai\'s line shows while Max still reads');
    B.tick(2); assert.ok(SG._ui().left < l0, 'V10: at 2x the clock goes on while a line is read'); }
  B.K().lobby();
  // V4 1x → 4x mid-line: the line and the waiting clips the new speed does not read drop
  store.sgWatchSpeed = '1'; SG.watch();
  const k1 = () => SG._voice().log.at(-1).split('.')[0];
  for (let i = 0; i < 400 && !(SG._voice().on && !C.voiced(k1(), 4)); i++) { if (SG._voice().on) endLine(); B.tick(1); B.vTick(); }
  { const k = SG._voice().log.at(-1); assert.ok(SG._voice().on && !C.voiced(k1(), 4), 'a 1x-only line is being read (' + k + ')');
    SG.speed(4); const v4 = SG._voice();
    assert.ok((!v4.on || v4.log.at(-1) !== k) && v4.q.every((id) => C.voiced(id.split('.')[0], 4)), 'V4: switching to 4x stops the 1x-only line and drops the waiting clips 4x does not read (' + k + ' → ' + v4.q.join(' ') + ')'); }
  B.K().lobby();
  // V5 at 4x: only the opening, lead changes and the end
  store.sgWatchSpeed = '4'; SG.watch();
  const from4 = SG._voice().log.length - 1;
  for (let i = 0; i < 4000 && SG._ui().phase !== 'end'; i++) { B.tick(1); while (SG._voice().on) endLine(); B.vTick(); }
  for (let i = 0; i < 9; i++) { while (SG._voice().on) endLine(); B.vTick(); }
  const l4 = SG._voice().log.slice(from4);
  assert.ok(l4.length >= 3 && l4.every((id) => /^(start|lead|leadNew|end|endTie)\./.test(id)), 'V5: at 4x only the opening, lead changes and the end are voiced (' + l4.join(' ') + ')');
}
console.log('signal-commentary-check: all passed');
