// V101.619 🗓 Schedule B2 (docs/features/schedule.md § B2 layout). Owner 2026-12-23 via PO: "B / ปรับให้สวยงาม ลดข้อความซ้ำซ้อน / AI icon ลดการใช้ text"
// → "ใช้ B2 ส่งทีมทำฉบับร่าง"; labels "อังกฤษ + ภาษารอง (Recommended)". The REAL public/index.html (file://, network blocked, Firebase stubbed,
// clock pinned to Wed 23 Dec 2026 12:30 Bangkok). Look and placement only: every old button keeps its id and handler.
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;
const T0 = new Date('2026-12-23T12:30:00+07:00').getTime();
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

const html = fs.readFileSync('public/index.html', 'utf8');
ok(+((html.slice(0, 600).match(/<title>[^<]*V101\.(\d+)[^<]*<\/title>/) || [])[1] || 0) >= 619, 'title carries V101.619 or a later release (B2 shipped in V101.619)');
ok(/schedule-b2\.css\?v=V101\.619/.test(html) && fs.existsSync('public/schedule-b2.css'), 'the page loads schedule-b2.css?v=V101.619');

async function open(browser, w, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, timezoneId: 'Asia/Bangkok', colorScheme: opts.dark ? 'dark' : 'light' });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(T0);
    const errors = [], net = []; page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) net.push(r.url()); });
    await page.addInitScript(() => {
        window.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({ collection: () => ({ doc: () => ({ get: () => Promise.resolve({ exists: false, data: () => ({}) }), onSnapshot: () => () => {} }), where: () => ({ get: () => Promise.resolve({ docs: [] }), onSnapshot: () => () => {} }), get: () => Promise.resolve({ docs: [] }), orderBy: () => ({ get: () => Promise.resolve({ docs: [] }) }) }) }), { FieldValue: { serverTimestamp: () => 0, delete: () => 0 } }) };
    });
    await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
    await page.goto(INDEX, { waitUntil: 'load' });
    await page.evaluate(() => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
        document.querySelectorAll('.snowflake, #snow, .xmas-snow, canvas').forEach(x => x.remove());
    });
    await page.waitForTimeout(400);
    await page.evaluate(([caseDone, noCk]) => {
        const D = k => new Date(k + 'T09:00:00+07:00');
        if (noCk) myCheckin = { lastDate: '2026-12-23' }; else myCheckin = { lastDate: '2026-12-22' };   // checked in today → no Check-in tile (2 tiles); else 3 tiles
        window.myReflectiveLogsCache = [];
        window.myCasesCache = caseDone ? [{ id: 'c1', timestamp: { toDate: () => new Date() } }] : [];
        questsCache = []; for (let i = 1; i <= 10; i++) questsCache.push({ id: 'm' + i, title: 'Missed task ' + i, deadline: new Date(Date.now() - i * 2 * 86400000) });
        questsCache.push({ id: 'w1', title: 'Week task', deadline: new Date(Date.now() + 2 * 86400000) });
        quizzesCache = []; quizAttemptsCache = {}; mySubmissionsCache = {};
        schEventsCache = []; schMyEventInterests = {}; schLoadEvents = () => {};
        getUnifiedAllItems = () => []; schCheckinDays = new Set(['2026-12-22']);
        if (window.assignedGoals) assignedGoals.userOpen = () => {};
        window.__calls = []; window.finOpen = () => window.__calls.push('finOpen');
        const e = [
            { id: 'p1', d: '2026-12-22', k: 'water', ts: +D('2026-12-22'), upd: +D('2026-12-22') },
            { id: 'p3', d: '2026-12-22', k: 'ate', m: 'l', t: 'Khao man gai', ts: +D('2026-12-22') + 2, upd: +D('2026-12-22') + 2 },
            { id: 'p4', d: '2026-12-21', k: 'move', t: 'walk', ts: +D('2026-12-21'), upd: +D('2026-12-21') },
        ];
        localStorage.setItem(dlKey(), JSON.stringify({ e: e.sort((a, b) => b.ts - a.ts), tomb: {} }));
        openScheduleModal();
    }, [!!opts.caseDone, !!opts.noCk]);
    await page.waitForTimeout(300);
    return { page, ctx, errors, net };
}
async function setLang(page, l) {
    await page.evaluate(l => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); if (l !== 'en') document.body.classList.add('lang-' + l + '-on'); schRenderAgenda(); }, l);
    await page.waitForTimeout(200);
}
// every visible button / role=button in the panel (not inside the Goals / Heatmap panes or the hidden new-event form): size, text inside, page width
const audit = (page, w) => page.evaluate(w => {
    const modal = document.querySelector('#scheduleModal .modal-content'), bad = [], small = [];
    const skip = el => el.closest('#sch-pane-goals, #sch-pane-activity, #sch-new-event');
    const els = [...modal.querySelectorAll('button, [role="button"], .sch-tile[role="link"]')].filter(el => !skip(el) && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    for (const el of els) {
        const r = el.getBoundingClientRect(); if (!r.width) continue;
        const name = (el.id || el.className || el.tagName) + ' "' + (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 24) + '"';
        const af = getComputedStyle(el, '::after'), hit = af.content !== 'none' && af.position === 'absolute' ? [parseFloat(af.width) || 0, parseFloat(af.height) || 0] : [0, 0];   // an invisible ::after tap area counts (the 🔥 check-in button, V101.184)
        if (Math.max(r.width, hit[0]) < 43.5 || Math.max(r.height, hit[1]) < 43.5) small.push(name + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
        // text only; badges that sit over a corner on purpose (×N, ⭐, count, overdue bar, Day log dot) are position:absolute and left out
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rects = [];
        for (let t = tw.nextNode(); t; t = tw.nextNode()) {
            let p = t.parentElement, abs = false;
            while (p && p !== el) { if (getComputedStyle(p).position === 'absolute') { abs = true; break; } p = p.parentElement; }
            if (abs || !t.textContent.trim()) continue;
            const rg = document.createRange(); rg.selectNodeContents(t); rects.push(...rg.getClientRects());
        }
        const out = rects.filter(q => q.width > 0.5 && q.height > 0.5).some(q => q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1);
        if (out) bad.push(name);
    }
    return { count: els.length, small, bad, page: document.documentElement.scrollWidth, modalSW: modal.scrollWidth, modalCW: modal.clientWidth, w };
}, w);

(async () => {
    const browser = await chromium.launch();
    try {
        // ---- the layout, order and handlers (390, EN) ----
        {
            const { page, ctx, errors, net } = await open(browser, 390);
            net.length = 0;   // the page's own font / CDN loads are not the panel's; count from here on
            const L = await page.evaluate(() => {
                const ag = document.getElementById('sch-agenda'), mb = document.getElementById('sch-goals-box'), card = document.getElementById('dl-card');
                const heads = [...ag.querySelectorAll('[role="button"][onclick*="schToggleMissed"]')];
                const pos = (a, b) => a && b ? !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) : false;
                const inv = document.getElementById('sch-invite-btn'), help = document.querySelector('#scheduleModal .ip-help-button'), close = document.querySelector('#scheduleModal [aria-label="Close Schedule"]');
                const tops = [inv, help, close].map(x => Math.round(x.getBoundingClientRect().top + x.getBoundingClientRect().height / 2));
                return {
                    title: document.querySelector('#scheduleModal .sch-title').textContent.trim(), titleSvg: !!document.querySelector('#scheduleModal .sch-title svg'),
                    invite: inv.innerText.replace(/\s+/g, ' ').trim(), inviteClick: inv.getAttribute('onclick'), headRow: Math.max(...tops) - Math.min(...tops),
                    strips: document.querySelectorAll('#scheduleModal .sch-wk-row').length, cardDots: !!card.querySelector('.dl-dots'),
                    dl22: !!document.querySelector('#sch-week [data-schday="2026-12-22"] .sch-dl'), dl21: !!document.querySelector('#sch-week [data-schday="2026-12-21"] .sch-dl'),
                    dl24: !!document.querySelector('#sch-week [data-schday="2026-12-24"] .sch-dl'), dl22label: document.querySelector('#sch-week [data-schday="2026-12-22"]').getAttribute('aria-label'),
                    today: /^Wed,? 23 Dec$/.test((ag.querySelector('.sch-today-date') || {}).textContent || ''), todayN: (ag.querySelector('.sch-today-n') || {}).textContent,
                    tiles: [...ag.querySelectorAll('.sch-tile')].map(t => ({ t: t.querySelector('.tt').textContent, st: t.querySelector('.tst') ? t.querySelector('.tst').getAttribute('aria-label') : null, svg: !!t.querySelector('.ti svg'), click: t.getAttribute('onclick') })),
                    chip: document.getElementById('dl-days').innerText.replace(/\s+/g, ' ').trim(), chipN: document.getElementById('dl-days').dataset.n, opt: (card.querySelector('.dl-opt') || {}).innerText,
                    logged: /Logged/.test(card.innerText), btnTops: ['dl-ate', 'dl-drink', 'dl-water', 'dl-move'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().top)),
                    btnSvg: ['dl-ate', 'dl-drink', 'dl-water', 'dl-move'].every(id => !!document.querySelector('#' + id + ' svg')), btnClick: ['dl-ate', 'dl-drink', 'dl-water', 'dl-move'].map(id => document.getElementById(id).getAttribute('onclick')),
                    mood: document.getElementById('dl-mood').innerText.replace(/\s+/g, ' ').trim(), own: card.querySelector('.dl-own').innerText.replace(/\s+/g, ' ').trim(), ownLock: !!card.querySelector('.dl-own svg'),
                    ownVis: card.querySelector('.dl-own').getBoundingClientRect().height > 0,
                    monthInAgenda: ag.contains(mb), monthAfterCard: pos(card, mb), monthBeforeMissed: pos(mb, heads[0]), mname: (document.getElementById('sch-gb-mname') || {}).textContent,
                    gb: ['sch-goals-btn', 'sch-heat-btn', 'sch-fin-btn', 'sch-play-btn'].map(id => { const b = document.getElementById(id); return { id, t: b.innerText.replace(/\s+/g, ' ').trim(), svg: !!b.querySelector('svg'), click: b.getAttribute('onclick'), top: Math.round(b.getBoundingClientRect().top) }; }),
                    bars: [...document.querySelectorAll('#sch-goalbars .sch-bar')].map(b => ({ k: b.className, role: b.getAttribute('role'), label: b.getAttribute('aria-label'), svg: !!b.querySelector('svg') })),
                };
            });
            ok(L.title === 'Schedule' && L.titleSvg, 'B1: header "Schedule" with a drawn calendar (no 📅 emoji)');
            ok(/^＋ Event$/.test(L.invite) && L.inviteClick === 'schToggleNewEvent(true)', `B1: "＋ Event" has a word and the same handler (${L.invite})`);
            ok(L.headRow <= 6, `B1: ⓘ, ＋ Event and × sit on one row (${L.headRow}px apart)`);
            ok(L.strips === 1 && !L.cardDots, 'B3: ONE day strip — the Day log card has no M–S row');
            ok(L.dl22 && L.dl21 && !L.dl24 && /Day log ✓/.test(L.dl22label), 'B3: green Day log dots on the days with an entry (21, 22), none on 24; the day button says "Day log ✓"');
            ok(L.today && L.todayN === '0 / 2', `B4: Today head shows the date and "0 / 2" (${L.todayN})`);
            const j = L.tiles.find(t => t.t === 'Journal'), c = L.tiles.find(t => t.t === 'Case');
            ok(j && c && j.st === 'Not done yet' && c.st === 'Not done yet' && j.svg && c.svg, 'B4: Journal and Case tiles = drawn icon + empty status circle "Not done yet"');
            ok(j.click === 'closeScheduleModal(); gotoLog()' && c.click === 'closeScheduleModal(); gotoCaseSubmit()', 'B4: Journal / Case tiles keep their handlers');
            ok(L.chip === '2 / 7 days' && L.chipN === '2' && L.opt === 'Optional' && !L.logged, `B5: chips "2 / 7 days" + "Optional" replace "Logged x of 7 days" (${L.chip})`);
            ok(new Set(L.btnTops).size === 1 && L.btnSvg, 'B5: the 4 Day log buttons sit in one row, each with a drawn icon');
            ok(L.btnClick.join() === "dlTap('ate'),dlTap('drink'),dlTap('water'),dlTap('move')", 'B5: the 4 buttons keep dlTap(ate / drink / water / move)');
            ok(/^Mood → Journal/.test(L.mood), `B5: the Mood → Journal row (${L.mood})`);
            ok(L.own === 'Only you see what you log · admin sees only the number of days' && L.ownLock && L.ownVis, `B5: the privacy line keeps its words, with a lock icon, always shown (${L.own})`);
            ok(L.monthInAgenda && L.monthAfterCard && L.monthBeforeMissed, 'B6: This month sits under the Day log card and above Missed');
            ok(L.mname === 'Dec 2026', `B6: the month name beside the header (${L.mname})`);
            ok(L.gb.map(g => g.t).join('|') === 'Goals|Heatmap|FIN|Listen' && L.gb.every(g => g.svg) && new Set(L.gb.map(g => g.top)).size === 1, `B6: 4 labelled icon buttons in one row (${L.gb.map(g => g.t).join('|')})`);
            ok(L.gb.map(g => g.click).join() === "schToggleSection('goals'),schToggleSection('heat'),finOpen(),schPlayMonth()", 'B6: the 4 buttons keep their handlers');
            ok(L.bars.length === 3 && L.bars.every(b => b.role === 'button' && b.svg && /submitted this month/.test(b.label)), 'B6: Quiz / Journal / Case = icon + number with an aria-label');
            // tap a count → its meaning on the line under the header; again → hidden
            await page.click('#sch-goalbars .sch-bar.q');
            let tip = await page.evaluate(() => { const t = document.getElementById('sch-gb-tip'); return { h: t.hidden, t: t.textContent }; });
            ok(!tip.h && /^Quiz · submitted this month/.test(tip.t), `B6: a tap on the Quiz count writes "${tip.t}"`);
            await page.click('#sch-goalbars .sch-bar.q');
            ok(await page.evaluate(() => document.getElementById('sch-gb-tip').hidden), 'B6: a 2nd tap hides it');
            // Goals / Heatmap open their panes; an open pane survives a re-render (the card is moved, not rebuilt)
            await page.click('#sch-goals-btn');
            let g = await page.evaluate(() => ({ open: document.getElementById('sch-pane-goals').style.display, exp: document.getElementById('sch-goals-btn').getAttribute('aria-expanded'), t: document.getElementById('sch-goals-btn').innerText.replace(/\s+/g, ' ').trim() }));
            ok(g.open === 'block' && g.exp === 'true' && g.t === 'Goals', 'B6: Goals opens its pane and keeps its icon + word');
            await page.evaluate(() => schRenderAgenda());
            ok(await page.evaluate(() => document.getElementById('sch-pane-goals').style.display === 'block' && document.getElementById('sch-agenda').contains(document.getElementById('sch-pane-goals'))), 'B6: the open Goals pane survives a re-render');
            await page.click('#sch-heat-btn');
            g = await page.evaluate(() => ({ heat: document.getElementById('sch-pane-activity').style.display, goals: document.getElementById('sch-pane-goals').style.display, aria: document.getElementById('sch-heat-btn').getAttribute('aria-label') }));
            ok(g.heat === 'block' && g.goals === 'none' && /^Heatmap · Wednesday,? 23 December 2026/.test(g.aria), `B6: Heatmap opens the activity pane, Goals folds (${g.aria})`);
            await page.click('#sch-heat-btn');
            await page.click('#sch-fin-btn');
            ok((await page.evaluate(() => window.__calls)).includes('finOpen'), 'B6: FIN still calls finOpen()');
            ok(await page.evaluate(() => { finBillDot && 0; const b = document.getElementById('sch-fin-btn'); b.classList.add('has-due'); const a = getComputedStyle(b, '::after'); return a.content !== 'none' && a.backgroundColor === 'rgb(239, 68, 68)'; }), 'B6: the FIN red due dot still shows on the new button');
            await page.evaluate(() => { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel() {}, speak() {}, getVoices: () => [] } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
            await page.click('#sch-play-btn');
            ok(await page.evaluate(() => document.getElementById('sch-play-btn').classList.contains('playing') && document.getElementById('sch-play-btn').getAttribute('aria-pressed') === 'true'), 'B6: Listen still reads the month aloud (▶ → playing)');
            await page.click('#sch-play-btn');
            // strip day pick, Missed fold, ✎, Day log tap → today's dot, Undo, meal, Same again
            await page.click('#sch-week [data-schday="2026-12-22"]');
            ok(await page.evaluate(() => document.querySelector('#sch-week [data-schday="2026-12-22"]').getAttribute('aria-pressed') === 'true'), 'B3: a day tap still picks the day');
            await page.click('#sch-week [data-schday="2026-12-22"]');
            ok(!(await page.$('#sch-week [data-schday="2026-12-23"] .sch-dl')), 'B3: no dot today before a tap');
            await page.click('#dl-ate');
            ok(!!(await page.$('#sch-week [data-schday="2026-12-23"] .sch-dl')) && !!(await page.$('#dl-meal')), 'B3/B5: an Ate tap lights today\'s green dot at once; the meal button shows');
            await page.click('#dl-meal');
            ok((await page.$$('#dl-meals .dl-mealpick')).length === 4, 'B5: the meal button still opens the 4 meals');
            await page.click('#dl-undo');
            ok(!(await page.$('#sch-week [data-schday="2026-12-23"] .sch-dl')), 'B5: Undo clears today\'s dot again');
            ok((await page.$$('#dl-card .dl-chip')).length === 2, 'B5: Same again keeps its 2 chips');
            await page.click('#sch-agenda [role="button"][onclick*="schToggleMissed"]');
            ok(await page.evaluate(() => window._schMissedExpanded === true && /Missed task/.test(document.getElementById('sch-agenda').innerText)), 'B7: Missed still folds open on a tap');
            ok(await page.evaluate(() => !!document.querySelector('#sch-week .sch-rg-edit[onclick="schEditDates()"]')), 'B2: ✎ keeps schEditDates()');
            ok(!errors.length, 'no page errors (' + errors.join(' | ') + ')');
            ok(!net.length, 'no network request (' + net.slice(0, 2).join(' ') + ')');
            await ctx.close();
        }
        // ---- a done Case → ✓ circle and "1 / 2" ----
        {
            const { page, ctx } = await open(browser, 390, { caseDone: true });
            const r = await page.evaluate(() => ({ n: document.querySelector('#sch-agenda .sch-today-n').textContent, c: [...document.querySelectorAll('#sch-agenda .sch-tile')].map(t => [t.querySelector('.tt').textContent, t.querySelector('.tst') && t.querySelector('.tst').getAttribute('aria-label'), t.querySelector('.tst') && t.querySelector('.tst').textContent]) }));
            const c = r.c.find(x => x[0] === 'Case');
            ok(r.n === '1 / 2' && c && c[1] === 'Done today' && c[2] === '✓', `B4: a Case done today → green ✓ "Done today" and "1 / 2" (${r.n})`);
            await ctx.close();
        }
        // ---- round 2: checked in today → Journal + Case keep the full-width 2-column row
        for (const w of [320, 390]) for (const l of ['en', 'th', 'kr']) {
            const { page, ctx } = await open(browser, w, { noCk: true });
            await setLang(page, l);
            const t2 = await page.evaluate(() => { const g = document.querySelector('#sch-agenda .sch-tiles'), gr = g.getBoundingClientRect(); return { n3: g.classList.contains('n3'), gw: Math.round(gr.width), ts: [...g.querySelectorAll('.sch-tile')].map(t => { const r = t.getBoundingClientRect(); return { t: t.querySelector('.tt').textContent, top: Math.round(r.top), l: Math.round(r.left - gr.left), r: Math.round(gr.right - r.right), w: Math.round(r.width), h: Math.round(r.height) }; }) }; });
            ok(!t2.n3 && t2.ts.map(x => x.t).join('|') === 'Journal|Case' && t2.ts[0].top === t2.ts[1].top && t2.ts[0].l <= 1 && t2.ts[1].r <= 1 && Math.abs(t2.ts[0].w - t2.ts[1].w) <= 1 && t2.ts.every(x => x.h >= 44), `${w} ${l}: no Check-in → Journal + Case fill one full-width 2-column row (${JSON.stringify(t2)})`);
            await ctx.close();
        }
        // ---- 320 / 390 × EN / TH / KR + dark: 44 px, nothing spills, no sideways scroll, second language under English ----
        for (const w of [320, 390]) for (const mode of ['en', 'th', 'kr', 'dark']) {
            const { page, ctx, errors } = await open(browser, w, { dark: mode === 'dark' });
            const l = mode === 'dark' ? 'th' : mode;
            await setLang(page, l);
            await page.evaluate(() => dlTap('ate'));   // the meal button + Undo rows too
            await page.waitForTimeout(150);
            const a = await audit(page, w);
            ok(a.count >= 25, `${w} ${mode}: ${a.count} buttons checked`);
            ok(!a.small.length, `${w} ${mode}: every button ≥ 44 × 44 px (${a.small.join(', ')})`);
            ok(!a.bad.length, `${w} ${mode}: no text outside its button (${a.bad.join(', ')})`);
            ok(a.page <= w && a.modalSW <= a.modalCW + 1, `${w} ${mode}: no sideways scroll (page ${a.page}, panel ${a.modalSW}/${a.modalCW})`);
            const s = await page.evaluate(() => {
                const vis = el => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
                const b = document.querySelector('#dl-ate .sb2-lb');
                return { en: vis(b.querySelector('b')), th: vis(b.querySelector('.lang-th')), kr: vis(b.querySelector('.lang-kr')), below: b.querySelector('.lang-th').getBoundingClientRect().top >= b.querySelector('b').getBoundingClientRect().bottom - 1 || b.querySelector('.lang-kr').getBoundingClientRect().top >= b.querySelector('b').getBoundingClientRect().bottom - 1,
                    bg: getComputedStyle(document.querySelector('#scheduleModal .modal-content')).backgroundColor, wd: [...document.querySelectorAll('#sch-week .sch-wd')].map(x => Math.round(x.getBoundingClientRect().width)) };
            });
            ok(s.en && s.th === (l === 'th') && s.kr === (l === 'kr'), `${w} ${mode}: English always + only the chosen second language (${JSON.stringify([s.en, s.th, s.kr])})`);
            if (l !== 'en') ok(s.below, `${w} ${mode}: the second language sits under the English word`);
            ok(s.wd.length === 7 && s.wd.every(x => x >= 44), `${w} ${mode}: the 7 day buttons are ≥ 44 px wide (${s.wd.join(',')})`);
            // round 2 (owner "แก้ 2 จุดก่อน"): Check-in + Journal + Case = one row of 3 equal tiles; the plain note keeps its full words on its own line
            const t3 = await page.evaluate(() => { const ts = [...document.querySelectorAll('#sch-agenda .sch-tiles .sch-tile')].map(t => { const r = t.getBoundingClientRect(), tt = t.querySelector('.tt'); return { t: tt.textContent, top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), fit: tt.scrollWidth <= tt.clientWidth + 1 && tt.scrollHeight <= tt.clientHeight + 1 }; }); return ts; });
            ok(t3.map(x => x.t).join('|') === 'Check-in|Journal|Case' && new Set(t3.map(x => x.top)).size === 1 && Math.max(...t3.map(x => x.w)) - Math.min(...t3.map(x => x.w)) <= 1 && t3.every(x => x.h >= 44 && x.w >= 44 && x.fit), `${w} ${mode}: Check-in · Journal · Case = ONE row of 3 equal tiles, ≥ 44 px, words inside (${JSON.stringify(t3)})`);
            const nt = await page.evaluate(() => { const n = document.querySelector('#sch-week .sch-day-note'), e = document.querySelector('#sch-week .sch-rg-edit'), h = document.querySelector('#sch-week .sch-rg h4'), cs = getComputedStyle(n), er = e.getBoundingClientRect(), hr = h.getBoundingClientRect(), nr = n.getBoundingClientRect();
                return { t: n.textContent.trim(), sw: n.scrollWidth, cw: n.clientWidth, ell: cs.textOverflow === 'ellipsis' && cs.overflow !== 'visible' && n.scrollWidth > n.clientWidth, under: nr.top >= hr.bottom - 1, ew: Math.round(er.width), eh: Math.round(er.height), editRow: Math.abs((er.top + er.height / 2) - (hr.top + hr.height / 2)) < 8 }; });
            ok(nt.t === 'Training dates not set' && nt.sw <= nt.cw + 1 && !nt.ell && nt.under, `${w} ${mode}: "Training dates not set" in full on its own line under the week title (${JSON.stringify(nt)})`);
            ok(nt.ew >= 44 && nt.eh >= 44 && nt.editRow, `${w} ${mode}: ✎ stays on the title row, ≥ 44 px (${nt.ew}×${nt.eh})`);
            if (mode === 'dark') ok(s.bg === 'rgb(255, 255, 255)', `${w} dark: the panel stays light and readable (the intern page has no dark theme) (${s.bg})`);
            ok(!errors.length, `${w} ${mode}: no page errors (${errors.join(' | ')})`);
            await ctx.close();
        }
    } finally { await browser.close(); }
    console.log(`PASS: Schedule B2 — one header row, one day strip with Day log dots, Today tiles with status circles, Day log chips + icon buttons, This month under Today with 4 labelled buttons, every old handler, 320 / 390 × EN / TH / KR + dark · ${n} checks`);
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
