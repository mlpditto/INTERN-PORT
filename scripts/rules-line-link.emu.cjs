// Firestore EMULATOR test (not run by CI — needs Java + the emulators): 🔐 stage A switch, docs/features/line-link-verify.md.
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth \
//     --project intern-port-edfa7 "node scripts/rules-line-link.emu.cjs"
// On the production rules (before the switch) this test FAILS at its first step: an anonymous sign-in can link itself to anyone.
// On the switch rules:
//   1. a LINE (anonymous) sign-in can no longer write user_auth_links, not even with a forged verified:true
//   2. a link left from before the switch that linkLine could not prove opens nothing (users doc, assigned goals)
//   3. a link the server proved (verified:true, verifiedUserId == effectiveUserId) works as before
//   4. a Google sign-in's link works as before (its own Connect Google code rules), and Google can still write its link
const assert = require('assert');
const P = 'projects/intern-port-edfa7/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const hdr = (tok) => Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {});
const post = (url, body, tok) => j(url, { method: 'POST', headers: hdr(tok), body: JSON.stringify(body) });
const val = (v) => Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : v === null ? { nullValue: null } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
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
    const stamp = Date.now(), victim = 'Uvictim' + stamp, honest = 'Uhonest' + stamp, gUser = 'Ugoogle' + stamp;
    const atk = await anon(), old = await anon(), good = await anon(), g = await google('g' + stamp);
    // seed as the owner (bypasses rules): three users and a goal assigned to the victim
    t('seed victim', ok, await patch('owner', `users/${victim}`, { displayName: 'Victim', nickName: 'Vic', score: 14 }));
    t('seed honest', ok, await patch('owner', `users/${honest}`, { displayName: 'Honest', nickName: 'Hon', score: 3 }));
    t('seed google user', ok, await patch('owner', `users/${gUser}`, { displayName: 'G', nickName: 'Gee', score: 1 }));
    t('seed goal', ok, await patch('owner', `assigned_goals/goal${stamp}`, { title: 'x', recipientIds: [victim] }));

    // 1. the impersonation: an anonymous sign-in points its own link at the victim (with or without a forged verified:true)
    t('🔐 1a. anonymous cannot link itself to the victim', denied, await patch(atk.token, `user_auth_links/${atk.uid}`, { authUid: atk.uid, effectiveUserId: victim }));
    t('🔐 1b. … not even with a forged verified:true', denied, await patch(atk.token, `user_auth_links/${atk.uid}`, { authUid: atk.uid, effectiveUserId: victim, verified: true, verifiedUserId: victim }));
    t('🔐 1c. … nor its own userId (the server writes LINE links now)', denied, await patch(atk.token, `user_auth_links/${atk.uid}`, { authUid: atk.uid, effectiveUserId: honest }));
    t('🔐 1d. the attacker cannot read the victim', denied, await get(atk.token, `users/${victim}`));

    // 2. a link written before the switch that linkLine never proved (verified missing / false)
    t('seed an old unproven link', ok, await patch('owner', `user_auth_links/${old.uid}`, { authUid: old.uid, effectiveUserId: victim }));
    t('🔐 2a. an unproven old link cannot read the victim', denied, await get(old.token, `users/${victim}`));
    t('🔐 2b. … nor edit the victim\'s name', denied, await patch(old.token, `users/${victim}`, { nickName: 'Hacked' }));
    t('🔐 2c. … nor read a goal assigned to the victim', denied, await get(old.token, `assigned_goals/goal${stamp}`));
    t('seed linkLine\'s "unproven" result', ok, await patch('owner', `user_auth_links/${old.uid}`, { verified: false, verifiedUserId: null }));
    t('🔐 2d. verified:false opens nothing either', denied, await get(old.token, `users/${victim}`));
    t('seed a verified flag for another userId', ok, await patch('owner', `user_auth_links/${old.uid}`, { verified: true, verifiedUserId: honest }));
    t('🔐 2e. verified for another userId does not count (verifiedUserId must equal effectiveUserId)', denied, await get(old.token, `users/${victim}`));

    // 3. a link the server proved (what linkLine writes)
    t('seed a proven link', ok, await patch('owner', `user_auth_links/${good.uid}`, { authUid: good.uid, effectiveUserId: honest, rawLiffUserId: honest, verified: true, verifiedUserId: honest, verifiedLineUid: honest }));
    t('✅ 3a. a proven link reads its user', ok, await get(good.token, `users/${honest}`));
    t('✅ 3b. … and edits its own name', ok, await patch(good.token, `users/${honest}`, { nickName: 'Hon2' }));
    t('✅ 3c. … but still not the points', denied, await patch(good.token, `users/${honest}`, { score: 999 }));
    t('✅ 3d. … and reads its own link', ok, await get(good.token, `user_auth_links/${good.uid}`));
    t('🔐 3e. … but cannot rewrite it to the victim', denied, await patch(good.token, `user_auth_links/${good.uid}`, { effectiveUserId: victim }));
    t('🔐 3f. … and cannot read the victim', denied, await get(good.token, `users/${victim}`));

    // 4. Google: the link (made with a Connect Google code) stays trusted without verified
    t('seed a Google link', ok, await patch('owner', `user_auth_links/${g.uid}`, { authUid: g.uid, effectiveUserId: gUser }));
    t('✅ 4a. a Google sign-in reads its linked user', ok, await get(g.token, `users/${gUser}`));
    t('✅ 4b. Google can re-upsert its own link (same userId)', ok, await patch(g.token, `user_auth_links/${g.uid}`, { authUid: g.uid, effectiveUserId: gUser, lastSeenAt: 'x' }));
    t('🔐 4c. Google cannot repoint its link without a code', denied, await patch(g.token, `user_auth_links/${g.uid}`, { authUid: g.uid, effectiveUserId: victim }));
    console.log('rules-line-link.emu: OK — anonymous cannot write links; unproven links open nothing; proven and Google links work');
})().catch((e) => { console.error(e.message || e); process.exit(1); });
