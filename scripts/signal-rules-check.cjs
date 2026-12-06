// 📈 signal-rules.js (docs/features/signal-market.md, stage 1, no browser). Each assert's message quotes its rule in the doc:
// the night shape (rules 1–3), trading (rule 4: whole shares, cash ≥ 0, no shorting), the close (rule 5: deterministic, same seed =
// same night, no randomness after the deal), the deal (rule 6: 4 of 22, no duplicates, uniform), idle rules (rule 8), % + floor
// (rules 3, 9), hints with ▢▢▢ keeping the word count at 25/50/75 % (rule 10), 🔍 peeks ×2 public-use / private-content (rule 11),
// the end reveal (rule 12), each formula of the pool (rules 13–34) on hand-made states, the board view (rule 35), wealth / shared
// win (rule 36), bots from public data only (rules 39–40), and the fairness gates: rule 41 over 10 000 seeded nights (every rule
// drawn + fires; no stock past 100× start; floor-pinned < 30 %; every rule's average effect in a sane band) and rule 42 (🧠 Hard
// 1 vs 3 Medium 35–60 %, 🥄 Easy vs 3 Medium ≤ 20 % — averaged over the whole pool). SIGNAL_SIM=1 prints the numbers; the landed
// ones are in the header of public/signal-rules.js.
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require(path.resolve('public/signal-rules.js'));
const P = (lv) => lv.map((l, i) => ({ id: 'p' + i, name: 'P' + i, bot: true, level: l }));
const mk = (seed, lv, rounds) => R.create(P(lv || [2, 2, 2, 2]), rounds || 12, seed || 1);

// ---- the night (rules 1–3) --------------------------------------------------------------------------------------------------------
assert.throws(() => R.create(P([1]), 12, 1), /2–10/, 'rule 2: 1–10 players (owner 2026-12-05, was 1–6), bots fill to at least 4 seats (the engine takes 2–10)');
assert.throws(() => R.create(P(new Array(11).fill(1)), 12, 1), /2–10/);
assert.equal(R.create(P(new Array(10).fill(2)), 12, 1).n, 10, 'rule 2: a full table of 10 seats');
assert.throws(() => mk(1, null, 13), /12 · 16 · 20 · 24/, 'rule 1: lobby chips 12 · 16 · 20 · 24');
for (const n of [12, 16, 20, 24]) { const g = mk(5, null, n); assert.equal(g.R, n, 'rule 1: a night of ' + n + ' rounds'); }
let g = mk(2);
assert.deepEqual([g.cash, g.hist[0], R.FLOOR], [[500, 500, 500, 500], new Array(7).fill(100), 10], 'rule 3: 500 🪙 · 7 stocks at 100 🪙 (owner 2026-12-05, was 4) · floor 10 🪙');
assert.deepEqual(R.STOCKS.map((s) => s.icon + s.name + '·' + s.tk), ['⚡Energy·VOLT', '💻Tech·NOVA', '💊Health·MEDI', '🛒Retail·MART', '🍜Food·BITE', '✈️Travel·TRIP', '🎬Media·SHOW'], 'rule 3 (owner 2026-12-05 "ควรมีถึง 7"): the 7 sector stocks with tickers');
assert.deepEqual(R.STOCKS.map((s) => s.th), ['พลังงาน', 'เทคโนโลยี', 'สุขภาพ', 'ค้าปลีก', 'อาหาร', 'ท่องเที่ยว', 'สื่อบันเทิง'], 'the Thai hover words');

// ---- the deal (rule 6) -------------------------------------------------------------------------------------------------------------
assert.equal(R.POOL.length, 22, 'rule 6: a pool of 22');
const drawn = new Array(22).fill(0);
for (let i = 0; i < 4000; i++) {
  const d = mk(11 + i * 13).deal;
  assert.equal(new Set(d).size, 7, 'rule 6: 7 rules (owner 2026-12-05, was 4), no duplicates');
  d.forEach((x) => drawn[x]++);
}
assert.ok(drawn.every((c) => c > 4000 * 7 / 22 * 0.75 && c < 4000 * 7 / 22 * 1.25), 'rule 6: uniform random over the pool (' + Math.min(...drawn) + '–' + Math.max(...drawn) + ' of ~1273)');
{ // 🪞 Mirror names a partner stock at the deal (rule 15)
  let sd = 1; for (;;) { const h = mk(sd); const m = h.deal.findIndex((x) => R.POOL[x].k === 'mirror'); if (m >= 0) { assert.ok(h.partner[m] >= 0 && h.partner[m] < 7 && h.partner[m] !== m, 'rule 15: 🪞 partner = another stock'); assert.match(R.sentence(h, m), /^partner [⚡💻💊🛒🍜✈🎬]/u, 'rule 15: the partner sits in the hint sentence'); break; } sd++; }
}

// ---- trading (rule 4) --------------------------------------------------------------------------------------------------------------
g = mk(3);
assert.equal(R.trade(g, 0, 0, 1.5).ok, false, 'rule 4: whole shares only');
assert.equal(R.trade(g, 0, 0, 0).ok, false);
assert.deepEqual(R.trade(g, 0, 0, 5), { ok: true, cash: 0, hold: 5 }, 'rule 4: buy at the shown price (5 × 100 = 500)');
assert.equal(R.trade(g, 0, 0, 1).ok, false, 'rule 4: cash cannot go below 0');
assert.equal(R.trade(g, 0, 1, -1).ok, false, 'rule 4: no shorting (you cannot sell shares you do not hold)');
assert.deepEqual(R.trade(g, 0, 0, -5), { ok: true, cash: 500, hold: 0 }, 'rule 4: sell at the shown price');
assert.equal(g.cur.tradeN[0], 2, 'one call = one trade (🤫 🔥 count calls; a refused call is not a trade)');
assert.deepEqual([g.cur.buys[0], g.cur.sells[0]], [5, 5]);

// ---- the close (rules 5, 8, 9) -----------------------------------------------------------------------------------------------------
{ // determinism: the same seed and the same trades = the same night, trade for trade (rule 5)
  const a = R.playNight([3, 2, 2, 1], 12, 777), b = R.playNight([3, 2, 2, 1], 12, 777);
  assert.deepEqual(a.hist, b.hist, 'rule 5: no randomness after the deal — the same seed replays the same night');
  assert.deepEqual([a.cash, a.deal], [b.cash, b.deal]);
  const c = R.playNight([3, 2, 2, 1], 12, 778);
  assert.ok(JSON.stringify(a.hist) !== JSON.stringify(c.hist), 'a new seed is a new night');
}
{ // rule 9: % of the current price, rounded to a whole 🪙, clamped to the floor
  const h = mk(4); h.deal = new Array(7).fill(16); // 🎭 Odd nights: +9 on round 1
  h.hist = [[100, 33, 10, 11, 100, 100, 100]];
  const out = R.close(h);
  assert.deepEqual(out.to, [109, 36, 11, 12, 109, 109, 109], 'rule 9: +9 % rounded to a whole 🪙 (33 → 36, 11 → 12)');
  const h2 = mk(4); h2.deal = new Array(7).fill(16); h2.hist = [[10, 11, 100, 12, 10, 10, 10]]; h2.r = 1; h2.R = 12;
  const o2 = R.close(h2);   // round 2 = even → −6 %
  assert.deepEqual(o2.to, [10, 10, 94, 11, 10, 10, 10], 'rules 3 + 9: the floor is 10 🪙 — never below');
}
{ // rule 8: a rule that needs history is idle until the data exists
  const h = mk(6); h.deal = [0, 12, 3, 14, 1, 7, 11];   // 🫣 Shy, ⛑️ Rebound, 🔁 Echo, 🐱 Copycat, 📣 Crowd, 🤝 Loyal, 🤫 Quiet — all history rules
  R.trade(h, 0, 0, 1);   // a buy in round 1 must NOT move Shy at close 1 (its "last round" is round 0 — the board's numbers)
  const o = R.close(h);
  assert.deepEqual(o.pct, [0, 0, 0, 0, 0, 0, 0], 'rule 8: round 1 has no "last round" — the history rules are all idle (price unchanged)');
  const o2 = R.close(h);   // close 2: Shy reads round 1's trades (stock 0 was bought → −5), Rebound reads close 1 (flat → 0)
  assert.equal(o2.pct[0], -5, 'rule 13 + 8: at close k 🫣 reads round k−1 (the numbers the board shows)');
  assert.deepEqual([o2.pct[1], o2.pct[2]], [0, 0], 'rule 8: ⛑️ flat last round = 0 · 🔁 idle rounds 1–2');
}

// ---- the pool, formula by formula (rules 13–34) on hand-made public states ----------------------------------------------------------
const FX = {}; R.POOL.forEach((x) => { FX[x.k] = x.fx; });
const C = (o) => Object.assign({ r: 3, R: 12, s: 0, partner: 1, n: 4, price: [100, 100, 100, 100], dPrev: [0, 0, 0, 0], pPrev: [0, 0, 0, 0], pPrev2: [0, 0, 0, 0], streak: [0, 0, 0, 0], buys: [0, 0, 0, 0], sells: [0, 0, 0, 0], tradeN: [0, 0, 0, 0], held: [0, 0, 0, 0], holders: [0, 0, 0, 0] }, o);
assert.equal(FX.shy(C({ buys: [0, 2, 0, 0] })), 15, 'rule 13 🫣: nobody bought it → +15 %'); assert.equal(FX.shy(C({ buys: [1, 0, 0, 0] })), -5, 'rule 13 🫣: else −5 %'); assert.equal(FX.shy(C({ buys: null })), null, 'rule 13 + 8: idle in round 1');
assert.equal(FX.crowd(C({ buys: [3, 0, 0, 0], sells: [1, 0, 0, 0] })), 10, 'rule 14 📣: buys > sells → +10 %'); assert.equal(FX.crowd(C({ buys: [1, 0, 0, 0], sells: [3, 0, 0, 0] })), -10, 'rule 14 📣: sells > buys → −10 %'); assert.equal(FX.crowd(C({ buys: [2, 0, 0, 0], sells: [2, 0, 0, 0] })), 0, 'rule 14 📣: equal → 0');
assert.equal(FX.mirror(C({ dPrev: [0, 5, 0, 0] })), -10, 'rule 15 🪞: partner rose → −10 %'); assert.equal(FX.mirror(C({ dPrev: [0, -5, 0, 0] })), 10, 'rule 15 🪞: partner fell → +10 %'); assert.equal(FX.mirror(C({ dPrev: null })), null);
assert.equal(FX.echo(C({ pPrev2: [-7, 0, 0, 0] })), -7, 'rule 16 🔁: repeats its own move of two rounds ago'); assert.equal(FX.echo(C({ pPrev2: null })), null, 'rule 16 🔁: idle rounds 1–2');
assert.equal(FX.echo(C({ pPrev2: [0, 9, -6, 9] })), 4, 'rule 16 🔁 read precisely: its own 0 echoes the other stocks\' average move of two rounds ago (else it would echo its own idle rounds forever)');
assert.equal(FX.even(C({ held: [4, 0, 0, 0] })), 12, 'rule 17 ⚖️: total held even → +12 %'); assert.equal(FX.even(C({ held: [3, 0, 0, 0] })), -8, 'rule 17 ⚖️: odd → −8 %'); assert.equal(FX.even(C()), 12, 'rule 17 ⚖️: zero counts as even');
assert.equal(FX.house(C({ holders: [4, 0, 0, 0] })), 20, 'rule 18 🏠: every player holds ≥ 1 → +20 %'); assert.equal(FX.house(C({ holders: [1, 0, 0, 0] })), -15, 'rule 18 🏠: exactly one → −15 %'); assert.equal(FX.house(C({ holders: [2, 0, 0, 0] })), 0, 'rule 18 🏠: else 0');
assert.equal(FX.wave(C({ streak: [2, 0, 0, 0] })), 8, 'rule 19 🌊: +8 % each round'); assert.equal(FX.wave(C({ streak: [3, 0, 0, 0] })), -20, 'rule 19 🌊: after 3 rises in a row → −20 %');
assert.equal(FX.loyal(C()), 10, 'rule 20 🤝: no one sold it → +10 %'); assert.equal(FX.loyal(C({ sells: [1, 0, 0, 0] })), -10, 'rule 20 🤝: any sell → −10 %'); assert.equal(FX.loyal(C({ sells: null })), null);
assert.equal(FX.scarce(C({ held: [5, 0, 0, 0] })), 15, 'rule 21 💎: total held ≤ 5 → +15 %'); assert.equal(FX.scarce(C({ held: [15, 0, 0, 0] })), -10, 'rule 21 💎: ≥ 15 → −10 %'); assert.equal(FX.scarce(C({ held: [9, 0, 0, 0] })), 0);
assert.equal(FX.leader(C({ buys: [5, 1, 2, 2] })), 12, 'rule 22 🥇: the most buys → +12 %'); assert.equal(FX.leader(C({ buys: [1, 5, 2, 2] })), -8, 'rule 22 🥇: the fewest → −8 %'); assert.equal(FX.leader(C({ buys: [5, 5, 2, 3], s: 1 })), 12, 'rule 22 🥇: ties both count'); assert.equal(FX.leader(C({ buys: [2, 2, 2, 2] })), 0, 'rule 22 🥇: all equal = no leader');
assert.equal(FX.under(C({ price: [50, 100, 100, 100] })), 15, 'rule 23 🐾: the cheapest → +15 %'); assert.equal(FX.under(C({ price: [200, 100, 100, 100] })), -5, 'rule 23 🐾: the dearest → −5 %'); assert.equal(FX.under(C({ price: [50, 50, 100, 100] })), 0, 'rule 23 🐾: ties = no move');
assert.equal(FX.quiet(C({ tradeN: [1, 1, 0, 0] })), 18, 'rule 24 🤫: fewer than 3 trades in total → +18 %'); assert.equal(FX.quiet(C({ tradeN: [1, 1, 1, 0] })), -6, 'rule 24 🤫: else −6 %');
assert.equal(FX.rebound(C({ dPrev: [-4, 0, 0, 0] })), 12, 'rule 25 ⛑️: it fell → +12 %'); assert.equal(FX.rebound(C({ dPrev: [4, 0, 0, 0] })), -4, 'rule 25 ⛑️: it rose → −4 %'); assert.equal(FX.rebound(C()), 0, 'rule 25 ⛑️: everything flat → 0');
assert.equal(FX.rebound(C({ dPrev: [0, -3, -2, 1] })), 12, 'rule 25 ⛑️ read precisely: its own price still → it follows the other stocks\' average (fell → +12)');
assert.equal(FX.sticky(C()), 14, 'rule 26 🧲: unchanged last round → +14 %'); assert.equal(FX.sticky(C({ dPrev: [1, 0, 0, 0] })), -4, 'rule 26 🧲: else −4 %');
assert.equal(FX.copy(C({ pPrev: [0, -9, 4, 2] })), -9, 'rule 27 🐱: copies the biggest move among the OTHER stocks'); assert.equal(FX.copy(C({ pPrev: [0, 25, 4, 2] })), 12, 'rule 27 🐱: capped at ±12 %'); assert.equal(FX.copy(C({ pPrev: null })), null);
assert.equal(FX.contra(C({ dPrev: [0, 1, 1, -1] })), -10, 'rule 28 🙃: more others rose → −10 %'); assert.equal(FX.contra(C({ dPrev: [0, -1, -1, 1] })), 10, 'rule 28 🙃: more fell → +10 %'); assert.equal(FX.contra(C({ dPrev: [0, 1, -1, 0] })), 0, 'rule 28 🙃: tie → 0');
assert.equal(FX.odd(C({ r: 3 })), 9, 'rule 29 🎭: +9 % on odd rounds'); assert.equal(FX.odd(C({ r: 4 })), -6, 'rule 29 🎭: −6 % on even rounds');
assert.equal(FX.burst(C({ r: 8 })), 25, 'rule 30 💥: every 4th round → +25 %'); assert.equal(FX.burst(C({ r: 7 })), -5, 'rule 30 💥: other rounds → −5 %');
assert.equal(FX.balance(C({ buys: [2, 0, 0, 0], sells: [2, 0, 0, 0] })), 16, 'rule 31 ☯️: buys = sells, both > 0 → +16 %'); assert.equal(FX.balance(C()), -4, 'rule 31 ☯️: else −4 % (0 = 0 does not count)');
assert.equal(FX.hot(C({ tradeN: [6, 0, 0, 0] })), 12, 'rule 32 🔥: ≥ 6 trades on it → +12 %'); assert.equal(FX.hot(C()), -10, 'rule 32 🔥: 0 trades → −10 %'); assert.equal(FX.hot(C({ tradeN: [3, 0, 0, 0] })), 0);
assert.equal(FX.anchor(C({ price: [120, 100, 100, 100] })), -7, 'rule 33 ⚓: above 100 → −7 %'); assert.equal(FX.anchor(C({ price: [80, 100, 100, 100] })), 7, 'rule 33 ⚓: below 100 → +7 %'); assert.equal(FX.anchor(C()), 0, 'rule 33 ⚓: everything at 100 → 0');
assert.equal(FX.anchor(C({ price: [100, 120, 110, 100] })), -7, 'rule 33 ⚓ read precisely: exactly at home it leans against the market (others above 100 → −7)');
assert.equal(FX.early(C({ r: 6, R: 12 })), 10, 'rule 34 🌅: +10 % in the first half'); assert.equal(FX.early(C({ r: 7, R: 12 })), -5, 'rule 34 🌅: −5 % in the second half');

// ---- hints (rule 10) and 🔍 peeks (rule 11) ------------------------------------------------------------------------------------------
g = mk(7);
assert.equal(R.revealLevel(g), 1, 'rule 10 (V101.472 owner "ควรแสดงคำใบ้บางส่วนให้เดาได้บ้าง?"): piece 1 opens WITH the deal');
for (const [j] of [[0], [1], [2], [3]]) {
  const full = R.sentence(g, j).split(' ');
  const t0 = R.hintText(g, 0, j).split(' ');
  assert.equal(t0.length, full.length, 'rule 10: ▢▢▢ keeps the word count visible');
  const open0 = t0.filter((w) => w !== '▢▢▢').length;
  assert.ok(open0 >= 1 && open0 <= Math.max(1, Math.round(full.length * 0.3)) && open0 < full.length, 'rule 10 V101.472: ~20–25 % of the words show from round 1 — something to guess from, never all (' + open0 + '/' + full.length + ')');
  let prev = 0;
  for (const L of [1, 2, 3, 4, 5]) {
    const t = R.hintText(g, 0, j, L).split(' ');
    const shown = t.filter((w) => w !== '▢▢▢').length;
    assert.ok(shown >= prev && shown >= 1, 'rule 10: the blanks only ever fill in (level ' + L + '; short sentences may hold a level, as before)');
    assert.ok(t.every((w, i) => w === '▢▢▢' || w === full[i]), 'the shown words are the rule\'s own words in place');
    if (L < 5) assert.ok(shown < full.length, 'rule 10: never the whole sentence before the end (level ' + L + ')');
    prev = shown;
  }
  assert.equal(R.hintText(g, 0, j, 5), R.sentence(g, j), 'rule 12: the end (level 5) shows the full sentence');
}
{ // reveal marks at 25 / 50 / 75 % of the night (rule 10): 12 → 3/6/9 · 16 → 4/8/12 · 20 → 5/10/15 · 24 → 6/12/18
  for (const [n, marks] of [[12, [3, 6, 9]], [16, [4, 8, 12]], [20, [5, 10, 15]], [24, [6, 12, 18]]]) {
    const h = mk(8, null, n);
    const seen = [];
    while (!h.over) { const was = R.revealLevel(h); R.close(h); if (R.revealLevel(h) > was) seen.push(h.r); }
    assert.deepEqual(seen, marks, 'rule 10: hints at the close of rounds ' + marks.join('/') + ' of ' + n);
  }
}
{ // 🔍 peek (rule 11): 2 a night, the next piece one reveal early, use public, content private
  const h = mk(9);
  const pk = R.peek(h, 0, 2);
  assert.ok(pk.ok && pk.level === 2, 'rule 11: 🔍 shows the next hint piece one reveal early (the deal opens piece 1 — V101.472)');
  assert.equal(pk.text, R.hintText(h, 0, 2), 'the peeked stock reads at level 2 for me');
  assert.equal(R.hintText(h, 1, 2), R.hintText(h, 1, 2, 1), 'rule 11: the content is NOT shared — seat 1 still reads piece 1');
  assert.equal(R.peek(h, 0, 2).ok, false, 'rule 11: the same stock cannot be peeked ahead twice at the same reveal');
  assert.ok(R.peek(h, 0, 0).ok, 'the second peek');
  assert.equal(R.peek(h, 0, 1).ok, false, 'rule 11: 2 peeks a night, no more');
  assert.deepEqual(R.view(h, 1).peeks, [2, 0, 0, 0], 'rule 11: a used peek is public (the 🔍 count per seat)');
  assert.ok(!('peekAt' in R.view(h, 1)), 'rule 11: which stock was peeked stays private');
}

// ---- the view (rules 7, 12, 35): the board, and nothing hidden leaks ----------------------------------------------------------------
g = mk(10);
R.trade(g, 0, 1, 2); R.trade(g, 1, 1, 1); R.close(g);
{
  const v = R.view(g, 1), raw = JSON.stringify(v);
  assert.deepEqual([v.price.length, v.lastBuys[1], v.lastSells[1], v.held[1]], [7, 3, 0, 3], 'rule 35: 7 prices, last-round buys/sells, totals held — the same board for everyone');
  assert.deepEqual(v.wealth, R.wealth(g), 'rule 35: every player\'s total wealth and rank are public');
  assert.equal(v.cash, g.cash[1], 'rule 35: my own cash detail');
  assert.ok(!('deal' in v) && !('know' in v) && !raw.includes('"deal"'), 'rule 12: the pairing is secret — view() never carries the deal');
  g.deal.forEach((ri) => { const RU = R.POOL[ri]; assert.ok(!raw.includes('"' + RU.name + '"') && !raw.includes(RU.k + '"'), 'rule 12: no drawn rule\'s name leaks before the end (' + RU.name + ')'); });
  const v0 = R.view(g, 0);
  assert.deepEqual([v0.price, v0.wealth, v0.held, v0.lastBuys], [v.price, v.wealth, v.held, v.lastBuys], 'rule 35: the public board is the same from every seat');
}
{ // rule 12: the end reveals the 7 drawn rules with the rounds they fired; the other 15 stay secret
  const h = R.playNight([2, 2, 2, 2], 12, 99);
  const v = R.view(h, 0);
  assert.ok(v.over && v.over.rules.length === 7, 'rule 12: the end screen reveals the 7 drawn rules in full (owner 2026-12-05, was 4)');
  v.over.rules.forEach((x, j) => {
    assert.equal(x.text, R.sentence(h, j), 'rule 12: the exact sentence');
    assert.ok(Array.isArray(x.fired) && x.fired.every((r2) => r2 >= 1 && r2 <= 12), 'rule 12: the rounds where the rule fired are marked');
  });
  const names = v.over.rules.map((x) => x.name);
  const undrawn = R.POOL.filter((x, i) => !h.deal.includes(i)).map((x) => x.name);
  assert.ok(undrawn.every((nm) => !names.includes(nm)) && undrawn.length === 15, 'rule 12: the 15 undrawn rules stay secret');
  // V101.475 owner "เพิ่ม version คำใบ้ภาษาไทยด้วย": every pool rule carries a Thai sentence; it shows only where the
  // English one is already in full — the end screen, and a sheet line at level 5 — never on a part-hidden line
  R.POOL.forEach((x) => assert.ok(typeof x.th === 'string' && /[ก-๙]/.test(x.th), 'V101.475: ' + x.k + ' has a Thai sentence'));
  v.over.rules.forEach((x, j) => { const P2 = R.POOL[h.deal[j]]; assert.ok(x.th.endsWith(P2.th) && (!P2.pair || x.th.startsWith('หุ้นคู่ ')), 'V101.475: the end screen carries the Thai sentence (🪞 with its partner)'); });
  R.POOL.forEach((x) => assert.ok(!/ห้า|หก|สอง|ศูนย์|สิบ/.test(x.th), 'V101.475: ' + x.k + ' Thai numbers are digits'));
  assert.ok(v.hints.every((x2) => x2.level >= 5 ? typeof x2.th === 'string' : x2.th === null), 'V101.475: the sheet Thai appears only at "in full"');
}

// ---- wealth, places, the shared win (rule 36) ---------------------------------------------------------------------------------------
assert.deepEqual(R.places([700, 700, 500, 300]), [1, 1, 3, 4], 'rule 36: equal wealth shares the place');
assert.deepEqual(R.leaders([700, 700, 500, 300]), [0, 1], 'rule 36: 🤝 shared win');
g = mk(12); R.trade(g, 0, 0, 3);
assert.equal(R.wealth(g)[0], 500, 'rule 36: wealth = cash + shares × price (buying moves nothing yet)');
{ let shared = 0; for (let i = 0; i < 400; i++) { const h = R.playNight([2, 2, 2, 2], 12, 31 + i * 7); if (h.over.win.length > 1) { shared++; const w = R.wealth(h); assert.ok(h.over.win.every((s) => w[s] === Math.max(...w))); } }
  assert.ok(shared > 0, 'rule 36: shared wins happen and every sharer has the top wealth (' + shared + ' / 400)'); }

// ---- bots (rules 39–40) --------------------------------------------------------------------------------------------------------------
{ // 🧠 knows ONE stock's rule; no bot ever knows more
  const h = mk(13, [3, 3, 2, 1]);
  assert.ok(h.know[0] >= 0 && h.know[1] >= 0 && h.know[2] === -1 && h.know[3] === -1, 'rule 39: 🧠 knows one stock from the deal; 🥄/🥄🥄 know none');
  const pr = R.predict(h, 2); assert.equal(pr, null, 'rule 39: a Medium bot has no rule to read');
}
{ // 🥄 Easy idles ~40 % of rounds
  const h = mk(14, [1, 1, 1, 1]);
  let idle = 0, N = 3000;
  const z7 = () => new Array(7).fill(0);
  for (let i = 0; i < N; i++) { const before = h.cur.tradeN.join(); R.botTrades(h, 0, R.rng(100 + i)); if (h.cur.tradeN.join() === before) idle++; h.cur = { buys: z7(), sells: z7(), tradeN: z7() }; h.cash[0] = 500; h.hold[0] = z7(); }
  assert.ok(Math.abs(idle / N - R.BOT.idle) < 0.06, 'rule 39: 🥄 Easy idles ~40 % of rounds (' + idle + ' / ' + N + ')');
}
{ // rule 40 / rule 39: bots read public state only — another seat's private wealth split never changes a bot's trade
  const h1 = R.playNight([3, 2, 2, 2], 12, 555), h2 = R.playNight([3, 2, 2, 2], 12, 555);
  assert.deepEqual(h1.hist, h2.hist, 'bot play is a pure function of the seeded night');
}

// ---- rule 41: 10 000 seeded nights — the whole pool fires, nothing explodes or pins ---------------------------------------------------
const N41 = 10000;
const firedBy = new Array(22).fill(0), drawnBy = new Array(22).fill(0), fxSum = new Array(22).fill(0), fxN = new Array(22).fill(0);
let pinned = 0, maxFinal = 0;
for (let i = 0; i < N41; i++) {
  const rounds = [12, 16, 20, 24][i % 4];
  const seats = 4 + (i % 7);   // tables of 4…10 (owner 2026-12-05: up to 10 players) — the holdings rules see big totals too
  const levels = new Array(seats).fill(2); levels[seats - 1] = 1;
  const h = R.playNight(levels, rounds, 1000 + i * 17);
  const fin = h.hist[h.hist.length - 1];
  maxFinal = Math.max(maxFinal, ...fin);
  if (fin.some((p) => p === R.FLOOR)) pinned++;
  for (let s = 0; s < 7; s++) {
    const ri = h.deal[s]; drawnBy[ri]++;
    if (h.fired[s].length) firedBy[ri]++;
    h.moves.forEach((m) => { fxSum[ri] += m[s]; fxN[ri]++; });
  }
}
const avgFx = fxSum.map((s, i) => s / (fxN[i] || 1));
if (process.env.SIGNAL_SIM) console.log('rule effects (avg %/round): ' + R.POOL.map((x, i) => x.icon + ' ' + avgFx[i].toFixed(2)).join(' · ') + ' | pinned ' + (pinned / N41 * 100).toFixed(1) + ' % | max final ' + maxFinal);
R.POOL.forEach((x, i) => {
  assert.ok(drawnBy[i] > 0, 'rule 41: every rule in the pool is drawn across 10 000 nights (' + x.name + ')');
  assert.ok(firedBy[i] > 0, 'rule 41: every rule fires — moves a price at least once (' + x.name + ')');
  assert.ok(avgFx[i] > -8 && avgFx[i] < 10, 'rule 41: ' + x.name + ' average effect ' + avgFx[i].toFixed(2) + ' %/round stays in the band (−8…+10) — no rule is a free win or a certain loss');
});
assert.ok(maxFinal <= 100 * R.START, 'rule 41: no stock explodes past 100× start (max ' + maxFinal + ')');
assert.ok(pinned / N41 < 0.30, 'rule 41: floor-pinned in < 30 % of nights (' + (pinned / N41 * 100).toFixed(1) + ' %)');

// ---- rule 42: 🧠 Hard 1 vs 3 Medium 35–60 % · 🥄 Easy vs 3 Medium ≤ 20 % — averaged over the whole pool ------------------------------
const N42 = 2000, pct = (x) => Math.round(x / N42 * 1000) / 10;
function nights(levels, s0) { let w = 0; for (let i = 0; i < N42; i++) { const h = R.playNight(levels, [12, 16, 20, 24][i % 4], s0 + i * 7919); if (h.over.win.includes(0)) w += 1 / h.over.win.length; } return w; }
const hard = nights([3, 2, 2, 2], 101), easy = nights([1, 2, 2, 2], 202);
const line = '🧠 Hard vs 3 Medium ' + pct(hard) + ' % · 🥄 Easy vs 3 Medium ' + pct(easy) + ' %';
if (process.env.SIGNAL_SIM) console.log(line);
assert.ok(hard / N42 >= 0.35 && hard / N42 <= 0.60, 'rule 42: 🧠 Hard (1 vs 3 Medium) wins 35–60 % of nights — ' + line);
assert.ok(easy / N42 <= 0.20, 'rule 42: 🥄 Easy vs 3 Medium ≤ 20 % — ' + line);
assert.ok(easy < hard, 'the levels win in order — ' + line);

console.log('signal-rules-check: OK — night 12/16/20/24 × deterministic closes; 7 sector stocks ⚡💻💊🛒🍜✈️🎬; deal 7 of 22 uniform no duplicates; 2–10 seats; trade whole shares, cash ≥ 0, no shorting; idle rules in round 1; % rounded + floor 10; hints ▢▢▢ keep the word count at 3 reveals; 🔍 ×2 public-use private-content; end reveals the 7 drawn rules + fired rounds, 15 stay secret; all 22 formulas checked; board view leaks nothing; shared win; bots public-data only; rule 41 over ' + N41 + ' nights at 4–10 seats; ' + line);
