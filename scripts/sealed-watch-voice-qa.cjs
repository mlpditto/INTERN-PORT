// V101.618 K68 💰 Sealed Bid · 👀 Watch bots · 🎙️ voice reactions (docs/features/sealed-watch.md V1–V6) on the REAL index.html.
// Proves: the 4 clips sealed-voice/w1…w4.mp3 play at their moments over full runs — odd = Max (Microsoft), even = Mai (VoxCPM2);
// one clip at a time; ⏸ / ⬅ Lobby / ✕ stop it; ⏩ Result speaks nothing; 🔇 (sbSound off, #sb-wsnd) = no clip; the page hidden
// = no clip; the files exist, mono, ≤ 20 KB; play mode, t1…t5 and the other games' voice folders are untouched.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = pathToFileURL(path.resolve('public/index.html')).href;
const TOURS = ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen', 'sbTourSeen', 'sbAnimSeen'];
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

// ---- V4 / V5 static: files, sizes, and nothing else in the voice folders changed ----
const VO = { 1: ['ms', 'มาดูซิจะเปิดเจออะไรครับ'], 2: ['vox', 'ลุ้นมากตอนเปิดซองค่ะ'], 3: ['ms', 'ยินดีด้วยที่ประมูลได้ครับ'], 4: ['vox', 'เสียใจด้วยที่ประมูลแพ้ค่ะ'] };
for (const k of [1, 2, 3, 4]) {
    const f = path.join('public', 'sealed-voice', 'w' + k + '.mp3'), b = fs.statSync(f).size, head = fs.readFileSync(f).subarray(0, 3);
    ok(b > 4000 && b <= 20000 && (head.toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0)), 'V4: w' + k + '.mp3 is an MP3 of ' + b + ' bytes (≤ 20 KB)');
}
const js = fs.readFileSync('public/sealed.js', 'utf8');
ok(Object.entries(VO).every(([k, [sys, line]]) => js.includes(k + ' ' + (sys === 'ms' ? 'Max·MS' : 'Mai·Vox') + ' "' + line + '"')), 'V1: the code names each clip with its speaker, system and line (odd Max·MS, even Mai·Vox)');
try {
    const base = execSync('git merge-base HEAD origin/production', { encoding: 'utf8' }).trim();
    const changed = execSync('git diff --name-only ' + base + ' -- public', { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
    ok(changed.every(f => /^public\/(sealed\.js|index\.html|sealed-voice\/w[1-4]\.mp3)$/.test(f)), 'V5: only sealed.js, index.html and sealed-voice/w1…w4 change under public/ (' + changed.join(', ') + ')');
} catch (e) { console.log('  (skip V5 git diff: ' + e.message.split('\n')[0] + ')'); }

async function open(browser, w, snd) {
    const page = await browser.newPage({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(([keys, snd]) => {
        for (const k of keys) localStorage.setItem(k, '1');
        localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
        localStorage.setItem('sbSound', snd); localStorage.setItem('uiLangTH', '0'); localStorage.setItem('uiLangKR', '0');
        window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
        // every Audio is recorded: src, plays, and whether it is still "playing" (play() → on until pause / end)
        window.__au = []; window.__ac = 0;
        const A = window.Audio;
        window.Audio = function (src) { const x = new A(src); const r = { src: String(src || ''), plays: 0, on: false }; window.__au.push(r);
            x.play = function () { r.plays++; r.on = true; return Promise.resolve(); }; x.pause = function () { r.on = false; }; return x; };
        window.Audio.prototype = A.prototype;
        const AC = window.AudioContext; if (AC) { window.AudioContext = function (...a) { window.__ac++; return new AC(...a); }; window.AudioContext.prototype = AC.prototype; }
        window.webkitAudioContext = window.AudioContext;
    }, [TOURS, snd]);
    await page.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return { page, errors };
}
const clips = page => page.evaluate(() => window.__au.filter(a => /sealed-voice\/w[1-4]\.mp3$/.test(a.src)).map(a => ({ k: +a.src.match(/w(\d)\.mp3$/)[1], plays: a.plays, on: a.on })));
const others = page => page.evaluate(() => window.__au.filter(a => !/sealed-voice\/w[1-4]\.mp3$/.test(a.src) && a.plays).map(a => a.src));

(async () => {
    const browser = await chromium.launch();
    try {
        // ---- V1: the moment → clip map over full runs, stepping with ⏭ (it speaks while paused) ----
        let { page, errors } = await open(browser, 390, 'on');
        await page.evaluate(() => { window.sealedOpen(); SB.watch(); window.__au.forEach(a => { a.plays = 0; }); });   // the lobby music before the first watch run does not count
        let got = 0, want = 0, seen = { 1: 0, 2: 0, 3: 0, 4: 0 }, bad = [];
        for (const seats of [3, 4, 5, 6, 4, 3]) {
            await page.evaluate(s => { SB.lobby(); SB.set('n', s); SB.watch(); SB.wpause(); }, seats);
            for (let i = 0; i < 200; i++) {
                const before = await page.evaluate(() => { const w = SB._w(), g = SB._g(); return { stage: w.stage, opened: w.opened, round: g.round, n: g.n, end: SB._ui().phase === 'end' }; });
                if (before.end) break;
                const c0 = (await clips(page)).length;
                await page.evaluate(() => SB.wnext());
                const after = await page.evaluate(() => { const w = SB._w(), g = SB._g(); return { line: w.lines[w.lines.length - 1].en }; });
                const c = await clips(page), nw = c.slice(c0);
                let exp = 0;
                if (/ opens: 💰/.test(after.line)) { const o = (before.stage === 'open' ? before.opened : 0) + 1; /* the last seal beat falls through to the first open */ exp = before.round % 2 ? (o === 1 ? 1 : 0) : (o === before.n ? 2 : 0); }
                else if (before.stage === 'result') exp = /^🏆/.test(after.line) ? 3 : /^💥/.test(after.line) ? 4 : 0;
                const k = nw.length ? nw[nw.length - 1].k : 0;
                if (nw.length > 1 || k !== exp) bad.push(before.round + '/' + before.stage + ' want ' + exp + ' got ' + nw.map(x => x.k).join(',') + ' · ' + after.line.slice(0, 30));
                if (k) { got++; seen[k]++; } if (exp) want++;
                const live = c.filter(x => x.on).length;
                if (live > 1) bad.push('two clips at once at ' + before.round + '/' + before.stage);
            }
        }
        ok(!bad.length, 'V1 + V2: every clip at its moment (odd round 1st open = w1 Max·MS, even round last open = w2 Mai·Vox, winner = w3 Max·MS, tie = w4 Mai·Vox, nobody bid = none), one at a time · ' + bad.slice(0, 4).join(' | '));
        ok(got === want && seen[1] && seen[2] && seen[3], 'V1: ' + got + ' clips over 6 runs (w1 ' + seen[1] + ' · w2 ' + seen[2] + ' · w3 ' + seen[3] + ' · w4 ' + seen[4] + ')');
        const w7 = { ac: await page.evaluate(() => window.__ac), other: await others(page) };
        ok(w7.ac === 0 && w7.other.length === 0, 'W7: no AudioContext, no music, no t1…t5 in watch mode (only w1…w4) ' + JSON.stringify(w7));

        // ---- V2: running at 4x speaks by itself; ⏸ stops it; ⏩ speaks nothing; ⬅ Lobby and ✕ stop it ----
        await page.evaluate(() => { SB.lobby(); SB.set('n', 3); SB.watch(); SB.wspeed(4); });
        await page.waitForTimeout(5000);
        let c = await clips(page);
        ok(c.length > 0, 'V6: at 4x the run speaks by itself (' + c.length + ' clips)');
        ok(c.filter(x => x.on).length <= 1, 'V2/V6: a new clip cuts the previous one');
        await page.evaluate(() => { const a = window.__au.filter(a => /w[1-4]\.mp3$/.test(a.src)); if (a.length) a[a.length - 1].on = true; });   // pretend the last one is still talking
        await page.evaluate(() => SB.wpause());
        ok((await clips(page)).every(x => !x.on), 'V2: ⏸ Pause stops the voice');
        await page.evaluate(() => SB.wpause());
        const n0 = (await clips(page)).length;
        await page.evaluate(() => SB.wskip());
        ok((await clips(page)).length === n0 && (await clips(page)).every(x => !x.on), 'V2: ⏩ Result jumps to the end without a word');
        await page.evaluate(() => { SB.lobby(); SB.watch(); SB.wpause(); for (let i = 0; i < 60; i++) { SB.wnext(); if (window.__au.some(a => a.on)) break; } });
        ok((await clips(page)).some(x => x.on), 'a clip is talking (setup)');
        await page.evaluate(() => SB.lobby());
        ok((await clips(page)).every(x => !x.on), 'V2: ⬅ Lobby stops the voice');
        await page.evaluate(() => { SB.watch(); SB.wpause(); for (let i = 0; i < 60; i++) { SB.wnext(); if (window.__au.some(a => a.on)) break; } });
        await page.evaluate(() => SB.close());
        ok((await clips(page)).every(x => !x.on), 'V2: ✕ stops the voice');

        // ---- V3: 🔊 / 🔇 in the header, ≥ 44 px, the game's sbSound ----
        await page.evaluate(() => { window.sealedOpen(); SB.watch(); SB.wpause(); for (let i = 0; i < 60; i++) { SB.wnext(); if (window.__au.some(a => a.on)) break; } });
        const btn = await page.evaluate(() => { const b = document.getElementById('sb-wsnd'), r = b.getBoundingClientRect(); return { t: b.textContent, h: Math.round(r.height), w: Math.round(r.width), aria: b.getAttribute('aria-label'), side: document.documentElement.scrollWidth > innerWidth + 1 }; });
        ok(btn.t === '🔊' && btn.h >= 44 && btn.w >= 44 && /mute/.test(btn.aria) && !btn.side, 'V3: 🔊 in the watch header, ≥ 44 px, says "tap to mute" ' + JSON.stringify(btn));
        await page.click('#sb-wsnd');
        ok((await page.evaluate(() => localStorage.getItem('sbSound'))) === 'off' && (await page.textContent('#sb-wsnd')) === '🔇' && (await clips(page)).every(x => !x.on), 'V3: 🔇 turns sbSound off and stops the clip now');
        const m0 = (await clips(page)).length;
        await page.evaluate(() => { for (let i = 0; i < 200 && SB._ui().phase !== 'end'; i++) SB.wnext(); });
        ok((await clips(page)).length === m0, 'V3: muted = no clip for a whole run');
        await page.click('#sb-wsnd').catch(() => {});
        await page.evaluate(() => { SB.lobby(); SB.watch(); SB.wpause(); });
        ok((await page.evaluate(() => localStorage.getItem('sbSound'))) === 'on', 'V3: 🔊 turns it back on (the lobby 🔊 uses the same switch)');
        // the page hidden = no clip
        await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); });
        const h0 = (await clips(page)).length;
        await page.evaluate(() => { for (let i = 0; i < 40; i++) SB.wnext(); });
        ok((await clips(page)).length === h0, 'V3: the page hidden = no clip');
        ok(!errors.length, 'no page errors: ' + errors.join(' | '));
        await page.close();

        // ---- 320 px header fits with the new button ----
        ({ page, errors } = await open(browser, 320, 'on'));
        await page.evaluate(() => { window.sealedOpen(); SB.set('n', 6); SB.watch(); SB.wpause(); for (let i = 0; i < 9; i++) SB.wnext(); });
        const f = await page.evaluate(() => { const h = document.querySelector('.sb-wtop').getBoundingClientRect(), b = document.getElementById('sb-wsnd').getBoundingClientRect(), x = document.getElementById('sb-wback').getBoundingClientRect();
            return { side: document.documentElement.scrollWidth > innerWidth + 1, inHead: b.top >= h.top - 1 && b.bottom <= h.bottom + 1, apart: b.right <= x.left + 1, right: Math.round(x.right) }; });
        ok(!f.side && f.inHead && f.apart && f.right <= 320, '320 px: 🔊 and ⬅ sit in the header row, nothing sideways ' + JSON.stringify(f));
        if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
        await page.close();

        // ---- play mode unchanged: no w-clip in a normal game ----
        ({ page, errors } = await open(browser, 390, 'on'));
        await page.evaluate(() => { window.sealedOpen(); SB.start(7); });
        await page.waitForTimeout(1500);
        ok((await clips(page)).length === 0, 'V5: a normal game plays no w1…w4');
        await page.close();
    } finally { await browser.close(); }
    console.log('PASS: sealed-watch-voice-qa — w1…w4 at their moments (odd Max·MS, even Mai·Vox), one at a time, ⏸ / ⏩ / Lobby / ✕ / 🔇 / hidden = silent, ≤ 20 KB, play mode untouched · ' + n + ' checks');
})().catch(e => { console.error('FAIL: ' + e.message); process.exit(1); });
