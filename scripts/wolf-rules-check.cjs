// 🐺 Werewolf Phase 0 — functions/wolf-rules.js (pure engine), no network, no Firebase. Proves: every default deck for
// 5–10 players is legal and deals exactly those roles; bad host decks are refused with their code; night picks are refused
// for the dead / wrong role / wolf-on-wolf / guard twice / spent potions; guard → heal → bite → poison resolve in that order
// (guard and heal both save the bitten, nothing stops poison); wolf ties use rng; vote ties and skips keep everyone in;
// both win conditions; two whole scripted games end with the right winner; inputs are never mutated.
const assert = require('node:assert/strict');
const path = require('node:path');
const W = require(path.join(__dirname, '..', 'functions', 'wolf-rules.js'));

// seeded rng so a run is repeatable
const rngOf = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ids = (n) => Array.from({ length: n }, (_, i) => 'p' + (i + 1));

// ---- decks ----------------------------------------------------------------------------------------------------------
for (let n = W.MIN_PLAYERS; n <= W.MAX_PLAYERS; n++) {
  const c = W.defaultCounts(n);
  assert.equal(W.countsError(c, n), null, n + ' players: default deck is legal');
  assert.ok(c.wolf >= 1 && c.seer === 1 && c.guard === 1, n + ': has 🐺 🔮 🛡️');
  assert.equal(c.witch, n >= 7 ? 1 : 0, n + ': 🧪 from 7 players');
  for (let s = 1; s <= 20; s++) {
    const roles = W.deal(ids(n), c, rngOf(s));
    const got = {};
    Object.values(roles).forEach((r) => { got[r] = (got[r] || 0) + 1; });
    for (const r of W.ROLES) assert.equal(got[r] || 0, c[r], n + ' players seed ' + s + ': ' + r + ' count');
    assert.equal(Object.keys(roles).length, n);
  }
}
assert.throws(() => W.defaultCounts(4), /5–12/);
assert.throws(() => W.defaultCounts(13), /5–12/);   // V101.431: up to 12 (was 10)
assert.deepEqual([11, 12].map((n) => W.DECKS[n]), [[3, 1, 1, 1, 5], [3, 1, 1, 1, 6]], 'V101.431 decks for 11 and 12');
const dealt = new Set();
for (let s = 1; s <= 40; s++) dealt.add(Object.entries(W.deal(ids(5), W.defaultCounts(5), rngOf(s))).find(([, r]) => r === 'wolf')[0]);
assert.ok(dealt.size >= 4, 'the 🐺 seat moves around between deals (' + dealt.size + ' seats)');

const E = (counts, n) => W.countsError(counts, n);
assert.equal(E({ wolf: 1, seer: 1, guard: 1, villager: 1 }, 5), 'sum');
assert.equal(E({ seer: 1, guard: 1, villager: 3 }, 5), 'no-wolf');
assert.equal(E({ wolf: 3, seer: 1, villager: 2 }, 6), 'too-many-wolves');
assert.equal(E({ wolf: 1, seer: 2, villager: 2 }, 5), 'one-seer');
assert.equal(E({ wolf: 1, witch: 2, villager: 2 }, 5), 'one-witch');
assert.equal(E({ wolf: 1, alpha: 1, villager: 3 }, 5), 'role');   // (hunter / jester are real roles since 2026-11-26/27; see the 🎲 blocks below)
assert.equal(E({ wolf: 1.5, villager: 3.5 }, 5), 'count');
assert.equal(E({ wolf: 1, villager: 3 }, 4), 'players');
assert.equal(E({ wolf: 1, villager: 4 }, 5), null, 'a plain 🐺 + 👤 deck is allowed');
assert.throws(() => W.deal(ids(5), { wolf: 0, villager: 5 }), /no-wolf/);

// ---- one fixed table: p1 🐺 p2 🐺 p3 🔮 p4 🛡️ p5 🧪 p6 👤 p7 👤 --------------------------------------------------------
const ROLES7 = { p1: 'wolf', p2: 'wolf', p3: 'seer', p4: 'guard', p5: 'witch', p6: 'villager', p7: 'villager' };
let s = W.newState(ROLES7);
assert.deepEqual(W.nightTurns(s), { p1: 'wolf', p2: 'wolf', p3: 'seer', p4: 'guard', p5: 'witch' }, 'villagers sleep');
const P = (actor, kind, target, st) => W.pickError(st || s, actor, kind, target);
assert.equal(P('p1', 'wolf', 'p2'), 'target-wolf');
assert.equal(P('p1', 'wolf', 'p6'), null);
assert.equal(P('p3', 'wolf', 'p6'), 'not-your-role');
assert.equal(P('p6', 'seer', 'p1'), 'not-your-role');
assert.equal(P('p3', 'seer', 'p3'), 'self');
assert.equal(P('p3', 'seer', 'p9'), 'no-player');
assert.equal(P('p4', 'guard', 'p4'), null, 'the guard may cover themself');
assert.equal(P('p5', 'heal', 'p6'), null);
assert.equal(P('p5', 'poison', 'p5'), 'self');
assert.equal(P('p5', 'poison', 'p1'), null);

// wolf votes
assert.equal(W.wolfTarget({ p1: 'p6', p2: 'p6' }), 'p6');
assert.equal(W.wolfTarget({}), null, 'no wolf pressed = nobody bitten');
assert.equal(W.wolfTarget({ p1: 'p6', p2: null }), 'p6');
const tie = new Set([0.01, 0.99].map((x) => W.wolfTarget({ p1: 'p6', p2: 'p7' }, () => x)));
assert.deepEqual([...tie].sort(), ['p6', 'p7'], 'a wolf tie is decided by rng');

// night order
const frozen = JSON.stringify(s);
let r = W.resolveNight(s, { bite: 'p6', guard: 'p6', seer: 'p1' });
assert.deepEqual(r.dead, [], '🛡️ on the bitten = nobody dies');
assert.deepEqual(r.seen, { id: 'p1', wolf: true }, '🔮 sees 🐺');
assert.equal(r.state.lastGuard, 'p6');
assert.equal(r.state.night, 2);
assert.equal(r.state.witch.heal, true, 'potion untouched');
assert.equal(JSON.stringify(s), frozen, 'resolveNight does not mutate its input');
assert.equal(W.pickError(r.state, 'p4', 'guard', 'p6'), 'guard-repeat', '🛡️ cannot cover the same player 2 nights running');
assert.equal(W.pickError(r.state, 'p4', 'guard', 'p7'), null);

r = W.resolveNight(s, { bite: 'p6', heal: true, seer: 'p7' });
assert.deepEqual(r.dead, [], '💚 heal saves the bitten');
assert.equal(r.state.witch.heal, false, 'heal is spent');
assert.deepEqual(r.seen, { id: 'p7', wolf: false });
assert.equal(W.pickError(r.state, 'p5', 'heal', 'p7'), 'used');
assert.equal(W.resolveNight(s, { bite: null, heal: true }).state.witch.heal, true, 'no bite → heal not spent');

r = W.resolveNight(s, { bite: 'p6', guard: 'p7', poison: 'p6' });
assert.deepEqual(r.dead, ['p6'], 'bitten + poisoned the same player dies once');
r = W.resolveNight(s, { bite: 'p6', guard: 'p2', poison: 'p2' });
assert.deepEqual(r.dead, ['p6', 'p2'], '🛡️ does not stop ☠️ poison; order bite then poison');
assert.equal(r.state.witch.poison, false);
assert.equal(W.pickError(r.state, 'p5', 'poison', 'p1'), 'used');
assert.equal(W.pickError(r.state, 'p6', 'seer', 'p1'), 'dead');
assert.equal(W.pickError(r.state, 'p1', 'wolf', 'p6'), 'target-dead');

const spent = W.newState(ROLES7); spent.witch = { heal: false, poison: false };
assert.ok(!('p5' in W.nightTurns(spent)), '🧪 with no potions left sleeps');

// ---- votes ------------------------------------------------------------------------------------------------------------
let v = W.tallyVotes(s, { p1: 'p6', p2: 'p6', p3: 'p1', p4: 'p1', p5: 'p1', p6: 'skip', p7: 'p1' });
assert.equal(v.out, 'p1'); assert.deepEqual(v.counts, { p6: 2, p1: 4, skip: 1 });
assert.equal(W.tallyVotes(s, { p1: 'p6', p2: 'p6', p3: 'p1', p4: 'p1' }).out, null, 'a tie = nobody leaves');
assert.equal(W.tallyVotes(s, { p1: 'skip', p2: 'skip', p3: 'p1', p4: 'p1' }).out, null, 'skips tying the top = nobody leaves');
assert.equal(W.tallyVotes(s, { p1: 'skip', p2: 'skip', p3: 'p1' }).out, null, 'skip wins = nobody leaves');
assert.equal(W.tallyVotes(s, {}).out, null);
const dead6 = W.eliminate(s, 'p6');
v = W.tallyVotes(dead6, { p6: 'p1', p1: 'p6', p2: 'p3' });
assert.deepEqual(v.counts, { p3: 1 }, 'dead voters and votes for the dead are dropped');
assert.equal(s.alive.p6, true, 'eliminate does not mutate');

// ---- win -------------------------------------------------------------------------------------------------------------
assert.equal(W.winner(s), null);
assert.equal(W.winner(W.eliminate(W.eliminate(s, 'p1'), 'p2')), 'village');
let w = s; for (const id of ['p3', 'p4', 'p5']) w = W.eliminate(w, id);
assert.equal(W.winner(w), 'wolf', '2 🐺 vs 2 others = 🐺 win');

// ---- two scripted games ------------------------------------------------------------------------------------------------
function play(script) {
  let st = W.newState(ROLES7);
  for (const step of script) {
    if (step.night) {
      for (const [actor, kind, t] of step.night) assert.equal(W.pickError(st, actor, kind, t), null, actor + ' ' + kind + ' ' + t);
      const wolves = {}; step.night.filter((x) => x[1] === 'wolf').forEach(([a, , t]) => { wolves[a] = t; });
      const pick = { bite: W.wolfTarget(wolves, () => 0) };
      step.night.forEach(([, kind, t]) => { if (kind === 'heal') pick.heal = true; else if (kind !== 'wolf') pick[kind] = t; });
      st = W.resolveNight(st, pick).state;
    } else {
      st = W.eliminate(st, W.tallyVotes(st, step.vote).out);
    }
    if (W.winner(st)) return { win: W.winner(st), st };
  }
  return { win: null, st };
}
// village: night 1 🔮 finds p1, day 1 p1 out, night 2 💚 saves p3, day 2 p2 out
let g = play([
  { night: [['p1', 'wolf', 'p6'], ['p2', 'wolf', 'p6'], ['p3', 'seer', 'p1'], ['p4', 'guard', 'p7']] },
  { vote: { p2: 'p3', p3: 'p1', p4: 'p1', p5: 'p1', p7: 'p1' } },
  { night: [['p2', 'wolf', 'p3'], ['p3', 'seer', 'p2'], ['p4', 'guard', 'p5'], ['p5', 'heal', 'p3']] },
  { vote: { p2: 'p3', p3: 'p2', p4: 'p2', p5: 'p2', p7: 'p2' } },
]);
assert.equal(g.win, 'village'); assert.equal(g.st.alive.p6, false); assert.equal(g.st.alive.p3, true);
// wolves: they bite through, the village votes out its own
g = play([
  { night: [['p1', 'wolf', 'p3'], ['p2', 'wolf', 'p3'], ['p4', 'guard', 'p4']] },
  { vote: { p1: 'p4', p2: 'p4', p4: 'p5', p5: 'p4', p6: 'p4', p7: 'skip' } },
  { night: [['p1', 'wolf', 'p5'], ['p2', 'wolf', 'p5'], ['p5', 'poison', 'p6']] },
]);
assert.equal(g.win, 'wolf', '🐺 2 vs 👤 1 left'); assert.deepEqual(W.aliveIds(g.st.alive).sort(), ['p1', 'p2', 'p7']);

// 🎲 extra role (2026-11-26): 🏹 hunter — never in a default deck, one at most, 6 players up, swapped for a 👤; the shot after death
for (let n = W.MIN_PLAYERS; n <= W.MAX_PLAYERS; n++) assert.equal(W.defaultCounts(n).hunter, 0, n + ': no 🏹 by default');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(5), 'hunter'), 5), 'hunter-needs-6');
for (let n = 6; n <= W.MAX_PLAYERS; n++) {
  const c = W.addExtra(W.defaultCounts(n), 'hunter');
  assert.equal(W.countsError(c, n), null, n + ': 🏹 deck is legal'); assert.equal(c.hunter, 1); assert.equal(c.villager, W.defaultCounts(n).villager - 1);
  const r = W.deal(ids(n), c, rngOf(n));
  assert.equal(Object.values(r).filter((x) => x === 'hunter').length, 1, n + ': exactly one 🏹 dealt');
}
assert.equal(W.countsError(Object.assign(W.addExtra(W.defaultCounts(8), 'hunter'), { hunter: 2, villager: 1 }), 8), 'one-hunter');
assert.deepEqual(W.addExtra({ wolf: 2, seer: 1, guard: 1, witch: 0, hunter: 0, villager: 0 }, 'hunter'), { wolf: 2, seer: 1, guard: 1, witch: 0, hunter: 0, villager: 0 }, 'no 👤 to swap = unchanged');
{
  const st = W.newState({ p1: 'wolf', p2: 'hunter', p3: 'seer', p4: 'guard', p5: 'villager', p6: 'villager' });
  assert.equal(W.shotError(st, 'p2', 'p1'), 'alive', 'a living hunter has no shot');
  const dead = W.eliminate(st, 'p2');
  assert.equal(W.shotError(dead, 'p2', 'p1'), null);
  assert.equal(W.shotError(dead, 'p3', 'p1'), 'not-hunter');
  assert.equal(W.shotError(dead, 'p2', 'p2'), 'target-dead');
  assert.equal(W.shotError(dead, 'p2', 'px'), 'no-player');
  assert.equal(W.winner(W.eliminate(dead, 'p1')), 'village', 'the shot can end the game');
  assert.equal(W.EMOJI.hunter, '🏹'); assert.ok(W.ROLES.indexOf('hunter') < W.ROLES.indexOf('villager'), 'deck order 🏹 before 👤');
}

// 💘 cupid (2026-11-26): never by default, one at most, 6 up; night-1 turn until the pair is set; a dead lover takes the other; a mixed pair alone wins
for (let n = W.MIN_PLAYERS; n <= W.MAX_PLAYERS; n++) assert.equal(W.defaultCounts(n).cupid, 0, n + ': no 💘 by default');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(5), 'cupid'), 5), 'cupid-needs-6');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(6), 'cupid'), 6), null);
assert.equal(W.countsError(Object.assign(W.addExtra(W.defaultCounts(8), 'cupid'), { cupid: 2, villager: 1 }), 8), 'one-cupid');
{
  const st = W.newState({ p1: 'wolf', p2: 'cupid', p3: 'seer', p4: 'guard', p5: 'villager', p6: 'villager' });
  assert.equal(st.lovers, null);
  assert.equal(W.nightTurns(st).p2, 'cupid', 'night 1: the cupid has a turn');
  assert.equal(W.pickError(st, 'p2', 'cupid', 'p2'), null, 'the cupid may pick themself');
  assert.equal(W.pickError(st, 'p3', 'cupid', 'p1'), 'not-your-role');
  assert.equal(W.loversError(st, 'p1', 'p1'), 'same'); assert.equal(W.loversError(st, 'p1', 'px'), 'no-player'); assert.equal(W.loversError(st, 'p1', 'p6'), null);
  const paired = W.setLovers(st, 'p1', 'p6');
  assert.deepEqual(paired.lovers, ['p1', 'p6']); assert.equal(st.lovers, null, 'setLovers never mutates');
  assert.ok(!('p2' in W.nightTurns(paired)), 'paired: no cupid turn');
  const night2 = Object.assign({}, paired, { night: 2 });
  assert.ok(!('p2' in W.nightTurns(Object.assign({}, st, { night: 2 }))), 'night 2: no cupid turn even unpaired');
  const r = W.resolveNight(paired, { bite: 'p6' });
  assert.deepEqual(r.dead.sort(), ['p1', 'p6'], '💔 the bitten lover takes the wolf lover along'); assert.equal(r.state.alive.p1, false);
  const r2 = W.resolveNight(paired, { bite: 'p6', guard: 'p6' });
  assert.deepEqual(r2.dead, [], 'saved = nobody dies');
  const e = W.eliminate(paired, 'p1');
  assert.equal(e.alive.p6, false, 'the vote chains too'); assert.equal(paired.alive.p6, true);
  let s = paired; for (const id of ['p2', 'p3', 'p4', 'p5']) s = W.eliminate(s, id);
  assert.equal(W.winner(s), 'lovers', '🐺 + 👤 lovers alone = lovers win');
  const same = W.setLovers(st, 'p5', 'p6'); let s2 = same; for (const id of ['p2', 'p3', 'p4']) s2 = W.eliminate(s2, id);
  assert.equal(W.winner(s2), null, 'two villagers in love + a wolf: no winner yet (1 🐺 vs 2)');
  assert.equal(W.winner(W.eliminate(s2, 'p1')), 'village', 'same-side lovers win with their side');
  void night2;
}

// V101.353: the page loads public/wolf-rules.js — it must be the same bytes as the functions copy
const fsx = require('fs'), px = require('path');
const lf = (p) => fsx.readFileSync(px.join(__dirname, p), 'utf8').replace(/\r\n/g, '\n');
assert.equal(lf('../public/wolf-rules.js'), lf('../functions/wolf-rules.js'), 'public/wolf-rules.js = functions/wolf-rules.js');
// 😈 🃏 🧱 (2026-11-27): never by default; 😈 one, 7 up, no turn, counts as everyone else; 🃏 one, 6 up, wins when voted out only; 🧱 a pair, 7 up
for (const r of ['minion', 'jester', 'mason']) for (let n = W.MIN_PLAYERS; n <= W.MAX_PLAYERS; n++) assert.equal(W.defaultCounts(n)[r], 0, n + ': no ' + r + ' by default');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(6), 'minion'), 6), 'minion-needs-7');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(7), 'minion'), 7), null);
assert.equal(W.countsError(Object.assign(W.addExtra(W.defaultCounts(8), 'minion'), { minion: 2, villager: 1 }), 8), 'one-minion');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(5), 'jester'), 5), 'jester-needs-6');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(6), 'jester'), 6), null);
assert.equal(W.countsError(Object.assign(W.addExtra(W.defaultCounts(8), 'jester'), { jester: 2, villager: 1 }), 8), 'one-jester');
assert.equal(W.countsError(Object.assign(W.defaultCounts(8), { mason: 1, villager: 2 }), 8), 'masons-2', 'a lone mason is refused');
assert.equal(W.countsError(W.addExtra(W.defaultCounts(6), 'mason'), 6), 'masons-need-7');
{
  const c = W.addExtra(W.defaultCounts(7), 'mason');
  assert.equal(c.mason, 2); assert.equal(c.villager, 0, '🧱 swap two 👤'); assert.equal(W.countsError(c, 7), null);
  assert.equal(W.addExtra(W.addExtra(W.defaultCounts(7), 'minion'), 'mason').mason, 0, '7 seats: one 👤 left after 😈 = no room for the pair');
  assert.deepEqual(W.addExtra(W.defaultCounts(7), 'wolf'), W.defaultCounts(7), 'no extra wolves');
  const r = W.deal(['a', 'b', 'c', 'd', 'e', 'f', 'g'], c, rngOf(5));
  assert.equal(Object.values(r).filter((x) => x === 'mason').length, 2, 'both masons dealt');
}
{
  const st = W.newState({ p1: 'wolf', p2: 'wolf', p3: 'minion', p4: 'jester', p5: 'seer', p6: 'guard', p7: 'villager' });
  assert.equal(st.jesterWin, null);
  assert.deepEqual(Object.keys(W.nightTurns(st)).sort(), ['p1', 'p2', 'p5', 'p6'], '😈 🃏 have no night turn');
  assert.equal(W.pickError(st, 'p3', 'wolf', 'p7'), 'not-your-role', 'the minion cannot bite');
  assert.equal(W.resolveNight(st, { seer: 'p3' }).seen.wolf, false, '🔮 sees the minion as not a wolf');
  // 🃏 voted out = jester wins at once; bitten or shot = just dead
  const voted = W.eliminate(st, 'p4');
  assert.equal(voted.jesterWin, 'p4'); assert.equal(W.winner(voted), 'jester'); assert.equal(st.jesterWin, null, 'input untouched');
  assert.equal(W.winner(W.eliminate(st, 'p4', 'vote')), 'jester');
  assert.equal(W.winner(W.eliminate(st, 'p4', 'shot')), null, 'a shot jester does not win');
  assert.equal(W.winner(W.resolveNight(st, { bite: 'p4' }).state), null, 'a bitten jester does not win');
  assert.equal(W.eliminate(st, 'p7', 'vote').jesterWin, null);
  // 😈 counts as everyone else: 2 🐺 + 😈 + 👤 = wolves 2 vs 2 → wolf win; 2 🐺 + 😈 + 2 others → on
  const four = W.eliminate(W.eliminate(W.eliminate(st, 'p4'), 'p5'), 'p6'); four.jesterWin = null;
  assert.equal(W.winner(four), 'wolf', '2 🐺 vs 😈 + 👤 = wolves');
  const five = W.eliminate(W.eliminate(st, 'p5', 'shot'), 'p6', 'shot');
  assert.equal(W.winner(five), null, '2 🐺 vs 😈 🃏 👤 = on');
  assert.equal(W.winner(W.eliminate(W.eliminate(st, 'p1', 'shot'), 'p2', 'shot')), 'village', 'no wolves = village, the minion loses');
}
// ⏱ V101.438 the round limit: capWinner = the winner if any, else wolves ≥ half of the living non-wolves → wolves, else the village
assert.equal(W.MAX_ROUNDS, 12);
assert.equal(W.capWinner(W.newState({ a: 'wolf', b: 'villager', c: 'villager', d: 'seer' })), 'village', '1 vs 3');
assert.equal(W.capWinner(W.newState({ a: 'wolf', b: 'villager', c: 'villager' })), 'wolf', '1 vs 2 = half');
assert.equal(W.capWinner(W.newState({ a: 'wolf', b: 'wolf', c: 'villager', d: 'villager', e: 'seer' })), 'wolf', '2 vs 3');
assert.equal(W.capWinner(W.newState({ a: 'wolf', b: 'wolf', c: 'villager', d: 'villager', e: 'seer', f: 'guard', g: 'villager' })), 'village', '2 vs 5');
{ const x = W.newState({ a: 'wolf', b: 'villager' }); assert.equal(W.capWinner(x), W.winner(x), 'an existing winner stands'); }
console.log('wolf-rules-check: OK (⏱ capWinner, decks 5–12, picks, night order, votes, win, 2 scripted games, 🏹 extra + shot, 💘 lovers, 😈 🃏 🧱, public copy)');
