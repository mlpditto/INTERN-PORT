// Firestore EMULATOR test (CI job `rules`): V101.589 🐞 Report a bug — bug_reports (team only), bug_status (the reporter's own),
// bug_limits (nobody). The reportBug callable (admin SDK) is the only writer, so every client write is refused.
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-bug-report.emu.cjs"
const assert = require('assert');
const P = 'projects/intern-port-edfa7/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const post = (url, body, auth) => j(url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, auth ? { Authorization: 'Bearer ' + auth } : {}), body: JSON.stringify(body) });
async function mkUser(name, admin) {
    const s = await post(AUTH + '/accounts:signUp?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    await post(AUTH + '/accounts:update?key=fake', { localId: s.body.localId, customAttributes: JSON.stringify({ admin: !!admin }) }, 'owner');
    const t = await post(AUTH + '/accounts:signInWithPassword?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    return { uid: s.body.localId, token: t.body.idToken };
}
const val = v => typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : v === null ? { nullValue: null } : { stringValue: String(v) };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const tok = (u) => u === 'owner' ? 'owner' : u.token;
const put = (u, path, data) => j(`${FS}/${path}?${Object.keys(data).map(k => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + tok(u), 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: fields(data) }) });
const get = (u, path) => j(`${FS}/${path}`, { headers: { Authorization: 'Bearer ' + tok(u) } });
const del = (u, path) => j(`${FS}/${path}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + tok(u) } });
const query = (u, col, field, value) => post(`${FS}:runQuery`, { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: val(value) } } } }, tok(u));
const ok = r => r.status === 200, denied = r => r.status === 403;

(async () => {
    const s = Date.now(), a = await mkUser('a' + s), b = await mkUser('b' + s), adm = await mkUser('adm' + s, true);
    const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 200));
    const id = 'r' + s;
    // what the callable writes (admin SDK = 'owner' here)
    t('seed a team report', ok, await put('owner', 'bug_reports/' + id, { uid: a.uid, reporter: 'r-1a2b3c4d', page: 'game:sb', text: 'Sealed froze', status: 'open', issue: 42 }));
    t('seed the reporter status', ok, await put('owner', 'bug_status/' + id, { authUid: a.uid, page: 'game:sb', issue: 42, dup: false, status: 'open', fixed: false, createdAtMs: s }));
    t('seed a limit', ok, await put('owner', 'bug_limits/' + a.uid + '_2026-12-19', { uid: a.uid, day: '2026-12-19', n: 1 }));

    // bug_reports: admin read only
    t('the reporter cannot read the team copy', denied, await get(a, 'bug_reports/' + id));
    t('another intern cannot read it', denied, await get(b, 'bug_reports/' + id));
    t('the admin reads it (Nika)', ok, await get(adm, 'bug_reports/' + id));
    t('an intern cannot write a report directly', denied, await put(a, 'bug_reports/x' + s, { uid: a.uid, text: 'direct write', status: 'open' }));
    t('the admin does not write it from the page either (bugPublish does)', denied, await put(adm, 'bug_reports/' + id, { status: 'closed' }));
    t('an intern cannot delete it', denied, await del(a, 'bug_reports/' + id));

    // bug_status: the reporter reads only their own
    t('the reporter reads their status', ok, await get(a, 'bug_status/' + id));
    t('another intern cannot read it', denied, await get(b, 'bug_status/' + id));
    t('the admin reads it', ok, await get(adm, 'bug_status/' + id));
    const mine = await query(a, 'bug_status', 'authUid', a.uid);
    t('the History query (authUid == me) works', ok, mine);
    assert.equal(mine.body.filter(x => x.document).length, 1, 'one status for the reporter');
    t('a query for someone else is refused', denied, await query(b, 'bug_status', 'authUid', a.uid));
    t('the reporter cannot mark it fixed', denied, await put(a, 'bug_status/' + id, { fixed: true }));
    t('the reporter cannot make one up', denied, await put(a, 'bug_status/y' + s, { authUid: a.uid, page: 'hub', status: 'open' }));

    // bug_limits: nobody from the page
    t('the reporter cannot read the counter', denied, await get(a, 'bug_limits/' + a.uid + '_2026-12-19'));
    t('the reporter cannot reset the counter', denied, await put(a, 'bug_limits/' + a.uid + '_2026-12-19', { n: 0 }));
    t('the reporter cannot delete the counter', denied, await del(a, 'bug_limits/' + a.uid + '_2026-12-19'));
    t('even the admin page does not touch it', denied, await get(adm, 'bug_limits/' + a.uid + '_2026-12-19'));
    // the public switch (dry run until an admin sets it): an intern cannot turn GitHub on
    t('an intern cannot switch reports to public', denied, await put(a, 'app_settings/bug_report', { public: true }));
    t('the admin can (Nika)', ok, await put(adm, 'app_settings/bug_report', { public: false }));
    console.log('rules-bug-report: OK — bug_reports admin read only; bug_status own read only (+ History query); bug_limits no client access; no client writes anywhere');
})().catch(e => { console.error(e); process.exit(1); });
