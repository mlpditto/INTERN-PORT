// 🔒 2026-12-16: callAIProxy let ANY sign-in (anonymous sign-in is open to the internet) run Typhoon as often as it liked.
// A non-admin caller must now be a registered intern — a trusted link (same test as the other callables) to a users doc —
// and gets DAILY calls per Bangkok day, counted in ai_intern_usage/{userId}_{day} (no client rule: server only).
// DAILY is sized for the heaviest real day: translating a 30-question quiz is ~7 calls a question (stem, options, content),
// so ~210 a quiz; 600 leaves room for two quizzes plus drug / disease pages. Same shape as nika-ask.js (nika_usage).
'use strict';
const { trustedUserId } = require('./trusted-link');
const DAILY = 600;

// → { ok: true, left } | { ok: false, status, error }
async function take(db, decoded, dayKey) {
    const link = await db.collection('user_auth_links').doc(decoded.uid).get();
    const userId = trustedUserId(link.exists ? link.data() : null, { auth: { token: decoded } });
    if (!userId || !(await db.collection('users').doc(userId).get()).exists) {
        return { ok: false, status: 403, error: 'Open the app from LINE first.' };
    }
    const ref = db.collection('ai_intern_usage').doc(`${userId}_${dayKey}`);
    let left;
    try {
        left = await db.runTransaction(async (tx) => {
            const u = await tx.get(ref), n = (u.exists && Number(u.data().count)) || 0;
            if (n >= DAILY) return -1;
            tx.set(ref, { count: n + 1, day: dayKey, userId }, { merge: true });
            return DAILY - n - 1;
        });
    } catch (e) {
        console.warn('[aiInternCap] count not written, allowing the call:', e && e.message);
        return { ok: true, left: null };   // a Firestore hiccup must not stop a registered intern's translation
    }
    if (left < 0) return { ok: false, status: 429, error: `Daily AI limit reached (${DAILY} a day). Try again tomorrow.` };
    return { ok: true, left };
}

module.exports = { DAILY, take };
