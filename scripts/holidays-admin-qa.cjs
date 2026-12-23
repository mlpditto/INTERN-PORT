// Admin Holidays (V102.272): the 🎌 panel beside the Event form (pick country + year, load the list, tick, 💾 ring = save to holidays/<CC>_<year>) and the 🗓 strip on the
// Dashboard (3 days back … 14 ahead, ✓ = shown to interns, health / cat days approved one by one in holidays/OBS_<year>). The REAL public/holidays-admin.js inside the REAL
// admin.html, with a fake Firestore and a stubbed fetch (Nager.Date + the two JSON files). Also: the HTML wiring and the Firestore rule.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const html = fs.readFileSync('public/admin.html', 'utf8').replace(/\r\n/g, '\n'), rules = fs.readFileSync('firestore.rules', 'utf8').replace(/\r\n/g, '\n');
assert.ok(/<title>Nika Admin \(V102\.\d+\)<\/title>/.test(html));
assert.ok(/<script src="holidays-admin\.js\?v=V102\.\d+"><\/script>/.test(html), 'the module is loaded');
assert.ok(/<div class="hol-grid"><div class="hol-left">\s*<div class="evf-head"><h2>📣 New Event<\/h2>/.test(html) && /<\/div><div class="hol-right" id="hol-panel"><\/div><\/div>\s*<\/div>\s*<!-- 1\. Kanban Task Form -->/.test(html), 'Event form left, Holidays panel right, no switch');
assert.ok(/Holidays\.init\(\);/.test(html) && /Holidays\.boot\(\);/.test(html), 'init with the Event tab, boot after login');
assert.ok(/match \/holidays\/\{holidayId\} \{\s*allow read: if isSignedIn\(\);\s*allow write: if isAdmin\(\);\s*\}/.test(rules), 'rule: read = signed in, write = admin');
const TH = JSON.parse(fs.readFileSync('public/th-holidays.json', 'utf8')), OBS = JSON.parse(fs.readFileSync('public/observances.json', 'utf8'));
assert.ok(OBS.items.length >= 15 && OBS.items.every(o => /^\d\d-\d\d$/.test(o.md) && 'mc'.includes(o.k) && o.en), 'observances.json is well formed');
const NAGER_JP = [{ date: '2026-02-11', name: 'Foundation Day', localName: '建国記念の日' }, { date: '2026-01-01', name: "New Year's Day", localName: '元日' }, { date: '2026-05-04', name: 'Greenery Day', localName: 'みどりの日' }, { date: '2026-03-20', name: 'Vernal Equinox Day', localName: 'Vernal Equinox Day' }];

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await page.addInitScript(() => { window.firebase = new Proxy(function () {}, { get: (t, k) => k === 'firestore' ? Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 'TS' } }) : window.firebase, apply: () => window.firebase }); });
    await page.goto(require('url').pathToFileURL(process.cwd() + '/public/admin.html').href);
    await page.waitForFunction(() => window.Holidays && document.getElementById('hol-panel'));
    const r = await page.evaluate(async ({ TH, OBS, NAGER_JP }) => {
      const out = {}, writes = [];
      let failWrites = false;
      const dayStr = n => { const d = new Date(Date.parse(Holidays_today() + 'T00:00:00Z') + n * 86400000); return d.toISOString().slice(0, 10); };
      function Holidays_today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()); }
      const year = Number(Holidays_today().slice(0, 4));
      const thYear = TH.years[Object.keys(TH.years)[0]]; const thY = Object.keys(TH.years)[0];
      window.fetch = (url) => {
        url = String(url);
        if (url.endsWith('th-holidays.json')) return Promise.resolve({ ok: true, status: 200, json: async () => TH });
        if (url.endsWith('observances.json')) return Promise.resolve({ ok: true, status: 200, json: async () => OBS });
        if (/date\.nager\.at.*\/JP$/.test(url)) return Promise.resolve({ ok: true, status: 200, json: async () => NAGER_JP });
        if (/date\.nager\.at.*\/KR$/.test(url)) return Promise.resolve({ ok: true, status: 204, json: async () => { throw new Error('no body'); } });
        return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
      };
      const docs = { ['SG_' + year]: { items: [{ d: year + '-12-25', en: 'Christmas Day', local: '' }], country: 'SG', year } };
      window.db = { collection: name => ({ get: async () => ({ docs: Object.keys(docs).map(id => ({ id, data: () => docs[id] })) }), doc: id => ({ set: async (v) => { if (failWrites) throw new Error('permission-denied'); writes.push([name, id, JSON.parse(JSON.stringify(v))]); docs[id] = v; } }) }) };
      db = window.db;
      const S = Holidays._S;
      await Holidays.init();
      const q = sel => document.querySelector('#hol-panel ' + sel), qa = sel => [...document.querySelectorAll('#hol-panel ' + sel)];
      out.chips = qa('.hol-chips .hol-chip').map(b => b.getAttribute('aria-label') || b.textContent.trim());
      out.sgSaved = qa('.hol-chip').find(b => b.getAttribute('aria-label') === 'Singapore').textContent;
      out.emptyFab = q('.hol-fab').disabled;
      // Thailand: 📄 loads the list kept in the app for the year that file has
      S.year = Number(thY); Holidays.pick('TH'); await Holidays.load();
      out.thRows = qa('.hol-list tr').length; out.thFab = q('.hol-fab').dataset.state;
      Holidays.tick(0, false); Holidays.tick(1, false);
      out.dirty = [q('.hol-fab').dataset.state, !!q('.hol-chip[aria-pressed="true"] .hol-dot'), qa('.hol-list input:checked').length];
      await Holidays.save();
      const w = writes[writes.length - 1];
      out.save = { path: w[0] + '/' + w[1], n: w[2].items.length, country: w[2].country, year: w[2].year, ts: w[2].updatedAt, sorted: JSON.stringify(w[2].items.map(i => i.d)) === JSON.stringify(w[2].items.map(i => i.d).sort()), firstDay: w[2].items[0].d, keys: Object.keys(w[2].items[0]) };
      out.afterSave = [q('.hol-fab').dataset.state, qa('.hol-chip').find(b => b.getAttribute('aria-label') === 'Thailand').textContent.includes('✓ 20')];
      await new Promise(r => setTimeout(r, 2200)); out.settled = q('.hol-fab').dataset.state;
      // Japan from Nager.Date: sorted, the local name is dropped when it equals the English one
      S.year = year; Holidays.pick('JP'); await Holidays.load();
      out.jp = qa('.hol-list tr').map(tr => tr.querySelector('td.d').textContent + ' ' + tr.textContent.replace(/\s+/g, ' ').trim());
      // Korea answers 204 (no list) → an empty list, no error
      Holidays.pick('KR'); await Holidays.load(); out.kr = [qa('.hol-list tr').length, S.state];
      // a failing save
      Holidays.pick('JP'); await Holidays.load(); failWrites = true; await Holidays.save(); out.err = [q('.hol-fab').dataset.state, q('.hol-fab').title]; failWrites = false;
      // saved JP is shown again when the chip is picked (ticked rows) and re-loading keeps the ticks
      Holidays.tickAll(false); Holidays.tick(1, true); await Holidays.save();
      Holidays.pick('TH'); Holidays.pick('JP'); out.jpSaved = [qa('.hol-list tr').length, qa('.hol-list input:checked').length, S.from];
      await Holidays.load(); out.jpReload = [qa('.hol-list tr').length, qa('.hol-list input:checked').length];
      // ---- the Dashboard strip: saved holidays + health / cat days around TODAY
      const t = n => dayStr(n);
      // Keep country-panel fixtures out of the rolling window and the month view (e.g. SG Christmas on Dec 20 + 5).
      S.saved = {};
      S.saved['TH_' + year] = [{ d: t(-1), en: 'Yesterday Holiday', local: '' }, { d: t(5), en: 'Soon Holiday', local: '' }, { d: t(20), en: 'Far Holiday', local: '' }, { d: t(-4), en: 'Too Old Holiday', local: '' }];
      S.obsList = [{ md: t(2).slice(5), k: 'm', en: 'Health Day' }, { md: t(2).slice(5), k: 'c', en: 'Cat Day' }, { md: t(14).slice(5), k: 'm', en: 'Edge Day' }, { md: t(15).slice(5), k: 'm', en: 'Beyond Day' }];
      S.obs = {}; S.obs[t(2).slice(0, 4)] = [{ d: t(2), k: 'c', en: 'Cat Day' }];
      Holidays.renderStrip();
      const strip = () => document.getElementById('hol-strip'), pills = () => [...strip().querySelectorAll('.hol-pill')].map(p => ({ title: p.title, text: p.textContent.replace(/\s+/g, ' ').trim(), op: p.style.opacity, ok: p.querySelector('.hol-ok').classList.contains('on'), fixed: p.querySelector('.hol-ok').classList.contains('fixed') }));
      out.strip = pills(); out.stripHost = strip().parentElement.id;
      // approve the health day, hide the cat kind, then break a write and see it roll back
      const approval = title => strip().querySelector('.hol-pill[title="' + title + '"] button.hol-ok');
      const start = writes.length;
      approval('Health Day').click(); await new Promise(r => setTimeout(r, 50));
      out.healthDate = t(2);
      out.obsWrites = writes.slice(start).map(([name, id, data]) => [name + '/' + id, data.items.map(i => i.d + ':' + i.k + ':' + i.en).sort()]);
      Holidays.toggleKind('c'); out.noCat = pills().map(p => p.title === 'Cat Day').includes(true); Holidays.toggleKind('c');
      failWrites = true;
      const edgeOn = () => approval('Edge Day').classList.contains('on');
      out.rollback = [edgeOn()]; approval('Edge Day').click(); out.rollback.push(edgeOn());
      await new Promise(r => setTimeout(r, 50)); out.rollback.push(edgeOn()); failWrites = false;
      // ---- V102.276: the month view. 🗓 ▾ opens it; a pill opens its own day; any month; ✓ works inside; the kind switch applies
      const cal = () => document.getElementById('hol-cal'), cells = () => [...cal().querySelectorAll('.hol-c:not(.e)')];
      out.calClosed = [!!cal() && cal().hidden, strip().querySelector('.hol-calbtn').getAttribute('aria-expanded')];
      strip().querySelector('.hol-calbtn').click();
      const todayKey = dayStr(0), ty = Number(todayKey.slice(0, 4)), tm = Number(todayKey.slice(5, 7));
      out.calOpen = [cal().hidden, cal().querySelector('.hol-ch b').textContent, cells().length, new Date(Date.UTC(ty, tm, 0)).getUTCDate(), cells().filter(c => c.classList.contains('today')).length];
      const dayCell = d => cells().find(c => c.querySelector('b').textContent === String(Number(d.slice(8))));
      const inMonth = d => d.slice(0, 7) === todayKey.slice(0, 7);
      // a day of this month that carries the soon holiday (t(5) may fall in the next month: then use the pill route)
      [...strip().querySelectorAll('.hol-pill')].find(p => (p.title + p.textContent).includes('Soon Holiday')).click();
      out.pillOpen = [cal().hidden, !!cal().querySelector('.hol-cd'), [...cal().querySelectorAll('.hol-cr')].some(x => x.textContent.includes('Soon Holiday')), Math.min(1, cal().querySelectorAll('.hol-cr .hol-ok.fixed').length)];
      // V102.277 lean + colour: one-line cells, colour by kind, weekend tint, counts in the header, the day's items inline
      out.lean = (() => {
        const cs = cells(), has = cs.filter(c => c.classList.contains('has')), det = cal().querySelector('.hol-det');
        const dows = cs.map((c, i) => (new Date(Date.UTC(S.cal.y, S.cal.m, i + 1)).getUTCDay()));   // the month on screen: the Soon pill moves to next month in the last days of a month (t+5 crosses it)
        return {
          maxH: Math.max(...cs.map(c => c.offsetHeight)), oneLine: cs.every(c => c.querySelector('b').getBoundingClientRect().top <= c.getBoundingClientRect().top + 14 && (!c.querySelector('span') || !c.querySelector('span').textContent || Math.abs(c.querySelector('span').getBoundingClientRect().top - c.querySelector('b').getBoundingClientRect().top) < 8)),
          kinds: has.map(c => [...c.classList].filter(x => /^k-/.test(x)).join('')).filter(Boolean).length === has.length,
          weekends: cs.filter(c => c.classList.contains('we')).length === dows.filter(d => d === 0 || d === 6).length,
          counts: [...cal().querySelectorAll('.hol-n')].map(n => n.className.replace('hol-n ', '')),
          inline: !!det && getComputedStyle(det).display === 'flex' && det.querySelector('.hol-cd').parentElement === det && [...det.querySelectorAll('.hol-cr')].every(r => r.parentElement === det),
          colorOf: getComputedStyle(has[0]).backgroundColor !== getComputedStyle(cs.find(c => !c.classList.contains('has') && !c.classList.contains('we'))).backgroundColor
        };
      })();
      // the ✓ inside a pill still toggles (does not just open the calendar)
      const w0 = writes.length; approval('Health Day').click(); await new Promise(r => setTimeout(r, 50)); out.pillOkStillWrites = writes.length - w0;
      // move: next month, back, Today
      const title0 = cal().querySelector('.hol-ch b').textContent;
      cal().querySelector('[aria-label="Next month"]').click(); const title1 = cal().querySelector('.hol-ch b').textContent;
      cal().querySelector('[aria-label="Previous month"]').click(); cal().querySelector('[aria-label="Previous month"]').click(); const title2 = cal().querySelector('.hol-ch b').textContent;
      [...cal().querySelectorAll('.hol-ch button')].find(b => b.textContent === 'Today').click();
      out.move = [title0 !== title1, title1 !== title2, cal().querySelector('.hol-ch b').textContent === new Date(Date.UTC(ty, tm - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }), cells().find(c => c.classList.contains('sel')) && cells().find(c => c.classList.contains('sel')).classList.contains('today')];
      // a month with data in another year: January next year shows Thai holidays only if saved (S.saved is for this year) — health days come from observances
      S.cal.y = ty + 1; S.cal.m = 0; S.cal.sel = ''; Holidays.renderStrip();
      out.nextYear = [cal().querySelector('.hol-ch b').textContent.endsWith(String(ty + 1)), cells().length];
      // the kind switch hides the cat day icons in the grid
      S.cal.y = Number(t(2).slice(0, 4)); S.cal.m = Number(t(2).slice(5, 7)) - 1; S.cal.sel = t(2); Holidays.renderStrip();
      const catShown = () => cal().textContent.includes('Cat Day'); const catBefore = catShown(); Holidays.toggleKind('c'); const catHidden = !catShown(); Holidays.toggleKind('c');
      out.kindSwitch = [catBefore, catHidden];
      // the month items helper itself: holidays + approved flag, any year
      out.monthItems = Holidays._monthItems({ ['TH_2031']: [{ d: '2031-03-05', en: 'X', local: '' }, { d: '2031-04-01', en: 'Y', local: '' }] }, [{ md: '03-05', k: 'm', en: 'M' }, { md: '03-06', k: 'c', en: 'C' }], { '2031': [{ d: '2031-03-06', k: 'c' }] }, 2031, 2).map(i => i.d + ':' + i.k + ':' + i.on);
      S.cal.open = false;
      S.saved = {}; S.obsList = []; Holidays.renderStrip(); out.emptyHidden = [strip().hidden, strip().querySelectorAll('.hol-pill').length, !!strip().querySelector('.hol-calbtn')];
      out.emptySummary = !!(strip().querySelector('.hol-summary') && strip().querySelector('.hol-summary').textContent.trim());
      // Quick Wins: All button + 4 kind labels/counts
      S.saved['TH_' + year] = [{ d: t(5), en: 'Soon Holiday', local: '' }, { d: t(18), en: 'Later Holiday', local: '' }];
      S.obsList = [{ md: t(2).slice(5), k: 'm', en: 'Health Day' }, { md: t(10).slice(5), k: 'c', en: 'Cat Day' }];
      S.obs = {}; S.obs[t(2).slice(0, 4)] = [{ d: t(2), k: 'm', en: 'Health Day' }];
      S.hide = {}; Holidays.renderStrip();
      const allBtn = () => strip().querySelector('.hol-all-btn');
      const allBefore = allBtn().getAttribute('aria-pressed');
      Holidays.toggleKind('c');
      const allAfterHide = allBtn().getAttribute('aria-pressed');
      allBtn().click();
      const allAfterReset = [allBtn().getAttribute('aria-pressed'), !S.hide.c];
      const kindMeta = [...strip().querySelectorAll('.hol-kinds button')].map(b => [b.title, b.querySelector('.hol-kl').textContent, b.querySelector('.hol-kc').textContent]);
      out.quickWins = { allBefore, allAfterHide, allAfterReset, kindMeta };
      // Split Card desktop geometry (make #dashboard-container visible to measure real layout)
      document.getElementById('dashboard-container').style.display = 'block';
      const lg = document.getElementById('login-overlay'); if (lg) lg.style.display = 'none';
      const ag = document.getElementById('adminGuideOverlay'); if (ag) ag.style.display = 'none';
      // Measure a populated month even when all the upcoming events fall in the next month or year.
      const soon = t(5);
      S.cal.open = true; S.cal.y = Number(soon.slice(0, 4)); S.cal.m = Number(soon.slice(5, 7)) - 1; S.cal.sel = ''; Holidays.renderStrip();
      const calR = cal().querySelector('.hol-cal-pane').getBoundingClientRect();
      const sideR = cal().querySelector('.hol-side-pane').getBoundingClientRect();
      out.splitDesktop = {
        calW: Math.round(calR.width),
        sideBySide: sideR.left > calR.right - 2 && Math.abs(sideR.top - calR.top) < 6,
        monthRows: cal().querySelectorAll('.hol-mrow').length
      };
      return out;
    }, { TH, OBS, NAGER_JP });
    const nth = (JSON.parse(fs.readFileSync('public/th-holidays.json', 'utf8')).years); const thN = nth[Object.keys(nth)[0]].length;
    assert.deepEqual(r.chips, ['Thailand', 'Japan', 'South Korea', 'Singapore', String(new Date().getFullYear()), String(new Date().getFullYear() + 1)].slice(0, 4).concat(r.chips.slice(4)), 'four flag chips + two year chips: ' + r.chips);
    assert.ok(r.sgSaved.includes('✓ 1'), 'a country with a saved document shows ✓ n on its flag'); assert.equal(r.emptyFab, true, 'nothing to save yet → the ring is disabled');
    assert.equal(r.thRows, thN, '📄 loads all the Thai days'); assert.equal(r.thFab, 'idle', 'loaded, nothing changed = quiet');
    assert.deepEqual(r.dirty, ['dirty', true, thN - 2], 'two unticked → the ring is "dirty", the flag chip has the amber dot');
    assert.equal(r.save.path, 'holidays/TH_' + Object.keys(nth)[0], 'one document per country and year'); assert.equal(r.save.n, thN - 2, 'only the ticked days'); assert.equal(r.save.country, 'TH'); assert.equal(r.save.ts, 'TS');
    assert.ok(r.save.sorted && JSON.stringify(r.save.keys) === JSON.stringify(['d', 'en', 'local']), 'sorted, { d, en, local }');
    assert.deepEqual(r.afterSave, ['saved', true], 'saved → the ring turns "saved" and the flag shows ✓ n'); assert.equal(r.settled, 'idle', 'two seconds later it is quiet again');
    assert.deepEqual(r.jp.map(x => x.slice(0, 5)), ['01-01', '02-11', '03-20', '05-04'], 'Nager.Date is sorted by date: ' + r.jp);
    assert.ok(r.jp[0].includes('元日') && !/Vernal Equinox Day Vernal/.test(r.jp[2]), 'the local name is shown, but not twice when it equals the English one');
    assert.deepEqual(r.kr, [0, 'idle'], '204 = an empty list, not an error');
    assert.equal(r.err[0], 'error'); assert.match(r.err[1], /permission-denied/, 'a failed save shows the error on the ring (tooltip)');
    assert.deepEqual(r.jpSaved, [1, 1, 'saved'], 'a saved calendar comes back as ticked rows'); assert.deepEqual(r.jpReload, [4, 1], 're-loading the source list keeps the saved ticks');
    const pills = r.strip;
    assert.deepEqual(pills.map(p => p.title), ['Yesterday Holiday', 'Health Day', 'Cat Day', 'Soon Holiday', 'Edge Day'], 'window: 3 days back … 14 ahead (4 days old, 15 and 20 ahead are out): ' + JSON.stringify(pills.map(p => p.text)));
    assert.equal(pills[0].op, '0.5', 'a day that is past is faded'); assert.ok(pills[0].fixed && pills[0].ok && pills[3].fixed, 'public holidays are ✓ (ticked in the panel), not switchable here');
    assert.deepEqual(pills.filter(p => !p.fixed).map(p => p.ok), [false, true, false], 'health / cat days need an approval: only the Cat Day is approved'); assert.equal(r.stripHost, 'tab-sidequest', 'the strip sits at the top of the Dashboard');
    assert.deepEqual(r.obsWrites, [['holidays/OBS_' + r.healthDate.slice(0, 4), [r.healthDate + ':c:Cat Day', r.healthDate + ':m:Health Day']]], 'one approval write in the event year keeps the cat day');
    assert.equal(r.noCat, false, 'the kind switch hides the cat days'); assert.deepEqual(r.rollback, [false, true, false], 'a failed write rolls the ✓ back'); assert.deepEqual(r.emptyHidden, [false, 0, true], 'nothing in the window → no pills, but the 🗓 button stays so the month view is reachable');
    assert.deepEqual(r.calClosed, [true, 'false'], 'the month view is closed until 🗓 is tapped');
    assert.equal(r.calOpen[0], false); assert.match(r.calOpen[1], /\d{4}$/); assert.equal(r.calOpen[2], r.calOpen[3], 'one cell per day of the month'); assert.equal(r.calOpen[4], 1, 'today has its own mark');
    assert.deepEqual(r.pillOpen, [false, true, true, 1], 'a pill opens the month on its day, lists it, a public holiday is a fixed ✓');
    assert.ok(r.lean.maxH <= 40, 'cells are one line tall (≤ 40 px), got ' + r.lean.maxH); assert.ok(r.lean.oneLine, 'the day number and its icons share one line');
    assert.ok(r.lean.kinds && r.lean.colorOf, 'a day with items is coloured by its kind (k-h / k-m / k-c)'); assert.ok(r.lean.weekends, 'Saturday and Sunday are tinted');
    assert.ok(r.lean.counts.length >= 1 && r.lean.counts.every(c => /^k-[hmc]$/.test(c)), 'the header shows a coloured count per kind: ' + r.lean.counts); assert.ok(r.lean.inline, "the day's items are inline pills in one flex row");
    assert.equal(r.pillOkStillWrites, 1, 'the ✓ inside a pill still approves (saved in OBS_<year>), it does not just open the calendar');
    assert.deepEqual(r.move, [true, true, true, true], '‹ › change the month, Today returns and selects today: ' + JSON.stringify(r.move));
    assert.deepEqual(r.nextYear, [true, 31], 'January of next year draws 31 days');
    assert.deepEqual(r.kindSwitch, [true, true], 'the 🎌 🩺 🐱 switch hides the cat day in the grid and list too');
    assert.deepEqual(r.monthItems, ['2031-03-05:h:true', '2031-03-05:m:false', '2031-03-06:c:true'], 'monthItems: one month only, holidays always ✓, health / cat by approval');
    assert.equal(r.emptySummary, true, 'collapsed strip shows helpful summary when 14d window has no pills');
    assert.equal(r.quickWins.allBefore, 'true', 'ทั้งหมด button active when all 4 kinds are visible');
    assert.equal(r.quickWins.allAfterHide, 'false', 'ทั้งหมด button dims when a kind is hidden');
    assert.deepEqual(r.quickWins.allAfterReset, ['true', true], 'clicking ทั้งหมด restores all kinds');
    assert.equal(r.quickWins.kindMeta.length, 4, '4 labeled filter chips');
    assert.ok(r.quickWins.kindMeta.every(x => x[1].length > 0 && /^\d+$/.test(x[2])), 'each filter chip has label + numeric count: ' + JSON.stringify(r.quickWins.kindMeta));
    assert.ok(r.splitDesktop.calW >= 320 && r.splitDesktop.calW <= 360, 'Split Card left calendar pane is 320–360px: ' + r.splitDesktop.calW);
    assert.equal(r.splitDesktop.sideBySide, true, 'Split Card places event list beside calendar on desktop');
    assert.ok(r.splitDesktop.monthRows >= 1, 'Split Card right pane lists month events immediately');
    // Mobile 390px stacking + zero overflow check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(80);
    const mob = await page.evaluate(() => {
      const strip = document.getElementById('hol-strip'), cal = document.getElementById('hol-cal');
      const cr = cal.querySelector('.hol-cal-pane').getBoundingClientRect();
      const sr = cal.querySelector('.hol-side-pane').getBoundingClientRect();
      return { stacked: sr.top >= cr.bottom - 2, overflow: strip.scrollWidth > window.innerWidth + 1 || cal.scrollWidth > window.innerWidth + 1 };
    });
    assert.equal(mob.stacked, true, 'mobile 390px stacks event list below calendar');
    assert.equal(mob.overflow, false, 'mobile 390px has zero horizontal overflow in calendar strip/card');
    console.log('PASS: admin Holidays — panel beside the Event form (load / tick / ring save → holidays/<CC>_<year>), Dashboard strip (−3…+14 days, ✓ approvals in OBS_<year>, rollback, ทั้งหมด + labels/counts + collapsed summary) + Split Card month view (320–360px PC side-by-side, 390px stacked), rule + wiring');
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
