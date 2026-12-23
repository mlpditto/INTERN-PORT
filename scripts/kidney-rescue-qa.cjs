// V101.574 🫘 Kidney Rescue · ไตกู้ภัย · 신장 구조대 (K64, docs/features/kidney-rescue.md) on the REAL index.html + public/kidney-rescue.html.
// Proves: K1 the content lock (the drug text, answers, numbers and sources = the reviewed prototype v2 word for word; the page lock for UI v2), K2 the 22nd door on the phone
// row, the PC section and the PC 🎮 menu (hover EN · TH · KO + 👥 1, the grey 👤 1 badge, LV.1), K3 the sheet (✕ Back bar, the page in
// an iframe in the site language EN / TH / KO, Esc and ✕ close and give focus back, the page scroll locked while open), K4 the game data
// (14 fictional cases, 4 choices, every case with a TH · EN · KO event and answer note and at least one source, 6 sources with links,
// 8 random cases a game), K5 a whole game played (right / wrong / time-up feedback with the source line, the result page with the
// sources box), K6 fit at 320 / 390 / 768 / 1024 with nothing sideways and every button ≥ 44 px, K7 no network request and no page
// error, K8 UI v2 (cream page, sea-green bar, orange main buttons, the 3 small AI pictures load, 4 rule chips + the full rules, an icon on
// every choice, ✓ / ✗ on the answer and the rest dimmed, no eGFR colour bar, a big score + best streak on the result), K9 sound (V101.580) + K10 music (V101.586): a chime on a right
// answer, a buzz on a wrong one and on time up (Web Audio, no files), ▶ Start wakes the sound on a phone, 🔊 / 🔇 in the bar remembered on this device.
// KIDNEY_SHOTS=<dir> saves screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.KIDNEY_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- K1 the content lock: any change to the drug text, answers, sources or numbers must go back to the reviewer first -----------------
// CONTENT = the block from "/* Answer keys" to the UI v2 words (A, REFS, T, S): byte for byte the block of the reviewed prototype v2 + the
// 2026-12-20 review fixes (page lock 1ed0b93f…, V101.566). UI v2 (owner 2026-12-20) changed only the look around it.
const CONTENT_LOCK = '12c801c2ca6ec0c55e143401afc6ce51933d2606cba1ae0a0692d26b55fd87e7';
const LOCK = '64169d03930b1ee34bf36c8f70dc7459071d03a5b31f916c07eb89850ca96b51';   // sha256 of the whole page without <title>, LF: V101.586 🎵 music + V101.580 🔊 sounds + UI v2 (cream page, sea-green bar, orange buttons, hero / patient / win art, rule chips, choice icons, no eGFR colour bar)
const page0 = read('public/kidney-rescue.html'), lf0 = page0.replace(/\r\n/g, '\n');
const block = lf0.slice(lf0.indexOf('/* Answer keys'), lf0.indexOf('/* UI v2 words only'));
assert.ok(block.length > 10000 && /^\/\* Answer keys/.test(block) && /\n\];\n$/.test(block), 'K1: the content block is where it should be');
assert.equal(crypto.createHash('sha256').update(block).digest('hex'), CONTENT_LOCK,
  'K1: the drug text, answers, numbers and sources are the reviewed prototype v2 word for word — a change needs the source check again (docs/features/kidney-rescue-sources.md)');
assert.equal(crypto.createHash('sha256').update(lf0.replace(/<title>[^<]*<\/title>/, '')).digest('hex'), LOCK,
  'K1: kidney-rescue.html is the UI v2 page the PO checked — a look change updates LOCK, a content change goes back to the reviewer');
const idx = read('public/index.html'), ver = /<title>Internship Portfolio \((V\d+\.\d+)\)/.exec(idx)[1];
assert.ok(new RegExp('<title>Kidney Rescue / ไตกู้ภัย / 신장 구조대 \\(V101\\.\\d+\\)</title>').test(page0), 'K1: the page title carries a version');
assert.ok(/<script src="kidney-rescue-open\.js\?v=V101\.\d+" defer><\/script>/.test(idx), 'K3: the opener is loaded');
assert.ok(!/fetch\(|XMLHttpRequest|sessionStorage|firebase|<script src=|<link [^>]*href="http/.test(page0), 'K7: the game page loads nothing');
assert.deepEqual([...new Set((page0.match(/localStorage\.\w+\(('[^']*')?/g) || []).map((m) => m.replace(/^localStorage\./, '')))].sort(), ['getItem(\'kidneySound\'', 'removeItem(\'kidneySound\'', 'setItem(\'kidneySound\''], 'K7/K9: the only thing the page saves is the 🔊 choice (kidneySound)');
assert.ok(fs.existsSync(path.join(ROOT, 'docs/features/kidney-rescue-sources.md')), 'K1: the source check ships with it');
{ const b = fs.readFileSync(path.join(ROOT, 'public/assets/sounds/kidney-bgm.mp3')); assert.ok(b.length > 100000 && b.length < 400000 && (b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) && /new Audio\('assets\/sounds\/kidney-bgm\.mp3\?v=V101\.\d+'\)/.test(page0), 'K10: the owner-picked music file (' + b.length + ' bytes) and the page plays it'); }

const TIP = 'Kidney Rescue · ไตกู้ภัย เลือกทางของยาเมทฟอร์มินจากค่า eGFR\n신장 구조대 · eGFR 보고 메트포르민 결정하기\n👥 1';

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });   // file:// frames count as one origin, like the real https site (Esc inside the game reaches the sheet)
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = [], net = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    if (window.top !== window) return;   // the game page in the iframe runs as it is
    localStorage.setItem('gamesRowOpen', '1');   // V101.620: the phone Games bar folds by default; this test taps the tile
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => ({}), apps: [] };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith('data:')) return r.continue(); return r.abort(); });
  await page.goto(pathToFileURL(path.join(ROOT, 'public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
  page.on('request', (rq) => { const u = rq.url(); if (/kidney/.test(u) && !u.startsWith('file:')) net.push(u); });

  // ---- K2 the doors -----------------------------------------------------------------------------------------------------------------
  const tiles = await page.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, on: x.getAttribute('onclick') })));
  assert.equal(tiles.length, 23); const last = tiles[21];
  assert.deepEqual([last.id, last.t, last.title, last.on, tiles[20].id], ['sch-kidney-btn', '🫘Kidney', TIP, 'kidneyOpen()', 'sch-ich-btn'], 'K2: phone row ▸ 🫘 Kidney, the 22nd tile after 🚨, hover EN · TH · KO + 👥 1, the 👤 1 badge');
  assert.deepEqual(await page.$eval('#sch-kidney-btn .solo-n', (e) => [e.dataset.seats, !!e.closest('.u-game')]), ['1', true], 'K2: the grey solo badge');
  assert.deepEqual(await page.$eval('#gs-kidney', (e) => [e.title, e.getAttribute('onclick'), e.querySelector('b').textContent, e.querySelector('small').textContent]), [TIP, 'kidneyOpen()', 'Kidney Rescue', 'metformin & eGFR'], 'K2: the PC section tile');
  assert.deepEqual(await page.$eval('#u-kidney-chip', (e) => [e.title, e.getAttribute('onclick'), e.getAttribute('role')]), [TIP, 'kidneyOpen()', 'menuitem'], 'K2: the PC 🎮 menu item');
  assert.ok(/kidney: 1, kidney|kidney: 1(, nsaid: 1)? \}/.test(read('public/game-lock.js')) && /'ich', 'kidney'/.test(read('public/game-lock.js')), 'K2: LV.1, after 🚨 in the doors order');

  // ---- K3 the sheet, EN (the site default) -----------------------------------------------------------------------------------------
  await page.focus('#sch-kidney-btn');
  await page.click('#sch-kidney-btn');
  await page.waitForSelector('#kidneyModal iframe');
  const fr = async () => { const h = await page.$('#kidney-frame'); const f = await h.contentFrame(); await f.waitForSelector('#b_start'); await f.waitForFunction(() => document.getElementById('b_start').textContent.length > 0); return f; };
  let f = await fr();
  const sheet = await page.evaluate(() => { const m = document.getElementById('kidneyModal'), r = m.getBoundingClientRect(), x = document.getElementById('kidney-close').getBoundingClientRect(); return { role: m.getAttribute('role'), modal: m.getAttribute('aria-modal'), full: r.width === innerWidth && r.height === innerHeight, z: getComputedStyle(m).zIndex, x: [Math.round(x.width) >= 44, Math.round(x.height) >= 44], back: document.getElementById('kidney-close').textContent.trim(), lock: document.body.style.overflow, src: document.getElementById('kidney-frame').getAttribute('src') }; });
  assert.deepEqual(sheet, { role: 'dialog', modal: 'true', full: true, z: '10000', x: [true, true], back: '✕ Back', lock: 'hidden', src: 'kidney-rescue.html?v=V101.586&lang=en' }, 'K3: a full-screen sheet, ✕ Back ≥ 44 px, page scroll locked, the game in EN');
  assert.ok(await page.evaluate(() => [...document.body.children].filter((el) => el.id !== 'kidneyModal' && el.tagName !== 'SCRIPT').every((el) => el.inert) && !document.getElementById('kidneyModal').inert), 'K3: aria-modal — the page behind the sheet is inert (Tab stays in the sheet)');
  assert.equal(await f.evaluate(() => [document.documentElement.lang, document.getElementById('t_title').textContent, document.querySelector('#lang .on').textContent].join()), 'en,Kidney Rescue,EN', 'K3: the game opens in the site language');
  assert.ok(/^Kidney Rescue \(V101\.\d+\)$/.test(await f.evaluate(() => document.title)), 'K1: after the game draws, its title keeps the version (not "(prototype v2)")');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'kidney-390-en-start.png') });

  // ---- K4 the data -------------------------------------------------------------------------------------------------------------------
  const data = await f.evaluate(() => ({ n: S.length, acts: A.slice(), refs: REFS.map((r) => r.k + ':' + /^https:\/\//.test(r.u)), ok: S.every((s) => ['th', 'en', 'ko'].every((l) => s.ev[l] && s.why[l]) && (Array.isArray(s.src) ? s.src.length > 0 : !!s.src)) && S.every((s) => A.includes(s.a) && typeof s.e === 'number' && (s.c === 'new' || s.c === 'on')), ids: S.map((s) => s.id).join(), answers: A.map((a) => S.filter((s) => s.a === a).length) }));
  assert.deepEqual([data.n, data.acts, data.refs, data.ok, data.ids], [14, ['go', 'reduce', 'hold', 'stop'], ['L:true', 'K:true', 'C:true', 'A9:true', 'A11:true', 'A16:true'], true, '1,2,3,4,5,6,7,8,9,10,11,12,13,14'], 'K4: 14 cases, 4 choices, every case TH · EN · KO + a source, 6 sources with links');
  assert.ok(data.answers.every((n) => n > 0), 'K4: every choice is the right answer somewhere ' + data.answers);
  assert.equal(await f.$$eval('#refs1 li a', (a) => a.filter((x) => x.target === '_blank' && x.rel === 'noopener').length), 6, 'K4: the start page sources box, 6 links that open outside');

  // ---- K5 a whole game: right, wrong, time-up, result -------------------------------------------------------------------------------
  await f.evaluate(() => { window.__krCues = []; });
  await f.click('#b_start');
  // K9 (V101.580): ▶ Start is the tap that wakes the sound on a phone
  assert.deepEqual(await f.evaluate(async () => { await new Promise((r) => setTimeout(r, 50)); return [!!ac, ac && ac.state, document.getElementById('b_snd').textContent, document.getElementById('b_snd').getAttribute('aria-pressed'), document.getElementById('b_snd').getAttribute('aria-label')]; }), [true, 'running', '🔊', 'true', 'Sound'], 'K9: Start wakes the AudioContext; 🔊 on by default');
  // K10 (V101.586, owner pick B): ▶ Start starts the looped background music, quiet (0.13), from the game's own file
  const bgmNow = () => f.evaluate(() => bgm ? [!bgm.paused, bgm.loop, Math.round(bgm.volume * 100) / 100, /\/assets\/sounds\/kidney-bgm\.mp3\?v=V101\.\d+$/.test(bgm.src)] : null);
  await f.waitForFunction(() => bgm && !bgm.paused && bgm.currentTime > 0, null, { timeout: 5000 });
  assert.deepEqual(await bgmNow(), [true, true, 0.13, true], 'K10: the music plays from Start, looped, at 0.13');
  assert.deepEqual(await f.evaluate(() => [document.getElementById('total').textContent, document.querySelectorAll('#choices .btn').length, new Set(order.map((s) => s.id)).size]), ['8', 4, 8], 'K4: 8 different random cases, 4 choices each');
  for (let k = 0; k < 8; k++) {
    const want = await f.evaluate(() => st.cur.a);
    if (k === 1) await f.evaluate(() => answer(null));   // ⏱ time up
    else if (k === 2) await f.click('#choices .btn[data-a="' + (want === 'go' ? 'stop' : 'go') + '"]');
    else await f.click('#choices .btn[data-a="' + want + '"]');
    const fb = await f.evaluate(() => ({ shown: !document.getElementById('fbcard').classList.contains('hide'), head: document.querySelector('#fbhead b').textContent, why: document.getElementById('fbtxt').textContent === st.cur.why.en, src: /\S/.test(document.getElementById('fbsrc').textContent), right: document.querySelectorAll('#choices .btn.right').length, mark: document.querySelector('#choices .btn.right').textContent.startsWith('✓ ') && [...document.querySelectorAll('#choices .btn.wrong')].every((b) => b.textContent.startsWith('✗ ')), off: [...document.querySelectorAll('#choices .btn')].every((b) => b.disabled) }));
    assert.ok(fb.shown && fb.why && fb.src && fb.right === 1 && fb.mark && fb.off, 'K5: case ' + (k + 1) + ' feedback with the answer note and its source ' + JSON.stringify(fb));
    if (k === 2 && SHOTS) await page.screenshot({ path: path.join(SHOTS, 'kidney-390-en-feedback.png') });
    await f.click('#b_next');
  }
  assert.deepEqual(await f.evaluate(() => window.__krCues), ['right', 'wrong', 'wrong', 'right', 'right', 'right', 'right', 'right'], 'K9: a chime on every right answer, a buzz on a wrong pick and on time up');
  // K10: the music dips under a sound and comes back; it pauses while the app is in the background
  assert.deepEqual(await f.evaluate(async () => { cue('right'); const a = Math.round(bgm.volume * 100) / 100; await new Promise((r) => setTimeout(r, 800)); return [a, Math.round(bgm.volume * 100) / 100, !bgm.paused]; }), [0.04, 0.13, true], 'K10: 0.04 under a right / wrong sound, back to 0.13 after it');
  assert.deepEqual(await f.evaluate(async () => { const d = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden'); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); const away = bgm.paused;
    delete document.hidden; Object.defineProperty(Document.prototype, 'hidden', d); document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 300)); return [away, !bgm.paused]; }), [true, true], 'K10: paused in the background, playing again when back');
  const res = await f.evaluate(() => ({ shown: !document.getElementById('s_result').classList.contains('hide'), score: +document.getElementById('r_score').textContent, refs: document.querySelectorAll('#refs2 li a').length, ok: st.ok }));
  assert.deepEqual([res.shown, res.ok, res.refs, res.score > 0], [true, 6, 6, true], 'K5: the result page (6 of 8 right) with the sources box');
  assert.ok(await f.evaluate(() => [...document.querySelectorAll('#refs2 li a')].every((a) => a.textContent === 'open ↗' && /^\[[A-Z0-9]+\] .+ \(open\)$/.test(a.getAttribute('aria-label')))), 'K5: each source link says what it opens (not a bare "link")');
  await f.click('#b_again');
  assert.deepEqual(await f.evaluate(() => [document.getElementById('score').textContent, document.getElementById('round').textContent, !document.getElementById('s_start').classList.contains('hide'), (next(), st.view)]), ['0', '0', true, 'start'], 'K5: ▶ Play again clears the score bar, and nothing moves on before Start');

  // ---- K9 (V101.580, owner 2026-12-22 "ขาดเสียง เมื่อตอบผิด หรือถูก"): 🔊 / 🔇 in the bar, remembered on this device ------------------------
  await f.click('#b_snd');
  assert.deepEqual(await f.evaluate(() => [document.getElementById('b_snd').textContent, document.getElementById('b_snd').getAttribute('aria-pressed'), localStorage.getItem('kidneySound')]), ['🔇', 'false', 'off'], 'K9: 🔊 → 🔇 turns the sounds off and remembers it');
  assert.equal(await f.evaluate(() => bgm.paused), true, 'K10: the one 🔇 stops the music too');
  await f.evaluate(() => { window.__krCues = []; }); await f.click('#b_start'); await f.evaluate(() => { clearInterval(timer); answer(st.cur.a); next(); clearInterval(timer); answer(null); });
  assert.deepEqual(await f.evaluate(() => window.__krCues), ['right:off', 'wrong:off'], 'K9: muted = no chime and no buzz');
  await page.evaluate(() => kidneyClose()); await page.evaluate(() => kidneyOpen()); f = await fr();
  assert.equal(await f.$eval('#b_snd', (b) => b.textContent), '🔇', 'K9: still 🔇 the next time the game opens');
  await f.click('#b_snd');
  assert.deepEqual(await f.evaluate(() => [document.getElementById('b_snd').textContent, localStorage.getItem('kidneySound')]), ['🔊', null], 'K9: 🔇 → 🔊 back on, nothing left saved');
  assert.equal(await f.evaluate(() => bgm), null, 'K10: 🔊 on the start page does not start the music — it waits for ▶ Start');
  await f.click('#b_start'); await f.evaluate(() => clearInterval(timer)); await f.waitForFunction(() => bgm && !bgm.paused, null, { timeout: 5000 });
  await page.evaluate(() => kidneyClose());
  assert.equal(await page.evaluate(() => !!document.getElementById('kidney-frame')), false, 'K10: ✕ removes the game page, so its music stops with it');
  await page.evaluate(() => kidneyOpen()); f = await fr();
  // ---- K3 close: ✕ and Esc, focus back ------------------------------------------------------------------------------------------------
  await page.click('#kidney-close');
  assert.deepEqual(await page.evaluate(() => [!!document.getElementById('kidneyModal'), document.body.style.overflow, document.activeElement && document.activeElement.id]), [false, '', 'sch-kidney-btn'], 'K3: ✕ closes, scroll back, focus back on the door');
  assert.ok(await page.evaluate(() => ![...document.body.children].some((el) => el.inert)), 'K3: closing gives the page back (nothing left inert)');
  for (const [cls, want] of [['lang-th-on', 'th'], ['lang-kr-on', 'ko']]) {
    await page.evaluate((c) => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); document.body.classList.add(c); }, cls);
    await page.evaluate(() => kidneyOpen()); f = await fr();
    assert.deepEqual(await f.evaluate(() => [document.documentElement.lang, document.querySelector('#lang .on').textContent]), [want, want.toUpperCase()], 'K3: site ' + cls + ' → the game in ' + want);
    assert.equal(await page.$eval('#kidney-close', (b) => b.textContent.trim()), want === 'th' ? '✕ กลับ' : '✕ 뒤로');
    assert.equal(await f.$eval('#b_snd', (b) => b.getAttribute('aria-label')), want === 'th' ? 'เสียง' : '소리', 'K9: the 🔊 name in ' + want);
    if (want === 'ko') assert.ok(await f.evaluate(() => !document.getElementById('t_ko1').classList.contains('hide') && /\S/.test(document.getElementById('t_ko1').textContent)), 'K3: the Korean "not yet checked by a native speaker" note stays');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => !!document.getElementById('kidneyModal')), false, 'K3: Esc closes');
  }
  await page.evaluate(() => document.body.classList.remove('lang-th-on', 'lang-kr-on'));

  // ---- K6 fit: 320 / 390 / 768 / 1024, start + play + feedback -------------------------------------------------------------------------
  for (const w of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width: w, height: w >= 768 ? 900 : 700 });
    for (const L of ['th', 'en', 'ko']) {
      await page.evaluate((c) => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); if (c) document.body.classList.add(c); }, L === 'th' ? 'lang-th-on' : L === 'ko' ? 'lang-kr-on' : '');
      await page.evaluate(() => kidneyOpen()); f = await fr();
      const fit = async (where) => {
        const r = await f.evaluate(() => ({ side: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.id || b.textContent) }));
        const bar = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.querySelector('#kidneyModal .kr-bar').scrollWidth > innerWidth + 1);
        assert.deepEqual([r.side, r.small, bar], [false, [], false], 'K6: ' + w + ' px ' + L + ' ' + where + ': nothing sideways, every button ≥ 44 px');
      };
      await fit('start');
      await f.click('#b_start'); await f.evaluate(() => { clearInterval(timer); });
      await fit('play');
      await f.click('#choices .btn'); await fit('feedback');
      if (SHOTS && L !== 'en') await page.screenshot({ path: path.join(SHOTS, 'kidney-' + w + '-' + L + '-feedback.png') });
      await page.keyboard.press('Escape');
    }
  }

  // ---- K8 UI v2 (owner 2026-12-20 "UI ดีขึ้นมากครับ" → "ok"): the look, the pictures, the chips, the icons, the result ---------------------
  for (const n of ['hero', 'patient', 'win']) {
    const b = fs.readFileSync(path.join(ROOT, 'public/kidney-rescue-' + n + '.webp'));
    assert.ok(b.length < 40000 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' && page0.includes('src="kidney-rescue-' + n + '.webp"'), 'K8: ' + n + ' is a small webp (' + b.length + ' bytes) the page uses');
  }
  assert.ok(!/linear-gradient/.test(page0), 'K8: no eGFR colour bar (its cut-offs wait for the pharmacist)');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); document.body.classList.add('lang-th-on'); kidneyOpen(); }); f = await fr();
  const imgOk = (id) => f.evaluate(async (q) => { const i = document.querySelector(q); if (!i.complete) await new Promise((r) => { i.onload = r; i.onerror = r; }); return i.naturalWidth; }, id);
  const look = await f.evaluate(() => { const c = (q, p) => getComputedStyle(document.querySelector(q))[p]; return [c('body', 'backgroundColor'), c('.top', 'backgroundColor'), c('#b_start', 'backgroundColor'), c('#b_start', 'color'), document.querySelectorAll('#t_chips span').length, document.querySelectorAll('#t_rules li').length === T.th.rules.length, document.getElementById('b_start').textContent]; });
  assert.deepEqual(look, ['rgb(255, 250, 240)', 'rgb(11, 116, 118)', 'rgb(217, 69, 47)', 'rgb(255, 255, 255)', 4, true, '▶ เริ่มเล่น'], 'K8: cream page, sea-green bar, orange Start, 4 rule chips + the full rules');
  assert.equal(await imgOk('.hero'), 720, 'K8: the hero picture on the start page');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'k8-390-th-1-start.png') });
  await f.click('#b_start'); await f.evaluate(() => { clearInterval(timer); });
  assert.equal(await imgOk('.pt img'), 192, 'K8: the patient picture beside the eGFR');
  assert.ok(await f.evaluate(() => [...document.querySelectorAll('#choices .btn')].every((b) => b.querySelector('.ic').textContent === ICON[b.dataset.a] && b.querySelector('.lb').textContent === T.th.acts[b.dataset.a]) && document.getElementById('p_egfr').textContent === String(st.cur.e)), 'K8: an icon before every choice, the choice words unchanged, the eGFR shown');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'k8-390-th-2-play.png') });
  const w8 = await f.evaluate(() => A.find((a) => a !== st.cur.a)); await f.click('#choices .btn[data-a="' + w8 + '"]');
  assert.deepEqual(await f.evaluate(() => [document.querySelector('#choices .btn.right .ic').textContent, document.querySelector('#choices .btn.wrong .ic').textContent, document.querySelectorAll('#choices .btn.dim').length, document.querySelector('#fbhead b').textContent, document.getElementById('fbtxt').textContent === st.cur.why.th]), ['✓', '✗', 2, 'ยังไม่ถูก', true], 'K8: ✓ on the answer, ✗ on my pick, the other two dimmed, the answer note in full');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'k8-390-th-3-answer.png') });
  await f.click('#b_next');
  for (let k = 1; k < 8; k++) { await f.evaluate(() => { clearInterval(timer); answer(st.cur.a); }); await f.click('#b_next'); }
  assert.equal(await imgOk('.win'), 320, 'K8: the win picture on the result');
  assert.deepEqual(await f.evaluate(() => [parseFloat(getComputedStyle(document.getElementById('r_score')).fontSize) >= 48, document.getElementById('r_score').textContent === String(st.score), document.getElementById('r_chips').textContent, document.getElementById('r_stats').textContent]), [true, true, '🔥 ต่อเนื่องสูงสุด 7', 'ตอบถูก 7 จาก 8'], 'K8: a big score, the best streak, the right count');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'k8-390-th-4-result.png') });
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.body.classList.remove('lang-th-on', 'lang-kr-on'));

  // ---- K7 -----------------------------------------------------------------------------------------------------------------------------
  assert.deepEqual(net, [], 'K7: no network request from the game');
  assert.deepEqual(errors, [], 'K7: no page error');
  await browser.close();
  console.log('kidney-rescue-qa: OK — content = prototype v2 (lock), 22nd door (phone row / PC section / PC menu, 👥 1, LV.1), sheet in EN / TH / KO with ✕ and Esc and focus back, 14 cases × 4 choices each with a source, a whole game (right / wrong / time-up / result + sources), 320 / 390 / 768 / 1024 × TH / EN / KO fit, UI v2 (cream / sea-green / orange, 3 small webp pictures, chips, choice icons, ✓ ✗ + dimmed, big score + best streak), 🔊 chime / buzz on right / wrong / time up with a remembered 🔇, no network, no page error · ' + ver);
})().catch((e) => { console.error(e); process.exit(1); });
