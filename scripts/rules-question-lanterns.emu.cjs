// Firestore EMULATOR test (CI job `rules`): lantern_questions / lantern_askers / lantern_votes (docs/features/question-lanterns.md).
//   firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-question-lanterns.emu.cjs"
// The good batches are the ones public/question-lanterns.js really builds (saveAsk / saveVote / saveStatus / saveRemove), sent over REST by a small db stand-in.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const P = 'projects/intern-port-edfa7/databases/(default)/documents', FS = 'http://127.0.0.1:8085/v1/' + P, AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const j = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { status: r.status, body: b }; };
const post = (url, body, token) => j(url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) });
async function mkUser(name, admin) {
    const s = await post(AUTH + '/accounts:signUp?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    if (admin) await post(AUTH + '/accounts:update?key=fake', { localId: s.body.localId, customAttributes: JSON.stringify({ admin: true }) }, 'owner');
    const t = await post(AUTH + '/accounts:signInWithPassword?key=fake', { email: name + '@test.local', password: 'pw123456', returnSecureToken: true });
    return { uid: s.body.localId, pid: s.body.localId, token: t.body.idToken };
}
const NOW = { now: 1 }, INC = n => ({ inc: n });
const val = v => typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v };
function write(op, name, data) {
    if (op === 'delete') return { delete: name };
    const e = Object.entries(data), plain = e.filter(([, v]) => typeof v !== 'object');
    const w = { update: { name, fields: Object.fromEntries(plain.map(([k, v]) => [k, val(v)])) }, updateTransforms: e.filter(([, v]) => typeof v === 'object').map(([k, v]) => v === NOW ? { fieldPath: k, setToServerValue: 'REQUEST_TIME' } : { fieldPath: k, increment: val(v.inc) }) };
    if (op === 'update') { w.updateMask = { fieldPaths: plain.map(([k]) => k) }; w.currentDocument = { exists: true }; }
    return w;
}
const commit = (u, writes) => post(FS + ':commit', { writes }, u && u.token);
let seq = 0; const run = Date.now().toString(36);
const sdk = u => {   // the part of the Firestore web SDK the page uses
    const must = async w => { const r = await commit(u, w); if (r.status !== 200) throw new Error(r.status + ' ' + JSON.stringify(r.body).slice(0, 200)); };
    return {
        collection: c => ({ doc: (id = 'q' + run + (seq++)) => ({ id, name: `${P}/${c}/${id}`, update: d => must([write('update', `${P}/${c}/${id}`, d)]) }) }),
        batch: () => { const w = []; return { set: (r, d) => w.push(write('set', r.name, d)), update: (r, d) => w.push(write('update', r.name, d)), delete: r => w.push(write('delete', r.name)), commit: () => must(w) }; }
    };
};
const ctx = { window: {}, document: { getElementById: () => null, addEventListener() {} }, console, firebase: { firestore: { FieldValue: { serverTimestamp: () => NOW, increment: INC } } } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/question-lanterns.js'), 'utf8'), ctx);
const Q = ctx.window.QuestionLanterns;

const get = (u, c, id) => j(`${FS}/${c}/${id}`, { headers: u ? { Authorization: 'Bearer ' + u.token } : {} });
const list = (u, c, f, v) => post(FS + ':runQuery', { structuredQuery: Object.assign({ from: [{ collectionId: c }], limit: 100 }, f ? { where: { fieldFilter: { field: { fieldPath: f }, op: 'EQUAL', value: val(v) } } } : { orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }] }) }, u && u.token);
let n = 0;
const ok = async (name, p) => { n++; const r = await p; if (r && r.status) assert.strictEqual(r.status, 200, name + ' → ' + JSON.stringify(r.body).slice(0, 200)); return r; };
const no = async (name, p) => { n++; let s; try { const r = await p; s = r && r.status ? r.status : 200; } catch (e) { s = parseInt(e.message, 10); } assert.strictEqual(s, 403, name + ' must be denied, got ' + s); };
const votes = async id => +(await get({ token: 'owner' }, 'lantern_questions', id)).body.fields.votes.integerValue;

(async () => {
    const t = Date.now(), a = await mkUser('la' + t), b = await mkUser('lb' + t), out = await mkUser('lo' + t), adm = await mkUser('ladm' + t, true), linked = await mkUser('ll' + t), forged = await mkUser('lf' + t);
    const owner = { token: 'owner' }, seed = (c, id, d) => ok('seed', commit(owner, [write('set', `${P}/${c}/${id}`, d)]));
    for (const u of [a, b]) await seed('users', u.uid, { score: 0, group: 'G' });
    linked.pid = 'U' + t; await seed('users', linked.pid, { score: 5 });
    await seed('user_auth_links', linked.uid, { effectiveUserId: linked.pid, verified: true, verifiedUserId: linked.pid });
    await seed('user_auth_links', forged.uid, { effectiveUserId: linked.pid });   // a link nobody proved
    const D = new Map([a, b, out, adm, linked, forged].map(u => [u, sdk(u)])), db = u => D.get(u);
    const names = (id, u) => ({ q: `${P}/lantern_questions/${id}`, a: `${P}/lantern_askers/${id}`, v: `${P}/lantern_votes/${id}_${u.pid}` });
    const good = { text: 'How do I start the talk?', name: '', status: 'open', votes: 1, createdAt: NOW };
    const ask = (u, id, over = {}, skip = '') => { const r = names(id, u), q = Object.assign({}, good, over.q); return commit(u, [write('set', r.q, q), write('set', r.a, Object.assign({ pid: u.pid, createdAt: NOW }, over.a)), write('set', r.v, Object.assign({ qid: id, pid: u.pid, at: NOW }, over.v))].filter((x, i) => !skip.includes('qav'[i]))); };
    const nid = () => 'x' + run + (seq++);

    // 1. ask
    const q1 = await ok('a member asks', Q.saveAsk(db(a), a.pid, 'ถามได้ไหมครับ', '')), q2 = await ok('a proven LINE link asks as its user', Q.saveAsk(db(linked), linked.pid, 'x'.repeat(200), 'Nick'));
    await ok('control: the hand-made batch is valid', ask(a, nid()));
    await no('not enrolled', Q.saveAsk(db(out), out.pid, 'hello there', '')); await no('an unproven link', Q.saveAsk(db(forged), linked.pid, 'hello there', ''));
    await no('signed out', commit(null, [write('set', names('z', a).q, good)]));
    for (const [w, q] of [['201 characters', { text: 'x'.repeat(201) }], ['4 characters', { text: 'abcd' }], ['only spaces', { text: ' '.repeat(20) }], ['a long name', { name: 'n'.repeat(31) }], ['a name of spaces', { name: '   ' }], ['starts with 50 votes', { votes: 50 }], ['starts answered', { status: 'done' }], ['an extra field (uid)', { uid: a.uid }]])
        await no('ask: ' + w, ask(a, nid(), { q }));
    await no('no asker doc', ask(a, nid(), {}, 'a')); await no('no vote doc', ask(a, nid(), {}, 'v')); await no('asker + vote without a question', ask(a, nid(), {}, 'q'));
    await no('someone else named as asker', ask(a, nid(), { a: { pid: b.pid } }));
    // 2. who asked stays private
    await ok('a member reads the board', list(b, 'lantern_questions')); await ok('an admin reads the board', list(adm, 'lantern_questions'));
    await no('not enrolled: board', list(out, 'lantern_questions')); await no('signed out: board', list(null, 'lantern_questions'));
    const pub = (await get(b, 'lantern_questions', q1)).body.fields; assert.deepStrictEqual(Object.keys(pub).sort(), ['createdAt', 'name', 'status', 'text', 'votes'], 'the public doc says nothing about the asker');
    await no('another member reads the asker', get(b, 'lantern_askers', q1)); await no('…or lists askers', list(b, 'lantern_askers')); await no('…or that person’s askers', list(b, 'lantern_askers', 'pid', a.pid));
    await ok('own askers', list(a, 'lantern_askers', 'pid', a.pid)); await ok('own votes', list(linked, 'lantern_votes', 'pid', linked.pid)); await ok('admin: asker', get(adm, 'lantern_askers', q1));
    await no('another member reads a vote', get(b, 'lantern_votes', q1 + '_' + a.pid)); await no('an admin reads a vote (the first vote = the asker)', get(adm, 'lantern_votes', q1 + '_' + a.pid));
    // 3. one vote each, count = vote docs
    await ok('vote', Q.saveVote(db(b), b.pid, q1, true)); assert.strictEqual(await votes(q1), 2);
    await no('vote twice', Q.saveVote(db(b), b.pid, q1, true));
    await ok('take it back', Q.saveVote(db(b), b.pid, q1, false)); assert.strictEqual(await votes(q1), 1);
    await no('take back twice', Q.saveVote(db(b), b.pid, q1, false));
    const bump = (u, k) => write('update', names(q1, u).q, { votes: INC(k) }), vdoc = (u, over) => write('set', names(q1, u).v, Object.assign({ qid: q1, pid: u.pid, at: NOW }, over));
    await no('count without a vote doc', commit(b, [bump(b, 1)])); await no('a vote doc without the count', commit(b, [vdoc(b)])); await no('+5 with one vote', commit(b, [bump(b, 5), vdoc(b)]));
    await no('a vote as someone else', commit(b, [bump(b, 1), write('set', `${P}/lantern_votes/${q1}_${linked.pid}`, { qid: q1, pid: linked.pid, at: NOW })]));
    await no('not enrolled votes', Q.saveVote(db(out), out.pid, q1, true)); await no('a linked person votes again with the sign-in id', Q.saveVote(db(linked), linked.uid, q1, true));
    await ok('b votes again', Q.saveVote(db(b), b.pid, q1, true)); await no('drop the vote doc, keep the count', commit(b, [write('delete', names(q1, b).v)])); assert.strictEqual(await votes(q1), 2);
    // 4. answered, removed
    await no('a member marks answered', Q.saveStatus(db(a), q1, 'done')); await no('a member edits the text', commit(a, [write('update', names(q1, a).q, { text: 'changed text' })]));
    await ok('admin: answered', Q.saveStatus(db(adm), q1, 'done')); await no('vote on an answered question', Q.saveVote(db(linked), linked.pid, q1, true));
    await ok('admin: back to waiting', Q.saveStatus(db(adm), q1, 'open')); await no('admin changes the text', commit(adm, [write('update', names(q1, a).q, { text: 'changed text' })])); await no('an unknown status', Q.saveStatus(db(adm), q1, 'gone'));
    await no('a member removes another’s question', Q.saveRemove(db(b), q1)); await no('the asker drops only the asker doc', commit(a, [write('delete', names(q1, a).a)]));
    await ok('the asker removes their own', Q.saveRemove(db(a), q1)); await ok('an admin removes any', Q.saveRemove(db(adm), q2));
    assert.strictEqual((await get(owner, 'lantern_questions', q1)).status, 404); assert.strictEqual((await get(owner, 'lantern_askers', q2)).status, 404);
    // 5. a removed question leaves nothing that can be used (review 2026-12-27)
    const q3 = await ok('ask again', Q.saveAsk(db(a), a.pid, 'a question to remove', '')), n3 = u => names(q3, u); await ok('b votes', Q.saveVote(db(b), b.pid, q3, true));
    await no('the asker removes the question but leaves the asker doc', commit(a, [write('delete', n3(a).q)])); await no('…an admin neither', commit(adm, [write('delete', n3(a).q)]));
    await ok('console: only the question is gone', commit(owner, [write('delete', n3(a).q)]));
    await no('a new question under the old asker', commit(linked, [write('set', n3(linked).q, good), write('set', n3(linked).v, { qid: q3, pid: linked.pid, at: NOW })]));
    await ok('console: the asker doc is gone too', commit(owner, [write('delete', n3(a).a)]));
    await no('an old vote doc counts as the first vote', commit(b, [write('set', n3(b).q, good), write('set', n3(b).a, { pid: b.pid, createdAt: NOW })]));
    await ok('the same id again, all docs new', ask(linked, q3)); await no('an old vote is taken back from the new question', Q.saveVote(db(b), b.pid, q3, false)); await no('…by the first asker', Q.saveVote(db(a), a.pid, q3, false)); assert.strictEqual(await votes(q3), 1);
    await ok('the new vote can be taken back', Q.saveVote(db(linked), linked.pid, q3, false)); assert.strictEqual(await votes(q3), 0);
    console.log(`PASS: question lanterns rules — ${n} checks: enrolled members only, no asker on the board, one vote a person with the count tied to it, answered / remove`);
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
