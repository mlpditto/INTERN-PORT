// 🚪 Explore opens on two doors, 🍜 Food | 📺 Watch, each its own view (owner 2026-12-27: "ควรแยกการดู YouTube กับการสั่งอาหาร", then picked "2").
// docs/features/explore-shops.md D1–D7. The REAL public/index.html in Chromium (file://, network blocked). SHOT=<dir> writes PNGs. Shops and names are made up.
'use strict';
const path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOT = process.env.SHOT || '';
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const SHOPS = [['a', 'Moo Yang House', 'meat', 10], ['b', 'Green Bowl', 'health', 10], ['c', 'Suki Dry', 'noodle', 10], ['d', 'Emily Bakes', 'sweet', 8], ['e', 'Corner Shop', '', 8], ['f', 'Iced Tea Lab', 'drink', 9], ['g', 'A Very Long Restaurant Name That Wraps', 'rice', 5]]
    .map(([id, title, category, beriReward]) => ({ id, title, category, beriReward, url: 'https://e.com/' + id }));

async function run(browser, w) {
    const page = await browser.newPage({ viewport: { width: w, height: w > 900 ? 768 : 844 }, hasTouch: w < 900 });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.firebase = new Proxy(function () {}, { get: () => window.firebase, apply: () => window.firebase }); try { localStorage.setItem('xm_hint_on_seen', '1'); } catch (e) {} });
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    await page.evaluate(shops => {
        const lo = document.getElementById('loading-overlay'); if (lo) lo.style.setProperty('display', 'none', 'important');
        window.__opened = []; window.explOpenLink = id => window.__opened.push(id);
        reviewLinksCache = shops; reviewLinkClicksCache = { b: { linkId: 'b' }, e: { linkId: 'e' } }; myExploreReviewsCache = { c: { status: 'pending' } };
        exploreReviewsCache = [{ linkId: 'a', displayName: '<b>Nid</b>', rating: 4, tags: ['tasty'], text: 'ok' }];
        for (let el = document.getElementById('expl-doors').parentElement; el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).display === 'none') el.style.setProperty('display', 'block', 'important');
        switchMissionTab('explore'); renderExploreLinks();
    }, SHOPS);
    const seen = () => page.evaluate(() => ['doors', 'food', 'watch'].filter(v => document.getElementById('expl-' + v).getClientRects().length).join());
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const shot = async t => { if (SHOT) await page.locator('#pane-mission-explore').screenshot({ path: path.join(SHOT, `explore-doors-${t}-${w}.png`) }); };
    const focus = () => page.evaluate(() => document.activeElement.dataset.door || document.activeElement.className);
    const tap = sel => (w < 900 ? page.tap(sel) : page.click(sel));

    ok(await seen() === 'doors', `D1 ${w}: Explore opens on the two doors only (${await seen()})`);
    const doors = await page.locator('#expl-doors .expl-door').allInnerTexts();
    ok(doors.length === 2 && /Food\s+5 to open/.test(doors[0]) && /Watch\s+2 channels/.test(doors[1]), `D2 ${w}: food counts the shops not opened yet, watch the channels (${JSON.stringify(doors)})`);
    ok(await over() <= 0, `D7 ${w}: no side scroll on the doors`); await shot('home');

    await tap('[data-door="food"]');
    ok(await seen() === 'food' && await focus() === 'expl-back', `D3 ${w}: 🍜 shows the shops and nothing of YouTube, focus on back`);
    ok(await page.locator('#expl-food a.expl-yt-card').count() === 0 && await page.locator('#expl-watch .expl-shop-card').count() === 0, `D3 ${w}: shops and channels never share a view`);
    const f = await page.evaluate(() => ({ names: [...document.querySelectorAll('#explore-links-list > .expl-shop-card .expl-name')].map(e => e.textContent), cols: getComputedStyle(document.getElementById('explore-links-list')).gridTemplateColumns.split(' ').length,
        small: [...document.querySelectorAll('#expl-food button, #expl-food summary')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()).filter(b => b.height < 44 || b.width < 44).length }));
    ok(f.names.join('|') === 'Moo Yang House|Suki Dry|Iced Tea Lab|Emily Bakes|A Very Long Restaurant Name That Wraps', `D4 ${w}: not opened yet, best reward first (${f.names.join('|')})`);
    ok(w < 700 ? f.cols === 2 : f.cols >= 4, `D4 ${w}: 2 cards a row on a phone, 4+ on a PC (${f.cols})`);
    ok(f.small === 0, `D7 ${w}: every button is at least 44 px (${f.small} smaller)`);
    ok(await over() <= 0, `D7 ${w}: no side scroll in Food`); await shot('food');

    await tap('.expl-done > summary');
    ok(await page.locator('.expl-done .expl-shop-card:visible').count() === 2, `D5 ${w}: ✓ Opened 2 unfolds the opened shops`);
    await page.evaluate(() => { reviewLinkClicksCache = { ...reviewLinkClicksCache, d: { linkId: 'd' } }; renderExploreLinks(); });
    ok(await page.locator('.expl-done .expl-shop-card:visible').count() === 3 && /4 to open/.test(await page.locator('[data-door="food"]').textContent()), `D5 ${w}: a live update moves the shop into the fold, keeps the fold open and updates the door`);

    await tap('#explore-links-list > .expl-shop-card >> nth=0 >> .expl-open');
    ok((await page.evaluate(() => window.__opened.join())) === 'a', `D6 ${w}: one tap on the card opens the shop`);
    await tap('#explore-links-list > .expl-shop-card >> nth=0 >> .expl-more');
    const s = await page.evaluate(() => { const d = document.getElementById('expl-sheet'), b = d.getBoundingClientRect(); return { open: d.open, t: d.innerText.replace(/\s+/g, ' ').trim(), inj: !!d.querySelector('.expl-peer-list b b, h3 b'), fit: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 1, small: [...d.querySelectorAll('button')].filter(e => e.getBoundingClientRect().height < 44).length, opened: window.__opened.length }; });
    ok(s.open && /Moo Yang House/.test(s.t) && /Review · 🪙 \+1/.test(s.t) && /Copy link/.test(s.t) && /<b>Nid<\/b>/.test(s.t) && !s.inj && s.fit && !s.small && s.opened === 1, `D6 ${w}: ⋯ opens the sheet (review, copy, others' reviews as plain text), not the shop (${JSON.stringify(s)})`);
    if (SHOT) await page.screenshot({ path: path.join(SHOT, `explore-doors-sheet-${w}.png`) });
    await page.keyboard.press('Escape');
    ok(!(await page.evaluate(() => document.getElementById('expl-sheet').open)), `D6 ${w}: Esc closes the sheet`);
    await page.evaluate(() => explMore('c'));
    ok(/⏳ Pending/.test(await page.locator('#expl-sheet').innerText()) && await page.locator('#expl-sheet').getByRole('button', { name: /Review/ }).count() === 0, `D6 ${w}: a sent review shows its state instead of the button`);
    await page.mouse.click(5, 5);
    ok(!(await page.evaluate(() => document.getElementById('expl-sheet').open)), `D6 ${w}: a tap outside closes the sheet`);

    await tap('#expl-food .expl-back');
    ok(await seen() === 'doors' && await focus() === 'food', `D3 ${w}: back returns to the doors, focus on the door it came from`);
    await page.evaluate(() => renderExploreLinks());
    ok(await focus() === 'food', `D3 ${w}: a live update keeps the keyboard's place`);
    await tap('[data-door="watch"]');
    ok(await seen() === 'watch' && await page.locator('#expl-watch a.expl-yt-card:visible').count() === 2 && await over() <= 0, `D3 ${w}: 📺 shows the channels only`); await shot('watch');
    await page.evaluate(() => { switchMissionTab('journal'); switchMissionTab('explore'); });
    ok(await seen() === 'doors', `D1 ${w}: coming back to Explore starts at the doors again`);
    await page.evaluate(() => { reviewLinkClicksCache = Object.fromEntries(reviewLinksCache.map(l => [l.id, {}])); renderExploreLinks(); });
    ok(/✓ All opened/.test(await page.locator('[data-door="food"]').textContent()), `D2 ${w}: all opened`);
    await page.evaluate(() => { reviewLinksCache = []; renderExploreLinks(); explGo('food'); });
    ok(/No links yet/.test(await page.locator('[data-door="food"]').textContent()) && await page.locator('#explore-links-empty').isVisible(), `D2 ${w}: no shops → "No links yet"`);
    ok(!errors.filter(e => !/firebase\.|Cannot read properties of undefined/.test(e)).length, `${w}: no page errors (${errors.join(' | ').slice(0, 200)})`);
    await page.close();
}
(async () => {
    const browser = await chromium.launch();
    try { await Promise.all([320, 390, 1024].map(w => run(browser, w))); } finally { await browser.close(); }
    console.log('PASS: Explore doors, 🍜 Food | 📺 Watch, best reward first, ✓ Opened fold, ⋯ sheet, back + focus, 320 / 390 / 1024 · ' + n + ' checks');
})().catch(e => { console.error('FAIL: ' + e.message); process.exit(1); });
