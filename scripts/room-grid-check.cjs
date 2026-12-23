// ♟ Blind Grid with a friend (docs/features/blind-grid-room.md) — functions/room-grid.js through the roomAct callable on an in-memory
// Firestore, no network. One block a rule of the doc; every assert message starts with "rule N:" and quotes the rule it proves.
// Also: functions/grid-rules.js is the same file as public/grid-rules.js; then 👥 room-kick-lib (guests, the host's ✕, 2 seats).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'functions', 'room-act.js'));
const RG = require(path.join(root, 'functions', 'room-grid.js'));
const GR = require(path.join(root, 'public', 'grid-rules.js'));
const { kickChecks } = require('./room-kick-lib.cjs');
assert.equal(fs.readFileSync(path.join(root, 'functions', 'grid-rules.js'), 'utf8').replace(/\r/g, ''), fs.readFileSync(path.join(root, 'public', 'grid-rules.js'), 'utf8').replace(/\r/g, ''), 'functions/grid-rules.js = public/grid-rules.js (copy it after a change)');
assert.deepEqual([RG.SEATS, RG.TURN_MS, RG.SHOW_MS], [2, 20000, 1700], '2 seats · 20 s a round · a 1.7 s flip');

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
  // transactions run one after another (Firestore retries a transaction whose reads changed, so the outcome is the same as in turn)
  let line = Promise.resolve();
  const runTransaction = (fn) => { const run = line.then(async () => { const w = []; const tx = { get: (r) => r.get(), set: (r, v) => w.push(() => r.set(v)), update: (r, v) => w.push(() => r.update(v)) }; const out = await fn(tx); for (const f of w) await f(); return out; }); line = run.catch(() => {}); return run; };
  return { collection: (n) => colRef(n), runTransaction, store };
}
class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
/** Firestore refuses an array directly inside an array, and undefined */
function sound(v, where) { if (Array.isArray(v)) v.forEach((x) => { assert.ok(!Array.isArray(x), 'an array inside an array at ' + where); sound(x, where); }); else if (v && typeof v === 'object') Object.keys(v).forEach((k) => { assert.notEqual(v[k], undefined, 'undefined at ' + where + '.' + k); sound(v[k], where + '.' + k); }); }

(async () => {
  const db = fakeDb();
  ['A', 'B', 'C', 'D', 'E', 'F'].forEach((x) => { db.store.set('user_auth_links/auth' + x, { effectiveUserId: 'U' + x, verified: true, verifiedUserId: 'U' + x }); db.store.set('users/U' + x, { nickName: 'N' + x }); });
  db.store.set('user_auth_links/authQ', { effectiveUserId: 'UQ', verified: true, verifiedUserId: 'UQ', displayName: 'Guesty' });   // a guest: a LINE link, no users doc
  let T = 1e12, seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const call = (x, data) => R.handle({ auth: { uid: 'auth' + x }, data: Object.assign({ game: 'grid' }, data) }, { db, HttpsError, now: T, rand });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c); return e; } assert.fail('expected ' + c); };
  const pub = (id) => db.store.get('rooms/' + id), hand = (id, x) => db.store.get('rooms/' + id + '/hand/auth' + x), secret = (id) => db.store.get('rooms/' + id + '/secret/grid');
  const empty = (id) => pub(id).g.board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  /** a started room of A (host) and B */
  async function duel(h, f) {
    h = h || 'A'; f = f || 'B';
    const c = await call(h, { action: 'create' }); await call(f, { action: 'join', code: c.code }); await call(h, { action: 'start', roomId: c.roomId });
    return c.roomId;
  }
  /** nothing in what a player may read tells the other side's square or 🛡 before the flip (rule 9) */
  function noLeak(id) {
    const r = pub(id), S = secret(id);
    sound(r, 'room'); sound(hand(id, 'A'), 'hand'); sound(S, 'secret');
    if (r.status !== 'playing' || r.g.phase !== 'pick') return;
    const json = JSON.stringify(r);
    assert.ok(!/"picks"|"backup"|"rs"/.test(json), 'rule 9: "ช่องสำรอง ช่องที่ Seal และโล่ของแต่ละฝั่ง … อยู่ในเอกสารลับของกรรมการ" — the room doc has no picks, backups or random state');
    r.order.forEach((u, s) => {
      const hd = db.store.get('rooms/' + id + '/hand/' + u);
      assert.deepEqual(Object.keys(hd).sort(), ['backup', 'pick', 'round', 'seat'], 'rule 9: the hand holds my seat, round, pick, backup only');
      assert.equal(hd.seat, s);
      const p = S.picks[s], b = S.backup[s];
      assert.deepEqual(hd.pick, p ? { sq: p.sq, sh: !!p.sh } : null, 'rule 9: "ส่งเฉพาะเจ้าของที่นั่ง" — my hand holds my own seal');
      assert.equal(hd.backup, b ? b.sq : null, 'rule 9: my hand holds my own backup square');
    });
  }

  // ---- rule 1: LINE identity, a 4-digit string code (leading 0 kept), grid rooms only ------------------------------------------
  const zero = () => 0.01;   // code '0000'
  const z = await R.handle({ auth: { uid: 'authC' }, data: { game: 'grid', action: 'create' } }, { db, HttpsError, now: T, rand: zero });
  assert.equal(z.code, '0000', 'rule 1: "รหัสเชิญเป็นสตริงสี่หลัก เก็บศูนย์นำหน้า"');
  assert.equal(typeof z.now, 'number', 'every reply carries the server time');
  assert.equal((await call('D', { action: 'join', code: '0000' })).roomId, z.roomId, 'rule 1: the code 0000 joins as a string');
  db.store.set('rooms/esc0000', { game: 'escape', code: '0777', status: 'lobby', order: ['authE'], authUids: ['authE'], players: {} });
  await refused(call('D', { action: 'join', code: '0777' }), 'no-room');   // rule 1: "รหัสเชิญพาเข้าห้องเกม grid เท่านั้น"
  await refused(call('A', { action: 'join', code: '12' }), 'invalid-argument');
  await refused(R.handle({ auth: { uid: 'authZ' }, data: { game: 'grid', action: 'create' } }, { db, HttpsError, now: T, rand }), 'permission-denied');   // rule 1: no LINE link
  const gq = await call('Q', { action: 'create' });
  assert.equal(pub(gq.roomId).players.authQ.guest, true, 'rule 1: "รองรับสมาชิกกับแขก" — a LINE user with no users doc plays as a guest');
  await call('Q', { action: 'cancel', roomId: gq.roomId });

  // ---- rule 2: host seat 0, joiner seat 1, once a login, the third refused, members get their room back ---------------------
  const c1 = await call('A', { action: 'create' });
  assert.equal((await call('A', { action: 'create' })).roomId, c1.roomId, 'rule 2: one open room per host');
  await call('B', { action: 'join', code: c1.code });
  assert.equal((await call('B', { action: 'join', code: c1.code })).already, true, 'rule 2: "การเข้าซ้ำไม่สร้างที่นั่งใหม่"');
  assert.deepEqual(pub(c1.roomId).order, ['authA', 'authB'], 'rule 2: "คนสร้างห้องได้ที่นั่งแรก คนที่เข้าด้วยรหัสได้ที่นั่งที่สอง"');
  await refused(call('E', { action: 'join', code: c1.code }), 'full');   // rule 2: "ปฏิเสธคนที่สาม"
  assert.equal(pub(c1.roomId).order.length, 2, 'rule 2: the third person gets no seat');

  // ---- rule 3: only the host starts, with 2; a join never starts; the host's leave closes the waiting room ------------------
  assert.equal(pub(c1.roomId).status, 'lobby', 'rule 3: "การ Join ไม่เริ่มเกมให้ทันที"');
  await refused(call('B', { action: 'start', roomId: c1.roomId }), 'not-host');   // rule 3: "เจ้าของห้องเท่านั้นเริ่มเกมได้"
  const solo = await call('E', { action: 'create' });
  await refused(call('E', { action: 'start', roomId: solo.roomId }), 'few');   // rule 3: "ต้องครบสองคนจริง"
  await refused(call('B', { action: 'cancel', roomId: c1.roomId }), 'not-yours');
  const cx = await call('F', { action: 'create' }); await call('Q', { action: 'join', code: cx.code });
  await call('F', { action: 'cancel', roomId: cx.roomId });
  assert.deepEqual([pub(cx.roomId).status, pub(cx.roomId).result.reason], ['done', 'cancelled'], 'rule 3 (owner 2026-12-09): "if the host leaves the waiting room, the room closes" — not a host transfer');
  assert.equal(pub(cx.roomId).g, null, 'rule 3: "ทางออกจากห้องรอไม่ให้ผลแพ้ชนะ" — a closed waiting room has no game and no result');
  await refused(call('Q', { action: 'join', code: cx.code }), 'no-room');
  await call('E', { action: 'cancel', roomId: solo.roomId });

  // ---- rule 4: seats locked at the start; members act on their own seat; no kick mid-game ------------------------------------
  await call('A', { action: 'start', roomId: c1.roomId });
  const id = c1.roomId;
  assert.equal(pub(id).status, 'playing');
  await refused(call('A', { action: 'kick', roomId: id, target: 'authB' }), 'started');   // rule 4: "ไม่มีการเตะผู้เล่นระหว่างเกม"
  await refused(call('E', { action: 'join', code: c1.code }), 'no-room');   // no joining after the start
  assert.equal((await call('B', { action: 'join', code: c1.code })).roomId, id, 'rule 2: "ผู้ที่เป็นสมาชิกเดิมเปิดสถานะล่าสุดของห้องได้" — a member gets the playing room back with the code');
  await refused(call('E', { action: 'seal', roomId: id, round: 1, sq: 0 }), 'permission-denied');   // rule 4: only the two seats

  // ---- rule 5: an empty 5 × 5, 🛡 2 each, 12 rounds, the same board for both ---------------------------------------------------
  let G = pub(id).g;
  assert.deepEqual([G.n, G.rounds, G.round, G.shields, G.board.length, G.board.every((v) => v === 0)], [5, 12, 1, [2, 2], 25, true], 'rule 5: "เริ่มบนกระดานว่าง 5×5 ฝั่งละ 2 โล่ เล่น 12 รอบ"');
  assert.deepEqual([hand(id, 'A').seat, hand(id, 'B').seat], [0, 1], 'rule 5: one shared board — seat 0 = value 1, seat 1 = value 2; only the colours change by viewer');
  noLeak(id);

  // ---- rule 6: 20 s on the server clock; claim before the deadline refused; claim at it moves on ---------------------------
  assert.equal(G.deadline, T + 20000, 'rule 6: "เซิร์ฟเวอร์กำหนดเวลาเลือก 20 วินาที ต่อรอบ"');
  await call('A', { action: 'draft', roomId: id, round: 1, sq: 3, seq: 1 });
  assert.equal(pub(id).g.deadline, T + 20000, 'rule 6: "ไม่เลื่อนเส้นตายจากการแตะหรือ Seal ครั้งแรก" (a tap)');
  await refused(call('B', { action: 'claim', roomId: id }), 'early');   // rule 6: "กรรมการปฏิเสธ Claim ก่อนถึงเวลา"

  // ---- rule 7: seal checks round, empty square, 🛡; once a round; the same seal again = the same answer, a different one refused
  await refused(call('A', { action: 'seal', roomId: id, round: 2, sq: 4 }), 'moved');   // rule 7: "เลขรอบตรง"
  await refused(call('A', { action: 'seal', roomId: id, round: 1, sq: 25 }), 'invalid-argument');
  await call('A', { action: 'seal', roomId: id, round: 1, sq: 12, sh: true });
  assert.equal(pub(id).g.deadline, T + 20000, 'rule 6: "ไม่เลื่อนเส้นตายจากการ … Seal ครั้งแรก"');
  assert.deepEqual(pub(id).g.sealed, [true, false], 'rule 9: "สถานะ Seal" is public');
  assert.deepEqual(pub(id).g.shields, [2, 2], 'rule 9: "ข้อมูลโล่สาธารณะเปลี่ยนพร้อมการเปิดผลเท่านั้น"');
  noLeak(id);
  assert.equal((await call('A', { action: 'seal', roomId: id, round: 1, sq: 12, sh: true })).dup, true, 'rule 7: "ส่งซ้ำคืนผลเดิมโดยไม่หักโล่เพิ่ม"');
  await refused(call('A', { action: 'seal', roomId: id, round: 1, sq: 13 }), 'sealed');   // rule 7: "คำสั่งต่างจาก Seal ที่รับแล้วต้องปฏิเสธ"
  await refused(call('A', { action: 'seal', roomId: id, round: 1, sq: 12, sh: false }), 'sealed');
  const rep = await call('B', { action: 'seal', roomId: id, round: 1, sq: 12 });   // both on C3: only A used 🛡 → A takes it
  assert.ok(!('sq' in rep) && !('last' in rep), 'rule 9: "ผลตอบจากคำขอ … ไม่เผยตัวเลือกคู่แข่ง"');
  G = pub(id).g;
  assert.deepEqual([G.board[12], G.shields, G.last.out, G.phase], [1, [1, 2], ['s', 'x'], 'show'], 'rule 11: "ช่องเดียวและใช้โล่ฝ่ายเดียว ฝ่ายใช้โล่ได้ช่อง"');
  assert.deepEqual([G.round, G.showUntil], [2, T + 1700], 'rule 12: the flip shows 1.7 s from the moment both sealed');
  assert.deepEqual([hand(id, 'A').round, hand(id, 'A').pick, hand(id, 'B').pick], [2, null, null], 'rule 10: "ใช้ข้อมูลทั้งห้องและส่วนตัวที่มีเลขรอบตรงกัน" — both hands moved to round 2');
  await refused(call('A', { action: 'seal', roomId: id, round: 2, sq: 0 }), 'moved');   // the flip is on: round 2's picks open after it
  await refused(call('B', { action: 'claim', roomId: id }), 'early');
  T += 1700;
  await call('B', { action: 'claim', roomId: id });   // rule 12: "รอบถัดไป … เดินได้จากสมาชิกคนใดก็ได้"
  G = pub(id).g;
  assert.deepEqual([G.phase, G.deadline], ['pick', T + 20000], 'rule 12: the next 20 s start at the flip\'s end');

  // ---- rule 11: different squares + 🛡 spent anyway; both 🛡 on one square = 🧱; neither = 🧱 --------------------------------
  await call('A', { action: 'seal', roomId: id, round: 2, sq: 0 }); await call('B', { action: 'seal', roomId: id, round: 2, sq: 24, sh: true });
  G = pub(id).g;
  assert.deepEqual([G.board[0], G.board[24], G.shields], [1, 2, [1, 1]], 'rule 11: "คนละช่อง ได้คนละช่อง · โล่ที่ Seal สำเร็จถูกหักเมื่อเปิดผลแม้เลือกคนละช่อง"');
  T += 1700; await call('A', { action: 'claim', roomId: id });
  await call('A', { action: 'seal', roomId: id, round: 3, sq: 6, sh: true }); await call('B', { action: 'seal', roomId: id, round: 3, sq: 6, sh: true });
  G = pub(id).g;
  assert.deepEqual([G.board[6], G.shields, G.last.wall], [3, [0, 0], 6], 'rule 11: "ช่องเดียวและใช้ทั้งคู่ … เป็น 🧱"');
  await refused(Promise.resolve().then(async () => { T += 1700; await call('A', { action: 'claim', roomId: id }); return call('A', { action: 'seal', roomId: id, round: 4, sq: 7, sh: true }); }), 'bad-pick');   // rule 7: "มีโล่พอ"
  await refused(call('A', { action: 'seal', roomId: id, round: 4, sq: 6 }), 'bad-pick');   // rule 7: "ช่องว่าง" — the wall
  await call('A', { action: 'seal', roomId: id, round: 4, sq: 7 }); await call('B', { action: 'seal', roomId: id, round: 4, sq: 7 });
  assert.equal(pub(id).g.board[7], 3, 'rule 11: "ช่องเดียวและ … ไม่ใช้ทั้งคู่ เป็น 🧱"');

  // ---- rule 8: timeout = the last accepted backup (debounced taps, a late older one ignored), else random; never 🛡 -------------
  T += 1700; await call('A', { action: 'claim', roomId: id });
  db.store.set('rooms/' + id, Object.assign(pub(id), { g: Object.assign(pub(id).g, { shields: [1, 1] }) }));   // give 🛡 back to see it unspent
  await call('A', { action: 'draft', roomId: id, round: 5, sq: 20, seq: 200 });
  await call('A', { action: 'draft', roomId: id, round: 5, sq: 21, seq: 300 });
  assert.equal((await call('A', { action: 'draft', roomId: id, round: 5, sq: 22, seq: 250 })).stale, true, 'rule 8: "เพิกเฉยต่อข้อความเก่าที่มาถึงทีหลัง"');
  assert.equal(hand(id, 'A').backup, 21, 'rule 8: "กรรมการใช้ลำดับล่าสุดที่ยืนยันแล้ว"');
  noLeak(id);
  await refused(call('A', { action: 'draft', roomId: id, round: 5, sq: 6, seq: 400 }), 'invalid-argument');   // a wall is no backup
  T = pub(id).g.deadline - 1;
  await refused(call('B', { action: 'claim', roomId: id }), 'early');
  T += 1;   // exactly the deadline: rule 8 "เมื่อเวลาเท่ากับเส้นตายให้เข้ากติกาหมดเวลา"
  const late = await call('B', { action: 'seal', roomId: id, round: 5, sq: 23 });   // the room catches up (and saves it), the seal is refused
  assert.deepEqual([late.ok, late.code], [false, 'moved'], 'rule 7: "รับ Seal ได้ … เมื่อเวลาเซิร์ฟเวอร์ น้อยกว่า เส้นตาย"');
  G = pub(id).g;
  assert.equal(G.last.sq[0], 21, 'rule 8 (owner 2026-12-09): "timeout uses the last tapped cell (backup pick …)"');
  assert.deepEqual([G.last.auto, G.last.sh, G.shields], [[true, true], [false, false], [1, 1]], 'rule 8: "ทั้งสองกรณีไม่ใช้และไม่เสียโล่" — "never uses or spends a shield"');
  assert.equal(G.board[G.last.sq[1]] !== 0 || G.last.wall != null, true, 'rule 8: "หากไม่มีให้สุ่มช่องว่างบนเซิร์ฟเวอร์" — B (no backup) got a random empty square');
  assert.equal(G.showUntil, T + 1700, 'rule 12: the flip of a timed-out round starts at its deadline');

  // ---- rule 10: both phones away for many rounds → one call catches up along the old deadlines, at most 12 rounds -------------
  const before = pub(id).g.hist.length, rs0 = secret(id).rs;
  T += 1700 + 3 * 21700 + 5000;   // the flip, three whole rounds and 5 s into the next
  await call('A', { action: 'claim', roomId: id });
  G = pub(id).g;
  assert.equal(G.hist.length, before + 3, 'rule 10: "ไล่ช่วงที่เลยเวลาไปตามเส้นตายเดิม"');
  assert.deepEqual([G.phase, G.deadline], ['pick', T + 15000], 'rule 10: "ห้ามเริ่มนับเวลาเดิมใหม่" — round 9 is 5 s into its own 20 s');
  assert.notEqual(secret(id).rs, rs0, 'rule 9: "กรรมการเก็บสถานะสุ่มไว้กับตน" — the random state moves only in the secret doc');
  const snapA = JSON.stringify(pub(id).g);
  await refused(call('B', { action: 'claim', roomId: id }), 'early');
  assert.equal(JSON.stringify(pub(id).g), snapA, 'rule 10: "ห้ามเริ่มนับเวลาเดิมใหม่หรือสุ่มซ้ำสำหรับรอบที่ตัดสินแล้ว"');
  T += 12 * 22000;   // far past the end: the rest of the game runs out, never more than 12 rounds
  const out = await call('B', { action: 'claim', roomId: id });
  const end = pub(id);
  assert.equal(end.g.hist.length, 12, 'rule 10: "ในจำนวนช่วงที่จำกัดด้วย 12 รอบ"');
  assert.deepEqual([end.status, end.result.reason, out.over], ['done', 'score', true], 'rule 13: the referee writes the final result once, after round 12');
  const res = GR.result({ board: end.g.board });
  assert.deepEqual([end.result.score, end.result.total, end.result.win], [res.score, res.total, res.win], 'rule 13: "กลุ่มที่เชื่อมบน/ล่าง/ซ้าย/ขวาที่ใหญ่ที่สุด เสมอเทียบจำนวนช่องทั้งหมด"');
  assert.equal(end.result.winner, res.win === -1 ? null : end.order[res.win]);
  sound(end, 'room');
  await refused(call('A', { action: 'seal', roomId: id, round: 12, sq: 0 }), 'not-playing');
  assert.equal((await call('A', { action: 'resign', roomId: id })).over, true);
  assert.equal(pub(id).result.reason, 'score', 'rule 14: "ผลที่ตัดสินแล้วไม่ถูกแทนที่"');

  // ---- rule 13: win / lose / draw on made-up boards (the rules' own result) -----------------------------------------------------
  const b = (s) => s.replace(/\s/g, '').split('').map(Number);
  assert.equal(GR.result({ board: b('11100 22000 00000 00000 00000') }).win, 0, 'rule 13: the bigger group wins');
  assert.equal(GR.result({ board: b('11030 22020 00000 00000 00000') }).win, 1, 'rule 13: "เสมอเทียบจำนวนช่องทั้งหมด"');
  assert.equal(GR.result({ board: b('11300 22300 00000 00000 00000') }).win, -1, 'rule 13: "ยังเท่ากันเป็น 🤝 Draw"');
  assert.equal(GR.result({ board: b('10100 01000 00000 00000 00000') }).score[0], 1, 'rule 13: "แนวทแยงไม่เชื่อม"');
  assert.equal(GR.result({ board: b('13100 00000 00000 00000 00000') }).score[0], 1, 'rule 13: "กำแพงไม่นับเป็นช่องของใคร"');

  // ---- rule 11 once: both seal at the same moment → one flip (no double settle); a repeated claim changes nothing --------------
  const id2 = await duel('C', 'D');
  await Promise.all([call('C', { action: 'seal', roomId: id2, round: 1, sq: 0 }), call('D', { action: 'seal', roomId: id2, round: 1, sq: 1 })]);
  assert.equal(pub(id2).g.hist.length, 1, 'rule 11: "ทำผลครั้งเดียวแม้ทั้งสองเครื่อง Seal/Claim พร้อมกัน"');
  T += 1700;
  await call('C', { action: 'claim', roomId: id2 }); await refused(call('D', { action: 'claim', roomId: id2 }), 'early');
  assert.deepEqual([pub(id2).g.hist.length, pub(id2).g.round], [1, 2], 'rule 11: a second claim does not play another round');

  // ---- rule 14: Leave game → the leaver loses, the other wins 'left'; the pending round never shown ------------------------
  await call('C', { action: 'seal', roomId: id2, round: 2, sq: 10, sh: true });
  const board2 = JSON.stringify(pub(id2).g.board);
  await call('D', { action: 'resign', roomId: id2 });
  const r2 = pub(id2);
  assert.deepEqual([r2.status, r2.result.reason, r2.result.winner, r2.result.left, r2.result.win], ['done', 'left', 'authC', 'authD', 0], 'rule 14: "ลงแพ้แก่คนออกและชนะให้คู่แข่งด้วยเหตุ Opponent left"');
  assert.equal(JSON.stringify(r2.g.board), board2, 'rule 14: "เก็บกระดานจากรอบที่ตัดสินแล้ว"');
  assert.ok(!JSON.stringify(r2).includes('"sq":10') && r2.g.last.round === 1, 'rule 14: "พิกัดของรอบที่ค้างไม่ถูกเปิด"');
  assert.deepEqual([r2.g.phase, r2.g.deadline], ['end', 0], 'rule 14: "ปิดนาฬิกา"');
  await call('C', { action: 'resign', roomId: id2 });
  assert.equal(pub(id2).result.left, 'authD', 'rule 14: "ทั้งสองยืนยันออกพร้อมกันให้ยึดคำสั่งเปลี่ยนสถานะครั้งแรก"');
  // the last round decided by the clock before the leave → the score result stays
  const id3 = await duel('E', 'F');
  const r3 = pub(id3); r3.g.round = 12; db.store.set('rooms/' + id3, r3);
  T = r3.g.deadline + 10;
  await call('F', { action: 'resign', roomId: id3 });
  assert.equal(pub(id3).result.reason, 'score', 'rule 14: "หากรอบสุดท้ายตัดสินก่อนคำสั่งออก ให้คงผลตามคะแนน"');

  // ---- rule 15: no pts / beri from the referee; stats are the phone's (grid-online-qa.cjs) ----------------------------------
  const writes = [...db.store.keys()].filter((k) => /^(game_plays|beri|points)\//.test(k) || /^users\/U.*\//.test(k));
  assert.deepEqual(writes, [], 'rule 15: "ผลห้องไม่มี pts หรือ Beri" — the referee writes no game_plays, pts or beri');

  // ---- 👥 guests + the host's ✕, 2 seats -----------------------------------------------------------------------------------
  await kickChecks({ R, db, HttpsError, game: 'grid', now: T, rand, tag: 'grid', seats: 2, start: (as, rid) => as('H', { action: 'start', roomId: rid }) });

  console.log('room-grid-check: ok — rules 1–15 (lobby, secrecy, backup timeout, catch-up, flips, 12-round end, leave), kick lib');
})().catch((e) => { console.error(e); process.exit(1); });
