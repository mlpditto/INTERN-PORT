// 🏮 Question Lanterns (docs/features/question-lanterns.md) on the REAL public/index.html (intern) and public/admin.html (presenter), file://, network blocked,
// an in-memory db that records every batch. 320 / 390 / 1024 px, EN · TH · KO. SHOT=<dir> writes PNGs (made-up questions only).
'use strict';
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOT = process.env.SHOT || '';
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); }, eq = (a, b, m) => { n++; assert.deepEqual(a, b, m); };
const idx = fs.readFileSync('public/index.html', 'utf8'), adm = fs.readFileSync('public/admin.html', 'utf8'), js = fs.readFileSync('public/question-lanterns.js', 'utf8');

for (const [f, s, v] of [['index', idx, 'V101'], ['admin', adm, 'V102']]) ok(new RegExp(`question-lanterns\\.css\\?v=${v}\\.\\d+`).test(s) && new RegExp(`question-lanterns\\.js\\?v=${v}\\.\\d+" defer`).test(s), f + ': css + js loaded with ?v=');
ok(/id="pane-mission-reflection"[\s\S]{0,1200}id="section-lanterns"><\/div>\s*<div id="rl-integrated-area"/.test(idx) && idx.split('id="section-lanterns"').length === 2 && !/present:\s*true/.test(idx), 'intern: one row, on top of the Journal; no presenter view');
ok(/id="btn-lanterns" onclick="QuestionLanterns\.open\(\{present:true\}\)"/.test(adm), 'admin: ⋯ ▸ 🏮 opens the presenter view');
ok(!/httpsCallable|callAIProxy|awardAct|sendLine|fetch\(|storage\(\)/i.test(js.replace(/\/\/.*$/gm, '')), 'no AI, no points, no LINE, no Storage, no network call of its own');

const QS = [
    ['a', 'ลูกค้าขอซื้อยาปฏิชีวนะเอง ควรเริ่มคุยอย่างไรไม่ให้เขารู้สึกโดนปฏิเสธ', 14, '', 'open'], ['b', 'เวลาเจอใบสั่งยาที่อ่านลายมือไม่ออก พี่ ๆ ทำอย่างไร', 11, 'น้องเอ (สมมติ)', 'open'],
    ['c', 'ยาน้ำเด็ก คำนวณขนาดตามน้ำหนักแล้วได้เลขไม่ลงตัว ปัดอย่างไร', 9, '', 'open'], ['d', 'ขอเทคนิคจำชื่อการค้ากับชื่อสามัญให้เร็วขึ้น', 6, '', 'open'],
    ['e', 'ถ้าตอบลูกค้าผิดไปแล้วนึกได้ทีหลัง ควรทำอย่างไร', 5, 'น้องบี (สมมติ)', 'open'], ['f', 'สัปดาห์หน้าต้องเตรียมอะไรก่อนเข้าเวร', 8, '', 'done']];

function fake() {   // window.db stand-in (runs in the page)
    window.db = undefined;
    const D = window.__D = { lantern_questions: {}, lantern_askers: {}, lantern_votes: {} }, subs = new Set(), W = window.__W = [];
    let id = 0; window.__fail = false; window.__reads = [];
    const TS = { ts: 1 }, conv = (old, d) => { const o = Object.assign({}, old); for (const k in d) o[k] = d[k] === TS ? { toMillis: () => 1e12 + (++id) } : d[k] && d[k].inc ? (o[k] || 0) + d[k].inc : d[k]; return o; };
    const snap = (c, f) => ({ docs: Object.keys(D[c]).filter(k => !f || D[c][k][f[0]] === f[1]).map(k => ({ id: k, data: () => D[c][k] })) });
    const fire = () => subs.forEach(s => s(snap('lantern_questions'))); window.__fire = fire; window.__subs = subs;
    const commit = ops => new Promise((res, rej) => setTimeout(() => { if (window.__fail) { rej(Object.assign(new Error('denied'), { code: 'permission-denied' })); return; } W.push(ops.map(o => [o[0], o[1].c, o[2] ? Object.keys(o[2]).sort().join() : ''])); ops.forEach(([op, r, d]) => { if (op === 'delete') delete D[r.c][r.id]; else D[r.c][r.id] = conv(op === 'update' ? D[r.c][r.id] : {}, d); }); fire(); res(); }, window.__ms || 60));
    const q = (c, f) => ({ orderBy: () => q(c, f), limit: () => q(c, f), where: (k, op, v) => q(c, [k, v]), get: () => { window.__reads.push([c, f]); return Promise.resolve(snap(c, f)); },
        onSnapshot: (cb, bad) => { if (window.__noread) { setTimeout(() => bad({ code: 'permission-denied' }), 5); return () => {}; } subs.add(cb); setTimeout(() => cb(snap(c)), 5); return () => subs.delete(cb); },
        doc: k => { const r = { c, id: k || 'n' + (++id) }; r.update = d => commit([['update', r, d]]); return r; } });
    QuestionLanterns.api.db = { collection: c => q(c), batch: () => { const o = []; return { set: (r, d) => o.push(['set', r, d]), update: (r, d) => o.push(['update', r, d]), delete: r => o.push(['delete', r]), commit: () => commit(o) }; } };
    firebase.firestore.FieldValue.serverTimestamp = () => TS; firebase.firestore.FieldValue.increment = v => ({ inc: v });
}
async function open(browser, file, w, h, lang) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 700 ? 2 : 1, isMobile: w < 700, hasTouch: w < 700, timezoneId: 'Asia/Bangkok' }), page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => { if (/question-lanterns/.test(e.stack || '')) errors.push(e.message); });
    await page.addInitScript(lang => {
        const p = () => new Proxy(function () {}, { get: (t, k) => k in t ? t[k] : k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : (t[k] = p()), apply: () => p(), construct: () => p(), set: (t, k, v) => { t[k] = v; return true; } });
        window.firebase = p(); try { localStorage.setItem('internGuideSeen', '1'); localStorage.setItem('journalTourSeen', '1'); localStorage.setItem('uiLangTH', lang === 'th' ? '1' : '0'); localStorage.setItem('uiLangKR', lang === 'ko' ? '1' : '0'); } catch (e) {}
    }, lang);
    await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
    await page.goto(pathToFileURL(path.resolve('public/' + file)).href, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.QuestionLanterns);
    await page.evaluate(fake);
    await page.evaluate(({ QS, lang }) => {
        QS.forEach((q, i) => { __D.lantern_questions[q[0]] = { text: q[1], votes: q[2], name: q[3], status: q[4], createdAt: { toMillis: () => 1e9 + i } }; });
        document.body.classList.toggle('lang-th-on', lang === 'th'); document.body.classList.toggle('lang-kr-on', lang === 'ko');
        window.ensureFirebaseAuthReady = () => Promise.resolve({ uid: 'A1' }); window.__links = []; window.ensureAuthLink = () => { __links.push(__reads.length + '/' + __W.length); return Promise.resolve(); };
    }, { QS, lang });
    return { page, errors, ctx };
}
const shot = async (page, name) => { if (SHOT) await page.screenshot({ path: path.join(SHOT, name), animations: 'disabled' }); };
const order = page => page.$$eval('#ql-ov .ql-q', a => a.map(x => x.dataset.id));
const count = (page, id) => page.$eval(`#ql-ov [data-id=${id}] .ql-vote`, e => parseInt(e.textContent, 10));
const fits = page => page.evaluate(() => { const o = document.getElementById('ql-ov'), bad = [...o.querySelectorAll('button,input[type=text],textarea,label')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [e.className || e.tagName, r.width, r.height, r.left, r.right]; }).filter(r => r[1] < 44 || r[2] < 43.9 || r[3] < 0 || r[4] > innerWidth + .5); return { wide: o.scrollWidth > o.clientWidth, bad }; });
const contrast = page => page.evaluate(() => {   // text against its nearest solid background; the lantern gradient by its darkest / lightest stop
    const rgb = s => (s.match(/[\d.]+/g) || []).map(Number), lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, out = [];
    document.querySelectorAll('#ql-ov *').forEach(e => { if (!e.getClientRects().length || ![...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim())) return; const c = lum(rgb(getComputedStyle(e).color)); let b = e, bg = [255, 246, 227];
        for (; b && b.id !== 'ql-ov'; b = b.parentElement) { const s = getComputedStyle(b), v = rgb(s.backgroundColor); if (s.backgroundImage.startsWith('linear')) { bg = [240, 138, 28]; break; } if (v.length === 3 || v[3] > .9) { bg = v; break; } }
        const g = lum(bg), r = (Math.max(c, g) + .05) / (Math.min(c, g) + .05); if (r < 4.5) out.push([e.className || e.tagName, e.textContent.slice(0, 20), +r.toFixed(2)]); });
    return out;
});

(async () => {
    const browser = await chromium.launch();
    try {
        for (const [w, lang] of [[320, 'th'], [390, 'th'], [390, 'en'], [320, 'ko'], [1024, 'th']]) {
            const tag = `${w} ${lang}: `, { page, errors, ctx } = await open(browser, 'index.html', w, w === 1024 ? 700 : 844, lang);
            await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const o = document.getElementById('loading-overlay'); if (o) o.style.setProperty('display', 'none', 'important'); userId = 'U1'; isPreview = false; window.myRegistered = true; document.dispatchEvent(new CustomEvent('lang-changed')); });
            const card = page.locator('#section-lanterns .ql-card'), title = { th: 'โคมคำถาม', en: 'Question Lanterns', ko: '질문 등불' }[lang];
            eq(await card.isVisible(), false, tag + 'not on Home'); await page.evaluate(() => { document.getElementById('kanban-content').style.display = 'block'; switchMissionTab('reflection'); }); ok(await page.evaluate(() => { const c = document.querySelector('#section-lanterns .ql-card').getBoundingClientRect(), j = document.getElementById('rl-integrated-area').getBoundingClientRect(); return c.height > 0 && c.bottom <= j.top; }), tag + 'Journal: the row is above the writing');
            ok((await card.innerText()).includes(title), tag + 'the row in the page language'); ok((await card.boundingBox()).height <= 64, tag + 'the card is one row');
            await card.scrollIntoViewIfNeeded(); await shot(page, `journal-${w}-${lang}.png`); await card.click();
            await page.waitForSelector('#ql-ov .ql-q'); eq(await order(page), ['a', 'b', 'c', 'd', 'e'], tag + 'waiting, most votes first');
            eq(await page.evaluate(() => __reads), [['lantern_votes', ['pid', 'U1']], ['lantern_askers', ['pid', 'U1']]], tag + 'reads only own votes / own askers');
            eq(await page.locator('#ql-ov [data-st], #ql-ov [data-del]').count(), 0, tag + 'an intern has no Answered and no 🗑 on others’ questions');
            eq(await page.evaluate(() => __links), ['0/0'], tag + 'the sign-in is linked before the first read');
            const f = await fits(page); ok(!f.wide && !f.bad.length, tag + 'no sideways scroll, targets ≥ 44 px ' + JSON.stringify(f)); eq(await contrast(page), [], tag + 'contrast ≥ 4.5');
            const vb = page.locator('#ql-ov [data-id=b] .ql-vote'); await vb.click(); await page.waitForFunction(() => __W.length === 1);
            await vb.click({ trial: true }); eq(await count(page, 'b'), 12, tag + 'a vote counts'); eq(await vb.getAttribute('aria-pressed'), 'true'); await shot(page, `list-${w}-${lang}.png`);
            eq(await page.evaluate(() => __W[0]), [['update', 'lantern_questions', 'votes'], ['set', 'lantern_votes', 'at,pid,qid']], tag + 'count + vote doc in one batch');
            await vb.focus(); await page.evaluate(() => { __D.lantern_questions.c.votes = 30; __fire(); }); eq((await order(page))[0], 'c', tag + 'a live vote moves a card'); ok(await vb.evaluate(e => e === document.activeElement), tag + 'a live update keeps the focus');
            await vb.click(); await page.waitForFunction(() => __W.length === 2); eq(await count(page, 'b'), 11, tag + 'the vote is taken back');
            await page.evaluate(() => { __fail = true; }); await vb.click(); await page.waitForFunction(() => document.querySelector('#ql-ov .ql-msg').textContent); eq([await count(page, 'b'), await vb.getAttribute('aria-pressed')], [11, 'false'], tag + 'a failed vote is undone and said'); await page.evaluate(() => { __fail = false; });
            await page.evaluate(() => { const t = __D.lantern_questions.d.text; __D.lantern_questions.d.text = '<img src=x onerror="window.__xss=1">'; __fire(); __D.lantern_questions.d.text = t; }); await page.waitForTimeout(50); eq([await page.evaluate(() => window.__xss), await page.locator('#ql-ov img').count()], [undefined, 0], tag + 'text is escaped'); await page.evaluate(() => __fire());
            // ask
            await page.click('#ql-ov .ql-new'); ok(await page.isChecked('#ql-ov input[type=checkbox]') && !(await page.isVisible('#ql-ov input[type=text]')), tag + 'no name by default'); ok(await page.isVisible('#ql-ov .ql-note.warn'), tag + 'the patient-data warning shows');
            const who = () => page.textContent('#ql-ov .ql-note.who'), admin = { th: 'แต่แอดมินตรวจสอบได้ว่าใครถาม', en: 'but an admin can check who asked', ko: '관리자는 누가 질문했는지 확인할 수 있어요' }[lang], w1st = await who(); ok(w1st.includes(admin) && await page.isVisible('#ql-ov .ql-note.who'), tag + 'says an admin can check who asked');
            await page.fill('#ql-ov textarea', 'โทรหาคนไข้ 081-234-5678 ได้ไหม'); await page.click('#ql-ov .go'); ok(await page.textContent('#ql-ov .ql-err'), tag + 'a phone number is stopped'); eq(await page.evaluate(() => __W.length), 2);
            await page.fill('#ql-ov textarea', 'x'.repeat(250)); eq(await page.inputValue('#ql-ov textarea').then(s => s.length) <= 250 && await page.getAttribute('#ql-ov textarea', 'maxlength'), '200', tag + '200 characters');
            await page.fill('#ql-ov textarea', { th: 'อาหารเสริมกินคู่กับยาความดันได้ไหม', en: 'Can this supplement go with blood pressure pills?', ko: '혈압약과 영양제를 같이 먹어도 되나요?' }[lang]);
            const d = await fits(page); ok(!d.bad.length, tag + 'ask sheet fits, targets ≥ 44 px ' + JSON.stringify(d.bad)); eq(await contrast(page), [], tag + 'ask contrast'); await shot(page, `ask-${w}-${lang}.png`);
            // a phone in the nickname, then a language change with the sheet open: the draft stays, every word changes
            await page.uncheck('#ql-ov input[type=checkbox]'); await page.fill('#ql-ov input[type=text]', '๐๘๑-๒๓๔-๕๖๗๘'); await page.click('#ql-ov .go'); ok(await page.textContent('#ql-ov .ql-err') && await page.$eval('#ql-ov input[type=text]', e => e === document.activeElement), tag + 'a phone in the nickname: said, focus there');
            ok(await who() !== w1st && (await who()).includes(admin), tag + 'with a nickname the note says others see it'); await shot(page, `ask-name-${w}-${lang}.png`); await page.fill('#ql-ov input[type=text]', 'Nick'); eq(await page.textContent('#ql-ov .ql-err'), '', tag + 'fixing it clears the message');
            const words = () => page.evaluate(() => ['h1', '.ql-new', '[data-tab=open]', '.go', '.ql-note.warn', '.ql-note.who'].map(s => document.querySelector('#ql-ov ' + s).textContent)), w0 = await words(), draft = await page.inputValue('#ql-ov textarea'), other = lang === 'ko' ? 'en' : 'ko', set = l => page.evaluate(l => { document.body.classList.toggle('lang-th-on', l === 'th'); document.body.classList.toggle('lang-kr-on', l === 'ko'); document.dispatchEvent(new CustomEvent('lang-changed')); }, l);
            await set(other); const w1 = await words(); ok(w0.every((x, i) => x !== w1[i]), tag + 'the open board changes language'); eq(await page.evaluate(() => [document.querySelector('.ql-dlg').open, document.querySelector('#ql-ov textarea').value, document.querySelector('#ql-ov input[type=text]').value]), [true, draft, 'Nick'], tag + 'the draft stays'); await set(lang); eq(await words(), w0);
            await page.evaluate(() => { __fail = true; }); await page.click('#ql-ov .go'); await page.waitForFunction(() => document.querySelector('#ql-ov .ql-err').textContent); ok(await page.inputValue('#ql-ov textarea'), tag + 'a failed send keeps the text');
            await page.evaluate(l => { document.querySelector('#ql-ov .go').click(); document.body.classList.toggle('lang-th-on', false); document.body.classList.toggle('lang-kr-on', l === 'ko'); document.dispatchEvent(new CustomEvent('lang-changed')); }, other); await page.waitForFunction(w => document.querySelector('#ql-ov h1').textContent === w, w1[0]); ok(await page.textContent('#ql-ov .ql-err'), tag + 'a language change while sending keeps the failure message'); await set(lang); await page.evaluate(() => { __fail = false; });
            await page.click('#ql-ov .go'); await page.waitForFunction(() => __W.length === 3);
            eq(await page.evaluate(() => __W[2]), [['set', 'lantern_questions', 'createdAt,name,status,text,votes'], ['set', 'lantern_askers', 'createdAt,pid'], ['set', 'lantern_votes', 'at,pid,qid']], tag + 'the public doc holds no person');
            await page.waitForFunction(() => !document.querySelector('.ql-dlg').open); await page.click('#ql-ov .ql-new'); eq(await page.evaluate(() => [document.querySelector('#ql-ov input[type=checkbox]').checked, document.querySelector('#ql-ov input[type=text]').hidden, document.querySelector('#ql-ov input[type=text]').value]), [true, true, ''], tag + 'the next question starts without the nickname'); eq(await who(), w1st, tag + 'and with the no-name note'); await page.click('#ql-ov .no');
            eq((await order(page)).length, 6, tag + 'the question is on the board'); const del = page.locator('#ql-ov [data-del]'); eq(await del.count(), 1, tag + 'only the own question has 🗑');
            await del.click(); eq(await page.evaluate(() => __W.length), 3, tag + '1st tap asks'); await del.click(); await page.waitForFunction(() => __W.length === 4); eq((await order(page)).length, 5, tag + '2nd tap removes');
            await page.click('#ql-ov [data-tab=done]'); eq(await order(page), ['f'], tag + 'answered tab'); eq(await page.locator('#ql-ov button.ql-vote').count(), 0, tag + 'no vote on an answered one');
            await page.click('#ql-ov .ql-moon'); eq(await page.locator('#ql-ov .ql-fly').count() >= 1, true, tag + 'the moon releases a lantern');
            await page.keyboard.press('Escape'); await page.waitForFunction(() => __subs.size === 0); eq(await page.evaluate(() => [document.getElementById('ql-ov').open, __subs.size, document.documentElement.style.overflow]), [false, 0, ''], tag + 'Esc closes and stops listening');
            await page.evaluate(() => { isPreview = true; __links.length = 0; }); await card.click(); await page.waitForSelector('#ql-ov .ql-q'); await page.click('#ql-ov [data-id=b] .ql-vote'); await page.click('#ql-ov .ql-new'); eq(await page.evaluate(() => [__W.length, document.querySelector('.ql-dlg').open]), [4, false], tag + 'LIFF preview writes nothing'); eq(await page.evaluate(() => __links), [], tag + 'LIFF preview does not link the admin sign-in');
            await page.click('#ql-ov .ql-x'); await page.evaluate(() => { isPreview = false; __noread = true; }); await card.click(); await page.waitForFunction(() => document.querySelector('#ql-ov .ql-msg').textContent); ok(true, tag + 'a refused read says so');
            eq(errors, [], tag + 'no errors'); await ctx.close();
        }
        {
            const { page, ctx } = await open(browser, 'index.html', 390, 844, 'en'), P = s => page.evaluate(s => QuestionLanterns.looksPersonal(s), s);
            for (const s of ['081-234-5678', '๐๘๑-๒๓๔-๕๖๗๘', '０８１２３４５６７８', '081  234  5678', '(081) 234 5678']) eq(await P(s), true, 'stopped: ' + s);
            for (const s of ['BP 120/80 130/85', 'Paracetamol 500 mg x 10', 'อายุ ๖๕ ปี ๒ โรค']) eq(await P(s), false, 'allowed: ' + s);
            await ctx.close();
        }
        {   // a slow send, the board closed and opened again; a language change after an error; closed before the sign-in is ready
            const { page, errors, ctx } = await open(browser, 'index.html', 390, 844, 'th'), Q = '#ql-ov ', err = () => page.textContent(Q + '.ql-err');
            await page.evaluate(() => { userId = 'U1'; isPreview = false; window.myRegistered = true; QuestionLanterns.open(); }); await page.waitForSelector(Q + '.ql-q');
            const set = l => page.evaluate(l => { document.body.classList.toggle('lang-th-on', l === 'th'); document.dispatchEvent(new CustomEvent('lang-changed')); }, l);
            await page.click(Q + '.ql-new'); await page.click(Q + '.go'); const short = await err(); await set('en'); eq([short, await err()], ['พิมพ์อย่างน้อย 5 ตัวอักษร', 'Write at least 5 characters.'], 'an error stays after a language change'); await set('th');
            const again = async fail => {
                await page.fill(Q + 'textarea', 'คำถามเก่า'); await page.evaluate(f => { __ms = 700; __fail = f; }, fail); await page.click(Q + '.go');
                await page.evaluate(() => QuestionLanterns.close()); await page.waitForFunction(() => __subs.size === 0); await page.evaluate(() => QuestionLanterns.open()); await page.waitForSelector(Q + '.ql-q'); await page.click(Q + '.ql-new'); await page.fill(Q + 'textarea', 'คำถามใหม่');
                await set('en'); eq(await page.textContent(Q + 'h1').then(s => s.startsWith('Question Lanterns')), true, 'the language still changes while the old send runs'); await set('th');
            }, now = () => page.evaluate(() => [document.querySelector('.ql-dlg').open, document.querySelector('#ql-ov textarea').value, document.querySelector('#ql-ov .go').disabled]);
            await again(false); await page.waitForFunction(() => __W.length === 1); await page.waitForTimeout(50); eq(await now(), [true, 'คำถามใหม่', false], 'an old send that ends does not close or clear the new sheet'); eq(await page.locator(Q + '[data-del]').count(), 1, 'the old question is there, as an own one');
            await again(true); await page.waitForFunction(() => document.querySelector('#ql-ov .ql-msg').textContent); eq(await now(), [true, 'คำถามใหม่', false], 'an old send that fails is said on the board, the new sheet stays');
            await page.evaluate(() => QuestionLanterns.close()); await page.waitForFunction(() => __subs.size === 0);
            await page.evaluate(() => { __links.length = 0; window.ensureFirebaseAuthReady = () => new Promise(r => setTimeout(r, 150)); QuestionLanterns.open(); QuestionLanterns.close(); }); await page.waitForTimeout(300); eq(await page.evaluate(() => __links), [], 'closed before the sign-in is ready: no link');
            eq(errors, [], 'reopen: no errors'); await ctx.close();
        }
        for (const [w, h] of [[390, 844], [1024, 700]]) {
            const tag = `presenter ${w}: `, { page, errors, ctx } = await open(browser, 'admin.html', w, h, 'th');
            await page.evaluate(() => { document.getElementById('nika-tools').open = true; for (let e = document.getElementById('btn-lanterns').parentElement; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') e.style.setProperty('display', 'block', 'important'); }); const bh = await page.$eval('#btn-lanterns', e => [e.getBoundingClientRect().height, e.hasAttribute('title')]); ok(bh[0] > 0 && bh[0] <= 52 && !bh[1], tag + 'one line in the ⋯ menu ' + bh);
            await page.evaluate(() => document.getElementById('btn-lanterns').click()); await page.waitForSelector('#ql-ov .ql-q'); await shot(page, `presenter-${w}-th.png`);
            eq(await page.evaluate(() => [__reads.length, document.querySelectorAll('#ql-ov button.ql-vote, #ql-ov .ql-ask').length]), [0, 0], tag + 'never reads who asked or voted; no vote, no ask'); eq(await page.$eval('#ql-ov .ql-b p', e => getComputedStyle(e).fontSize), '22px', tag + 'big text');
            const f = await fits(page); ok(!f.wide && !f.bad.length, tag + 'fits ' + JSON.stringify(f)); eq(await contrast(page), [], tag + 'contrast');
            await page.click('#ql-ov [data-id=a] [data-st]'); await page.waitForFunction(() => __W.length === 1); eq(await page.evaluate(() => __W[0]), [['update', 'lantern_questions', 'status']]); eq(await order(page), ['b', 'c', 'd', 'e'], tag + 'answered leaves the list');
            await page.click('#ql-ov [data-tab=done]'); eq(await order(page), ['a', 'f']); await page.click('#ql-ov [data-id=a] [data-st]'); await page.waitForFunction(() => __W.length === 2); eq(await order(page), ['f'], tag + '↩ puts it back');
            await page.click('#ql-ov [data-del]'); await page.click('#ql-ov .ql-tab[data-tab=open]'); await page.click('#ql-ov [data-tab=done]'); await page.click('#ql-ov [data-del]'); eq(await page.evaluate(() => __W.length), 2, tag + 'going elsewhere cancels 🗑'); await page.click('#ql-ov [data-del]'); await page.waitForFunction(() => __W.length === 3);
            eq(await page.evaluate(() => __W[2]), [['delete', 'lantern_questions', ''], ['delete', 'lantern_askers', '']], tag + 'removes the question and who asked'); eq(errors, [], tag + 'no errors'); await ctx.close();
        }
        console.log(`PASS: question lanterns — ${n} checks (intern 320 / 390 / 1024, TH · EN · KO; presenter 390 / 1024)`);
    } finally { await browser.close(); }
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
