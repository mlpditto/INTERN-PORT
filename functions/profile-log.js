// 📝 Profile change log (owner 2026-12-12: "User แก้ Profile ควรมี log ให้ ADMIN ทราบ").
// A Firestore trigger on users/{userId} (with auth context) writes one profile_change_logs doc per update that changes a
// profile field: what changed (before → after), who changed it, and `suspicious` when the editor is not a proven owner.
// Admins read the log in admin.html (HP-CC-INT-ADMIN); clients can neither read nor write it (firestore.rules).
// Works before and after stage A: before, a LINE (anonymous) editor has no proven link, so it is flagged; after, a proven
// link (auth_link_verifications, functions/link-line.js) clears the flag. See docs/features/profile-change-log.md.
'use strict';

// Not profile data: points / counters the server owns, UI acknowledgements, and per-device state.
const SKIP = new Set([
    'score', 'beri', 'infoPts', 'gm', 'beriShopUnlocked', 'activityBonusLastDate',
    'checkinCurrentStreak', 'checkinBestStreak', 'checkinLastDate', 'checkinTotalCount',
    'lvSeen', 'eventStampsSeen', 'theme', 'preferredLanguage', 'socialDrafts',
    'lastSeenAt', 'lastLoginAt', 'lastActiveAt', 'updatedAt',
]);
const SECRET = /token|secret|password|passcode|apikey|api_key|privatekey/i;
const MAX = 300, MAX_CHANGES = 40;

const isTs = (v) => !!v && typeof v === 'object' && typeof v.toMillis === 'function';
function show(v) {
    if (v === undefined) return null;
    if (isTs(v)) return new Date(v.toMillis()).toISOString();
    let s;
    if (typeof v === 'string') s = v;
    else { try { s = JSON.stringify(v, (k, x) => (k && SECRET.test(k) ? '[hidden]' : isTs(x) ? new Date(x.toMillis()).toISOString() : x)); } catch (_) { s = String(v); } }
    return s.length > MAX ? s.slice(0, MAX) + '…' : s;
}
const same = (a, b) => show(a) === show(b) && (a === undefined) === (b === undefined);

// [{ field, before, after }] for the profile fields that changed (top-level fields; nested values as JSON text)
function diffProfile(before, after) {
    const b = before || {}, a = after || {}, out = [];
    const keys = Array.from(new Set(Object.keys(b).concat(Object.keys(a)))).sort();
    for (const k of keys) {
        if (SKIP.has(k) || SECRET.test(k)) continue;
        if ((isTs(b[k]) || b[k] === undefined) && (isTs(a[k]) || a[k] === undefined) && (isTs(b[k]) || isTs(a[k]))) continue;   // a timestamp moving is not an edit
        if (same(b[k], a[k])) continue;
        out.push({ field: k, before: show(b[k]), after: show(a[k]) });
        if (out.length >= MAX_CHANGES) break;
    }
    return out;
}

// Who edited, and is it suspicious? deps: getUser(uid) → { providerData, customClaims, email } | null,
// getVerification(uid) → auth_link_verifications doc | null, getLink(uid) → user_auth_links doc | null.
async function classify(authType, authId, userId, deps) {
    const r = { editorUid: authId || null, editorType: 'unknown', editorName: '', editorLinkUserId: null, editorVerified: false, suspicious: false, reasons: [] };
    const user = authId ? await deps.getUser(authId) : null;
    if (!user) {
        if (authType === 'service_account' || authType === 'system') { r.editorType = 'server'; r.editorName = 'server'; return r; }
        r.editorType = 'unknown'; r.suspicious = true; r.reasons.push(authType === 'unauthenticated' ? 'unauthenticated' : 'unknown-editor');
        return r;
    }
    const claims = user.customClaims || {};
    if (claims.admin === true || user.email === deps.ownerEmail) { r.editorType = 'admin'; r.editorName = 'ADMIN'; r.editorVerified = true; return r; }
    const provider = ((user.providerData || [])[0] || {}).providerId || '';
    const link = await deps.getLink(authId);
    r.editorLinkUserId = (link && link.effectiveUserId) || null;
    r.editorName = (link && link.displayName) || user.displayName || '';
    if (provider === 'google.com') {
        r.editorType = 'google';
        r.editorVerified = !!link && link.effectiveUserId === userId;   // a Google link is made with a Connect Google code (rules)
        if (!r.editorVerified) { r.suspicious = true; r.reasons.push(link ? 'link-to-other-user' : 'google-no-link'); }
        return r;
    }
    if (authId === userId) { r.editorType = provider ? provider : 'anonymous'; r.editorVerified = true; return r; }
    const v = await deps.getVerification(authId);
    if (v && v.verified === true && v.userId === userId) { r.editorType = 'line'; r.editorVerified = true; return r; }
    r.editorType = 'anonymous'; r.suspicious = true;
    if (!link) r.reasons.push('anonymous-no-link');
    else if (link.effectiveUserId !== userId) r.reasons.push('link-to-other-user');
    else if (v && v.verified === false) r.reasons.push('unproven-link');
    else r.reasons.push('unverified-link');
    return r;
}

function targetName(after, before) {
    const d = after || before || {};
    return String(d.displayName || d.nickName || d.firstName || '').slice(0, 100);
}

// The trigger body: event = { authType, authId, params: { userId }, data: { before, after } } (snapshots have .data()).
async function handle(event, deps) {
    const change = event.data;
    if (!change || !change.before || !change.after) return null;
    const before = change.before.exists === false ? null : change.before.data();
    const after = change.after.exists === false ? null : change.after.data();
    if (!before || !after) return null;
    const changes = diffProfile(before, after);
    if (!changes.length) return null;
    const userId = event.params.userId;
    const who = await classify(event.authType, event.authId, userId, deps);
    const doc = Object.assign({ userId, changes, targetName: targetName(after, before), at: deps.now() }, who);
    await deps.write(doc);
    return doc;
}

module.exports = { handle, diffProfile, classify, SKIP };
