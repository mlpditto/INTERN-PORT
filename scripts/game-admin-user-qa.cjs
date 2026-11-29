// V102.717 🎮 Games tab in the admin's per-user Insight popup (owner 2026-11-30 "แต่ละเกมควรแสดง Stat ของ user ให้ ADMIN ทราบด้วย", pick
// "mixed" = B cards + C days grid, mock-admin-games/). admin.html wiring checked as text (the 6th tab, its view, switchInsightTab);
// the REAL game-admin.js run on a page with a fake db: one query per person (game_plays userId == id), kept 5 min; 7d │ 30d │ All;
// four totals; a card per game played, most played first — plays, the last game's bars, 🏆 wins + bar (🧊: ✓ right), ⌛ seconds per
// round with 🐢 / ⚡ against the others of the Dashboard's 7-day read, the best result per game, the last time; the days played over
// the last 14 days; an empty window and a failed read say so.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const admin = fs.readFileSync('public/admin.html', 'utf8');
const ver = (admin.match(/<title>Nika Admin \((V102\.\d+)\)<\/title>/) || [])[1];
assert.ok(admin.includes(`<script src="game-admin.js?v=${ver}"></script>`), 'script tag with the admin version');
assert.ok(/onclick="switchInsightTab\('games'\)" id="tab-btn-games"[^>]*>\s*🎮 Games\s*<\/button>/.test(admin), 'the 🎮 Games tab button');
assert.ok(admin.indexOf('id="tab-btn-badges"') < admin.indexOf('id="tab-btn-games"') && admin.indexOf('id="insight-badges-view"') < admin.indexOf('id="insight-games-view"') && admin.indexOf('id="insight-games-view"') < admin.indexOf('id="lb-popup-footer"'), 'the tab after 🏅 Badges, its view inside the popup');
assert.equal((admin.match(/class="insight-tab-btn/g) || []).length, 6, 'six tabs');
assert.ok(/<!-- Insight Tabs -->\s*<div style="display:flex; flex-wrap:wrap;[^"]*max-width:100%;/.test(admin), 'the tab bar wraps on a narrow screen, so 🎮 Games is reachable');
assert.ok(admin.includes("document.getElementById('insight-games-view').style.display = tab === 'games' ? 'block' : 'none';"), 'switchInsightTab shows / hides the view');
assert.ok(admin.includes("if (tab === 'games' && window._currentPopupUser && window.gameAdmin) window.gameAdmin.user(window._currentPopupUser);"), 'switchInsightTab asks for this person');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent('<meta charset="utf-8"><div id="gt-admin" hidden></div><div id="insight-games-view"></div>');
  await page.evaluate(() => {
    const NOW = new Date(2026, 10, 30, 12, 0, 0).getTime(), H = 36e5, D = 864e5; window.NOW = NOW; Date.now = () => NOW;
    window.__q = []; window.__fail = false;
    const S = (u, game, mode, rounds, win, score, ago) => ({ userId: u, game, mode, rounds, sec: rounds.reduce((a, b) => a + b, 0), win, score, endedAt: NOW - ago });
    window.__docs = [
      S('a', 'count', 'time l2', [3, 5, 7, 2, 3], null, '5/5', H), S('a', 'count', 'time l2', [10, 10, 10, 10, 10], null, '3/5', 2 * D),
      S('a', 'bw', 'l2', [10, 20, 60, 10], 'w', '5:3', D), S('a', 'bw', 'l2', [30, 30], 'l', '2:5', 3 * D), S('a', 'bw', 'l2', [15, 15], 'd', '4:4', 10 * D),
      S('a', 'secret', 'h1', [5, 5, 5], 'w', '7', 4 * D), S('a', 'secret', 'h0', [4, 4], 'w', '5', 40 * D),
      S('a', 'secret', 'live', [50], 'l', '2', 5 * D),
      S('a', 'midnight', '5p-l2', [30, 35, 25], 'l', '-8', 2 * H), S('a', 'midnight', '5p-l2', [20, 20, 20], 'w', '70', 6 * D),
      S('a', 'rock13', 'bot', [20, 30], 'w', '3', 8 * D), S('a', 'rock13', 'bot', [10, 10], 'l', '9', 9 * D),
      S('b', 'bw', 'l2', [10, 10], 'w', '5:1', D), S('c', 'bw', 'l2', [12, 12], 'l', '1:5', D), S('d', 'bw', 'l2', [9, 9], 'l', '1:5', D),
    ];
    window.db = { collection: (n) => ({ where: (f, op, v) => ({ get: () => { window.__q.push([n, f, op, v]); if (window.__fail) return Promise.reject(new Error('x')); return Promise.resolve({ docs: window.__docs.filter((d) => (f === 'userId' ? d.userId === v : d.endedAt >= v)).map((d) => ({ data: () => d })) }); } }) }) };
  });
  await page.addScriptTag({ path: path.resolve('public/game-top-rank.js') });   // as in admin.html: it tells 🔢 from 🔢🌐
  await page.addScriptTag({ path: path.resolve('public/game-admin.js') });
  await page.evaluate(() => { gameAdmin._set(window.__docs.filter((d) => d.endedAt >= NOW - 7 * 864e5)); });   // the Dashboard's 7-day read: the others for 🐢 / ⚡
  await page.evaluate(() => gameAdmin.user('a'));
  await page.waitForSelector('#gu-cards');
  assert.deepEqual(await page.evaluate(() => window.__q), [['game_plays', 'userId', '==', 'a']], 'one query for this person');
  const read = () => page.evaluate(() => ({
    pills: [...document.querySelectorAll('#insight-games-view .gu-pill')].map((b) => b.textContent + (b.classList.contains('on') ? '*' : '')),
    sum: [...document.querySelectorAll('#gu-sum > div')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()),
    cards: [...document.querySelectorAll('#gu-cards .gu-card')].map((c) => ({ game: c.dataset.game, head: c.querySelector('h4').textContent, plays: c.querySelector('.gu-big > span').textContent.replace(/\s+/g, ' ').trim(), bars: [...c.querySelectorAll('.gu-sp i')].map((x) => (x.classList.contains('hi') ? 'H' : '.')).join(''), win: c.querySelector('.gu-win i') ? c.querySelector('.gu-win i').style.width : '', rows: [...c.querySelectorAll('.gu-row')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()) })),
    days: { head: [...document.querySelectorAll('#gu-days .h')].map((h) => h.textContent), rows: [...document.querySelectorAll('#gu-days .g')].map((g) => g.textContent.trim()), on: [...document.querySelectorAll('#gu-days .d')].map((d) => (d.className.match(/p(\d)/) || [0, 0])[1]).join('') },
  }));
  // 30 days (the default): 11 games, the 40-day-old 🔢 is out; most played first
  let v = await read();
  assert.deepEqual(v.pills, ['7d', '30d*', 'All']);
  assert.deepEqual(v.sum, ['Games played11', 'Time in games9 m 05 s', 'Wins4/9 (44%)', 'Plays most⚫ Shadow tiles'], 'totals: 11 games, 545 s, 4 wins of the 9 games that have a winner (🧊 has none)');
  assert.deepEqual(v.cards.map((c) => c.game + ':' + c.plays), ['bw:3 plays', 'count:2 plays', 'midnight:2 plays', 'rock13:2 plays', 'secret:1 play', 'secretOn:1 play'], 'a card per game played, most played first, then the latest; 🔢🌐 is its own card');
  const card = (k) => v.cards.find((c) => c.game === k);
  assert.deepEqual(card('bw'), { game: 'bw', head: '⚫Shadow tiles', plays: '3 plays', bars: '..H.', win: '33%', rows: ['🏆 wins1/3 · 33%', '⌛ / turn24 s 🐢', 'Best5 : 3', 'Lastyesterday'] }, '⚫: wins + bar, 24 s a turn is 🐢 beside the others (10 / 12 / 9), best = the widest margin, the last game\'s bars');
  assert.deepEqual(card('count').rows, ['✓ right4.0/5', '⌛ / question7 s', 'Best⏱ 20 · 5/5', 'Lasttoday'], '🧊: ✓ on average, best = the fastest 5/5'); assert.equal(card('count').win, '');
  assert.deepEqual(card('midnight').rows, ['🏆 wins1/2 · 50%', '⌛ / heist25 s', 'Best⭐ 70', 'Lasttoday']);
  assert.deepEqual(card('rock13').rows, ['🏆 wins1/2 · 50%', '⌛ / round18 s', 'Best🪨 3', 'Last8 d ago'], '🪨: best = the fewest stones');
  assert.deepEqual(card('secret').rows, ['🏆 wins1/1 · 100%', '⌛ / 🎫5 s', 'Best🎫 7', 'Last4 d ago']);
  assert.deepEqual(card('secretOn').rows, ['🏆 wins0/1 · 0%', '⌛ / game50 s', 'Best⭐ 2', 'Last5 d ago']);
  // the days grid: 14 days ending today, a row per game, a darker cell for more games
  assert.deepEqual(v.days.head, ['17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30']);
  assert.deepEqual(v.days.rows, ['⚫ Shadow tiles', '🧊 Count Fast', '🌙 Midnight Market', '🪨 Carry 13', '🔢 Secret number', '🔢🌐 Secret number online']);
  assert.equal(v.days.on.length, 6 * 14);
  assert.equal(v.days.on.slice(0, 14), '00010000001010', '⚫: 10, 3 and 1 days ago');
  assert.equal(v.days.on.slice(28, 42), '00000001000001', '🌙: 6 days ago and today');
  // All: the old 🔢 game comes back and is now the best (fewest 🎫); 7d: fewer
  await page.evaluate(() => gameAdmin.userWin(0)); v = await read();
  assert.deepEqual(v.pills, ['7d', '30d', 'All*']); assert.equal(v.sum[0], 'Games played12');
  assert.deepEqual(v.cards.find((c) => c.game === 'secret').rows.slice(0, 3), ['🏆 wins2/2 · 100%', '⌛ / 🎫5 s', 'Best🎫 5']);
  await page.evaluate(() => gameAdmin.userWin(7)); v = await read();
  assert.equal(v.sum[0], 'Games played8'); assert.deepEqual(v.cards.map((c) => c.game + ':' + c.plays), ['count:2 plays', 'midnight:2 plays', 'bw:2 plays', 'secret:1 play', 'secretOn:1 play'], '7 days: equal plays → the latest first');
  assert.deepEqual(await page.evaluate(() => window.__q.length), 1, 'the window only filters what was read');
  // the same person again within 5 min: no new read; somebody with no game: says so; a failed read: says so and is tried again
  await page.evaluate(() => gameAdmin.user('a')); assert.equal(await page.evaluate(() => window.__q.length), 1);
  await page.evaluate(() => gameAdmin.user('nobody')); await page.waitForSelector('#gu-empty');
  assert.match(await page.textContent('#gu-empty'), /^No finished game in this window\./); assert.equal(await page.$$eval('#insight-games-view .gu-pill', (b) => b.length), 3, 'the window pills stay');
  await page.evaluate(() => { window.__fail = true; gameAdmin.user('b'); }); await page.waitForSelector('#gu-fail');
  await page.evaluate(() => { window.__fail = false; gameAdmin.user('b'); }); await page.waitForSelector('#gu-cards');
  assert.deepEqual(await page.evaluate(() => window.__q.slice(1).map((q) => q[3])), ['nobody', 'b', 'b']);
  // pure: under 3 people in a game there is no 🐢 / ⚡
  assert.equal(await page.evaluate(() => gameAdmin.userStats(window.__docs.filter((d) => d.userId === 'a'), 'a', 30, NOW, window.__docs.filter((d) => d.userId === 'a' || d.userId === 'b')).games.find((g) => g.key === 'bw').flag), '');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('game-admin-user-qa: OK — 🎮 Games tab wired (6th tab, view, switchInsightTab); one read per person, 5 min; 7d │ 30d │ All; totals; a card per game (plays, bars, wins + bar / ✓, ⌛ + 🐢 ⚡, best per game, last); 14-day grid; empty + failed read');
})().catch((e) => { console.error(e); process.exit(1); });
