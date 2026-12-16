// 🔒 2026-12-16: callAIProxy let any sign-in (anonymous sign-in is open) run Typhoon without a limit.
// functions/ai-intern-cap.js on a fake Firestore: only a registered intern (trusted link → a users doc) gets through, DAILY calls
// per Bangkok day, per user (not per sign-in). Then the REAL callAIProxy handler in a vm: a stranger and a capped intern never
// reach the provider; a registered intern and an admin do.
//   node scripts/ai-intern-cap-check.cjs
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const C = require('../functions/ai-intern-cap');
const backend = fs.readFileSync('functions/index.js', 'utf8');

function fakeDb(seed) {
    const data = new Map(Object.entries(seed || {}));
    const snap = (k) => ({ exists: data.has(k), data: () => data.get(k) });
    const db = { data, failTx: false, collection: (c) => ({ doc: (id) => ({ key: c + '/' + id, get: async () => snap(c + '/' + id) }) }),
        runTransaction: async (fn) => { if (db.failTx) throw new Error('unavailable'); return fn({ get: async (ref) => snap(ref.key), set: (ref, d) => data.set(ref.key, Object.assign({}, data.get(ref.key), d)) }); } };
    return db;
}
const SEED = {
    'user_auth_links/proven': { effectiveUserId: 'Uintern', verified: true, verifiedUserId: 'Uintern' },
    'user_auth_links/proven2': { effectiveUserId: 'Uintern', verified: true, verifiedUserId: 'Uintern' },   // the same intern on a second device
    'user_auth_links/unproven': { effectiveUserId: 'Uintern' },
    'user_auth_links/notEnrolled': { effectiveUserId: 'Uline', verified: true, verifiedUserId: 'Uline' },   // a real LINE account with no users doc
    'user_auth_links/google': { effectiveUserId: 'Uintern' },
    'users/Uintern': { displayName: 'Intern' }
};
const anon = (uid) => ({ uid, firebase: { sign_in_provider: 'anonymous' } });

(async () => {
    // ---------- 1. ai-intern-cap.js ----------
    assert.ok(C.DAILY >= 420 && C.DAILY <= 2000, 'DAILY covers two 30-question quiz translations (~210 calls each) and stays a real limit: ' + C.DAILY);
    let db = fakeDb(SEED);
    for (const who of ['stranger', 'unproven', 'notEnrolled']) {
        const r = await C.take(db, anon(who), '2026-12-16');
        assert.deepEqual([r.ok, r.status], [false, 403], who + ' is refused');
    }
    assert.equal([...db.data.keys()].filter((k) => k.startsWith('ai_intern_usage/')).length, 0, 'a refused caller leaves no count');
    assert.deepEqual(await C.take(db, anon('proven'), '2026-12-16'), { ok: true, left: C.DAILY - 1 });
    assert.deepEqual(await C.take(db, { uid: 'google', firebase: { sign_in_provider: 'google.com' } }, '2026-12-16'), { ok: true, left: C.DAILY - 2 }, 'a Google link is the same intern, same count');
    assert.equal(db.data.get('ai_intern_usage/Uintern_2026-12-16').count, 2);
    db.data.set('ai_intern_usage/Uintern_2026-12-16', { count: C.DAILY - 1 });
    assert.deepEqual(await C.take(db, anon('proven2'), '2026-12-16'), { ok: true, left: 0 }, 'the last one of the day');
    let r = await C.take(db, anon('proven'), '2026-12-16');
    assert.deepEqual([r.ok, r.status, /Daily AI limit/.test(r.error)], [false, 429, true], 'the limit is per user: a second sign-in does not reset it');
    assert.equal(db.data.get('ai_intern_usage/Uintern_2026-12-16').count, C.DAILY, 'a refused call is not counted');
    assert.deepEqual(await C.take(db, anon('proven'), '2026-12-17'), { ok: true, left: C.DAILY - 1 }, 'a new Bangkok day starts again');
    db.failTx = true;
    assert.deepEqual(await C.take(db, anon('proven'), '2026-12-17'), { ok: true, left: null }, 'a Firestore failure does not stop a registered intern');
    assert.equal((await C.take(db, anon('stranger'), '2026-12-17')).ok, false, '… and does not let a stranger in');
    assert.ok(!/match \/ai_intern_usage\//.test(fs.readFileSync('firestore.rules', 'utf8')), 'ai_intern_usage has no client rule: server only');

    // ---------- 2. the REAL callAIProxy ----------
    new vm.Script(backend, { filename: 'functions/index.js' });   // the whole file still parses
    assert.ok(backend.includes("const aiInternCap = require('./ai-intern-cap');"), 'index.js loads the helper');
    const start = backend.indexOf('exports.callAIProxy =');
    const handler = backend.slice(start, backend.indexOf('\n});', start) + 4);
    assert.ok(handler.indexOf('aiInternCap.take(') > handler.indexOf('restricted to admins') && handler.indexOf('aiInternCap.take(') < handler.indexOf('if (provider === "typhoon") {'), 'the count sits after the role gate and before any provider');
    db = fakeDb(SEED);
    let WHO, provider = 0;
    const ctx = {
        exports: {}, console: { log() {}, warn() {}, error() {} }, process: { env: { TYPHOON_API_KEY: 'k' } }, Buffer, URL, setTimeout, clearTimeout,
        onRequest: (opts, fn) => fn, admin: { firestore: () => db }, aiInternCap: C, internAiTasks: require('../functions/intern-ai-tasks'),
        verifyIdTokenFromHeader: async () => WHO, isAdminToken: (d) => !!d && d.admin === true,
        recordAiUsage: () => {}, piiMask: require('../functions/pii-mask'), aiModelRegistry: { models: [] }, axios: { post: async () => { throw new Error('no network in this check'); } },
        sanitizeProxyErrorMessage: (e) => String(e && e.message), getSafeProviderError: () => ({}),
        postWithRetry: async () => { provider++; return { data: { choices: [{ message: { content: 'แปลแล้ว' } }], usage: { total_tokens: 7 } } }; }
    };
    vm.createContext(ctx); vm.runInContext(handler, ctx);
    const call = async (who, body) => { WHO = who; let out = { status: 200 }; const res = { status(s) { out.status = s; return res; }, json(p) { out.body = p; return res; } };
        await ctx.exports.callAIProxy({ body: Object.assign({ task: 'intern_translate', input: { text: 'hello', lang: 'th' } }, body) }, res); return out; };
    r = await call(anon('stranger'));
    assert.deepEqual([r.status, provider], [403, 0], 'a stranger never reaches the provider: ' + JSON.stringify(r.body));
    r = await call(anon('proven'));
    assert.deepEqual([r.status, r.body.text, provider], [200, 'แปลแล้ว', 1], 'a registered intern translates as before: ' + JSON.stringify(r.body));
    db.data.set('ai_intern_usage/Uintern_' + new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' }), { count: C.DAILY });
    r = await call(anon('proven'));
    assert.deepEqual([r.status, provider], [429, 1], 'over the day\'s count: refused before the provider');
    r = await call({ uid: 'adm', admin: true });
    assert.deepEqual([r.status, provider], [200, 2], 'an admin is not counted');
    r = await call(anon('proven'), { input: { text: '', lang: 'th' } });
    assert.equal(r.status, 400, 'a bad request is refused before it is counted');
    r = await call(anon('proven'), { task: undefined, provider: 'openai', prompt: 'hello' });
    assert.deepEqual([r.status, provider], [403, 2], 'an intern cannot name a provider or send a prompt: no task, no call');
    console.log('PASS: ai-intern-cap — callAIProxy serves registered interns only (trusted link → users doc), ' + C.DAILY + ' Typhoon calls a day per user; strangers and over-limit calls never reach the provider; admins unchanged');
})().catch((e) => { console.error(e); process.exit(1); });
