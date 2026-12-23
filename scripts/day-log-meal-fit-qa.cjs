// V101.616 📒 Day log: the meal button ("🍚 Lunch มื้อกลางวัน ▾", docs/features/day-log.md R13) keeps its text INSIDE the button when Kanit does not load.
// Owner via PO 2026-12-23: "แก้ เป็นฉบับร่างให้ดูก่อน (Recommended)". Finding: at 320 px with the fallback font the Thai label spilled past the button edge.
// The REAL public/index.html (file://, network blocked so Kanit never loads, Firebase stubbed, clock pinned). Every meal × EN/TH/KR × 320/390 px,
// with the fallback font FORCED to 5 families (sans-serif, serif, monospace, Arial, Tahoma) Then the OLD day-log.css (the V101.616 rule taken out) is widened step by step
// (letter-spacing stands in for a wider fallback font) until its text spills; the NEW css must fit at that same width — proof that this test catches the bug on any machine. Then the same check on the OLD day-log.css (the V101.616 rule taken out)
// must find a spill — proof that this test catches the bug. SHOT=<dir> writes before/after PNGs.
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;
const SHOT = process.env.SHOT || '';
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const T0 = new Date('2026-12-23T12:30:00+07:00').getTime();
const css = fs.readFileSync('public/day-log.css', 'utf8');
const FIX = /\/\* V101\.616[^\n]*\*\/\r?\n#sch-agenda \.dl-mealbtn \{[^}]*\}\r?\n/;
ok(FIX.test(css), 'day-log.css has the V101.616 meal-button wrap rule');
const OLD = css.replace(FIX, '');
ok(OLD !== css && !/V101\.616/.test(OLD), 'the OLD css (rule removed) is built for the proof run');
ok(/day-log\.css\?v=V101\.616/.test(fs.readFileSync('public/index.html', 'utf8')), 'the page asks for day-log.css?v=V101.616 (new cache key)');
// V101.617 (Schedule B2): the panel is full width at <= 360 px, so the old button has more room — the steps go up to 0.3em to still find the spill on narrow CI fonts
// 'family+N' adds N em of letter-spacing to stand in for a WIDER fallback font, so the proof does not hang on which fonts the machine has (CI Linux fonts are narrower than Windows ones)
const FONTS = ['sans-serif', 'serif', 'monospace', 'Arial', 'Tahoma'], SPACING = [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.16, 0.2, 0.25, 0.3], MEALS = ['b', 'l', 'd', 's'], LANGS = ['en', 'th', 'kr'];

async function open(browser, w, cssOverride) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Bangkok' });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(T0);
    const errors = [], net = []; page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (!r.url().startsWith('file:')) net.push(r.url()); });
    await page.addInitScript(() => {
        window.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({ collection: () => ({ doc: () => ({ get: () => Promise.resolve({ exists: false, data: () => ({}) }), onSnapshot: () => () => {} }), where: () => ({ get: () => Promise.resolve({ docs: [] }), onSnapshot: () => () => {} }), get: () => Promise.resolve({ docs: [] }), orderBy: () => ({ get: () => Promise.resolve({ docs: [] }) }) }) }), { FieldValue: { serverTimestamp: () => 0, delete: () => 0 } }) };
    });
    await page.route('**/*', r => {
        const u = r.request().url();
        if (cssOverride && u.startsWith('file:') && /day-log\.css/.test(u)) return r.fulfill({ status: 200, contentType: 'text/css', body: cssOverride });
        return u.startsWith('file:') ? r.continue() : r.abort();   // Google Fonts (Kanit) is blocked → the fallback font is what we test
    });
    await page.goto(INDEX, { waitUntil: 'load' });
    await page.evaluate(() => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
        const D = k => new Date(k + 'T09:00:00+07:00');
        window.myCheckin = { lastDate: '2026-12-22' }; window.myCasesCache = []; window.myReflectiveLogsCache = [];
        questsCache = []; quizzesCache = []; quizAttemptsCache = {}; mySubmissionsCache = {};
        schEventsCache = []; schMyEventInterests = {}; schLoadEvents = () => {};
        getUnifiedAllItems = () => []; schCheckinDays = new Set();
        if (window.assignedGoals) assignedGoals.userOpen = () => {};
        window.__award = 0; const aw = window.awardAct; window.awardAct = function () { window.__award++; return aw ? aw.apply(this, arguments) : Promise.resolve({}); };
        // seed: Mon 21 Dec (this week) one named walk, Wed 16 Dec (last week) water, Tue 22 Dec (yesterday) two waters + a named lunch
        const e = [
            { id: 'p1', d: '2026-12-22', k: 'water', ts: +D('2026-12-22'), upd: +D('2026-12-22') },
            { id: 'p2', d: '2026-12-22', k: 'water', ts: +D('2026-12-22') + 1, upd: +D('2026-12-22') + 1 },
            { id: 'p3', d: '2026-12-22', k: 'ate', m: 'l', t: 'Khao man gai', ts: +D('2026-12-22') + 2, upd: +D('2026-12-22') + 2 },
            { id: 'p4', d: '2026-12-21', k: 'move', t: 'walk', ts: +D('2026-12-21'), upd: +D('2026-12-21') },
            { id: 'p5', d: '2026-12-21', k: 'ate', t: 'khao MAN gai', ts: +D('2026-12-21') - 5, upd: +D('2026-12-21') - 5 },
            { id: 'p6', d: '2026-12-16', k: 'water', ts: +D('2026-12-16'), upd: +D('2026-12-16') },
        ];
        localStorage.setItem(dlKey(), JSON.stringify({ e: e.sort((a, b) => b.ts - a.ts), tomb: {} }));
        openScheduleModal();
    });
    await page.waitForTimeout(400);
    return { page, errors, net, ctx };
}

async function setCase(page, font, m, lang) {
    await page.evaluate(([font, m, lang]) => {
        let st = document.getElementById('qa-ff'); if (!st) { st = document.createElement('style'); st.id = 'qa-ff'; document.head.appendChild(st); }
        st.textContent = !font ? '' : 'body, #sch-agenda, #sch-agenda * { font-family: ' + font.split('+')[0] + ' !important;' + (font.includes('+') ? ' letter-spacing: ' + font.split('+')[1] + 'em !important;' : '') + ' }';
        const d = JSON.parse(localStorage.getItem(dlKey())); d.e.find(x => x.d === '2026-12-23' && x.k === 'ate').m = m; localStorage.setItem(dlKey(), JSON.stringify(d));
        document.body.classList.remove('lang-th-on', 'lang-kr-on');
        if (lang === 'th') document.body.classList.add('lang-th-on'); if (lang === 'kr') document.body.classList.add('lang-kr-on');
        schRenderAgenda();
    }, [font, m, lang]);
    await page.waitForTimeout(120);   // the language filter runs after the render
}
const measure = page => page.evaluate(() => {
    const b = document.getElementById('dl-meal'); if (!b) return null;
    const br = b.getBoundingClientRect(), card = document.getElementById('dl-card').getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(b);
    const rects = [...rg.getClientRects()].filter(x => x.width > 0), inside = rects.every(x => x.left >= br.left - 0.5 && x.right <= br.right + 0.5 && x.top >= br.top - 0.5 && x.bottom <= br.bottom + 0.5);
    const textW = Math.round(Math.max(...rects.map(x => x.right)) - Math.min(...rects.map(x => x.left)));
    const words = [...b.childNodes].map(x => x.nodeType === 3 ? x.textContent : (getComputedStyle(x).display === 'none' ? '' : x.textContent)).join('');
    return { text: b.innerText.replace(/\s+/g, ' ').trim(), words: words.replace(/\s+/g, ' ').trim(), w: Math.round(br.width), h: Math.round(br.height), textW, sw: b.scrollWidth, cw: b.clientWidth, inside, inCard: br.left >= card.left - 0.5 && br.right <= card.right + 0.5, page: document.documentElement.scrollWidth };
});
const fits = (r, w) => !!r && r.inside && r.sw <= r.cw + 1 && r.h >= 44 && r.inCard && r.page <= w;

(async () => {
    const browser = await chromium.launch();
    try {
        if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
        for (const w of [320, 390]) {
            const { page, errors, ctx } = await open(browser, w);
            await page.evaluate(() => dlTap('ate'));
            await page.waitForTimeout(200);
            ok(!!(await page.$('#dl-card #dl-meal')), `${w}: today's 🍚 entry shows the meal button`);
            const kanit = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'), W = f => { c.font = '20px ' + f; return c.measureText('Lunch มื้อกลางวัน 점심').width; }; return W('Kanit, monospace') !== W('monospace'); });
            ok(!kanit, `${w}: Kanit is NOT loaded (network blocked) — the fallback font is in use`);
            let count = 0, maxH = 0; const bad = [];
            for (const font of [''].concat(FONTS)) for (const m of MEALS) for (const lang of LANGS) {
                await setCase(page, font, m, lang); const r = await measure(page); count++;
                if (!fits(r, w)) bad.push(`${font || 'default'} ${m} ${lang} ${JSON.stringify(r)}`); else maxH = Math.max(maxH, r.h);
            }
            ok(!bad.length, `${w}: the meal text stays inside the button for every meal × EN/TH/KR × 6 fonts (${count} cases), ≥ 44 px tall, no side scroll${bad.length ? ' — BAD: ' + bad.slice(0, 3).join(' | ') : ''}`);
            ok(maxH <= 60, `${w}: the button grows at most to 2 short lines (tallest ${maxH} px)`);
            // words are never cut inside: each word group is one flex item that does not break
            await setCase(page, 'sans-serif', 'l', 'th'); let r = await measure(page);
            ok(r.words === '🍚 Lunch มื้อกลางวัน ▾' && fits(r, w), `${w}: TH "🍚 Lunch มื้อกลางวัน ▾" fits whole (${r.w}×${r.h} px, text ${r.textW} px)`);
            const lines = await page.evaluate(() => { const b = document.getElementById('dl-meal'), out = []; b.childNodes.forEach(x => { if (x.nodeType === 1 && getComputedStyle(x).display === 'none') return; const rg = document.createRange(); rg.selectNodeContents(x); const rs = [...rg.getClientRects()].filter(q => q.width > 0); if (rs.length) out.push(new Set(rs.map(q => Math.round(q.top))).size); }); return out; });
            ok(lines.every(k => k === 1), `${w}: no word group is split across lines (lines per group ${JSON.stringify(lines)})`);
            await setCase(page, 'sans-serif', 'l', 'en'); r = await measure(page);
            ok(r.words === '🍚 Lunch ▾' && r.h === 44 && fits(r, w), `${w}: EN "🍚 Lunch ▾" stays on one line, 44 px (${r.w}×${r.h})`);
            // the tap still opens the 4 choices
            await setCase(page, 'sans-serif', 'l', 'th'); await page.click('#dl-meal');
            ok((await page.$$eval('#dl-meals .dl-mealpick', x => x.length)) === 4, `${w}: a tap on the wrapped button still opens the 4 meals`);
            if (SHOT) {
                await page.click('#dl-meal');
                for (const lang of LANGS) { await setCase(page, 'sans-serif', 'l', lang); await page.locator('#dl-card').screenshot({ path: path.join(SHOT, `mealfit-after-${lang}-${w}.png`) }); }
            }
            ok(!errors.length, `${w}: no page errors (${errors.join(' | ')})`);
            await ctx.close();
        }
        // PROOF: widen the text on the OLD css until it spills at 320 px (TH), then the NEW css must keep the same text inside the button
        let LS = null, oldHit = null;
        {
            const { page, ctx } = await open(browser, 320, OLD);
            await page.evaluate(() => dlTap('ate')); await page.waitForTimeout(200);
            for (const ls of SPACING) {
                for (const fam of ['sans-serif', 'serif']) for (const m of MEALS) {
                    await setCase(page, fam + '+' + ls, m, 'th'); const r = await measure(page);
                    if (!fits(r, 320)) { oldHit = { font: fam, letterSpacing: ls + 'em', m, w: r.w, cw: r.cw, sw: r.sw, textW: r.textW }; break; }
                }
                if (oldHit) { LS = ls; break; }
            }
            ok(LS !== null, `PROOF 320: on the OLD css the TH meal text spills out of the button (${JSON.stringify(oldHit)})`);
            if (SHOT) for (const lang of LANGS) { await setCase(page, 'sans-serif', 'l', lang); await page.locator('#dl-card').screenshot({ path: path.join(SHOT, `mealfit-before-${lang}-320.png`) }); }
            await ctx.close();
        }
        for (const w of [320, 390]) {
            const { page, ctx } = await open(browser, w);
            await page.evaluate(() => dlTap('ate')); await page.waitForTimeout(200);
            const bad = [];
            for (const fam of ['sans-serif', 'serif']) for (const m of MEALS) for (const lang of LANGS) {
                await setCase(page, fam + '+' + LS, m, lang); const r = await measure(page);
                if (!fits(r, w)) bad.push(`${fam} ${m} ${lang} ${JSON.stringify(r)}`);
            }
            ok(!bad.length, `PROOF ${w}: at the same width that broke the OLD css (letter-spacing ${LS}em) the NEW css keeps every meal × EN/TH/KR inside the button${bad.length ? ' — BAD: ' + bad.slice(0, 3).join(' | ') : ''}`);
            await ctx.close();
        }
        console.log(`day-log-meal-fit-qa: all ${n} checks passed`);
    } finally { await browser.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
