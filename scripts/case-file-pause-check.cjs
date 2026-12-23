// V102.793: ⏸ while CASE_FILE_READ_PAUSED is true the real readCaseFile body opens no file, writes nothing and calls no AI,
// for the intern's call after Send and for every admin retry. With the switch off the same calls do reach the AI. Made-up data only.
const assert = require('node:assert/strict'), fs = require('node:fs');
const src = fs.readFileSync('functions/index.js', 'utf8').replace(/\r\n/g, '\n');
const from = src.indexOf('exports.readCaseFile = onCall('), body = src.slice(from, src.indexOf('\n});\n', from) + 5);
assert.ok(from > 0 && body.length > 500, 'found readCaseFile');
assert.match(src, /^const CASE_FILE_READ_PAUSED = true;/m, 'the switch is on');

class HttpsError extends Error { constructor(code, m) { super(m); this.code = code; } }

async function call(paused, { uid, isAdmin, data }) {
    const seen = [], out = {};
    const doc = { exists: true, data: () => ({ authUid: 'u1', caseFile: { path: 'case-files/u1/a.pdf', size: 10 } }) };
    const file = {
        getMetadata: async () => { seen.push('open'); return [{ size: 10, contentType: 'application/pdf' }]; },
        download: async () => { seen.push('download'); return [Buffer.from('fake')]; }
    };
    const admin = {
        firestore: Object.assign(() => ({ collection: () => ({ doc: () => ({ get: async () => doc, update: async () => { seen.push('write'); } }) }) }), { FieldValue: { serverTimestamp: () => 'TS' } }),
        storage: () => ({ bucket: () => ({ file: () => file }) })
    };
    const reader = {
        IAPP: 'iapp-gemini', READERS: { 'iapp-gemini': 1, 'gemini-3.8-flash': 1, 'claude-opus-5-6': 1, 'gpt-6-sol': 1 }, TYPES: { 'application/pdf': 'pdf' }, MAX_BYTES: 99, allowedPath: () => true,
        readFile: async (b, k, m) => { seen.push('AI ' + m); return { read: { pages: 1, rows: [], identifiers: [], parts: [] }, model: m, tokens: 0 }; }
    };
    new Function('exports', 'onCall', 'HttpsError', 'isAdminToken', 'admin', 'require', 'aiModelRegistry', 'recordAiUsage', 'process', 'CASE_FILE_READ_PAUSED', body)(
        out, (o, f) => f, HttpsError, t => t.admin === true, admin, () => reader, { adminClaudeAliases: {} }, () => {}, { env: {} }, paused);
    const answer = await out.readCaseFile({ auth: uid ? { uid, token: { admin: !!isAdmin } } : null, data });
    return { answer, seen };
}

(async () => {
    const calls = [
        { uid: 'u1', data: { caseDocId: 'c1' } },
        { uid: 'boss', isAdmin: true, data: { caseDocId: 'c1', retry: true } },
        ...['gemini-3.8-flash', 'claude-opus-5-6', 'gpt-6-sol'].map(model => ({ uid: 'boss', isAdmin: true, data: { caseDocId: 'c1', retry: true, model } }))
    ];
    for (const c of calls) {
        const off = await call(true, c), on = await call(false, c);
        assert.deepEqual(off.answer, { skipped: true, reason: 'paused' });
        assert.deepEqual(off.seen, [], 'nothing opened, written or sent');
        assert.ok(on.seen.some(s => s === 'AI ' + (c.data.model || 'iapp-gemini')), 'the switch, not this harness, is what stops it');
    }
    await assert.rejects(call(true, { data: { caseDocId: 'c1' } }), e => e.code === 'unauthenticated');
    await assert.rejects(call(true, { uid: 'u2', data: { caseDocId: 'c1' } }), e => e.code === 'permission-denied', 'someone else\'s case is still refused');
    console.log('PASS case-file-pause-check');
})().catch(e => { console.error(e); process.exit(1); });
