// V101.529 📈 Signal Market · 👀 Watch bots + 🎙️ commentary (docs/features/signal-watch.md), no browser. Each assert's message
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
      if (booth) { const l = C.botAct(booth, g, s, f, R); big.push(...l); } else f();
    });
    out.perRound.push(big.length);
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
      assert.ok(c.l.length <= 4, 'C5: at most 4 lines per close — the booth never floods');
      if (c.hint) assert.ok(c.l.some((l) => l.key === 'hint'), 'C2: the 25 / 50 / 75 % hints are called at the close that opens them');
      const mv = c.l.find((l) => ['up', 'down'].includes(l.key));
      if (mv) {
        const big = Math.max(...c.o.to.map((x, j) => Math.abs(x - c.o.from[j])));
        assert.ok(c.o.to.some((x, j) => Math.abs(x - c.o.from[j]) === big && mv.en.includes(R.STOCKS[j].name)), 'C2: the close line names the biggest mover');
      }
    });
    for (const l of a.lines) {
      fired.add(l.key); n++;
      assert.ok(!/\{\w+\}/.test(l.en + l.th + l.ko), 'C3: no unfilled placeholder in a live line');
      assert.ok(RULE_TEXT.every((t) => !l.en.includes(t)) && RULE_NAME.every((re) => !re.test(l.en)) && RULE_ICON.every((ic) => !l.en.includes(ic)), 'C6: the hidden rule is never named during the game: ' + l.en);
      if (l.key === 'readUp' || l.key === 'readDn') reads++;
      if (l.key === 'hint') hintSeen++;
    }
    // the end summary names the real winner and the margin
    const w = R.wealth(a.g), ends = a.lines.slice(-2), win = a.g.over.win;
    if (win.length === 1) assert.ok(ends[0].en.includes(a.g.players[win[0]].name) && String(ends[0].en + ends[1].en).length > 0, 'C2 end: the summary names the winner');
    assert.ok(ends.every((l) => l.key === (win.length > 1 ? 'endTie' : 'end')), 'C2 end: the summary closes the booth');
    if (win.length === 1) { const o2 = w.slice().sort((x, y) => y - x); assert.ok(ends.some((l) => l.en.includes(String(o2[0] - o2[1])) || l.en.includes(String(o2[0]))), 'C2 end: winner wealth / margin are real numbers'); }
  }
  for (const k of ['start', 'up', 'down', 'calm', 'hint', 'buy', 'sell', 'lead', 'leadNew', 'readUp', 'readDn', 'readKnow', 'readLuck', 'end'])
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
  const e4 = C.endLines(C.create(g4, 1), g4, R);
  assert.ok(e4.every((l) => l.key === 'endTie') && e4[0].en.includes('P0'), 'C2 end: equal wealth = a shared win in the summary');
}

// ---- signal.js in vm with a fake kit: W1 W2 W4 W5 W6 W7 W8 N1 N2 ---------------------------------------------------------------------
const SRC = fs.readFileSync(path.resolve('public/signal.js'), 'utf8');
for (const f of ['public/signal.js', 'public/signal-commentary.js']) {
  const code = fs.readFileSync(path.resolve(f), 'utf8');
  assert.ok(!/awardAct\s*\(|\bdb\s*\.\s*collection|firestore\s*\(|GameLog\s*\.\s*see/.test(code), 'N1: ' + f + ' never calls awardAct / db / Firestore / GameLog itself (the kit logs through spec.log only)');
}
function boot(store) {
  const spies = { record: 0, endHtml: 0, award: 0, db: 0, logs: [], views: [] };
  const timers = new Map(); let tid = 0;
  const ctx = {
    console, Math, Date, JSON, String, Number, Object, Array, Boolean, Error, RegExp,
    setInterval: (fn, ms) => { timers.set(++tid, { fn, ms }); return tid; },
    clearInterval: (id) => timers.delete(id), setTimeout: () => 0, clearTimeout: () => {},
    document: { getElementById: () => null, querySelectorAll: () => [] }, navigator: {},
    awardAct: () => { spies.award++; }, db: { collection: () => { spies.db++; return {}; } },
    SignalRules: R, SignalCommentary: C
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
      mode: () => cfg.n + 'p-l' + cfg.lv, newId: () => 'id' + Math.random(), later: () => 0, cue: () => {}, touring: () => false, duck: () => {},
      render: () => { const h = spec.view(K); spies.views.push(h); spies.logs.push(spec.log(K)); },
      start: (seed) => { spec.start(K, seed || 12345); K.render(); }, lobby: () => { spec.reset(K); K.render(); }, open: () => {} };
    return K;
  } };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'signal.js' });
  const SG = ctx.SG;
  const tickT = () => [...timers.values()].find((t) => t.fn.name === 'step');
  const tick = (n) => { for (let i = 0; i < n; i++) { const t = tickT(); if (!t) return; t.fn(); [...timers.values()].filter((x) => x.fn.name === 'wShow').forEach((x) => x.fn()); } };
  return { SG, K: () => K, spies, timers, tick, tickT };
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
  B.tick(2); assert.equal(ui.phase, 'read'); B.tick(1);
  assert.ok(ui.phase === 'trade' && g.r === 1, 'W4: the break lasts 3 game-seconds, then the next round starts by itself (no ▶ Next round)');
  // W5 pause: clock, bots, prices, commentary frozen — in the trade phase and in the close
  B.tick(3);
  SG.pause();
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
console.log('signal-commentary-check: all passed');
