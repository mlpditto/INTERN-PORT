// V101.572 🚨 CODE ICH · กล่องฉุกเฉิน CODE ICH · 코드 ICH (docs/features/code-ich.md) on the REAL index.html + public/code-ich.html.
// Proves: I1 the content lock (sha256 of the medical content block; every number in it is in the draft or the source table; the Thai text
// is the draft word for word; the AHA/ASA SBP line, Mayo's >150 only as Mayo's pilot, the Smart Card placeholders, no andexanet, the
// not-yet-reviewed banner), I2 the 21st door on the phone row, the PC section and the PC 🎮 menu (hover EN · TH · KO + 👥 1, the grey
// 👤 1 badge, LV.1 after 💊), I3 the sheet (✕ Back bar, the page in an iframe in the site language EN / TH / KO, Esc and ✕ close and give
// focus back, the page behind inert; UI rev 2: only TH · EN buttons, a Korean site opens the game in EN), I4 whole games (right / wrong /
// time-up / the multi-select trap, each of the 3 sub-cases) and the debrief, I5 the 📋 Smart Card (9 rows, Esc closes the card before the
// sheet), I6 fit at 320 / 390 / 768 / 1024 × TH / EN with nothing sideways and every button ≥ 44 px, I7 no network request and no page
// error, I8 UI rev 2 (docs/features/code-ich-ui.md): the Lobby kit picture is a small local WebP, the station 1 BP graphs are neutral
// before answering, the prep tray is 2 columns on phones, I9 the 4-step tutorial (first ▶ Start + 📖, Next / Back / Skip, Esc, fit).
// ICH_SHOTS=<dir> saves screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.ICH_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

// ---- I1 the content lock: a change to the drug text, answers, numbers or sources goes back to the pharmacist first ----------------------
const LOCK = 'd9077e8bbd5e37e97a30a2ee6e9a4c96acc2627be0f088ef49754f2cf99893d4';   // sha256 of the block between /*CONTENT-BEGIN*/ and /*CONTENT-END*/ (LF): PO's draft 2026-12-20 rev 1 (Claude Duet + Gemini Enterprise review, owner "Ok") + EN / KO translations
const page0 = read('public/code-ich.html');
const block = (/\/\*CONTENT-BEGIN\*\/([\s\S]*?)\/\*CONTENT-END\*\//.exec(page0) || [])[1];
assert.ok(block, 'I1: the content block is marked');
const hash = crypto.createHash('sha256').update(block).digest('hex');
assert.equal(hash, LOCK, 'I1: the medical content changed (' + hash + ') — a change needs the draft / source check and the pharmacist first (docs/features/code-ich.md)');
const docs = read('docs/features/code-ich.md') + '\n' + read('docs/features/code-ich-sources.md');
const nums = (s) => new Set(s.match(/\d+(?:\.\d+)?/g) || []);
const known = nums(docs), stray = [...nums(block)].filter((n) => !known.has(n));
assert.deepEqual(stray, [], 'I1: every number in the game content is in the draft or the source table (no guessed dose / rate)');
// a bare "5" is everywhere ([5]), so also every number WITH its unit (mg, mmHg, min, h, % …; Thai / Korean units read as the same unit)
const UNIT = { mg: 'mg', mcg: 'mcg', ml: 'mL', unit: 'unit', units: 'unit', iu: 'unit', mmhg: 'mmHg', min: 'min', 'นาที': 'min', '분': 'min', h: 'h', 'ชม.': 'h', 'ชม': 'h', '시간': 'h', '%': '%', kg: 'kg' };
const withUnit = (s) => new Set([...s.matchAll(/(\d+(?:\.\d+)?)\s*(mg|mcg|mL|units?|IU|mmHg|min|นาที|분|h\b|ชม\.?|시간|%|kg)/gi)].map((m) => m[1] + ' ' + UNIT[m[2].toLowerCase()]));
const knownU = withUnit(docs), strayU = [...withUnit(block)].filter((n) => !knownU.has(n));
assert.deepEqual(strayU, [], 'I1: every number + unit in the game content is in the draft or the source table (e.g. no "5 mg/h" that the draft does not give)');
assert.ok(block.includes('SBP 130–140 mmHg ภายใน 30–60 นาทีหลังเริ่มยาลดความดัน'), 'I1: the AHA/ASA 2026 target: SBP 130–140 mmHg within 30–60 min after starting the antihypertensive');
for (const m of block.match(/'[^']*150[^']*'/g) || []) assert.ok(/Mayo/.test(m), 'I1: SBP >150 only as the Mayo Clinic Arizona pilot: ' + m.slice(0, 80));
assert.ok(!/andexanet/i.test(page0), 'I1: andexanet alfa is not named (Thai registration not checked)');
assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sessionStorage|firebase|<script src=|<link [^>]*href="http/.test(page0), 'I7: the game page loads nothing and saves nothing');
const idx = read('public/index.html'), ver = /<title>Internship Portfolio \((V\d+\.\d+)\)/.exec(idx)[1];
assert.ok(/<title>CODE ICH \/ กล่องฉุกเฉิน CODE ICH \/ 코드 ICH \(V101\.\d+\)<\/title>/.test(page0), 'I1: the page title carries a version');
assert.ok(/<script src="code-ich-open\.js\?v=V101\.\d+" defer><\/script>/.test(idx), 'I3: the opener is loaded');
const draft = docs.replace(/\*\*|\*|`/g, '');   // the draft as text (markdown bold / italic / code marks dropped)

const TIP = 'CODE ICH · กล่องฉุกเฉิน CODE ICH เปิดกล่องยาฉุกเฉินให้ทันเวลา\n코드 ICH · 응급 키트 빠르게 열기\n👥 1';
const WARN_TH = 'ร่างเพื่อการเรียนรู้ · ยังไม่ผ่านการตรวจโดยเภสัชกร · ห้ามใช้กับผู้ป่วยจริง', WARN_EN = 'Educational draft · Not yet pharmacist-reviewed · Do not use for patient care';

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });   // file:// frames count as one origin, like the real https site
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
  page.on('request', (rq) => { const u = rq.url(); if (/code-ich/.test(u) && !u.startsWith('file:')) net.push(u); });

  // ---- I2 the doors -----------------------------------------------------------------------------------------------------------------
  const tiles = await page.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, on: x.getAttribute('onclick') })));
  const at = tiles.findIndex((x) => x.id === 'sch-ich-btn'), me = tiles[at];
  assert.ok(at > 0, 'I2: the phone row has the 🚨 door');
  assert.deepEqual([me.t, me.title, me.on, tiles[at - 1].id], ['🚨ICH', TIP, 'ichOpen()', 'sch-snap-btn'], 'I2: phone row ▸ 🚨 ICH after 💊, hover EN · TH · KO + 👥 1');
  assert.deepEqual(await page.$eval('#sch-ich-btn .solo-n', (e) => [e.dataset.seats, !!e.closest('.u-game')]), ['1', true], 'I2: the grey solo badge');
  assert.deepEqual(await page.$eval('#gs-ich', (e) => [e.title, e.getAttribute('onclick'), e.querySelector('b').textContent, e.querySelector('small').textContent]), [TIP, 'ichOpen()', 'CODE ICH', 'fast-track drug box'], 'I2: the PC section tile');
  assert.deepEqual(await page.$eval('#u-ich-chip', (e) => [e.title, e.getAttribute('onclick'), e.getAttribute('role')]), [TIP, 'ichOpen()', 'menuitem'], 'I2: the PC 🎮 menu item');
  const lock = read('public/game-lock.js');
  assert.ok(/snap: 1, ich: 1/.test(lock) && /'snap', 'ich'/.test(lock) && /SOLO = \{ karaoke: 1, ich: 1(, kidney: 1)?(, nsaid: 1)? \}/.test(lock) && /ich: \['🚨', 'CODE ICH'\]/.test(lock), 'I2: LV.1, after 💊 in the doors order, solo, named');

  // ---- I3 the sheet, EN (the site default) -----------------------------------------------------------------------------------------
  await page.focus('#sch-ich-btn');
  await page.click('#sch-ich-btn');
  await page.waitForSelector('#ichModal iframe');
  const fr = async () => { const h = await page.$('#ich-frame'); const f = await h.contentFrame(); await f.waitForSelector('#b_start'); await f.waitForFunction(() => document.getElementById('b_start').textContent.length > 0); return f; };
  let f = await fr();
  const sheet = await page.evaluate(() => { const m = document.getElementById('ichModal'), r = m.getBoundingClientRect(), x = document.getElementById('ich-close').getBoundingClientRect(); return { role: m.getAttribute('role'), modal: m.getAttribute('aria-modal'), full: r.width === innerWidth && r.height === innerHeight, z: getComputedStyle(m).zIndex, x: [Math.round(x.width) >= 44, Math.round(x.height) >= 44], back: document.getElementById('ich-close').textContent.trim(), lock: document.body.style.overflow, src: document.getElementById('ich-frame').getAttribute('src') }; });
  assert.deepEqual(sheet, { role: 'dialog', modal: 'true', full: true, z: '10000', x: [true, true], back: '✕ Back', lock: 'hidden', src: 'code-ich.html?v=V101.572&lang=en' }, 'I3: a full-screen sheet, ✕ Back ≥ 44 px, page scroll locked, the game in EN');
  assert.ok(await page.evaluate(() => [...document.body.children].filter((el) => el.id !== 'ichModal' && el.tagName !== 'SCRIPT').every((el) => el.inert) && !document.getElementById('ichModal').inert), 'I3: aria-modal — the page behind the sheet is inert');
  assert.equal(await f.evaluate(() => [document.documentElement.lang, document.getElementById('t_title').textContent, document.querySelector('#lang .on').textContent, document.getElementById('t_warn').textContent].join('|')), 'en|CODE ICH|EN|' + WARN_EN, 'I3: the game opens in the site language, with the banner');
  assert.ok(/^CODE ICH \(V101\.\d+\)$/.test(await f.evaluate(() => document.title)), 'I1: after the game draws, its title keeps the version');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'code-ich-390-en-start.png') });

  // ---- I1 the data, read from the running page ------------------------------------------------------------------------------------------
  const data = await f.evaluate(() => ({
    refs: REFS.map((r) => r.k + ':' + (r.u ? /^https:\/\//.test(r.u) : 'none')), smart: SMART.map((r) => r.k), st: STATIONS.map((s) => s.id),
    tri: [DISC, WARN, CASES[1], CASES[2], CASES[3], EVID_NOTE, C2FOCUS].every((o) => ['th', 'en', 'ko'].every((l) => o[l] && (Array.isArray(o[l]) ? o[l].every(Boolean) : true)))
      && STATIONS.every((s) => ['th', 'en', 'ko'].every((l) => s.q[l] && s.why[l] && s.scn[l] && s.opts.every((o) => o.t[l]))) && SMART.every((r) => ['th', 'en', 'ko'].every((l) => r.v[l] && r.s[l])) && EVID.every((e) => e.th && e.en && e.ko),
    one: STATIONS.filter((s) => s.type === 'one').every((s) => s.opts.filter((o) => (s.ans ? o.id === s.ans : o.ok)).length === 1),
    th: [SCN1.th, ...STATIONS.filter((s) => ['c1-bp', 'c1-rev', 'c1-rapid', 'c2-thai'].includes(s.id)).map((s) => s.q.th), ...STATIONS.filter((s) => ['c1-bp', 'c1-rev'].includes(s.id)).flatMap((s) => s.opts.map((o) => o.t.th.replace(/^ให้ /, ''))), ...STATIONS.find((s) => s.id === 'c2-thai').opts.slice(1).map((o) => o.t.th), STATIONS.find((s) => s.id === 'c2-thai').scn.th, ...SMART.flatMap((r) => [r.v.th, r.s.th]), ...EVID.slice(1).map((e) => e.th), ...[4, 5].flatMap((i) => [HUD[i].k.th, HUD[i].v.th, HUD[i].n.th]), STATIONS.find((s) => s.id === 'c2-thai').opts[0].t.th, ...DISC.th.slice(0, 3), ...STATIONS.find((s) => s.id === 'c1-prep').opts.filter((o) => o.ok).map((o) => o.t.th), ...['3A', '3B', '3C'].map((k) => STATIONS.find((s) => s.sub === k).why.th.split(' → ')[0].split(' (')[0])],
    ph: [3, 4, 5, 6, 7].map((i) => SMART[i].v.th), warn: WARN.th,
  }));
  assert.deepEqual(data.refs, ['1:true', '2:true', '3:true', '4:true', '5:true', '6:true', '7:true', '8:none'], 'I1: references [1]–[8], [8] a poster without a DOI');
  assert.deepEqual(data.smart, ['Drug selection algorithm', 'Drug preparation & reconstitution', 'Standard concentration', 'Weight-based dosing', 'INR-based dosing (Warfarin)', 'Infusion rate & titration chart', 'Maximum dose', 'Stability & compatibility', 'Monitoring & precautions'], 'I5: the 9 Smart Card topics of the draft, in order');
  assert.deepEqual(data.st, ['c1-bp', 'c1-rev', 'c1-rapid', 'c1-prep', 'c2-thai', 'c3-a', 'c3-b', 'c3-c', 'c3-out'], 'I4: case 1 (4 stations), case 2, case 3 (3 sub-cases + Rapid Access)');
  assert.ok(data.tri && data.one, 'I1: every line TH · EN · KO, one right answer per single-choice station');
  const missing = data.th.filter((s) => !draft.includes(s));
  assert.deepEqual(missing, [], 'I1: the Thai text is the draft word for word');
  assert.equal(data.warn, WARN_TH, 'I1: the banner text');
  assert.ok(data.ph.every((s) => /\[รอตรวจจากฉลากยา[^\]]*\]/.test(s)), 'I1: weight / INR / rate / max dose / compatibility rows keep the "[รอตรวจ…]" placeholder');
  assert.equal(await f.$$eval('#refs1 li a', (a) => a.filter((x) => x.target === '_blank' && x.rel === 'noopener').length), 7, 'I1: the start page sources box, 7 links that open outside + [8] without a link');
  assert.equal(await f.$$eval('#t_disc li', (l) => l.length), 4, 'I1: the disclaimer on the start page');

  // ---- I4 a whole game: right, wrong, time-up, the multi-select trap, the debrief -----------------------------------------------------
  const play = async (sub, mode) => {
    await f.evaluate((s) => start(s), sub);
    assert.deepEqual(await f.evaluate(() => [document.getElementById('total').textContent, plan.map((s) => s.id).join()]), ['7', 'c1-bp,c1-rev,c1-rapid,c1-prep,c2-thai,c3-' + sub[1].toLowerCase() + ',c3-out'], 'I4: 7 stations with sub-case ' + sub);
    for (let k = 0; k < 7; k++) {
      const s = await f.evaluate(() => ({ id: st.cur.id, type: st.cur.type, right: st.cur.ans || (st.cur.type === 'one' ? st.cur.opts.find((o) => o.ok).id : null), wrong: st.cur.opts.find((o) => (st.cur.ans ? o.id !== st.cur.ans : !o.ok)).id, warn: document.getElementById('t_warn').textContent, hud: document.querySelectorAll('#p_hud span').length }));
      assert.ok(s.warn.length > 0 && s.hud > 0, 'I4: the banner and the HUD target on station ' + s.id);
      let want = true;
      if (s.type === 'multi') {
        assert.equal(await f.$$eval('#choices .btn.pick', (b) => b.length), 6, 'I4: 6 items to tick');
        assert.ok(await f.$eval('#b_check', (b) => b.offsetParent !== null), 'I4: the ✓ Check button');
        if (mode === 'all') { for (const id of ['set', 'syr', 'dil', 'lab', 'pump']) await f.click('#choices .btn[data-a="' + id + '"]'); }
        else { for (const id of ['set', 'syr', 'anydil', 'pump']) await f.click('#choices .btn[data-a="' + id + '"]'); want = false; }
        await f.click('#b_check');
      } else if (mode === 'mixed' && k === 0) { await f.evaluate(() => answer(null)); want = false; }   // ⏱ time up
      else if (mode === 'mixed' && k === 1) { await f.click('#choices .btn[data-a="' + s.wrong + '"]'); want = false; }
      else await f.click('#choices .btn[data-a="' + s.right + '"]');
      const fb = await f.evaluate(() => ({ shown: !document.getElementById('fbcard').classList.contains('hide'), head: document.querySelector('#fbhead b').textContent, why: document.getElementById('fbtxt').textContent === st.cur.why.en, src: /^Ref: \S/.test(document.getElementById('fbsrc').textContent), marks: document.querySelectorAll('#choices .btn.right, #choices .btn.miss').length, trap: document.getElementById('fbtrap').classList.contains('hide') ? '' : document.getElementById('fbtrap').textContent, off: [...document.querySelectorAll('#choices .btn')].every((b) => b.disabled), ok: st.log[st.log.length - 1].ok }));
      assert.ok(fb.shown && fb.why && fb.src && fb.marks >= 1 && fb.off && fb.ok === want, 'I4: ' + s.id + ' feedback with the explanation and its source ' + JSON.stringify(fb));
      if (s.type === 'multi' && !want) assert.equal(fb.trap, 'Trap: forgetting the Drug labels · Trap: choosing a Diluent without checking compatibility', 'I4: the trap is named');
      if (mode === 'mixed' && k === 0) assert.equal(fb.head, '⏱ Time is up');
      if (SHOTS && mode === 'mixed' && k === 1) await page.screenshot({ path: path.join(SHOTS, 'code-ich-390-en-feedback.png') });
      await f.click('#b_next');
    }
    return f.evaluate(() => ({ shown: !document.getElementById('s_result').classList.contains('hide'), ok: st.ok, n: st.n, list: document.querySelectorAll('#r_list li').length, ev: document.querySelectorAll('#r_ev li').length, disc: document.querySelectorAll('#r_disc li').length, refs: document.querySelectorAll('#refs2 li').length, c2: document.getElementById('r_c2').textContent.includes('NCS/SCCM 2016 [6]'), note: /\[3\], \[4\] and \[5\]/.test(document.getElementById('r_evn').textContent), warn: document.getElementById('t_warn').textContent }));
  };
  let res = await play('3A', 'mixed');
  assert.deepEqual(res, { shown: true, ok: 4, n: 7, list: 7, ev: 5, disc: 4, refs: 8, c2: true, note: true, warn: WARN_EN }, 'I4: the debrief (4 of 7) with the evidence, case 2 focus, disclaimer, references, banner');
  res = await play('3B', 'all'); assert.equal(res.ok, 7, 'I4: 3B, all right');
  res = await play('3C', 'all'); assert.equal(res.ok, 7, 'I4: 3C, all right');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'code-ich-390-en-debrief.png') });
  const subs = new Set(); for (let i = 0; i < 60; i++) subs.add(await f.evaluate(() => buildPlan()[5].sub));
  assert.deepEqual([...subs].sort(), ['3A', '3B', '3C'], 'I4: case 3 picks each sub-case at random');
  await f.click('#b_again');
  assert.deepEqual(await f.evaluate(() => [document.getElementById('score').textContent, document.getElementById('round').textContent, !document.getElementById('s_start').classList.contains('hide'), (next(), st.view)]), ['0', '0', true, 'start'], 'I4: ▶ Play again clears the bar, and nothing moves on before Start');

  // ---- I5 the Smart Card: open, 9 rows + placeholders + banner, Esc closes the card first --------------------------------------------
  await f.focus('#b_card'); await f.click('#b_card');
  const card = await f.evaluate(() => ({ open: ichCardOpen(), rows: document.querySelectorAll('#sc_list dt').length, ph: document.querySelectorAll('#sc_list .ph').length, warn: document.getElementById('sc_w').textContent, focus: document.activeElement.id, role: document.getElementById('smart').getAttribute('role') }));
  assert.deepEqual(card, { open: true, rows: 9, ph: 7, warn: WARN_EN, focus: 'b_cardx', role: 'dialog' }, 'I5: the Smart Card, 9 rows, the unchecked numbers marked, the banner');
  await f.press('#b_cardx', 'Escape');
  assert.deepEqual([await f.evaluate(() => [ichCardOpen(), document.activeElement.id]), await page.evaluate(() => !!document.getElementById('ichModal'))], [[false, 'b_card'], true], 'I5: Esc closes the card (focus back), the sheet stays');

  // ---- I3 close: ✕ and Esc, focus back, the other languages ---------------------------------------------------------------------------
  await page.click('#ich-close');
  assert.deepEqual(await page.evaluate(() => [!!document.getElementById('ichModal'), document.body.style.overflow, document.activeElement && document.activeElement.id]), [false, '', 'sch-ich-btn'], 'I3: ✕ closes, scroll back, focus back on the door');
  assert.ok(await page.evaluate(() => ![...document.body.children].some((el) => el.inert)), 'I3: closing gives the page back');
  for (const [cls, want, back] of [['lang-th-on', 'th', '✕ กลับ'], ['lang-kr-on', 'en', '✕ 뒤로']]) {   // UI rev 2: KO hidden this round, a Korean site gets EN
    await page.evaluate((c) => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); document.body.classList.add(c); }, cls);
    await page.evaluate(() => ichOpen()); f = await fr();
    assert.deepEqual(await f.evaluate(() => [document.documentElement.lang, document.querySelector('#lang .on').textContent, document.getElementById('t_warn').textContent, [...document.querySelectorAll('#lang button')].map((b) => b.textContent).join()]), [want, want.toUpperCase(), want === 'th' ? WARN_TH : WARN_EN, 'TH,EN'], 'I3: site ' + cls + ' → the game in ' + want + ' with its banner, only TH · EN buttons');
    assert.equal(await page.$eval('#ich-close', (b) => b.textContent.trim()), back);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => !!document.getElementById('ichModal')), false, 'I3: Esc closes');
  }

  // ---- I8 UI rev 2: the Lobby picture, neutral BP graphs before answering, the 2-column prep tray on phones --------------------------
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); document.body.classList.add('lang-th-on'); });
  await page.evaluate(() => ichOpen()); f = await fr();
  const kit = await f.evaluate(async () => { const i = document.getElementById('t_kit'); if (!i.complete) await new Promise((r) => { i.onload = r; i.onerror = r; }); return { src: i.getAttribute('src'), w: i.naturalWidth, alt: i.alt.length > 10, shown: i.getBoundingClientRect().width > 200 }; });
  assert.deepEqual(kit, { src: 'code-ich-kit.webp', w: 840, alt: true, shown: true }, 'I8: the Lobby kit picture, a local WebP with alt text');
  const kitKB = fs.statSync(path.join(ROOT, 'public/code-ich-kit.webp')).size / 1024;
  assert.ok(kitKB < 40, 'I8: the picture stays small for LINE (' + kitKB.toFixed(1) + ' KB)');
  await f.evaluate(() => { window.__noTimer = true; start('3A'); });
  const sp = await f.evaluate(() => [...document.querySelectorAll('#choices .btn')].map((b) => getComputedStyle(b.querySelector('.spark')).color));
  assert.deepEqual([sp.length, new Set(sp).size], [3, 1], 'I8: station 1, three BP graphs, all the same neutral colour before answering');
  await f.click('#choices .btn[data-a="d125"]');
  const sp2 = await f.evaluate(() => Object.fromEntries([...document.querySelectorAll('#choices .btn')].map((b) => [b.dataset.a, getComputedStyle(b.querySelector('.spark')).color])));
  assert.ok(sp2.ok !== sp2.d125 && sp2.d125 === sp2.d2h, 'I8: after answering, the right graph turns green and the others red ' + JSON.stringify(sp2));
  await f.click('#b_next'); await f.evaluate(() => { for (let i = 0; i < 2; i++) { if (!st.answered) answer(null); next(); } });
  assert.equal(await f.evaluate(() => st.cur.id), 'c1-prep');
  for (const w of [320, 390]) {
    await page.setViewportSize({ width: w, height: 700 });
    const tray = await f.evaluate(() => ({ cols: getComputedStyle(document.getElementById('choices')).gridTemplateColumns.split(' ').length, tiles: document.querySelectorAll('#choices .btn.tile').length, marked: document.querySelectorAll('#choices .btn.right, #choices .btn.wrong, #choices .btn.miss, #choices .btn.no').length, tray: document.getElementById('trayw').classList.contains('tray') }));
    assert.deepEqual(tray, { cols: 2, tiles: 6, marked: 0, tray: true }, 'I8: ' + w + ' px, the prep tray is 2 × 3 and every tile is neutral before ✓ Check');
  }
  await page.keyboard.press('Escape');

  // ---- I9 the tutorial (owner 2026-12-20 20:49 "มี tutorial สอนเล่นด้วย"): 4 visual steps, opens before the first ▶ Start of a visit and
  // again from 📖 How to play; Next / Back / Skip; Esc closes it before the sheet; fits 320 / 390 × TH / EN with every button ≥ 44 px ----
  for (const [w, h] of [[390, 844], [320, 568]]) for (const L of ['th', 'en']) {
    const where = 'I9: ' + w + ' px ' + L + ' ';
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((c) => { delete window.__ichTutSeen; document.body.classList.remove('lang-th-on', 'lang-kr-on'); if (c) document.body.classList.add(c); }, L === 'th' ? 'lang-th-on' : '');
    await page.evaluate(() => ichOpen()); f = await fr();
    const tut = () => f.evaluate(() => { const box = document.querySelector('.tu-in'), r = box.getBoundingClientRect(); return { open: !document.getElementById('tut').classList.contains('hide'), n: document.getElementById('tu_n').textContent, back: document.getElementById('b_tback').disabled, next: document.getElementById('b_tnext').textContent, fits: r.top >= -1 && r.bottom <= innerHeight + 1 && box.scrollWidth <= box.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1, small: [...document.querySelectorAll('#tut button')].filter((b) => b.getBoundingClientRect().height < 44).length, view: st.view, art: !!document.querySelector('#tu_art svg, #tu_art img'), text: document.getElementById('tu_t').textContent.length > 0 && document.getElementById('tu_d').textContent.length > 0 }; });
    const want = await f.evaluate(() => ({ next: t().tNext, ok: t().tOk, go: t().tGo, how: t().how }));
    assert.equal(await f.$eval('#b_tut', (b) => b.textContent), want.how, where + 'the 📖 How to play button on the Lobby');
    await f.click('#b_tut');
    for (let k = 1; k <= 4; k++) {
      const s4 = await tut();
      assert.deepEqual(s4, { open: true, n: k + ' / 4', back: k === 1, next: k < 4 ? want.next : want.ok, fits: true, small: 0, view: 'start', art: true, text: true }, where + 'step ' + k + ' (picture + title + one line, fits, buttons ≥ 44 px)');
      if (SHOTS && w === 390 && L === 'th') await page.screenshot({ path: path.join(SHOTS, 'code-ich-390-th-tutorial-' + k + '.png') });
      if (k < 4) await f.click('#b_tnext');
    }
    await f.click('#b_tback'); assert.equal((await tut()).n, '3 / 4', where + '◀ Back');
    await f.click('#b_tnext'); await f.click('#b_tnext');
    assert.deepEqual(await f.evaluate(() => [!document.getElementById('tut').classList.contains('hide'), st.view, document.activeElement.id]), [false, 'start', 'b_tut'], where + '✓ Got it closes it, focus back on 📖');
    await f.click('#b_tut'); await f.press('#b_tnext', 'Escape');
    assert.deepEqual([await f.evaluate(() => !document.getElementById('tut').classList.contains('hide')), await page.evaluate(() => !!document.getElementById('ichModal'))], [false, true], where + 'Esc closes the tutorial first, the sheet stays');
    await f.evaluate(() => { tutSeen = false; delete parent.__ichTutSeen; });
    await f.click('#b_start');
    const first = await tut();
    assert.deepEqual([first.open, first.view], [true, 'start'], where + 'the first ▶ Start of a visit shows the tutorial');
    await f.click('#b_tskip');
    assert.deepEqual(await f.evaluate(() => { const r = [!document.getElementById('tut').classList.contains('hide'), st.view]; clearInterval(timer); st = { view: 'start' }; show('start'); return r; }), [false, 'play'], where + 'Skip goes straight into the game');
    await f.click('#b_start');
    assert.deepEqual(await f.evaluate(() => { const r = [!document.getElementById('tut').classList.contains('hide'), st.view]; clearInterval(timer); return r; }), [false, 'play'], where + 'the next ▶ Start does not show it again');
    await page.keyboard.press('Escape');
    await page.evaluate(() => ichOpen()); f = await fr();
    await f.click('#b_start');
    assert.deepEqual(await f.evaluate(() => { const r = [!document.getElementById('tut').classList.contains('hide'), st.view]; clearInterval(timer); return r; }), [false, 'play'], where + 'nor after closing and opening the sheet again (same visit, nothing saved)');
    await page.keyboard.press('Escape');
  }

  // ---- I6 fit: 320 / 390 / 768 / 1024 × TH / EN: start, play, feedback, the multi station, the Smart Card, the debrief -------------------
  for (const w of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width: w, height: w >= 768 ? 900 : 700 });
    for (const L of ['th', 'en']) {
      await page.evaluate((c) => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); if (c) document.body.classList.add(c); }, L === 'th' ? 'lang-th-on' : '');
      await page.evaluate(() => ichOpen()); f = await fr();
      const fit = async (where) => {
        const r = await f.evaluate(() => ({ side: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.id || b.textContent), over: [...document.querySelectorAll('.card,.sheet .in')].filter((c) => c.offsetParent && c.scrollWidth > c.clientWidth + 1).length }));
        const bar = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.querySelector('#ichModal .ci-bar').scrollWidth > innerWidth + 1);
        assert.deepEqual([r.side, r.small, r.over, bar], [false, [], 0, false], 'I6: ' + w + ' px ' + L + ' ' + where + ': nothing sideways, every button ≥ 44 px');
      };
      await fit('start');
      await f.evaluate(() => { window.__noTimer = true; start('3C'); });
      await fit('play');
      await f.click('#choices .btn'); await fit('feedback');
      if (SHOTS && w === 390 && L === 'th') await page.screenshot({ path: path.join(SHOTS, 'code-ich-390-th-feedback.png') });
      await f.evaluate(() => { for (let i = 0; i < 3; i++) { if (!st.answered) answer(null); next(); } });   // to the drug-prep station
      await fit('multi');
      await f.click('#b_card'); await fit('smart card');
      if (SHOTS && w === 390 && L === 'th') await page.screenshot({ path: path.join(SHOTS, 'code-ich-390-th-smartcard.png') });
      await f.click('#b_cardx');
      await f.evaluate(() => { while (st.view === 'play') { if (!st.answered) answer(null); next(); } });
      await fit('debrief');
      if (SHOTS && w === 390 && L === 'th') await page.screenshot({ path: path.join(SHOTS, 'code-ich-390-th-debrief.png') });
      await page.keyboard.press('Escape');
    }
  }

  // ---- I7 -----------------------------------------------------------------------------------------------------------------------------
  assert.deepEqual(net, [], 'I7: no network request from the game');
  assert.deepEqual(errors, [], 'I7: no page error');
  await browser.close();
  console.log('code-ich-qa: OK — content lock ' + hash.slice(0, 12) + ' (numbers only from the draft / sources, Thai = draft, AHA/ASA SBP line, placeholders, banner), 21st door (phone row / PC section / PC menu, 👤 1, LV.1), sheet in EN / TH (Korean site → EN) with ✕ and Esc and focus back, 3 games (time-up / wrong / trap / 3A · 3B · 3C) + debrief, Smart Card 9 rows, 320 / 390 / 768 / 1024 × TH / EN fit, no network, no page error, UI rev 2 (kit WebP ' + kitKB.toFixed(1) + ' KB, neutral BP graphs, 2 × 3 tray), tutorial 4 steps (first ▶ Start + 📖, Next / Back / Skip / Esc, 320 / 390 × TH / EN) · ' + ver);
})().catch((e) => { console.error(e); process.exit(1); });
