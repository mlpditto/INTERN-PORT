// Firestore EMULATOR test (not run by CI — it needs Java + the emulators): 🔔 Telegram notifications (2026-12-04,
// docs/features/telegram-notify.md). tg_link_codes and tg_links are server-only; users.tgLinked / tgLinkedAtMs are server-written.
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-tg-notify.emu.cjs"
// Same REST helpers as rules-users-gm.emu.cjs.
const assert = require('assert');
const FS = 'http://127.0.0.1:8085/v1/projects/intern-port-edfa7/databases/(default)/documents', AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };

async function mkUser(name, admin) {
    const s = await j(AUTH + '/accounts:signUp?key=fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@test.local', password: 'test1234', returnSecureToken: true }) });
    await j(AUTH + '/accounts:update?key=fake', { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ localId: s.body.localId, customAttributes: JSON.stringify({ admin: !!admin }) }) });
    const t = await j(AUTH + '/accounts:signInWithPassword?key=fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@test.local', password: 'test1234', returnSecureToken: true }) });
    return { uid: s.body.localId, token: t.body.idToken };
}
const val = v => typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: String(v) };
const fields = o => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])) });
const H = (u, json) => Object.assign({ Authorization: 'Bearer ' + (u === 'owner' ? 'owner' : u.token) }, json ? { 'Content-Type': 'application/json' } : {});
const create = (u, col, id, data) => j(`${FS}/${col}?documentId=${id}`, { method: 'POST', headers: H(u, true), body: JSON.stringify(fields(data)) });
const patch = (u, col, id, data) => j(`${FS}/${col}/${id}?${Object.keys(data).map(k => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: H(u, true), body: JSON.stringify(fields(data)) });
const get = (u, col, id) => j(`${FS}/${col}/${id}`, { headers: H(u) });
const list = (u, col) => j(`${FS}/${col}`, { headers: H(u) });
const del = (u, col, id) => j(`${FS}/${col}/${id}`, { method: 'DELETE', headers: H(u) });
const ok = r => r.status === 200, denied = r => r.status === 403;

(async () => {
    const stamp = Date.now(), a = await mkUser('ta' + stamp), b = await mkUser('tb' + stamp), adm = await mkUser('tadm' + stamp, true);
    let pass = 0;
    const t = (name, cond, r) => { assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 160)); pass++; };
    // seeded by the server (admin SDK = the emulator's owner token)
    await create('owner', 'users', b.uid, { displayName: 'B' });
    await create('owner', 'tg_links', a.uid, { chatId: '12345', userId: a.uid, linkedAtMs: 1 });
    await create('owner', 'tg_link_codes', 'ABCDEFGH23', { userId: a.uid, used: false, expiresAtMs: 9e12 });

    // 1. users.tgLinked: never by the intern
    t('create my doc with tgLinked', denied, await create(a, 'users', a.uid, { displayName: 'A', tgLinked: true }));
    t('create my doc with tgLinkedAtMs', denied, await create(a, 'users', a.uid, { displayName: 'A', tgLinkedAtMs: 5 }));
    t('create my doc without it', ok, await create(a, 'users', a.uid, { displayName: 'A' }));
    t('set tgLinked on my doc', denied, await patch(a, 'users', a.uid, { tgLinked: true }));
    t('set tgLinked with another field', denied, await patch(a, 'users', a.uid, { nickname: 'x', tgLinked: true }));
    t('set tgLinkedAtMs', denied, await patch(a, 'users', a.uid, { tgLinkedAtMs: 7 }));
    t('set tgLinked on someone else', denied, await patch(a, 'users', b.uid, { tgLinked: true }));
    await patch('owner', 'users', a.uid, { tgLinked: true });   // the webhook links
    t('turn my tgLinked off', denied, await patch(a, 'users', a.uid, { tgLinked: false }));
    t('my own profile edits still fine', ok, await patch(a, 'users', a.uid, { nickname: 'y', preferredLanguage: 'th' }));
    t('I can read my ✓', r => ok(r) && r.body.fields.tgLinked.booleanValue === true, await get(a, 'users', a.uid));
    t('admin reads the ✓', ok, await get(adm, 'users', a.uid));
    // 2. tg_links: no client, not even the admin page
    t('read my tg_links', denied, await get(a, 'tg_links', a.uid));
    t('list tg_links', denied, await list(a, 'tg_links'));
    t('write my tg_links', denied, await create(a, 'tg_links', a.uid + 'x', { chatId: '999', userId: a.uid }));
    t('change my chat id', denied, await patch(a, 'tg_links', a.uid, { chatId: '999' }));
    t('delete my tg_links', denied, await del(a, 'tg_links', a.uid));
    t('admin reads tg_links', denied, await get(adm, 'tg_links', a.uid));
    t('admin lists tg_links', denied, await list(adm, 'tg_links'));
    // 3. tg_link_codes: no client
    t('read a code', denied, await get(a, 'tg_link_codes', 'ABCDEFGH23'));
    t('list codes', denied, await list(b, 'tg_link_codes'));
    t('mint my own code', denied, await create(a, 'tg_link_codes', 'ZZZZZZZZZ2', { userId: a.uid, used: false, expiresAtMs: 9e12 }));
    t('reset a used code', denied, await patch(a, 'tg_link_codes', 'ABCDEFGH23', { used: false }));
    t('admin reads a code', denied, await get(adm, 'tg_link_codes', 'ABCDEFGH23'));
    console.log(`PASS (${pass}): users.tgLinked / tgLinkedAtMs server-written only; tg_links and tg_link_codes no client read or write (intern or admin); own profile edits unchanged`);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
