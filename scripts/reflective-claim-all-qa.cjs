// V101.208: claimReflectivePoints takes one id OR many — ONE transaction: a log update + a checkin_logs row per entry, a single score increment for the sum.
// V101.415 🪙 award-server: the page asks awardAct('claimReflective', { logIds }); functions/award-act.js reads adminBonus from the
// reflective_logs docs (not the page's cache) and writes it all. Here the REAL page function runs against the REAL server handler on a tiny
// in-memory Firestore.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const A = require(path.join(__dirname, '..', 'functions', 'award-act.js'));
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
const i = html.indexOf('async function claimReflectivePoints(idOrIds) {'); assert.ok(i > 0, 'new signature');
const src = html.slice(i, html.indexOf('function checkExpiry()', i));
assert.ok(!/increment|batch\(|runTransaction/.test(src), 'the page writes nothing itself');

class HttpsError extends Error { constructor(c, m, d) { super(m); this.code = c; this.details = d; } }
const run = async (ids, logs, dbLogs) => {
    const store = new Map(), ops = [], alerts = []; let txs = 0;
    store.set('user_auth_links/a1', { effectiveUserId: 'U1', verified: true, verifiedUserId: 'U1' }); store.set('users/U1', { createdAt: 1, score: 0 });
    (dbLogs || logs).forEach(l => store.set('reflective_logs/' + l.id, Object.assign({ userId: 'U1' }, l)));
    const ref = p => ({ id: p.split('/').pop(), p, get: async () => ({ id: p.split('/').pop(), ref: ref(p), exists: store.has(p), data: () => JSON.parse(JSON.stringify(store.get(p))) }) });
    const db = { collection: c => ({ doc: id => ref(c + '/' + id) }), runTransaction: async fn => { txs++; return fn({ get: r => r.get(), update: (r, d) => ops.push(['update', r.p, d]), set: (r, d) => ops.push(['set', r.p, d]) }); } };
    const FieldValue = { serverTimestamp: () => 'TS', increment: n => ({ inc: n }) };
    const awardAct = (kind, data) => A.handle({ auth: { uid: 'a1' }, data: Object.assign({}, data, { kind }) }, { db, HttpsError, FieldValue, now: Date.now() });
    const ctx = { awardAct, userId: 'U1', alert: m => alerts.push(m), document: { getElementById: () => null }, console, window: { myReflectiveLogsCache: logs } };
    vm.createContext(ctx); vm.runInContext(src + '; this.claim = claimReflectivePoints;', ctx);
    await ctx.claim(ids);
    return { ops, alerts, txs };
};
const L = (id, b, o) => Object.assign({ id, adminBonus: b, adminComment: 'nice', pointsClaimed: false }, o || {});
(async () => {
    // one id (the per-entry 🎁 รับ pill and the modal button)
    let r = await run('a', [L('a', 0.2), L('b', 0.1)]);
    assert.equal(r.txs, 1);
    assert.deepEqual([...r.ops.map(o => o[0] + ' ' + o[1])], ['update reflective_logs/a', 'set checkin_logs/reflective_bonus_a', 'set users/U1']);
    assert.deepEqual(JSON.parse(JSON.stringify(r.ops[2][2])), { score: { inc: 0.2 } }); assert.equal(r.ops[0][2].pointsClaimed, true); assert.equal(r.ops[1][2].amount, 0.2);
    assert.deepEqual([...r.alerts], ['✨ +0.2 points claimed']);
    // many (รับทั้งหมด): one transaction, the score bumped ONCE by the sum (no float drift), each entry marked + logged
    r = await run(['a', 'b', 'c'], [L('a', 0.2), L('b', 0.1), L('c', 0.1)]);
    assert.equal(r.txs, 1);
    assert.deepEqual(r.ops.filter(o => o[1] === 'users/U1').map(o => JSON.parse(JSON.stringify(o[2]))), [{ score: { inc: 0.4 } }], 'one increment for 0.2 + 0.1 + 0.1');
    assert.equal(r.ops.filter(o => o[1].startsWith('reflective_logs/')).length, 3); assert.equal(r.ops.filter(o => o[1].startsWith('checkin_logs/')).length, 3);
    assert.deepEqual([...r.alerts], ['✨ +0.4 points claimed']);
    // an already-collected entry is skipped, never counted twice; nothing left → says so and writes nothing
    r = await run(['a', 'b'], [L('a', 0.2, { pointsClaimed: true }), L('b', 0.1)], [L('a', 0.2, { pointsClaimed: true }), L('b', 0.1)]);
    assert.deepEqual(r.ops.filter(o => o[1] === 'users/U1').map(o => JSON.parse(JSON.stringify(o[2]))), [{ score: { inc: 0.1 } }]);
    r = await run('a', [L('a', 0.2, { pointsClaimed: true })]);
    assert.deepEqual([r.txs, [...r.alerts]], [0, ['Points already claimed.']]);
    // the page's cache is stale (says unclaimed) but the DB says claimed → the server pays nothing and the page says so
    r = await run('a', [L('a', 0.2)], [L('a', 0.2, { pointsClaimed: true })]);
    assert.deepEqual([r.ops.length, [...r.alerts]], [0, ['Points already claimed.']]);
    // the cache says 5 but the doc says 0.3 → 0.3 is paid
    r = await run('a', [L('a', 5)], [L('a', 0.3)]);
    assert.deepEqual([JSON.parse(JSON.stringify(r.ops.find(o => o[1] === 'users/U1')[2])), [...r.alerts]], [{ score: { inc: 0.3 } }, ['✨ +0.3 points claimed']]);
    // an unknown id → refresh message, nothing written
    r = await run(['zzz'], [L('a', 0.2)]);
    assert.deepEqual([r.txs, r.alerts.length], [0, 1]);
    console.log('PASS: claimReflectivePoints — one id or many in ONE server transaction, a single score increment for the sum read from reflective_logs, claimed entries skipped, nothing written when nothing is left.');
})().catch(e => { console.error(e); process.exitCode = 1; });
