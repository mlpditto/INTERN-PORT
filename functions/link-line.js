// 🔐 Stage A (owner 2026-12-12): the server proves which LINE account is behind an anonymous Firebase sign-in.
// Until now the intern page wrote user_auth_links/{authUid}.effectiveUserId itself, so any signed-in client could point its
// link at any userId and read / write that user's doc. linkLine checks the LIFF ID token with LINE (the same check as the
// certificate download) and records the result:
//   auth_link_verifications/{authUid}  server-only (no client rule) — the trusted record the stage-A counts come from
//   user_auth_links/{authUid}          verified / verifiedUserId / verifiedLineUid / verifiedAt, and when proven also effectiveUserId /
//                                      rawLiffUserId (the same values the page writes), so the link works once only the server may write it
//   custom claim lineUid               on the Firebase user, kept next to any claim it already has (admin)
// A link is proven when the asked userId IS the LINE account, or the users doc lists the LINE account in linkedLineUserIds
// (the admin's merge list). Anything else (the page's pre_users / display-name fallbacks) is recorded as unproven.
// Dual-write period: the page still writes its link as before, so nothing changes for anyone until the rules switch.
// See docs/features/line-link-verify.md.
'use strict';

const ID = /^[A-Za-z0-9_-]{1,128}$/;

function proves(userId, lineSub, userDoc) {
    if (!userId || !lineSub) return '';
    if (userId === lineSub) return 'self';
    if (userDoc && Array.isArray(userDoc.linkedLineUserIds) && userDoc.linkedLineUserIds.includes(lineSub)) return 'linkedLineUserIds';
    return '';
}

async function handle(request, { db, auth, verify, HttpsError, FieldValue }) {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const authUid = request.auth.uid, d = request.data || {};
    const want = String(d.effectiveUserId == null ? '' : d.effectiveUserId);
    if (!ID.test(want)) throw new HttpsError('invalid-argument', 'effectiveUserId');
    if (typeof d.idToken !== 'string' || !d.idToken) throw new HttpsError('invalid-argument', 'idToken');
    const sub = await verify(d.idToken);
    if (!sub) throw new HttpsError('unauthenticated', 'LINE login expired');

    let reason = proves(want, sub, null);
    if (!reason) {
        const us = await db.collection('users').doc(want).get();
        reason = proves(want, sub, us.exists ? us.data() : null);
    }
    const verified = !!reason, at = FieldValue.serverTimestamp();
    // 🔐 stage A switch: the page no longer writes its LINE link, so the server keeps the profile bits it used to write
    // (room guests and tester claims read displayName / pictureUrl from the link)
    const prof = { providerId: 'anonymous', lastSeenAt: at };
    if (typeof d.displayName === 'string') prof.displayName = d.displayName.slice(0, 60);
    if (typeof d.pictureUrl === 'string') prof.pictureUrl = /^https:\/\//.test(d.pictureUrl) ? d.pictureUrl.slice(0, 500) : '';
    const provider = (request.auth.token && request.auth.token.firebase && request.auth.token.firebase.sign_in_provider) || '';
    await db.collection('auth_link_verifications').doc(authUid).set({
        authUid, lineUid: sub, askedUserId: want, userId: verified ? want : null, verified, reason: reason || 'unproven', provider, at,
    });
    await db.collection('user_auth_links').doc(authUid).set(verified
        ? Object.assign({ authUid, effectiveUserId: want, rawLiffUserId: sub, verified: true, verifiedUserId: want, verifiedLineUid: sub, verifiedAt: at }, prof)
        : Object.assign({ authUid, verified: false, verifiedUserId: null, verifiedLineUid: sub, verifiedAt: at }, prof), { merge: true });
    if (verified && auth) {
        const u = await auth.getUser(authUid);
        const claims = u.customClaims || {};
        if (claims.lineUid !== sub) await auth.setCustomUserClaims(authUid, Object.assign({}, claims, { lineUid: sub }));
    }
    return { verified, reason: reason || 'unproven' };
}

module.exports = { handle, proves };
