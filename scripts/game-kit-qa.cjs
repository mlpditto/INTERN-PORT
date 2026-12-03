// 🧰 Game kit (docs/features/game-kit.md) on the REAL index.html, 390×844, through a small fake game defined here only
// (🧪 Kit Demo: 3 rounds, everyone picks 1 · 2 · 3 in secret, the highest number nobody else picked scores; not shipped).
// Proves: index.html loads the kit once, before the kit games (♟ grid.js V101.454, 🎲 house.js V101.453); GameKit.create checks the key; the popup header (title with an English · Thai ·
// Korean hover, 🔊/🔇 kept as kdSound, ❓, ✕); the first open = the one-page tour, silent until 🔈 Listen, read line after
// line, the music ducked under it; the music as #2562 (0.25, loop, a duck counter to 0.08, 🔇 / 🔊, hidden page pauses, ✕ stops);
// the lobby (🏆 Top 5 line from GameTop, 🧑‍🎨 face row, the rule, players 3–6 and 🥄 1–3 kept, the clock note); bot names +
// faces in the seats; bots move at random moments; the turn clock (bar, ⏱ 0:ss, ticks in the last 5 s, out of time = the game's
// auto move with the cue 'no'), standing still while ❓ is open and the bot moves held until it closes; the end: the result,
// 🏆 All time Top 5, ⬅ Games · ↻ Play again on one row, "🏆 won X of Y at this table"; GameLog.see → one finished game_plays doc;
// everything fits 320 px with 6 seats. Also runs the harness checks (scripts/lib/game-kit-harness.cjs) a real game will use.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');

const html = fs.readFileSync(path.resolve(H.ROOT, 'public/index.html'), 'utf8');
assert.ok(html.includes('<script src="game-kit.js?v=V') && html.split('game-kit.js?v=').length === 2, 'index.html loads the kit once');
assert.ok(html.indexOf('game-kit.js?v=') < html.indexOf('"grid.js?v=') && html.indexOf('game-kit.js?v=') < html.indexOf('"house.js?v='), 'V101.453 / V101.454: the kit comes before the kit games (♟ grid.js, 🎲 house.js)');

// ---- the fake game: everything a kit game writes itself (count its lines for the "half a day" estimate) --------------------
function demo() {
    var g = null, ui = null, K = GameKit.create({
        key: 'kd', game: 'kitdemo', name: 'Kit Demo', icon: '🧪', th: 'เกมทดลอง', ko: '데모 게임',
        rule: ['Pick 1 · 2 · 3 in secret · 3 rounds<br>The highest number nobody else picked scores', 'เลือก 1 · 2 · 3 แบบลับ · 3 รอบ · เลขสูงสุดที่ไม่ซ้ำใครได้แต้ม', '1 · 2 · 3 중 비밀 선택 · 3라운드 · 겹치지 않은 가장 큰 수가 득점'],
        tour: [['🤫 ทุกคนเลือก 1 2 หรือ 3 แบบลับพร้อมกัน', 'Everyone picks 1, 2 or 3 in secret.'], ['⭐ เลขสูงสุดที่ไม่มีใครซ้ำได้ 1 แต้ม', 'The highest number nobody else picked scores ⭐ 1.'], ['🏆 ครบ 3 รอบ แต้มมากที่สุดชนะ', 'After 3 rounds, most ⭐ wins.']],
        voice: 'kd-voice/t', music: 'assets/sounds/kd-bgm.mp3', seats: [3, 6], turn: 10,
        bots: [['Baron', '1320211'], ['Duchess', '0102031'], ['Broker', '3211102'], ['Collector', '1111111'], ['Heiress', '0000000']],
        timeout: ['out of time = pick 1', 'หมดเวลา = เลือก 1', '시간 초과 = 1 선택'],
        reset: function () { g = null; },
        start: function (K, seed) { g = { ps: K.players(), round: 0, score: [], hist: [] }; g.ps.forEach(function () { g.score.push(0); }); ui = { id: K.newId(), seed: seed }; round(); },
        view: function (K) { return !g ? '' : g.phase === 'end' ? endHtml() : g.phase === 'show' ? showHtml() : pickHtml(); },
        log: function (K) { var end = g && g.phase === 'end'; return g && { id: ui.id, n: g.hist.length, done: end, mode: K.mode(), win: end ? (won() ? 'w' : 'l') : null, score: end ? String(g.score[0]) : '', res: g.hist }; }
    });
    function round() { g.round++; g.phase = 'pick'; g.picks = g.ps.map(function () { return null; }); g.ps.forEach(function (p, s) { if (s) K.bot(function () { g.picks[s] = 1 + Math.floor(Math.random() * 3); K.cue('seat'); settle(); }); }); K.clockStart(function () { g.auto = g.round; pick(1); }); K.render(); }
    function pick(v) { if (!g || g.phase !== 'pick' || g.picks[0] !== null) return; g.picks[0] = v; K.clockStop(); K.cue('seal'); settle(); }
    function settle() { if (g.picks.indexOf(null) < 0) { var top = Math.max.apply(null, g.picks.filter(function (v) { return g.picks.indexOf(v) === g.picks.lastIndexOf(v); }).concat(0)); g.win = top ? g.picks.indexOf(top) : -1; if (g.win >= 0) g.score[g.win]++; g.hist.push((g.win === 0 ? 'w' : '') + (g.auto === g.round ? 'a' : '') + g.picks[0]); g.phase = 'show'; K.cue(g.win === 0 ? 'win' : 'lose'); } K.render(); }
    function won() { return g.score[0] === Math.max.apply(null, g.score); }
    function seats() { return '<div class="kd-seats" id="kd-seats">' + g.ps.map(function (p, s) { return '<div class="kd-seat' + (s ? '' : ' me') + '">' + K.face(s, 22, g.ps) + K.seatName(s, g.ps) + '<i>⭐ ' + g.score[s] + '</i><span class="st">' + (g.picks[s] === null ? '⏳' : '✅') + '</span></div>'; }).join('') + '</div>'; }
    function pickHtml() { return '<div class="kd kd-play">' + K.top('🧪 Round ' + g.round + '/3') + seats() + K.clockHtml() + '<div class="kd-num">' + [1, 2, 3].map(function (v) { return '<button type="button" id="kd-p' + v + '" onclick="kdPick(' + v + ')"' + (g.picks[0] !== null ? ' disabled' : '') + '>' + v + '</button>'; }).join('') + '</div></div>'; }
    function showHtml() { return '<div class="kd kd-show">' + K.top('🧪 Round ' + g.round + '/3') + '<div class="kd-rev" id="kd-rev">' + g.ps.map(function (p, s) { return '<div class="' + (s === g.win ? 'win' : '') + (s ? '' : ' me') + '">' + K.face(s, 22, g.ps) + '<span class="nm">' + K.name(s, g.ps) + '</span><b>' + g.picks[s] + '</b></div>'; }).join('') + '</div><button type="button" class="kd-go" id="kd-next" onclick="kdNext()">' + (g.round < 3 ? 'Next ▸' : '▸ Result') + '</button></div>'; }
    function endHtml() { var rk = g.ps.map(function (p, s) { return s; }).sort(function (a, b) { return g.score[b] - g.score[a] || a - b; }); return K.endHtml('🧪 Result', '<div class="kd-rev" id="kd-rank">' + rk.map(function (s, i) { return '<div class="' + (s ? '' : 'me') + '"><span class="rk">' + (['🥇', '🥈', '🥉'][i] || i + 1) + '</span>' + K.face(s, 22, g.ps) + '<span class="nm">' + K.name(s, g.ps) + '</span><b>⭐ ' + g.score[s] + '</b></div>'; }).join('') + '</div><div class="kd-res' + (won() ? ' win' : '') + '" id="kd-final">' + (won() ? '🏆 You win' : '#' + (rk.indexOf(0) + 1) + ' of ' + g.ps.length) + '</div>'); }
    window.kdPick = pick; window.kdState = function () { return g; };
    window.kdNext = function () { if (!g || g.phase !== 'show') return; if (g.round < 3) return round(); g.phase = 'end'; K.record(won()); K.render(); };
    window.kdOpen = function () { K.open(); };
    var st = document.createElement('style'); st.textContent = '#kdModal .kd-num{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#kdModal .kd-num button{min-height:56px;border-radius:14px;border:1px solid #4c3fa3;background:#1d1a3d;color:#fff;font-weight:900;font-size:1.4em}'; document.head.appendChild(st);
}
const DEMO_LINES = demo.toString().split('\n').length;

(async () => {
  const t = await H.open({ script: '(' + demo.toString() + ')();' });
  const p = t.page, K = (f, ...a) => p.evaluate(([f, a]) => GameKit.all.kd[f](...a), [f, a]);
  // cues: count the notes made in the phone (a fake AudioContext)
  await p.evaluate(() => { window.__osc = 0; window.AudioContext = function () { this.currentTime = 0; this.destination = {}; }; window.AudioContext.prototype.createOscillator = function () { window.__osc++; return { type: '', frequency: {}, connect() {}, start() {}, stop() {} }; }; window.AudioContext.prototype.createGain = function () { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }; });

  // the kit itself
  assert.equal(await p.evaluate(() => typeof GameKit.create), 'function');
  assert.equal(await p.evaluate(() => { try { GameKit.create({ key: 'Bad Key' }); return 'made'; } catch (e) { return 'refused'; } }), 'refused', 'a bad key is refused');
  assert.equal(await p.evaluate(() => GameKit.create({ key: 'kd' }) === GameKit.all.kd), true, 'one kit per key');

  // the first open = the tour; the open (a tap) starts the music, and the voice ducks it
  await p.evaluate(() => kdOpen());
  assert.equal((await t.music('kd')).on, true, 'the open starts the music');
  await H.tour(t, { key: 'kd', lines: 3, voice: 'kd-voice/t' });
  await p.click('#kd-voice'); assert.equal((await t.music('kd')).vol, 0.08, 'the tour voice ducks the music');
  await p.click('#kd-voice'); assert.equal((await t.music('kd')).vol, 0.25, '⏹ Stop: back to 0.25');
  await p.click('#kd-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('kdTourSeen')), '1', 'the tour is remembered');

  // the header and the music
  await H.shell(t, { key: 'kd', name: 'Kit Demo' });
  await H.music(t, { key: 'kd', src: 'assets/sounds/kd-bgm.mp3' });
  assert.equal(await p.evaluate(() => window.__auds.filter((a) => /kd-bgm/.test(a.src)).length), 1, 'one music player');
  const o0 = await p.evaluate(() => window.__osc); await p.evaluate(() => GameKit.all.kd.cue('win')); assert.equal(await p.evaluate(() => window.__osc) - o0, 3, 'a cue = notes made in the phone');
  await p.click('#kd-snd'); await p.evaluate(() => GameKit.all.kd.cue('win')); assert.equal(await p.evaluate(() => window.__osc) - o0, 3, '🔇: no cues'); await p.click('#kd-snd');

  // the lobby: 🏆 Top 5 line, face row, the rule, players 3–6, 🥄 1–3 (kept), the clock note
  assert.ok(await p.$('#kdModal [data-gtop="kitdemo"]'), 'the 🏆 Top 5 line (GameTop) is in the lobby');
  assert.ok(await p.$('#kdModal #pxa-row'), 'the 🧑‍🎨 face row');
  const rule = await p.$eval('#kd-rule1', (e) => [e.innerText, e.title]);
  assert.match(rule[0], /^Pick 1 · 2 · 3 in secret · 3 rounds\nThe highest/, 'the rule in 2 lines, English'); assert.ok(H.TH.test(rule[1]) && H.KO.test(rule[1]), 'its hover is Thai + Korean');
  assert.deepEqual(await p.$$eval('#kdModal .kd-pick[aria-label="Players"] button', (b) => b.map((x) => x.id)), ['kd-n3', 'kd-n4', 'kd-n5', 'kd-n6'], 'players 3–6');
  assert.deepEqual(await p.$$eval('#kdModal .kd-pick[aria-label="Bot level"] button', (b) => b.map((x) => x.textContent)), ['🥄Easy', '🥄🥄Medium', '🥄🥄🥄Hard 🧠'], 'bots 🥄 1–3');
  await p.click('#kd-n6'); await p.click('#kd-lv3');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('kdSeats'), localStorage.getItem('kdLevel')]), ['6', '3'], 'both kept');
  await p.click('#kd-n4'); await p.click('#kd-lv2');
  assert.equal(await p.textContent('#kd-clock'), '⏱ 10 s a turn · out of time = pick 1');
  assert.ok(H.TH.test(await p.getAttribute('#kd-clock', 'title')), 'the clock note: Thai on hover');

  // 🏆 the Top 5 hook: the line and the end board fill when the board answers
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => GameTop._set({ kitdemo: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }), P5);
  assert.match(await p.textContent('#kdModal [data-gtop="kitdemo"]'), /^🏆 🥇9🥈8🥉7คุณ #7$/, 'the lobby line shows the week');

  // a game: seats with bot names + faces, bots move at random moments, the clock
  await K('_bots', 150, 400);
  await p.click('#kd-start');
  assert.equal(await p.$$eval('#kd-seats .kd-seat', (s) => s.length), 4);
  assert.deepEqual(await p.$$eval('#kd-seats .nm', (n) => n.map((x) => x.textContent)), ['You', 'Baron', 'Duchess', 'Broker'], 'the bots have the game\'s names');
  assert.equal(await p.$$eval('#kd-seats .kd-seat', (s) => s.filter((x) => x.querySelector('.kd-av svg')).length), 4, 'every seat has a pixel face');
  assert.match(await p.textContent('#kd-sec'), /^⏱ 0:(10|09)$/, 'the clock starts at the turn length');
  await p.waitForFunction(() => document.querySelectorAll('#kd-seats .st').length && [...document.querySelectorAll('#kd-seats .st')].slice(1).every((x) => x.textContent === '✅'), null, { timeout: 5000 });
  assert.equal(await p.textContent('#kd-seats .kd-seat.me .st'), '⏳', 'the bots moved, I have not');
  await p.click('#kd-p3');
  await p.waitForSelector('#kd-rev');

  // out of time = the game's auto move, the cue 'no', ticks in the last 5 s
  await K('_clock', 6, 40);
  const o1 = await p.evaluate(() => window.__osc);
  await p.click('#kd-next');
  await p.waitForSelector('#kd-rev', { timeout: 5000 });
  assert.match((await t.logs()).pop().res[1], /^w?a1$/, 'out of time = pick 1 (the game\'s auto move)');
  assert.ok(await p.evaluate(() => window.__osc) - o1 >= 6, 'ticks in the last 5 s and the cue \'no\'');

  // ❓ during a round: the clock stands still, the bot moves wait, then go on when the tour closes
  await K('_clock', 10, 200); await K('_bots', 300, 350);
  await p.click('#kd-next'); await p.click('#kd-help');
  assert.ok(await p.isVisible('#kd-tour'));
  const l0 = await K('left');
  await p.waitForTimeout(700);
  assert.equal(await K('left'), l0, 'the clock stands still while ❓ is open');
  assert.deepEqual(await p.evaluate(() => kdState().picks.slice(1)), [null, null, null], 'the bot moves wait while ❓ is open');
  await p.click('#kd-tnext');
  assert.ok(await p.isVisible('#kd-seats'), 'back to the round');
  await p.waitForFunction(() => [...document.querySelectorAll('#kd-seats .st')].slice(1).every((x) => x.textContent === '✅'), null, { timeout: 3000 });
  await p.waitForFunction((l) => GameKit.all.kd.left() < l, l0, { timeout: 3000 });
  await p.click('#kd-p2'); await p.waitForSelector('#kd-rev');
  await K('_clock', 10, 1000);

  // the end: result, 🏆 All time Top 5, ⬅ Games · ↻ Play again on one row, game_plays
  await p.click('#kd-next');
  assert.ok(await p.isVisible('#kd-rank'));
  await H.endRow(t, { key: 'kd' });
  assert.equal(await p.$$eval('#kdModal [data-gtop-end="kitdemo"] .gtop-r', (r) => r.length), 5, '🏆 All time Top 5 on the end screen');
  assert.match(await p.textContent('#kdModal [data-gtop-end="kitdemo"]'), /You #7/);
  const end = await p.evaluate(() => { const a = document.querySelector('#kd-rank'), b = document.querySelector('[data-gtop-end]'), c = document.querySelector('.kd-endrow'); return a.getBoundingClientRect().top < b.getBoundingClientRect().top && b.getBoundingClientRect().top < c.getBoundingClientRect().top; });
  assert.ok(end, 'result, then the board, then the row');
  const play = await t.lastPlay();
  assert.equal(play.g, 'kitdemo'); assert.equal(play.mode, '4p-l2'); assert.equal(play.res.length, 3); assert.equal(play.n, 3); assert.ok(['w', 'l'].includes(play.win));
  assert.equal((await t.logs()).filter((x) => x.done).length, 1, 'one finished game');
  const id1 = play.id;

  // ↻ Play again = a new game; ⬅ Games closes the popup and stops the music; the next open is the lobby with "won X of Y"
  await p.click('#kd-again'); assert.ok(await p.isVisible('#kd-seats'), '↻ Play again starts a new game');
  assert.notEqual((await t.logs()).pop().id, id1, 'a new game id');
  await K('lobby');
  assert.match(await p.textContent('#kd-won'), /^🏆 won [01] of 1 at this table$/);
  // fit: lobby, a round and the end with 6 seats at 320 / 360 px
  await K('lobby'); await p.click('#kd-n6');
  await H.fit(t, { key: 'kd', cut: '.kd-pick button small, .kd-go, .kd-top h3' });
  await K('_bots', 50, 80);
  await p.click('#kd-start');
  assert.equal(await p.$$eval('#kd-seats .kd-seat', (s) => s.length), 6);
  await H.fit(t, { key: 'kd', cut: '.kd-seat .nm, .kd-num button', down: true });
  await p.evaluate(async () => { for (let i = 0; i < 60 && !document.getElementById('kd-rank'); i++) { const n = document.getElementById('kd-next'); if (n) n.click(); else { const b = document.querySelector('#kd-p1:not([disabled])'); if (b) b.click(); } await new Promise((r) => setTimeout(r, 120)); } });
  assert.ok(await p.isVisible('#kd-rank'), 'a 6-seat game reaches the end');
  await H.fit(t, { key: 'kd', cut: '.kd-rev .nm, .kd-go, .kd-back' });
  await H.endRow(t, { key: 'kd' });

  // ✕ / ⬅ Games: closed, the music stops, the timers stop
  await p.click('#kd-games');
  assert.equal(await p.isVisible('#kdModal'), false, '⬅ Games closes the popup');
  assert.equal((await t.music('kd')).on, false, 'closing stops the music');
  await t.done('game-kit-qa: OK — index.html loads it once, before ♟ and 🎲; header 🔊 ❓ ✕ (EN · TH · KO hover, kdSound kept); first open = one-page tour, silent until 🔈 Listen, line after line, ducks the music; music 0.25 loop, duck counter 0.08, 🔇/🔊, hidden pauses, close stops; cues; lobby Top 5 line, faces, rule, 3–6 × 🥄 1–3 kept, clock note; bot names + faces, bots ⏳ → ✅; clock ticks, out of time = auto move, still while ❓ open (bot moves held); end = result + All time Top 5 + ⬅ Games · ↻ Play again one row; game_plays kitdemo 4p-l2 × 3; won X of Y; 6 seats fit 320 / 360 px; demo game ' + DEMO_LINES + ' lines');
})().catch((e) => { console.error(e); process.exit(1); });
