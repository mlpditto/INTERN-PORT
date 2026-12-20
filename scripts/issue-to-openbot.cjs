// 🐞 Bug report phase 2 (owner 2026-12-20 "ทำเฟส 2 ต่อเลย ให้ทีมเกมรับ Issue อัตโนมัติ", docs/features/bug-report.md ▸ Phase 2).
// Run by .github/workflows/issue-to-openbot.yml when an Issue labelled `from-app` is opened (or gets that label): sends ONE signed
// POST to the game team's OpenBot webhook routine. Only { number, labels, html_url } leave GitHub — the routine reads the Issue
// itself. The title and the body are never sent (both hold a user's words: untrusted text, and the routine treats them so).
// The webhook URL comes only from the repo variable OPENBOT_WEBHOOK_URL (nothing in this public file); no URL or no secret = nothing sent.
//   signature = "sha256=" + hex HMAC-SHA256(secret, "<timestamp>.<delivery id>.<the exact body bytes>")
//   delivery id = issue-<number> (the same on every retry and on the opened + labeled pair, so OpenBot runs the routine once)
//   503 / 504 / 502 / 429 / a network error → retry with the same id (fresh timestamp + signature), up to 4 tries
// Not a test (no -qa / -check suffix); scripts/issue-to-openbot-check.cjs tests it with a fake fetch.
'use strict';
const crypto = require('node:crypto');

const RETRY = new Set([429, 502, 503, 504]);
const REPO_ISSUES = 'https://github.com/mlpditto/INTERN-PORT/issues/';

/** the event data: only these three fields (no title: it is the reporter's words); the link is rebuilt from the number */
function issueData(e) {
  let labels = e.labels;
  if (typeof labels === 'string') { try { labels = JSON.parse(labels); } catch (x) { labels = labels.split(/[\n,]/); } }   // the workflow passes toJSON(labels.*.name)
  labels = (Array.isArray(labels) ? labels : []).map((s) => String(s).trim()).filter(Boolean);
  const number = Number(e.number);
  if (!Number.isInteger(number) || number <= 0) throw new Error('bad issue number');
  return { number, labels: labels.filter((s) => /^[a-z0-9:_-]{1,40}$/i.test(s)).slice(0, 10), html_url: REPO_ISSUES + number };
}
/** the signed request for one try */
function buildRequest(data, secret, nowSec, occurredAt) {
  const body = JSON.stringify({ type: 'issue_opened', occurredAt: occurredAt || new Date(nowSec * 1000).toISOString(), data });
  const ts = String(nowSec), id = 'issue-' + data.number;
  const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(ts + '.' + id + '.').update(Buffer.from(body, 'utf8')).digest('hex');
  return { body, headers: { 'content-type': 'application/json', 'x-openbot-timestamp': ts, 'x-openbot-delivery-id': id, 'x-openbot-signature': sig } };
}
/** send with retries; returns { ok, status, tries } — never prints the secret or the signature */
async function send(opts) {
  const { data, secret, url, fetch: f = globalThis.fetch, now = () => Math.floor(Date.now() / 1000), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = console.log, tries = 4 } = opts;
  if (!url) throw new Error('no webhook URL');
  const occurredAt = new Date(now() * 1000).toISOString();
  let status = 0;
  for (let i = 1; i <= tries; i++) {
    const rq = buildRequest(data, secret, now(), occurredAt);
    try {
      const res = await f(url, { method: 'POST', headers: rq.headers, body: rq.body });
      status = res.status;
      if (status >= 200 && status < 300) { log('OpenBot accepted issue-' + data.number + ' (HTTP ' + status + ', try ' + i + ')'); return { ok: true, status, tries: i }; }
      if (!RETRY.has(status)) { log('OpenBot refused issue-' + data.number + ' (HTTP ' + status + ') — not retried'); return { ok: false, status, tries: i }; }
      log('OpenBot busy (HTTP ' + status + ', try ' + i + ')');
    } catch (e) { status = 0; log('network error (try ' + i + '): ' + String(e && e.message || e).slice(0, 120)); }
    if (i < tries) await sleep(5000 * Math.pow(3, i - 1));   // 5 s, 15 s, 45 s
  }
  return { ok: false, status, tries };
}

module.exports = { issueData, buildRequest, send };

if (require.main === module) {
  (async () => {
    const secret = process.env.OPENBOT_WEBHOOK_SECRET || '';
    if (!secret) { console.log('::notice::OPENBOT_WEBHOOK_SECRET is not set — nothing sent (phase 2 not switched on yet)'); return; }
    const url = process.env.OPENBOT_WEBHOOK_URL || '';
    if (!/^https:\/\//.test(url)) { console.log('::notice::OPENBOT_WEBHOOK_URL is not set — nothing sent (phase 2 not switched on yet)'); return; }
    const data = issueData({ number: process.env.ISSUE_NUMBER, labels: process.env.ISSUE_LABELS });
    if (!data.labels.includes('from-app')) { console.log('no from-app label — nothing sent'); return; }
    const r = await send({ data, secret, url });
    if (!r.ok) process.exit(1);
  })().catch((e) => { console.error('failed: ' + String(e && e.message || e).slice(0, 200)); process.exit(1); });
}
