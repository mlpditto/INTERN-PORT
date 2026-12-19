// V101.564: the eight student-side icons are inline Lucide SVGs (style A: thin 1.75 stroke, currentColor, one move on tap /
// when a tab turns active, never a loop) — the REAL public/index.html on a touch phone (file://, network blocked, Firebase stubbed).
// Checks: an svg.lc in each of the 8 buttons and no Font Awesome glyph left there; every id / onclick / title / aria-label / badge
// kept (DESIGN.md §3.8); the move plays once and stops; prefers-reduced-motion keeps it still (§9.3); the tabs show :focus-visible
// (§9.2); flood watch keeps its risk colour; the language cycle keeps the icons; the ISC notice ships. SHOT=<dir> writes PNGs.
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;
const idx = fs.readFileSync('public/index.html', 'utf8');
const css = fs.readFileSync('public/icon-motion.css', 'utf8');
const SHOT = process.env.SHOT;

const SPOTS = {
    'mtab-quiz': { icon: 'list-checks', old: 'fa-list-check', onclick: "switchMissionTab('quiz')", badge: 'mtab-quiz-count' },
    'mtab-reflection': { icon: 'notebook-pen', old: 'fa-book-bookmark', onclick: "switchMissionTab('reflection')", badge: 'mtab-reflection-count' },
    'mtab-explore': { icon: 'compass', old: 'fa-compass', onclick: "switchMissionTab('explore')" },
    'wtab-analytics': { icon: 'chart-line', old: 'fa-chart-line', onclick: "switchWorkTab('analytics')" },
    'wtab-history': { icon: 'history', old: 'fa-clock-rotate-left', onclick: "switchWorkTab('history')" },
    'u-schedule-chip': { icon: 'calendar-days', old: 'fa-calendar-days', onclick: 'schOpenFromHeader()', badge: 'u-schedule-badge', title: 'Open Schedule', aria: 'Schedule' },
    'u-info-btn': { icon: 'user-pen', old: 'fa-user-pen', onclick: 'openPersonalInfoModal()', badge: 'u-info-dot', title: 'Personal Info', aria: 'Personal Info' },
    'fw-btn': { icon: 'waves', old: 'fa-water', onclick: 'fwOpen()', badgeSel: '.fw-home-dot', title: 'Flood watch', aria: 'Flood watch' },
};

// ---- static: the markup, the notice, the code floor
assert.ok(/<link rel="stylesheet" href="icon-motion\.css\?v=V101\.\d+">/.test(idx) && /<script src="icon-motion\.js\?v=V101\.\d+" defer><\/script>/.test(idx), 'icon-motion css + js are loaded');
assert.ok(/^ISC License/.test(fs.readFileSync('public/icons/LUCIDE-LICENSE.txt', 'utf8')) && /Lucide Icons and Contributors/.test(fs.readFileSync('public/icons/LUCIDE-LICENSE.txt', 'utf8')), 'the Lucide ISC notice ships with the icons');
assert.ok(/Lucide/.test(css) && /LUCIDE-LICENSE\.txt/.test(css), 'the CSS points at the licence notice');
assert.ok(!/transition\s*:\s*all/i.test(css), 'no transition: all in the new CSS (DESIGN.md §9.1)');
assert.ok(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/.test(css), 'a still version for reduced motion (§9.3)');
assert.ok(!/infinite/.test(css), 'style A never loops');
const frames = css.slice(css.indexOf('@keyframes'), css.indexOf('@media'));
assert.ok((frames.match(/@keyframes lc\w+/g) || []).length >= 8, 'the moves are in this file');
for (const prop of frames.match(/[a-z-]+(?=\s*:)/g) || []) assert.ok(['transform', 'opacity', 'stroke-dashoffset'].includes(prop), 'only transform / opacity / stroke-dashoffset move: ' + prop);
for (const [id, s] of Object.entries(SPOTS)) {
    const at = idx.indexOf(`id="${id}"`);
    assert.ok(at > 0, 'id kept: ' + id);
    const open = idx.lastIndexOf('<button', at), close = idx.indexOf('</button>', at), btn = idx.slice(open, close);
    assert.ok(btn.includes(`onclick="${s.onclick}"`), 'handler kept: ' + id);
    assert.ok(btn.includes(`class="lc lc-${s.icon}"`), 'Lucide ' + s.icon + ' in ' + id);
    assert.ok(!btn.includes(s.old) && !/<i class="fa-/.test(btn), 'no Font Awesome glyph left in ' + id);
    assert.ok(/aria-hidden="true" focusable="false"/.test(btn) && /stroke-width="1\.75"/.test(btn) && /stroke="currentColor"/.test(btn), 'decorative, thin, currentColor svg in ' + id);
    if (s.badge) assert.ok(btn.includes(`id="${s.badge}"`), 'badge kept in ' + id);
    if (s.badgeSel) assert.ok(btn.includes('class="fw-home-dot"'), 'home dot kept in ' + id);
    if (s.title) assert.ok(btn.includes(`title="${s.title}"`) && btn.includes(`aria-label="${s.aria}"`), 'title + aria-label kept in ' + id);
}

// history-review.js (V99.80) removes the Analytics | History work tab bar on load, so those two icons are markup only:
// the six below are the ones a student sees.
const LIVE = Object.keys(SPOTS).filter(id => !id.startsWith('wtab-'));

async function open(browser, opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, opts));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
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
    return { page, errors, ctx };
}
const anim = (page, id, sel) => page.evaluate(([id, sel]) => {
    const svg = document.querySelector('#' + id + ' svg.lc'), el = svg && svg.querySelector(sel);
    return { play: !!svg && svg.classList.contains('lc-play'), name: el ? getComputedStyle(el).animationName : null, iter: el ? getComputedStyle(el).animationIterationCount : null };
}, [id, sel]);

(async () => {
    const browser = await chromium.launch();
    try {
        const { page, errors, ctx } = await open(browser);
        assert.equal(await page.evaluate(() => !document.querySelector('#work-section-content .work-tabs-bar')), true, 'work tab bar is still removed by history-review.js (icons there are markup only)');
        // every icon renders: a visible svg of about the old glyph size, coloured by its button
        const look = await page.evaluate(ids => ids.map(id => {
            const b = document.getElementById(id), s = b.querySelector('svg.lc'), r = s.getBoundingClientRect(), cs = getComputedStyle(s);
            return { id, w: Math.round(r.width), stroke: cs.stroke, color: getComputedStyle(b).color, sw: cs.strokeWidth, fa: !!b.querySelector('i[class*="fa-"]') };
        }), LIVE);
        for (const l of look) {
            assert.equal(l.fa, false, 'no FA glyph rendered in ' + l.id);
            assert.equal(l.stroke, l.color, 'icon stroke follows the button colour (currentColor) in ' + l.id);
            assert.equal(l.sw, '1.75px', 'stroke 1.75 in ' + l.id);
        }
        // the move: a tap plays once, then stops (no loop)
        await page.evaluate(() => switchMissionTab('reflection'));
        let a = await anim(page, 'mtab-reflection', '.lc-pen');
        assert.ok(a.play && a.name === 'lcScribble' && a.iter === '1', 'a tab turning active plays its move once: ' + JSON.stringify(a));
        await page.waitForTimeout(1700);
        a = await anim(page, 'mtab-reflection', '.lc-pen');
        assert.ok(!a.play && a.name === 'none', 'the move stops after one go: ' + JSON.stringify(a));
        await page.evaluate(() => switchMissionTab('quiz'));
        assert.equal((await anim(page, 'mtab-quiz', '.lc-draw')).name, 'lcDraw', 'quiz ticks draw');
        await page.evaluate(() => switchMissionTab('explore'));
        assert.equal((await anim(page, 'mtab-explore', '.lc-needle')).name, 'lcNorth', 'compass needle turns to north');
        await page.evaluate(() => { document.getElementById('u-schedule-chip').onclick = null; document.getElementById('u-schedule-chip').click(); });
        assert.equal((await anim(page, 'u-schedule-chip', '.lc-dot')).name, 'lcPop', 'a chip tap plays its move');
        // flood watch: the risk colour still paints the button and the icon follows it
        const fw = {}; await page.evaluate(() => {
            const b = document.getElementById('fw-btn'); b.className = 'btn-sm fw-tb fw-r-high fw-h-low';
            return new Promise(res => setTimeout(res, 700)); });
        Object.assign(fw, await page.evaluate(() => {
            const b = document.getElementById('fw-btn'), s = b.querySelector('svg.lc');
            return { stroke: getComputedStyle(s).stroke, dot: getComputedStyle(b.querySelector('.fw-home-dot')).display };
        }));
        assert.deepEqual(fw, { stroke: 'rgb(220, 38, 38)', dot: 'block' }, 'flood watch risk colour + home dot unchanged');
        // the language cycle walks text nodes — the icons stay
        await page.evaluate(() => { for (let i = 0; i < 4; i++) cycleLang(); });
        assert.equal(await page.evaluate(ids => ids.filter(id => document.querySelector('#' + id + ' svg.lc')).length, LIVE), 6, 'all 6 shown icons after the language cycle');
        // keyboard focus shows on the tabs (§9.2)
        await page.keyboard.press('Tab');
        await page.evaluate(() => { const k = document.getElementById('kanban-content'); if (k.style.display === 'none') k.style.display = 'block'; });
        const fv = await page.evaluate(() => ['mtab-explore', 'mtab-quiz'].map(id => { const b = document.getElementById(id); b.focus(); return document.activeElement === b && b.matches(':focus-visible') && getComputedStyle(b).outlineStyle !== 'none'; }));
        assert.deepEqual(fv, [true, true], 'tabs show :focus-visible');
        assert.deepEqual(errors, [], 'no page errors');
        await ctx.close();

        // reduced motion: a tap adds the class but nothing moves
        const rm = await open(browser, { reducedMotion: 'reduce' });
        await rm.page.evaluate(() => { switchMissionTab('explore'); document.getElementById('u-info-btn').onclick = null; document.getElementById('u-info-btn').click(); });
        const still = [await anim(rm.page, 'mtab-explore', '.lc-needle'), await anim(rm.page, 'u-info-btn', '.lc-head')];
        assert.ok(still.every(x => x.play && x.name === 'none'), 'reduced motion keeps the icons still: ' + JSON.stringify(still));
        assert.equal(await rm.page.evaluate(() => getComputedStyle(document.getElementById('mtab-quiz')).transitionDuration.split(',').every(d => d.trim() === '0s')), true, 'reduced motion: tab transitions off');
        await rm.ctx.close();

        if (SHOT) {
            fs.mkdirSync(SHOT, { recursive: true });
            for (const w of [390, 1280]) {
                const o = await open(browser, { viewport: { width: w, height: 900 }, isMobile: w < 800, hasTouch: w < 800 });
                await o.page.addStyleTag({ content: 'svg.lc *{animation:none!important}' });
                await o.page.evaluate(() => { document.getElementById('kanban-content').style.display = 'block'; });
                for (const id of ['u-schedule-chip', 'mtab-quiz']) {
                    const el = o.page.locator('#' + id).locator('xpath=..');
                    if (await el.isVisible()) await el.screenshot({ path: path.join(SHOT, `${w}-${id}.png`) });
                }
                await o.ctx.close();
            }
        }
        console.log('✅ lucide-icons-qa: 8 icons, ids/badges kept, one move, reduced motion still, focus-visible, flood colour, ISC notice');
    } finally { await browser.close(); }
})().catch(e => { console.error('❌', e.message); process.exit(1); });
