// 🐞 Bug report phase 2 (owner 2026-12-20 "ทำเฟส 2 ต่อเลย ให้ทีมเกมรับ Issue อัตโนมัติ", docs/features/bug-report.md ▸ Phase 2).
// Run by .github/workflows/issue-to-openbot.yml when an Issue labelled `from-app` is opened (or gets that label): sends ONE signed
// POST to the game team's OpenBot webhook routine. Only { number, title, labels, html_url } leave GitHub — the routine reads the
// Issue itself. The body of the Issue is never sent (it is untrusted text, and the routine treats it so).
//   signature = "sha256=" + hex HMAC-SHA256(secret, "<timestamp>.<delivery id>.<the exact body bytes>")
//   delivery id = issue-<number> (the same on every retry and on the opened + labeled pair, so OpenBot runs the routine once)
//   503 / 504 / 502 / 429 / a network error → retry with the same id (fresh timestamp + signature), up to 4 tries
// Not a test (no -qa / -check suffix); scripts/issue-to-openbot-check.cjs tests it with a fake fetch.
'use strict';
const crypto = require('node:crypto');

const URL_DEFAULT = 'https://signal.openbot.run/v1/webhooks/1a34e84a-d80e-4cee-9696-99bea6df14a6';
const RETRY = new Set([429, 502, 503, 504]);

/** the event data: only these four fields */
function issueData(e) {
  let labels = e.labels;
  if (typeof labels === 'string') { try { labels = JSON.parse(labels); } catch (x) { labels = labels.split(/[\n,]/); } }   // the workflow passes toJSON(labels.*.name)
  labels = (Array.isArray(labels) ? labels : []).map((s) => String(s).trim()).filter(Boolean);
  const number = Number(e.number);
  if (!Number.isInteger(number) || number <= 0) throw new Error('bad issue number');
  return { number, title: String(e.title || '').slice(0, 256), labels, html_url: String(e.url || '') };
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
  const { data, secret, url = URL_DEFAULT, fetch: f = globalThis.fetch, now = () => Math.floor(Date.now() / 1000), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = console.log, tries = 4 } = opts;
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

module.exports = { issueData, buildRequest, send, URL_DEFAULT };

if (require.main === module) {
  (async () => {
    const secret = process.env.OPENBOT_WEBHOOK_SECRET || '';
    if (!secret) { console.log('::notice::OPENBOT_WEBHOOK_SECRET is not set — nothing sent (phase 2 not switched on yet)'); return; }
    const data = issueData({ number: process.env.ISSUE_NUMBER, title: process.env.ISSUE_TITLE, labels: process.env.ISSUE_LABELS, url: process.env.ISSUE_URL });
    if (!data.labels.includes('from-app')) { console.log('no from-app label — nothing sent'); return; }
    const r = await send({ data, secret, url: process.env.OPENBOT_WEBHOOK_URL || URL_DEFAULT });
    if (!r.ok) process.exit(1);
  })().catch((e) => { console.error('failed: ' + String(e && e.message || e).slice(0, 200)); process.exit(1); });
}
