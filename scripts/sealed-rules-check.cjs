// 💰 sealed-rules.js: seats 3–6, 💰 25 each, the 8 prizes, a bid 0…chips once a round, the top bid takes the prize (+ roll-over) and
// pays, a tie at the top pays and rolls over, all 0 rolls over, the roll-over after the last prize is lost, time-out = 0, the
// most-💰 bonus (+3, shared on a tie), ranking ⭐ then 💰 — and 3000 bot games: they always end, no 💰 below 0, every ⭐ is
// either won or lost, and the levels win in order (🥄 < 🥄🥄 < 🧠) against each other.
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require(path.resolve('public/sealed-rules.js'));
const P = (lv) => lv.map((l, i) => ({ id: 'p' + i, name: 'P' + i, bot: true, level: l }));
const play = (g, bids) => { bids.forEach((v, s) => assert.ok(R.bid(g, s, v), 'bid ' + v + ' by seat ' + s)); };

// the table
assert.throws(() => R.create(P([1, 1]), 1)); assert.throws(() => R.create(P(Array(10).fill(1)), 1)); assert.doesNotThrow(() => R.create(P(Array(9).fill(1)), 1));
assert.equal(R.CHIPS, 25); assert.equal(R.BONUS, 3);
assert.deepEqual(R.PRIZES, [1, 1, 2, 3, 3, 4, 5, 6]);
let g = R.create(P([1, 2, 3, 2]), 42);
assert.equal(g.round, 1); assert.equal(g.phase, 'bid'); assert.equal(R.rounds(g), 8);
assert.deepEqual(g.order.slice().sort(), R.PRIZES.slice().sort(), 'the 8 prizes, shuffled');
assert.ok(g.players.every((p) => p.chips === 25 && p.stars === 0));
assert.equal(R.nextPrize(g), g.order[1], 'everyone sees the next prize');
assert.deepEqual(R.create(P([1, 2, 3]), 9).order, R.create(P([1, 2, 3]), 9).order, 'one seed, one game');

// a bid: whole numbers 0…chips, once a round
assert.equal(R.bid(g, 0, -1), false); assert.equal(R.bid(g, 0, 26), false); assert.equal(R.bid(g, 0, 2.5), false); assert.equal(R.bid(g, 9, 1), false);
assert.equal(R.bid(g, 0, 5), true); assert.equal(R.bid(g, 0, 4), false, 'sealed: no second bid');
assert.deepEqual(R.waiting(g), [1, 2, 3]); assert.equal(g.phase, 'bid', 'the round waits for every seat');

// the top bid takes the prize and pays; the others pay nothing
g.order = [4, 2, 6, 1, 3, 5, 1, 3];
g.bids = [null, null, null, null];
play(g, [5, 3, 0, 4]);
assert.equal(g.phase, 'show'); assert.equal(g.res.win, 0); assert.equal(g.res.stake, 4);
assert.deepEqual(g.players.map((p) => p.chips), [20, 25, 25, 25]); assert.deepEqual(g.players.map((p) => p.stars), [4, 0, 0, 0]);
assert.equal(R.bid(g, 1, 1), false, 'no bids while the round is shown');
assert.ok(R.next(g)); assert.equal(g.round, 2); assert.equal(g.phase, 'bid');

// 💥 a tie at the top: both pay, nobody takes it, the prize rolls over onto the next one
play(g, [6, 6, 2, 0]);
assert.equal(g.res.win, -1); assert.deepEqual(g.res.tie, [0, 1]);
assert.deepEqual(g.players.map((p) => p.chips), [14, 19, 25, 25], 'the tied seats pay, the others do not');
assert.equal(g.pot, 2); R.next(g);
assert.equal(R.prize(g), 6); assert.equal(R.stake(g), 8, 'prize 6 + 2 rolled over');
play(g, [0, 0, 7, 1]);
assert.equal(g.res.win, 2); assert.equal(g.players[2].stars, 8); assert.equal(g.players[2].chips, 18); assert.equal(g.pot, 0, 'a win takes the roll-over');
R.next(g);

// everyone bids 0 (or runs out of time): the prize rolls over, nobody pays
assert.ok(R.bid(g, 1, 0)); assert.ok(R.timeout(g));
assert.deepEqual(g.res.bids, [0, 0, 0, 0]); assert.equal(g.res.win, -1); assert.deepEqual(g.res.tie, []); assert.equal(g.pot, 1);
R.next(g);
play(g, [3, 0, 0, 0]); assert.equal(g.res.stake, 4); assert.equal(g.players[0].stars, 8); R.next(g);   // round 5: ⭐ 3 + 1
play(g, [0, 5, 0, 0]); R.next(g);   // round 6: ⭐ 5 to seat 1
play(g, [0, 0, 0, 1]); R.next(g);   // round 7: ⭐ 1 to seat 3
// the last prize tied: paid, and the roll-over is lost
play(g, [2, 2, 0, 0]);
assert.equal(g.res.lost, 3); assert.equal(g.pot, 0);
assert.equal(R.next(g), true); assert.equal(g.phase, 'end'); assert.equal(R.next(g), false);
// 💰 left 9 · 12 · 18 · 24 → seat 3 has the most: ⭐ +3
assert.deepEqual(g.players.map((p) => p.chips), [9, 12, 18, 24]);
assert.deepEqual(g.players.map((p) => p.bonus), [0, 0, 0, 3]);
assert.deepEqual(g.final, [8, 5, 8, 4]);
assert.deepEqual(R.ranking(g), [2, 0, 1, 3], '⭐ first, then more 💰 left');
assert.deepEqual(R.winners(g), [2]);

// the bonus is shared on a tie for the most 💰, and nobody gets it when everyone has 0
g = R.create(P([1, 1, 1]), 5); g.order = [1, 1, 1, 1, 1, 1, 1, 1];
for (let r = 0; r < 8; r++) { play(g, r === 0 ? [1, 0, 0] : [0, 0, 0]); R.next(g); }
assert.deepEqual(g.players.map((p) => p.bonus), [0, 3, 3]);
assert.deepEqual(R.winners(g), [1, 2], 'same ⭐ and same 💰: both first');
g = R.create(P([1, 1, 1]), 6, { chips: 1 }); g.order = [1, 1, 1, 1, 1, 1, 1, 1];
play(g, [1, 1, 1]); R.next(g); for (let r = 1; r < 8; r++) { R.timeout(g); R.next(g); }
assert.deepEqual(g.players.map((p) => p.bonus), [0, 0, 0], 'no bonus for 0 💰');

// 🤖 3000 bot games: legal bids, they end, 💰 never below 0, every ⭐ is won or lost
const total = R.PRIZES.reduce((a, b) => a + b, 0);
for (let i = 0; i < 3000; i++) {
  const n = 3 + (i % 4), lv = Array.from({ length: n }, (_, j) => 1 + ((i + j) % 3));
  g = R.create(P(lv), 1 + i);
  let steps = 0, lost = 0;
  while (g.phase !== 'end') {
    for (let s = 0; s < g.n; s++) { const b = R.botBid(g, s); assert.ok(R.canBid(g, s, b), 'a bot bids within its 💰: ' + b + ' of ' + g.players[s].chips); R.bid(g, s, b); }
    lost += g.res.lost; R.next(g); assert.ok(++steps <= 8);
  }
  assert.ok(g.players.every((p) => p.chips >= 0 && p.chips <= 25));
  assert.equal(g.players.reduce((a, p) => a + p.stars, 0) + lost, total, 'every ⭐ is won or lost');
}

// the levels in order, 4 seats, every seat order (owner 2026-11-30: tuned on 25 💰 · ⭐ +3; fair share 25 %)
function share(who, rest, N) {
  let w = 0;
  for (let i = 0; i < N; i++) {
    const lv = [who, rest, rest, rest], k = i % 4, ss = lv.slice(k).concat(lv.slice(0, k));
    g = R.create(P(ss), 900 + i);
    while (g.phase !== 'end') { for (let s = 0; s < g.n; s++) R.bid(g, s, R.botBid(g, s)); R.next(g); }
    const win = R.winners(g); win.forEach((s) => { if (ss[s] === who) w += 1 / win.length; });
  }
  return w / N;
}
const easy = share(1, 2, 800), hard = share(3, 2, 800), mid = share(2, 3, 800);
assert.ok(easy < 0.22, '🥄 Easy loses to 🥄🥄 Medium: ' + easy);
assert.ok(hard > 0.30, '🧠 Hard beats 🥄🥄 Medium: ' + hard);
assert.ok(mid < 0.28, '🥄🥄 Medium does not beat 🧠 Hard: ' + mid);
console.log('sealed-rules-check ✅ easy ' + (easy * 100).toFixed(0) + '% · hard ' + (hard * 100).toFixed(0) + '% · medium vs hard ' + (mid * 100).toFixed(0) + '% (fair 25%)');
