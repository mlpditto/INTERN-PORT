// 🔔 Intern notifications on Telegram (2026-12-04, docs/features/telegram-notify.md). Offline: no network, no secrets.
// 1) functions/tg-notify.js on a small in-memory Firestore: tgLinkCode issues a one-time 10-min code; the webhook's /start <code>
//    links (tg_links under both LINE ids + users.tgLinked), a wrong / expired / used code links nothing, /stop unlinks,
//    tgUnlink unlinks, a 403 "bot was blocked" on send unlinks; notifyIntern: linked → Telegram only, failure → LINE,
//    unlinked → LINE untouched (the closure runs once, its result passes through, Telegram is never called).
// 2) the REAL notifyOnReviewMessage / notifyQuizReminder / notifyOnAdminEdit sliced out of functions/index.js and run in vm:
//    unlinked = the same LINE push and the same return as before; linked = Telegram text in the intern's language with the app
//    link and no HN / review text / bonus / stars / reason.
// 3) the REAL tgNotifyBot handler: no / wrong secret → 403 and nothing handled; right secret → 200; the token never logged.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const TG = require(path.join(__dirname, '../functions/tg-notify.js'));
const backend = fs.readFileSync(path.join(__dirname, '../functions/index.js'), 'utf8').replace(/\r\n/g, '\n');

class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
function fakeDb(store) {
    const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
    const doc = (p) => ({
        path: p, id: p.split('/').pop(),
        get: async () => ({ exists: store.has(p), id: p.split('/').pop(), data: () => clone(store.get(p)) }),
        set: async (v) => { store.set(p, clone(v)); },
        update: async (v) => { if (!store.has(p)) throw new Error('NOT_FOUND ' + p); store.set(p, Object.assign({}, store.get(p), clone(v))); },
        delete: async () => { store.delete(p); },
        collection: (c2) => ({ doc: (id2) => doc(p + '/' + c2 + '/' + id2) })
    });
    return {
        collection: (c) => ({
            doc: (id) => doc(c + '/' + id),
            where: (f, op, v) => ({ get: async () => {
                const docs = [...store.entries()].filter(([k, d]) => k.startsWith(c + '/') && k.split('/').length === 2 && op === '==' && d[f] === v)
                    .map(([k, d]) => ({ id: k.split('/')[1], data: () => clone(d) }));
                return { docs, size: docs.length };
            } })
        }),
        runTransaction: async (fn) => {
            const writes = [];
            const tx = { get: (r) => r.get(), update: (r, v) => writes.push(() => r.update(v)), set: (r, v) => writes.push(() => r.set(v)) };
            const out = await fn(tx); for (const w of writes) await w(); return out;
        }
    };
}
const NOW = Date.UTC(2026, 11, 4, 3);
let posts = [], failWith = null;
const post = async (url, body) => {
    posts.push({ url, body });
    if (failWith) { const e = new Error('Request failed ' + url); e.response = { status: failWith.status, data: { description: failWith.desc } }; e.config = { url }; throw e; }
    return { data: { ok: true } };
};
const deps = (store, extra) => Object.assign({ db: fakeDb(store), HttpsError, now: NOW, token: 'SECRET-TOKEN-123', post, rand: (n) => Array.from({ length: n }, (_, i) => i * 7 + 3) }, extra || {});
const req = (uid, data) => ({ auth: uid ? { uid } : null, data: data || {} });
const errCode = async (p) => { try { await p; } catch (e) { return (e.details && e.details.code) || e.code; } return 'ok'; };
const tgStart = (chat, text, lang) => ({ update_id: 1, message: { message_id: 1, chat: { id: chat, type: 'private' }, from: { id: chat, language_code: lang || 'en', username: 'should_not_be_kept' }, text } });

(async () => {
    const logs = [];
    const orig = { log: console.log, warn: console.warn, error: console.error };
    console.log = console.warn = console.error = (...a) => logs.push(a.join(' '));
    try {
        // ---------- 1a. tgLinkCode ----------
        const store = new Map([
            ['user_auth_links/a1', { effectiveUserId: 'U1', verified: true, verifiedUserId: 'U1', rawLiffUserId: 'Uraw1' }],
            ['user_auth_links/a2', { effectiveUserId: 'U2', verified: true, verifiedUserId: 'U2', rawLiffUserId: 'U2' }],
            ['user_auth_links/a9', { effectiveUserId: 'U9', verified: true, verifiedUserId: 'U9' }],
            ['users/U1', { displayName: 'Ann', preferredLanguage: 'th' }],
            ['users/U2', { displayName: 'Bee', preferredLanguage: 'kr' }]
        ]);
        const D = deps(store);
        assert.equal(await errCode(TG.issueCode(req(null), D)), 'unauthenticated');
        assert.equal(await errCode(TG.issueCode(req('zz'), D)), 'permission-denied', 'no LINE link');
        assert.equal(await errCode(TG.issueCode(req('a9'), D)), 'no-account', 'a users doc is required');
        const c1 = await TG.issueCode(req('a1'), D);
        assert.match(c1.code, TG.CODE_RE); assert.equal(c1.expiresAtMs, NOW + 10 * 60 * 1000, '10 minutes');
        assert.deepEqual(store.get('tg_link_codes/' + c1.code), { userId: 'U1', ids: ['U1', 'Uraw1'], authUid: 'a1', createdAtMs: NOW, expiresAtMs: NOW + 600000, used: false });
        assert.equal(TG.newCode().length, 10); assert.notEqual(TG.newCode(), TG.newCode(), 'random codes');

        // ---------- 1b. webhook /start ----------
        posts = [];
        let r = await TG.handleUpdate(tgStart(111, '/start WRONGCODE1'), D);
        assert.equal(r.action, 'bad-code'); assert.equal(posts.length, 1); assert.match(posts[0].body.text, /cannot be used/);
        r = await TG.handleUpdate(tgStart(111, '/start ../../users/U1', 'th'), D);
        assert.equal(r.action, 'bad-code', 'not even a code shape'); assert.match(posts[1].body.text, /ใช้รหัสนี้ไม่ได้/, 'bad-code reply in Telegram\'s language');
        assert.ok(![...store.keys()].some(k => k.startsWith('tg_links/')), 'wrong code: nothing saved');
        // expired
        const cOld = await TG.issueCode(req('a2'), Object.assign({}, D, { now: NOW - 11 * 60 * 1000, rand: (n) => Array(n).fill(5) }));
        r = await TG.handleUpdate(tgStart(222, '/start ' + cOld.code), D);
        assert.equal(r.action, 'bad-code', 'expired after 10 min'); assert.ok(!store.has('tg_links/U2'));
        assert.equal(store.get('tg_link_codes/' + cOld.code).used, false, 'an expired code is not consumed either');
        // valid
        posts = [];
        r = await TG.handleUpdate(tgStart(111, '/start ' + c1.code.toLowerCase()), D);
        assert.deepEqual(r, { action: 'linked', userId: 'U1' });
        assert.deepEqual(store.get('tg_links/U1'), { chatId: '111', userId: 'U1', linkedAtMs: NOW });
        assert.deepEqual(store.get('tg_links/Uraw1'), { chatId: '111', userId: 'U1', linkedAtMs: NOW }, 'the raw LIFF id too (review reply / admin edit address it)');
        assert.equal(store.get('users/U1').tgLinked, true);
        assert.equal(posts[0].body.chat_id, '111'); assert.match(posts[0].body.text, /^เชื่อมแล้ว ✓/, 'reply in the intern\'s language (th)');
        assert.ok(!JSON.stringify([...store.values()]).includes('should_not_be_kept'), 'no Telegram username stored');
        assert.equal(store.get('tg_link_codes/' + c1.code).used, true);
        // reuse
        r = await TG.handleUpdate(tgStart(333, '/start ' + c1.code), D);
        assert.equal(r.action, 'bad-code', 'a used code cannot link again'); assert.equal(store.get('tg_links/U1').chatId, '111', 'still the first chat');
        // /start alone, group chats, other text
        assert.equal((await TG.handleUpdate(tgStart(111, '/start'), D)).action, 'help');
        assert.equal((await TG.handleUpdate({ message: { chat: { id: -5, type: 'group' }, text: '/start ' + c1.code } }, D)).action, 'ignored', 'groups ignored');
        assert.equal((await TG.handleUpdate({}, D)).action, 'ignored');

        // ---------- 1c. /stop, tgUnlink, relink ----------
        r = await TG.handleUpdate(tgStart(111, '/stop'), D);
        assert.deepEqual(r, { action: 'stopped', removed: 2 });
        assert.ok(!store.has('tg_links/U1') && !store.has('tg_links/Uraw1')); assert.equal(store.get('users/U1').tgLinked, false);
        const c2 = await TG.issueCode(req('a2'), D);
        await TG.handleUpdate(tgStart(222, '/start ' + c2.code), D);
        assert.equal(store.get('users/U2').tgLinked, true); assert.match(posts[posts.length - 1].body.text, /^연결됨 ✓/, 'kr reply');
        posts = [];
        assert.deepEqual(await TG.unlinkUser(req('a2'), D), { ok: true, removed: 1 });
        assert.ok(!store.has('tg_links/U2')); assert.equal(store.get('users/U2').tgLinked, false);
        assert.equal(posts[0].body.chat_id, '222', 'tgUnlink tells the chat'); assert.equal(await errCode(TG.unlinkUser(req(null), D)), 'unauthenticated');
        // the same chat linking a second intern takes it away from the first
        const c3 = await TG.issueCode(req('a1'), D); await TG.handleUpdate(tgStart(500, '/start ' + c3.code), D);
        const c4 = await TG.issueCode(req('a2'), D); await TG.handleUpdate(tgStart(500, '/start ' + c4.code), D);
        assert.ok(!store.has('tg_links/U1') && store.get('users/U1').tgLinked === false && store.get('tg_links/U2').chatId === '500', 'one chat ↔ one intern');

        // ---------- 1d. notifyIntern ----------
        let lineCalls = 0;
        const line = async () => { lineCalls++; return { ok: true, pushed: true, lineUserId: 'Ux' }; };
        posts = [];
        // unlinked → LINE, untouched
        let s = await TG.notifyIntern('U1', { tag: 't', text: 'hello', line }, D);
        assert.deepEqual(s, { channel: 'line', result: { ok: true, pushed: true, lineUserId: 'Ux' } }); assert.equal(lineCalls, 1); assert.equal(posts.length, 0, 'unlinked: Telegram never called');
        s = await TG.notifyIntern('U2', { tag: 't', text: 'hello', line }, Object.assign({}, D, { token: '' }));
        assert.equal(s.channel, 'line', 'no bot token → LINE, even for a linked intern'); assert.equal(lineCalls, 2); assert.equal(posts.length, 0);
        // linked → Telegram only
        s = await TG.notifyIntern('U2', { tag: 't', text: '🎯 Quiz · HN 1234567 · 081-234-5678 · 1-1020-12345-67-8', url: 'https://liff.line.me/x?tab=quiz', line }, D);
        assert.deepEqual(s, { channel: 'telegram', ok: true }); assert.equal(lineCalls, 2, 'linked: LINE not called');
        assert.equal(posts[0].url, 'https://api.telegram.org/botSECRET-TOKEN-123/sendMessage'); assert.equal(posts[0].body.chat_id, '500');
        assert.equal(posts[0].body.text, '🎯 Quiz · HN *** · *** · ***\nhttps://liff.line.me/x?tab=quiz', 'HN / phone / ID scrubbed, app link added');
        // Telegram fails (5xx) → LINE, still linked
        posts = []; failWith = { status: 502, desc: 'Bad Gateway' };
        s = await TG.notifyIntern('U2', { tag: 't', text: 'x', line }, D);
        assert.deepEqual([s.channel, s.fallback, lineCalls], ['line', true, 3], 'Telegram failure → LINE'); assert.ok(store.has('tg_links/U2'), 'a transient failure keeps the link');
        // blocked → LINE + unlinked
        failWith = { status: 403, desc: 'Forbidden: bot was blocked by the user' };
        s = await TG.notifyIntern('U2', { tag: 't', text: 'x', line }, D);
        assert.deepEqual([s.channel, lineCalls], ['line', 4]); assert.ok(!store.has('tg_links/U2'), 'blocked → unlinked'); assert.equal(store.get('users/U2').tgLinked, false);
        failWith = null;
        // LINE not allowed this run (quota) and not linked → nothing
        assert.deepEqual(await TG.notifyIntern('U2', { tag: 't', text: 'x', line: null }, D), { channel: 'none' });
        assert.ok(!logs.join('\n').includes('SECRET-TOKEN-123'), 'the token never reaches the log');

        // ---------- 2. the REAL three callables ----------
        const cut = (from, to) => { const a = backend.indexOf(from); assert.ok(a >= 0, from); const b = backend.indexOf(to, a); assert.ok(b > a, to); return backend.slice(a, b); };
        const src = cut('const LINE_LANGS = ', '// === Admin Security: Custom Claims Bootstrap') + '\n' +
            cut('exports.notifyOnReviewMessage = onCall(', '// ============================================================\n// notifyAdminOnNewCase');
        const db2 = new Map();
        let linePosts = [];
        const ctx = {
            exports: {}, console: { log() {}, warn() {}, error() {} }, process: { env: { LINE_CHANNEL_ACCESS_TOKEN: 'L' } },
            admin: { firestore: () => fakeDb(db2) }, HttpsError, requireAdminCallable: () => {}, TG_NOTIFY_SECRETS: TG.TG_NOTIFY_SECRETS,
            onCall: (opts, fn) => Object.assign(fn, { opts }),
            axios: { post: async (url, body) => { linePosts.push({ url, body }); return {}; } },
            notifyIntern: (uid, o) => TG.notifyIntern(uid, o, Object.assign({}, D, { db: fakeDb(db2) })),
            tgNotify: TG, tgNotifyDeps: () => Object.assign({}, D, { db: fakeDb(db2) })
        };
        vm.createContext(ctx); vm.runInContext(src, ctx);
        const E = ctx.exports;
        for (const n of ['notifyOnReviewMessage', 'notifyQuizReminder', 'notifyOnAdminEdit']) assert.deepEqual([...E[n].opts.secrets], ['LINE_CHANNEL_ACCESS_TOKEN', 'TELEGRAM_NOTIFY_TOKEN'], n + ' secrets');
        db2.set('submissions/s1', { authUid: 'au', adminBonus: 3, adminQualityStars: 4, reviewState: 'revision_requested' });
        db2.set('submissions/s1/messages/m1', { authorRole: 'admin', authorName: 'Dr. Mint', body: 'คุณสมชาย ใจดี HN 6612345 ต้องปรับยา warfarin' });
        db2.set('user_auth_links/au', { rawLiffUserId: 'Uintern', effectiveUserId: 'Uintern', verified: true, verifiedUserId: 'Uintern' });
        db2.set('users/Uintern', { preferredLanguage: 'th' });
        db2.set('learning_path_entries/e1', { userId: 'Uintern', title: 'Asthma step-up', editHistory: [{ type: 'edit', fieldsBefore: { title: 'a' }, fieldsAfter: { title: 'b' }, reason: 'ผู้ป่วยนายสมชาย HN 6612345' }], lastAdminEdit: { reason: 'ผู้ป่วยนายสมชาย HN 6612345', editorEmail: 'admin@x' } });
        const calls = {
            review: () => E.notifyOnReviewMessage({ data: { submissionId: 's1', messageId: 'm1' } }),
            reminder: () => E.notifyQuizReminder({ data: { userId: 'Uintern', message: 'ลองทำโจทย์ asthma อีกรอบ โทร 0812345678', quizTitle: 'Asthma 1' } }),
            edit: () => E.notifyOnAdminEdit({ data: { entryId: 'e1' } })
        };
        // unlinked: one LINE push, the same payload and return as before, no Telegram
        posts = []; linePosts = [];
        const outs = {};
        for (const [k, f] of Object.entries(calls)) outs[k] = await f();
        assert.equal(posts.length, 0, 'unlinked: no Telegram call');
        assert.equal(linePosts.length, 3); assert.ok(linePosts.every(p => p.url === 'https://api.line.me/v2/bot/message/push' && p.body.to === 'Uintern' && p.body.messages[0].type === 'flex'));
        assert.deepEqual(JSON.parse(JSON.stringify(outs)), {
            review: { ok: true, pushed: true, lineUserId: 'Uintern', submissionId: 's1', messageId: 'm1' },
            reminder: { ok: true, pushed: true, lineUserId: 'Uintern' },
            edit: { ok: true, pushed: true, lineUserId: 'Uintern', entryId: 'e1', type: 'edit', changedCount: 1 }
        }, 'unlinked: the same return as before (no channel key)');
        assert.equal(linePosts[0].body.messages[0].altText, 'แอดมินตอบ: คุณสมชาย ใจดี HN 6612345 ต้องปรับยา warfarin', 'LINE copy unchanged');
        // linked: Telegram only
        db2.set('tg_links/Uintern', { chatId: '777', userId: 'Uintern' });
        posts = []; linePosts = [];
        for (const [k, f] of Object.entries(calls)) outs[k] = await f();
        assert.equal(linePosts.length, 0, 'linked: no LINE push'); assert.equal(posts.length, 3);
        assert.ok(Object.values(outs).every(o => o.ok === true && o.channel === 'telegram'));
        const [tReview, tReminder, tEdit] = posts.map(p => p.body.text);
        assert.equal(tReview, '💬 แอดมินตอบรีวิว\nDr. Mint · 🔄 แก้ไข\nเปิดแอปเพื่ออ่านข้อความ\nhttps://liff.line.me/2008959998-yjcNpaGt?tab=history', tReview);
        assert.equal(tReminder, '🎯 แอดมินส่งโจทย์มาให้ฝึก\n📚 Asthma 1\nลองทำโจทย์ asthma อีกรอบ โทร ***\nhttps://liff.line.me/2008959998-yjcNpaGt?tab=quiz', tReminder);
        assert.equal(tEdit, '✏️ แอดมินแก้ไขโน้ต: "Asthma step-up" — แก้ไข 1 ฟิลด์\nhttps://liff.line.me/2008959998-yjcNpaGt?entryId=e1&showHistory=1', tEdit);
        for (const t of posts.map(p => p.body.text.split('\nhttps://')[0])) {
            assert.ok(!/HN\s*\d|\d{6,}|สมชาย|warfarin|\+3|⭐⭐|คะแนน|pts/.test(t), 'no HN / patient / review text / score in Telegram: ' + t);
        }
        // Telegram fails → the LINE push, as before
        failWith = { status: 500, desc: 'x' }; posts = []; linePosts = [];
        const back = await calls.review();
        assert.deepEqual([posts.length, linePosts.length, back.ok, back.channel], [1, 1, true, undefined], 'Telegram failure → LINE');
        failWith = null;

        // V101.461 (owner 2026-12-04): "Opt out of LINE notifications" blocks LINE only
        db2.set('users/Uintern', { preferredLanguage: 'th', lineNotifyOptOut: true });
        // opted out + linked → all three on Telegram
        posts = []; linePosts = [];
        for (const [k, f] of Object.entries(calls)) outs[k] = await f();
        assert.deepEqual([posts.length, linePosts.length], [3, 0], 'opted out + linked → Telegram, no LINE');
        assert.ok(Object.values(outs).every(o => o.channel === 'telegram'));
        // opted out + linked + Telegram fails → no LINE fallback, logged
        failWith = { status: 502, desc: 'Bad Gateway' }; posts = []; linePosts = [];
        for (const [k, f] of Object.entries(calls)) outs[k] = await f();
        assert.deepEqual([posts.length, linePosts.length], [3, 0], 'opted out: Telegram failure → NO LINE');
        assert.ok(Object.values(outs).every(o => o.ok === false && o.code === 'telegram-failed' && o.channel === 'none'), JSON.stringify(outs));
        assert.ok(logs.some(l => /TG_FAILED .*no LINE \(opted out of LINE\)/.test(l)), 'the failure is logged');
        // blocked + opted out → unlinked, still no LINE
        failWith = { status: 403, desc: 'Forbidden: bot was blocked by the user' }; posts = []; linePosts = [];
        await calls.review();
        assert.deepEqual([linePosts.length, db2.has('tg_links/Uintern')], [0, false], 'blocked → unlinked, no LINE');
        failWith = null;
        // opted out + unlinked → as before: the review reply is skipped, the reminder / admin edit still push LINE (they never checked it)
        posts = []; linePosts = [];
        assert.deepEqual(JSON.parse(JSON.stringify(await calls.review())), { skipped: true, reason: 'user-opt-out' }, 'unlinked + opted out: review skipped as today');
        await calls.reminder(); await calls.edit();
        assert.deepEqual([posts.length, linePosts.length], [0, 2], 'unlinked + opted out: reminder / edit unchanged (LINE), nothing on Telegram');
        // the lazy opt-out lookup is only asked after a Telegram failure — an unlinked send never reads it
        let asked = 0;
        await TG.notifyIntern('Unobody', { tag: 't', text: 'x', line: async () => ({ ok: true }), lineOptOut: () => { asked++; return true; } }, Object.assign({}, D, { db: fakeDb(db2) }));
        assert.equal(asked, 0, 'unlinked: the opt-out is not consulted');
        db2.set('users/Uintern', { preferredLanguage: 'th' });

        // ---------- 3. the REAL webhook handler ----------
        const hook = cut('exports.tgNotifyBot = onRequest(', '\n});\n') + '\n});\n';
        let handled = 0;
        const hctx = {
            exports: {}, console: { log: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) },
            process: { env: { TELEGRAM_NOTIFY_HOOK_SECRET: 'HOOK-S', TELEGRAM_NOTIFY_TOKEN: 'SECRET-TOKEN-123' } },
            onRequest: (opts, fn) => Object.assign(fn, { opts }),
            tgNotify: { TG_HOOK_SECRETS: TG.TG_HOOK_SECRETS, handleUpdate: async () => { handled++; return { action: 'linked' }; } },
            tgNotifyDeps: () => ({})
        };
        vm.createContext(hctx); vm.runInContext(hook, hctx);
        const bot = hctx.exports.tgNotifyBot;
        assert.deepEqual(bot.opts.secrets, ['TELEGRAM_NOTIFY_TOKEN', 'TELEGRAM_NOTIFY_HOOK_SECRET']);
        const call = async (method, secret) => {
            const res = { code: 0, status(c) { this.code = c; return this; }, send() { return this; } };
            await bot({ method, body: tgStart(1, '/stop'), get: (h) => (h === 'X-Telegram-Bot-Api-Secret-Token' ? secret : undefined) }, res);
            return res.code;
        };
        assert.equal(await call('POST', undefined), 403, 'no secret → 403');
        assert.equal(await call('POST', 'wrong'), 403, 'wrong secret → 403');
        assert.equal(await call('GET', 'HOOK-S'), 403, 'GET → 403');
        assert.equal(handled, 0, 'nothing handled without the secret');
        assert.equal(await call('POST', 'HOOK-S'), 200); assert.equal(handled, 1);
        hctx.tgNotify.handleUpdate = async () => { throw new Error('boom'); };
        assert.equal(await call('POST', 'HOOK-S'), 200, 'always 200 after the check');
        hctx.process.env.TELEGRAM_NOTIFY_HOOK_SECRET = '';
        assert.equal(await call('POST', ''), 403, 'secret unset → 403 (not "empty equals empty")');
        assert.ok(!logs.join('\n').includes('SECRET-TOKEN-123') && !logs.join('\n').includes('HOOK-S'), 'no secret in the log');

        // ---------- wiring ----------
        assert.ok(/exports\.tgLinkCode = onCall\(/.test(backend) && /exports\.tgUnlink = onCall\(\{ secrets: TG_NOTIFY_SECRETS/.test(backend));
        assert.ok(/exports\.notifyQuizDeadlines = onSchedule\(\{[\s\S]{0,200}\.\.\.TG_NOTIFY_SECRETS\]/.test(backend), 'deadline declares the token');
        assert.ok(!/notifyIntern\(/.test(cut('async function runQuizDigest(', 'exports.notifyQuizDigest = onSchedule(')), 'the group digest stays LINE');
        assert.deepEqual(TG.TG_NOTIFY_SECRETS, ['TELEGRAM_NOTIFY_TOKEN']);
    } finally {
        Object.assign(console, orig);
    }
    console.log('tg-notify-check: PASS — code issue / expiry / reuse / wrong code, /start links, /stop + tgUnlink unlink, blocked → unlink, linked → Telegram only, failure → LINE, unlinked → LINE unchanged (real callables), webhook 403 without the secret, no HN / patient / score text in Telegram');
})().catch((e) => { console.error('tg-notify-check: FAIL', e); process.exit(1); });
