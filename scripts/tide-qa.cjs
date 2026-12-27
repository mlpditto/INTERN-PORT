// V101.478 ⛵ Tide Vault · a cave-dive press-your-luck vs bots (docs/features/tide-vault.md) on the REAL index.html through the 🧰 kit
// harness, phone 390 × 844 + 320 / 360 px. Proves: the 17th tile (phone row after ◈, PC 🎮 Games tile and 🎮 menu, all tideOpen()),
// English first, Thai + Korean + 👥 🤖 3–6 on hover, 🔒 LV.6 (owner 2026-12-07); the first open = the one-page tour with the doc's 6
// rules-page lines (EN + TH), silent until 🔈 Listen; the header 🎵 🔊 ❓ ✕ (rule 20); the lobby (seats 3 · 4 · 5 · 6, 🥄 levels,
// 📄 Rules EN then TH); a full 4-dive seeded game vs bots with the kit's speed hooks — Depth 1 auto-entry (rule 6), the secret pick
// (⏳ / ✅ only, the screen unchanged when the other seats' hidden picks change — rule 11), a timeout → ⚓ Anchor that keeps 🫧 (rule 8),
// 🌊 FLOODED! (rule 9 C), 🫧 Vent (rule 9 B), ⚓ Anchor (rule 9 A), the reveal with ▸ Next, the result (places by 🏦, 💥, per-dive
// breakdown), 🏆, game_plays; 320 / 360 px fit for 3–6 seats (3–4 one row, 5–6 two rows), targets ≥ 44 px (rule 22); English on
// screen + TH / KR titles (rule 21); never "night" / "คืน" (rule 23). Every assert's message quotes the doc's rule it checks.
// TIDE_SHOTS=<dir> saves the screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.TIDE_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const read = (f) => fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');
const TideRules = require(path.resolve(H.ROOT, 'public/tide-rules.js'));

// ---- the wiring (static) ---------------------------------------------------------------------------------------------------------
const html = read('public/index.html');
assert.ok(/<title>Internship Portfolio \(V101\.\d+\)<\/title>/.test(html), 'the title carries an intern V101.x version');
for (const f of ['tide-rules.js', 'tide.js']) assert.ok(new RegExp('<script src="' + f.replace('.', '\\.') + '\\?v=V101\\.\\d+" defer></script>').test(html), f + ' is loaded (defer, ?v=)');
assert.ok(html.indexOf('"game-kit.js') < html.indexOf('"tide-rules.js') && html.indexOf('"mosaic.js') < html.indexOf('"tide-rules.js') && html.indexOf('"tide-rules.js') < html.indexOf('"tide.js') && html.indexOf('"tide.js') < html.indexOf('"game-lock.js'), 'the kit → mosaic → tide-rules → tide → game-lock');
assert.ok(/'mosaic', 'tide'(, 'fume')?(, 'karaoke')?(, 'snap')?\]/.test(read('firestore.rules')), "rule 14: game_plays: game 'tide' (firestore.rules — deploy rules)");
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) {
  const T = require(path.resolve(H.ROOT, f)); assert.ok(T.GAMES.includes('tide'), f + ': a 🏆 board for tide');
  const ps = [{ userId: 'a', game: 'tide', mode: '4p-l3', win: 'w', endedAt: 1 }, { userId: 'a', game: 'tide', mode: '4p-l2', win: 'w', endedAt: 2 }, { userId: 'b', game: 'tide', mode: '6p-l3', win: 'l', endedAt: 3 }];
  assert.deepEqual(T.board(ps, 'tide').map((r) => [r.userId, r.v]), [['a', 1]], '🏆 Top 5 counts games won against 🥄🥄🥄 Hard bots (<n>p-l3)');
}
assert.equal(read('public/game-top-rank.js'), read('functions/game-top-rank.js'), 'the two GameTopRank copies stay identical');
assert.match(read('public/christmas.js'), /'mosModal', 'tvModal'(, 'fhModal')?(, 'karModal')?(, 'snapModal')?(, 'ichModal')?(, 'kidneyModal')?\]/, 'the season music / snow go quiet while ⛵ is open');
const src = read('public/tide.js') + read('public/tide-rules.js');
assert.ok(!/\bnight|คืน/i.test(src), 'rule 23: the words are "game" and "dive" / "round" — never "night" / "คืน" (code and UI)');
assert.ok(!/tv show|game show/i.test(src), 'our own mechanics and theme — no commercial game or TV show in code or UI');
assert.match(read('public/tide.js'), /tide-voice\/t/, 'the tour voice tide-voice/t1…t6 referenced (recorded later)');

(async () => {
  const t = await H.open({ local: { tvSound: 'on', tvAnimSeen: '1' } });   // V101.495: the step tutorial has its own test (tide-tutorial-qa)
  const p = t.page, G = () => p.evaluate(() => JSON.parse(JSON.stringify(TV._g()))), ph = () => p.evaluate(() => TV._ui().phase);
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);
  const words = [];   // rule 23: every text + title seen in the popup
  const grab = async () => words.push(await p.$eval('#tvModal', (m) => m.innerText + ' ' + [...m.querySelectorAll('[title],[aria-label]')].map((e) => (e.title || '') + ' ' + (e.getAttribute('aria-label') || '')).join(' ')));

  // ---- the doorway: 17th tile, hover, menu + PC tile, 🔒 LV.6 --------------------------------------------------------------------
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 23); const last = tiles[16];
  assert.equal(last.id, 'sch-tide-btn', 'user POV 1: Games grid ▸ ⛵ Tide Vault (17th tile, after ◈)'); assert.equal(last.t, '⛵Tide'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^Tide Vault · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 🤖 3–9', 'rule 21: hover = English · Thai, Korean, 👥 🤖 3–9');
  assert.deepEqual(await p.$eval('#u-tide-chip', (b) => [b.textContent, b.getAttribute('onclick')]), ['⛵Tide Vaultdive & bank pearls', 'tideOpen()'], 'user POV 1: 🎮 menu ▸ ⛵ Tide Vault');
  assert.deepEqual(await p.$eval('#gs-tide', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['⛵TideVaultdive&bankpearls', 'tideOpen()'], 'user POV 1: 🎮 Games ▸ ⛵ Tide Vault');
  assert.equal(await p.evaluate(() => GameLock.need('tide')), 6, 'user POV 1: Below LV.6: 🔒 (owner 2026-12-07 — Open #1 = A, LV.6)');
  assert.equal(await p.evaluate(() => GameLock.opens(6)), "🃏 Liar's Ledger · ⛵ Tide Vault · 🧪 Fume Hall", 'LV.6 opens 🃏 · ⛵ · 🧪 (V101.496)');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 24; updateGrandLineDashboard(); return lvNow; }), 3);
  assert.equal(await p.$eval('#sch-tide-btn', (e) => e.classList.contains('gl-lock') && e.querySelector('.gl-b').textContent), '🔒 LV.6', 'user POV 1: Below LV.6: `🔒 LV.6`');
  await p.evaluate(() => { const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });
  await p.click('#sch-tide-btn');
  assert.equal(await p.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent].join()), 'flex,🔒 Tide Vault', 'user POV 1: … and the lock sheet, not the game');
  await p.click('#gl-close');

  // ---- rules 20–21: the first open = the one-page rules (6 lines, EN then TH), silent until 🔈 Listen ------------------------------
  await p.evaluate(() => tideOpen());
  assert.equal(await p.textContent('#tv-tour h3'), '⛵ Tide Vault');
  await H.tour(t, { key: 'tv', lines: 6, voice: 'tide-voice/t' });
  assert.deepEqual(await p.$$eval('#tv-tour .tv-rule b', (b) => b.map((x) => x.textContent)), [
    '4 dives into a 6-chamber cave. Everyone starts in Chamber 1, then chooses at each step in secret.',
    '🤿 Push to split the next chamber’s pearls. Any leftover pearls stay on the cave floor.',
    '⚓ Anchor to leave safely, bank your pouch, and split the floor pearls — leave alone for a 🐚 +3 bonus.',
    'Watch the public Tide Bag (+1 to +4 and 🌀 repeat). If the Tide hits 10, everyone still inside loses their pouch.',
    '🫧 Vent (once a game): stay in, take +2 pearls, and cut this step’s Tide surge in half for everyone inside.',
    'Most pearls banked after 4 dives wins. ⏱ 15 s a step — out of time Anchors safely.'], 'rule 21: the 📄 rules page = the doc\'s 6 lines, English first');
  assert.ok(await p.$$eval('#tv-tour .tv-rule', (r) => r.every((x) => /[฀-๿]/.test(x.querySelector('small').textContent) && /[가-힯]/.test(x.title))), 'rule 21: Thai under each line, Korean in title');
  await grab(); await shot('tide-tour');
  await p.click('#tv-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('tvTourSeen')), '1', 'the tour is seen once (tvTourSeen)');

  // ---- rule 20: the header 🎵 🔊 ❓ ✕ + the music ---------------------------------------------------------------------------------
  await H.shell(t, { key: 'tv', name: 'Tide Vault' });
  assert.ok(await p.isVisible('#tv-mus'), 'rule 20: 🎵 BGM toggle in the header');
  await H.music(t, { key: 'tv', src: 'assets/sounds/tide-bgm.mp3' });
  await p.click('#tv-mus'); assert.equal((await t.music('tv')).on, false, 'rule 20: 🎵 off stops the music alone');
  assert.equal(await p.evaluate(() => localStorage.getItem('tvMusic')), 'off'); await p.click('#tv-mus');

  // ---- the lobby (rule 2 + user POV 2) -----------------------------------------------------------------------------------------------
  assert.deepEqual(await p.$$eval('#tvModal .tv-pick button', (b) => b.map((x) => x.id)), ['tv-n3', 'tv-n4', 'tv-n5', 'tv-n6', 'tv-n7', 'tv-n8', 'tv-n9', 'tv-lv1', 'tv-lv2', 'tv-lv3'], 'rule 2: seats 3 · 4 · 5 · 6 · 7 · 8 · 9 + 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard');
  assert.equal(await p.$eval('#tv-n4', (e) => e.classList.contains('on')), true, 'rule 2: 4 seats by default');
  assert.equal(await p.textContent('#tv-start'), '▸ Start', 'user POV 2: ▸ Start');
  await p.click('#tv-n6'); await p.click('#tv-lv3');
  assert.deepEqual(await p.evaluate(() => [localStorage.getItem('tvSeats'), localStorage.getItem('tvLevel')]), ['6', '3'], 'the lobby picks are kept (tvSeats, tvLevel)');
  await p.click('#tv-n4'); await p.click('#tv-lv2');
  assert.match(await p.$eval('#tv-rule1', (e) => e.innerText), /^4 dives · 🤿 Push · ⚓ Anchor · 🫧 Vent in secret\nthe Tide hits 10 = pouches lost · most banked wins$/, 'user POV 2: the rule in 2 lines');
  assert.ok(H.TH.test(await p.$eval('#tv-rule1', (e) => e.title)), 'rule 21: Thai on hover');
  assert.equal(await p.textContent('#tv-clock'), '⏱ 15 s a step · out of time = ⚓ Anchor · 4 dives · about 4–6 min', 'rules 1 + 7 + 8: 15 s a step, out of time = Anchor, ~4–6 min');
  assert.ok(await p.$('#tvModal [data-gtop="tide"]'), 'user POV 2: the 🏆 Top 5 line (GameTop board tide)');
  { const r = await p.evaluate(() => { const a = document.getElementById('tv-rules').getBoundingClientRect(), b = document.getElementById('tv-start').getBoundingClientRect(); return { row: document.getElementById('tv-rules').parentElement === document.getElementById('tv-start').parentElement && document.getElementById('tv-start').parentElement.id === 'tv-gorow', sameLine: Math.abs(a.top - b.top) < 2 && Math.abs(a.height - b.height) < 2, left: a.right <= b.left, wider: b.width > a.width }; });
    assert.deepEqual(r, { row: true, sameLine: true, left: true, wider: true }, 'V101.484 owner: 📄 Rules │ ▸ Start in one row, Rules left, Start wider'); }
  await p.click('#tv-rules');
  assert.equal(await p.$$eval('#tv-rulelist li', (l) => l.length), 6, 'rule 21: 📄 Rules = 6 lines');
  assert.ok(await p.$$eval('#tv-rulelist li', (l) => l.every((x) => !/[฀-๿]/.test(x.querySelector('b').textContent) && /[฀-๿]/.test(x.querySelector('small').textContent))), 'rule 21: the 📄 Rules page shows EN then TH');
  await grab(); await shot('tide-rules');
  await p.click('#tv-rback');
  assert.ok(await p.isVisible('#tv-start'), 'back to the lobby');
  await grab(); await shot('tide-lobby');
  await H.fit(t, { key: 'tv', cut: '.tv-pick button, .tv-top h3, #tv-start, #tv-clock' });

  // ---- a full seeded game vs 3 🥄🥄 bots (4 seats) --------------------------------------------------------------------------------
  const P5 = [1, 2, 3, 4, 5].map((i) => ({ name: 'P' + i, v: 10 - i, px: '1320211' }));
  await p.evaluate((top) => GameTop._set({ tide: { week: { top: top.slice(0, 3), me: { r: 7, v: 1 } }, all: { top, me: { r: 7, v: 1 } } } }), P5);
  await p.evaluate(() => {
    window.__cues = []; const c = TV.K.cue; TV.K.cue = function (k) { window.__cues.push([TV._ui() && TV._ui().phase, k]); return c.apply(this, arguments); };
    TV.K._clock(999, 1e7); TV.K._bots(20, 60); TV._ms({ gap: 40 }); TV.K.start(4242);
  });
  const botsIn = () => p.waitForFunction(() => { const g2 = TV._g(); return TV._ui().phase === 'choose' && g2.state.every((x, s) => s === 0 || x !== 'in' || !!g2.pick[s]); }, null, { timeout: 10000 });
  const toReveal = () => p.waitForFunction(() => TV._ui().phase === 'reveal', null, { timeout: 10000 });
  await botsIn();
  let g = await G();
  assert.deepEqual([g.n, g.D, g.d, g.depth, g.banked, g.vent], [4, 4, 1, 1, [0, 0, 0, 0], [1, 1, 1, 1]], 'rules 1–3: 4 seats · 4 dives · 🏦 0 · 🫧 1');
  assert.deepEqual(g.pouch, [1, 1, 1, 1], 'rule 6: Chamber 1 → floor(6 / 4) = 1 into every 🎒');
  assert.equal(await p.textContent('#tv-floorv'), 'Floor 🦪 2', 'rule 6: the remainder 2 → the floor');
  assert.match(await p.textContent('#tv-start'), new RegExp('^Chamber 1: \\+1 🦪 each · 2 to the floor · surge ' + TideRules.tokenText(g.spent[0]).replace('+', '\\+')), 'rule 6 + user POV 3: everyone enters Chamber 1, the 1st surge drawn');
  assert.equal(await p.textContent('#tv-title'), 'Dive 1 of 4 · Depth 2', 'user POV 4: the first choice is for Depth 2 (no choice on Depth 1)');
  assert.equal(await p.textContent('#tv-phase'), 'Choose');
  assert.equal(await p.$eval('#tv-sec', (e) => e.textContent), '⏱ 0:15', 'rule 7: ⏱ 15 s a step');
  assert.equal(await p.textContent('#tv-tidev'), String(g.tide), 'rule 10: 🌊 Tide public');
  assert.equal(await p.$$eval('#tv-bag .tv-tok', (x) => x.length), 8, 'rule 10: the 8 tokens of the Tide Bag');
  assert.equal(await p.$$eval('#tv-bag .tv-tok.used', (x) => x.length), 1, 'rule 10: the spent token crossed');
  assert.deepEqual(await p.$$eval('#tv-ch > div b', (b) => b.map((x) => +x.textContent)), [6, 8, 10, 12, 16, 20], 'rules 5 + 10: all 6 chamber pools shown from the start');
  const seatRows = () => p.$eval('#tv-seats', (s) => ({ n: s.children.length, rows: new Set([...s.children].map((c) => Math.round(c.getBoundingClientRect().top))).size }));
  assert.deepEqual(await seatRows(), { n: 4, rows: 1 }, 'rule 22: 4 seats on one row');
  // user POV 4: the seat strip — ⏳ / ✅ + 🏦 + 🎒 + 🫧, never the pick
  const strip = await p.$$eval('#tv-seats .tv-seat', (x) => x.map((e) => [e.querySelector('.st').textContent, e.querySelector('.bk').textContent, e.querySelector('.pc').textContent]));
  assert.deepEqual(strip, [['⏳', '🏦 0', '🎒 1 🫧'], ['✅', '🏦 0', '🎒 1 🫧'], ['✅', '🏦 0', '🎒 1 🫧'], ['✅', '🏦 0', '🎒 1 🫧']], 'user POV 4 + rule 10: ⏳ / ✅, 🏦, 🎒 and 🫧 per seat (Open #3 = A: 🫧 public)');
  const big = async (sel) => { const bad = await p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getBoundingClientRect().height < 44 || x.getBoundingClientRect().width < 44).map((x) => x.id), sel); if (bad.length) console.log('small targets', bad); return !bad.length; };
  assert.ok(await big('#tv-push, #tv-anchor, #tv-vent, #tv-tlog, #tv-trules'), 'rule 22: buttons ≥ 44 px (Push, Anchor, Vent, Dive log, Rules)');
  assert.ok(await p.$$eval('#tv-push, #tv-anchor, #tv-vent', (b) => b.every((x) => /[฀-๿]/.test(x.title) && /[가-힯]/.test(x.title))), 'rule 21: Thai + Korean in title');
  // rule 11: the other seats' picks are never on my screen — the screen does not change when they change under it
  const same = async (label) => {
    const before = await p.$eval('#tvModal .modal-content', (c) => c.innerHTML);
    const after = await p.evaluate(() => {
      const g2 = TV._g(), keep = g2.pick.slice();
      g2.pick = g2.pick.map((k, s) => (s && k ? (k === 'push' ? 'anchor' : k === 'anchor' ? 'vent' : 'push') : k));
      TV.K.render(); const out = document.querySelector('#tvModal .modal-content').innerHTML;
      g2.pick = keep; TV.K.render(); return out;
    });
    assert.equal(after, before, label);
  };
  await same('rule 11: the bots\' hidden picks change under the choose screen — not one character of it changes');
  const aria = await p.$eval('#tvModal', (m) => [...m.querySelectorAll('[aria-label],[title]')].map((e) => (e.getAttribute('aria-label') || '') + ' ' + (e.title || '')).join(' ') + m.innerText);
  assert.ok(!/\b(pushed|anchors|chose (push|anchor|vent))\b/i.test(aria.replace(/You chose/g, '')), 'rule 11: no other seat\'s pick in text, title or aria');
  await grab(); await shot('tide-choose');

  // ---- every step of the game: my plan per dive ------------------------------------------------------------------------------------
  // Dive 1: the clock runs out at Depth 2 (rule 8: ⚓ Anchor, 🫧 kept) · Dive 2: Push, then a forced high tide → 🌊 FLOODED! ·
  // Dive 3: 🫧 Vent at Depth 2, ⚓ Anchor at Depth 3 · Dive 4: Push to Depth 4, then Anchor.
  let reveals = 0, sawFlood = false, sawVent = false, sawAnchor = false, sawTimeout = false;
  for (let guard = 0; guard < 60; guard++) {
    const u = await ph(); if (u === 'end') break;
    if (u === 'choose') {
      g = await G();
      const inside = g.state[0] === 'in', d = g.d, st = g.depth + 1;
      if (inside) {
        await botsIn();
        if (d === 1 && st === 2) {   // rule 8: the real step clock runs out (1 s, a 300 ms tick) — I pick nothing
          await p.evaluate(() => { TV._sec({ step: 1 }); TV.K._clock(1, 300); TV.K.lobby(); });
          await p.evaluate(() => { TV.K._clock(999, 1e7); TV.K._bots(20, 60); TV._ms({ gap: 40 }); TV._sec({ step: 1 }); TV.K._clock(1, 300); TV.K.start(4242); });
          await botsIn();
          assert.equal(await p.$eval('#tv-sec', (e) => e.textContent), '⏱ 0:01');
          await toReveal();
          g = await G();
          assert.ok(g.last.anchors.includes(0) && g.state[0] === 'anchored', 'rule 8: out of time → my seat defaults to ⚓ Anchor (a safe exit)');
          assert.equal(g.vent[0], 1, 'rule 8: the clock never spends 🫧');
          assert.ok(g.banked[0] >= 1, 'rule 9 A: the Anchor banked my 🎒');
          sawTimeout = true;
          await p.evaluate(() => { TV._sec({ step: 15 }); TV.K._clock(999, 1e7); });
          continue;
        }
        if (d === 2 && st === 3) {   // a forced high tide: every token left floods
          await p.evaluate(() => { const g2 = TV._g(); g2.tide = 9; TV.K.render(); });
          await p.click('#tv-push');
        } else if (d === 3 && st === 2) {
          assert.ok(await p.$eval('#tv-vent', (b) => !b.disabled), 'rule 7: 🫧 Vent is there while I hold 🫧 1');
          await p.click('#tv-vent');
          assert.equal(await p.textContent('#tv-msg'), 'You chose 🫧 Vent · waiting…', 'rule 11: my own pick shows to me');
        } else if ((d === 3 && st === 3) || (d === 4 && st >= 4)) await p.click('#tv-anchor');
        else await p.click('#tv-push');
      }
      await toReveal();
    }
    // the reveal (user POV 5)
    g = await G(); reveals++;
    const r = g.last;
    assert.equal(await p.textContent('#tv-phase'), 'Step reveal');
    assert.equal(await p.textContent('#tv-tidev'), String(g.tide), 'user POV 5: the new 🌊 Tide bar');
    assert.equal(await p.$$eval('#tv-bag .tv-tok.used', (x) => x.length), g.spent.length, 'rule 10: every spent token crossed on the bag strip');
    if (r.anchors.length) assert.match(await p.textContent('#tv-ranchor'), new RegExp('^⚓ .* anchored'), 'user POV 5: who Anchored');
    else assert.equal(await p.textContent('#tv-ranchor'), 'Nobody anchored');
    if (r.lone >= 0) assert.match(await p.textContent('#tv-ranchor'), /🐚 lone bonus \+3/, 'rule 9 A: the 🐚 lone bonus shows');
    if (!r.ended) assert.match(await p.textContent('#tv-rsurge'), new RegExp('^Surge ' + TideRules.tokenText(r.token).replace('+', '\\+')), 'user POV 5: the surge token drawn');
    if (r.flooded) {
      assert.equal(await p.$eval('#tv-rflood', (e) => e.firstChild.textContent), '🌊 FLOODED!', 'user POV 5: 🌊 FLOODED!');
      if (r.lost[0] !== undefined) {
        sawFlood = true;
        assert.equal(g.pouch[0], 0, 'rule 9 C: my unbanked 🎒 is lost'); assert.equal(g.res[0][g.res[0].length - 1], 'x', 'rule 14: the dive counts x');
        assert.match(await p.textContent('#tv-rflood'), /You −\d+/, 'user POV 5: who lost what');
        assert.equal(await p.$eval('#tv-seat0 .st', (e) => e.textContent), '💥', 'user POV 5: my seat shows 💥');
        await grab(); await shot('tide-flood');
      }
    } else if (!r.ended) assert.match(await p.textContent('#tv-rsplit'), new RegExp('^Chamber ' + r.depth + ': \\+' + r.each + ' 🦪 each'), 'user POV 5: the next chamber\'s pearl split');
    if (r.vents.includes(0)) {
      sawVent = true;
      assert.match(await p.textContent('#tv-rvent'), /^🫧 .*You.* vented/, 'user POV 5: whether anyone Vented');
      assert.equal(r.eff, Math.floor(r.raw / 2), 'rule 9 B: the surge halved');
      assert.equal(g.vent[0], 0, 'rule 7: 🫧 spent'); assert.equal(await p.$eval('#tv-seat0 .pc', (e) => e.textContent.includes('🫧')), false, 'rule 10: my seat no longer shows 🫧');
      await grab(); await shot('tide-vent');
    }
    if (r.anchors.includes(0) && g.d === 3) {
      sawAnchor = true;
      assert.equal(await p.$eval('#tv-seat0 .st', (e) => e.textContent), '⚓', 'user POV 5: my seat shows ⚓');
      assert.match(await p.textContent('#tv-ranchor'), /You \+\d+/, 'rule 9 A: what my Anchor banked');
      await grab(); await shot('tide-anchor');
    }
    if (reveals === 1) await same('rule 11: the reveal is drawn from the settled step only');
    if (reveals === 2) {
      await p.click('#tv-tlog'); assert.equal(await p.$$eval('#tv-log tbody tr', (x) => x.length), 4, 'Dive log: one row a seat'); await grab(); await shot('tide-log'); await p.click('#tv-back');
      await H.fit(t, { key: 'tv', cut: '.tv-tok, .tv-ch > div, .tv-seat .nm, .tv-seat .pc, .tv-tabs button, .tv-top h3, #tv-next' });
    }
    assert.ok(await p.isVisible('#tv-next'), 'Open #4 = A: the reveal waits for ▸ Next with bots');
    if (r.diveOver && g.d === 4) { assert.equal(await p.textContent('#tv-next'), '▸ See the result'); await shot('tide-reveal-last'); }
    else if (r.diveOver) assert.equal(await p.textContent('#tv-next'), '▸ Next dive');
    await p.click('#tv-next');
  }
  assert.ok(sawTimeout && sawFlood && sawVent && sawAnchor, 'the game covered timeout · flood · Vent · Anchor (' + [sawTimeout, sawFlood, sawVent, sawAnchor] + ')');
  const cues = await p.evaluate(() => window.__cues.slice());
  assert.ok(cues.every(([phase, k]) => phase === 'end' || ['tap', 'lock', 'reveal', 'flood', 'safe', 'tick', 'no'].includes(k)), 'no win / lose sound during play ' + JSON.stringify(cues));

  // ---- the result (rules 12–14, user POV 6) ------------------------------------------------------------------------------------------
  assert.equal(await ph(), 'end');
  g = await G();
  const v = await p.evaluate(() => TideRules.view(TV._g(), 0)), pl = v.over.places;
  assert.equal(g.dives.length, 4, 'rule 1: 4 dives');
  const brk = g.res[0].map((x) => (x === 'x' ? '💥0' : '+' + x)).join(' · ');
  assert.equal(await p.textContent('#tv-score'), '🏦 ' + g.banked[0] + ' pearls banked · ' + brk, 'user POV 6: my 🏦 and the per-dive breakdown (+11 · +16 · 💥0 · +21)');
  assert.ok(brk.includes('💥0'), 'user POV 6: the flooded dive shows 💥0');
  const rows = await p.$$eval('#tv-places tbody tr', (tr) => tr.map((x) => [...x.children].map((c) => c.textContent)));
  assert.equal(rows.length, 4, 'rule 12: the places of the whole table');
  assert.ok(rows.every((r2, i) => i === 0 || +r2[0] >= +rows[i - 1][0]) && rows.every((r2, i) => i === 0 || +r2[2] <= +rows[i - 1][2]), 'rule 12: ranked by most 🏦');
  const meRow = rows.find((r2) => r2[1] === 'You');
  assert.deepEqual([+meRow[0], +meRow[2], +meRow[3]], [pl[0], g.banked[0], g.floods[0]], 'rules 12–13: my place, 🏦 and 💥');
  assert.match(await p.textContent('#tv-final'), pl[0] === 1 ? /^(🏆 You win|🤝 You share 1st)/ : /^You \d(st|nd|rd|th)/, 'user POV 6: podium / place');
  await H.endRow(t, { key: 'tv' });
  assert.equal(await p.textContent('#tv-games'), '⬅ Lobby', 'user POV 6: ⬅ Lobby · ↻ Play again');
  assert.equal(await p.$$eval('#tvModal [data-gtop-end="tide"] .gtop-r', (r2) => r2.length), 5, 'user POV 6: 🏆 All time Top 5');
  await grab(); await shot('tide-end');
  await H.fit(t, { key: 'tv', cut: '.tv-top h3, #tv-final, .tv-tbl td.nm' });
  const play = await t.lastPlay();
  assert.deepEqual([play.g, play.mode, play.n, play.win, play.score], ['tide', '4p-l2', 4, pl[0] === 1 ? 'w' : 'l', String(g.banked[0])], "rule 14: game_plays: game 'tide', mode '<n>p-l<lv>', rounds = 4, score = my banked pearls, win w | l");
  assert.deepEqual(play.res, g.res[0].map(String), "rule 14: res = each dive's banked pearls or 'x' on a flood");
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('tvStats'))['4p-l2'].n === 1), '🏆 won X of Y at this table (tvStats)');

  // ---- rule 22: 320 / 360 px, 3–4 seats on one row, 5–6 on two rows -------------------------------------------------------------------
  for (const n of [3, 4, 5, 6, 9]) {
    await p.evaluate((k) => { TV.K.set('n', k); TV.K._clock(999, 1e7); TV.K._bots(60000, 60001); TV.K.start(5); }, n);
    for (const [w, hh] of [[320, 568], [360, 640]]) {
      await p.setViewportSize({ width: w, height: hh });
      assert.deepEqual(await seatRows(), { n, rows: n <= 4 ? 1 : 2 }, 'rule 22: ' + n + ' seats at ' + w + ' px — ' + (n <= 4 ? 'one row' : '2 rows'));
      // V101.479: one line = every token's top within 4 px (a second row sits ~20 px lower) — on the Linux runner 🌀 falls back to a taller
      // font and its centred box starts 1 px higher, which an exact-equal check read as a second line (#2602, #2603); the numbers print on a fail
      const bag = await p.$eval('#tv-bag', (b) => { const tops = [...b.querySelectorAll('.tv-tok')].map((c) => c.getBoundingClientRect().top); return { spread: Math.round(Math.max(...tops) - Math.min(...tops)), sw: b.scrollWidth, cw: b.clientWidth, w: [...b.querySelectorAll('.tv-tok')].map((c) => Math.round(c.getBoundingClientRect().width) + '/' + c.scrollWidth) }; });
      assert.ok(bag.spread <= 4 && bag.sw <= bag.cw + 1, 'rule 22: the bag strip on one line, no sideways scroll (' + n + ' seats, ' + w + ' px) — ' + JSON.stringify(bag));
      assert.ok(await p.$eval('#tv-tide', (b) => b.scrollWidth <= b.clientWidth + 1), 'rule 22: the tide bar fits');
      assert.ok(await big('#tv-push, #tv-anchor, #tv-vent'), 'rule 22: buttons ≥ 44 px tall at ' + w + ' px');
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await H.fit(t, { key: 'tv', cut: '.tv-tok, .tv-ch > div, .tv-seat .nm, .tv-seat .pc, .tv-seat .bk, .tv-picks button small, .tv-tabs button, .tv-top h3' });
    if (n === 6) { await grab(); await shot('tide-6seats'); }
  }
  // rule 22: the 6-seat end screen fits 320 px too
  await p.evaluate(() => { const g2 = TV._g(); TV.K.stop(); while (g2.phase !== 'over') { if (g2.phase === 'choose') TideRules.settle(g2); TideRules.next(g2); } TV._ui().phase = 'end'; TV.K.render(); });
  await H.fit(t, { key: 'tv', cut: '.tv-top h3, #tv-final, .tv-tbl td.nm' });

  // rule 23: never "night" / "คืน" anywhere the player read
  assert.ok(words.length >= 8 && words.every((w) => !/\bnight|คืน/i.test(w)), 'rule 23: "game" and "dive" — never "night" / "คืน" on any screen or hover');

  await p.click('#tv-close');
  assert.equal(await p.isVisible('#tvModal'), false); assert.equal((await t.music('tv')).on, false, '✕ stops the music');
  await t.done('tide-qa: OK — 17th tile (EN + TH + KR + 👥 🤖 3–6, menu + PC tile), 🔒 LV.6 after 🃏; one-page rules 6 lines EN→TH silent until 🔈 Listen; 🎵 🔊 ❓ ✕ + music hook; lobby 3·4·5·6 · 🥄 1–3 · 📄 Rules; a full 4-dive game vs bots (Depth 1 auto-entry, ⏳/✅ only, the screen unchanged when hidden picks change, timeout → ⚓ with 🫧 kept, 🌊 FLOODED!, 🫧 Vent halving, ⚓ Anchor, ▸ Next reveals); result places by 🏦 → 💥 with the per-dive breakdown, Top 5, game_plays tide 4p-l2; 320/360 fit, 3–4 seats one row / 5–6 two rows, bag strip one line, ≥ 44 px; never "night"');
})().catch((e) => { console.error(e); process.exit(1); });
