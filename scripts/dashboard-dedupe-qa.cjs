// V102.804: the admin Dashboard says each thing once (owner 2026-12-24 "UI บางส่วนดูซ้ำซ้อน"). The REAL admin.html over HTTP, network stubbed, made-up data:
// no empty white bar under the tools row, no second LINE count or Patch notes button, the board search only while the board has cards (or a search is typed),
// the fold buttons are an arrow with a name for screen readers, and the full LINE card (digest preview / send) still opens from the quota panel and stays open.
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
        await page.waitForTimeout(250);
        return { page, errs };
    };
    const vis = (page, s) => page.$eval(s, e => !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    try {
        if (SHOT) for (const w of [390, 1280]) {
            const { page } = await open(w); await page.screenshot({ path: path.join(SHOT, `${TAG}-${w}.png`), fullPage: true }); await page.close();
        }
        if (process.env.PUB) return;
        await Promise.all([320, 390, 768, 1280, 1785].map(async w => {
            const { page, errs } = await open(w);
            assert.equal(await vis(page, '#quiz-dash'), false, w + ': no empty bar');
            assert.equal(await vis(page, '#board-tools'), false, w + ': no search for an empty board');
            assert.equal(await page.$eval('#nika-dash-v2', d => (d.innerText.match(/107\/300/g) || []).length), 1, w + ': the LINE count once, on its number card');
            assert.equal(await page.$$eval('#tab-sidequest button', bs => bs.filter(b => b.getClientRects().length && /Patch notes/.test(b.textContent)).map(b => b.id).join()), 'ndv2-patch-fold', w + ': one Patch notes button');
            const folds = await page.$$eval('#nika-dash-v2 [id$="-fold"]', bs => bs.map(b => { const r = b.getBoundingClientRect(), h = b.closest('.ndv2-p-head').querySelector('h2').getBoundingClientRect(); return { name: b.textContent, title: b.title, w: r.width, h: r.height, seen: [...b.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).length, row: Math.abs((r.top + r.bottom) / 2 - (h.top + h.bottom) / 2) }; }));
            assert.deepEqual(folds.map(f => f.name), ['เปิด Up next', 'เปิด ตรวจการแก้โปรไฟล์', 'เปิด สถิติเกม', 'เปิด Patch notes', 'เปิด โควตาข้อความ LINE'], w + ': each arrow has a name');
            for (const f of folds) { assert.ok(f.w >= 44 && f.h >= 43.5 && !f.seen && f.title === 'เปิด', w + ': arrow only, 44 px: ' + JSON.stringify(f)); assert.ok(f.row < 12, w + ': the arrow sits beside the heading: ' + JSON.stringify(f)); }
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, w + ': nothing sticks out sideways');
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
        console.log('PASS: dashboard-dedupe-qa: 320 to 1785 px, no empty bar, one LINE count, one Patch notes button, arrow-only folds, LINE card reachable and stays open, board search follows the cards');
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
