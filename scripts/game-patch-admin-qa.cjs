// V102.735 📝 Patch notes on the admin 🎮 card (owner 2026-12-04: "ปรับให้แต่ละเกมมีเลข version ... และมีที่ให้ ADMIN อ่าน patch note ได้";
// docs/features/game-patch.md). The REAL game-admin.js + game-top-rank.js and the card's CSS from admin.html on a small http page:
// game-patch-notes.json is read once with ?v=<admin version>; a 📝 Patch notes chip beside ⏱ เวลา │ 🏆 อันดับ; the games in the card's
// order with their versions; "v1.14 · 261203 · title #2570" + the Thai line + the PR link, newest first, at most 20, escaped, scrolling
// inside the card; ⏱ goes back to the table; a week with no plays still shows the notes; no file = no chip (and no plays = hidden);
// 390 px: nothing sideways.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const admin = fs.readFileSync('public/admin.html', 'utf8');
const ver = (admin.match(/<title>Nika Admin \((V102\.\d+)\)<\/title>/) || [])[1];
assert.ok(admin.includes(`<script src="game-admin.js?v=${ver}"></script>`) && admin.includes(`<script src="game-top-rank.js?v=${ver}"></script>`), 'game-admin.js + game-top-rank.js carry the admin version');
const css = admin.split(/\r?\n/).filter((l) => /^\s*(?:@media[^{]*\{\s*)?#gt-admin/.test(l)).join('\n');
assert.ok(/\.gt-pn \{[^}]*max-height: 320px; overflow-y: auto/.test(css), 'the list scrolls inside the card');
const BASE = 'http://admin.test/';
const page0 = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nika Admin (${ver})</title><style>body{font-family:sans-serif;margin:8px}button{font-family:inherit}${css}</style><div id="gt-admin" class="lang-no-toggle" hidden></div>`;
const n = (i, extra) => Object.assign({ date: '2026-11-' + String(30 - (i >> 1)).padStart(2, '0'), v: 'v1.' + (25 - i), title: 'patch ' + (25 - i), pr: 2500 + 25 - i }, extra || {});
const STUB = {
  count: { v: 'v1.14', notes: [{ date: '2026-12-03', v: 'v1.14', title: '👥 Friends rooms: guests can join', pr: 2570, th: 'เพื่อนเข้าห้องได้' }, { date: '2026-12-02', v: 'v1.13', title: '<b>bold</b> & co', pr: null }] },
  sn: { v: 'v1.17', notes: [{ date: '2026-12-03', v: 'v1.17', title: 'secret', pr: 2570 }] }, bw: { v: 'v1.20', notes: Array.from({ length: 25 }, (_, i) => n(i)) },
  r13: { v: 'v1.13', notes: [{ date: '2026-12-03', v: 'v1.13', title: 'r13', pr: 1 }] }, cereal: { v: 'v1.33', notes: [{ date: '2026-12-03', v: 'v1.33', title: 'c', pr: 2 }] },
  spot: { v: 'v1.12', notes: [{ date: '2026-12-03', v: 'v1.12', title: 's', pr: 3 }] }, wolf: { v: 'v1.32', notes: [{ date: '2026-12-03', v: 'v1.32', title: 'w', pr: 4 }] },
  mm: { v: 'v1.11', notes: [{ date: '2026-12-03', v: 'v1.11', title: 'm', pr: 5 }] }, sb: { v: 'v1.13', notes: [{ date: '2026-12-03', v: 'v1.13', title: 'b', pr: 6 }] },
  liar: { v: 'v1.9', notes: [{ date: '2026-12-03', v: 'v1.9', title: 'l', pr: 7 }] }, grid: { v: 'v1.1', notes: [{ date: '2026-12-03', v: 'v1.1', title: 'g', pr: 8 }] },
  house: { v: 'v1.1', notes: [{ date: '2026-12-03', v: 'v1.1', title: 'h', pr: 9 }] }, esc: { v: 'v2.0', notes: [{ date: '2026-12-04', v: 'v1.3', title: '🔦 Half-Lit Room — friends rooms 2–4', pr: 2575, th: 'เล่นกับเพื่อน 2–4 คน' }] },
};

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  /** notes: an object = that file, 404 = none; plays: the week's game_plays */
  const open = async (vw, notes, plays) => {
    const page = await browser.newPage({ viewport: vw }); page.asked = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/*', (r) => {
      const u = r.request().url();
      if (u === BASE + 'a.html') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: page0 });
      if (u.startsWith(BASE + 'game-patch-notes.json')) { page.asked.push(u.slice(BASE.length)); return notes === 404 ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'application/json', body: JSON.stringify(notes) }); }
      return r.abort();
    });
    await page.goto(BASE + 'a.html');
    await page.evaluate((plays) => {
      const NOW = Date.now();
      window.usersData = [{ id: 'a', nickname: 'มายด์' }, { id: 'b', displayName: 'ต้นข้าว' }];
      window.db = { collection: () => ({ where: () => ({ get: () => Promise.resolve({ docs: plays.map((d) => ({ data: () => Object.assign({ endedAt: NOW - 1000 }, d) })) }) }), get: () => Promise.resolve({ docs: [] }) }) };
    }, plays);
    for (const f of ['public/game-top-rank.js', 'public/game-admin.js']) await page.addScriptTag({ path: f });
    await page.evaluate(() => gameAdmin.refresh());
    await page.waitForTimeout(300);
    return page;
  };
  const PLAYS = [{ userId: 'a', game: 'bw', rounds: [10, 20], win: 'w', score: '5:3' }, { userId: 'b', game: 'bw', rounds: [12, 14], win: 'l', score: '2:5' }];
  const read = (p) => p.evaluate(() => ({
    hidden: document.getElementById('gt-admin').hidden,
    view: [...document.querySelectorAll('#gt-admin [aria-label="View"] .gt-chip')].map((b) => b.textContent + (b.classList.contains('on') ? '*' : '')),
    games: [...document.querySelectorAll('#gt-pn-games .gt-chip')].map((b) => b.textContent + (b.classList.contains('on') ? '*' : '')),
    rows: [...document.querySelectorAll('#gt-pn li')].map((li) => li.textContent),
    links: [...document.querySelectorAll('#gt-pn a')].map((a) => [a.getAttribute('href'), a.target, a.rel]),
    table: !!document.querySelector('#gt-admin table.gt-t'),
  }));

  // desktop: one read with the admin version; the chip; the games with versions; the list
  let p = await open({ width: 1280, height: 900 }, STUB, PLAYS);
  assert.deepEqual(p.asked, ['game-patch-notes.json?v=' + ver], 'read once, with ?v= the admin version');
  let v = await read(p);
  assert.deepEqual(v.view, ['⏱ เวลา*', '🏆 อันดับ', '📝 Patch notes'], 'the 📝 chip beside ⏱ │ 🏆'); assert.ok(v.table);
  await p.click('#gt-admin [aria-label="View"] .gt-chip:nth-child(3)'); v = await read(p);
  assert.deepEqual(v.view, ['⏱ เวลา', '🏆 อันดับ', '📝 Patch notes*']); assert.equal(v.table, false);
  assert.deepEqual(v.games, ['🧊 Count Fast v1.14*', '🔢 Secret number v1.17', '⚫ Shadow tiles v1.20', '🪨 Carry 13 v1.13', '🥣 Cereal v1.33', '🪞 Memory Fracture v1.12', '🐺 Werewolf v1.32', '🌙 Midnight Market v1.11', '💰 Sealed Bid v1.13', "🃏 Liar's Ledger v1.9", '♟ Blind Grid v1.1', '🎲 House Rule v1.1', '🔦 Half-Lit Room v2.0'], 'the card\'s games in its order (🔢🌐 is the same game), each with its version');
  assert.deepEqual(v.rows, ['v1.14 · 261203 · 👥 Friends rooms: guests can join #2570เพื่อนเข้าห้องได้', 'v1.13 · 261202 · <b>bold</b> & co'], 'v · YYMMDD · title #PR, the Thai line under it; escaped; no PR = no link');
  assert.deepEqual(v.links, [['https://github.com/mlpditto/INTERN-PORT/pull/2570', '_blank', 'noopener']]);
  assert.equal(await p.$eval('#gt-pn .pth', (e) => e.textContent), 'เพื่อนเข้าห้องได้');
  await p.click('#gt-pn-games [data-game="escape"]'); v = await read(p);
  assert.ok(v.games[12].endsWith('*')); assert.deepEqual(v.rows, ['v1.3 · 261204 · 🔦 Half-Lit Room — friends rooms 2–4 #2575เล่นกับเพื่อน 2–4 คน']);
  await p.click('#gt-pn-games [data-game="bw"]'); v = await read(p);
  assert.equal(v.rows.length, 20, 'at most 20'); assert.ok(v.rows[0].startsWith('v1.25 · 261130 · patch 25') && v.rows[19].startsWith('v1.6 '), 'newest first');
  const box = await p.$eval('#gt-pn', (e) => [e.scrollHeight > e.clientHeight, Math.round(e.getBoundingClientRect().height), getComputedStyle(e).overflowY]);
  assert.ok(box[0] && box[1] <= 322 && box[2] === 'auto', 'the list scrolls inside the card (≤ 320 px)');
  await p.click('#gt-admin [aria-label="View"] .gt-chip:nth-child(1)'); v = await read(p);
  assert.ok(v.table && v.view[0] === '⏱ เวลา*', '⏱ goes back to the table');
  await p.evaluate(() => gameAdmin.refresh(true)); assert.equal(p.asked.length, 1, 'not read again');
  await p.close();

  // 390 px: the chips wrap, nothing sideways, the rows wrap inside the card
  p = await open({ width: 390, height: 844 }, STUB, PLAYS);
  await p.evaluate(() => gameAdmin.view('notes'));
  const fit = await p.evaluate(() => { const c = document.getElementById('gt-admin').getBoundingClientRect(); return { side: document.documentElement.scrollWidth > innerWidth, out: [...document.querySelectorAll('#gt-admin .gt-chip, #gt-pn li')].filter((e) => e.getBoundingClientRect().right > c.right + 0.5).length }; });
  assert.deepEqual(fit, { side: false, out: 0 }, '390 px: nothing sideways, nothing past the card');
  await p.close();

  // no plays this week: the card still shows the notes (the 📝 chip only); no file = no chip
  p = await open({ width: 1280, height: 900 }, STUB, []); v = await read(p);
  assert.deepEqual([v.hidden, v.view, v.rows.length], [false, ['📝 Patch notes*'], 2], 'no plays: the notes alone'); await p.close();
  p = await open({ width: 1280, height: 900 }, 404, PLAYS); v = await read(p);
  assert.deepEqual([v.hidden, v.view, p.asked.length], [false, ['⏱ เวลา*', '🏆 อันดับ'], 1], 'no file: no chip'); await p.close();
  p = await open({ width: 1280, height: 900 }, 404, []); assert.equal((await read(p)).hidden, true, 'no file + no plays: hidden'); await p.close();

  // the generated file reads the same way
  p = await open({ width: 1280, height: 900 }, JSON.parse(fs.readFileSync('public/game-patch-notes.json', 'utf8')), PLAYS);
  await p.evaluate(() => gameAdmin.view('notes')); v = await read(p);
  assert.equal(v.games.length, 20);
  assert.ok(v.rows.length >= 1 && v.rows.every((r) => /^v\d+\.\d+ · \d{6} · \S/.test(r)), 'the generated notes render');
  await p.locator('#gt-pn-games [data-game="wordvault"]').click();
  assert.match((await read(p)).rows[0], /Add Word Vault to the games menu/);
  await p.evaluate(() => gameAdmin.view('rank'));
  assert.equal(await p.locator('#gt-admin [aria-label="Game"] .gt-chip').filter({ hasText: 'Word Vault' }).count(), 0);
  await p.close();

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('game-patch-admin-qa: OK — read once (?v=' + ver + '), 📝 chip beside ⏱ │ 🏆, 13 games in order with versions, "v · YYMMDD · title #PR" + Thai, ≤ 20 newest first, escaped, scrolls in the card, ⏱ back, 390 px fits, no plays = notes alone, no file = no chip');
})().catch((e) => { console.error(e); process.exit(1); });
