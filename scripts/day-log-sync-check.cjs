// V101.603 📒 Day log sync (docs/features/day-log.md R8): the REAL dl* and fin* blocks from public/index.html, two fake devices
// (two localStorage objects) and ONE fake fin/<uid> doc with a transaction stub (get / set / update like the compat SDK).
//   node scripts/day-log-sync-check.cjs
'use strict';
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const index = read('public/index.html'), rules = read('firestore.rules');
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.error('FAIL ' + m); } else console.log('ok   ' + m); };

const fa = index.indexOf('        const FIN_CATS = ['), fb = index.indexOf('        window.finSync = finSync;', fa);
const da = index.indexOf('        // ===== V101.603 📒 Day log'), db = index.indexOf('        Object.assign(window, { dlTap', da);
if (fa < 0 || fb < 0 || da < 0 || db < 0) { console.error('FIN or Day log block not found'); process.exit(1); }
const code = index.slice(fa, fb) + index.slice(da, db) + '\nObject.assign(window, { dlTap, dlAdd, dlUndo, dlAgain, dlAgainList, dlLoad, dlSync, dlMerge, dlSig, finSync, finSave, finLoad, finEmpty });';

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
const win = { db: { collection: () => ({ doc: () => ref }), runTransaction: fn => fn(tx) } };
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
    on(B); await app.dlSync();
    ok(ids(B) === ids(A) && ids(B).split(',').length === 3, 'R8: the other device pulls the same 3 entries');

    // 2. both offline-edit, then merge: union by id; an undo on A travels as a tombstone and does not come back from B
    on(A); clock = { dateKey: '2026-12-23', hour: 13, minute: 0 }; app.dlTap('water');
    on(B); app.dlAdd('ate', 'khao man gai');
    on(A); const before = st(A).e.length; app.dlUndo(); ok(st(A).e.length === before - 1 && Object.keys(st(A).tomb).length === 1, 'R4: undo removes today\'s newest entry and leaves a tombstone');
    on(A); await app.dlSync(); on(B); await app.dlSync(); on(A); await app.dlSync();
    ok(ids(A) === ids(B) && st(A).e.length === 4 && st(A).e.some(x => x.t === 'khao man gai'), 'R8: two devices merge to the same 4 entries (B\'s new one kept, A\'s undone one gone on both)');
    ok(!st(B).e.some(x => x.k === 'water' && x.ts > 0 && Object.keys(st(A).tomb).includes(x.id)), 'R8: the undone entry does not come back from the other device');

    // 3. last-write-wins on upd: a rename on B beats the older copy on A
    on(B); const d = st(B); const w = d.e.find(x => x.t === 'walk'); w.t = 'long walk'; w.upd = Date.now() + 5000; B[KEY] = JSON.stringify(d);
    await app.dlSync(); on(A); await app.dlSync();
    ok(st(A).e.some(x => x.t === 'long walk') && !st(A).e.some(x => x.t === 'walk'), 'R8: per-entry last-write-wins on upd');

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
    ok(!/awardAct|Beri|callAIProxy|fetch\(|storage\(|visionData/.test(blk.replace(/No Beri, no AI/g, '')), 'R9: the Day log block has no Beri award, AI call, fetch or upload');
    ok(/const keep = snap\.exists && \(snap\.data\(\) \|\| \{\}\)\.dlog;/.test(index), 'R8: finSync reads dlog to carry it through its write');

    console.log((fails ? 'FAILED ' + fails : 'PASS: Day log sync') + ' · ' + n + ' checks');
    process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
