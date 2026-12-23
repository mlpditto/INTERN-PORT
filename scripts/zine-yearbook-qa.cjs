// 🎓 Intern Zine — Yearbook (ทำเนียบรุ่นรายปี) admin builder + reader preview + A4 PDF [V102.751; V102.759 roster rows + wording].
// The real public/nika-zine-yearbook.js runs in a vm for the pure helpers (year match incl. finished
// isIgnored members, name rule customName > displayName > nickname, real name never used, privacy allowlist, readers scopes),
// then in Chromium: the builder inside #tab-zine (EN-only lang-no-toggle, 320/390/1440/1920px, no sideways
// overflow), the reader document (initials fallback, group filter, search) and a real A4 PDF via page.pdf().
// All people here are made up. Set YEARBOOK_PREVIEW_OUT=<dir> to also save the preview PNGs and the PDF.
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const ROOT = path.join(__dirname, '..');
const jsPath = path.join(ROOT, 'public', 'nika-zine-yearbook.js');
const cssPath = path.join(ROOT, 'public', 'nika-zine-yearbook.css');
const js = fs.readFileSync(jsPath, 'utf8');
const html = fs.readFileSync(path.join(ROOT, 'public', 'admin.html'), 'utf8').replace(/\r\n/g, '\n');
const OUT = process.env.YEARBOOK_PREVIEW_OUT || '';

// ── made-up members (no real person) ──
const svgAvatar = (bg, fg, ch) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="' + bg + '"/><stop offset="1" stop-color="' + fg + '"/></linearGradient></defs>' +
    '<rect width="96" height="96" fill="url(#g)"/><circle cx="48" cy="38" r="18" fill="#fff" opacity=".85"/>' +
    '<rect x="18" y="62" width="60" height="40" rx="30" fill="#fff" opacity=".85"/>' +
    '<text x="48" y="44" font-size="16" text-anchor="middle" fill="' + fg + '" font-family="sans-serif">' + ch + '</text></svg>');
const BROKEN = 'data:image/png;base64,AAAA';   // decodes to nothing → onerror → initials fallback
const MS2026 = Date.UTC(2026, 2, 1);
const MS2025 = Date.UTC(2025, 5, 1);
const FAKE_PII = { phone: '0812345678', email: 'fake.person@example.com', birthday: '2003-01-02', address: '99 ถนนตัวอย่าง', addressIdCard: '88 หมู่ตัวอย่าง', licenseId: 'ภ.99999' };
const people = [
    ['u01', 'INTERN', 'กานต์ ตัวอย่างดี', 'กานต์', 'RSU', '2026-01-05', '2026-03-28', false, 0],
    ['u02', 'INTERN', 'ปุณณ์ สมมติชัย', 'ปุณ', 'CU', '2026-05-01', '2026-07-31', true, 1],
    ['u03', 'EXTERN', 'มายด์ ลองระบบ', 'มายด์', 'BUU', '2026-02-01', '2026-03-31', true, 2],
    ['u04', 'EXTERN', 'ภูมิ ทดสอบสุข', 'ภูมิ', 'RSU', '2026-06-01', '2026-07-31', true, 3],
    ['u05', 'EXTERN', 'ฟ้าใส ตัวอย่างงาม', '', 'BUU', '2026-08-03', '2026-09-30', false, -1],
    ['u06', 'EXTERN', 'ต้นกล้า สมมติวงศ์', 'กล้า', 'CU', '2026-10-01', '2026-11-30', true, 4],
    ['u07', 'JUNIOR', 'ใบเตย ทดลองดี', 'เตย', 'RSU', '2026-04-01', '2026-04-30', true, 5],
    ['u08', 'JUNIOR', 'ข้าวหอม ตัวอย่างใจ', 'หอม', '', '2026-11-01', '2026-12-31', false, 6],
    ['u09', 'PHARMACISTS', 'ภญ.พิมพ์ ผู้ดูแลสมมติ', 'พี่พิมพ์', '', '', '', false, 7],
    ['u10', 'PHARMACISTS', 'ภก.ธาม ทดสอบเภสัช', 'พี่ธาม', '', '', '', false, 8],
    ['u11', 'CONTENT CREATOR', 'มิว คอนเทนต์ตัวอย่าง', 'มิว', 'RSU', '2026-07-01', '2026-08-31', true, 9],
    ['u12', '', 'ทดสอบ บัญชีสาธารณะ', '', '', '', '', false, 10],
];
const PAL = [['#fde68a', '#f97316'], ['#c7d2fe', '#4f46e5'], ['#a7f3d0', '#0d9488'], ['#fbcfe8', '#db2777'], ['#ddd6fe', '#7c3aed'], ['#bae6fd', '#0284c7'], ['#fed7aa', '#ea580c'], ['#e9d5ff', '#9333ea'], ['#bbf7d0', '#16a34a'], ['#fecaca', '#dc2626'], ['#e2e8f0', '#475569']];
const users = people.map(([id, group, fullName, nick, inst, s, e, ign, pal]) => Object.assign({
    id, group, fullName, nickName: nick, displayName: 'LINE-' + id, university: inst, startDate: s, endDate: e,
    isIgnored: ign, createdAt: MS2026 + Number(id.slice(1)) * 86400000,
    pictureUrl: pal < 0 ? BROKEN : svgAvatar(PAL[pal][0], PAL[pal][1], ''),
}, FAKE_PII));
users.push({ id: 'u99', group: 'EXTERN', fullName: 'ปีก่อน ไม่ควรติด', createdAt: MS2025, startDate: '2025-06-01', endDate: '2025-07-31', isIgnored: true });

// ── 1 · pure helpers, run from the real file ──
const ctx = vm.createContext({ window: {}, console });
vm.runInContext(js, ctx);
const Y = ctx.window.NikaZineYearbook;
assert.ok(Y && typeof Y.render === 'function', 'NikaZineYearbook exported');

assert.equal(Y.toYearBkk(Date.UTC(2025, 11, 31, 17, 30)), 2026, '31 Dec 17:30 UTC is already 2026 in Bangkok');
assert.equal(Y.toYearBkk('2569-03-01'), 2026, 'Buddhist-era date string maps to CE');
assert.equal(Y.toYearBkk({ seconds: Date.UTC(2026, 0, 2) / 1000 }), 2026, 'Firestore {seconds}');
assert.ok(Y.userMatchesYear({ startDate: '2025-11-01', endDate: '2027-01-31' }, 2026), 'a period spanning the year matches');

const roster = Y.buildRoster(users, 2026, null);
assert.equal(roster.length, 12, '12 members of 2026 (the 2025 one stays out)');
assert.ok(!roster.some(e => e.userId === 'u99'), '2025 member excluded');
assert.equal(roster.filter(e => e.isIgnored).length, 6, 'finished members (isIgnored) are in the roster');
const selectedIds = rows => rows.filter(e => e.included).map(e => e.userId).sort().join();
assert.equal(selectedIds(roster), 'u01,u02,u03,u04,u05,u06,u07,u08', 'new book: only INTERN, EXTERN and JUNIOR start checked');
const saved = { entries: [{ userId: 'u01', included: false }, { userId: 'u09', included: true }],
    memberOverrides: { u01: { included: true }, u12: { included: true }, u03: { included: false } } };
assert.equal(selectedIds(Y.buildRoster(users, 2026, saved)), 'u01,u09,u12', 'saved switches win and a saved book gains no extra members');
assert.equal(selectedIds(Y.buildRoster(users, 2026, { entries: [] })), '', 'a saved empty book stays empty');
roster.forEach(e => { e.included = true; });   // the admin has everyone's OK: the rest of the checks run on a full book
assert.deepEqual([...new Set(roster.map(e => e.group))], ['INTERN', 'EXTERN', 'JUNIOR', 'PHARMACISTS', 'CONTENT CREATOR', 'PUBLIC'], 'chapter order, empty group → PUBLIC last');
// V102.769 timeline: inside a chapter the training start month runs upward, no start month last (not Active-first, not by name)
const startOf = Object.fromEntries(users.map(u => [u.id, String(u.startDate || '').slice(0, 7) || '9999-99']));
for (const g of new Set(roster.map(e => e.group))) {
    const ks = roster.filter(e => e.group === g).map(e => startOf[e.userId]);
    assert.deepEqual(ks, [...ks].sort(), g + ': members run by training start month, saw ' + ks.join(' '));
}
const tl = Y.buildRoster([
    { id: 'a', group: 'EXTERN', displayName: 'Zed', startDate: '2026-02-01', isIgnored: true },
    { id: 'b', group: 'EXTERN', displayName: 'Amy', startDate: '2026-12-01', isIgnored: false },
    { id: 'c', group: 'EXTERN', displayName: 'Bob', createdAt: MS2026 },
    { id: 'd', group: 'EXTERN', displayName: 'Cat', startDate: '2025-12-01', endDate: '2026-02-28', isIgnored: true },
    { id: 'e', group: 'EXTERN', displayName: 'Abe', startDate: '2026-02-15', isIgnored: true },
], 2026, null).map(e => e.primaryName);
assert.deepEqual(tl, ['Cat', 'Abe', 'Zed', 'Amy', 'Bob'], 'Dec 2025 first, same month by name, an Active December start after the finished ones, no date last');

const n1 = Y.resolveMemberName({ fullName: 'กานต์ ตัวอย่างดี', nickName: 'กานต์', displayName: 'LINE-x' });
assert.equal(n1.primary, 'LINE-x', 'displayName first, real name (fullName) never used');
assert.equal(n1.nickname, 'กานต์', 'nickname as supplement');
assert.equal(Y.resolveMemberName({ fullName: 'ก ข', nickname: 'เอ' }).primary, 'เอ', 'nickname when displayName empty, fullName still ignored');
assert.equal(Y.resolveMemberName({ nickname: 'เอ' }).primary, 'เอ', 'nickname last');
assert.equal(Y.resolveMemberName({ fullName: 'ก ข' }, { customName: 'ชื่อที่แอดมินตั้ง' }).primary, 'ชื่อที่แอดมินตั้ง', 'admin override wins');
assert.equal(Y.resolveMemberName({ displayName: 'นางสาวฟ้า ใส' }).initials, 'ฟ', 'title stripped for initials');

// privacy allowlist: no contact or ID field survives the projection or the document
const PII_KEYS = Object.keys(FAKE_PII);
roster.forEach(e => PII_KEYS.concat('fullName').forEach(k => assert.ok(!(k in e), 'entry has no ' + k)));
const baseModel = { year: 2026, theme: 'nika', entries: roster, stats: Y.computeYearbookStats(roster, 3), monthlyZineCount: 3 };
const doc = Y.buildYearbookDocumentHtml(baseModel, { autoPrint: false });
Object.values(FAKE_PII).forEach(v => assert.ok(!doc.includes(v), 'document leaks nothing of ' + v));
users.forEach(u => assert.ok(!doc.includes(u.fullName), 'real name not printed: ' + u.fullName));
assert.ok(doc.includes('LINE-u01'), 'displayName is the card name');

const st = baseModel.stats;
assert.equal(st.totalYearUsers, 12);
assert.equal(st.includedCount, 12);
assert.equal(st.finishedCount, 6);
assert.equal(st.activeCount, 6);
assert.equal(st.groupCount, 6);
assert.equal(st.instituteCount, 3, 'RSU, CU, BUU');

const toggled = roster.map(e => Object.assign({}, e, { included: e.userId !== 'u12' }));
assert.deepEqual(Y.resolveReaders(users, toggled, 'included_only').length, 11, 'included_only = members in the book');
assert.equal(Y.resolveReaders(users, toggled, 'year_all').length, 12, 'year_all keeps excluded + finished members as readers');
assert.ok(!Y.buildYearbookDocumentHtml(Object.assign({}, baseModel, { entries: toggled }), {}).includes('LINE-u12'), 'switched-off member not printed');

// print rules
assert.ok(/@page\{size:A4 portrait;/.test(doc), '@page A4');
assert.ok(/\.yb-card\{[^}]*break-inside:avoid/.test(doc), 'cards do not split across pages');
assert.ok(/print-color-adjust:exact/.test(doc), 'colours print');
assert.ok(/@media print\{[^]*\.no-print,\.yb-topbar,\.yb-filterbar\{display:none!important;\}/.test(doc), 'toolbar + filters hidden in print');
assert.ok(doc.includes('referrerpolicy="no-referrer"'), 'LINE CDN images load as plain <img> (no canvas, no CORS taint)');

// V102.772 book layout (owner pick H2): a divider per start month, the member's quote kept, numbers on the closing page, page numbers in print
const book = Y.buildYearbookDocumentHtml(Object.assign({}, baseModel, { entries: roster.map(e => e.userId === 'u04' ? Object.assign({}, e, { customQuote: 'คำโปรยทดสอบ' }) : e) }), {});
assert.deepEqual([...book.matchAll(/<div class="yb-mo">([^<]+)</g)].map(m => m[1]),
    ['ม.ค. 2026', 'พ.ค. 2026', 'ก.พ. 2026', 'มิ.ย. 2026', 'ส.ค. 2026', 'ต.ค. 2026', 'เม.ย. 2026', 'พ.ย. 2026'], 'a marker on the first tile of each start month; a chapter with one month (or none) has no marker');
assert.ok(book.includes('1 คน · เริ่ม ก.ค. 2026'), 'a one-month chapter names the month in its heading');
assert.ok(book.includes('<blockquote class="yb-card-quote">“คำโปรยทดสอบ”'), 'the member quote stays on the tile');
assert.ok(!book.includes('yb-role-pill'), 'no group pill on a tile: the chapter heading says it');
assert.ok(book.indexOf('class="yb-stats"') > book.indexOf('id="yb-chapters"'), 'the numbers sit on the closing page, not on the cover');
assert.ok(book.includes('<div class="yb-yr">2026</div>') && book.includes('class="yb-collage"'), 'cover: the year and the class collage');
assert.ok(/@bottom-right\{content:counter\(page\)/.test(book), 'print: page numbers');

// admin.html wiring
assert.ok(html.includes('nika-zine-yearbook.js?v='), 'yearbook script loaded');
assert.ok(html.includes('nika-zine-yearbook.css?v='), 'yearbook css loaded');
assert.ok(html.includes("zs.mode === 'yearbook'"), 'renderZineAdmin branches on mode');
assert.ok(html.includes("zineSetMode(\\'yearbook\\')"),'monthly view offers the yearbook switch');
const title = (html.match(/<title>[^<]*(V\d+\.\d+)[^<]*<\/title>/) || [])[1];
['nika-zine-yearbook.js', 'nika-zine-yearbook.css'].forEach(f => {
    const m = html.match(new RegExp(f.replace(/\./g, '\\.') + '\\?v=(V\\d+\\.\\d+)'));
    assert.ok(m && m[1] === title, f + ' ?v= equals the title version');
});

// ── 2 · browser ──
(async () => {
    if (OUT) fs.mkdirSync(OUT, { recursive: true });
    const firstStyle = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
    const tabDiv = html.match(/<div id="tab-zine"[^>]*><\/div>/)[0];
    const css = fs.readFileSync(cssPath, 'utf8');
    const browser = await chromium.launch();
    try {
        // 2a · builder in EN-only mode, 4 widths
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        const errs = [];
        page.on('pageerror', e => errs.push(e.message));
        await page.goto(url.pathToFileURL(path.join(ROOT, 'public', 'lang-toggle.js')).href);
        await page.evaluate(() => { localStorage.setItem('uiLangTH', '0'); localStorage.setItem('uiLangKR', '0'); });
        await page.setContent(`<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{--bg-body:#f1f5f9;--bg-card:#fff;--text-main:#1e293b;--border-color:#e2e8f0}body{margin:0;background:var(--bg-body);font-family:sans-serif}input,select,textarea{width:100%;padding:10px;margin-bottom:10px;box-sizing:border-box}${firstStyle}</style><style>${css}</style></head><body>${tabDiv.replace('class="tab-content', 'class="tab-content active').replace('></div>', '><div class="zn-shell"><div id="zyb-mount"></div></div></div>')}</body></html>`);
        await page.evaluate(u => { window.usersData = u; window.showToast = () => {}; }, users);
        await page.addScriptTag({ path: path.join(ROOT, 'public', 'lang-toggle.js') });
        await page.addScriptTag({ path: jsPath });
        await page.evaluate(() => window.NikaZineYearbook.render(document.getElementById('zyb-mount'), { year: 2026 }));
        // V102.773 the builder is the book (owner pick H1): the real document in a frame, edited on its pages
        await page.waitForSelector('#zyb-book-frame');
        const bk = page.frameLocator('#zyb-book-frame');
        await bk.locator('.yb-card[data-uid]').first().waitFor();
        await page.waitForTimeout(250);
        const inBook = () => page.evaluate(() => window.NikaZineYearbook.getCurrentModel().stats.includedCount);
        const fits = () => page.evaluate(() => { const f = document.getElementById('zyb-book-frame'), d = f.contentDocument; return { inner: d.body.scrollHeight - f.clientHeight, side: d.documentElement.scrollWidth - d.documentElement.clientWidth,
            out: [...d.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > d.documentElement.clientWidth + 0.5).slice(0, 4).map(e => e.tagName + '.' + e.className) }; });
        const b = await page.evaluate(() => { const d = document.getElementById('zyb-book-frame').contentDocument; return {
            mode: document.querySelector('.zn-mode-btn.active').textContent,
            tiles: d.querySelectorAll('.yb-card[data-uid]').length, off: d.querySelectorAll('.yb-card.is-off').length,
            bar: document.getElementById('zyb-bar').innerText, toolbar: !!d.querySelector('.yb-topbar'),
            gone: ['#zyb-roster-list', '#zyb-btn-preview', '#zyb-headline', '.zyb-book-strip', '.zyb-gchip'].filter(s => document.querySelector(s)),
            privacy: document.querySelector('.zyb-privacy-foot').textContent,
            body: document.body.innerText + ' ' + d.body.innerText,
        }; });
        assert.ok(b.mode.includes('ทำเนียบรุ่น'), 'EN-only keeps the Thai mode label: ' + b.mode);
        assert.ok(b.privacy.includes('ไม่แสดงเบอร์โทร'), 'privacy note visible in EN-only');
        assert.equal(b.tiles, 12, 'every member of the year has a tile');
        assert.equal(b.off, 4, 'other roles stay available but faded');
        assert.ok(/^8\s/.test(b.bar.trim()), 'the bar counts 8 in the book: ' + b.bar);
        assert.ok(!b.toolbar, 'the embedded book has no toolbar of its own');
        assert.deepEqual(b.gone, [], 'no member list, Preview button, headline field, book strip or group chips');
        Object.values(FAKE_PII).forEach(v => assert.ok(!b.body.includes(v), 'builder shows nothing of ' + v));

        for (const w of [1920, 1440, 390, 320]) {
            await page.setViewportSize({ width: w, height: 900 });
            await page.waitForTimeout(250);
            const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            assert.ok(ov <= 0, 'builder ' + w + 'px: no sideways overflow (' + ov + 'px)');
            const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.zn-grid')).gridTemplateColumns.split(' ').length);
            if (w >= 1440) assert.equal(cols, 2, w + 'px: 2 columns');
            else assert.equal(cols, 1, w + 'px: 1 column');
            const f = await fits();
            assert.ok(f.inner <= 1 && f.side <= 0, w + 'px: the frame is as tall as the book and nothing sticks out sideways ' + JSON.stringify(f));
            if (OUT && w === 1440) await page.screenshot({ path: path.join(OUT, '01-admin-builder-desktop-1440.png'), fullPage: true });
            if (OUT && w === 390) await page.screenshot({ path: path.join(OUT, '02-admin-builder-mobile-390.png'), fullPage: true });
        }
        const barH = await page.evaluate(() => Math.round(document.getElementById('zyb-bar').getBoundingClientRect().height));
        assert.ok(barH <= 64, '320 px: the bar stays on one line (' + barH + 'px)');
        const tileW = await bk.locator('.yb-card .yb-avatar').first().evaluate(e => Math.round(e.getBoundingClientRect().width));
        assert.ok(tileW >= 110, '320 px: a photo is wide enough to tap (' + tileW + 'px)');

        await page.setViewportSize({ width: 1440, height: 900 });
        // A new book keeps the narrowest readers and the consent reminder
        const start = await page.evaluate(() => ({ n: window.NikaZineYearbook.getCurrentModel().stats.includedCount, scope: document.querySelector('.zyb-scope-opt.active').getAttribute('data-zyb-scope'), note: /ยินยอม/.test(document.getElementById('zyb-mount').innerText) }));
        assert.deepEqual(start, { n: 8, scope: 'included_only', note: true }, 'a new yearbook starts with three groups, readers = in-book only, and the consent note');

        await page.click('#zyb-clear-filtered');
        assert.equal(await inBook(), 0, 'clear all still clears the preselection');

        // tap a photo = in / out; the bar and the chapter heading follow
        await bk.locator('.yb-card[data-uid="u03"] .yb-avatar').click();
        assert.equal(await inBook(), 1, 'tap a photo → that member is in the book');
        assert.ok(/^1\s/.test((await page.locator('#zyb-bar').innerText()).trim()), 'the bar follows');
        assert.equal(await bk.locator('.yb-card[data-uid="u03"].is-off').count(), 0, 'the tile is no longer faded');
        assert.ok((await bk.locator('.yb-chapter[data-chapter="EXTERN"] h2 small').innerText()).startsWith('1 '), 'the chapter counts the members who are in');
        await bk.locator('.yb-card[data-uid="u03"] .yb-tg').press('Enter');
        assert.equal(await inBook(), 0, 'the ✓ button works from the keyboard too');
        await page.click('#zyb-select-filtered');
        assert.equal(await inBook(), 12, 'the bulk button puts everyone in');

        // V102.780: one tap takes out the members the page shows without a photo
        const noPhoto = people.filter(p => p[8] < 0).map(p => p[0]);
        assert.ok(noPhoto.length > 0, 'the fixture has members whose picture does not load');
        await bk.locator('.yb-card[data-uid="' + noPhoto[0] + '"] .yb-avatar-init').waitFor({ state: 'visible' });
        await page.click('#zyb-clear-nophoto');
        assert.equal(await inBook(), 12 - noPhoto.length, '🖼️ takes out exactly the members without a photo');
        for (const id of noPhoto) assert.equal(await bk.locator('.yb-card[data-uid="' + id + '"].is-off').count(), 1, id + ' is out');
        await page.click('#zyb-clear-nophoto');
        assert.equal(await inBook(), 12 - noPhoto.length, 'a second tap changes nothing');
        await page.click('#zyb-select-filtered');

        // the chapter filter of the book survives a change
        await bk.locator('.yb-fpill[data-group="PHARMACISTS"]').click();
        await bk.locator('.yb-card[data-uid="u09"] .yb-avatar').click();
        assert.equal(await inBook(), 11);
        assert.equal(await bk.locator('.yb-card:visible').count(), 2, 'after a tap the chapter filter is still on (2 pharmacist tiles)');
        assert.equal(await bk.locator('.yb-fpill.active').getAttribute('data-group'), 'PHARMACISTS', 'the active pill stays');
        await bk.locator('.yb-card[data-uid="u09"] .yb-avatar').click();
        await bk.locator('.yb-fpill[data-group="ALL"]').click();

        // text is typed on the cover; ☑ on a number; ✏️ opens the card editor
        await bk.locator('[data-yb-field="headline"]').fill('รุ่นทดสอบ 2026');
        await bk.locator('[data-yb-field="subtitle"]').fill('คำนำทดสอบ');
        await bk.locator('.yb-ck[data-yb-stat="zines"]').click();
        await bk.locator('.yb-card[data-uid="u04"] [data-yb-edit]').click();
        await page.fill('.zyb-edit-backdrop .zyb-ed-quote', 'คำโปรยจากหน้าสร้าง');
        await page.click('[data-zyb-save-ed="u04"]');
        const ed = await page.evaluate(() => { const N = window.NikaZineYearbook, m = N.getCurrentModel(), d = document.getElementById('zyb-book-frame').contentDocument;
            return { head: m.headline, sub: m.subtitle, zines: m.showStats.zines, quote: m.entries.find(e => e.userId === 'u04').customQuote, onTile: d.querySelector('.yb-card[data-uid="u04"] .yb-card-quote').textContent,
                sheet: !!document.querySelector('.zyb-edit-backdrop'), statOff: d.querySelectorAll('.yb-stat.is-off').length, reader: N.buildYearbookDocumentHtml(m, {}) }; });
        assert.deepEqual([ed.head, ed.sub, ed.zines, ed.quote, ed.sheet, ed.statOff], ['รุ่นทดสอบ 2026', 'คำนำทดสอบ', false, 'คำโปรยจากหน้าสร้าง', false, 1], 'cover text, the number switch and the card editor reach the model');
        assert.ok(ed.onTile.includes('คำโปรยจากหน้าสร้าง'), 'the tile shows the new quote');
        assert.ok(ed.reader.includes('รุ่นทดสอบ 2026') && !/contenteditable|data-uid|yb-tg|yb-ck|data-yb-/.test(ed.reader) && (ed.reader.match(/class="yb-stat"/g) || []).length === 3, 'the reader book has the new text, three numbers, and none of the edit controls or user ids');

        // 2026 example: all 28 cards are editable, only 2 + 17 + 5 start in the book.
        const roles = ['INTERN', 'EXTERN', 'JUNIOR', 'PHARMACISTS', 'PUBLIC'];
        const sample = [2, 17, 5, 3, 1].flatMap((n, g) => Array.from({ length: n }, (_, i) => ({
            id: 'demo-' + g + '-' + i, group: roles[g], createdAt: MS2026, displayName: 'Demo ' + 'IEJPS'[g] + (i + 1),
            startDate: '2026-0' + (1 + Math.floor(i / 3)) + '-01', pictureUrl: svgAvatar(...PAL[g], String(i + 1))
        })));
        await page.evaluate(async u => {
            window.usersData = u;
            await window.NikaZineYearbook.render(document.getElementById('zyb-mount'), { year: 2026 });
        }, sample);
        await bk.locator('.yb-card[data-uid="demo-4-0"]').waitFor();
        for (const [i, role] of roles.entries()) {
            const pressed = await bk.locator('.yb-card[data-group="' + role + '"] .yb-tg').evaluateAll(els => els.map(el => el.getAttribute('aria-pressed')));
            assert.deepEqual(pressed, Array([2, 17, 5, 3, 1][i]).fill(String(i < 3)), role);
        }
        assert.equal(await inBook(), 24);
        assert.match(await page.locator('#zyb-bar').innerText(), /24\s+ในเล่ม\s+~4 หน้า A4/);
        assert.match(await bk.locator('.yb-meta-chip').nth(1).innerText(), /24 สมาชิก · 3 กลุ่ม/);
        assert.match(await bk.locator('.yb-toc-head').innerText(), /3 บท · 24 การ์ดสมาชิก/);
        assert.equal(await bk.locator('.yb-stat-sub').nth(1).innerText(), 'INTERN · EXTERN · JUNIOR');
        const model = await page.evaluate(() => window.NikaZineYearbook.getCurrentModel());
        for (const layout of ['book', 'wall', 'timeline']) {
            const print = layout === 'book' ? Y.buildYearbookDocumentHtml(model, {}) : Y.buildOnePageHtml(model, layout, {});
            assert.ok(print.includes('24 สมาชิก · 3 กลุ่ม'), layout + ' totals');
            assert.equal((print.match(/class="(?:yb-card|op-m)"/g) || []).length, 24, layout + ' cards');
            assert.ok(!/Demo [PS]\d/.test(print), layout + ' no excluded names');
            if (OUT) {
                const sheet = await browser.newPage();
                await sheet.setContent(print);
                await sheet.pdf({ path: path.join(OUT, 'defaults-' + layout + '.pdf'), preferCSSPageSize: true, printBackground: true });
                await sheet.close();
            }
        }
        for (const w of [1440, 390]) {
            await page.setViewportSize({ width: w, height: 900 });
            await page.waitForTimeout(250);
            if (OUT) await page.screenshot({ path: path.join(OUT, '00-admin-roster-28-' + w + '.png'), fullPage: true });
            assert.equal(await bk.locator('.yb-card[data-uid]').count(), 28, '28 tiles');
            const f = await fits();
            assert.ok(f.inner <= 1 && f.side <= 0, w + 'px, 28 members: the frame fits ' + JSON.stringify(f));
        }
        await bk.locator('.yb-card[data-group="PUBLIC"] .yb-avatar').click();
        assert.match(await bk.locator('.yb-toc-name').last().innerText(), /บทที่ 5 · PUBLIC/, 'the editor still shows chapter 4 for opt-in');
        await bk.locator('.yb-card[data-group="PHARMACISTS"] .yb-avatar').first().click();
        assert.equal(await inBook(), 26, 'both optional groups can be added individually');
        await page.click('#zyb-refresh-roster');
        assert.equal(await inBook(), 26, 'refresh keeps manual choices');
        await page.click('#zyb-select-filtered');
        assert.equal(await inBook(), 28);
        assert.match(await bk.locator('.yb-meta-chip').nth(1).innerText(), /28 สมาชิก · 5 กลุ่ม/);
        // wording follows the owner's "no real names" rule (15 Dec 2026)
        const words = await page.evaluate(() => document.querySelector('.zyb-privacy-foot').textContent) + ' | ' + await bk.locator('#yb-search').getAttribute('placeholder');
        assert.ok(!/ชื่อ-สกุล|ชื่อจริงตาม/.test(words), 'no "full name" wording: ' + words);
        assert.ok(/ชื่อที่แสดง/.test(words), 'says display name: ' + words);
        assert.ok(!/ชื่อ-สกุล/.test(js), 'no "ชื่อ-สกุล" anywhere in the yearbook (builder or reader search)');
        await page.setViewportSize({ width: 1440, height: 900 });
        // V102.780: the PDF layout is picked in the side panel; the bar says how many sheets
        assert.equal(await page.locator('[data-zyb-pdf]').count(), 5, 'PDF: whole book + four one-page layouts (V102.786 adds by month, by institute)');
        assert.equal(await page.locator('[data-zyb-pdf="book"]').getAttribute('aria-pressed'), 'true', 'the whole book is the default');
        await page.click('[data-zyb-pdf="timeline"]');
        assert.ok(/1 หน้า A4/.test(await page.locator('#zyb-bar').innerText()), 'one-page layout → the bar says 1 sheet');
        await page.click('[data-zyb-pdf="book"]');
        assert.ok(/~\d+ หน้า A4/.test(await page.locator('#zyb-bar').innerText()), 'back to the book estimate');
        await page.evaluate(async () => {
            window.db = { collection: () => ({ doc: () => ({ get: async () => { throw new Error('offline'); } }) }) };
            await window.NikaZineYearbook.render(document.getElementById('zyb-mount'), { year: 2026 });
        });
        assert.match(await page.locator('#zyb-mount').innerText(), /เปิดทำเนียบรุ่นไม่ได้/);
        assert.equal(await page.locator('#zyb-btn-draft').count(), 0, 'a failed read never offers to overwrite a draft');
        assert.deepEqual(errs, [], 'no page errors in builder: ' + errs.join(' | '));
        await page.close();

        // 2b · reader document: desktop + 390px, fallback, filter, search
        assert.ok(doc.includes('name="darkreader-lock"') && doc.includes('content="light only"'), 'V102.781 the book page is locked to light too');
        const rdr = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        const rErrs = [];
        rdr.on('pageerror', e => rErrs.push(e.message));
        await rdr.setContent(doc, { waitUntil: 'load' });
        await rdr.waitForTimeout(300);
        const fb = await rdr.evaluate(() => {
            const card = [...document.querySelectorAll('.yb-card')].find(c => c.textContent.includes('LINE-u05'));
            const img = card.querySelector('.yb-avatar img');
            const ini = card.querySelector('.yb-avatar-init');
            return { imgHidden: getComputedStyle(img).display === 'none', init: ini.textContent, iniShown: getComputedStyle(ini).display !== 'none' };
        });
        assert.ok(fb.imgHidden && fb.iniShown && fb.init === 'L', 'broken photo → initials fallback ' + JSON.stringify(fb));
        const okImgs = await rdr.evaluate(() => [...document.querySelectorAll('.yb-card .yb-avatar img')].filter(i => i.naturalWidth > 0).length);
        assert.equal(okImgs, 11, '11 photos render');
        assert.equal(await rdr.locator('.yb-card').count(), 12, '12 cards');
        if (OUT) await rdr.screenshot({ path: path.join(OUT, '03-reader-preview-desktop-1440.png'), fullPage: true });

        await rdr.click('.yb-fpill[data-group="PHARMACISTS"]');
        assert.equal(await rdr.locator('.yb-card:visible').count(), 2, 'group filter → 2 pharmacists');
        await rdr.click('.yb-fpill[data-group="ALL"]');
        await rdr.fill('#yb-search', 'buu');
        assert.equal(await rdr.locator('.yb-card:visible').count(), 2, 'search by institute');
        await rdr.fill('#yb-search', '');

        for (const w of [390, 320]) {
            await rdr.setViewportSize({ width: w, height: 844 });
            await rdr.waitForTimeout(150);
            const ov = await rdr.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            assert.ok(ov <= 0, 'reader ' + w + 'px: no sideways overflow (' + ov + 'px)');
            const cols = await rdr.evaluate(() => getComputedStyle(document.querySelector('.yb-grid')).gridTemplateColumns.split(' ').length);
            assert.equal(cols, 2, 'reader ' + w + 'px: 2 portrait tiles per row');
            if (OUT && w === 390) await rdr.screenshot({ path: path.join(OUT, '04-reader-preview-mobile-390.png'), fullPage: true });
        }

        // 2c · A4 PDF exactly as the browser prints it
        await rdr.setViewportSize({ width: 1440, height: 900 });
        await rdr.emulateMedia({ media: 'print' });
        const hidden = await rdr.evaluate(() => ['.yb-topbar', '.yb-filterbar'].every(s => getComputedStyle(document.querySelector(s)).display === 'none'));
        assert.ok(hidden, 'print: toolbar and filters are not in the PDF');
        const split = await rdr.evaluate(() => getComputedStyle(document.querySelector('.yb-card')).breakInside);
        assert.equal(split, 'avoid', 'print: card break-inside avoid');
        const pdf = await rdr.pdf({ preferCSSPageSize: true, printBackground: true });
        const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        assert.ok(pages >= 2 && pages <= 6, 'PDF has cover + member pages (' + pages + ')');
        const box = pdf.toString('latin1').match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);
        assert.ok(box && Math.abs(+box[1] - 595.92) < 2 && Math.abs(+box[2] - 842.88) < 2, 'page size is A4 (' + (box && box.slice(1).join('×')) + ')');
        if (OUT) fs.writeFileSync(path.join(OUT, '05-yearbook-2026-A4-sample.pdf'), pdf);
        // 2d · V102.780 ONE PAGE: both layouts print on exactly one A4 sheet, 12 members and 60
        const big = [];
        for (let i = 0; i < 60; i++) big.push(Object.assign({}, roster[i % roster.length], { userId: 'x' + i }));
        for (const layout of ['wall', 'timeline', 'month', 'inst']) {
            for (const [n, list] of [[12, roster], [60, big]]) {
                const one = Y.buildOnePageHtml(Object.assign({}, baseModel, { entries: list, stats: null }), layout, { autoPrint: false });
                assert.ok(!/data-uid|"u0\d|x\d+"/.test(one), layout + ': no user ids');
                assert.ok(one.includes('name="darkreader-lock"') && one.includes('content="light only"'), layout + ': V102.781 a dark-mode extension leaves the print page alone');
                Object.values(FAKE_PII).forEach(v => assert.ok(!one.includes(v), layout + ': no private field ' + v));
                await rdr.emulateMedia({ media: 'screen' });
                await rdr.setContent(one, { waitUntil: 'load' });
                await rdr.waitForTimeout(200);
                assert.equal(await rdr.locator('.op-m').count(), n, layout + ': ' + n + ' members on the sheet');
                assert.equal(await rdr.locator('.op-page').getAttribute('data-layout'), layout);
                if (n === 12) assert.ok(await rdr.locator('.op-av span:visible').count() >= 1, layout + ': a photo that fails shows initials');
                // V102.786 one box per institute, the biggest first; nothing runs off the right edge of the sheet
                if (layout === 'inst') {
                    const heads = await rdr.locator('.op-sec h3').evaluateAll(hs => hs.map(h => parseInt(h.querySelector('small').textContent, 10)));
                    assert.equal(heads.length, new Set(list.map(e => e.institute || '')).size, 'inst: one box per institute');
                    assert.deepEqual(heads.slice(0, -1), heads.slice(0, -1).sort((a, b) => b - a), 'inst: the biggest institute first');
                }
                if (layout === 'month' || layout === 'inst') assert.ok(await rdr.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), layout + ': no sideways overflow');
                if (OUT) await rdr.screenshot({ path: path.join(OUT, '06-onepage-' + layout + '-' + n + '.png'), fullPage: true });
                await rdr.emulateMedia({ media: 'print' });
                const p1 = await rdr.pdf({ preferCSSPageSize: true, printBackground: true });
                assert.equal((p1.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, 1, layout + ' with ' + n + ' members is one sheet');
                if (OUT) fs.writeFileSync(path.join(OUT, '07-onepage-' + layout + '-' + n + '.pdf'), p1);
            }
        }
        assert.ok(!Y.buildOnePageHtml(Object.assign({}, baseModel, { entries: roster.map(e => e.userId === 'u12' ? Object.assign({}, e, { included: false }) : e) }), 'wall', {}).includes('LINE-u12'), 'one page: a switched-off member is not printed');
        assert.deepEqual(rErrs, [], 'no page errors in reader: ' + rErrs.join(' | '));
        console.log('zine-yearbook-qa: OK (helpers, privacy, builder 4 widths EN-only, reader 3 widths, A4 PDF ' + pages + ' pages)');
    } finally {
        await browser.close();
    }
})().catch(e => { console.error(e); process.exit(1); });
