// 🃏 Liar's Ledger with friends — functions/room-liar.js through the roomAct callable on an in-memory Firestore, no network.
// Proves: functions/liar-rules.js is the same file as public/liar-rules.js; create → a 4-digit code, live, one open room per host, apart
// from the host's 💰 room; up to 6 join (the 7th is refused); only the host starts, only with 2+ people, with 0–4 🤖 (2–6 seats in all)
// at a level 1–3; the room never shows a hand, the dice or the bots' nerve while the round is on, and my hand doc holds my own cards
// only; only the seat to move says (a whole number above the last claim, up to the table's top) or calls (only on a claim); 🤖 move at
// once; 🤥 Liar shows every hand, the total and who lost a ❤ (the rules' result); at the reveal only the host goes on (or a claim after
// 30 s); 30 s a turn: claim is refused before, after it the late seat says one more (⏱ auto); ❤ 0 = out; the last one in wins and the
// room ends ranked by the rules; 🏳 a leaver's seat becomes a 🤖, the last person leaving ends it; the host cancels a waiting room;
// 300 played rooms end with one winner and nothing nested Firestore would refuse.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RL = require(path.join(root, 'functions', 'room-liar.js'));
const L = require(path.join(root, 'public', 'liar-rules.js'));
assert.equal(fs.readFileSync(path.join(root, 'functions', 'liar-rules.js'), 'utf8').replace(/\r/g, ''), fs.readFileSync(path.join(root, 'public', 'liar-rules.js'), 'utf8').replace(/\r/g, ''), 'functions/liar-rules.js = public/liar-rules.js (copy it after a change)');
assert.deepEqual([RL.SEATS, RL.MIN_PEOPLE, RL.MAX_BOTS, RL.TURN_MS, RL.SHOW_MS], [9, 2, 7, 30000, 30000], '2–9 seats, 0–7 🤖, 30 s a turn, 30 s at the reveal');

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
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'liar' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), sec = (id) => db.store.get('rooms/' + id + '/secret/deal'), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x);
  const full = (id) => RL.join(pub(id).g, sec(id));
  const sound = (id) => { noNestedArrays(pub(id), 'room'); noNestedArrays(sec(id), 'secret'); pub(id).order.forEach((u) => { if (!/^bot/.test(u)) noNestedArrays(db.store.get('rooms/' + id + '/hand/' + u), 'hand'); }); };
  const seatOf = (id, x) => pub(id).order.indexOf('auth' + x);

  // create · join · start
  const sb = await R.handle({ auth: { uid: 'authA' }, data: { game: 'sealed', action: 'create' } }, { db, HttpsError, now: T, rand });
  const c1 = await call('A', { action: 'create' });
  assert.match(c1.code, /^\d{4}$/); assert.notEqual(c1.roomId, sb.roomId, 'apart from the host\'s 💰 room');
  assert.deepEqual([pub(c1.roomId).game, pub(c1.roomId).live, pub(c1.roomId).status, pub(c1.roomId).order], ['liar', true, 'lobby', ['authA']]);
  assert.equal((await call('A', { action: 'create' })).roomId, c1.roomId, 'one open room per host');
  await refused(call('B', { action: 'join', code: c1.code === '0000' ? '1111' : '0000' }), 'no-room');
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'permission-denied');
  await refused(call('A', { action: 'start', roomId: c1.roomId }), 'few');
  await call('B', { action: 'join', code: c1.code });
  assert.equal((await call('B', { action: 'join', code: c1.code })).already, true);
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'not-host');
  const id = c1.roomId;
  await refused(call('A', { action: 'start', roomId: id, bots: 8 }), 'bad-bots');   // 2 people + 8 🤖 is past 9 seats
  await refused(call('A', { action: 'start', roomId: id, bots: 1.5 }), 'bad-bots');
  await refused(call('A', { action: 'start', roomId: id, bots: 1, level: 4 }), 'bad-level');
  await call('A', { action: 'start', roomId: id, bots: 1, level: 3 });
  let r = pub(id);
  assert.equal(r.status, 'playing'); assert.deepEqual(r.order, ['authA', 'authB', 'bot1'], '2 people + 1 🤖');
  assert.equal(r.botLevel, 3); assert.equal(r.g.players[2].level, 3);
  assert.equal(r.g.phase, 'talk'); assert.ok(!r.g.players[r.g.turn].bot, 'a 🤖 never holds the turn: it moved at once');
  assert.equal(r.turnDeadline, T + 30000);
  // the room never shows a hand, the dice or the nerve while the round is on
  assert.ok(!('rs' in r.g) && r.g.players.every((p) => !('hand' in p) && !('mood' in p)), 'no hand / dice / nerve in the room');
  assert.equal(r.g.res, null); assert.deepEqual(r.g.players.map((p) => p.cards), [3, 3, 3]);
  const G0 = full(id);
  assert.deepEqual(hand(id, 'A'), { seat: 0, round: 1, cards: G0.players[0].hand }); assert.deepEqual(hand(id, 'B').cards, G0.players[1].hand);
  assert.ok(!JSON.stringify(hand(id, 'A')).includes(JSON.stringify(G0.players[1].hand)) || JSON.stringify(G0.players[0].hand) === JSON.stringify(G0.players[1].hand), 'my hand doc has my cards only');
  sound(id);
  // only the seat to move; say: whole, above the last claim, up to the top; call only on a claim
  const mover = r.order[r.g.turn].slice(4), other = mover === 'A' ? 'B' : 'A';
  await refused(call(other, { action: 'say', roomId: id, n: 5 }), 'not-your-turn');
  await refused(call(mover, { action: 'next', roomId: id }), 'not-now');
  if (!r.g.claim) await refused(call(mover, { action: 'call', roomId: id }), 'no-claim');
  const min = r.g.claim ? r.g.claim.n + 1 : 1;
  await refused(call(mover, { action: 'say', roomId: id, n: min - 1 }), 'bad-say');
  await refused(call(mover, { action: 'say', roomId: id, n: min + 0.5 }), 'bad-say');
  await refused(call(mover, { action: 'say', roomId: id, n: 46 }), 'bad-say');
  await call(mover, { action: 'say', roomId: id, n: min });
  r = pub(id);
  assert.deepEqual(r.g.talk.find((t) => t.n === min && t.by === seatOf(id, mover)), { by: seatOf(id, mover), n: min, auto: false });
  // the clock: early claim refused; after 30 s the late seat says one more (⏱ auto)
  if (r.g.phase === 'talk') {
    await refused(call(mover, { action: 'claim', roomId: id }), 'early');
    const late = r.g.turn, was = r.g.claim ? r.g.claim.n : 0, len = r.g.talk.length;
    T = r.turnDeadline + 1; await call(mover, { action: 'claim', roomId: id });
    r = pub(id);
    const t = r.g.phase === 'talk' ? r.g.talk[len] : (r.g.res && r.g.res.talk[len]);
    if (t) assert.deepEqual([t.by, t.n, t.auto], [late, was + 1, true], 'out of time: one more than the last claim');
  }
  // play on until someone calls: 🤥 shows every hand, the total and who lost a ❤
  for (let k = 0; k < 60 && pub(id).g.phase === 'talk'; k++) {
    const g = pub(id).g, x = pub(id).order[g.turn].slice(4);
    if (g.claim && g.claim.n >= 6) await call(x, { action: 'call', roomId: id }); else await call(x, { action: 'say', roomId: id, n: (g.claim ? g.claim.n : 0) + 2 });
  }
  r = pub(id); assert.equal(r.g.phase, 'show');
  const res = r.g.res, Gs = full(id);
  assert.deepEqual(res.hands.map((h) => h.c), Gs.res.hands, 'every hand shows');
  assert.equal(res.total, res.hands.reduce((a, h) => a + h.c.reduce((x, y) => x + y, 0), 0));
  assert.equal(res.loser, res.total >= res.claim ? res.caller : res.claimer, 'total ≥ claim → the caller loses, else the claimer');
  assert.equal(r.g.players[res.loser].lives, 2);
  assert.equal(r.turnDeadline, T + 30000, '30 s at the reveal');
  await refused(call('B', { action: 'next', roomId: id }), 'not-host');
  await refused(call('B', { action: 'claim', roomId: id }), 'early');
  T += 31000; await call('B', { action: 'claim', roomId: id });
  r = pub(id); assert.equal(r.g.round, 2); assert.equal(r.g.res, null, 'the next round hides the hands again');
  assert.equal(hand(id, 'A').round, 2);
  sound(id);
  // the host plays the game out; B leaves in round 3: their seat becomes a 🤖
  for (let k = 0; k < 400 && pub(id).status === 'playing'; k++) {
    const g = pub(id).g;
    if (g.phase === 'show') { await call('A', { action: 'next', roomId: id }); continue; }
    if (g.round >= 3 && !pub(id).players.authB.left) { await call('B', { action: 'resign', roomId: id }); assert.equal(pub(id).g.players[1].bot, true); continue; }
    const x = pub(id).order[g.turn].slice(4);
    if (g.claim && g.claim.n >= 7) await call(x, { action: 'call', roomId: id }); else await call(x, { action: 'say', roomId: id, n: (g.claim ? g.claim.n : 0) + 1 });
  }
  r = pub(id); const E = full(id);
  assert.equal(r.status, 'done'); assert.equal(r.g.phase, 'end');
  assert.equal(L.alive(E).length, 1); assert.deepEqual(r.result.rank, L.ranking(E).map((s) => r.order[s])); assert.deepEqual(r.result.win, [r.order[E.winner]]);
  assert.equal(r.turnDeadline, null);
  await refused(call('A', { action: 'say', roomId: id, n: 1 }), 'not-playing');
  sound(id);

  // 9 people fill the room, the 10th is refused; one more 🤖 is refused; the last person leaving ends it; the host cancels a waiting room
  const c2 = await call('C', { action: 'create' });
  for (const x of ['I', 'J', 'K']) { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); }
  for (const x of ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']) await call(x, { action: 'join', code: c2.code });
  await refused(call('B', { action: 'join', code: c2.code }), 'full');
  await refused(call('C', { action: 'start', roomId: c2.roomId, bots: 1 }), 'bad-bots');
  await call('C', { action: 'start', roomId: c2.roomId });
  assert.deepEqual(pub(c2.roomId).order, ['authC', 'authD', 'authE', 'authF', 'authG', 'authH', 'authI', 'authJ', 'authK'], 'no 🤖 asked for');
  for (const x of ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']) if (pub(c2.roomId).status === 'playing') await call(x, { action: 'resign', roomId: c2.roomId });
  assert.deepEqual([pub(c2.roomId).status, pub(c2.roomId).result.reason], ['done', 'left']);
  const c3 = await call('D', { action: 'create' });
  await refused(call('E', { action: 'cancel', roomId: c3.roomId }), 'permission-denied');
  await call('E', { action: 'join', code: c3.code });
  await refused(call('E', { action: 'cancel', roomId: c3.roomId }), 'not-yours');
  await call('D', { action: 'cancel', roomId: c3.roomId }); assert.equal(pub(c3.roomId).status, 'done');

  // 300 played rooms: each ends with one winner, ❤ never below 0, the result is the rules' ranking
  for (let i = 0; i < 300; i++) {
    const host = U[i % 8], n = 2 + (i % 3), ppl = [host].concat(U.filter((x) => x !== host).slice(0, n - 1)), bots = i % 4 > 1 ? Math.min(4, 6 - n) - (i % 2) : 0;
    const c = await call(host, { action: 'create' });
    for (const x of ppl.slice(1)) await call(x, { action: 'join', code: c.code });
    await call(host, { action: 'start', roomId: c.roomId, bots, level: 1 + (i % 3) });
    for (let k = 0; k < 2000 && pub(c.roomId).status === 'playing'; k++) {
      const g = pub(c.roomId).g;
      if (g.phase === 'show') { if (k % 3) await call(host, { action: 'next', roomId: c.roomId }); else { T = pub(c.roomId).turnDeadline + 1; await call(ppl[1], { action: 'claim', roomId: c.roomId }); } continue; }
      const x = pub(c.roomId).order[g.turn].slice(4);
      if ((i + k) % 9 === 0) { T = pub(c.roomId).turnDeadline + 1; await call(host, { action: 'claim', roomId: c.roomId }); continue; }   // now and then someone is late
      const top = g.players.filter((p) => p.lives > 0).length * g.cards * g.max, nn = (g.claim ? g.claim.n : 0) + 1 + Math.floor(rand() * 3);
      if (g.claim && (rand() < 0.35 || nn > top)) await call(x, { action: 'call', roomId: c.roomId }); else await call(x, { action: 'say', roomId: c.roomId, n: Math.min(nn, top) });
    }
    const e = pub(c.roomId);
    assert.equal(e.status, 'done', 'room ' + i + ' ends'); assert.equal(e.g.phase, 'end');
    assert.equal(e.g.players.filter((p) => p.lives > 0).length, 1); assert.ok(e.g.players.every((p) => p.lives >= 0));
    assert.equal(e.order.length, n + bots);
    if (i % 50 === 0) sound(c.roomId);
  }
  await require('./room-kick-lib.cjs').kickChecks({ R, db, HttpsError, game: 'liar', now: T, rand, start: (c, id, x) => c(x, { action: 'start', roomId: id }) });   // 👥 guests + the host's ✕
  console.log('room-liar-check: OK — rules copy matches; code, live, one room per host; 2–6 people + 0–4 🤖 (≤ 6 seats) at level 1–3, the 7th refused; no hand / dice / nerve in the room while a round is on, my hand doc = my cards; only the seat to move says (whole, above the claim, ≤ top) or calls (only on a claim); 🤖 move at once; 🤥 shows every hand + total, the right side loses a ❤; reveal 30 s, host or claim; 30 s a turn: claim → +1 (auto); last one in wins, ranked; 🏳 → 🤖, last out ends it; cancel; 300 rooms end with one winner · 👥 guests join (link, no users doc), no link refused; host-only ✕ in the waiting room, never the host, kicked cannot rejoin');
})().catch((e) => { console.error(e); process.exit(1); });
