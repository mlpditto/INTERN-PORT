// 🔒 2026-12-16: the three notify callables the intern page calls took any doc id from any sign-in, as often as it liked —
// each call a LINE push (monthly quota) and a Telegram line. functions/notify-once.js on a fake Firestore, then the REAL
// notifyQuizSubmitted body in a vm: a stranger's call and a repeated call send nothing; the owner's first call sends as before.
//   node scripts/notify-once-check.cjs
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const N = require('../functions/notify-once');
const backend = fs.readFileSync('functions/index.js', 'utf8');

// a Firestore with just what the code uses: doc().get() and doc().create()
function fakeDb(seed) {
    const data = new Map(Object.entries(seed || {}));
    return { data, failCreate: null, collection(c) { const self = this; return { doc: (id) => ({
        get: async () => ({ exists: data.has(c + '/' + id), data: () => data.get(c + '/' + id) }),
        create: async (d) => { if (self.failCreate) throw self.failCreate; if (data.has(c + '/' + id)) throw Object.assign(new Error('exists'), { code: 6 }); data.set(c + '/' + id, d); }
    }) }; } };
}
const anon = (uid) => ({ auth: { uid, token: { firebase: { sign_in_provider: 'anonymous' } } } });

(async () => {
    // ---------- 1. notify-once.js ----------
    let db = fakeDb({
        'user_auth_links/proven': { effectiveUserId: 'Uhonest', verified: true, verifiedUserId: 'Uhonest' },
        'user_auth_links/unproven': { effectiveUserId: 'Uhonest' },
        'user_auth_links/forged': { effectiveUserId: 'Uvictim', verified: true, verifiedUserId: 'Uother' }
    });
    assert.equal(await N.callerIs(db, anon('proven'), 'Uhonest'), true, 'a proven link is its user');
    assert.equal(await N.callerIs(db, anon('Uself'), 'Uself'), true, 'own uid');
    assert.equal(await N.callerIs(db, anon('proven'), 'Uvictim'), false, 'not someone else');
    assert.equal(await N.callerIs(db, anon('unproven'), 'Uhonest'), false, 'an unproven link is nobody');
    assert.equal(await N.callerIs(db, anon('forged'), 'Uvictim'), false, 'verified for another user does not count');
    assert.equal(await N.callerIs(db, anon('nolink'), 'Uhonest'), false, 'no link');
    assert.equal(await N.callerIs(db, { auth: null }, 'Uhonest'), false);
    assert.equal(await N.callerIs(db, anon('proven'), ''), false, 'no userId');
    assert.deepEqual([await N.firstTime(db, 'case_c1'), await N.firstTime(db, 'case_c1'), await N.firstTime(db, 'case_c2')], [true, false, true], 'once per key');
    assert.ok(db.data.has('notify_once/case_c1'));
    assert.equal(await N.firstTime(db, 'a/b'), true); assert.ok(db.data.has('notify_once/a_b'), 'a slash cannot make a sub-path');
    db.failCreate = new Error('unavailable');
    assert.equal(await N.firstTime(db, 'case_c9'), true, 'a Firestore failure does not swallow the notification');

    // ---------- 2. each callable checks before it sends ----------
    const body = (name) => { const a = backend.indexOf(`exports.${name} = onCall(`); assert.ok(a >= 0, name); return backend.slice(a, backend.indexOf('\n});', a) + 4); };
    const before = (src, guard, send) => { const g = src.indexOf(guard), s = src.indexOf(send); assert.ok(g > 0 && s > g, `${guard} comes before ${send}`); };
    before(body('notifyAdminOnNewCase'), "notifyOnce.firstTime(admin.firestore(), 'case_' + caseDocId)", 'axios.post(');
    before(body('notifyAdminOnNewCase'), 'caseData.authUid !== request.auth.uid', 'notifyOnce.firstTime(');
    before(body('notifyAdminOnNewProduct'), "notifyOnce.firstTime(admin.firestore(), 'product_' + productDocId)", 'resolveLineTargets(');
    before(body('notifyAdminOnNewProduct'), 'p.authUid !== request.auth.uid', 'notifyOnce.firstTime(');
    new vm.Script(backend, { filename: 'functions/index.js' });   // the whole file still parses (the product body is not run below)
    assert.ok(backend.includes("const notifyOnce = require('./notify-once');"), 'index.js loads the helper');
    const quizSrc = body('notifyQuizSubmitted');
    before(quizSrc, 'notifyOnce.callerIs(db, request, userId)', 'notifyOnce.firstTime(db, `quiz_${attemptId}_${submittedAt}`)');
    before(quizSrc, 'notifyOnce.firstTime(db, `quiz_', 'pushQuizScoreToIntern({');
    before(quizSrc, 'notifyOnce.firstTime(db, `quiz_', 'sendTelegram(');
    assert.ok(!/match \/notify_once\//.test(fs.readFileSync('firestore.rules', 'utf8')), 'notify_once has no client rule: server only');

    // ---------- 3. the REAL notifyQuizSubmitted ----------
    const ts = (ms) => ({ toMillis: () => ms });
    db = fakeDb({
        'user_auth_links/proven': { effectiveUserId: 'Uhonest', verified: true, verifiedUserId: 'Uhonest' },
        'quizzes/q1': { title: 'Quiz one' },
        'quiz_attempts/q1_Uhonest': { correctCount: 3, totalQuestions: 5, timestamp: ts(1000) },
        'users/Uhonest': { displayName: 'Honest' }
    });
    let scores = [], tg = [];
    const ctx = {
        exports: {}, console: { log() {}, warn() {}, error() {} }, process: { env: { LINE_CHANNEL_ACCESS_TOKEN: 't' } },
        onCall: (opts, fn) => fn, HttpsError: class extends Error { constructor(code, msg) { super(msg); this.code = code; } },
        admin: { firestore: () => db }, TG_SECRETS: [], QUIZ_SUBMIT_LINE_PUSH: false, notifyOnce: N,
        isAdminToken: (t) => !!t && t.admin === true,
        splitAttemptId: (id) => { const i = String(id).indexOf('_'); return i <= 0 ? { quizId: '', userId: '' } : { quizId: id.slice(0, i), userId: id.slice(i + 1) }; },
        pushQuizScoreToIntern: async (o) => { scores.push(o.attemptId); return { pushed: true }; },
        sendTelegram: async (tag, text) => { tg.push(text); return { ok: true }; },
        resolveLineTargets: () => [], pushLineFlex: async () => []
    };
    vm.createContext(ctx); vm.runInContext(quizSrc, ctx);
    const fn = ctx.exports.notifyQuizSubmitted, call = (req) => fn(Object.assign({ data: { attemptId: 'q1_Uhonest' } }, req));
    let r = await call(anon('stranger'));
    assert.deepEqual([r.skipped, r.reason, scores.length, tg.length], [true, 'not-owner', 0, 0], 'a stranger sends nothing');
    r = await call(anon('proven'));
    assert.deepEqual([r.reason, scores, tg], ['line-off', ['q1_Uhonest'], ['✅ Honest · Quiz one']], 'the owner: score push + Telegram, as before');
    r = await call(anon('proven'));
    assert.deepEqual([r.skipped, r.reason, scores.length, tg.length], [true, 'already-notified', 1, 1], 'a repeat sends nothing');
    db.data.set('quiz_attempts/q1_Uhonest', { correctCount: 4, totalQuestions: 5, timestamp: ts(2000) });
    r = await call(anon('proven'));
    assert.deepEqual([r.reason, scores.length, tg.length], ['line-off', 2, 2], 'a new submission (new timestamp) is announced again');
    r = await call({ auth: { uid: 'adm', token: { admin: true } } });
    assert.deepEqual([r.reason, scores.length], ['already-notified', 2], 'an admin passes the owner check, not the once check');
    console.log('PASS: notify-once — the intern-called notify callables send for the doc\'s own user (or an admin) only, once per case / product / quiz submission');
})().catch((e) => { console.error(e); process.exit(1); });
