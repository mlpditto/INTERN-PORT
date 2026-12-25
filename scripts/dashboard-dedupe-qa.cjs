// V102.804: the admin Dashboard says each thing once (owner 2026-12-24 "UI บางส่วนดูซ้ำซ้อน"). The REAL admin.html over HTTP, network stubbed, made-up data:
// no empty white bar under the tools row, no second LINE count or Patch notes button, the board search only while the board has cards (or a search is typed),
// the fold buttons are an arrow with a name for screen readers, and the full LINE card (digest preview / send) still opens from the quota panel and stays open.
// V102.806: no heading box above the number cards; today's small date sits in the calendar strip (button, beside ทั้งหมด, or on the bottom edge) and adds no height; the six numbers are named buttons that still jump.
//   SHOT=dir saves before/after pictures · PUB=dir reads another copy of public/ (pictures only)
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const PUB = path.resolve(process.env.PUB || 'public'), SHOT = process.env.SHOT, TAG = process.env.TAG || 'after';
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
// loadData() defines the LINE card code after sign-in; the test runs that same code
const html = fs.readFileSync(path.join(PUB, 'admin.html'), 'utf8'), popCode = html.slice(html.indexOf('window.toggleLineUsagePop = function'), html.indexOf('window.loadLineUsage = async function'));
assert.ok(/addEventListener\('click'/.test(popCode) && /'Escape'/.test(popCode), 'LINE card code found');
const server = http.createServer((q, r) => {
    const f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(PUB) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
    await new Promise(ok => server.listen(0, '127.0.0.1', ok));
    const home = 'http://127.0.0.1:' + server.address().port, browser = await require(process.env.PLAYWRIGHT_MODULE || 'playwright').chromium.launch();
    const open = async (width, used = 107) => {
        const page = await browser.newPage({ viewport: { width, height: 900 } }), errs = [];
        page.on('pageerror', e => { if (!/mermaid|ServiceWorker/i.test(e.message)) errs.push(e.message); });
        await page.route(u => u.origin !== home, r => {
            const u = r.request().url();
            if (/generative-ai/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export class GoogleGenerativeAI{constructor(){}getGenerativeModel(){return {}}} export default {};' });
            return r.fulfill({ status: 200, contentType: /\.css/.test(u) ? 'text/css' : 'text/javascript', body: '' });
        });
        await page.addInitScript(() => { window.firebase = new Proxy(function () {}, { get: () => window.firebase, apply: () => window.firebase }); });
        await page.goto(home + '/admin.html');
        await page.waitForFunction(() => document.readyState === 'complete' && window.nikaDashV2 && window.upNext && typeof drawKanban === 'function');
        page.setDefaultTimeout(8000);
        await page.addStyleTag({ content: '#adminGuideOverlay{display:none!important}' });   // the first-login guide
        await page.addScriptTag({ content: popCode });
        await page.evaluate(used => {
            const now = Date.UTC(2026, 11, 14, 10), DAY = 864e5, at = d => ({ toMillis: () => now - d * DAY });
            // only the Dashboard: whatever covers it before sign-in goes away
            const tab = document.getElementById('tab-sidequest');
            for (let n = tab; n && n !== document.body; n = n.parentElement) { n.style.setProperty('display', n === tab ? 'block' : getComputedStyle(n).display === 'none' ? 'block' : getComputedStyle(n).display); [...n.parentElement.children].forEach(s => { if (s !== n && !/SCRIPT|STYLE|LINK/.test(s.tagName) && s.id !== 'nika-header') s.style.setProperty('display', 'none', 'important'); }); }
            usersData = [{ id: 'u1', nickname: 'เอ' }, { id: 'u2', nickname: 'บี' }];
            window.quizzesData = quizzesData = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, title: 'ควิซตัวอย่าง ' + (i + 1), isActive: false, targetGroup: 'ทดสอบ' }));
            nikaDashV2._setTestClock(now);
            nikaDashV2._setTestData({
                drafts: Array.from({ length: 35 }, (_, i) => ({ id: 'd' + i, title: 'ร่างตัวอย่าง ' + (i + 1) })), reviewedMap: {}, pendingQuizzes: [], zineIssues: [],
                profileLogs: Array.from({ length: 10 }, (_, i) => ({ id: 'l' + i, at: at(i + 0.1), userId: 'u' + i, targetName: 'ผู้ทดสอบ ' + (i + 1), editorType: 'unknown', editorName: '', suspicious: true, reasons: ['unauthenticated'], changes: [{ field: 'nickName', before: 'ก', after: 'ข' }] })),
                plays: [{ userId: 'u1', game: 'count', sec: 144, rounds: [144], endedAt: now - 1000 }],
                notesJson: { count: { v: 'v2.4', notes: [{ date: '2026-12-12', v: 'v2.4', title: 'ตัวอย่าง', th: 'ข้อความตัวอย่าง', pr: 1 }] } },
                lineQuota: { shown: used, cap: 300, total: used, apiFresh: true, api: { limit: 300, used, tier: used >= 240 ? 'watch' : 'ok' }, byTag: { notifyQuizDigest: 90 }, month: '2026-12' }
            });
            const n = document.getElementById('line-usage-chip-n'); n.textContent = used + '/300';
            document.getElementById('upnext-card').hidden = false;      // up-next.js shows its own (covered) card when there are topics: this made the empty bar
            // as on the live page: a chip or card with nothing in it is hidden (its own code does that once data has loaded)
            document.querySelectorAll('.stat-chips .stat-badge').forEach(c => { c.style.display = 'none'; });
            document.querySelectorAll('#tab-sidequest details').forEach(c => { if (!c.closest('#nika-dash-v2')) c.style.display = 'none'; });
            window.loadLineUsage = async () => { document.getElementById('line-usage-panel').style.display = 'block'; };
            sideQuestsCache = {}; reflectiveLogsCache = []; drawKanban(); window.scrollTo(0, 0);
        }, used);
        // the calendar strip as after sign-in: its own loader, with the lists kept in the app and no database
        await page.evaluate(async () => {
            const y = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()).slice(0, 4), th = (await (await fetch('th-holidays.json')).json()).years;
            db = { collection: () => ({ get: async () => ({ docs: [{ id: 'TH_' + y, data: () => ({ items: th[y] || Object.values(th)[0] }) }] }) }) };
            await Holidays.boot();
        });
        await page.waitForTimeout(250);
        return { page, errs };
    };
    const vis = (page, s) => page.$eval(s, e => !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    // today in Bangkok, written the way the page writes it
    const today = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Bangkok', weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value]));
        return `${{ Sun: 'อา.', Mon: 'จ.', Tue: 'อ.', Wed: 'พ.', Thu: 'พฤ.', Fri: 'ศ.', Sat: 'ส.' }[p.weekday]} ${p.day} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][p.month - 1]} ${String(+p.year + 543).slice(-2)}`; };
    try {
        if (SHOT) for (const w of (process.env.W || '320,390,768,1024,1280').split(',').map(Number)) for (const dark of [false, true]) {
            const { page } = await open(w); if (dark) await page.evaluate(() => document.body.classList.add('dark-mode')); await page.waitForTimeout(400);
            await page.screenshot({ path: path.join(SHOT, `${TAG}-${w}${dark ? '-dark' : ''}.png`) });
            console.log(TAG, w, dark ? 'dark' : 'light', JSON.stringify(await page.evaluate(() => { const b = s => { const e = document.querySelector(s); return e && Math.round(e.getBoundingClientRect().height); }, t = Math.round(document.querySelector('.ndv2-metric').getBoundingClientRect().top + scrollY); return { firstCardTop: t, cardsEnd: Math.round(document.querySelector('#ndv2-metrics').getBoundingClientRect().bottom + scrollY), strip: b('#hol-strip'), page: document.documentElement.scrollHeight }; }))); await page.close();
        }
        if (process.env.PUB) return;
        await Promise.all([320, 360, 390, 430, 600, 768, 1024, 1280, 1785].map(async w => {
            const { page, errs } = await open(w);
            assert.equal(await vis(page, '#quiz-dash'), false, w + ': no empty bar');
            assert.equal(await vis(page, '#board-tools'), false, w + ': no search for an empty board');
            assert.equal(await page.$eval('#nika-dash-v2', d => (d.innerText.match(/107\/300/g) || []).length), 1, w + ': the LINE count once, on its number card');
            assert.equal(await page.$$eval('#tab-sidequest button', bs => bs.filter(b => b.getClientRects().length && /Patch notes/.test(b.textContent)).map(b => b.id).join()), 'ndv2-patch-fold', w + ': one Patch notes button');
            const folds = await page.$$eval('#nika-dash-v2 [id$="-fold"]', bs => bs.map(b => { const r = b.getBoundingClientRect(), h = b.closest('.ndv2-p-head').querySelector('h2').getBoundingClientRect(); return { name: b.textContent, title: b.title, w: r.width, h: r.height, seen: [...b.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).length, row: Math.abs((r.top + r.bottom) / 2 - (h.top + h.bottom) / 2) }; }));
            assert.deepEqual(folds.map(f => f.name), ['เปิด Up next', 'เปิด ตรวจการแก้โปรไฟล์', 'เปิด สถิติเกม', 'เปิด Patch notes', 'เปิด โควตาข้อความ LINE'], w + ': each arrow has a name');
            for (const f of folds) { assert.ok(f.w >= 44 && f.h >= 43.5 && !f.seen && f.title === 'เปิด', w + ': arrow only, 44 px: ' + JSON.stringify(f)); assert.ok(f.row < 12, w + ': the arrow sits beside the heading: ' + JSON.stringify(f)); }
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, w + ': nothing sticks out sideways');
            // V102.806: the six numbers come first, the box above them is gone, today's date is on the calendar button
            const head = await page.evaluate(() => {
                const c = document.querySelector('#nika-dash-v2'), m = [...document.querySelectorAll('.ndv2-metric')], cal = document.querySelector('.hol-calbtn'), d = document.querySelector('#hol-strip .hol-today'), strip = document.getElementById('hol-strip'), h = () => strip.getBoundingClientRect().height;
                const out = { old: /ภาพรวม Nika วันนี้|กดตัวเลขเพื่อ/.test(c.innerText) || !!c.querySelector('.ndv2-hello,#ndv2-today-label'), h1: c.querySelectorAll('h1').length, first: document.querySelector('.ndv2-main').firstElementChild.contains(m[0]), region: m[0].closest('section').getAttribute('aria-label'),
                    cards: m.map(b => [b.tagName, b.disabled, b.innerText.replace(/\s+/g, ' ').trim(), b.getBoundingClientRect().height >= 44]), date: d.textContent, name: cal.getAttribute('aria-label'), small: parseFloat(getComputedStyle(d).fontSize), btn: cal.getBoundingClientRect().height, wide: cal.scrollWidth > cal.clientWidth + 1, h: h() };
                d.style.display = 'none'; out.without = h(); d.style.display = ''; return out;
            });
            assert.deepEqual([head.old, head.h1, head.first, head.region], [false, 0, true, 'ภาพรวมวันนี้'], w + ': the number cards are first, with no box above them');
            assert.equal(head.cards.length, 6, w + ': six numbers'); for (const c of head.cards) assert.ok(c[0] === 'BUTTON' && !c[1] && /[ก-๙A-Z]/.test(c[2]) && c[3], w + ': a named button: ' + c);
            assert.equal(head.date, today(), w + ': today in the calendar strip'); assert.ok(head.name.includes(today()) && head.name.startsWith('ปฏิทิน') && head.small <= 12.5 && !head.wide, w + ': small, whole and read aloud: ' + JSON.stringify(head));
            assert.equal(head.h, head.without, w + ': the date adds no height to the strip');
            // other days: no pill, one long pill, several pills, a birthday month; the strip is never taller than without the date
            const grew = await page.evaluate(async w => {
                const S = Holidays._S, keep = S.saved, t = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()), day = n => new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), bad = [], where = {};
                for (const names of [[], ['Tet'], ['A day with a rather long holiday name'], ['One Day', 'Two Day'], ['One', 'Two', 'Three', 'Four'], ['Substitute day for something', 'B', 'C']]) {
                    S.saved = { TH_1: names.map((en, i) => ({ d: day(i * 3 + 1), en, local: '' })) }; Holidays.renderStrip(); await new Promise(r => requestAnimationFrame(r));
                    const s = document.getElementById('hol-strip'), d = s.querySelector('.hol-today'), a = s.offsetHeight; where[d.parentElement.id || d.parentElement.className] = 1; d.style.display = 'none'; const b = s.offsetHeight; d.style.display = ''; if (a !== b) bad.push([names.length, a, b]);
                    const r = d.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || [...s.querySelectorAll('.hol-pill,.hol-all-btn,.hol-kinds button,.hol-summary')].some(x => { const q = x.getBoundingClientRect(); return q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 2 && q.bottom > r.top + 2; })) bad.push([names.length, 'covered']);
                }
                S.saved = keep; Holidays.renderStrip(); return { bad, where: Object.keys(where) };
            }, w);
            if (process.env.SHOW) console.log(w, JSON.stringify(grew));
            assert.deepEqual(grew.bad, [], w + ': the date adds no height on other days either');
            // EN, KO and TH: the switch hides nothing here, all six names, the numbers and the date stay
            const seen = () => page.evaluate(() => [...document.querySelectorAll('.ndv2-metric'), document.querySelector('.hol-today')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join('|')), modes = [], base = await seen();
            for (let i = 0; i < 3; i++) { await page.evaluate(() => cycleLang()); await page.waitForTimeout(60); modes.push(await page.textContent('#lang-toggle-cycle')); assert.equal(await seen(), base, w + ': same cards and date in ' + modes[i]); }
            assert.equal(new Set(modes).size, 3, w + ': three languages tried: ' + modes);
            for (const dark of [false, true]) {
                const ratio = await page.evaluate(dark => {
                    document.body.classList.toggle('dark-mode', dark); const e = document.querySelector('.hol-today'), rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(Number), lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
                    const btn = e.closest('button') || document.getElementById('hol-strip'); btn.style.transition = 'none'; const a = lum(rgb(getComputedStyle(e).color)), b = lum(rgb(getComputedStyle(btn).backgroundColor)); document.body.classList.remove('dark-mode'); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
                }, dark);
                assert.ok(ratio >= 4.5, w + (dark ? ' dark' : ' light') + ': the date is easy to read: ' + ratio.toFixed(2));
            }
            // every number still leads to its own place: it opens a closed part, or the page moves
            for (let i = 0; i < 6; i++) {
                const went = await page.evaluate(async i => { const f = window.scrollTo, g = Element.prototype.scrollIntoView; let n = 0; window.scrollTo = () => { n++; }; Element.prototype.scrollIntoView = function () { n++; }; document.querySelectorAll('.ndv2-metric')[i].click(); await new Promise(r => setTimeout(r, 200)); window.scrollTo = f; Element.prototype.scrollIntoView = g; return n; }, i);
                assert.ok(went > 0, w + ': number ' + (i + 1) + ' still jumps');
            }
            await page.evaluate(() => { document.querySelectorAll('#nika-dash-v2 [id$="-fold"]').forEach(b => { if (b.getAttribute('aria-expanded') === 'true') b.click(); }); window.scrollTo(0, 0); });
            await page.click('#ndv2-patch-fold');
            assert.deepEqual(await page.$eval('#ndv2-patch-fold', b => [b.textContent, b.title, b.getAttribute('aria-expanded'), getComputedStyle(b.querySelector('.ndv2-chev')).transform !== 'none']), ['พับ Patch notes', 'พับ', 'true', true], w + ': open = the arrow turns');
            // the number card leads to the panel, the panel to the full card, and that card stays open
            await page.click('.ndv2-metric:last-child');
            assert.equal(await vis(page, '#ndv2-quota-body'), true, w + ': the LINE number opens its panel');
            await page.click('#ndv2-quota-digest-btn');
            assert.equal(await vis(page, '#line-digest-preview-btn'), true, w + ': digest preview / send is still reachable');
            await page.click('#line-usage-panel'); assert.equal(await vis(page, '#line-usage-pop'), true, w + ': a tap inside keeps it');
            await page.keyboard.press('Escape'); assert.equal(await vis(page, '#line-usage-pop'), false, w + ': Esc closes it');
            // the search comes back with the first card and stays while a search is typed
            await page.evaluate(() => { sideQuestsCache = { t1: { title: 'งานตัวอย่าง', status: 'Backlog' } }; drawKanban(); });
            assert.equal(await vis(page, '#board-search'), true, w + ': a card on the board brings the search back');
            assert.ok(await page.$eval('#board-search', e => e.getBoundingClientRect().height >= 43.5 && !!e.getAttribute('aria-label')), w + ': search is 44 px and named');
            await page.fill('#board-search', 'ไม่มีคำนี้'); await page.evaluate(() => filterBoard());
            assert.equal(await vis(page, '#board-search'), true, w + ': no hit keeps the search, so it can be cleared');
            assert.equal(await vis(page, '#line-usage-chip'), false, w + ': no second LINE count');
            // live quizzes still show in the same box
            await page.evaluate(() => { const q = document.getElementById('qmx-card'); q.hidden = false; q.textContent = 'ควิซที่เปิดอยู่'; });
            assert.equal(await vis(page, '#quiz-dash'), true, w + ': the Live quizzes card still shows');
            // without Hybrid V2 the old chip is the way in
            await page.evaluate(() => document.getElementById('tab-sidequest').classList.remove('ndv2-on'));
            assert.equal(await vis(page, '#line-usage-chip'), true, w + ': the chip is the fallback when V2 is not on');
            assert.deepEqual(errs, []); await page.close();
        }));
        const { page } = await open(1280, 246);
        assert.equal(await page.textContent('#ndv2-quota-sum'), '⚠️ 246/300 (82%)'); assert.equal(await vis(page, '#ndv2-quota-sum'), true, 'from 80 % the folded head warns');
        console.log('PASS: dashboard-dedupe-qa: number cards first, date in the calendar strip without added height; 320 to 1785 px, no empty bar, one LINE count, one Patch notes button, arrow-only folds, LINE card reachable and stays open, board search follows the cards');
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
