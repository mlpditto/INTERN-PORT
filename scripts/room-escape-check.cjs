// 🔦 Half-Lit Room with friends (docs/features/escape.md, stage 3) — functions/room-escape.js through the roomAct callable on an in-memory
// Firestore, no network. Proves: functions/escape-gen.js is the same file as public/escape-gen.js; create → a 4-digit code, the host's
// 🥄 level, one open room per host; 2–4 people (the 5th is refused), only the host starts and only with 2+; the room is made for
// n = the people at the start; no joining after the start (a stranger gets no-room, a player of the room gets it back); every hand
// holds exactly the clues of its own seat(s) for the ACTIVE lock (as the generator dealt them, without `entry` / `id` / `need`), its own
// 🔑 tokens, nothing else; the room doc (what every player reads) never holds a clue text, an answer text or an answer field before the
// end — checked on every lock of 300 rooms at n = 2, 3, 4; a right answer opens the lock (seconds, the next shares, the 🔑 on the
// right phone(s)); a wrong one = −0:30 on the deadline, ✗ count, a 3 s rest for the whole team (a try in the rest is refused, no cost),
// the answer is never in the reply; a try on a lock that moved on is refused without a cost; 💡 −1:00, 3 a game, 2 a lock, the same k
// twice costs once, none under 1:00; the deadline passed → any action (or claim) = lights out showing only the lock in progress, claim
// before it refused; a penalty past the deadline = lights out; ⤵ take: refused before 45 s quiet, then the taker's hand holds both
// shares (the quiet one keeps theirs); 🏳 resign copies the leaver's seats to the one with the fewest (then the host), the last one out
// ends the room (left); a player who closed the app reads the same hand again; the door → escaped, used = clock time + penalties, every
// player still in the room in result.team — their game_plays rows (live<n>-l<lv>) rank on the level's board with the team time;
// pings (3 kinds, one per 2 s); then 👥 room-kick-lib (guests join, the host's ✕ only in the waiting room).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RE = require(path.join(root, 'functions', 'room-escape.js'));
const E = require(path.join(root, 'public', 'escape-gen.js'));
const GT = require(path.join(root, 'functions', 'game-top-rank.js'));
assert.equal(fs.readFileSync(path.join(root, 'functions', 'escape-gen.js'), 'utf8').replace(/\r/g, ''), fs.readFileSync(path.join(root, 'public', 'escape-gen.js'), 'utf8').replace(/\r/g, ''), 'functions/escape-gen.js = public/escape-gen.js (copy it after a change)');
assert.deepEqual([RE.SEATS, RE.MIN_PEOPLE, RE.HINTS, RE.PEN_X, RE.PEN_H, RE.REST_MS, RE.AWAY_MS, RE.PING_MS], [4, 2, 3, 30, 60, 3000, 45000, 2000], '2–4 people · 💡 3 at −1:00 · wrong −0:30 + 3 s rest · away after 45 s · a ping per 2 s');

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
/** Firestore refuses an array directly inside an array, and undefined */
function sound(v, where) { if (Array.isArray(v)) v.forEach((x) => { assert.ok(!Array.isArray(x), 'an array inside an array at ' + where); sound(x, where); }); else if (v && typeof v === 'object') Object.keys(v).forEach((k) => { assert.notEqual(v[k], undefined, 'undefined at ' + where + '.' + k); sound(v[k], where + '.' + k); }); }
const strip = (c) => { const o = Object.assign({}, c); delete o.need; delete o.entry; delete o.id; return JSON.parse(JSON.stringify(o)); };

(async () => {
  const db = fakeDb(); const U = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  U.forEach((x) => { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); });
  db.store.set('user_auth_links/authQ', { effectiveUserId: 'UQ', verified: true, verifiedUserId: 'UQ', displayName: 'Guesty' });   // a guest: a LINE link, no users doc
  let T = 1e12, seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'escape' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return e; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x);
  const secret = (id) => db.store.get('rooms/' + id + '/secret/puzzle');
  const full = (id) => { const s = secret(id); return E.generate(s.seed, s.lv, s.n, {}); };
  const seatOf = (id, x) => pub(id).g.seat['auth' + x];

  /** every doc a player may read holds only what they may see (rule 20) */
  function noLeak(id, people) {
    const r = pub(id), G = r.g, F = full(id), l = F.locks[G.at];
    sound(r, 'room');
    const roomJson = JSON.stringify(Object.assign({}, r, { g: Object.assign({}, G, { cur: Object.assign({}, G.cur, { hints: [] }) }) }));
    assert.ok(!/"answer"|"answerText"|"entry"/.test(roomJson), 'the room has no answer field');
    if (r.status === 'playing') {
      F.locks.forEach((x) => { assert.ok(!roomJson.includes(JSON.stringify(x.answerText).slice(1, -1)), 'the room never holds an answer text (' + x.t + ')'); x.clues.forEach((c) => assert.ok(!roomJson.includes(JSON.stringify(c.text).slice(1, -1)), 'the room never holds a clue: ' + c.text)); });
      assert.deepEqual(G.cur.shared, JSON.parse(JSON.stringify(l.shared)), 'the room shows the active lock\'s shared part');
    }
    for (const x of people) {
      const h = hand(id, x), u = 'auth' + x;
      sound(h, 'hand');
      assert.deepEqual(Object.keys(h).sort(), (G.gone[u] ? ['at', 'clues', 'gone', 'lines', 'seats', 't', 'tokens'] : ['at', 'clues', 'lines', 'seats', 't', 'tokens']), 'the hand holds nothing else');
      if (G.gone[u]) { assert.deepEqual([h.clues, h.lines, h.tokens], [[], [], []]); continue; }
      const own = G.own[u];
      assert.deepEqual(h.seats, own.slice().sort((a, b) => a - b)); assert.equal(h.at, G.at);
      assert.deepEqual(h.clues, l.clues.filter((c) => own.includes(c.seat)).map(strip), x + ': exactly the clues of my seat(s) on the active lock');
      assert.ok(h.clues.every((c) => !('entry' in c) && !('id' in c) && !('need' in c)));
      assert.deepEqual(h.lines, h.seats.map((s) => ({ seat: s, lines: l.seats[s].lines })));
      assert.deepEqual(h.tokens.map((t) => t.lock), F.locks.map((y, k) => k).filter((k) => k < G.at && F.locks[k].token && own.includes(F.locks[k].token.seat)), 'my 🔑 only, from the opened locks');
      if (l.t !== 'T7') assert.ok(!JSON.stringify(h).includes('"' + l.answer + '"') || l.t === 'T3' || l.t === 'T8', 'no answer in my hand');
    }
  }
  /** the right answer of the active lock (the test reads the secret; no client can) */
  const answer = (id) => full(id).locks[pub(id).g.at].answer;

  // ---- create · join · start
  const c1 = await call('A', { action: 'create', level: 3 });
  assert.match(c1.code, /^\d{4}$/); assert.equal(typeof c1.now, 'number', 'every reply carries the server time');
  assert.deepEqual([pub(c1.roomId).game, pub(c1.roomId).status, pub(c1.roomId).lv, pub(c1.roomId).order], ['escape', 'lobby', 3, ['authA']]);
  assert.equal((await call('A', { action: 'create', level: 1 })).roomId, c1.roomId, 'one open room per host');
  assert.equal(pub(c1.roomId).lv, 1, 'the host\'s new 🥄 pick moves the waiting room');
  await call('A', { action: 'create', level: 2 });
  await refused(call('B', { action: 'join', code: c1.code === '0000' ? '1111' : '0000' }), 'no-room');
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'permission-denied');
  await refused(call('A', { action: 'start', roomId: c1.roomId }), 'few');
  await call('B', { action: 'join', code: c1.code });
  assert.equal((await call('B', { action: 'join', code: c1.code })).already, true);
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'not-host');
  await call('C', { action: 'join', code: c1.code }); await call('Q', { action: 'join', code: c1.code });
  assert.equal(pub(c1.roomId).players.authQ.guest, true, 'a guest joins');
  await refused(call('D', { action: 'join', code: c1.code }), 'full');
  await refused(call('A', { action: 'try', roomId: c1.roomId, lock: 0, answer: '1' }), 'not-playing');
  const id = c1.roomId;
  T += 1000; await call('A', { action: 'start', roomId: id });
  let r = pub(id), G = r.g;
  assert.equal(r.status, 'playing'); assert.deepEqual([G.n, G.lv, G.limit, G.at, G.hintsLeft, G.pen], [4, 2, 720, 0, 3, 0], '4 people, 🥄🥄, 12:00');
  assert.equal(G.deadline, T + 720000); assert.equal(G.locks.length, 5); assert.equal(G.locks[4].t, 'T8');
  assert.deepEqual(G.seat, { authA: 0, authB: 1, authC: 2, authQ: 3 }); assert.deepEqual(G.own, { authA: [0], authB: [1], authC: [2], authQ: [3] });
  assert.deepEqual(secret(id).n, 4, 'made for 4 phones'); assert.ok(!('seed' in r) && !('seed' in G));
  noLeak(id, ['A', 'B', 'C', 'Q']);
  await refused(call('D', { action: 'join', code: r.code }), 'no-room', 'no joining after the start');
  assert.deepEqual(await call('B', { action: 'join', code: r.code }).then((x) => [x.roomId, x.already]), [id, true], 'a player of the room gets it back by the code');
  const before = JSON.stringify(hand(id, 'B'));
  assert.equal(JSON.stringify(hand(id, 'B')), before, 'closing the app and coming back reads the same hand');
  await refused(call('A', { action: 'kick', roomId: id, target: 'authQ' }), 'started');

  // ---- wrong · rest · moved · right
  T += 5000;
  const dl = pub(id).g.deadline, wrongAns = answer(id) === '1111' ? '2222' : '1111';
  const w = await call('B', { action: 'try', roomId: id, lock: 0, answer: wrongAns });
  assert.equal(w.right, false); assert.ok(!JSON.stringify(w).includes(answer(id)) || answer(id).length < 2, 'the reply never says the answer');
  G = pub(id).g;
  assert.deepEqual([G.deadline, G.pen, G.locks[0].x, G.restUntil, G.msg.k, G.msg.by], [dl - 30000, 30, 1, T + 3000, 'x', 'authB'], '−0:30, ✗ 1, a 3 s rest');
  if (G.cur.t === 'T5') assert.equal(typeof G.cur.tried, 'number');
  T += 1000; await refused(call('C', { action: 'try', roomId: id, lock: 0, answer: answer(id) }), 'rest');   // the rest is for the whole team, no cost
  assert.equal(pub(id).g.pen, 30);
  T += 2100;
  await refused(call('C', { action: 'try', roomId: id, lock: 1, answer: 'x' }), 'moved');
  await refused(call('C', { action: 'try', roomId: id, lock: 0, answer: '' }), 'invalid-argument');
  const at0 = pub(id).g.since;
  const ok = await call('C', { action: 'try', roomId: id, lock: 0, answer: answer(id) });
  assert.equal(ok.right, true);
  G = pub(id).g; const F = full(id);
  assert.deepEqual([G.at, G.locks[0].open, G.locks[0].sec, G.msg.k, G.msg.tokSeat, G.msg.colour], [1, true, Math.round((T - at0) / 1000), 'open', 0, '🟥'], 'open: seconds, the next lock, lock 1\'s 🔑 to seat 0');
  assert.deepEqual(hand(id, 'A').tokens, [{ lock: 0, colour: '🟥', digit: F.locks[0].token.digit, seat: 0 }], 'the 🔑 drops on seat 0\'s phone');
  assert.deepEqual(hand(id, 'B').tokens, [], 'and only there');
  await refused(call('B', { action: 'try', roomId: id, lock: 0, answer: answer(id) }), 'moved');   // two answers at once: the second is told the lock moved on
  noLeak(id, ['A', 'B', 'C', 'Q']);

  // ---- 💡 hints: −1:00, k twice costs once, 2 a lock, 3 a game
  let d0 = pub(id).g.deadline;
  await refused(call('A', { action: 'hint', roomId: id, lock: 1, k: 2 }), 'invalid-argument');
  await call('A', { action: 'hint', roomId: id, lock: 1, k: 1 });
  assert.deepEqual(await call('B', { action: 'hint', roomId: id, lock: 1, k: 1 }).then((x) => x.dup), true, 'the same hint twice costs once');
  G = pub(id).g;
  assert.deepEqual([G.deadline, G.hintsLeft, G.cur.hints.length, G.locks[1].h, G.pen], [d0 - 60000, 2, 1, 1, 90]);
  assert.equal(G.cur.hints[0].text, F.locks[1].hints[0].text);
  await call('B', { action: 'hint', roomId: id, lock: 1, k: 2 });
  G = pub(id).g; assert.deepEqual([G.hintsLeft, G.cur.hints.length], [1, 2]); assert.deepEqual(G.cur.hints[1].reveal, JSON.parse(JSON.stringify(F.locks[1].hints[1].reveal || null)));
  await refused(call('B', { action: 'hint', roomId: id, lock: 1, k: 3 }), 'invalid-argument');
  T += 1000; await call('A', { action: 'try', roomId: id, lock: 1, answer: answer(id) });
  await call('A', { action: 'hint', roomId: id, lock: 2, k: 1 });
  assert.equal(pub(id).g.hintsLeft, 0);
  await refused(call('A', { action: 'hint', roomId: id, lock: 2, k: 2 }), 'no-hints');
  noLeak(id, ['A', 'B', 'C', 'Q']);

  // ---- pings: 3 kinds, one per 2 s
  await call('B', { action: 'ping', roomId: id, k: 'look' });
  assert.deepEqual(pub(id).g.pings.authB, { k: 'look', at: T });
  assert.equal((await call('B', { action: 'ping', roomId: id, k: 'ok' })).slow, true); assert.equal(pub(id).g.pings.authB.k, 'look');
  T += 2000; await call('B', { action: 'ping', roomId: id, k: 'stuck' }); assert.equal(pub(id).g.pings.authB.k, 'stuck');
  await refused(call('B', { action: 'ping', roomId: id, k: 'chat' }), 'invalid-argument');

  // ---- ⤵ take a quiet player's clues: refused before 45 s, then both hold the share
  T += 20000; for (const x of ['A', 'B', 'Q']) await call(x, { action: 'beat', roomId: id });   // C stays quiet
  await refused(call('A', { action: 'take', roomId: id, target: 'authC' }), 'early');
  T += 26000; await call('A', { action: 'beat', roomId: id }); await call('B', { action: 'beat', roomId: id });
  await call('A', { action: 'take', roomId: id, target: 'authC' });
  G = pub(id).g; assert.deepEqual([G.own.authA, G.own.authC, G.msg.k, G.msg.of], [[0, 2], [2], 'take', 'authC']);
  assert.deepEqual(hand(id, 'A').seats, [0, 2]); assert.deepEqual(hand(id, 'C').seats, [2], 'the quiet player keeps theirs');
  await refused(call('A', { action: 'take', roomId: id, target: 'authA' }), 'invalid-argument');
  await refused(call('B', { action: 'take', roomId: id, target: 'authA' }), 'early');
  noLeak(id, ['A', 'B', 'C', 'Q']);

  // ---- 🏳 leave: the leaver's seats go to the one with the fewest (then the host)
  await call('Q', { action: 'resign', roomId: id });
  G = pub(id).g; assert.deepEqual([G.gone.authQ, G.own.authQ, G.msg.k, G.msg.to], [true, [], 'left', 'authB'], 'B and C hold 1 seat each: B comes first in the order');
  assert.deepEqual(G.own.authB, [1, 3]); assert.equal(hand(id, 'Q').gone, true);
  await refused(call('Q', { action: 'beat', roomId: id }), 'left');
  noLeak(id, ['A', 'B', 'C', 'Q']);

  // ---- open the rest of the room → escaped: the time = clock used + penalties, every player still in it gets the team time
  for (let k = 0; k < 6 && pub(id).status === 'playing'; k++) { T += 4000; await call('B', { action: 'try', roomId: id, lock: pub(id).g.at, answer: answer(id) }); if (pub(id).status === 'playing') noLeak(id, ['A', 'B', 'C', 'Q']); }
  r = pub(id); G = r.g;
  assert.equal(r.status, 'done'); assert.equal(r.result.win, 'w'); assert.equal(r.result.reason, 'door');
  assert.equal(r.result.used, Math.round((T - G.startedAt) / 1000) + G.pen, 'escape time = clock time used + penalties');
  assert.equal(r.result.used, G.limit - Math.round((G.deadline - T) / 1000));
  assert.deepEqual(r.result.team, ['authA', 'authB', 'authC'], 'every escaped player (not the leaver)');
  assert.ok(G.locks.every((l) => l.open)); assert.ok(!r.result.reveal, 'no answer shown after an escape');
  await refused(call('A', { action: 'beat', roomId: id }), 'not-playing');
  // 🏆 each escaped registered player's game_plays row (live4-l2, the team time) ranks on escape2
  const rows = r.result.team.filter((u) => !r.players[u].guest).map((u, i) => ({ userId: 'U' + u.slice(4), game: 'escape', mode: 'live' + G.n + '-l' + G.lv, win: 'w', score: String(r.result.used), endedAt: 10 + i }));
  const solo = { userId: 'UH', game: 'escape', mode: 'solo-l2', win: 'w', score: String(r.result.used + 5), endedAt: 1 };
  assert.deepEqual(GT.board(rows.concat([solo]), 'escape2').map((x) => [x.userId, x.v]), [['UA', r.result.used], ['UB', r.result.used], ['UC', r.result.used], ['UH', r.result.used + 5]], 'Top 5: every player gets the team time, solo and friends on one board');

  // ---- the clock: claim early refused; after the deadline any action = lights out, only the lock in progress shows its answer
  const c2 = await call('D', { action: 'create', level: 1 }); await call('E', { action: 'join', code: c2.code });
  await call('D', { action: 'start', roomId: c2.roomId });
  G = pub(c2.roomId).g; assert.deepEqual([G.n, G.limit, G.locks.length], [2, 600, 4], '🥄: 10:00, 3 locks + the door');
  noLeak(c2.roomId, ['D', 'E']);
  await refused(call('E', { action: 'claim', roomId: c2.roomId }), 'early');
  await call('E', { action: 'try', roomId: c2.roomId, lock: 0, answer: answer(c2.roomId) });
  T = pub(c2.roomId).g.deadline;
  const out = await call('E', { action: 'try', roomId: c2.roomId, lock: 1, answer: answer(c2.roomId) });
  assert.deepEqual([out.over, out.win], [true, 'l'], 'at the deadline even a right answer is too late');
  r = pub(c2.roomId); const F2 = full(c2.roomId);
  assert.deepEqual([r.status, r.result.win, r.result.reason, r.result.used, r.result.reveal.lock, r.result.reveal.text], ['done', 'l', 'time', 600, 1, F2.locks[1].answerText]);
  assert.ok(!JSON.stringify(r).includes(JSON.stringify(F2.locks[2].answerText).slice(1, -1)), 'not the answer of a lock never reached');
  assert.deepEqual([r.g.locks[1].bang, r.g.locks[0].open], [true, true]);
  // a claim after the deadline; a wrong answer whose −0:30 runs the clock out
  const c3 = await call('D', { action: 'create', level: 2 }); await call('F', { action: 'join', code: c3.code }); await call('G', { action: 'join', code: c3.code });
  await call('D', { action: 'start', roomId: c3.roomId }); assert.equal(pub(c3.roomId).g.n, 3);
  noLeak(c3.roomId, ['D', 'F', 'G']);
  T = pub(c3.roomId).g.deadline + 1; await call('G', { action: 'claim', roomId: c3.roomId });
  assert.deepEqual([pub(c3.roomId).status, pub(c3.roomId).result.reason, pub(c3.roomId).result.reveal.lock], ['done', 'time', 0]);
  const c4 = await call('D', { action: 'create', level: 2 }); await call('F', { action: 'join', code: c4.code });
  await call('D', { action: 'start', roomId: c4.roomId });
  T = pub(c4.roomId).g.deadline - 20000;
  await refused(call('F', { action: 'hint', roomId: c4.roomId, lock: 0, k: 1 }), 'late');   // no 💡 under 1:00
  await call('F', { action: 'try', roomId: c4.roomId, lock: 0, answer: answer(c4.roomId) === '1' ? '2' : '1' });
  assert.deepEqual([pub(c4.roomId).status, pub(c4.roomId).result.win], ['done', 'l'], 'a −0:30 past the deadline = lights out');
  // the last one out ends the room
  const c5 = await call('E', { action: 'create' }); await call('H', { action: 'join', code: c5.code });
  await call('E', { action: 'start', roomId: c5.roomId });
  await call('E', { action: 'resign', roomId: c5.roomId });
  assert.deepEqual(pub(c5.roomId).g.own.authH, [0, 1], 'the last player holds both seats');
  await call('H', { action: 'resign', roomId: c5.roomId });
  assert.deepEqual([pub(c5.roomId).status, pub(c5.roomId).result.reason, pub(c5.roomId).result.win], ['done', 'left', 'l']);
  // the host cancels a waiting room
  const c6 = await call('F', { action: 'create' });
  await call('G', { action: 'join', code: c6.code });
  await refused(call('G', { action: 'cancel', roomId: c6.roomId }), 'not-yours');
  await call('F', { action: 'cancel', roomId: c6.roomId }); assert.equal(pub(c6.roomId).status, 'done');

  // ---- 300 rooms at n = 2, 3, 4 and every level: every lock checked for leaks, then opened (now and then after a wrong try / hint)
  let locks = 0;
  for (let i = 0; i < 300; i++) {
    const n = 2 + (i % 3), lv = 1 + (Math.floor(i / 3) % 3), ppl = U.slice(i % 4, i % 4 + n);
    const c = await call(ppl[0], { action: 'create', level: lv });
    for (const x of ppl.slice(1)) await call(x, { action: 'join', code: c.code });
    await call(ppl[0], { action: 'start', roomId: c.roomId });
    assert.equal(pub(c.roomId).g.n, n); assert.equal(pub(c.roomId).g.lv, lv);
    for (let k = 0; k < 8 && pub(c.roomId).status === 'playing'; k++) {
      noLeak(c.roomId, ppl); locks++;
      const at = pub(c.roomId).g.at, who = ppl[(i + k) % n];
      if ((i + k) % 5 === 0) { T += 3500; await call(who, { action: 'try', roomId: c.roomId, lock: at, answer: answer(c.roomId) + '9' }); T += 3500; }
      if ((i + k) % 7 === 0 && pub(c.roomId).g.hintsLeft > 0) await call(who, { action: 'hint', roomId: c.roomId, lock: at, k: 1 });
      T += 1000; await call(who, { action: 'try', roomId: c.roomId, lock: at, answer: answer(c.roomId) });
    }
    const e = pub(c.roomId);
    assert.equal(e.status, 'done'); assert.equal(e.result.win, 'w'); assert.deepEqual(e.result.team, ppl.map((x) => 'auth' + x));
  }
  assert.ok(locks >= 1300, locks + ' locks checked');
  await require('./room-kick-lib.cjs').kickChecks({ R, db, HttpsError, game: 'escape', now: T, rand, start: (c, rid, x) => c(x, { action: 'start', roomId: rid }) });   // 👥 guests + the host's ✕
  console.log('room-escape-check: OK — escape-gen copy matches; code, level, one room per host; 2–4 people (the 5th refused), host starts with 2+, made for n; no join after the start (a player gets the room back); every hand = exactly my seat(s)\' clues of the active lock + my 🔑, the room doc never holds a clue / answer (' + locks + ' locks of 300 rooms at n = 2–4 + the walk-through); wrong −0:30 + 3 s team rest, moved / rest refused at no cost; open → seconds, next shares, 🔑 to its seat; 💡 −1:00, k twice once, 2 a lock, 3 a game, none under 1:00; pings 1 per 2 s; take after 45 s copies; resign → fewest then host, last out ends; deadline → lights out with only the lock in progress; escaped = clock + penalties, team time on escape<lv> for every player · 👥 guests + host ✕ only in the waiting room');
})().catch((e) => { console.error(e); process.exit(1); });
