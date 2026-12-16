// 🔒 2026-12-16: the notify callables a signed-in intern page calls (notifyQuizSubmitted, notifyAdminOnNewCase,
// notifyAdminOnNewProduct) take a doc id from the caller, and every LINE push spends the OA's monthly quota. Two checks:
//   - callerIs: the caller is the user the doc belongs to (own uid, or a trusted link — same test as the other callables)
//   - firstTime: one notification per key, kept in notify_once/{key}. No client rule on that collection, so only the server
//     reads or writes it; create() fails when the doc is there, so two calls at once cannot both win.
'use strict';
const { trustedUserId } = require('./trusted-link');

async function callerIs(db, request, userId) {
    if (!userId || !request || !request.auth) return false;
    if (request.auth.uid === userId) return true;
    const link = await db.collection('user_auth_links').doc(request.auth.uid).get();
    return trustedUserId(link.exists ? link.data() : null, request) === userId;
}

async function firstTime(db, key) {
    try {
        await db.collection('notify_once').doc(String(key).replace(/\//g, '_').slice(0, 400)).create({ at: new Date() });
        return true;
    } catch (e) {
        if (e && (e.code === 6 || e.code === 'already-exists')) return false;
        console.warn('[notifyOnce] mark not written, sending anyway:', e && e.message);
        return true;   // a Firestore hiccup must not swallow a real notification
    }
}

module.exports = { callerIs, firstTime };
