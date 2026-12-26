// ◈ Mosaic Auction · the engine against docs/features/mosaic-auction.md rules 1–23 (node only, no browser). Hand-made states for
// every rule + seeded fairness runs (rule 23: 2000 games a cell, 🥄🥄🥄 Hard vs 5 Medium wins 25–50 %, 🥄 Easy vs 5 Medium ≤ 15 %).
// MOSAIC_SIM=1 prints the numbers. Every assert's message quotes the doc's rule it checks.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const M = require(path.resolve(__dirname, '..', 'public', 'mosaic-rules.js'));
const SIM = !!process.env.MOSAIC_SIM;

const seats = (n, lv) => Array.from({ length: n }, (x, i) => ({ id: 'p' + i, name: i ? 'Bot' + i : 'You', bot: i > 0, level: lv || 2 }));
const game = (n, seed) => M.create(seats(n || 6), seed || 1);
/** play one round by hand: shapes[s] (−1 = do not lock), bids[s] = coins ([] = no bid) */
function round(g, shapes, bids) {
  shapes.forEach((sh, s) => { if (sh >= 0) assert.ok(M.choose(g, s, sh).ok, 'choose ok'); });
  M.closeChoose(g);
  bids.forEach((c, s) => { if (c && c.length) assert.ok(M.bid(g, s, c).ok, 'bid ok ' + JSON.stringify(c)); });
  return M.settle(g);
}

// ---- rules 1–3: the game, the seats, the coins ---------------------------------------------------------------------------------
assert.equal(M.ROUNDS, 7, 'rule 1: 1 game = 7 rounds');
assert.deepEqual(M.SEC, { choose: 20, bid: 25, reveal: 5 }, 'rule 1: choose 20 s → bid 25 s → reveal 5 s');
assert.ok(7 * (20 + 25 + 5) >= 5.5 * 60 && 7 * 50 <= 6.5 * 60, 'rule 1: about 6 minutes to the result');
assert.deepEqual(M.SEATS, [6, 9], 'rule 2: 6 · 7 · 8 · 9 seats');
assert.throws(() => game(5), 'rule 2: fewer than 6 seats is refused'); assert.throws(() => game(10), 'rule 2: more than 9 is refused');
for (const n of [6, 7, 8, 9]) assert.equal(game(n).n, n, 'rule 2: ' + n + ' seats');
{
  const g = game(6);
  assert.deepEqual(M.COINS, [1, 1, 1, 2, 2, 2, 3, 3, 5, 10], 'rule 3: 1 ×3 · 2 ×3 · 3 ×2 · 5 ×1 · 10 ×1');
  assert.equal(M.sum(M.COINS), 30, 'rule 3: = 30');
  assert.ok(g.purse.every((p) => p.join() === M.COINS.join()), 'rule 3: every seat starts with the same coins');
  // a coin is whole: to pay 4 from {5} you seal the 5 — the bid is 5, not 4, and nothing comes back
  const g2 = game(6); g2.purse[0] = [5, 1]; g2.purse.forEach((p, s) => { if (s) g2.purse[s] = [1, 1, 1, 1, 1, 1, 1]; });
  M.choose(g2, 0, 0); M.closeChoose(g2);
  assert.equal(M.bid(g2, 0, [4]).ok, false, 'rule 3: no 4-coin exists — you cannot seal 4 from {5}');
  assert.equal(M.bid(g2, 0, [5]).total, 5, 'rule 3: to pay 4 you need the 5 — the bid is 5');
  M.settle(g2);
  assert.deepEqual(g2.purse[0], [1], 'rule 3: no change is given (the 5 is gone whole)');
}

// ---- rule 4: the board ---------------------------------------------------------------------------------------------------------
assert.deepEqual(M.BOARD, [0, 1, 2, 2, 2, 0, 1, 1, 0], 'rule 4: ● ▲ ■ / ■ ■ ● / ▲ ▲ ●');
assert.deepEqual(M.SHAPES.map((s) => s.icon), ['●', '▲', '■'], 'rule 4: the three shapes ● ▲ ■');
assert.ok([0, 1, 2].every((sh) => M.BOARD.filter((x) => x === sh).length === 3), 'rule 4: 3 cells per shape');
assert.equal(M.LINES.length, 8, 'rule 4: lines = 8');
assert.ok(M.LINES.every((l) => new Set(l.map((i) => M.BOARD[i])).size >= 2), 'rule 4: every line needs at least 2 shapes');

// ---- rule 5: choose --------------------------------------------------------------------------------------------------------------
{
  const g = game(6);
  assert.ok(M.choose(g, 1, 2).ok, 'rule 5: a seat locks one shape');
  assert.equal(M.choose(g, 1, 0).ok, false, 'rule 5: exactly one shape — once locked it stays');
  assert.equal(M.choose(g, 2, 3).ok, false, 'rule 5: only ● ▲ ■');
  const v = M.view(g, 0);
  assert.deepEqual(v.seats.map((x) => x.shape), [-1, 2, -1, -1, -1, -1], 'rule 5: a locked shape shows to everyone at once (the others not yet)');
  assert.deepEqual(v.crowd, [0, 0, 1], 'rule 5: the crowd on each shape counts the locked seats');
}

// ---- rules 6–8: bid, every coin paid, winning ----------------------------------------------------------------------------------
{
  const g = game(6);
  M.choose(g, 0, 0); M.closeChoose(g);
  assert.equal(M.bid(g, 0, []).ok, false, 'rule 6: the minimum is 1 (an empty bid is refused)');
  assert.equal(M.bid(g, 0, [10, 10]).ok, false, 'rule 6: only the seat\'s own coins');
  assert.equal(M.bid(g, 0, [2, 3, 5]).total, 10, 'rule 6: the total of the sealed coins is the bid');
  assert.equal(M.bid(g, 0, [1]).ok, false, 'rule 9: a sealed bid stands (no second bid)');
}
{
  // 3 chose ●: bids 5 · 3 · 2 → seat 0 wins 3 ● tiles; ▲ 2 seats 4 · 4 → share 2 tiles = 1 each; ■ 1 seat bids 1 → 1 tile
  const g = game(6);
  const rec = round(g, [0, 0, 0, 1, 1, 2], [[5], [3], [2], [1, 3], [2, 2], [1]]);
  assert.deepEqual(rec.shapes.map((x) => x.n), [3, 2, 1], 'rule 8: choosers per shape');
  assert.deepEqual(g.tiles[0], [3, 0, 0], 'rule 8: the highest bid on ● wins as many ● tiles as seats that chose it (3)');
  assert.deepEqual([g.tiles[1], g.tiles[2]], [[0, 0, 0], [0, 0, 0]], 'rule 8: the lower bids win nothing');
  assert.deepEqual([g.tiles[3], g.tiles[4]], [[0, 1, 0], [0, 1, 0]], 'rule 8: equal highest bids share evenly (2 tiles / 2 = 1 each)');
  assert.deepEqual(g.tiles[5], [0, 0, 1], 'rule 8: a single chooser wins 1 tile');
  assert.deepEqual(g.purse.map((p) => M.sum(p)), [25, 27, 28, 26, 26, 29], 'rule 7: every sealed coin is paid, win or lose');
}
{
  // rounded down: 2 winners on 3 tiles get 1 each — 1 tile is lost; 3 winners on 2 tiles get 0
  const g = game(6);
  round(g, [0, 0, 0, 1, 1, 2], [[2], [2], [1], [1], [1], [1]]);
  assert.deepEqual([g.tiles[0][0], g.tiles[1][0], g.tiles[2][0]], [1, 1, 0], 'rule 8: 2 winners on 3 tiles get 1 each (rounded down), the rest is lost');
  const g2 = game(6);
  round(g2, [1, 1, 1, 0, 0, 2], [[2], [2], [2], [1], [2], [3]]);
  assert.deepEqual([g2.tiles[0][1], g2.tiles[1][1], g2.tiles[2][1]], [1, 1, 1], 'rule 8: 3 equal on 3 tiles = 1 each');
  const g3 = game(6);
  round(g3, [0, 0, 1, 1, 1, 2], [[2], [1], [3], [3], [3], [1]]);
  assert.deepEqual([g3.tiles[2][1], g3.tiles[3][1], g3.tiles[4][1]], [1, 1, 1], 'rule 8: 3 on ▲ tie → 3/3 = 1 each');
  const g4 = game(6);
  round(g4, [0, 0, 0, 0, 1, 1], [[2], [2], [2], [1], [1], [1]]);
  assert.deepEqual([g4.tiles[0][0], g4.tiles[1][0], g4.tiles[2][0]], [1, 1, 1], 'rule 8: 3 winners on 4 tiles = 1 each, 1 lost');
  const g5 = game(6);
  round(g5, [0, 0, 0, 1, 1, 1], [[1], [1], [1], [5], [5], [5]]);
  assert.deepEqual(g5.tiles.map((t) => t[1]), [0, 0, 0, 1, 1, 1], 'rule 8: three-way tie on 3 = 1 each');
  const g6 = game(6);
  round(g6, [0, 0, 2, 2, 2, 1], [[3], [3], [2], [2], [1], [1]]);
  assert.deepEqual([g6.tiles[2][2], g6.tiles[3][2]], [1, 1], 'rule 8: 2 on 3 tiles share 1 each (not 1.5, not 2 + 1)');
}

// ---- rule 9: time runs out -------------------------------------------------------------------------------------------------------
{
  const g = game(6, 99);
  M.choose(g, 1, 1);
  const out = M.closeChoose(g);
  assert.deepEqual(out.auto, [0, 2, 3, 4, 5], 'rule 9: no shape locked → the system picks one');
  assert.ok(g.choice.every((x) => x >= 0 && x <= 2), 'rule 9: … a real shape for every seat');
  const picks = new Set(); for (let sd = 1; sd < 60; sd++) { const h = game(6, sd); M.closeChoose(h); picks.add(h.choice[0]); }
  assert.equal(picks.size, 3, 'rule 9: at random (every shape comes up over seeds)');
  const g2 = game(6, 99); const a = game(6, 99); M.closeChoose(g2); M.closeChoose(a);
  assert.deepEqual(g2.choice, a.choice, 'rule 9: seeded — the same seed, the same random shapes');
  // no bid sealed → 0 and the bottom group
  const g3 = game(6);
  round(g3, [0, 0, 1, 1, 2, 2], [[], [1], [1], [1], [1], [1]]);
  assert.equal(g3.hist[0].bids[0].total, 0, 'rule 9: no bid sealed → the bid is 0');
  assert.deepEqual(g3.zero, [true, false, false, false, false, false], 'rule 9: … and that seat goes to the bottom group');
  assert.equal(M.sum(g3.purse[0]), 30, 'rule 9: a 0 bid pays nothing');
}

// ---- rule 10: out of coins ---------------------------------------------------------------------------------------------------------
{
  const g = game(6);
  g.purse[0] = [10];
  let v = M.view(g, 0);
  assert.equal(v.warn, true, 'rule 10: a warning when the coins left (1) are fewer than the rounds left (7)');
  round(g, [0, 1, 1, 2, 2, 2], [[10], [1], [1], [1], [1], [1]]);
  M.next(g);
  v = M.view(g, 0);
  assert.equal(v.noCoins, true, 'rule 10: "No coins left" for that player');
  assert.equal(M.view(g, 1).noCoins, false, 'rule 10: only for that player');
  assert.equal(g.over, null, 'rule 10: play goes on');
  M.choose(g, 0, 0); M.closeChoose(g);
  assert.equal(M.allSealed(g), false); [1, 2, 3, 4, 5].forEach((s) => M.bid(g, s, [1]));
  assert.equal(M.allSealed(g), true, 'rule 10: a seat with no coins does not hold the round up');
  M.settle(g);
  assert.equal(g.zero[0], true, 'rule 10: a round with no coins is a 0 bid → bottom group');
  const g2 = game(6); assert.equal(M.view(g2, 0).warn, false, 'rule 10: 10 coins for 7 rounds — no warning');
}

// ---- rules 11–14: what is shown ------------------------------------------------------------------------------------------------------
{
  const g = game(6);
  // ● 3 seats top 5 (seat 0) · ▲ 2 seats top 3 · ■ 1 seat 2
  round(g, [0, 0, 0, 1, 1, 2], [[5], [3], [1], [3], [1], [2]]);
  const views = [0, 1, 2, 3, 4, 5].map((s) => M.view(g, s));
  const pub = (v) => JSON.stringify({ seats: v.seats, crowd: v.crowd, reveals: v.reveals, phase: v.phase, round: v.round });
  assert.ok(views.every((v) => pub(v) === pub(views[0])), 'rule 11: every seat (the winner too) sees the same public reveal');
  assert.deepEqual(views[0].reveals[0].shapes.map((x) => [x.n, x.price, x.secret, x.none]), [[3, null, true, false], [2, 3, false, false], [1, 2, false, false]],
    'rules 11–12: per shape how many chose it and the winning price — the dearest (●, 5) is Secret');
  const txt = JSON.stringify(views[1]);
  assert.ok(!/winners|"each"|"tiles"|"bids"|"purse":\[\d+(,\d+)*\],"sealed".*"purse"/.test(txt.replace(/"purse":\[[\d,]*\]/, '')), 'rule 11: never who won (no winners / tiles / bids in a view)');
  for (const v of views) {
    assert.equal(v.over, null, 'rule 11: my own won tiles are not shown before the end');
    assert.ok(!('tiles' in v) && !('bids' in v) && !('winners' in v), 'rule 11: the view has no tiles, bids or winners');
    assert.deepEqual(v.purse, g.purse[v.me], 'rule 13: only my own coins');
    assert.deepEqual(v.mine.map((m) => m.total), [g.hist[0].bids[v.me].total], 'rule 13: my sealed bids (mine only)');
    assert.ok(!JSON.stringify(v).includes('"P'), 'no other seat\'s private data');
  }
  // others' bids and coins never in my view: change another seat's purse — my view does not move
  const before = JSON.stringify(M.view(g, 0)); g.purse[3] = [1]; assert.equal(JSON.stringify(M.view(g, 0)), before, 'rule 13: other seats\' coins are never in my view');
  // rule 12: equal dearest → all Secret; a shape nobody chose / all 0 → No bids
  const g2 = game(6);
  round(g2, [0, 0, 1, 1, 1, 1], [[1, 3], [1], [1, 3], [2], [], []]);
  const s2 = M.view(g2, 0).reveals[0].shapes;
  assert.deepEqual(s2.map((x) => x.secret), [true, true, false], 'rule 12: equal dearest prices → all of them Secret (not the first only)');
  assert.ok(s2[2].none && s2[2].price === null && s2[2].n === 0, 'rule 12: a shape nobody chose shows No bids');
  const g3 = game(6);
  round(g3, [0, 0, 1, 2, 2, 2], [[], [], [3], [1], [1], [2]]);
  const s3 = M.view(g3, 0).reveals[0].shapes;
  assert.ok(s3[0].none && s3[0].n === 2 && g3.tiles[0][0] === 0 && g3.tiles[1][0] === 0, 'rule 12: a shape whose bids were all 0 shows No bids and gives no tiles');
  assert.ok(s3[1].secret && !s3[2].secret && s3[2].price === 2, 'rule 12: the dearest (3) Secret, the other shown');
  // rule 14: a one-seat shape keeps its price shown (it is not hidden for being alone)
  const g4 = game(6);
  round(g4, [0, 0, 0, 0, 0, 1], [[5], [1, 3], [3], [2], [1], [2]]);
  const s4 = M.view(g4, 2).reveals[0].shapes;
  assert.ok(s4[1].n === 1 && s4[1].price === 2 && !s4[1].secret, 'rule 14: a shape chosen by one seat keeps its price shown');
  // the Secret prices come out at the end (rule 20)
  const g5 = game(6, 5); const r5 = round(g5, [0, 0, 0, 1, 1, 2], [[5], [3], [1], [3], [1], [2]]);
  while (!g5.over) { M.next(g5); round(g5, [0, 0, 0, 1, 1, 2], g5.purse.map((p) => [Math.min(...p)])); }
  assert.ok(M.view(g5, 0).reveals[6].shapes.some((x) => x.secret && x.price === null) && M.view(g5, 0).over === null, 'rule 12: the round 7 reveal keeps its Secret too (until the end)');
  M.next(g5);
  assert.equal(M.view(g5, 0).reveals[0].shapes[0].price, r5.shapes[0].price, 'rule 20: every Secret price shows at the end');
}

// ---- rules 15–16: lines and the layout -------------------------------------------------------------------------------------------
assert.equal(M.maxLines([3, 3, 3]), 8, 'rule 15: all 8 lines count (a full board = 8)');
assert.equal(M.layout([3, 3, 3]).filled, 9);
assert.deepEqual(M.layout([5, 0, 4]).lost, [2, 0, 1], 'rule 16: at most 3 per shape — the extra tiles are lost');
assert.equal(M.layout([5, 0, 4]).filled, 6, 'rule 16: 3 ● + 3 ■ laid');
assert.equal(M.layout([1, 1, 1]).lines, 1, 'rule 16: ● ▲ ■ one each → 1 line (row 1 / column 1)');
// the laid cells give the most lines (brute force over every legal placement)
for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) for (let c = 0; c <= 3; c++) {
  let best = 0;
  for (let m = 0; m < 512; m++) {
    const f = [...Array(9)].map((x, i) => !!(m >> i & 1)); const cnt = [0, 0, 0]; f.forEach((on, i) => { if (on) cnt[M.BOARD[i]]++; });
    if (cnt[0] === a && cnt[1] === b && cnt[2] === c) best = Math.max(best, M.linesOf(f));
  }
  const L = M.layout([a, b, c]);
  assert.equal(L.lines, best, 'rule 16: the most lines for ' + [a, b, c]);
  assert.deepEqual([0, 1, 2].map((sh) => L.cells.filter((x) => x === sh).length), [a, b, c], 'rule 16: each tile on a cell of its own shape');
  L.cells.forEach((x, i) => { if (x >= 0) assert.equal(x, M.BOARD[i]); });
}
// equal layouts: the first cells left → right, top → bottom — the same every run
assert.deepEqual(M.layout([1, 0, 0]).cells, [0, -1, -1, -1, -1, -1, -1, -1, -1], 'rule 16: 1 ● (no line either way) → the first ● cell (top-left)');
assert.deepEqual(M.layout([2, 0, 0]).cells.map((x) => x >= 0 ? 1 : 0).join(''), '100001000', 'rule 16: 2 ● → cells 0 and 5 (the first pair in reading order)');
assert.deepEqual(M.layout([0, 2, 1]).cells.map((x) => x >= 0 ? 1 : 0).join(''), '010010010', 'rule 16: 2 ▲ + 1 ■ → column 2 (▲ ■ ▲) makes the line');
assert.deepEqual(M.layout([1, 1, 1]).cells.map((x) => x >= 0 ? 1 : 0).join(''), '111000000', 'rule 16: equal 1-line layouts → the first cells (row 1, not column 1)');
for (let i = 0; i < 3; i++) assert.deepEqual(M.layout([2, 2, 2]), M.layout([2, 2, 2]), 'rule 16: the same layout every run');

// ---- rules 17–19: places --------------------------------------------------------------------------------------------------------
{
  const S = (lines, cells, coins, bottom) => ({ lines, cells, coins, bottom: !!bottom });
  assert.deepEqual(M.places([S(2, 5, 1), S(3, 4, 0), S(2, 6, 0), S(2, 6, 4)]), [4, 1, 3, 2], 'rule 17: most lines → most cells → most coins left');
  assert.deepEqual(M.places([S(4, 9, 5, true), S(0, 0, 0)]), [2, 1], 'rule 18: a seat with 4 lines and one 0-bid round places below a seat with 0 lines');
  assert.deepEqual(M.places([S(4, 9, 5, true), S(1, 3, 0, true), S(0, 1, 0)]), [2, 3, 1], 'rule 18: inside the bottom group, ordered by rule 17');
  assert.deepEqual(M.places([S(3, 7, 4), S(2, 6, 1), S(2, 6, 1), S(1, 3, 9)]), [1, 2, 2, 4], 'rule 19: equal on all three share the place (1, 2, 2, 4)');
  const g = game(6); g.tiles[0] = [3, 3, 3];
  assert.equal(M.stats(g, 0).full, true, 'rule 17: 9 cells filled = Full board');
}

// ---- rule 20: the end ---------------------------------------------------------------------------------------------------------------
{
  const g = M.playGame([2, 2, 2, 2, 2, 2], 4242);
  assert.equal(g.hist.length, 7, 'rule 1: 7 rounds then the end'); assert.ok(g.over);
  const v = M.view(g, 0);
  assert.ok(v.over && v.over.board && v.over.board.cells.length === 9, 'rule 20: my board');
  assert.equal(v.mine.length, 7, 'rule 20: my bid history (7 rounds)');
  assert.ok(v.reveals.every((rv) => rv.shapes.every((x) => x.none || x.price != null)), 'rule 20: every Secret price of the game shows');
  assert.ok(v.reveals.some((rv) => rv.shapes.some((x) => x.secret)), 'rule 20: … marked as the round\'s Secret');
  assert.deepEqual(v.over.places, M.places(g.over.stats), 'rule 17: the places of the whole table');
  assert.ok(v.over.seats.every((x, k) => (k === 0) === (x.coins != null)), 'rule 13: at the end too, only my coins left are shown');
}

// ---- rules 21–23: the bots ---------------------------------------------------------------------------------------------------------
{
  // rule 21: a bot reads only a view(): the bot functions take the plain view and nothing else — the same view, the same move
  const src = fs.readFileSync(path.resolve(__dirname, '..', 'public', 'mosaic-rules.js'), 'utf8');
  const fnBody = (name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && !--d) return src.slice(i, k + 1); } return ''; };
  for (const f of ['botChoose', 'botBid', 'guess', 'going']) assert.ok(!/\bg\.|tiles\[|\.bids\b|winners/.test(fnBody(f)), 'rule 21: ' + f + ' reads only the view (no g., tiles, bids, winners)');
  const g = game(6, 3); [1, 2].forEach((s) => M.choose(g, s, s));
  const v = JSON.parse(JSON.stringify(M.view(g, 3)));
  const r1 = M.rng(5), r2 = M.rng(5);
  assert.equal(M.botChoose(v, 3, r1), M.botChoose(JSON.parse(JSON.stringify(v)), 3, r2), 'rule 21: a plain copy of the view is all a bot needs');
  // rule 22: a bot keeps ≥ 1 coin for each round left — and never falls into the bottom group
  let zero = 0, low = 0;
  for (let sd = 1; sd <= 300; sd++) {
    const lv = [1 + (sd % 3), 2, 3, 1, 2, 3];
    M.playGame(lv, sd, { each: (h) => { h.purse.forEach((p) => { if (h.r < h.R && p.length < h.R - h.r) low++; }); } });
    const h = M.playGame(lv, sd); zero += h.zero.filter(Boolean).length;
  }
  assert.equal(low, 0, 'rule 22: after every round each bot still holds ≥ 1 coin for each round left');
  assert.equal(zero, 0, 'rule 22: a bot never falls into the bottom group (300 games, every level)');
  // rule 23: Easy picks shapes at random and bids low; Hard bids 1 when alone on its shape
  const ge = game(6, 8); M.closeChoose(ge);
  let easyMax = 0; for (let i = 0; i < 200; i++) easyMax = Math.max(easyMax, M.sum(M.botBid(M.view(ge, 1), 1, M.rng(i + 1))));
  assert.ok(easyMax <= 2, 'rule 23: 🥄 Easy bids low (≤ 2 at the start)');
  const seen = new Set(); for (let i = 0; i < 60; i++) seen.add(M.botChoose(M.view(game(6, 1), 1), 1, M.rng(i + 1))); assert.equal(seen.size, 3, 'rule 23: 🥄 Easy picks shapes at random');
  const gh = game(6, 8); [0, 0, 0, 0, 0, 1].forEach((sh, s) => M.choose(gh, s, sh)); M.closeChoose(gh);
  assert.deepEqual(M.botBid(M.view(gh, 5), 3, M.rng(1)), [1], 'rule 23: 🥄🥄🥄 Hard reads the crowd — alone on ▲ it bids the minimum');
  // Medium aims at lines: holding 2 ● and 2 ▲ in its history, it goes for what completes a line, not a dead shape
  const gm = game(6, 8); gm.purse.forEach((p, s) => { gm.purse[s] = [1, 1, 1, 2, 2, 2, 3, 3, 5, 10]; });
  round(gm, [0, 1, 1, 2, 2, 2], [[1], [1], [1], [1], [1], [1]]);
  assert.deepEqual(M.guess(M.view(gm, 0)), [1, 0, 0], 'rule 21: a bot works out what it won from its own bid + the shown price (as a player can)');
}

// ---- rule 23: fairness, 2000 seeded games a cell ------------------------------------------------------------------------------------
function cell(lv0, N) {
  let w = 0, sh = 0, zero = 0;
  for (let i = 1; i <= N; i++) {
    const g = M.playGame([lv0, 2, 2, 2, 2, 2], i * 7919 + lv0);
    if (g.over.places[0] === 1) w++;
    if (g.over.win.length > 1) sh++;
    zero += g.zero.filter(Boolean).length;
  }
  return { win: w / N, shared: sh / N, zero };
}
const hard = cell(3, 2000), easy = cell(1, 2000), med = cell(2, 2000);
if (SIM) console.log('MOSAIC_SIM 2000 games a cell (6 seats, a shared 1st counts as a win): Hard vs 5 Medium ' + (hard.win * 100).toFixed(1) + ' % · Easy vs 5 Medium ' + (easy.win * 100).toFixed(1) + ' % · Medium vs 5 Medium ' + (med.win * 100).toFixed(1) + ' % · shared 1st ' + (med.shared * 100).toFixed(1) + ' % · bot 0-bids ' + (hard.zero + easy.zero + med.zero));
assert.ok(hard.win >= 0.25 && hard.win <= 0.5, 'rule 23: 🥄🥄🥄 Hard vs 5 Medium wins 25–50 % (got ' + (hard.win * 100).toFixed(1) + ' %)');
assert.ok(easy.win <= 0.15, 'rule 23: 🥄 Easy vs 5 Medium ≤ 15 % (got ' + (easy.win * 100).toFixed(1) + ' %)');
assert.equal(hard.zero + easy.zero + med.zero, 0, 'rule 22: no bot 0-bid in 6000 games');
// determinism: the same seed, the same game
assert.deepEqual(M.playGame([3, 2, 2, 2, 2, 2], 77).hist, M.playGame([3, 2, 2, 2, 2, 2], 77).hist, 'seeded: the same game for the same seed');

console.log('mosaic-rules-check: OK — rules 1–23 (7 rounds · 6–8 seats · 30 in whole coins · the 3×3 board with 8 lines · lock/seal · every coin paid · top bid wins one tile per chooser, ties share rounded down · timeouts random / 0 → bottom · No coins left + warning · views hide winners, others\' bids/coins and my tiles · Secret dearest (ties all) · No bids · one-seat price shown · most-lines layout with a fixed tie order · places bottom → lines → cells → coins, shared · bots on views only, ≥ 1 coin a round) · fairness Hard ' + (hard.win * 100).toFixed(1) + ' % · Easy ' + (easy.win * 100).toFixed(1) + ' %');
