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
const SERVICE_ACCOUNT = /^[a-z0-9-]+@[a-z0-9-]+(\.iam)?\.gserviceaccount\.com$/i;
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
    // 2026-12-16: the scheduled jobs (applyCheckinDecay 00:05 → decayLastDate, syncInternHours 00:15 → internHours) reach the trigger
    // with the runtime service account's e-mail as authId (…-compute@developer.gserviceaccount.com) and an authType other than
    // service_account, so they were flagged unknown-editor every night. A Google service account can only write here with IAM rights
    // on this project, so it is the server.
    if (SERVICE_ACCOUNT.test(String(authId || ''))) { r.editorType = 'server'; r.editorName = 'server'; return r; }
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

// 🔔 Telegram digest (owner 2026-12-12, pick "ส่งเข้า Telegram"): every 10 minutes, the suspicious logs since the last run,
// one message per edited user (so a burst of edits on one person is one message). Minimal content only: Bangkok time range,
// the in-game nickname (never the userId — for LINE users it is the LINE ID), each field with before → after (2026-12-16, see
// changeLines), the reasons, the count. Never a personal value, phone, e-mail or LINE ID. The admin link is appended by telegram.js.
// No LINE, no mail.
const WINDOW_MS = 10 * 60 * 1000, MAX_LOGS = 200;
const hhmm = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(11, 16);
const nickOf = (u) => String((u && (u.nickName || u.firstName)) || "").replace(/[\r\n]+/g, " ").trim().slice(0, 30);

// ✏️ before → after (owner 2026-12-16: "แสดงค่า ก่อนแก้ → หลังแก้ ... ห้ามใส่ข้อมูลส่วนตัวเกินที่มีอยู่เดิม"): one line per field.
// A personal field (contact, real name, ID, address, birthday, LINE / photo) never shows its value — only "(hidden)" — and any value
// that looks like a phone, an e-mail or a LINE user id is hidden too, whatever its field. Objects show only their changed top-level
// scalars (internHours: total 32 → 40, days 4 → 5); stored values are already cut at 300 chars, so a cut JSON text is read for its
// top-level scalars only. Values are cut at VAL_MAX, at most FIELD_LINES lines per message.
const PERSONAL = /phone|tel$|mobile|e-?mail|mail$|fullname|firstname|lastname|realname|displayname|address|idcard|citizen|national|license|birth|dob|^line|lineid|lineuid|picture|photo|avatar|^uid$|userid|timename|studentid|emergency|parent|guardian|bank|account|passport|\bid$/i;
const LOOKS_PERSONAL = /\b0\d{8,9}\b|\+66\d{8,9}|[^\s@"]+@[^\s@"]+\.[a-z]{2,}|\bU[0-9a-f]{32}\b/i;
const VAL_MAX = 40, FIELD_LINES = 8;
const HIDDEN = "(hidden)";

function cut(s) { s = String(s).replace(/[\r\n]+/g, " "); return s.length > VAL_MAX ? s.slice(0, VAL_MAX) + "…" : s; }
function fmt(v) { if (v === null || v === undefined) return "∅"; return LOOKS_PERSONAL.test(String(v)) ? HIDDEN : cut(v); }

// top-level scalars of a JSON object text (whole or cut): { key: "text" } — nested objects / arrays count as "{…}" / "[…]"
function topScalars(text) {
    const s = String(text || "");
    try { const o = JSON.parse(s); if (o && typeof o === "object" && !Array.isArray(o)) return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && typeof v === "object" ? (Array.isArray(v) ? "[" + v.length + "]" : "{…}") : String(v)])); return null; }
    catch (_) { /* cut text: scan depth 1 */ }
    if (s[0] !== "{") return null;
    let depth = 0, inStr = false, esc = false, flat = "";
    for (const ch of s) {
        if (inStr) { if (depth === 1) flat += ch; if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') { inStr = true; if (depth === 1) flat += ch; continue; }
        if (ch === "{" || ch === "[") { depth++; if (depth === 2) flat += ch === "{" ? '"{…}"' : '"[…]"'; continue; }
        if (ch === "}" || ch === "]") { depth--; continue; }
        if (depth === 1) flat += ch;
    }
    const out = {};
    flat.replace(/"((?:[^"\\]|\\.)*)":\s*("(?:[^"\\]|\\.)*"|-?[\d.eE+-]+|true|false|null)/g, (_, k, v) => { out[k] = v[0] === '"' ? v.slice(1, -1) : v; return ""; });
    return Object.keys(out).length ? out : null;
}

// one "✏️ field: before → after" line per field; first before and last after when a field changed more than once in the window
function changeLines(ls) {
    const by = new Map();
    for (const l of ls.slice().sort((a, b) => a.atMs - b.atMs)) for (const c of (l.changes || [])) {
        const f = String(c.field);
        if (!by.has(f)) by.set(f, { before: c.before, after: c.after }); else by.get(f).after = c.after;
    }
    const lines = [];
    for (const [f, c] of by) {
        if (lines.length >= FIELD_LINES) { lines.push("✏️ … +" + (by.size - FIELD_LINES) + " fields"); break; }
        if (PERSONAL.test(f)) { lines.push("✏️ " + f + ": " + HIDDEN); continue; }
        const b = topScalars(c.before), a = topScalars(c.after);
        if (b || a) {
            const keys = [...new Set(Object.keys(b || {}).concat(Object.keys(a || {})))].filter((k) => (b || {})[k] !== (a || {})[k] && !/at$|At$|Ms$/.test(k));
            const parts = keys.slice(0, 4).map((k) => PERSONAL.test(k) ? k + " " + HIDDEN : k + " " + fmt((b || {})[k]) + " → " + fmt((a || {})[k]));
            lines.push("✏️ " + f + ": " + (parts.length ? parts.join(", ") + (keys.length > 4 ? ", …" : "") : "(changed)"));
            continue;
        }
        lines.push("✏️ " + f + ": " + fmt(c.before) + " → " + fmt(c.after));
    }
    return lines;
}

// logs: [{ userId, atMs, changes:[{field, before, after}], reasons:[] }] ; nicks: { userId: nickname } → [{ userId, text }]
function buildDigest(logs, nicks) {
    const by = new Map();
    for (const l of logs) { if (!by.has(l.userId)) by.set(l.userId, []); by.get(l.userId).push(l); }
    const out = [];
    for (const [userId, ls] of by) {
        const ms = ls.map((l) => l.atMs).sort((a, b) => a - b);
        const reasons = [...new Set(ls.flatMap((l) => l.reasons || []))];
        const who = (nicks && nicks[userId]) || "(no nickname)";
        const when = hhmm(ms[0]) + (ms.length > 1 && hhmm(ms[ms.length - 1]) !== hhmm(ms[0]) ? "–" + hhmm(ms[ms.length - 1]) : "");
        out.push({ userId, text: "⚠️ Suspicious profile edit · " + when + " (BKK)\n" + "👤 " + who + (ls.length > 1 ? " · " + ls.length + " edits" : "") + "\n" + changeLines(ls).join("\n") + "\n" + "❓ " + reasons.join(", ") });
    }
    return out;
}

// deps: { nowMs, getState(), setState({ lastAtMs }), listSuspicious(sinceMs) → [{ userId, atMs, changes, reasons }], getUser(userId), send(text) }
async function digest(deps) {
    const st = (await deps.getState()) || {};
    const since = typeof st.lastAtMs === "number" ? st.lastAtMs : deps.nowMs - WINDOW_MS;
    const logs = (await deps.listSuspicious(since)).filter((l) => l.atMs > since).slice(0, MAX_LOGS);
    if (!logs.length) return { sent: 0 };
    const nicks = {};
    for (const id of new Set(logs.map((l) => l.userId))) nicks[id] = nickOf(await deps.getUser(id));
    const msgs = buildDigest(logs, nicks);
    let sent = 0;
    for (const m of msgs) { const r = await deps.send(m.text); if (r && r.ok) sent++; }
    await deps.setState({ lastAtMs: Math.max(...logs.map((l) => l.atMs)) });
    return { sent, of: msgs.length };
}

module.exports = { handle, diffProfile, classify, SKIP, buildDigest, digest, WINDOW_MS, changeLines, topScalars };
