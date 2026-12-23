// 📰 Intern Zine — admin side (V102.745, wide PC + EN-only lang-no-toggle V102.749).
// The pure helpers are cut out of public/admin.html and run for real: the group key,
// the Bangkok month edges, and the numbers computation (docs/features/intern-zine.md:
// counts per month, ▲/▼, top 4, no per-person score).
// Plus presence checks: the tab, lang-no-toggle guard, the switchTab hook, the publish
// snapshot + readers[], the title ?v= pins, and Playwright browser checks for EN-only
// Thai label survival (with real lang-toggle.js) and responsive 2-col layout (320/390/1440/1920px).
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8').replace(/\r\n/g, '\n');

function cut(name) {
    const start = html.indexOf('function ' + name + '(');
    assert.ok(start > 0, name + ' found');
    let depth = 0, k = html.indexOf('{', start);
    for (; k < html.length; k++) { if (html[k] === '{') depth++; else if (html[k] === '}') { depth--; if (!depth) break; } }
    return html.slice(start, k + 1);
}
const ctx = vm.createContext({});
vm.runInContext(cut('zineGroupKey') + '\n' + cut('zineMonthEdges') + '\n' + cut('zineComputeNumbers'), ctx);
const key = s => ctx.zineGroupKey(s);
const edges = m => JSON.parse(JSON.stringify(ctx.zineMonthEdges(m)));
const nums = (p, ids, m) => JSON.parse(JSON.stringify(ctx.zineComputeNumbers(p, ids, m)));

// 1 · group key = trim().toUpperCase(), 'Public' when empty — same as the User Hub counts
assert.equal(key(' รุ่น2569/2 '), 'รุ่น2569/2');
assert.equal(key('alpha team'), 'ALPHA TEAM');
assert.equal(key(null), 'PUBLIC');
assert.equal(key('  '), '');   // whitespace-only trims to empty, not PUBLIC — matches (u.group || 'Public') upstream

// 2 · month edges are Bangkok (UTC+7), in ms like game_plays.endedAt
const HOUR = 3600 * 1000;
const e = edges('2026-12');
assert.equal(e.start, Date.UTC(2026, 11, 1) - 7 * HOUR, 'Dec starts 1 Dec 00:00 BKK');
assert.equal(e.end, Date.UTC(2027, 0, 1) - 7 * HOUR, 'Dec ends 1 Jan 00:00 BKK');
assert.equal(e.prevStart, Date.UTC(2026, 10, 1) - 7 * HOUR);
assert.equal(e.prevEnd, e.start, 'prev month ends where this one starts');
const ja = edges('2027-01');
assert.equal(ja.prevStart, Date.UTC(2026, 11, 1) - 7 * HOUR, 'January looks back across the year edge');

// 3 · the doc's "what usually lies": a play after 17:00 UTC on the last day belongs to the NEXT Bangkok month
const nov30_1730utc = Date.UTC(2026, 10, 30, 17, 30);   // = 1 Dec 00:30 BKK → December
const nov30_1630utc = Date.UTC(2026, 10, 30, 16, 30);   // = 30 Nov 23:30 BKK → November
const members = ['u1', 'u2', 'u3'];
const plays = [
    { userId: 'u1', game: 'signal', mode: 'bot-hard', win: 'w', endedAt: nov30_1730utc },
    { userId: 'u1', game: 'signal', mode: 'bot-hard', win: 'l', endedAt: nov30_1730utc + HOUR },
    { userId: 'u2', game: 'house', mode: 'easy', win: 'w', endedAt: nov30_1730utc + 2 * HOUR },
    { userId: 'u2', game: 'signal', mode: 'HARD', win: 'w', endedAt: nov30_1730utc + 3 * HOUR },
    { userId: 'u9', game: 'signal', mode: 'bot-hard', win: 'w', endedAt: nov30_1730utc + 4 * HOUR },   // not a member: out
    { userId: 'u3', game: 'midnight', mode: 'bot-hard', win: 'w', endedAt: nov30_1630utc },            // November
    { userId: 'u3', game: 'midnight', mode: 'bot-hard', win: 'w', endedAt: nov30_1630utc - HOUR },     // November
    { userId: 'u1', game: 'house', mode: '', win: null, endedAt: 'bad' },                              // no endedAt number: out
];
const n = nums(plays, members, '2026-12');
assert.equal(n.plays, 4, 'December plays: members only, Bangkok edge (got ' + n.plays + ')');
assert.equal(n.prevPlays, 2, 'November plays');
assert.equal(n.members, 2, 'distinct members who played in December (u1, u2)');
assert.equal(n.membersTotal, 3);
assert.equal(n.winsHard, 2, 'hard wins: win===w AND /hard/i on mode (easy win and hard loss do not count)');
assert.equal(n.prevWinsHard, 2);
assert.deepEqual(n.top, [{ g: 'signal', n: 3 }, { g: 'house', n: 1 }], 'top games sorted by plays');
assert.ok(!JSON.stringify(n).includes('score'), 'no per-person score anywhere in numbers');

// top is capped at 4
const many = ['a', 'b', 'c', 'd', 'e', 'f'].map((g, i) => ({ userId: 'u1', game: g, mode: '', win: null, endedAt: e.start + i }));
assert.equal(nums(many, ['u1'], '2026-12').top.length, 4, 'top 4 games only');

// 4 · the page: tab button + badge, the content div (with lang-no-toggle), the switchTab hook
assert.ok(html.includes("switchTab('tab-zine')"), 'tab button wired');
assert.ok(html.includes('id="zine-pending-badge"'), 'pending badge span');
assert.ok(html.includes('id="tab-zine"'), 'tab content div');
assert.ok(/<div id="tab-zine"[^>]*\blang-no-toggle\b/.test(html), '#tab-zine carries lang-no-toggle so EN-only mode keeps Thai labels visible');
assert.ok(/id === 'tab-zine'/.test(html), 'switchTab loads the zine tab');
assert.ok(/#tab-zine\s+\.zn-shell\s*\{[^}]*max-width\s*:\s*1520px/.test(html), '#tab-zine .zn-shell expands max-width to 1520px');
assert.ok(/@media\s*\(min-width:\s*1100px\)\s*\{\s*#tab-zine\s+\.zn-grid\s*\{[^}]*grid-template-columns/.test(html), '#tab-zine .zn-grid switches to 2 columns at >=1100px');

// 5 · publish freezes: the snapshot block writes stories (with userId, not uid), numbers and readers[]
const pub = html.slice(html.indexOf('window.zineSaveIssue'), html.indexOf('window.zineUnpublish'));
assert.ok(pub.includes('data.stories ='), 'publish copies stories into the issue');
assert.ok(pub.includes('userId: s.userId'), 'story snapshot carries userId (rules change cf254781: no uid field)');
assert.ok(!/\buid: s\.uid\b/.test(pub), 'no stale uid field');
assert.ok(pub.includes('data.numbers = await fetchNumbers()'), 'publish freezes numbers');
assert.ok(pub.includes('data.readers = memberIdsOf'), 'publish writes readers[] for the rules');
assert.ok(html.includes('window.zineRefreshReaders'), 'refresh-readers exists for members who join after publish');
assert.ok(pub.includes("s.status === 'approved'"), 'only approved stories enter the issue');

// 6 · versions: the title and the three pinned scripts agree
const title = (html.match(/<title>[^<]*(V\d+\.\d+)[^<]*<\/title>/) || [])[1];
assert.ok(title, 'title has a version');
['game-admin.js', 'game-top-rank.js', 'profile-log-admin.js'].forEach(f => {
    const m = html.match(new RegExp(f.replace('.', '\\.') + '\\?v=(V\\d+\\.\\d+)'));
    assert.ok(m && m[1] === title, f + ' ?v= equals the title version (' + (m && m[1]) + ' vs ' + title + ')');
});

// 7 · Playwright browser check: EN-only Thai label survival (real lang-toggle.js) + 2-column wide layout & mobile
(async () => {
    const firstStyle = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
    const tabDiv = html.match(/<div id="tab-zine"[^>]*><\/div>/)[0];
    const zineMarker = '// 📰 INTERN ZINE — admin side';
    const zStart = html.indexOf(zineMarker);
    assert.ok(zStart > 0, 'Intern Zine script block found');
    const zScript = html.slice(zStart, html.indexOf('</script>', zStart));

    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        const errs = [];
        page.on('pageerror', err => errs.push(err.message));
        await page.goto(url.pathToFileURL(path.join(__dirname, '..', 'public', 'lang-toggle.js')).href);
        await page.evaluate(() => { localStorage.setItem('uiLangTH', '0'); localStorage.setItem('uiLangKR', '0'); });
        await page.setContent(`<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{--bg-body:#f1f5f9;--bg-card:#fff;--text-main:#1e293b;--border-color:#e2e8f0}body{margin:0;background:var(--bg-body);font-family:sans-serif}input,select,textarea{width:100%;padding:10px;margin-bottom:10px;box-sizing:border-box}${firstStyle}</style></head><body>${tabDiv.replace('class="tab-content', 'class="tab-content active')}</body></html>`);
        await page.evaluate(() => {
            window.escapeHtml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            window.showToast = () => {};
            window.usersData = [
                { id: 'u1', group: 'CP200', displayName: 'ฟ้า' },
                { id: 'u2', group: 'CP200', displayName: 'บีม' },
                { id: 'u3', group: 'R2569', displayName: 'ต้น' },
            ];
            const stories = [
                { id: 's1', status: 'pending', category: 'case', title: 'เคสลดกรดช่วงเย็น', body: 'คุยกับคนไข้เรื่องเวลาทานยา PPI ก่อนอาหาร 30 นาที', quote: 'เข้าใจง่ายขึ้นมากค่ะ', learned: ['เน้นก่อนอาหารเช้า'], displayName: 'ฟ้า', site: 'สาขาหลัก', week: 3, createdAt: { toMillis: () => 1000 } },
                { id: 's2', status: 'approved', category: 'tip', title: 'จัดโซนยาเย็นให้หยิบไว', body: 'แยกป้ายสีตามหมวดอาการ ช่วยลดเวลาค้นหาช่วงคนไข้เยอะ', displayName: 'บีม', site: 'สาขาหลัก', week: 4, createdAt: { toMillis: () => 2000 } },
            ];
            const issue = { no: 13, headline: 'ศัพท์ร้านยา 3 ภาษา', why: 'รุ่นช่วยกันทวนเคสก่อนเวรบ่าย', deadline: '2026-12-28', decided: { title: 'ติดป้ายสีหมวดยา', pairs: [{ label: 'เวลาหายา', before: '45 วิ', after: '15 วิ' }], note: 'ลองครบ 2 สัปดาห์' }, storyIds: ['s2'], published: false };
            const qWrap = docs => ({ where: () => qWrap(docs), get: () => Promise.resolve({ docs: docs.map(d => ({ id: d.id || 'iss1', data: () => d })), size: docs.length }) });
            window.db = {
                collection: name => name === 'zine_stories' ? qWrap(stories) : qWrap([issue])
            };
        });
        await page.addScriptTag({ path: path.join(__dirname, '..', 'public', 'lang-toggle.js') });
        await page.addScriptTag({ content: zScript });
        await page.evaluate(() => window.renderZineAdmin());
        await page.waitForSelector('#tab-zine .zn-builder');
        await page.waitForTimeout(250);

        // 7a · EN-only mode: Thai labels and buttons survive untouched (no broken ')' leftovers)
        assert.equal(await page.evaluate(() => document.body.classList.contains('lang-th-on')), false, 'page runs in EN-only default mode');
        assert.equal(await page.$$eval('#tab-zine .lang-th', els => els.length), 0, 'zero .lang-th wrappers inside #tab-zine');
        const visibleText = await page.$eval('#tab-zine', el => el.innerText);
        for (const phrase of [
            '📥 คิวเรื่องเล่า · 2 เรื่อง (⏳ 1)',
            'ฉบับที่ (เลข)',
            'ปิดรับเรื่องฉบับหน้า',
            'พาดหัวปก (สั้น ๆ)',
            'ทำไมเพิ่ม/ลด (บรรทัดเดียว ไม่บังคับ)',
            '✅ We decided (ไม่บังคับ — เว้นว่าง = ไม่มีหน้านี้)',
            '📖 เรื่องในฉบับ (เฉพาะที่ ✅ อนุมัติแล้ว · 0–8 เรื่อง)',
            '🔢 คำนวณตัวเลขของรุ่น',
            '💾 บันทึกร่าง',
            '✅ อนุมัติ',
        ]) {
            assert.ok(visibleText.includes(phrase), 'EN-only visible text includes: ' + phrase);
        }

        // Negative control: removing lang-no-toggle reproduces the old Thai-stripping bug
        await page.evaluate(() => {
            document.getElementById('tab-zine').classList.remove('lang-no-toggle');
            return window.renderZineAdmin();
        });
        await page.waitForTimeout(250);
        assert.ok(await page.$$eval('#tab-zine .lang-th', els => els.length) > 0, 'proof guard matters: without lang-no-toggle, lang-toggle.js wraps Thai runs');
        assert.equal((await page.$eval('#tab-zine', el => el.innerText)).includes('พาดหัวปก'), false, 'without lang-no-toggle, Thai label is hidden in EN-only mode');
        await page.evaluate(() => {
            document.getElementById('tab-zine').classList.add('lang-no-toggle');
            return window.renderZineAdmin();
        });
        await page.waitForTimeout(250);
        assert.equal(await page.$$eval('#tab-zine .lang-th', els => els.length), 0, 'restored lang-no-toggle keeps zero .lang-th wrappers');

        // 7b · Responsive layout checks at 1920, 1440, 390, 320
        const measure = () => page.evaluate(() => {
            const shell = document.querySelector('#tab-zine .zn-shell').getBoundingClientRect();
            const q = document.querySelector('#tab-zine .zn-queue').getBoundingClientRect();
            const b = document.querySelector('#tab-zine .zn-builder').getBoundingClientRect();
            const m = document.querySelector('#zine-month').getBoundingClientRect();
            return {
                vw: window.innerWidth,
                overflow: document.documentElement.scrollWidth - window.innerWidth,
                shellW: Math.round(shell.width),
                q: { left: Math.round(q.left), right: Math.round(q.right), top: Math.round(q.top), bottom: Math.round(q.bottom), width: Math.round(q.width) },
                b: { left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), bottom: Math.round(b.bottom), width: Math.round(b.width) },
                monthW: Math.round(m.width),
            };
        });

        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.waitForTimeout(80);
        const r1920 = await measure();
        assert.ok(r1920.overflow <= 1, '1920px zero horizontal overflow: ' + r1920.overflow);
        assert.ok(r1920.shellW > 1300 && r1920.shellW <= 1520, '1920px shell width expanded up to 1520px: ' + r1920.shellW);
        assert.ok(r1920.b.left >= r1920.q.right && Math.abs(r1920.b.top - r1920.q.top) <= 4, '1920px 2-column side-by-side');
        assert.ok(r1920.monthW < 300, '1920px month picker stays compact: ' + r1920.monthW);

        await page.setViewportSize({ width: 1440, height: 900 });
        await page.waitForTimeout(80);
        const r1440 = await measure();
        assert.ok(r1440.overflow <= 1, '1440px zero horizontal overflow: ' + r1440.overflow);
        assert.ok(r1440.shellW > 1100 && r1440.shellW <= 1440, '1440px shell uses available width: ' + r1440.shellW);
        assert.ok(r1440.b.left >= r1440.q.right && Math.abs(r1440.b.top - r1440.q.top) <= 4, '1440px 2-column side-by-side');

        for (const vw of [390, 320]) {
            await page.setViewportSize({ width: vw, height: 844 });
            await page.waitForTimeout(80);
            const rm = await measure();
            assert.ok(rm.overflow <= 1, vw + 'px zero horizontal overflow: ' + rm.overflow);
            assert.ok(rm.b.top >= rm.q.bottom, vw + 'px stacks into 1 column (builder below queue)');
        }

        assert.deepEqual(errs, [], 'zero pageerrors in Zine browser QA');
        console.log('zine-admin-qa: all checks passed ·', title, '· EN-only OK · 1920w=' + r1920.shellW + 'px (2-col) · 1440w=' + r1440.shellW + 'px (2-col) · 390/320px (1-col)');
    } finally {
        await browser.close();
    }
})().catch(err => { console.error(err); process.exit(1); });
