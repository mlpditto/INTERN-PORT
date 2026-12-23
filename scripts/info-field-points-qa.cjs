// V101.292 (owner): Info ▸ Persona — 0.1 to the score for each field that holds something (Health not paid), nothing said on screen;
// emptying a field takes its 0.1 back; only registered interns.
// V101.415 🪙 award-server: the page only ASKS (infoFieldPoints → awardAct('info')); the 27 fields and the diff against users.infoPts
// are functions/award-act.js. This runs the REAL server handler on a tiny in-memory users doc, and the REAL page function with a stub
// callable (registered only, never writes the score itself). No browser.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const A = require(path.join(__dirname, '..', 'functions', 'award-act.js'));

(async () => {
  // ---- the server: what is paid
  let doc = {};
  const ups = [];
  const ref = { get: async () => ({ exists: true, data: () => JSON.parse(JSON.stringify(doc)) }) };
  const db = {
    collection: (n) => ({ doc: () => (n === 'user_auth_links' ? { get: async () => ({ exists: true, data: () => ({ effectiveUserId: 'U1', verified: true, verifiedUserId: 'U1' }) }) } : ref) }),
    runTransaction: async (f) => f({ get: (r) => r.get(), update: (r, v) => { ups.push(JSON.parse(JSON.stringify(v))); doc.infoPts = v.infoPts; } })
  };
  const FieldValue = { increment: (n) => ({ inc: n }), serverTimestamp: () => 'TS' };
  class HttpsError extends Error { constructor(c, m, d) { super(m); this.code = c; this.details = d; } }
  const ask = () => A.handle({ auth: { uid: 'a1' }, data: { kind: 'info' } }, { db, HttpsError, FieldValue, now: Date.now() });
  const out = {};
  assert.equal(A.INFO_POINT_FIELDS.length, 27, '27 fields (Health left out)');
  doc = { createdAt: 1, firstName: 'สมชาย', lastName: 'ใจดี', socials: { line: 'somchai', facebook: '  ' }, health: { allergies: 'Penicillin' }, nickName: '' };   // 3 filled + health (not paid) + a blank-only one
  await ask(); out.first = ups.slice();
  ups.length = 0; await ask(); out.again = ups.length;   // nothing changed → no write
  doc.lastName = ''; doc.startDate = '2026-09-01'; doc.endDate = '2027-03-31'; doc.socials.instagram = 'x';
  await ask(); out.second = ups.slice();   // +3 −1
  ups.length = 0; doc = { createdAt: 1, infoPts: doc.infoPts };     // everything emptied
  await ask(); out.cleared = ups.slice();
  ups.length = 0; doc = { firstName: 'a' };   // no CODE (no score / group / enrollmentCode / createdAt)
  await ask().then(() => assert.fail('an unregistered intern is refused'), (e) => assert.equal(e.details && e.details.code, 'not-registered'));
  assert.deepEqual(out.first, [{ infoPts: { firstName: true, lastName: true, 'socials.line': true }, score: { inc: 0.3 } }], '3 filled → +0.3; health / blanks not paid');
  assert.equal(out.again, 0, 'Save again with nothing new: no write');
  assert.deepEqual(out.second[0].score, { inc: 0.2 }, '+3 −1 → +0.2');
  assert.deepEqual(Object.keys(out.second[0].infoPts).sort(), ['endDate', 'firstName', 'socials.instagram', 'socials.line', 'startDate']);
  assert.deepEqual(out.cleared, [{ infoPts: {}, score: { inc: -0.5 } }], 'all emptied → every 0.1 back');
  assert.equal(ups.length, 0, 'not registered: nothing written');

  // ---- the page: asks once after a save, registered only, no score write of its own
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
  const i = html.indexOf('        async function infoFieldPoints() {'), j = html.indexOf('        async function savePersonalInfo() {', i);
  assert.ok(i > 0 && j > i, 'infoFieldPoints is in the page');
  const src = html.slice(i, j);
  assert.ok(!/score|increment|runTransaction/.test(src.replace(/\/\/.*$/gm, '')), 'the page writes no score itself');
  assert.ok(/infoFieldPoints\(\)/.test(html.slice(j, j + 20000)), 'savePersonalInfo asks for the points after the save');
  const calls = [], ctx = { window: { myRegistered: true, db: {} }, userId: 'U1', console, awardAct: async (k) => { calls.push(k); return { status: 'awarded' }; } };
  vm.createContext(ctx); vm.runInContext(src + '\nthis.__f = infoFieldPoints;', ctx);
  await ctx.__f(); assert.deepEqual(calls, ['info']);
  ctx.window.myRegistered = false; await ctx.__f(); assert.deepEqual(calls, ['info'], 'not registered: not even asked');
  ctx.window.myRegistered = true; ctx.awardAct = async () => { throw new Error('offline'); }; await ctx.__f();   // a failed ask never throws into the save
  console.log('PASS: Info fields — +0.1 per filled field (27, no Health), −0.1 when emptied, no write when nothing changed, registered only; paid by the server (awardAct info)');
})().catch((e) => { console.error(e); process.exit(1); });
