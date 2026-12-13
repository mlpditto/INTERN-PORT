// Firestore EMULATOR test (not run by CI — it needs Java + the emulators): the 📰 Intern Zine rules (docs/features/intern-zine.md).
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-zine.emu.cjs"
// zine_stories: own story, sent as pending with the box ticked, length limits, no self-approve, edit only after returned,
// writer + admins read. zine_issues: admins write; an intern reads a published issue only when their user id is in readers.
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
const val = (v) => v === null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } }
    : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
    : typeof v === 'object' ? { mapValue: { fields: fields(v) } } : { stringValue: String(v) };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const H = (u) => ({ Authorization: 'Bearer ' + u.token, 'Content-Type': 'application/json' });
const create = (u, col, id, data) => post(`${FS}:commit`, { writes: [{ update: { name: `${P}/${col}/${id}`, fields: fields(data) }, currentDocument: { exists: false } }] }, u.token);
const get = (u, col, id) => j(`${FS}/${col}/${id}`, { headers: H(u) });
const patch = (u, col, id, data) => j(`${FS}/${col}/${id}?${Object.keys(data).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: H(u), body: JSON.stringify({ fields: fields(data) }) });
const del = (u, col, id) => j(`${FS}/${col}/${id}`, { method: 'DELETE', headers: H(u) });
const ok = (r) => r.status === 200, denied = (r) => r.status === 403;

(async () => {
    const stamp = Date.now(), a = await mkUser('a' + stamp), b = await mkUser('b' + stamp), lin = await mkUser('l' + stamp), adm = await mkUser('adm' + stamp, true);
    const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 200));
    // lin logs in through LINE: its auth link points at the user id "U" + stamp
    const linUser = 'U' + stamp;
    // only the server writes auth links, so seed it past the rules (emulator "owner" token)
    t('seed the LINE auth link', ok, await create({ token: 'owner' }, 'user_auth_links', lin.uid, { effectiveUserId: linUser, verified: true, verifiedUserId: linUser }));   // V101.541 link lock: only a verified link counts
    const s = (over) => Object.assign({ userId: a.uid, authUid: a.uid, group: 'RX2569', month: '2026-12', category: 'case', title: 'ถามอีกข้อเดียว', body: 'เรื่องสั้น', quote: '', learned: ['ถามยาที่ใช้อยู่'], tick: true, displayName: 'Mint', site: 'ร้านยา', week: 2, status: 'pending' }, over || {});
    let n = 0; const id = () => 's' + stamp + '_' + (n++);
    const S = 'zine_stories', I = 'zine_issues';

    const mine = id();
    t('an intern sends their own story (pending, ticked)', ok, await create(a, S, mine, s()));
    t('a LINE login sends as its linked user id', ok, await create(lin, S, id(), s({ userId: linUser, authUid: lin.uid })));
    t('without the tick', denied, await create(a, S, id(), s({ tick: false })));
    t('with no tick field', denied, await create(a, S, id(), (() => { const d = s(); delete d.tick; return d; })()));
    t('sent as approved', denied, await create(a, S, id(), s({ status: 'approved' })));
    t('as someone else (authUid)', denied, await create(a, S, id(), s({ authUid: b.uid })));
    t('for another user id', denied, await create(a, S, id(), s({ userId: b.uid })));
    t('body 600 chars', ok, await create(a, S, id(), s({ body: 'ก'.repeat(600) })));
    t('body 601 chars', denied, await create(a, S, id(), s({ body: 'ก'.repeat(601) })));
    t('empty body', denied, await create(a, S, id(), s({ body: '' })));
    t('title 61 chars', denied, await create(a, S, id(), s({ title: 'x'.repeat(61) })));
    t('quote 121 chars', denied, await create(a, S, id(), s({ quote: 'x'.repeat(121) })));
    t('4 learned lines', denied, await create(a, S, id(), s({ learned: ['1', '2', '3', '4'] })));
    t('a learned line of 81 chars', denied, await create(a, S, id(), s({ learned: ['ok', 'x'.repeat(81)] })));
    t('an unknown category', denied, await create(a, S, id(), s({ category: 'gossip' })));
    t('a bad month', denied, await create(a, S, id(), s({ month: '2026-13' })));
    t('an admin note from the intern', denied, await create(a, S, id(), s({ note: 'ok' })));
    t('the writer reads it', ok, await get(a, S, mine));
    t('another intern cannot read it', denied, await get(b, S, mine));
    t('an admin reads it', ok, await get(adm, S, mine));
    const myQ = (u, field, v) => post(`${FS}:runQuery`, { structuredQuery: { from: [{ collectionId: S }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: v } } } } }, u.token);
    t('the writer lists their stories (authUid == me)', (r) => r.status === 200 && r.body.some((x) => x.document && x.document.name.endsWith('/' + mine)), await myQ(a, 'authUid', a.uid));
    t('an intern cannot list another intern\'s stories', denied, await myQ(b, 'authUid', a.uid));
    t('the writer cannot edit while pending', denied, await patch(a, S, mine, { body: 'แก้' }));
    t('the writer cannot approve it', denied, await patch(a, S, mine, { status: 'approved' }));
    t('an admin returns it with a note', ok, await patch(adm, S, mine, { status: 'returned', note: 'ตัดชื่อร้านออก' }));
    t('returned: the writer cannot approve it', denied, await patch(a, S, mine, { status: 'approved' }));
    t('returned: the writer cannot change the note', denied, await patch(a, S, mine, { status: 'pending', note: '' }));
    t('returned: the writer cannot move it to another group', denied, await patch(a, S, mine, { status: 'pending', group: 'OTHER' }));
    t('returned: the writer edits and sends again (pending)', ok, await patch(a, S, mine, { body: 'แก้แล้ว', status: 'pending' }));
    t('an admin approves it', ok, await patch(adm, S, mine, { status: 'approved' }));
    t('approved: the writer cannot delete it', denied, await del(a, S, mine));
    const gone = id();
    t('another story', ok, await create(a, S, gone, s()));
    t('pending: the writer deletes it', ok, await del(a, S, gone));

    const iss = 'i' + stamp, issue = { group: 'RX2569', month: '2026-12', no: 0, headline: 'h', published: true, readers: [a.uid, linUser], stories: [{ title: 't' }], numbers: { plays: 3 } };
    t('an intern cannot write an issue', denied, await create(a, I, 'x' + stamp, issue));
    t('an admin writes an issue', ok, await create(adm, I, iss, issue));
    t('a reader reads it', ok, await get(a, I, iss));
    t('a LINE reader (linked id in readers) reads it', ok, await get(lin, I, iss));
    t('a non-reader cannot read it', denied, await get(b, I, iss));
    // the reader page lists issues with where(readers array-contains myUserId) + where(published == true)
    const q = (u, uid, pub) => post(`${FS}:runQuery`, { structuredQuery: { from: [{ collectionId: I }], where: { compositeFilter: { op: 'AND', filters: [
        { fieldFilter: { field: { fieldPath: 'readers' }, op: 'ARRAY_CONTAINS', value: { stringValue: uid } } }].concat(pub ? [
        { fieldFilter: { field: { fieldPath: 'published' }, op: 'EQUAL', value: { booleanValue: true } } }] : []) } } } }, u.token);
    const qa = await q(a, a.uid, true);
    t('the list query (readers contains me + published) runs', (r) => r.status === 200 && r.body.some((x) => x.document && x.document.name.endsWith('/' + iss)), qa);
    t('the LINE list query with the linked id runs', (r) => r.status === 200 && r.body.some((x) => x.document), await q(lin, linUser, true));
    t('a list query without published == true is refused', denied, await q(a, a.uid, false));
    t('a reader cannot edit it', denied, await patch(a, I, iss, { headline: 'x' }));
    t('an admin unpublishes it', ok, await patch(adm, I, iss, { published: false }));
    t('unpublished: the reader cannot read it', denied, await get(a, I, iss));
    t('an admin still reads it', ok, await get(adm, I, iss));
    // 👥 owner 2026-12-12 "แก้กลุ่ม ต้องให้ ADMIN จัดการให้": an intern cannot change their own group; the enrollment write and admins can
    const U = 'users', me = { token: 'owner' };
    t('seed an enrolled intern', ok, await create(me, U, a.uid, { displayName: 'Mint', group: 'RX2569', enrollmentCode: 'C1' }));
    t('the intern edits a profile field', ok, await patch(a, U, a.uid, { nickname: 'มิ้นท์' }));
    for (const [k, v] of [['group', 'OTHER'], ['division', 'X'], ['memberships', [{ division: 'X', group: 'OTHER' }]], ['extraGroups', ['OTHER']]])
        t('the intern cannot change their own ' + k, denied, await patch(a, U, a.uid, { [k]: v }));
    t('the intern cannot change the group with a profile edit', denied, await patch(a, U, a.uid, { nickname: 'x', group: 'OTHER' }));
    t('a hand-written linkedByEnrollmentAt does not open it', denied, await patch(a, U, a.uid, { group: 'OTHER', linkedByEnrollmentAt: '2026-12-12' }));
    // the enrollment write (index.html claimEnrollmentCode): set(merge) with linkedByEnrollmentAt = serverTimestamp()
    const enroll = (u, id, data) => post(`${FS}:commit`, { writes: [{ update: { name: `${P}/${U}/${id}`, fields: fields(data) }, updateMask: { fieldPaths: Object.keys(data) },
        updateTransforms: [{ fieldPath: 'linkedByEnrollmentAt', setToServerValue: 'REQUEST_TIME' }] }] }, u.token);
    t('the enrollment write sets the group from the code', ok, await enroll(a, a.uid, { group: 'RX2570', division: 'RX', enrollmentCode: 'C2' }));
    t('the group is the code\'s', (r) => r.status === 200 && r.body.fields.group.stringValue === 'RX2570', await get(a, U, a.uid));
    t('an admin changes the group', ok, await patch(adm, U, a.uid, { group: 'RX2571', extraGroups: ['RX2569'] }));
    console.log('PASS: zine rules — own pending ticked stories within the limits, no self-approve, edit only when returned, writer + admin read; issues admin-written, read by readers once published; users.group: admin + the enrollment write only');
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
