// Firestore + Functions EMULATOR test (not run by CI — needs Java + the emulators): 📝 profile_change_logs.
//   (PROFILE_LOG_RUN=1 is required: logProfileChange is only exported inside its Cloud Run service — see scripts/deploy-profile-log-run.sh)
//   PROFILE_LOG_RUN=1 PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth,functions \
//     --project intern-port-edfa7 "node scripts/rules-profile-log.emu.cjs"
// 1. The impersonation path that exists today: an anonymous sign-in links itself to the victim and edits the victim's name.
// 2. logProfileChange logs it with suspicious = true (and the attacker's uid when the emulator passes the auth context).
// 3. The log: an admin reads it; the attacker / any client can neither read nor write it.
const assert = require('assert');
const P = 'projects/intern-port-edfa7/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const hdr = (tok) => Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {});
const post = (url, body, tok) => j(url, { method: 'POST', headers: hdr(tok), body: JSON.stringify(body) });
const val = (v) => typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const patch = (tok, path, data) => j(`${FS}/${path}?${Object.keys(data).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: hdr(tok), body: JSON.stringify({ fields: fields(data) }) });
const list = (tok, col) => j(`${FS}/${col}?pageSize=50`, { headers: hdr(tok) });
const plain = (d) => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, v.stringValue ?? v.booleanValue ?? v.nullValue ?? (v.arrayValue ? (v.arrayValue.values || []).map((x) => x.stringValue ?? x.mapValue) : v)]));
async function anon() { const s = await post(AUTH + '/accounts:signUp?key=fake', { returnSecureToken: true }); return { uid: s.body.localId, token: s.body.idToken }; }
async function admin(name) {
    const s = await post(AUTH + '/accounts:signUp?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    await post(AUTH + '/accounts:update?key=fake', { localId: s.body.localId, customAttributes: JSON.stringify({ admin: true }) }, 'owner');
    const t = await post(AUTH + '/accounts:signInWithPassword?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    return { uid: s.body.localId, token: t.body.idToken };
}
const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 300));
const ok = (r) => r.status === 200, denied = (r) => r.status === 403;

(async () => {
    const stamp = Date.now(), victim = 'Uvictim' + stamp;
    const atk = await anon(), adm = await admin('adm' + stamp);
    t('seed the victim (as owner, bypasses rules)', ok, await patch('owner', `users/${victim}`, { displayName: 'Victim', nickName: 'Vic', score: 14, enrollmentCode: 'C1' }));
    t('🔴 today: an anonymous sign-in links itself to the victim', ok, await patch(atk.token, `user_auth_links/${atk.uid}`, { authUid: atk.uid, effectiveUserId: victim, displayName: 'Mallory' }));
    t('🔴 today: … and edits the victim\'s name', ok, await patch(atk.token, `users/${victim}`, { nickName: 'Hacked' }));
    t('… but not the points', denied, await patch(atk.token, `users/${victim}`, { score: 999 }));

    let log = null;
    for (let i = 0; i < 40 && !log; i++) {
        await new Promise((r) => setTimeout(r, 500));
        const r = await list('owner', 'profile_change_logs');
        log = ((r.body && r.body.documents) || []).map(plain).find((d) => d.userId === victim);
    }
    assert.ok(log, 'logProfileChange wrote a log for the victim');
    assert.equal(log.suspicious, true, 'the impersonation edit is logged suspicious');
    const ch = (log.changes || []).map((c) => c.fields ? plain({ fields: c.fields }) : c);
    assert.deepEqual(ch.map((c) => [c.field, c.before, c.after]), [['nickName', 'Vic', 'Hacked']], 'logged nickName Vic → Hacked');
    console.log('   log:', JSON.stringify({ editorUid: log.editorUid, editorType: log.editorType, reasons: log.reasons, suspicious: log.suspicious, targetName: log.targetName }));
    // the emulator sends a fake principal ('fake-auth-id@…'), so the uid is checked live (docs: What usually lies), not here
    if (log.editorUid && !/^fake-auth-id/.test(log.editorUid)) assert.equal(log.editorUid, atk.uid, 'the attacker uid is recorded');

    t('admin reads the log', ok, await list(adm.token, 'profile_change_logs'));
    t('the attacker cannot read the log', denied, await list(atk.token, 'profile_change_logs'));
    t('the attacker cannot write a log', denied, await patch(atk.token, 'profile_change_logs/fake' + stamp, { userId: victim, suspicious: false }));
    t('even an admin client cannot write a log', denied, await patch(adm.token, 'profile_change_logs/fake2' + stamp, { userId: victim }));
    console.log('rules-profile-log.emu: OK — impersonation edit logged suspicious; log admin-read-only, no client writes');
})().catch((e) => { console.error(e); process.exit(1); });
