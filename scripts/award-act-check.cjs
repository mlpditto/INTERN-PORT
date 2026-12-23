// 🪙 Point awards on the server — functions/award-act.js (the awardAct callable) on an in-memory Firestore, no network.
// Proves, for every kind: the award and its ledger doc (the same ids / fields the intern page wrote before), the dedupe (a second ask
// = already), the caps, the time windows (an injected `now`, Bangkok = UTC+7), that the server never trusts the page (amounts, dates,
// adminBonus, the Rank grade are read / computed from the DB) and that a caller with no user link / no CODE is refused.
// Also: functions/rank-quiz.js is the same file as public/rank-quiz.js, and the intern page no longer writes score / beri itself.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const A = require(path.join(root, 'functions', 'award-act.js'));
const RankQuiz = require(path.join(root, 'public', 'rank-quiz.js'));
const norm = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r/g, '');
assert.equal(norm('functions/rank-quiz.js'), norm('public/rank-quiz.js'), 'functions/rank-quiz.js = public/rank-quiz.js (copy it after a change)');

// ---- the intern page asks, it does not write: no increment() on score / beri, every award goes through awardAct
{
  const html = norm('public/index.html'), art = norm('public/articles.js');
  const incs = (html.match(/FieldValue\.increment\(/g) || []).length;
  assert.equal(incs, 1, 'index.html keeps one increment() only (quiz retakeCount), found ' + incs);
  assert.ok(/retakeCount: firebase\.firestore\.FieldValue\.increment\(1\)/.test(html));
  assert.ok(!/increment\(/.test(art), 'articles.js writes no increment()');
  assert.ok(!/beriLedgerEntry/.test(html + art), 'the client-side ledger writer is gone');
  ['info', 'exploreLink', 'shopRedeem', 'quizRank', 'productSubmit', 'morningQuiz', 'streakBonus', 'finExpense', 'checkin', 'reflectiveLog', 'claimReflective', 'questFail', 'caseSubmit']
    .forEach((k) => assert.ok(html.includes("awardAct('" + k + "'"), 'index.html asks ' + k));
  ['articleQuiz', 'articleShare'].forEach((k) => assert.ok(art.includes("awardAct('" + k + "'"), 'articles.js asks ' + k));
  assert.ok(norm('public/daily-quiz.js').includes("awardAct('dailyQuiz'"), 'daily-quiz.js asks dailyQuiz');
  assert.ok(!/increment\(/.test(norm('public/daily-quiz.js')), 'daily-quiz.js writes no increment()');
  assert.ok(!/score: Number\.isFinite\(parseFloat\(existingUser\.score\)\)/.test(html), 'claiming a CODE on an existing doc leaves score alone');
  assert.ok(/exports\.awardAct = onCall\(/.test(norm('functions/index.js')), 'awardAct is exported');
  assert.deepEqual(A.KINDS.slice().sort(), ['articleQuiz', 'articleShare', 'caseSubmit', 'checkin', 'claimReflective', 'exploreLink', 'finExpense', 'info', 'morningQuiz', 'productSubmit', 'questFail', 'quizRank', 'reflectiveLog', 'shopRedeem', 'streakBonus', 'dailyQuiz'].sort());
}

const INC = '__inc', TS = '__ts', DEL = '__del';
const FieldValue = { increment: (n) => ({ [INC]: n }), serverTimestamp: () => ({ [TS]: true }), delete: () => ({ [DEL]: true }) };
const Timestamp = { fromMillis: (n) => n };
function fakeDb(clock) {
  const store = new Map(); let auto = 0;
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const resolve = (v, old) => {   // sentinels → values against the old value
    if (isObj(v) && INC in v) return (typeof old === 'number' ? old : 0) + v[INC];
    if (isObj(v) && TS in v) return clock();
    return v;
  };
  const merge = (base, v) => { const out = isObj(base) ? clone(base) : {}; Object.keys(v).forEach((k) => { const x = v[k]; if (isObj(x) && DEL in x) delete out[k]; else if (isObj(x) && !(INC in x) && !(TS in x)) out[k] = merge(out[k], x); else out[k] = resolve(x, out[k]); }); return out; };
  const snap = (p) => ({ id: p.split('/').pop(), exists: store.has(p), data: () => clone(store.get(p)), ref: docRef(p) });
  function docRef(p) {
    return { id: p.split('/').pop(), path: p, get: async () => snap(p), collection: (n) => colRef(p + '/' + n),
      set: async (v, o) => { store.set(p, o && o.merge ? merge(store.get(p), v) : merge({}, v)); },
      update: async (v) => { if (!store.has(p)) throw new Error('NOT_FOUND ' + p); const cur = clone(store.get(p)); Object.keys(v).forEach((k) => { const x = v[k]; if (isObj(x) && DEL in x) delete cur[k]; else cur[k] = isObj(x) && !(INC in x) && !(TS in x) ? merge({}, x) : resolve(x, cur[k]); }); store.set(p, cur); } };
  }
  function colRef(p, filters) {
    filters = filters || [];
    return { doc: (id) => docRef(p + '/' + (id || ('auto' + String(++auto).padStart(6, '0')))), where: (f, op, v) => { assert.equal(op, '=='); return colRef(p, filters.concat([[f, v]])); },
      get: async () => { const docs = [...store.keys()].filter((k) => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).filter((k) => filters.every(([f, v]) => (store.get(k) || {})[f] === v)).map(snap); return { empty: !docs.length, docs }; } };
  }
  let txs = 0;
  return { collection: (n) => colRef(n), store, get txs() { return txs; },
    runTransaction: async (fn) => { txs++; const w = []; const tx = { get: (r) => { assert.equal(w.length, 0, 'a transaction read after a write (Firestore refuses it)'); return r.get(); }, set: (r, v, o) => w.push(() => r.set(v, o)), update: (r, v) => w.push(() => r.update(v)) }; const out = await fn(tx); for (const f of w) await f(); return out; } };
}
class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, (msg || '') + ' ' + a + ' ≠ ' + b);

(async () => {
  // 2026-11-30 09:00 Bangkok = 02:00 UTC
  let T = Date.UTC(2026, 10, 30, 2, 0, 0);
  const TODAY = '2026-11-30', DAY = 86400000;
  const db = fakeDb(() => T);
  const S = db.store, get = (p) => S.get(p);
  const link = (x, u, data) => { S.set('user_auth_links/auth' + x, { effectiveUserId: u, verified: true, verifiedUserId: u }); if (data) S.set('users/' + u, data); };
  link('A', 'UA', { displayName: 'Ann', score: 1, beri: 600, createdAt: 1, firstName: 'Ann', lastName: 'Lee', pictureUrl: 'https://x/a.png' });
  link('B', 'UB', { displayName: 'Bo', group: 'G1', beri: 100 });
  link('C', 'UC', { displayName: 'Cy', enrollmentCode: 'C1', score: 0 });
  link('D', 'UD', { displayName: 'Di', score: 0 });
  link('X', 'UX', { displayName: 'Unregistered' });   // no score / group / enrollmentCode / createdAt
  const call = (x, data) => A.handle({ auth: x ? { uid: 'auth' + x } : null, data }, { db, HttpsError, now: T, FieldValue, Timestamp });
  const refused = async (p, c) => { try { await p; } catch (e) { assert.equal((e.details && e.details.code) || e.code, c, e.message); return; } assert.fail('expected ' + c); };

  // ---- identity: login, a user link, a CODE; an unknown kind
  await refused(call(null, { kind: 'checkin' }), 'unauthenticated');
  await refused(call('N', { kind: 'checkin' }), 'permission-denied');   // no user_auth_links doc
  S.set('user_auth_links/authZ', { effectiveUserId: 'UZ', verified: true, verifiedUserId: 'UZ' });
  await refused(call('Z', { kind: 'checkin' }), 'permission-denied');   // linked to a user doc that does not exist
  // 🔐 stage A switch: a link linkLine did not prove (the page's own write from before) pays nothing, even to a real user
  S.set('user_auth_links/authV', { effectiveUserId: 'UA' });
  await refused(call('V', { kind: 'checkin' }), 'permission-denied');
  S.set('user_auth_links/authV', { effectiveUserId: 'UA', verified: true, verifiedUserId: 'UB' });
  await refused(call('V', { kind: 'checkin' }), 'permission-denied');   // verified for another userId
  await refused(call('X', { kind: 'checkin' }), 'not-registered');
  await refused(call('A', { kind: 'gimme' }), 'invalid-argument');
  await refused(call('A', { kind: 'exploreLink', linkId: '../users/UA' }), 'invalid-argument');
  assert.equal(get('users/UX').score, undefined, 'nothing paid to the unregistered');
  // a client-sent userId / amount / date is ignored: the award goes to the linked user, at the server's amount
  {
    const r = await call('A', { kind: 'checkin', userId: 'UB', amount: 99, dateKey: '2030-01-01' });
    assert.equal(r.status, 'checked'); near(get('users/UA').score, 1.01, 'UA paid the server amount'); assert.equal(get('users/UB').score, undefined);
    assert.ok(get('checkin_logs/daily_checkin_UA_' + TODAY));
    S.delete('checkin_logs/daily_checkin_UA_' + TODAY); S.set('users/UA', Object.assign(get('users/UA'), { score: 1 }));
    ['checkinCurrentStreak', 'checkinBestStreak', 'checkinLastDate', 'checkinTotalCount'].forEach((k) => delete get('users/UA')[k]);
  }

  // ---- 1 info: 0.1 per counted Persona field that holds something, taken back when emptied
  {
    let r = await call('A', { kind: 'info' });
    assert.deepEqual([r.status, r.amount], ['awarded', 0.2]); near(get('users/UA').score, 1.2); assert.deepEqual(get('users/UA').infoPts, { firstName: true, lastName: true });
    r = await call('A', { kind: 'info' }); assert.equal(r.status, 'none', 'nothing new → nothing paid'); near(get('users/UA').score, 1.2);
    const u = get('users/UA'); u.lastName = ' '; u.socials = { line: 'ann' }; u.phone = '081';
    r = await call('A', { kind: 'info' }); assert.equal(r.amount, 0.1, '+2 filled −1 emptied'); near(get('users/UA').score, 1.3);
    assert.deepEqual(get('users/UA').infoPts, { firstName: true, phone: true, 'socials.line': true });
    u.score = 1; get('users/UA').score = 1;
  }

  // ---- 3 exploreLink: the link's current reward, −1 after (floor 1), daily cap all-or-nothing, once per link
  {
    S.set('review_links/L1', { title: 'Shop One', beriReward: 5 });
    let r = await call('A', { kind: 'exploreLink', linkId: 'L1' });
    assert.deepEqual([r.status, r.amount], ['awarded', 5]); assert.equal(get('users/UA').beri, 605);
    assert.deepEqual([get('review_link_clicks/L1_UA').beriAwarded, get('review_link_clicks/L1_UA').userId, get('beri_daily/UA_' + TODAY).amount, get('review_links/L1').beriReward], [5, 'UA', 5, 4]);
    const led = get('beri_ledger/explore_link__L1_UA');
    assert.deepEqual([led.userId, led.amount, led.source, led.refId, led.note, led.createdByUid, led.timestamp], ['UA', 5, 'explore_link', 'L1_UA', 'Explore: Shop One', null, T]);
    r = await call('A', { kind: 'exploreLink', linkId: 'L1' }); assert.equal(r.status, 'already'); assert.equal(get('users/UA').beri, 605); assert.equal(get('review_links/L1').beriReward, 4);
    r = await call('B', { kind: 'exploreLink', linkId: 'L1' }); assert.equal(r.amount, 4, 'the next opener gets 1 less');
    S.set('review_links/L2', { title: 'Two', beriReward: 1 });
    await call('C', { kind: 'exploreLink', linkId: 'L2' }); assert.equal(get('review_links/L2').beriReward, 1, 'floor 1');
    S.set('beri_daily/UA_' + TODAY, { userId: 'UA', dateKey: TODAY, amount: 98 }); S.set('review_links/L3', { beriReward: 3 });
    r = await call('A', { kind: 'exploreLink', linkId: 'L3' }); assert.equal(r.status, 'cap', '98 + 3 > 100: skipped whole');
    assert.equal(get('review_link_clicks/L3_UA'), undefined, 'no click doc on a cap → the link can still pay tomorrow'); assert.equal(get('review_links/L3').beriReward, 3); assert.equal(get('users/UA').beri, 605);
    assert.equal((await call('A', { kind: 'exploreLink', linkId: 'NOPE' })).status, 'none');
    S.delete('beri_daily/UA_' + TODAY);
  }

  // ---- 4 shopRedeem: a spend — balance, stock, lock read on the server
  {
    S.set('beri_rewards/R1', { name: 'Mug', beriCost: 100, stock: 2, isActive: true });
    const r = await call('A', { kind: 'shopRedeem', rewardId: 'R1' });
    assert.equal(r.status, 'redeemed'); assert.equal(get('users/UA').beri, 505); assert.equal(get('beri_rewards/R1').stock, 1);
    const red = get('beri_redemptions/' + r.redemptionId), led = get('beri_ledger/shop_redeem__' + r.redemptionId);
    assert.deepEqual([red.userId, red.rewardName, red.beriCost, red.status], ['UA', 'Mug', 100, 'requesting']);
    assert.deepEqual([led.amount, led.source, led.note], [-100, 'shop_redeem', 'Shop: Mug']);
    await refused(call('B', { kind: 'shopRedeem', rewardId: 'R1' }), 'locked');   // UB: 104 Beri, never unlocked
    get('users/UB').beriShopUnlocked = true; get('users/UB').beri = 10;
    await refused(call('B', { kind: 'shopRedeem', rewardId: 'R1' }), 'beri');
    S.set('beri_rewards/R2', { name: 'Pen', beriCost: 1, stock: 0 }); await refused(call('A', { kind: 'shopRedeem', rewardId: 'R2' }), 'stock');
    S.set('beri_rewards/R3', { name: 'Off', beriCost: 1, isActive: false }); await refused(call('A', { kind: 'shopRedeem', rewardId: 'R3' }), 'inactive');
    await refused(call('A', { kind: 'shopRedeem', rewardId: 'R9' }), 'gone');
    assert.equal(get('users/UA').beri, 505, 'a refused redeem moves nothing'); get('users/UB').beri = 104;
  }

  // ---- 5 quizRank: graded on the server from the saved attempt and the quiz's own key
  {
    const RANK = { type: 'rank', q: 'first drug?', accepted: ['salbutamol', 'albuterol'], options: ['Salbutamol', 'Ipratropium', 'Prednisolone', 'Theophylline'], tiers: [0, 1, 1, 2], unsafe: [0, 0, 0, 0], why: ['a', 'b', 'c', 'd'] };
    const QUIZ = { title: 'Asthma', shortTitle: 'Asthma', quizType: 'standard', questions: [{ type: 'choice', q: 'c', options: ['a', 'b'], correct: [0] }, RANK, Object.assign({}, RANK, { accepted: ['zzz'] })] };
    const ans = [0, 'albuterol\n---\n0,2,3,1', 'ยาพ่นอะไรสักอย่าง\n---\n0,1,2,3\n---\nm:0'];
    assert.deepEqual([RankQuiz.score(QUIZ.questions[1], ans[1]).stars, RankQuiz.score(QUIZ.questions[2], ans[2]).stars], [4, 5], 'the fixture: ★4 and ★5');
    S.set('quizzes/QR', QUIZ); S.set('quiz_attempts/QR_UA', { quizId: 'QR', userId: 'UA', status: 'pending', answers: ans, timestamp: T });
    let r = await call('A', { kind: 'quizRank', quizId: 'QR', stars: 5, amount: 99 });
    assert.deepEqual([r.status, r.total, r.awarded], ['awarded', 3, [{ step: 1, amount: 1 }, { step: 2, amount: 2 }]]);
    assert.deepEqual(r.results.map((x) => x.state), ['ok', 'ok']);
    assert.equal(get('users/UA').beri, 508); assert.equal(get('beri_daily/UA_' + TODAY).rankAmount, 3);
    assert.deepEqual([get('beri_ledger/quiz_rank__QR_UA_1').amount, get('beri_ledger/quiz_rank__QR_UA_2').amount, get('beri_ledger/quiz_rank__QR_UA_2').note], [1, 2, 'Rank: Asthma Q3']);
    r = await call('A', { kind: 'quizRank', quizId: 'QR' }); assert.deepEqual([r.status, r.total], ['already', 0], 'a retake / second ask never pays twice'); assert.equal(get('users/UA').beri, 508);
    // a ★1 answer pays nothing even if the page claims stars
    S.set('quiz_attempts/QR_UB', { quizId: 'QR', userId: 'UB', status: 'pending', answers: [0, 'nope\n---\n3,2,1,0', 'x\n---\n3,2,1,0'], timestamp: T });
    r = await call('B', { kind: 'quizRank', quizId: 'QR', stars: 5 }); assert.deepEqual([r.status, r.total], ['none', 0]); assert.equal(get('users/UB').beri, 104);
    // the cap: 49 earned today → +1 fits (50), the +2 is skipped, not trimmed
    S.set('beri_daily/UC_' + TODAY, { rankAmount: 49 }); S.set('quiz_attempts/QR_UC', { quizId: 'QR', userId: 'UC', status: 'pending', answers: ans, timestamp: T });
    r = await call('C', { kind: 'quizRank', quizId: 'QR' });
    assert.deepEqual([r.total, r.cap, r.results.map((x) => x.state)], [1, true, ['ok', 'cap']]); assert.equal(get('beri_daily/UC_' + TODAY).rankAmount, 50); assert.equal(get('beri_ledger/quiz_rank__QR_UC_2'), undefined);
    // a practice run / a poll / no attempt
    S.set('quiz_attempts/QR_UD', { quizId: 'QR', userId: 'UD', status: 'practice_done', isPractice: true, answers: ans });
    assert.equal((await call('D', { kind: 'quizRank', quizId: 'QR' })).total, 0, 'practice never pays');
    S.set('quizzes/QP', Object.assign({}, QUIZ, { isPoll: true })); S.set('quiz_attempts/QP_UD', { status: 'pending', answers: ans });
    assert.equal((await call('D', { kind: 'quizRank', quizId: 'QP' })).total, 0, 'a poll never pays');
    await refused(call('D', { kind: 'quizRank', quizId: 'QZ' }), 'no-attempt');
    // an attempt on an older revision is graded with that revision's key
    S.set('quizzes/QV', { title: 'V', questions: [RANK] }); S.set('quizzes/QV_rev', { questions: [Object.assign({}, RANK, { accepted: ['zzz'], tiers: [2, 1, 1, 0] })] });
    S.set('quiz_attempts/QV_UD', { status: 'pending', quizRevisionId: 'QV_rev', answers: ['albuterol\n---\n0,2,3,1'] });
    assert.equal((await call('D', { kind: 'quizRank', quizId: 'QV' })).total, 0, 'graded against the revision the attempt was made on');
  }

  // ---- 6 / 11 / 14 once per item: product, reflective log, case
  {
    S.set('product_listings/P1', { userId: 'UA', authUid: 'authA', name: 'Pill', timestamp: T - 60000 });
    let r = await call('A', { kind: 'productSubmit', productId: 'P1' });
    assert.deepEqual([r.status, r.amount], ['awarded', 0.01]); near(get('users/UA').score, 1.01);
    assert.deepEqual(get('checkin_logs/product_submit_bonus_P1'), { userId: 'UA', type: 'product_submit_bonus', amount: 0.01, note: 'Product listing: Pill', refId: 'P1', timestamp: T });
    assert.equal((await call('A', { kind: 'productSubmit', productId: 'P1' })).status, 'already', 'a second click on the same product pays nothing'); near(get('users/UA').score, 1.01);
    S.set('product_listings/P2', { userId: 'UB', name: 'Other', timestamp: T });
    await refused(call('A', { kind: 'productSubmit', productId: 'P2' }), 'permission-denied');
    S.set('product_listings/P3', { userId: 'UA', name: 'Old', timestamp: T - 2 * DAY });
    assert.equal((await call('A', { kind: 'productSubmit', productId: 'P3' })).status, 'too-old', 'an old listing (paid by the old page) is not paid again');
    await refused(call('A', { kind: 'productSubmit', productId: 'P404' }), 'permission-denied');

    S.set('reflective_logs/RLn', { userId: 'UA', content: 'x', timestamp: T - 1000 });
    r = await call('A', { kind: 'reflectiveLog', logId: 'RLn' }); assert.equal(r.amount, 0.1); near(get('users/UA').score, 1.11);
    assert.deepEqual([get('checkin_logs/reflective_log_RLn').type, get('checkin_logs/reflective_log_RLn').note, get('checkin_logs/reflective_log_RLn').amount], ['reflective_log', 'Daily Reflective Log', 0.1]);
    assert.equal((await call('A', { kind: 'reflectiveLog', logId: 'RLn' })).status, 'already');

    S.set('cases/CS1', { authUid: 'authA', userId: 'liff-raw', caseId: 'HN123', timestamp: T });   // owned through authUid
    r = await call('A', { kind: 'caseSubmit', caseDocId: 'CS1' }); assert.equal(r.amount, 0.1); near(get('users/UA').score, 1.21);
    assert.deepEqual([get('checkin_logs/case_submit_bonus_CS1').type, get('checkin_logs/case_submit_bonus_CS1').note], ['case_submit_bonus', 'Alabasta submit: HN123']);
    assert.equal((await call('A', { kind: 'caseSubmit', caseDocId: 'CS1' })).status, 'already');
    await refused(call('B', { kind: 'caseSubmit', caseDocId: 'CS1' }), 'permission-denied');
    get('users/UA').score = 1;
  }

  // ---- 7 morningQuiz: the first standard quiz submitted 08:00–12:00 Bangkok, one person a day
  {
    S.set('quizzes/QM', { title: 'Morning', shortTitle: 'AM', quizType: 'standard' });
    S.set('quiz_attempts/QM_UA', { quizId: 'QM', userId: 'UA', status: 'pending', timestamp: T - 60000 });
    let r = await call('A', { kind: 'morningQuiz', quizId: 'QM' });
    assert.equal(r.status, 'claimed'); near(get('users/UA').score, 1.1);
    const b = get('daily_bonus_quiz/' + TODAY);
    assert.deepEqual([b.claimed, b.claimedBy, b.claimedName, b.authUid, b.quizId, b.quizTitle, b.attemptId, b.amount, b.dateKey, b.claimedAt], [true, 'UA', 'Ann', 'authA', 'QM', 'AM', 'QM_UA', 0.1, TODAY, T]);
    assert.deepEqual([get('checkin_logs/morning_quiz_bonus_' + TODAY).type, get('checkin_logs/morning_quiz_bonus_' + TODAY).userId], ['morning_quiz_first_bonus', 'UA']);
    assert.equal(r.data.claimedBy, 'UA', 'the page gets the claim to paint its chip');
    assert.equal((await call('A', { kind: 'morningQuiz', quizId: 'QM' })).status, 'already_mine');
    S.set('quiz_attempts/QM_UB', { status: 'pending', timestamp: T });
    assert.equal((await call('B', { kind: 'morningQuiz', quizId: 'QM' })).status, 'already_claimed', 'one person a day across all users'); assert.equal(get('users/UB').score, undefined);
    // the window, by the server clock and by the attempt's own server time
    const t0 = T;
    T = Date.UTC(2026, 11, 1, 6, 0);   // 13:00 Bangkok next day
    assert.equal((await call('B', { kind: 'morningQuiz', quizId: 'QM' })).status, 'outside_window');
    T = Date.UTC(2026, 11, 1, 1, 1);   // 08:01 Bangkok, the attempt was sent at 07:59
    S.set('quiz_attempts/QM_UB', { status: 'pending', timestamp: Date.UTC(2026, 11, 1, 0, 59) });
    assert.equal((await call('B', { kind: 'morningQuiz', quizId: 'QM' })).status, 'outside_window', 'sent before 08:00 does not count');
    S.set('quiz_attempts/QM_UB', { status: 'pending', timestamp: Date.UTC(2026, 10, 30, 2, 0) });
    assert.equal((await call('B', { kind: 'morningQuiz', quizId: 'QM' })).status, 'outside_window', 'an attempt from yesterday does not count today');
    S.set('quiz_attempts/QM_UB', { status: 'started', timestamp: T });
    assert.equal((await call('B', { kind: 'morningQuiz', quizId: 'QM' })).status, 'skipped', 'a started (not submitted) attempt does not count');
    S.set('quizzes/QK', { quizType: 'kahoot' }); S.set('quiz_attempts/QK_UB', { status: 'pending', timestamp: T });
    assert.equal((await call('B', { kind: 'morningQuiz', quizId: 'QK' })).status, 'skipped', 'standard quizzes only');
    S.set('quiz_attempts/QM_UB', { status: 'pending', timestamp: T - 1000 });
    assert.equal((await call('B', { kind: 'morningQuiz', quizId: 'QM' })).status, 'claimed', 'a new day, a new first'); assert.ok(get('daily_bonus_quiz/2026-12-01'));
    T = t0; get('users/UA').score = 1;
  }

  // ---- 8 streakBonus: the submission days counted on the server, +0.05 on every 7th day, once a day
  {
    const day = (n) => Date.UTC(2026, 10, 30 - n, 3, 0);   // 10:00 Bangkok, n days ago
    S.set('reflective_logs/s0', { userId: 'UC', timestamp: day(0) });
    S.set('learning_path_entries/s1', { userId: 'UC', createdAt: day(1) });
    S.set('cases/s2', { authUid: 'authC', timestamp: day(2) });
    S.set('quiz_attempts/s3', { userId: 'UC', status: 'approved', timestamp: day(3) });
    S.set('review_link_reviews/s4', { userId: 'UC', createdAt: day(4) });
    S.set('review_link_suggestions/s5', { userId: 'UC', createdAt: day(5) });
    S.set('learning_path_entries/s6del', { userId: 'UC', createdAt: day(6), deleted: true });
    let r = await call('C', { kind: 'streakBonus', streak: 7 });
    assert.deepEqual([r.status, r.streak], ['none', 6], 'six days (a deleted note does not count) → nothing, whatever the page says');
    S.set('checkin_logs/daily_checkin_UC_2026-11-24', { userId: 'UC', type: 'daily_checkin', source: 'activity', dateKey: '2026-11-24' });
    r = await call('C', { kind: 'streakBonus' });
    assert.deepEqual([r.status, r.streak, r.amount], ['awarded', 7, 0.05]); near(get('users/UC').score, 0.05); assert.equal(get('users/UC').activityBonusLastDate, TODAY);
    const lg = get('checkin_logs/streak_bonus_UC_' + TODAY); assert.deepEqual([lg.type, lg.amount, lg.streak, lg.dateKey], ['streak_bonus', 0.05, 7, TODAY]);
    assert.equal((await call('C', { kind: 'streakBonus' })).status, 'already', 'once a day');
    // a manual check-in is not a submission; nothing today → no bonus
    S.set('checkin_logs/daily_checkin_UD_' + TODAY, { userId: 'UD', type: 'daily_checkin', source: 'manual', dateKey: TODAY });
    assert.equal((await call('D', { kind: 'streakBonus' })).status, 'no_activity_today');
    S.set('product_listings/sp', { userId: 'UD', timestamp: T });
    assert.deepEqual([(await call('D', { kind: 'streakBonus' })).streak], [1], 'a product listing counts as a submission day');
  }

  // ---- 9 finExpense: 1 Beri per new expense id, 5 a Bangkok day
  {
    const before = get('users/UB').beri;
    for (let i = 1; i <= 5; i++) { const r = await call('B', { kind: 'finExpense', expenseId: 'exp' + i, catName: 'Food' }); assert.equal(r.credited, true); assert.equal(r.atCap, i === 5); }
    assert.equal(get('users/UB').beri, before + 5); assert.equal(get('beri_daily/UB_' + TODAY).finAmount, 5);
    const lg = get('beri_ledger/fin_expense__exp1_UB'); assert.deepEqual([lg.amount, lg.source, lg.refId, lg.note], [1, 'fin_expense', 'exp1_UB', 'FIN: Food']);
    let r = await call('B', { kind: 'finExpense', expenseId: 'exp6' }); assert.deepEqual([r.credited, r.atCap], [false, true], 'the 6th is over the cap');
    r = await call('B', { kind: 'finExpense', expenseId: 'exp1' }); assert.deepEqual([r.credited, r.atCap, r.status], [false, false, 'already']);
    assert.equal(get('users/UB').beri, before + 5);
    await refused(call('B', { kind: 'finExpense', expenseId: 'a/b' }), 'invalid-argument');
    T += DAY; r = await call('B', { kind: 'finExpense', expenseId: 'exp7' }); assert.equal(r.credited, true, 'a new day, a new cap'); T -= DAY;
  }

  // ---- 10 checkin: +0.01 once a Bangkok day, the check-in streak fields
  {
    Object.assign(get('users/UC'), { checkinLastDate: '2026-11-29', checkinCurrentStreak: 3, checkinBestStreak: 3, checkinTotalCount: 10 });
    const s0 = get('users/UC').score;
    let r = await call('C', { kind: 'checkin', source: 'activity' });
    assert.deepEqual([r.status, r.amount, r.streak, r.best, r.dateKey], ['checked', 0.01, 4, 4, TODAY]);
    const u = get('users/UC'); near(u.score, s0 + 0.01); assert.deepEqual([u.checkinCurrentStreak, u.checkinBestStreak, u.checkinLastDate, u.checkinTotalCount], [4, 4, TODAY, 11]);
    const lg = get('checkin_logs/daily_checkin_UC_' + TODAY); assert.deepEqual([lg.type, lg.source, lg.streak, lg.amount, lg.dateKey], ['daily_checkin', 'activity', 4, 0.01, TODAY]);
    assert.equal((await call('C', { kind: 'checkin', source: 'manual' })).status, 'already'); near(get('users/UC').score, s0 + 0.01);
    T += 2 * DAY; r = await call('C', { kind: 'checkin', source: 'open' }); T -= 2 * DAY;
    assert.deepEqual([r.streak, r.best], [1, 4], 'a missed day restarts the streak, the best stays');
    assert.equal(get('checkin_logs/daily_checkin_UC_2026-12-02').source, 'open');
    T = Date.UTC(2026, 10, 30, 17, 0); r = await call('D', { kind: 'checkin' }); assert.equal(r.dateKey, '2026-12-01', '00:00 Bangkok is already the next day'); assert.equal(get('checkin_logs/daily_checkin_UD_2026-12-01').source, 'manual');
    T = Date.UTC(2026, 10, 30, 2, 0);
  }

  // ---- 12 claimReflective: adminBonus read from reflective_logs, only my unclaimed logs
  {
    S.set('reflective_logs/RL1', { userId: 'UA', adminBonus: 0.3, adminComment: 'Nice work', timestamp: T });
    S.set('reflective_logs/RL2', { userId: 'UA', adminBonus: 0.2, pointsClaimed: true, timestamp: T });
    S.set('reflective_logs/RL3', { userId: 'UB', adminBonus: 1, timestamp: T });
    S.set('reflective_logs/RL4', { userId: 'UA', adminBonus: 0, timestamp: T });
    const s0 = get('users/UA').score;
    let r = await call('A', { kind: 'claimReflective', logIds: ['RL1', 'RL2', 'RL3', 'RL4', 'RLmissing'], bonus: 50 });
    assert.deepEqual([r.status, r.bonus, r.claimed], ['awarded', 0.3, ['RL1']]); near(get('users/UA').score, s0 + 0.3);
    assert.deepEqual([get('reflective_logs/RL1').pointsClaimed, get('reflective_logs/RL1').adminAcknowledged, get('reflective_logs/RL1').claimedAt], [true, false, T]);
    assert.equal(get('reflective_logs/RL3').pointsClaimed, undefined, 'someone else\'s log is untouched');
    const lg = get('checkin_logs/reflective_bonus_RL1'); assert.deepEqual([lg.type, lg.amount, lg.userId, lg.note], ['reflective_bonus', 0.3, 'UA', 'Daily log bonus โบนัสบันทึกรายวัน: Nice work']);
    r = await call('A', { kind: 'claimReflective', logIds: ['RL1'] }); assert.deepEqual([r.status, r.bonus], ['already', 0]); near(get('users/UA').score, s0 + 0.3);
    get('reflective_logs/RL4').adminBonus = 0.15;   // an admin graded it since
    r = await call('A', { kind: 'claimReflective', logIds: 'RL4' }); assert.equal(r.bonus, 0.15, 'the amount on the doc now, not what the page had cached');
    await refused(call('A', { kind: 'claimReflective', logIds: [] }), 'invalid-argument');
  }

  // ---- 13 questFail: −0.1 only after the deadline, once per start
  {
    get('users/UB').score = 0;
    S.set('quest_submissions/Q1_UB', { status: 'received', deadline: T + 1000 });
    assert.equal((await call('B', { kind: 'questFail', questId: 'Q1' })).status, 'early', 'before the deadline nothing happens');
    assert.equal(get('quest_submissions/Q1_UB').status, 'received'); assert.equal(get('users/UB').score, 0);
    T += 2000;
    let r = await call('B', { kind: 'questFail', questId: 'Q1' });
    assert.equal(r.status, 'failed'); near(get('users/UB').score, -0.1); assert.deepEqual([get('quest_submissions/Q1_UB').status, get('quest_submissions/Q1_UB').cooldownUntil], ['unsuccessful', T + 15 * 60000]);
    r = await call('B', { kind: 'questFail', questId: 'Q1' }); assert.equal(r.status, 'already'); near(get('users/UB').score, -0.1, 'once');
    assert.equal((await call('B', { kind: 'questFail', questId: 'Q404' })).status, 'none');
    S.set('quest_submissions/Q2_UB', { status: 'received', deadline: { _seconds: Math.floor((T - 5000) / 1000), _nanoseconds: 0 } });
    assert.equal((await call('B', { kind: 'questFail', questId: 'Q2' })).status, 'failed', 'a Firestore Timestamp deadline');
    T -= 2000;
  }

  // ---- 17 dailyQuiz (V101.487): +1 Beri once a Bangkok day for today's finished entry on the caller's own users doc
  {
    const day = new Date(T + 7 * 3600000).toISOString().slice(0, 10), b0 = get('users/UA').beri;
    assert.equal((await call('A', { kind: 'dailyQuiz' })).status, 'none', 'no entry today = nothing');
    get('users/UA').dailyQuiz = { [day]: { q: ['Q1#0', 'Q1#1', 'Q2#0'], a: [1, 0, null], ok: 1, done: false } };
    assert.equal((await call('A', { kind: 'dailyQuiz' })).status, 'none', 'not finished = nothing');
    get('users/UA').dailyQuiz = { '2000-01-01': { q: ['a', 'b', 'c'], a: [0, 0, 0], ok: 3, done: true } };
    assert.equal((await call('A', { kind: 'dailyQuiz', day: '2000-01-01' })).status, 'none', 'another day (the client date is ignored) = nothing');
    get('users/UA').dailyQuiz = { [day]: { q: ['Q1#0', 'Q1#1', 'Q2#0'], a: [1, 0, 2], ok: 2, done: true } };
    let r = await call('A', { kind: 'dailyQuiz', amount: 50 }); assert.deepEqual([r.status, r.amount], ['awarded', 1]); assert.equal(get('users/UA').beri, b0 + 1, '+1 Beri, never the client amount');
    const lg = get('beri_ledger/daily_quiz__' + day + '_UA'); assert.deepEqual([lg.amount, lg.source, lg.refId, lg.note], [1, 'daily_quiz', day + '_UA', '🧠 Daily Quiz ' + day]);
    assert.equal((await call('A', { kind: 'dailyQuiz' })).status, 'already'); assert.equal(get('users/UA').beri, b0 + 1, 'once a day');
  }

  // ---- 15 articleQuiz: +1 Beri once per article · 16 articleShare: +0.1 on the first share, where it was shared
  {
    S.set('articles/AR1', { title: { en: 'Hello', th: 'สวัสดี' }, body: { en: 'x', th: 'y' } });
    const b0 = get('users/UA').beri;
    let r = await call('A', { kind: 'articleQuiz', articleId: 'AR1' }); assert.equal(r.status, 'awarded'); assert.equal(get('users/UA').beri, b0 + 1);
    const lg = get('beri_ledger/article_quiz__AR1_UA'); assert.deepEqual([lg.amount, lg.source, lg.refId, lg.note], [1, 'article_quiz', 'AR1_UA', '📰 Hello']);
    assert.equal((await call('A', { kind: 'articleQuiz', articleId: 'AR1' })).status, 'already'); assert.equal(get('users/UA').beri, b0 + 1);
    assert.equal((await call('A', { kind: 'articleQuiz', articleId: 'AR9' })).status, 'none');

    get('users/UA').articleSeen = { AR1: { at: 5, act: 'quiz' } };
    const s0 = get('users/UA').score;
    r = await call('A', { kind: 'articleShare', articleId: 'AR1', where: 'line' });
    assert.deepEqual([r.status, r.awarded], ['awarded', true]); near(get('users/UA').score, s0 + 0.1);
    assert.deepEqual(get('users/UA').articleSeen.AR1, { at: 5, act: 'quiz', shared: ['line'], sharedAt: T }, 'the read time stays (merge)');
    r = await call('A', { kind: 'articleShare', articleId: 'AR1', where: 'fb' }); assert.deepEqual([r.status, r.awarded], ['already', false]);
    assert.deepEqual(get('users/UA').articleSeen.AR1.shared, ['line', 'fb']); near(get('users/UA').score, s0 + 0.1, 'once per article');
    await refused(call('A', { kind: 'articleShare', articleId: 'AR1', where: 'mail' }), 'invalid-argument');
    assert.equal((await call('A', { kind: 'articleShare', articleId: 'AR9', where: 'line' })).status, 'none');
  }

  // ---- helpers
  assert.deepEqual(A.bkk(Date.UTC(2026, 10, 30, 16, 59)), { dateKey: '2026-11-30', hour: 23, minute: 59 });
  assert.deepEqual(A.bkk(Date.UTC(2026, 10, 30, 17, 0)).dateKey, '2026-12-01');
  assert.ok(db.txs > 40, 'awards run in transactions');
  console.log('PASS: awardAct — 15 kinds award on the server with the old ledger ids, dedupe, caps, Bangkok windows by the server clock, adminBonus / Rank grade / streak read from the DB, refused without a user link or a CODE; the page only asks');
})().catch((e) => { console.error(e); process.exit(1); });
