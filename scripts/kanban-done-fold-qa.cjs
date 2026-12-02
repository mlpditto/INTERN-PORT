// V102.724 admin Kanban ✅ Done folded to one line (owner pick A). The REAL markup, CSS and kbDoneToggle cut out of admin.html and run in
// Chromium: folded by default (the cards hidden, the line still shows ✅ Done · 📥 · the count · ▸); a tap or Enter on the line opens it
// (▾, aria-expanded, kept on this device as kbDoneOpen = 1) and folds it again; a tap on 📥 inside the line does not fold or open;
// a page that loads with kbDoneOpen = 1 starts open; 📥 Show archived opens the column (toggleKanbanArchive).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const admin = fs.readFileSync('public/admin.html', 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = admin.indexOf(a); assert.ok(i >= 0, 'missing ' + a); const j = admin.indexOf(b, i); assert.ok(j > i, 'missing end of ' + a); return admin.slice(i, j); };
const css = cut('/* V102.724 ✅ Done folded', '/* Auto-collapse empty columns */');
const html = cut('<div class="kanban-col kb-fold" id="col-Done">', '</script>') + '</script>';
const fn = cut('function kbDoneToggle(', 'function toggleKanbanArchive(');
assert.ok(/function toggleKanbanArchive\(\) \{ showArchivedKanban = !showArchivedKanban; if \(showArchivedKanban\) kbDoneToggle\(null, true\);/.test(admin), '📥 Show archived opens the column');
assert.ok(/<title>Nika Admin \(V102\.(\d+)\)<\/title>/.test(admin) && Number(admin.match(/<title>Nika Admin \(V102\.(\d+)\)/)[1]) >= 724, 'admin version');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 600 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const st = () => page.evaluate(() => ({ fold: document.getElementById('col-Done').classList.contains('kb-fold'), card: !!document.getElementById('c1').offsetParent,
    chev: document.getElementById('kb-done-chev').textContent, exp: document.getElementById('kb-done-head').getAttribute('aria-expanded'), saved: localStorage.getItem('kbDoneOpen') }));
  // a real origin, so localStorage works
  await page.route('http://done.test/', (r) => r.fulfill({ contentType: 'text/html', body: '<meta charset="utf-8">' }));
  await page.goto('http://done.test/');
  await page.evaluate(() => localStorage.clear());
  const loadHere = async (open) => { await page.goto('http://done.test/'); await page.evaluate(([c, h, f, o]) => {
    if (o) localStorage.setItem('kbDoneOpen', '1'); else localStorage.removeItem('kbDoneOpen');
    document.head.innerHTML = '<meta charset="utf-8"><style>.kanban-col{padding:20px;display:flex;flex-direction:column}' + c + '</style>';
    window.__drawn = 0; window.showArchivedKanban = false; window.drawKanban = () => { window.__drawn++; };
    (0, eval)(f + '\nwindow.kbDoneToggle = kbDoneToggle; window.toggleKanbanArchive = function () { showArchivedKanban = !showArchivedKanban; if (showArchivedKanban) kbDoneToggle(null, true); drawKanban(); };');
    const box = document.createElement('div'); box.innerHTML = h.replace(/<script>[\s\S]*<\/script>/, '').replace('<div id="Done"></div>', '<div id="Done"><div class="kanban-card" id="c1">🎓 Bew</div></div>'); document.body.appendChild(box);
    (0, eval)(h.match(/<script>([\s\S]*)<\/script>/)[1]);
  }, [css, html, fn, open]); };

  await loadHere(false);
  assert.deepEqual(await st(), { fold: true, card: false, chev: '▸', exp: 'false', saved: null }, 'folded by default: the cards hidden');
  assert.ok(await page.$eval('#col-Done', (c) => c.getBoundingClientRect().height < 70), 'one line');
  assert.deepEqual(await page.$$eval('#kb-done-head :is(span, button)', (e) => e.map((x) => x.id || x.textContent.trim()).filter(Boolean)), ['✅ Done', 'btn-kanban-archive', 'cnt-Done', 'kb-done-chev'], 'the line: ✅ Done · 📥 · count · ▸');
  await page.click('#kb-done-head span');
  assert.deepEqual(await st(), { fold: false, card: true, chev: '▾', exp: 'true', saved: '1' }, 'a tap opens it, kept on this device');
  await page.click('#kb-done-head span');
  assert.deepEqual(await st(), { fold: true, card: false, chev: '▸', exp: 'false', saved: '0' }, 'a tap folds it again');
  await page.focus('#kb-done-head'); await page.keyboard.press('Enter');
  assert.equal((await st()).fold, false, 'Enter opens it'); await page.keyboard.press(' '); assert.equal((await st()).fold, true, 'Space folds it');
  await page.evaluate(() => document.getElementById('btn-kanban-archive').removeAttribute('onclick'));
  await page.click('#btn-kanban-archive'); assert.equal((await st()).fold, true, 'a tap on 📥 does not toggle the column');
  await page.evaluate(() => toggleKanbanArchive());
  assert.deepEqual([(await st()).fold, await page.evaluate(() => window.__drawn)], [false, 1], '📥 Show archived opens the column');

  await loadHere(true);
  assert.deepEqual(await st(), { fold: false, card: true, chev: '▾', exp: 'true', saved: '1' }, 'kbDoneOpen = 1 → starts open');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('kanban-done-fold-qa: OK — ✅ Done folded to one line by default (✅ Done · 📥 · count · ▸), tap / Enter / Space toggles (▾, aria-expanded, kept as kbDoneOpen), 📥 inside the line does not toggle, Show archived opens it, a saved open starts open');
})().catch((e) => { console.error(e); process.exit(1); });
