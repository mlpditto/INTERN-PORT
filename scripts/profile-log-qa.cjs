// V102.743 🪪 Profile edits on the admin Dashboard (owner 2026-12-12 "User แก้ Profile ควรมี log ให้ ADMIN ทราบ"). admin.html wiring
// checked as text (card under the 🎮 card, the script, the refresh beside gameAdmin's, the version); the REAL profile-log-admin.js run
// on a page with a fake db: one list query (at ≥ now − 7 d, orderBy at desc, limit 200, on an index the server PR declares) + one
// today-count query (at ≥ midnight); header pills 🪪 n + ⚠️ n; a ⚠️ chip re-reads with suspicious == true; tapping a 👤 name re-reads
// with userId ==, and toggling ⚠️ under a user filter is client-side (no new read); a suspicious row = red edge + ⚠️ whose title says
// the reasons; empty = a "ยังไม่มีการแก้โปรไฟล์" line, failed read = hidden card. Collection written server-side only (GAME's PR).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const admin = fs.readFileSync('public/admin.html', 'utf8');
const ver = (admin.match(/<title>Nika Admin \((V102\.\d+)\)<\/title>/) || [])[1];
assert.ok(/<div id="pcl-admin" class="lang-no-toggle" hidden><\/div>/.test(admin) && admin.indexOf('id="gt-admin"') < admin.indexOf('id="pcl-admin"') && admin.indexOf('id="pcl-admin"') < admin.indexOf('id="quiz-dash"'), 'the card sits under the 🎮 card, above #quiz-dash');
assert.ok(admin.includes(`<script src="profile-log-admin.js?v=${ver}"></script>`), 'script tag with the admin version');
assert.ok(/if \(window\.gameAdmin\) window\.gameAdmin\.refresh\(\);[^\n]*\n\s*if \(window\.profileLog\) window\.profileLog\.refresh\(\);/.test(admin), 'refreshed with the 🎮 card');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const NOW = 1.8e12, D = 864e5;
  await page.setContent('<meta charset="utf-8"><div id="pcl-admin" hidden></div>');
  await page.evaluate(({ NOW, D }) => {
    Date.now = () => NOW; window.__q = []; window.__fail = false;
    const T = (ms) => ({ toMillis: () => ms });
    const L = (ago, userId, targetName, editorName, editorType, suspicious, reasons, changes) =>
      ({ at: T(NOW - ago), userId, targetName, editorName, editorType, suspicious, reasons, changes });
    window.__docs = [
      L(1000, 'u1', 'มายด์', 'มายด์', 'line', false, [], [{ field: 'nickName', before: 'มาย', after: 'มายด์' }]),
      L(2000, 'u1', 'มายด์', 'ใครก็ไม่รู้', 'anonymous', true, ['anonymous-no-link', 'link-to-other-user'], [{ field: 'fullName', before: 'ก', after: 'ข' }, { field: 'bio', before: null, after: 'x'.repeat(80) }]),
      L(3000, 'u2', 'ต้นข้าว', 'ADMIN', 'admin', false, [], [{ field: 'group', before: 'A', after: 'B' }]),
      L(2 * D, 'u2', 'ต้นข้าว', 'ต้นข้าว', 'google', false, [], [{ field: 'nickName', before: 'ต้น', after: 'ต้นข้าว' }]),   // not today
    ];
    const ms = (v) => (v && v.toMillis ? v.toMillis() : +v);
    const mkq = (name, fs) => ({
      where: (f, op, v) => mkq(name, fs.concat([['where', f, op, v]])),
      orderBy: (f, dir) => mkq(name, fs.concat([['orderBy', f, dir]])),
      limit: (n) => mkq(name, fs.concat([['limit', n]])),
      get: () => {
        window.__q.push([name].concat(fs.map((s) => s.map((x) => (x instanceof Date ? 'date:' + (x.getHours() === 0 && x.getMinutes() === 0 ? 'midnight' : x.getTime()) : x)).join(' '))));
        if (window.__fail) return Promise.reject(new Error('x'));
        let docs = window.__docs.slice();
        fs.forEach(([k, f, op, v]) => {
          if (k === 'where' && op === '>=') docs = docs.filter((d) => ms(d[f]) >= +v);
          if (k === 'where' && op === '==') docs = docs.filter((d) => d[f] === v);
          if (k === 'orderBy') docs = docs.sort((a, b) => ms(b[f]) - ms(a[f]));
          if (k === 'limit') docs = docs.slice(0, f);
        });
        return Promise.resolve({ docs: docs.map((d) => ({ data: () => d })) });
      },
    });
    window.db = { collection: (n) => mkq(n, []) };
  }, { NOW, D });
  await page.addScriptTag({ path: path.resolve('public/profile-log-admin.js') });
  await page.evaluate(() => profileLog.refresh());
  await page.waitForFunction(() => !document.getElementById('pcl-admin').hidden && document.querySelector('#pcl-admin .pill'));
  const q0 = await page.evaluate(() => window.__q);
  assert.equal(q0.length, 2, 'one list query + one today-count query');
  assert.deepEqual(q0[0], ['profile_change_logs', `where at >= date:${NOW - 7 * D}`, 'orderBy at desc', 'limit 200'], 'the list: last 7 days, newest first, 200 at most');
  assert.deepEqual(q0[1], ['profile_change_logs', 'where at >= date:midnight', 'limit 500'], 'the count: since midnight');
  const read = () => page.evaluate(() => ({
    pills: [...document.querySelectorAll('#pcl-admin .pill')].map((p) => p.textContent.trim()),
    chips: [...document.querySelectorAll('#pcl-admin .pl-chip')].map((b) => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')),
    rows: [...document.querySelectorAll('#pcl-admin tbody tr')].map((tr) => (tr.classList.contains('sus') ? '⚠' : '') + tr.querySelector('.pu').textContent.trim() + '|' + tr.children[2].textContent.trim() + '|' + tr.children[3].textContent.replace(/\s+/g, ' ').trim()),
    warn: [...document.querySelectorAll('#pcl-admin .pw')].map((w) => w.title),
    zero: (document.querySelector('#pcl-admin .pl-z') || {}).textContent || '',
  }));
  let v = await read();
  assert.deepEqual(v.pills, ['🪪 3', '⚠️ 1'], 'today: 3 edits, 1 suspicious (the 2-day-old one not counted)');
  assert.deepEqual(v.chips, ['ทั้งหมด*', '⚠️', '1d', '7d*', '30d'], 'filter chips, ทั้งหมด + 7d on');
  assert.equal(v.rows.length, 4, 'all 4 rows in the 7-day window');
  assert.equal(v.rows[0], '👤 มายด์|มายด์ LINE|nickName: มาย → มายด์', 'newest first; LINE editor pill');
  assert.ok(v.rows[1].startsWith('⚠👤 มายด์|ใครก็ไม่รู้ anon|'), 'the suspicious row: red class + anon pill');
  assert.ok(v.rows[1].includes('fullName: ก → ข') && v.rows[1].includes('…'), 'both fields; the 80-char value truncated');
  assert.deepEqual(v.warn, ['anonymous-no-link · link-to-other-user'], '⚠️ hover lists the reasons');
  // ⚠️ chip → a re-read with suspicious == true
  await page.click('#pcl-admin .pl-chip:nth-child(2)');
  await page.waitForFunction(() => document.querySelectorAll('#pcl-admin tbody tr').length === 1);
  const q1 = await page.evaluate(() => window.__q);
  assert.deepEqual(q1[2], ['profile_change_logs', 'where suspicious == true', `where at >= date:${NOW - 7 * D}`, 'orderBy at desc', 'limit 200'], '⚠️ uses the (suspicious, at) index');
  v = await read();
  assert.ok(v.rows.length === 1 && v.rows[0].startsWith('⚠') && v.chips[1] === '⚠️*', 'only the suspicious row');
  // tap a 👤 name → userId filter (server-side), ⚠️ toggle under it = client-side (no new read)
  await page.click('#pcl-admin tbody .pu');
  await page.waitForFunction(() => [...document.querySelectorAll('#pcl-admin .pl-chip')].some((b) => b.textContent.includes('✕')));
  const q2 = await page.evaluate(() => window.__q);
  assert.deepEqual(q2[4], ['profile_change_logs', 'where userId == u1', `where at >= date:${NOW - 7 * D}`, 'orderBy at desc', 'limit 200'], '👤 uses the (userId, at) index');
  v = await read();
  assert.ok(v.rows.length === 1 && v.rows[0].startsWith('⚠👤 มายด์'), 'u1 ∧ ⚠️: suspicious filtered client-side');
  const qn = (await page.evaluate(() => window.__q)).length;
  await page.click('#pcl-admin .pl-chip:nth-child(1)');   // ทั้งหมด under the user filter — still no re-read
  await page.waitForFunction(() => document.querySelectorAll('#pcl-admin tbody tr').length === 2);
  assert.equal((await page.evaluate(() => window.__q)).length, qn, 'toggling ⚠️/ทั้งหมด under a user filter re-renders without a read');
  v = await read();
  assert.ok(v.rows.length === 2 && v.chips.some((c) => c.includes('✕')), 'both u1 rows; the ✕ chip shows');
  // ✕ clears the user filter, 1d narrows the window
  await page.evaluate(() => profileLog.user(null));
  await page.waitForFunction(() => document.querySelectorAll('#pcl-admin tbody tr').length === 4);
  await page.click('#pcl-admin .pl-chip:nth-child(3)');
  await page.waitForFunction(() => document.querySelectorAll('#pcl-admin tbody tr').length === 3);
  const q3 = await page.evaluate(() => window.__q);
  assert.deepEqual(q3[q3.length - 2], ['profile_change_logs', `where at >= date:${NOW - D}`, 'orderBy at desc', 'limit 200'], '1d = last 24 h (the count query follows it)');
  // empty and failed reads
  await page.evaluate(() => { window.__docs = []; profileLog.days(7); });
  await page.waitForFunction(() => (document.querySelector('#pcl-admin .pl-z') || {}).textContent === 'ยังไม่มีการแก้โปรไฟล์ในช่วงนี้');
  await page.evaluate(() => { window.__fail = true; profileLog.days(7); });
  await page.waitForFunction(() => document.getElementById('pcl-admin').hidden);
  assert.deepEqual(errors, [], 'no page errors');
  await browser.close();
  console.log(`profile-log-qa OK (admin ${ver})`);
})();
