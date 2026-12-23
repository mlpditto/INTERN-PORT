// Firestore EMULATOR test (not run by CI — needs Java + the emulators): 🔒 2026-12-16, a quiz attempt is written by its owner only.
//   firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-quiz-attempts.emu.cjs"
// On the rules before this change the test FAILS at its first step: any sign-in rewrites the victim's correctCount.
//   1. a stranger cannot change, create or re-label someone else's attempt
//   2. the owner (own uid, or a proven LINE link) does what the page does: start, merge-save, a first write with no userId
//   3. an unproven link writes nothing
//   4. exam-session ids (exam-…) stay open to a sign-in (the shortcut in the rule); an admin grades anyone's
const assert = require('assert');
const PROJ = 'projects/intern-port-edfa7', P = PROJ + '/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const hdr = (tok) => Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {});
const post = (url, body, tok) => j(url, { method: 'POST', headers: hdr(tok), body: JSON.stringify(body) });
const val = (v) => typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
// PATCH with a field mask = the page's set(…, { merge: true }): creates the doc when it is not there, otherwise changes only these fields
const patch = (tok, path, data) => j(`${FS}/${path}?${Object.keys(data).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: hdr(tok), body: JSON.stringify({ fields: fields(data) }) });
const get = (tok, path) => j(`${FS}/${path}`, { headers: hdr(tok) });
async function anon() { const s = await post(AUTH + '/accounts:signUp?key=fake', { returnSecureToken: true }); return { uid: s.body.localId, token: s.body.idToken }; }
async function google(sub) {
    const idt = JSON.stringify({ sub, email: sub + '@test.local', email_verified: true });
    const s = await post(AUTH + '/accounts:signInWithIdp?key=fake', { postBody: 'id_token=' + encodeURIComponent(idt) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true });
    assert.ok(s.body && s.body.idToken, 'emulator Google sign-in → ' + JSON.stringify(s.body).slice(0, 200));
    return { uid: s.body.localId, token: s.body.idToken };
}
const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 300));
const ok = (r) => r.status === 200, denied = (r) => r.status === 403;

(async () => {
    const s = Date.now(), victim = 'Uvictim' + s, honest = 'Uhonest' + s, A = 'quiz_attempts/';
    const atk = await anon(), self = await anon(), good = await anon(), old = await anon();
    let adm = await google('adm' + s);
    t('give the admin claim', ok, await post(`${AUTH}/${PROJ}/accounts:update`, { localId: adm.uid, customAttributes: '{"admin":true}' }, 'owner'));
    adm = await google('adm' + s);
    t('seed the victim\'s attempt', ok, await patch('owner', `${A}q1_${victim}`, { userId: victim, quizId: 'q1', correctCount: 2, status: 'pending' }));
    t('seed a proven link', ok, await patch('owner', `user_auth_links/${good.uid}`, { authUid: good.uid, effectiveUserId: honest, rawLiffUserId: honest, verified: true, verifiedUserId: honest }));
    t('seed an unproven link', ok, await patch('owner', `user_auth_links/${old.uid}`, { authUid: old.uid, effectiveUserId: honest }));

    // 1. a stranger
    t('🔒 1a. a stranger cannot raise the victim\'s correctCount', denied, await patch(atk.token, `${A}q1_${victim}`, { correctCount: 10 }));
    t('🔒 1b. … nor mark it approved', denied, await patch(atk.token, `${A}q1_${victim}`, { status: 'approved', score: 10 }));
    t('🔒 1c. … nor make an attempt for the victim', denied, await patch(atk.token, `${A}q9_${victim}`, { userId: victim, quizId: 'q9', status: 'abandoned' }));
    t('🔒 1d. … nor label their own attempt as the victim\'s', denied, await patch(atk.token, `${A}q9_${atk.uid}`, { userId: victim, quizId: 'q9', correctCount: 0 }));
    t('🔒 1e. … nor write an id that only contains their uid', denied, await patch(atk.token, `${A}q9_${atk.uid}x`, { quizId: 'q9' }));
    t('🔒 1f. no sign-in reads nothing', denied, await get(null, `${A}q1_${victim}`));
    t('✅ 1g. a sign-in still reads (unchanged)', ok, await get(atk.token, `${A}q1_${victim}`));

    // 2. the owner
    t('✅ 2a. own uid: starts an attempt', ok, await patch(self.token, `${A}q1_${self.uid}`, { userId: self.uid, quizId: 'q1', status: 'started' }));
    t('✅ 2b. … merge-saves without sending userId', ok, await patch(self.token, `${A}q1_${self.uid}`, { status: 'pending', correctCount: 3 }));
    t('🔒 2c. … cannot re-label it as the victim\'s', denied, await patch(self.token, `${A}q1_${self.uid}`, { userId: victim }));
    t('✅ 2d. proven link: starts an attempt for its user', ok, await patch(good.token, `${A}q1_${honest}`, { userId: honest, quizId: 'q1', status: 'started' }));
    t('✅ 2e. … a first write with no userId (Watch first)', ok, await patch(good.token, `${A}q2_${honest}`, { watchFirst: 'seen' }));
    t('✅ 2f. … a quiz id with underscores', ok, await patch(good.token, `${A}cp_200_s1_${honest}`, { userId: honest, status: 'started' }));
    t('🔒 2g. … but not the victim\'s', denied, await patch(good.token, `${A}q1_${victim}`, { correctCount: 10 }));

    // 3. an unproven link
    t('🔒 3a. an unproven link cannot write its target\'s attempt', denied, await patch(old.token, `${A}q1_${honest}`, { correctCount: 10 }));

    // 4. the shortcut, and the admin
    t('✅ 4a. exam-session id: a sign-in writes it', ok, await patch(atk.token, `${A}exam-s1-${honest}`, { userId: honest, status: 'approved' }));
    t('✅ 4b. an admin grades the victim\'s attempt', ok, await patch(adm.token, `${A}q1_${victim}`, { status: 'approved', score: 2 }));
    console.log('rules-quiz-attempts.emu: OK — a quiz attempt is written by its owner (own uid or proven link) or an admin; exam- ids stay open');
})().catch((e) => { console.error(e.message || e); process.exit(1); });
