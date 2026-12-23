// Firestore EMULATOR test (not run by CI — needs Java + the emulators): 🔒 2026-12-16, the collections that were `if true`.
//   firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-open-collections.emu.cjs"
// On the rules before this change the test FAILS at its first step: a request with no sign-in reads checkin_logs.
//   1. no sign-in: checkin_logs, side_quests (+ comments), pre_users, quiz_feedback, poll_responses are all closed
//   2. a signed-in intern does what the app does: read the board, move a card, comment, send feedback, answer a poll, look a code up
//   3. pre_users: an intern cannot make or edit a code; the one write is claiming an unclaimed code for themselves (or their proven link)
//   4. an admin still makes and edits codes
//   5. the admin address without the claim is an admin only when verified (2026-12-17)
const assert = require('assert');
const PROJ = 'projects/intern-port-edfa7', P = PROJ + '/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const hdr = (tok) => Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {});
const post = (url, body, tok) => j(url, { method: 'POST', headers: hdr(tok), body: JSON.stringify(body) });
const val = (v) => Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : v === null ? { nullValue: null } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
// PATCH with a field mask: creates the doc when it is not there, otherwise changes only these fields
const patch = (tok, path, data) => j(`${FS}/${path}?${Object.keys(data).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: hdr(tok), body: JSON.stringify({ fields: fields(data) }) });
const get = (tok, path) => j(`${FS}/${path}`, { headers: hdr(tok) });
const byCode = (tok, code) => post(FS + ':runQuery', { structuredQuery: { from: [{ collectionId: 'pre_users' }], where: { fieldFilter: { field: { fieldPath: 'code' }, op: 'EQUAL', value: { stringValue: code } } }, limit: 1 } }, tok);
async function anon() { const s = await post(AUTH + '/accounts:signUp?key=fake', { returnSecureToken: true }); return { uid: s.body.localId, token: s.body.idToken }; }
async function google(sub, email = sub + '@test.local', email_verified = true) {
    const idt = JSON.stringify({ sub, email, email_verified });
    const s = await post(AUTH + '/accounts:signInWithIdp?key=fake', { postBody: 'id_token=' + encodeURIComponent(idt) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true });
    assert.ok(s.body && s.body.idToken, 'emulator Google sign-in → ' + JSON.stringify(s.body).slice(0, 200));
    return { uid: s.body.localId, token: s.body.idToken };
}
const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 300));
const ok = (r) => r.status === 200, denied = (r) => r.status === 403;

(async () => {
    const s = Date.now(), honest = 'Uhonest' + s, claim = (who) => ({ claimed: true, claimedBy: who, sourceUserId: who, claimedByName: 'N', claimedAt: 'now' });
    const a = await anon(), b = await anon(), linked = await anon();
    // an admin = the custom claim, set through the emulator's owner API, then a fresh token that carries it
    let adm = await google('adm' + s);
    t('give the admin claim', ok, await post(`${AUTH}/${PROJ}/accounts:update`, { localId: adm.uid, customAttributes: '{"admin":true}' }, 'owner'));
    adm = await google('adm' + s);

    t('seed log', ok, await patch('owner', `checkin_logs/c${s}`, { userId: honest, type: 'checkin' }));
    t('seed card', ok, await patch('owner', `side_quests/s${s}`, { title: 'card', status: 'Backlog', assigneeIds: [honest] }));
    t('seed feedback', ok, await patch('owner', `quiz_feedback/f${s}`, { userId: honest, rating: 5 }));
    for (const n of ['p1', 'p3']) t('seed code ' + n, ok, await patch('owner', `pre_users/${n}${s}`, { code: n + s, group: 'G1', fullName: 'Somchai', claimed: false }));
    t('seed a claimed code', ok, await patch('owner', `pre_users/p2${s}`, { code: 'p2' + s, group: 'G1', claimed: true, claimedBy: 'Uother' }));
    t('seed a proven link', ok, await patch('owner', `user_auth_links/${linked.uid}`, { authUid: linked.uid, effectiveUserId: honest, rawLiffUserId: honest, verified: true, verifiedUserId: honest }));

    // 1. no sign-in at all
    t('🔒 1a. no sign-in: cannot read a check-in log', denied, await get(null, `checkin_logs/c${s}`));
    t('🔒 1b. … nor a card', denied, await get(null, `side_quests/s${s}`));
    t('🔒 1c. … nor rewrite a card', denied, await patch(null, `side_quests/s${s}`, { title: 'hacked' }));
    t('🔒 1d. … nor make a card', denied, await patch(null, `side_quests/x${s}`, { title: 'spam' }));
    t('🔒 1e. … nor comment on one', denied, await patch(null, `side_quests/s${s}/comments/x`, { msg: 'spam' }));
    t('🔒 1f. … nor read an enrollment code', denied, await get(null, `pre_users/p1${s}`));
    t('🔒 1g. … nor look one up', denied, await byCode(null, 'p1' + s));
    t('🔒 1h. … nor edit one', denied, await patch(null, `pre_users/p1${s}`, { group: 'Admin' }));
    t('🔒 1i. … nor make one', denied, await patch(null, `pre_users/x${s}`, { code: 'FREE', group: 'G1' }));
    t('🔒 1j. … nor read quiz feedback', denied, await get(null, `quiz_feedback/f${s}`));
    t('🔒 1k. … nor write quiz feedback', denied, await patch(null, `quiz_feedback/x${s}`, { rating: 1 }));
    t('🔒 1l. … nor answer a poll', denied, await patch(null, `poll_responses/x${s}`, { answer: 'a' }));

    // 2. what the intern page does, signed in
    t('✅ 2a. signed in: reads a check-in log', ok, await get(a.token, `checkin_logs/c${s}`));
    t('✅ 2b. … reads a card', ok, await get(a.token, `side_quests/s${s}`));
    t('✅ 2c. … moves a card', ok, await patch(a.token, `side_quests/s${s}`, { status: 'Doing' }));
    t('✅ 2d. … makes a card', ok, await patch(a.token, `side_quests/n${s}`, { title: 'mine', status: 'Backlog' }));
    t('✅ 2e. … comments', ok, await patch(a.token, `side_quests/s${s}/comments/c1`, { msg: 'hi' }));
    t('✅ 2f. … sends quiz feedback', ok, await patch(a.token, `quiz_feedback/n${s}`, { userId: a.uid, rating: 4 }));
    t('✅ 2g. … answers a poll', ok, await patch(a.token, `poll_responses/n${s}`, { answer: 'a' }));
    const q = await byCode(a.token, 'p1' + s);
    t('✅ 2h. … looks a code up by its value', (r) => ok(r) && r.body[0] && r.body[0].document, q);

    // 3. pre_users: the claim, and nothing else
    t('🔒 3a. an intern cannot make a code', denied, await patch(a.token, `pre_users/x${s}`, { code: 'FREE', group: 'G1', claimed: false }));
    t('🔒 3b. … nor change a code\'s group', denied, await patch(a.token, `pre_users/p1${s}`, { group: 'Admin' }));
    t('🔒 3c. … nor claim it for someone else', denied, await patch(a.token, `pre_users/p1${s}`, claim('Uvictim')));
    t('🔒 3d. … nor claim it and change the group in one write', denied, await patch(a.token, `pre_users/p1${s}`, Object.assign(claim(a.uid), { group: 'Admin' })));
    t('🔒 3e. … nor take a code someone else holds', denied, await patch(a.token, `pre_users/p2${s}`, claim(a.uid)));
    t('✅ 3f. claims an unclaimed code for themselves', ok, await patch(a.token, `pre_users/p1${s}`, claim(a.uid)));
    t('🔒 3g. … cannot un-claim it', denied, await patch(a.token, `pre_users/p1${s}`, { claimed: false }));
    t('🔒 3h. … and nobody else can claim it now', denied, await patch(b.token, `pre_users/p1${s}`, claim(b.uid)));
    t('✅ 3i. a proven LINE link claims for its user', ok, await patch(linked.token, `pre_users/p3${s}`, claim(honest)));

    // 4. the admin
    t('✅ 4a. an admin makes a code', ok, await patch(adm.token, `pre_users/a${s}`, { code: 'a' + s, group: 'G2', claimed: false }));
    t('✅ 4b. … edits one', ok, await patch(adm.token, `pre_users/p1${s}`, { group: 'G2' }));
    t('✅ 4c. … and frees a claimed one', ok, await patch(adm.token, `pre_users/p1${s}`, { claimed: false }));

    // 5. the admin by email (no claim): only when the provider says the address is verified
    const OWNER = 'medlifeplus' + '@gmail.com';
    const fake = await google('own' + s, OWNER, false);
    t('🔒 5a. the admin address, not verified: not an admin', denied, await patch(fake.token, `pre_users/o${s}`, { code: 'o' + s, group: 'G2', claimed: false }));
    // a fresh account: the emulator keeps the first sign-in's "verified" value for an account
    t('remove that account', ok, await post(`${AUTH}/${PROJ}/accounts:delete`, { localId: fake.uid }, 'owner'));
    const real = await google('own' + s, OWNER, true);
    t('✅ 5b. the admin address, verified: an admin', ok, await patch(real.token, `pre_users/o${s}`, { code: 'o' + s, group: 'G2', claimed: false }));
    await post(`${AUTH}/${PROJ}/accounts:delete`, { localId: real.uid }, 'owner');   // so a second run in the same emulator starts clean
    console.log('rules-open-collections.emu: OK — nothing opens without a sign-in; the intern page\'s reads and writes work; a code is claimed once, by its claimer; admins keep theirs');
})().catch((e) => { console.error(e.message || e); process.exit(1); });
