// 🃏 liar-rules.js: 2–6 seats, ❤ 3 each, 3 hidden cards 0–5 a round, say "at least n" higher than the last or call 🤥 Liar,
// the reveal (total ≥ n → the caller loses a ❤, else the claimer), the loser starts next (or the next seat still in), ❤ 0 = out,
// the last seat in wins, out of time = one more, the ranking — and 600 bot games that always end, plus the levels in order
// (🥄 < 🥄🥄 < 🧠) against each other, and a 🧠 move fast enough for a phone.
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require(path.resolve('public/liar-rules.js'));
const P = (lv) => lv.map((l, i) => ({ id: 'p' + i, name: 'P' + i, bot: true, level: l }));

// the table
assert.throws(() => R.create(P([1]), 1)); assert.throws(() => R.create(P(Array(10).fill(1)), 1)); assert.doesNotThrow(() => R.create(P(Array(9).fill(1)), 1));
assert.deepEqual([R.CARDS, R.MAXV, R.LIVES], [3, 5, 3]);
let g = R.create(P([2, 2, 2]), 7);
assert.equal(g.phase, 'talk'); assert.equal(g.round, 1);
assert.ok(g.players.every((p) => p.lives === 3 && p.hand.length === 3 && p.hand.every((c) => c >= 0 && c <= 5 && c === Math.floor(c))));
assert.equal(R.tableCards(g), 9); assert.equal(R.top(g), 45);
assert.deepEqual(R.create(P([1, 1]), 9).players.map((p) => p.hand), R.create(P([1, 1]), 9).players.map((p) => p.hand), 'one seed, one deal');

// a round: say higher, in turn; call only on a claim
g.players[0].hand = [5, 5, 0]; g.players[1].hand = [1, 2, 3]; g.players[2].hand = [0, 0, 4]; g.turn = 0; g.starter = 0;   // total 20
assert.equal(R.canCall(g, 0), false, 'no claim yet: no call');
assert.equal(R.say(g, 1, 5), false, 'not your turn');
assert.equal(R.say(g, 0, 0), false); assert.equal(R.say(g, 0, 46), false); assert.equal(R.say(g, 0, 2.5), false);
assert.ok(R.say(g, 0, 12)); assert.equal(g.turn, 1); assert.equal(R.minSay(g), 13);
assert.equal(R.say(g, 1, 12), false, 'not higher'); assert.ok(R.say(g, 1, 18)); assert.ok(R.say(g, 2, 21));
assert.deepEqual(g.talk.map((t) => t.by + ':' + t.n), ['0:12', '1:18', '2:21']);
// 🤥 on 21: the table holds 20 < 21 → the claimer (seat 2) loses a ❤
assert.ok(R.call(g, 0));
assert.equal(g.phase, 'show'); assert.deepEqual([g.res.total, g.res.claim, g.res.loser, g.res.truth], [20, 21, 2, false]);
assert.deepEqual(g.players.map((p) => p.lives), [3, 3, 2]);
assert.equal(R.say(g, 1, 30), false, 'no talk while the cards are shown');
// the loser starts the next round
assert.ok(R.next(g)); assert.equal(g.round, 2); assert.equal(g.turn, 2); assert.equal(g.claim, null); assert.deepEqual(g.talk, []);
// a true claim: the caller loses
g.players[0].hand = [3, 3, 3]; g.players[1].hand = [3, 3, 3]; g.players[2].hand = [3, 3, 3];   // 27
assert.ok(R.say(g, 2, 27)); assert.ok(R.call(g, 0)); assert.deepEqual([g.res.truth, g.res.loser], [true, 0]);
// out of time: one more than the last claim; at the top the claim is called
R.next(g); assert.equal(g.turn, 0);
assert.ok(R.timeout(g)); assert.deepEqual(g.talk[0], { by: 0, n: 1, auto: true });
g.claim = { n: R.top(g), by: 0 }; g.turn = 1; assert.ok(R.timeout(g)); assert.equal(g.phase, 'show', 'nothing higher to say: called');

// ❤ 0 = out; the seat after the loser starts if the loser is out; the last seat in wins; the ranking
g = R.create(P([1, 1, 1]), 3); g.players[1].lives = 1;
g.players[0].hand = [0, 0, 0]; g.players[1].hand = [0, 0, 0]; g.players[2].hand = [0, 0, 0]; g.turn = 1;
R.say(g, 1, 5); R.call(g, 2);   // 0 < 5 → seat 1 loses its last ❤
assert.equal(g.res.out, true); R.next(g);
assert.equal(g.turn, 2, 'the loser is out: the next seat still in starts'); assert.deepEqual(R.alive(g), [0, 2]); assert.equal(R.tableCards(g), 6);
assert.equal(g.players[1].hand.length, 0, 'no cards for a seat that is out');
g.players[0].lives = 1; g.players[0].hand = [0, 0, 0]; g.players[2].hand = [0, 0, 0]; g.turn = 2;
R.say(g, 2, 1); R.call(g, 0);   // 0 < 1 → seat 2 loses
g.players[2].lives = 0; g.players[2].outAt = g.hist.length; R.next(g);
assert.equal(g.phase, 'end'); assert.equal(g.winner, 0); assert.deepEqual(R.ranking(g), [0, 2, 1], 'the winner, then who went out later');

// 🤖 600 bot games: legal moves, they end, ❤ never below 0, one winner
for (let i = 0; i < 600; i++) {
  const n = 2 + (i % 5), lv = Array.from({ length: n }, (_, j) => 1 + ((i + j) % 3));
  g = R.create(P(lv), 1 + i); let steps = 0;
  while (g.phase !== 'end') {
    if (g.phase === 'talk') { const m = R.botMove(g, g.turn); if (m.call) assert.ok(R.call(g, g.turn), 'a bot calls only on a claim'); else assert.ok(R.say(g, g.turn, m.say), 'a bot says a legal n: ' + m.say); }
    else R.next(g);
    assert.ok(++steps < 3000);
  }
  assert.equal(R.alive(g).length, 1); assert.ok(g.players.every((p) => p.lives >= 0));
}

// the levels in order, 4 seats, every seat order (fair share 25 %)
function share(who, rest, N) {
  let w = 0;
  for (let i = 0; i < N; i++) {
    const lv = [who, rest, rest, rest], k = i % 4, ss = lv.slice(k).concat(lv.slice(0, k));
    g = R.create(P(ss), 700 + i);
    while (g.phase !== 'end') { if (g.phase === 'talk') { const m = R.botMove(g, g.turn); m.call ? R.call(g, g.turn) : R.say(g, g.turn, m.say); } else R.next(g); }
    if (ss[g.winner] === who) w++;
  }
  return w / N;
}
const easy = share(1, 2, 200), hard = share(3, 2, 200), mid = share(2, 3, 200);
assert.ok(easy < 0.15, '🥄 Easy loses to 🥄🥄 Medium: ' + easy);
assert.ok(hard > 0.3, '🧠 Hard beats 🥄🥄 Medium: ' + hard);
assert.ok(mid < 0.22, '🥄🥄 Medium does not beat 🧠 Hard: ' + mid);
// a 🧠 move on a full table is quick enough for a phone
g = R.create(P([3, 3, 3, 3, 3, 3]), 11); R.say(g, g.turn, 20);
const t0 = Date.now(); for (let i = 0; i < 20; i++) R.botMove(g, g.turn); const ms = (Date.now() - t0) / 20;
assert.ok(ms < 60, '🧠 move ' + ms.toFixed(1) + ' ms');
console.log('liar-rules-check ✅ easy ' + (easy * 100).toFixed(0) + '% · hard ' + (hard * 100).toFixed(0) + '% · medium vs hard ' + (mid * 100).toFixed(0) + '% (fair 25%) · 🧠 move ' + ms.toFixed(1) + ' ms');
