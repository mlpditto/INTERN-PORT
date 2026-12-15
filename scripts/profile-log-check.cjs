// 📝 Profile change log — functions/profile-log.js (the logProfileChange trigger body) with fake snapshots, no network.
// Checks docs/features/profile-change-log.md: only profile fields are logged (no points / UI acks / secrets / timestamps),
// before → after, the editor type, and `suspicious` for an editor that is not a proven owner (the impersonation case),
// before AND after stage A; plus the trigger and the admin-only rule are wired.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const P = require(path.join(root, 'functions', 'profile-log.js'));

const ts = (ms) => ({ toMillis: () => ms });
const snap = (d) => ({ exists: d !== null, data: () => d });
const ev = (before, after, authType, authId, userId) => ({ authType, authId, params: { userId: userId || 'Uvictim' }, data: { before: snap(before), after: snap(after) } });
function deps(o) {
    const out = [];
    const users = Object.assign({
        ADM: { customClaims: { admin: true }, providerData: [] },
        OWNER: { email: 'owner@x', providerData: [{ providerId: 'google.com' }] },
        ANON_V: { providerData: [] }, ANON_ATTACK: { providerData: [] }, ANON_NEW: { providerData: [] }, ANON_UNPROVEN: { providerData: [] },
        G1: { providerData: [{ providerId: 'google.com' }] },
    }, (o && o.users) || {});
    const ver = Object.assign({ ANON_V: { verified: true, userId: 'Uvictim' }, ANON_UNPROVEN: { verified: false, userId: null } }, (o && o.ver) || {});
    const links = Object.assign({
        ANON_V: { effectiveUserId: 'Uvictim', displayName: 'Vic' }, ANON_ATTACK: { effectiveUserId: 'Uvictim', displayName: 'Mallory' },
        ANON_UNPROVEN: { effectiveUserId: 'Uvictim' }, G1: { effectiveUserId: 'Uvictim' },
    }, (o && o.links) || {});
    return { out, getUser: async (u) => users[u] || null, getVerification: async (u) => ver[u] || null, getLink: async (u) => links[u] || null,
        ownerEmail: 'owner@x', now: () => 'NOW', write: async (d) => { out.push(d); } };
}

(async () => {
    // diff: profile fields only
    const B = { displayName: 'Vic', nickName: 'V', group: 'A', score: 10, beri: 5, lvSeen: 3, theme: 'dark', lastSeenAt: ts(1), apiToken: 'x', personality: { likes: 'cats' } };
    const A = { displayName: 'Hacked', nickName: 'V', group: 'B', score: 99, beri: 50, lvSeen: 4, theme: 'light', lastSeenAt: ts(2), apiToken: 'y', personality: { likes: 'dogs' }, phone: '081' };
    const ch = P.diffProfile(B, A);
    assert.deepEqual(ch.map((c) => c.field), ['displayName', 'group', 'personality', 'phone'], 'only profile fields that changed; no points, UI acks, timestamps or secrets');
    assert.deepEqual(ch[0], { field: 'displayName', before: 'Vic', after: 'Hacked' }, 'before → after');
    assert.deepEqual(ch[3], { field: 'phone', before: null, after: '081' }, 'a new field: before = null');
    assert.equal(P.diffProfile({ x: 'a'.repeat(500) }, { x: 'b'.repeat(500) })[0].after.length, 301, 'long values cut at 300 + …');
    assert.deepEqual(P.diffProfile({ score: 1, lastSeenAt: ts(1) }, { score: 2, lastSeenAt: ts(9) }), [], 'a points-only / timestamp-only update is not logged');

    // 🔴 impersonation: an anonymous sign-in whose own (client-written) link points at the victim edits the victim's name
    { const d = deps(); const doc = await P.handle(ev(B, A, 'unknown', 'ANON_ATTACK'), d);
      assert.equal(doc.suspicious, true, 'impersonation is flagged suspicious');
      assert.equal(doc.editorType, 'anonymous'); assert.deepEqual(doc.reasons, ['unverified-link']);
      assert.equal(doc.editorUid, 'ANON_ATTACK'); assert.equal(doc.editorLinkUserId, 'Uvictim'); assert.equal(doc.editorName, 'Mallory');
      assert.equal(doc.userId, 'Uvictim'); assert.equal(doc.targetName, 'Hacked'); assert.equal(doc.at, 'NOW'); assert.equal(d.out.length, 1, 'one log doc'); }
    // after stage A: linkLine said unproven → still suspicious, reason unproven-link
    { const doc = await P.handle(ev(B, A, 'unknown', 'ANON_UNPROVEN'), deps());
      assert.equal(doc.suspicious, true); assert.deepEqual(doc.reasons, ['unproven-link'], 'stage A: unproven link flagged'); }
    // the owner from LINE with a server-proven link (stage A) → not suspicious
    { const doc = await P.handle(ev(B, A, 'unknown', 'ANON_V'), deps());
      assert.equal(doc.suspicious, false, 'proven LINE owner is not suspicious'); assert.equal(doc.editorType, 'line'); assert.equal(doc.editorVerified, true); }
    // anonymous with no link at all, and a link to someone else
    { const doc = await P.handle(ev(B, A, 'unknown', 'ANON_NEW'), deps()); assert.deepEqual([doc.suspicious, doc.reasons[0]], [true, 'anonymous-no-link']); }
    { const doc = await P.handle(ev(B, A, 'unknown', 'ANON_ATTACK', 'Uother'), deps()); assert.deepEqual([doc.suspicious, doc.reasons[0]], [true, 'link-to-other-user']); }
    // Google: linked with a Connect Google code to this user → fine; to someone else → suspicious
    { const doc = await P.handle(ev(B, A, 'unknown', 'G1'), deps()); assert.deepEqual([doc.editorType, doc.suspicious], ['google', false]); }
    { const doc = await P.handle(ev(B, A, 'unknown', 'G1', 'Uother'), deps()); assert.deepEqual([doc.editorType, doc.suspicious, doc.reasons[0]], ['google', true, 'link-to-other-user']); }
    // admin (claim or owner e-mail) and the server
    { const doc = await P.handle(ev(B, A, 'unknown', 'ADM'), deps()); assert.deepEqual([doc.editorType, doc.suspicious, doc.editorName], ['admin', false, 'ADMIN']); }
    { const doc = await P.handle(ev(B, A, 'unknown', 'OWNER'), deps()); assert.deepEqual([doc.editorType, doc.suspicious], ['admin', false]); }
    { const doc = await P.handle(ev(B, A, 'service_account', 'svc@x.iam.gserviceaccount.com'), deps()); assert.deepEqual([doc.editorType, doc.suspicious], ['server', false], 'admin SDK write = server'); }
    { const doc = await P.handle(ev(B, A, 'unauthenticated', undefined), deps()); assert.deepEqual([doc.editorType, doc.suspicious, doc.reasons[0]], ['unknown', true, 'unauthenticated']); }
    // nothing logged: points-only update, create, delete
    { const d = deps(); await P.handle(ev({ score: 1 }, { score: 2 }, 'service_account', 's'), d); await P.handle(ev(null, A, 'unknown', 'ANON_ATTACK'), d); await P.handle(ev(B, null, 'unknown', 'ANON_ATTACK'), d);
      assert.equal(d.out.length, 0, 'no log for a points-only update, a create or a delete'); }

    // 🔔 Telegram digest: suspicious only (the query), one message per edited user, minimal content, no values / LINE ID
    {
        const T0 = Date.UTC(2026, 11, 12, 3, 0);   // 10:00 Bangkok
        const logs = [
            { userId: "Uaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", atMs: T0 + 60000, changes: [{ field: "nickName", before: "Vic", after: "Hacked" }], reasons: ["link-to-other-user"] },
            { userId: "Uaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", atMs: T0 + 420000, changes: [{ field: "phone", before: "0812345678", after: "0899999999" }], reasons: ["link-to-other-user"] },
            { userId: "Ubbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", atMs: T0 + 120000, changes: [{ field: "group", before: "A", after: "B" }], reasons: ["unverified-link"] },
        ];
        let state = { lastAtMs: T0 }, sent = [];
        const dd = { nowMs: T0 + 600000, getState: async () => state, setState: async (v) => { state = v; }, listSuspicious: async (since) => logs.filter((l) => l.atMs > since),
            getUser: async (id) => id.startsWith("Ua") ? { nickName: "Vic", phone: "0812345678", email: "v@x.com" } : { displayName: "Real Name" }, send: async (t) => { sent.push(t); return { ok: true }; } };
        const r = await P.digest(dd);
        assert.deepEqual([r.sent, sent.length], [2, 2], "one Telegram message per edited user (edits of one person within the window are merged)");
        assert.ok(/Suspicious profile edit · 10:01–10:07 \(BKK\)/.test(sent[0]) && /Vic · 2 edits/.test(sent[0]) && /link-to-other-user/.test(sent[0]), "time range, nickname, reasons");
        // owner 2026-12-16: before → after, one line per field; a personal field shows (hidden), never its value
        assert.ok(sent[0].includes("\n✏️ nickName: Vic → Hacked\n✏️ phone: (hidden)\n❓"), "one before → after line per field, phone hidden: " + sent[0]);
        assert.ok(sent[1].includes("✏️ group: A → B"), "plain value before → after");
        for (const t of sent) {
            assert.ok(!/U[ab]{32}/.test(t), "never the userId (LINE ID)");
            assert.ok(!/0812345678|0899999999|v@x\.com|Real Name/.test(t), "never a phone, e-mail or real name");
        }
        assert.ok(/\(no nickname\)/.test(sent[1]), "no nickname → a placeholder, not the id or display name");
        assert.equal(state.lastAtMs, T0 + 420000, "the next run starts after the newest log");
        sent = []; await P.digest(dd); assert.equal(sent.length, 0, "nothing new → no message (no repeats)");
    }

    // ✏️ value lines (owner 2026-12-16): nested objects, cut JSON, personal fields, look-alike values, long values, line cap
    {
        const ih = (total, days, n) => JSON.stringify({ status: "ok", total, onSite: total + 7.5, days, daily: Array.from({ length: n }, (_, i) => ({ d: "2026-01-" + String(10 + i).padStart(2, "0"), h: 9, c: 8, s: [{ i: "09:00", o: "18:00" }] })), timeUserId: "T1", syncedAt: "2026-01-20T17:15:00.000Z" }).slice(0, 300) + "…";
        const L = (changes, atMs) => ({ userId: "U1", atMs: atMs || 1, changes, reasons: ["unknown-editor"] });
        assert.deepEqual(P.changeLines([L([{ field: "internHours", before: ih(120, 15, 15), after: ih(128, 16, 16) }])]),
            ["✏️ internHours: total 120 → 128, onSite 127.5 → 135.5, days 15 → 16"], "internHours (cut JSON): only changed top-level numbers, no daily list / timestamps");
        assert.deepEqual(P.changeLines([L([{ field: "decayLastDate", before: "2026-01-12", after: "2026-01-15" }])]), ["✏️ decayLastDate: 2026-01-12 → 2026-01-15"]);
        assert.deepEqual(P.changeLines([L([{ field: "fullName", before: "Somchai X", after: "Somsak Y" }, { field: "email", before: null, after: "a@b.co" }, { field: "lineId", before: "abc", after: "def" }, { field: "pictureUrl", before: "https://x/1", after: "https://x/2" }])]),
            ["✏️ fullName: (hidden)", "✏️ email: (hidden)", "✏️ lineId: (hidden)", "✏️ pictureUrl: (hidden)"], "personal fields never show a value");
        assert.deepEqual(P.changeLines([L([{ field: "bio", before: "call 0812345678", after: "x@y.com" }, { field: "note", before: "Uabcdef0123456789abcdef0123456789", after: "ok" }])]),
            ["✏️ bio: (hidden) → (hidden)", "✏️ note: (hidden) → ok"], "a phone / e-mail / LINE id inside any value is hidden");
        assert.equal(P.changeLines([L([{ field: "motto", before: null, after: "z".repeat(90) }])])[0], "✏️ motto: ∅ → " + "z".repeat(40) + "…", "long value cut at 40 + …, new field shows ∅");
        assert.deepEqual(P.changeLines([L([{ field: "group", before: "A", after: "B" }], 1), L([{ field: "group", before: "B", after: "C" }], 2)]), ["✏️ group: A → C"], "same field twice: first before → last after");
        const many = P.changeLines([L(Array.from({ length: 11 }, (_, i) => ({ field: "f" + i, before: "a", after: "b" })))]);
        assert.equal(many.length, 9); assert.equal(many[8], "✏️ … +3 fields", "at most 8 field lines");
        assert.deepEqual(P.changeLines([L([{ field: "personality", before: '{"likes":"cats","mbti":"INFP"}', after: '{"likes":"dogs","mbti":"INFP"}' }])]), ["✏️ personality: likes cats → dogs"], "object: changed keys only");
    }
    // the nightly jobs (decay 00:05, intern hours 00:15) write as the runtime service account: server, not unknown-editor (2026-12-16)
    { const doc = await P.handle(ev({ decayLastDate: "2026-01-12" }, { decayLastDate: "2026-01-15" }, "unknown", "123456789-compute@developer.gserviceaccount.com"), deps());
      assert.deepEqual([doc.editorType, doc.suspicious, doc.reasons], ["server", false, []], "runtime service account = server, not suspicious"); }
    { const doc = await P.handle(ev(B, A, "unknown", "svc@proj.iam.gserviceaccount.com"), deps()); assert.equal(doc.editorType, "server"); }
    { const doc = await P.handle(ev(B, A, "unknown", "evil@gserviceaccount.com.example"), deps()); assert.equal(doc.suspicious, true, "a look-alike e-mail is not a service account"); }

    // wiring
    const norm = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r/g, '');
    const idx = norm('functions/index.js');
    assert.ok(/if \(process\.env\.PROFILE_LOG_RUN === "1"\) exports\.logProfileChange = require\("firebase-functions\/v2\/firestore"\)\.onDocumentUpdatedWithAuthContext\(\s*\{ document: "users\/\{userId\}"/.test(idx), 'trigger on users/{userId} with auth context, exported only inside the Cloud Run service (PROFILE_LOG_RUN=1) so firebase deploy skips it');
    const dep = norm('scripts/deploy-profile-log-run.sh');
    assert.ok(/--location \$DB_REGION/.test(dep) && /DB_REGION=asia-southeast3/.test(dep) && /RUN_REGION=asia-southeast1/.test(dep), 'Eventarc trigger in the database region (asia-southeast3), service in asia-southeast1');
    assert.ok(/type=google\.cloud\.firestore\.document\.v1\.updated\.withAuthContext/.test(dep) && /document='users\/\{userId\}'/.test(dep) && /application\/protobuf/.test(dep), 'trigger: users/{userId} updates with auth context, protobuf');
    assert.ok(/PROFILE_LOG_RUN=1/.test(dep) && /FUNCTION_SIGNATURE_TYPE=cloudevent/.test(dep) && /--function logProfileChange/.test(dep) && /--no-allow-unauthenticated/.test(dep), 'service runs logProfileChange as a private CloudEvent function');
    assert.ok(/write: \(doc\) => db\.collection\("profile_change_logs"\)\.add\(doc\)/.test(idx), 'writes profile_change_logs');
    assert.ok(/exports\.profileAlertDigest = onSchedule\(\{ schedule: "every 10 minutes"[^\n]*secrets: \[\.\.\.TG_SECRETS\] \}/.test(idx), "digest every 10 minutes with the Telegram secrets");
    assert.ok(/where\("suspicious", "==", true\)/.test(idx) && /send: \(text\) => sendTelegram\("profileAlertDigest", text\)/.test(idx) && !/profileAlertDigest[\s\S]{0,1500}pushLine/.test(idx), "suspicious only, Telegram only (no LINE)");
    const rules = norm('firestore.rules');
    assert.ok(/match \/profile_change_logs\/\{logId\} \{\n      allow read: if isAdmin\(\);\n      allow write: if false;\n    \}/.test(rules), 'rule: admins read, nobody writes');
    const ix = JSON.parse(norm('firestore.indexes.json')).indexes.filter((i) => i.collectionGroup === 'profile_change_logs').map((i) => i.fields.map((f) => f.fieldPath + ':' + f.order).join(','));
    assert.deepEqual(ix.sort(), ['suspicious:ASCENDING,at:DESCENDING', 'userId:ASCENDING,at:DESCENDING'], 'indexes for the admin page');
    console.log('profile-log-check: OK — profile fields only, impersonation flagged suspicious (before + after stage A), owner / admin / server not, rule admin-read-only');
})().catch((e) => { console.error(e); process.exit(1); });
