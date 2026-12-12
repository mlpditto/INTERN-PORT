// 🔐 Stage A switch (owner 2026-12-12): which userId the caller of a callable really is.
// user_auth_links/{authUid}.effectiveUserId counts only when the link is trusted:
//   - a Google sign-in (its link needs a one-time Connect Google code in the rules), or
//   - a link the server proved with the LINE ID token (linkLine → verified:true, verifiedUserId == effectiveUserId).
// Anything else (a link the page wrote before the switch and linkLine could not prove) is treated as no link,
// so the callable answers "Open the app from LINE first" as for a missing link. Same test as linkTrusted() in firestore.rules.
'use strict';

function trustedUserId(link, request) {
    const L = link || {};
    const uid = typeof L.effectiveUserId === 'string' ? L.effectiveUserId : '';
    if (!uid) return '';
    const fb = request && request.auth && request.auth.token && request.auth.token.firebase;
    if (fb && fb.sign_in_provider === 'google.com') return uid;
    return L.verified === true && L.verifiedUserId === uid ? uid : '';
}

// the trusted link data, or {} — for callables that also read displayName / pictureUrl / rawLiffUserId from it
function trustedLink(link, request) {
    return trustedUserId(link, request) ? (link || {}) : {};
}

module.exports = { trustedUserId, trustedLink };
