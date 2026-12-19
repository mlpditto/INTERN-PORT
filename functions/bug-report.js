// 🐞 Report a bug → GitHub Issue (V101.563, docs/features/bug-report.md). Owner 2026-12-19: through the server (callable), screenshot +
// raw errors for the team only (Nika), open the Issue at once, the owner's fine-grained token, 3 a day, duplicates in 24 h become comments.
// The repo is PUBLIC: the Issue gets only text that was scrubbed (bug-report-rules.js) AND masked by piiMask, plus version / page /
// language / screen / browser. The reporter is a salted short hash. Two docs per report, one id:
//   bug_reports/{id}  the team's copy (admin read only): masked text, errorsTeam, image path, uid, status
//   bug_status/{id}   what the reporter reads for History: authUid, page, issue, dup, status, fixed — nothing else
// Pure: every outside thing comes in deps, so scripts/bug-report-check.cjs runs it on an in-memory Firestore with a fake GitHub.
const crypto = require('crypto');
const R = require('./bug-report-rules');

const IMG_MAX = 1500000;   // bytes after base64 decode (the page sends a ≤ 1280 px JPEG)

function reporterOf(uid, salt) { return 'r-' + crypto.createHash('sha256').update(String(uid) + '|' + String(salt || '')).digest('hex').slice(0, 8); }
function newId(now) { return Number(now).toString(36) + crypto.randomBytes(5).toString('hex'); }

/** piiMask the text (throws when the service is down → the report is held), then scrub again (the mask keeps emails / tokens) */
async function maskAll(r, mask) {
    const text = R.scrub(await mask(r.text));
    const steps = r.steps ? R.scrub(await mask(r.steps)) : '';
    return Object.assign({}, r, { text: text, steps: steps });
}

/** post the Issue or the duplicate comment; dry run stores the exact request instead and sends nothing */
async function post(m, reporter, hit, deps) {
    if (hit) {
        const body = R.comment(m);
        if (deps.dryRun) return { issue: null, dup: hit.issue, dryRun: { comment: hit.issue, body: body } };
        await deps.github.comment(hit.issue, body);
        return { issue: hit.issue, dup: hit.issue, dryRun: null };
    }
    const iss = R.issue(m, reporter);
    if (deps.dryRun) return { issue: null, dup: null, dryRun: iss };
    const out = await deps.github.create(iss);
    if (!out || !Number.isInteger(out.number)) throw new Error('GitHub gave no issue number');
    return { issue: out.number, dup: null, dryRun: null };
}

/** reportBug callable: request.data = { text, steps, page, meta: { ver, lang, screen, ua, errors[] }, image? (base64 JPEG) } */
async function handle(request, deps) {
    const { db, HttpsError, FieldValue } = deps, now = deps.now;
    if (!request || !request.auth) throw new HttpsError('unauthenticated', 'Login required');
    const uid = request.auth.uid, data = request.data || {};
    const r = R.validate(data);
    if (r.error) throw new HttpsError('invalid-argument', r.error === 'short' ? 'Please write at least ' + R.MIN + ' characters' : 'Too long', { code: r.error });
    let img = null;
    if (data.image != null && data.image !== '') {
        if (typeof data.image !== 'string' || data.image.length > IMG_MAX * 1.4) throw new HttpsError('invalid-argument', 'Image too big', { code: 'image' });
        img = Buffer.from(data.image, 'base64');
        if (img.length > IMG_MAX || img[0] !== 0xFF || img[1] !== 0xD8 || img[2] !== 0xFF) throw new HttpsError('invalid-argument', 'JPEG only', { code: 'image' });
    }
    // 3 a Bangkok day, counted in a transaction before anything is stored or sent
    const dayKey = R.day(now), limRef = db.collection('bug_limits').doc(uid + '_' + dayKey);
    const fits = await db.runTransaction(async (tx) => {
        const s = await tx.get(limRef), n = s.exists ? (s.data().n || 0) : 0;
        if (n >= R.PER_DAY) return false;
        tx.set(limRef, { uid: uid, day: dayKey, n: n + 1 }, { merge: true });
        return true;
    });
    if (!fits) throw new HttpsError('resource-exhausted', R.PER_DAY + ' reports a day', { code: 'limit' });

    const id = newId(now), reporter = reporterOf(uid, deps.salt);
    let m = r, held = null, out = { issue: null, dup: null, dryRun: null };
    try { m = await maskAll(r, deps.mask); } catch (e) { held = 'mask'; }
    if (!held) {
        const since = now - R.DUP_HOURS * 3600e3;
        const q = await db.collection('bug_reports').where('page', '==', m.page).where('status', '==', 'open').get();
        const hit = q.docs.map((d) => d.data()).filter((d) => d.issue && (d.createdAtMs || 0) >= since && R.similar(d.text, m.text) >= R.DUP_SIM)
            .sort((a, b) => b.createdAtMs - a.createdAtMs)[0] || null;
        try { out = await post(m, reporter, hit, deps); } catch (e) { held = 'github'; console.warn('reportBug: GitHub failed', e && e.message); }
    }
    let image = null;
    if (img) { image = 'bug-shots/' + uid + '/' + id + '.jpg'; await deps.saveImage(image, img); }
    const status = held ? 'held' : 'open', ts = FieldValue.serverTimestamp();
    const batch = db.batch();
    batch.set(db.collection('bug_reports').doc(id), {
        uid: uid, reporter: reporter, page: m.page, ver: m.meta.ver, lang: m.meta.lang, screen: m.meta.screen, ua: m.meta.ua,
        text: m.text, steps: m.steps, masked: held !== 'mask', errorsTeam: m.errors, image: image,
        issue: out.issue, dupOf: out.dup, status: status, held: held, fixed: false, dryRun: out.dryRun, createdAt: ts, createdAtMs: now
    });
    batch.set(db.collection('bug_status').doc(id), { authUid: uid, page: m.page, issue: out.issue, dup: !!out.dup, status: status, fixed: false, createdAt: ts, createdAtMs: now });
    await batch.commit();
    return { id: id, issue: out.issue, dup: !!out.dup, held: !!held, dryRun: !!out.dryRun };
}

/** bugPublish callable (admin, Nika): a held report → mask again → Issue. One press only: held → publishing in a transaction. */
async function publish(request, deps) {
    const { db, HttpsError } = deps;
    if (!request || !request.auth || !deps.isAdmin(request.auth.token)) throw new HttpsError('permission-denied', 'Admin required');
    const id = String((request.data || {}).id || '');
    if (!/^[a-z0-9]{8,40}$/.test(id)) throw new HttpsError('invalid-argument', 'Bad id');
    const ref = db.collection('bug_reports').doc(id);
    const doc = await db.runTransaction(async (tx) => {
        const s = await tx.get(ref);
        if (!s.exists) throw new HttpsError('not-found', 'No such report');
        const d = s.data();
        if (d.status !== 'held') throw new HttpsError('failed-precondition', 'Not held (' + d.status + ')', { code: 'state' });
        tx.update(ref, { status: 'publishing' });
        return d;
    });
    try {
        const meta = { ver: doc.ver, lang: doc.lang, screen: doc.screen, ua: doc.ua };
        const m = await maskAll({ text: R.scrub(doc.text || ''), steps: R.scrub(doc.steps || ''), page: doc.page, meta: meta }, deps.mask);
        const out = await post(m, doc.reporter, null, deps);
        await ref.update({ text: m.text, steps: m.steps, masked: true, dryRun: out.dryRun, issue: out.issue, status: 'open', held: null });
        await db.collection('bug_status').doc(id).update({ issue: out.issue, status: 'open' });
        return { id: id, issue: out.issue, dryRun: !!out.dryRun };
    } catch (e) {
        await ref.update({ status: 'held' });
        if (e instanceof HttpsError) throw e;
        throw new HttpsError('unavailable', 'Name check or GitHub is offline · try again', { code: 'offline' });
    }
}

/** bugIssueSync (schedule): open reports whose Issue was closed → closed (+ fixed when closed as completed) on both docs */
async function sync(deps) {
    const { db } = deps;
    const q = await db.collection('bug_reports').where('status', '==', 'open').limit(100).get();
    const seen = {}; let closed = 0;
    for (const d of q.docs) {
        const r = d.data();
        if (!r.issue) continue;
        if (!(r.issue in seen)) { try { seen[r.issue] = await deps.github.state(r.issue); } catch (e) { seen[r.issue] = null; } }
        const st = seen[r.issue];
        if (!st || st.state !== 'closed') continue;
        const up = { status: 'closed', fixed: st.state_reason === 'completed', closedAtMs: deps.now };
        await d.ref.update(up);
        await db.collection('bug_status').doc(d.id).update(up);
        closed++;
    }
    return { checked: q.docs.length, closed: closed };
}

/** dry run unless an admin switched it on: app_settings/bug_report { public: true } (owner 2026-12-19: Nika first for a week).
 *  BUG_ISSUE_DRY_RUN=1 always wins; a missing doc, any other value or a read error = dry run (fail safe: nothing public). */
async function isDryRun(db, env) {
    if (env && env.BUG_ISSUE_DRY_RUN === '1') return true;
    try { const s = await db.collection('app_settings').doc('bug_report').get(); return !(s.exists && s.data() && s.data().public === true); }
    catch (e) { return true; }
}

/** the GitHub REST client (only the three calls this needs); token from Secret Manager, never logged */
function github(token, httpPost, httpGet, repo) {
    repo = repo || 'mlpditto/INTERN-PORT';
    const H = { headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'intern-port-bug-report' }, timeout: 15000 };
    const base = 'https://api.github.com/repos/' + repo + '/issues';
    return {
        create: async (iss) => ({ number: (await httpPost(base, iss, H)).data.number }),
        comment: async (n, body) => { await httpPost(base + '/' + Number(n) + '/comments', { body: body }, H); },
        state: async (n) => { const d = (await httpGet(base + '/' + Number(n), H)).data; return { state: d.state, state_reason: d.state_reason }; }
    };
}

module.exports = { handle, publish, sync, github, isDryRun, reporterOf, IMG_MAX };
