// V101.609 FIN B (docs/features/fin-checkup.md, owner 2026-12-23 via PO: E1 "A ถาม แบบไม่บังคับ", E2 "A ถูก/ผิด 4 ข้อ"): 🩺 Money check on Plan —
// optional income + emergency fund, the fund in months, 4 ✓ / ✗ checks with no overall score, at most 2 next steps, the learning-only line.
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
const ex = (id, date, amount, extra) => Object.assign({ id, date, amount, cat: '🍜 Food', note: '', ts: T, upd: T }, extra || {});
// Sep 6,000 · Oct 4,000 · Nov 5,000 → average 5,000; fund 12,000 → 2.4 months (the draft's own example); income 8,000 → Nov kept 37.5 %
const SEED = {
    plans: { '2026-12': { daily: 300, days: {}, dayUpd: {}, dUpd: T, upd: T } },
    expenses: [ex('s1', '2026-09-10', 6000), ex('o1', '2026-10-10', 4000), ex('n1', '2026-11-10', 3000), ex('n2', '2026-11-25', 2000, { bill: 'bRent' }),
        ex('d1', '2026-12-05', 7000), ex('d2', '2026-12-23', 60)],
    tomb: {}, caps: {}, capUpd: {},
    bills: { bNet: { name: 'Internet', amount: 599, cat: '📱 Subs', day: 20, from: '2026-12-01', paid: {}, skip: {}, upd: T } },
    billTomb: {},
    prof: { income: 8000, fund: 12000, upd: T },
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
        finOpen(); finTab('plan');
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
        ok(await page.$('#finModal .fin-check-card'), 'K0 Plan shows the 🩺 Money check card');
        // K2 the fund in months
        const fund = await txt(page, '#finModal .fin-fund');
        ok(/^🛟 Emergency fund ฿ 12,000 = 2\.4 months target 3–6 · below the band$/.test(fund), 'K2 fund ÷ the average of the 3 full months before this one (Sep 6,000 · Oct 4,000 · Nov 5,000 incl. a bill) = 2.4 months, band 3–6: ' + fund);
        // K3 the 4 checks
        ok(JSON.stringify(await checks(page)) === JSON.stringify(['budget:bad', 'fund:bad', 'bills:bad', 'save:ok']), 'K3 4 checks in order: budget ✗ (7,060 of 6,900), fund ✗ (< 3), bills ✗ (Internet late), saving ✓: ' + JSON.stringify(await checks(page)));
        const det = await page.$$eval('#finModal .fin-chk small', s => s.map(x => x.textContent));
        ok(det[0] === '฿ 7,060 of ฿ 6,900 so far · bills not counted', 'K3.1 budget = the daily budgets of 1–23 Dec vs spending without bills: ' + det[0]);
        ok(det[2] === '1 late: Internet', 'K3.3 a bill past its due day, not paid or skipped = late: ' + det[2]);
        ok(det[3] === 'Last month you kept 38% (income − spending in FIN) · start 10%, BOT about 25%', 'K3.4 saving = (income − last month\'s spending) ÷ income, ≥ 10 % passes, shows 10 % and 25 %: ' + det[3]);
        ok(await page.$$eval('#finModal .fin-chk i', is => is.map(i => i.textContent).join('')) === '✗✗✗✓', 'K3 each check is ✓ or ✗');
        // K4 no overall score
        const card = await txt(page, '#finModal .fin-check-card');
        ok(!/\b\d{1,3}\s*\/\s*(4|100)\b|score|grade/i.test(card.replace('no overall score', '')), 'K4 no overall score or grade on the card');
        // K5 next steps
        const next = await page.$$eval('#finModal .fin-next', cs => cs.map(c => c.dataset.next + '|' + c.querySelector('.fin-next-t').textContent));
        ok(next.length === 2 && next[0] === 'budget|Set a daily budget you can keep, and save first, then spend.' && next[1].startsWith('fund|Put a little aside each month in a separate savings account'),
            'K5 one next step per ✗ in check order, at most 2 (3 ✗ → budget + fund): ' + JSON.stringify(next));
        // K6 the learning-only line + sources, no names
        const edu = await page.$$eval('#finModal .fin-check-card .fin-edu, #finModal .fin-next .fin-edu', e => e.map(x => x.textContent));
        ok(edu.length === 3 && edu.every(t => t.includes(EDU_TH) && t.includes('not personal financial advice') && /[가-힯]/.test(t)), 'K6 the check card and every next-step card carry "' + EDU_TH + '" (EN · TH · KR)');
        const links = await page.$$eval('#finModal .fin-check-card a, #finModal .fin-next a', a => a.map(x => x.hostname));
        ok(links.length >= 5 && links.every(h => h === 'www.bot.or.th' || h === 'www.set.or.th'), 'K6 sources are the BOT and SET Happy Money pages only: ' + [...new Set(links)].join(','));
        // K1 edit the numbers; optional; empty clears
        await page.click('#finModal .fin-prof-chip');
        ok(await page.$eval('#fin-prof-income', i => i.value) === '8000' && /optional/.test(await txt(page, '#finModal .fin-prof-form')), 'K1 the form shows the saved income and says optional');
        ok(await fits(page, '#finModal .fin-check-card') && await page.$$eval('#finModal .fin-prof-form .fin-btn', b => b.every(x => x.getBoundingClientRect().height >= 43.5)), 'K9 the open form fits at 390, buttons ≥ 44 px');
        await shot(page, '#finModal .fin-check-card', 'fin-b-form-390.png');
        await page.fill('#fin-prof-fund', '-5'); await page.click('#finModal .fin-prof-form .fin-btn:not(.ghost)');
        ok(await page.evaluate(() => finLoad().prof.fund) === 12000 && await page.$('#finModal .fin-prof-form'), 'K1 a negative number is refused, nothing saved');
        await page.fill('#fin-prof-fund', '16000'); await page.fill('#fin-prof-income', ''); await page.click('#finModal .fin-prof-form .fin-btn:not(.ghost)');
        const p1 = await page.evaluate(() => finLoad().prof);
        ok(p1.fund === 16000 && !('income' in p1) && p1.upd > T, 'K1 an empty box clears it (income gone), the fund saves, upd stamped: ' + JSON.stringify(p1));
        ok(JSON.stringify(await checks(page)) === JSON.stringify(['budget:bad', 'fund:ok', 'bills:bad', 'save:na']), 'K3 16,000 ÷ 5,000 = 3.2 months → ✓; no income → saving shows – (not yet)');
        ok((await page.$$eval('#finModal .fin-chk small', s => s.map(x => x.textContent)))[3] === 'Add your monthly income to see this', 'K3.4 without income: "Add your monthly income to see this"');
        ok(/3\.2 months target 3–6 · in the band/.test(await txt(page, '#finModal .fin-fund')), 'K2 3.2 is in the 3–6 band');
        const next2 = await page.$$eval('#finModal .fin-next', cs => cs.map(c => c.dataset.next));
        ok(JSON.stringify(next2) === JSON.stringify(['budget', 'bills']), 'K5 only ✗ checks get a next step (– does not): ' + next2);
        ok(netSince().length === 0, 'K7 saving the numbers sends nothing anywhere but FIN\'s own sync: ' + netSince().join(' '));
        ok(await page.evaluate(() => window.__award) === 0, 'K8 the check never calls the Beri award');
        await shot(page, '#finModal .fin-check-card', 'fin-b-check-390.png');
        // K2 fewer than 3 logged months; K3.1 no budget
        await page.evaluate(() => { const d = finLoad(); d.expenses = d.expenses.filter(e => e.id !== 's1'); d.plans = {}; finSave(d); finRender(); });
        ok(/keep logging for 1 more month to see this/.test(await txt(page, '#finModal .fin-fund')) && (await checks(page))[1] === 'fund:na', 'K2 September empty → "keep logging for 1 more month", the fund check waits (–)');
        ok((await checks(page))[0] === 'budget:na' && (await page.$$eval('#finModal .fin-chk small', s => s[0].textContent)) === 'Set a daily budget to see this', 'K3.1 no daily budget → –, "Set a daily budget to see this"');
        await page.evaluate(() => { const d = finLoad(); d.bills.bNet.skip = { '2026-12': true }; d.bills.bNet.upd = Date.now(); finSave(d); finRender(); });
        ok((await checks(page))[2] === 'bills:ok' && !(await page.$('#finModal .fin-next')), 'K3.3 a skipped bill is not late; no ✗ → no next-step card');
        // source text: nothing named but the sources
        const blk = SRC.slice(SRC.indexOf('// ===== V101.609 FIN B'), SRC.indexOf('function finCheckHtml('));
        ok(!/kbank|kasikorn|scb|krungthai|krungsri|bangkok bank|ttb|gsb|ออมสิน|promptpay|truemoney|line ?pay|shopee|fund name/i.test(blk), 'K6 no bank, fund, product or app name in the FIN B text');
        ok(/match \/fin\/\{finUserId\} \{\s*allow read, write: if isSignedIn\(\) && \(request\.auth\.uid == finUserId \|\| hasAuthLinkToUserId\(finUserId\)\);\s*\}/.test(fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8')), 'K7 fin/<userId> stays owner-only with no field list: no rules change');
        ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
        await ctx.close();
        // 320 px
        const s = await boot(browser, 320, SEED);
        ok(await fits(s.page, '#finModal .fin-check-card') && await fits(s.page, '#finModal .fin-next'), 'K9 320 px: the check card and the next-step cards stay inside the modal');
        await shot(s.page, '#finModal .fin-check-card', 'fin-b-check-320.png');
        await s.page.click('#finModal .fin-prof-chip');
        ok(await fits(s.page, '#finModal .fin-check-card'), 'K9 320 px: the open form fits');
        await shot(s.page, '#finModal .fin-check-card', 'fin-b-form-320.png');
        ok(s.errors.length === 0, 'no page errors at 320: ' + s.errors.join(' | '));
        await s.ctx.close();
        console.log(`PASS: FIN money check — ${n} checks (K0–K9; docs/features/fin-checkup.md)`);
    } finally { await browser.close(); }
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
