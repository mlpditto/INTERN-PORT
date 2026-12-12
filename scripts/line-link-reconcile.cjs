// 🔐 Stage A switch — counts and reconcile for user_auth_links (docs/features/line-link-verify.md). Not run by CI.
//   TOK=$(gcloud auth print-access-token) node scripts/line-link-reconcile.cjs            # report only (read-only)
//   TOK=$(gcloud auth print-access-token) node scripts/line-link-reconcile.cjs --apply    # owner-approved only
// The trusted record is auth_link_verifications/{authUid} (server-only from day one). During the dual-write days a client could
// still write verified:true into its own user_auth_links doc, so before and right after the rules switch every link whose
// verified flag does not match a server record is set back to verified:false / verifiedUserId:null. Nothing else is touched:
// no users doc, no points, no other link field. Prints counts only (no names or ids).
'use strict';
const P = 'projects/intern-port-edfa7/databases/(default)/documents', FS = 'https://firestore.googleapis.com/v1/' + P;
const TOK = process.env.TOK, APPLY = process.argv.includes('--apply'), DAYS = 14;
if (!TOK) { console.error('set TOK (gcloud auth print-access-token) for this one command'); process.exit(1); }
const H = { Authorization: 'Bearer ' + TOK, 'x-goog-user-project': 'intern-port-edfa7', 'Content-Type': 'application/json' };
const plain = (v) => v == null ? undefined : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? v.timestampValue : 'integerValue' in v ? Number(v.integerValue) : v;
async function all(col) {
    const out = new Map();
    let tok = '';
    do {
        const r = await fetch(`${FS}/${col}?pageSize=300${tok ? '&pageToken=' + encodeURIComponent(tok) : ''}`, { headers: H });
        if (!r.ok) throw new Error(col + ' list ' + r.status);
        const b = await r.json();
        for (const d of b.documents || []) out.set(d.name.split('/').pop(), Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])));
        tok = b.nextPageToken || '';
    } while (tok);
    return out;
}

(async () => {
    const [links, ver] = await Promise.all([all('user_auth_links'), all('auth_link_verifications')]);
    const since = Date.now() - DAYS * 86400000;
    const c = { links: links.size, google: 0, line: 0, lineActive: 0, proven: 0, provenActive: 0, unproven: 0, unprovenActive: 0, noRecord: 0, noRecordActive: 0, forged: 0 };
    const fix = [];
    for (const [id, L] of links) {
        const v = ver.get(id);
        const google = L.providerId === 'google.com' || (v && v.provider === 'google.com');
        const active = L.lastSeenAt ? Date.parse(L.lastSeenAt) >= since : false;
        const proven = !!(v && v.verified === true && v.userId && v.userId === L.effectiveUserId);
        if (L.verified === true && !(proven && L.verifiedUserId === L.effectiveUserId)) { c.forged++; fix.push(id); }
        if (google) { c.google++; continue; }
        c.line++; if (active) c.lineActive++;
        if (proven) { c.proven++; if (active) c.provenActive++; }
        else if (v) { c.unproven++; if (active) c.unprovenActive++; }
        else { c.noRecord++; if (active) c.noRecordActive++; }
    }
    console.log(JSON.stringify(Object.assign({ activeDays: DAYS, mode: APPLY ? 'apply' : 'report' }, c)));
    if (!APPLY || !fix.length) return;
    let n = 0;
    for (const id of fix) {
        const r = await fetch(`${FS}/user_auth_links/${id}?updateMask.fieldPaths=verified&updateMask.fieldPaths=verifiedUserId&currentDocument.exists=true`,
            { method: 'PATCH', headers: H, body: JSON.stringify({ fields: { verified: { booleanValue: false }, verifiedUserId: { nullValue: null } } }) });
        if (r.ok) n++; else console.error('patch failed', r.status);
    }
    console.log(JSON.stringify({ reset: n, of: fix.length }));
})().catch((e) => { console.error(e.message || e); process.exit(1); });
