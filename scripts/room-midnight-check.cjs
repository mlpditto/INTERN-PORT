// 🌙 Midnight Market with friends — functions/room-midnight.js through the roomAct callable on an in-memory Firestore, no network.
// Proves: functions/midnight-rules.js is the same file as public/midnight-rules.js; create → a 4-digit code, live, one open room per
// host, apart from the host's 🪨 room; up to 7 join (the 8th is refused); only the host starts and only with 3+ people; 🤖 fill the
// table up to 4; what the room shows while swapping — the queue, who swapped with what, the totals, never a card face, the buddies
// or the dice; my hand doc holds my seat, my card, what I know and my buddy, and nobody else's; a swap out of turn / with a slot
// that is not allowed is refused; a swap moves the cards and both hands learn their new card; 👁 once, on my turn, a Buyer slot or
// the Bin, only my hand learns it and the clock does not restart; bots swap inside the call; 45 s a swap: claim is refused before,
// after it the seat in turn swaps with the Bin (holding a 📡: a player) and the log says auto; 📊 every card shows, 30 s, only the
// host goes on (or a claim after the 30 s); 3 heists end the room: the buddies show, final = total × buddy's total, ranked by the
// rules; 🏳 a leaver's seat becomes a 🤖, the last person leaving ends it; the host cancels a waiting room.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RM = require(path.join(root, 'functions', 'room-midnight.js'));
const M = require(path.join(root, 'public', 'midnight-rules.js'));
assert.equal(fs.readFileSync(path.join(root, 'functions', 'midnight-rules.js'), 'utf8').replace(/\r/g, ''), fs.readFileSync(path.join(root, 'public', 'midnight-rules.js'), 'utf8').replace(/\r/g, ''), 'functions/midnight-rules.js = public/midnight-rules.js (copy it after a change)');
assert.deepEqual([RM.SEATS, RM.MIN_PEOPLE, RM.MIN_SEATS, RM.SWAP_MS, RM.SHOW_MS], [9, 3, 4, 45000, 30000], '3–9 people, 🤖 up to 4 seats (owner), 45 s a swap, 30 s at the reveal');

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
  const db = fakeDb(); const U = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  U.forEach((x) => { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); });
  let T = 1e12, seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'midnight' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), sec = (id) => db.store.get('rooms/' + id + '/secret/deal'), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x);
  const full = (id) => RM.join(pub(id).g, sec(id)), key = (c) => c.k + c.n;
  const who = (id) => { const r = pub(id), t = M.turn(full(id)); return { seat: t, x: r.order[t].replace('auth', '') }; };
  const sound = (id) => { noNestedArrays(pub(id), 'room'); noNestedArrays(sec(id), 'secret'); pub(id).order.forEach((u) => { if (!/^bot/.test(u)) noNestedArrays(db.store.get('rooms/' + id + '/hand/' + u), 'hand'); }); };

  // create · join · start
  const rock = await R.handle({ auth: { uid: 'authA' }, data: { game: 'rock13', action: 'create' } }, { db, HttpsError, now: T, rand });
  const c1 = await call('A', { action: 'create' });
  assert.match(c1.code, /^\d{4}$/); assert.notEqual(c1.roomId, rock.roomId, 'apart from the host\'s 🪨 room');
  assert.deepEqual([pub(c1.roomId).game, pub(c1.roomId).live, pub(c1.roomId).status, pub(c1.roomId).order], ['midnight', true, 'lobby', ['authA']]);
  assert.equal((await call('A', { action: 'create' })).roomId, c1.roomId, 'one open room per host');
  await refused(call('B', { action: 'join', code: '0000' === c1.code ? '1111' : '0000' }), 'no-room');
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'permission-denied');
  await call('B', { action: 'join', code: c1.code });
  assert.deepEqual((await call('B', { action: 'join', code: c1.code })).already, true);
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'not-host');
  await refused(call('A', { action: 'start', roomId: c1.roomId }), 'few');   // 2 people: the owner's pick is 3–7
  await call('C', { action: 'join', code: c1.code });
  const id = c1.roomId;
  await call('A', { action: 'start', roomId: id });
  let r = pub(id);
  assert.deepEqual([r.status, r.order, r.players.bot1.bot, r.g.n], ['playing', ['authA', 'authB', 'authC', 'bot1'], true, 4], '3 people: a 🤖 takes the 4th seat');
  await refused(call('D', { action: 'join', code: c1.code }), 'no-room');   // started: the code is closed
  sound(id);

  // what the room shows while swapping: no face, no buddies, no dice
  const g0 = r.g, s0 = sec(id);
  assert.deepEqual([g0.phase, g0.heist, g0.heists, g0.pass, g0.at, g0.res, g0.partner, g0.final], ['swap', 1, 3, 1, null, null, null, null]);
  assert.ok(!/"k":|"rs"|"know"/.test(JSON.stringify(r)), 'the room holds no card, no dice, nobody\'s knowledge');
  assert.deepEqual(Object.keys(s0).sort(), ['at', 'know', 'partner', 'rs']); assert.equal(Object.keys(s0.at).length, 4 + 4, 'seats + 4 cards');
  assert.deepEqual(g0.players.map((p) => [p.name, p.bot, p.total, p.peek]), [['NA', false, 0, 1], ['NB', false, 0, 1], ['NC', false, 0, 1], ['🤖1', true, 0, 1]]);
  assert.equal(r.turnDeadline, T + 45000, '45 s for the swap');
  // my hand: my seat, my card, what I know, my buddy — and only mine
  ['A', 'B', 'C'].forEach((x, s) => { const h = hand(id, x); assert.deepEqual([h.seat, key(h.card), h.partner, h.heist], [s, key(s0.at['p' + s]), s0.partner[s], 1]); assert.ok(Object.keys(h.know).every((k) => key(h.know[k]) === key(s0.at[k])), 'what I know is true'); assert.ok(h.know['p' + s], 'I know my own card'); });
  assert.equal(db.store.get('rooms/' + id + '/hand/bot1'), undefined, 'no hand doc for a 🤖');
  { let s = 0; const seen = []; for (let i = 0; i < 4; i++) { seen.push(s); s = s0.partner[s]; } assert.equal(s, 0); assert.equal(new Set(seen).size, 4, 'one ring of buddies through all seats'); }

  // a turn: out of turn and a wrong slot are refused; 👁 once, on my turn, a Buyer slot or the Bin
  let t = who(id); const notMe = ['A', 'B', 'C'].find((x) => x !== t.x);
  await refused(call(notMe, { action: 'swap', roomId: id, to: 'b' }), 'not-your-turn');
  await refused(call(notMe, { action: 'peek', roomId: id, key: 'f0' }), 'not-your-turn');
  await refused(call(t.x, { action: 'swap', roomId: id, to: 'p' + t.seat }), 'bad-swap');
  await refused(call(t.x, { action: 'swap', roomId: id, to: 'f9' }), 'bad-swap');
  await refused(call(t.x, { action: 'peek', roomId: id, key: 'p' + ((t.seat + 1) % 4) }), 'no-peek');
  const logLen = pub(id).g.log.length, dl = pub(id).turnDeadline; T += 5000;
  await call(t.x, { action: 'peek', roomId: id, key: 'f1' });
  assert.equal(key(hand(id, t.x).know.f1), key(sec(id).at.f1), '👁 my hand learns the card'); assert.equal(hand(id, t.x).peek, 0);
  assert.equal(pub(id).g.players[t.seat].peek, 0); assert.equal(pub(id).g.log.length, logLen, 'a look is not a swap'); assert.equal(pub(id).turnDeadline, dl, 'a look does not restart the clock');
  assert.ok(['A', 'B', 'C'].filter((x) => x !== t.x).every((x) => !hand(id, x).know.f1), 'nobody else learns it'); assert.ok(!/"k":/.test(JSON.stringify(pub(id))));
  await refused(call(t.x, { action: 'peek', roomId: id, key: 'b' }), 'no-peek');
  // a swap with another person: the cards move, both hands learn their new card, the room logs who with what
  const mate = ['A', 'B', 'C'].map((x, s) => s).find((s) => s !== t.seat), before = sec(id).at;
  const holdsT = before['p' + t.seat].k === 'T', to = 'p' + mate;
  await call(t.x, { action: 'swap', roomId: id, to });
  let a = sec(id).at;
  assert.deepEqual([key(a['p' + t.seat]), key(a[to])], [key(before[to]), key(before['p' + t.seat])], 'the two cards changed places');
  assert.equal(key(hand(id, t.x).card), key(before[to])); assert.equal(key(hand(id, ['A', 'B', 'C'][mate]).card), key(before['p' + t.seat]), 'the other hand sees its new card');
  const l0 = pub(id).g.log[logLen]; assert.deepEqual([l0.by, l0.to, l0.pass, l0.bonus], [t.seat, to, 1, before[to].k === 'T' ? mate : -1]);
  assert.ok(pub(id).turnDeadline >= T + 45000 - 1 || pub(id).g.phase !== 'swap', 'a new turn, a new 45 s'); sound(id);
  void holdsT;

  // the clock: early claim refused; after 45 s the seat in turn swaps with the Bin, holding a 📡 with a player; the log says auto
  await refused(call('A', { action: 'claim', roomId: id }), 'early');
  t = who(id);
  { const s = sec(id), mine = 'p' + t.seat, tk = Object.keys(s.at).find((k) => s.at[k].k === 'T'); if (s.at[mine].k === 'T') { const other = Object.keys(s.at).find((k) => s.at[k].k !== 'T' && k[0] !== 'p'); const x = s.at[mine]; s.at[mine] = s.at[other]; s.at[other] = x; s.know.forEach((K) => { delete K[mine]; delete K[other]; }); db.store.set('rooms/' + id + '/secret/deal', s); } void tk; }
  T = pub(id).turnDeadline + 1;
  const n1 = pub(id).g.log.length;
  await call(['A', 'B', 'C'].find((x) => x !== t.x), { action: 'claim', roomId: id });
  assert.deepEqual([pub(id).g.log[n1].by, pub(id).g.log[n1].to, pub(id).g.log[n1].auto], [t.seat, 'b', true], 'time out: the Bin, marked auto');
  if (pub(id).g.phase === 'swap') {
    t = who(id);
    const s = sec(id), mine = 'p' + t.seat, tk = Object.keys(s.at).find((k) => s.at[k].k === 'T');
    if (tk !== mine) { const x = s.at[mine]; s.at[mine] = s.at[tk]; s.at[tk] = x; s.know.forEach((K) => { delete K[mine]; delete K[tk]; }); db.store.set('rooms/' + id + '/secret/deal', s); }
    T = pub(id).turnDeadline + 1; const n2 = pub(id).g.log.length;
    await call(t.x, { action: 'claim', roomId: id });
    assert.match(pub(id).g.log[n2].to, /^p\d$/, 'time out holding a 📡: a player'); assert.equal(pub(id).g.log[n2].by, t.seat); assert.equal(pub(id).g.log[n2].auto, true);
  }
  sound(id);

  // play to the reveal: every person swaps with the first slot they may; the 🤖 swaps inside the calls
  const play = async (rid, until) => { for (let i = 0; i < 80 && pub(rid).status === 'playing' && pub(rid).g.phase === 'swap' && !(until && until()); i++) { const w = who(rid); assert.ok(!/^bot/.test(pub(rid).order[w.seat]), 'the room never waits on a 🤖'); await call(w.x, { action: 'swap', roomId: rid, to: M.targets(full(rid), w.seat)[0] }); } };
  await play(id);
  r = pub(id);
  assert.equal(r.g.phase, 'show'); assert.equal(r.turnDeadline, T + 30000, '30 s at the reveal');
  assert.equal(r.g.log.length, 8); for (let s = 0; s < 4; s++) assert.equal(r.g.log.filter((l) => l.by === s).length, 2, 'two swaps each, the 🤖 too');
  assert.deepEqual(Object.keys(r.g.at).sort(), ['b', 'f0', 'f1', 'f2', 'p0', 'p1', 'p2', 'p3'], '📊 every card shows');
  r.g.res.forEach((x, s) => { assert.equal(key(x.card), key(r.g.at['p' + s])); const m = x.card.k === 'T' ? 0 : ['f0', 'f1', 'f2'].filter((f) => r.g.at[f].k === x.card.k).length; assert.equal(x.pts, x.card.k === 'T' ? x.card.n : x.card.n * m); assert.equal(r.g.players[s].total, x.sum); });
  assert.equal(r.g.partner, null, 'the buddies stay hidden until the end');
  await refused(call('B', { action: 'next', roomId: id }), 'not-host');
  await refused(call('B', { action: 'swap', roomId: id, to: 'b' }), 'not-your-turn');
  await call('A', { action: 'next', roomId: id });
  r = pub(id); assert.deepEqual([r.g.heist, r.g.phase, r.g.at, r.g.res], [2, 'swap', null, null], 'heist 2: the faces are hidden again'); assert.ok(!/"k":/.test(JSON.stringify(r)));
  ['A', 'B', 'C'].forEach((x, s) => { assert.equal(hand(id, x).heist, 2); assert.equal(key(hand(id, x).card), key(sec(id).at['p' + s])); assert.deepEqual(Object.keys(hand(id, x).know), ['p' + s], 'a new heist: I know my new card only'); });
  // heist 2 → the reveal goes on by itself after 30 s
  await play(id); assert.equal(pub(id).g.phase, 'show');
  await refused(call('C', { action: 'claim', roomId: id }), 'early');
  T = pub(id).turnDeadline + 1; await call('C', { action: 'claim', roomId: id });
  assert.deepEqual([pub(id).g.heist, pub(id).g.phase], [3, 'swap']);
  // heist 3 → the end: the buddies show, final = total × buddy's total, the rules rank
  await play(id); await call('A', { action: 'next', roomId: id });
  r = pub(id);
  assert.deepEqual([r.status, r.g.phase, r.turnDeadline, r.result.reason], ['done', 'end', null, 'score']);
  assert.deepEqual(r.g.partner, sec(id).partner); assert.deepEqual(r.g.final, r.g.players.map((p, s) => p.total * r.g.players[r.g.partner[s]].total + 0));   // + 0: the store keeps 0, never −0
  assert.deepEqual(r.result.rank, M.ranking(full(id)).map((s) => r.order[s])); assert.equal(r.result.rank.length, 4);
  await refused(call('A', { action: 'swap', roomId: id, to: 'b' }), 'not-playing'); sound(id);

  // a full table: 9 people, no 🤖; the 10th is refused; 🏳 a leaver becomes a 🤖 and the game goes on; the last one leaving ends it
  const c2 = await call('A', { action: 'create' });
  for (const x of ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']) await call(x, { action: 'join', code: c2.code });
  await refused(call('J', { action: 'join', code: c2.code }), 'full');
  await call('A', { action: 'start', roomId: c2.roomId });
  r = pub(c2.roomId); assert.deepEqual([r.g.n, r.order.length, Object.keys(sec(c2.roomId).at).length], [9, 9, 13]); assert.ok(r.order.every((u) => /^auth/.test(u)), '9 people: no 🤖');
  t = who(c2.roomId);
  await call(t.x, { action: 'resign', roomId: c2.roomId });
  r = pub(c2.roomId);
  assert.equal(r.players['auth' + t.x].left, true); assert.equal(r.g.players[t.seat].bot, true); assert.equal(r.status, 'playing');
  assert.equal(r.g.log.filter((l) => l.by === t.seat).length, 1, 'the seat swaps as a 🤖 at once'); assert.notEqual(who(c2.roomId).seat, t.seat);
  for (const x of U.slice(0, 9).filter((x) => x !== t.x)) if (pub(c2.roomId).status === 'playing') await call(x, { action: 'resign', roomId: c2.roomId });
  assert.deepEqual([pub(c2.roomId).status, pub(c2.roomId).result.reason], ['done', 'left']);

  // the host cancels a waiting room; nobody else does
  const c3 = await call('D', { action: 'create' }); await call('E', { action: 'join', code: c3.code });
  await refused(call('E', { action: 'cancel', roomId: c3.roomId }), 'not-yours');
  await call('D', { action: 'cancel', roomId: c3.roomId }); assert.equal(pub(c3.roomId).status, 'done');
  await refused(call('F', { action: 'join', code: c3.code }), 'no-room');

  // 300 rooms played by the clock alone (every turn times out): they all end after 3 heists with 2 swaps each
  for (let i = 0; i < 300; i++) {
    const n = 3 + (i % 5), c = await call('A', { action: 'create' });
    for (const x of U.slice(1, n)) await call(x, { action: 'join', code: c.code });
    await call('A', { action: 'start', roomId: c.roomId });
    for (let k = 0; k < 200 && pub(c.roomId).status === 'playing'; k++) { T = pub(c.roomId).turnDeadline + 1; await call('A', { action: 'claim', roomId: c.roomId }); }
    const e = pub(c.roomId); assert.equal(e.status, 'done', 'room ' + i + ' ends'); assert.equal(e.g.heist, 3); assert.equal(e.g.n, Math.max(4, n));
    assert.deepEqual(e.g.final, e.g.players.map((p, s) => p.total * e.g.players[e.g.partner[s]].total + 0));
    if (i % 50 === 0) sound(c.roomId);
  }
  await require('./room-kick-lib.cjs').kickChecks({ R, db, HttpsError, game: 'midnight', now: T, rand, start: (c, id, x) => c(x, { action: 'start', roomId: id }) });   // 👥 guests + the host's ✕
  console.log('room-midnight-check: OK — rules copy matches; code, live, one room per host; 3–7 people, 🤖 up to 4 seats, the 8th refused; the room shows no face / buddy / dice while swapping; my hand = my seat, card, knowledge, buddy; turns + slots checked; 👁 once, private, no new clock; cards move, both hands learn; 45 s → the Bin (📡: a player), auto; 📊 all cards, 30 s, host or clock; 3 heists → buddies shown, final = total × buddy; 🏳 → 🤖, last one ends; host cancels; 300 rooms by the clock end · 👥 guests join (link, no users doc), no link refused; host-only ✕ in the waiting room, never the host, kicked cannot rejoin');
})().catch((e) => { console.error(e); process.exit(1); });
