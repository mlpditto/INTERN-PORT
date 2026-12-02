// V101.427 🏆 All-time Top 5 (owner 2026-12-02): the gameTop data carries five per board (game-top-rank.js forIntern, both copies),
// the title board shows five, and every ranked game's end screen shows GameTop.endBoard(game): "🏆 All time", five rows
// (🥇🥈🥉 4 5 · face · name · value), my row outlined when I am in the five, "You #n" under them when I am not, nothing while
// loading or with no data, a dark variant, 320 px wide. Each game's end screen calls it with its own board key.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// the server side: five per board, my place beyond them
const R = require(path.resolve('functions/game-top-rank.js'));
assert.equal(R.TOP, 5);
assert.equal(fs.readFileSync('public/game-top-rank.js', 'utf8').replace(/\r\n/g, '\n'), fs.readFileSync('functions/game-top-rank.js', 'utf8').replace(/\r\n/g, '\n'), 'the two copies match');
{
  const plays = []; for (let u = 1; u <= 7; u++) for (let k = 0; k < 8 - u; k++) plays.push({ game: 'sealed', userId: 'u' + u, win: 'w', mode: '4p-l3', endedAt: 1e12 + u * 10 + k });
  const out = R.forIntern(R.rank(plays, 1e12 + 1e6), 'u7', (id) => ({ name: id }));
  assert.deepEqual(out.sealed.all.top.map((p) => p.name + ':' + p.v), ['u1:7', 'u2:6', 'u3:5', 'u4:4', 'u5:3'], 'five, best first');
  assert.deepEqual(out.sealed.all.me, { r: 7, v: 1 }, 'my place beyond the five');
}
// every ranked game's end screen asks for its board
for (const [f, call] of [['count', "endBoard('count')"], ['secret', "endBoard('secret')"], ['shadow', "endBoard('bw', true)"], ['rock13', "endBoard('rock13')"],
  ['sealed', "endBoard('sealed', true)"], ['liar', "endBoard('liar', true)"], ['wolf', "endBoard('wolf')"], ['cereal', "endBoard('cereal')"]]) {
  assert.ok(fs.readFileSync('public/' + f + '.js', 'utf8').includes('GameTop.' + call), f + '.js end screen calls GameTop.' + call);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 320, height: 700 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('intern_theme', 'off'); for (const k of ['internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => new Promise(() => {}) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...x) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...x); }; });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  const P = (n, v) => ({ name: n, v, pic: '', px: '' });
  const five = { top: [P('Mint', 9), P('Fern', 7), P('Poom', 5), P('Bank', 4), P('A very long player name that must not push the row wide', 2)] };
  const mount = (game, dark) => page.evaluate(([g, d]) => { document.body.insertAdjacentHTML('beforeend', '<div id="host-' + g + '" style="width:300px">' + GameTop.endBoard(g, d) + '</div>'); }, [game, dark]);
  await mount('sealed', true); await mount('count', false); await mount('liar', true);
  assert.equal(await page.$eval('#host-sealed', (e) => e.textContent), '', 'nothing before the board answers');
  await page.evaluate((five) => { const P = (n, v) => ({ name: n, v, pic: '', px: '' });
    GameTop._set({ sealed: { week: five, all: Object.assign({}, five, { me: { r: 9, v: 1 } }) }, count: { week: five, all: { top: [P('Mint', 21), P('Fern', 34)], me: { r: 2, v: 34 } } }, liar: { week: five, all: { top: [] } } }); }, five);
  const read = (g) => page.$eval('#host-' + g + ' .gtop-end', (e) => ({ dark: e.classList.contains('dk'), head: (e.querySelector('.gtop-h') || {}).textContent || '', tip: (e.querySelector('.gtop-h') || {}).title || '',
    rows: [...e.querySelectorAll('.gtop-r')].map((r) => r.querySelector('b').textContent + ' ' + r.querySelector('.nm').textContent + ' ' + r.lastElementChild.textContent + (r.classList.contains('me') ? ' *' : '')),
    me: (e.querySelector('.gtop-me') || {}).textContent || '', wide: e.scrollWidth > e.clientWidth + 1 }));
  const s = await read('sealed');
  assert.deepEqual(s.rows.map((r) => r.split(' ')[0]), ['🥇', '🥈', '🥉', '4', '5'], 'five rows, 🥇🥈🥉 4 5');
  assert.equal(s.head, '🏆 All time'); assert.ok(/[฀-๿]/.test(s.tip) && /[가-힯]/.test(s.tip), 'Thai + Korean on hover');
  assert.equal(s.rows[0], '🥇 Mint 9 wins'); assert.equal(s.me, 'You #9 · 1 wins', 'my place under the five'); assert.equal(s.dark, true); assert.equal(s.wide, false, '320 px: nothing sideways');
  const c = await read('count');
  assert.deepEqual(c.rows, ['🥇 Mint 0:21', '🥈 Fern 0:34 *'], 'times, my row outlined, no extra line'); assert.equal(c.me, ''); assert.equal(c.dark, false);
  assert.equal(await page.$eval('#host-liar', (e) => e.querySelector('.gtop-end').innerHTML), '', 'an empty board shows nothing');
  // the title board shows five too
  await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="host-line">' + GameTop.line('sealed', true) + '</div>'); GameTop.toggle('sealed'); });
  assert.equal(await page.$$eval('#host-line .gtop-r', (r) => r.length), 5, 'the title board: five rows');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('game-top5-end-qa: OK — five per board (both copies), my place beyond them; end board on count, secret, shadow, rock13, sealed, liar, wolf, cereal: 🏆 All time, 🥇🥈🥉 4 5, my row outlined or "You #n", nothing before data or when empty, dark variant, 320 px; the title board shows five');
})().catch((e) => { console.error(e); process.exit(1); });
