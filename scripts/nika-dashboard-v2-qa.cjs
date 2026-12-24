// V102.758 — Nika Dashboard Hybrid V2 (public/nika-dashboard-v2.js + public/nika-dashboard-v2.css).
// Verifies static wiring in admin.html, zero innerHTML / inline onclick in nika-dashboard-v2.js,
// pure data builders (Up next sorting/New filter, Profile edits grouping/classification/review+undo,
// 21-day Game Analytics + zero-day safety, Patch notes multi-game filter), AND full Playwright UI tests
// at 1440px, 768px, 390px, and 320px: touch targets >= 44px, zero horizontal overflow, Esc + outside/backdrop
// close with focus return, XSS resistance, Search jump, and >= 80% LINE quota warning badge.
//   node scripts/nika-dashboard-v2-qa.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const pub = path.join(__dirname, '..', 'public');
const admin = fs.readFileSync(path.join(pub, 'admin.html'), 'utf8');
const js = fs.readFileSync(path.join(pub, 'nika-dashboard-v2.js'), 'utf8');
const css = fs.readFileSync(path.join(pub, 'nika-dashboard-v2.css'), 'utf8');
const upNextJs = fs.readFileSync(path.join(pub, 'up-next.js'), 'utf8');

// 1. Static pins & security hygiene
const ver = (admin.match(/<title>Nika Admin \((V102\.\d+)\)<\/title>/) || [])[1];
assert.ok(ver, 'admin.html title carries V102.x');
assert.ok(admin.includes(`<link rel="stylesheet" href="nika-dashboard-v2.css?v=${ver}">`), 'CSS linked with title version');
assert.ok(admin.includes(`<script src="nika-dashboard-v2.js?v=${ver}"></script>`), 'JS linked with title version');
assert.ok(admin.includes('<div id="nika-dash-v2" class="lang-no-toggle"></div>'), '#nika-dash-v2 host has lang-no-toggle');
assert.ok(admin.indexOf('id="tab-sidequest"') < admin.indexOf('id="nika-dash-v2"') && admin.indexOf('id="nika-dash-v2"') < admin.indexOf('class="stat-chips"'), '#nika-dash-v2 sits at top of Dashboard tab');
assert.ok(/window\.nikaDashV2\.refresh\(\)/.test(admin), 'refreshed from quizzes onSnapshot');
assert.ok(/window\.nikaDashV2\.onLineQuota\(/.test(admin), 'wired to loadLineUsage');
assert.ok(!/\.innerHTML\s*=/.test(js), 'zero innerHTML assignments in nika-dashboard-v2.js (XSS guard)');
assert.ok(!/\bon(click|change|input|keyup|submit)\s*=/i.test(js), 'zero inline event handlers in nika-dashboard-v2.js');

const FIXED_NOW = Date.UTC(2026, 11, 14, 10, 0, 0); // 2026-12-14 17:00 BKK (crosses Nov->Dec in 21d window)
const DAY = 864e5;
const ts = (ms) => ({ toMillis: () => ms });

const FIX_USERS = [
  { id: 'u1', nickname: 'ฟ้า' },
  { id: 'u2', nickname: 'บีม' },
  { id: 'u3', nickname: 'ส้ม' },
  { id: 'u4', nickname: 'ต้น' },
];
const FIX_QUIZZES = [
  { id: 'q-live', title: 'จัดชั้นวางตามหมวด', isActive: true, targetGroup: 'งานร้าน' },
  { id: 'q-r1', title: 'CP200-S10 ยาลดกรด', isActive: false, targetGroup: 'เภสัช', lastLiveAt: ts(FIXED_NOW - 10 * DAY) },
  { id: 'q-r2', title: 'อ่านสัญลักษณ์บนกล่องยา', isActive: false, targetGroup: 'ความปลอดภัย' }, // never opened + has requests!
  { id: 'q-r3', title: 'คำศัพท์เกาหลีในร้านยา', isActive: false, targetGroup: 'ภาษา', lastLiveAt: ts(FIXED_NOW - 20 * DAY) },
  { id: 'q-r4', title: 'เตรียมพื้นที่รับสินค้า', isActive: false, targetGroup: 'งานร้าน' }, // never opened, 0 requests
  { id: 'q-xss', title: '<img src=x onerror=window.__xss=1>', isActive: false, targetGroup: 'ทดสอบ' },
];
const FIX_FEEDBACK = [
  { userId: 'u1', nextTopic: 'CP200-S10 ยาลดกรด', timestamp: ts(FIXED_NOW - 1000) },
  { userId: 'u2', nextTopic: 'CP200-S10 ยาลดกรด', timestamp: ts(FIXED_NOW - 2000) },
  { userId: 'u3', nextTopic: 'CP200-S10 ยาลดกรด', timestamp: ts(FIXED_NOW - 3000) },
  { userId: 'u1', nextTopic: 'อ่านสัญลักษณ์บนกล่องยา', timestamp: ts(FIXED_NOW - 4000) },
  { userId: 'u2', nextTopic: 'อ่านสัญลักษณ์บนกล่องยา', timestamp: ts(FIXED_NOW - 5000) },
  { userId: 'u1', nextTopic: 'ยาทาโรคผิวหนัง', timestamp: ts(FIXED_NOW - 6000) },
  { userId: 'u2', nextTopic: 'ยาทาโรคผิวหนัง', timestamp: ts(FIXED_NOW - 7000) },
  { userId: 'u3', nextTopic: 'ยาทาโรคผิวหนัง', timestamp: ts(FIXED_NOW - 8000) },
  { userId: 'u1', nextTopic: 'ภาษาจีนพื้นฐาน บทที่ 3', timestamp: ts(FIXED_NOW - 9000) },
  { userId: 'u2', nextTopic: 'จัดชั้นวางตามหมวด', timestamp: ts(FIXED_NOW - 10000) },
];
const FIX_LOGS = [
  { id: 'l1', at: ts(FIXED_NOW - 3600e3), userId: 'u1', targetName: 'ผู้เล่น ฟ้า <b>xss</b>', editorType: 'unknown', editorName: '', suspicious: true, reasons: ['unauthenticated'], changes: [{ field: 'displayName', before: 'ฟ้า', after: 'ฟ้าใส' }] },
  { id: 'l2', at: ts(FIXED_NOW - 2 * 3600e3), userId: 'u4', targetName: 'ผู้เล่น ต้น', editorType: 'admin', editorName: 'ADMIN', editorVerified: true, suspicious: false, reasons: [], changes: [{ field: 'group', before: 'A', after: 'B' }] },
  { id: 'l3', at: ts(FIXED_NOW - 3 * 3600e3), userId: 'u4', targetName: 'ตารางคะแนน', editorType: 'server', editorName: 'server', editorVerified: false, suspicious: false, reasons: [], changes: [{ field: 'rankDate', before: '13 ธ.ค.', after: '14 ธ.ค.' }] },
  { id: 'l4', at: ts(FIXED_NOW - 4 * 3600e3), userId: 'u3', targetName: 'ผู้เล่น ส้ม', editorType: 'line', editorName: 'ส้ม', editorVerified: true, suspicious: false, reasons: [], changes: [{ field: 'nickName', before: 'ส้ม', after: 'ส้มโอ' }] },
  // 3 repeated suspicious edits for u2 on day -1 -> must collapse into 1 grouped card!
  { id: 'l5a', at: ts(FIXED_NOW - DAY - 3000), userId: 'u2', targetName: 'ผู้เล่น บีม', editorType: 'anonymous', editorName: '', suspicious: true, reasons: ['anonymous-no-link'], changes: [{ field: 'pictureUrl', before: 'pic0', after: 'pic1' }] },
  { id: 'l5b', at: ts(FIXED_NOW - DAY - 2000), userId: 'u2', targetName: 'ผู้เล่น บีม', editorType: 'anonymous', editorName: '', suspicious: true, reasons: ['anonymous-no-link'], changes: [{ field: 'pictureUrl', before: 'pic1', after: 'pic2' }] },
  { id: 'l5c', at: ts(FIXED_NOW - DAY - 1000), userId: 'u2', targetName: 'ผู้เล่น บีม', editorType: 'anonymous', editorName: '', suspicious: true, reasons: ['anonymous-no-link'], changes: [{ field: 'pictureUrl', before: 'pic2', after: 'pic3' }] },
  // 45-day-old pending suspicious edit -> must be counted in "ค้างทั้งหมดทุกวัน" even when period = 7d!
  // Scheduled job (service account, pre-'server' tag) -> must be classed as system, never pending
  { id: 'l7', at: ts(FIXED_NOW - 5 * 3600e3), userId: 'u1', targetName: 'ผู้เล่น ฟ้า', editorUid: 'svc-job@example-proj.iam.gserviceaccount.com', editorType: 'unknown', editorName: '', suspicious: true, reasons: ['unauthenticated'], changes: [{ field: 'internHours', before: 10, after: 12 }] },
  { id: 'l6', at: ts(FIXED_NOW - 45 * DAY), userId: 'u3', targetName: 'บัญชี ส้ม', editorType: 'anonymous', editorName: '', suspicious: true, reasons: ['unverified-link'], changes: [{ field: 'phone', before: '081', after: '089' }] },
];
// quiz_attempts waiting for a human (fake names only). Oldest first: a1, a2, a3 ...
const FIX_PENDING_QUIZZES = [
  { id: 'a4', quizId: 'q-r3', userId: 'u4', displayName: 'ผู้ทดสอบ ดี', status: 'pending', timestamp: ts(FIXED_NOW - 2 * 3600e3) },
  { id: 'a1', quizId: 'q-r1', userId: 'u1', displayName: 'ผู้ทดสอบ เอ', status: 'pending', timestamp: ts(FIXED_NOW - 6 * 3600e3) },
  { id: 'a2', quizId: 'q-r2', userId: 'u2', displayName: 'ผู้ทดสอบ บี', status: 'requesting', isPractice: true, timestamp: ts(FIXED_NOW - 5 * 3600e3) },
  { id: 'a3', quizId: 'q-live', userId: 'u3', displayName: '<img src=x onerror=window.__xss2=1>', status: 'pending', timestamp: ts(FIXED_NOW - 4 * 3600e3) },
  { id: 'a5', quizId: 'q-r3', userId: 'u1', displayName: 'ผู้ทดสอบ อี', status: 'pending', timestamp: ts(FIXED_NOW - 3600e3) },
  { id: 'a6', quizId: 'q-r3', userId: 'u2', displayName: 'ผู้ทดสอบ เอฟ', status: 'pending', timestamp: ts(FIXED_NOW - 1800e3) },
  { id: 'a7', quizId: 'q-r3', userId: 'u3', displayName: '', status: 'pending', timestamp: ts(FIXED_NOW - 600e3) },
];
const FIX_PLAYS = [
  { userId: 'u1', game: 'count', sec: 600, rounds: [120, 480], endedAt: FIXED_NOW - 1000 }, // today: 10 min
  { userId: 'u2', game: 'count', sec: 900, rounds: [300, 600], endedAt: FIXED_NOW - 2 * DAY }, // 15 min
  { userId: 'u1', game: 'fume', sec: 1200, rounds: [600, 600], endedAt: FIXED_NOW - 1000 }, // today: 20 min
  { userId: 'u3', game: 'fume', sec: 300, rounds: [300], endedAt: FIXED_NOW - 18 * DAY }, // crosses into Nov!
  { userId: 'u2', game: 'grid', sec: 600, rounds: [600], endedAt: FIXED_NOW - 5 * DAY },
  // tide has 0 plays -> tests zero-day chart safety (no NaN)
];
const FIX_NOTES = {
  count: { v: 'v2.4', notes: [{ date: '2026-12-12', v: 'v2.4', title: 'คำถามทบทวนรายสัปดาห์', th: 'เพิ่มคำถามแบบเติมช่องว่าง <b>safe</b>', pr: 2660 }] },
  fume: { v: 'v1.8', notes: [{ date: '2026-12-08', v: 'v1.8', title: 'ปรับตัวจับเวลา', th: 'ขยายเวลาด่าน 4 เป็น 90 วินาที', pr: 2655 }] },
  grid: { v: 'v1.2', notes: [{ date: '2025-12-30', v: 'v1.2', title: 'สีสำหรับตาบอดสี', th: 'เพิ่มชุดสีทางเลือกสำหรับผู้เล่น', pr: 2400 }] },
};
const FIX_ZINE = [
  { id: 'z1', no: 13, group: 'CP200', month: '2026-12', headline: 'ศัพท์ร้านยา 3 ภาษา', published: false, updatedAt: ts(FIXED_NOW - DAY), readers: [] },
  { id: 'z2', no: 12, group: 'CP200', month: '2026-11', headline: 'ยาเย็นต้องรู้', published: true, publishedAt: ts(FIXED_NOW - 7 * DAY), readers: ['u1', 'u2', 'u3'] },
];

(async () => {
  const browser = await chromium.launch();
  try {
    const toolbar = admin.slice(admin.indexOf('<div class="flex-between" id="nika-header"'), admin.indexOf('<!-- Old tab-works'))
      .replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').replace(/(<span id="admin-email"[^>]*>)[^<]*/, '$1Demo')
      .replace(/(<span id="admin-version-badge"[^>]*>)[^<]*/, '$1' + ver);
    const quickDraft = admin.match(/<button [^>]*id="ndv2-create-btn"[\s\S]*?<\/button>/)[0];
    const htmlShell = `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nika Admin (${ver})</title><style>body{margin:0;background:#f1f5f9}</style><style>${css}</style></head><body>${toolbar}<div id="createMenuModal" style="display:none">${quickDraft}</div><div id="tab-sidequest" class="active"><div id="nika-dash-v2" class="lang-no-toggle"></div><div id="upnext-card" hidden></div><div id="gt-admin" hidden></div><div id="pcl-admin" hidden></div><div id="line-usage-pop" hidden><div id="line-usage-panel">LINE POP</div></div></div></body></html>`;

    const setupPage = async (vw, quotaUsed, requests = FIX_FEEDBACK) => {
      const page = await browser.newPage({ viewport: vw });
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto('about:blank');
      await page.setContent(htmlShell);
      await page.addScriptTag({ content: admin.match(/function openCreateMenu\(\) \{[\s\S]*?function createMenuPick\(action\) \{[\s\S]*?\n        \}/)[0] });
      await page.evaluate(() => {
        window.loadInternTheme = () => {};
        window.switchTab = id => document.getElementById('tab-sidequest').classList.toggle('active', id === 'tab-sidequest');
      });
      await page.addScriptTag({ content: upNextJs });
      await page.addScriptTag({ content: js });
      await page.evaluate(({ now, users, quizzes, feedback, logs, plays, notes, zine, qUsed, pq }) => {
        const hy = (o) => {
          const r = Object.assign({}, o);
          ['at', 'lastLiveAt', 'timestamp', 'updatedAt', 'publishedAt'].forEach((k) => {
            if (r[k] && typeof r[k].ms === 'number') { const m = r[k].ms; r[k] = { toMillis: () => m }; }
          });
          return r;
        };
        window.__calls = [];
        window.__metaWrites = [];
        window.usersData = users;
        window.quizzesData = quizzes.map(hy);
        window.reviewQuiz = (id) => window.__calls.push(['reviewQuiz', id]);
        window.openQuickReview = (t) => window.__calls.push(['openQuickReview', t]);
        window.toggleQuizStatus = (id, cur) => window.__calls.push(['toggleQuizStatus', id, cur]);
        window.openQuizModal = (id) => { window.__calls.push(['openQuizModal', id || null]); return Promise.resolve(); };
        window.switchTab = (t) => window.__calls.push(['switchTab', t]);
        window.toggleLineUsagePop = () => {
          const pop = document.getElementById('line-usage-pop');
          pop.hidden = !pop.hidden;
          window.__calls.push(['toggleLineUsagePop', !pop.hidden]);
        };
        // Seed upNext internal feedback via fake db
        const fbDocs = feedback.map((f, i) => ({ id: 'f' + i, data: () => hy(f) }));
        window.db = {
          collection: (name) => {
            if (name === 'quiz_feedback') return { orderBy: () => ({ limit: () => ({ get: () => Promise.resolve({ docs: fbDocs }) }) }) };
            if (name === '_meta') return { doc: (id) => ({ get: () => Promise.resolve({ exists: false }), set: (d) => { window.__metaWrites.push([id, d]); return Promise.resolve(); } }) };
            return {
              orderBy: () => ({ limit: () => ({ get: () => Promise.resolve({ docs: [] }) }) }),
              where: () => ({ orderBy: () => ({ limit: () => ({ get: () => Promise.resolve({ docs: [] }) }) }), get: () => Promise.resolve({ docs: [] }) }),
              limit: () => ({ get: () => Promise.resolve({ docs: [] }) }),
            };
          }
        };
        window.upNext.refresh();
        window.nikaDashV2._setTestClock(now);
        window.nikaDashV2._setTestData({
          drafts: [],
          reviewedMap: {},
          profileLogs: logs.map(hy),
          plays,
          notesJson: notes,
          zineIssues: zine.map(hy),
          pendingQuizzes: pq.map(hy),
          lineQuota: {
            shown: qUsed, cap: 300, total: Math.min(qUsed, 220), apiFresh: true,
            api: { limit: 300, used: qUsed, tier: qUsed >= 240 ? 'watch' : 'ok', projected: 320, runOutDay: 28 },
            byTag: { notifyQuizDigest: 118, notifyQuizSubmitted: 42, notifyAdminOnNewCase: 16 },
            month: '2026-12'
          }
        });
      }, {
        now: FIXED_NOW,
        users: FIX_USERS,
        quizzes: FIX_QUIZZES.map((q) => Object.assign({}, q, q.lastLiveAt ? { lastLiveAt: { ms: q.lastLiveAt.toMillis() } } : {})),
        feedback: requests.map((f) => Object.assign({}, f, { timestamp: { ms: f.timestamp.toMillis() } })),
        logs: FIX_LOGS.map((l) => Object.assign({}, l, { at: { ms: l.at.toMillis() } })),
        plays: FIX_PLAYS,
        notes: FIX_NOTES,
        zine: FIX_ZINE.map((z) => Object.assign({}, z, z.updatedAt ? { updatedAt: { ms: z.updatedAt.toMillis() } } : {}, z.publishedAt ? { publishedAt: { ms: z.publishedAt.toMillis() } } : {})),
        qUsed: quotaUsed,
        pq: FIX_PENDING_QUIZZES.map((a) => Object.assign({}, a, { timestamp: { ms: a.timestamp.toMillis() } }))
      });
      await page.waitForTimeout(120);
      return { page, errs };
    };

    // === 1. Desktop 1440px full functional verification ===
    const { page, errs } = await setupPage({ width: 1440, height: 900 }, 246); // 82% -> triggers >=80% warning!
    // XSS check
    assert.equal(await page.evaluate(() => window.__xss), undefined, 'XSS payload in quiz title did not execute');
    // 6 Metric cards (quiz review first)
    const metrics = await page.$$eval('#ndv2-metrics .ndv2-metric', (bs) => bs.map((b) => [b.querySelector('.m-top').textContent.trim(), b.querySelector('.m-val').textContent.trim()]));
    assert.equal(metrics.length, 6, '6 metric cards rendered');
    assert.ok(metrics[0][0].includes('ควิซรอตรวจ') && metrics[0][1] === '7', 'KPI #1 = quizzes waiting for review (7): ' + metrics[0]);
    assert.equal(metrics[1][1], '5', 'ready count = 5 (4 ready + 1 xss ready)');
    assert.equal(metrics[2][1], '2', 'toCreate = 2 unmatched requested topics');
    assert.ok(metrics[3][0].includes('แก้โปรไฟล์รอตรวจ'), 'profile KPI says what it counts: ' + metrics[3][0]);
    assert.equal(metrics[3][1], '3', 'pending all days = 3 grouped suspicious cards (l1 + grouped l5a/b/c + 45d-old l6); service-account l7 NOT counted');
    assert.equal(metrics[4][1], '30', 'today minutes = 10 + 20 = 30');
    assert.equal(metrics[5][1], '82%', 'LINE quota % = 82%');

    // Quiz review panel: count, oldest first, sender + quiz title, review / request buttons, overflow row
    assert.equal(await page.evaluate(() => window.__xss2), undefined, 'XSS payload in sender name did not execute');
    assert.equal(await page.$eval('#ndv2-quizrev', (e) => e.hidden), false, 'quiz panel shown when attempts wait');
    assert.equal(await page.$eval('#ndv2-quizrev-count', (e) => e.textContent.trim()), '7', 'quiz panel count = 7');
    const qrows = await page.$$eval('#ndv2-quizrev-list li.ndv2-q', (lis) => lis.map((li) => ({
      title: li.querySelector('.ndv2-q-title').textContent,
      meta: li.querySelector('.ndv2-q-meta').textContent,
      btn: li.querySelector('button').textContent,
      id: li.querySelector('button').dataset.attempt,
    })));
    assert.deepEqual(qrows.map((r) => r.id), ['a1', 'a2', 'a3', 'a4', 'a5'], 'max 5 rows, oldest first');
    assert.equal(qrows[0].title, 'CP200-S10 ยาลดกรด', 'row shows quiz title');
    assert.ok(qrows[0].meta.includes('ผู้ทดสอบ เอ') && qrows[0].meta.includes('รอให้คะแนน'), 'row shows sender + status: ' + qrows[0].meta);
    assert.ok(qrows[1].meta.includes('ขอสอบจริง') && qrows[1].btn.includes('ดูคำขอ'), 'requesting row opens the request table: ' + JSON.stringify(qrows[1]));
    assert.ok(qrows[0].btn.includes('ตรวจ'), 'pending row has a review button');
    assert.ok(qrows[2].meta.includes('<img src=x'), 'sender name rendered as text, not HTML');
    assert.match(await page.$eval('#ndv2-quizrev-list li.ndv2-more-row', (e) => e.textContent), /ดูอีก 2 รายการในตารางตรวจ/, 'overflow row links to the full table');
    await page.click('#ndv2-quizrev-list button[data-attempt="a1"]');
    await page.click('#ndv2-quizrev-list button[data-attempt="a2"]');
    await page.click('#ndv2-quizrev-all');
    assert.deepEqual(await page.evaluate(() => window.__calls.filter((c) => c[0] === 'reviewQuiz' || c[0] === 'openQuickReview')),
      [['reviewQuiz', 'a1'], ['openQuickReview', 'quiz'], ['openQuickReview', 'quiz']], 'ตรวจ -> reviewQuiz(id); ดูคำขอ / ทั้งหมด -> openQuickReview(quiz)');

    // V102.794: case files waiting to be covered — one row per file, oldest first; read, fresh reading, reviewed and file-less cases stay out
    assert.equal(await page.$eval('#ndv2-cover', (e) => e.hidden), true, 'no files waiting: no panel');
    await page.evaluate((now) => {
      const at = (h) => ({ toMillis: () => now - h * 3600e3 }), f = (n) => ({ path: 'case-files/u1/' + n, size: 1468006 });
      window.caseFileReview = { cover: (c) => window.__calls.push(['cover', c.id]) };
      window.nikaDashV2.onCases([
        { id: 'new', caseId: 'QA-2', displayName: 'ผู้ทดสอบ บี', status: 'pending', timestamp: at(1), caseFile: f('b.jpg') },
        { id: 'old', caseId: 'QA-1', displayName: '<img src=x onerror=window.__xss3=1>', timestamp: at(9), caseFile: f('a.pdf'), caseFileRead: { status: 'failed' } },
        { id: 'stuck', caseId: 'QA-3', displayName: 'ผู้ทดสอบ ซี', status: 'pending', timestamp: at(5), caseFile: f('c.pdf'), caseFileRead: { status: 'reading', at: at(1) } },
        { id: 'split1', caseId: 'QA-4 · 1/2', displayName: 'ผู้ทดสอบ ดี', status: 'pending', timestamp: at(4), caseFile: f('d.pdf'), caseGroup: { base: 'QA-4' }, caseFileRead: { status: 'failed' } },
        { id: 'split2', caseId: 'QA-4 · 2/2', displayName: 'ผู้ทดสอบ ดี', status: 'pending', timestamp: at(4), caseFile: f('d.pdf'), caseGroup: { base: 'QA-4' }, caseFileRead: { status: 'failed' } },
        { id: 'done', status: 'pending', timestamp: at(2), caseFile: f('e.pdf'), caseFileRead: { status: 'done' } },
        { id: 'busy', status: 'pending', timestamp: at(2), caseFile: f('g.pdf'), caseFileRead: { status: 'reading', at: at(0.01) } },
        { id: 'rev', status: 'reviewed', timestamp: at(2), caseFile: f('h.pdf') },
        { id: 'nofile', status: 'pending', timestamp: at(2) },
      ]);
    }, FIXED_NOW);
    assert.equal(await page.$eval('#ndv2-cover-count', (e) => e.textContent), '4', 'four files wait');
    const coverRows = await page.$$eval('#ndv2-cover-list li', (lis) => lis.map((li) => [li.querySelector('button').dataset.cover, li.querySelector('.ndv2-q-title').textContent, li.querySelector('.ndv2-q-meta').textContent]));
    assert.deepEqual(coverRows.map((r) => r[0]), ['old', 'stuck', 'split1', 'new'], 'oldest first, one row per file');
    assert.ok(coverRows[2][1] === 'เคส QA-4' && /PDF 1\.4 MB/.test(coverRows[0][2]) && /อ่านไม่สำเร็จ/.test(coverRows[0][2]) && /รูป 1\.4 MB/.test(coverRows[3][2]), JSON.stringify(coverRows));
    assert.equal(await page.evaluate(() => window.__xss3), undefined, 'sender name is text');
    await page.click('#ndv2-cover-list button[data-cover="new"]');
    assert.deepEqual(await page.evaluate(() => window.__calls.filter((c) => c[0] === 'cover')), [['cover', 'new']]);
    if (process.env.SHOT) { await page.evaluate(() => { document.querySelector('#ndv2-cover-list .ndv2-chip.c-req').lastChild.textContent = 'ผู้ทดสอบ เอ'; }); await page.locator('#ndv2-cover').screenshot({ path: path.join(process.env.SHOT, 'dashboard-cover-queue.png') }); }

    // LINE quota >= 80% warning badges (desktop nav + mobile menu)
    assert.equal(await page.$eval('#ndv2-nav-badge', (e) => e.hidden), false, 'nav warning badge visible at 82%');
    assert.equal(await page.$eval('#ndv2-menu-badge', (e) => e.hidden), false, 'mobile menu warning badge visible at 82%');
    assert.ok(await page.$eval('#ndv2-quota-breakdown', (e) => e.textContent.includes('ส่งนอกระบบ / OA Manager')), 'OA Manager drift row shown');

    // V102.801 (owner): Patch notes and LINE quota start folded — the head keeps the short facts, which the open card says itself
    const pq = () => page.evaluate(() => { const v = (id) => !!document.getElementById(id).offsetParent, x = (id) => document.getElementById(id).getAttribute('aria-expanded'); return { patch: [v('ndv2-patch-list'), x('ndv2-patch-fold'), v('ndv2-patch-latest'), v('ndv2-patch-game')], quota: [v('ndv2-quota-body'), x('ndv2-quota-fold'), v('ndv2-quota-sum'), v('ndv2-quota-reset')] }; });
    const FOLDED = [false, 'false', true, true], OPEN = [true, 'true', false, true];
    assert.deepEqual(await pq(), { patch: FOLDED, quota: FOLDED }, 'both are folded on load, the short facts show');
    assert.match(await page.textContent('#ndv2-patch-latest'), /^ล่าสุด \d+ \S+ \d\d$/);
    assert.equal(await page.textContent('#ndv2-quota-sum'), '⚠️ 246/300 (82%)', 'use on the folded head, ⚠️ from 80%');
    assert.equal(await page.textContent('#ndv2-patch-fold') + '|' + await page.textContent('#ndv2-quota-fold'), 'เปิด Patch notes|เปิด โควตาข้อความ LINE');
    await page.click('#ndv2-patch-fold'); await page.click('#ndv2-quota-fold');
    assert.deepEqual(await pq(), { patch: OPEN, quota: OPEN }, 'the fold buttons open them; no number twice');
    await page.click('#ndv2-patch-list details:nth-of-type(2) > summary'); await page.click('#ndv2-patch-fold'); await page.click('#ndv2-patch-fold');
    assert.equal(await page.$eval('#ndv2-patch-list details:nth-of-type(2)', (d) => d.open), true, 'an open note stays open through a fold');
    await page.evaluate(() => window.nikaDashV2._setTestData({}));
    assert.deepEqual(await pq(), { patch: OPEN, quota: OPEN }, 'new data does not fold them');
    await page.click('#ndv2-patch-fold'); await page.click('#ndv2-quota-fold');
    assert.deepEqual(await pq(), { patch: FOLDED, quota: FOLDED }, 'and they fold again');
    await page.selectOption('#ndv2-patch-game', { index: 1 }); assert.deepEqual((await pq()).patch.slice(0, 2), [true, 'true'], 'a game pick opens Patch notes');
    await page.selectOption('#ndv2-patch-game', 'all'); await page.click('#ndv2-patch-fold');
    for (const go of ['#ndv2-metrics .ndv2-metric:nth-child(6)', '#nika-line']) {
      await page.evaluate((s) => document.querySelector(s).click(), go);
      assert.deepEqual([(await pq()).quota, await page.evaluate(() => document.activeElement.id)], [OPEN, 'ndv2-quota-h'], go + ' opens LINE quota');
      await page.click('#ndv2-quota-fold');
    }

    // V102.775 (owner): Up next starts folded — the head keeps the counts, the fold button opens and closes the list, a filter tap opens it
    const fold = () => page.evaluate(() => ({ hidden: document.getElementById('ndv2-upnext-body').hidden, shown: !!document.getElementById('ndv2-queue').offsetParent, exp: document.getElementById('ndv2-upnext-fold').getAttribute('aria-expanded'), count: document.querySelector('#ndv2-queue-filters [data-count="all"]').textContent }));
    let fd = await fold();
    assert.deepEqual([fd.hidden, fd.shown, fd.exp], [true, false, 'false'], 'Up next is folded on load');
    assert.ok(Number(fd.count) > 0, 'the folded head still shows the count');
    await page.click('#ndv2-upnext-fold'); fd = await fold();
    assert.deepEqual([fd.hidden, fd.shown, fd.exp], [false, true, 'true'], 'the fold button opens it');
    await page.click('#ndv2-upnext-fold'); fd = await fold();
    assert.deepEqual([fd.hidden, fd.exp], [true, 'false'], 'and folds it again');
    await page.click('#ndv2-queue-filters button[data-filter="all"]'); fd = await fold();
    assert.deepEqual([fd.hidden, fd.shown], [false, true], 'a filter tap opens the list');

    // Up next: ready quizzes first, New tab includes never-opened WITH requests!
    const upAll = await page.$$eval('#ndv2-queue .ndv2-q', (lis) => lis.map((li) => ({
      title: li.querySelector('.ndv2-q-title').textContent,
      ready: li.classList.contains('is-ready'),
      chips: [...li.querySelectorAll('.ndv2-chip')].map((c) => c.textContent.trim())
    })));
    assert.ok(upAll.slice(0, 5).every((x) => x.ready), 'all ready quizzes sorted on top');
    assert.equal(upAll[0].title, 'CP200-S10 ยาลดกรด', 'highest-requested ready quiz is #1');
    assert.equal(upAll[1].title, 'อ่านสัญลักษณ์บนกล่องยา', 'second highest-requested ready quiz is #2');
    // Check "ยังไม่เคยเปิด" tab includes 'อ่านสัญลักษณ์บนกล่องยา' even though it has 2 requests!
    await page.click('#ndv2-queue-filters button[data-filter="new"]');
    const newTitles = await page.$$eval('#ndv2-queue .ndv2-q-title', (xs) => xs.map((x) => x.textContent));
    assert.ok(newTitles.includes('อ่านสัญลักษณ์บนกล่องยา'), 'New tab does NOT drop never-opened quiz that has requests');
    assert.ok(newTitles.includes('เตรียมพื้นที่รับสินค้า'), 'New tab includes never-opened quiz with 0 requests');
    await page.click('#ndv2-queue-filters button[data-filter="all"]');

    // Create dialog: duplicate rejected, matching create topic converts to draft, new draft searchable!
    await page.click('#btn-create');
    await page.click('#ndv2-create-btn');
    await page.fill('#ndv2-create-title', 'CP200-S10 ยาลดกรด');
    await page.click('#ndv2-create-form button[type="submit"]');
    assert.match(await page.$eval('#ndv2-create-err', (e) => e.textContent), /มีควิซชื่อนี้อยู่แล้ว/, 'duplicate quiz blocked');
    await page.fill('#ndv2-create-title', 'ยาทาโรคผิวหนัง');
    await page.click('#ndv2-create-form button[type="submit"]');
    assert.equal(await page.$eval('#ndv2-dlg-create', (d) => d.open), false, 'create dialog closed after binding draft');
    assert.ok(await page.$eval('#ndv2-queue', (u) => u.textContent.includes('ร่าง (ในเครื่อง)')), 'bound topic now shows draft chip');

    // One requested topic now has a draft. The other still needs creation.
    const createCard = '#ndv2-metrics .ndv2-metric:has-text("รอสร้าง")';
    const createFilter = '#ndv2-queue-filters button[data-filter="create"]';
    const queueActions = '#ndv2-queue .ndv2-q button[data-act]';
    await page.click(createCard);
    assert.deepEqual(await page.$$eval(queueActions, bs => bs.map(b => b.dataset.act)), ['draft', 'create'],
      'รอสร้าง shows only drafts and unmatched topics, most requested first');
    assert.equal(await page.textContent(createCard + ' .m-val'), '2');
    assert.equal(await page.textContent(createFilter + ' .n'), '2');
    assert.equal(await page.getAttribute(createFilter, 'aria-pressed'), 'true');
    assert.equal(await page.locator('#ndv2-queue-filters [aria-pressed="true"]').count(), 1);
    await page.click('#ndv2-queue button[data-act="create"]');
    await page.click('#ndv2-create-form button[type="submit"]');
    assert.deepEqual(await page.$$eval(queueActions, bs => bs.map(b => b.dataset.act)), ['draft', 'draft'],
      'saving a draft keeps the selected รอสร้าง filter');
    await page.click('#ndv2-queue-filters button[data-filter="all"]');
    assert.equal(await page.locator(queueActions).first().getAttribute('data-act'), 'ready');

    // Open quiz confirm calls real toggleQuizStatus
    await page.click('#ndv2-queue .ndv2-q.is-ready button[data-act="ready"]');
    assert.equal(await page.$eval('#ndv2-dlg-open', (d) => d.open), true, 'open confirm dialog opens');
    await page.click('#ndv2-open-confirm');
    assert.deepEqual(await page.evaluate(() => window.__calls.filter((c) => c[0] === 'toggleQuizStatus')), [['toggleQuizStatus', 'q-r1', false]], 'confirm calls toggleQuizStatus(id, false)');

    // Profile edits: grouped repeated edits, 3+ actor categories, all-days count + shortcut, review + auto-collapse + undo + period hides notice
    // V102.782 (owner): the panel starts folded — the head (title, period) stays; the fold button opens and closes the body
    const rfold = () => page.evaluate(() => ({ hidden: document.getElementById('ndv2-review-body').hidden, shown: !!document.getElementById('ndv2-count-box').offsetParent, exp: document.getElementById('ndv2-review-fold').getAttribute('aria-expanded'), head: !!document.getElementById('ndv2-period').offsetParent }));
    assert.deepEqual(await rfold(), { hidden: true, shown: false, exp: 'false', head: true }, 'profile edits are folded on load');
    await page.click('#ndv2-review-fold');
    assert.deepEqual(await rfold(), { hidden: false, shown: true, exp: 'true', head: true }, 'the fold button opens profile edits');
    await page.click('#ndv2-review-fold');
    assert.equal((await rfold()).hidden, true, 'and folds them again');
    await page.selectOption('#ndv2-period', '30'); assert.equal((await rfold()).hidden, false, 'a period pick opens them');
    await page.selectOption('#ndv2-period', '7');
    const countBoxText = await page.$eval('#ndv2-count-box', (e) => e.textContent);
    assert.ok(countBoxText.includes('2 รายการ') && countBoxText.includes('3 รายการ') && countBoxText.includes('ดูทุกวัน'), 'shows 7d pending (2) AND all-days pending (3) + shortcut: ' + countBoxText);
    const pendingCards = await page.$$eval('#ndv2-list-pending details.ndv2-change', (ds) => ds.map((d) => d.querySelector('summary').textContent));
    assert.equal(pendingCards.length, 2, '3 repeated edits of u2 collapsed into 1 card (+ l1 = 2 in 7d)');
    assert.ok(pendingCards.some((t) => t.includes('แก้ซ้ำ 3 ครั้ง')), 'repeated edit badge shows 3x');
    // Verified section has human + system + owner (3 items)
    assert.match(await page.$eval('#ndv2-verified-label', (e) => e.textContent), /\(4\)/, 'verified collapsible holds admin + server + verified LINE + service-account job');
    // Expand first pending card, mark reviewed -> auto-collapses, shows notice, writes _meta
    await page.click('#ndv2-list-pending details.ndv2-change:first-child > summary');
    assert.equal(await page.$eval('#ndv2-list-pending details.ndv2-change:first-child', (d) => d.open), true);
    await page.click('#ndv2-list-pending details.ndv2-change:first-child button[data-review]');
    assert.equal(await page.$eval('#ndv2-pending-chip', (e) => e.textContent), '1', 'pending decremented to 1');
    assert.equal(await page.$eval('#ndv2-reviewed-chip', (e) => e.textContent), '1', 'reviewed incremented to 1');
    assert.equal(await page.$eval('#ndv2-list-reviewed details.ndv2-change:first-child', (d) => d.open), false, 'auto-collapsed after review');
    assert.equal(await page.$eval('#ndv2-review-notice', (e) => e.hidden), false, 'notice bar shown');
    assert.ok((await page.evaluate(() => window.__metaWrites.length)) >= 1, 'persisted review to _meta/profile_log_reviews');
    // Undo via notice bar
    await page.click('#ndv2-undo-last');
    assert.equal(await page.$eval('#ndv2-pending-chip', (e) => e.textContent), '2', 'undo restored pending count');
    // Review again, then change period -> notice bar hides automatically!
    await page.click('#ndv2-list-pending details.ndv2-change:first-child > summary');
    await page.click('#ndv2-list-pending details.ndv2-change:first-child button[data-review]');
    await page.selectOption('#ndv2-period', 'all');
    assert.equal(await page.$eval('#ndv2-review-notice', (e) => e.hidden), true, 'changing period hides notice bar');
    assert.equal(await page.$eval('#ndv2-pending-chip', (e) => e.textContent), '2', 'all days shows remaining 2 pending (including 45d-old)');

    // V102.778 (owner): game stats start folded — the head (title, sort, Patch notes, per-person) stays, the fold button opens and closes the table + chart
    const gfold = () => page.evaluate(() => ({ hidden: document.getElementById('ndv2-an-body').hidden, shown: !!document.getElementById('ndv2-game-rows').offsetParent, exp: document.getElementById('ndv2-an-fold').getAttribute('aria-expanded'), head: !!document.getElementById('ndv2-sort-btns').offsetParent }));
    assert.deepEqual(await gfold(), { hidden: true, shown: false, exp: 'false', head: true }, 'game stats are folded on load');
    await page.click('#ndv2-an-fold');
    assert.deepEqual(await gfold(), { hidden: false, shown: true, exp: 'true', head: true }, 'the fold button opens game stats');
    await page.click('#ndv2-an-fold');
    assert.equal((await gfold()).hidden, true, 'and folds them again; a sort tap (below) opens them');
    // Game Analytics: sort toggle, unique players total, 0-play game has no NaN
    assert.equal(await page.$eval('#ndv2-t-players', (e) => e.textContent), '3', 'unique players across games = 3 (u1, u2, u3)');
    assert.ok(await page.$eval('#ndv2-game-rows tr:first-child', (r) => r.textContent.includes('Count Fast') || r.textContent.includes('Fume Hall')), 'top game by minutes');
    await page.click('#ndv2-sort-btns button[data-sort="rounds"]');
    assert.equal(await page.$eval('#ndv2-sort-btns button[data-sort="rounds"]', (b) => b.getAttribute('aria-pressed')), 'true');
    // Select 0-play game (Tide Vault) -> verify expand button + zero NaN and empty chart note
    if (await page.$eval('#ndv2-games-more', (b) => !b.hidden)) await page.click('#ndv2-games-more');
    await page.click('#ndv2-game-rows button[data-game="tide"]');
    // Contrast guard: primary/violet buttons keep white text
    const btnColors = await page.evaluate(() => ({
      primary: getComputedStyle(document.getElementById('btn-create')).color,
      violet: getComputedStyle(document.querySelector('#ndv2-queue .ndv2-btn.violet')).color,
    }));
    assert.deepEqual(btnColors, { primary: 'rgb(255, 255, 255)', violet: 'rgb(255, 255, 255)' }, 'primary/violet buttons keep white text');
    const chartCheck = await page.evaluate(() => {
      const hs = [...document.querySelectorAll('#ndv2-bars .ndv2-bar')].map((b) => b.style.height);
      return { hasNaN: hs.some((h) => /NaN/.test(h)), note: document.getElementById('ndv2-chart-note').textContent, xCount: document.querySelectorAll('#ndv2-xlabels span').length };
    });
    assert.equal(chartCheck.hasNaN, false, '0-play game chart has zero NaN');
    assert.match(chartCheck.note, /ยังไม่มีการเล่น/, '0-play game shows friendly empty note');
    assert.equal(chartCheck.xCount, 21, '21 x-axis slots');

    // Patch notes: "ทุกเกม" + Buddhist year พ.ศ. + Search opens ONLY chosen patch!
    assert.equal(await page.$eval('#ndv2-patch-game', (s) => s.value), 'all', 'patch filter defaults to ทุกเกม');
    assert.ok(await page.$eval('#ndv2-patch-list', (e) => e.textContent.includes('พ.ศ. 2569') && e.textContent.includes('พ.ศ. 2568')), 'shows Thai BE year');

    // Search: find a patch by body text, jump -> opens ONLY that patch!
    await page.click('#ndv2-search-btn');
    await page.fill('#ndv2-search-input', 'ตาบอดสี');
    await page.waitForSelector('#ndv2-search-results button');
    await page.click('#ndv2-search-results button');
    assert.equal(await page.$eval('#ndv2-dlg-search', (d) => d.open), false, 'search dialog closed on jump');
    const openPatches = await page.$$eval('#ndv2-patch-list details.ndv2-patch', (ds) => ds.filter((d) => d.open).map((d) => d.textContent));
    assert.equal(openPatches.length, 1, 'Search opens ONLY the selected patch note');
    assert.ok(openPatches[0].includes('ตาบอดสี'));
    assert.deepEqual((await pq()).patch, OPEN, 'the search hit opened the folded card');

    // Esc closes dialog and returns focus to opener!
    await page.click('#ndv2-search-btn');
    await page.keyboard.press('Escape');
    assert.equal(await page.$eval('#ndv2-dlg-search', (d) => d.open), false, 'Esc closed dialog');
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'ndv2-search-btn', 'focus returned to search button after Esc');

    // No Zine card with issues loaded (owner 2026-12-23); Search still finds an issue and opens it in the Zine tab
    assert.equal(await page.$$eval('[id^="ndv2-zine"]', (xs) => xs.length), 0, 'no Zine card on the Dashboard');
    assert.ok(await page.$('.tab-nav .tab-btn[onclick*="tab-zine"]'), 'the Zine tab stays');
    const zineGo = await page.evaluate(async () => {
      const calls = [], keep = [window.switchTab, window.zineSetGroup, window.zineSetMonth];
      window.switchTab = (t) => calls.push(t); window.zineSetGroup = (g) => calls.push(g); window.zineSetMonth = (m) => calls.push(m);
      document.getElementById('ndv2-search-btn').click();
      const i = document.getElementById('ndv2-search-input'); i.value = 'ยาเย็นต้องรู้'; i.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 400));
      document.querySelector('#ndv2-search-results button').click();
      [window.switchTab, window.zineSetGroup, window.zineSetMonth] = keep;
      return calls;
    });
    assert.deepEqual(zineGo, ['tab-zine', 'CP200', '2026-11'], 'Search opens the issue in the Zine tab');
    // 1440px (<1600px): shell expands beyond 1200px, keeps 2-column layout (Up next | Profile, full-width Analytics, Patch | Quota)
    const lay1440 = await page.evaluate(() => {
      const r = (id) => document.getElementById(id).getBoundingClientRect();
      return {
        shellW: Math.round(document.querySelector('.ndv2-shell').getBoundingClientRect().width),
        up: r('ndv2-upnext'), rev: r('ndv2-review'), an: r('ndv2-analytics'), pat: r('ndv2-patches'), quo: r('ndv2-quota'),
      };
    });
    assert.ok(lay1440.shellW > 1300 && lay1440.shellW <= 1440, '1440px shell uses wider container: ' + lay1440.shellW);
    assert.ok(lay1440.rev.left > lay1440.up.right - 2 && Math.abs(lay1440.rev.top - lay1440.up.top) < 4, '1440px: Up next & Profile edits side by side');
    assert.ok(lay1440.an.top >= Math.min(lay1440.up.bottom, lay1440.rev.bottom) && lay1440.an.width > lay1440.up.width * 1.6, '1440px: Analytics spans full width below row 1');
    assert.ok(lay1440.quo.left > lay1440.pat.right - 2 && Math.abs(lay1440.quo.top - lay1440.pat.top) < 4, '1440px: Patch left, LINE Quota right, tops level');
    // Empty quiz queue hides the panel, KPI turns 0
    await page.evaluate(() => window.nikaDashV2._setTestData({ pendingQuizzes: [] }));
    assert.equal(await page.$eval('#ndv2-quizrev', (e) => e.hidden), true, 'quiz panel hidden when nothing waits');
    assert.equal(await page.$eval('#ndv2-metrics .ndv2-metric:first-child .m-val', (e) => e.textContent.trim()), '0', 'quiz KPI = 0 when empty');
    assert.deepEqual(errs, [], 'zero page errors on desktop');
    await page.close();

    const empty = await setupPage({ width: 390, height: 844 }, 250, []);
    await empty.page.click(createCard);
    assert.equal(await empty.page.textContent(createCard + ' .m-val'), '0');
    assert.match(await empty.page.textContent('#ndv2-queue .ndv2-empty'), /ไม่มี.*รอสร้าง/);
    assert.equal(await empty.page.locator(queueActions).count(), 0);
    assert.deepEqual(empty.errs, []);
    await empty.page.close();

    // === 2. Responsive & Touch-target & Overflow checks at 320, 390, 768, 1024, 1440, 1920 ===
    for (const vw of [320, 390, 768, 1024, 1440, 1920]) {
      const r = await setupPage({ width: vw, height: 844 }, 250);
      const geo = await r.page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const smallTargets = [...document.querySelectorAll('#nika-dash-v2 button, #nika-dash-v2 select, #nika-header button, #nika-tools summary')]
          .filter((el) => {
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || el.closest('[hidden]') || el.classList.contains('ndv2-rel-btn')) return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && rect.height < 43.5;
          })
          .map((el) => ({ id: el.id || el.className, h: Math.round(el.getBoundingClientRect().height) }));
        // Verify ALL ready quizzes are visible on mobile too (never truncated)
        const readyShown = document.querySelectorAll('#ndv2-queue .ndv2-q.is-ready').length;
        // Verify x-axis labels don't wrap onto 2 lines
        const wrappedX = [...document.querySelectorAll('#ndv2-xlabels span')]
          .filter((s) => s.textContent.trim() && s.getBoundingClientRect().height > 20).length;
        return { overflow, smallTargets, readyShown, wrappedX };
      });
      assert.equal(geo.overflow, false, `vw=${vw}: zero horizontal overflow`);
      assert.deepEqual(geo.smallTargets, [], `vw=${vw}: all interactive targets >= 44px: ${JSON.stringify(geo.smallTargets)}`);
      assert.equal(geo.readyShown, 5, `vw=${vw}: all 5 ready quizzes shown on top`);
      assert.equal(geo.wrappedX, 0, `vw=${vw}: x-axis labels do not wrap`);

      assert.equal(await r.page.locator('.ndv2-top').count(), 0);
      assert.equal(await r.page.locator('.tab-nav .tab-btn').count(), 9);
      await r.page.click('#nika-tools summary');
      assert.ok(await r.page.isVisible('#btn-logout'));
      await r.page.keyboard.press('Escape');
      assert.equal(await r.page.isVisible('#btn-logout'), false);
      assert.ok(await r.page.evaluate(() => document.activeElement.matches('#nika-tools summary')));
      await r.page.click('#nika-tools summary');
      await r.page.click('#nika-header h1');
      assert.equal(await r.page.isVisible('#nika-panel'), false);
      await r.page.evaluate(() => window.switchTab('tab-zine'));
      await r.page.click('#ndv2-search-btn');
      assert.ok(await r.page.isVisible('#tab-sidequest.active dialog[open]'));
      await r.page.keyboard.press('Escape');
      await r.page.click('#ndv2-patch-fold');
      assert.equal(await r.page.locator('.ndv2-an-tools button:text("Patch notes")').count(), 0, 'V102.804: one way to Patch notes');
      assert.equal(await r.page.isVisible('#ndv2-patch-list'), true, 'the arrow opens the folded card');

      if (vw <= 390) {
        // 2 unmatched requests + 35 local drafts must all show, even on a small screen.
        await r.page.evaluate(() => window.nikaDashV2._setTestData({
          drafts: Array.from({ length: 35 }, (_, i) => ({ id: 'd-' + i, title: 'ร่าง ' + i }))
        }));
        await r.page.click(createCard);
        assert.equal(await r.page.textContent(createCard + ' .m-val'), '37');
        const actions = await r.page.$$eval(queueActions, bs => bs.map(b => b.dataset.act));
        assert.equal(actions.filter(a => a === 'draft').length, 35);
        assert.equal(actions.filter(a => a === 'create').length, 2);
        assert.equal(actions.length, 37);
        assert.equal(await r.page.isVisible('#ndv2-queue-more'), false);
        await r.page.click('#ndv2-queue-filters button[data-filter="all"]');
        assert.equal(await r.page.getAttribute('#ndv2-queue-more', 'aria-expanded'), 'false');
        await r.page.evaluate(() => window.nikaDashV2._setTestData({ drafts: [] }));
        // Test expand/collapse persistence across tab switches on mobile!
        if (await r.page.$eval('#ndv2-queue-more', (b) => !b.hidden)) {
          await r.page.click('#ndv2-queue-more');
          assert.equal(await r.page.$eval('#ndv2-queue-more', (b) => b.getAttribute('aria-expanded')), 'true');
          await r.page.click('#ndv2-queue-filters button[data-filter="asked"]');
          await r.page.click('#ndv2-queue-filters button[data-filter="all"]');
          assert.equal(await r.page.$eval('#ndv2-queue-more', (b) => b.getAttribute('aria-expanded')), 'true', `vw=${vw}: expand state persists across tab switch`);
        }

        // Test mobile tap on game row focuses chart (V102.778: the panel starts folded — open it first)
        await r.page.click('#ndv2-an-fold');
        await r.page.click('#ndv2-game-rows button[data-game="fume"]');
        assert.equal(await r.page.evaluate(() => document.activeElement && document.activeElement.id), 'ndv2-chart', `vw=${vw}: tapping game focuses chart`);
      }

      if (process.env.SHOT && vw === 1440) {
        await r.page.screenshot({ path: path.join(process.env.SHOT, 'nika-v2-desktop-1440.png'), fullPage: true });
      }
      if (vw === 1920) {
        // Wide PC Option B (>=1600px): shell capped at 1680px, top 3 columns (Up next | Profile | Analytics+Quota), Patch notes full width below
        const lay1920 = await r.page.evaluate(() => {
          const b = (id) => document.getElementById(id).getBoundingClientRect();
          return {
            shellW: Math.round(document.querySelector('.ndv2-shell').getBoundingClientRect().width),
            up: b('ndv2-upnext'), rev: b('ndv2-review'), an: b('ndv2-analytics'), quo: b('ndv2-quota'), pat: b('ndv2-patches'),
          };
        });
        assert.ok(lay1920.shellW >= 1600 && lay1920.shellW <= 1680, '1920px shell width = 1680px: ' + lay1920.shellW);
        assert.ok(lay1920.rev.left > lay1920.up.right - 2 && lay1920.an.left > lay1920.rev.right - 2, '1920px: 3 columns on top (Up next | Profile | Analytics)');
        assert.ok(Math.abs(lay1920.up.top - lay1920.rev.top) < 4 && Math.abs(lay1920.up.top - lay1920.an.top) < 4, '1920px: top 3 columns align at top');
        assert.ok(Math.abs(lay1920.quo.left - lay1920.an.left) < 4 && lay1920.quo.top >= lay1920.an.bottom + 10, '1920px: LINE Quota sits under Analytics in column 3');
        assert.ok(Math.abs(lay1920.pat.left - lay1920.up.left) < 4 && Math.abs(lay1920.pat.right - lay1920.quo.right) < 4, '1920px: Patch notes takes the full bottom row');
        assert.ok(lay1920.pat.top >= lay1920.quo.bottom && lay1920.pat.top >= lay1920.up.bottom, '1920px: bottom row sits below top 3 columns');
        if (process.env.SHOT) {
          await r.page.screenshot({ path: path.join(process.env.SHOT, 'nika-v2-desktop-1920.png'), fullPage: true });
        }
      }

      if (process.env.SHOT && vw === 390) {
        await r.page.screenshot({ path: path.join(process.env.SHOT, 'nika-v2-mobile-390.png'), fullPage: true });
      }
      assert.deepEqual(r.errs, [], `vw=${vw}: zero page errors`);
      await r.page.close();
    }

    console.log(`PASS: nika-dashboard-v2-qa (${ver}) — 6 metrics, ควิซรอตรวจ panel (oldest first + review/request buttons + hidden when empty), service-account edits = system, Up next (ready first + New includes requested + Create linked + persist expand), Profile edits (grouped + 3+ actor types + review/undo/persist + all-days), 21d Game Analytics (sort + 0-day safe + mobile chart focus), Patch notes (ทุกเกม + BE year + single-open search), no Zine card (Search opens the tab), LINE quota (>=80% badges + drift), XSS-free, >=44px targets, 0 overflow @ 320/390/768/1024/1440/1920px + wide PC 3-col Option B`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
