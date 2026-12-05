// 🎪 party-rules.js (docs/features/party-night.md, stage 1 + 🎯 Point Eight 2026-12-05, no browser). Each assert's message quotes its
// rule in the doc: rule 1 over 10 000 nights (each of the 4 mini-games ≥ 1, never twice in a row); places + ties (rule 2) on hand-made
// places; ×2 in round 5; the shared win; 🎈 pop point range + weights, pop = 0, the time keeps the size, all popped share last; 🐑
// scoring incl. equal and empty gates, a random gate on time-out; ⏱ the gap both ways, no tap = last; 🎯 whole number 0–100, target
// 0.8 × the average (2 dec), nearest wins, equal distance shares the higher place, a random number on time-out; the bots never read
// hidden values (a view without them); rule 18 over 2000 nights a cell, now with the 4th game in the night
// (PARTY_SIM=1 prints the numbers; they are in the header of public/party-rules.js).
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require(path.resolve('public/party-rules.js'));
const P = (lv) => lv.map((l, i) => ({ id: 'p' + i, name: 'P' + i, bot: true, level: l }));
/** a night whose round in play is mini-game k */
function at(k, seed, lv) { const g = R.create(P(lv || [2, 2, 2, 2]), seed || 1); while (R.cur(g).game !== k) { R.botRound(g); R.finish(g); R.next(g); } return g; }

// ---- the night -----------------------------------------------------------------------------------------------------------------
assert.throws(() => R.create(P([1, 1]), 1), /3–6/); assert.throws(() => R.create(P([1, 1, 1, 1, 1, 1, 1]), 1)); assert.doesNotThrow(() => R.create(P([1, 1, 1, 1, 1, 1]), 1));
const seen = new Set();
for (let i = 0; i < 10000; i++) {
  const o = R.create(P([2, 2, 2]), 11 + i * 13).order; seen.add(o.join(''));
  assert.equal(o.length, 5, 'rule 1: A night has 5 rounds.');
  assert.ok(['b', 'g', 't', 'p'].every((k) => o.includes(k)), 'rule 1: The 4 mini-games each come at least once.');
  assert.ok(o.every((k, j) => !j || k !== o[j - 1]), 'rule 1: the same mini-game never comes twice in a row.');
}
assert.ok(seen.size >= 25, 'rule 1: the order is random per night (' + seen.size + ' different orders in 10 000 nights)');

assert.deepEqual(R.places([5, 9, 5, 1]), [2, 1, 2, 4], 'rule 2: Players who tie share the higher place.');
assert.deepEqual(R.places([7, 7, 3, 1]), [1, 1, 3, 4], 'rule 2: two 1sts both get 3, the next is 3rd.');
assert.deepEqual(R.places([7, 7, 3, 1]).map((p) => R.points(p, 1)), [3, 3, 1, 0], 'rule 2: two 1sts both get 3, the next is 3rd (1 point).');
assert.deepEqual([1, 2, 3, 4, 5, 6].map((p) => R.points(p, 2)), [3, 2, 1, 0, 0, 0], 'rule 2: 1st = 3 · 2nd = 2 · 3rd = 1, the rest 0.');
assert.deepEqual([1, 2, 3, 4].map((p) => R.points(p, 5)), [6, 4, 2, 0], 'rule 3: Round 5 counts double.');
let g = R.playNight([2, 2, 2, 2], 99);
assert.ok(g.rounds.every((x) => x.gain.every((p, s) => p === R.points(x.place[s], x.round))), 'rule 2 + 3: every round gives the points of its places');
assert.deepEqual(g.pts, g.players.map((p, s) => g.rounds.reduce((a, x) => a + x.gain[s], 0)), 'the night total is the sum of the rounds');
assert.ok(g.rounds[4].gain.some((x) => x >= 4), 'rule 3: round 5 gives ×2 (6 / 4 / 2)');
assert.deepEqual(R.leaders([9, 12, 12, 4]), [1, 2], 'rule 4: A tie at the top: all of them win (🤝 shared win).');
assert.deepEqual(R.leaders([15, 12, 3, 4]), [0], 'rule 4: Most points after round 5 wins the night.');
let shared = 0; for (let i = 0; i < 500; i++) { const n = R.playNight([2, 2, 2, 2], 7 + i); if (n.over.win.length > 1) { shared++; assert.ok(n.over.win.every((s) => n.pts[s] === Math.max(...n.pts))); } }
assert.ok(shared > 0, 'rule 4: shared wins happen and every sharer has the top points');

// rule 5: nobody sees another player's move until the round result
g = at('b', 3); R.pump(g, 1); R.pump(g, 1); R.stop(g, 1);
let v = R.view(g, 0); assert.ok(!('pop' in v.play) && !JSON.stringify(v.play).includes('"size":[') && v.play.size === 0, 'rule 5: nobody sees another player\'s move until the round result (🎈 sizes hidden)');
assert.equal(v.play.done[1], true, 'only "done" (✋) shows for the others');
g = at('g', 4); R.pick(g, 1, 2); v = R.view(g, 0);
assert.ok(!JSON.stringify(v).includes('"now"') && v.play.mine === -1 && v.play.chose[1] === true && v.play.picks.length === 0, 'rule 5: 🐑 shows the picks only after the gate closes');
g = at('t', 5); R.go(g, 1); R.clock(g, 1, 9.8); v = R.view(g, 0); assert.ok(v.play.time === null && v.play.stop[1] === true, 'rule 5: ⏱ the others\' times stay hidden');

// ---- 🎈 Pop Last ------------------------------------------------------------------------------------------------------------------
const r0 = R.rng(1234), cnt = {}; const N6 = 60000;
for (let i = 0; i < N6; i++) { const k = R.popPoint(r0); cnt[k] = (cnt[k] || 0) + 1; }
assert.deepEqual(Object.keys(cnt).map(Number).sort((a, b) => a - b), [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], 'rule 6: a hidden pop point, drawn each round from 8–20 pumps');
const band = (a, b) => { let s = 0; for (let k = a; k <= b; k++) s += cnt[k]; return s / N6; };
assert.ok(Math.abs(band(8, 10) - 1 / 6) < 0.01 && Math.abs(band(11, 17) - 2 / 3) < 0.01 && Math.abs(band(18, 20) - 1 / 6) < 0.01, 'rule 6: weighted towards the middle: 8–10 ⅙ · 11–17 ⅔ · 18–20 ⅙');
assert.ok(Math.abs([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].reduce((a, k) => a + R.popChance(k), 0) - 1) < 1e-9, 'the bots\' pop-point odds add up to 1');
g = at('b', 6); const B = R.cur(g); B.pop = 5;
assert.ok(B.size.every((x) => x === 0), 'rule 6: Everyone gets the same balloon');
for (let i = 1; i <= 4; i++) assert.deepEqual(R.pump(g, 0), { ok: true, size: i, popped: false }, 'rule 7: 🎈 Pump = +1 size.');
assert.deepEqual(R.pump(g, 0), { ok: true, size: 0, popped: true }, 'rule 7: Reach the pop point → 💥 it pops: size 0 for this round.');
assert.equal(R.pump(g, 0).ok, false, 'no pumping after a pop');
R.pump(g, 1); R.pump(g, 1); R.pump(g, 1); assert.deepEqual(R.stop(g, 1), { ok: true, size: 3 }, 'rule 8: ✋ Stop keeps the size.');
assert.equal(R.pump(g, 1).ok, false, 'no pumping after ✋ Stop');
R.pump(g, 2); R.pump(g, 2); R.pump(g, 2); R.pump(g, 2);   // seat 2 is still pumping at 4 when the time ends; seat 3 never pumped
let F = R.finish(g);
assert.deepEqual([F.stop[2], F.size[2]], [true, 4], 'rule 8: Out of time (25 s) = stops where it is.');
assert.deepEqual(F.place, [4, 2, 1, 3], 'rule 9: Place = biggest kept size (popped = last).');
g = at('b', 7); R.cur(g).pop = 3; for (const s of [0, 1, 2]) { R.pump(g, s); R.pump(g, s); R.pump(g, s); } R.pump(g, 3); R.stop(g, 3);
F = R.finish(g); assert.deepEqual(F.place, [4, 4, 4, 1], 'rule 9: all popped share last.');
g = at('b', 8, [2, 2, 2]); R.cur(g).pop = 2; for (const s of [0, 1, 2]) { R.pump(g, s); R.pump(g, s); }
F = R.finish(g); assert.deepEqual([F.place, F.gain], [[3, 3, 3], [1, 1, 1].map((x) => x * (F.round === 5 ? 2 : 1))], 'rule 9: all popped share last (3 seats: last = 3rd)');

// ---- 🐑 Lonely Gate -------------------------------------------------------------------------------------------------------------
assert.deepEqual(R.leaves([0, 1, 1, 2, 2, 2]), [3, 1, 1, 0, 0, 0], 'rule 11: the fewest 🌿 3 each, the middle 🌿 1, the most 0');
assert.deepEqual(R.leaves([0, 0, 1, 1, 2]), [1, 1, 1, 1, 3], 'rule 11: gates with the same count share the higher score');
assert.deepEqual(R.leaves([0, 1, 1, 2]), [3, 0, 0, 3], 'rule 11: equal fewest share 🌿 3, the most 0');
assert.deepEqual(R.leaves([0, 0, 0, 1]), [1, 1, 1, 3], 'rule 11: an empty gate is not counted');
assert.deepEqual(R.leaves([2, 2, 2, 2]), [3, 3, 3, 3], 'rule 11: one gate for all (the others empty) = the fewest');
g = at('g', 9); assert.equal(R.cur(g).k, 0);
assert.equal(R.pick(g, 0, 3).ok, false, 'rule 10: 3 gates (🟥 🟨 🟦)');
for (const [s, x] of [[0, 0], [1, 1], [2, 1], [3, 2]]) R.pick(g, s, x);
assert.deepEqual(R.view(g, 0).play.picks, [], 'rule 10: everyone taps a gate in secret');
assert.deepEqual(R.open(g), [3, 0, 0, 3], 'rule 10: then the gates open together');
const outs = new Set(); for (let i = 0; i < 60; i++) { const h = at('g', 100 + i); R.pick(h, 1, 0); R.pick(h, 2, 0); R.pick(h, 3, 0); assert.equal(R.timedOut(h, 0), true); R.open(h); outs.add(R.cur(h).picks[0][0]); }
assert.deepEqual([...outs].sort(), [0, 1, 2], 'rule 12: Out of time (11 s) = a random gate.');
g = at('g', 10); const plan = [[0, 1, 1, 2], [2, 0, 0, 1], [1, 1, 2, 2]];
plan.forEach((pk) => { pk.forEach((x, s) => R.pick(g, s, x)); R.open(g); });
F = R.finish(g);
assert.deepEqual(F.leaf, plan.map(R.leaves).reduce((a, l) => a.map((x, s) => x + l[s]), [0, 0, 0, 0]), 'rule 13: 🌿 over the 3 picks');
assert.deepEqual(F.place, R.places(F.leaf), 'rule 13: Place = most 🌿 over the 3 picks.');
assert.equal(F.picks.length, 3, 'rule 10: 3 picks');

// ---- ⏱ Ten Seconds ----------------------------------------------------------------------------------------------------------------
g = at('t', 11, [2, 2, 2, 2, 2]);
assert.equal(R.clock(g, 0, 10).ok, false, 'rule 14: Tap ▶ Go to start your own clock');
R.go(g, 0); assert.equal(R.go(g, 0).ok, false, 'one ▶ Go');
assert.deepEqual(R.clock(g, 0, 10.42), { ok: true, time: 10.42, gap: 0.42 }, 'rule 15: the gap (+0.42 / −0.17)');
R.go(g, 1); assert.equal(R.clock(g, 1, 9.83).gap, -0.17, 'rule 15: the gap (+0.42 / −0.17)');
R.go(g, 2); R.clock(g, 2, 10.17); R.go(g, 3);   // seat 3 went but never stopped; seat 4 never tapped ▶ Go
F = R.finish(g);
assert.equal(F.place[1], F.place[2], 'rule 16: early and late are the same');
assert.deepEqual(F.place, [3, 1, 1, 5, 5], 'rule 16: Place = smallest gap. Never tapped ▶ Go, or no ✋ Stop by 20 s = last.');

// ---- 🎯 Point Eight (owner approved 2026-12-05, ×0.8) -------------------------------------------------------------------------------
g = at('p', 15);
assert.equal(R.point(g, 0, 101).ok, false, 'rule 26: a whole number 0–100'); assert.equal(R.point(g, 0, -1).ok, false); assert.equal(R.point(g, 0, 40.5).ok, false, 'rule 26: a whole number 0–100');
assert.equal(R.point(g, 0, 0).ok, true); assert.equal(R.point(g, 0, 100).ok, true, 'rule 26: 0 and 100 both count');
assert.equal(R.point(g, 0, 37).ok, true, 'rule 26: the pick can change until the time ends');
v = R.view(g, 1);
assert.ok(v.play.mine == null && v.play.chose[0] === true && !JSON.stringify(v.play).includes('37'), 'rule 5: nobody sees another player\'s number before the lock-in — only that they chose');
[52, 61, 70].forEach((x, i) => R.point(g, i + 1, x));
F = R.finish(g);
assert.deepEqual([F.avg, F.target], [55, 44], 'rule 27: 🎯 target = 0.8 × the average (37+52+61+70 → 55 → 44)');
assert.deepEqual(F.place, [1, 2, 3, 4], 'rule 28: Place = nearest to the 🎯 target.');
assert.deepEqual(F.out, [false, false, false, false], 'nobody timed out');
assert.equal(R.target([33, 33, 34]), 26.67, 'rule 27: the target keeps 2 decimals (100/3 × 0.8 = 26.67)');
g = at('p', 16); [[0, 10], [1, 30], [2, 25], [3, 35]].forEach(([s, x]) => R.point(g, s, x));
F = R.finish(g);   // sum 100 → target 20: distances 10 · 10 · 5 · 15
assert.deepEqual(F.place, [2, 2, 1, 4], 'rule 28: equal distance shares the higher place (Party Night tie rule).');
assert.ok(F.gain[0] === F.gain[1] && F.gain[0] === R.points(2, F.round), 'rule 28: both tied seats take the 2nd-place points');
const rnd = new Set();
for (let i = 0; i < 80; i++) { const h = at('p', 300 + i); [1, 2, 3].forEach((s) => R.point(h, s, 50)); const X = R.finish(h); assert.equal(X.out[0], true, 'rule 26: out of time is marked'); rnd.add(X.num[0]); }
assert.ok(rnd.size > 10 && [...rnd].every((x) => x >= 0 && x <= 100 && x === Math.round(x)), 'rule 26: Out of time = a random whole number 0–100 (' + rnd.size + ' values seen)');

// ---- 🤖 rule 17: no peeking ---------------------------------------------------------------------------------------------------------
g = at('b', 12, [3, 3, 3, 3]); v = R.view(g, 1);
assert.ok(!JSON.stringify(v.play).includes('pop"') && !('pop' in v.play), 'rule 17: they never get the pop point');
const tgt = (pop) => { const h = JSON.parse(JSON.stringify(g)); R.cur(h).pop = pop; return [1, 2, 3].map((lv) => R.botTarget(R.view(h, 1), lv, R.rng(5))).join(); };
assert.ok([8, 12, 15, 20].every((p) => tgt(p) === tgt(8)), 'rule 17: Bots play by the same rules with no peeking (the 🎈 target does not depend on the pop point)');
const rr = R.rng(9); for (let i = 0; i < 500; i++) { const e = R.botTarget(v, 1, rr), m = R.botTarget(v, 2, rr); assert.ok(e >= 6 && e <= 14, '🎈: Easy stops at a random 6–14'); assert.ok(m >= 10 && m <= 13, '🎈: Medium stops around 11 (a random 10–13)'); }
g = at('g', 13, [3, 3, 3, 3]); R.pick(g, 0, 0); R.pick(g, 2, 0);
const gate = (gt) => { const h = JSON.parse(JSON.stringify(g)); R.cur(h).now[0] = gt; return [1, 2, 3].map((lv) => R.botGate(R.view(h, 1), lv, R.rng(5))).join(); };
assert.ok([0, 1, 2].every((x) => gate(x) === gate(0)), 'rule 17: they never get the other picks before the gate opens');
for (let i = 0; i < 500; i++) for (const [lv, sp] of [[1, 0.9], [2, 0.4], [3, 0.15]]) { const t = R.botTime(v, lv, rr); assert.ok(Math.abs(t - 10) <= sp + 1e-9, '⏱: gap spread Easy ±0.9 s · Medium ±0.4 s · Hard 🧠 ±0.15 s'); }
// 🎯 bots: Easy a random 20–80 · Medium one step 40 ± 6 · Hard 🧠 solves from what each player picked in the earlier 🎯 rounds
g = at('p', 17, [3, 3, 3, 3]); R.point(g, 0, 90); R.point(g, 2, 5);
const pnum = (mine) => { const h = JSON.parse(JSON.stringify(g)); R.cur(h).num[0] = mine; return [1, 2, 3].map((lv) => R.botPoint(R.view(h, 1), lv, R.rng(5))).join(); };
assert.ok([0, 12, 55, 100].every((x) => pnum(x) === pnum(0)), 'rule 17: Bots play by the same rules with no peeking (a 🎯 number never depends on the others\' numbers before the lock-in)');
for (let i = 0; i < 500; i++) { const e = R.botPoint(v, 1, rr), m = R.botPoint(v, 2, rr); assert.ok(e >= 20 && e <= 80, '🎯: Easy picks a random 20–80'); assert.ok(m >= 34 && m <= 46, '🎯: Medium thinks one step (0.8 × 50 = 40 ± 6)'); }
{   // Hard 🧠 (on its solve picks): n = 0.8 × Σ(what each picked in the earlier 🎯 rounds, the prior until seen) / (seats − 0.8)
  let sd = 18; while (R.create(P([3, 3, 3, 3]), sd).order.filter((x) => x === 'p').length < 2) sd++;   // a night with two 🎯 rounds
  const h = at('p', sd, [3, 3, 3, 3]); [[0, 80], [1, 44], [2, 90], [3, 70]].forEach(([s, x]) => R.point(h, s, x)); R.finish(h); R.next(h);
  while (R.cur(h).game !== 'p') { R.botRound(h); R.finish(h); R.next(h); }
  const hv = R.view(h, 1), want = Math.round(0.8 * (80 + 90 + 70) / (4 - 0.8));
  assert.equal(R.botPoint(hv, 3, () => 0), want, '🎯: Hard 🧠 models what each player picked so far tonight (0.8 × Σothers / (n − 0.8) = ' + want + ')');
  assert.equal(R.botPoint(R.view(g, 1), 3, () => 0), Math.round(0.8 * 3 * R.BOT.pt.prior / (4 - 0.8)), '🎯: Hard starts from the prior before any 🎯 round');
  let solved = 0; const r3 = R.rng(7); for (let i = 0; i < 3000; i++) if (R.botPoint(hv, 3, r3) === want) solved++;
  assert.ok(Math.abs(solved / 3000 - R.BOT.pt.solve) < 0.05, '🎯: Hard solves on ' + R.BOT.pt.solve * 100 + ' % of its picks, else one step (' + solved + ')');
}
// Medium 🐑 avoids the gate most crowded last pick on its rule picks (30 %), never more than random would
g = at('g', 14); [0, 0, 0, 1].forEach((x, s) => R.pick(g, s, x)); R.open(g);
let inCrowd = 0; const r2 = R.rng(3); for (let i = 0; i < 3000; i++) if (R.botGate(R.view(g, 1), 2, r2) === 0) inCrowd++;
assert.ok(Math.abs(inCrowd / 3000 - 0.7 / 3) < 0.03, '🐑: Medium avoids the gate that was most crowded last pick on 30 % of picks, else random (' + inCrowd + ')');

// ---- rule 18: 2000 nights a cell, 4 seats --------------------------------------------------------------------------------------------
const N = 2000, pct = (x) => Math.round(x / N * 1000) / 10;
function nights(levels, s0) { let w = 0; for (let i = 0; i < N; i++) { const n = R.playNight(levels, s0 + i * 7919); assert.ok(n.over && n.rounds.length === 5); if (n.over.win.includes(0)) w += 1 / n.over.win.length; } return w; }
function beats(k) {   // 1 Hard (seat 0) + 1 Easy (seat 1) + 2 Medium; the round of mini-game k (with the night's history before it); a tie = ½
  let s = 0;
  for (let i = 0; i < N; i++) {
    const n = R.create(P([3, 1, 2, 2]), 5000 + i * 31); let guard = 0;
    while (R.cur(n).game !== k && guard++ < 10) { R.botRound(n); R.finish(n); R.next(n); }
    R.botRound(n); const x = R.finish(n); s += x.place[0] < x.place[1] ? 1 : x.place[0] === x.place[1] ? 0.5 : 0;
  }
  return s;
}
const hard = nights([3, 2, 2, 2], 101), easy = nights([1, 2, 2, 2], 202), med = nights([2, 2, 2, 2], 303);
const he = { b: beats('b'), g: beats('g'), t: beats('t'), p: beats('p') };
const line = 'Hard vs 3 Medium ' + pct(hard) + ' % · Easy vs 3 Medium ' + pct(easy) + ' % · Medium vs 3 Medium ' + pct(med) + ' % · Hard beats Easy 🎈 ' + pct(he.b) + ' % · 🐑 ' + pct(he.g) + ' % · ⏱ ' + pct(he.t) + ' % · 🎯 ' + pct(he.p) + ' %';
if (process.env.PARTY_SIM) console.log(line);
assert.ok(hard / N >= 0.35 && hard / N <= 0.60, 'rule 18 (now over nights with the 4th game, 2026-12-05): Hard vs 3 Medium wins 35–60 % of nights — ' + line);
assert.ok(easy / N <= 0.20, 'rule 18: Easy vs 3 Medium ≤ 20 % — ' + line);
assert.ok(med / N >= 0.20 && med / N <= 0.30, 'rule 18: Medium vs 3 Medium 20–30 % — ' + line);
for (const k of ['b', 'g', 't', 'p']) assert.ok(he[k] / N >= 0.55, 'rule 18: no mini-game is decided by luck alone (Hard beats Easy in each one ≥ 55 %, a tie counting as half; 🎯 one-step thinking beats random) — ' + k + ' — ' + line);
assert.ok(easy < med && med < hard, 'the levels win in order — ' + line);

console.log('party-rules-check: OK — rule 1 on 10 000 nights (4 mini-games); places, shared places, ×2, shared win; nothing seen before the result; 🎈 8–20 ⅙ ⅔ ⅙, pump, 💥 0, stop / time keeps, all popped share last; 🐑 fewest 3 · middle 1 · most 0, ties, empty gate, random on time-out; ⏱ Go first, ± gap, no tap = last; 🎯 0–100, target 0.8 × avg 2 dec, nearest, equal distance shares, random on time-out; bots blind to the pop point, the picks and my number; ' + line);
