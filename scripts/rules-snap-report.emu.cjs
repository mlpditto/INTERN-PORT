// Firestore EMULATOR test (not run by CI — it needs Java + the emulators): V101.534 💊 Label Snap S18 "แจ้งข้อมูลผิด"
// (docs/features/label-snap.md S18d–e) in the existing `reports` collection.
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-snap-report.emu.cjs"
// A player creates only their own report, doc id snap_<cardId>_<dataVer>_<uid>, exact fields + limits; one per card per person per
// card-data version (a second set() of the same doc = an update = refused); players never read / edit / delete; admins read and set
// status; access_request reports keep their old open create.
const assert = require('assert');
const P = 'projects/intern-port-edfa7/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const COL = 'reports';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const post = (url, body, auth) => j(url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, auth ? { Authorization: 'Bearer ' + auth } : {}), body: JSON.stringify(body) });
async function mkUser(name, admin) {
    const s = await post(AUTH + '/accounts:signUp?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    await post(AUTH + '/accounts:update?key=fake', { localId: s.body.localId, customAttributes: JSON.stringify({ admin: !!admin }) }, 'owner');
    const t = await post(AUTH + '/accounts:signInWithPassword?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    return { uid: s.body.localId, token: t.body.idToken };
}
const val = (v) => v === null ? { nullValue: null } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { stringValue: String(v) };
const fields = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'at').map(([k, v]) => [k, val(v)]));
// like the client's doc(id).set(d) with at = serverTimestamp(): no exists precondition, so a second set of the same id is an update
const set = (u, id, data) => post(`${FS}:commit`, { writes: [{ update: { name: `${P}/${COL}/${id}`, fields: fields(data) }, updateTransforms: 'at' in data ? [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] : [] }] }, u && u.token);
const get = (u, id) => j(`${FS}/${COL}/${id}`, { headers: { Authorization: 'Bearer ' + u.token } });
const patch = (u, id, data) => j(`${FS}/${COL}/${id}?${Object.keys(data).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + u.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: fields(data) }) });
const del = (u, id) => j(`${FS}/${COL}/${id}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + u.token } });
const ok = (r) => r.status === 200, denied = (r) => r.status === 403;

(async () => {
    const stamp = Date.now(), a = await mkUser('a' + stamp), b = await mkUser('b' + stamp), adm = await mkUser('adm' + stamp, true);
    let pass = 0, fail = 0;   // SOFT=1: count instead of stop (to show the production rules fail it)
    const t = (name, cond, r) => { if (process.env.SOFT && !cond(r)) { fail++; console.log('FAIL ' + name + ' → ' + r.status); return; } assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 200)); pass++; };
    const DV = 'v4-2026-12-12';
    const rep = (u, over) => Object.assign({ type: 'snap_card', game: 'snap', cardId: 'cpm', dataVer: DV, part: 'dose', text: 'ขนาดยาไม่ตรงฉลาก', source: '',
        uid: u.uid, userId: 'U123', lv: 1, appVer: 'V101.534', status: 'รอดู', at: 1 }, over || {});
    const idOf = (u, card, dv) => 'snap_' + (card || 'cpm') + '_' + (dv || DV) + '_' + u.uid;

    const mine = idOf(a);
    t('a player sends their own report', ok, await set(a, mine, rep(a)));
    t('the same card again (one per card per person)', denied, await set(a, mine, rep(a, { text: 'ส่งซ้ำอีกครั้ง' })));
    t('the same card after a new card-data version', ok, await set(a, idOf(a, 'cpm', 'v5-2027-01-01'), rep(a, { dataVer: 'v5-2027-01-01' })));
    t('another card', ok, await set(a, idOf(a, 'ors'), rep(a, { cardId: 'ors', part: 'clue' })));
    t('another player, the same card', ok, await set(b, idOf(b), rep(b)));
    for (const part of ['clue', 'name', 'tell', 'other']) t('part ' + part, ok, await set(a, idOf(a, 'p-' + part), rep(a, { cardId: 'p-' + part, part })));
    t('no userId / appVer (optional)', ok, await set(a, idOf(a, 'opt'), (() => { const d = rep(a, { cardId: 'opt' }); delete d.userId; delete d.appVer; return d; })()));
    t('200 characters + a 120-character source', ok, await set(a, idOf(a, 'long'), rep(a, { cardId: 'long', text: 'ก'.repeat(200), source: 's'.repeat(120) })));
    t('not signed in', denied, await set(null, 'snap_cpm_' + DV + '_x', rep({ uid: 'x' })));
    t('as someone else (uid)', denied, await set(a, idOf(b, 'zz'), rep(b, { cardId: 'zz' })));
    t('own uid but a doc id of someone else', denied, await set(a, idOf(b, 'zy'), rep(a, { cardId: 'zy' })));
    t('a doc id that does not match the card', denied, await set(a, idOf(a, 'ors2'), rep(a, { cardId: 'cpm' })));
    t('a doc id without the data version', denied, await set(a, 'snap_cpm2_' + a.uid, rep(a, { cardId: 'cpm2' })));
    t('an extra field', denied, await set(a, idOf(a, 'x1'), rep(a, { cardId: 'x1', name: 'นาย ก' })));
    t('a missing field (text)', denied, await set(a, idOf(a, 'x2'), (() => { const d = rep(a, { cardId: 'x2' }); delete d.text; return d; })()));
    t('an unknown part', denied, await set(a, idOf(a, 'x3'), rep(a, { cardId: 'x3', part: 'price' })));
    t('text 3 characters', denied, await set(a, idOf(a, 'x4'), rep(a, { cardId: 'x4', text: 'abc' })));
    t('text 201 characters', denied, await set(a, idOf(a, 'x5'), rep(a, { cardId: 'x5', text: 'ก'.repeat(201) })));
    t('source 121 characters', denied, await set(a, idOf(a, 'x6'), rep(a, { cardId: 'x6', source: 's'.repeat(121) })));
    t('status already แก้แล้ว', denied, await set(a, idOf(a, 'x7'), rep(a, { cardId: 'x7', status: 'แก้แล้ว' })));
    t('level 4', denied, await set(a, idOf(a, 'x8'), rep(a, { cardId: 'x8', lv: 4 })));
    t('a card id with odd characters', denied, await set(a, 'snap_A_B_' + DV + '_' + a.uid, rep(a, { cardId: 'A_B' })));
    { const d = rep(a, { cardId: 'x9' }); delete d.at;
      t('a client time instead of the server time', denied, await post(`${FS}:commit`, { writes: [{ update: { name: `${P}/${COL}/${idOf(a, 'x9')}`, fields: Object.assign(fields(d), { at: { integerValue: '5' } }) } }] }, a.token)); }
    t('type snap_card under a non-snap id', denied, await set(a, 'other' + stamp, rep(a)));
    t('a snap_ id with another type', denied, await set(a, 'snap_trick_' + stamp, { type: 'access_request', userId: 'U1', status: 'รอตรวจ' }));
    t('access_request keeps its old open create', ok, await set(a, 'req' + stamp, { type: 'access_request', userId: 'U1', status: 'รอตรวจ' }));
    t('access_request not signed in still works', ok, await set(null, 'req2' + stamp, { type: 'access_request', userId: 'U2', status: 'รอตรวจ' }));
    t('the player cannot read their report', denied, await get(a, mine));
    t('another player cannot read it', denied, await get(b, mine));
    t('the player cannot edit it', denied, await patch(a, mine, { text: 'แก้ข้อความ' }));
    t('the player cannot delete it', denied, await del(a, mine));
    t('an admin reads it', ok, await get(adm, mine));
    for (const status of ['แก้แล้ว', 'ไม่แก้', 'รอดู']) t('an admin sets status ' + status, ok, await patch(adm, mine, { status }));
    t('an admin deletes it', ok, await del(adm, mine));
    if (fail) { console.log('rules-snap-report.emu: ' + pass + ' pass · ' + fail + ' FAIL'); process.exit(1); }
    console.log('rules-snap-report.emu: ALL PASS · ' + pass + ' cases');
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
