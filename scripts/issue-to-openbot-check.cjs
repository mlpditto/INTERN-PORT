// 🐞 Bug report phase 2 — the Issue → OpenBot sender (docs/features/bug-report.md ▸ Phase 2, rules P1–P6), with a fake fetch.
// Never reaches the network: http / https / fetch are trapped and any outbound request fails the check. No real Issue, no real webhook.
'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// the trap: nothing in this check may touch the network
let outbound = 0;
for (const m of ['http', 'https']) { const mod = require('node:' + m); mod.request = mod.get = () => { outbound++; throw new Error('network trapped'); }; }
globalThis.fetch = async () => { outbound++; throw new Error('network trapped'); };

const S = require(path.resolve('scripts/issue-to-openbot.cjs'));
const SECRET = 'test-secret-not-real-0123456789abcdef';
const hmac = (ts, id, body) => 'sha256=' + crypto.createHmac('sha256', SECRET).update(ts + '.' + id + '.' + body).digest('hex');

(async () => {
  // P1 only number, title, labels, html_url leave GitHub
  const data = S.issueData({ number: '1234', title: '🐞 [game:sealed] The bid button does nothing', labels: '["bug","from-app"]', url: 'https://github.com/mlpditto/INTERN-PORT/issues/1234', body: 'SECRET BODY TEXT' });
  assert.deepEqual(Object.keys(data), ['number', 'title', 'labels', 'html_url'], 'P1: the event data is { number, title, labels, html_url } only');
  assert.deepEqual(data.labels, ['bug', 'from-app'], 'P1: labels from the workflow JSON');
  assert.throws(() => S.issueData({ number: 'x' }), /bad issue number/, 'P1: a bad number is refused');

  // P2 the request: type issue_opened, the three headers, the signature over "<ts>.<id>.<exact body bytes>"
  const rq = S.buildRequest(data, SECRET, 1766200000, '2026-12-20T03:06:40.000Z');
  const body = JSON.parse(rq.body);
  assert.deepEqual(Object.keys(body), ['type', 'occurredAt', 'data'], 'P2: { type, occurredAt, data }');
  assert.equal(body.type, 'issue_opened', 'P2: type = issue_opened (the routine takes only this type)');
  assert.ok(!rq.body.includes('SECRET BODY TEXT'), 'P1: the Issue body is never sent');
  assert.equal(rq.headers['x-openbot-timestamp'], '1766200000', 'P2: x-openbot-timestamp = Unix seconds');
  assert.equal(rq.headers['x-openbot-delivery-id'], 'issue-1234', 'P2: x-openbot-delivery-id = issue-<number>');
  assert.equal(rq.headers['x-openbot-signature'], hmac('1766200000', 'issue-1234', rq.body), 'P2: signature = sha256= + HMAC-SHA256 of "<ts>.<id>.<body>"');
  { const th = S.buildRequest(S.issueData({ number: 7, title: 'ปุ่มประมูลกดไม่ได้ ✓', labels: ['from-app'], url: 'u' }), SECRET, 1766200000);
    assert.equal(th.headers['x-openbot-signature'], hmac('1766200000', 'issue-7', th.body), 'P2: a Thai / emoji title signs the UTF-8 bytes'); }

  // P3 retries: 503 / 504 → again with the SAME delivery id, a fresh timestamp and signature; 2xx stops
  const calls = [], waits = [], logs = [];
  let t = 1766200000;
  const codes = [503, 504, 202];
  const r1 = await S.send({ data, secret: SECRET, url: 'https://mock.invalid/hook', now: () => t++, sleep: async (ms) => { waits.push(ms); }, log: (s) => logs.push(s),
    fetch: async (url, init) => { calls.push({ url, init }); return { status: codes[calls.length - 1] }; } });
  assert.deepEqual([r1.ok, r1.status, r1.tries], [true, 202, 3], 'P3: 503, 504, then 202 → sent on try 3');
  assert.ok(calls.every((c) => c.init.headers['x-openbot-delivery-id'] === 'issue-1234' && c.init.method === 'POST' && c.url === 'https://mock.invalid/hook'), 'P3: every retry keeps the delivery id issue-1234');
  assert.equal(new Set(calls.map((c) => c.init.headers['x-openbot-timestamp'])).size, 3, 'P3: each try has a fresh timestamp (within 300 s)');
  calls.forEach((c) => assert.equal(c.init.headers['x-openbot-signature'], hmac(c.init.headers['x-openbot-timestamp'], 'issue-1234', c.init.body), 'P3: each try is signed again'));
  assert.equal(new Set(calls.map((c) => JSON.parse(c.init.body).occurredAt)).size, 1, 'P3: occurredAt stays the same over retries');
  assert.deepEqual(waits, [5000, 15000], 'P3: waits 5 s, then 15 s');
  // P3 a refusal (400 / 401) is not retried; 4 busy answers give up
  { const c2 = []; const r = await S.send({ data, secret: SECRET, url: 'x', sleep: async () => {}, log: () => {}, fetch: async (u, i) => { c2.push(i); return { status: 401 }; } });
    assert.deepEqual([r.ok, r.status, c2.length], [false, 401, 1], 'P3: 401 (bad signature) is not retried'); }
  { const c3 = []; const r = await S.send({ data, secret: SECRET, url: 'x', sleep: async () => {}, log: () => {}, fetch: async (u, i) => { c3.push(i); return { status: 503 }; } });
    assert.deepEqual([r.ok, c3.length], [false, 4], 'P3: at most 4 tries'); }
  { const c4 = []; const r = await S.send({ data, secret: SECRET, url: 'x', sleep: async () => {}, log: () => {}, fetch: async (u, i) => { c4.push(i); if (c4.length === 1) throw new Error('ECONNRESET'); return { status: 200 }; } });
    assert.deepEqual([r.ok, c4.length], [true, 2], 'P3: a network error is retried'); }

  // P4 the secret and the signature never reach the log
  assert.ok(logs.length >= 3 && logs.every((s) => !s.includes(SECRET) && !/sha256=/.test(s)), 'P4: the log has no secret and no signature');

  // P5 the CLI: no secret → sends nothing, exits 0 (phase 2 not switched on); no from-app label → sends nothing
  // (both paths stop before any request; OPENBOT_WEBHOOK_URL points at an unroutable test host in case one did not)
  const run = (env) => execFileSync(process.execPath, [path.resolve('scripts/issue-to-openbot.cjs')], { env: Object.assign({ PATH: process.env.PATH, OPENBOT_WEBHOOK_URL: 'http://127.0.0.1:9/never' }, env) }).toString();
  { const out = run({ ISSUE_NUMBER: '5', ISSUE_TITLE: 'x', ISSUE_LABELS: '["from-app"]', ISSUE_URL: 'u' });
    assert.ok(/OPENBOT_WEBHOOK_SECRET is not set — nothing sent/.test(out), 'P5: no secret → nothing sent, the job stays green'); }
  { const out = run({ OPENBOT_WEBHOOK_SECRET: SECRET, ISSUE_NUMBER: '5', ISSUE_TITLE: 'x', ISSUE_LABELS: '["bug"]', ISSUE_URL: 'u' });
    assert.ok(/no from-app label — nothing sent/.test(out) && !out.includes(SECRET), 'P5: an Issue without from-app is not sent'); }

  // P6 the workflow: issues opened / labeled, from-app only, no PRs, the off switch, the secret only through env, read-only token
  const wf = fs.readFileSync(path.resolve('.github/workflows/issue-to-openbot.yml'), 'utf8');
  assert.ok(/on:\s*\n\s*issues:\s*\n\s*types: \[ opened, labeled \]/.test(wf), 'P6: runs on issues opened / labeled only');
  assert.ok(wf.includes("contains(github.event.issue.labels.*.name, 'from-app')") && wf.includes("github.event.label.name == 'from-app'"), 'P6: only Issues with the from-app label (opened with it, or given it)');
  assert.ok(wf.includes('github.event.issue.pull_request == null'), 'P6: never for a pull request');
  assert.ok(wf.includes("vars.OPENBOT_ISSUES_OFF != '1'"), 'P6: the off switch OPENBOT_ISSUES_OFF = 1 stops it');
  assert.ok(/permissions:\s*\n\s*contents: read\s*\n/.test(wf) && !/write/.test(wf.split('jobs:')[0]), 'P6: the job token is read-only');
  assert.ok(/OPENBOT_WEBHOOK_SECRET: \$\{\{ secrets\.OPENBOT_WEBHOOK_SECRET \}\}/.test(wf) && (wf.match(/secrets\./g) || []).length === 1, 'P6: the secret is used once, through env');
  assert.ok(!/run:[^\n]*\$\{\{/.test(wf), 'P6: no ${{ }} inside a run line (the Issue title is untrusted — it goes through env)');
  assert.ok(!/issue\.body/.test(wf), 'P6: the Issue body is never read by the workflow');
  assert.ok(wf.includes('cancel-in-progress: false') && wf.includes('issue-to-openbot-${{ github.event.issue.number }}'), 'P6: one run at a time per Issue');

  assert.equal(outbound, 0, 'no real network request was made');
  console.log('issue-to-openbot-check: OK — P1 four fields only, no Issue body · P2 issue_opened + timestamp / issue-<n> / HMAC over "<ts>.<id>.<body>" · P3 503/504/network retried with the same id (fresh signature), 401 not, ≤ 4 tries · P4 no secret in the log · P5 no secret / no from-app → nothing sent · P6 the workflow (from-app only, no PRs, off switch, read-only, secret via env, no ${{ }} in run)');
})().catch((e) => { console.error(e); process.exit(1); });
