// Firestore EMULATOR test (not run by CI — it needs Java + the emulators): users.gm (🎮 GM, V101.412) is written by an admin only.
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:start --only firestore,auth --project intern-port-edfa7
//   node scripts/rules-users-gm.emu.cjs
// Owner 2026-11-30: "user ตั้งให้ตัวเองเป็น GM ไม่ได้ ต้องให้ ADMIN ตั้งให้เท่านั้น". The same helpers as rules-users-registered.emu.cjs (+ booleans).
const assert = require('assert');
const FS = 'http://127.0.0.1:8085/v1/projects/intern-port-edfa7/databases/(default)/documents', AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };

async function mkUser(name, admin) {
    const s = await j(AUTH + '/accounts:signUp?key=fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@test.local', password: 'test1234', returnSecureToken: true }) });
    await j(AUTH + '/accounts:update?key=fake', { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ localId: s.body.localId, customAttributes: JSON.stringify({ admin: !!admin }) }) });
    const t = await j(AUTH + '/accounts:signInWithPassword?key=fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@test.local', password: 'test1234', returnSecureToken: true }) });
    return { uid: s.body.localId, token: t.body.idToken };
}
const val = v => typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v } : { timestampValue: new Date().toISOString() };
const fields = o => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])) });
// create (POST ?documentId) or update (PATCH with an updateMask so it merges like set/merge does)
const create = (u, id, data) => j(`${FS}/users?documentId=${id}`, { method: 'POST', headers: { Authorization: 'Bearer ' + u.token, 'Content-Type': 'application/json' }, body: JSON.stringify(fields(data)) });
const patch = (u, id, data) => j(`${FS}/users/${id}?${Object.keys(data).map(k => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + u.token, 'Content-Type': 'application/json' }, body: JSON.stringify(fields(data)) });
const seed = (id, data) => j(`${FS}/users?documentId=${id}`, { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify(fields(data)) });
const ok = r => r.status === 200, denied = r => r.status === 403;

const unset = (u, id, key) => j(`${FS}/users/${id}?updateMask.fieldPaths=${key}`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + u.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: {} }) });   // a key in the mask with no value = delete it

(async () => {
    const stamp = Date.now(), a = await mkUser('ga' + stamp), b = await mkUser('gb' + stamp), adm = await mkUser('gadm' + stamp, true);
    const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 160));
    // 1. nobody makes themselves a GM: not when the doc is made, not later, not on a doc that has a score (the rule's legacy door)
    t('create my doc with gm', denied, await create(a, a.uid, { displayName: 'A', gm: true }));
    t('create my doc without gm', ok, await create(a, a.uid, { displayName: 'A' }));
    t('set gm on my doc', denied, await patch(a, a.uid, { gm: true }));
    t('set gm with another field', denied, await patch(a, a.uid, { nickname: 'x', gm: true }));
    const o = await mkUser('go' + stamp); await seed(o.uid, { displayName: 'Legacy', score: 4 });
    t('set gm on a doc with a score', denied, await patch(o, o.uid, { gm: true }));
    t('legacy doc: no client score (the server earns)', denied, await patch(o, o.uid, { score: 4.5 }));
    t('set gm on someone else', denied, await patch(b, a.uid, { gm: true }));
    // 2. the admin sets it and takes it away
    t('admin sets gm', ok, await patch(adm, a.uid, { gm: true }));
    // 3. a GM still edits their own profile, but cannot drop or change gm
    t('GM edits a profile field', ok, await patch(a, a.uid, { nickname: 'y' }));
    t('GM changes gm', denied, await patch(a, a.uid, { gm: false }));
    t('GM deletes gm', denied, await unset(a, a.uid, 'gm'));
    t('admin removes gm', ok, await unset(adm, a.uid, 'gm'));
    t('after: profile edits still fine', ok, await patch(a, a.uid, { nickname: 'z' }));
    console.log('PASS: users.gm — only an admin sets or removes it (create, update, legacy doc with a score, someone else); profile edits unchanged');
})().catch(e => { console.error(e); process.exit(1); });
