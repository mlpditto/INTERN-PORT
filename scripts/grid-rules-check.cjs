// ♟ grid-rules.js (docs/features/blind-grid.md, stage 1, no browser): rules 1–12 on fixed boards — 5 × 5 empty, 12 rounds, 🛡 2;
// the clash table row by row; a 🛡 turned on is spent clash or not; out of time = the tapped square or a random empty one and never
// spends 🛡; at least 1 empty square every round; the largest group (an L-shape counts, a diagonal does not join); both tie-breaks
// and 🤝; the bot is called with a view that has no pick of the other side — then 3000 bot games a pairing (rule 18: 🧠 beats 🥄🥄
// ≥ 60 %, 🥄🥄 beats 🥄 ≥ 70 %, draws ≤ 10 %), and the numbers in the header of public/grid-rules.js are the ones this run gets.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require(path.resolve('public/grid-rules.js'));

// rules 1–3: the board, the sides, the rounds
assert.deepEqual([R.SIZE, R.ROUNDS, R.SHIELDS, R.TURN], [5, 12, 2, 20], 'drafted numbers kept: 5 × 5 · 12 rounds · 🛡 2 · 20 s');
let g = R.create(7);
assert.equal(g.board.length, 25); assert.ok(g.board.every((x) => x === R.EMPTY), 'all empty at the start');
assert.deepEqual(g.shields, [2, 2]); assert.equal(g.round, 1); assert.equal(g.over, false);
assert.throws(() => R.create(1, { rounds: 13 }), 'more rounds than the board can hold with one square left over');
assert.equal(R.label(0), 'A1'); assert.equal(R.label(12), 'C3'); assert.equal(R.label(24), 'E5'); assert.equal(R.label(7), 'C2');
assert.deepEqual(R.create(9).plan, R.create(9).plan, 'one seed, one game');

// rule 4: only empty squares; rule 8 row 1: different squares → each takes its own
const P = (sq, sh, auto) => ({ sq, sh: !!sh, auto: !!auto });
let r = R.play(g, P(0), P(1));
assert.deepEqual([g.board[0], g.board[1], r.out, r.took], [1, 2, ['t', 't'], [true, true]]);
assert.equal(R.play(g, P(0), P(5)), null, '🔵 cannot be picked'); assert.equal(R.play(g, P(5), P(1)), null, '🟠 cannot be picked');
assert.equal(R.play(g, P(25), P(5)), null); assert.equal(R.play(g, P(2.5), P(5)), null);
// row 2: the same square, no 🛡 → 🧱
r = R.play(g, P(2), P(2)); assert.deepEqual([g.board[2], r.wall, r.out], [R.WALL, 2, ['c', 'c']]);
assert.equal(R.play(g, P(2), P(6)), null, '🧱 cannot be picked');
// row 3: the same square, only one 🛡 → that side takes it; the 🛡 is spent
r = R.play(g, P(3, true), P(3)); assert.deepEqual([g.board[3], r.out, g.shields], [1, ['s', 'x'], [1, 2]]);
r = R.play(g, P(4), P(4, true)); assert.deepEqual([g.board[4], r.out, g.shields], [2, ['x', 's'], [1, 1]]);
// row 4: both 🛡 → 🧱, both spent
r = R.play(g, P(5, true), P(5, true)); assert.deepEqual([g.board[5], r.out, g.shields], [R.WALL, ['c', 'c'], [0, 0]]);
// no 🛡 left: it cannot be turned on
assert.equal(R.play(g, P(6, true), P(7)), null, 'no 🛡 left');
// rule 9: a 🛡 turned on is spent when there is no clash too
g = R.create(3); R.play(g, P(0, true), P(24)); assert.deepEqual([g.shields, g.board[0]], [[1, 2], 1], 'spent, clash or not');
R.play(g, P(1), P(23, true)); assert.deepEqual(g.shields, [1, 1]);
// rule 10: out of time = the tapped square if it is empty, else a random empty one, never with 🛡 (even if it was turned on)
g = R.create(11);
let a = R.autoPick(g, 12); assert.deepEqual(a, { sq: 12, sh: false, auto: true }, 'the tapped square is sealed');
r = R.play(g, Object.assign(a, { sh: true }), P(0)); assert.deepEqual([g.shields[0], g.board[12], r.sh[0], R.code(r, 0), R.code(r, 1)], [2, 1, false, 'o', 't'], 'the clock never spends a 🛡; the code is o');
a = R.autoPick(g, 12); assert.ok(a.sq !== 12 && g.board[a.sq] === R.EMPTY && a.sh === false, 'tapped square taken: a random empty one');
a = R.autoPick(g, null); assert.ok(g.board[a.sq] === R.EMPTY && !a.sh, 'nothing tapped: a random empty one, no 🛡');
const seen = new Set(); for (let i = 0; i < 200; i++) seen.add(R.autoPick(g, null).sq); assert.ok(seen.size > 15, 'random over the empty squares');
// an auto pick in a clash against a 🛡: lost (x for the other side's s), my 🛡 untouched
g = R.create(12); r = R.play(g, Object.assign(R.autoPick(g, 6), { sh: true }), P(6, true)); assert.deepEqual([g.board[6], R.code(r, 0), R.code(r, 1), g.shields], [2, 'o', 's', [2, 1]]);

// rule 3: 12 rounds, every round has an empty square for both, the game ends after round 12
for (let seed = 1; seed <= 300; seed++) {
  g = R.create(seed); const rnd = R.rng(seed);
  while (!g.over) {
    assert.ok(R.empties(g.board).length >= 1, 'at least 1 empty square');
    const x = R.botPick(R.view(g, 0), 1 + (seed % 3), rnd), y = R.botPick(R.view(g, 1), 1 + ((seed >> 1) % 3), rnd);
    assert.ok(R.play(g, x, y), 'a bot pick is always legal');
  }
  assert.equal(g.hist.length, 12); assert.ok(R.empties(g.board).length >= 1);
  assert.ok(g.shields.every((s) => s >= 0 && s <= 2));
}
assert.equal(R.play(g, P(R.empties(g.board)[0]), P(R.empties(g.board)[0])), null, 'no round 13');

// rule 11: the largest group, up / down / left / right only
const B = (rows) => rows.join('').split('').map((c) => ({ '.': 0, b: 1, o: 2, w: 3 }[c]));
let bd = B(['b....', 'b....', 'bbb..', '.....', '....b']);   // an L of 5 + one alone
assert.deepEqual([R.largest(bd, 1).n, R.largest(bd, 1).cells, R.total(bd, 1)], [5, [0, 5, 10, 11, 12], 6], 'the L-shape counts as one group');
bd = B(['b....', '.b...', '..b..', '...b.', 'bb..b']);   // a diagonal: 5 groups of 1, plus a pair
assert.equal(R.largest(bd, 1).n, 2, 'a diagonal does not join'); assert.equal(R.groups(bd, 1).length, 6);
bd = B(['bo...', 'ob...', '.....', '.....', '.....']); assert.deepEqual([R.largest(bd, 1).n, R.largest(bd, 2).n], [1, 1], 'diagonal pairs stay apart');
// rule 12: higher wins; equal → more squares; still equal → 🤝
const res = (rows) => R.result({ board: B(rows) });
let x = res(['bbb..', 'o.o.o', '.....', '.....', '.....']); assert.deepEqual([x.score, x.total, x.win], [[3, 1], [3, 3], 0], 'the bigger group wins');
x = res(['bb.oo', 'b..o.', 'w....', 'o....', '.....']); assert.deepEqual([x.score, x.total, x.win], [[3, 3], [3, 4], 1], 'equal groups: more squares wins');
x = res(['bb.oo', 'b..o.', '.....', '.....', '.....']); assert.deepEqual([x.score, x.total, x.win], [[3, 3], [3, 3], -1], 'still equal: 🤝');
x = res(['bbo..', 'b.o..', '..o..', '.....', '.....']); assert.deepEqual(x.groups, [[0, 1, 5], [2, 7, 12]], 'the outlines are the largest groups');

// the bot never sees the other pick: the view holds only the board, the 🛡 counts and the round
g = R.create(5); R.play(g, P(12), P(13));
const v = R.view(g, 1);
assert.deepEqual(Object.keys(v).sort(), ['board', 'me', 'n', 'op', 'plan', 'rounds', 'round', 'shields'].sort(), 'no pick in the view');
assert.ok(!('pick' in v) && !('you' in v)); assert.deepEqual([v.me, v.op, v.shields], [2, 1, [2, 2]]);
v.board[0] = 1; assert.equal(g.board[0], R.EMPTY, 'a copy: the bot cannot write the board');
// rule 14: 🥄 turns 🛡 on in its two planned rounds; rule 15: 🥄🥄 grows its group and shields when my best is its best
g = R.create(21); let on = [];
while (!g.over) { const p = R.botPick(R.view(g, 1), 1, R.rng(g.round)); if (p.sh) on.push(g.round); R.play(g, R.autoPick(g, null), p); }
assert.deepEqual(on, g.plan.slice().sort((m, n) => m - n), '🥄 turns 🛡 on in 2 random rounds');
bd = B(['oo...', '.....', '.....', '.....', '....b']);
let mv = R.botPick({ n: 5, board: bd, me: 2, op: 1, shields: [2, 2], round: 3, rounds: 12, plan: [1, 2] }, 2, R.rng(1));
assert.ok([2, 5, 6].includes(mv.sq) && mv.sh === false, '🥄🥄 grows its own group (no 🛡 when my best is not its best)');
bd = B(['oo...', '.....', '.....', '.....', 'bb...']);
for (let s = 1; s <= 30; s++) { mv = R.botPick({ n: 5, board: bd, me: 2, op: 1, shields: [1, 2], round: 3, rounds: 12, plan: [1, 2] }, 2, R.rng(s)); assert.ok([2, 5, 6].includes(mv.sq)); }
// 🧠 Hard blocks a square that would join two of my groups
bd = B(['bb.bb', '.....', '.....', 'oo...', '.....']);
mv = R.botPick({ n: 5, board: bd, me: 2, op: 1, shields: [2, 2], round: 5, rounds: 12, plan: [1, 2] }, 3, R.rng(3));
assert.equal(mv.sq, 2, '🧠 takes C1, the square that would join two of my groups');
// a 🧠 move is quick on a phone
let t0 = Date.now(); g = R.create(77); while (!g.over) R.play(g, R.botPick(R.view(g, 0), 3, R.rng(g.round)), R.botPick(R.view(g, 1), 3, R.rng(g.round + 50)));
assert.ok(Date.now() - t0 < 1500, 'a whole 🧠 vs 🧠 game in < 1.5 s (' + (Date.now() - t0) + ' ms)');

// rule 18: 3000 bot games a pairing, sides swapped every other game
function game(l0, l1, seed) {
  const gg = R.create(seed), r0 = R.rng(seed * 7 + 1), r1 = R.rng(seed * 13 + 5);
  while (!gg.over) assert.ok(R.play(gg, R.botPick(R.view(gg, 0), l0, r0), R.botPick(R.view(gg, 1), l1, r1)));
  return R.result(gg).win;
}
const N = 3000, NAME = { 1: 'Easy', 2: 'Medium', 3: 'Hard' }, out = {};
for (const [p, q] of [[3, 2], [2, 1], [3, 1]]) {
  const c = { w: 0, d: 0, l: 0 };
  for (let i = 1; i <= N; i++) { const w = i % 2 ? game(p, q, i) : ((z) => (z === -1 ? -1 : 1 - z))(game(q, p, i)); c[w === 0 ? 'w' : w === -1 ? 'd' : 'l']++; }
  out[p + '' + q] = c;
  console.log('  ' + NAME[p] + ' vs ' + NAME[q] + ': ' + [c.w, c.d, c.l].map((k) => (k / N * 100).toFixed(1) + ' %').join(' / '));
}
assert.ok(out['32'].w / N >= 0.6, '🧠 beats 🥄🥄 ≥ 60 %'); assert.ok(out['21'].w / N >= 0.7, '🥄🥄 beats 🥄 ≥ 70 %'); assert.ok(out['31'].w / N >= 0.7);
for (const k of ['32', '21']) assert.ok(out[k].d / N <= 0.1, 'draws ≤ 10 % (' + k + ')');
const line = ['32', '21', '31'].map((k) => NAME[k[0]] + ' vs ' + NAME[k[1]] + ' ' + [out[k].w, out[k].d, out[k].l].map((z) => (z / N * 100).toFixed(1)).join(' / ')).join(' · ');
const head = fs.readFileSync(path.resolve('public/grid-rules.js'), 'utf8').slice(0, 2500);
assert.ok(head.includes(line), 'the header of public/grid-rules.js holds this run: ' + line);
console.log('grid-rules-check: OK — 5 × 5 · 12 rounds · 🛡 2 · 20 s; clash table (t · 🧱 · s/x · 🧱), 🛡 spent clash or not, out of time = tapped or random and never 🛡, ≥ 1 empty square, L-shape joins / diagonal does not, both tie-breaks + 🤝, the bot sees no pick; ' + line);
