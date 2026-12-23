// Firestore EMULATOR test (not run by CI — it needs Java + the emulators): the 📰 Intern Zine INTERN SIDE (V101.612, public/intern-zine.js)
// against the CURRENT firestore.rules, unchanged. It sends the page's own payloads (buildStory / buildResend + serverTimestamp, exactly as
// send() writes them) and the page's own queries, for an email login and for a LINE login (linked user id).
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-zine-reader.emu.cjs"
const assert = require('assert'), path = require('path');
const Z = require(path.resolve('public/intern-zine.js'));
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
const TS = (ks) => ks.map((k) => ({ fieldPath: k, setToServerValue: 'REQUEST_TIME' }));
// collection().add(doc + createdAt/updatedAt serverTimestamp)
const add = (u, col, id, data) => post(`${FS}:commit`, { writes: [{ update: { name: `${P}/${col}/${id}`, fields: fields(data) }, currentDocument: { exists: false }, updateTransforms: TS(['createdAt', 'updatedAt']) }] }, u.token);
// doc(id).update(doc + updatedAt serverTimestamp)
const update = (u, col, id, data, ts) => post(`${FS}:commit`, { writes: [{ update: { name: `${P}/${col}/${id}`, fields: fields(data) }, updateMask: { fieldPaths: Object.keys(data) }, currentDocument: { exists: true }, updateTransforms: TS(ts || ['updatedAt']) }] }, u.token);
const seed = (col, id, data) => post(`${FS}:commit`, { writes: [{ update: { name: `${P}/${col}/${id}`, fields: fields(data) } }] }, 'owner');
const ok = (r) => r.status === 200, denied = (r) => r.status === 403;
const runQ = (u, col, filters) => post(`${FS}:runQuery`, { structuredQuery: { from: [{ collectionId: col }], where: filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } } } }, u.token);
const eq = (f, v) => ({ fieldFilter: { field: { fieldPath: f }, op: 'EQUAL', value: val(v) } }), has = (f, v) => ({ fieldFilter: { field: { fieldPath: f }, op: 'ARRAY_CONTAINS', value: val(v) } });

(async () => {
    const stamp = Date.now(), a = await mkUser('za' + stamp), b = await mkUser('zb' + stamp), lin = await mkUser('zl' + stamp), adm = await mkUser('zadm' + stamp, true);
    const t = (name, cond, r) => assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 240));
    const linUser = 'U' + stamp;
    t('seed the LINE auth link (server-written)', ok, await seed('user_auth_links', lin.uid, { effectiveUserId: linUser, verified: true, verifiedUserId: linUser }));
    const S = 'zine_stories', I = 'zine_issues';
    const now = new Date('2026-12-23T12:30:00+07:00').getTime();
    const ctx = (uid, auth) => ({ userId: uid, authUid: auth, group: ' rx2569 ', now, displayName: 'Mint', site: 'ร้านยาสาขา A', week: Z.weekOf('2026-12-01', now) });
    const form = { category: 'counter', title: 'x'.repeat(80), body: 'ก'.repeat(700), quote: 'q'.repeat(150), learned: ['a'.repeat(99), '', 'b', 'c', 'd'], site: 's'.repeat(99), tick: true };

    // write: the page's buildStory (cut to the limits) + createdAt/updatedAt
    const mine = 'r' + stamp + '_a', linS = 'r' + stamp + '_l';
    t('email login: the page\'s new story (cut to the limits) is accepted', ok, await add(a, S, mine, Z.buildStory(form, ctx(a.uid, a.uid))));
    t('LINE login: the page\'s new story with the linked user id is accepted', ok, await add(lin, S, linS, Z.buildStory(form, ctx(linUser, lin.uid))));
    t('no tick: the same payload is refused (the page keeps Send off)', denied, await add(a, S, 'r' + stamp + '_n', Z.buildStory(Object.assign({}, form, { tick: false }), ctx(a.uid, a.uid))));
    t('a Public intern (group PUBLIC) passes the rules — the page itself blocks it', ok, await add(b, S, 'r' + stamp + '_p', Z.buildStory(form, Object.assign(ctx(b.uid, b.uid), { group: '' }))));
    // read: my stories this month (where authUid == me)
    for (const [who, u] of [['email', a], ['LINE', lin]])
        t(who + ' login: the card lists my stories (authUid == my login)', (r) => r.status === 200 && r.body.filter((x) => x.document).length === 1, await runQ(u, S, [eq('authUid', u.uid)]));
    // sent back with a note → the page's buildResend
    t('an admin sends it back with a note', ok, await update(adm, S, mine, { status: 'returned', note: 'ตัดชื่อร้านออก' }, []));
    t('the writer reads the note', (r) => r.status === 200 && r.body.some((x) => x.document && x.document.fields.note && x.document.fields.note.stringValue === 'ตัดชื่อร้านออก'), await runQ(a, S, [eq('authUid', a.uid)]));
    const resend = Z.buildResend(Object.assign({}, form, { body: 'แก้แล้ว ไม่มีชื่อร้าน' }), ctx(a.uid, a.uid));
    t('the page\'s resend (only the writer\'s fields, back to pending) is accepted', ok, await update(a, S, mine, resend));
    t('a second resend while pending is refused (edit only when sent back)', denied, await update(a, S, mine, resend));
    t('LINE: sent back, then the page\'s resend', ok, (await update(adm, S, linS, { status: 'returned', note: 'n' }, []), await update(lin, S, linS, Z.buildResend(form, ctx(linUser, lin.uid)))));
    // read: the reader's issue list (readers array-contains my user id + published == true)
    const issue = (over) => Object.assign({ group: 'RX2569', month: '2026-12', no: 1, headline: 'h', why: '', deadline: '2027-01-25', published: true, readers: [a.uid, linUser],
        stories: [{ id: mine, userId: a.uid, category: 'counter', title: 't', body: 'b', quote: '', learned: [], displayName: 'Mint', site: '', week: 4 }], numbers: { month: '2026-12', plays: 3, prevPlays: 2, members: 1, membersTotal: 2, winsHard: 0, prevWinsHard: 0, top: [] },
        decided: { title: '', pairs: [], note: '' } }, over || {});
    t('seed a published issue + a draft (admin writes)', ok, (await seed(I, 'd' + stamp, issue({ published: false })), await seed(I, 'p' + stamp, issue())));
    for (const [who, u, id] of [['email', a, a.uid], ['LINE', lin, linUser]])
        t(who + ' login: the reader\'s list query runs and finds only the published issue', (r) => r.status === 200 && r.body.filter((x) => x.document).length === 1 && r.body.find((x) => x.document).document.name.endsWith('/p' + stamp),
            await runQ(u, I, [has('readers', id), eq('published', true)]));
    t('a non-reader\'s list query returns nothing', (r) => r.status === 200 && !r.body.some((x) => x.document), await runQ(b, I, [has('readers', b.uid), eq('published', true)]));
    console.log('PASS: intern Zine reader + story form under the CURRENT rules — the page\'s new story (email + LINE), my-stories list, sent back with a note, the page\'s resend, the issue list query; no rules change needed');
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
