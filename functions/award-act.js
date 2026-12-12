// 🪙 Point awards on the server (owner 2026-11-30, round 1 of "move point awards to the server"). One callable,
// `awardAct({ kind, ...ids })`. The intern page used to write users/{id}.score / .beri and the award ledger itself with
// FieldValue.increment; now it only ASKS, and this file decides the amount, the rules (caps, windows, once-per-item) and the
// Bangkok date by the SERVER clock, then writes the balance and its ledger doc in one transaction. Never trusts a client amount,
// date or userId: the caller is request.auth.uid → user_auth_links/{authUid}.effectiveUserId (as me() in room-act.js).
// Ledger doc ids and fields are the ones the page wrote before, so History / admin screens keep working and a second ask
// (or an old client that already paid) dedupes on the same id. Round 2 (not here) locks those fields in firestore.rules.
// Takes its I/O as `deps` = { db, HttpsError, now, FieldValue, Timestamp } (room-act / cereal-act pattern). docs/features/award-server.md
const RankQuiz = require('./rank-quiz.js');

const C = {
    INFO_STEP: 0.1,                     // a Persona field that holds something
    REVIEW_LINK_DAILY_BERI_CAP: 100,    // Explore links, Beri a Bangkok day (beri_daily.amount)
    BERI_SHOP_UNLOCK_THRESHOLD: 500,    // the shop opens at this balance (or once users.beriShopUnlocked)
    RANK_BERI: { 4: 1, 5: 2 },          // ★4 +1 · ★5 +2
    RANK_DAILY_BERI_CAP: 50,            // beri_daily.rankAmount
    PRODUCT_SUBMIT_AUTO_BONUS: 0.01,
    MORNING_QUIZ_BONUS_AMOUNT: 0.1,     // first standard quiz 08:00–12:00 Bangkok, one person a day
    CHECKIN_STREAK_BONUS_EVERY: 7,
    CHECKIN_STREAK_BONUS_AMOUNT: 0.05,
    FIN_DAILY_BERI_CAP: 5,              // beri_daily.finAmount
    CHECKIN_DAILY_AMOUNT: 0.01,
    REFLECTIVE_LOG_AMOUNT: 0.1,
    QUEST_FAIL_PENALTY: 0.1,
    QUEST_COOLDOWN_MS: 15 * 60000,
    CASE_SUBMIT_AUTO_BONUS: 0.1,
    ARTICLE_QUIZ_BERI: 1,
    ARTICLE_SHARE_SCORE: 0.1,
    DAILY_QUIZ_BERI: 1,                 // 🧠 Daily Quiz finished, once a Bangkok day (V101.487)
    DAILY_QUIZ_N: 3,
    FRESH_MS: 24 * 3600000              // a per-item submit bonus is paid only for an item made in the last 24 h (older ones were paid by the old page)
};
const INFO_POINT_FIELDS = ['firstName', 'lastName', 'nickName', 'nationality', 'birthday', 'birthPlace',
    'firstNameEn', 'middleNameEn', 'lastNameEn', 'institute', 'workplace', 'studentId',
    'phone', 'email', 'addressIdCard', 'address', 'refName1', 'refPhone1', 'refName2', 'refPhone2',
    'startDate', 'endDate', 'socials.facebook', 'socials.line', 'socials.instagram', 'socials.tiktok', 'socials.duolingo'];
const KINDS = ['info', 'exploreLink', 'shopRedeem', 'quizRank', 'productSubmit', 'morningQuiz', 'streakBonus', 'finExpense', 'checkin',
    'reflectiveLog', 'claimReflective', 'questFail', 'caseSubmit', 'articleQuiz', 'articleShare', 'dailyQuiz'];
const ID = /^[A-Za-z0-9_-]{1,128}$/;

/** Bangkok (UTC+7, no DST) parts of a ms time */
function bkk(ms) {
    const d = new Date(ms + 7 * 3600000);
    return { dateKey: d.toISOString().slice(0, 10), hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}
function shiftKey(key, days) { const d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
/** a Firestore Timestamp / Date / number → ms (NaN when unknown) */
function ms(v) {
    if (v == null) return NaN;
    if (typeof v === 'number') return v;
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (v instanceof Date) return v.getTime();
    if (typeof v._seconds === 'number') return v._seconds * 1000 + Math.floor((v._nanoseconds || 0) / 1e6);
    if (typeof v.seconds === 'number') return v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6);
    return NaN;
}
const round2 = (n) => Math.round(n * 100) / 100;
function isRegistered(x) { return !!x && ['score', 'group', 'enrollmentCode', 'createdAt'].some((k) => x[k] !== undefined && x[k] !== null); }
function infoPointsDelta(doc) {
    const had = (doc && doc.infoPts) || {}, now = {};
    INFO_POINT_FIELDS.forEach((k) => { const v = k.split('.').reduce((o, p) => (o && o[p] != null ? o[p] : ''), doc || {}); if (String(v).trim()) now[k] = true; });
    const add = Object.keys(now).filter((k) => !had[k]).length, drop = Object.keys(had).filter((k) => !now[k]).length;
    return { now, add, drop };
}
function articleTitle(a) {   // articles.js textOf(a, 'en').title
    const have = ['en', 'th', 'ko'].filter((l) => String((a.title || {})[l] || '').trim() && String((a.body || {})[l] || '').trim());
    const l = have.indexOf('en') >= 0 ? 'en' : have.indexOf('th') >= 0 ? 'th' : (have[0] || 'en');
    return (a.title || {})[l] || (a.title || {}).en || '';
}
const sharedOf = (s) => { const v = (s || {}).shared; return Array.isArray(v) ? v : v ? [v] : []; };

async function handle(request, deps) {
    const { db, HttpsError, FieldValue } = deps, now = deps.now;
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const authUid = request.auth.uid, d = request.data || {};
    const bad = (msg) => { throw new HttpsError('invalid-argument', msg); };
    const fail = (c, msg) => { throw new HttpsError('failed-precondition', msg, { code: c }); };
    if (!KINDS.includes(d.kind)) bad('kind');
    const id = (v, name) => { const s = String(v == null ? '' : v); if (!ID.test(s)) bad(name); return s; };
    const inc = (n) => FieldValue.increment(n), ts = () => FieldValue.serverTimestamp();

    // the LINE identity behind the anonymous Firebase user (as room-act.js me())
    const link = await db.collection('user_auth_links').doc(authUid).get();
    const uid = link.exists && require('./trusted-link').trustedUserId(link.data(), request);   // 🔐 stage A: verified or Google links only
    if (!uid) throw new HttpsError('permission-denied', 'Open the app from LINE first');
    const userRef = db.collection('users').doc(uid);
    const us = await userRef.get();
    if (!us.exists) throw new HttpsError('permission-denied', 'Open the app from LINE first');
    const user = us.data() || {};
    if (!isRegistered(user)) fail('not-registered', 'Enter your CODE first');   // V101.159 no CODE, no earning
    const name = String(user.displayName || user.nickName || user.firstName || '');
    const today = bkk(now).dateKey;
    const beriLedger = (source, refId, amount, note) => ({ ref: db.collection('beri_ledger').doc(source + '__' + refId),
        data: { userId: uid, amount, source, refId, note: note || '', createdByUid: null, timestamp: ts() } });
    const mine = (x) => !!x && (x.userId === uid || (!!x.authUid && x.authUid === authUid));
    const fresh = (x, field) => { const t = ms(x[field || 'timestamp']); return Number.isFinite(t) && now - t <= C.FRESH_MS && t <= now + 5 * 60000; };
    const k = d.kind;

    // 1. Persona fields: 0.1 for each counted field that holds something, taken back when emptied (users.infoPts = what is paid)
    if (k === 'info') {
        return db.runTransaction(async (tx) => {
            const s = await tx.get(userRef), x = infoPointsDelta(s.data());
            if (!x.add && !x.drop) return { status: 'none', amount: 0 };
            const amount = Math.round(x.add - x.drop) / 10;
            tx.update(userRef, { infoPts: x.now, score: inc(amount) });
            return { status: 'awarded', amount };
        });
    }

    // 3. Explore link: the link's CURRENT beriReward (then −1, floor 1), all-or-nothing under the daily cap, once per link
    if (k === 'exploreLink') {
        const linkId = id(d.linkId, 'linkId');
        const clickRef = db.collection('review_link_clicks').doc(linkId + '_' + uid), dailyRef = db.collection('beri_daily').doc(uid + '_' + today);
        const linkRef = db.collection('review_links').doc(linkId);
        return db.runTransaction(async (tx) => {
            const clickSnap = await tx.get(clickRef), linkSnap = await tx.get(linkRef), dailySnap = await tx.get(dailyRef);
            if (clickSnap.exists) return { status: 'already' };
            if (!linkSnap.exists) return { status: 'none' };
            const l = linkSnap.data() || {}, reward = parseInt(l.beriReward, 10) || 0;
            const earned = (dailySnap.exists && (dailySnap.data() || {}).amount) || 0;
            if (reward <= 0) return { status: 'none' };
            if (earned + reward > C.REVIEW_LINK_DAILY_BERI_CAP) return { status: 'cap', cap: C.REVIEW_LINK_DAILY_BERI_CAP };
            tx.set(clickRef, { linkId, userId: uid, displayName: name, beriAwarded: reward, timestamp: ts() });
            tx.set(dailyRef, { userId: uid, dateKey: today, amount: inc(reward), updatedAt: ts() }, { merge: true });
            tx.set(userRef, { beri: inc(reward) }, { merge: true });
            const bl = beriLedger('explore_link', linkId + '_' + uid, reward, 'Explore: ' + (l.title || linkId));
            tx.set(bl.ref, bl.data);
            if (reward > 1) tx.set(linkRef, { beriReward: reward - 1 }, { merge: true });
            return { status: 'awarded', amount: reward };
        });
    }

    // 4. Shop: a spend. Balance, stock and the shop lock are read on the server inside the transaction
    if (k === 'shopRedeem') {
        const rewardId = id(d.rewardId, 'rewardId');
        const rewardRef = db.collection('beri_rewards').doc(rewardId), redemptionRef = db.collection('beri_redemptions').doc();
        return db.runTransaction(async (tx) => {
            const rs = await tx.get(rewardRef), u = (await tx.get(userRef)).data() || {};
            if (!rs.exists) fail('gone', 'No longer available · ของรางวัลนี้ไม่มีแล้ว');
            const rd = rs.data() || {};
            if (rd.isActive === false) fail('inactive', 'No longer active · ของรางวัลนี้ปิดใช้งานแล้ว');
            if (rd.stock != null && rd.stock <= 0) fail('stock', 'Out of stock · ของรางวัลหมดแล้ว');
            const balance = parseInt(u.beri || 0, 10) || 0, cost = parseInt(rd.beriCost, 10) || 0;
            if (!u.beriShopUnlocked && balance < C.BERI_SHOP_UNLOCK_THRESHOLD) fail('locked', 'Shop is locked — you need more than ' + C.BERI_SHOP_UNLOCK_THRESHOLD + ' Beri');
            if (balance < cost) fail('beri', 'Beri ไม่พอ · Not enough Beri');
            tx.set(redemptionRef, { userId: uid, displayName: name, rewardId, rewardName: rd.name || '', beriCost: cost, status: 'requesting', requestedAt: ts() });
            tx.set(userRef, { beri: inc(-cost) }, { merge: true });
            const bl = beriLedger('shop_redeem', redemptionRef.id, -cost, 'Shop: ' + (rd.name || rewardId));
            tx.set(bl.ref, bl.data);
            if (rd.stock != null) tx.update(rewardRef, { stock: inc(-1) });
            return { status: 'redeemed', redemptionId: redemptionRef.id, cost };
        });
    }

    // 5. Rank questions: graded HERE from the submitted attempt (quiz_attempts) against the quiz's own key (rank-quiz.js, same
    // file as the page's). ★4 +1 · ★5 +2, once per quiz/question (the ledger id), skipped (not trimmed) once it would pass 50 a day.
    if (k === 'quizRank') {
        const quizId = id(d.quizId, 'quizId');
        const att = await db.collection('quiz_attempts').doc(quizId + '_' + uid).get();
        if (!att.exists) fail('no-attempt', 'No attempt');
        const a = att.data() || {};
        if (a.isPoll || a.status !== 'pending' && a.status !== 'approved' && a.status !== 'completed' || !Array.isArray(a.answers))   // practice runs merge status 'practice_done' (isPractice may linger from one)
            return { status: 'none', awarded: [], results: [], total: 0 };
        const qs = await db.collection('quizzes').doc(a.quizRevisionId ? id(a.quizRevisionId, 'quizRevisionId') : quizId).get();
        const quiz = await db.collection('quizzes').doc(quizId).get();
        if (!qs.exists || !quiz.exists || (quiz.data() || {}).isPoll === true) return { status: 'none', awarded: [], results: [], total: 0 };
        const qd = qs.data() || {}, questions = Array.isArray(qd.questions) ? qd.questions : [], title = (quiz.data() || {}).shortTitle || (quiz.data() || {}).title || quizId;
        const dailyRef = db.collection('beri_daily').doc(uid + '_' + today), out = { status: 'none', awarded: [], results: [], total: 0, cap: false };
        for (let step = 0; step < questions.length; step++) {
            const q = questions[step];
            if (!q || q.type !== 'rank' || !RankQuiz.valid(q)) continue;
            const s = RankQuiz.score(q, a.answers[step]), amount = C.RANK_BERI[s.stars] || 0;
            if (!amount || s.phase !== 'reveal') continue;
            const bl = beriLedger('quiz_rank', quizId + '_' + uid + '_' + step, amount, 'Rank: ' + title + ' Q' + (step + 1));
            const r = await db.runTransaction(async (tx) => {
                const done = await tx.get(bl.ref), ds = await tx.get(dailyRef);
                if (done.exists) return 'done';
                const earned = (ds.exists && (ds.data() || {}).rankAmount) || 0;
                if (earned + amount > C.RANK_DAILY_BERI_CAP) return 'cap';
                tx.set(dailyRef, { userId: uid, dateKey: today, rankAmount: inc(amount), updatedAt: ts() }, { merge: true });
                tx.set(userRef, { beri: inc(amount) }, { merge: true });
                tx.set(bl.ref, bl.data);
                return 'ok';
            });
            out.results.push({ step, state: r, amount });
            if (r === 'ok') { out.awarded.push({ step, amount }); out.total += amount; out.status = 'awarded'; }
            else if (r === 'cap') out.cap = true;
            else if (out.status === 'none') out.status = 'already';
        }
        return out;
    }

    // 6 / 11 / 14. once per item: the item must be the caller's, made in the last 24 h; the ledger id carries the item id
    if (k === 'productSubmit' || k === 'reflectiveLog' || k === 'caseSubmit') {
        const spec = { productSubmit: ['product_listings', 'productId', 'product_submit_bonus', C.PRODUCT_SUBMIT_AUTO_BONUS, (x) => 'Product listing: ' + (x.name || '')],
            reflectiveLog: ['reflective_logs', 'logId', 'reflective_log', C.REFLECTIVE_LOG_AMOUNT, () => 'Daily Reflective Log'],
            caseSubmit: ['cases', 'caseDocId', 'case_submit_bonus', C.CASE_SUBMIT_AUTO_BONUS, (x) => 'Alabasta submit: ' + (x.caseId || '')] }[k];
        const itemId = id(d[spec[1]], spec[1]), itemRef = db.collection(spec[0]).doc(itemId), logRef = db.collection('checkin_logs').doc(spec[2] + '_' + itemId);
        return db.runTransaction(async (tx) => {
            const is = await tx.get(itemRef), ls = await tx.get(logRef);
            const x = is.exists ? (is.data() || {}) : null;
            if (!x || !mine(x)) throw new HttpsError('permission-denied', 'Not your item');
            if (ls.exists) return { status: 'already' };
            if (!fresh(x)) return { status: 'too-old' };
            const amount = spec[3];
            tx.set(userRef, { score: inc(amount) }, { merge: true });
            tx.set(logRef, { userId: uid, type: spec[2], amount, note: spec[4](x), refId: itemId, timestamp: ts() });
            return { status: 'awarded', amount };
        });
    }

    // 7. Morning quiz: the first standard quiz SUBMITTED 08:00–12:00 Bangkok (server clock + the attempt's own server time), one person a day
    if (k === 'morningQuiz') {
        const quizId = id(d.quizId, 'quizId'), b = bkk(now), mins = b.hour * 60 + b.minute;
        if (mins < 8 * 60 || mins >= 12 * 60) return { status: 'outside_window' };
        const qs = await db.collection('quizzes').doc(quizId).get(), q = qs.exists ? (qs.data() || {}) : null;
        if (!q || q.isPoll === true || (q.quizType && q.quizType !== 'standard')) return { status: 'skipped' };
        const attemptRef = db.collection('quiz_attempts').doc(quizId + '_' + uid);
        const bonusRef = db.collection('daily_bonus_quiz').doc(today), logRef = db.collection('checkin_logs').doc('morning_quiz_bonus_' + today);
        return db.runTransaction(async (tx) => {
            const bs = await tx.get(bonusRef), as = await tx.get(attemptRef);
            if (bs.exists) { const data = bs.data() || {}; return { status: data.claimedBy === uid ? 'already_mine' : 'already_claimed', data }; }
            const at = as.exists ? (as.data() || {}) : null, t = at ? ms(at.timestamp) : NaN;
            if (!at || at.isPoll || !['pending', 'approved', 'completed'].includes(at.status)) return { status: 'skipped' };
            const tb = bkk(t), tm = tb.hour * 60 + tb.minute;
            if (!Number.isFinite(t) || tb.dateKey !== today || tm < 8 * 60 || tm >= 12 * 60) return { status: 'outside_window' };
            const quizTitle = q.shortTitle || q.title || 'Quiz';
            const data = { claimed: true, claimedBy: uid, claimedName: name, authUid, pictureUrl: /^https:\/\//.test(user.pictureUrl || '') ? String(user.pictureUrl) : '',
                quizId, quizTitle, attemptId: attemptRef.id, amount: C.MORNING_QUIZ_BONUS_AMOUNT, dateKey: today, window: '08:00-12:00 Asia/Bangkok', clientClaimedAt: now };
            tx.set(bonusRef, Object.assign({}, data, { claimedAt: ts() }));
            tx.set(userRef, { score: inc(C.MORNING_QUIZ_BONUS_AMOUNT) }, { merge: true });
            tx.set(logRef, { userId: uid, displayName: name, type: 'morning_quiz_first_bonus', amount: C.MORNING_QUIZ_BONUS_AMOUNT, quizId, quizTitle, dateKey: today,
                note: 'First quiz submission between 08:00-12:00', timestamp: ts() });
            return { status: 'claimed', amount: C.MORNING_QUIZ_BONUS_AMOUNT, data };
        });
    }

    // 8. Engagement streak: the same submission days the page counts (collectActivityDates), read here; +0.05 on every 7th day, once a day
    if (k === 'streakBonus') {
        const set = await activityDates(db, uid, authUid);
        if (!set.has(today)) return { status: 'no_activity_today', streak: 0 };
        let cursor = today, streak = 0;
        while (set.has(cursor)) { streak++; cursor = shiftKey(cursor, -1); }
        if (streak % C.CHECKIN_STREAK_BONUS_EVERY !== 0) return { status: 'none', streak };
        const logRef = db.collection('checkin_logs').doc('streak_bonus_' + uid + '_' + today);
        return db.runTransaction(async (tx) => {
            const u = (await tx.get(userRef)).data() || {}, ls = await tx.get(logRef);
            if (u.activityBonusLastDate === today || ls.exists) return { status: 'already', streak };
            tx.set(userRef, { score: inc(C.CHECKIN_STREAK_BONUS_AMOUNT), activityBonusLastDate: today }, { merge: true });
            tx.set(logRef, { userId: uid, displayName: name, type: 'streak_bonus', amount: C.CHECKIN_STREAK_BONUS_AMOUNT, streak, dateKey: today, timestamp: ts() });
            return { status: 'awarded', amount: C.CHECKIN_STREAK_BONUS_AMOUNT, streak };
        });
    }

    // 9. FIN: 1 Beri per new expense id, 5 a Bangkok day. The rows are free text kept on the device — the cap is the defence.
    if (k === 'finExpense') {
        const expenseId = String(d.expenseId || '');
        if (!/^[a-z0-9]{4,32}$/i.test(expenseId)) bad('expenseId');
        const cat = String(d.catName || '').replace(/[\u0000-\u001f]/g, '').slice(0, 40);
        const bl = beriLedger('fin_expense', expenseId + '_' + uid, 1, 'FIN: ' + cat), dailyRef = db.collection('beri_daily').doc(uid + '_' + today);
        return db.runTransaction(async (tx) => {
            const done = await tx.get(bl.ref), ds = await tx.get(dailyRef);
            if (done.exists) return { credited: false, atCap: false, status: 'already' };
            const earned = (ds.exists && (ds.data() || {}).finAmount) || 0;
            if (earned >= C.FIN_DAILY_BERI_CAP) return { credited: false, atCap: true, status: 'cap', cap: C.FIN_DAILY_BERI_CAP };
            tx.set(dailyRef, { userId: uid, dateKey: today, finAmount: inc(1), updatedAt: ts() }, { merge: true });
            tx.set(userRef, { beri: inc(1) }, { merge: true });
            tx.set(bl.ref, bl.data);
            return { credited: true, atCap: earned + 1 >= C.FIN_DAILY_BERI_CAP, status: 'awarded', amount: 1, cap: C.FIN_DAILY_BERI_CAP };
        });
    }

    // 10. Daily check-in: +0.01 once a Bangkok day (server clock), the check-in streak fields
    if (k === 'checkin') {
        const source = d.source === 'activity' ? 'activity' : d.source === 'open' ? 'open' : 'manual';
        const yesterday = shiftKey(today, -1), logRef = db.collection('checkin_logs').doc('daily_checkin_' + uid + '_' + today);
        return db.runTransaction(async (tx) => {
            const ls = await tx.get(logRef), u = (await tx.get(userRef)).data() || {};
            if (ls.exists) return { status: 'already', dateKey: today };
            const streak = u.checkinLastDate === yesterday ? (u.checkinCurrentStreak || 0) + 1 : 1, best = Math.max(u.checkinBestStreak || 0, streak);
            const amount = C.CHECKIN_DAILY_AMOUNT;
            tx.set(logRef, { userId: uid, displayName: name, type: 'daily_checkin', dateKey: today, streak, source, amount, timestamp: ts() });
            tx.set(userRef, { score: inc(amount), checkinCurrentStreak: streak, checkinBestStreak: best, checkinLastDate: today, checkinTotalCount: inc(1) }, { merge: true });
            return { status: 'checked', amount, streak, best, dateKey: today };
        });
    }

    // 12. Reflective bonus: the adminBonus an admin put on MY logs, read from reflective_logs (never the page's cache); once per log
    if (k === 'claimReflective') {
        const ids = [...new Set((Array.isArray(d.logIds) ? d.logIds : [d.logIds]).map((x) => String(x == null ? '' : x)))];
        if (!ids.length || ids.length > 100 || !ids.every((x) => ID.test(x))) bad('logIds');
        const refs = ids.map((x) => db.collection('reflective_logs').doc(x));
        return db.runTransaction(async (tx) => {
            const snaps = [];
            for (const r of refs) snaps.push(await tx.get(r));
            const todo = snaps.filter((s) => s.exists).map((s) => ({ id: s.id, ref: s.ref, x: s.data() || {} }))
                .filter((l) => l.x.userId === uid && l.x.pointsClaimed !== true && Number(l.x.adminBonus) > 0);
            if (!todo.length) return { status: 'already', bonus: 0, claimed: [] };
            const bonus = round2(todo.reduce((s, l) => s + Number(l.x.adminBonus || 0), 0));
            todo.forEach((l) => {
                tx.update(l.ref, { pointsClaimed: true, claimedAt: ts(), adminAcknowledged: false });
                tx.set(db.collection('checkin_logs').doc('reflective_bonus_' + l.id), { userId: uid, type: 'reflective_bonus', amount: Number(l.x.adminBonus),
                    note: 'Daily log bonus โบนัสบันทึกรายวัน: ' + String(l.x.adminComment || '').substring(0, 50), refId: l.id, timestamp: ts() });
            });
            tx.set(userRef, { score: inc(bonus) }, { merge: true });
            return { status: 'awarded', bonus, claimed: todo.map((l) => l.id) };
        });
    }

    // 13. A quest past its deadline: received → unsuccessful (+15 min cooldown) and −0.1, once per start (the status moves only once)
    if (k === 'questFail') {
        const questId = id(d.questId, 'questId'), ref = db.collection('quest_submissions').doc(questId + '_' + uid);
        return db.runTransaction(async (tx) => {
            const s = await tx.get(ref), x = s.exists ? (s.data() || {}) : null;
            if (!x) return { status: 'none' };
            if (x.status !== 'received') return { status: 'already' };
            const dl = ms(x.deadline);
            if (!Number.isFinite(dl) || now <= dl) return { status: 'early' };
            const until = deps.Timestamp ? deps.Timestamp.fromMillis(now + C.QUEST_COOLDOWN_MS) : now + C.QUEST_COOLDOWN_MS;
            tx.update(ref, { status: 'unsuccessful', cooldownUntil: until });
            tx.set(userRef, { score: inc(-C.QUEST_FAIL_PENALTY) }, { merge: true });
            return { status: 'failed', amount: -C.QUEST_FAIL_PENALTY };
        });
    }

    // 15. +1 Beri for opening an article's linked quiz, once per article
    if (k === 'articleQuiz') {
        const articleId = id(d.articleId, 'articleId'), artRef = db.collection('articles').doc(articleId);
        return db.runTransaction(async (tx) => {
            const as = await tx.get(artRef);
            if (!as.exists) return { status: 'none' };
            const bl = beriLedger('article_quiz', articleId + '_' + uid, C.ARTICLE_QUIZ_BERI, '📰 ' + (articleTitle(as.data() || {}) || articleId));
            if ((await tx.get(bl.ref)).exists) return { status: 'already' };
            tx.set(userRef, { beri: inc(C.ARTICLE_QUIZ_BERI) }, { merge: true });
            tx.set(bl.ref, bl.data);
            return { status: 'awarded', amount: C.ARTICLE_QUIZ_BERI };
        });
    }

    // 16. an article shared (LINE / Facebook): users.articleSeen[id].shared records where; +0.1 on the first share of that article
    if (k === 'articleShare') {
        const articleId = id(d.articleId, 'articleId'), where = d.where;
        if (where !== 'line' && where !== 'fb') bad('where');
        const artRef = db.collection('articles').doc(articleId);
        return db.runTransaction(async (tx) => {
            const as = await tx.get(artRef), u = (await tx.get(userRef)).data() || {};
            if (!as.exists) return { status: 'none', awarded: false };
            const had = sharedOf((u.articleSeen || {})[articleId]);
            const f = { articleSeen: { [articleId]: { shared: had.indexOf(where) >= 0 ? had : had.concat(where), sharedAt: ts() } } };
            if (!had.length) f.score = inc(C.ARTICLE_SHARE_SCORE);
            tx.set(userRef, f, { merge: true });
            return had.length ? { status: 'already', awarded: false } : { status: 'awarded', awarded: true, amount: C.ARTICLE_SHARE_SCORE };
        });
    }
    // 17. 🧠 Daily Quiz (V101.487, docs/features/daily-quiz.md): +1 Beri once a Bangkok day (server clock) when TODAY's entry on the
    //     caller's own users doc is done with every question answered (daily-quiz.js writes users.dailyQuiz.<day> = { q, a, ok, done })
    if (k === 'dailyQuiz') {
        const day = bkk(now).dateKey;
        return db.runTransaction(async (tx) => {
            const u = (await tx.get(userRef)).data() || {}, e = (u.dailyQuiz || {})[day];
            const full = !!e && e.done === true && Array.isArray(e.q) && Array.isArray(e.a) && e.q.length >= C.DAILY_QUIZ_N && e.a.length >= e.q.length && e.a.every((v) => v !== null && v !== undefined);
            if (!full) return { status: 'none' };
            const bl = beriLedger('daily_quiz', day + '_' + uid, C.DAILY_QUIZ_BERI, '🧠 Daily Quiz ' + day);
            if ((await tx.get(bl.ref)).exists) return { status: 'already' };
            tx.set(userRef, { beri: inc(C.DAILY_QUIZ_BERI) }, { merge: true });
            tx.set(bl.ref, bl.data);
            return { status: 'awarded', amount: C.DAILY_QUIZ_BERI };
        });
    }
    bad('kind');
}

/** the Bangkok days with a submission (index.html collectActivityDates): Journal (reflective log / learning note), Case, Quiz,
 *  Explore review / suggestion, a product listing, and the check-in days an activity auto-credited (checkin_logs source 'activity') */
async function activityDates(db, uid, authUid) {
    const set = new Set(), add = (v) => { const t = ms(v); if (Number.isFinite(t)) set.add(bkk(t).dateKey); };
    const q = (col, f, v) => db.collection(col).where(f, '==', v).get().then((s) => s.docs.map((x) => x.data() || {}), () => []);
    const [logs, notes, cases, casesA, quizzes, reviews, sugg, products, checkins] = await Promise.all([
        q('reflective_logs', 'userId', uid), q('learning_path_entries', 'userId', uid), q('cases', 'userId', uid), q('cases', 'authUid', authUid),
        q('quiz_attempts', 'userId', uid), q('review_link_reviews', 'userId', uid), q('review_link_suggestions', 'userId', uid),
        q('product_listings', 'userId', uid), q('checkin_logs', 'userId', uid)]);
    logs.forEach((x) => add(x.timestamp));
    notes.filter((x) => !x.deleted).forEach((x) => add(x.createdAt));
    cases.concat(casesA).forEach((x) => add(x.timestamp));
    quizzes.forEach((x) => { if (['pending', 'approved', 'completed'].includes(x.status)) add(x.timestamp); });
    reviews.forEach((x) => add(x.createdAt));
    sugg.forEach((x) => add(x.createdAt));
    products.forEach((x) => add(x.timestamp));
    checkins.forEach((x) => { if (x.type === 'daily_checkin' && x.source === 'activity' && x.dateKey) set.add(x.dateKey); });
    return set;
}

module.exports = { handle, C, INFO_POINT_FIELDS, KINDS, bkk, infoPointsDelta, activityDates };
