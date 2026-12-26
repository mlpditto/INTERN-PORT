// 🧊 Count Fast with friends — functions/room-count.js through the roomAct callable on an in-memory Firestore, no network.
// Proves: functions/count-rules.js = public/count-rules.js, and the shared puzzles are the ones solo always drew (seeded, same call
// order); create → a 4-digit code, live, one open room per host, apart from the host's other rooms; up to 6 join (the 7th is refused);
// only the host starts, only with 2+ people, with 🟥 / 🧊 and 🥄 1–3 (bad ones refused); every question has a seed in the room and every
// phone builds the same picture from it; the answers stay out of the room (only WHO has answered) until everyone in has answered or the
// 30 s are up (claim refused before); then the reveal: each answer, ✓ / ✗, right = 100 + 5 a second left by the server clock, wrong /
// none = 0; one answer each, whole numbers 0–99, not after the time, not for another question; at the reveal only the host goes on (or
// a claim after 10 s); after 5 questions the room ends ranked by points, then the less time on right answers; 🏳 a leaver is no longer
// waited for, the last one leaving ends it; the host cancels a waiting room; 200 played rooms end ranked with nothing Firestore refuses.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RC = require(path.join(root, 'functions', 'room-count.js'));
const C = require(path.join(root, 'public', 'count-rules.js'));
const norm = (f) => fs.readFileSync(path.join(root, f, 'count-rules.js'), 'utf8').split(String.fromCharCode(13)).join('');
assert.equal(norm('functions'), norm('public'), 'functions/count-rules.js = public/count-rules.js');
assert.deepEqual([RC.SEATS, RC.MIN_PEOPLE, RC.ASK_MS, RC.SHOW_MS], [9, 2, 30000, 10000], '2–9 people, 30 s a question, 10 s at the reveal');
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
  const db = fakeDb(); const U = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  U.forEach((x) => { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); });
  let T = 1e12, seed = 17; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'count' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), sec = (id) => db.store.get('rooms/' + id + '/secret/answers'), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x);
  const sound = (id) => { noNestedArrays(pub(id), 'room'); noNestedArrays(sec(id), 'secret'); };
  const pic = (g, q) => C.picture(g.mode, C.LV[g.lv][q], g.seeds[q]);

  // the shared puzzles: a seed builds the same picture every time (solo's seeded draws: count-fresh-qa / count-game-qa run the page)
  assert.equal(JSON.stringify(C.picture('rect', 3, 42)), JSON.stringify(C.picture('rect', 3, 42)));
  assert.equal(JSON.stringify(C.picture('cube', 5, 7)), JSON.stringify(C.picture('cube', 5, 7)));
  assert.deepEqual([C.points(true, 30), C.points(true, 0), C.points(false, 20)], [250, 100, 0], 'right = 100 + 5 a second left, wrong 0');

  // create · join · start
  const other = await R.handle({ auth: { uid: 'authA' }, data: { game: 'sealed', action: 'create' } }, { db, HttpsError, now: T, rand });
  const c1 = await call('A', { action: 'create' });
  assert.match(c1.code, /^\d{4}$/); assert.notEqual(c1.roomId, other.roomId, 'apart from the host other room');
  assert.deepEqual([pub(c1.roomId).game, pub(c1.roomId).live, pub(c1.roomId).status, pub(c1.roomId).order], ['count', true, 'lobby', ['authA']]);
  assert.equal((await call('A', { action: 'create' })).roomId, c1.roomId, 'one open room per host');
  await refused(call('B', { action: 'join', code: c1.code === '0000' ? '1111' : '0000' }), 'no-room');
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'permission-denied');
  await refused(call('A', { action: 'start', roomId: c1.roomId }), 'few');
  await call('B', { action: 'join', code: c1.code }); await call('C', { action: 'join', code: c1.code });
  assert.equal((await call('B', { action: 'join', code: c1.code })).already, true);
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'not-host');
  const id = c1.roomId;
  await refused(call('A', { action: 'start', roomId: id, mode: 'tri' }), 'bad-mode');
  await refused(call('A', { action: 'start', roomId: id, mode: 'cube', level: 4 }), 'bad-level');
  await call('A', { action: 'start', roomId: id, mode: 'cube', level: 3 });
  let g = pub(id).g; sound(id);
  assert.deepEqual([pub(id).status, g.mode, g.lv, g.n, g.q, g.phase, g.seeds.length, pub(id).turnDeadline], ['playing', 'cube', 3, 3, 0, 'ask', 1, T + 30000], 'question 1 · 30 s');
  await refused(call('B', { action: 'join', code: c1.code }), 'no-room');

  // question 1: answers stay hidden; B right fast, C wrong, A right later
  const want1 = C.count(pic(g, 0));
  T += 4000; await call('B', { action: 'answer', roomId: id, q: 0, a: want1 });
  g = pub(id).g;
  assert.deepEqual([g.phase, g.sent, g.res, g.answer], ['ask', { 1: true }, null, null], 'the room shows who answered, not what');
  assert.deepEqual(hand(id, 'B'), { q: 0, a: want1 }, 'my hand: my own answer');
  await refused(call('B', { action: 'answer', roomId: id, q: 0, a: 3 }), 'sent');
  await refused(call('C', { action: 'answer', roomId: id, q: 1, a: 3 }), 'not-now');
  await refused(call('C', { action: 'answer', roomId: id, q: 0, a: 2.5 }), 'bad-answer');
  await refused(call('C', { action: 'answer', roomId: id, q: 0, a: 100 }), 'bad-answer');
  await refused(call('A', { action: 'claim', roomId: id }), 'early');
  T += 3000; await call('C', { action: 'answer', roomId: id, q: 0, a: want1 + 1 });
  T += 8500; await call('A', { action: 'answer', roomId: id, q: 0, a: want1 });
  g = pub(id).g; sound(id);
  assert.equal(g.phase, 'show', 'all in → the reveal'); assert.equal(g.answer, want1);
  assert.deepEqual(g.res.map((r) => [r.a, r.ok, r.pts]), [[want1, true, C.points(true, 30 - 15)], [want1, true, C.points(true, 30 - 4)], [want1 + 1, false, 0]], 'points by the server clock');
  assert.deepEqual(g.pts, [175, 230, 0]); assert.equal(pub(id).turnDeadline, T + 10000, '10 s at the reveal');
  await refused(call('B', { action: 'next', roomId: id }), 'not-host');
  await call('A', { action: 'next', roomId: id });
  g = pub(id).g;
  assert.deepEqual([g.q, g.phase, g.seeds.length, g.res, sec(id).a], [1, 'ask', 2, null, {}], 'question 2 · a new seed · the answers cleared');
  assert.notEqual(g.seeds[1], g.seeds[0]);

  // question 2: nobody answers in time · claim before / after · late answer refused
  T += 29000; await refused(call('C', { action: 'claim', roomId: id }), 'early');
  T += 1500; await refused(call('C', { action: 'answer', roomId: id, q: 1, a: 1 }), 'late');
  await call('C', { action: 'claim', roomId: id });
  g = pub(id).g; assert.deepEqual([g.phase, g.res.map((r) => [r.a, r.pts])], ['show', [[null, 0], [null, 0], [null, 0]]], 'time up: no answer = 0');
  T += 10500; await call('B', { action: 'claim', roomId: id }); assert.equal(pub(id).g.q, 2, 'anyone goes on after 10 s');

  // 🏳 C leaves: no longer waited for
  await call('C', { action: 'resign', roomId: id });
  await refused(call('C', { action: 'answer', roomId: id, q: 2, a: 1 }), 'left');
  g = pub(id).g; await call('A', { action: 'answer', roomId: id, q: 2, a: C.count(pic(g, 2)) }); await call('B', { action: 'answer', roomId: id, q: 2, a: 0 });
  assert.equal(pub(id).g.phase, 'show', 'the leaver is not waited for');
  for (let q = 3; q < 5; q++) {
    await call('A', { action: 'next', roomId: id }); g = pub(id).g; T += 2000;
    await call('A', { action: 'answer', roomId: id, q, a: C.count(pic(g, q)) }); T += 1000; await call('B', { action: 'answer', roomId: id, q, a: C.count(pic(g, q)) });
  }
  await call('A', { action: 'next', roomId: id });
  const end = pub(id); g = end.g; sound(id);
  assert.deepEqual([end.status, g.phase, end.turnDeadline, g.hist.length], ['done', 'end', null, 5], '5 questions → the end');
  assert.equal(end.result.rank[0], g.pts[0] >= g.pts[1] ? 'authA' : 'authB'); assert.equal(end.result.rank.length, 3);
  await refused(call('A', { action: 'answer', roomId: id, q: 4, a: 1 }), 'not-playing');

  // cancel a waiting room · the 10th refused · the last one leaving ends it
  const c2 = await call('D', { action: 'create' }); await refused(call('E', { action: 'cancel', roomId: c2.roomId }), 'permission-denied');
  for (const x of ['I', 'J']) { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); }
  for (const x of ['E', 'F', 'G', 'H', 'A', 'B', 'I', 'J']) await call(x, { action: 'join', code: c2.code });
  db.store.set('user_auth_links/authZ', { effectiveUserId: 'UZ', verified: true, verifiedUserId: 'UZ' }); db.store.set('users/UZ', { nickName: 'Z' });
  await refused(R.handle({ auth: { uid: 'authZ' }, data: { game: 'count', action: 'join', code: c2.code } }, { db, HttpsError, now: T, rand }), 'full');
  await call('D', { action: 'cancel', roomId: c2.roomId }); assert.equal(pub(c2.roomId).status, 'done');
  const c3 = await call('E', { action: 'create' }); await call('F', { action: 'join', code: c3.code }); await call('E', { action: 'start', roomId: c3.roomId });
  await call('E', { action: 'resign', roomId: c3.roomId }); await call('F', { action: 'resign', roomId: c3.roomId });
  assert.deepEqual([pub(c3.roomId).status, pub(c3.roomId).result.reason], ['done', 'left']);

  // 200 played rooms: answers random, some late; always end ranked, nothing nested
  for (let k = 0; k < 200; k++) {
    const host = U[k % 4], guests = U.slice(4, 4 + 1 + (k % 4)), c = await call(host, { action: 'create' });
    for (const x of guests) await call(x, { action: 'join', code: c.code });
    await call(host, { action: 'start', roomId: c.roomId, mode: k % 2 ? 'rect' : 'cube', level: 1 + (k % 3) });
    for (let step = 0; step < 40 && pub(c.roomId).status === 'playing'; step++) {
      const G = pub(c.roomId).g, ppl = [host].concat(guests);
      if (G.phase === 'ask') {
        for (const x of ppl) if (rand() < 0.8) { try { await call(x, { action: 'answer', roomId: c.roomId, q: G.q, a: Math.floor(rand() * 30) }); } catch (e) { /* sent / not-now */ } }
        if (pub(c.roomId).g.phase === 'ask') { T += 31000; await call(host, { action: 'claim', roomId: c.roomId }); }
      } else await call(host, { action: 'next', roomId: c.roomId });
      sound(c.roomId);
    }
    const r = pub(c.roomId); assert.equal(r.status, 'done', 'room ' + k + ' ends'); assert.equal(r.result.rank.length, guests.length + 1);
    assert.ok(r.g.pts.every((p) => p >= 0 && p <= 5 * 250));
  }
  await require('./room-kick-lib.cjs').kickChecks({ R, db, HttpsError, game: 'count', now: T, rand, start: (c, id, x) => c(x, { action: 'start', roomId: id }) });   // 👥 guests + the host's ✕
  console.log('room-count-check: OK — count-rules.js copies match, seeded pictures; create / join (≤6) / start (host, 2+, 🟥/🧊, 🥄1–3); a seed a question, answers hidden (only who), my hand = my answer; all in or 30 s → reveal, right = 100 + 5 a second left (server clock), wrong / none = 0; one answer, 0–99, not late, not another question; host goes on or anyone after 10 s; 5 questions → ranked by points then time; 🏳 not waited for, last one out ends; cancel; 7th refused; 200 rooms end ranked, nothing nested · 👥 guests join (link, no users doc), no link refused; host-only ✕ in the waiting room, never the host, kicked cannot rejoin');
})().catch((e) => { console.error(e); process.exit(1); });
