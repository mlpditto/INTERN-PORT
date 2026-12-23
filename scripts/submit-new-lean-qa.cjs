// V101.85: Submit New — lean. No title / "Select Type" label above the chips (✕ ends the launchers row), Submit is the only footer button and stays pinned,
// the Case form is one inline row + a one-line note, the Disease System buttons are coloured by how many cases the intern has sent in that system
// (grey = none → greener = more, a small count badge; rejected cases do not count), a missing required field gets a red frame.
// The REAL public/index.html + submit-system-grid.css/js on a touch phone (file://, network blocked, Firebase stubbed). SHOT=<dir> writes a PNG.
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const INDEX = pathToFileURL(path.resolve('public/index.html')).href;
const idx = fs.readFileSync('public/index.html', 'utf8');
assert.ok(!/Select Type \/ /.test(idx), 'the "Select Type" label is gone');
assert.ok(!/Cancel \/ 취소/.test(idx), 'the footer Cancel button is gone');
assert.ok(idx.includes('class="u-x" onclick="closeUnifiedModal()"'), '✕ ends the one-line rail');

async function open(browser) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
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
    await page.waitForTimeout(600);
    await page.evaluate(() => {
        const D = n => new Date(Date.now() + n * 86400000);
        const key = n => schDateKey(D(n));
        window.__key = key;
        window.userId = 'U1';
        usersData = [{ id: 'U1', displayName: 'Sample', startDate: key(-60), endDate: key(394) }];
        window.myUserDoc = { id: 'U1', startDate: key(-60), endDate: key(394) };
        window.myCheckin = { lastDate: key(-1) };               // not checked in today -> a hollow "other" dot today
        window.myCasesCache = []; window.myReflectiveLogsCache = [];
        // two quests whose deadlines are long gone (MISSED, must draw nothing) + one quiz due in 2 days
        questsCache = [{ id: 'q1', title: 'Old quest A', isActive: true, deadline: D(-5) }, { id: 'q2', title: 'Old quest B', isActive: true, deadline: D(-12) }];
        quizzesCache = [{ id: 'z1', title: 'Vitamin B quiz', isActive: true, deadline: D(2) }];
        quizAttemptsCache = {}; mySubmissionsCache = {};
        schEventsCache = [{ id: 'e1', title: 'Journal club', eventDate: key(3), timeText: '09:00–10:00' }]; schMyEventInterests = {};
        schLoadEvents = () => {};
        const T = (n, type, title) => ({ submissionType: type, title, status: 'done', timestamp: D(n), id: type + n });
        const items = [T(-1, 'quiz', 'Pharmacology quiz'), T(-2, 'reflective', 'Daily reflection'), T(-3, 'case', 'Keratitis case')];
        getUnifiedAllItems = () => items;
        schCheckinDays = new Set();
        const ts = n => ({ toDate: () => D(n) });
        const row = (i, extra) => Object.assign({ id: 'r' + i, timestamp: ts(0), status: 'approved' }, extra);
        monthlyProgress.update({ logs: [0, 1, 2, 3].map(i => row(i)), cases: [0, 1].map(i => row(i)), targets: { quiz: 30, log: 12, case: 8 }, save: () => Promise.resolve() });
        monthlyProgress.setQuizzes(Array.from({ length: 12 }, (_, i) => row(i, { quizId: 'qz' + i, isPractice: false })));
        internshipProgress.setPeriod({ personal: true, goal: { kind: 'monthly', target: 30 }, monthlyTarget: 30, history: {}, saveGoal: () => Promise.resolve() });
        internshipProgress.setAttempts(Array.from({ length: 12 }, (_, i) => ({ quizId: 'qz' + i, status: 'approved', isPractice: false, timestamp: ts(0) })));
        if (window.assignedGoals) assignedGoals.userOpen = () => {};
    });
    return { page, errors, ctx };
}

const hsl = c => { const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(c); return m ? (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255 : 1; };   // luminance 0..1

(async () => {
    const browser = await chromium.launch();
    try {
        const { page, errors, ctx } = await open(browser);
        await page.setViewportSize({ width: 390, height: 800 });
        await page.evaluate(() => {
            const D = n => new Date(Date.now() - n * 86400000);
            const ts = n => ({ toMillis: () => D(n).getTime(), toDate: () => D(n) });
            const c = (id, key, status, n) => ({ id, submissionType: 'case', title: '', status, timestamp: ts(n), metadata: { caseId: id, diseaseSystemKey: key } });
            const items = [];
            for (let i = 0; i < 7; i++) items.push(c('r' + i, 'respiratory', 'approved', i + 1));
            items.push(c('rx', 'respiratory', 'rejected', 9));                       // rejected: not counted
            for (let i = 0; i < 3; i++) items.push(c('c' + i, 'cardio', i ? 'approved' : 'pending', 10 + i));
            items.push(c('g0', 'gi', 'approved', 20));
            unifiedSubmissionsCache = items;                                       // the page's own top-level binding (not a window property)
            getUnifiedAllItems = () => unifiedSubmissionsCache;                    // the shared harness stubs it with its own sample rows
            try { openUnifiedModal(); } catch (e) { if (!/firebase\./.test(e.message)) throw e; }
        });
        await page.waitForTimeout(500);

        // ---- no header above the chips; the whole type rail is ONE line ending in ⋯ and ✕
        const top = await page.evaluate(() => {
            const card = document.getElementById('unified-submit-modal').firstElementChild.getBoundingClientRect();
            const chip = document.querySelector('.type-btn').getBoundingClientRect();
            return { gap: Math.round(chip.top - card.top), text: document.getElementById('unified-submit-modal').innerText };
        });
        assert.ok(top.gap <= 24, 'first type chip sits within 24px of the card top: ' + top.gap);
        assert.ok(!/Submit New|Select Type/.test(top.text), 'no title / label text above the chips');
        const rail = async () => page.evaluate(() => {
            const cells = [...document.querySelectorAll('.type-btn, #u-more-btn, .u-line > .u-x')].map(e => e.getBoundingClientRect());
            const line = document.querySelector('.u-line');
            return { n: cells.length, oneRow: Math.max(...cells.map(r => r.top)) - Math.min(...cells.map(r => r.top)) <= 2, minH: Math.round(Math.min(...cells.map(r => r.height))), minW: Math.round(Math.min(...cells.map(r => r.width))),
                overflow: line.scrollWidth - line.clientWidth, h: Math.round(line.getBoundingClientRect().height) };
        });
        const r390 = await rail();
        assert.equal(r390.n, 6, 'Case · Work · Explore · Event · ⋯ · ✕');
        assert.ok(r390.oneRow, 'all six on ONE row @390');
        assert.ok(r390.minH >= 44 && r390.minW >= 36 && r390.overflow <= 0 && r390.h <= 48, 'cells ≥44 tall, ≥36 wide, no overflow, rail ~44px: ' + JSON.stringify(r390));
        for (const w of [363, 340]) {
            await page.setViewportSize({ width: w, height: 800 });
            await page.waitForTimeout(250);
            const r = await rail();
            assert.ok(r.oneRow && r.overflow <= 0 && r.minW >= 36, 'one row, no overflow @' + w + ': ' + JSON.stringify(r));
        }
        await page.setViewportSize({ width: 390, height: 800 });
        await page.waitForTimeout(250);
        // only the picked type shows its name; the others are icons with an aria-label
        const names = async () => page.evaluate(() => [...document.querySelectorAll('.type-btn')].map(b => ({ t: b.dataset.type, label: !!b.querySelector('div') && getComputedStyle(b.querySelector('div')).display !== 'none', aria: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed') })));
        let nm = await names();
        assert.deepEqual(nm.filter(n => n.label).map(n => n.t), ['case'], 'only Case shows its name');
        assert.ok(nm.every(n => n.aria), 'every chip has an aria-label');
        await page.evaluate(() => selectSubmissionType('work'));
        nm = await names();
        assert.deepEqual(nm.filter(n => n.label).map(n => n.t), ['work'], 'picking Work moves the name to Work');
        assert.equal(nm.find(n => n.t === 'work').pressed, 'true');
        assert.equal(nm.find(n => n.t === 'case').pressed, 'false');
        await page.evaluate(() => selectSubmissionType('case'));

        // ⋯ menu: Drug · Disease · Product (44px rows), closes on Esc / outside click / pick
        assert.ok(await page.evaluate(() => document.getElementById('u-more-pop').hidden), 'menu starts closed');
        await page.locator('#u-more-btn').click();
        const menu = await page.evaluate(() => {
            const p = document.getElementById('u-more-pop');
            return { open: !p.hidden, expanded: document.getElementById('u-more-btn').getAttribute('aria-expanded'),
                items: [...p.querySelectorAll('button')].map(b => ({ t: b.textContent.replace(/[^A-Za-z]/g, ''), h: Math.round(b.getBoundingClientRect().height) })),
                inside: p.getBoundingClientRect().right <= document.getElementById('unified-submit-modal').firstElementChild.getBoundingClientRect().right + 1 };
        });
        assert.ok(menu.open && menu.expanded === 'true' && menu.inside, 'opens, inside the card: ' + JSON.stringify(menu));
        assert.deepEqual(menu.items.map(i => i.t), ['Drug', 'Disease', 'Product']);
        assert.ok(menu.items.every(i => i.h >= 44), 'rows ≥ 44px');
        await page.keyboard.press('Escape');
        assert.ok(await page.evaluate(() => document.getElementById('u-more-pop').hidden), 'Esc closes it');
        await page.locator('#u-more-btn').click();
        await page.locator('.type-btn[data-type="work"]').click();
        assert.ok(await page.evaluate(() => document.getElementById('u-more-pop').hidden), 'picking a type (outside click) closes it');
        await page.evaluate(() => selectSubmissionType('case'));
        await page.locator('#u-more-btn').click();
        await page.locator('#u-product-launcher').click();
        const prod = await page.evaluate(() => ({ closed: document.getElementById('u-more-pop').hidden, more: document.getElementById('u-more-btn').textContent.trim(), on: document.getElementById('u-more-btn').classList.contains('on'),
            pane: document.getElementById('case-pane-product').style.display, footer: document.getElementById('u-submit-btn').parentElement.style.display }));
        assert.ok(prod.closed && prod.on && /Product/.test(prod.more) && prod.pane === 'block' && prod.footer === 'none', 'Product: pane opens, ⋯ cell reads Product, footer row hides: ' + JSON.stringify(prod));
        await page.evaluate(() => selectSubmissionType('case'));
        assert.ok(!(await page.evaluate(() => document.getElementById('u-more-btn').classList.contains('on'))), '⋯ is off again');
        assert.ok(await page.evaluate(() => document.getElementById('u-more-btn').querySelector('i') !== null), '⋯ is back to the icon');

        // ---- Case form: V101.597 the case no. (the intern's own) takes the row, the patient name is hidden; required star; one-line note
        const form = await page.evaluate(() => {
            const a = document.getElementById('u-case-id').getBoundingClientRect(), b = document.getElementById('u-case-customer').getBoundingClientRect(), n = document.getElementById('u-case-note').getBoundingClientRect();
            const star = getComputedStyle(document.getElementById('u-case-id').parentElement, '::after');
            const wrap = document.querySelector('.submit-patient-fields').getBoundingClientRect(), hint = document.getElementById('u-case-id-hint');
            return { sameRow: b.width === 0 && document.getElementById('u-case-customer-row').hidden && a.width >= wrap.width - 2 && !!hint && /HN/.test(hint.textContent) && /C-001/.test(document.getElementById('u-case-id').placeholder), h: Math.round(a.height), noteH: Math.round(n.height), star: star.content, starColor: star.color, labelHidden: getComputedStyle(document.querySelector('label[for="u-case-id"]')).position === 'absolute' };
        });
        assert.ok(form.sameRow && form.h >= 44, 'V101.597 the case no. takes the whole row (patient name hidden), its hint says never the HN, 44px tall: ' + JSON.stringify(form));
        assert.ok(form.star.includes('*') && form.starColor === 'rgb(220, 38, 38)', 'red required star on HN');
        assert.ok(form.noteH <= 48 && form.labelHidden, 'note is one line, labels are screen-reader only');
        assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('u-case-note')).resize), 'none', 'no resize grip on the one-line note (inline resize:vertical must not win)');

        // ---- V101.258: Disease System = small chips from the taxonomy, nothing chosen, nothing that nudges the choice (no counts, no colour levels)
        const sys = await page.evaluate(() => { const e = document.getElementById('u-case-system'); const c = [...e.querySelectorAll('.u-sys-chip')]; return { tag: e.tagName, n: c.length, want: CASE_SYSTEMS.length, pressed: c.filter(b => b.getAttribute('aria-pressed') === 'true').length, text: c.map(b => b.textContent).join(' '), bgs: new Set(c.map(b => getComputedStyle(b).backgroundColor)).size, emoji: c.every(b => b.firstElementChild.textContent.length > 0), maxH: Math.max(...c.map(b => b.getBoundingClientRect().height)), width: e.scrollWidth <= e.clientWidth + 1, select: !!e.querySelector('select') }; });
        assert.ok(sys.tag === 'DIV' && sys.n === sys.want && sys.n >= 13 && !sys.select, 'one chip per taxonomy system, no dropdown: ' + JSON.stringify(sys));
        assert.equal(sys.pressed, 0, 'nothing pre-selected');
        assert.ok(!/\d/.test(sys.text), 'no case counts on the chips: ' + sys.text);
        assert.equal(sys.bgs, 1, 'no colour levels: every chip starts the same');
        assert.ok(sys.emoji && /MSK/.test(sys.text) && /Cardio/.test(sys.text) && !/Musculoskeletal|Cardiovascular/.test(sys.text), 'icon + short text: ' + sys.text);
        assert.ok(sys.maxH <= 40 && sys.width, 'small chips that wrap inside the form: ' + JSON.stringify(sys));
        // required = pale green, skippable = pale grey-blue
        const bg = await page.evaluate(() => Object.fromEntries(['u-case-id', 'u-case-customer', 'u-case-note'].map(i => [i, getComputedStyle(document.getElementById(i)).backgroundColor])));
        assert.equal(bg['u-case-id'], 'rgb(236, 253, 245)', 'case no.: pale green'); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.u-sys-chip')).backgroundColor), 'rgb(236, 253, 245)', 'Disease System chip: pale green');
        assert.equal(bg['u-case-customer'], 'rgb(241, 245, 249)', 'patient name (optional): pale'); assert.equal(bg['u-case-note'], 'rgb(241, 245, 249)', 'note (optional): pale');
        // picking works and opens the symptoms
        const chip = k => page.locator(`.u-sys-chip[data-key="${k}"]`);
        const symptomsOn = () => page.evaluate(() => [...document.querySelectorAll('#u-case-symptoms-list .symptom-chip')].map(b => b.textContent.trim()));
        await chip('gi').click();
        assert.equal(await page.evaluate(() => document.getElementById('u-case-symptoms-section').style.display), 'block', 'symptoms follow the pick');
        assert.ok((await symptomsOn()).includes('Nausea'));
        await page.locator('#u-case-symptoms-list .symptom-chip', { hasText: 'Nausea' }).click();
        await chip('neuro').click();   // a system with its own list (and one the old dropdown did not have: renal)
        await chip('renal').click();
        assert.deepEqual(await page.evaluate(() => selectedCaseSystems), ['gi', 'neuro', 'renal'], 'several systems, in tap order');
        const merged = await symptomsOn();
        assert.ok(merged.includes('Nausea') && merged.includes('Headache') && merged.includes('Dysuria'), 'symptoms of every picked system: ' + merged);
        // V101.261: small chips side by side, the optional box on the same flow, and it survives a redraw
        const symp = await page.evaluate(() => {
            const chips = [...document.querySelectorAll('#u-case-symptoms-list .symptom-chip')], a = chips[0].getBoundingClientRect(), b = chips[1].getBoundingClientRect(), box = document.getElementById('u-case-symptom-other');
            box.value = 'Hiccups'; updateCaseSymptoms();
            const row = box.parentElement, last = document.querySelectorAll('#u-case-symptoms-list .symptom-chip');
            return { h: a.height, sameRow: a.top === b.top, narrow: a.width < 200, kept: box.value, boxAfter: !!(last[last.length - 1].compareDocumentPosition(box) & 4), fit: row.scrollWidth <= row.clientWidth + 1, empty: selectedSymptoms.length };
        });
        assert.ok(symp.h <= 34 && symp.sameRow && symp.narrow && symp.boxAfter && symp.fit, 'lean chips: ' + JSON.stringify(symp));
        assert.equal(symp.kept, 'Hiccups', 'the typed symptom stays when the chips redraw');
        await page.evaluate(() => { document.getElementById('u-case-symptom-other').value = ''; });
        assert.deepEqual(await page.evaluate(() => selectedSymptoms), ['Nausea'], 'a second system keeps the ticked symptom');
        assert.equal(await page.evaluate(() => document.querySelector('#u-case-symptoms-list .symptom-chip[data-symptom="Nausea"]').style.color), 'white', 'and it still looks ticked');
        await chip('gi').click();
        assert.deepEqual(await page.evaluate(() => selectedSymptoms), [], 'untapping a system drops its symptoms');
        assert.equal(await chip('gi').getAttribute('aria-pressed'), 'false');
        assert.equal(await page.evaluate(() => caseMoreSystems({ diseaseSystemKeys: ['neuro', 'renal', 'msk'] })), ' + 💧 Renal + 🦴 MSK', 'admin line for the extra systems');
        assert.equal(await page.evaluate(() => caseMoreSystems({ diseaseSystemKey: 'gi' })), '', 'an older or one-system case adds nothing');
        await page.evaluate(() => resetCaseSystems());
        await chip('gi').click();

        // ---- V101.132: optional details — the tiles fold blocks open, only what is filled is collected, rights has an "other" box (V101.204: 5 tiles, + ⚠️ ADR)
        assert.equal(await page.evaluate(() => caseExtrasCollect()), null, 'nothing filled → nothing sent');
        const opt = await page.evaluate(() => {
            const o = {}; const hidden = id => document.getElementById(id).hidden;
            o.start = ['meds', 'labs', 'rights', 'appt', 'adr'].map(k => hidden('u-opt-' + k));
            document.querySelector('.u-opt-tile[data-opt="meds"]').click();
            o.medsOpen = !hidden('u-opt-meds'); o.medsRows = document.querySelectorAll('#u-opt-meds .u-opt-row').length;
            const r = document.querySelector('#u-opt-meds .u-opt-row').querySelectorAll('input'); r[0].value = ' Metformin '; r[1].value = '500 mg 2x/day'; r[0].dispatchEvent(new Event('input', { bubbles: true }));
            document.querySelector('.u-opt-add[data-add="meds"]').click(); o.medsRows2 = document.querySelectorAll('#u-opt-meds .u-opt-row').length;   // the empty 2nd row must not be collected
            o.badge = [document.querySelector('.u-opt-tile[data-opt="meds"] .u-opt-n').textContent, document.querySelector('.u-opt-tile[data-opt="meds"]').classList.contains('has')];
            document.querySelector('.u-opt-tile[data-opt="labs"]').click(); const l = document.querySelector('#u-opt-labs .u-opt-row').querySelectorAll('input'); l[0].value = 'HbA1c'; l[1].value = '8.2 %'; l[0].dispatchEvent(new Event('input', { bubbles: true }));
            document.querySelector('.u-opt-tile[data-opt="rights"]').click();
            o.chips = [...document.querySelectorAll('#u-opt-rights .u-opt-chip')].map(c => c.textContent);
            o.chipsVisibleEn = (() => { const blk = document.getElementById('u-opt-rights'), was = blk.hidden; blk.hidden = false; const v = [...blk.querySelectorAll('.u-opt-chip')].map(c => c.innerText.replace(/\s+/g, ' ').trim()); blk.hidden = was; return v; })();
            o.otherHidden0 = document.getElementById('u-opt-rights-other').hidden;
            document.querySelector('#u-opt-rights .u-opt-chip[data-v="other"]').click(); o.otherHidden1 = document.getElementById('u-opt-rights-other').hidden;
            document.getElementById('u-opt-rights-other').value = 'ประกันสังคม';
            document.querySelector('.u-opt-tile[data-opt="appt"]').click(); document.getElementById('u-opt-appt-date').value = '2026-10-26'; document.getElementById('u-opt-appt-place').value = 'อายุรกรรม';
            o.collected = JSON.parse(JSON.stringify(caseExtrasCollect()));
            document.querySelector('#u-opt-rights .u-opt-chip[data-v="other"]').click(); o.toggledOff = JSON.parse(JSON.stringify(caseExtrasCollect())).treatmentRights || null;   // tapping the chip again clears it
            caseExtrasReset(); o.afterReset = caseExtrasCollect(); o.resetClosed = ['meds', 'labs', 'rights', 'appt', 'adr'].map(k => hidden('u-opt-' + k));
            return o;
        });
        assert.deepEqual(opt.start, [true, true, true, true, true], 'all five blocks start folded');
        assert.ok(opt.medsOpen && opt.medsRows === 1, 'opening Medications adds the first row'); assert.equal(opt.medsRows2, 2);
        assert.deepEqual(opt.badge, ['1', true], 'badge counts filled rows only');
        assert.deepEqual(opt.chips.map(c => c.replace(/\s*[가-힯].*$/, '')), ['Gold card (UCS) บัตรทอง', 'Social Security (SSS) ประกันสังคม', 'Civil servant (CSMBS) ข้าราชการ', 'Private insurance ประกันเอกชน', 'Other อื่นๆ'], 'the five rights (V101.155: EN first, + Social Security)');
        assert.deepEqual(opt.chipsVisibleEn, ['Gold card (UCS)', 'Social Security (SSS)', 'Civil servant (CSMBS)', 'Private insurance', 'Other'], 'English mode shows a whole English label on every chip (no "(UCS)(UCS)" / blank chip): ' + JSON.stringify(opt.chipsVisibleEn));
        assert.ok(opt.otherHidden0 && !opt.otherHidden1, 'อื่นๆ shows a box to specify');
        assert.deepEqual(opt.collected, { medications: [{ name: 'Metformin', dose: '500 mg 2x/day' }], labResults: [{ test: 'HbA1c', value: '8.2 %' }], treatmentRights: { type: 'other', other: 'ประกันสังคม' }, appointment: { date: '2026-10-26', place: 'อายุรกรรม' } }, 'only filled things, trimmed');
        assert.equal(opt.toggledOff, null, 'a second tap clears the rights choice'); assert.equal(opt.afterReset, null, 'reset empties everything'); assert.deepEqual(opt.resetClosed, [true, true, true, true, true]);
        assert.ok(/\.\.\.caseExtras,\s*status: "pending"/.test(idx) && /\.\.\.caseExtras,\s*sourceType: 'cases'/.test(idx), 'the extras are written to the cases doc AND its submissions mirror');
        await page.evaluate(() => resetCaseSystems());

        // ---- V101.204: ⚠️ ADR / Naranjo — 5th tile, 10 questions as Yes / No / ? chips, live score + category, saved as one `adr` field
        const adr = await page.evaluate(() => {
            const o = {}, $ = id => document.getElementById(id), q = (n, a) => document.querySelector('#u-opt-adr .u-nq button[data-q="' + n + '"][data-a="' + a + '"]').click();
            o.tiles = [...document.querySelectorAll('#u-case-opt .u-opt-tile')].map(t => t.dataset.opt);
            o.hidden0 = $('u-opt-adr').hidden;
            document.querySelector('.u-opt-tile[data-opt="adr"]').click(); o.hidden1 = $('u-opt-adr').hidden;
            o.rows = document.querySelectorAll('#u-opt-adr .u-nq').length;
            o.oneLine = [...document.querySelectorAll('#u-opt-adr .u-nq .t')].map(t => [t.textContent.slice(0, 14), t.scrollWidth, t.clientWidth, Math.round(t.getBoundingClientRect().height)]);
            o.default = [$('u-opt-adr-score').querySelector('em').textContent, $('u-opt-adr-score').dataset.lv, [...document.querySelectorAll('#u-opt-adr .u-nq button[aria-pressed="true"]')].map(b => b.dataset.a).join('')];
            o.chipText = [...document.querySelectorAll('#u-opt-adr .u-nq:nth-child(3) button, #u-opt-adr .u-nq:nth-child(6) button')].map(b => b.textContent + '|' + b.getAttribute('aria-label'));
            o.nothingYet = caseExtrasCollect();            // the block open with every answer ? and nothing typed sends nothing
            q(0, 'y'); q(1, 'y'); q(2, 'y'); q(4, 'n');
            document.querySelector('.u-opt-tile[data-opt="meds"]').click(); const r = document.querySelector('#u-opt-meds .u-opt-row').querySelectorAll('input'); r[0].value = 'Amoxicillin'; r[0].dispatchEvent(new Event('input', { bubbles: true }));
            o.datalist = [...$('u-opt-adr-list').options].map(x => x.value);
            $('u-opt-adr-drug').value = ' Amoxicillin '; $('u-opt-adr-rx').value = 'ผื่นลมพิษ'; $('u-opt-adr-drug').dispatchEvent(new Event('input', { bubbles: true }));
            o.score = [$('u-opt-adr-score').querySelector('em').textContent, $('u-opt-adr-score').dataset.lv, $('u-opt-adr-score').querySelector('.lv').textContent, getComputedStyle($('u-opt-adr-score')).backgroundColor];
            o.badge = [document.querySelector('.u-opt-tile[data-opt="adr"] .u-opt-n').textContent, document.querySelector('.u-opt-tile[data-opt="adr"]').classList.contains('has')];
            r[0].value = ''; r[0].dispatchEvent(new Event('input', { bubbles: true }));   // drop the drug row so only ADR is filled
            o.collected = JSON.parse(JSON.stringify(caseExtrasCollect()));
            q(0, 'u'); o.scoreBack = $('u-opt-adr-score').querySelector('em').textContent;
            caseExtrasReset(); o.afterReset = [caseExtrasCollect(), $('u-opt-adr').hidden, $('u-opt-adr-score').querySelector('em').textContent, $('u-opt-adr-drug').value, document.querySelector('.u-opt-tile[data-opt="adr"] .u-opt-n').hidden];
            return o;
        });
        assert.deepEqual(adr.tiles, ['meds', 'labs', 'rights', 'appt', 'adr', 'kidney'], 'six tiles (V101.304: + 🫘 Kidney last); 📋 Daily log moved to the footer');
        assert.ok(adr.hidden0 && !adr.hidden1 && adr.rows === 10, 'the ADR block folds open with the 10 Naranjo questions');
        assert.ok(adr.oneLine.every(x => x[1] <= x[2] + 1 && x[3] < 24), 'every question fits one line on the phone: ' + JSON.stringify(adr.oneLine));
        assert.deepEqual(adr.default, ['0', 'doubtful', 'uuuuuuuuuu'], 'every answer starts at ? (0) → 0 Doubtful');
        assert.deepEqual(adr.chipText, ['+2|Yes +2', '−1|No −1', '?|Unknown (0)', '−1|Yes −1', '+2|No +2', '?|Unknown (0)'], 'chips carry the per-question Naranjo points under one Yes · No · ? header (Q2, Q5)');
        assert.equal(adr.nothingYet, null, 'an open block with no answer and nothing typed sends nothing');
        assert.deepEqual(adr.datalist, ['Amoxicillin'], 'the suspected-drug list offers the Medications rows');
        assert.deepEqual(adr.score, ['6', 'probable', 'Probable · น่าจะใช่ · 가능성 높음', 'rgb(255, 251, 235)'], 'Q1 yes, Q2 yes, Q3 yes, Q5 no → 6 Probable, amber bar (the mockup sample)');
        assert.deepEqual(adr.badge, ['6', true], 'the tile badge shows the score');
        assert.deepEqual(adr.collected, { adr: { drug: 'Amoxicillin', reaction: 'ผื่นลมพิษ', answers: ['y', 'y', 'y', 'u', 'n', 'u', 'u', 'u', 'u', 'u'], score: 6, category: 'probable' } }, 'saved as one `adr` field, trimmed, nothing else');
        assert.equal(adr.scoreBack, '5', 'a chip tap re-scores at once');
        assert.deepEqual(adr.afterReset, [null, true, '0', '', true], 'reset folds the block and clears answers, score, drug and badge');
        // ---- V101.256: 📋 Daily log — folds open, only what is filled goes into one `dailyLog` field, reset clears it
        const dl = await page.evaluate(() => {
            const $ = i => document.getElementById(i), o = {}, tile = document.querySelector('.u-foot-btn[data-opt="log"]');
            o.closed = $('u-opt-log').hidden; tile.click(); o.open = !$('u-opt-log').hidden;
            o.ids = [...document.querySelectorAll('#u-opt-log .u-dl-row textarea')].map(t => t.id.replace('u-dl-', ''));
            o.empty = caseExtrasCollect();
            $('u-dl-cc').value = ' sneezing '; $('u-dl-all').value = 'NKDA'; $('u-dl-assessment').value = 'fits allergic rhinitis'; $('u-dl-all').dispatchEvent(new Event('input', { bubbles: true }));
            o.filled = tile.classList.contains('has');   // V101.260: a green frame, no mark
            o.collected = JSON.parse(JSON.stringify(caseExtrasCollect()));
            caseExtrasReset(); o.after = [caseExtrasCollect(), $('u-opt-log').hidden, $('u-dl-cc').value];
            return o;
        });
        assert.deepEqual([dl.closed, dl.open], [true, true], 'the Daily log row folds its block');
        assert.deepEqual(dl.ids, ['pt', 'cc', 'hpi', 'pmh', 'ud', 'mh', 'all', 'drps', 'plan', 'assessment'], 'every column of the faculty table has a field');
        assert.equal(dl.empty, null, 'open but empty sends nothing');
        assert.equal(dl.filled, true, 'the footer button shows it holds data');
        assert.deepEqual(dl.collected, { dailyLog: { cc: 'sneezing', all: 'NKDA', assessment: 'fits allergic rhinitis' } }, 'only what is filled, trimmed');
        assert.deepEqual(dl.after, [null, true, ''], 'reset clears and folds it');
        // ---- V101.258: Daily log AI — fills only empty case fields, never Plan / Assessment; name + HN masked; 🔍 lists gaps and writes nothing; a failure leaves the form usable
        const dlai = await page.evaluate(async () => {
            const $ = i => document.getElementById(i), o = {}, calls = [], realFetch = window.fetch, realAuth = window.ensureFirebaseAuthReady;
            let reply = '', fail = false;
            window.ensureFirebaseAuthReady = async () => ({ getIdToken: async () => 't' });
            window.fetch = async (u, init) => { const b = JSON.parse(init.body); calls.push([u, b]); if (fail) return { ok: false, status: 500 }; return { ok: true, json: async () => ({ text: reply }) }; };
            document.querySelector('.u-foot-btn[data-opt="log"]').click();
            $('u-case-id').value = 'HN12345'; $('u-case-customer').value = 'สมศรี ใจดี';
            await $('u-dl-split').click(); o.noStory = [calls.length, $('u-dl-msg').dataset.kind];
            $('u-dl-story').value = 'คุณสมศรี HN12345 หญิง 34 ปี น้ำมูกใส'; $('u-dl-cc').value = 'typed by me';
            reply = '**PT:** หญิง 34 ปี\nCC: น้ำมูกใส\nHPI: 2 สัปดาห์\nPMH:\nU/D: -\nALL: NKDA\nPLAN: should never land\nASSESSMENT: nor this';
            $('u-dl-split').click(); await new Promise(r => setTimeout(r, 50));
            o.req = [calls[0][0].includes('callAIProxy'), calls[0][1].task, calls[0][1].input.story.includes('HN12345'), calls[0][1].input.story.includes('สมศรี'), 'prompt' in calls[0][1]];
            o.vals = ['pt', 'cc', 'hpi', 'pmh', 'ud', 'all', 'plan', 'assessment'].map(k => $('u-dl-' + k).value);
            o.lit = [$('u-dl-pt').classList.contains('ai'), $('u-dl-cc').classList.contains('ai')];
            $('u-dl-pt').dispatchEvent(new Event('input', { bubbles: true })); o.editedClears = $('u-dl-pt').classList.contains('ai');
            o.story = JSON.stringify(caseExtrasCollect()).includes('น้ำมูกใส HN') || 'story' in (caseExtrasCollect().dailyLog || {});
            calls.length = 0; $('u-dl-check').click(); await new Promise(r => setTimeout(r, 20)); o.checkEmpty = [calls.length, $('u-dl-hints').dataset.kind];
            $('u-dl-plan').value = 'Loratadine 10 mg'; reply = '- กำหนดติดตามอาการ\n- <b>red flags</b>\n- c\n- d\n- e';
            $('u-dl-check').click(); await new Promise(r => setTimeout(r, 50));
            o.hints = [...$('u-dl-hints').children].map(d => d.textContent); o.noHtml = $('u-dl-hints').querySelector('b') === null; o.planKept = [$('u-dl-plan').value, $('u-dl-assessment').value];
            fail = true; $('u-dl-pmh').value = ''; $('u-dl-split').click(); await new Promise(r => setTimeout(r, 50));
            o.failed = [$('u-dl-msg').dataset.kind, $('u-dl-split').disabled, $('u-dl-plan').value];
            caseExtrasReset(); o.reset = [$('u-dl-story').value, $('u-dl-msg').hidden, $('u-dl-hints').hidden, $('u-dl-cc').classList.contains('ai')];
            $('u-case-id').value = ''; $('u-case-customer').value = ''; window.fetch = realFetch; window.ensureFirebaseAuthReady = realAuth;
            return o;
        });
        assert.deepEqual(dlai.noStory, [0, 'err'], 'no story, no call');
        assert.deepEqual(dlai.req, [true, 'intern_case_daily_log', false, false, false], 'a named task, HN and patient name masked, no prompt of its own: ' + JSON.stringify(dlai.req));
        assert.deepEqual(dlai.vals, ['หญิง 34 ปี', 'typed by me', '2 สัปดาห์', '', '', 'NKDA', '', ''], 'fills empty case fields only, empties stay empty, never Plan / Assessment: ' + JSON.stringify(dlai.vals));
        assert.deepEqual(dlai.lit, [true, false], 'AI-filled fields are marked'); assert.equal(dlai.editedClears, false, 'an edit clears the mark');
        assert.equal(dlai.story, false, 'the story is not saved');
        assert.deepEqual(dlai.checkEmpty, [0, 'err'], 'nothing written, no check call');
        assert.equal(dlai.hints.length, 4, 'at most four gaps'); assert.ok(dlai.noHtml, 'hints are text, never HTML');
        assert.deepEqual(dlai.planKept, ['Loratadine 10 mg', ''], '🔍 changes nothing the intern wrote');
        assert.deepEqual(dlai.failed, ['err', false, 'Loratadine 10 mg'], 'a failure says so, re-enables, keeps the form');
        assert.deepEqual(dlai.reset, ['', true, true, false], 'reset clears story, message, hints, marks');
        if (process.env.SHOT) {   // the ADR block open with the mockup sample (for before/after bundles), then reset again
            await page.evaluate(() => { const q = (n, a) => document.querySelector('#u-opt-adr .u-nq button[data-q="' + n + '"][data-a="' + a + '"]').click(); document.querySelector('.u-opt-tile[data-opt="adr"]').click(); q(0, 'y'); q(1, 'y'); q(2, 'y'); q(4, 'n'); document.getElementById('u-opt-adr-drug').value = 'Amoxicillin'; document.getElementById('u-opt-adr-rx').value = 'ผื่นลมพิษ'; document.getElementById('u-opt-adr-drug').dispatchEvent(new Event('input', { bubbles: true })); });
            await page.locator('#u-case-opt').screenshot({ path: path.join(process.env.SHOT, 'case_adr_open.png') });
            await page.evaluate(() => caseExtrasReset());
        }

        // ---- required fields: red frame + scrolled into view, cleared when touched
        await page.evaluate(() => { document.getElementById('u-case-id').value = ''; resetCaseSystems(); });
        const r1 = await page.evaluate(async () => { try { await submitUnifiedCase(); return 'no throw'; } catch (e) { return e.message; } });
        assert.ok(/Case No\. is required/.test(r1), 'toast text unchanged: ' + r1);
        assert.ok(await page.evaluate(() => document.getElementById('u-case-id').classList.contains('u-err')), 'the case no. gets the red frame');
        await page.locator('#u-case-id').fill('12345');
        assert.ok(!(await page.evaluate(() => document.getElementById('u-case-id').classList.contains('u-err'))), 'typing clears it');
        const r2 = await page.evaluate(async () => { try { await submitUnifiedCase(); return 'no throw'; } catch (e) { return e.message; } });
        assert.ok(/disease system/.test(r2), 'then the system is asked for: ' + r2);
        assert.ok(await page.evaluate(() => document.getElementById('u-case-system').classList.contains('u-err')), 'the chip row gets the red frame');
        // V101.597: no patient identity — the warning sits on top of the Case form; Send needs the tick (case only), the tick clears after a send
        const pd = await page.evaluate(async () => { const $ = i => document.getElementById(i); selectSubmissionType('case');
            document.querySelector('.u-sys-chip[data-key="gi"]').click(); $('u-pdpa-ok').checked = false;
            let msg = ''; try { await submitUnifiedCase(); } catch (e) { msg = e.message; }
            const w = $('u-pdpa-warn'), f = $('case-form-section'), lab = $('u-pdpa'), send = $('u-submit-btn').getBoundingClientRect();
            const vis = (el) => [...el.querySelectorAll('.l1-en, .l1-kr, .l1-th')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.className).join();
            const one = {}; for (const [k, c] of [['en', []], ['kr', ['lang-kr-on']], ['th', ['lang-th-on']], ['both', ['lang-kr-on', 'lang-th-on']]]) { document.body.classList.remove('lang-kr-on', 'lang-th-on'); c.forEach((x) => document.body.classList.add(x)); let m2 = ''; try { await submitUnifiedCase(); } catch (e) { m2 = e.message; } one[k] = [vis(w), vis(lab), vis($('u-pdf-cond')), vis($('u-case-id-hint')), m2]; }
            document.body.classList.remove('lang-kr-on', 'lang-th-on');
            const o = { msg, one, err: lab.classList.contains('u-err'), first: f.firstElementChild === w, warn: /never type or attach/.test(w.textContent) && /ห้ามใส่ข้อมูลที่ระบุตัวผู้ป่วย/.test(w.textContent) && /환자 신원 정보 금지/.test(w.textContent),
                above: lab.getBoundingClientRect().bottom <= send.top + 1, h: lab.getBoundingClientRect().height >= 44 };
            selectSubmissionType('work'); o.hiddenOnWork = getComputedStyle(lab).display === 'none'; selectSubmissionType('case'); resetCaseSystems(); return o; });
        assert.ok(/Please tick: no patient identity/.test(pd.msg) && pd.err, 'V101.597 Send without the tick: asks for it and frames it red · ' + pd.msg);
        assert.ok(pd.first && pd.warn, 'V101.597 the no-patient-identity warning is the first thing in the Case form (EN · KR · TH)');
        assert.deepEqual(Object.fromEntries(Object.entries(pd.one).map(([k, v]) => [k, v.slice(0, 4)])), { en: ['l1-en', 'l1-en', 'l1-en', 'l1-en'], kr: ['l1-kr', 'l1-kr', 'l1-kr', 'l1-kr'], th: ['l1-th', 'l1-th', 'l1-th', 'l1-th'], both: ['l1-th', 'l1-th', 'l1-th', 'l1-th'] }, 'V101.597 owner "A แก้ทั้งสอง": the warning, the tick, the PDF line and the case-no. hint show ONE language (TH when TH + KR are on)');
        assert.ok(/^Please tick/.test(pd.one.en[4]) && /체크하세요$/.test(pd.one.kr[4]) && /^กรุณาติ๊ก/.test(pd.one.th[4]) && /^กรุณาติ๊ก/.test(pd.one.both[4]) && !/[ก-๙]/.test(pd.one.en[4]) && !/[A-Za-z]/.test(pd.one.th[4]), 'V101.597 the no-tick message is one language too: ' + JSON.stringify(Object.values(pd.one).map((v) => v[4])));
        assert.ok(pd.above && pd.h && pd.hiddenOnWork, 'V101.597 the tick sits above Send, ≥ 44 px, and only on Case');

        // ---- V101.258: the first pick stays diseaseSystemKey for every existing reader; only a multi-system case gets diseaseSystemKeys
        const sent = await page.evaluate(async () => {
            const out = [], realSubmit = submitCase;
            submitCase = async () => { out.push({ primary: document.getElementById('c-disease-system').value, disease: document.getElementById('c-disease').value, keys: window.caseExtras?.diseaseSystemKeys }); };
            for (const picks of [['renal', 'gi'], ['neuro']]) {
                document.getElementById('u-case-id').value = '12345'; document.getElementById('u-pdpa-ok').checked = true;   // V101.597
                picks.forEach(k => document.querySelector(`.u-sys-chip[data-key="${k}"]`).click());
                await submitUnifiedCase();
                out.push(document.querySelectorAll('.u-sys-chip[aria-pressed="true"]').length);
            }
            submitCase = realSubmit;
            return out;
        });
        assert.deepEqual(sent, [{ primary: 'renal', disease: 'Renal/Urinary / ระบบทางเดินปัสสาวะ', keys: ['renal', 'gi'] }, 0, { primary: 'neuro', disease: 'Neurological / ระบบประสาท', keys: undefined }, 0], 'what submitCase receives, and the chips clear after a send: ' + JSON.stringify(sent));

        // ---- V101.259: ⓘ teaches the Case form, in the language on screen
        // V101.260: the footer row, and 📄 PDF: picked here, uploaded on Send, the file's own name never leaves the phone
        const foot = await page.evaluate(async () => {
            const $ = i => document.getElementById(i), o = {};
            selectSubmissionType('case');
            const row = $('u-foot-case').getBoundingClientRect(), send = $('u-submit-btn').getBoundingClientRect();
            o.sameRow = Math.abs(row.top - send.top) < 8 && row.right <= send.left + 1 && send.right <= $('unified-submit-modal').getBoundingClientRect().right + 1;
            o.label = $('u-submit-btn').textContent.trim();
            o.tilesNoLog = !document.querySelector('#u-case-opt [data-opt="log"]');
            o.condShown = !$('u-pdf-cond').hidden;
            const pick = async file => { const t = new DataTransfer(); t.items.add(file); $('u-pdf-input').files = t.files; $('u-pdf-input').dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 60)); };
            await pick(new File(['nope!!'], 'a.pdf', { type: 'application/pdf' }));
            o.notPdf = $('u-pdf-blk').hidden;
            await pick(new File([new Uint8Array(5 * 1024 * 1024)], 'b.pdf', { type: 'application/pdf' }));
            o.tooBig = $('u-pdf-blk').hidden;
            await pick(new File(['%PDF-1.7 sample'], 'Somchai case.pdf', { type: 'application/pdf' }));
            o.picked = [$('u-pdf-blk').hidden, $('u-pdf-name').textContent, $('u-pdf-btn').classList.contains('has'), $('u-pdf-idle').hidden, $('u-pdf-mb').textContent, $('u-pdf-cond').hidden];
            const puts = [], realStorage = firebase.storage, realAuth = window.ensureFirebaseAuthReady;
            firebase.storage = () => ({ ref: p => ({ put: async (f, m) => { puts.push([p, m.contentType]); }, delete: async () => { puts.push(['rm', p]); } }) });
            ensureFirebaseAuthReady = async () => ({ uid: 'u1' });
            const up = await caseFileUpload();
            o.path = up.path; o.puts = puts.slice();
            caseFileDiscard(up); await new Promise(r => setTimeout(r, 10));
            o.rm = puts[puts.length - 1];
            firebase.storage = realStorage; ensureFirebaseAuthReady = realAuth;
            // V101.391: a phone photo is shrunk to a JPEG (long side 2200) and goes up as .jpg
            $('u-pdf-x').click();
            const cv = document.createElement('canvas'); cv.width = 3000; cv.height = 1500; cv.getContext('2d').fillRect(0, 0, 50, 50);
            const png = await new Promise(r => cv.toBlob(r, 'image/png'));
            await pick(new File([png], 'IMG_0001.png', { type: 'image/png' })); await new Promise(r => setTimeout(r, 400));
            o.photoPill = [$('u-pdf-blk').hidden, $('u-pdf-name').textContent, $('u-pdf-mb').textContent.slice(0, 2)];
            puts.length = 0; let blob;
            firebase.storage = () => ({ ref: p => ({ put: async (f, m) => { blob = f; puts.push([p, m.contentType]); } }) });
            ensureFirebaseAuthReady = async () => ({ uid: 'u1' });
            const up2 = await caseFileUpload();
            const bm = await createImageBitmap(blob);
            o.photo = [up2.path, puts[0][1], blob.type, bm.width, bm.height];
            firebase.storage = realStorage; ensureFirebaseAuthReady = realAuth;
            o.accept = $('u-pdf-input').accept;
            $('u-pdf-x').click();
            o.removed = [$('u-pdf-blk').hidden, $('u-pdf-btn').classList.contains('has'), await caseFileUpload(), $('u-pdf-idle').hidden];
            selectSubmissionType('work');
            o.workHidden = getComputedStyle($('u-foot-case')).display === 'none' && getComputedStyle($('u-pdf-cond')).display === 'none';
            selectSubmissionType('case');
            return o;
        });
        assert.ok(foot.sameRow && foot.tilesNoLog && foot.condShown, 'Daily log + PDF beside Send, the condition shows before a file is picked: ' + JSON.stringify(foot));
        assert.ok(/^🚀 Send/.test(foot.label), 'short Send: ' + foot.label);
        assert.ok(foot.notPdf && foot.tooBig, 'refuses a non-PDF and a file of 5 MB or more');
        assert.deepEqual(foot.picked, [false, 'Somchai case.pdf', true, true, '📄 0.0 MB', true], 'green frame, the size instead of the word');
        assert.ok(/^case-files\/u1\/[a-z0-9-]+\.pdf$/.test(foot.path) && !/Somchai/.test(foot.path) && foot.puts[0][1] === 'application/pdf', 'random name in the own folder: ' + foot.path);
        assert.equal(foot.rm[0], 'rm', 'a failed send removes its upload');
        assert.deepEqual(foot.removed, [true, false, null, false], '× takes it back and the word returns');
        assert.ok(foot.workHidden, 'Case only');
        assert.deepEqual(foot.photoPill, [false, 'IMG_0001.png', '📷'], 'a photo shows 📷 + size: ' + JSON.stringify(foot.photoPill));
        assert.ok(/^case-files\/u1\/[a-z0-9-]+\.jpg$/.test(foot.photo[0]), 'photo path .jpg: ' + foot.photo[0]);
        assert.deepEqual(foot.photo.slice(1), ['image/jpeg', 'image/jpeg', 2200, 1100], 'shrunk to a JPEG, long side 2200');
        assert.equal(foot.accept, 'application/pdf,image/jpeg,image/png,image/webp');
        const help = await page.evaluate(() => {
            const b = document.getElementById('u-case-help'), r = b.getBoundingClientRect(), o = { size: [r.width, r.height], line: b.parentElement.scrollWidth <= b.parentElement.clientWidth + 1 && !!b.closest('#unified-submit-modal') };
            b.click();
            const d = document.getElementById('case-help-dialog');
            o.open = d.open; o.en = d.textContent; o.steps = d.querySelectorAll('section p').length;
            caseHelp(b); o.oneOnly = document.querySelectorAll('#case-help-dialog').length === 1;
            d.querySelector('.ip-help-close').click();
            return o;
        });
        assert.ok(help.size[0] >= 36 && help.size[1] >= 36 && help.line, 'tappable, inside the form line: ' + JSON.stringify(help));
        assert.ok(help.open && help.oneOnly && help.steps === 7, 'one dialog, five steps + the privacy line: ' + JSON.stringify(help));
        assert.ok(/Split into the table/.test(help.en) && /What am I missing/.test(help.en) && /Never put a patient name or HN/.test(help.en), 'names the real buttons and the privacy rule');
        await page.waitForFunction(() => !document.getElementById('case-help-dialog'));
        const helpTh = await page.evaluate(() => {
            const c = document.body.classList, had = [c.contains('lang-th-on'), c.contains('lang-kr-on')], out = {};
            c.add('lang-th-on'); caseHelp(); out.th = document.getElementById('case-help-dialog').textContent; document.getElementById('case-help-dialog').remove();
            c.remove('lang-th-on'); c.add('lang-kr-on'); caseHelp(); out.ko = document.getElementById('case-help-dialog').textContent; document.getElementById('case-help-dialog').remove();
            c.toggle('lang-th-on', had[0]); c.toggle('lang-kr-on', had[1]);
            return out;
        });
        assert.ok(/วิธีส่งเคส/.test(helpTh.th) && /케이스 제출 방법/.test(helpTh.ko), 'Thai and Korean cards');

        // ---- footer: only Submit, and it stays reachable mid-form on a short screen (keyboard up)
        assert.equal(await page.locator('#u-submit-btn').count(), 1);
        assert.ok(!/Cancel/.test(await page.evaluate(() => document.querySelector('#u-submit-btn').parentElement.innerText)), 'no Cancel in the footer');
        await page.setViewportSize({ width: 390, height: 520 });
        await page.waitForTimeout(250);
        await page.evaluate(() => { const g = document.getElementById('u-case-system'); let e = g; while (e && !(e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY))) e = e.parentElement; if (e) e.scrollTop = 140; });
        await page.waitForTimeout(200);
        const vis = await page.evaluate(() => { const r = document.getElementById('u-submit-btn').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
        assert.ok(vis, 'Submit is on screen without scrolling to the end');
        await page.setViewportSize({ width: 390, height: 800 });

        // ---- other pieces still work: ✕ closes, Product hides the footer row, no sideways scroll
        await page.evaluate(() => selectSubmissionType('product'));
        assert.equal(await page.evaluate(() => document.getElementById('u-submit-btn').parentElement.style.display), 'none', 'Product composer has its own submit');
        await page.evaluate(() => selectSubmissionType('case'));
        assert.equal(await page.evaluate(() => document.getElementById('u-submit-btn').parentElement.style.display), 'flex');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'no sideways scroll');
        if (process.env.SHOT) {
            await page.evaluate(() => { const e = document.getElementById('u-case-system'); e.classList.remove('u-err'); resetCaseSystems(); document.getElementById('unified-submit-modal').firstElementChild.scrollTop = 0; });
            const card = await page.evaluate(() => { const r = document.getElementById('unified-submit-modal').firstElementChild.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
            await page.screenshot({ path: path.join(process.env.SHOT, 'submit_new_real.png'), clip: { x: card.x, y: card.y, width: card.w, height: card.h } });
        }
        await page.locator('.u-line .u-x').click();
        assert.equal(await page.evaluate(() => document.getElementById('unified-submit-modal').style.display), 'none', '✕ closes the dialog');
        assert.deepEqual(errors.filter(e => !/firebase\./.test(e)), [], 'no page errors');
        await ctx.close();
        console.log('PASS: Submit New lean — no header/label, ✕ in the launchers row, the case no. alone on its row (patient name hidden, V101.597), one-language patient-identity warning + tick, one-line note, Disease System = unbiased multi-select chips, required = pale green / optional = pale, optional details (meds / labs / rights / appointment / ⚠️ ADR Naranjo: 10 questions, live score, saved as `adr`), red frame on a missing field, Submit pinned (no Cancel)');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
