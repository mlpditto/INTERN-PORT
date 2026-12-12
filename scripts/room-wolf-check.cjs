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
assert.deepEqual([RW.SEATS, RW.MIN_SEATS, RW.MIN_PEOPLE, RW.MS.night, RW.MS.witch, RW.MS.day, RW.MS.vote], [12, 5, 2, 60000, 30000, 90000, 45000]);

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
  const db = fakeDb(); const U = 'ABCDEFGHIJKLMNOPQRSUV'.split('');   // V101.438: + M–V for the idle tests
  U.forEach((x) => { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); });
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
  await refused(call('A', { action: 'start', roomId: id, seats: 13 }), 'bad-seats');   // V101.431: up to 12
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
        if (G.phase === 'shot' && h.shoot && !G.players[s].bot) {   // 🏹 V101.431: the dead hunter shoots the first living other seat (every 3rd time: no shot)
          const t = G.ids.find((i) => G.st.alive[i]);
          await call(x, { action: 'shoot', roomId: id, target: guard % 3 === 2 || !t ? null : +t.slice(1) }); acted = true; break;
        }
        if (!G.st.alive[me] || G.players[s].bot) continue;
        if (G.phase === 'night' && h.cupid && !h.done) {   // 💘 V101.431: pair myself with the next living seat
          const t = G.ids.find((i) => G.st.alive[i] && i !== me);
          await call(x, { action: 'cupid', roomId: id, a: s, b: +t.slice(1) }); acted = true; break;
        }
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

  // ---- V101.431 🎲 extras + 12 seats (owner 2026-12-02) -------------------------------------------------------------------
  assert.deepEqual(RW.EXTRAS, ['hunter', 'cupid', 'minion', 'jester', 'mason']);
  /** put a changed game back into the room the way the referee saves it (the room, the secret, every person's hand) */
  const put = (rid, G) => {
    const sp = RW.split(G), r = pub(rid);
    db.store.set('rooms/' + rid, Object.assign({}, r, { g: sp.pub, wait: RW.waitKey(G), turnDeadline: T + 60000 }));
    db.store.set('rooms/' + rid + '/secret/deal', sp.secret);
    r.order.forEach((u, seat) => { if (!/^bot/.test(u)) db.store.set('rooms/' + rid + '/hand/' + u, RW.handOf(G, seat)); });
  };
  const room2 = async (host, guest, seats, extras) => {
    const c = await call(host, { action: 'create' }); await call(guest, { action: 'join', code: c.code });
    await call(host, { action: 'start', roomId: c.roomId, seats, level: 2, extras }); return c.roomId;
  };
  // the host's ticks: checked by wolf-rules countsError, shown in the room
  { const c = await call('E', { action: 'create' }); await call('F', { action: 'join', code: c.code });
    await refused(call('E', { action: 'start', roomId: c.roomId, seats: 5, extras: ['mason'] }), 'bad-extras');   // 🧱 needs 7
    await refused(call('E', { action: 'start', roomId: c.roomId, seats: 6, extras: ['minion'] }), 'bad-extras');   // 😈 needs 7
    await refused(call('E', { action: 'start', roomId: c.roomId, seats: 7, extras: ['nope'] }), 'invalid-argument');
    await call('E', { action: 'start', roomId: c.roomId, seats: 12, extras: ['mason', 'hunter', 'jester', 'cupid', 'minion'] });
    const g = pub(c.roomId).g, roles = Object.values(full(c.roomId).st.roles);
    assert.deepEqual([g.n, g.extras, pub(c.roomId).extras], [12, ['hunter', 'cupid', 'minion', 'jester', 'mason'], ['hunter', 'cupid', 'minion', 'jester', 'mason']], '12 seats, the extras in deck order');
    assert.deepEqual(Object.keys(g.counts).filter((r) => g.counts[r]).map((r) => r + g.counts[r]), ['wolf3', 'seer1', 'guard1', 'witch1', 'hunter1', 'cupid1', 'minion1', 'jester1', 'mason2']);   // 👤 6 → 🏹 💘 😈 🃏 + 🧱🧱
    assert.equal(roles.length, 12); ['hunter', 'cupid', 'minion', 'jester'].forEach((r) => assert.equal(roles.filter((x) => x === r).length, 1, r + ' dealt once')); assert.equal(roles.filter((x) => x === 'mason').length, 2);
    sound(c.roomId); }
  // 💘 a person cupid pairs on night 1; each lover learns the other, the cupid sees the pair, nobody else
  { const rid = await room2('G', 'H', 7, ['cupid']), G = full(rid);
    G.st = W.newState({ s0: 'cupid', s1: 'villager', s2: 'wolf', s3: 'wolf', s4: 'seer', s5: 'guard', s6: 'witch' }); G.picks = { wolf: {} }; RW.settle(G); put(rid, G);
    assert.deepEqual([hand(rid, 'G').cupid, hand(rid, 'G').done], [true, false], '💘 the cupid is asked on night 1');
    await refused(call('H', { action: 'cupid', roomId: rid, a: 0, b: 1 }), 'not-now');
    await refused(call('G', { action: 'cupid', roomId: rid, a: 1, b: 1 }), 'bad-pick');
    await call('G', { action: 'cupid', roomId: rid, a: 0, b: 1 });
    await refused(call('G', { action: 'cupid', roomId: rid, a: 0, b: 1 }), 'not-now');
    const after = full(rid);
    assert.ok(after.phase !== 'night' || !hand(rid, 'G').cupid, 'the night goes on');
    if (after.st.alive.s0 && after.st.alive.s1) {
      assert.deepEqual([hand(rid, 'G').lover, hand(rid, 'H').lover, hand(rid, 'G').pair], [1, 0, [0, 1]], 'the lovers know each other');
      assert.equal(pub(rid).g.lovers, null, 'the room does not show the pair before the end');
    }
    sound(rid); }
  // 😈 knows the wolves · 🧱 the pair know each other
  { const rid = await room2('I', 'J', 8, ['minion', 'mason']), G = full(rid);
    G.st = W.newState({ s0: 'minion', s1: 'mason', s2: 'wolf', s3: 'wolf', s4: 'mason', s5: 'seer', s6: 'guard', s7: 'witch' }); G.picks = { wolf: {} }; put(rid, G);
    assert.deepEqual(hand(rid, 'I').wolves, [2, 3], '😈 sees the wolves');
    assert.deepEqual(hand(rid, 'J').mates, [4], '🧱 sees the other mason');
    assert.equal(RW.handOf(G, 2).mates.indexOf(0), -1, 'the wolves do not know the minion'); }
  // 🏹 a person hunter voted out shoots (a wolf here); out of time a 🤖 shoots for them (V101.438)
  for (const late of [false, true]) {
    const rid = await room2(late ? 'K' : 'A', late ? 'L' : 'B', 6, ['hunter']), host = late ? 'K' : 'A', other = late ? 'L' : 'B', G = full(rid);
    G.st = W.newState({ s0: 'hunter', s1: 'villager', s2: 'wolf', s3: 'wolf', s4: 'seer', s5: 'guard' });
    G.phase = 'vote'; G.ballot = { s2: 's0', s3: 's0', s4: 's0', s5: 's0' }; G.voted = {}; put(rid, G);
    await call(other, { action: 'vote', roomId: rid, target: 0 }); await call(host, { action: 'vote', roomId: rid, target: 1 });
    const g = pub(rid).g;
    assert.deepEqual([g.phase, g.shooter, hand(rid, host).shoot], ['shot', 0, true], '🏹 the dead hunter gets the shot');
    await refused(call(other, { action: 'shoot', roomId: rid, target: 2 }), 'not-now');
    if (!late) {
      await refused(call(host, { action: 'shoot', roomId: rid, target: 0 }), 'bad-pick');   // the dead are not a target
      await call(host, { action: 'shoot', roomId: rid, target: 2 });
      assert.ok(pub(rid).g.deaths.some((d) => d.s === 2 && d.how === 'shot' && d.role === 'wolf'), 'the shot kills, shown with its role');
      assert.deepEqual([pub(rid).g.lastShot.by, pub(rid).g.lastShot.t], [0, 2]);
    } else {
      T = pub(rid).turnDeadline + 1; await call(other, { action: 'claim', roomId: rid });
      // V101.438: out of time, a 🤖 shoots for the hunter (one missed phase: the seat stays a person)
      assert.equal(pub(rid).g.lastShot.by, 0); assert.ok(pub(rid).g.lastShot.t !== null, 'out of time: a 🤖 shoots for them');
      assert.equal(full(rid).players[0].bot, false, 'one miss: still a person');
    }
    assert.ok(pub(rid).g.phase !== 'shot' && (pub(rid).g.phase === 'end' || pub(rid).g.day === 2), 'then the next night (bots may already have finished it)'); sound(rid);
  }
  // 🃏 voted out: the jester alone wins
  { const rid = await room2('C', 'D', 6, ['jester']), G = full(rid);
    G.st = W.newState({ s0: 'jester', s1: 'villager', s2: 'wolf', s3: 'wolf', s4: 'seer', s5: 'guard' });
    G.phase = 'vote'; G.ballot = { s2: 's0', s3: 's0', s4: 's0', s5: 's0' }; G.voted = {}; put(rid, G);
    await call('D', { action: 'vote', roomId: rid, target: 0 }); await call('C', { action: 'vote', roomId: rid, target: 1 });
    assert.deepEqual([pub(rid).status, pub(rid).g.winner, pub(rid).g.wins], ['done', 'jester', [0]], '🃏 wins alone'); }
  // 240 played rooms with 🎲 extras at 5–12 seats: every one ends, sound for Firestore
  const wonBy = {}, sets = [['hunter'], ['cupid'], ['jester'], ['minion', 'mason'], ['hunter', 'cupid', 'minion', 'jester', 'mason']];
  for (let k = 0; k < 240; k++) {
    const P = ['A', 'B', 'C'].slice(0, 2 + (k % 2)), seats = 5 + (k % 8), ex = sets[k % sets.length].filter((r) => !W.countsError(RW.countsFor(seats, [r]), seats));
    if (W.countsError(RW.countsFor(seats, ex), seats)) continue;
    const c = await call(P[0], { action: 'create' });
    for (const x of P.slice(1)) await call(x, { action: 'join', code: c.code });
    await call(P[0], { action: 'start', roomId: c.roomId, seats, level: 1 + (k % 3), extras: ex });
    const e = await playOut(c.roomId, P, k % 5 === 0 ? { lazy: P[1] } : null);
    assert.equal(e.status, 'done', 'extras room ' + k + ' ends');
    wonBy[e.g.winner] = (wonBy[e.g.winner] || 0) + 1;
  }
  assert.ok(wonBy.wolf && wonBy.village && wonBy.jester, 'wolves, village and the jester all win sometimes ' + JSON.stringify(wonBy));
  // ---- V101.438 idle players → 🤖, ⏱ 12-round limit (owner 2026-12-03: games that never end) -----------------------------
  { // a person wolf who never bites: out of time a 🤖 bites for them; a 2nd miss in a row → the seat is a 🤖 for good, a public line
    const rid = await room2('M', 'N', 6, []), G = full(rid);
    G.st = W.newState({ s0: 'wolf', s1: 'villager', s2: 'villager', s3: 'seer', s4: 'guard', s5: 'villager' }); G.players[2].bot = true; G.picks = { wolf: {} }; put(rid, G);
    T = pub(rid).turnDeadline + 1; await call('N', { action: 'claim', roomId: rid });
    let F = full(rid);
    assert.equal(F.idle.s0, 1, 'one miss counted'); assert.equal(F.players[0].bot, false, 'one miss: still a person');
    assert.ok(pub(rid).g.lastNight && pub(rid).g.lastNight.length === 1 || F.st.lovers || pub(rid).g.deaths.length >= 1 || F.lastNight !== null, 'the 🤖 bit for the idle wolf (somebody died or was saved)');
    // the day and the vote: N speaks/votes, M (the wolf) never does
    for (let i = 0; i < 6 && pub(rid).status === 'playing' && !full(rid).players[0].bot; i++) { T = (pub(rid).turnDeadline || T) + 1; await call('N', { action: 'claim', roomId: rid }); }
    F = full(rid);
    if (pub(rid).status === 'playing' || F.players[0].bot) {
      assert.equal(F.players[0].bot, true, 'a 2nd miss in a row: the seat plays as a 🤖');
      assert.deepEqual(pub(rid).g.idled.map((x) => x.s), [0], 'a public line names the idle seat');
      await refused(call('M', { action: 'vote', roomId: rid, target: 1 }), 'left');
    }
    sound(rid);
  }
  { // the takeover itself: the 🤖 picks a legal bite for the idle wolf; a 2nd night in a row → a 🤖 for good
    const rid = await room2('M', 'N', 6, []), G = full(rid);
    G.st = W.newState({ s0: 'wolf', s1: 'villager', s2: 'villager', s3: 'seer', s4: 'guard', s5: 'villager' }); G.players[2].bot = G.players[3].bot = G.players[4].bot = G.players[5].bot = true; G.phase = 'night'; G.picks = { wolf: {} }; G.idle = {}; G.idled = [];
    assert.deepEqual(RW.waiting(G), ['s0']);
    assert.deepEqual(RW.takeover(G), ['s0']); assert.ok(G.picks.wolf.s0 && !W.pickError(G.st, 's0', 'wolf', G.picks.wolf.s0), 'a legal bite made for them');
    assert.equal(G.players[0].bot, false); G.picks = { wolf: {} }; RW.takeover(G);
    assert.deepEqual([G.players[0].bot, G.idled.map((x) => x.s)], [true, [0]], '2nd night in a row: a 🤖 for good, a public line');
  }
  { // a press resets the count; a missed vote counts toward it (and stays ⏭ skip)
    const rid = await room2('O', 'P', 6, []), G = full(rid);
    G.st = W.newState({ s0: 'villager', s1: 'villager', s2: 'wolf', s3: 'seer', s4: 'guard', s5: 'villager' }); G.players[2].bot = true; G.phase = 'vote'; G.ballot = {}; G.voted = {}; put(rid, G);
    await call('P', { action: 'vote', roomId: rid, target: 'skip' });
    T = pub(rid).turnDeadline + 1; await call('P', { action: 'claim', roomId: rid });
    assert.equal(full(rid).idle.s0, 1, 'a missed vote counts'); assert.equal(full(rid).idle.s1 || 0, 0, 'a vote resets');
    assert.equal(full(rid).votes.filter((v) => v.by === 's0').slice(-1)[0].t, 'skip', 'the missed vote is ⏭ skip');
  }
  { // ⏱ the round limit: after round 12 the game ends, decided by who is left
    const rid = await room2('Q', 'R', 6, []), G = full(rid);
    G.st = W.newState({ s0: 'wolf', s1: 'villager', s2: 'villager', s3: 'seer', s4: 'guard', s5: 'villager' }); G.day = W.MAX_ROUNDS;
    RW.nextDay(G);
    assert.deepEqual([G.phase, G.winner, G.capped], ['end', 'village', true], '1 wolf vs 5: the village');
    const H = full(rid); H.st = W.newState({ s0: 'wolf', s1: 'wolf', s2: 'villager', s3: 'seer', s4: 'guard', s5: 'villager' }); H.st.alive.s5 = false; H.day = W.MAX_ROUNDS; RW.nextDay(H);
    assert.deepEqual([H.winner, H.capped], ['wolf', true], '2 wolves vs 3: at least half → the wolves');
    assert.equal(W.capWinner(W.newState({ a: 'wolf', b: 'villager', c: 'villager', d: 'villager' })), 'village');
    assert.equal(RW.split(G).pub.capped, true, 'the room shows the limit');
  }
  // 300 rooms where every person goes idle from the start: all end — by the 🤖 that took over, or by the limit
  const idleEnd = { bots: 0, cap: 0 };
  for (let k = 0; k < 300; k++) {
    const P = ['S', 'U', 'V'].slice(0, 2 + (k % 2)), seats = 5 + (k % 8);
    const c = await call(P[0], { action: 'create' });
    for (const x of P.slice(1)) await call(x, { action: 'join', code: c.code });
    await call(P[0], { action: 'start', roomId: c.roomId, seats, level: 1 + (k % 3), extras: k % 4 ? [] : ['hunter'].filter((r) => !W.countsError(RW.countsFor(seats, [r]), seats)) });
    for (let i = 0; i < 80 && pub(c.roomId).status === 'playing'; i++) { T = (pub(c.roomId).turnDeadline || T) + 1; await call(P[0], { action: 'claim', roomId: c.roomId }); }
    assert.equal(pub(c.roomId).status, 'done', 'all-idle room ' + k + ' ends');
    idleEnd[pub(c.roomId).g.capped ? 'cap' : 'bots']++;
  }
  // normal bot play: how often the limit is reached
  let capped = 0; const NB = 500;
  for (let k = 0; k < NB; k++) {
    const seats = 5 + (k % 8), players = Array.from({ length: seats }, (x, i) => ({ name: 'b' + i, bot: true }));
    const G = RW.create(players, 1 + (k % 3), 1000 + k, k % 3 ? [] : ['hunter', 'cupid'].filter((r) => !W.countsError(RW.countsFor(seats, [r]), seats)));
    RW.settle(G); for (let i = 0; i < 400 && G.phase !== 'end'; i++) { RW.step(G); RW.settle(G); }
    assert.equal(G.phase, 'end', 'bot game ' + k + ' ends'); if (G.capped) capped++;
  }
  console.log('V101.438 idle: 300 all-idle rooms → ' + JSON.stringify(idleEnd) + ' · ' + NB + ' bot games → round limit ' + capped);
  await require('./room-kick-lib.cjs').kickChecks({ R, db, HttpsError, game: 'wolf', now: T, rand, start: (c, id, x) => c(x, { action: 'start', roomId: id }) });   // 👥 guests + the host's ✕
  console.log('room-wolf-check: OK — create (code, live, apart from 🃏, one open per host) · join · host-only start, 2+ people, 5–12 seats with 🤖 at 1–3, 🎲 extras (ticks checked, 💘 pair, 🏹 shot + timeout (a 🤖 shoots for them, V101.438), idle → 🤖 after 2 misses, ⏱ 12-round limit, 😈 🧱 hands, 🃏 win, 240 rooms); roles secret, wolves know wolves; night picks checked, 🔮 answer in the seer\'s hand only; witch; day tags + bots talk, host → vote, votes secret until counted; the clock moves the game on; 🏳 → 🤖; cancel; 300 rooms end (🐺 ' + wolves + '/300) · 👥 guests join (link, no users doc), no link refused; host-only ✕ in the waiting room, never the host, kicked cannot rejoin');
})().catch((e) => { console.error(e); process.exit(1); });
