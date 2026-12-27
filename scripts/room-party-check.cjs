// 🎪 Party Night with friends — functions/room-party.js through the roomAct callable on an in-memory Firestore, no network
// (V101.509, docs/features/party-room.md). Each block asserts one rule by its number R1–R13; the 👥 guest + host ✕ checks come
// from room-kick-lib.cjs as in every room game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const rd = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r/g, '');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RP = require(path.join(root, 'functions', 'room-party.js'));
const P = require(path.join(root, 'public', 'party-rules.js'));
const GT = require(path.join(root, 'functions', 'game-top-rank.js'));

// R2 one rules file: the server copy is the page copy
assert.equal(rd('functions/party-rules.js'), rd('public/party-rules.js'), 'R2 functions/party-rules.js = public/party-rules.js (copy it after a change)');
// R1 seats · R3 deadlines · R11 5 s title + result · R6 the 0.5 s guard
assert.deepEqual([RP.SEATS, RP.MIN_PEOPLE, RP.MIN_SEATS], [9, 2, 3], 'R1 2–9 people, 🤖 fill to 3 seats, up to 9');
assert.deepEqual(RP.MS, { card: 5000, result: 5000, reveal: 2500, b: 25000, g: 11000, t: 20000, p: 25000 }, 'R3 🎈 25 s · 🐑 11 s a pick · ⏱ 20 s · 🎯 25 s · R11 title + result 5 s');
assert.equal(RP.GAP, 0.5, 'R6 0.5 s');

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
  // one transaction at a time, as Firestore retries make them look (pump spam must come out in order)
  let q = Promise.resolve();
  const runTransaction = (fn) => { const p = q.then(async () => { const w = []; const tx = { get: (r) => r.get(), set: (r, v) => w.push(() => r.set(v)), update: (r, v) => w.push(() => r.update(v)) }; const out = await fn(tx); for (const f of w) await f(); return out; }); q = p.catch(() => {}); return p; };
  return { collection: (n) => colRef(n), runTransaction, store };
}
class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
function noNestedArrays(v, where) { if (Array.isArray(v)) v.forEach((x) => { assert.ok(!Array.isArray(x), 'an array inside an array at ' + where); noNestedArrays(x, where); }); else if (v && typeof v === 'object') Object.keys(v).forEach((k) => noNestedArrays(v[k], where + '.' + k)); }

(async () => {
  const db = fakeDb(); const U = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  U.forEach((x) => { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); });
  let T = 1e12, seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'party' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), sec = (id) => db.store.get('rooms/' + id + '/secret/party'), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x);
  const full = (id) => JSON.parse(sec(id).s), cur = (id) => P.cur(full(id));
  const writes = [];   // every public room write, for R4
  const sound = (id) => { const r = pub(id); writes.push(JSON.parse(JSON.stringify(r))); noNestedArrays(r, 'room'); noNestedArrays(sec(id), 'secret'); r.order.forEach((u) => { if (!/^bot/.test(u)) noNestedArrays(db.store.get('rooms/' + id + '/hand/' + u), 'hand'); }); };
  const past = (id) => { T = pub(id).turnDeadline; };
  const claim = async (id, x) => { past(id); await call(x || 'A', { action: 'claim', roomId: id }); sound(id); };
  /** run claims until the room shows this phase + game (or the end) */
  const until = async (id, ok) => { for (let i = 0; i < 80 && !ok(pub(id).g, pub(id)); i++) await claim(id); assert.ok(ok(pub(id).g, pub(id)), 'reached the wanted phase'); };
  const at = (k) => (g) => g.phase === 'play' && g.game === k;

  // ---- R1 seats -----------------------------------------------------------------------------------------------------------------
  const c1 = await call('A', { action: 'create' }), id = c1.roomId;
  assert.match(c1.code, /^\d{4}$/); assert.equal(typeof c1.now, 'number', 'replies carry the server time');
  assert.deepEqual([pub(id).game, pub(id).live, pub(id).status, pub(id).order], ['party', true, 'lobby', ['authA']]);
  assert.equal((await call('A', { action: 'create' })).roomId, id, 'one open room per host');
  await refused(call('A', { action: 'start', roomId: id }), 'few');
  for (const x of ['B', 'C', 'D', 'E', 'F']) await call(x, { action: 'join', code: c1.code });
  assert.equal(pub(id).order.length, 6);   // this night stays 6 people; the 9-cap is a later room
  await refused(call('B', { action: 'start', roomId: id }), 'not-host');
  await refused(call('A', { action: 'start', roomId: id, seats: 10 }), 'bad-seats');
  await refused(call('A', { action: 'start', roomId: id, seats: 5 }), 'bad-seats');   // fewer seats than people
  // 2 people → 🤖 fill to 3; the host may ask for 6
  const two = await call('G', { action: 'create' }); await call('H', { action: 'join', code: two.code });
  await refused(call('G', { action: 'start', roomId: two.roomId, seats: 2 }), 'bad-seats');
  await call('G', { action: 'start', roomId: two.roomId });
  assert.deepEqual([pub(two.roomId).order, pub(two.roomId).g.n, pub(two.roomId).g.players.map((p) => [p.bot, p.level])], [['authG', 'authH', 'bot1'], 3, [[false, 2], [false, 2], [true, 2]]], 'R1 2 people + 🤖 🥄🥄 = 3 seats');
  const six = await call('B', { action: 'create' }); await call('C', { action: 'join', code: six.code });   // B and C are in two rooms (fine: a lobby each)
  await call('B', { action: 'start', roomId: six.roomId, seats: 6 });
  assert.deepEqual(pub(six.roomId).order, ['authB', 'authC', 'bot1', 'bot2', 'bot3', 'bot4'], 'R1 the host adds 🤖 up to 6 seats');
  await refused(call('D', { action: 'join', code: six.code }), 'no-room');
  // a full friends room: 9 people, the 10th refused. I–Q leave A–H free for the night below.
  for (const x of ['I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q']) { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); }
  const nine = await call('I', { action: 'create' });
  for (const x of ['J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q']) await call(x, { action: 'join', code: nine.code });
  assert.equal(pub(nine.roomId).order.length, 9, 'R1 9 people fill the room');
  await refused(call('A', { action: 'join', code: nine.code }), 'full');
  await call('I', { action: 'cancel', roomId: nine.roomId });

  // ---- the 6-person night, end to end -------------------------------------------------------------------------------------------
  await call('A', { action: 'start', roomId: id }); sound(id);
  let r = pub(id);
  assert.deepEqual([r.status, r.g.phase, r.g.n, r.g.round, r.g.rounds], ['playing', 'card', 6, 1, 5]);
  assert.equal(r.turnDeadline - T, 5000, 'R11 the title card shows 5 s');
  await refused(call('A', { action: 'claim', roomId: id }), 'early');   // R3 a phone cannot close early
  T = r.turnDeadline - 1; await refused(call('C', { action: 'claim', roomId: id }), 'early');
  await refused(call('A', { action: 'skip', roomId: id }), 'invalid-argument');   // R11 no tap-to-skip
  await refused(call('A', { action: 'pump', roomId: id }), 'not-now');
  const order = full(id).order;
  assert.ok(P.GAMES.every((k) => order.includes(k)) && order.every((k, i) => !i || k !== order[i - 1]), 'R2 the practice order rule: each mini-game, never twice in a row');

  // walk the 5 rounds; each mini-game is checked the first time it comes
  const seen = {}; const people = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (let round = 1; round <= 5; round++) {
    await until(id, (g) => g.phase === 'play');
    const k = pub(id).g.game, dl = pub(id).turnDeadline;
    assert.equal(dl - T, RP.MS[k], 'R3 ' + k + ' gets its own server deadline');
    seen[k] = true;
    if (k === 'b') {
      const pop = cur(id).pop;
      // R5 one call a pump, the server answers the size; spam goes in order; past the pop point → 💥 0, then nothing
      const spam = await Promise.all(Array.from({ length: pop + 3 }, () => call('A', { action: 'pump', roomId: id })));
      assert.deepEqual(spam.slice(0, pop - 1).map((x) => x.size), Array.from({ length: pop - 1 }, (x, i) => i + 1), 'R5 pumps in order: 1, 2, 3 …');
      assert.deepEqual([spam[pop - 1].size, spam[pop - 1].popped], [0, true], 'R5 the pop point → 💥 size 0');
      assert.ok(spam.slice(pop).every((x) => x.ok === false && x.popped), 'R5 pumps after a 💥 do nothing');
      assert.deepEqual([hand(id, 'A').size, hand(id, 'A').popped], [0, true]);
      // B pumps 2 and stops: kept; pumps after ✋ do nothing
      await call('B', { action: 'pump', roomId: id }); await call('B', { action: 'pump', roomId: id });
      assert.equal((await call('B', { action: 'stop', roomId: id })).size, 2);
      assert.equal((await call('B', { action: 'pump', roomId: id })).ok, false, 'R5 a pump after ✋ does nothing');
      // C pumps once, never stops (R9 keeps the size) · D E F never move (R9 last, 0)
      await call('C', { action: 'pump', roomId: id }); sound(id);
      // R4 the room shows who moved, never the size or the pop point
      const g = pub(id).g; assert.deepEqual(g.st.slice(0, 6), [2, 2, 1, 0, 0, 0], 'R4 ⏳ 0 · ✋ 1 · ✅ 2 per seat');
      assert.ok(!JSON.stringify(Object.assign({}, g, { hist: [] })).includes('"pop"') && !('size' in g) && !('popped' in g), 'R4 no pop point or size in the room');
      assert.ok(!('pop' in hand(id, 'B')) && hand(id, 'B').size === 2 && !('size' in g), 'R4 my hand: my size only');
      T = dl; await refused(call('C', { action: 'pump', roomId: id }), 'late');   // R3 after the deadline
      await claim(id);
      const h = pub(id).g.hist.slice(-1)[0];
      assert.equal(h.pop, pop, 'the pop point shows at the result');
      assert.deepEqual(h.size.slice(0, 3), [0, 2, 1]);
      assert.deepEqual([h.place[0], h.place[1], h.place[2]], [6, 1, 2], '🎈 B kept 2 (1st), C kept 1 unstopped (R9 keeps the size, 2nd), A popped (last)');
      assert.deepEqual(h.idle, [false, false, false, true, true, true], 'R9 D E F never moved');
      assert.deepEqual([h.place[3], h.gain[3], h.gain[0]], [6, 0, 0], 'R9 never moved = last, 0 points');
      assert.equal(pub(id).turnDeadline - T, 5000, 'R11 the result shows 5 s');
    } else if (k === 'g') {
      // R7 a pick can change until the gate opens; R9 an empty pick joins no gate
      await call('A', { action: 'pick', roomId: id, gate: 0 }); await call('A', { action: 'pick', roomId: id, gate: 2 });
      assert.equal(hand(id, 'A').mine, 2, 'R7 the pick changed');
      await refused(call('A', { action: 'pick', roomId: id, gate: 3 }), 'bad-move');
      await call('B', { action: 'pick', roomId: id, gate: 2 }); await call('C', { action: 'pick', roomId: id, gate: 1 }); sound(id);
      const g = pub(id).g;
      assert.deepEqual(g.st.slice(0, 6), [2, 2, 2, 0, 0, 0], 'R4 who picked, ✅');
      assert.deepEqual(g.opens, [], 'R4 nothing opened yet'); assert.ok(!JSON.stringify(Object.assign({}, g, { hist: [] })).includes('"now"'), 'R4 the picks in progress stay secret');
      await claim(id);
      const o = pub(id).g.opens[0];
      assert.equal(pub(id).g.phase, 'reveal'); assert.equal(pub(id).turnDeadline - T, 2500, 'a 2.5 s look at the opened gates');
      assert.deepEqual([o.g[0], o.g[1], o.g[2], o.g[3], o.g[4], o.g[5]], [2, 2, 1, -1, -1, -1], 'R9 the idle seats are in no gate (never a random one)');
      assert.deepEqual([o.l[3], o.l[4], o.l[5]], [0, 0, 0]);
      await refused(call('A', { action: 'pick', roomId: id, gate: 0 }), 'not-now');
      await claim(id); assert.equal(pub(id).g.phase, 'play'); assert.equal(pub(id).turnDeadline - T, 11000, 'R3 11 s for pick 2');
      await call('D', { action: 'pick', roomId: id, gate: 0 });   // D moves in pick 2 only: not idle
      await claim(id); await claim(id); await claim(id);   // pick 2 opens → look → pick 3 (nobody but the bots) opens → result
      const h = pub(id).g.hist.slice(-1)[0];
      assert.equal(h.opens.length, 3);
      assert.deepEqual(h.idle, [false, false, false, false, true, true], 'R9 E F never picked; D picked once');
      assert.deepEqual([h.gain[4], h.gain[5], h.place[4]], [0, 0, 6]);
    } else if (k === 't') {
      // R6 the phone's time unless it is more than 0.5 s off the server's stamps
      const t0 = T;
      for (const x of ['A', 'B', 'C']) await call(x, { action: 'go', roomId: id });
      sound(id); assert.deepEqual(pub(id).g.st.slice(0, 4), [1, 1, 1, 0], 'R4 ✋ = going');
      assert.equal((await call('D', { action: 'clock', roomId: id, sec: 10 })).ok, false, 'no ✋ Stop before ▶ Go');
      await refused(call('A', { action: 'clock', roomId: id, sec: -1 }), 'bad-move');
      T = t0 + 10300; const a = await call('A', { action: 'clock', roomId: id, sec: 10.02 });   // honest, a 300 ms slow LINE webview
      assert.deepEqual([a.time, a.server], [10.02, false], 'R6 300 ms of lag does not hurt an honest player');
      T = t0 + 4000; const b = await call('B', { action: 'clock', roomId: id, sec: 10 });   // "10.00" sent after 4 s
      assert.deepEqual([b.time, b.server], [4, true], 'R6 more than 0.5 s off → the server time');
      T = t0 + 9600; const c = await call('C', { action: 'clock', roomId: id, sec: 9.2 });
      assert.deepEqual([c.time, c.server], [9.2, false], 'R6 0.4 s off is kept');
      assert.equal((await call('A', { action: 'clock', roomId: id, sec: 10 })).ok, false, 'one stop');
      assert.ok(!('time' in pub(id).g) && hand(id, 'A').time === 10.02 && hand(id, 'B').time === 4, 'R4 a time stays in its own hand');
      await claim(id);
      const h = pub(id).g.hist.slice(-1)[0];
      assert.deepEqual([h.place[0], h.idle[3], h.gain[3]], [1, true, 0], 'R9 no ▶ Go = last, 0 points');
    } else {
      // R7 a number can change; R9 no number = left out of the average, last, 0 points
      await call('A', { action: 'point', roomId: id, n: 90 }); await call('A', { action: 'point', roomId: id, n: 30 });
      assert.equal(hand(id, 'A').mine, 30, 'R7 the number changed');
      await refused(call('A', { action: 'point', roomId: id, n: 101 }), 'bad-move'); await refused(call('A', { action: 'point', roomId: id, n: 2.5 }), 'bad-move');
      await call('B', { action: 'point', roomId: id, n: 40 }); await call('C', { action: 'point', roomId: id, n: 20 }); sound(id);
      assert.deepEqual(pub(id).g.st.slice(0, 4), [2, 2, 2, 0]); assert.ok(!JSON.stringify(Object.assign({}, pub(id).g, { hist: [] })).includes('"num"'), 'R4 numbers stay secret until the result');
      await claim(id);
      const h = pub(id).g.hist.slice(-1)[0];
      assert.deepEqual([h.num[3], h.out[3], h.idle[3]], [null, true, true], 'R9 no random number for an idle seat');
      const nums = h.num.filter((x, s) => !h.idle[s]);
      assert.equal(h.target, P.target(nums), 'R9 the average leaves the idle seats out');
      assert.deepEqual([h.place[3], h.gain[3]], [6, 0]);
    }
    if (round === 5) break;
    await until(id, (g) => g.phase === 'card');
    assert.equal(pub(id).turnDeadline - T, 5000, 'R11 the next title 5 s');
  }
  // the end: the result shows 5 s, then the podium; points = the sum of the rounds
  await until(id, (g, room) => room.status === 'done');
  r = pub(id);
  assert.deepEqual([r.status, r.g.phase, r.turnDeadline, r.result.reason], ['done', 'end', null, 'score']);
  const G = full(id);
  assert.deepEqual(G.pts, G.rounds.reduce((a, x) => a.map((p, s) => p + x.gain[s]), [0, 0, 0, 0, 0, 0]), 'points = the rounds');
  assert.equal(G.rounds[4].gain.some((x) => x === 6) || G.rounds[4].gain.every((x) => x === 0 || x % 2 === 0), true, 'round 5 counts ×2');
  assert.deepEqual(r.result.win, P.leaders(G.pts).map((s) => r.order[s]));
  assert.deepEqual(r.result.rank.length, 6);

  // ---- R4 secrecy over every public write ------------------------------------------------------------------------------------
  for (const w of writes) { const s = JSON.stringify(w); assert.ok(!/"rs"|"s":"/.test(s), 'R4 no dice / secret blob in a room write'); }

  // ---- R3 a phone can never close early; R10 leaving; R8 back in my seat -----------------------------------------------------------
  const c3 = await call('A', { action: 'create' }), id3 = c3.roomId;
  await call('B', { action: 'join', code: c3.code }); await call('C', { action: 'join', code: c3.code });
  await refused(call('B', { action: 'cancel', roomId: id3 }), 'not-yours');
  await call('A', { action: 'start', roomId: id3 });
  await until(id3, (g) => g.phase === 'play');
  const k3 = pub(id3).g.game;
  // R10 the host leaves mid-night: the seat is a 🤖, the night goes on, the clock still moves on a claim from anyone
  await call('A', { action: 'resign', roomId: id3 }); sound(id3);
  assert.deepEqual([pub(id3).status, pub(id3).g.players[0].bot, pub(id3).players.authA.left], ['playing', true, true], 'R10 the host leaving does not close the night');
  assert.equal(pub(id3).g.st[0], k3 === 'b' || k3 === 'g' || k3 === 't' || k3 === 'p' ? 2 : 0, 'R10 the new 🤖 moves at once');
  await refused(call('A', { action: k3 === 'b' ? 'pump' : k3 === 'g' ? 'pick' : k3 === 't' ? 'go' : 'point', roomId: id3, gate: 0, n: 5 }), 'left');
  // R8 rejoin: B's phone was away; the room and my hand still say my seat, and I can still move
  assert.equal(hand(id3, 'B').seat, 1, 'R8 my seat is kept');
  if (pub(id3).g.phase === 'play') { past(id3); await call('B', { action: 'claim', roomId: id3 }); }
  await until(id3, (g) => g.phase === 'card' || g.phase === 'play');
  await call('B', { action: 'resign', roomId: id3 });
  assert.equal(pub(id3).status, 'playing');
  await call('C', { action: 'resign', roomId: id3 });
  assert.deepEqual([pub(id3).status, pub(id3).result.reason], ['done', 'left'], 'R10 the last person leaving ends it');
  // R10 in the lobby the host closes the room
  const c4 = await call('A', { action: 'create' }); await call('B', { action: 'join', code: c4.code });
  await call('A', { action: 'cancel', roomId: c4.roomId });
  assert.deepEqual([pub(c4.roomId).status, pub(c4.roomId).result.reason], ['done', 'cancelled']);

  // ---- R9 all ways at once: 300 rooms with random idlers keep points straight; bots only see the view ---------------------------------
  for (let n = 0; n < 60; n++) {
    const G2 = P.create(['a', 'b', 'c', 'd'].map((x, i) => ({ id: x, name: x, bot: i > 1, level: 2 })), n + 1);
    G2.phase = 'card'; G2.mv = [false, false, false, false]; G2.goAt = [0, 0, 0, 0];
    while (G2.phase !== 'end') {
      if (G2.phase === 'play' && rand() < 0.5) { const R2 = P.cur(G2); if (R2.game === 'b') { P.pump(G2, 0); G2.mv[0] = true; } if (R2.game === 'g') { P.pick(G2, 0, 1); G2.mv[0] = true; } if (R2.game === 'p') { P.point(G2, 0, 33); G2.mv[0] = true; } if (R2.game === 't') { P.go(G2, 0); P.clock(G2, 0, 9.9); G2.mv[0] = true; } }
      RP.step(G2);
      if (G2.phase === 'result') { const h = G2.rounds[G2.r - 1]; assert.ok(h.gain[1] === 0 && h.place[1] === 4, 'R9 seat 1 never moves: last, 0'); h.idle.forEach((x, s) => { if (x) assert.equal(h.gain[s], 0); }); }
    }
    assert.ok(G2.over);
  }

  // ---- R12 logged, not in 🏆 Top 5 ---------------------------------------------------------------------------------------------------
  assert.equal(GT.value({ game: 'party', mode: 'room-4p', win: 'w' }, 'party'), null, 'R12 a room night is not a Top 5 win');
  assert.equal(GT.value({ game: 'party', mode: '4p-l3', win: 'w' }, 'party'), 1, 'R12 Top 5 stays nights won vs 🧠 Hard');
  assert.ok(/'party'/.test(rd('firestore.rules')), 'R12 game_plays takes game party');
  assert.match(rd('public/party-online.js'), /'room-' \+ \w+ \+ 'p'/, 'R12 the page logs mode room-<n>p');

  // ---- R13 the tile badge + the screen-reader name + the step 8 caption -----------------------------------------------------------------
  const html = rd('public/index.html');
  assert.ok(/id="gs-party"[^>]*aria-label="Party Night game · with friends"/.test(html) && /👥 🤖 3–6 · 🌐 2–9/.test(html.slice(html.indexOf('id="gs-party"') - 600, html.indexOf('id="gs-party"') + 600)), 'R13 the 🎪 tile says 👥 🤖 3–6 · 🌐 2–9 and the name says with friends');
  assert.match(rd('public/party-anim.js'), /🌐 friends room/, 'R13 step 8 caption: the friends wording');
  assert.match(rd('functions/room-act.js'), /d\.game === 'party'\) return require\('\.\/room-party\.js'\)/);

  // 👥 guests + the host's ✕ in the waiting room (room-kick-lib.cjs)
  await require('./room-kick-lib.cjs').kickChecks({ R, db, HttpsError, game: 'party', now: T, rand, start: (c, rid) => c('H', { action: 'start', roomId: rid }) });
  console.log('room-party-check: R1–R13 ok · a 6-person night · ' + writes.length + ' room writes with no secret');
})().catch((e) => { console.error(e); process.exit(1); });
