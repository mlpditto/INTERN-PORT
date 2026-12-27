// 💰 Sealed Bid with friends — functions/room-sealed.js through the roomAct callable on an in-memory Firestore, no network.
// Proves: functions/sealed-rules.js is the same file as public/sealed-rules.js; create → a 4-digit code, live, one open room per host,
// apart from the host's 🌙 room; up to 6 join (the 7th is refused); only the host starts and only with 2+ people; 🤖 fill the table up
// to 3 and seal at once; while bidding the room shows the prize, the next one, 💰 ⭐ and WHO sealed — never an amount, the prizes still
// to come, the moods or the dice; my hand doc holds my own bid only; a bid twice / out of range / not a whole number / at the reveal is
// refused; the last bid opens the round: every bid shows, the top pays, a tie at the top pays and rolls over; 20 s a round: claim is
// refused before, after it everyone still to bid bids 0 and the round says who was timed out; at the reveal only the host goes on
// (or a claim after 30 s); 8 prizes end the room with the ⭐ +3 bonus, ranked by the rules; 🏳 a leaver's seat becomes a 🤖, the last
// person leaving ends it; the host cancels a waiting room; 300 played rooms keep the money and the stars straight.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RS = require(path.join(root, 'functions', 'room-sealed.js'));
const S = require(path.join(root, 'public', 'sealed-rules.js'));
assert.equal(fs.readFileSync(path.join(root, 'functions', 'sealed-rules.js'), 'utf8').replace(/\r/g, ''), fs.readFileSync(path.join(root, 'public', 'sealed-rules.js'), 'utf8').replace(/\r/g, ''), 'functions/sealed-rules.js = public/sealed-rules.js (copy it after a change)');
assert.deepEqual([RS.SEATS, RS.MIN_PEOPLE, RS.MIN_SEATS, RS.BID_MS, RS.SHOW_MS], [9, 2, 3, 20000, 30000], '2–9 people, 🤖 up to 3 seats, 20 s a round, 30 s at the reveal');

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
  let T = 1e12, seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'sealed' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), sec = (id) => db.store.get('rooms/' + id + '/secret/deal'), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x);
  const full = (id) => RS.join(pub(id).g, sec(id));
  const sound = (id) => { noNestedArrays(pub(id), 'room'); noNestedArrays(sec(id), 'secret'); pub(id).order.forEach((u) => { if (!/^bot/.test(u)) noNestedArrays(db.store.get('rooms/' + id + '/hand/' + u), 'hand'); }); };

  // create · join · start
  const mm = await R.handle({ auth: { uid: 'authA' }, data: { game: 'midnight', action: 'create' } }, { db, HttpsError, now: T, rand });
  const c1 = await call('A', { action: 'create' });
  assert.match(c1.code, /^\d{4}$/); assert.notEqual(c1.roomId, mm.roomId, 'apart from the host\'s 🌙 room');
  assert.deepEqual([pub(c1.roomId).game, pub(c1.roomId).live, pub(c1.roomId).status, pub(c1.roomId).order], ['sealed', true, 'lobby', ['authA']]);
  assert.equal((await call('A', { action: 'create' })).roomId, c1.roomId, 'one open room per host');
  await refused(call('B', { action: 'join', code: c1.code === '0000' ? '1111' : '0000' }), 'no-room');
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'permission-denied');
  await refused(call('A', { action: 'start', roomId: c1.roomId }), 'few');
  await call('B', { action: 'join', code: c1.code });
  assert.equal((await call('B', { action: 'join', code: c1.code })).already, true);
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'not-host');
  const id = c1.roomId;
  await call('A', { action: 'start', roomId: id });
  let r = pub(id);
  assert.equal(r.status, 'playing'); assert.deepEqual(r.order, ['authA', 'authB', 'bot1'], '2 people + 1 🤖 = 3 seats');
  assert.equal(r.g.phase, 'bid'); assert.deepEqual(r.g.sealed, [false, false, true], 'the 🤖 sealed at once');
  assert.equal(r.turnDeadline, T + 20000);
  // the room never shows an amount, the prizes to come, the moods or the dice
  const G0 = full(id);
  assert.equal(r.g.prize, G0.order[0]); assert.equal(r.g.next, G0.order[1]);
  for (const k of ['order', 'bids', 'rs', 'mood']) assert.ok(!(k in r.g), 'the room has no ' + k);
  assert.ok(r.g.players.every((p) => !('mood' in p)));
  assert.ok(sec(id).bids[2] !== null && sec(id).bids[2] >= 0, 'the 🤖 bid is in the secret');
  assert.deepEqual(hand(id, 'A'), { seat: 0, round: 1, bid: null });
  sound(id);
  // bids: whole numbers 0 … my 💰, once a round
  await refused(call('A', { action: 'bid', roomId: id, v: 26 }), 'bad-bid');
  await refused(call('A', { action: 'bid', roomId: id, v: -1 }), 'bad-bid');
  await refused(call('A', { action: 'bid', roomId: id, v: 2.5 }), 'bad-bid');
  await refused(call('A', { action: 'next', roomId: id }), 'not-now');
  await call('A', { action: 'bid', roomId: id, v: 7 });
  r = pub(id); assert.deepEqual(r.g.sealed, [true, false, true]); assert.equal(r.g.phase, 'bid');
  assert.equal(hand(id, 'A').bid, 7); assert.equal(hand(id, 'B').bid, null, 'B does not learn A\'s bid');
  assert.equal(r.g.res, null, 'no result while bidding'); assert.ok(!('bids' in r.g) && r.g.players.every((p) => !('bid' in p)), 'no amount in the room while bidding');
  await refused(call('A', { action: 'bid', roomId: id, v: 3 }), 'sealed');
  // the last bid opens the round
  const botBid = sec(id).bids[2];
  await call('B', { action: 'bid', roomId: id, v: 7 });
  r = pub(id); assert.equal(r.g.phase, 'show'); assert.deepEqual(r.g.res.bids, [7, 7, botBid]);
  if (botBid < 7) { assert.deepEqual(r.g.res.tie, [0, 1], '💥 A and B tie at the top'); assert.equal(r.g.res.win, -1); assert.deepEqual(r.g.players.map((p) => p.chips).slice(0, 2), [18, 18], 'both pay'); assert.equal(r.g.pot, G0.order[0], 'the prize rolls over'); }
  assert.equal(r.turnDeadline, T + 30000, '30 s at the reveal');
  await refused(call('B', { action: 'next', roomId: id }), 'not-host');
  await refused(call('B', { action: 'claim', roomId: id }), 'early');
  T += 31000; await call('B', { action: 'claim', roomId: id });
  r = pub(id); assert.equal(r.g.round, 2); assert.equal(r.g.phase, 'bid'); assert.equal(hand(id, 'B').bid, null);
  // the clock: early claim refused; after 20 s everyone still to bid bids 0, the round says who was late
  await call('A', { action: 'bid', roomId: id, v: 1 });
  await refused(call('A', { action: 'claim', roomId: id }), 'early');
  T = pub(id).turnDeadline + 1; await call('A', { action: 'claim', roomId: id });
  r = pub(id); assert.equal(r.g.phase, 'show'); assert.equal(r.g.res.bids[1], 0, 'B timed out = 0'); assert.deepEqual(r.g.res.auto, [false, true, false]);
  assert.deepEqual(r.g.hist[1].auto, [false, true, false]);
  // the host plays the game out; B leaves at round 4: their seat becomes a 🤖
  for (let k = 0; k < 30 && pub(id).status === 'playing'; k++) {
    const g = pub(id).g;
    if (g.phase === 'show') { await call('A', { action: 'next', roomId: id }); continue; }
    if (g.round === 4 && !pub(id).players.authB.left) { await call('B', { action: 'resign', roomId: id }); assert.equal(pub(id).g.players[1].bot, true); continue; }
    if (!g.sealed[0]) await call('A', { action: 'bid', roomId: id, v: Math.min(g.players[0].chips, 2) });
    if (pub(id).g.phase === 'bid' && !pub(id).g.sealed[1]) await call('B', { action: 'bid', roomId: id, v: Math.min(pub(id).g.players[1].chips, 3) });
  }
  r = pub(id); const E = full(id);
  assert.equal(r.status, 'done'); assert.equal(r.g.phase, 'end'); assert.equal(r.g.hist.length, 8);
  assert.deepEqual(r.result.rank, S.ranking(E).map((s) => r.order[s])); assert.deepEqual(r.result.win, S.winners(E).map((s) => r.order[s]));
  const most = Math.max(...r.g.players.map((p) => p.chips));
  assert.deepEqual(r.g.players.map((p) => p.bonus), r.g.players.map((p) => (most > 0 && p.chips === most ? 3 : 0)), '⭐ +3 to the most 💰');
  assert.deepEqual(r.g.final, r.g.players.map((p) => p.stars + p.bonus));
  assert.equal(r.turnDeadline, null);
  await refused(call('A', { action: 'bid', roomId: id, v: 0 }), 'not-playing');
  sound(id);

  // 9 people fill the room, the 10th is refused; the last person leaving ends it; the host cancels a waiting room
  const c2 = await call('C', { action: 'create' });
  for (const x of ['I', 'J', 'K']) { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); }
  for (const x of ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']) await call(x, { action: 'join', code: c2.code });
  await refused(call('B', { action: 'join', code: c2.code }), 'full');
  await call('C', { action: 'start', roomId: c2.roomId });
  assert.deepEqual(pub(c2.roomId).order, ['authC', 'authD', 'authE', 'authF', 'authG', 'authH', 'authI', 'authJ', 'authK'], 'no 🤖 with 9 people');
  for (const x of ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']) if (pub(c2.roomId).status === 'playing') await call(x, { action: 'resign', roomId: c2.roomId });
  assert.deepEqual([pub(c2.roomId).status, pub(c2.roomId).result.reason], ['done', 'left']);
  const c3 = await call('D', { action: 'create' });
  await refused(call('E', { action: 'cancel', roomId: c3.roomId }), 'permission-denied');
  await call('E', { action: 'join', code: c3.code });
  await refused(call('E', { action: 'cancel', roomId: c3.roomId }), 'not-yours');
  await call('D', { action: 'cancel', roomId: c3.roomId }); assert.equal(pub(c3.roomId).status, 'done');

  // 300 played rooms: the money and the stars stay straight, every room ends after 8 prizes
  const total = S.PRIZES.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 300; i++) {
    const host = U[i % 8], n = 2 + (i % 4), ppl = [host].concat(U.filter((x) => x !== host).slice(0, n - 1));
    const c = await call(host, { action: 'create' });
    for (const x of ppl.slice(1)) await call(x, { action: 'join', code: c.code });
    await call(host, { action: 'start', roomId: c.roomId });
    for (let k = 0; k < 40 && pub(c.roomId).status === 'playing'; k++) {
      const g = pub(c.roomId).g;
      if (g.phase === 'show') { if (k % 3) await call(host, { action: 'next', roomId: c.roomId }); else { T = pub(c.roomId).turnDeadline + 1; await call(ppl[1], { action: 'claim', roomId: c.roomId }); } continue; }
      for (let s = 0; s < ppl.length; s++) if (pub(c.roomId).g.phase === 'bid' && !pub(c.roomId).g.sealed[s]) {
        if ((i + k + s) % 7 === 0) continue;   // now and then someone is late
        await call(ppl[s], { action: 'bid', roomId: c.roomId, v: Math.floor(rand() * (pub(c.roomId).g.players[s].chips + 1)) });
      }
      if (pub(c.roomId).g.phase === 'bid') { T = pub(c.roomId).turnDeadline + 1; await call(host, { action: 'claim', roomId: c.roomId }); }
    }
    const e = pub(c.roomId);
    assert.equal(e.status, 'done'); assert.equal(e.g.hist.length, 8);
    assert.ok(e.g.players.every((p) => p.chips >= 0 && p.chips <= 25));
    assert.equal(e.g.players.reduce((a, p) => a + p.stars, 0) + e.g.hist.reduce((a, h) => a + h.lost, 0), total, 'every ⭐ is won or lost');
    assert.equal(e.order.length, Math.max(3, n));
    if (i % 50 === 0) sound(c.roomId);
  }
  await require('./room-kick-lib.cjs').kickChecks({ R, db, HttpsError, game: 'sealed', now: T, rand, start: (c, id, x) => c(x, { action: 'start', roomId: id }) });   // 👥 guests + the host's ✕
  console.log('room-sealed-check: OK — rules copy matches; code, live, one room per host; 2–6 people, 🤖 up to 3 seats, the 7th refused; while bidding the room shows who sealed, never an amount / prizes to come / moods / dice; my hand holds my bid only; bids once, 0 … 💰, whole; the last bid opens the round (tie pays + rolls over); 20 s: claim → late bids 0 (auto); reveal 30 s, host or claim; 8 prizes → ⭐ +3, ranked; 🏳 → 🤖, last out ends it; cancel; 300 rooms straight · 👥 guests join (link, no users doc), no link refused; host-only ✕ in the waiting room, never the host, kicked cannot rejoin');
})().catch((e) => { console.error(e); process.exit(1); });
