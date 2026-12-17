// Firestore EMULATOR test (not run by CI — it needs Java + the emulators): intern-hours lock (owner 2026-12-16, admin V102.763).
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-intern-hours-lock.emu.cjs"
// internHours (syncInternHours), decayLastDate (applyCheckinDecay) and timeNameApproved (an admin's ✅ Approve name) are written only by the
// server or an admin. An intern can still set their goal (internHoursTarget) and their time-clock name (timeName) — the hours just wait
// ('pending') until an admin approves that name. Made-up users only.
const assert = require('assert');
const FS = 'http://127.0.0.1:8085/v1/projects/intern-port-edfa7/databases/(default)/documents', AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
async function mkUser(name, admin) {
    const s = await j(AUTH + '/accounts:signUp?key=fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@test.local', password: 'test1234', returnSecureToken: true }) });
    await j(AUTH + '/accounts:update?key=fake', { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ localId: s.body.localId, customAttributes: JSON.stringify({ admin: !!admin }) }) });
    const t = await j(AUTH + '/accounts:signInWithPassword?key=fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@test.local', password: 'test1234', returnSecureToken: true }) });
    return { uid: s.body.localId, token: t.body.idToken };
}
const val = (v) => typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
    : typeof v === 'string' ? { stringValue: v } : v && typeof v === 'object' ? { mapValue: fields(v) } : { nullValue: null };
const fields = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])) });
const H = (u) => ({ Authorization: 'Bearer ' + (u === 'owner' ? 'owner' : u.token), 'Content-Type': 'application/json' });
const create = (u, col, id, data) => j(`${FS}/${col}?documentId=${id}`, { method: 'POST', headers: H(u), body: JSON.stringify(fields(data)) });
const patch = (u, col, id, data) => j(`${FS}/${col}/${id}?${Object.keys(data).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: H(u), body: JSON.stringify(fields(data)) });
const ok = (r) => r.status === 200, denied = (r) => r.status === 403;

(async () => {
    const st = Date.now(), a = await mkUser('ha' + st), adm = await mkUser('hadm' + st, true);
    let soft = 0; const t = (name, cond, r) => { if (process.env.SOFT) { if (!cond(r)) { soft++; console.log('differs: ' + name + ' → ' + r.status); } return; } assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 160)); };   // SOFT=1 on the production rules lists what this lock closes
    await create('owner', 'users', a.uid, { displayName: 'A', score: 0, enrollmentCode: 'C1', group: 'EXTERN', internHours: { status: 'pending', total: 32 } });

    for (const [k, v] of [['internHours', { status: 'ok', total: 999 }], ['decayLastDate', '2099-01-01'], ['timeNameApproved', 'Test Intern A']]) {
        t('users.' + k, denied, await patch(a, 'users', a.uid, { [k]: v }));
        t('users.' + k + ' + a profile field', denied, await patch(a, 'users', a.uid, { nickName: 'x', [k]: v }));
    }
    t('intern sets goal + time-clock name', ok, await patch(a, 'users', a.uid, { internHoursTarget: 280, timeName: 'Test Intern A' }));
    const n = await mkUser('hn' + st);
    t('a new doc carrying internHours', denied, await create(n, 'users', n.uid, { displayName: 'N', enrollmentCode: 'C2', createdAt: 1, score: 0, internHours: { status: 'ok', total: 500 } }));
    t('a new doc carrying timeNameApproved', denied, await create(n, 'users', n.uid, { displayName: 'N', enrollmentCode: 'C2', createdAt: 1, score: 0, timeNameApproved: 'X' }));
    t('a new doc carrying decayLastDate', denied, await create(n, 'users', n.uid, { displayName: 'N', enrollmentCode: 'C2', createdAt: 1, score: 0, decayLastDate: '2099-01-01' }));
    t('a plain new doc', ok, await create(n, 'users', n.uid, { displayName: 'N', enrollmentCode: 'C2', createdAt: 1, score: 0, group: 'EXTERN' }));
    t('admin approves the name', ok, await patch(adm, 'users', a.uid, { timeNameApproved: 'Test Intern A' }));
    t('admin writes internHours / decayLastDate', ok, await patch(adm, 'users', a.uid, { internHours: { status: 'ok', total: 40 }, decayLastDate: '2026-12-16' }));
    if (process.env.SOFT) return console.log(soft + ' case(s) differ');
    console.log('PASS: intern-hours lock — internHours / decayLastDate / timeNameApproved are server- or admin-only (alone, with a profile edit, or on create); goal + timeName stay the intern\'s');
})().catch((e) => { console.error(e); process.exit(1); });
