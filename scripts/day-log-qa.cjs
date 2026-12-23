// V101.607 📒 Day log card in Schedule ▸ Today (docs/features/day-log.md R1–R7, R9–R11, R14 🥤 drink V101.613; owner answers 2026-12-23). The REAL public/index.html on a touch phone
// (file://, network blocked, Firebase stubbed, clock pinned to Wed 23 Dec 2026 12:30 Bangkok). SHOT=<dir> writes 320 / 390 px PNGs.
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;
const SHOT = process.env.SHOT || '', DSHOT = process.env.DRINK_SHOT || '';   // DRINK_SHOT=<dir>: R14 drink shots (EN + TH)
const idx = fs.readFileSync('public/index.html', 'utf8');
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const T0 = new Date('2026-12-23T12:30:00+07:00').getTime();

ok(/<link rel="stylesheet" href="day-log\.css\?v=V101\.\d+">/.test(idx) && fs.existsSync('public/day-log.css'), 'the Day log CSS is loaded');

async function open(browser, w) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Bangkok' });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(T0);
    const errors = [], net = []; page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (!r.url().startsWith('file:')) net.push(r.url()); });
    await page.addInitScript(() => {
        window.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({ collection: () => ({ doc: () => ({ get: () => Promise.resolve({ exists: false, data: () => ({}) }), onSnapshot: () => () => {} }), where: () => ({ get: () => Promise.resolve({ docs: [] }), onSnapshot: () => () => {} }), get: () => Promise.resolve({ docs: [] }), orderBy: () => ({ get: () => Promise.resolve({ docs: [] }) }) }) }), { FieldValue: { serverTimestamp: () => 0, delete: () => 0 } }) };
    });
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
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
const tick = async (page, ms) => { await page.clock.setFixedTime(T0 + ms); };
const S = page => page.evaluate(() => {
    const card = document.getElementById('dl-card'), q = s => card && card.querySelector(s), txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
    const d = JSON.parse(localStorage.getItem(dlKey()) || '{"e":[]}');
    const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none';
    return { card: !!card, today: d.e.filter(x => x.d === '2026-12-23'), all: d.e, tomb: d.tomb || {},
        ate: txt('#dl-ate'), water: txt('#dl-water'), move: txt('#dl-move'), last: txt('.dl-last > span'), undo: !!q('#dl-undo'), name: vis(q('#dl-name')),
        again: [...card.querySelectorAll('.dl-chip')].map(c => c.textContent.trim()), days: q('#dl-days') ? q('#dl-days').dataset.n + '/7' : '', daysText: txt('#dl-days'), head: txt('.dl-head > b'), mood: txt('#dl-mood'), own: txt('.dl-own'),
        photo: !!card.querySelector('input[type=file], img, video, canvas, [capture], [accept*=image]') || /data:image|blob:/.test(card.innerHTML + localStorage.getItem(dlKey())), moodPicker: !!card.querySelector('.mood-btn, #mood-picker'),
        dots: [...card.querySelectorAll('.dl-dots i')].map(i => (i.classList.contains('on') ? '1' : '0') + (i.classList.contains('now') ? '*' : '')).join(' '),
        inAgenda: !!(card && card.closest('#sch-agenda')), award: window.__award,
        sw: document.documentElement.scrollWidth, cardR: card ? card.getBoundingClientRect().right : 0, btnH: Math.min(...[...card.querySelectorAll('.dl-btn')].map(b => b.getBoundingClientRect().height)),
        lastH: q('.dl-last > span') ? Math.round(q('.dl-last > span').getBoundingClientRect().height) : 0, undoW: q('#dl-undo') ? Math.round(q('#dl-undo').getBoundingClientRect().width) : 0,
        chipW: Math.max(0, ...[...card.querySelectorAll('.dl-chip')].map(c => c.getBoundingClientRect().width)), cardW: card ? card.getBoundingClientRect().width : 0 };
});

(async () => {
    const browser = await chromium.launch();
    try {
        for (const w of [390, 320]) {
            const { page, errors, net, ctx } = await open(browser, w);
            net.length = 0;   // the page's own fonts / CDN loads are not the card's; count from here on
            let s = await S(page);
            ok(s.card && s.inAgenda, `user POV 1 ${w}: the 📒 Day log card sits in Schedule's agenda`);
            ok(s.today.length === 0 && !s.undo && !/×/.test(s.ate + s.water + s.move), `R3 + R4 ${w}: nothing today → no ×N and no Undo (yesterday's 2 waters do not count)`);
            ok(s.days === '2/7' && s.dots === '1 1 0* 0 0 0 0', `R7 ${w}: this week Mon–Sun has 2 days with an entry (Mon, Tue; last week's Wed not counted), today ringed (${s.days} · ${s.dots})`);
            ok(/^📒 Day log · บันทึกวันนี้/.test(s.head), `Q7 ${w}: the card is named "Day log · บันทึกวันนี้" (${s.head})`);
            ok(/Logged 2 of 7 days/.test(s.daysText) && /บันทึกแล้ว 2 จาก 7 วัน/.test(s.daysText) && /7일 중 2일/.test(s.daysText) && !/streak|🔥/i.test(s.daysText), `Q6 + R7 ${w}: "บันทึกแล้ว x จาก 7 วัน" (EN / KR too), no streak (${s.daysText})`);
            ok(/Mood → Journal/.test(s.mood) && !s.moodPicker, `Q8 + R11 ${w}: 🙂 Mood → Journal, and no mood picker of its own in the card (${s.mood})`);
            ok(/admin sees only the number of days/.test(s.own) && /แอดมินเห็นแค่จำนวนวัน/.test(s.own), `Q3 ${w}: the card says the admin sees only the number of days (${s.own})`);
            ok(!s.photo, `Q4 stopped + R9 ${w}: no photo button, file input, camera, image or blob in the card or its device data`);
            ok(s.again.join('|') === '🍚 Khao man gai|🏃 walk', `R6 ${w}: Same again = the named entries, newest first, one per kind + name (case-insensitive) (${s.again.join('|')})`);
            if (SHOT) await page.locator('#dl-card').screenshot({ path: path.join(SHOT, `day-log-v2-start-${w}.png`) });

            await page.click('#dl-ate'); s = await S(page);
            ok(s.today.length === 1 && s.today[0].k === 'ate' && s.today[0].d === '2026-12-23', `R1 ${w}: one tap on 🍚 = one entry for today, saved on the device`);
            ok(s.today[0].m === 'l' && /Lunch/.test(s.last) && /12:30/.test(s.last), `R2 ${w}: 12:30 Bangkok → Lunch (${s.last})`);
            ok(/×1/.test(s.ate) && s.undo && s.name, `R3 + R4 + R5 ${w}: 🍚 shows ×1, Undo shows, the optional name box opens`);
            ok(s.days === '3/7' && /บันทึกแล้ว 3 จาก 7 วัน/.test(s.daysText) && s.dots === '1 1 1* 0 0 0 0', `R7 ${w}: today lights up → 3 of 7`);
            await page.fill('#dl-name', 'ข้าวกะเพรา <b>ไก่</b>'); await page.keyboard.press('Enter'); s = await S(page);
            ok(s.today[0].t === 'ข้าวกะเพรา <b>ไก่</b>' && !s.name, `R5 ${w}: Enter saves the name on that entry and closes the box`);
            ok(s.again[0] === '🍚 ข้าวกะเพรา <b>ไก่</b>' && s.again.length === 3, `R6 + R10 ${w}: the new name leads Same again (max 3), shown as typed and escaped (${s.again.join('|')})`);

            await tick(page, 60000); await page.click('#dl-water'); await tick(page, 61000); await page.click('#dl-water'); s = await S(page);
            ok(/×2/.test(s.water) && !s.name && s.today.length === 3, `R3 + R5 ${w}: two 💧 taps → ×2, and no name box for water`);
            await tick(page, 120000); await page.click('#dl-undo'); s = await S(page);
            ok(/×1/.test(s.water) && s.today.length === 2 && Object.keys(s.tomb).length === 1, `R4 ${w}: Undo removes only today's newest entry (a water) and leaves a tombstone`);

            await tick(page, 180000); await page.click('#dl-again-1'); s = await S(page);
            const nw = s.today.find(x => x.t === 'Khao man gai');
            ok(nw && nw.k === 'ate' && nw.m === 'l' && /×2/.test(s.ate), `R6 ${w}: a Same again tap adds a NEW entry today with that kind and name`);
            await tick(page, 240000); await page.click('#dl-move'); s = await S(page);
            ok(s.name && /×1/.test(s.move), `R5 ${w}: 🏃 also offers the name box`);
            await page.click('#dl-name-ok'); s = await S(page);
            ok(!s.name && !s.today.find(x => x.k === 'move').t, `R5 ${w}: ✓ with an empty box saves no name`);

            await page.evaluate(() => { document.body.classList.remove('lang-th-on', 'lang-kr-on'); });
            const thChip = await page.evaluate(() => [...document.querySelectorAll('#dl-card .dl-chip')].filter(c => c.getClientRects().length).map(c => c.innerText).join(' | '));
            ok(/ข้าวกะเพรา/.test(thChip), `R10 ${w}: a Thai name stays visible with the TH toggle off (${thChip})`);
            await page.evaluate(() => schRenderAgenda()); s = await S(page);
            ok(s.card && s.today.length === 4, `${w}: the card comes back the same after a full agenda render`);
            ok(s.lastH <= 40 && s.undoW < s.cardW / 2 && s.chipW < s.cardW - 10, `R10 ${w}: the last-entry line reads on one or two lines beside a small Undo; chips are only as wide as their name (line ${s.lastH} px, Undo ${s.undoW} px, card ${Math.round(s.cardW)})`);
            ok(s.sw <= w && s.cardR <= w && s.btnH >= 44, `R10 ${w}: fits (page ${s.sw} px, card right ${Math.round(s.cardR)}), buttons ≥ 44 px (${Math.round(s.btnH)})`);
            ok(s.award === 0 && !net.length, `R9 ${w}: no Beri award call and no network request while using the card (${net.slice(0, 2).join(' ')})`);
            ok(!errors.filter(e => !/firebase|Firebase/.test(e)).length, `${w}: no page errors (${errors.join(' | ').slice(0, 200)})`);
            ok(!s.photo, `R9 ${w}: still no image / blob after using every button`);
            // R11: a Journal entry today with a mood → its emoji on the button; a tap opens the Journal's own picker (Schedule closes)
            await page.evaluate(() => { window.myReflectiveLogsCache = [{ id: 'r1', mood: '😊', clientSubmittedAt: Date.now() - 3600e3 }, { id: 'r0', mood: '😭', clientSubmittedAt: Date.now() - 2 * 864e5 }]; schRenderAgenda(); });
            s = await S(page);
            ok(/^😊 Mood today/.test(s.mood), `R11 ${w}: today's Journal mood shows on the button, yesterday's does not (${s.mood})`);
            if (SHOT) { await page.locator('#dl-card').screenshot({ path: path.join(SHOT, `day-log-v2-used-${w}.png`) }); await page.screenshot({ path: path.join(SHOT, `day-log-v2-screen-${w}.png`) }); }
            await page.evaluate(() => { document.body.classList.add('lang-th-on'); schRenderAgenda(); });
            const thHead = await page.evaluate(() => document.querySelector('#dl-card .dl-head').innerText.replace(/\s+/g, ' '));
            ok(/บันทึกวันนี้/.test(thHead) && /บันทึกแล้ว 3 จาก 7 วัน/.test(thHead), `Q6 + Q7 ${w}: with TH on, the head reads "บันทึกวันนี้" and "บันทึกแล้ว 3 จาก 7 วัน" (${thHead})`);
            if (SHOT) await page.locator('#dl-card').screenshot({ path: path.join(SHOT, `day-log-v2-th-${w}.png`) });
            await page.evaluate(() => { document.body.classList.remove('lang-th-on'); schRenderAgenda(); });
            await page.evaluate(() => { window.__mt = []; const f = window.switchMissionTab; window.switchMissionTab = t => { window.__mt.push(t); try { return f && f(t); } catch (_) {} }; });
            await page.click('#dl-mood'); await page.waitForTimeout(150);
            const jm = await page.evaluate(() => ({ sch: getComputedStyle(document.getElementById('scheduleModal')).display, mt: window.__mt.join(','), picker: !!document.getElementById('mood-picker'), dl: JSON.parse(localStorage.getItem(dlKey())).e.some(x => x.mood || x.k === 'mood') }));
            ok(jm.sch === 'none' && /(^|,)reflection$/.test(jm.mt) && jm.picker && !jm.dl, `R11 ${w}: Mood closes Schedule and opens Mission ▸ Journal (the existing #mood-picker); the Day log saves no mood (${JSON.stringify(jm)})`);
            await ctx.close();
        }
        // R2 boundaries on the real function
        const { page, ctx } = await open(browser, 390);
        const meals = await page.evaluate(() => [[10, 29], [10, 30], [14, 59], [15, 0], [20, 59], [21, 0], [0, 5]].map(([h, m]) => dlMeal(h, m)).join(''));
        ok(meals === 'bllddsb', `R2: 10:29 b · 10:30 l · 14:59 l · 15:00 d · 20:59 d · 21:00 s · 00:05 b (before 10:30) (${meals})`);
        await ctx.close();
        // R14 (V101.613): 🥤 Drink beside 🍚 — one tap = one drink entry, optional name, Same again, Undo; 💧 stays plain water
        for (const w of [390, 320]) {
            const { page, errors, net, ctx } = await open(browser, w);
            net.length = 0;
            const L = () => page.evaluate(() => {
                const card = document.getElementById('dl-card'), bs = [...card.querySelectorAll('.dl-btns .dl-btn')], cr = card.getBoundingClientRect();
                const badges = [...card.querySelectorAll('.dl-btns .dl-n')]; badges.forEach(b => { b.style.display = 'none'; });   // the ×N badge sits over the corner on purpose
                const r = bs.map(b => b.getBoundingClientRect());
                const fitNow = bs.every((b, i) => b.scrollWidth <= b.clientWidth + 1); badges.forEach(b => { b.style.display = ''; });
                return { ids: bs.map(b => b.id).join(','), cols: getComputedStyle(card.querySelector('.dl-btns')).gridTemplateColumns.split(' ').length, h: Math.min(...r.map(x => x.height)),
                    row1: Math.abs(r[0].top - r[1].top) < 1, fit: fitNow && bs.every((b, i) => r[i].left >= cr.left - 0.5 && r[i].right <= cr.right + 0.5), sw: document.documentElement.scrollWidth,
                    drink: card.querySelector('#dl-drink').innerText.replace(/\s+/g, ' ').trim() };
            });
            let l = await L();
            ok(l.ids === 'dl-ate,dl-drink,dl-water,dl-move' && l.cols === 2 && l.row1, `R14 ${w}: 4 buttons in 2 × 2, 🥤 Drink beside 🍚 Ate (${l.ids}, ${l.cols} cols)`);
            ok(l.h >= 44 && l.fit && l.sw <= w && /^🥤 Drink/.test(l.drink), `R14 + R10 ${w}: every button ≥ 44 px, inside the card, nothing cut, no side scroll (${Math.round(l.h)} px, page ${l.sw}, "${l.drink}")`);
            if (DSHOT) await page.locator('#dl-card').screenshot({ path: path.join(DSHOT, `day-log-drink-start-en-${w}.png`) });
            await page.click('#dl-drink'); let s = await S(page);
            const dr = s.today.filter(x => x.k === 'drink');
            ok(s.today.length === 1 && dr.length === 1 && !('m' in dr[0]) && dr[0].d === '2026-12-23', `R14 + R1 ${w}: one 🥤 tap = one drink entry for today, no meal (${JSON.stringify(dr[0])})`);
            const dtx = await page.evaluate(() => document.querySelector('#dl-drink').textContent);
            ok(/×1/.test(dtx) && !/×/.test(s.water) && /Drink/.test(s.last) && s.undo && s.name, `R14 + R3 + R5 ${w}: 🥤 shows ×1 (💧 still none), last entry "Drink", Undo and the optional name box show (${s.last})`);
            if (DSHOT) await page.locator('#dl-card').screenshot({ path: path.join(DSHOT, `day-log-drink-name-en-${w}.png`) });
            await page.fill('#dl-name', 'กาแฟ'); await page.keyboard.press('Enter'); s = await S(page);
            ok(s.today[0].t === 'กาแฟ' && !s.name && s.again[0] === '🥤 กาแฟ', `R14 + R5 + R6 ${w}: the name "กาแฟ" is saved on that drink and leads Same again (${s.again.join('|')})`);
            await tick(page, 60000); await page.click('#dl-water'); s = await S(page);
            ok(!s.name && s.today.filter(x => x.k === 'water').length === 1 && !s.today.find(x => x.k === 'water').t, `R14 ${w}: 💧 +1 glass stays plain water: its own entry, no name box`);
            await tick(page, 120000); await page.click('#dl-again-0'); s = await S(page);
            ok(s.today.filter(x => x.k === 'drink' && x.t === 'กาแฟ').length === 2 && /×2/.test(await page.evaluate(() => document.querySelector('#dl-drink').textContent)), `R14 + R6 ${w}: Same again "🥤 กาแฟ" adds a NEW drink entry today (×2)`);
            const gone = s.today[0].id; await page.click('#dl-undo'); s = await S(page);
            ok(!s.today.some(x => x.id === gone) && s.tomb[gone] && s.today.filter(x => x.k === 'drink').length === 1, `R14 + R4 ${w}: Undo removes the newest drink with a tombstone`);
            if (DSHOT) await page.locator('#dl-card').screenshot({ path: path.join(DSHOT, `day-log-drink-used-en-${w}.png`) });
            await page.evaluate(() => { document.body.classList.add('lang-th-on'); schRenderAgenda(); });
            l = await L();
            ok(/เครื่องดื่ม/.test(l.drink) && l.h >= 44 && l.fit && l.sw <= w, `R14 + R10 ${w}: with TH on "🥤 Drink เครื่องดื่ม" reads in Thai, ≥ 44 px, nothing cut (${l.drink})`);
            if (DSHOT) await page.locator('#dl-card').screenshot({ path: path.join(DSHOT, `day-log-drink-used-th-${w}.png`) });
            s = await S(page);
            ok(!s.photo && s.award === 0 && !net.length && !errors.filter(e => !/firebase|Firebase/.test(e)).length, `R14 + R9 ${w}: no photo, no Beri, no network, no page errors (${errors.join(' | ').slice(0, 150)})`);
            await ctx.close();
        }
    } finally { await browser.close(); }
    console.log('PASS: Day log — one tap ate / 🥤 drink / water / moved, meal from the Bangkok clock, ×N today, undo newest, optional name, Same again (3), x of 7 days Mon–Sun, Mood → Journal, no photo, no Beri / network, 320 / 390 · ' + n + ' checks');
})().catch(e => { console.error('FAIL: ' + e.message); process.exit(1); });
