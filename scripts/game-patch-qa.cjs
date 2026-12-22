// V101.463 🕒 "v1.12 · Update 261203" on the 🎮 Games section tiles (owner 2026-12-04: "อยากให้มี shadow เล็กๆ แจ้งวันที่อัพเดต patch ของแต่ละเกมด้วยครับ";
// format "Update" + YYMMDD, + the game's version "ปรับให้แต่ละเกมมีเลข version"; the same in every language) on the REAL index.html served over http (fetch does not read file://).
// game-patch.json is stubbed: every tile shows its line under the subtitle — small, faint, one line; the last 3 days tinted; the same in
// EN / TH / KR; asked once with the page version; the tiles are no taller than with no file; the line never touches the 👥 badge, NEW
// or 🔒 LV.n (all forced onto every tile) at 768 / 1024 / 1280 px; no file or a broken file = no line and no error; a phone (390 / 320,
// where the section hides) never asks for it; the phone row and the 🎮 menu never carry it.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const PUB = path.resolve(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(PUB, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(PUB) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
const bkk = (offsetDays) => new Date(Date.now() + 7 * 3600e3 + offsetDays * 864e5).toISOString().slice(0, 10);
const yymmdd = (d) => d.slice(2, 4) + d.slice(5, 7) + d.slice(8, 10);
const IDS = ['count', 'sn', 'bw', 'r13', 'cereal', 'spot', 'wolf', 'mm', 'sb', 'liar', 'grid', 'house', 'esc', 'party', 'signal', 'mosaic', 'tide', 'fume', 'karaoke', 'snap', 'ich', 'kidney', 'nsaid'];   // V101.591 🩺   // V101.574 🫘 · V101.572 🚨   // V101.470 📈 · V101.477 ◈ · V101.478 ⛵ · V101.496 🧪
const STUB = Object.fromEntries(IDS.map((k, i) => [k, { date: i === 0 ? bkk(0) : i === 1 ? bkk(-2) : i === 2 ? bkk(-3) : '2026-11-2' + (i % 10), v: 'v' + (i === 4 ? 2 : 1) + '.' + (i * 3 + 1) }]));
const LINE = (k) => STUB[k].v + ' · Update ' + yymmdd(STUB[k].date);

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const errors = [];
  /** body: an object = that json, 404 = no file, 'bad' = not json */
  const page = async (vw, body, lang) => {
    const ctx = await browser.newContext({ viewport: vw, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.asked = [];
    p.on('pageerror', (e) => errors.push(vw.width + ': ' + e.message));
    await p.addInitScript((lang) => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen']) localStorage.setItem(k, '1');
      localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
      localStorage.setItem('uiLangTH', lang === 'th' ? '1' : '0'); localStorage.setItem('uiLangKR', lang === 'kr' ? '1' : '0');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    }, lang || 'en');
    await p.route('**/*', (r) => {
      const u = r.request().url();
      if (u.startsWith(base + 'game-patch.json')) { p.asked.push(u.slice(base.length)); return body === 404 ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ status: 200, contentType: 'application/json', body: body === 'bad' ? '{oops' : JSON.stringify(body) }); }
      return u.startsWith(base) ? r.continue() : r.abort();
    });
    await p.goto(base + 'index.html', { waitUntil: 'load' });
    await p.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    await p.waitForTimeout(400);
    return p;
  };
  const read = (p) => p.evaluate(() => [...document.querySelectorAll('#section-games .gs-tile')].map((t) => {
    const u = t.querySelector('.gs-up'), s = t.querySelector('small'), cs = u && getComputedStyle(u), r = (e) => e && e.getBoundingClientRect();
    return { id: t.id, text: u ? u.textContent : null, fresh: !!(u && u.classList.contains('gs-up-new')), h: Math.round(t.getBoundingClientRect().height * 10) / 10,
      size: cs && parseFloat(cs.fontSize), color: cs && cs.color, op: cs && Number(cs.opacity), visible: !!(u && u.offsetParent && r(u).height > 0),
      below: !!(u && r(u).top >= r(s).bottom - 0.5), inTile: !!(u && r(u).bottom <= r(t).bottom - 1), cut: !!(u && u.scrollWidth > u.clientWidth + 1) };
  }));
  /** the line's box against every badge in its tile */
  const overlaps = (p) => p.evaluate(() => {
    const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, out = [];
    document.querySelectorAll('#section-games .gs-tile').forEach((t) => { const u = t.querySelector('.gs-up'); if (!u) return; const a = u.getBoundingClientRect();
      t.querySelectorAll('.fb-n, .bot-n, .gl-new, .gl-b').forEach((b) => { if (b.offsetParent && hit(a, b.getBoundingClientRect())) out.push(t.id + ' × ' + b.className); }); });
    return out;
  });
  const forceBadges = (p, lock) => p.evaluate((lock) => document.querySelectorAll('#section-games .gs-tile').forEach((t) => {
    t.querySelectorAll('.gl-new, .gl-b').forEach((x) => x.remove());
    const b = document.createElement('span'); b.className = lock ? 'gl-b' : 'gl-new'; b.textContent = lock ? '🔒 LV.9' : 'NEW'; t.appendChild(b); if (lock) t.classList.add('gl-lock');
  }), lock);

  // PC 1280, EN: every tile, the day as YYMMDD, small + faint, under the subtitle, one line, nothing cut
  let p = await page({ width: 1280, height: 900 }, STUB);
  let v = await read(p);
  assert.deepEqual(v.map((x) => x.text), IDS.map(LINE), 'every tile: "v<major>.<patch> · Update" + YYMMDD');
  assert.equal(v[0].text, 'v1.1 · Update ' + yymmdd(bkk(0))); assert.equal(v[4].text, 'v2.13 · Update ' + yymmdd(STUB.cereal.date));
  assert.ok(v.every((x) => x.visible && x.below && x.inTile && !x.cut), 'shown under the subtitle, inside the tile, not cut');
  assert.ok(v.every((x) => x.size <= 11 && x.size >= 9.5 && x.op < 1), 'small (≤ 11 px) and faint');
  assert.deepEqual(v.map((x) => x.fresh), IDS.map((k, i) => i < 2), 'the last 3 days (today, 2 days ago) tinted; 3 days ago not');
  assert.notEqual(v[0].color, v[3].color, 'the tint differs from the grey');
  assert.equal(p.asked.length, 1, 'asked once'); assert.match(p.asked[0], /^game-patch\.json\?v=V\d+\.\d+$/, 'with the page version');
  assert.equal(p.asked[0], 'game-patch.json?v=' + (await p.evaluate(() => /V\d+\.\d+/.exec(document.title)[0])));
  await p.evaluate(() => GamePatch.load()); await p.evaluate(() => GamePatch.load()); assert.equal(p.asked.length, 1, 'kept in memory: no second request');
  assert.equal(await p.$$eval('#u-games-row .gs-up, #u-games-menu .gs-up', (e) => e.length), 0, 'the phone row and the 🎮 menu do not carry it');
  const withH = { 1280: v.map((x) => x.h) };
  for (const w of [1024, 768]) { await p.setViewportSize({ width: w, height: 900 }); withH[w] = (await read(p)).map((x) => x.h); }

  // no taller than without the line; no collision with 👥 / NEW / 🔒 at 1280 / 1024 / 768
  const none = await page({ width: 1280, height: 900 }, 404);
  for (const w of [1280, 1024, 768]) {
    await none.setViewportSize({ width: w, height: 900 }); const h0 = (await read(none)).map((x) => x.h);
    assert.deepEqual(withH[w], h0, w + ' px: the tiles are no taller with the line');
    await p.setViewportSize({ width: w, height: 900 });
    await forceBadges(p, false); assert.deepEqual(await overlaps(p), [], w + ' px: the line does not touch 👥 or NEW');
    await forceBadges(p, true); assert.deepEqual(await overlaps(p), [], w + ' px: the line does not touch 🔒 LV.n');
    assert.ok((await read(p)).every((x) => x.visible && x.inTile && !x.cut), w + ' px: still one whole line inside the tile');
  }
  await p.context().close();

  // no file / a broken file: no line, no error
  assert.deepEqual((await read(none)).map((x) => x.text), IDS.map(() => null), 'no file: no line'); assert.equal(none.asked.length, 1);
  await none.context().close();
  const bad = await page({ width: 1280, height: 900 }, 'bad');
  assert.deepEqual((await read(bad)).map((x) => x.text), IDS.map(() => null), 'broken file: no line'); await bad.context().close();
  const part = await page({ width: 1280, height: 900 }, { count: { date: '2026-12-03', v: 'v1.14' }, sn: { date: 'soon', v: 'v1.2' }, bw: { date: '2026-12-01', v: 'x' }, r13: '2026-12-01' });
  assert.deepEqual((await read(part)).map((x) => x.text), ['v1.14 · Update 261203', null, 'Update 261201', null].concat(IDS.slice(4).map(() => null)), 'a missing or bad day: no line; a bad version: the day alone'); await part.context().close();

  // TH / KR: the same text
  for (const lang of ['th', 'kr']) {
    const t = await page({ width: 1280, height: 900 }, STUB, lang);
    assert.ok(await t.evaluate((l) => document.body.classList.contains('lang-' + l + '-on'), lang), lang + ' mode is on');
    v = await read(t);
    assert.deepEqual(v.map((x) => x.text), IDS.map(LINE), lang + ': the same "v… · Update YYMMDD"'); assert.ok(v.every((x) => x.visible));
    await t.context().close();
  }

  // phones: the section hides — no request, no line; turning to a PC width asks then
  for (const w of [390, 320]) {
    const ph = await page({ width: w, height: 844 }, STUB);
    assert.equal(await ph.$eval('#section-games', (s) => getComputedStyle(s).display), 'none');
    assert.equal(ph.asked.length, 0, w + ' px: the file is not asked for'); assert.equal(await ph.$$eval('.gs-up', (e) => e.length), 0);
    if (w === 390) { await ph.setViewportSize({ width: 1024, height: 800 }); await ph.waitForTimeout(400); assert.equal(ph.asked.length, 1, 'wider: asked then'); assert.equal((await read(ph))[0].text, LINE('count')); }
    await ph.context().close();
  }

  assert.deepEqual(errors, []);
  await browser.close(); server.close();
  console.log('game-patch-qa: OK — 14 tiles "v1.12 · Update YYMMDD" (small, faint, under the subtitle, last 3 days tinted), EN = TH = KR, asked once with ?v=, no taller, clear of 👥 / NEW / 🔒 at 1280 / 1024 / 768; no / broken file = no line; phones never ask');
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
