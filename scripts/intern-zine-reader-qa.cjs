// V101.615 📰 Intern Zine — intern side (docs/features/intern-zine.md "How to get to it", "Rules", "Differs from the approved doc").
// The REAL public/index.html + intern-zine.js on a touch phone (file://, network blocked, Firebase stubbed, a fake db that records every
// query and write, clock pinned to Wed 23 Dec 2026 12:30 Bangkok). 320 + 390 px. SHOT=<dir> writes PNGs (made-up names and stories).
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;
const SHOT = process.env.SHOT || '';
const idx = fs.readFileSync('public/index.html', 'utf8'), js = fs.readFileSync('public/intern-zine.js', 'utf8'), rules = fs.readFileSync('firestore.rules', 'utf8');
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const T0 = new Date('2026-12-23T12:30:00+07:00').getTime();

// static: loaded once, versioned; no pictures / Storage, no Beri, no AI, no LINE / push in the intern zine code
ok(/<link rel="stylesheet" href="intern-zine\.css\?v=V101\.\d+">/.test(idx) && /<script src="intern-zine\.js\?v=V101\.\d+" defer><\/script>/.test(idx), 'intern-zine.css + .js are loaded with ?v=');
ok(/<div id="section-zine" hidden><\/div>/.test(idx) && /internZine\.onUserDoc\(\)/.test(idx), 'the Home card has its own section and paints after the own user doc loads');
ok(!/storage\(\)|firebase\.storage|type=["']?file|awardAct|beri|callAIProxy|httpsCallable|sendLine|sendPush|messaging\(/i.test(js.replace(/\/\/.*$/gm, '')), 'no Storage / file input, no Beri, no AI, no callable, no LINE / push in intern-zine.js');
const Z = require(path.resolve('public/intern-zine.js'));
const keys = rules.match(/match \/zine_stories\/\{storyId\} \{[\s\S]*?keys\(\)\.hasOnly\(\[([^\]]*)\]\)/)[1].split(',').map(s => s.trim().replace(/'/g, ''));
const upKeys = rules.match(/match \/zine_stories\/\{storyId\} \{[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([^\]]*)\]\)/)[1].split(',').map(s => s.trim().replace(/'/g, ''));
const built = Z.buildStory({ category: 'tip', title: 'x'.repeat(70), body: 'ก'.repeat(700), quote: 'q'.repeat(130), learned: ['a'.repeat(90), '', 'b', 'c', 'd'], site: 's'.repeat(70), tick: true },
    { userId: 'U1', authUid: 'A1', group: ' rx2569 ', now: T0, displayName: 'Mint', week: 3.7 });
ok(Object.keys(built).concat(['createdAt', 'updatedAt']).every(k => keys.includes(k)), 'the sent story has only the fields the create rule allows (' + Object.keys(built).join(',') + ')');
ok(built.title.length === 60 && Array.from(built.body).length === 600 && built.quote.length === 120 && built.learned.length === 3 && built.learned[0].length === 80 && built.site.length === 60,
    'Rules: title ≤ 60, story ≤ 600, pull quote ≤ 120, 3 learned lines ≤ 80 (cut, empty lines dropped), site ≤ 60');
ok(built.status === 'pending' && built.tick === true && built.group === 'RX2569' && built.month === '2026-12' && built.week === 3 && Number.isInteger(built.week), 'sent as pending, ticked, group key = trim + upper case, month = Bangkok month, week a whole number');
ok(Object.keys(Z.buildResend({ title: 't', body: 'b', tick: true }, { userId: 'U1', authUid: 'A1', group: 'G', now: T0 })).concat(['updatedAt']).every(k => upKeys.includes(k)), 'a resend changes only the fields the update rule allows');
ok(!Z.storyReady(Z.buildStory({ title: 't', body: 'b', tick: false }, { userId: 'U1', authUid: 'A1', group: 'G' })) && !Z.storyReady(Z.buildStory({ title: '', body: 'b', tick: true }, { userId: 'U1', authUid: 'A1', group: 'G' })),
    'Rules: no Send without the tick, a title and a story');
ok(Z.CATS.join() === 'case,counter,tip', 'categories offered: case / counter / tip (no photo: this version sends no pictures)');
ok(Z.pctLine(30, 24) === '▲ 25%' && Z.pctLine(18, 24) === '▼ 25%' && Z.pctLine(5, 0) === '▲' && Z.pctLine(0, 0) === '—', 'numbers: ▲/▼ % against last month');
ok(Z.weekOf('2026-12-01', T0) === 4 && Z.weekOf('', T0) === 0 && Z.weekOf('2020-01-01', T0) === 60, 'week of training from users.startDate (0 when unknown, at most 60)');

const ISSUES = [
    { id: 'i12', group: 'RX2569', month: '2026-12', no: 1, headline: 'เดือนแรกที่หน้าเคาน์เตอร์', why: 'More quiz nights this month', deadline: '2027-01-25', published: true, readers: ['U1', 'U2'],
        numbers: { month: '2026-12', plays: 30, prevPlays: 24, members: 5, membersTotal: 8, winsHard: 4, prevWinsHard: 5, top: [{ g: 'sealed', n: 9 }, { g: 'cereal', n: 7 }, { g: 'house', n: 4 }, { g: 'count', n: 2 }] },
        decided: { title: 'Ask one more question', pairs: [{ label: 'Questions per case', before: '2', after: '3' }], note: '' },
        stories: [
            { id: 's1', userId: 'U2', category: 'counter', title: 'ถามอีกข้อเดียว <b>x</b>', body: 'ลูกค้าขอยาแก้ปวด ผมถามต่อว่าทานยาอะไรอยู่\nเลยเจอว่าทานยาละลายลิ่มเลือด', quote: 'ถามอีกข้อ ช่วยได้จริง', learned: ['ถามยาที่ใช้อยู่ทุกครั้ง', 'จดลงบันทึก'], displayName: 'Ploy', site: 'ร้านยาสาขา A', week: 3 },
            { id: 's2', userId: 'U3', category: 'tip', title: 'Label first', body: 'Read the label twice before you hand it over.', quote: '', learned: [], displayName: 'Ken', site: 'Hospital B', week: 5 },
        ] },
    { id: 'i11', group: 'RX2569', month: '2026-11', no: 0, headline: 'Issue zero', published: true, readers: ['U1'], numbers: null, stories: [] },
    { id: 'iX', group: 'OTHER', month: '2026-12', no: 4, headline: 'Not my group', published: true, readers: ['U9'], stories: [] },
    { id: 'iD', group: 'RX2569', month: '2026-10', no: 9, headline: 'Draft', published: false, readers: ['U1'], stories: [] },
];
const MINE = [
    { id: 'm1', userId: 'U1', authUid: 'A1', group: 'RX2569', month: '2026-12', category: 'case', title: 'My first week', body: 'Old text', quote: '', learned: ['one'], tick: true, displayName: 'Mint', site: 'ร้านยาสาขา A', week: 3, status: 'returned', note: 'ตัดชื่อร้านออก แล้วส่งใหม่' },
    { id: 'm0', userId: 'U1', authUid: 'A1', group: 'RX2569', month: '2026-11', category: 'tip', title: 'Old approved', body: 'b', quote: '', learned: [], tick: true, displayName: 'Mint', site: '', week: 1, status: 'approved' },
    { id: 'o1', userId: 'U2', authUid: 'A2', group: 'RX2569', month: '2026-12', category: 'tip', title: 'Someone else', body: 'b', quote: '', learned: [], tick: true, status: 'pending' },
];

async function open(browser, w, user) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Bangkok' });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(T0);
    const errors = [], net = []; page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (!r.url().startsWith('file:')) net.push(r.url()); });
    await page.addInitScript(() => {
        const q = () => ({ where: q, orderBy: q, limit: q, get: () => Promise.resolve({ docs: [], empty: true, forEach() {} }), onSnapshot: () => () => {} });
        window.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }),
            firestore: Object.assign(() => ({ collection: () => ({ doc: () => ({ get: () => Promise.resolve({ exists: false, data: () => ({}) }), onSnapshot: () => () => {}, set: () => Promise.resolve(), update: () => Promise.resolve() }), where: q, orderBy: q, limit: q, add: () => Promise.resolve({ id: 'x' }), get: () => Promise.resolve({ docs: [], empty: true, forEach() {} }), onSnapshot: () => () => {} }), batch: () => ({ set() {}, update() {}, commit: () => Promise.resolve() }), runTransaction: f => Promise.resolve(), enablePersistence: () => Promise.resolve(), settings() {} }),
                { FieldValue: { serverTimestamp: () => ({ __ts: 1 }), increment: x => x, arrayUnion: (...a) => a, arrayRemove: () => [], delete: () => null }, Timestamp: { now: () => ({ toMillis: () => Date.now() }) } }),
            initializeApp() {}, apps: [], appCheck: () => ({ activate() {} }), messaging: () => ({}), analytics: () => ({}), storage: () => { window.__storage = (window.__storage || 0) + 1; return {}; } };
        try { localStorage.setItem('internGuideSeen', '1'); localStorage.setItem('xm_hint_on_seen', '1'); } catch (e) {}
    });
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(INDEX, { waitUntil: 'load' });
    await page.evaluate(() => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    });
    await page.waitForTimeout(400);
    net.length = 0; // the page's own fonts / icons load before; count only what happens once the Zine code runs
    const before = await page.evaluate(() => ({ hidden: document.getElementById('section-zine').hidden, card: !!document.getElementById('iz-card') }));
    await page.evaluate(({ ISSUES, MINE, user }) => {
        window.__q = []; window.__w = []; window.__award = 0;
        const aw = window.awardAct; window.awardAct = function () { window.__award++; return aw ? aw.apply(this, arguments) : Promise.resolve({}); };
        const data = { zine_issues: JSON.parse(JSON.stringify(ISSUES)), zine_stories: JSON.parse(JSON.stringify(MINE)) };
        const query = (col, filters) => ({
            where: (f, op, v) => query(col, filters.concat([[f, op, v]])),
            get: () => { window.__q.push({ col, filters }); const docs = data[col].filter(d => filters.every(([f, op, v]) => op === '==' ? d[f] === v : op === 'array-contains' ? (d[f] || []).includes(v) : false));
                return Promise.resolve({ docs: docs.map(d => ({ id: d.id, data: () => JSON.parse(JSON.stringify(d)) })) }); },
        });
        internZine.db = { collection: col => Object.assign(query(col, []), {
            add: doc => { window.__w.push({ op: 'add', col, doc: JSON.parse(JSON.stringify(doc)) }); const id = 'new' + window.__w.length; data[col].push(Object.assign({ id }, JSON.parse(JSON.stringify(doc)))); return Promise.resolve({ id }); },
            doc: id => ({ update: up => { window.__w.push({ op: 'update', col, id, doc: JSON.parse(JSON.stringify(up)) }); const d = data[col].find(x => x.id === id); Object.assign(d, JSON.parse(JSON.stringify(up))); return Promise.resolve(); } }) }) };
        internZine.auth = () => ({ uid: 'A1' });
        userId = user.id; window.myUserDoc = user; internZine.onUserDoc();
    }, { ISSUES, MINE, user });
    await page.waitForTimeout(300);
    // V101.624 owner: "Zine ให้เฉพาะ ADMIN ใช้ ยังไม่ต้องมี UI ให้ user" — the real page shows no card and reads nothing
    const off = await page.evaluate(() => ({ hidden: document.getElementById('section-zine').hidden, card: !!document.getElementById('iz-card'), html: document.getElementById('section-zine').innerHTML, q: window.__q.length, w: window.__w.length }));
    await page.evaluate(() => { internZine.enable(); internZine.onUserDoc(); });   // the rest of this script checks the switched-off reader for later
    await page.waitForTimeout(300);
    return { page, errors, net, ctx, before, off };
}
const box = (page, sel) => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.className, w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) }; }), sel);
const fits = (page, w) => page.evaluate(w => { const st = document.getElementById('iz-stage'); return document.documentElement.scrollWidth <= w && (!st || st.scrollWidth <= st.clientWidth + 1); }, w);
const swipe = (page, dx) => page.evaluate(dx => {
    const r = document.getElementById('iz-reader'), mk = x => new Touch({ identifier: 1, target: r, clientX: x, clientY: 400 });
    r.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(200)], changedTouches: [mk(200)], bubbles: true }));
    r.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(200 + dx)], bubbles: true }));
}, dx);
const pn = page => page.evaluate(() => document.getElementById('iz-pn').textContent);
const shot = async (page, sel, name) => { if (SHOT) await page.locator(sel).first().screenshot({ path: path.join(SHOT, name) }); };

(async () => {
    const browser = await chromium.launch();
    const MINT = { id: 'U1', displayName: 'Mintra Example', nickname: 'Mint', group: ' rx2569 ', institute: 'ร้านยาสาขา A', startDate: '2026-12-01' };
    try {
        for (const w of [390, 320]) {
            const { page, errors, net, ctx, before, off } = await open(browser, w, MINT);
            ok(off.hidden && !off.card && off.html === '' && off.q === 0 && off.w === 0, `${w}: V101.624 Zine is admin-only: signed in, the intern Home shows no Zine card and reads / writes nothing (${JSON.stringify(off)})`);
            ok(before.hidden && !before.card, `${w}: signed out (no user id yet) the Zine card is not shown`);
            // Home card
            let c = await page.evaluate(() => { const q = s => document.querySelector(s); return { shown: !q('#section-zine').hidden, fresh: !!q('#iz-new'), latest: q('#iz-latest').textContent, read: !!q('#iz-read'), write: !!q('#iz-write'),
                rows: [...document.querySelectorAll('.iz-row')].map(r => r.textContent), note: (q('.iz-note') || {}).textContent || '', fix: !!q('.iz-fix') }; });
            ok(c.shown && c.fresh && /Issue 01 · Dec 2026 · RX2569/.test(c.latest) && c.read && c.write, `${w}: Home ▸ 📰 Intern Zine card with the red "New" badge and the newest issue of my group (${c.latest})`);
            const qs = await page.evaluate(() => window.__q);
            const qi = qs.find(x => x.col === 'zine_issues'), qm = qs.find(x => x.col === 'zine_stories');
            ok(qi && JSON.stringify(qi.filters) === JSON.stringify([['readers', 'array-contains', 'U1'], ['published', '==', true]]), 'Rules: issues are listed with readers array-contains my user id + published == true (the query the rules allow)');
            ok(qm && JSON.stringify(qm.filters) === JSON.stringify([['authUid', '==', 'A1']]), 'my stories are listed with authUid == my login (the query the rules allow)');
            ok(c.rows.length === 1 && /My first week/.test(c.rows[0]) && /Sent back/.test(c.rows[0]) && /ตัดชื่อร้านออก/.test(c.note) && c.fix, `${w}: Rules: a sent-back story shows the admin's note to the writer, with "Edit and send again"; last month's story is not listed`);
            ok(!c.rows.join().includes('Someone else'), `${w}: another intern's story is never shown`);
            await shot(page, '#iz-card', `zine-entry-${w}.png`);
            // reader
            await page.click('#iz-read'); await page.waitForTimeout(150);
            let r = await page.evaluate(() => ({ open: !document.getElementById('iz-reader').hidden, pn: document.getElementById('iz-pn').textContent, prevOff: document.getElementById('iz-prev').disabled, cover: (document.querySelector('.iz-cover') || {}).textContent || '', fresh: !!document.getElementById('iz-new') }));
            ok(r.open && r.pn === 'Page 1 / 7' && r.prevOff && /INTERN ZINE/.test(r.cover) && /Issue 01/.test(r.cover) && /เดือนแรกที่หน้าเคาน์เตอร์/.test(r.cover), `${w}: the reader opens full screen on the cover: ✕ · Page 1 / 7 · ☰, ‹ off on the cover (${r.pn})`);
            ok(!r.fresh, `${w}: the "New" badge goes once the issue is opened`);
            ok((await box(page, '#iz-reader button')).every(b => b.h >= 44 && b.w >= 44), `${w}: reader buttons ≥ 44 px`);
            ok(await fits(page, w), `${w}: reader: no side scroll`);
            await shot(page, '#iz-reader', `zine-reader-cover-${w}.png`);
            await page.click('#iz-next'); ok((await pn(page)) === 'Page 2 / 7', `${w}: › flips to the contents`);
            const toc = await page.evaluate(() => [...document.querySelectorAll('.iz-toc')].map(b => b.textContent));
            ok(toc.length === 5 && /By the numbers/.test(toc[0]) && /ถามอีกข้อเดียว <b>x<\/b>/.test(toc[1]) && /Ploy/.test(toc[1]) && /We decided/.test(toc[3]) && /Next issue/.test(toc[4]), `${w}: contents: one line per page, story titles shown as text (escaped)`);
            await page.click('.iz-toc[data-go="3"]'); ok((await pn(page)) === 'Page 4 / 7', `${w}: a contents line jumps to its page`);
            const st = await page.evaluate(() => ({ t: document.querySelector('.iz-story').textContent, b: !!document.querySelector('.iz-story h3 b') }));
            ok(/Ploy · ร้านยาสาขา A · week 3/.test(st.t) && /ถามอีกข้อ ช่วยได้จริง/.test(st.t) && /ถามยาที่ใช้อยู่ทุกครั้ง/.test(st.t) && /✓ Checked: no patient name \/ HN/.test(st.t) && !st.b, `${w}: a story page: first name · site · week, title, body, quote, learned lines, the checked line; no HTML from the text`);
            await shot(page, '#iz-reader', `zine-reader-story-${w}.png`);
            await swipe(page, 120); ok((await pn(page)) === 'Page 3 / 7', `${w}: a swipe right flips back`);
            const nm = await page.evaluate(() => ({ plays: document.getElementById('iz-n-plays').textContent, mem: document.getElementById('iz-n-members').textContent, hard: document.getElementById('iz-n-hard').textContent, t: document.querySelector('.iz-pg').textContent, bars: document.querySelectorAll('.iz-bar').length }));
            ok(nm.plays === '30' && /▲ 25%/.test(nm.t) && nm.mem === '5 / 8' && nm.hard === '4' && /▼ 20%/.test(nm.t) && nm.bars === 4 && /More quiz nights/.test(nm.t), `${w}: 📊 numbers page from the issue's frozen numbers: plays ▲ %, members n / total, Hard wins ▼ %, top 4 bars, the why line`);
            ok(!/Mint|Mintra/.test(nm.t), `${w}: no per-person name on the numbers page`);
            await swipe(page, -120); await swipe(page, -120); await swipe(page, -120); await swipe(page, -120);
            r = await page.evaluate(() => ({ pn: document.getElementById('iz-pn').textContent, nextOff: document.getElementById('iz-next').disabled, t: document.querySelector('.iz-pg').textContent, w: !!document.getElementById('iz-back-write') }));
            ok(r.pn === 'Page 7 / 7' && r.nextOff && /2 writers in this issue · 2 \/ 8/.test(r.t) && /2027-01-25/.test(r.t) && r.w, `${w}: swipes left reach the back cover: › off, closing date, writers n / N, ✍ Write my page (${r.pn})`);
            await page.click('#iz-list-btn');
            const li = await page.evaluate(() => [...document.querySelectorAll('#iz-list .iz-toc')].map(b => b.textContent));
            ok(li.length === 2 && /Dec 2026/.test(li[0]) && /Nov 2026/.test(li[1]), `${w}: ☰ lists my group's published issues, newest first (no other group, no draft)`);
            await page.click('#iz-list .iz-toc >> nth=1');
            r = await page.evaluate(() => ({ pn: document.getElementById('iz-pn').textContent, t: document.querySelector('.iz-pg').textContent }));
            ok(r.pn === 'Page 1 / 3' && /Issue 00/.test(r.t), `${w}: an older issue opens; an issue without numbers or stories has cover, contents, back cover only`);
            await page.click('#iz-x');
            ok(await page.evaluate(() => document.getElementById('iz-reader').hidden), `${w}: ✕ closes the reader`);
            // write form: resend the sent-back story
            await page.click('.iz-fix'); await page.waitForTimeout(100);
            let f = await page.evaluate(() => ({ note: (document.getElementById('iz-f-note') || {}).textContent || '', title: document.getElementById('iz-f-title').value, send: document.getElementById('iz-f-send').disabled }));
            ok(/ตัดชื่อร้านออก/.test(f.note) && f.title === 'My first week' && f.send, `${w}: "Edit and send again" opens the story with the admin's note; Send stays off until the box is ticked`);
            await page.fill('#iz-f-body', 'New text, no shop name'); await page.check('#iz-f-tick');
            ok(!(await page.evaluate(() => document.getElementById('iz-f-send').disabled)), `${w}: ticked → Send on`);
            await page.click('#iz-f-send'); await page.waitForTimeout(150);
            let wr = await page.evaluate(() => window.__w);
            ok(wr.length === 1 && wr[0].op === 'update' && wr[0].id === 'm1' && wr[0].doc.status === 'pending' && wr[0].doc.body === 'New text, no shop name' && Object.keys(wr[0].doc).every(k => ['category', 'title', 'body', 'quote', 'learned', 'tick', 'site', 'week', 'status', 'updatedAt'].includes(k)),
                `${w}: Rules: the resend edits only the writer's fields and puts the story back to pending (${Object.keys(wr[0].doc).join(',')})`);
            c = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.iz-row')].map(r => r.textContent), msg: (document.getElementById('iz-msg') || {}).textContent || '' }));
            ok(/Waiting for the admin/.test(c.rows[0]) && /Sent again/.test(c.msg), `${w}: after the resend the card shows it waiting for the admin`);
            // write form: a new story
            await page.click('#iz-write'); await page.waitForTimeout(100);
            const fb = await box(page, '#iz-form button, #iz-form input:not([type=checkbox]), #iz-form textarea, #iz-form .iz-tick');
            ok(fb.every(b => b.h >= 44 && b.right <= w), `${w}: form controls ≥ 44 px tall and inside the screen`);
            const ml = await page.evaluate(() => ['title', 'body', 'quote', 'learn0', 'learn1', 'learn2', 'site'].map(k => document.getElementById('iz-f-' + k).maxLength).join());
            ok(ml === '60,600,120,80,80,80,60', `${w}: the form keeps the limits (title 60, story 600, quote 120, learned 80 ×3, site 60)`);
            f = await page.evaluate(() => ({ site: document.getElementById('iz-f-site').value, for: document.querySelector('.iz-for').textContent, tick: document.querySelector('.iz-tick').textContent, files: document.querySelectorAll('#iz-form input[type=file]').length }));
            ok(f.site === 'ร้านยาสาขา A' && /Dec 2026/.test(f.for) && /RX2569/.test(f.for) && /no name, HN, phone number/.test(f.tick) && f.files === 0, `${w}: the form says which issue and group, fills the site from the profile, has the no-patient-data box and no picture input`);
            await page.click('.iz-catb[data-cat="counter"]');
            await page.fill('#iz-f-title', 'ถามอีกข้อ'); await page.fill('#iz-f-body', 'เรื่องสมมติสั้น ๆ');
            ok(await page.evaluate(() => document.getElementById('iz-f-send').disabled), `${w}: Rules: title + story typed but not ticked → Send off`);
            await shot(page, '#iz-form', `zine-write-${w}.png`);
            await page.check('#iz-f-tick'); await page.uncheck('#iz-f-tick');
            ok(await page.evaluate(() => document.getElementById('iz-f-send').disabled), `${w}: untick → Send off again`);
            await page.check('#iz-f-tick'); await page.fill('#iz-f-learn1', 'ถามยาที่ใช้อยู่');
            ok(await page.evaluate(() => getComputedStyle(document.querySelector('.iz-catb.on')).backgroundColor !== getComputedStyle(document.querySelector('.iz-catb:not(.on)')).backgroundColor), `${w}: the chosen category looks different from the others`);
            if (SHOT) { await page.evaluate(() => { const st = document.querySelector('#iz-form .iz-stage'); st.scrollTop = st.scrollHeight; }); await shot(page, '#iz-form', `zine-write-send-${w}.png`); }
            await page.click('#iz-f-send'); await page.waitForTimeout(150);
            wr = await page.evaluate(() => window.__w);
            const add = wr[1] && wr[1].doc;
            ok(wr.length === 2 && wr[1].op === 'add' && wr[1].col === 'zine_stories' && add.status === 'pending' && add.tick === true && add.userId === 'U1' && add.authUid === 'A1' && add.group === 'RX2569' && add.month === '2026-12' && add.category === 'counter'
                && add.displayName === 'Mint' && add.week === 4 && JSON.stringify(add.learned) === JSON.stringify(['ถามยาที่ใช้อยู่']) && add.createdAt && add.updatedAt, `${w}: Rules: Send writes one pending, ticked story with my ids, group, month, first name, week (${JSON.stringify(add).slice(0, 160)})`);
            ok(Object.keys(add).every(k => keys.includes(k)), `${w}: the new story has only the fields the create rule allows`);
            c = await page.evaluate(() => [...document.querySelectorAll('.iz-row')].map(r => r.textContent));
            ok(c.length === 2 && c.some(x => /ถามอีกข้อ/.test(x) && /Waiting for the admin/.test(x)), `${w}: the new story is on the card, waiting for the admin`);
            // 2 stories a month
            await page.click('#iz-write'); await page.waitForTimeout(100);
            f = await page.evaluate(() => ({ block: (document.getElementById('iz-f-block') || {}).textContent || '', send: document.getElementById('iz-f-send').disabled, title: document.getElementById('iz-f-title').disabled }));
            ok(/already sent 2 stories/.test(f.block) && f.send && f.title, `${w}: Rules: one intern sends at most 2 stories a month — the 3rd form is locked`);
            await page.click('#iz-fx');
            // 3 languages
            await page.evaluate(() => { document.body.classList.add('lang-th-on'); });
            await page.waitForTimeout(80);
            const th = await page.evaluate(() => document.getElementById('iz-card').textContent);
            await page.evaluate(() => { document.body.classList.remove('lang-th-on'); document.body.classList.add('lang-kr-on'); });
            await page.waitForTimeout(80);
            const kr = await page.evaluate(() => document.getElementById('iz-card').textContent);
            await page.evaluate(() => document.body.classList.remove('lang-kr-on'));
            ok(/✍ เขียนหน้าของฉัน/.test(th) && /📖 อ่าน/.test(th) && /เรื่องของฉันเดือนนี้/.test(th) && /✍ 내 페이지 쓰기/.test(kr) && /이번 달 내 이야기/.test(kr), `${w}: the card follows the language switch: TH and KR`);
            ok((await box(page, '#iz-card button')).every(b => b.h >= 44 && b.w >= 44 && b.right <= w), `${w}: card buttons ≥ 44 px and inside the screen`);
            ok(await fits(page, w), `${w}: Home: no side scroll with the card`);
            ok(!errors.length, `${w}: no page errors (${errors.join(' | ').slice(0, 200)})`);
            ok(!net.length && (await page.evaluate(() => window.__award + (window.__storage || 0))) === 0, `${w}: no network, no Beri award, no Storage (${net.slice(0, 2).join(',')})`);
            await ctx.close();
            // sent-back state picture + a member with no group
            const s2 = await open(browser, w, MINT);
            await shot(s2.page, '#iz-card', `zine-sent-back-${w}.png`);
            await s2.ctx.close();
            const pub = await open(browser, w, Object.assign({}, MINT, { group: '' }));
            await pub.page.click('#iz-write'); await pub.page.waitForTimeout(100);
            const pb = await pub.page.evaluate(() => ({ block: (document.getElementById('iz-f-block') || {}).textContent || '', send: document.getElementById('iz-f-send').disabled }));
            ok(/Ask an admin to put you in a group/.test(pb.block) && pb.send, `${w}: no group (Public) → the form says to ask an admin and cannot send (the admin queue has no Public group)`);
            await pub.ctx.close();
        }
    } finally { await browser.close(); }
    console.log('PASS: intern Zine — Home card + New badge, reader (cover · contents jump · numbers · stories · decided · back cover, ‹ › + swipe, ☰ older issues), write + resend within the rules, tick gate, 2 a month, 3 languages, 44 px, 320 / 390 · ' + n + ' checks');
})().catch(e => { console.error('FAIL: ' + e.message); process.exit(1); });
