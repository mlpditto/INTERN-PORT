// Firestore EMULATOR test (not run by CI — it needs Java + the emulators): award-server round 2 (owner 2026-12-01).
//   PATH="/c/Program Files/Microsoft/jdk-21.0.12.101-hotspot/bin:$PATH" firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-award-lock.emu.cjs"
// The awardAct callable (admin SDK, past the rules) is the only writer of the point fields on users and of the award ledgers. An intern,
// even on their own doc, cannot write score / beri / infoPts / the check-in streak / activityBonusLastDate, nor create a ledger row, a
// daily-cap counter, an Explore click, a shop redemption, a morning-bonus claim, or take stock. What stays: profile fields,
// beriShopUnlocked once the stored balance is ≥ 500, and exam-session's 'exam_session_completed' row (no amount). Admins keep everything.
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
    const st = Date.now(), a = await mkUser('la' + st), rich = await mkUser('lr' + st), adm = await mkUser('ladm' + st, true);
    let soft = 0; const t = (name, cond, r) => { if (process.env.SOFT) { if (!cond(r)) { soft++; console.log('differs: ' + name + ' → ' + r.status); } return; } assert.ok(cond(r), name + ' → got ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 160)); };   // SOFT=1: list every case that differs (run it on the production rules to see what this lock closes)
    await create('owner', 'users', a.uid, { displayName: 'A', score: 3, beri: 120, enrollmentCode: 'C1', group: 'EXTERN' });
    await create('owner', 'users', rich.uid, { displayName: 'R', score: 3, beri: 640, enrollmentCode: 'C2', group: 'EXTERN' });

    // 1. users: every point field is the server's, alone or riding along a profile edit
    for (const [k, v] of [['score', 99], ['beri', 9999], ['infoPts', { firstName: true }], ['checkinCurrentStreak', 50], ['checkinBestStreak', 50],
        ['checkinLastDate', '2099-01-01'], ['checkinTotalCount', 500], ['activityBonusLastDate', '2099-01-01']]) {
        t('users.' + k, denied, await patch(a, 'users', a.uid, { [k]: v }));
        t('users.' + k + ' + a profile field', denied, await patch(a, 'users', a.uid, { nickName: 'x', [k]: v }));
    }
    t('a profile field alone', ok, await patch(a, 'users', a.uid, { nickName: 'Ann', theme: 'dark' }));
    t('beriShopUnlocked under 500', denied, await patch(a, 'users', a.uid, { beriShopUnlocked: true }));
    t('beriShopUnlocked at ≥ 500 (the page persists it once)', ok, await patch(rich, 'users', rich.uid, { beriShopUnlocked: true }));
    t('beriShopUnlocked back to false', denied, await patch(rich, 'users', rich.uid, { beriShopUnlocked: false }));
    const n = await mkUser('ln' + st);
    t('a new doc with beri', denied, await create(n, 'users', n.uid, { displayName: 'N', enrollmentCode: 'C3', createdAt: 1, score: 0, beri: 50 }));
    t('a new doc with a score above 0', denied, await create(n, 'users', n.uid, { displayName: 'N', enrollmentCode: 'C3', createdAt: 1, score: 5 }));
    t('a new enrolled doc at score 0', ok, await create(n, 'users', n.uid, { displayName: 'N', enrollmentCode: 'C3', createdAt: 1, score: 0, group: 'EXTERN' }));
    t('admin sets score and beri', ok, await patch(adm, 'users', a.uid, { score: 4, beri: 130, checkinCurrentStreak: 2 }));

    // 2. ledgers and counters: the server's (reads stay)
    const D = '2026-12-01';
    t('checkin_logs: a paid row', denied, await create(a, 'checkin_logs', 'daily_checkin_' + a.uid + '_' + D, { userId: a.uid, type: 'daily_checkin', amount: 0.01 }));
    t('checkin_logs: a row with no amount but another type', denied, await create(a, 'checkin_logs', 'x' + st, { userId: a.uid, type: 'streak_bonus' }));
    t('checkin_logs: exam-session row (no amount)', ok, await create(a, 'checkin_logs', 'e' + st, { userId: a.uid, type: 'exam_session_completed', score: 3, totalScore: 5 }));
    t('checkin_logs: exam-session row with an amount', denied, await create(a, 'checkin_logs', 'e2' + st, { userId: a.uid, type: 'exam_session_completed', amount: 1 }));
    t('beri_ledger', denied, await create(a, 'beri_ledger', 'fin_expense__x_' + a.uid, { userId: a.uid, amount: 1 }));
    t('beri_daily', denied, await create(a, 'beri_daily', a.uid + '_' + D, { userId: a.uid, amount: 0 }));
    t('review_link_clicks', denied, await create(a, 'review_link_clicks', 'L1_' + a.uid, { userId: a.uid, linkId: 'L1' }));
    t('beri_redemptions', denied, await create(a, 'beri_redemptions', 'r' + st, { userId: a.uid, rewardId: 'R1', beriCost: 1, status: 'requesting' }));
    t('daily_bonus_quiz (would block the real winner)', denied, await create(a, 'daily_bonus_quiz', D, { claimed: true, authUid: a.uid, claimedBy: a.uid, amount: 0.1, dateKey: D }));
    await create('owner', 'beri_rewards', 'R' + st, { name: 'Mug', beriCost: 100, stock: 5, isActive: true });
    t('beri_rewards: take stock', denied, await patch(a, 'beri_rewards', 'R' + st, { stock: 4 }));
    t('beri_rewards: admin edits stock', ok, await patch(adm, 'beri_rewards', 'R' + st, { stock: 9 }));
    t('admin writes a ledger row', ok, await create(adm, 'beri_ledger', 'adm' + st, { userId: a.uid, amount: 5, source: 'admin_adjust' }));
    t('read my checkin_logs row', ok, await j(`${FS}/checkin_logs/e${st}`, { headers: H(a) }));
    if (process.env.SOFT) return console.log(soft + ' case(s) differ');
    console.log('PASS: award lock — users point fields (8, alone or with a profile edit) are the server\'s, a new doc only at score 0, beriShopUnlocked only at ≥ 500; '
        + 'checkin_logs only the exam-session row, beri_ledger / beri_daily / review_link_clicks / beri_redemptions / daily_bonus_quiz / stock closed; admins unchanged');
})().catch((e) => { console.error(e); process.exit(1); });
