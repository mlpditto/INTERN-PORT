// V101.598 FIN A (docs/features/fin-bills.md, owner 2026-12-23 via PO: D1–D4 all "A"): bills that repeat every month with an in-app reminder,
// Paid ✓ / Not this month, this week vs budget, the Weeks card, the Schedule agenda row + 💰 dot. The REAL index.html, clock pinned to
// Wed 23 Dec 2026 10:00 Bangkok, network blocked, nothing leaves the page.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = require('url').pathToFileURL(path.join(process.cwd(), 'public/index.html')).href;
const SRC = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');

const T = Date.parse('2026-12-20T09:00:00+07:00');
const SEED = {
    plans: { '2026-12': { daily: 300, days: {}, dayUpd: {}, dUpd: T, upd: T } },
    expenses: [
        { id: 'e1', date: '2026-12-22', amount: 200, cat: '🍜 Food', note: '', ts: T + 1, upd: T + 1 },
        { id: 'e2', date: '2026-12-23', amount: 60, cat: '☕ Coffee', note: '', ts: Date.parse('2026-12-23T08:00:00+07:00'), upd: T + 2 },
    ],
    tomb: {}, caps: {}, capUpd: {},
    bills: {
        bRent: { name: 'Room rent', amount: 4500, cat: '📦 Other', day: 25, from: '2026-12-01', paid: {}, skip: {}, upd: T },
        bNet: { name: 'Internet <b>', amount: 599, cat: '📱 Subs', day: 20, from: '2026-12-01', paid: {}, skip: {}, upd: T },
        bGym: { name: 'Gym', amount: 800, cat: '🎉 Fun', day: 23, from: '2026-12-01', paid: {}, skip: {}, upd: T },
        bPhone: { name: 'Phone', amount: 300, cat: '📱 Subs', day: 31, from: '2026-12-01', paid: {}, skip: {}, upd: T },
        bNew: { name: 'Course', amount: 1000, cat: '📚 Study', day: 10, from: '2026-12-22', paid: {}, skip: {}, upd: T },
    },
    billTomb: {},
};

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
async function boot(browser, width) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+07:00'));
    await page.addInitScript(seed => {
        localStorage.setItem('fin_v1_U1', JSON.stringify(seed));
        const any = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : any, apply: () => any });
        const q = () => ({ where: q, orderBy: q, limit: q, get: async () => ({ docs: [], size: 0, empty: true, forEach() {} }), onSnapshot: () => () => {}, doc: () => ({ get: async () => ({ exists: false, data: () => null }), onSnapshot: () => () => {}, set: async () => {}, update: async () => {}, collection: q }) });
        const db = { collection: q, batch: () => ({ set() {}, update() {}, commit: async () => {} }), runTransaction: async () => {}, enablePersistence: async () => {}, settings() {} };
        window.firebase = new Proxy(function () {}, { get: (t, k) => { if (k === 'firestore') { const f = () => db; f.FieldValue = any; f.Timestamp = any; return f; } return k === 'then' ? undefined : any; }, apply: () => any });
    }, SEED);
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(INDEX, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.evaluate(() => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
        userId = 'U1'; finOpen();
    });
    return { ctx, page, errors };
}
const dueRows = page => page.$$eval('#finModal .fin-due-row', rs => rs.map(r => r.dataset.bill + '|' + r.querySelector('small').textContent + '|' + r.className.replace('fin-due-row', '').trim()));
const fits = (page, sel) => page.evaluate(sel => { const m = document.querySelector('#finModal .modal-content'), r = m.getBoundingClientRect(); return [...document.querySelectorAll(sel + ', ' + sel + ' *')].every(e => { const q = e.getBoundingClientRect(); return !q.width || (q.left >= r.left - 0.5 && q.right <= r.right + 0.5); }); }, sel);
// (the Plan day grid used to run 36 px past a 320 px modal; R18 fixed it and checks the grid itself)
const side = page => page.evaluate(() => { const m = document.querySelector('#finModal .modal-content') || document.querySelector('#finModal > div'); return document.documentElement.scrollWidth > innerWidth + 1 || (m && m.scrollWidth > m.clientWidth + 1); });

(async () => {
    const browser = await chromium.launch();
    try {
        const { ctx, page, errors } = await boot(browser, 390);
        // R2 short months
        const r2 = await page.evaluate(() => [finBillDue({ day: 31 }, '2027-02'), finBillDue({ day: 31 }, '2027-04'), finBillDue({ day: 29 }, '2028-02'), finBillDue({ day: 30 }, '2027-02'), finBillDue({ day: 5 }, '2027-02')]);
        ok(JSON.stringify(r2) === JSON.stringify(['2027-02-28', '2027-04-30', '2028-02-29', '2027-02-28', '2027-02-05']), 'R2 a bill on day 29–31 is due on a short month\'s last day: ' + r2);
        // R3 window on Today
        ok(await page.evaluate(() => finToday()) === '2026-12-23', 'clock pinned: Bangkok today is 2026-12-23');
        ok(JSON.stringify(await dueRows(page)) === JSON.stringify(['bNet|3 days late|late', 'bGym|due today|now', 'bRent|due in 2 days|']),
            'R3 Today strip: late first (red), due today, due in 2 days; a bill 8 days away and one added after its due day are not shown: ' + JSON.stringify(await dueRows(page)));
        ok(await page.$eval('#finModal .fin-due-row[data-bill="bNet"] .t', el => el.innerHTML.includes('Internet &lt;b&gt;')), 'the bill name is escaped');
        ok(await page.evaluate(() => { const d = finLoad(); return JSON.stringify([finBillNow(d, { day: 2, from: '2026-12-05' }, '2026-12-30', 3), finBillNow(d, { day: 2, from: '2026-12-05' }, '2026-12-28', 3)]); }) === JSON.stringify([{ ym: '2027-01', due: '2027-01-02', inDays: 3 }, null]),
            'R3 next month\'s due day shows once it is ≤ 3 days away (30 Dec → 2 Jan), not before');
        ok(await page.evaluate(() => finBillNow(finLoad(), { day: 20, from: '2026-11-01', paid: {}, skip: {} }, '2027-01-05', 3)) === null, 'R3 an unpaid bill of an earlier month does not carry over (one month at a time)');
        // R8 the week line, R7 daily budget untouched
        const hero = () => page.evaluate(() => ({ big: document.querySelector('#finModal .fin-big').textContent.replace(/\s+/g, ' ').trim(), week: document.querySelector('#finModal .fin-week').textContent.trim() }));
        const h0 = await hero();
        ok(h0.week === 'This week ฿ 260 of ฿ 2,100 · 12%', 'R8 This week (Mon 21–Sun 27 Dec): spent 200 + 60 of 7 × 300: ' + h0.week);
        ok(h0.big === '฿ 240 left today', 'Today hero: 300 − 60: ' + h0.big);
        const n0 = await page.evaluate(() => finLoad().expenses.length);
        await page.click('#finModal .fin-due-row[data-bill="bRent"] .fin-btn:not(.ghost)');
        const paid = await page.evaluate(() => { const d = finLoad(), e = d.expenses.find(x => x.bill === 'bRent'); return { n: d.expenses.length, e, paid: d.bills.bRent.paid }; });
        ok(paid.n === n0 + 1 && paid.e && paid.e.date === '2026-12-23' && paid.e.amount === 4500 && paid.e.cat === '📦 Other' && paid.e.note === 'Room rent' && paid.paid['2026-12'] === paid.e.id,
            'R4 Paid ✓ adds exactly one expense today (amount, category, the bill name as its note, bill: id) and records paid[2026-12]');
        ok(JSON.stringify((await dueRows(page)).map(r => r.split('|')[0])) === JSON.stringify(['bNet', 'bGym']), 'R4 the paid bill leaves the strip');
        const h1 = await hero();
        ok(h1.big === h0.big && h1.week === h0.week, 'R7 / D1 a paid bill does not touch "left today" or the week line: ' + JSON.stringify(h1));
        ok(await page.$$eval('#finModal .fin-item small', s => s.some(x => /🔁 bill/.test(x.textContent))), 'the bill payment shows in Items, marked 🔁 bill');
        const fnPay = SRC.slice(SRC.indexOf('function finBillPay('), SRC.indexOf('function finBillSkip('));
        ok(fnPay.length > 100 && !/finAwardBeri|awardAct/.test(fnPay), 'R10 / D2 Paid ✓ never calls the Beri award');
        await page.evaluate(() => finBillPay('bRent'));
        ok(await page.evaluate(() => finLoad().expenses.filter(e => e.bill === 'bRent').length) === 1, 'R4 Paid again does nothing');
        // R5 undo by deleting the expense
        await page.evaluate(() => finDel(finLoad().expenses.find(e => e.bill === 'bRent').id));
        ok((await dueRows(page)).some(r => r.startsWith('bRent|')), 'R5 deleting the payment puts the bill back to unpaid');
        // R6 skip
        const n1 = await page.evaluate(() => finLoad().expenses.length);
        await page.click('#finModal .fin-due-row[data-bill="bGym"] .fin-btn.ghost');
        ok(!(await dueRows(page)).some(r => r.startsWith('bGym|')) && await page.evaluate(() => finLoad().bills.bGym.skip['2026-12'] === true && finLoad().expenses.length) === n1, 'R6 Not this month hides it for December, no expense');
        ok(await page.$$eval('#finModal .fin-due-row .fin-btn', b => b.every(x => x.getBoundingClientRect().height >= 43.5)), 'R15 strip buttons ≥ 44 px');
        ok(!(await side(page)), 'R15 Today with the strip: no side scroll at 390');
        // R16 palette 1 (owner 2026-12-23 "1 แต่ปุ่มกด บางอันดูใหญ่ ไม่ค่อยสวย")
        await page.waitForFunction(() => document.documentElement.classList.contains('fin-ico-ok'), null, { timeout: 5000 }).catch(() => {});
        const look = await page.evaluate(() => {
            const L = c => { const m = c.match(/\d+(\.\d+)?/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
            const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
            const row = document.querySelector('#finModal .fin-due-row'), t = row.querySelector('.t').getBoundingClientRect(), bs = [...row.querySelectorAll('.fin-btn')].map(b => b.getBoundingClientRect());
            const chip = document.querySelector('#finModal .fin-cat[data-cat="🍜 Food"]'), on = document.querySelector('#finModal .fin-cat.on'), ico = chip.querySelector('.fin-ico');
            const add = document.querySelector('#finModal .fin-btn.fin-add').getBoundingClientRect(), note = document.getElementById('fin-note').getBoundingClientRect();
            const lbl = document.querySelector('#finModal .fin-lbl'), tab = document.querySelector('#finModal .fin-tabs button.on');
            return { ok: document.documentElement.classList.contains('fin-ico-ok'), chipText: chip.textContent, k: ico && ico.dataset.k, bg: ico ? getComputedStyle(ico).backgroundImage : '',
                cats: [...document.querySelectorAll('#finModal .fin-cats .fin-cat')].every(c => c.querySelector('.fin-ico')), oneRow: bs.every(b => Math.abs((b.top + b.bottom) / 2 - (t.top + t.bottom) / 2) < 12), rowH: Math.round(row.getBoundingClientRect().height),
                addH: Math.round(add.height), addRow: Math.abs(add.top + add.height / 2 - (note.top + note.height / 2)) < 6, addW: Math.round(add.width),
                onCr: cr(getComputedStyle(on).color, getComputedStyle(on).backgroundColor), lblCr: cr(getComputedStyle(lbl).color, 'rgb(255,255,255)'), tabCr: cr(getComputedStyle(tab).color, getComputedStyle(tab).backgroundColor) };
        });
        ok(look.ok && look.cats && look.k === 'food' && /fin-icons\/food\.webp/.test(look.bg) && look.chipText === '🍜 Food', 'R16 every category chip shows its AI icon (fin-icons/*.webp) and keeps its emoji text: ' + JSON.stringify([look.chipText, look.k]));
        ok(look.oneRow && look.rowH <= 60, 'R16 Paid ✓ and Not this month sit on the bill\'s own line at 390 (row ' + look.rowH + ' px, was about 90)');
        ok(look.addRow && look.addH >= 43.5 && look.addW < 140, 'R16 ＋ Add is a pill beside the note (' + look.addW + ' × ' + look.addH + ' px), not a full-width bar');
        ok(look.onCr >= 4.5 && look.lblCr >= 4.5 && look.tabCr >= 4.5, 'R16 contrast ≥ 4.5: chip ON ' + look.onCr.toFixed(2) + ', label ' + look.lblCr.toFixed(2) + ', tab ON ' + look.tabCr.toFixed(2));
        // R17 level A2 (owner 2026-12-23 via PO: "ก2 ปุ่มเบอร์ 2 มีคำ")
        const a2 = async pg => pg.evaluate(() => {
            const row = document.querySelector('#finModal .fin-due-row'), pay = row.querySelector('.fin-btn:not(.ghost)'), skip = row.querySelector('.fin-btn.ghost'), add = document.querySelector('#finModal .fin-btn.fin-add');
            const vis = b => { const c = b.cloneNode(true); c.querySelectorAll('[aria-hidden="true"]:not(.fin-ico)').forEach(x => x.replaceWith(' ' + x.textContent + ' ')); c.querySelectorAll('.fin-ico').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
            const chips = [...document.querySelectorAll('#finModal .fin-cats-ico .fin-cat')].map(c => { const i = c.querySelector('.fin-ico').getBoundingClientRect(), n = c.querySelector('.fin-cn'), q = n.getBoundingClientRect(), r = c.getBoundingClientRect(), cs = getComputedStyle(n); return { name: n.textContent, below: q.top >= i.bottom - 1, cut: n.scrollWidth > n.clientWidth + 0.5, font: cs.fontSize + ' ' + cs.fontWeight, w: r.width, h: r.height }; });
            const taps = [...row.querySelectorAll('.fin-btn'), add].map(b => b.getBoundingClientRect()).every(q => q.width >= 43.5 && q.height >= 43.5);
            const rows = [...document.querySelectorAll('#finModal .fin-due-row')].map(r => { const t = r.querySelector('.t').getBoundingClientRect(), bs = [...r.querySelectorAll('.fin-btn')].map(b => b.getBoundingClientRect()); return { h: Math.round(r.getBoundingClientRect().height), line: bs.every(b => b.top < t.bottom && b.bottom > t.top) }; });
            return { payVis: vis(pay), payLabel: pay.getAttribute('aria-label'), payTitle: pay.title, payIco: pay.querySelector('.fin-ico').dataset.k, skipVis: vis(skip), skipLabel: skip.getAttribute('aria-label'), skipIco: skip.querySelector('.fin-ico').dataset.k,
                addVis: vis(add), addLabel: add.getAttribute('aria-label'), addIco: add.querySelector('.fin-ico').dataset.k, bg: getComputedStyle(pay.querySelector('.fin-ico')).backgroundImage, chips, taps, rows, editChips: document.querySelectorAll('#finModal .fin-bill-form .fin-cats-ico, #finModal .fin-item.editing .fin-cats-ico').length };
        });
        const A2 = await a2(page);
        ok(A2.payVis === '' && A2.payIco === 'paid' && /fin-icons\/paid\.webp/.test(A2.bg) && A2.payLabel === 'Paid · จ่ายแล้ว · 납부함' && A2.payTitle === A2.payLabel, 'R17 Paid ✓ is icon-only (fin-icons/paid.webp) with the screen-reader name "' + A2.payLabel + '" (+ title)');
        ok(A2.skipVis === 'Skip' && A2.skipIco === 'skip' && /^Not this month · /.test(A2.skipLabel), 'R17 Not this month = icon + the word "Skip"; its screen-reader name says what it does: "' + A2.skipLabel + '"');
        ok(A2.addVis === '' && A2.addIco === 'add' && A2.addLabel === 'Add · เพิ่ม · 추가', 'R17 ＋ Add is icon-only with the screen-reader name "' + A2.addLabel + '"');
        ok(A2.chips.length === 10 && A2.chips.every(c => c.below && !c.cut && c.font === '11px 700') && A2.chips.map(c => c.name).join(',') === 'Food,Drink,Coffee,Travel,Groceries,Subs,Fun,Health,Study,Other', 'R17 each add-card category chip = icon with its name under it, 11 px bold, nothing cut at 390');
        ok(A2.taps && A2.chips.every(c => c.w >= 43.5 && c.h >= 43.5), 'R17 Paid, Skip, Add and every chip stay ≥ 44 × 44 px');
        ok(A2.rows.every(r => r.line), 'R17 Paid and Skip sit on the bill\'s own line at 390 (' + A2.rows.map(r => r.h).join(', ') + ' px)');
        // R18 (owner round 2, 2026-12-23: "แก้ 2 จุดก่อน แล้วขอดูอีกรอบ") — the header and the Plan grid at phone widths.
        // The pill is forced to its widest everyday label ("⚠ not synced") so the overlap check is the worst case.
        const r18 = pg => pg.evaluate(() => {
            finSetSync('offline'); finState.month = '2026-12';
            const R = e => e.getBoundingClientRect(), vis = e => !!e && e.getClientRects().length > 0;
            const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
            const out = {};
            for (const t of ['month', 'plan']) {
                finTab(t);
                const pill = document.getElementById('fin-sync'), x = document.querySelector('#finModal .fin-x'), mc = document.querySelector('#finModal .modal-content'), g = document.querySelector('#finModal .fin-grid');
                const arrows = [...document.querySelectorAll('#finModal .fin-nav-arrow')].filter(vis), btns = [x, ...arrows];
                out[t] = { pill: pill.textContent, arrows: arrows.length,
                    overlap: btns.filter(b => hit(R(pill), R(b))).length + arrows.filter(a => hit(R(a), R(x))).length + (hit(R(arrows[0]), R(arrows[1])) ? 1 : 0),
                    small: btns.filter(b => R(b).width < 43.5 || R(b).height < 43.5).map(b => Math.round(R(b).width) + 'x' + Math.round(R(b).height)),
                    side: document.documentElement.scrollWidth > innerWidth + 1 || mc.scrollWidth > mc.clientWidth + 1,
                    grid: vis(g) ? g.scrollWidth + '/' + g.clientWidth : null, days: vis(g) ? g.querySelectorAll('.fin-day').length : 0,
                    cellsOk: vis(g) && [...g.querySelectorAll('.fin-day')].every((d, i) => { const p = R(d); return d.querySelector('b').textContent === String(i + 1) && [...d.children].every(c => { const q = R(c); return q.width > 0 && q.left >= p.left - 0.5 && q.right <= p.right + 0.5 && q.bottom <= p.bottom + 0.5 && parseFloat(getComputedStyle(c).fontSize) >= 8; }); }) };
            }
            finTab('today');
            const sub = document.getElementById('fin-head-sub'), fz = parseFloat(getComputedStyle(sub).fontSize);
            out.today = { date: sub.textContent, oneLine: R(sub).height < fz * 1.7, x: Math.round(R(document.querySelector('#finModal .fin-x')).width), pillHitsX: hit(R(document.getElementById('fin-sync')), R(document.querySelector('#finModal .fin-x'))), side: document.documentElement.scrollWidth > innerWidth + 1 };
            return out;
        });
        const r18ok = (H, w) => {
            ok(H.month.pill === '⚠ not synced' && H.month.arrows === 2 && H.month.overlap === 0, 'R18 ' + w + ' px Month: "⚠ not synced" touches neither month arrow nor the ✕ (overlaps ' + H.month.overlap + ')');
            ok(H.month.small.length === 0 && H.plan.small.length === 0 && H.today.x >= 43.5, 'R18 ' + w + ' px: ✕ and the ‹ › arrows answer a 44 × 44 tap on Month and Plan (smaller: ' + H.month.small.concat(H.plan.small).join(', ') + ')');
            ok(H.plan.overlap === 0 && !H.month.side && !H.plan.side, 'R18 ' + w + ' px: Plan\'s row has no overlap either, and neither Month nor Plan scrolls sideways');
            ok(H.plan.days === 31 && H.plan.grid && +H.plan.grid.split('/')[0] <= +H.plan.grid.split('/')[1] + 0.5 && H.plan.cellsOk, 'R18 ' + w + ' px Plan: the 31-day grid fits its card (' + H.plan.grid + ' px), every day number and budget is inside its own cell at ≥ 8 px');
            ok(H.today.oneLine && /^2026-12-23$/.test(H.today.date) && !H.today.pillHitsX && !H.today.side, 'R18 ' + w + ' px Today: the date "' + H.today.date + '" stays on one line and the pill clears the ✕');
        };
        r18ok(await r18(page), 390);
        // Schedule: agenda + dot
        const ag = await page.evaluate(() => { finBillDot(); const it = schAgendaItems().filter(x => x.icon === '💰'); const b = document.getElementById('sch-fin-btn'); return { it: it.map(x => x.title + '|' + (x.bucket || '') + '|' + (x.tag || '') + '|' + x.act), dot: b.classList.contains('has-due'), label: b.getAttribute('aria-label') }; });
        ok(JSON.stringify(ag.it) === JSON.stringify(['Internet <b> ฿ 599 due|today|3 days late|finOpen()', 'Room rent ฿ 4,500 due|||finOpen()']),
            'step 6 Schedule agenda: bills due in the next 7 days (late / today as a TODAY tile; Phone on the 31st is 8 days away, not yet), tap opens FIN: ' + JSON.stringify(ag.it));
        ok(ag.dot && /1 bill due/.test(ag.label), 'step 6 the 💰 button gets a red dot while a bill is due today or late: ' + ag.label);
        await page.evaluate(() => { window.finWkText = w => { const sp = w.querySelector('span'), em = sp.querySelector('em'); return [sp.firstChild.textContent, em && em.textContent, w.querySelector('b').textContent, w.querySelector('i').textContent].filter(Boolean).map(x => x.replace(/\s+/g, ' ').trim()).join(' '); }; });
        // R7 Month: bills in the total, the donut and the caps; not in the plan days
        await page.evaluate(() => finBillPay('bRent'));
        await page.evaluate(() => { const d = finLoad(); d.caps = { '📦 Other': 4000 }; d.capUpd = { '📦 Other': Date.now() }; finSave(d); finState.month = '2026-12'; finTab('month'); });
        const m = await page.evaluate(() => ({ sum: (document.querySelector('#finModal .fin-billsum') || {}).textContent, big: document.querySelector('#finModal .fin-big').textContent.replace(/\s+/g, ' ').trim(),
            other: [...document.querySelectorAll('#finModal .fin-crow')].filter(r => r.querySelector('span').textContent === '📦 Other').map(r => r.querySelector('b').textContent + ' ' + ((r.querySelector('em') || {}).textContent || ''))[0],
            weeks: [...document.querySelectorAll('#finModal .fin-wk')].map(w => finWkText(w) + '|' + w.className.replace('fin-wk', '').trim()) }));
        ok(m.sum && m.sum.trim() === '🔁 Bills ฿ 4,500 · month total ฿ 4,760', 'R7 Month shows the bills beside the daily plan and the month total: ' + m.sum);
        ok(/^฿ 260 of ฿ 9,300/.test(m.big), 'R7 the hero vs the daily plan leaves the bill out: ' + m.big);
        ok(m.other === '฿ 4,500 ฿ 500 over', 'R7 the paid bill counts in its category and its 🎯 cap: ' + m.other);
        ok(m.weeks.length === 5 && m.weeks[0].startsWith('30 Nov – 6 Dec') && m.weeks[3] === '21–27 Dec this week ฿ 260 of ฿ 2,100 ✓|ok cur',
            'R9 Weeks card: one row per Mon–Sun week touching December, this week marked, within = ✓: ' + JSON.stringify(m.weeks));
        await page.evaluate(() => { const d = finLoad(); d.expenses.push({ id: 'e9', date: '2026-12-15', amount: 2500, cat: '🎉 Fun', note: '', ts: Date.now(), upd: Date.now() }); finSave(d); finRender(); });
        ok(await page.evaluate(() => finWkText([...document.querySelectorAll('#finModal .fin-wk')][2])) === '14–20 Dec ฿ 2,500 of ฿ 2,100 over ฿ 400', 'R9 a week over its budget says by how much');
        // Plan: the 🔁 Bills card, R1 checks, edit, delete
        await page.evaluate(() => finTab('plan'));
        ok(await page.$eval('#finModal .fin-day:nth-child(23) small', s => s.textContent) === '60', 'R7 the Plan day grid leaves the bill out (23 Dec shows 60, not 4,560)');
        ok(await page.$$eval('#finModal .fin-bill', r => r.length) === 5 && await page.$eval('#finModal .fin-bill[data-bill="bRent"] small', s => s.textContent) === '฿ 4,500 · every month on the 25th', 'Plan lists the bills by due day: "every month on the 25th"');
        await page.click('#finModal .fin-bill-add');
        const save = () => page.$eval('#fin-bill-save', b => (b.disabled ? 'off:' : 'on:') + b.textContent);
        ok(await save() === 'off:Add a name', 'R1 empty form: Save is off and says "Add a name"');
        await page.fill('#fin-bill-name', '  Water  '); ok(await save() === 'off:Add the amount', 'R1 then "Add the amount"');
        await page.fill('#fin-bill-amt', '150.5'); await page.fill('#fin-bill-day', '40'); ok(await save() === 'off:Due day 1–31', 'R1 day 40 → "Due day 1–31"');
        await page.fill('#fin-bill-day', '31'); ok(await save() === 'on:Save bill', 'R1 all filled → Save bill');
        ok(await fits(page, '#finModal .fin-bills-card') && await page.$$eval('#finModal .fin-bill-form .fin-btn', b => b.every(x => x.getBoundingClientRect().height >= 43.5)), 'R15 the open form stays inside the modal at 390, buttons ≥ 44 px');
        await page.click('#finModal .fin-bill-form .fin-cat[data-cat="🛒 Groceries"]');
        await page.click('#fin-bill-save');
        const w = await page.evaluate(() => Object.values(finLoad().bills).find(b => b.name === 'Water'));
        ok(w && w.amount === 150.5 && w.day === 31 && w.cat === '🛒 Groceries' && w.from === '2026-12-23' && w.upd > 0, 'R1 the bill saves trimmed, 2 decimals, its category, from today: ' + JSON.stringify(w));
        const wid = await page.evaluate(() => Object.keys(finLoad().bills).find(k => finLoad().bills[k].name === 'Water'));
        await page.click(`#finModal .fin-bill[data-bill="${wid}"] .n`); await page.fill('#fin-bill-amt', '170'); await page.click('#fin-bill-save');
        ok(await page.evaluate(id => finLoad().bills[id].amount, wid) === 170, 'tap a bill to edit it');
        await page.click(`#finModal .fin-bill[data-bill="${wid}"] .del`);
        ok(await page.evaluate(id => !finLoad().bills[id] && finLoad().billTomb[id] > 0, wid), 'R11 ✕ deletes and leaves a tombstone');
        // R12 limit
        await page.evaluate(() => { const d = finLoad(); for (let i = 0; i < 30; i++) d.bills['bx' + i] = { name: 'B' + i, amount: 1, cat: '📦 Other', day: 1, from: '2026-12-01', paid: {}, skip: {}, upd: 1 }; finSave(d); finRender(); });
        ok(!(await page.$('#finModal .fin-bill-add')) && /Up to 30 bills/.test(await page.$eval('#finModal .fin-bills-card', c => c.textContent)), 'R12 at 30 bills the add button gives way to "Up to 30 bills"');
        ok(!/firestore\.rules/.test('') && /match \/fin\/\{finUserId\} \{\s*allow read, write: if isSignedIn\(\) && \(request\.auth\.uid == finUserId \|\| hasAuthLinkToUserId\(finUserId\)\);\s*\}/.test(fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8')), 'R12 / R13 fin/<userId> stays owner-only with no field list: no rules change');
        ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
        await ctx.close();
        // 320 px
        const s = await boot(browser, 320);
        ok((await dueRows(s.page)).length === 3 && !(await side(s.page)), 'R15 320 px: the strip fits, no side scroll');
        await s.page.waitForFunction(() => document.documentElement.classList.contains('fin-ico-ok'), null, { timeout: 5000 }).catch(() => {});
        const A2s = await a2(s.page);
        ok(A2s.rows.every(r => r.line && r.h <= 70) && A2s.taps, 'R17 320 px: Paid and Skip stay on the bill\'s line (rows ' + A2s.rows.map(r => r.h).join(', ') + ' px; the old layout put them on a line of their own), taps ≥ 44 px');
        ok(A2s.chips.every(c => c.below && !c.cut && c.w >= 43.5 && c.h >= 43.5), 'R17 320 px: no category name is cut (longest: Groceries), chips ≥ 44 px');
        r18ok(await r18(s.page), 320);
        await s.page.evaluate(() => { finTab('plan'); finBillOpen('new'); });
        ok(await fits(s.page, '#finModal .fin-bills-card'), 'R15 320 px: the bills card and its form stay inside the modal');
        await s.page.evaluate(() => { finState.month = '2026-12'; finTab('month'); });
        ok(!(await side(s.page)) && await fits(s.page, '#finModal .fin-weeks'), 'R15 320 px: the Weeks card fits, Month has no side scroll');
        ok(s.errors.length === 0, 'no page errors at 320: ' + s.errors.join(' | '));
        await s.ctx.close();
        console.log(`PASS: FIN bills — ${n} checks (R1–R12, R15–R18, Schedule agenda + 💰 dot; docs/features/fin-bills.md)`);
    } finally { await browser.close(); }
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
