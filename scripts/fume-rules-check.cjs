// 🧪 Fume Hall · the engine against docs/features/fume-hall.md rules 1–16 + the forks F1–F7 (node only, no browser). Hand-made states for every rule
// (Scout rotation skips the clinic, a mask spends a filter in a clean room, 🧯 0 forces 🙂, timeouts are 🙂, the 12 🧪 split with the
// rest lost, no strip or room order in another seat's view, the end at ≤ 1 seat, places) + seeded balance runs (rule 16: 2000 4-seat
// games a cell). FUME_SIM=1 prints the table. Every assert's message quotes the doc's rule it checks.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require(path.resolve(__dirname, '..', 'public', 'fume-rules.js'));
const SIM = !!process.env.FUME_SIM;

const seats = (n, lv) => Array.from({ length: n }, (x, i) => ({ id: 'p' + i, name: i ? 'Bot' + i : 'You', bot: i > 0, level: lv || 2 }));
const game = (n, seed, o) => F.create(seats(n || 4), seed || 1, o);
/** a room by hand: the room forced to `leak` (1 / 0), the Scout picks sk, the others picks[s] (null = no pick → the clock) */
function room(g, leak, sk, picks) {
  if (leak != null) g.leak[g.room - 1] = leak;
  if (sk) assert.ok(F.scout(g, sk).ok, 'scout ok ' + sk);
  (picks || []).forEach((k, s) => { if (k && s !== g.scout) assert.ok(F.pick(g, s, k).ok, 'pick ok ' + s + ' ' + k); });
  const rec = F.settle(g);
  return rec;
}
/** the next room; a fork on the way (F1) is passed with every seat out of time */
const nextRoom = (g) => { F.next(g); if (g.phase === 'fork') { F.settle(g); F.next(g); } };

// ---- rules 1–3: the game, the seats, the start ----------------------------------------------------------------------------------------
assert.equal(F.ROOMS, 9, 'rule 1: 1 game = 1 run of 9 rooms');
assert.equal(F.LEAKS, 4, 'rule 2: 4 rooms leak'); assert.equal(F.LUNGS, 3, 'rule 2: 🫁 3'); assert.equal(F.FILTERS, 2, 'rule 2: 🧯 2'); assert.equal(F.BONUS, 3, 'rule 6: the Scout bonus +3 🧪');
assert.equal(F.TRUE, 0.7, 'rule 3: the Scout strip is right 70 %'); assert.equal(F.OWN, 0.7, 'rule 3: every own strip is right 70 %'); assert.equal(F.POOL, 12, 'rule 6: a clean room holds 12 🧪');
assert.equal(F.SEC.room, 12, 'rule 5: ⏱ 12 s a room');
assert.ok(9 * (12 + 6) <= 4 * 60 && 9 * (12 + 8) >= 3 * 60, 'rule 1: ~3–4 min (9 rooms × 12 s + the reveal)');
assert.deepEqual(F.SEATS, [3, 9], 'rule 1: 3–9 seats');
assert.throws(() => game(2), 'rule 1: fewer than 3 seats is refused'); assert.throws(() => game(10), 'rule 1: more than 9 is refused');
for (const n of [3, 4, 5, 6, 9]) assert.equal(game(n).n, n, 'rule 1: ' + n + ' seats');
{
  const g = game(4, 5);
  assert.deepEqual(g.lungs, [3, 3, 3, 3], 'rule 2: every seat starts with 🫁 3');
  assert.deepEqual(g.filters, [2, 2, 2, 2], 'rule 2: every seat starts with 🧯 2');
  assert.deepEqual(g.samples, [0, 0, 0, 0], 'rule 2: every seat starts with 🧪 0');
  assert.equal(g.leak.length, 9, 'rule 2: 9 rooms'); assert.equal(g.leak.reduce((a, b) => a + b, 0), 4, 'rule 2: exactly 4 of the 9 rooms leak');
  assert.equal(g.room, 1, 'rule 3: the run starts at room 1'); assert.ok(g.scout >= 0 && g.scout < 4, 'rule 3: room 1 Scout = a seat');
}
{ // rule 2: a seeded shuffle — the same seed, the same rooms; the leaks land everywhere over many seeds
  assert.deepEqual(game(4, 77).leak, game(4, 77).leak, 'rule 2: a seeded shuffle (same seed = same rooms)');
  const hit = Array(9).fill(0), sc = Array(4).fill(0);
  for (let i = 1; i <= 3000; i++) { const g = game(4, i); g.leak.forEach((x, k) => { hit[k] += x; }); sc[g.scout]++; }
  hit.forEach((h, k) => assert.ok(Math.abs(h / 3000 - 4 / 9) < 0.04, 'rule 2: room ' + (k + 1) + ' leaks ~4/9 of the time (got ' + (h / 3000).toFixed(3) + ')'));
  sc.forEach((c, s) => assert.ok(Math.abs(c / 3000 - 0.25) < 0.04, 'rule 3: room 1 Scout = a random seat (seat ' + s + ' ' + (c / 3000).toFixed(3) + ')'));
}
{ // rule 3: every seat's own strip is right ~70 %, drawn per seat (strips of one room differ)
  let ok = 0, all = 0, differ = 0, rooms = 0;
  for (let i = 1; i <= 2000; i++) {
    const g = game(4, i);
    for (let r = 0; r < 9 && g.phase !== 'over'; r++) {
      const t = g.leak[g.room - 1]; rooms++;
      g.own.forEach((x) => { all++; if (x === t) ok++; });
      if (new Set(g.own).size > 1) differ++;
      room(g, null, 'none', [0, 1, 2, 3].map((s) => (s === g.scout || g.state[s] !== 'in' ? null : 'none')));
      if (g.phase !== 'over' && !g.over) nextRoom(g); else break;
    }
  }
  assert.ok(Math.abs(ok / all - 0.7) < 0.02, 'rule 3: a strip shows the truth 70 % of the time (got ' + (ok / all).toFixed(3) + ')');
  assert.ok(differ / rooms > 0.4, 'rule 3: strips are drawn per seat (seats of one room often disagree: ' + (differ / rooms).toFixed(2) + ')');
}
{ // rule 3: the Scout rotates clockwise over the seats still in
  const g = game(4, 3); g.scout = 1; g.leak = [1, 0, 0, 0, 1, 1, 1, 0, 0];
  // room 1: seat 2 goes bare into fumes with 🫁 1 → clinic
  g.lungs[2] = 1;
  room(g, 1, 'mask', [null, null, 'none', 'mask']); nextRoom(g);
  assert.equal(g.state[2], 'clinic', 'rule 7: 🫁 0 = sent to the clinic');
  assert.equal(g.scout, 3, 'rule 3: the Scout moves to the next seat still in, clockwise (skips the clinic seat 2)');
  room(g, 0, 'none', ['none', 'none']); nextRoom(g);
  assert.equal(g.scout, 0, 'rule 3: … and wraps round');
  room(g, 0, 'none', [null, 'none', null, 'none']); nextRoom(g);
  assert.equal(g.scout, 1, 'rule 3: clockwise');
  room(g, 0, 'none', ['none', null, null, 'none']); nextRoom(g);
  assert.equal(g.scout, 3, 'rule 7: a clinic seat is never Scout');
}
{ // rule 3 + 7: a Scout who goes to the clinic is not Scout next room
  const g = game(4, 9); g.scout = 2; g.lungs[2] = 1;
  room(g, 1, 'none', ['mask', 'mask', null, 'mask']); nextRoom(g);
  assert.equal(g.state[2], 'clinic'); assert.equal(g.scout, 3, 'rule 7: the Scout who just went to the clinic hands on to the next seat still in');
}

// ---- rules 4–6: a room -----------------------------------------------------------------------------------------------------------------
{
  const g = game(4, 4); g.scout = 0;
  assert.equal(F.pick(g, 1, 'mask').ok, false, 'rule 4: the Scout picks first — no secret pick before it');
  assert.equal(F.view(g, 1).scoutPick, null, 'rule 4: nothing to show before the Scout picks');
  assert.ok(F.scout(g, 'mask').ok);
  assert.equal(F.view(g, 2).scoutPick, 'mask', 'rule 4: the Scout\'s choice is shown to all');
  assert.equal(F.scout(g, 'none').ok, false, 'rule 4: the Scout\'s choice binds');
  assert.ok(F.pick(g, 1, 'none').ok); assert.equal(F.pick(g, 1, 'mask').ok, false, 'rule 5: once picked it stands');
  assert.equal(F.view(g, 2).pick, null, 'rule 12: another seat\'s secret pick is hidden'); assert.equal(F.view(g, 1).pick, 'none', 'my own pick shows to me');
  assert.equal(F.view(g, 2).seats[1].locked, true, 'rule 12: only ✅ locked shows for another seat');
}
{ // rule 5: out of time = 🙂 (Scout too); the clock never spends a 🧯
  const g = game(4, 6); g.scout = 1;
  const rec = room(g, 1, null, []);
  assert.deepEqual(rec.picks, ['none', 'none', 'none', 'none'], 'rule 5: out of time = 🙂 No mask (a Scout out of time is 🙂 too)');
  assert.deepEqual(g.filters, [2, 2, 2, 2], 'rule 5: the clock never spends a filter');
  assert.deepEqual(g.lungs, [2, 2, 2, 2], 'rule 6: ☣ + 🙂 = −1 🫁');
}
{ // rule 5: 🧯 0 can only pick 🙂
  const g = game(4, 8); g.scout = 0; g.filters[0] = 0; g.filters[2] = 0;
  assert.equal(F.scout(g, 'mask').ok, false, 'rule 5: a Scout with 🧯 0 cannot pick 😷');
  assert.ok(F.scout(g, 'none').ok);
  assert.equal(F.pick(g, 2, 'mask').ok, false, 'rule 5: a seat with 🧯 0 can only pick 🙂');
}
{ // rule 6: a mask spends a 🧯 whatever the room; a clean room's 12 🧪 split among the bare seats, the rest lost
  const g = game(4, 10, { bonus: 0 }); g.scout = 0;   // the split alone (the Scout bonus is checked below)
  const rec = room(g, 0, 'mask', [null, 'none', 'none', 'none']);
  assert.equal(g.filters[0], 1, 'rule 6: 😷 spends 1 🧯 in a clean room too');
  assert.deepEqual(g.samples, [0, 4, 4, 4], 'rule 6: 🟢 = 12 🧪 split evenly among the 🙂 seats (a 😷 seat gets none)');
  assert.deepEqual(g.lungs, [3, 3, 3, 3], 'rule 6: nothing else happens in a clean room');
  assert.equal(rec.share, 4);
  nextRoom(g);
  room(g, 0, g.scout === 1 ? 'none' : 'mask', [g.scout === 0 ? null : 'mask', g.scout === 1 ? null : 'none', g.scout === 2 ? null : 'mask', g.scout === 3 ? null : 'none'].map((k, s) => (s === g.scout ? null : k)));
  assert.deepEqual(g.samples, [0, 4 + 6, 4, 4 + 6], 'rule 6: 2 bare seats share 12 → 6 each');
  nextRoom(g);
  const sc = g.scout, before = g.samples.slice(); room(g, 0, sc === 1 ? 'mask' : 'none', [0, 1, 2, 3].map((s) => (s === sc ? null : s === 1 ? 'mask' : 'none')));
  assert.deepEqual(g.samples, before.map((x, s) => x + (s === 1 ? 0 : 4)), 'rule 6: 3 bare seats share 12 → 4 each');
  assert.equal(F.view(g, 0).last.share, Math.floor(12 / 3), 'rule 6: Math.floor(12 / k) each');
}
{ // rule 6: the Scout bonus — +3 🧪 to a Scout who chose 🙂 in a 🟢 room; none from the clock, none in a ☣ room, none after 😷
  let g = game(4, 50); g.scout = 2; let rec = room(g, 0, 'none', ['none', 'mask', null, 'mask']);
  assert.deepEqual(g.samples, [6, 0, 6 + 3, 0], 'rule 6: a Scout who chose 🙂 in a 🟢 room gets +3 🧪 on top of the share');
  assert.equal(rec.bonus, 3, 'rule 6: the reveal carries the bonus'); assert.equal(F.view(g, 0).last.bonus, 3, 'rule 11: the bonus is public');
  g = game(4, 51); g.scout = 2; rec = room(g, 0, null, []);
  assert.deepEqual(g.samples, [3, 3, 3, 3], 'What usually lies: a timed-out Scout gets the share but no +3');
  // V101.502: the page's Scout clock (fume.js scoutOut) runs out first, then the others pick — still no +3
  g = game(4, 54); g.scout = 2; assert.ok(F.scout(g, 'none', true).ok, 'scout out of time');
  rec = room(g, 0, null, ['none', 'none', null, 'none']);
  assert.deepEqual(g.samples, [3, 3, 3, 3], 'What usually lies: a Scout whose own 12 s ran out gets the share but no +3');
  assert.ok(rec.auto.indexOf(2) >= 0 && rec.bonus === 0, 'rule 6: the reveal shows the Scout pick as the clock, no bonus');
  nextRoom(g); assert.ok(!g.sauto, 'the clock flag does not carry into the next room');
  g = game(4, 52); g.scout = 2; room(g, 0, 'mask', ['none', 'mask', null, 'none']);
  assert.equal(g.samples[2], 0, 'rule 6: a 😷 Scout gets no bonus');
  g = game(4, 53); g.scout = 2; room(g, 1, 'none', ['none', 'mask', null, 'mask']);
  assert.equal(g.samples[2], 0, 'rule 6: no bonus in a ☣ room');
}
{ // rule 6: the rest of the 12 is lost (5 bare seats → 2 each, 2 lost); nobody bare → nobody gets any
  const g = F.create(seats(6), 12, { bonus: 0 }); g.scout = 0;
  room(g, 0, 'none', [null, 'none', 'none', 'none', 'none', 'mask']);
  assert.deepEqual(g.samples, [2, 2, 2, 2, 2, 0], 'rule 6: Math.floor(12 / 5) = 2 each, the rest lost');
  nextRoom(g); const sc = g.scout;
  room(g, 0, 'mask', [0, 1, 2, 3, 4, 5].map((s) => (s === sc ? null : 'mask')));
  assert.deepEqual(g.samples, [2, 2, 2, 2, 2, 0], 'rule 6: nobody bare in a clean room → nobody gets any');
}
{ // rule 6: ☣ — every 🙂 loses 1 🫁, a 😷 is safe, no 🧪
  const g = game(4, 14); g.scout = 2;
  const rec = room(g, 1, 'mask', ['none', 'mask', null, 'none']);
  assert.deepEqual(g.lungs, [2, 3, 3, 2], 'rule 6: ☣ room: every 🙂 seat loses 1 🫁');
  assert.deepEqual(g.samples, [0, 0, 0, 0], 'rule 6: a ☣ room gives no 🧪');
  assert.deepEqual(rec.hit, [0, 3]); assert.deepEqual(rec.masked.sort(), [1, 2]);
  assert.deepEqual(g.res.map((r) => r[0]), ['fn', 'fm', 'fm', 'fn'], 'rule 10: res = c/f + m/n a room');
}

// ---- rules 7, 8: the clinic and the end -------------------------------------------------------------------------------------------------
{
  const g = game(3, 15); g.scout = 0; g.lungs = [1, 1, 3]; g.samples = [5, 0, 0];
  const rec = room(g, 1, 'none', [null, 'none', 'mask']);
  assert.deepEqual(g.state, ['clinic', 'clinic', 'in'], 'rule 7: 🫁 0 = sent to the clinic');
  assert.equal(g.samples[0], 5, 'rule 7: a clinic seat keeps its 🧪');
  assert.ok(rec.end && g.over, 'rule 8: the run ends at once when ≤ 1 seat is still in');
  F.next(g); assert.equal(g.phase, 'over');
  assert.deepEqual(g.over.places, [2, 3, 1], 'rule 9: still in before the clinic (the clinic seats by the room reached, then most 🧪)');
}
{
  const g = game(4, 16); let n = 0;
  while (g.phase !== 'over') { const sc = g.scout; room(g, null, 'none', [0, 1, 2, 3].map((s) => (s === sc ? null : g.state[s] === 'in' ? 'mask' : null)).map((k, s) => (g.filters[s] > 0 || k == null ? k : 'none'))); n++; nextRoom(g); }
  assert.ok(n <= 9, 'rule 8: the run ends after room 9');
}
{ // rule 8: a clinic seat picks nothing
  const g = game(4, 17); g.state[3] = 'clinic'; g.scout = 0;
  F.scout(g, 'none'); assert.equal(F.pick(g, 3, 'mask').ok, false, 'rule 7: a clinic seat has no picks');
  assert.ok(F.pick(g, 1, 'none').ok && F.pick(g, 2, 'none').ok); assert.ok(F.allPicked(g), 'rule 7: the room waits only for seats still in');
}

// ---- rule 9: places --------------------------------------------------------------------------------------------------------------------
{
  const P = (a) => F.places(a);
  const s = (i, sm, l, f, r) => ({ in: i, samples: sm, lungs: l, filters: f, reach: r || 9 });
  assert.deepEqual(P([s(1, 10, 1, 0), s(0, 30, 0, 3, 8)]), [1, 2], 'rule 9: still in before the clinic (whatever the 🧪)');
  assert.deepEqual(P([s(1, 10, 1, 0), s(1, 12, 1, 0)]), [2, 1], 'rule 9: then most 🧪');
  assert.deepEqual(P([s(1, 10, 1, 0), s(1, 10, 2, 0)]), [2, 1], 'rule 9: then more 🫁');
  assert.deepEqual(P([s(1, 10, 2, 1), s(1, 10, 2, 0)]), [1, 2], 'rule 9: then more 🧯');
  assert.deepEqual(P([s(0, 0, 0, 0, 5), s(0, 9, 0, 0, 7), s(1, 0, 1, 0)]), [3, 2, 1], 'rule 9: clinic seats by the later room reached');
  assert.deepEqual(P([s(1, 8, 2, 1), s(1, 8, 2, 1), s(1, 4, 3, 3), s(1, 8, 2, 1)]), [1, 1, 4, 1], 'rule 9: else a 🤝 shared place (1, 1, 4, 1)');
  assert.deepEqual(P([s(1, 9, 2, 1), s(1, 8, 2, 1), s(1, 8, 2, 1), s(1, 2, 3, 3)]), [1, 2, 2, 4], 'rule 9: shared places 1, 2, 2, 4');
  assert.deepEqual(P([s(0, 3, 0, 0, 7), s(0, 9, 0, 1, 7), s(0, 9, 0, 0, 7)]), [3, 1, 2], 'rule 9: clinic seats from the same room by most 🧪, then more 🧯');
}
{ // rule 9b: nobody left — the seats sent to the clinic in the latest room win by most 🧪 and keep it
  const g = game(4, 19); g.scout = 0; g.room = 9; g.lungs = [1, 1, 1, 2]; g.filters = [0, 0, 0, 0]; g.samples = [10, 15, 12, 20];
  g.state[3] = 'clinic'; g.reach = [9, 9, 9, 6]; g.lungs[3] = 0;
  const rec = room(g, 1, 'none', [null, 'none', 'none', null]);
  assert.ok(F.nobody(g), 'rule 9b: nobody left');
  assert.ok(rec.end && g.state.every((x) => x === 'clinic'), 'rule 9b: every seat ends in the clinic');
  F.next(g); assert.equal(g.phase, 'over');
  assert.deepEqual(g.over.places, [3, 1, 2, 4], 'rule 9b: the latest room first, by most 🧪 (an earlier exit is last whatever its 🧪)');
  assert.deepEqual(g.over.win, [1], 'rule 9b: that 1st place wins');
  assert.deepEqual([0, 1, 2, 3].map((s) => F.score(g, s)), [0, 15, 0, 0], 'rule 9b: the winner keeps its 🧪 as the score, the rest 0');
  const t = game(3, 5); t.state = ['clinic', 'clinic', 'clinic']; t.reach = [4, 4, 2]; t.samples = [6, 6, 30]; t.filters = [0, 0, 1];
  t.over = { places: F.places(t.players.map((p, k) => ({ in: false, lungs: 0, filters: t.filters[k], reach: t.reach[k], samples: t.samples[k] }))) };
  assert.deepEqual(t.over.places, [1, 1, 3], 'rule 9b: a tie in the latest room shares 1st');
  assert.deepEqual([0, 1, 2].map((s) => F.score(t, s)), [6, 6, 0], 'rule 9b: a 🤝 shared 1st each keeps its 🧪');
}
{ // rule 10: score = my 🧪 while still in, 0 from the clinic
  const g = game(3, 18); g.samples = [7, 4, 2]; g.state[1] = 'clinic';
  assert.equal(F.score(g, 0), 7, 'rule 10: score = my 🧪'); assert.equal(F.score(g, 1), 0, 'rule 10: 0 from the clinic');
}

// ---- rules 11, 12: what a seat may see ----------------------------------------------------------------------------------------------------
{
  for (let i = 1; i <= 200; i++) {
    const g = game(5, i);
    while (g.phase !== 'over') {
      for (let s = 0; s < 5; s++) {
        const v = F.view(g, s), txt = JSON.stringify(v);
        assert.ok(!('leak' in v) && !/"leak":\[/.test(txt), 'rule 12: view() never carries the room order');
        if (g.phase === 'scout' || g.phase === 'choose') {
          const mine = s === g.scout ? v.strip : v.mine;
          if (g.state[s] === 'in') assert.equal(mine, g.own[s], 'rule 3: a seat sees its own strip');
          if (s !== g.scout) assert.equal(v.strip, null, 'rule 12: the Scout\'s strip is not in another seat\'s view');
          assert.ok(!('own' in v && Array.isArray(v.own)), 'rule 12: no other seat\'s strip in a view');
        } else { assert.equal(v.strip, null); assert.equal(v.mine, null, 'rule 4: a strip is never shown after the reveal'); }
        assert.ok(!/strip/.test(JSON.stringify(v.hist)), 'rule 4: no strip in the opened rooms');
      }
      if (g.phase === 'scout') F.scout(g, 'none');
      if (g.phase === 'choose' || g.phase === 'fork') F.settle(g);
      F.next(g);
    }
  }
  const g = game(4, 21); g.scout = 0; F.scout(g, 'mask'); F.pick(g, 1, 'mask'); room(g, 1, null, [null, null, 'none', 'none']);
  const v = F.view(g, 3);
  assert.equal(v.leaksLeft, 3, 'rule 11: leaks left drops on an opened ☣ room'); assert.equal(v.roomsLeft, 8, 'rule 11: rooms left');
  assert.deepEqual(v.last.picks, ['mask', 'mask', 'none', 'none'], 'rule 11: everyone\'s picks in an opened room are public');
  assert.deepEqual(v.seats.map((x) => x.lungs), [3, 3, 2, 2], 'rule 11: every seat\'s 🫁 is public');
  const g2 = game(4, 22); g2.scout = 0; F.scout(g2, 'mask'); F.pick(g2, 1, 'mask');
  assert.equal(F.view(g2, 2).leaksLeft, 4, 'What usually lies: leaks left never drops on a mask choice');
}
// ---- rule 2b: the wing signs (clue B1) --------------------------------------------------------------------------------------------------
{
  assert.equal(F.WING, 3, 'rule 2b: 3 wings of 3 rooms');
  const splits = {};
  for (let i = 1; i <= 400; i++) {
    const g = game(4, 900 + i), cnt = [0, 1, 2].map((w) => g.leak.slice(w * 3, w * 3 + 3).reduce((a, b) => a + b, 0));
    splits[cnt.join('')] = 1;
    while (g.phase !== 'over') {
      const v = F.view(g, 1);
      assert.deepEqual(v.wings.map((w) => [w.from, w.to]), [[1, 3], [4, 6], [7, 9]], 'rule 2b: A = 1–3, B = 4–6, C = 7–9');
      assert.equal(v.wings[0].leaks, cnt[0], 'rule 2b: room 1 shows the count of wing A');
      if (g.room < 4) assert.ok(v.wings[1].leaks === null && v.wings[2].leaks === null, 'rule 2b / What usually lies: no B / C sign before room 4');
      else assert.ok(v.wings[1].leaks === cnt[1] && v.wings[2].leaks === cnt[2], 'rule 2b: room 4 shows wing B and wing C');
      const w = v.wings[Math.floor((g.room - 1) / 3)], hit = g.rooms.filter((r) => r.room >= w.from && r.room <= w.to && r.leak).length;
      assert.equal(v.wLeft, w.leaks - hit, 'rule 2b: the count of a wing drops only on its opened ☣ rooms');
      assert.ok(!/"leak":\[/.test(JSON.stringify(v)) && !('leak' in v), 'rule 2b: a count only, never which room');
      if (g.phase === 'scout') F.scout(g, 'none');
      if (g.phase === 'choose' || g.phase === 'fork') F.settle(g);
      F.next(g);
    }
  }
  assert.ok(splits['211'] && (splits['301'] || splits['310'] || splits['031'] || splits['130']) && splits['022'], 'rule 2b: any split can happen (2·1·1, 3·0·1, 0·2·2 …): ' + Object.keys(splits).sort().join(' '));
  // a certain room is played as certain (wing leaks left = 0 or = its rooms left)
  const r = F.rng(3);
  for (const [lk, want] of [[[0, 0, 0, 1, 1, 1, 0, 1, 0], 'none'], [[1, 1, 1, 0, 0, 0, 0, 1, 0], 'mask']]) {
    const g = F.create(seats(4), 5); g.leak = lk.slice(); g.scout = 1; F.scout(g, 'none');
    const v = F.view(g, 2); v.mine = want === 'mask' ? 0 : 1;   // the strip says the opposite — the sign wins
    for (const lv of want === 'mask' ? [2] : [2, 3]) assert.equal(F.botPick(v, lv, r), want,   // Hard may take a certain hit now to save its 🧯 for later
      'rule 2b / 14–15: a certain room is played as certain (lv ' + lv + ', wing A ☣ ' + lk.slice(0, 3).reduce((a, b) => a + b) + ')');
  }
  const v0 = F.view(F.create(seats(4), 5), 0), sg = F.segs(v0);
  assert.equal(sg[0][0], 3, 'rule 15: Hard plans wing A apart'); assert.equal(sg.length, 2, 'rule 15: B + C merged until their signs show');
}

// ---- rules 13–15: the bots read a view only -------------------------------------------------------------------------------------------------
{
  const r = F.rng(5);
  const g = game(4, 30, { wing: 0 }); g.scout = 1;   // the hall-wide reading (no wing signs) — rule 2b below g.leak[0] = 1;
  const v = F.view(g, 1); v.strip = 1;
  assert.equal(F.botPick(v, 1, r), 'mask', 'rule 13: 🥄 Easy as Scout follows its strip (🟣 → 😷)'); v.strip = 0;
  assert.equal(F.botPick(v, 1, r), 'none', 'rule 13: 🥄 Easy as Scout follows its strip (🟢 → 🙂)');
  assert.equal(F.botPick(F.view(g, 2), 2, r), null, 'bots wait for the Scout');
  // Medium: p = 4/9 → its strip 🟣 (0.65) → 😷; 🟢 (0.25) → 🙂 (as Scout, honest)
  const vm = F.view(g, 1); vm.strip = 1; let m = 0; for (let i = 0; i < 200; i++) if (F.botPick(vm, 2, r) === 'mask') m++;
  assert.equal(m, 200, 'rule 14: 🥄🥄 Medium as Scout is honest — 🟣 strip at 4 leaks in 9 → 😷');
  vm.strip = 0; m = 0; for (let i = 0; i < 200; i++) if (F.botPick(vm, 2, r) === 'mask') m++;
  assert.equal(m, 0, 'rule 14: … 🟢 strip → 🙂');
  // Medium reads the Scout: the Scout 😷 and my strip 🟣 → 😷; the Scout 🙂 and my strip 🟢 → 🙂
  F.scout(g, 'mask'); const v2 = F.view(g, 2); v2.mine = 1; m = 0; for (let i = 0; i < 100; i++) if (F.botPick(v2, 2, r) === 'mask') m++;
  assert.equal(m, 100, 'rule 14: Medium — the Scout 😷 + my 🟣 → 😷');
  const v3 = F.view(g, 2); v3.mine = 0; v3.scoutPick = 'none'; m = 0; for (let i = 0; i < 100; i++) if (F.botPick(v3, 2, r) === 'mask') m++;
  assert.equal(m, 0, 'rule 14: Medium — the Scout 🙂 + my 🟢 → 🙂');
  // a Scout with 🧯 0 says nothing: Medium falls back to its own strip
  const v4 = F.view(g, 2); v4.seats[1].filters = 0; v4.scoutPick = 'none'; v4.mine = 1; m = 0; for (let i = 0; i < 100; i++) if (F.botPick(v4, 2, r) === 'mask') m++;
  assert.equal(m, 100, 'rule 14: a Scout with 🧯 0 says nothing (my 🟣 → 😷)');
  // 🧯 0 → 🙂 for every level
  for (const lv of [1, 2, 3]) { const v5 = F.view(g, 3); v5.seats[3].filters = 0; v5.mine = 1; assert.equal(F.botPick(v5, lv, r), 'none', 'rule 5: a bot with 🧯 0 picks 🙂 (lv ' + lv + ')'); }
  // Hard: no pick when not its turn; reads a view only (no g access) — botPick throws nothing on a plain object copy
  const v6 = JSON.parse(JSON.stringify(F.view(g, 3))); assert.ok(['mask', 'none'].includes(F.botPick(v6, 3, r)), 'rule 15: 🥄🥄🥄 Hard picks from a plain view copy');
}
{ // rule 15: Hard bluffs at most once a run (😷 on a 🟢 strip as Scout)
  // a Hard Scout with a spare 🧯, a 🟢 strip, someone level → may bluff; never twice
  const g = game(4, 40, { wing: 0 }); g.scout = 0; g.filters = [3, 3, 3, 3]; g.leak = [0, 0, 0, 0, 0, 1, 1, 1, 1];
  g.rooms.push({ room: 0, leak: 0, scout: 0, scoutPick: 'mask', picks: [], auto: [], masked: [0], hit: [], clinic: [] });
  const v = F.view(g, 0); v.strip = 0; v.leaksLeft = 2; v.roomsLeft = 8;
  let m = 0; const r = F.rng(9); for (let i = 0; i < 200; i++) if (F.botPick(v, 3, r) === 'mask') m++;
  assert.equal(m, 0, 'rule 15: Hard bluffs at most once a run (already bluffed → 🙂 on a 🟢 strip)');
  const g2 = game(4, 41, { wing: 0 }); g2.scout = 0; g2.filters = [3, 3, 3, 3]; const v2 = F.view(g2, 0); v2.strip = 0; v2.leaksLeft = 2; v2.roomsLeft = 8; m = 0;
  for (let i = 0; i < 400; i++) if (F.botPick(v2, 3, r) === 'mask') m++;
  assert.ok(m > 50 && m < 350, 'rule 15: Hard may bluff 😷 on a 🟢 strip with a spare 🧯 when a seat is level (got ' + m + '/400)');
}

// ---- 🚪 the forks F1–F7 ---------------------------------------------------------------------------------------------------------------
/** a game played to its end by hand: Scouts 🙂, the clock for the rest; atFork(g) runs at each fork before it opens */
function walk(g, atFork) { while (g.phase !== 'over') { if (g.phase === 'scout') F.scout(g, 'none'); if (g.phase === 'fork' && atFork) atFork(g); if (g.phase === 'choose' || g.phase === 'fork') F.settle(g); F.next(g); } return g; }
const pub = (v) => ({ room: v.room, rooms: v.rooms, leaks: v.leaks, leaksLeft: v.leaksLeft, roomsLeft: v.roomsLeft, wings: v.wings, hist: v.hist.length });
{ // F1: 3 forks a run, after rooms 3, 6, 9, only while ≥ 2 seats are in; a fork is not a room
  assert.deepEqual(F.FORKS, [3, 6, 9], 'F1: "3 forks a run, after rooms 3, 6, 9"');
  for (let i = 1; i <= 300; i++) {
    const g = F.playGame([2, 2, 2, 2], 4000 + i), after = g.forks.map((f) => f.after);
    assert.deepEqual(after, g.rooms.filter((r) => r.fork).map((r) => r.room), 'F1: a fork follows each room marked for one');
    g.rooms.forEach((r) => assert.equal(!!r.fork, F.FORKS.includes(r.room) && r.picks.filter((k) => k).length - r.clinic.length >= 2, 'F1: "after rooms 3, 6, 9", "only while ≥ 2 seats are in" (room ' + r.room + ')'));
    g.forks.forEach((f) => assert.ok(f.right.length + f.wrong.length >= 2, 'F1: "only while ≥ 2 seats are in"'));
    if (g.rooms.length === 9 && g.rooms[8].fork) assert.equal(g.forks.length, 3, 'F1: "3 forks a run"');
    assert.ok(g.rooms.length <= 9 && g.rooms.reduce((a, r) => a + r.leak, 0) <= 4, 'F1: "a fork is not a room: it does not count in the 9 rooms, the 4 leaks"');
  }
  const g = game(4, 61); for (let r = 0; r < 3; r++) { room(g, 0, 'none', []); if (r < 2) nextRoom(g); }
  const before = pub(F.view(g, 1)); F.next(g);
  assert.equal(g.phase, 'fork', 'F1: "after rooms 3" the hall shows the fork');
  assert.deepEqual(pub(F.view(g, 1)), before, 'F1: "a fork is not a room: it does not count in the 9 rooms, the 4 leaks or the wing signs"');
  F.settle(g); F.next(g); assert.equal(g.room, 4, 'F1: the next room after the fork is room 4');
  const e = game(3, 62); e.lungs = [1, 1, 3]; e.room = 3; e.scout = 2; const rec = room(e, 1, 'mask', ['none', 'none', null]);
  assert.ok(rec.end && !rec.fork && e.forks.length === 0 && (F.next(e), e.phase === 'over'), 'F1: "The run still ends at once when ≤ 1 seat is in (no fork is played then)"');
}
{ // F2 + F3: one fumes door (seeded, 50/50); the clue always decides it, from the public history only
  let left = 0, all = 0; const kinds = { memory: 0, count: 0, signs: 0 };
  for (let i = 1; i <= 1500; i++) {
    walk(game(4, 7000 + i), (g) => {
      all++; left += g.fdoor === 0 ? 1 : 0; const c = g.fork.clue; kinds[c.kind]++;
      const v = F.view(g, 2), refs = c.kind === 'signs' ? c.signs.filter((x) => x.room) : [c.fact];
      assert.equal(F.solve(c, v.hist), g.fdoor, 'F2: "The clue always decides it: a player who reads the public history correctly is never wrong"');
      assert.ok(refs.every((x) => x.room >= 1 && x.room <= g.room), 'F3: "built only from public facts of the run so far" (opened rooms only)');
      if (c.kind === 'signs') assert.deepEqual(F.worlds(v.hist, c.signs), [g.fdoor], 'F3: "The engine keeps a pair of signs only when exactly one of the two worlds fits"');
    });
  }
  assert.ok(Math.abs(left / all - 0.5) < 0.03, 'F2: "exactly one fumes door (seeded, 50/50)" (left ' + (left / all).toFixed(3) + ')');
  assert.ok(Object.values(kinds).every((k) => k / all > 0.2), 'F3: "One of three kinds, seeded" (memory · count · two signs) ' + JSON.stringify(kinds));
  const a = game(4, 81), b = game(4, 81);
  for (const g of [a, b]) { for (let r = 0; r < 3; r++) { room(g, 0, 'none', []); if (r < 2) nextRoom(g); } }
  b.leak = b.leak.map((x, k) => (k < 3 ? x : 1 - x)); b.own = b.own.map((x) => 1 - x); b.strip = 1 - b.strip;   // the closed rooms + the strips change
  F.next(a); F.next(b);
  assert.deepEqual([b.fork.clue, b.fdoor], [a.fork.clue, a.fdoor], 'F3: "never from strips or closed rooms" (the same clue when they change)');
}
{ // F4 + F5: wrong door −3 🧪 (never below 0, no 🫁), right +3 🧪 each, out of time = the wrong door; res 'dr' / 'dw' / 'dt'
  assert.deepEqual([F.GAIN, F.COST, F.SEC.fork], [3, 3, 15], 'F4: "Wrong door = −3 🧪 … Right door = +3 🧪 each" · ⏱ 15 s');
  const g = game(4, 91); for (let r = 0; r < 3; r++) { room(g, 0, 'none', []); if (r < 2) nextRoom(g); }
  assert.equal(F.door(g, 0, 'left').ok, false, 'F4: no door before the fork');
  F.next(g); g.fdoor = 0; g.samples = [4, 5, 1, 7]; const lungs = g.lungs.slice(), filters = g.filters.slice();
  assert.equal(F.door(g, 0, 'mask').ok, false, 'F4: "a mask never helps at a fork" (no mask pick at a fork)');
  assert.ok(F.door(g, 0, 'right').ok && F.door(g, 1, 'left').ok && F.door(g, 2, 'left').ok);
  assert.equal(F.door(g, 1, 'right').ok, false, 'F4: a door, once picked, stands');
  assert.equal(F.allPicked(g), false, 'F4: the fork waits for every seat still in');
  const rec = F.settle(g);
  assert.deepEqual(g.samples, [7, 2, 0, 4], 'F4: "Wrong door = −3 🧪 (never below 0) … Right door = +3 🧪 each (not shared). Out of time = the wrong door"');
  assert.deepEqual([g.lungs, g.filters, g.state], [lungs, filters, ['in', 'in', 'in', 'in']], 'F4: "no 🫁 is lost" (and no 🧯 spent) at a fork');
  assert.deepEqual([rec.right, rec.wrong, rec.auto, rec.fumes], [[0], [1, 2, 3], [3], 0], 'F4: the reveal: which door had fumes, who was right / wrong / out of time');
  assert.deepEqual(g.res.map((r) => r[3]), ['dr', 'dw', 'dw', 'dt'], 'F5: "res adds one code per fork walked: d + r / w / t"');
  F.next(g); assert.equal(g.room, 4, 'F5: rounds = rooms played (the fork is not one)');
  for (let i = 1; i <= 100; i++) {
    const p = F.playGame([3, 2, 1, 2], 5000 + i);
    p.res.forEach((r, s) => assert.equal(r.filter((c) => c[0] === 'd').length, p.forks.filter((f) => f.picks[s] || f.wrong.includes(s)).length, 'F5: one res code per fork walked'));
    assert.deepEqual(p.over.places, F.places(p.players.map((x, s) => ({ in: p.state[s] === 'in', lungs: p.lungs[s], filters: p.filters[s], reach: p.reach[s], samples: p.samples[s] }))), 'F5: "Places, rule 9b and game_plays keep their rules"');
  }
}
{ // F6: view() carries the clue and both doors, never which door has fumes until the reveal
  for (let i = 1; i <= 200; i++) {
    walk(game(5, 3000 + i), (g) => {
      for (let s = 0; s < 5; s++) {
        const v = F.view(g, s), txt = JSON.stringify(v);
        assert.ok(v.fork && v.fork.clue && !('fumes' in v.fork) && v.lfork === null, 'F6: "view(g, s) carries the clue and both doors"');
        g.fdoor = 1 - g.fdoor; const flip = JSON.stringify(F.view(g, s)); g.fdoor = 1 - g.fdoor;
        assert.equal(flip, txt, 'F6: "never which door has fumes until the reveal" (the view is the same either way)');
      }
      const d = g.fdoor; F.settle(g); assert.equal(F.view(g, 1).lfork.fumes, d, 'F6: the reveal shows which door had fumes');
    });
  }
}
{ // F7: bots read the same public clue — right 55 % / 75 % / 95 %, seeded
  assert.deepEqual(F.AIM, [0.55, 0.75, 0.95], 'F7: "Easy right 55 %, Medium 75 %, Hard 95 %"');
  const ok = [0, 0, 0, 0], n = [0, 0, 0, 0], r = F.rng(17);
  for (let i = 1; i <= 1500; i++) walk(game(4, 9000 + i), (g) => {
    for (const lv of [1, 2, 3]) { const v = JSON.parse(JSON.stringify(F.view(g, 1))); n[lv]++; if (F.botDoor(v, lv, r) === F.DOORS[1 - g.fdoor]) ok[lv]++; }
  });
  [1, 2, 3].forEach((lv) => assert.ok(Math.abs(ok[lv] / n[lv] - F.AIM[lv - 1]) < 0.03, 'F7: "Bots read the same public clue" — lv ' + lv + ' right ' + (ok[lv] / n[lv]).toFixed(3) + ' (from a plain view copy)'));
  const g = walk(game(4, 11), null), v = F.view(g, 1); assert.equal(F.botDoor(v, 2, r), null, 'F7: a bot picks a door only at a fork');
  assert.deepEqual(F.playGame([1, 2, 3, 2], 99).forks, F.playGame([1, 2, 3, 2], 99).forks, 'F7: "(seeded)" — the same doors for the same seed');
}

// ---- rule 16: the balance gate ------------------------------------------------------------------------------------------------------------
function cell(levels, N) {
  let w = 0, clinic = 0, seatsN = 0, shared = 0;
  for (let i = 1; i <= N; i++) {
    const g = F.playGame(levels, i * 7919 + 13), pl = g.over.places, k = pl.filter((p) => p === 1).length;
    if (pl[0] === 1) w += 1 / k; if (k > 1) shared++;
    g.state.forEach((x) => { seatsN++; if (x === 'clinic') clinic++; });
  }
  return { frac: w / N, clinic: clinic / seatsN, shared: shared / N };
}
const N = 2000, hard = cell([3, 2, 2, 2], N), easy = cell([1, 2, 2, 2], N), med = cell([2, 2, 2, 2], N);
const pc = (x) => (x * 100).toFixed(1) + ' %';
if (SIM) {
  console.log('FUME_SIM 2000 seeded 4-seat games a cell (a shared 1st = 1 / k of a win):');
  console.log('  🥄🥄🥄 Hard vs 3 Medium ' + pc(hard.frac) + ' · gate 33–60 %');
  console.log('  🥄 Easy vs 3 Medium     ' + pc(easy.frac) + ' · gate ≤ 18 %');
  console.log('  Medium vs 3 Medium      ' + pc(med.frac) + ' · gate 22–28 % · games with a shared 1st ' + pc(med.shared));
  console.log('  all-Medium seats sent to the clinic ' + pc(med.clinic) + ' · gate 15–40 %');
}
assert.ok(hard.frac >= 0.33 && hard.frac <= 0.6, 'rule 16: 🥄🥄🥄 Hard vs 3 Medium wins 33–60 % (got ' + pc(hard.frac) + ')');
assert.ok(easy.frac <= 0.18, 'rule 16: 🥄 Easy vs 3 Medium wins ≤ 18 % (got ' + pc(easy.frac) + ')');
assert.ok(med.frac >= 0.22 && med.frac <= 0.28, 'rule 16: Medium vs 3 Medium wins 22–28 % (got ' + pc(med.frac) + ')');
assert.ok(med.clinic >= 0.15 && med.clinic <= 0.4, 'rule 16: all-Medium seats sent to the clinic 15–40 % (got ' + pc(med.clinic) + ')');
assert.deepEqual(F.playGame([3, 2, 1, 2], 77).rooms, F.playGame([3, 2, 1, 2], 77).rooms, 'seeded: the same game for the same seed');

console.log('fume-rules-check: OK — rules 1–16 + forks F1–F7 (3 forks after rooms 3 · 6 · 9 while ≥ 2 in · one seeded fumes door · a clue from public history that always decides · −3 / +3 🧪 · res dr / dw / dt · no answer in view · bots 55 / 75 / 95 %; 9 rooms · 4 leaks · 3 wings with public signs · 3–6 seats · 🫁 3 / 🧯 2 / 🧪 0 · a 70 % strip for every seat · the Scout first, in public, rotating over seats still in · secret picks, out of time = 🙂 · 😷 spends a 🧯 · ☣ + 🙂 = −1 🫁 · 🟢 = 12 🧪 split among the bare + 3 for a bare Scout · the clinic · the end at room 9 or ≤ 1 seat · places · no strip or room order in a view · bots) · Hard ' + pc(hard.frac) + ' · Easy ' + pc(easy.frac) + ' · Medium ' + pc(med.frac) + ' · clinic ' + pc(med.clinic));
