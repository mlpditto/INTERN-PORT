// Firestore EMULATOR test (not run by CI — needs Java + the emulators): 🔒 2026-12-16 (intern V101.548), an intern's own writing
// (works, quest_submissions, reflective_logs, submissions) is read by that intern and admins only.
//   firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-private-reads.emu.cjs"
// On the rules before this change the test FAILS at its first step: a stranger reads the victim's journal.
//   1. a stranger cannot get or list someone else's docs, in any of the four collections
//   2. the owner (proven LINE link, or the sign-in that wrote it) runs the page's own queries
//   3. works kind:'social' stays readable by a sign-in (the Content Creator review list)
//   4. quest_submissions: written by its own user only; an admin reads and grades everything
const assert = require('assert');
const PROJ = 'projects/intern-port-edfa7', P = PROJ + '/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const hdr = (tok) => Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {});
const post = (url, body, tok) => j(url, { method: 'POST', headers: hdr(tok), body: JSON.stringify(body) });
const val = (v) => v && typeof v === 'object' ? { mapValue: { fields: fields(v) } } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const patch = (tok, path, data) => j(`${FS}/${path}?${Object.keys(data).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: hdr(tok), body: JSON.stringify({ fields: fields(data) }) });
const get = (tok, path) => j(`${FS}/${path}`, { headers: hdr(tok) });
// the page's queries: where(field, '==', value) [and a second one], as index.html / cafe-content.js send them
const eq = (f, v) => ({ fieldFilter: { field: { fieldPath: f }, op: 'EQUAL', value: { stringValue: v } } });
const query = (tok, col, ...w) => post(FS + ':runQuery', { structuredQuery: { from: [{ collectionId: col }], where: w.length > 1 ? { compositeFilter: { op: 'AND', filters: w } } : w[0] } }, tok);
const rows = (r) => (Array.isArray(r.body) ? r.body : []).filter((x) => x.document).length;
async function anon() { const s = await post(AUTH + '/accounts:signUp?key=fake', { returnSecureToken: true }); return { uid: s.body.localId, token: s.body.idToken }; }
async function google(sub) {
    const idt = JSON.stringify({ sub, email: sub + '@test.local', email_verified: true });
    const s = await post(AUTH + '/accounts:signInWithIdp?key=fake', { postBody: 'id_token=' + encodeURIComponent(idt) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true });
    assert.ok(s.body && s.body.idToken, 'emulator Google sign-in → ' + JSON.stringify(s.body).slice(0, 200));
    return { uid: s.body.localId, token: s.body.idToken };
}
const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 300));
const ok = (r) => r.status === 200, denied = (r) => r.status === 403, found = (n) => (r) => ok(r) && rows(r) === n;
const COLS = ['works', 'quest_submissions', 'reflective_logs', 'submissions'];

(async () => {
    const s = Date.now(), victim = 'Uvictim' + s, honest = 'Uhonest' + s;
    const atk = await anon(), good = await anon(), writer = await anon();
    let adm = await google('adm' + s);
    t('give the admin claim', ok, await post(`${AUTH}/${PROJ}/accounts:update`, { localId: adm.uid, customAttributes: '{"admin":true}' }, 'owner'));
    adm = await google('adm' + s);
    t('seed a proven link', ok, await patch('owner', `user_auth_links/${good.uid}`, { authUid: good.uid, effectiveUserId: honest, rawLiffUserId: honest, verified: true, verifiedUserId: honest }));
    for (const c of COLS) {   // one doc each for the victim and for honest; the victim's has no authUid (old docs)
        t(`seed ${c} victim`, ok, await patch('owner', `${c}/v${s}`, { userId: victim, description: 'private', metadata: { sourceId: 'srcV' + s } }));
        t(`seed ${c} honest`, ok, await patch('owner', `${c}/h${s}`, { userId: honest, authUid: 'elsewhere', description: 'mine', metadata: { sourceId: 'srcH' + s } }));
    }
    t('seed a social post', ok, await patch('owner', `works/soc${s}`, { userId: victim, kind: 'social', title: 'post' }));
    t('seed a doc written by this sign-in', ok, await patch('owner', `submissions/w${s}`, { userId: 'Uother', authUid: writer.uid }));

    // 1. a stranger
    t('🔒 1a. a stranger cannot read the victim\'s journal', denied, await get(atk.token, `reflective_logs/v${s}`));
    for (const c of COLS) {
        t(`🔒 1. ${c}: no get of the victim's doc`, denied, await get(atk.token, `${c}/v${s}`));
        t(`🔒 1. ${c}: no list by the victim's userId`, denied, await query(atk.token, c, eq('userId', victim)));
        t(`🔒 1. ${c}: no list of everything`, denied, await post(FS + ':runQuery', { structuredQuery: { from: [{ collectionId: c }], limit: 5 } }, atk.token));
    }
    t('🔒 1b. the proven link of another user cannot read the victim either', denied, await get(good.token, `reflective_logs/v${s}`));
    t('🔒 1c. the old query shape (sourceId alone) is refused', denied, await query(good.token, 'submissions', eq('metadata.sourceId', 'srcH' + s)));

    // 2. the owner
    for (const c of COLS) {
        t(`✅ 2. ${c}: the owner lists their own (where userId ==)`, found(1), await query(good.token, c, eq('userId', honest)));
        t(`✅ 2. ${c}: … and gets one by id`, ok, await get(good.token, `${c}/h${s}`));
    }
    t('✅ 2a. the page\'s mirror lookup (userId + metadata.sourceId)', found(1), await query(good.token, 'submissions', eq('userId', honest), eq('metadata.sourceId', 'srcH' + s)));
    t('✅ 2b. the sign-in that wrote a doc reads it (authUid)', ok, await get(writer.token, `submissions/w${s}`));

    // 3. Content Creator posts
    t('✅ 3a. a sign-in lists social posts', (r) => ok(r) && rows(r) >= 1, await query(atk.token, 'works', eq('kind', 'social')));
    t('🔒 3b. no sign-in: not even those', denied, await query(null, 'works', eq('kind', 'social')));

    // 4. quest_submissions writes, and the admin
    t('✅ 4a. the owner writes their own answer', ok, await patch(good.token, `quest_submissions/q1_${honest}`, { questId: 'q1', userId: honest, answer: 'a', status: 'submitted' }));
    t('✅ 4b. … and edits it without sending userId', ok, await patch(good.token, `quest_submissions/q1_${honest}`, { answer: 'b' }));
    t('🔒 4c. a stranger cannot overwrite the victim\'s answer', denied, await patch(atk.token, `quest_submissions/v${s}`, { answer: 'hacked' }));
    t('🔒 4d. … nor write one in the victim\'s name', denied, await patch(atk.token, `quest_submissions/q9_${victim}`, { questId: 'q9', userId: victim, answer: 'x' }));
    t('🔒 4e. the owner cannot hand their answer to the victim', denied, await patch(good.token, `quest_submissions/q1_${honest}`, { userId: victim }));
    for (const c of COLS) t(`✅ 4. admin reads ${c}`, ok, await get(adm.token, `${c}/v${s}`));
    t('✅ 4f. admin lists a whole collection', (r) => ok(r) && rows(r) >= 2, await post(FS + ':runQuery', { structuredQuery: { from: [{ collectionId: 'reflective_logs' }] } }, adm.token));
    t('✅ 4g. admin grades an answer', ok, await patch(adm.token, `quest_submissions/v${s}`, { status: 'approved' }));
    console.log('rules-private-reads.emu: OK — works, quest_submissions, reflective_logs and submissions are read by their owner or an admin; social posts stay shared; quest answers are written by their owner');
})().catch((e) => { console.error(e.message || e); process.exit(1); });
