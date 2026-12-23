// V101.589 🐞 functions/bug-report.js (reportBug / bugPublish / bugIssueSync) on an in-memory Firestore with a fake GitHub and a fake
// piiMask — never a real network call: http / https / fetch are trapped and the test fails if anything tries to go out.
// Checks docs/features/bug-report.md B7–B15: login, validation, JPEG only, 3 a Bangkok day, scrub + mask before the public Issue
// (sample name / HN / phone / email / LINE id / token never in the body), salted reporter hash, @ and links broken, two labels,
// dry run stores the request and sends nothing, duplicate in 24 h → comment, held when piiMask or GitHub fails, bugPublish admin +
// one press only, bugIssueSync closes + marks fixed, the status doc carries nothing private, public/ and functions/ rules are one file.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http'), https = require('node:https');

// ── the trap: any outbound request fails the run ──
const outbound = [];
const trap = (name) => function () { outbound.push(name); throw new Error('bug-report-check: outbound request blocked (' + name + ')'); };
http.request = trap('http.request'); http.get = trap('http.get'); https.request = trap('https.request'); https.get = trap('https.get');
globalThis.fetch = trap('fetch');

const B = require(path.resolve('functions/bug-report.js'));
const R = require(path.resolve('functions/bug-report-rules.js'));

class HttpsError extends Error { constructor(code, msg, details) { super(msg); this.code = code; this.details = details; } }
const clone = (v) => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
function fakeDb(store) {
  const docRef = (p) => {
    const id = p.split('/').pop();
    const ref = {
      path: p, id,
      get: async () => ({ exists: store.has(p), id, ref, data: () => clone(store.get(p)) }),
      update: async (v) => { if (!store.has(p)) throw new Error('no doc ' + p); store.set(p, Object.assign({}, store.get(p), clone(v))); },
      set: async (v, o) => store.set(p, Object.assign({}, o && o.merge ? store.get(p) : {}, clone(v)))
    };
    return ref;
  };
  const query = (c, filters, lim) => ({
    where: (f, op, v) => { assert.equal(op, '=='); return query(c, filters.concat([[f, v]]), lim); },
    limit: (n) => query(c, filters, n),
    get: async () => {
      let docs = [...store.keys()].filter((k) => k.startsWith(c + '/') && k.split('/').length === 2)
        .filter((k) => filters.every(([f, v]) => store.get(k)[f] === v)).map((k) => { const r = docRef(k); return { id: r.id, ref: r, data: () => clone(store.get(k)) }; });
      if (lim) docs = docs.slice(0, lim);
      return { docs, size: docs.length };
    }
  });
  return {
    collection: (c) => Object.assign(query(c, [], 0), { doc: (id) => docRef(c + '/' + id) }),
    runTransaction: async (fn) => {
      const writes = [];
      const tx = { get: (r) => r.get(), set: (r, v, o) => writes.push(() => r.set(v, o)), update: (r, v) => writes.push(() => r.update(v)) };
      const out = await fn(tx); for (const w of writes) await w(); return out;
    },
    batch: () => { const w = []; return { set: (r, v) => w.push(() => r.set(v)), commit: async () => { for (const f of w) await f(); } }; }
  };
}

// fake piiMask: the sample names / HN the real one would catch (it does not know emails or tokens — scrub does those)
const NAMES = ['สมชาย ใจดี', 'Somchai Jaidee'];
const fakeMask = async (t) => { let s = t; NAMES.forEach((n, i) => { s = s.split(n).join('[ชื่อ' + (i + 1) + ']'); }); return s.replace(/HN\s?\d{5,10}/g, '[HN1]'); };
function fakeGithub() {
  const g = { calls: [], next: 41, fail: false, states: {} };
  g.create = async (iss) => { g.calls.push(['create', iss]); if (g.fail) throw new Error('500'); return { number: ++g.next }; };
  g.comment = async (n, body) => { g.calls.push(['comment', n, body]); if (g.fail) throw new Error('500'); };
  g.state = async (n) => { g.calls.push(['state', n]); return g.states[n] || { state: 'open', state_reason: null }; };
  return g;
}
const NOW = Date.UTC(2026, 11, 19, 3), H = 3600e3;
const jpeg = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(200, 7)]).toString('base64');
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47]), Buffer.alloc(200, 7)]).toString('base64');
function mk(store, over) {
  const saved = {};
  const d = Object.assign({ db: fakeDb(store), HttpsError, now: NOW, FieldValue: { serverTimestamp: () => 'TS' }, salt: 'test-salt', dryRun: false,
    mask: fakeMask, github: fakeGithub(), saveImage: async (p, buf) => { saved[p] = buf.length; }, isAdmin: (t) => !!(t && t.admin === true) }, over || {});
  d.saved = saved; return d;
}
const GOOGLE = { firebase: { sign_in_provider: 'google.com' } }, ANON = { firebase: { sign_in_provider: 'anonymous' } };
const req = (uid, data, token) => ({ auth: uid ? { uid, token: token || GOOGLE } : null, data });
const code = async (p) => { try { await p; } catch (e) { return (e.details && e.details.code) || e.code; } return 'ok'; };
const META = { ver: 'V101.589', lang: 'th', screen: '390×844 @3x', ua: 'LINE 14.19 · iOS 18', errors: ['TypeError: x is undefined at https://www.mlp-int.work/sealed.js?v=V101.589#L3 token eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0NTY3 end'] };
const PRIVATE = ['สมชาย', 'Somchai', 'HN 1234567', '1234567', '081-234-5678', '0812345678', 'nurse.a@example.com', 'U4af4980629e1a2b3c4d5e6f7a8b9c0d1', 'ghp_', 'eyJ', 'uid-intern-1', 'test-salt'];
const textOf = (o) => JSON.stringify(o);

(async () => {
  // 0. one rules file
  assert.equal(fs.readFileSync('functions/bug-report-rules.js', 'utf8'), fs.readFileSync('public/bug-report-rules.js', 'utf8'), 'functions/bug-report-rules.js is an exact copy of public/bug-report-rules.js');

  // 1. scrub
  const s = R.scrub('see https://www.mlp-int.work/?uid=abc#tok mail nurse.a@example.com call 081-234-5678 or +66 81 234 5678 line U4af4980629e1a2b3c4d5e6f7a8b9c0d1 tok ghp_abcdefghijklmnopqrstuvwxyz1234 jwt eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0NTY3 card 1-2345-67890-12-3');
  ['?uid', '#tok', 'nurse.a@', '081-234', '+66 81', 'U4af49', 'ghp_', 'eyJ', '67890'].forEach((x) => assert.ok(!s.includes(x), 'scrub removes ' + x + ' → ' + s));
  ['[email]', '[phone]', '[line-id]', '[token]', '[number]', 'https://www.mlp-int.work/'].forEach((x) => assert.ok(s.includes(x), 'scrub leaves ' + x));
  // the review of 2026-12-20: the same numbers in other spellings
  const s2 = R.scrub('โทร ๐๘๑-๒๓๔-๕๖๗๘ | ０８１２３４５６７８ | 08\u200b1-234-5678 | (081) 234.5678 | 02/123/4567 | id 1 2345 67890 12 3 | HN: 12-34567 | HN9876543 | acct 12345678');
  ['๐๘๑', '０８', '234-5678', '234.5678', '123/4567', '67890', '34567', '9876543', '12345678'].forEach((x) => assert.ok(!s2.includes(x), 'scrub removes ' + x + ' → ' + s2));
  assert.equal(s2.split('[phone]').length - 1, 5, 'five phones in five spellings → ' + s2);
  const keep = 'V101.589 round 3 at 12:30, score 9,500 in 2026, code 12345, sealed.js:12345:67 ทำให้น้ำค้าง';
  assert.equal(R.scrub(keep), keep, 'ordinary words and short numbers stay (and Thai ำ is not split)');
  assert.equal(R.validate({ text: 'the screen froze after round 3', meta: { ua: 'Somchai iPhone 0812345678' } }).meta.ua, '?', 'ua: only what uaShort() makes');
  assert.equal(R.validate({ text: 'the screen froze after round 3', meta: { ua: 'Chrome 131 · Android 14' } }).meta.ua, 'Chrome 131 · Android 14');
  assert.equal(R.safe('<img src=x onerror=1>'), '‹img src=x onerror=1›', '< > cannot make HTML in the Issue');
  assert.ok(!/\(\?<[=!]/.test(fs.readFileSync('public/bug-report-rules.js', 'utf8')), 'no regex look-behind (iOS Safari < 16.4 could not load the page file)');
  assert.equal(R.page('game:sb'), 'game:sb'); assert.equal(R.page('game:zzz'), 'game:other'); assert.equal(R.page('<script>'), 'other'); assert.equal(R.page('History'), 'history');

  // 2. login + validation + image
  let store = new Map(), D = mk(store);
  assert.equal(await code(B.handle(req(null, { text: 'the screen froze after round 3' }), D)), 'unauthenticated');
  assert.equal(await code(B.handle(req('u1', { text: 'too short' }), D)), 'short');
  assert.equal(await code(B.handle(req('u1', { text: 'x'.repeat(1001) }), D)), 'long');
  assert.equal(await code(B.handle(req('u1', { text: 'the screen froze after round 3', image: png }), D)), 'image', 'PNG refused (JPEG only)');
  assert.equal(await code(B.handle(req('u1', { text: 'the screen froze after round 3', image: 'A'.repeat(2200000) }), D)), 'image', 'too big refused');
  assert.equal(store.size, 0, 'refusals store nothing and use no daily slot');
  assert.equal(D.github.calls.length, 0);

  // 3. dry run: the exact request is stored, nothing is sent; public text is clean
  store = new Map(); D = mk(store, { dryRun: true });
  const dirty = 'สมชาย ใจดี HN 1234567 asked me, Sealed froze at round 3 ``` @mlpditto see https://evil.example/x?u=1 [click](https://evil.example) mail nurse.a@example.com 081-234-5678 U4af4980629e1a2b3c4d5e6f7a8b9c0d1';
  const r1 = await B.handle(req('uid-intern-1', { text: dirty, steps: 'Somchai Jaidee pressed 👀 Watch bots', page: 'game:sb', meta: META, image: jpeg }), D);
  assert.equal(r1.dryRun, true); assert.equal(r1.issue, null); assert.equal(r1.held, false); assert.equal(r1.dup, false);
  assert.equal(D.github.calls.length, 0, 'dry run: GitHub is never called');
  const rep = store.get('bug_reports/' + r1.id), st = store.get('bug_status/' + r1.id);
  const iss = rep.dryRun;
  assert.ok(iss && iss.title && iss.body, 'the Issue request is stored on the report');
  PRIVATE.forEach((x) => assert.ok(!textOf(iss).includes(x), 'the public Issue never carries ' + x));
  assert.ok(iss.title.startsWith('🐞 [game:sb] '), 'title: ' + iss.title);
  assert.deepEqual(iss.labels, ['bug', 'from-app'], 'only the two labels the owner creates');
  assert.ok(!/@[a-z]/i.test(iss.body), '@mentions are broken'); assert.ok(!iss.body.includes('://'), 'no live links');
  assert.ok(!iss.body.includes('[click]'), 'markdown links are broken');
  assert.equal(iss.body.split('```').length, 5, 'exactly two fences: the user cannot close the code block (```text … ``` twice)');
  assert.match(iss.body, /reporter r-[0-9a-f]{8} /, 'salted short reporter hash');
  assert.equal(B.reporterOf('uid-intern-1', 'test-salt'), rep.reporter); assert.notEqual(B.reporterOf('uid-intern-1', 'other'), rep.reporter, 'the salt changes the hash');
  assert.ok(!iss.body.includes('TypeError'), 'console errors stay with the team');
  assert.equal(rep.image, 'bug-shots/uid-intern-1/' + r1.id + '.jpg'); assert.ok(D.saved[rep.image] > 0, 'the screenshot is saved to Storage');
  assert.ok(Array.isArray(rep.errorsTeam) && rep.errorsTeam.length === 1 && !rep.errorsTeam[0].includes('eyJ') && !rep.errorsTeam[0].includes('?v='), 'errorsTeam is scrubbed too');
  assert.equal(rep.masked, true); assert.equal(rep.status, 'open'); assert.equal(rep.uid, 'uid-intern-1'); assert.equal(rep.page, 'game:sb'); assert.equal(rep.ver, 'V101.589');
  assert.deepEqual(Object.keys(st).sort(), ['authUid', 'createdAt', 'createdAtMs', 'dup', 'fixed', 'issue', 'page', 'status'], 'bug_status carries no text, no image, no errors');
  assert.equal(st.authUid, 'uid-intern-1');

  // 4. 3 a Bangkok day
  await B.handle(req('uid-intern-1', { text: 'second report about the shop page', page: 'shop', meta: META }), D);
  await B.handle(req('uid-intern-1', { text: 'third report about the history page', page: 'history', meta: META }), D);
  assert.equal(await code(B.handle(req('uid-intern-1', { text: 'fourth report on the same day', page: 'hub', meta: META }), D)), 'limit', '4th report refused');
  assert.equal(await code(B.handle(req('uid-intern-2', { text: 'another intern can still report', page: 'hub', meta: META }), D)), 'ok', 'the limit is per person');
  const D2 = mk(store, { dryRun: true, now: Date.UTC(2026, 11, 19, 17, 1) });   // 00:01 Bangkok next day
  assert.equal(await code(B.handle(req('uid-intern-1', { text: 'a new Bangkok day, new reports', page: 'hub', meta: META }), D2)), 'ok', 'a new Bangkok day resets the count');

  // 4b. who may report (review 2026-12-20): a known intern / admin only; the limit counts people; a cap for the whole app; no salt → no report
  {
    const st4 = new Map(), D4 = mk(st4, { dryRun: true }), T4 = { text: 'the screen froze after round 3', page: 'hub', meta: META };
    assert.equal(await code(B.handle(req('anon-1', T4, ANON), D4)), 'unlinked', 'an anonymous sign-in with no link cannot report');
    st4.set('user_auth_links/anon-2', { effectiveUserId: 'Uperson', verified: false });
    assert.equal(await code(B.handle(req('anon-2', T4, ANON), D4)), 'unlinked', 'an unverified LINE link cannot report');
    st4.set('user_auth_links/anon-3', { effectiveUserId: 'Uperson', verifiedUserId: 'Uperson', verified: true });
    st4.set('user_auth_links/anon-4', { effectiveUserId: 'Uperson', verifiedUserId: 'Uperson', verified: true });
    assert.equal(await code(B.handle(req('anon-3', T4, ANON), D4)), 'ok', 'a verified LINE link can report');
    await B.handle(req('anon-4', T4, ANON), D4); await B.handle(req('anon-3', T4, ANON), D4);
    assert.equal(await code(B.handle(req('anon-4', T4, ANON), D4)), 'limit', 'new sign-ins of the same person share the 3 a day');
    assert.ok([...st4.keys()].filter((k) => k.startsWith('bug_limits/')).every((k) => !k.includes('Uperson') && !k.includes('anon-')), 'bug_limits ids carry no LINE id / uid');
    st4.set('bug_limits/all_' + R.day(NOW), { n: B.ALL_PER_DAY });
    assert.equal(await code(B.handle(req('g-admin', T4), D4)), 'busy', 'the whole app stops at ' + B.ALL_PER_DAY + ' a day');
    for (const salt of ['', undefined, 'short']) assert.equal(await code(B.handle(req('g-admin', T4), mk(new Map(), { salt }))), 'setup', 'no BUG_HASH_SALT → refused (' + salt + ')');
    assert.equal(B.reporterOf('u', 'k'), 'r-' + require('crypto').createHmac('sha256', 'k').update('u').digest('hex').slice(0, 8), 'the reporter hash is an HMAC');
  }

  // 5. live (no dry run): Issue, duplicate within 24 h → comment, different text → new Issue, older than 24 h → new Issue
  store = new Map(); D = mk(store);
  const a = await B.handle(req('u1', { text: 'Sealed froze at round 3 and the timer stopped', page: 'game:sb', meta: META }), D);
  assert.equal(a.issue, 42); assert.equal(D.github.calls[0][0], 'create');
  const b = await B.handle(req('u2', { text: 'Sealed froze at round 3, the timer stopped', page: 'game:sb', meta: META }), mk(store, { github: D.github, now: NOW + 2 * H }));
  assert.deepEqual([b.issue, b.dup], [42, true], 'a near copy within 24 h is a comment on #42');
  assert.equal(D.github.calls[1][0], 'comment'); assert.equal(D.github.calls[1][1], 42);
  assert.equal(store.get('bug_status/' + b.id).dup, true);
  const c = await B.handle(req('u3', { text: 'The shop page shows a blank list', page: 'game:sb', meta: META }), mk(store, { github: D.github, now: NOW + 3 * H }));
  assert.deepEqual([c.issue, c.dup], [43, false], 'different text → its own Issue');
  const d = await B.handle(req('u4', { text: 'Sealed froze at round 3 and the timer stopped', page: 'game:sb', meta: META }), mk(store, { github: D.github, now: NOW + 30 * H }));
  assert.deepEqual([d.issue, d.dup], [44, false], 'older than 24 h → a new Issue');
  const e = await B.handle(req('u5', { text: 'Sealed froze at round 3 and the timer stopped', page: 'game:mm', meta: META }), mk(store, { github: D.github, now: NOW + 30 * H }));
  assert.equal(e.dup, false, 'same text on another page is not a duplicate');

  // 6. held: piiMask down → no GitHub call; GitHub down → held
  store = new Map(); D = mk(store, { mask: async () => { throw new Error('piiMask 503'); } });
  const h1 = await B.handle(req('u1', { text: 'สมชาย ใจดี says the quiz page is blank', page: 'quiz', meta: META }), D);
  assert.equal(h1.held, true); assert.equal(D.github.calls.length, 0, 'mask down → nothing posted');
  assert.equal(store.get('bug_reports/' + h1.id).status, 'held'); assert.equal(store.get('bug_reports/' + h1.id).masked, false);
  assert.equal(store.get('bug_status/' + h1.id).status, 'held');
  const G = fakeGithub(); G.fail = true;
  const h2 = await B.handle(req('u2', { text: 'The quiz page stays blank', page: 'quiz', meta: META }), mk(store, { github: G }));
  assert.equal(h2.held, true); assert.equal(store.get('bug_reports/' + h2.id).held, 'github');

  // 7. bugPublish: admin only, held → open once, a second press refused, failure puts it back to held
  assert.equal(await code(B.publish(req('u1', { id: h1.id }, {}), mk(store))), 'permission-denied');
  assert.equal(await code(B.publish(req('adm', { id: 'nope!' }, { admin: true }), mk(store))), 'invalid-argument');
  const Gf = fakeGithub(); Gf.fail = true;
  assert.equal(await code(B.publish(req('adm', { id: h1.id }, { admin: true }), mk(store, { github: Gf }))), 'offline');
  assert.equal(store.get('bug_reports/' + h1.id).status, 'held', 'a failed publish goes back to held');
  const Gp = fakeGithub();
  const p = await B.publish(req('adm', { id: h1.id }, { admin: true }), mk(store, { github: Gp }));
  assert.equal(p.issue, 42); assert.equal(store.get('bug_reports/' + h1.id).status, 'open'); assert.equal(store.get('bug_status/' + h1.id).issue, 42);
  assert.ok(!textOf(Gp.calls[0][1]).includes('สมชาย'), 'publish masks again before posting');
  assert.equal(await code(B.publish(req('adm', { id: h1.id }, { admin: true }), mk(store, { github: Gp }))), 'state', 'a second press is refused');
  assert.equal(Gp.calls.length, 1, 'one Issue only');

  // 8. bugIssueSync
  store = new Map(); D = mk(store);
  const x1 = await B.handle(req('u1', { text: 'Bug one about the hub page', page: 'hub', meta: META }), D);
  const x2 = await B.handle(req('u2', { text: 'Bug two about the settings', page: 'settings', meta: META }), D);
  const x3 = await B.handle(req('u3', { text: 'Bug three about the journal', page: 'journal', meta: META }), D);
  D.github.states = { [x1.issue]: { state: 'closed', state_reason: 'completed' }, [x2.issue]: { state: 'closed', state_reason: 'not_planned' } };
  const sy = await B.sync(mk(store, { github: D.github, now: NOW + H }));
  assert.deepEqual(sy, { checked: 3, closed: 2 });
  assert.deepEqual([store.get('bug_status/' + x1.id).status, store.get('bug_status/' + x1.id).fixed], ['closed', true], 'closed as completed → fixed');
  assert.deepEqual([store.get('bug_status/' + x2.id).status, store.get('bug_status/' + x2.id).fixed], ['closed', false], 'closed not planned → not fixed');
  assert.equal(store.get('bug_reports/' + x3.id).status, 'open');

  // 9. the GitHub client: right URLs, token only in the header
  const sent = [];
  const cl = B.github('TKN', async (u, body, o) => { sent.push([u, body, o]); return { data: { number: 7 } }; }, async (u, o) => { sent.push([u, null, o]); return { data: { state: 'closed', state_reason: 'completed', title: 'x' } }; });
  assert.deepEqual(await cl.create({ title: 't', body: 'b', labels: ['bug'] }), { number: 7 });
  await cl.comment('7', 'hi'); assert.deepEqual(await cl.state(7), { state: 'closed', state_reason: 'completed' });
  assert.deepEqual(sent.map((x) => x[0]), ['https://api.github.com/repos/mlpditto/INTERN-PORT/issues', 'https://api.github.com/repos/mlpditto/INTERN-PORT/issues/7/comments', 'https://api.github.com/repos/mlpditto/INTERN-PORT/issues/7']);
  assert.equal(sent[0][2].headers.Authorization, 'Bearer TKN'); assert.ok(!JSON.stringify(sent.map((x) => x[1])).includes('TKN'), 'token never in a body');

  // 9b. dry run is the default (owner 2026-12-19: Nika first for a week): only app_settings/bug_report { public: true } turns GitHub on
  const sw = (v) => fakeDb(new Map(v === undefined ? [] : [['app_settings/bug_report', v]]));
  assert.equal(await B.isDryRun(sw(undefined), {}), true, 'no setting → dry run');
  assert.equal(await B.isDryRun(sw({ public: false }), {}), true, 'public false → dry run');
  assert.equal(await B.isDryRun(sw({ public: 'true' }), {}), true, 'only the boolean true counts');
  assert.equal(await B.isDryRun(sw({ public: true }), {}), false, 'public true → posts to GitHub');
  assert.equal(await B.isDryRun(sw({ public: true }), { BUG_ISSUE_DRY_RUN: '1' }), true, 'BUG_ISSUE_DRY_RUN=1 always wins');
  assert.equal(await B.isDryRun({ collection: () => ({ doc: () => ({ get: async () => { throw new Error('offline'); } }) }) }, {}), true, 'a read error → dry run (fail safe)');

  // 10. wiring in functions/index.js
  const idx = fs.readFileSync('functions/index.js', 'utf8');
  ['exports.reportBug = onCall', 'exports.bugPublish = onCall', 'exports.bugIssueSync = onSchedule', 'dryRun: await bug.isDryRun(db, process.env)', "'GITHUB_ISSUES_TOKEN', 'PII_MASK_KEY', 'BUG_HASH_SALT'", 'isAdmin: isAdminToken',
    'handle(request, await bugDeps())', 'publish(request, await bugDeps())', 'sync(await bugDeps())']
    .forEach((x) => assert.ok(idx.includes(x), 'functions/index.js has ' + x));
  assert.ok(!/GITHUB_ISSUES_TOKEN[^\n]*console\./.test(idx), 'the token is never logged');

  assert.deepEqual(outbound, [], 'no outbound request was attempted');
  console.log('bug-report-check: OK — one rules file; scrub; login / short / long / JPEG only; dry run stores the request and sends nothing (default until app_settings/bug_report.public === true); public Issue has no name / HN / phone / email / LINE id / token, @ and links broken, two labels, salted hash; status doc minimal; 3 a Bangkok day per person; duplicate 24 h → comment; held on mask / GitHub failure; bugPublish admin + once; bugIssueSync closed / fixed; client URLs; no outbound request');
})().catch((e) => { console.error(e); process.exit(1); });
