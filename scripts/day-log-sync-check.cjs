// V101.607 📒 Day log sync (docs/features/day-log.md R8, R12 admin day count, R13 meal change V101.611, R14 🥤 drink V101.613): the REAL dl* and fin* blocks from public/index.html, two fake devices
// (two localStorage objects) and ONE fake fin/<uid> doc with a transaction stub (get / set / update like the compat SDK).
//   node scripts/day-log-sync-check.cjs
'use strict';
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const index = read('public/index.html'), rules = read('firestore.rules');
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.error('FAIL ' + m); } else console.log('ok   ' + m); };

const fa = index.indexOf('        const FIN_CATS = ['), fb = index.indexOf('        window.finSync = finSync;', fa);
const da = index.indexOf('        // ===== V101.607 📒 Day log'), db = index.indexOf('        Object.assign(window, { dlTap', da);
if (fa < 0 || fb < 0 || da < 0 || db < 0) { console.error('FIN or Day log block not found'); process.exit(1); }
const code = index.slice(fa, fb) + index.slice(da, db) + '\nObject.assign(window, { dlTap, dlAdd, dlUndo, dlAgain, dlMealSet, dlAgainList, dlLoad, dlSync, dlMerge, dlSig, dlDays, finSync, finSave, finLoad, finEmpty });';

let LS = {};
const localStorage = { getItem: k => (k in LS ? LS[k] : null), setItem: (k, v) => { LS[k] = String(v); } };
const document = { getElementById: () => null, querySelectorAll: () => [], activeElement: null };
let remote = null, writes = [], failNext = null;
const ref = { id: 'fin/U1' };
const tx = {
    get: async () => { if (failNext) { const e = new Error(failNext); e.code = failNext; failNext = null; throw e; } return { exists: !!remote, data: () => JSON.parse(JSON.stringify(remote)) }; },
    set: (_r, d) => { remote = JSON.parse(JSON.stringify(d)); writes.push({ op: 'set', keys: Object.keys(d).sort().join(',') }); },
    update: (_r, d) => { if (!remote) throw new Error('update on a missing doc'); Object.assign(remote, JSON.parse(JSON.stringify(d))); writes.push({ op: 'update', keys: Object.keys(d).sort().join(',') }); },
};
let userWrites = [], userFail = false;
const userRef = { update: d => { if (userFail) { userFail = false; return Promise.reject(Object.assign(new Error('unavailable'), { code: 'unavailable' })); } userWrites.push(JSON.parse(JSON.stringify(d))); return Promise.resolve(); } };
const win = { db: { collection: name => ({ doc: () => (name === 'users' ? userRef : ref) }), runTransaction: fn => fn(tx) } };
const flush = () => new Promise(r => setImmediate(r));
let signedIn = true;
const firebase = { auth: () => ({ currentUser: signedIn ? { uid: 'U1' } : null }), firestore: { FieldValue: { serverTimestamp: () => '<ts>' } } };
let clock = { dateKey: '2026-12-23', hour: 12, minute: 30 };
const app = new Function('window', 'document', 'localStorage', 'userId', 'showToast', 'getBangkokDateTimeParts', 'firebase', 'setTimeout', 'clearTimeout', 'console',
    code + '\nreturn window;')(win, document, localStorage, 'U1', () => {}, () => clock, firebase, () => 0, () => {}, { warn: () => {}, log: console.log });

const KEY = 'dlog_v1_U1', FKEY = 'fin_v1_U1', A = {}, B = {};
const on = d => { LS = d; };
const st = d => JSON.parse(d[KEY] || 'null') || { e: [], tomb: {} };
const ids = d => st(d).e.map(x => x.id).sort().join(',');

(async () => {
    ok(/match \/fin\/\{finUserId\} \{\n\s*allow read, write: if isSignedIn\(\) && \(request\.auth\.uid == finUserId \|\| hasAuthLinkToUserId\(finUserId\)\);\n\s*\}/.test(rules), 'R8/R9: fin/<uid> is owner-only with no field list (no rules change, no admin read)');

    // 1. device A logs, syncs into a NEW doc (set), B pulls the same entries
    on(A); app.dlTap('ate'); app.dlAdd('move', 'walk'); app.dlTap('water');
    await app.dlSync();
    ok(remote && remote.userId === 'U1' && remote.dlog.e.length === 3 && writes[0].op === 'set', 'R8: the first Day log sync creates fin/<uid> with userId + dlog');
    await flush();
    ok(userWrites.length === 1 && JSON.stringify(userWrites[0]) === '{"dlogDays":1}', `R12 / Q3: after the sync the admin gets ONE field on users/<uid>: dlogDays = 1 day (no kinds, names or times) (${JSON.stringify(userWrites)})`);
    on(A); await app.dlSync(); await flush();
    ok(userWrites.length === 1, 'R12: the same day count is not written again');
    on(B); await app.dlSync();
    ok(ids(B) === ids(A) && ids(B).split(',').length === 3, 'R8: the other device pulls the same 3 entries');

    // 2. both offline-edit, then merge: union by id; an undo on A travels as a tombstone and does not come back from B
    on(A); clock = { dateKey: '2026-12-23', hour: 13, minute: 0 }; app.dlTap('water');
    on(B); app.dlAdd('ate', 'khao man gai');
    on(A); const before = st(A).e.length; app.dlUndo(); ok(st(A).e.length === before - 1 && Object.keys(st(A).tomb).length === 1, 'R4: undo removes today\'s newest entry and leaves a tombstone');
    on(A); await app.dlSync(); on(B); await app.dlSync(); on(A); await app.dlSync();
    ok(ids(A) === ids(B) && st(A).e.length === 4 && st(A).e.some(x => x.t === 'khao man gai'), 'R8: two devices merge to the same 4 entries (B\'s new one kept, A\'s undone one gone on both)');
    ok(!st(B).e.some(x => x.k === 'water' && x.ts > 0 && Object.keys(st(A).tomb).includes(x.id)), 'R8: the undone entry does not come back from the other device');

    // R12: a new day → the count goes up; a failed count write does not break the sync and is tried again next time
    on(A); clock = { dateKey: '2026-12-24', hour: 9, minute: 0 }; app.dlTap('water'); userFail = true; userWrites = [];
    await app.dlSync(); await flush();
    ok(userWrites.length === 0 && remote.dlog.e.some(x => x.d === '2026-12-24'), 'R12: the count write failed, the Day log still synced');
    on(A); await app.dlSync(); await flush();
    ok(userWrites.length === 1 && userWrites[0].dlogDays === 2 && Object.keys(userWrites[0]).join() === 'dlogDays', `R12: next sync writes dlogDays = 2 (23 + 24 Dec) (${JSON.stringify(userWrites)})`);
    clock = { dateKey: '2026-12-23', hour: 13, minute: 30 };

    // 3. last-write-wins on upd: a rename on B beats the older copy on A
    on(B); const d = st(B); const w = d.e.find(x => x.t === 'walk'); w.t = 'long walk'; w.upd = Date.now() + 5000; B[KEY] = JSON.stringify(d);
    await app.dlSync(); on(A); await app.dlSync();
    ok(st(A).e.some(x => x.t === 'long walk') && !st(A).e.some(x => x.t === 'walk'), 'R8: per-entry last-write-wins on upd');

    // 3b. R13: a meal changed on B wins on A (same id, newer upd); no new day → dlogDays is not written again
    on(A); clock = { dateKey: '2026-12-23', hour: 13, minute: 40 }; const meal = app.dlTap('ate'); await app.dlSync(); on(B); await app.dlSync(); await flush();
    const uw = userWrites.length, nA = st(A).e.length;
    on(B); ok(app.dlMealSet(meal.id, 'd') && st(B).e.find(x => x.id === meal.id).m === 'd', 'R13: the meal is changed on device B (Lunch → Dinner)');
    await app.dlSync(); on(A); await app.dlSync(); await flush();
    const mA = st(A).e.find(x => x.id === meal.id);
    ok(mA && mA.m === 'd' && st(A).e.length === nA && remote.dlog.e.find(x => x.id === meal.id).m === 'd', 'R13 + R8: device A and the doc get Dinner on the same entry (no duplicate)');
    ok(userWrites.length === uw, `R13 + R12: changing a meal does not change or re-send dlogDays (${userWrites.length - uw} new writes)`);
    on(A); ok(app.dlMealSet(st(A).e.find(x => x.k === 'water').id, 's') === false && app.dlMealSet(meal.id, 'x') === false, 'R13: only a 🍚 entry and only the 4 meals can be set');
    // 3c. R14: a named 🥤 drink syncs like any entry; on a day that already has entries it does not change dlogDays; a new day does
    on(A); clock = { dateKey: '2026-12-23', hour: 14, minute: 10 }; const dk = app.dlAdd('drink', 'ชาเขียว'); await app.dlSync(); await flush();
    const uw2 = userWrites.length; on(B); await app.dlSync();
    const dB = st(B).e.find(x => x.id === dk.id);
    ok(dB && dB.k === 'drink' && dB.t === 'ชาเขียว' && !('m' in dB) && remote.dlog.e.some(x => x.id === dk.id), 'R14 + R8: a named drink reaches the doc and the other device (kind drink, no meal)');
    on(A); await app.dlSync(); await flush();
    ok(userWrites.length === uw2, `R14 + R12: a drink on a day that already has entries does not re-send dlogDays (${userWrites.length - uw2})`);
    ok(app.dlAgainList().some(a => a.k === 'drink' && a.t === 'ชาเขียว'), 'R14 + R6: the named drink is offered in Same again');
    on(A); clock = { dateKey: '2026-12-25', hour: 8, minute: 0 }; app.dlTap('drink'); await app.dlSync(); await flush();
    ok(userWrites.length === uw2 + 1 && userWrites[userWrites.length - 1].dlogDays === 3, `R14 + R12: a drink as the first entry of a new day → dlogDays 3 (${JSON.stringify(userWrites.slice(-1))})`);
    clock = { dateKey: '2026-12-23', hour: 13, minute: 30 };

    // 4. a Day log write touches only dlog; a FIN write carries dlog through
    remote.plans = { '2026-12': { daily: 300 } }; remote.expenses = [{ id: 'x1', date: '2026-12-23', amount: 60, cat: '🍜 Food', ts: 1, upd: 1 }];
    on(A); app.dlTap('water'); writes = []; await app.dlSync();
    ok(writes.length === 1 && writes[0].op === 'update' && writes[0].keys === 'dlog,dlogAt' && remote.plans['2026-12'].daily === 300 && remote.expenses.length === 1, 'R8: a Day log write is an update of dlog + dlogAt only; FIN plans and expenses untouched');
    const dl = JSON.stringify(remote.dlog);
    on(A); A[FKEY] = JSON.stringify({ plans: {}, expenses: [{ id: 'x2', date: '2026-12-23', amount: 25, cat: '☕ Coffee', ts: 2, upd: 2 }], tomb: {}, caps: {}, capUpd: {} });
    writes = []; await app.finSync();
    ok(writes.length === 1 && writes[0].op === 'set' && remote.expenses.length === 2 && JSON.stringify(remote.dlog) === dl, 'R8: a FIN sync (tx.set of the whole doc) keeps the Day log as it was');

    // 5. offline / signed out: saved on the device, nothing written
    failNext = 'unavailable'; on(A); app.dlTap('ate'); writes = []; await app.dlSync();
    ok(writes.length === 0 && st(A).e.some(x => x.k === 'ate' && x.d === '2026-12-23'), 'R8: offline → the tap stays on the device, no write');
    signedIn = false; on(A); app.dlTap('move'); writes = []; await app.dlSync();
    ok(writes.length === 0, 'R8: not signed in → local only, no write');
    signedIn = true; await app.dlSync();
    ok(remote.dlog.e.length === st(A).e.length, 'R8: back online → the device entries reach the doc');

    // 6. R9 static: nothing in the Day log block awards, calls AI or uploads
    const blk = index.slice(da, db);
    ok(!/data:image|blob:|\bimage\b|base64/i.test(JSON.stringify(remote) + JSON.stringify(userWrites) + JSON.stringify(writes)), 'Q4 stopped + R9: no image, blob or base64 in any fin/<uid> or users/<uid> write');
    ok(!/type=\\?"file|capture|indexedDB|FileReader|createObjectURL|toDataURL|getUserMedia/.test(blk), 'Q4 stopped + R9: the Day log block has no file input, camera, IndexedDB, FileReader or picture code');
    ok((blk.match(/collection\('users'\)/g) || []).length === 1 && /\.update\(\{ dlogDays: n \}\)/.test(blk) && !/collection\('users'\)[^;]*\.set\(/.test(blk), 'R12: the only users/<uid> write is update({ dlogDays }) (never set, so a deleted user is not re-created)');
    const urule = rules.slice(rules.indexOf('match /users/{userId} {'), rules.indexOf('allow delete: if isAdmin();', rules.indexOf('match /users/{userId} {')));
    ok(/allow read: if isAdmin\(\) \|\| request\.auth\.uid == userId \|\| hasAuthLinkToUserId\(userId\);/.test(urule) && /allow update: if isAdmin\(\) \|\| \(isSelfOrLinked\(userId\)/.test(urule) && !/dlogDays/.test(urule), 'R12: users/<uid> is read by admins + the intern only, and the intern may update a field off the server-only list → no rules change');
    ok(!/awardAct|Beri|callAIProxy|fetch\(|storage\(|visionData/.test(blk.replace(/No Beri, no AI/g, '')), 'R9: the Day log block has no Beri award, AI call, fetch or upload');
    ok(/const keep = snap\.exists && \(snap\.data\(\) \|\| \{\}\)\.dlog;/.test(index), 'R8: finSync reads dlog to carry it through its write');

    console.log((fails ? 'FAILED ' + fails : 'PASS: Day log sync') + ' · ' + n + ' checks');
    process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
