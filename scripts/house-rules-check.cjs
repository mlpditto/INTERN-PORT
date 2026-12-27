// 🎲 house-rules.js (docs/features/house-rule.md, stage 1, no browser): the deck (72), the deal (7), the starter ✓; a ✓ joins the
// row, a ✗ lies under the last ✓ and draws 1 (none from an empty deck); "the last card" ignores ✗; 💡 right wins, wrong loses ❤
// and crosses the rule card out for everyone; ❤ 0 cannot guess; an empty hand wins; the 40-turn cap and its shared tie; out of
// time = the tapped card, else a random one; the bots never see the secret; rule 13 (every rule fits ≥ 4 and ≤ 32 of the 36 faces
// for every last card) and rule 14 (every two rules of a level differ somewhere); and 2000 bot games a cell for rule 19.
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require(path.resolve('public/house-rules.js'));
const P = (lv) => lv.map((l, i) => ({ id: 'p' + i, name: 'P' + i, bot: true, level: l }));
const F = (c, n) => c * 9 + n - 1;   // a face as a card number (the first copy)

// the table
assert.throws(() => R.create(P([1]), 1)); assert.throws(() => R.create(P([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), 1)); assert.doesNotThrow(() => R.create(P([1, 1, 1, 1, 1, 1, 1, 1, 1]), 1));
let g = R.create(P([2, 2, 2, 2]), 7, 2);
assert.equal(g.deck.length + g.players.reduce((a, p) => a + p.hand.length, 0) + 1, 72, '72 cards');
assert.deepEqual([...Array(72).keys()].map(R.face).filter((f) => f.c === 0 && f.n === 5).length, 2, 'two copies of each face');
assert.ok(g.players.every((p) => p.hand.length === 7 && p.hearts === 2), '7 cards, ❤ 2');
assert.equal(g.row.length, 1); assert.equal(g.turn, 0, 'you first');
assert.equal(g.cards.length, 8); assert.ok(g.cards.includes(g.secret)); assert.ok(g.cards.every((id) => id[0] === 'b'), 'the 8 cards are the level\'s rules');
assert.deepEqual(R.create(P([1, 1, 1]), 9, 1).cards, R.create(P([1, 1, 1]), 9, 1).cards, 'one seed, one game');
assert.ok(!('secret' in R.view(g, 0)), 'the view has no secret');

// ✓ / ✗ / draw, "the last" = the last ✓
g = R.create(P([1, 1]), 3, 1); g.secret = 'a2';   // the same colour as the last
g.row = [{ k: F(0, 4), x: [] }]; g.players[0].hand = [F(0, 7), F(1, 2), F(0, 1)]; g.players[1].hand = [F(1, 9), F(0, 3)];
const d0 = g.deck.length;
let r = R.play(g, 0, 0); assert.deepEqual([r.ok, r.fit, g.row.length, g.players[0].hand.length, g.deck.length], [true, true, 2, 2, d0], '✓ joins the row, no draw');
assert.equal(g.turn, 1); assert.equal(R.play(g, 0, 0).ok, false, 'not your turn');
r = R.play(g, 1, 0); assert.deepEqual([r.fit, g.row.length, g.row[1].x.length, g.players[1].hand.length, g.deck.length], [false, 2, 1, 2, d0 - 1], '✗ under the last ✓, draw 1');
g.deck = [];
r = R.play(g, 0, 0); assert.deepEqual([r.fit, g.players[0].hand.length], [false, 1], '✗ with an empty deck: no draw');
assert.equal(R.face(g.row[g.row.length - 1].k).c, 0, 'the last ✓ is still red (✗ cards never count)');
r = R.play(g, 1, g.players[1].hand.findIndex((k) => k === F(0, 3))); assert.equal(r.fit, true, 'compared with the last ✓, not with the ✗ laid on it');
// "the last" ignores ✗ in what everyone can read too
assert.deepEqual(R.seen([{ k: F(0, 4), x: [F(1, 1)] }, { k: F(0, 5), x: [] }]), [[F(0, 4), F(1, 1), false], [F(0, 4), F(0, 5), true]]);

// 💡: wrong = ❤ −1 and crossed out for everyone, right = a win; ❤ 0 cannot guess
g = R.create(P([1, 1, 1]), 11, 3);
const wrong = g.cards.findIndex((id) => id !== g.secret), right = g.cards.indexOf(g.secret);
r = R.guess(g, 0, wrong); assert.deepEqual([r.ok, r.right, g.players[0].hearts, g.crossed[wrong], g.turn], [true, false, 1, true, 1]);
assert.ok(!R.possible(R.view(g, 2)).includes(wrong), 'crossed out for everyone');
assert.equal(R.guess(g, 1, wrong).ok, false, 'a crossed card cannot be named again');
g.players[1].hearts = 0; assert.equal(R.guess(g, 1, right).ok, false, '❤ 0: no guess'); assert.equal(R.play(g, 1, 0).ok, true, '❤ 0: still plays');
r = R.guess(g, 2, right); assert.deepEqual([r.right, g.over.win, g.over.how], [true, [2], 'guess'], 'right = a win at once');
assert.equal(R.play(g, 0, 0).ok, false, 'over');

// an empty hand wins (with a ✓)
g = R.create(P([1, 1]), 5, 1); g.secret = 'a7'; g.row = [{ k: F(0, 4), x: [] }]; g.players[0].hand = [F(2, 6)];
r = R.play(g, 0, 0); assert.deepEqual([r.fit, g.over.win, g.over.how], [true, [0], 'empty']);
g = R.create(P([1, 1]), 5, 1); g.secret = 'a7'; g.row = [{ k: F(0, 4), x: [] }]; g.players[0].hand = [F(2, 4)];
r = R.play(g, 0, 0); assert.equal(r.fit, false); assert.equal(g.over, null, 'a ✗ draws, the hand is not empty'); assert.equal(g.players[0].hand.length, 1);

// the 40-turn cap: fewest cards wins, a tie is shared
g = R.create(P([1, 1, 1]), 8, 1); g.secret = 'a1';
g.turns = 39; g.players[0].hand = [F(0, 1), F(0, 2)]; g.players[1].hand = [F(0, 3), F(0, 4), F(0, 5)]; g.players[2].hand = [F(1, 2), F(1, 3)];
g.row = [{ k: F(3, 5), x: [] }];
R.play(g, 0, 0); assert.deepEqual([g.turns, g.over.how, g.over.win], [40, 'cap', [0]], 'after 40 turns the fewest cards wins');
g = R.create(P([1, 1, 1]), 8, 1); g.turns = 39; g.players.forEach((p) => { p.hand = [F(0, 1), F(0, 2)]; }); g.players[0].hand = [F(0, 1), F(0, 2), F(0, 3)];
g.secret = 'a1'; g.row = [{ k: F(3, 5), x: [] }]; R.play(g, 0, 0);
assert.deepEqual([g.over.how, g.over.win], ['cap', [0, 1, 2]], 'equal → shared');

// 6–9 seats (owner 2026-12-26): the cap is 8 turns a seat, so seat after seat can still play out 7 cards; 2–5 seats keep 40
assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9].map(R.capFor), [40, 40, 40, 40, 48, 56, 64, 72]);
for (const n of [7, 8, 9]) for (const s0 of [0, n - 1]) {   // seat s0 always has a fitting card, the others never: it empties its hand on its 7th turn
  g = R.create(P(Array(n).fill(1)), 12, 1); g.secret = 'a1';
  while (!g.over) { const s = g.turn, last = g.row[g.row.length - 1].k, k = Array.from({ length: 72 }, (_, i) => i).find((x) => R.fits(g.secret, x, last) === (s === s0)); g.players[s].hand[0] = k; R.play(g, s, 0); }
  assert.deepEqual([g.over.how, g.over.win, g.turns], ['empty', [s0], 6 * n + s0 + 1], n + ' seats: seat ' + s0 + ' wins with an empty hand before the cap');
}
g = R.create(P(Array(9).fill(1)), 8, 1); g.secret = 'a1'; g.turns = 71; g.players.forEach((p, s) => { p.hand = s === 3 ? [F(0, 1)] : [F(0, 1), F(0, 2)]; }); g.row = [{ k: F(3, 5), x: [] }]; g.deck = [];
{ const e = JSON.parse(JSON.stringify(g)); e.turns = 20; e.turn = 3; e.players[3].hand = [F(0, 1)]; e.row = [{ k: F(1, 1), x: [] }]; e.secret = e.cards.find((id) => !R.fits(id, F(0, 1), F(1, 1)));
  const r9 = R.play(e, 3, 0); assert.deepEqual([r9.fit, e.players[3].hand, e.over, e.turn], [false, [F(0, 1)], null, 4], 'a ✗ with no cards to draw: the last card comes back, the game goes on'); }
R.play(g, 0, 0); assert.deepEqual([g.turns, g.over.how, g.over.win], [72, 'cap', [0, 3]], '9 seats: the cap is turn 72');

// out of time: the tapped card, else a random card; never a guess
g = R.create(P([1, 1]), 21, 1); const h = g.players[0].hand.slice();
r = R.timeout(g, 0, 3); assert.equal(r.k, h[3], 'the tapped card'); assert.equal(g.last.why, 'time');
const h1 = g.players[1].hand.slice(); r = R.timeout(g, 1, -1); assert.ok(h1.includes(r.k) && g.last.act === 'play', 'a random card from the hand');

// rule 13 and rule 14 over every last card
const report = [];
R.LIB.forEach((lv, li) => {
  assert.equal(lv.length, 8, 'level ' + (li + 1) + ': 8 rules');
  lv.forEach((rl) => {
    let lo = 99, hi = 0;
    for (let l = 0; l < 36; l++) { let n = 0; for (let c = 0; c < 36; c++) if (R.fits(rl.id, c, l)) n++; lo = Math.min(lo, n); hi = Math.max(hi, n); }
    assert.ok(lo >= 4 && hi <= 32, 'rule 13: ' + rl.id + ' "' + rl.en + '" fits ' + lo + '–' + hi + ' of 36');
    assert.ok(rl.th && /[฀-๿]/.test(rl.th), rl.id + ' has a Thai line');
    report.push(rl.id + ' ' + lo + '–' + hi);
  });
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
    let differ = false; for (let l = 0; l < 36 && !differ; l++) for (let c = 0; c < 36 && !differ; c++) if (R.fits(lv[a].id, c, l) !== R.fits(lv[b].id, c, l)) differ = true;
    assert.ok(differ, 'rule 14: ' + lv[a].id + ' and ' + lv[b].id + ' differ somewhere');
  }
});

// the bots never read the secret: botMove gets a view (no secret) and the same move comes out whatever the secret is
g = R.create(P([3, 3, 3]), 31, 2); for (let i = 0; i < 6; i++) R.botTurn(g, g.turn);
const v = R.view(g, g.turn), mv = (id) => { const gg = JSON.parse(JSON.stringify(g)); gg.secret = id; return JSON.stringify(R.botMove(R.view(gg, gg.turn), 3, () => 0.5)); };
assert.ok(g.cards.every((id) => mv(id) === mv(g.cards[0])), 'the move does not depend on the secret');
assert.ok(R.possible(v).includes(g.cards.indexOf(g.secret)), 'the secret is always still possible');

// rule 19: 2000 games a cell, 4 seats, the three rule levels taken in turn
function run(levels, games, seed0) {
  const out = { win: 0, n: 0, turns: 0, cap: 0, guess: 0, empty: 0 };
  for (let i = 0; i < games; i++) {
    const gg = R.create(P(levels), seed0 + i * 7919, 1 + (i % 3));
    for (let k = 0; k < 500 && !gg.over; k++) { const t = R.botTurn(gg, gg.turn); assert.ok(t.ok, 'a bot move is always legal'); }
    assert.ok(gg.over, 'every game ends');
    assert.ok(gg.turns <= R.CAP);
    out.n++; out.turns += gg.turns; out[gg.over.how]++;
    if (gg.over.win.includes(0)) out.win += 1 / gg.over.win.length;
    if (gg.over.how === 'guess') assert.equal(gg.hist[gg.hist.length - 1].right, true);
  }
  return out;
}
for (const n of [6, 7, 8, 9]) for (let i = 0; i < 300; i++) {   // a big table always ends (8 seats, seed 243 used to stop on an empty hand)
  const l = 1 + (i % 3), gg = R.create(P(Array(n).fill(l)), i * 7919 + 1, l);
  for (let k = 0; k < 100 && !gg.over; k++) assert.ok(R.botTurn(gg, gg.turn).ok, n + ' seats, seed ' + i + ': a bot can always move');
  assert.ok(gg.over && gg.turns <= R.capFor(n), n + ' seats, seed ' + i + ': the game ends');
}
const N = 2000, pct = (x, n) => Math.round(x / n * 1000) / 10;
const hard = run([3, 2, 2, 2], N, 101), easy = run([1, 2, 2, 2], N, 202), med = run([2, 2, 2, 2], N, 303);
const same = [1, 2, 3].map((l) => run([l, l, l, l], N, 400 + l));
const all = same.reduce((a, x) => { for (const k of Object.keys(a)) a[k] += x[k]; return a; }, { win: 0, n: 0, turns: 0, cap: 0, guess: 0, empty: 0 });
const line = 'Hard vs 3 Medium ' + pct(hard.win, N) + ' % · Easy vs 3 Medium ' + pct(easy.win, N) + ' % · Medium vs 3 Medium ' + pct(med.win, N) + ' %'
  + ' · same-level tables: ' + Math.round(all.turns / all.n * 10) / 10 + ' turns, cap ' + pct(all.cap, all.n) + ' %, 💡 ' + pct(all.guess, all.guess + all.empty) + ' % · empty ' + pct(all.empty, all.guess + all.empty) + ' %'
  + ' (by level: ' + same.map((x, i) => '🥄'.repeat(i + 1) + ' ' + Math.round(x.turns / x.n * 10) / 10 + ' t, cap ' + pct(x.cap, x.n) + ' %, 💡 ' + pct(x.guess, x.guess + x.empty) + ' %').join(' · ') + ')';
if (process.env.HOUSE_SIM) console.log(line + '\n' + report.join(' · '));
assert.ok(hard.win / N >= 0.35, 'rule 19: Hard vs 3 Medium ≥ 35 % — ' + line);
assert.ok(easy.win / N <= 0.15, 'rule 19: Easy vs 3 Medium ≤ 15 % — ' + line);
assert.ok(all.turns / all.n <= 24, 'rule 19: average game ≤ 24 turns — ' + line);
assert.ok(all.cap / all.n < 0.03, 'rule 19: the cap ends < 3 % — ' + line);
// stage 1 changed this target (doc rule 19): with 7 cards an empty hand needs 7 ✓ of your own (turn 25+ at 4 seats), so 💡 ends
// most games; the check keeps both ways alive: 💡 ≥ 60 % and an empty hand ≥ 4 % of the wins
const gs = all.guess / (all.guess + all.empty); assert.ok(gs >= 0.6 && gs <= 0.96, 'rule 19: 💡 most, an empty hand still wins ≥ 4 % — ' + line);
assert.ok(med.win / N >= 0.2 && med.win / N <= 0.3, 'Medium vs 3 Medium near the fair 25 % — ' + line);
// the levels in order against each other: 🥄 < 🥄🥄 < 🧠
assert.ok(easy.win < med.win && med.win < hard.win, 'the levels win in order — ' + line);

console.log('house-rules-check: OK — 72 cards, 7 each, starter ✓; ✓ / ✗ + draw (none from an empty deck); the last = the last ✓; 💡 right wins, wrong ❤ −1 + crossed for all; ❤ 0 no guess; empty hand wins; 40-turn cap, shared tie; time-out = tapped / random card; bots blind to the secret; rule 13 + 14 on all 24 rules; ' + line);
