// Work ▸ History rows (history-lean.js): real functions from index.html + the real module in a vm — no browser needed.
const fs = require('fs');
const vm = require('vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync('public/index.html', 'utf8').replace(/\r\n/g, '\n');
const fn = marker => {
    const a = html.indexOf(marker);
    assert.ok(a >= 0, 'missing ' + marker);
    let i = html.indexOf('{', a), d = 0;
    for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } }
    return html.slice(a, i + 1);
};
const thai = html.match(/const THAI_MONTHS_SHORT = \[[^\]]*\];/)[0];
const names = ['function escapeUnifiedHtml(s)', 'function escapeHtml(s)', 'function explLogoHtml(link, size)', 'function looksLikeOpaqueMaterialName(s)', 'function materialDisplayName(m, i)', 'function materialKind(url)',
    'function formatQuizCount(n)', 'function formatThaiDate(dateObj, opts)', 'function isRecentlyReviewed(sub)', 'function groupByDateBucket(items)', 'function renderTypeDetailHtml(sub)',
    'function renderReflectiveDetailHtml(sub, m)', 'function renderQuestDetailHtml(sub, m)', 'function renderGenericDetailHtml(sub, m)', 'function mapQuizAttemptsToUnified()',
    'function mapLinkSuggestionsToUnified()', 'function getUnifiedAllItems()', 'function computeAttemptScore(attempt, totalPoints)'];
const ctx = { console, Date, Math, JSON, Map, Set, Array, Object, String, Number, parseFloat, parseInt, isNaN, Intl, URL };   // URL: materialKind parses the host
ctx.__ls = {}; ctx.localStorage = { getItem: k => (k in ctx.__ls ? ctx.__ls[k] : null), setItem: (k, v) => { ctx.__ls[k] = String(v); }, removeItem: k => { delete ctx.__ls[k]; } };
ctx.window = ctx; ctx.addEventListener = () => {};
ctx.document = { getElementById: id => id === 'unified-timeline' ? ctx.__box : null };
ctx.__box = { innerHTML: '' };
vm.createContext(ctx);
const run = code => vm.runInContext(code, ctx);
run(`
${thai}
const REVIEW_LINK_TYPE_ICON = { line_man: '🛍️', youtube: '▶️', other: '🔗' };
const UNIFIED_PAGE_SIZE = 10; let unifiedRenderedCount = 12, userId = 'u1';   // V101.281: 12 fixtures (two notes), all on one page
const day = 86400000, ago = d => ({ toMillis: () => Date.now() - d * day, toDate: () => new Date(Date.now() - d * day) });
let reviewLinksCache = [{ id: 'L1', title: 'Khao Don', url: 'https://shop.example/khao', logoUrl: 'https://dl.example/khao.webp' }];
let quizzesCache = [
  { id: 'q1', title: 'Vitamin B', shortTitle: 'Vit B', coverUrl: 'https://dl.example/c.webp', quizType: 'standard', materials: [{ name: 'Slides', url: 'https://example.com/a.pdf' }, { name: 'Bad', url: 'javascript:alert(1)' }] },
  { id: 'q2', title: 'Allergen', coverUrl: 'http://insecure.example/c.webp', quizType: 'standard', materials: [{ name: 'A', url: 'https://1drv.ms/x' }, { name: 'B', url: 'https://drive.google.com/y' }] },
  { id: 'q3', title: 'Practice', quizType: 'standard' }];
let quizAttemptsCache = {
  q1: { quizId: 'q1', status: 'approved', score: 0.4, correctCount: 2, totalQuestions: 5, timestamp: ago(1) },
  q2: { quizId: 'q2', status: 'approved', score: 1.2, timestamp: ago(5), feedbackGiven: true },
  q3: { quizId: 'q3', status: 'pending', score: 0, timestamp: ago(40) } };
let myLinkSuggestionsCache = [
  { id: 's1', title: 'Khao Don', status: 'approved', url: 'https://shop.example/khao', createdAt: ago(3) },
  { id: 's2', title: '<img src=x onerror=alert(1)>', status: 'rejected', url: 'javascript:alert(1)', createdAt: ago(9) }];
let unifiedSubmissionsCache = [
  { id: 'c1', submissionType: 'case', score: 0, adminBonus: 0.1, status: 'approved', timestamp: ago(2), adminComment: 'Well done <b>', metadata: { caseId: '10482', diseaseSystemKey: 'gi', customer: 'Somchai', symptoms: 'Nausea' } },
  { id: 'c2', submissionType: 'case', score: 0, adminBonus: 0, status: 'pending', timestamp: ago(8), metadata: { caseId: '10477', diseaseSystemKey: 'neuro' } },
  { id: 'c3', submissionType: 'case', score: 0, adminBonus: 0.1, status: 'approved', timestamp: ago(50), metadata: { caseId: '10311', disease: 'GI', diseaseSystemKey: 'gi' } },
  { id: 'r1', submissionType: 'reflective', score: 0, adminBonus: 0, status: 'approved', timestamp: ago(0), metadata: { mood: 'Happy', moodEmoji: '😊', content: 'Learned a lot' } },
  { id: 'w1', submissionType: 'work', title: 'Deck', score: 0, adminBonus: 0, status: 'approved', timestamp: ago(12), metadata: { link: 'https://example.com/deck' } },
  { id: 'n1', submissionType: 'learning_note', title: 'ระบบจัดเก็บยาในร้าน', description: 'การฝึกงานในร้านยาทำให้ได้เรียนรู้ว่าความคุ้นเคยกับระบบการจัดเก็บยาเป็นสิ่งสำคัญ\\nยาที่จัดตามกลุ่มโรคช่วยให้หยิบได้เร็ว', score: 0.1, adminBonus: 0, status: 'pending', timestamp: ago(4), metadata: { tags: ['dispensing', 'inventory'], sourceType: 'learning_path_entries', sourceId: 'EYGf' } },
  { id: 'n2', submissionType: 'learning_note', title: 'การฝึกงานในร้านยาทำให้ได้เรียนรู้ว่าความคุ้นเคยกับระบบการจัดเก็บยาเป็นสิ่งสำคัญ', description: 'การฝึกงานในร้านยาทำให้ได้เรียนรู้ว่าความคุ้นเคยกับระบบการจัดเก็บยาเป็นสิ่งสำคัญ และ <b>ต้องรอบคอบ</b>', score: 0, adminBonus: 0, status: 'approved', timestamp: ago(6), metadata: { sourceType: 'learning_path_entries', sourceId: 'abc' } }];
window.caseTaxonomyCatalog = [{ key: 'gi', label: 'GI' }, { key: 'neuro', label: 'Neurological' }, { key: 'other', label: 'Other' }];
window.CASE_SYSTEM_EMOJI = { gi: '🍽️', neuro: '🧠', other: '📋' };
window.activityRewards = { beriFor: id => id === 'q1_u1' ? 5 : 0 };
${names.map(fn).join('\n')}
`);
run(fs.readFileSync('public/history-lean.js', 'utf8'));

assert.equal(run('getUnifiedAllItems().length'), 12);

run('window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');
const out = ctx.__box.innerHTML;
const row = id => { const a = out.indexOf('data-delete-item="' + id + '"'); assert.ok(a >= 0, 'row ' + id); const b = out.indexOf('data-delete-item=', a + 10); return out.slice(a, b < 0 ? out.length : b); };

// cases: case-no. title (V101.597: 'Case', not 'HN'), system picture with nth badge (oldest = 1), no "GI" text in the row
const c1 = row('c1'), c3 = row('c3'), c2 = row('c2');
assert.match(c1, /Case 10482/); assert.match(c1, /class="hl-nb">2</); assert.match(c3, /class="hl-nb">1</); assert.match(c2, /class="hl-nb">1</);
assert.match(c1, /🍽️/); assert.match(c1, /title="GI · case 2"/);
assert.doesNotMatch(c1.slice(0, c1.indexOf('card-detail')), /(^|>)GI(<|\s)/);
assert.match(c1, /\+0\.10<small>pt/);
assert.match(c1, /hl-facts[\s\S]*<span>S\.<\/span>[\s\S]*Nausea/); assert.doesNotMatch(c1, /Somchai/, 'V101.597 owner "A แต่ admin เห็นปกติ": an old case shows the patient as initials only on the intern side');
assert.match(c1, /Well done &lt;b&gt;/);                        // admin comment escaped
assert.match(c2, /hl-pill hl-warn">⏳ Pending/);               // pending is the only status that shows

// quizzes: cover only when https, pt + Beri colours, correct/total only in the expanded date, actions by condition
const q1 = row('q1_u1'), q2 = row('q2_u1'), q3 = row('q3_u1');
assert.match(q1, /<img class="hl-cover"[^>]*src="https:\/\/dl\.example\/c\.webp"/);
assert.doesNotMatch(q2, /hl-cover/);                            // http cover rejected → emoji disc
assert.match(q1, /class="hl-pt" title="Points">\+0\.40/); assert.match(q1, /class="hl-br" title="Beri">🪙 <b>\+5/);
assert.doesNotMatch(q2, /class="hl-br"/);
assert.match(q1, /hl-more-t"> · \d\d:\d\d · 2\/5/);
assert.match(q1, /viewQuizAnswers\('q1'\)/); assert.match(q1, /openFeedbackForPastAttempt\('q1'\)/);
// V101.280: the 💬 says it — an amber "No feedback yet" pill (EN + ไทย), not an icon alone; gone once feedback was given
assert.match(q1, /class="hl-ib hl-fb" onclick="openFeedbackForPastAttempt\('q1'\)"[^>]*aria-label="No feedback yet — give feedback">💬 <span>No feedback yet <i>ยังไม่ได้ให้ feedback<\/i><\/span><\/button>/, 'labelled feedback pill');
assert.doesNotMatch(q2, /hl-fb|openFeedbackForPastAttempt/, 'feedback already given → no pill');
// V101.281 (owner pick A): a note shows its NAME first; the content + tag chips only when tapped; no sourceType / sourceId dump
const n1 = row('n1'), n2 = row('n2');
assert.match(n1, /<div class="hl-tt" title="ระบบจัดเก็บยาในร้าน">ระบบจัดเก็บยาในร้าน<\/div>/, 'named note: the name, plain');
assert.match(n1, /<span class="hl-tg" title="#dispensing · #inventory"> · 🏷 2<\/span>/, 'tag count in the meta line');
assert.match(n1, /<div class="hl-note">การฝึกงานในร้านยา[\s\S]*<br>ยาที่จัดตามกลุ่มโรค/, 'content in the expanded part, line breaks kept');
assert.match(n1, /<span class="hl-ntag">#dispensing<\/span><span class="hl-ntag">#inventory<\/span>/, 'tag chips in the expanded part');
assert.doesNotMatch(n1, /sourceType|sourceId|EYGf|>Detail</, 'no internal ids');
assert.match(n2, /<div class="hl-tt hl-tt-auto" title="การฝึกงาน/, 'auto-named note: faint one-line title');
assert.match(n2, /&lt;b&gt;ต้องรอบคอบ&lt;\/b&gt;/, 'content escaped when there is no markdown renderer');
assert.doesNotMatch(n2, /hl-tg|hl-ntags/, 'no tags → no 🏷, no chips');
assert.doesNotMatch(q3, /viewQuizAnswers/);                      // pending → no answers / feedback
// one file → a direct, logged download link (the javascript: one is dropped); several → a counted list
assert.equal((q1.match(/href="https:\/\/example\.com\/a\.pdf"/g) || []).length, 2);   // inline + expanded
assert.match(q1, /onclick="event\.stopPropagation\(\); qzLogMaterialClick\(this\)"/); assert.match(q1, /data-quiz-id="q1"/);
assert.doesNotMatch(q1, /javascript:/);
// V101.114: 2–4 files → a kind-coloured dot per file under the tile (no count); the count badge stays for 5+ and on the big (expanded) tile
assert.match(q2, /<details class="hl-matpick"[\s\S]*<span class="hl-kd" aria-hidden="true"><b style="background:#0364b8"><\/b><b style="background:#1e8e3e"><\/b><\/span><\/summary>/, 'two dots in kind colours: ' + q2.slice(q2.indexOf('hl-matpick'), q2.indexOf('hl-matpick') + 260));
assert.doesNotMatch(q2.split('hl-matlist')[0], /<i>2<\/i>/, 'no count badge on the small tile'); assert.match(q2, /class="hl-ib hl-mat"[^>]*>📎<i>2<\/i>/, 'the expanded big tile keeps the count');
assert.equal((q2.match(/class="hl-matitem"/g) || []).length, 4);
assert.match(q1, /class="hl-mat-s" [^>]*>📎<i>↓<\/i>/, 'one unseen file: ↓ badge'); assert.doesNotMatch(q1, /hl-seen/);
// opened on this device (qzLogMaterialClick remembers the url) → solid tile with ✓; a list item shows ✓ too; all opened → the summary is seen
run("localStorage.setItem('qzMatSeen', JSON.stringify({ 'https://example.com/a.pdf': 1, 'https://1drv.ms/x': 1 }))");
run('window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');
const fresh = id => { const o = ctx.__box.innerHTML; const a = o.indexOf('data-delete-item="' + id + '"'); const b = o.indexOf('data-delete-item=', a + 10); return o.slice(a, b < 0 ? o.length : b); };
assert.match(fresh('q1_u1'), /class="hl-mat-s hl-seen" [^>]*>📎<i>✓<\/i>/, 'seen: solid tile + ✓');
assert.match(fresh('q2_u1'), /class="hl-matitem hl-seen"[^>]*>[\s\S]*?<small>✓<\/small>/, 'the opened item in the list shows ✓'); assert.doesNotMatch(fresh('q2_u1'), /summary class="hl-mat-s hl-seen"/, 'not all opened → summary not seen');
run("localStorage.setItem('qzMatSeen', JSON.stringify({ 'https://example.com/a.pdf': 1, 'https://1drv.ms/x': 1, 'https://drive.google.com/y': 1 }))");
run('window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');
assert.match(fresh('q2_u1'), /summary class="hl-mat-s hl-seen"[^>]*title="2 files · all opened"/, 'all opened → summary seen');
run("localStorage.removeItem('qzMatSeen')");
run('window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');

// explore links: logo of the matching approved shop, no pt/Beri, ↗ only for http(s), escaped title
const s1 = row('s1'), s2 = row('s2');
assert.match(s1, /dl\.example\/khao\.webp/); assert.match(s1, /<span class="hl-val" aria-hidden="true"><\/span>/); assert.doesNotMatch(s1, /hl-pt|hl-br/); assert.match(s1, /class="hl-ib hl-go" href="https:\/\/shop\.example\/khao"/);
// V101.113: every row carries the 📎 slot and the value column (empty when there is nothing) so pt lines up; the year shows only outside the current year
assert.match(s1, /class="hl-mat-x"/); assert.doesNotMatch(q1, /hl-mat-x/); assert.match(row('c1'), /hl-mat-x/);
assert.doesNotMatch(row('c1').split('<div class="hl-mt">')[1].split('</span>')[0], /\d{2}<\/span>|\s\d\d$/);   // this year: '8 ต.ค.' style, no year
run("unifiedSubmissionsCache.push({ id: 'old1', submissionType: 'work', title: 'Old deck', score: 0, adminBonus: 0, status: 'approved', timestamp: ago(400), metadata: { link: 'https://example.com/old' } })");
run('unifiedRenderedCount = 20; window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');   // 11 rows now: past the page size
const oldRow = ctx.__box.innerHTML.split('data-delete-item="old1"')[1].split('data-delete-item=')[0];
const yy = String((new Date(Date.now() - 400 * 86400000).getFullYear() + 543) % 100).padStart(2, '0'); assert.ok(oldRow.includes(' ' + yy + '</span><span class="hl-more-t">'), 'a row from another year shows the 2-digit BE year: ' + oldRow.split('hl-mt')[1].slice(0, 60));
run('unifiedSubmissionsCache.pop(); unifiedRenderedCount = 10');
assert.doesNotMatch(s2, /href="javascript:/); assert.doesNotMatch(s2, /<img src=x/); assert.match(s2, /hl-pill hl-bad">✕ Rejected/);

// others keep their own detail; every row stays addressable for delete requests
assert.match(row('r1'), /Learned a lot/); assert.match(row('w1'), /class="hl-ib hl-go" href="https:\/\/example\.com\/deck"/);
['c1', 'c2', 'c3', 'r1', 'w1', 'q1_u1', 'q2_u1', 'q3_u1', 's1', 's2'].forEach(id => assert.match(row(id), /data-delete-type="[a-z_]+"/));
assert.match(out, /class="hl-lbl lang-no-toggle">Today/);
assert.doesNotMatch(out, /hl-loadmore/);

// "N more" appears past one page and counts the rest
run('for (let i = 0; i < 6; i++) unifiedSubmissionsCache.push({ id: "x" + i, submissionType: "work", title: "Extra " + i, score: 0, adminBonus: 0, status: "approved", timestamp: ago(90 + i), metadata: {} }); unifiedRenderedCount = 10;');
run('window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');
assert.match(ctx.__box.innerHTML, /class="hl-loadmore" onclick="loadMoreUnifiedHistory\(\)">8 more</);   // V101.281: 12 fixtures + 6 extras − 10 shown
// V101.84: a quiz with a short title shows it; the full title is the hover text and the tapped-row text. No short title (q2) = the full title only.
run('window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');
assert.match(row('q1_u1'), /<div class="hl-tt" title="Vitamin B"><span class="hl-st">Vit B<\/span><span class="hl-ft">Vitamin B<\/span>/);
assert.match(row('q2_u1'), /<div class="hl-tt" title="Allergen">Allergen<\/div>/);
assert.doesNotMatch(row('q2_u1'), /hl-st|hl-ft/);
run("quizzesCache[0].shortTitle = 'Vitamin B'");   // same as the full title → no duplicate spans
run('window.historyLean.render(getUnifiedAllItems().sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()))');
assert.doesNotMatch(ctx.__box.innerHTML.split('data-delete-item="q1_u1"')[1].split('data-delete-item=')[0], /hl-st/);   // row() reads the first render, so slice the fresh one
console.log('PASS: history-lean rows — case picture + nth, quiz cover/pt/Beri, files, link logo, pending only, escaping, more, quiz short title');
