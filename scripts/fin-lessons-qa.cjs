// V101.600 FIN C (docs/features/fin-lessons.md, owner 2026-12-23 via PO: E3 "A ครบ 5 เรื่อง", E4 "B ปิดไว้ก่อน"): ⏱ price in work hours on Today,
// ⭐ Worth it? for the last 7 days + the low-rated share on Month, 📘 5 short lessons with one question each and no Beri.
// The REAL index.html, clock pinned to Wed 23 Dec 2026 10:00 Bangkok, network blocked. FIN_SHOTS=<dir> also saves 320 / 390 screenshots.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = require('url').pathToFileURL(path.join(process.cwd(), 'public/index.html')).href;
const SRC = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');
const SHOTS = process.env.FIN_SHOTS || '';
const EDU_TH = 'ข้อมูลทั่วไปเพื่อการเรียนรู้ ไม่ใช่คำแนะนำทางการเงินเฉพาะบุคคล';

const T = Date.parse('2026-12-20T09:00:00+07:00');
const at = d => Date.parse(d + 'T12:00:00+07:00');
const ex = (id, date, amount, extra) => Object.assign({ id, date, amount, cat: '🍜 Food', note: '', ts: at(date), upd: T }, extra || {});
// income 15,000 / 100 h → ฿150 an hour, so ฿450 ≈ 3.0 hours (the draft's own example)
const SEED = {
    plans: { '2026-12': { daily: 300, days: {}, dayUpd: {}, dUpd: T, upd: T } },
    expenses: [ex('r1', '2026-12-10', 300, { rate: 1 }), ex('r2', '2026-12-11', 200, { rate: 5 }), ex('r3', '2026-12-21', 100, { rate: 4 }),
        ex('u1', '2026-12-22', 120, { note: 'Lunch <b>' }), ex('u2', '2026-12-20', 80, { cat: '☕ Coffee' }), ex('old', '2026-12-15', 50), ex('t1', '2026-12-23', 60),
        ex('b1', '2026-12-21', 4500, { bill: 'bR', cat: '📦 Other', note: 'Room rent' })],
    tomb: {}, caps: {}, capUpd: {}, bills: {}, billTomb: {},
    prof: { income: 15000, hours: 100, upd: T },
};

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
async function boot(browser, width, seed) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [], net = []; page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+07:00'));
    await page.addInitScript(seed => {
        localStorage.setItem('fin_v1_U1', JSON.stringify(seed));
        localStorage.setItem('xm_hint_on_seen', '1');   // the seasonal music hint would cover the screenshots
        const any = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : any, apply: () => any });
        const q = () => ({ where: q, orderBy: q, limit: q, get: async () => ({ docs: [], size: 0, empty: true, forEach() {} }), onSnapshot: () => () => {}, doc: () => ({ get: async () => ({ exists: false, data: () => null }), onSnapshot: () => () => {}, set: async () => {}, update: async () => {}, collection: q }) });
        const db = { collection: q, batch: () => ({ set() {}, update() {}, commit: async () => {} }), runTransaction: async () => {}, enablePersistence: async () => {}, settings() {} };
        window.firebase = new Proxy(function () {}, { get: (t, k) => { if (k === 'firestore') { const f = () => db; f.FieldValue = any; f.Timestamp = any; return f; } return k === 'then' ? undefined : any; }, apply: () => any });
    }, seed);
    await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:')) return r.continue(); net.push(u); return r.abort(); });
    await page.goto(INDEX, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.evaluate(() => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
        userId = 'U1'; window.__award = 0; const a = window.awardAct; window.awardAct = function () { window.__award++; return a ? a.apply(this, arguments) : Promise.resolve({}); };
        finOpen();
    });
    const n0 = net.length;
    return { ctx, page, errors, netSince: () => net.slice(n0) };
}
const fits = (page, sel) => page.evaluate(sel => { const m = document.querySelector('#finModal .modal-content'), r = m.getBoundingClientRect(); const els = [...document.querySelectorAll(sel + ', ' + sel + ' *')]; return els.length > 0 && els.every(e => { const q = e.getBoundingClientRect(); return !q.width || (q.left >= r.left - 0.5 && q.right <= r.right + 0.5); }); }, sel);
const checks = page => page.$$eval('#finModal .fin-chk', cs => cs.map(c => c.dataset.chk + ':' + c.className.replace('fin-chk', '').trim()));
const txt = (page, sel) => page.$eval(sel, e => e.textContent.replace(/\s+/g, ' ').trim());
async function shot(page, sel, name) {
    if (!SHOTS) return;
    await page.evaluate(sel => { const e = document.querySelector(sel); if (e) e.scrollIntoView({ block: 'start' }); }, sel);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOTS, name) });
}

(async () => {
    const browser = await chromium.launch();
    try {
        const { ctx, page, errors, netSince } = await boot(browser, 390, SEED);
        // C1 the price in work hours
        const hint = () => page.$eval('#fin-hours', e => e.style.display === 'none' ? '' : e.textContent);
        ok(await hint() === '', 'C1 the hint is hidden until an amount is typed');
        await page.fill('#fin-amt', '450');
        ok(await hint() === '≈ 3.0 hours of work · an estimate from the numbers you typed', 'C1 ฿450 ÷ (15,000 ÷ 100 h) ≈ 3.0 hours, labelled an estimate: ' + await hint());
        await page.fill('#fin-amt', '150'); ok(await hint() === '≈ 1.0 hour of work · an estimate from the numbers you typed', 'C1 one hour is singular');
        ok(await page.evaluate(() => { const d = finLoad(); delete d.prof.hours; return finWorkHours(d, 450) === null && finWorkHours(finLoad(), 0) === null; }), 'C1 no hours or no amount → no hint (nothing is guessed)');
        await page.fill('#fin-amt', '');
        // C2 Worth it?
        const rows = () => page.$$eval('#finModal .fin-rate-row', r => r.map(x => x.dataset.id));
        ok(JSON.stringify(await rows()) === JSON.stringify(['u1', 'u2']), 'C2 Worth it? lists the unrated items of the 7 days before today, newest first; not today, not a bill, not one older than 7 days, not one already rated: ' + JSON.stringify(await rows()));
        ok(await page.$eval('#finModal .fin-rate-row[data-id="u1"] .t', e => e.innerHTML.includes('Lunch &lt;b&gt;')), 'the note is escaped');
        ok(await page.$$eval('#finModal .fin-rate-row .stars button', b => b.length === 10 && b.every(x => x.getBoundingClientRect().height >= 43.5)), 'C2 5 stars per row, each ≥ 44 px');
        const st = await page.$$eval('#finModal .fin-rate-row .stars button', b => b.map(x => { const r = x.getBoundingClientRect(), c = getComputedStyle(x); return { w: Math.round(r.width), h: Math.round(r.height), bg: c.backgroundColor, bw: c.borderTopWidth }; }));
        ok(st.every(x => x.w >= 43.5 && x.w <= 46 && x.h >= 43.5 && x.bg === 'rgba(0, 0, 0, 0)' && x.bw === '0px'), 'C7 palette 1: light star buttons (no box, no fill), still 44 × 44 px to tap: ' + JSON.stringify(st[0]));
        await shot(page, '#finModal .fin-card', 'fin-c-today-390.png');
        await page.click('#finModal .fin-rate-row[data-id="u1"] .stars button:nth-child(2)');
        const u1 = await page.evaluate(() => finLoad().expenses.find(e => e.id === 'u1'));
        ok(u1.rate === 2 && u1.upd > T && JSON.stringify(await rows()) === JSON.stringify(['u2']), 'C2 a tap saves rate 1–5 on the expense (upd bumped, so it syncs) and the row leaves the card');
        const bad = await page.evaluate(() => { finRate('t1', 3); finRate('b1', 3); finRate('u2', 6); const d = finLoad(); return ['t1', 'b1', 'u2'].map(id => d.expenses.find(e => e.id === id).rate || 0); });
        ok(JSON.stringify(bad) === '[0,0,0]', 'C2 today\'s item, a bill and a 6 cannot be rated');
        // C2 Month line
        await page.evaluate(() => { finState.month = '2026-12'; finTab('month'); });
        const low = await page.$eval('#finModal .fin-lowrate', e => e.textContent.trim());
        ok(low === '⭐ Spending you rated low (1–2 ⭐) ฿ 420 · 46% of ฿ 910', 'C2 Month: ฿ on items rated 1–2 ⭐ (300 + 120) as a share of the month without bills (910): ' + low);
        await shot(page, '#finModal .fin-hero', 'fin-c-month-390.png');
        ok(await page.evaluate(() => finLowRated({ expenses: [{ date: '2026-12-01', amount: 5, cat: '🍜 Food' }] }, '2026-12')) === null, 'C2 no rated item → no line');
        // C3 lessons
        await page.evaluate(() => finTab('plan'));
        ok(/📘 Money basics · 0\/5 done/.test(await txt(page, '#finModal .fin-lessons-card .fin-lbl')) && await page.$$eval('#finModal .fin-lesson-chips button', b => b.length) === 5, 'C3 Plan shows 📘 Money basics with 5 lessons, 0/5 done (E3 all 5)');
        ok((await txt(page, '#finModal .fin-lessons-card')).includes(EDU_TH), 'C4 the closed lessons card carries the learning-only line');
        await page.click('#finModal .fin-lesson-chips button[data-lesson="L1"]');
        ok(await page.$$eval('#finModal .fin-lesson p', p => p.length) === 3 && await page.$$eval('#finModal .fin-lesson-opts button', b => b.length) === 2, 'C3 a lesson is one screen: its lines + one question with 2 answers');
        await page.click('#finModal .fin-lesson-opts button:nth-child(2)');
        let L1 = await page.evaluate(() => finLoad().learn.L1);
        ok(L1 && L1.ok === false && L1.pick === 1 && /^✗ Not quite\./.test(await txt(page, '#finModal .fin-lesson-a')), 'C3 a wrong answer says "✗ Not quite." and is saved as not right');
        await page.click('#finModal .fin-lesson-opts button:nth-child(1)');
        L1 = await page.evaluate(() => finLoad().learn.L1);
        ok(L1.ok === true && /^✓ Right\./.test(await txt(page, '#finModal .fin-lesson-a')) && /1\/5 done/.test(await txt(page, '#finModal .fin-lessons-card .fin-lbl')), 'C3 the right answer: "✓ Right.", 1/5 done (the last answer counts)');
        ok(await fits(page, '#finModal .fin-lessons-card') && await page.$$eval('#finModal .fin-lesson .fin-btn', b => b.every(x => x.getBoundingClientRect().height >= 43.5)), 'C6 the open lesson fits at 390, buttons ≥ 44 px');
        await shot(page, '#finModal .fin-lessons-card', 'fin-c-lesson-390.png');
        // every lesson: answer right through the UI, check its source + learning-only line
        const all = [];
        for (const id of ['L2', 'L3', 'L4', 'L5']) {
            await page.evaluate(id => { if (finState.lesson !== id) finLessonOpen(id); }, id);
            const right = await page.evaluate(id => FIN_LESSONS.find(L => L.id === id).right, id);
            await page.click(`#finModal .fin-lesson-opts button:nth-child(${right + 1})`);
            all.push(await page.evaluate(id => { const c = document.querySelector('#finModal .fin-lesson'); return { id, ok: finLoad().learn[id].ok, edu: c.querySelector('.fin-edu').textContent, hosts: [...c.querySelectorAll('.fin-src a')].map(a => a.hostname) }; }, id));
        }
        ok(all.every(x => x.ok), 'C3 each lesson saves a right answer');
        ok(all.every(x => x.edu.includes(EDU_TH) && /not personal financial advice/.test(x.edu) && /[가-힯]/.test(x.edu)), 'C4 every lesson card carries "' + EDU_TH + '" (EN · TH · KR)');
        ok(all.every(x => x.hosts.length && x.hosts.every(h => h === 'www.bot.or.th' || h === 'www.set.or.th')), 'C4 every lesson names its BOT / SET Happy Money source');
        ok(/5\/5 done/.test(await txt(page, '#finModal .fin-lessons-card .fin-lbl')), 'C3 5/5 done');
        ok(await page.evaluate(() => window.__award) === 0 && netSince().length === 0, 'C5 / E4 lessons, ratings and the hint give no Beri, call no award and send nothing: ' + netSince().join(' '));
        // C4 no numbers that are not in the draft / sources; no names
        const nums = await page.evaluate(() => [...new Set(JSON.stringify(FIN_LESSONS.map(L => [L.t, L.lines, L.q, L.opts, L.why])).match(/\d+(?:–\d+)?%?/g))].sort());
        ok(JSON.stringify(nums) === JSON.stringify(['1', '10%', '2021', '20–30%', '3%', '3–6', '4']), 'C4 the only numbers in the lessons are the draft\'s (10%, 20–30%, 1 in 4, 3–6, 1 April 2021, 3%): ' + nums.join(' '));
        const blk = SRC.slice(SRC.indexOf('// ===== V101.600 FIN C'), SRC.indexOf('function finLessonOpen('));
        ok(!/kbank|kasikorn|scb|krungthai|krungsri|bangkok bank|ttb|gsb|ออมสิน|promptpay|truemoney|line ?pay|shopee/i.test(blk) && !/\b(5|8)%/.test(blk), 'C4 no bank, fund, product or app name, and not the 5 % / 8 % minimum-payment figures (2022 / 2023 only)');
        // C1 hours in the money-check form
        await page.click('#finModal .fin-prof-chip');
        ok(await page.$eval('#fin-prof-hours', i => i.value) === '100', 'C1 the money-check form has Work hours / month');
        await page.fill('#fin-prof-hours', '800'); await page.click('#finModal .fin-prof-form .fin-btn:not(.ghost)');
        ok(await page.evaluate(() => finLoad().prof.hours) === 100, 'C1 more than 744 hours (31 × 24) is refused');
        await page.fill('#fin-prof-hours', '160'); await page.click('#finModal .fin-prof-form .fin-btn:not(.ghost)');
        ok(await page.evaluate(() => finLoad().prof.hours) === 160, 'C1 hours save');
        ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
        await ctx.close();
        // 320 px
        const s = await boot(browser, 320, SEED);
        await s.page.fill('#fin-amt', '450');
        ok(await fits(s.page, '#finModal .fin-rate-card') && await fits(s.page, '#fin-hours'), 'C6 320 px: the hint and the Worth it? card stay inside the modal');
        await shot(s.page, '#finModal .fin-card', 'fin-c-today-320.png');
        await s.page.evaluate(() => { finState.month = '2026-12'; finTab('month'); });
        ok(await fits(s.page, '#finModal .fin-lowrate'), 'C6 320 px: the Month line fits');
        await shot(s.page, '#finModal .fin-hero', 'fin-c-month-320.png');
        await s.page.evaluate(() => { finTab('plan'); finLessonOpen('L3'); });
        ok(await fits(s.page, '#finModal .fin-lessons-card'), 'C6 320 px: an open lesson fits');
        await shot(s.page, '#finModal .fin-lessons-card', 'fin-c-lesson-320.png');
        ok(s.errors.length === 0, 'no page errors at 320: ' + s.errors.join(' | '));
        await s.ctx.close();
        console.log(`PASS: FIN lessons — ${n} checks (C1–C6; docs/features/fin-lessons.md)`);
    } finally { await browser.close(); }
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
