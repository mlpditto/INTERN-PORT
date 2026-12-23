// 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — the REAL callAIProxy handler (functions/index.js) in vm with a fake
// piiMask (axios.post) and a fake provider (postWithRetry): a listed tag is masked before the provider sees it and the reply comes
// back with the names; an unlisted tag is untouched; mask down / slow / no key = no provider call and the offline error; only counts
// reach the usage record (the real recordAiUsage against a fake Firestore). Then the REAL browser callUniversalAI in vm: for a listed
// tag a failed proxy call never falls back to a provider with the browser's own keys. Made-up text only.
//   node scripts/ai-proxy-mask-check.cjs
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const piiMask = require('../functions/pii-mask');

const doc = fs.readFileSync('docs/features/pdpa-mask.md', 'utf8');
const backend = fs.readFileSync('functions/index.js', 'utf8');
const html = fs.readFileSync('public/admin.html', 'utf8');
const front = fs.readFileSync('public/pii-mask.js', 'utf8');

// ---------- Which AI calls: the doc's list = the server's list = the browser's list ----------
const bullet = doc.slice(doc.indexOf('- **Which AI calls:**'), doc.indexOf('- **No way around it:**'));
const listed = bullet.slice(0, bullet.indexOf('The Drug and Disease Codex')).match(/`([a-z_0-9]+)`/g).map(s => s.slice(1, -1));
const notTouched = bullet.slice(bullet.indexOf('The Drug and Disease Codex')).match(/`([a-z_0-9]+)`/g).map(s => s.slice(1, -1));
const WHICH = 'Which AI calls: only ✨ AI calls that carry intern-written case, note or journal text';
assert.equal(listed.length, 14, 'the doc lists 14 tags');
assert.deepEqual([...piiMask.FEATURES].sort(), [...listed].sort(), WHICH + ' — the server list matches the doc');
const fctx = { document: { createElement: () => ({}), head: { appendChild() {} } }, window: {} };
vm.createContext(fctx); vm.runInContext(front, fctx);
assert.deepEqual([...fctx.window.piiAi.FEATURES].sort(), [...listed].sort(), WHICH + ' — the browser list matches the doc');
assert.deepEqual(notTouched.sort(), ['ai_review', 'disease_ai_review', 'review_writeup'].sort());
notTouched.forEach(t => assert.ok(!piiMask.FEATURES.includes(t), 'The Drug and Disease Codex reviews (`ai_review`, `disease_ai_review`), quiz tools (including `review_writeup`), other images and voice are not touched — ' + t));
// every listed tag is really sent by a ✨ AI call in public/
const pub = fs.readdirSync('public').filter(f => /\.(js|html)$/.test(f)).map(f => fs.readFileSync('public/' + f, 'utf8')).join('\n');
listed.forEach(t => assert.ok(new RegExp("feature: ?'" + t + "'").test(pub), WHICH + ' — a caller sends ' + t));

// ---------- the real handler ----------
const start = backend.indexOf('exports.callAIProxy =');
const handler = backend.slice(start, backend.indexOf('\n});', start) + 4);
assert.match(backend.slice(start, start + 400), /secrets: \[[^\]]*"PII_MASK_KEY"/, 'callAIProxy has the server-only secret PII_MASK_KEY');
const NAMES = ['นางสมศรี ใจดี', 'มาลี', 'HN 6512345', '081-234-5678'];
const PROMPT = 'Review this case note: ผู้ป่วยนางสมศรี ใจดี อายุ 67 ปี HN 6512345 แพ้ยา amoxicillin ภรรยาชื่อมาลี โทร 081-234-5678';
let maskCalls, maskMode, providerPrompt, providerCalls, usage;
const fakeMask = async (url, body, cfg) => {   // stands in for piiMask (Python): same reply shape
    maskCalls.push({ url, body, cfg });
    if (maskMode === 'down') throw new Error('connect ECONNREFUSED');
    if (maskMode === 'hang') return new Promise(() => {});
    if (maskMode === 'garbage') return { data: { ok: true } };
    let text = body.text; const map = {};
    [['นางสมศรี ใจดี', '[ชื่อ1]'], ['มาลี', '[ชื่อ2]'], ['HN 6512345', '[HN1]'], ['081-234-5678', '[โทร1]']].forEach(([v, ph]) => { if (text.includes(v)) { text = text.split(v).join(ph); map[ph] = v; } });
    return { data: { text, map, counts: { names: Object.keys(map).filter(k => k.startsWith('[ชื่อ')).length, hn: map['[HN1]'] ? 1 : 0, id: 0, phone: map['[โทร1]'] ? 1 : 0 } } };
};
const ctx = {
    exports: {}, onRequest: (_, fn) => fn, aiModelRegistry: { models: [] }, piiMask, axios: { post: fakeMask },
    process: { env: { OPENAI_API_KEY: 'test-only', PII_MASK_KEY: 'test-key' } },
    verifyIdTokenFromHeader: async () => ({}), isAdminToken: () => true,
    recordAiUsage: (...args) => { usage = args; },
    postWithRetry: async (url, body) => {
        providerCalls++; providerPrompt = body.messages[0].content;
        return { data: { choices: [{ message: { content: 'สรุป: [ชื่อ 1] แพ้ amoxicillin; โทรหา [ชื่อ2] ที่ [โทร1] ([HN1])' } }], usage: { total_tokens: 9 }, model: 'gpt-5.4-mini' } };
    },
    sanitizeProxyErrorMessage: e => String(e && e.message), getSafeProviderError: () => ({}), console: { ...console, warn() {} }
};
vm.createContext(ctx); vm.runInContext(handler, ctx);
async function call(feature, mode = 'ok', prompt = PROMPT) {
    maskCalls = []; maskMode = mode; providerPrompt = null; providerCalls = 0; usage = null;
    const res = { code: 200, status(n) { this.code = n; return this; }, json(d) { this.data = d; return this; } };
    await ctx.exports.callAIProxy({ body: { provider: 'openai', model: 'gpt-5.4-mini', prompt, feature } }, res);
    return res;
}

// the 10 s limit: record the timers piiMask.mask sets, and fire a 10 s one at once
const realSetTimeout = global.setTimeout; const timers = [];
global.setTimeout = (fn, ms, ...a) => { timers.push(ms); return realSetTimeout(fn, ms === piiMask.TIMEOUT_MS ? 0 : ms, ...a); };

(async () => {
    for (const feature of listed) {
        const r = await call(feature);
        assert.equal(maskCalls.length, 1, feature + ': piiMask called once');
        assert.equal(maskCalls[0].url, piiMask.URL);
        assert.equal(maskCalls[0].cfg.headers['x-pii-key'], 'test-key', 'Only callAIProxy may call it: it uses a server-only secret');
        assert.equal(providerCalls, 1);
        NAMES.forEach(n => assert.ok(!providerPrompt.includes(n), 'What is hidden: ' + feature + ' — the provider never sees ' + n));
        assert.ok(providerPrompt.includes('[ชื่อ1]') && providerPrompt.includes('[HN1]') && providerPrompt.includes('[โทร1]') && providerPrompt.includes('amoxicillin') && providerPrompt.includes('อายุ 67 ปี'), 'What is kept: age, dates, drug names, disease names, places and hospital or shop names — ' + feature);
        assert.equal(r.code, 200);
        if (piiMask.KEEP_PLACEHOLDERS.includes(feature)) {
            assert.equal(r.data.text, 'สรุป: [ชื่อ 1] แพ้ amoxicillin; โทรหา [ชื่อ2] ที่ [โทร1] ([HN1])',
                'Shared case outputs retain placeholders — ' + feature);
        } else {
            assert.equal(r.data.text, 'สรุป: นางสมศรี ใจดี แพ้ amoxicillin; โทรหา มาลี ที่ 081-234-5678 (HN 6512345)',
                'Names come back: placeholders in the AI\'s reply are swapped back to the real text on our server before it reaches the admin\'s browser. A placeholder the AI changed, such as `[ชื่อ 1]`, is still matched.');
        }
        assert.deepEqual({ ...r.data.pii }, { names: 2, hn: 1, id: 0, phone: 1 }, 'the reply carries pii: {names, hn, id, phone}');
        // What is logged
        assert.equal(usage[4], feature);
        assert.deepEqual({ ...usage[5].pii }, { names: 2, hn: 1, id: 0, phone: 1 }, 'What is logged: only counts per kind (names, HN, ID, phone), stored beside the usage record. Never the names.');
        NAMES.forEach(n => assert.ok(!JSON.stringify(usage).includes(n), 'What is logged: only counts per kind (names, HN, ID, phone), stored beside the usage record. Never the names. — ' + n));
    }
    // an unlisted tag is untouched
    for (const feature of [...notTouched, 'quiz_audit', undefined]) {
        const r = await call(feature);
        assert.equal(maskCalls.length, 0, String(feature) + ' is not masked');
        assert.equal(providerPrompt, PROMPT, 'The Drug and Disease Codex reviews (`ai_review`, `disease_ai_review`), quiz tools (including `review_writeup`), other images and voice are not touched — ' + feature);
        assert.equal(r.data.pii, undefined);
        assert.equal(usage[5].pii, undefined);
    }
    // Old Laboon tabs still put literal identifiers in labelled rows and repeat them in the note.
    const legacy = 'Case Data:\nCase Ref: QZ.901/77\nUser: DemoWriter\nDisease: cough\nCustomer: Test(ZZ)\nRaw Note:\nTest(ZZ) QZ.901/77 cough';
    const old = await call('laboon_brief', 'ok', legacy);
    assert.equal(old.code, 200);
    for (const text of [providerPrompt, maskCalls[0].body.text]) {
        assert.doesNotMatch(text, /QZ|DemoWriter|Test\(ZZ\)|Case Ref:|Customer:/i);
        assert.match(text, /cough/);
    }
    assert.equal((await call('laboon_brief', 'ok', ['text'])).code, 400);
    assert.equal(providerCalls, 0);
    // Fail closed
    for (const feature of ['lnr_ai_review', 'laboon_brief', 'casecard_image']) for (const mode of ['down', 'hang', 'garbage']) {
        timers.length = 0;
        const r = await call(feature, mode);
        assert.equal(providerCalls, 0, 'Fail closed: if the mask service fails or takes longer than 10 s, no text goes to the AI, and the admin gets the offline message — ' + mode);
        assert.equal(r.code, 503);
        assert.equal(r.data.error, '🔒 Name check is offline · AI not sent · try again in a minute', 'Fail closed: the admin gets the offline message — ' + mode);
        assert.equal(r.data.piiOffline, true);
        assert.equal(usage, null, 'nothing recorded for a call that never ran');
        assert.ok(timers.includes(10000), 'Fail closed: the limit is 10 s — ' + mode);
    }
    ctx.process.env.PII_MASK_KEY = '';
    let r = await call('case_review_ai');
    assert.equal(providerCalls, 0, 'Fail closed: no secret on the server = no AI call'); assert.equal(r.code, 503); assert.equal(maskCalls.length, 0);
    ctx.process.env.PII_MASK_KEY = 'test-key';
    global.setTimeout = realSetTimeout;

    // the real recordAiUsage: counts beside the usage record, never the names
    const ruAt = backend.indexOf('async function recordAiUsage(');
    const ru = backend.slice(ruAt, ruAt + backend.slice(ruAt).search(/\r?\n\}\r?\n/) + 3);
    let written = null;
    const fs_ = () => ({ collection: () => ({ doc: () => ({ set: async (d) => { written = d; } }) }) });
    fs_.FieldValue = { increment: n => ({ inc: n }), serverTimestamp: () => 'ts' };
    const uctx = { admin: { firestore: fs_ }, Buffer, console };
    vm.createContext(uctx); vm.runInContext(ru + '\nthis.recordAiUsage = recordAiUsage;', uctx);
    await uctx.recordAiUsage('openai', 'gpt-5.4-mini', 9, true, 'lnr_ai_review', { pii: { names: 2, hn: 1, id: 0, phone: 1 } });
    const LOGGED = 'What is logged: only counts per kind (names, HN, ID, phone), stored beside the usage record. Never the names.';
    assert.deepEqual(JSON.parse(JSON.stringify(written.pii)), { calls: { inc: 1 }, names: { inc: 2 }, hn: { inc: 1 }, id: { inc: 0 }, phone: { inc: 1 } }, LOGGED);
    assert.deepEqual(JSON.parse(JSON.stringify(written.features.lnr_ai_review.pii)), JSON.parse(JSON.stringify(written.pii)), LOGGED + ' — per feature too');
    written = null; await uctx.recordAiUsage('openai', 'gpt-5.4-mini', 9, true, 'quiz_audit', {});
    assert.equal(written.pii, undefined, 'an unmasked call adds no pii counts');

    // ---------- No way around it: the real browser callUniversalAI ----------
    const a = html.indexOf('        window.callUniversalAI = async function(modelName, prompt, isJson = false');
    const raw = html.slice(a, html.indexOf('\n        };', a) + 11);
    let fetches, local, proxyStatus, proxyThrows;
    const bctx = {
        window: { location: { hostname: 'mlpditto.github.io' }, _aiAuthHeaders: async () => ({}), GEMINI_API_KEY: 'browser-key', piiAi: fctx.window.piiAi },
        updateAIUsage() {}, console: { ...console, warn() {} },
        fetch: async (url, opts) => {
            fetches.push(url);
            if (proxyThrows) throw new Error('Failed to fetch');
            const body = proxyStatus === 200 ? { text: 'ok', pii: { names: 1, hn: 0, id: 0, phone: 0 } } : { error: piiMask.OFFLINE, piiOffline: true };
            return { ok: proxyStatus === 200, status: proxyStatus, json: async () => body, text: async () => JSON.stringify(body) };
        },
        GoogleGenerativeAI: function () { this.getGenerativeModel = () => ({ generateContent: async (p) => { local.push(p); return { response: { text: () => 'local' } }; } }); }
    };
    vm.createContext(bctx); vm.runInContext(raw, bctx);
    const NO_WAY = 'No way around it: for these tags the browser\'s direct-to-provider fallback (`callUniversalAI` with keys stored in the browser) is turned off, so a failed proxy call fails closed instead of sending unmasked text';
    for (const feature of listed.filter(f => f !== 'case_to_quiz')) {
        for (const [status, thr] of [[503, false], [500, false], [0, true]]) {
            fetches = []; local = []; proxyStatus = status; proxyThrows = thr;
            await assert.rejects(bctx.window.callUniversalAI('gemini-3.6-flash', 'ป้าแดง', false, null, '', { feature }), e => (thr || e.message.includes('Name check is offline')), NO_WAY);
            assert.equal(local.length, 0, NO_WAY + ' — ' + feature + ' / ' + (thr ? 'network' : status));
            assert.ok(fetches.every(u => /callAIProxy|\/api\/ai/.test(u)), NO_WAY + ' — only the proxy was called');
        }
        fetches = []; local = []; proxyStatus = 200; proxyThrows = false;
        const ok = await bctx.window.callUniversalAI('gemini-3.6-flash', 'x', false, null, '', { feature });
        assert.equal(ok.raw.pii.names, 1, 'the counts reach the caller');
    }
    // a model with no server route cannot be used for a listed tag
    fetches = []; local = [];
    await assert.rejects(bctx.window.callUniversalAI('some-unknown-model', 'x', false, null, '', { feature: 'lnr_ai_review' }), /no server route/, NO_WAY + ' — no route = no call');
    assert.equal(fetches.length + local.length, 0);
    // an unlisted tag keeps today's fallback
    fetches = []; local = []; proxyStatus = 0; proxyThrows = true;
    const fb = await bctx.window.callUniversalAI('gemini-3.6-flash', 'x', false, null, '', { feature: 'quiz_audit' });
    assert.equal(fb.text, 'local'); assert.equal(local.length, 1, 'an unlisted tag still falls back as before');
    // pii-mask.js missing = every call treated as masked (no local fallback)
    delete bctx.window.piiAi; fetches = []; local = [];
    await assert.rejects(bctx.window.callUniversalAI('gemini-3.6-flash', 'x', false, null, '', { feature: 'quiz_audit' }));
    assert.equal(local.length, 0, 'no helper loaded = fail closed');

    console.log('PASS: ai-proxy-mask-check — 14 listed tags masked before the provider, shared outputs anonymous, unlisted tags untouched, mask down / slow / no key = no AI call + the offline error, only counts logged, no browser fallback for listed tags');
})().catch(e => { console.error(e); process.exitCode = 1; });
