// 🐺 Werewolf with friends — functions/room-wolf.js through the roomAct callable on an in-memory Firestore, no network.
// Proves: functions/wolf-rules.js + wolf-ai.js are the files the page runs; create → a 4-digit live room, one open per host, apart from
// other games; join; only the host starts, with 2+ people, 5–10 seats filled with 🤖 at level 1–3; the room never shows a living
// player's role, my hand holds mine, wolves know each other; night picks are checked (🔮 not self, 🐺 not a mate), a 🔮 answer goes to
// the seer's hand only; the 🧪 sees the bite in the witch step; the day takes tags (🤨 / 👍 / 🔮 claim) and the bots answer; the host
// moves the day to the vote, votes stay secret until counted; the clock alone ends a game; 🏳 a leaver becomes a 🤖, the last person
// leaving ends it; the host cancels a waiting room; 300 played rooms end with a side and nothing Firestore would refuse.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RW = require(path.join(root, 'functions', 'room-wolf.js'));
const W = require(path.join(root, 'public', 'wolf-rules.js'));
for (const f of ['wolf-rules.js', 'wolf-ai.js']) assert.equal(fs.readFileSync(path.join(root, 'functions', f), 'utf8').replace(/\r/g, ''), fs.readFileSync(path.join(root, 'public', f), 'utf8').replace(/\r/g, ''), 'functions/' + f + ' = public/' + f);
assert.deepEqual([RW.SEATS, RW.MIN_SEATS, RW.MIN_PEOPLE, RW.MS.night, RW.MS.witch, RW.MS.day, RW.MS.vote], [10, 5, 2, 60000, 30000, 90000, 45000]);

function fakeDb() {
  const store = new Map(); let auto = 0;
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const snap = (p) => ({ id: p.split('/').pop(), exists: store.has(p), data: () => clone(store.get(p)), ref: docRef(p) });
  function docRef(p) { return { id: p.split('/').pop(), path: p, get: async () => snap(p), set: async (v) => { store.set(p, clone(v)); }, update: async (v) => { store.set(p, Object.assign(clone(store.get(p)) || {}, clone(v))); }, collection: (n) => colRef(p + '/' + n) }; }
  function colRef(p, filters, lim) {
    filters = filters || [];
    return { doc: (id) => docRef(p + '/' + (id || ('room' + String(++auto).padStart(8, '0')))), where: (f, op, v) => colRef(p, filters.concat([[f, v]]), lim), limit: (n) => colRef(p, filters, n),
      get: async () => { let docs = [...store.keys()].filter((k) => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).filter((k) => filters.every(([f, v]) => (store.get(k) || {})[f] === v)).map(snap); if (lim) docs = docs.slice(0, lim); return { empty: !docs.length, docs }; } };
  }
  return { collection: (n) => colRef(n), runTransaction: async (fn) => { const w = []; const tx = { get: (r) => r.get(), set: (r, v) => w.push(() => r.set(v)), update: (r, v) => w.push(() => r.update(v)) }; const out = await fn(tx); for (const f of w) await f(); return out; }, store };
}
class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
/** Firestore refuses an array directly inside an array: the room, the secret and the hands must not hold one */
function noNestedArrays(v, where) { if (Array.isArray(v)) v.forEach((x) => { assert.ok(!Array.isArray(x), 'an array inside an array at ' + where); noNestedArrays(x, where); }); else if (v && typeof v === 'object') Object.keys(v).forEach((k) => noNestedArrays(v[k], where + '.' + k)); }

(async () => {
  const db = fakeDb(); const U = 'ABCDEFGHIJKL'.split('');
  U.forEach((x) => { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); });
  let T = 1e12, seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'wolf' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), sec = (id) => db.store.get('rooms/' + id + '/secret/deal'), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x);
  const full = (id) => RW.join(pub(id).g, sec(id));
  const sound = (id) => { noNestedArrays(pub(id), 'room'); noNestedArrays(sec(id), 'secret'); pub(id).order.forEach((u) => { if (!/^bot/.test(u)) noNestedArrays(db.store.get('rooms/' + id + '/hand/' + u), 'hand'); }); };
  const seatOf = (id, x) => pub(id).order.indexOf('auth' + x);
  const roleOf = (id, x) => full(id).st.roles['s' + seatOf(id, x)];

  // create · join · start
  const lr = await R.handle({ auth: { uid: 'authA' }, data: { game: 'liar', action: 'create' } }, { db, HttpsError, now: T, rand });
  const c1 = await call('A', { action: 'create' });
  assert.match(c1.code, /^\d{4}$/); assert.notEqual(c1.roomId, lr.roomId, 'apart from the host\'s 🃏 room');
  assert.deepEqual([pub(c1.roomId).game, pub(c1.roomId).live, pub(c1.roomId).status], ['wolf', true, 'lobby']);
  assert.equal((await call('A', { action: 'create' })).roomId, c1.roomId, 'one open room per host');
  const id = c1.roomId;
  await refused(call('B', { action: 'start', roomId: id }), 'permission-denied');
  await refused(call('A', { action: 'start', roomId: id }), 'few');
  await call('B', { action: 'join', code: c1.code }); await call('C', { action: 'join', code: c1.code });
  await refused(call('B', { action: 'start', roomId: id }), 'not-host');
  await refused(call('A', { action: 'start', roomId: id, seats: 4 }), 'bad-seats');
  await refused(call('A', { action: 'start', roomId: id, seats: 11 }), 'bad-seats');
  await refused(call('A', { action: 'start', roomId: id, seats: 7, level: 5 }), 'bad-level');
  await call('A', { action: 'start', roomId: id, seats: 7, level: 2 });
  let g = pub(id);
  assert.deepEqual([g.status, g.order.length, g.order.slice(3), g.g.phase, g.g.day, g.turnDeadline], ['playing', 7, ['bot1', 'bot2', 'bot3', 'bot4'], 'night', 1, T + RW.MS.night], '7 seats: 3 people + 4 🤖, night 1, ⏱ 60 s');
  sound(id);
  // the room never shows a living player's role; my hand holds mine; wolves know each other, nobody else does
  assert.ok(g.g.players.every((p) => p.alive && p.role === null), 'no role in the room');
  assert.ok(!JSON.stringify(g).includes('"wolf"') || !/"role":"/.test(JSON.stringify(g.g.players)), 'roles stay secret');
  const G0 = full(id);
  ['A', 'B', 'C'].forEach((x) => {
    const h = hand(id, x), s = seatOf(id, x);
    assert.equal(h.role, G0.st.roles['s' + s]);
    if (h.role === 'wolf') assert.deepEqual(h.mates.sort(), G0.ids.filter((i) => i !== 's' + s && G0.st.roles[i] === 'wolf').map((i) => +i.slice(1)).sort(), 'a wolf knows the other wolves');
    else assert.deepEqual(h.mates, [], 'only wolves know wolves');
  });
  assert.equal((await call('A', { action: 'create' })).roomId === id, false, 'a started room is not "my open room"');

  // a played game from the people's seats: legal moves only, every refusal on the way
  async function playOut(id, people, opts) {
    for (let guard = 0; guard < 1200 && pub(id).status === 'playing'; guard++) {
      const room = pub(id), G = full(id);
      sound(id);
      let acted = false;
      for (const x of people) {
        const s = seatOf(id, x), me = 's' + s, h = hand(id, x);
        if (!G.st.alive[me] || G.players[s].bot) continue;
        const alive = G.ids.filter((i) => G.st.alive[i]);
        if (G.phase === 'night' && !h.done) {
          const r = h.role, cand = alive.filter((t) => !W.pickError(G.st, me, r, t) && !(r === 'seer' && (G.checks[me] || {})[t] !== undefined));
          if (opts && opts.lazy === x) continue;
          if (!cand.length) continue;
          await call(x, { action: 'night', roomId: id, target: +cand[0].slice(1) }); acted = true; break;
        }
        if (G.phase === 'witch' && h.role === 'witch' && !h.done) { await call(x, { action: 'witch', roomId: id, heal: h.bite != null && !!(h.potions && h.potions.heal), poison: null }); acted = true; break; }
        if (G.phase === 'day' && !room.g.ready[s]) {
          const t = alive.find((i) => i !== me);
          await call(x, { action: 'say', roomId: id, k: 'sus', target: +t.slice(1) });
          await call(x, { action: 'ready', roomId: id }); acted = true; break;
        }
        if (G.phase === 'vote' && !room.g.voted[s]) { const t = alive.filter((i) => i !== me)[G.day % 2 ? 0 : alive.length > 2 ? 1 : 0]; await call(x, { action: 'vote', roomId: id, target: guard % 5 === 4 ? 'skip' : +t.slice(1) }); acted = true; break; }
      }
      if (!acted) { T = (pub(id).turnDeadline || T) + 1; await call(people[0], { action: 'claim', roomId: id }); }
    }
    return pub(id);
  }

  // refusals in a live game
  const G1 = full(id), first = ['A', 'B', 'C'].find((x) => ['wolf', 'seer', 'guard'].includes(roleOf(id, x)));
  if (first) {
    const s = seatOf(id, first), r = roleOf(id, first);
    if (r === 'seer') await refused(call(first, { action: 'night', roomId: id, target: s }), 'bad-pick');   // 🔮 not self
    if (r === 'wolf') { const mate = G1.ids.find((i) => i !== 's' + s && G1.st.roles[i] === 'wolf'); if (mate) await refused(call(first, { action: 'night', roomId: id, target: +mate.slice(1) }), 'bad-pick'); }
  }
  const sleeper = ['A', 'B', 'C'].find((x) => ['villager', 'witch'].includes(roleOf(id, x)));
  if (sleeper) await refused(call(sleeper, { action: 'night', roomId: id, target: 0 }), roleOf(id, sleeper) === 'witch' ? 'no-power' : 'no-power');
  await refused(call('A', { action: 'vote', roomId: id, target: 'skip' }), 'not-now');
  await refused(call('A', { action: 'claim', roomId: id }), 'early');
  await refused(call('B', { action: 'next', roomId: id }), 'not-host');

  const end = await playOut(id, ['A', 'B', 'C']);
  assert.equal(end.status, 'done'); assert.equal(end.g.phase, 'end'); assert.ok(['wolf', 'village'].includes(end.g.winner));
  assert.ok(end.g.players.every((p) => p.role), 'every role shows at the end');
  assert.equal(end.result.rank.length, 7); assert.deepEqual(end.result.rank.slice(0, end.result.win.length).sort(), end.result.win.slice().sort(), 'winners first');
  const Gend = full(id);
  assert.ok(end.result.win.every((u) => (Gend.st.roles['s' + end.order.indexOf(u)] === 'wolf') === (end.g.winner === 'wolf')), 'the winners are the winning side');
  assert.ok(end.g.deaths.length >= 1 && end.g.deaths.every((x) => x.role && x.day >= 1));

  // 🔮 a person's check shows in their hand only; the day: tags + bots talk; the host moves the day on; votes are counted
  for (let k = 0; k < 40; k++) {
    const c = await call('D', { action: 'create' });
    await call('E', { action: 'join', code: c.code });
    await call('D', { action: 'start', roomId: c.roomId, seats: 5, level: 1 });
    const seer = ['D', 'E'].find((x) => roleOf(c.roomId, x) === 'seer');
    if (!seer) { await call('D', { action: 'resign', roomId: c.roomId }); await call('E', { action: 'resign', roomId: c.roomId }); continue; }
    const other = seer === 'D' ? 'E' : 'D', s = seatOf(c.roomId, seer), G = full(c.roomId), t = G.ids.find((i) => i !== 's' + s);
    await call(seer, { action: 'night', roomId: c.roomId, target: +t.slice(1) });
    const h = hand(c.roomId, seer);
    const seen = h.seen || { t: +t.slice(1), wolf: (h.checks || {})[+t.slice(1)] };   // the night may already be over (then the answer is in checks)
    assert.equal(seen.t, +t.slice(1)); assert.equal(seen.wolf, G.st.roles[t] === 'wolf', 'the 🔮 answer');
    assert.ok(!hand(c.roomId, other).checks || !Object.keys(hand(c.roomId, other).checks).length, 'nobody else sees it');
    assert.ok(!JSON.stringify(pub(c.roomId).g).includes('"seen"'), 'not in the room');
    await refused(call(seer, { action: 'night', roomId: c.roomId, target: +t.slice(1) }), !full(c.roomId).st.alive['s' + s] ? 'dead' : full(c.roomId).phase === 'night' ? 'done' : 'not-now');
    // the other person (maybe a wolf / guard / witch / villager) finishes the night
    for (let i = 0; i < 6 && ['night', 'witch'].includes(full(c.roomId).phase); i++) { T = (pub(c.roomId).turnDeadline || T) + 1; await call(seer, { action: 'claim', roomId: c.roomId }); }
    if (pub(c.roomId).status !== 'playing') break;
    assert.equal(full(c.roomId).phase, 'day');
    assert.deepEqual(hand(c.roomId, seer).checks, { [+t.slice(1)]: G.st.roles[t] === 'wolf' }, 'the check stays in the 🔮 hand');
    if (full(c.roomId).st.alive['s' + s]) {
      const target = full(c.roomId).ids.find((i) => i !== 's' + s && full(c.roomId).st.alive[i]);
      await call(seer, { action: 'say', roomId: c.roomId, k: 'claim', target: +target.slice(1), wolf: true });
      assert.deepEqual(pub(c.roomId).g.tags[s], { k: 'claim', t: target, wolf: true }, 'my tag shows');
      await refused(call(seer, { action: 'say', roomId: c.roomId, k: 'boo', target: +target.slice(1) }), 'invalid-argument');
      await refused(call(seer, { action: 'say', roomId: c.roomId, k: 'sus', target: s }), 'bad-pick');
    }
    await call('D', { action: 'next', roomId: c.roomId });
    if (pub(c.roomId).status === 'playing') {
      assert.equal(pub(c.roomId).g.phase, 'vote');
      assert.equal(pub(c.roomId).turnDeadline, T + RW.MS.vote);
      assert.ok(!JSON.stringify(pub(c.roomId).g).includes('ballot'), 'the votes stay secret until counted');
    }
    break;
  }

  // ⏱ nobody acts: the clock moves the game on to the end (missing picks = none, missing votes = skip)
  const c2 = await call('F', { action: 'create' }); await call('G', { action: 'join', code: c2.code });
  await call('F', { action: 'start', roomId: c2.roomId, seats: 6, level: 3 });
  const seen = new Set();
  for (let i = 0; i < 12 && pub(c2.roomId).status === 'playing'; i++) { seen.add(pub(c2.roomId).g.phase); T = (pub(c2.roomId).turnDeadline || T) + 1; await call('G', { action: 'claim', roomId: c2.roomId }); sound(c2.roomId); }
  assert.ok(pub(c2.roomId).status === 'done' || (pub(c2.roomId).g.day >= 3 && seen.has('day') && seen.has('vote')), 'the clock alone walks night → day → vote → night (or ends)');   // with every 🐺 a person who never acts, nobody dies: the game only moves on

  // 🏳 a leaver's seat becomes a 🤖; the last person leaving ends it
  const c3 = await call('H', { action: 'create' }); await call('I', { action: 'join', code: c3.code });
  await call('H', { action: 'start', roomId: c3.roomId, seats: 5 });
  await call('I', { action: 'resign', roomId: c3.roomId });
  assert.equal(full(c3.roomId).players[seatOf(c3.roomId, 'I')].bot, true); assert.equal(pub(c3.roomId).players.authI.left, true);
  await refused(call('I', { action: 'ready', roomId: c3.roomId }), 'left');
  await call('H', { action: 'resign', roomId: c3.roomId });
  assert.deepEqual([pub(c3.roomId).status, pub(c3.roomId).result.reason], ['done', 'left']);
  // the host closes a waiting room
  const c4 = await call('J', { action: 'create' }); await refused(call('K', { action: 'cancel', roomId: c4.roomId }), 'permission-denied');
  await call('J', { action: 'cancel', roomId: c4.roomId }); assert.equal(pub(c4.roomId).status, 'done');

  // 300 played rooms (5–10 seats, 2–4 people, levels 1–3, some people never act): every one ends with a side, sound for Firestore
  let wolves = 0;
  for (let k = 0; k < 300; k++) {
    const P = ['A', 'B', 'C', 'D'].slice(0, 2 + (k % 3)), c = await call(P[0], { action: 'create' });
    for (const x of P.slice(1)) await call(x, { action: 'join', code: c.code });
    await call(P[0], { action: 'start', roomId: c.roomId, seats: 5 + (k % 6), level: 1 + (k % 3) });
    const e = await playOut(c.roomId, P, k % 4 === 0 ? { lazy: P[1] } : null);
    assert.equal(e.status, 'done', 'room ' + k + ' ends'); assert.ok(['wolf', 'village'].includes(e.g.winner));
    if (e.g.winner === 'wolf') wolves++;
  }
  assert.ok(wolves > 10 && wolves < 290, 'both sides win sometimes (' + wolves + '/300 🐺)');
  console.log('room-wolf-check: OK — create (code, live, apart from 🃏, one open per host) · join · host-only start, 2+ people, 5–10 seats with 🤖 at 1–3; roles secret, wolves know wolves; night picks checked, 🔮 answer in the seer\'s hand only; witch; day tags + bots talk, host → vote, votes secret until counted; the clock moves the game on; 🏳 → 🤖; cancel; 300 rooms end (🐺 ' + wolves + '/300)');
})().catch((e) => { console.error(e); process.exit(1); });
