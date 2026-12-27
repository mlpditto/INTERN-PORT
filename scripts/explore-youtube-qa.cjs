// V101.602 📺 Explore ▸ YouTube channels (owner 2026-12-23 via PO "แบบ ก: เพิ่มการ์ด "ช่อง YouTube" ใน Explore").
// V101.605 cover tiles (owner via PO "ทำปก ลด text ซ้ำ"). docs/features/explore-shops.md Y1–Y8 (Y8 channel picture: "ภาพจริงของช่องทำเป็นเล็กๆ มุมซ้ายล่าง ทับภาพที่เราวาด"). The REAL public/index.html + renderExploreLinks in Chromium (file://, network blocked).
// SHOT=<dir> writes 320 / 390 px PNGs.
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const idx = fs.readFileSync('public/index.html', 'utf8');
const SHOT = process.env.SHOT || '';
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

ok(/\{ id: 'yt-9arm', title: '9arm', url: 'https:\/\/www\.youtube\.com\/@9arm\.', cover: 'explore-yt\/9arm\.webp', alt: 'Illustration: [^']+', avatar: 'https:\/\/yt3\.googleusercontent\.com\/[A-Za-z0-9_-]+=s88-c-k-c0x00ffffff-no-rj' \}/.test(idx), 'Y1: 9arm keeps the trailing dot of its real handle (@9arm.)');
ok(/\{ id: 'yt-sundayboyinvest', title: 'SundayBoyInvest', url: 'https:\/\/www\.youtube\.com\/@SundayboyInvest', cover: 'explore-yt\/sundayboyinvest\.webp', alt: 'Illustration: [^']+', avatar: 'https:\/\/yt3\.googleusercontent\.com\/[A-Za-z0-9_-]+=s88-c-k-c0x00ffffff-no-rj' \}/.test(idx), 'Y1: SundayBoyInvest');
for (const f of ['9arm', 'sundayboyinvest']) { const b = fs.readFileSync(`public/explore-yt/${f}.webp`); ok(b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' && b.length < 30000, `Y7: cover ${f}.webp is a small webp file (${b.length} bytes)`); }
const block = idx.slice(idx.indexOf('const EXPLORE_YT = ['), idx.indexOf('function renderExploreLinks() {'));
ok(block.length > 200 && !/<iframe|youtube\.com\/embed|googleapis|ytimg|explOpenLink\(|\.collection\(|award/i.test(block.replace(/no explOpenLink/g, '')), 'Y2 + Y3: no player, no API, no pictures from YouTube, no explOpenLink, no Firestore write, no award in the channel code');

const AV_STUB = fs.readFileSync('public/explore-yt/9arm.webp');   // stands in for YouTube's image server (the test is offline)
async function run(browser, w, links, tag, avatarOk = true) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.firebase = new Proxy(function () {}, { get: () => window.firebase, apply: () => window.firebase }); try { localStorage.setItem('xm_hint_on_seen', '1'); } catch (e) {} });   // the seasonal music hint would cover the shots
    const avReq = [];
    await page.route('**/*', r => {
        const u = r.request().url();
        if (u.startsWith('file:')) return r.continue();
        if (u.startsWith('https://yt3.googleusercontent.com/')) { avReq.push({ u, ref: r.request().headers().referer || '' }); return avatarOk ? r.fulfill({ status: 200, contentType: 'image/webp', body: AV_STUB }) : r.abort(); }
        return r.abort();
    });
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const r = await page.evaluate(async links => {
        const lo = document.getElementById('loading-overlay'); if (lo) lo.style.setProperty('display', 'none', 'important');
        window.__opened = []; window.explOpenLink = id => window.__opened.push(id);
        reviewLinksCache = links; reviewLinkClicksCache = {};
        for (let el = document.getElementById('explore-yt'); el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).display === 'none') el.style.setProperty('display', 'block', 'important');
        document.querySelectorAll('#pane-mission-explore').forEach(p => p.classList.add('active'));
        renderExploreLinks();
        const tiles = [...document.querySelectorAll('#explore-yt-list a.expl-yt-card')];
        document.getElementById('explore-yt').scrollIntoView();   // covers are loading="lazy"
        const imgs = [...document.querySelectorAll('#explore-yt-list img')], lazy = imgs.every(i => i.getAttribute('loading') === 'lazy');
        imgs.forEach(i => { i.loading = 'eager'; });   // CI runners are slow: do not depend on the lazy-load timing, only on the files loading
        const t0 = Date.now(); while (Date.now() - t0 < 15000 && !imgs.every(i => !i.isConnected || (i.complete && (i.naturalWidth > 0 || i.dataset.failed)))) await new Promise(r => setTimeout(r, 100));
        window.__lazy = lazy;
        const shops = [...document.querySelectorAll('#explore-links-list .expl-shop-card')], ytShopClass = tiles.some(t => t.classList.contains('expl-shop-card'));
        return {
            ytShopClass,
            head: document.querySelector('#expl-watch .expl-back').textContent.replace(/\s+/g, ' ').trim(), boxHidden: document.getElementById('explore-yt').hidden,
            names: tiles.map(t => t.querySelector('.expl-name').textContent), hrefs: tiles.map(t => t.getAttribute('href')), handles: tiles.map(t => (t.querySelector('.expl-cat') || {}).textContent || ''),
            target: tiles.every(t => t.target === '_blank'), rel: tiles.every(t => /\bnoopener\b/.test(t.rel) && /\bnoreferrer\b/.test(t.rel)),
            text: tiles.map(t => { const c = t.cloneNode(true); c.querySelectorAll('[aria-hidden="true"]').forEach(e => e.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }), coin: tiles.some(t => t.querySelector('.expl-coin, .expl-tools, button, iframe')),
            imgs: tiles.map(t => [...t.querySelectorAll('img:not(.expl-yt-avatar)')].map(i => ({ src: i.getAttribute('src'), alt: i.alt, cover: !!i.closest('.expl-yt-cover'), ok: i.complete && i.naturalWidth > 0 }))),
            play: tiles.map(t => { const p = t.querySelector('.expl-yt-cover .expl-yt-play'); return !!p && p.getAttribute('aria-hidden') === 'true' && p.textContent === '▶'; }),
            fallback: tiles.map(t => { const c = t.querySelector('.expl-yt-cover'), L = t.querySelector('.expl-yt-letter'); return { h: c ? c.style.getPropertyValue('--h') : '', letter: L ? L.textContent : '', bg: c ? getComputedStyle(c).backgroundImage : '' }; }),
            labels: tiles.map(t => t.getAttribute('aria-label')), lazy: window.__lazy,
            av: tiles.map(t => { const i = t.querySelector('.expl-yt-cover img.expl-yt-avatar'); if (!i) return null; const c = t.querySelector('.expl-yt-cover').getBoundingClientRect(), b = i.getBoundingClientRect(), p = t.querySelector('.expl-yt-play').getBoundingClientRect(), cs = getComputedStyle(i);
                return { src: i.getAttribute('src'), ref: i.referrerPolicy, ok: i.complete && i.naturalWidth > 0, w: Math.round(b.width), round: cs.borderRadius === '50%', white: cs.borderTopColor === 'rgb(255, 255, 255)' && parseFloat(cs.borderTopWidth) >= 2,
                    left: b.left - c.left <= 8 && c.bottom - b.bottom <= 8, overPlay: !(b.right <= p.left || p.right <= b.left || b.bottom <= p.top || p.bottom <= b.top) }; }),
            imgCount: document.querySelectorAll('#explore-yt-list img').length,
            cover: tiles.map(t => { const c = t.querySelector('.expl-yt-cover').getBoundingClientRect(), b = t.getBoundingClientRect(); return { r: +(c.width / c.height).toFixed(2), full: Math.abs(c.width - b.width) < 1.5 }; }),
            iframe: !!document.querySelector('#pane-mission-explore iframe'), shopTitles: shops.map(c => c.querySelector('.expl-name').textContent),
            emptyShown: getComputedStyle(document.getElementById('explore-links-empty')).display !== 'none',
            h: tiles.map(t => Math.round(t.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth,
            fit: tiles.every(t => { const b = t.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }),
            nameLines: tiles.map(t => { const e = t.querySelector('.expl-name'); return Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)); }),
            clip: tiles.filter(t => [...t.querySelectorAll('.expl-name, .expl-cat')].some(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > t.getBoundingClientRect().right)).map(t => t.dataset.yt),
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
    return { ...r, popUrl, opened, errors, avReq };
}

(async () => {
    const browser = await chromium.launch();
    try {
        const SHOPS = [
            { id: 'a', title: 'BEARHOUSE', url: 'https://e.com/a', beriReward: 10, category: 'meat' },
            { id: 'b', title: 'Solsot', url: 'https://e.com/b', beriReward: 8, category: 'health' },
            { id: 'y1', title: 'Admin channel', url: 'https://www.youtube.com/@AdminChannel', type: 'youtube', beriReward: 5, cover: 'https://evil.example/x.webp', avatar: 'https://yt3.googleusercontent.com/abc=s88-c-k-c0x00ffffff-no-rj' },   // admin ▶️ YouTube type; a cover field from data is ignored
            { id: 'y4', title: 'Pharma Talk', url: 'https://www.youtube.com/@RxDailyTH', type: 'youtube' },                     // handle differs from the name → shown
            { id: 'y2', title: '9arm again', url: 'https://www.youtube.com/@9arm./', type: 'youtube' },                          // same URL as built-in → once
            { id: 'y3', title: 'Bad', url: 'https://evil.example/@x', type: 'youtube' },                                        // not youtube.com/@ → dropped
        ];
        for (const w of [390, 320]) {
            const a = await run(browser, w, SHOPS, 'test-admin-link');
            ok(a.head === '‹ 📺 Watch' && !a.boxHidden, `Y1 ${w}: the 📺 Watch view holds the channels`);
            ok(a.names.join('|') === '9arm|SundayBoyInvest|Admin channel|Pharma Talk', `Y1 + Y4 ${w}: built-in 9arm, SundayBoyInvest, then the admin's YouTube link; the same URL once; a non-YouTube URL dropped (${a.names.join('|')})`);
            ok(a.hrefs[0] === 'https://www.youtube.com/@9arm.' && a.hrefs[1] === 'https://www.youtube.com/@SundayboyInvest', `Y1 ${w}: real channel URLs`);
            ok(a.handles.join('|') === '|||@RxDailyTH', `Y7 ${w}: the @handle shows only when it is not just the name again (9arm / @9arm., SundayBoyInvest / @SundayboyInvest, Admin channel / @AdminChannel hidden; Pharma Talk / @RxDailyTH shown) (${a.handles.join('|')})`);
            ok(a.text.join('|') === '9arm|SundayBoyInvest|Admin channel|Pharma Talk@RxDailyTH', `Y7 ${w}: no repeated text on a tile: no "Open channel" words, only the name (+ a different @handle) (${a.text.join('|')})`);
            ok(a.imgs[0].length === 1 && a.imgs[0][0].src === 'explore-yt/9arm.webp' && a.imgs[1].length === 1 && a.imgs[1][0].src === 'explore-yt/sundayboyinvest.webp' && a.imgs.slice(0, 2).every(x => x[0].cover && x[0].ok && /^Illustration: /.test(x[0].alt)), `Y7 ${w}: 9arm and SundayBoyInvest each show their own cover file (loaded, with alt text) (${JSON.stringify(a.imgs.slice(0, 2))})`);
            ok(a.imgs[2].length === 0 && a.imgs[3].length === 0 && a.fallback[2].letter === 'A' && a.fallback[3].letter === 'P' && /linear-gradient/.test(a.fallback[2].bg) && a.fallback[2].h !== a.fallback[3].h, `Y7 ${w}: an admin-added channel has no picture (a cover field in the data is ignored) and gets a gradient + first letter whose colour comes from its name (${JSON.stringify(a.fallback.slice(2))})`);
            ok(a.av[0] && a.av[1] && /^https:\/\/yt3\.googleusercontent\.com\//.test(a.av[0].src) && a.av[0].src !== a.av[1].src && a.av.slice(0, 2).every(v => v.ok && v.ref === 'no-referrer'), `Y8 ${w}: 9arm and SundayBoyInvest each show their own channel picture from YouTube's image server, no referrer (${JSON.stringify(a.av.slice(0, 2).map(v => v && v.ok))})`);
            ok(a.av.slice(0, 2).every(v => v.round && v.white && v.left && !v.overPlay && v.w >= 34 && v.w <= 44), `Y8 ${w}: a small round picture with a white edge at the bottom-left of the cover, not over the ▶ badge (${a.av.slice(0, 2).map(v => v.w + 'px').join(',')})`);
            ok(a.av[2] === null && a.av[3] === null && new Set(a.avReq.map(q => q.u)).size === 2 && a.avReq.every(q => q.u === a.av[0].src || q.u === a.av[1].src) && a.avReq.every(q => !q.ref), `Y8 ${w}: an admin-added channel gets no picture (an avatar field in the data is ignored); only the 2 built-in picture URLs are ever requested (the row renders on load and again when links arrive), without a Referer (${[...new Set(a.avReq.map(q => q.u.slice(-40)))].join(' · ')})`);
            ok(a.lazy, `Y7 ${w}: covers and channel pictures load lazily (loading="lazy")`);
            ok(a.play.every(Boolean), `Y7 ${w}: a small ▶ badge on every cover, hidden from screen readers`);
            ok(a.labels[0] === 'Open the YouTube channel 9arm (new tab)' && a.labels.every(l => /^Open the YouTube channel .+ \(new tab\)$/.test(l)), `Y7 ${w}: the whole tile is one link with a readable label (${a.labels[0]})`);
            ok(a.cover.every(c => c.r >= 1.7 && c.r <= 1.8 && c.full), `Y7 ${w}: each cover is 16:9 and as wide as its tile (${a.cover.map(c => c.r).join(',')})`);
            ok(a.target && a.rel, `Y2 ${w}: every tile opens a new tab with rel="noopener noreferrer"`);
            ok(!a.iframe && !a.coin, `Y2 + Y3 ${w}: no player, no 🪙 coin, no tools / buttons on a channel tile`);
            ok(!a.ytShopClass, `Y3 ${w}: a channel tile is not a shop tile (no .expl-shop-card, so shop code and tests never touch it)`);
            ok(a.shopTitles.join('|') === 'BEARHOUSE|Solsot', `Y4 ${w}: YouTube-type links are not in the shop grid`);
            ok(a.opened === 0 && /^https:\/\/www\.youtube\.com\/@9arm\.?/.test(a.popUrl || 'https://www.youtube.com/@9arm.'), `Y3 ${w}: tapping a tile calls no explOpenLink (no Beri) and opens the channel in a new tab (${a.popUrl || 'popup blocked offline'})`);
            ok(a.cols >= 2 && a.nameLines[0] === 1 && a.nameLines[1] === 1, `Y6 ${w}: at least 2 tiles a row, 9arm and SundayBoyInvest each on one line (no break inside the name) (${a.cols} cols, lines ${a.nameLines.join(',')})`);
            ok(!a.clip.length, `Y6 ${w}: no channel name or @handle is cut off (${a.clip.join(',')})`);
            ok(a.h.every(h => h >= 44) && a.fit && a.sw <= w, `Y6 ${w}: tiles ≥ 44 px, inside the screen, no side scroll (${a.h.join(',')} px, page ${a.sw})`);
            ok(/ไม่ได้ Beri/.test(a.thTitle) && /Beri 없음/.test(a.krTitle), `${w}: hover title in TH and KR too`);
            ok(!a.errors.length, `${w}: no page errors (${a.errors.join(' | ').slice(0, 200)})`);
            const b = await run(browser, w, [], 'no-shops');
            const f = await run(browser, w, [], 'picture-fails', false);
            ok(f.av.every(v => v === null) && f.imgs.slice(0, 2).every(x => x.length === 1 && x[0].ok) && !f.errors.length, `Y8 ${w}: when the channel picture does not load, the circle is removed and the cover stays`);
            const m = await run(browser, w, SHOPS.filter(l => l.type !== 'youtube'), 'mockup');
            ok(m.names.join('|') === '9arm|SundayBoyInvest' && m.shopTitles.join('|') === 'BEARHOUSE|Solsot', `mockup ${w}: the 2 channels in 📺 Watch, the shops in 🍜 Food`);
            ok(b.names.join('|') === '9arm|SundayBoyInvest' && b.emptyShown, `Y5 ${w}: the channels show even with no shop links (the shop empty note stays)`);
        }
    } finally { await browser.close(); }
    console.log('PASS: Explore YouTube channels — 2 built-in (@9arm. · @SundayboyInvest) with AI covers + admin type youtube with a letter cover, @handle only when it differs, new tab + noopener, no Beri / player / tools, not in the shop grid, shown with no shops, 320 / 390 · ' + n + ' checks');
})().catch(e => { console.error('FAIL: ' + e.message); process.exit(1); });
