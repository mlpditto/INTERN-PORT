// V101.406 🔒 Games by LV (owner 2026-11-30: scheme X by LV · "ปลดแล้วปลดเลย" · a friend's invite still gets you in) on the REAL
// index.html. Proves: before the LV is known nothing is locked; LV.1 has 🧊 🔢 ⚫ 💊 (V101.534), LV.2 adds 🪨 🎤 (V101.519) 🥣, LV.3 adds 🪞 🐺 🎪 (V101.466), LV.4 adds 🌙 📈 (V101.470), LV.5 adds 💰 (V101.412) ◈ (V101.477), LV.6 🃏 ⛵ (V101.478) 🧪 (V101.496) —
// the same on the phone row, the PC 🎮 Games section and the PC 🎮 menu; a locked door is grey with "🔒 LV.n" (Thai + Korean on
// hover) and says so in its label, and a tap opens the sheet (the LV it needs, mine, the points to go) instead of the game; ▸ Do a quiz
// opens Mission, Not now / Esc close it; an open door still opens its game; the line "LV.2 ▬ 6 pts → 🔓 🪞 🐺" shows the next
// game and goes when all are open (the 🌐 key comes back on PC); once open, always open (a lower score later, or a LV the user
// acknowledged on another device); the game's own open function is not locked (an invite link); an admin preview locks nothing;
// the LEVEL UP card names the games that LV opens.
const assert = require('node:assert/strict');
{   // V102.718 the admin side: ⋯ → 🎮 GM writes users.gm (on) or deletes it (off); the row shows 🎮 GM
  const adm = require('node:fs').readFileSync(require('node:path').resolve('public/admin.html'), 'utf8');
  assert.ok(["'GM · open every game', () => toggleGameMaster(uid, u.gm === true)", 'function toggleGameMaster(id, on) { db.collection("users").doc(id).update({ gm: on ? firebase.firestore.FieldValue.delete() : true })', 'd.gm === true ? ` <span class="usr-grp-tag usr-gm-tag'].every((x) => adm.includes(x)), 'admin: the GM item, the write, the row tag');
}
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const mk = async (w, h, mobile) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: !!mobile, hasTouch: !!mobile, reducedMotion: 'reduce' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['bwAnimSeen', 'spotAnimSeen', 'gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'r13AnimSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...x) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...x); };   // the page's 15 s sign-in watchdog (as the other game tests)
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); window.myUserDoc = {}; });
    return page;
  };
  /** the page learns the score the way the app does: myScore, then the dashboard works out the LV */
  const setScore = (page, pts) => page.evaluate((pts) => { myScore = pts; updateGrandLineDashboard(); return lvNow; }, pts);
  const doors = (page, sel) => page.$$eval(sel, (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id + (e.classList.contains('gl-lock') ? ':' + e.querySelector('.gl-b').textContent + (/ · locked, opens at level \d$/.test(e.getAttribute('aria-label')) ? '' : ' !label') : / · locked/.test(e.getAttribute('aria-label')) ? ' !stale-label' : '')));

  // ---- phone ----
  const ph = await mk(390, 844, true);
  assert.deepEqual(await ph.evaluate(() => [lvNow, document.querySelectorAll('.gl-lock').length, document.getElementById('u-games-lv').hidden]), [0, 0, true], 'before the LV is known: nothing locked, no line');
  assert.equal(await setScore(ph, 14), 2);
  assert.deepEqual(await doors(ph, '#u-games-row .u-game'), ['sch-count-btn', 'sch-sn-btn', 'sch-bw-btn', 'sch-r13-btn', 'sch-cereal-btn', 'sch-spot-btn:🔒 LV.3', 'sch-wolf-btn:🔒 LV.3', 'sch-mm-btn:🔒 LV.4', 'sch-sb-btn:🔒 LV.5', 'sch-liar-btn:🔒 LV.6', 'sch-grid-btn:🔒 LV.7', 'sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9', 'sch-party-btn:🔒 LV.3', 'sch-signal-btn:🔒 LV.4', 'sch-mosaic-btn:🔒 LV.5', 'sch-tide-btn:🔒 LV.6', 'sch-fume-btn:🔒 LV.6', 'sch-karaoke-btn', 'sch-snap-btn', 'sch-ich-btn', 'sch-kidney-btn', 'sch-nsaid-btn'], 'LV.2: 🐺 🪞 wait for LV.3, 🌙 for LV.4, 💰 for LV.5 (V101.412)');
  assert.deepEqual(await ph.$eval('#sch-spot-btn .gl-b', (b) => [/[฀-๿]/.test(b.title), /[가-힯]/.test(b.title)]), [true, true], 'the lock: Thai + Korean on hover');
  assert.deepEqual(await ph.$eval('#u-games-lv', (e) => [e.hidden, e.textContent, e.querySelector('.gl-bar i').style.width, /[฀-๿]/.test(e.title) && /[가-힯]/.test(e.title)]), [false, 'LV.26 pts → 🔓 🪞 🎪 🐺', '40%', true], 'the line to the next game');
  assert.ok(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sideways');
  // a locked door: the sheet, not the game
  await ph.click('#sch-spot-btn');
  assert.equal(await ph.evaluate(() => { const m = document.getElementById('spModal'); return m ? getComputedStyle(m).display : 'none'; }), 'none', 'the game does not open');
  assert.deepEqual(await ph.evaluate(() => [getComputedStyle(document.getElementById('gameLockModal')).display, document.getElementById('gl-name').textContent, document.getElementById('gl-need').textContent, document.getElementById('gl-togo').textContent, document.querySelector('#gl-sheet .gl-bar i').style.width, /[฀-๿]/.test(document.getElementById('gl-sheet').title) && /[가-힯]/.test(document.getElementById('gl-sheet').title)]),
    ['flex', '🔒 Memory Fracture', 'Opens at LV.3 · you are LV.2', '6 pts to go', '40%', true]);
  await ph.click('#gl-close'); assert.equal(await ph.$eval('#gameLockModal', (m) => m.style.display), 'none', 'Not now closes it');
  await ph.click('#sch-mm-btn'); assert.deepEqual(await ph.evaluate(() => [document.getElementById('gl-need').textContent, document.getElementById('gl-togo').textContent, document.querySelector('#gl-sheet .gl-bar i').style.width]), ['Opens at LV.4 · you are LV.2', '16 pts to go', '20%']);
  await ph.keyboard.press('Escape'); assert.equal(await ph.$eval('#gameLockModal', (m) => m.style.display), 'none', 'Esc closes it');
  await ph.click('#sch-wolf-btn'); await ph.click('#gl-quiz');
  assert.deepEqual(await ph.evaluate(() => [document.getElementById('gameLockModal').style.display, document.getElementById('kanban-content').style.display]), ['none', 'block'], '▸ Do a quiz opens Mission');
  // an open door still opens its game
  await ph.click('#sch-r13-btn'); assert.equal(await ph.$eval('#r13Modal', (m) => getComputedStyle(m).display), 'flex'); await ph.evaluate(() => { document.getElementById('r13Modal').style.display = 'none'; });
  // the game's own open function is not locked: an invite link gets a friend in
  await ph.evaluate(() => spotOpen()); assert.equal(await ph.$eval('#spModal', (m) => getComputedStyle(m).display), 'flex', 'spotOpen() (what ?spot=<code> runs) is not locked'); await ph.evaluate(() => SP.close());
  // LV.1: only 🧊 🔢 ⚫ — on a fresh device (a LV once reached stays on this one)
  const p1 = await mk(390, 844, true);
  assert.equal(await setScore(p1, 3.5), 1);
  assert.deepEqual(await doors(p1, '#u-games-row .u-game'), ['sch-count-btn', 'sch-sn-btn', 'sch-bw-btn', 'sch-r13-btn:🔒 LV.2', 'sch-cereal-btn:🔒 LV.2', 'sch-spot-btn:🔒 LV.3', 'sch-wolf-btn:🔒 LV.3', 'sch-mm-btn:🔒 LV.4', 'sch-sb-btn:🔒 LV.5', 'sch-liar-btn:🔒 LV.6', 'sch-grid-btn:🔒 LV.7', 'sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9', 'sch-party-btn:🔒 LV.3', 'sch-signal-btn:🔒 LV.4', 'sch-mosaic-btn:🔒 LV.5', 'sch-tide-btn:🔒 LV.6', 'sch-fume-btn:🔒 LV.6', 'sch-karaoke-btn:🔒 LV.2', 'sch-snap-btn', 'sch-ich-btn', 'sch-kidney-btn', 'sch-nsaid-btn']);
  assert.equal(await p1.$eval('#u-games-lv', (e) => e.textContent), 'LV.16.5 pts → 🔓 🪨 🎤 🥣');
  // V101.412 🎮 GM (owner: "เข้าได้ทุกเกม ไม่สน LV"): an admin set users.gm — at LV.1 every door is open and the LV line goes; taking it away locks again
  await p1.evaluate(() => { window.myUserDoc = Object.assign(window.myUserDoc || {}, { gm: true }); GameLock.refresh(); });
  assert.deepEqual([(await doors(p1, '#u-games-row .u-game')).filter((d) => d.includes(':')), await p1.$eval('#u-games-lv', (e) => e.hidden)], [[], true], 'GM: every game open at LV.1');
  await p1.click('#sch-sb-btn'); assert.equal(await p1.evaluate(() => { const m = document.getElementById('sbModal'); return !!m && getComputedStyle(m).display !== 'none'; }), true, 'GM: 💰 opens at LV.1'); await p1.evaluate(() => SB.close());
  await p1.evaluate(() => { delete window.myUserDoc.gm; GameLock.refresh(); });
  assert.ok((await doors(p1, '#u-games-row .u-game')).includes('sch-sb-btn:🔒 LV.5'), 'GM off: locked by LV again');
  await p1.close();
  // LV.3 opens 🪞 🐺; then a lower score: once open, always open
  assert.equal(await setScore(ph, 20), 3);
  // the LEVEL UP card comes up and names the games this LV opens; CONTINUE puts it away
  await ph.waitForFunction(() => { const m = document.getElementById('achievementUnlockModal'); return !!m && getComputedStyle(m).display === 'flex'; });
  assert.equal(await ph.$eval('#ach-unlock-games', (e) => e.textContent), '🔓 🪞 Memory Fracture · 🎪 Party Night · 🐺 Werewolf');
  await ph.click('#achievementUnlockModal .ach-btn[onclick="showNextAchievementUnlock()"]'); await ph.waitForFunction(() => { const m = document.getElementById('achievementUnlockModal'); return !m || getComputedStyle(m).display === 'none'; });
  assert.deepEqual(await doors(ph, '#u-games-row .u-game'), ['sch-count-btn', 'sch-sn-btn', 'sch-bw-btn', 'sch-r13-btn', 'sch-cereal-btn', 'sch-spot-btn', 'sch-wolf-btn', 'sch-mm-btn:🔒 LV.4', 'sch-sb-btn:🔒 LV.5', 'sch-liar-btn:🔒 LV.6', 'sch-grid-btn:🔒 LV.7', 'sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9', 'sch-party-btn', 'sch-signal-btn:🔒 LV.4', 'sch-mosaic-btn:🔒 LV.5', 'sch-tide-btn:🔒 LV.6', 'sch-fume-btn:🔒 LV.6', 'sch-karaoke-btn', 'sch-snap-btn', 'sch-ich-btn', 'sch-kidney-btn', 'sch-nsaid-btn']);
  assert.equal(await ph.$eval('#u-games-lv', (e) => e.textContent), 'LV.310 pts → 🔓 🌙 📈');
  await ph.click('#sch-spot-btn'); assert.equal(await ph.$eval('#spModal', (m) => getComputedStyle(m).display), 'flex', 'now it opens'); await ph.evaluate(() => SP.close());
  assert.equal(await setScore(ph, 12), 2);
  assert.deepEqual((await doors(ph, '#u-games-row .u-game')).filter((d) => d.includes(':')), ['sch-mm-btn:🔒 LV.4', 'sch-sb-btn:🔒 LV.5', 'sch-liar-btn:🔒 LV.6', 'sch-grid-btn:🔒 LV.7', 'sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9', 'sch-signal-btn:🔒 LV.4', 'sch-mosaic-btn:🔒 LV.5', 'sch-tide-btn:🔒 LV.6', 'sch-fume-btn:🔒 LV.6'], 'back at LV.2: 🪞 🐺 stay open');
  assert.equal(await ph.evaluate(() => localStorage.getItem('gameLvMax')), '3');
  // a LV acknowledged on another device (users/{id}.lvSeen) counts too; all open → the line goes
  await ph.evaluate(() => { window.myUserDoc.lvSeen = 4; GameLock.refresh(); });
  assert.deepEqual((await doors(ph, '#u-games-row .u-game')).filter((d) => d.includes(':')), ['sch-sb-btn:🔒 LV.5', 'sch-liar-btn:🔒 LV.6', 'sch-grid-btn:🔒 LV.7', 'sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9', 'sch-mosaic-btn:🔒 LV.5', 'sch-tide-btn:🔒 LV.6', 'sch-fume-btn:🔒 LV.6'], 'LV.4 seen: 💰 (V101.412) and ◈ (V101.477) wait for LV.5');
  assert.match(await ph.$eval('#u-games-lv', (e) => e.textContent), /🔓 💰 ◈$/, 'the line points at 💰 ◈ (V101.477)');
  await ph.evaluate(() => { window.myUserDoc.lvSeen = 5; GameLock.refresh(); });
  assert.deepEqual([(await doors(ph, '#u-games-row .u-game')).filter((d) => d.includes(':')), await ph.$eval('#u-games-lv', (e) => e.hidden)], [['sch-liar-btn:🔒 LV.6', 'sch-grid-btn:🔒 LV.7', 'sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9', 'sch-tide-btn:🔒 LV.6', 'sch-fume-btn:🔒 LV.6'], false], 'LV.5 seen: 🃏 ⛵ wait for LV.6, ♟ for LV.7, 🎲 for LV.8, 🔦 for LV.9');
  assert.match(await ph.$eval('#u-games-lv', (e) => e.textContent), /🔓 🃏 ⛵ 🧪$/, 'the line points at 🃏');
  await ph.evaluate(() => { window.myUserDoc.lvSeen = 6; GameLock.refresh(); });
  assert.deepEqual([(await doors(ph, '#u-games-row .u-game')).filter((d) => d.includes(':')), await ph.$eval('#u-games-lv', (e) => e.hidden)], [['sch-grid-btn:🔒 LV.7', 'sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9'], false], 'LV.6 seen: ♟ waits for LV.7 (V101.454), 🎲 for LV.8 (V101.453)');
  assert.match(await ph.$eval('#u-games-lv', (e) => e.textContent), /🔓 ♟$/, 'the line points at ♟');
  await ph.click('#sch-grid-btn'); assert.equal(await ph.evaluate(() => document.getElementById('gl-name').textContent), '🔒 Blind Grid', 'a locked ♟: the sheet, not the game');
  assert.equal(await ph.evaluate(() => { const m = document.getElementById('bgrModal'); return m ? getComputedStyle(m).display : 'none'; }), 'none'); await ph.click('#gl-close');
  await ph.evaluate(() => { window.myUserDoc.lvSeen = 7; GameLock.refresh(); });
  assert.deepEqual([(await doors(ph, '#u-games-row .u-game')).filter((d) => d.includes(':')), await ph.$eval('#u-games-lv', (e) => e.hidden)], [['sch-house-btn:🔒 LV.8', 'sch-esc-btn:🔒 LV.9'], false], 'LV.7 seen: 🎲 waits for LV.8 (V101.453), 🔦 for LV.9');
  assert.match(await ph.$eval('#u-games-lv', (e) => e.textContent), /🔓 🎲$/, 'the line points at 🎲');
  await ph.evaluate(() => { window.myUserDoc.lvSeen = 8; GameLock.refresh(); });
  assert.deepEqual([(await doors(ph, '#u-games-row .u-game')).filter((d) => d.includes(':')), await ph.$eval('#u-games-lv', (e) => e.hidden)], [['sch-esc-btn:🔒 LV.9'], false], 'LV.8 seen: only 🔦 waits for LV.9 (V101.455)');
  assert.match(await ph.$eval('#u-games-lv', (e) => e.textContent), /🔓 🔦$/, 'the line points at 🔦');
  await ph.click('#sch-esc-btn'); assert.equal(await ph.evaluate(() => document.getElementById('gl-name').textContent), '🔒 Half-Lit Room', 'a locked 🔦: the sheet, not the game');
  assert.equal(await ph.evaluate(() => { const m = document.getElementById('escModal'); return m ? getComputedStyle(m).display : 'none'; }), 'none'); await ph.click('#gl-close');
  await ph.evaluate(() => { window.myUserDoc.lvSeen = 9; GameLock.refresh(); });
  assert.deepEqual([(await doors(ph, '#u-games-row .u-game')).filter((d) => d.includes(':')), await ph.$eval('#u-games-lv', (e) => e.hidden)], [[], true]);
  // an admin preview locks nothing
  const pv = await mk(390, 844, true);
  await pv.evaluate(() => { isPreview = true; }); assert.equal(await setScore(pv, 0), 1);
  assert.equal(await pv.$$eval('.gl-lock', (e) => e.length), 0, 'preview: no lock'); await pv.close();
  // the LEVEL UP card names the games
  assert.equal(await ph.evaluate(() => { showLevelUnlock({ lv: 4, name: 'LV.4' }); return document.getElementById('ach-unlock-games').textContent; }), '🔓 🌙 Midnight Market · 📈 Signal Market', 'V101.470 LV.4 opens 🌙 and 📈');
  assert.equal(await ph.evaluate(() => { showLevelUnlock({ lv: 5, name: 'LV.5' }); return document.getElementById('ach-unlock-games').textContent; }), '🔓 💰 Sealed Bid · ◈ Mosaic Auction', 'V101.412 LV.5 opens 💰 · V101.477 ◈ (owner 2026-12-06)');
  assert.equal(await ph.evaluate(() => { showLevelUnlock({ lv: 6, name: 'LV.6' }); return document.getElementById('ach-unlock-games').textContent; }), "🔓 🃏 Liar's Ledger · ⛵ Tide Vault · 🧪 Fume Hall", 'V101.422 LV.6 opens 🃏 · V101.478 ⛵ · V101.496 🧪 (owner 2026-12-07)');
  assert.equal(await ph.evaluate(() => { showLevelUnlock({ lv: 7, name: 'LV.7' }); return document.getElementById('ach-unlock-games').textContent; }), '🔓 ♟ Blind Grid', 'V101.454 LV.7 opens ♟');
  assert.equal(await ph.evaluate(() => { showLevelUnlock({ lv: 8, name: 'LV.8' }); return document.getElementById('ach-unlock-games').textContent; }), '🔓 🎲 House Rule', 'V101.453 LV.8 opens 🎲');
  assert.equal(await ph.evaluate(() => { showLevelUnlock({ lv: 9, name: 'LV.9' }); return document.getElementById('ach-unlock-games').textContent; }), '🔓 🔦 Half-Lit Room', 'V101.455 LV.9 opens 🔦');
  assert.equal(await ph.evaluate(() => { showLevelUnlock({ lv: 10, name: 'LV.10' }); return !!document.getElementById('ach-unlock-games'); }), false, 'a LV that opens no game says nothing');
  assert.deepEqual(ph.errors, []);

  // ---- PC: the section and the 🎮 menu ----
  const pc = await mk(1280, 900, false);
  assert.equal(await setScore(pc, 14), 2);
  assert.deepEqual(await doors(pc, '#section-games .gs-tile'), ['gs-count', 'gs-sn', 'gs-bw', 'gs-r13', 'gs-cereal', 'gs-spot:🔒 LV.3', 'gs-wolf:🔒 LV.3', 'gs-mm:🔒 LV.4', 'gs-sb:🔒 LV.5', 'gs-liar:🔒 LV.6', 'gs-grid:🔒 LV.7', 'gs-house:🔒 LV.8', 'gs-esc:🔒 LV.9', 'gs-party:🔒 LV.3', 'gs-signal:🔒 LV.4', 'gs-mosaic:🔒 LV.5', 'gs-tide:🔒 LV.6', 'gs-fume:🔒 LV.6', 'gs-karaoke', 'gs-snap', 'gs-ich', 'gs-kidney', 'gs-nsaid']);
  assert.deepEqual(await pc.evaluate(() => { const l = document.getElementById('gs-lv'), k = document.querySelector('#section-games .gs-key'); return [l.hidden, l.textContent, k ? getComputedStyle(k).display : 'none', getComputedStyle(document.querySelector('#gs-spot .n')).display]; }), [false, 'LV.26 pts → 🔓 🪞 🎪 🐺', 'none', 'none'], 'PC: the line takes the place of the 🌐 key');
  assert.ok(await pc.evaluate(() => { const h = document.getElementById('games-section-header').getBoundingClientRect(), l = document.getElementById('gs-lv').getBoundingClientRect(); return l.right <= h.right && l.left >= h.left && document.documentElement.scrollWidth <= innerWidth; }), 'the line fits the header');
  await pc.click('#gs-mm'); assert.equal(await pc.evaluate(() => document.getElementById('gl-name').textContent), '🔒 Midnight Market'); assert.equal(await pc.evaluate(() => { const m = document.getElementById('mmModal'); return m ? getComputedStyle(m).display : 'none'; }), 'none');
  assert.equal(await pc.evaluate(() => document.getElementById('games-section-content').style.display !== 'none'), true, 'a tap on a locked tile does not fold the section');
  await pc.click('#gl-close');
  await pc.click('#gs-bw'); assert.equal(await pc.$eval('#bwModal', (m) => getComputedStyle(m).display), 'flex'); await pc.evaluate(() => { document.getElementById('bwModal').style.display = 'none'; });
  await pc.click('#u-games-chip');
  assert.deepEqual(await doors(pc, '#u-games-menu .btn-sm'), ['u-count-chip', 'u-sn-chip', 'u-bw-chip', 'u-r13-chip', 'u-cereal-chip', 'u-spot-chip:🔒 LV.3', 'u-wolf-chip:🔒 LV.3', 'u-mm-chip:🔒 LV.4', 'u-sb-chip:🔒 LV.5', 'u-liar-chip:🔒 LV.6', 'u-grid-chip:🔒 LV.7', 'u-house-chip:🔒 LV.8', 'u-esc-chip:🔒 LV.9', 'u-party-chip:🔒 LV.3', 'u-signal-chip:🔒 LV.4', 'u-mosaic-chip:🔒 LV.5', 'u-tide-chip:🔒 LV.6', 'u-fume-chip:🔒 LV.6', 'u-karaoke-chip', 'u-snap-chip', 'u-ich-chip', 'u-kidney-chip', 'u-nsaid-chip']);
  assert.ok(await pc.$$eval('#u-games-menu .btn-sm', (b) => b.every((x) => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().height <= 44)), 'the menu rows stay on one line');
  await pc.click('#u-wolf-chip'); assert.deepEqual(await pc.evaluate(() => [document.getElementById('gl-name').textContent, document.getElementById('u-games-menu').hidden]), ['🔒 Werewolf', true], 'a locked menu row: the sheet, the menu closes');
  await pc.click('#gl-close');
  assert.equal(await setScore(pc, 31), 4);
  assert.deepEqual(await doors(pc, '#section-games .gs-tile').then((d) => d.filter((x) => x.includes(':'))), ['gs-sb:🔒 LV.5', 'gs-liar:🔒 LV.6', 'gs-grid:🔒 LV.7', 'gs-house:🔒 LV.8', 'gs-esc:🔒 LV.9', 'gs-mosaic:🔒 LV.5', 'gs-tide:🔒 LV.6', 'gs-fume:🔒 LV.6'], 'LV.4: 💰 🃏 ♟ 🎲 🔦 ◈ ⛵ wait');
  assert.equal(await setScore(pc, 41), 5);
  assert.deepEqual(await doors(pc, '#section-games .gs-tile').then((d) => d.filter((x) => x.includes(':'))), ['gs-liar:🔒 LV.6', 'gs-grid:🔒 LV.7', 'gs-house:🔒 LV.8', 'gs-esc:🔒 LV.9', 'gs-tide:🔒 LV.6', 'gs-fume:🔒 LV.6'], 'LV.5: 🃏 ♟ 🎲 🔦 ⛵ wait');
  assert.equal(await setScore(pc, 51), 6);
  assert.deepEqual(await doors(pc, '#section-games .gs-tile').then((d) => d.filter((x) => x.includes(':'))), ['gs-grid:🔒 LV.7', 'gs-house:🔒 LV.8', 'gs-esc:🔒 LV.9'], 'LV.6: ♟ 🎲 🔦 wait');
  assert.equal(await setScore(pc, 61), 7);
  assert.deepEqual(await doors(pc, '#section-games .gs-tile').then((d) => d.filter((x) => x.includes(':'))), ['gs-house:🔒 LV.8', 'gs-esc:🔒 LV.9'], 'LV.7: 🎲 🔦 wait (V101.454 ♟ open)');
  assert.equal(await setScore(pc, 71), 8);
  assert.deepEqual(await doors(pc, '#section-games .gs-tile').then((d) => d.filter((x) => x.includes(':'))), ['gs-esc:🔒 LV.9'], 'LV.8: only 🔦 waits (V101.455)');
  assert.equal(await setScore(pc, 81), 9);
  assert.deepEqual(await pc.evaluate(() => [document.querySelectorAll('.gl-lock').length, document.getElementById('gs-lv').hidden, !document.querySelector('#section-games .gs-key'), getComputedStyle(document.querySelector('#gs-spot .n')).display !== 'none']), [0, true, true, true], 'LV.9: all open, no key line (V101.425 badge E), the badges show');
  assert.deepEqual(pc.errors, []);
  // ✨ NEW (V101.421): a game that opened since this device last looked, until it is opened once; the first LV a device sees marks nothing
  const nw = await mk(1280, 900);
  const news = () => nw.$$eval('#section-games .gs-tile', (els) => els.filter((e) => e.querySelector('.gl-new')).map((e) => e.id));
  assert.equal(await setScore(nw, 14), 2); assert.deepEqual(await news(), [], 'the first LV on a device: no NEW');
  assert.equal(await setScore(nw, 24), 3); assert.deepEqual(await news(), ['gs-spot', 'gs-wolf', 'gs-party'], 'LV.3 opens 🪞 🐺 🎪 (V101.466): NEW on all three');
  assert.deepEqual(await nw.$eval('#gs-wolf .gl-new', (b) => [b.textContent, /[฀-๿]/.test(b.title) && /[가-힯]/.test(b.title)]), ['NEW', true], 'NEW, Thai + Korean on hover');
  assert.equal(await nw.$$eval('#u-games-row .u-game .gl-new, #u-games-menu .gl-new', (b) => b.length), 6, 'the phone row and the PC menu carry it too');
  await nw.evaluate(() => { const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });   // the LEVEL UP card from LV.3
  await nw.click('#gs-wolf');
  assert.deepEqual([await news(), await nw.$$eval('#sch-wolf-btn .gl-new, #u-wolf-chip .gl-new', (b) => b.length)], [['gs-spot', 'gs-party'], 0], 'opened once: NEW goes on every door of that game');
  assert.ok(await nw.evaluate(() => JSON.parse(localStorage.getItem('gameKnown')).includes('wolf')), 'kept on the device');
  assert.deepEqual(nw.errors, []);
  await browser.close();
  console.log('game-lock-qa: OK — nothing locked before the LV is known; LV.1 🧊🔢⚫💊 · LV.2 +🪨🥣🎤 · LV.3 +🪞🐺🎪 · LV.4 +🌙📈 · LV.5 +💰◈ · LV.6 +🃏⛵🧪 · LV.7 +♟ · LV.8 +🎲 · LV.9 +🔦 on the phone row, the PC section and the PC menu; grey + 🔒 LV.n (TH + KR), sheet with LV · pts to go, ▸ Do a quiz → Mission, Not now / Esc; open doors open; the line to the next game; once open always open (device + lvSeen); open functions / invites not locked; preview exempt; LEVEL UP names the games');
})().catch((e) => { console.error(e); process.exit(1); });
