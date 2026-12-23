// 🔐 Stage A (V101.526) — functions/link-line.js (the linkLine callable) on an in-memory DB, no network.
// Checks docs/features/line-link-verify.md: proven = self / linkedLineUserIds; anything else unproven; a bad token is refused;
// the record lands in auth_link_verifications + user_auth_links.verified*; the lineUid claim keeps existing claims; and the
// intern page no longer writes its LINE link and waits for linkLine (V101.539 switch); callables trust only verified / Google links.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const L = require(path.join(root, 'functions', 'link-line.js'));
const T = require(path.join(root, 'functions', 'trusted-link.js'));

class HttpsError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const FieldValue = { serverTimestamp: () => '__ts__' };
function mkDb(seed) {
    const store = Object.assign({}, seed);
    const doc = (c, id) => ({
        get: async () => ({ exists: (c + '/' + id) in store, data: () => store[c + '/' + id] }),
        set: async (v, o) => { store[c + '/' + id] = o && o.merge ? Object.assign({}, store[c + '/' + id] || {}, v) : Object.assign({}, v); },
    });
    return { store, collection: (c) => ({ doc: (id) => doc(c, id) }) };
}
function mkAuth(claims) {
    const users = { A1: { customClaims: claims || null } }, sets = [];
    return { sets, getUser: async (uid) => users[uid] || { customClaims: null }, setCustomUserClaims: async (uid, c) => { sets.push([uid, c]); users[uid] = { customClaims: c }; } };
}
const TOK = { good: 'Uline1', other: 'Uline2' };
const verify = async (t) => TOK[t] || '';
const req = (data, uid) => ({ auth: uid === null ? null : { uid: uid || 'A1', token: { firebase: { sign_in_provider: 'anonymous' } } }, data });
const run = (db, auth, r) => L.handle(r, { db, auth, verify, HttpsError, FieldValue });
const rejects = async (p, code, msg) => { try { await p; } catch (e) { assert.equal(e.code, code, msg); return; } assert.fail(msg + ' (did not refuse)'); };

(async () => {
    // proven: the asked userId IS the LINE account
    {
        const db = mkDb(), auth = mkAuth({ admin: true });
        const out = await run(db, auth, req({ idToken: 'good', effectiveUserId: 'Uline1', displayName: 'Ann', pictureUrl: 'javascript:x' }));
        assert.deepEqual(out, { verified: true, reason: 'self' }, 'self link is proven');
        const v = db.store['auth_link_verifications/A1'];
        assert.equal(v.lineUid, 'Uline1'); assert.equal(v.userId, 'Uline1'); assert.equal(v.verified, true); assert.equal(v.provider, 'anonymous');
        const l = db.store['user_auth_links/A1'];
        assert.equal(l.verified, true); assert.equal(l.verifiedUserId, 'Uline1'); assert.equal(l.effectiveUserId, 'Uline1', 'a proven link is complete without the page write'); assert.equal(l.rawLiffUserId, 'Uline1'); assert.equal(l.verifiedLineUid, 'Uline1');
        assert.equal(l.displayName, 'Ann', 'the server keeps the name the page used to write'); assert.equal(l.pictureUrl, '', 'a non-https picture is dropped'); assert.equal(l.providerId, 'anonymous');
        assert.deepEqual(auth.sets, [['A1', { admin: true, lineUid: 'Uline1' }]], 'claim lineUid added, admin claim kept');
        await run(db, auth, req({ idToken: 'good', effectiveUserId: 'Uline1' }));
        assert.equal(auth.sets.length, 1, 'claim not re-set when unchanged');
    }
    // proven: the admin's merge list on the target users doc
    {
        const db = mkDb({ 'users/Uold': { linkedLineUserIds: ['Uline1'] } }), auth = mkAuth();
        const out = await run(db, auth, req({ idToken: 'good', effectiveUserId: 'Uold' }));
        assert.deepEqual(out, { verified: true, reason: 'linkedLineUserIds' }, 'merge-list link is proven');
        assert.equal(db.store['user_auth_links/A1'].verifiedUserId, 'Uold');
    }
    // unproven: impersonation — a real LINE login asking for someone else's userId
    {
        const db = mkDb({ 'users/Uvictim': { displayName: 'V', linkedLineUserIds: ['Uline9'] }, 'user_auth_links/A1': { effectiveUserId: 'Uvictim', verified: true, verifiedUserId: 'Uvictim' } }), auth = mkAuth();
        const out = await run(db, auth, req({ idToken: 'other', effectiveUserId: 'Uvictim' }));
        assert.deepEqual(out, { verified: false, reason: 'unproven' }, 'link to another intern is NOT proven');
        const v = db.store['auth_link_verifications/A1'];
        assert.equal(v.userId, null); assert.equal(v.askedUserId, 'Uvictim'); assert.equal(v.lineUid, 'Uline2');
        const l = db.store['user_auth_links/A1'];
        assert.equal(l.verified, false, 'a forged verified:true is overwritten'); assert.equal(l.verifiedUserId, null);
        assert.equal(l.effectiveUserId, 'Uvictim', "an old link's userId is left as is — the rules and callables ignore it (not verified)");
        assert.equal(auth.sets.length, 0, 'no claim for an unproven link');
        assert.deepEqual(db.store['users/Uvictim'], { displayName: 'V', linkedLineUserIds: ['Uline9'] }, 'users doc untouched');
    }
    // refused
    {
        const db = mkDb(), auth = mkAuth();
        await rejects(run(db, auth, req({ idToken: 'forged', effectiveUserId: 'Uline1' })), 'unauthenticated', 'a forged / expired ID token is refused');
        await rejects(run(db, auth, req({ effectiveUserId: 'Uline1' })), 'invalid-argument', 'no ID token');
        await rejects(run(db, auth, req({ idToken: 'good', effectiveUserId: '../users/x' })), 'invalid-argument', 'a bad userId');
        await rejects(run(db, auth, req({ idToken: 'good', effectiveUserId: 'Uline1' }, null)), 'unauthenticated', 'no Firebase sign-in → Login required');
        assert.deepEqual(db.store, {}, 'nothing written when refused');
    }
    // the callables trust only a proven link or a Google sign-in (functions/trusted-link.js = linkTrusted() in the rules)
    {
        const g = { auth: { token: { firebase: { sign_in_provider: 'google.com' } } } }, a = req({});
        assert.equal(T.trustedUserId({ effectiveUserId: 'U1', verified: true, verifiedUserId: 'U1' }, a), 'U1', 'a proven link counts');
        assert.equal(T.trustedUserId({ effectiveUserId: 'U1' }, a), '', 'a link the page wrote before the switch does not');
        assert.equal(T.trustedUserId({ effectiveUserId: 'U1', verified: false, verifiedUserId: null }, a), '', 'an unproven link does not');
        assert.equal(T.trustedUserId({ effectiveUserId: 'Uvictim', verified: true, verifiedUserId: 'U1' }, a), '', 'verified for another userId does not');
        assert.equal(T.trustedUserId({ effectiveUserId: 'U1' }, g), 'U1', 'a Google link counts (Connect Google code)');
        assert.deepEqual(T.trustedLink({ effectiveUserId: 'U1', displayName: 'x' }, a), {}, 'an untrusted link gives nothing');
        for (const f of ['award-act', 'cereal-act', 'room-act', 'nika-ask', 'tester-claim', 'tg-notify'])
            assert.ok(/require\('\.\/trusted-link'\)\.trusted(UserId|Link)\((link|snap)\.data\(\), request\)/.test(fs.readFileSync(path.join(root, 'functions', f + '.js'), 'utf8')), f + ' reads the caller through trusted-link');
    }
    // wiring
    const norm = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r/g, '');
    assert.ok(/exports\.linkLine = onCall\(/.test(norm('functions/index.js')), 'linkLine is exported');
    assert.ok(/require\('\.\/link-line'\)\.handle\(request, \{[^}]*verify: \(t\) => cd\.verifyLineIdToken\(axios, t\)/.test(norm('functions/index.js')), 'linkLine verifies with LINE');
    const html = norm('public/index.html');
    const up = html.match(/async function upsertUserAuthLink[\s\S]*?\n        \}\n/);
    assert.ok(up && /if \(authUser\.isAnonymous\) return verifyLineLink\(authUser, effectiveUserId, profile\);\n            try \{\n                await db\.collection\("user_auth_links"\)/.test(up[0]), 'a LINE sign-in asks linkLine instead of writing its own link');
    assert.ok(/httpsCallable\('linkLine'\)\(\{ idToken: idToken, effectiveUserId: effectiveUserId,/.test(html), 'the page sends the LIFF ID token');
    assert.ok(/if \(!authUser \|\| !authUser\.isAnonymous/.test(html), 'only anonymous (LINE) sign-ins ask');
    assert.ok(/const r = await firebase\.functions\(\)\.httpsCallable\('linkLine'\)/.test(html), 'boot waits for linkLine (the rules need the link right after)');
    assert.ok(/async function verifyLineLink[\s\S]{0,1400}\} catch \(e\) \{ console\.warn\('linkLine failed:'/.test(html), 'a failed linkLine never breaks boot');
    console.log('link-line-check: OK — self / merge-list proven, impersonation unproven, bad token refused, claims kept, page waits for linkLine, callables trust only proven / Google links');
})().catch((e) => { console.error(e); process.exit(1); });
