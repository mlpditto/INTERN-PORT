// V101.273 Christmas add-on (owner picks 2026-11-06): snow A over the whole page + the music-box loop. V101.448 (owner 2026-12-03): the music is
// OFF by default; long-press the profile photo (0.6 s) = on / off (same hold both ways), a normal tap keeps "open in browser" in LINE. The REAL index.html + christmas.js; Audio and liff stubbed.
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = require('url').pathToFileURL(path.join(process.cwd(), 'public/index.html')).href;

async function open(browser, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(({ webkit, music }) => { const opts = { music };
        window.__calls = []; window.__opened = 0;
        if (opts.music) localStorage.setItem('xm_music', 'on');   // a device where the user already turned the music on
        for (const k of ['bwAnimSeen', 'spotAnimSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'countAnimSeen', 'bwTourSeen', 'sgTourSeen', 'sgAnimSeen', 'mosTourSeen', 'mosAnimSeen', 'escAnimSeen', 'r13AnimSeen', 'bgrAnimSeen', 'tvTourSeen', 'tvAnimSeen', 'fhTourSeen']) localStorage.setItem(k, '1');   // a game's first-open tour is a full-screen layer over the photo
        // webkit: like iPhone / LINE on it — a finger's touchstart / pointerdown may not start sound, only touchend / click may
        window.Audio = function (src) { this.src = src; this.paused = true; this.play = () => { const t = window.event && window.event.type; if (webkit && /touchstart|pointerdown/.test(t)) { window.__calls.push('refused'); return Promise.reject(new Error('NotAllowedError')); } this.paused = false; window.__calls.push('play'); return Promise.resolve(); }; this.pause = () => { this.paused = true; window.__calls.push('pause'); }; };
        window.liff = { isInClient: () => true, openWindow: () => { window.__opened++; }, init: () => new Promise(() => {}), isLoggedIn: () => false, getProfile: () => new Promise(() => {}) };
        const any = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : any, apply: () => any });
        const q = () => ({ where: q, orderBy: q, limit: q, get: async () => ({ docs: [], size: 0, empty: true, forEach() {} }), onSnapshot: () => () => {}, doc: () => ({ get: async () => ({ exists: false, data: () => null }), onSnapshot: () => () => {}, set: async () => {}, update: async () => {}, collection: q }) });
        const db = { collection: q, batch: () => ({ set() {}, update() {}, commit: async () => {} }), runTransaction: async () => {}, enablePersistence: async () => {}, settings() {} };
        window.firebase = new Proxy(function () {}, { get: (t, k) => { if (k === 'firestore') { const f = () => db; f.FieldValue = any; f.Timestamp = any; return f; } return k === 'then' ? undefined : any; }, apply: () => any });
    }, { webkit: !!opts.webkit, music: !!opts.music });
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(INDEX, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.evaluate(() => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
        if (typeof avatarBrowserInit === 'function') avatarBrowserInit();
    });
    return { ctx, page, errors };
}

(async () => {
    const browser = await chromium.launch();
    try {
        const { ctx, page, errors } = await open(browser);
        // theme off (6 Nov): nothing
        await page.evaluate(() => applySeasonTheme('off'));
        assert.equal(await page.locator('.xm-snow').count(), 0, 'no snow outside the Christmas theme');
        await page.mouse.click(2, 420);   // V101.466: the left edge (the 14th tile put a game door at 200, 700)
        assert.deepEqual(await page.evaluate(() => window.__calls), [], 'no music outside the theme');
        // theme on
        await page.evaluate(() => applySeasonTheme('xm'));
        await page.waitForTimeout(100);
        const snow = await page.evaluate(() => { const s = document.querySelector('.xm-snow'); const cs = getComputedStyle(s); return { n: s.children.length, pe: cs.pointerEvents, pos: cs.position, anim: getComputedStyle(s.firstElementChild).animationName, aria: s.getAttribute('aria-hidden') }; });
        assert.deepEqual(snow, { n: 26, pe: 'none', pos: 'fixed', anim: 'xmSnow', aria: 'true' }, 'snow A: 26 flakes over the page, taps go through: ' + JSON.stringify(snow));
        await page.mouse.click(2, 420);
        assert.deepEqual(await page.evaluate(() => window.__calls), [], 'V101.448: no music at the first tap (off by default)');
        // V101.276 pine forest (owner pick B): the page itself wears the theme
        const look = await page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundImage, strip: getComputedStyle(document.body, '::after').backgroundImage, foot: getComputedStyle(document.getElementById('intern-footer-line')).color }));
        assert.ok(look.bg.includes('rgb(15, 61, 46)'), 'pine background: ' + look.bg.slice(0, 80)); assert.ok(look.strip.includes('rgb(220, 38, 38)'), 'candy-cane strip on top');
        assert.equal(look.foot, 'rgb(209, 250, 229)', 'the version line turns light on the dark page');
        // the "how to turn it on" hint: once, at the first tap, English only, below the photo; holding the photo removes it
        await page.waitForTimeout(100);
        const hint = await page.evaluate(() => { const h = document.querySelector('.xm-hint'), img = document.getElementById('u-img').getBoundingClientRect(); return h ? { text: h.innerText.trim(), below: h.getBoundingClientRect().top >= img.bottom, pulse: !!document.querySelector('.xm-hint-pulse'), seen: localStorage.getItem('xm_hint_on_seen'), pe: getComputedStyle(h).pointerEvents } : null; });
        assert.deepEqual(hint, { text: '🎵 Hold your photo to turn the music on', below: true, pulse: true, seen: '1', pe: 'none' }, 'the hint shows at the first tap and never catches a tap: ' + JSON.stringify(hint));
        await page.mouse.click(2, 420); await page.mouse.click(2, 420);
        assert.deepEqual(await page.evaluate(() => window.__calls), [], 'more taps do not start the music');
        // long-press the photo → ON (the same hold as off), and the click after it does NOT open the browser
        const box = await page.locator('#u-img').boundingBox();
        const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
        const opened0 = await page.evaluate(() => window.__opened);
        await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
        let st = await page.evaluate(() => ({ calls: window.__calls.slice(-1)[0], pref: localStorage.getItem('xm_music'), opened: window.__opened }));
        assert.equal(await page.locator('.xm-hint, .xm-hint-pulse').count(), 0, 'holding the photo removes the hint');
        assert.equal(st.calls, 'play', 'long-press = music on'); assert.equal(st.pref, 'on', 'remembered');
        assert.equal(st.opened, opened0, 'the long-press does not open the browser');
        // long-press again → off
        await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
        st = await page.evaluate(() => ({ calls: window.__calls.slice(-1)[0], pref: localStorage.getItem('xm_music'), opened: window.__opened }));
        assert.equal(st.calls, 'pause', 'long-press = music off'); assert.equal(st.pref, 'off', 'remembered');
        assert.equal(st.opened, opened0, 'the long-press does not open the browser');
        // a normal tap still opens the browser, and does not restart the music
        await page.mouse.click(cx, cy);
        st = await page.evaluate(() => ({ last: window.__calls.slice(-1)[0], opened: window.__opened }));
        assert.equal(st.opened, opened0 + 1, 'a normal tap keeps "open in browser"'); assert.equal(st.last, 'pause', 'music stays off');
        // long-press again → on
        await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
        st = await page.evaluate(() => ({ last: window.__calls.slice(-1)[0], pref: localStorage.getItem('xm_music') }));
        await page.waitForTimeout(100); assert.equal(await page.locator('.xm-hint').count(), 0, 'the hint never comes back on this device');
        assert.deepEqual(st, { last: 'play', pref: 'on' }, 'long-press again = music on');
        // V101.286 (owner): quiet while a quiz is open — #quizModal shown = pause, closed = the music comes back (it was on before)
        const qm = (d) => page.evaluate((v) => { document.getElementById('quizModal').style.display = v; }, d);
        await qm('flex'); await page.waitForTimeout(50);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, 'quiz open = music paused');
        await page.mouse.click(2, 420); await page.mouse.click(2, 420);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, 'taps during the quiz do not restart it');
        await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, 'coming back to the app mid-quiz stays quiet');
        await qm('none'); await page.waitForTimeout(50);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), true, 'quiz closed = music back');
        // V101.369 (owner: "เสียง theme Christmas ไม่ควรแทรกมาเมื่อกดเกม"): the same for each game popup (they are made on first open)
        // V101.419 (owner: "หน้าสอนเล่นจริง ไม่ควรมีหิมะตกผ่าน หรือเมื่อเล่นเกม"): every game, and no snow while it is open
        const snowShown = () => page.evaluate(() => { const s = document.querySelector('.xm-snow'); return !!s && getComputedStyle(s).display !== 'none'; });
        // V101.474 (owner "เส้น theme แดงขาว ควรซ่อนไว้เมื่อเล่นเกม"): the fixed candy-cane tape (html.xm body::after) hides with the snow
        const tapeShown = () => page.evaluate(() => getComputedStyle(document.body, '::after').display !== 'none' && getComputedStyle(document.body, '::after').content !== 'none');
        assert.equal(await tapeShown(), true, 'the candy-cane tape shows on the plain page');
        for (const [open, id] of [['cerealOpen', 'cerealModal'], ['wolfOpen', 'wolfModal'], ['countOpen', 'countModal'], ['bwOpen', 'bwModal'], ['secretOpen', 'snModal'], ['rock13Open', 'r13Modal'], ['spotOpen', 'spModal'], ['midnightOpen', 'mmModal'], ['sealedOpen', 'sbModal'], ['liarOpen', 'llModal'], ['gridOpen', 'bgrModal'], ['houseOpen', 'hrModal'], ['escapeOpen', 'escModal'], ['partyOpen', 'ptModal'], ['signalOpen', 'sgModal'], ['mosaicOpen', 'mosModal'], ['tideOpen', 'tvModal'], ['fumeOpen', 'fhModal'], ['karaokeOpen', 'karModal'], ['snapOpen', 'snapModal']]) {
            await page.evaluate((f) => window[f](), open); await page.waitForTimeout(50);
            assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, open + ': game open = music paused');
            await page.waitForTimeout(500); assert.equal(await snowShown(), false, open + ': no snow over the game or its tour');
            assert.equal(await tapeShown(), false, open + ': V101.474 the candy-cane tape hides while the game is open');
            { const r = await page.evaluate((m) => { const c = document.getElementById(m).firstElementChild.getBoundingClientRect(); return [c.left + 12, c.top + 12]; }, id); await page.mouse.click(r[0], r[1]); }   // inside the popup — a backdrop tap closes it
            assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, open + ': taps in the game do not restart it');
            await page.evaluate((m) => { document.getElementById(m).style.display = 'none'; }, id); await page.waitForTimeout(50);
            assert.equal(await page.evaluate(() => window.xmMusic.isOn()), true, open + ': game closed = music back');
            await page.waitForTimeout(500); assert.equal(await snowShown(), true, open + ': game closed = snow back');
            assert.equal(await tapeShown(), true, open + ': V101.474 game closed = the tape back');
        }
        // V101.572 🚨 CODE ICH: its sheet (#ichModal) is made on open and removed on close — the same quiet as every game
        await page.evaluate(() => window.ichOpen()); await page.waitForTimeout(50);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, 'ichOpen: game open = music paused');
        await page.waitForTimeout(500); assert.equal(await snowShown(), false, 'ichOpen: no snow over the game'); assert.equal(await tapeShown(), false, 'ichOpen: the tape hides');
        await page.evaluate(() => window.ichClose()); await page.waitForTimeout(50);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), true, 'ichClose: music back');
        await page.waitForTimeout(500); assert.equal(await snowShown(), true, 'ichClose: snow back'); assert.equal(await tapeShown(), true, 'ichClose: the tape back');
        // V101.574 🫘 Kidney Rescue: its sheet (#kidneyModal) is made on open and removed on close — the same quiet as every game
        await page.evaluate(() => window.kidneyOpen()); await page.waitForTimeout(50);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, 'kidneyOpen: game open = music paused');
        await page.waitForTimeout(500); assert.equal(await snowShown(), false, 'kidneyOpen: no snow over the game'); assert.equal(await tapeShown(), false, 'kidneyOpen: the tape hides');
        await page.evaluate(() => window.kidneyClose()); await page.waitForTimeout(50);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), true, 'kidneyClose: music back');
        await page.waitForTimeout(500); assert.equal(await snowShown(), true, 'kidneyClose: snow back'); assert.equal(await tapeShown(), true, 'kidneyClose: the tape back');
        // V101.512 (owner: "หาก Daily Quiz เปิดอยู่ หิมะควรหยุด"): the 🧠 Daily Quiz sheet (#dq-sheet, made on open, removed on close) = no snow
        await page.evaluate(() => { const d = document.createElement('div'); d.id = 'dq-sheet'; document.body.appendChild(d); }); await page.waitForTimeout(500);
        assert.equal(await snowShown(), false, 'Daily Quiz open = no snow');
        await page.evaluate(() => document.getElementById('dq-sheet').remove()); await page.waitForTimeout(500);
        assert.equal(await snowShown(), true, 'Daily Quiz closed = snow back');
        // music turned off by the user → a quiz open / close never turns it on
        await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false);
        await qm('flex'); await page.waitForTimeout(50); await qm('none'); await page.waitForTimeout(50);
        assert.equal(await page.evaluate(() => window.xmMusic.isOn()), false, 'off stays off after a quiz');
        await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
        // theme switched off → snow gone, music paused
        await page.evaluate(() => applySeasonTheme('off')); await page.waitForTimeout(100);
        assert.equal(await page.locator('.xm-snow').count(), 0); assert.equal(await page.evaluate(() => window.__calls.slice(-1)[0]), 'pause', 'theme off = music off');
        assert.deepEqual(errors.filter(e => /christmas|xm/i.test(e)), [], 'no errors from christmas.js');
        await ctx.close();
        // V101.283: iPhone — the first tap's touchstart is refused, its touchend starts the music (one tap is enough) — on a device that turned it on
        const w = await open(browser, { webkit: true, music: true });
        await w.page.evaluate(() => applySeasonTheme('xm')); await w.page.waitForTimeout(100);
        await w.page.tap('#main-app', { position: { x: 3, y: 3 } }); await w.page.waitForTimeout(150);   // V101.455: a corner, not the middle (the 13th tile moved a game door under the middle of the page)
        assert.equal(await w.page.evaluate(() => window.xmMusic.isOn()), true, 'music starts on the first tap on iPhone: ' + JSON.stringify(await w.page.evaluate(() => window.__calls)));
        await w.ctx.close();
        // V101.286: the first tap of the session lands inside an open quiz → no music until the quiz closes
        const qz = await open(browser, { music: true });
        await qz.page.evaluate(() => { applySeasonTheme('xm'); document.getElementById('quizModal').style.display = 'flex'; }); await qz.page.waitForTimeout(100);
        await qz.page.mouse.click(2, 420);
        assert.deepEqual(await qz.page.evaluate(() => window.__calls), [], 'first tap inside a quiz: no music');
        await qz.page.evaluate(() => { document.getElementById('quizModal').style.display = 'none'; }); await qz.page.waitForTimeout(50);
        await qz.page.mouse.click(2, 420);
        assert.equal(await qz.page.evaluate(() => window.xmMusic.isOn()), true, 'after the quiz, the next tap starts it');
        await qz.ctx.close();
        // V101.448: a device that turned the music on hears it from the first tap on the next visit; a fresh device hears nothing
        const back = await open(browser, { music: true });
        await back.page.evaluate(() => applySeasonTheme('xm')); await back.page.waitForTimeout(100); await back.page.mouse.click(2, 420);
        assert.deepEqual(await back.page.evaluate(() => window.__calls), ['play'], 'turned on before = plays at the first tap');
        assert.equal(await back.page.locator('.xm-hint').count(), 0, 'no "turn it on" hint while it plays');
        await back.ctx.close();
        // reduced motion: no snow
        const r = await open(browser, { reduced: true });
        await r.page.evaluate(() => applySeasonTheme('xm')); await r.page.waitForTimeout(100);
        assert.equal(await r.page.evaluate(() => getComputedStyle(document.querySelector('.xm-snow')).display), 'none', 'still for reduced motion');
        await r.ctx.close();
        console.log('PASS: Christmas — snow A (26 flakes, taps go through, theme only, off for reduced motion); music off by default; long-press photo = on / off (remembered), a tap still opens the browser');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
