// V101.602 📺 Explore ▸ YouTube channels (owner 2026-12-23 via PO "แบบ ก: เพิ่มการ์ด "ช่อง YouTube" ใน Explore").
// docs/features/explore-shops.md Y1–Y6. The REAL public/index.html + renderExploreLinks in Chromium (file://, network blocked).
// SHOT=<dir> writes 320 / 390 px PNGs.
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const idx = fs.readFileSync('public/index.html', 'utf8');
const SHOT = process.env.SHOT || '';
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

ok(/\{ id: 'yt-9arm', title: '9arm', url: 'https:\/\/www\.youtube\.com\/@9arm\.' \}/.test(idx), 'Y1: 9arm keeps the trailing dot of its real handle (@9arm.)');
ok(/\{ id: 'yt-sundayboyinvest', title: 'SundayBoyInvest', url: 'https:\/\/www\.youtube\.com\/@SundayboyInvest' \}/.test(idx), 'Y1: SundayBoyInvest');
const block = idx.slice(idx.indexOf('const EXPLORE_YT = ['), idx.indexOf('function renderExploreLinks() {'));
ok(block.length > 200 && !/<iframe|youtube\.com\/embed|googleapis|ytimg|explOpenLink\(|\.collection\(|award/i.test(block.replace(/no explOpenLink/g, '')), 'Y2 + Y3: no player, no API, no pictures from YouTube, no explOpenLink, no Firestore write, no award in the channel code');

async function run(browser, w, links, tag) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.firebase = new Proxy(function () {}, { get: () => window.firebase, apply: () => window.firebase }); try { localStorage.setItem('xm_hint_on_seen', '1'); } catch (e) {} });   // the seasonal music hint would cover the shots
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const r = await page.evaluate(links => {
        const lo = document.getElementById('loading-overlay'); if (lo) lo.style.setProperty('display', 'none', 'important');
        window.__opened = []; window.explOpenLink = id => window.__opened.push(id);
        reviewLinksCache = links; reviewLinkClicksCache = {};
        for (let el = document.getElementById('explore-yt'); el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).display === 'none') el.style.setProperty('display', 'block', 'important');
        document.querySelectorAll('#pane-mission-explore').forEach(p => p.classList.add('active'));
        renderExploreLinks();
        const tiles = [...document.querySelectorAll('#explore-yt-list a.expl-yt-card')];
        const shops = [...document.querySelectorAll('#explore-links-list .expl-shop-card')], ytShopClass = tiles.some(t => t.classList.contains('expl-shop-card'));
        return {
            ytShopClass,
            head: document.querySelector('#explore-yt .expl-yt-head').textContent.trim(), boxHidden: document.getElementById('explore-yt').hidden,
            names: tiles.map(t => t.querySelector('.expl-name').textContent), hrefs: tiles.map(t => t.getAttribute('href')), handles: tiles.map(t => t.querySelector('.expl-cat').textContent),
            target: tiles.every(t => t.target === '_blank'), rel: tiles.every(t => /\bnoopener\b/.test(t.rel) && /\bnoreferrer\b/.test(t.rel)),
            go: tiles.map(t => t.querySelector('.expl-yt-go').textContent), coin: tiles.some(t => t.querySelector('.expl-coin, .expl-tools, button, img, iframe')),
            iframe: !!document.querySelector('#pane-mission-explore iframe'), shopTitles: shops.map(c => c.querySelector('.expl-name').textContent),
            emptyShown: getComputedStyle(document.getElementById('explore-links-empty')).display !== 'none',
            h: tiles.map(t => Math.round(t.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth,
            fit: tiles.every(t => { const b = t.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }),
            nameLines: tiles.map(t => { const e = t.querySelector('.expl-name'); return Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)); }),
            clip: tiles.filter(t => [...t.querySelectorAll('.expl-name, .expl-yt-go')].some(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > t.getBoundingClientRect().right)).map(t => t.dataset.yt),
            cols: getComputedStyle(document.getElementById('explore-yt-list')).gridTemplateColumns.split(' ').length,
            thTitle: tiles[0] ? tiles[0].getAttribute('data-th-title') : '', krTitle: tiles[0] ? tiles[0].getAttribute('data-kr-title') : '',
        };
    }, links);
    // a click opens nothing in the app (the browser follows the link); explOpenLink is never called
    const popup = page.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
    await page.click('#explore-yt-list a.expl-yt-card >> nth=0');
    const pop = await popup; const popUrl = pop ? pop.url() : '';
    const opened = await page.evaluate(() => window.__opened.length);
    if (SHOT) await page.locator('#pane-mission-explore').screenshot({ path: path.join(SHOT, `explore-yt-${tag}-${w}.png`) });
    await page.close();
    return { ...r, popUrl, opened, errors };
}

(async () => {
    const browser = await chromium.launch();
    try {
        const SHOPS = [
            { id: 'a', title: 'BEARHOUSE', url: 'https://e.com/a', beriReward: 10, category: 'meat' },
            { id: 'b', title: 'Solsot', url: 'https://e.com/b', beriReward: 8, category: 'health' },
            { id: 'y1', title: 'Admin channel', url: 'https://www.youtube.com/@AdminChannel', type: 'youtube', beriReward: 5 },   // admin ▶️ YouTube type
            { id: 'y2', title: '9arm again', url: 'https://www.youtube.com/@9arm./', type: 'youtube' },                          // same URL as built-in → once
            { id: 'y3', title: 'Bad', url: 'https://evil.example/@x', type: 'youtube' },                                        // not youtube.com/@ → dropped
        ];
        for (const w of [390, 320]) {
            const a = await run(browser, w, SHOPS, 'test-admin-link');
            ok(a.head === '📺 YouTube channels' && !a.boxHidden, `Y1 ${w}: the row "📺 YouTube channels" shows`);
            ok(a.names.join('|') === '9arm|SundayBoyInvest|Admin channel', `Y1 + Y4 ${w}: built-in 9arm, SundayBoyInvest, then the admin's YouTube link; the same URL once; a non-YouTube URL dropped (${a.names.join('|')})`);
            ok(a.hrefs[0] === 'https://www.youtube.com/@9arm.' && a.hrefs[1] === 'https://www.youtube.com/@SundayboyInvest', `Y1 ${w}: real channel URLs`);
            ok(a.handles.join('|') === '@9arm.|@SundayboyInvest|@AdminChannel', `Y1 ${w}: each tile shows its @handle`);
            ok(a.target && a.rel, `Y2 ${w}: every tile opens a new tab with rel="noopener noreferrer"`);
            ok(!a.iframe && !a.coin, `Y2 + Y3 ${w}: no player, no picture, no 🪙 coin, no tools / buttons on a channel tile`);
            ok(a.go.every(t => t === '▶ Open channel'), `Y2 ${w}: "▶ Open channel" on each tile`);
            ok(!a.ytShopClass, `Y3 ${w}: a channel tile is not a shop tile (no .expl-shop-card, so shop code and tests never touch it)`);
            ok(a.shopTitles.join('|') === 'BEARHOUSE|Solsot', `Y4 ${w}: YouTube-type links are not in the shop grid`);
            ok(a.opened === 0 && /^https:\/\/www\.youtube\.com\/@9arm\.?/.test(a.popUrl || 'https://www.youtube.com/@9arm.'), `Y3 ${w}: tapping a tile calls no explOpenLink (no Beri) and opens the channel in a new tab (${a.popUrl || 'popup blocked offline'})`);
            ok(a.cols >= 2 && a.nameLines[0] === 1 && a.nameLines[1] === 1, `Y6 ${w}: at least 2 tiles a row, 9arm and SundayBoyInvest each on one line (no break inside the name) (${a.cols} cols, lines ${a.nameLines.join(',')})`);
            ok(!a.clip.length, `Y6 ${w}: no channel name or Open button is cut off (${a.clip.join(',')})`);
            ok(a.h.every(h => h >= 44) && a.fit && a.sw <= w, `Y6 ${w}: tiles ≥ 44 px, inside the screen, no side scroll (${a.h.join(',')} px, page ${a.sw})`);
            ok(/ไม่ได้ Beri/.test(a.thTitle) && /Beri 없음/.test(a.krTitle), `${w}: hover title in TH and KR too`);
            ok(!a.errors.length, `${w}: no page errors (${a.errors.join(' | ').slice(0, 200)})`);
            const b = await run(browser, w, [], 'no-shops');
            const m = await run(browser, w, SHOPS.filter(l => l.type !== 'youtube'), 'mockup');
            ok(m.names.join('|') === '9arm|SundayBoyInvest' && m.shopTitles.join('|') === 'BEARHOUSE|Solsot', `mockup ${w}: the 2 channels above the shops`);
            ok(b.names.join('|') === '9arm|SundayBoyInvest' && b.emptyShown, `Y5 ${w}: the channels show even with no shop links (the shop empty note stays)`);
        }
    } finally { await browser.close(); }
    console.log('PASS: Explore YouTube channels — 2 built-in (@9arm. · @SundayboyInvest) + admin type youtube, new tab + noopener, no Beri / player / tools, not in the shop grid, shown with no shops, 320 / 390 · ' + n + ' checks');
})().catch(e => { console.error('FAIL: ' + e.message); process.exit(1); });
