// V101.432 🧭 Midnight Market Coach (owner pick A): public/midnight-coach.js turns a revealed heist into up to 4 short lines, from the
// game's own data. Proves, on crafted heists: loot × the Buyer's cards of its kind, 0 when the Buyer has none, a 📡 counts against me,
// +3 names who took my 📡, the buddy line multiplies the totals, "who could know" comes only from the deal + public swaps (never a
// peek) and equals the referee's own knowledge (g.know) without peeks on 300 bot heists, a rule-based tip, TH + KR on every line,
// and a table that does not match the result rows says nothing about knowledge.
const assert = require('node:assert/strict');
const path = require('node:path');
const C = require(path.resolve('public/midnight-coach.js'));
const R = require(path.resolve('public/midnight-rules.js'));
const name = (s) => (s === 0 ? 'You' : ['', 'Tul', 'Bank', 'Poom', 'Mint'][s]);
const c = (k, n) => ({ k, n });
/** a 4-seat heist after the reveal; at = the final places; log = the swaps in order */
function heist(at, log, extra) {
  const g = { n: 4, heist: 1, phase: 'show', at, log, partner: [4 % 4 === 0 ? 1 : 1, 2, 3, 0], players: [0, 1, 2, 3].map((i) => ({ name: name(i), total: 0, peek: 1 })) };
  g.partner = [3, 0, 1, 2];
  g.res = [0, 1, 2, 3].map((s) => { const x = at['p' + s], m = x.k === 'T' ? 0 : ['f0', 'f1', 'f2'].filter((f) => at[f].k === x.k).length, pts = x.k === 'T' ? x.n : x.n * m; return { card: x, mult: m, pts, bonus: 0, sum: pts }; });
  Object.assign(g, extra || {});
  g.res.forEach((r, s) => { r.sum = r.pts + r.bonus; g.players[s].total = r.sum; });
  return g;
}
const byK = (L, k) => L.filter((l) => l.k === k);

// loot scoring: 🖼 3 × 2 🖼 in the Buyer = 6
let g = heist({ p0: c('A', 3), p1: c('G', 4), p2: c('J', 5), p3: c('T', -2), f0: c('A', 1), f1: c('A', 2), f2: c('G', 3), b: c('J', 6) }, []);
let L = C.lines(g, name);
assert.equal(byK(L, 'score')[0].en, 'Your 🖼 3 × 2 🖼 in the Buyer = 6');
assert.ok(L.every((l) => /[฀-๿]/.test(l.th) && /[가-힣]/.test(l.ko)), 'Thai + Korean on every line');
assert.ok(L.length >= 3 && L.length <= 5, '3–5 lines');
// no kind in the Buyer → 0, and the 👁 tip while a peek is left
g = heist({ p0: c('J', 6), p1: c('G', 4), p2: c('A', 2), p3: c('T', -2), f0: c('A', 1), f1: c('A', 3), f2: c('G', 3), b: c('J', 5) }, []);
L = C.lines(g, name);
assert.equal(byK(L, 'score')[0].en, 'No 💎 in the Buyer, so your 💎 6 scored 0');
assert.match(byK(L, 'tip')[0].en, /👁/, 'tip: use the peek');
// 📡 against me + its tip
g = heist({ p0: c('T', -3), p1: c('G', 4), p2: c('A', 2), p3: c('J', 6), f0: c('A', 1), f1: c('A', 3), f2: c('G', 3), b: c('J', 5) }, []);
L = C.lines(g, name);
assert.equal(byK(L, 'score')[0].en, 'Your 📡 −3 counts against you');
assert.match(byK(L, 'tip')[0].en, /^Holding 📡/);
// +3: Tul took my 📡 on his turn (swap p1 ↔ p0 moves the tracker to him) → the score line names him, and he knew it
const at3 = { p0: c('A', 3), p1: c('T', -2), p2: c('J', 5), p3: c('G', 4), f0: c('A', 1), f1: c('A', 2), f2: c('G', 3), b: c('J', 6) };
g = heist(at3, [{ by: 1, to: 'p0', pass: 1, bonus: 0 }]);
g.res[0].bonus = 3; g.res[0].sum = g.res[0].pts + 3; g.players[0].total = g.res[0].sum;
L = C.lines(g, name);
assert.equal(byK(L, 'score')[0].en, 'Your 🖼 3 × 2 🖼 in the Buyer = 6, +3 because Tul took your 📡');
assert.ok(byK(L, 'know').some((l) => /^Tul knew your card \(🖼 3\)/.test(l.en)), 'Tul held my card before: he knew it');
// buddy: partner[0] = 3, totals multiply
assert.equal(byK(L, 'buddy')[0].en, 'Poom +4 this heist → so far ⭐ 9 × 4 = 36');
// a Buyer fact: Bank put 💎 5 into 💼1 (swap p2 ↔ f0) → Bank could know 💼1
const at4 = { p0: c('J', 6), p1: c('G', 4), p2: c('A', 2), p3: c('T', -2), f0: c('J', 5), f1: c('A', 3), f2: c('G', 3), b: c('A', 1) };
g = heist(at4, [{ by: 2, to: 'f0', pass: 1, bonus: -1 }]);
L = C.lines(g, name);
assert.ok(byK(L, 'know').some((l) => l.en === 'Bank knew 💼1 was 💎 5 · they saw where it went'), JSON.stringify(byK(L, 'know')));
// the table does not match the result rows: no knowledge lines, the rest still there
g = heist(at4, [{ by: 2, to: 'f0', pass: 1, bonus: -1 }]); g.at = Object.assign({}, g.at, { p1: c('G', 9) });
assert.equal(C.knowledge(g), null); assert.equal(byK(C.lines(g, name), 'know').length, 0);
// nothing before a reveal
assert.deepEqual(C.lines({ phase: 'swap', res: null }, name), []);

// the rebuilt knowledge = what the referee tracked, without peeks, on 300 bot heists (4–7 seats, every level)
let n = 0;
for (let seed = 1; seed <= 300; seed++) {
  const seats = 4 + (seed % 4), G = R.create(Array.from({ length: seats }, (x, i) => ({ id: 'p' + i, name: 'P' + i, bot: true, level: 2 + (seed % 2) })), seed);
  // play with no peeks, so the referee's g.know is exactly the public-swap knowledge
  while (G.phase === 'swap') { const s = R.turn(G), m = R.botMove(G, s); R.swap(G, s, m.to); }
  const K = C.knowledge(G);
  for (let s = 0; s < seats; s++) assert.deepEqual(Object.keys(K[s]).sort(), Object.keys(G.know[s]).sort(), 'seed ' + seed + ' seat ' + s);
  assert.ok(C.lines(G, (s) => 'P' + s).length >= 2); n++;
}
console.log('midnight-coach-check ✅ score (loot × Buyer, 0 with none, 📡 minus, +3 names the taker), buddy multiply, who could know (my card, a Buyer slot) from public swaps only = the referee\'s knowledge on ' + n + ' bot heists, tips, TH + KR, a table that does not match the result → no knowledge');
