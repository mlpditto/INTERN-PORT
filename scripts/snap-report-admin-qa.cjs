/* V102.746 — 💊 Label Snap player reports on the admin Dashboard (docs/features/label-snap.md S18g).
   Runs public/nika-snap-report.js for real (node require) for the grouping/sorting rules, and checks the
   admin.html wiring (chip, section, listener, quick review, empty state, version pins) statically. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const pub = path.join(__dirname, '..', 'public');
const adm = fs.readFileSync(path.join(pub, 'admin.html'), 'utf8');
const Snap = require(path.join(pub, 'nika-snap-report.js'));

// ---- the pure grouping rules (S18g: a per-card list, counts, pending first) ----
const at = (s) => ({ seconds: s });
const list = [
    { id: 'a', cardId: 'cpm', status: 'รอดู', at: at(100) },
    { id: 'b', cardId: 'cpm', status: 'แก้แล้ว', at: at(300) },
    { id: 'c', cardId: 'ors', status: 'ไม่แก้', at: at(900) },
    { id: 'd', cardId: 'cpm', status: 'รอดู', at: at(200) },
    { id: 'e', cardId: 'para-tab', status: 'รอดู', at: at(50) },
    { id: 'f', cardId: 'para-tab', status: 'รอดู', at: at(60) },
];
const g = Snap._group(list);
assert.equal(g.length, 3, 'three cards');
assert.deepEqual(g.map(x => x.cardId), ['cpm', 'para-tab', 'ors'],
    'most รอดู first (cpm 2 = para-tab 2 → the more recent report wins; cpm at 300 > para-tab at 60), settled cards last');
// cpm has pending 2? b is แก้แล้ว, a+d รอดู → 2. para-tab 2 pending, last 60 < cpm last 300.
assert.equal(g[0].pending, 2, 'cpm: 2 waiting');
assert.deepEqual(g[0].reports.map(r => r.id), ['b', 'd', 'a'], 'newest report first inside a card');
assert.equal(g[2].pending, 0, 'ors: nothing waiting');
assert.deepEqual(Snap._group([]), [], 'no reports = no groups');
assert.equal(Snap._group([{ id: 'x', status: 'รอดู' }])[0].cardId, '?', 'a report without cardId still shows');

// timestamps: Firestore Timestamp (toMillis), {seconds}, ms number, missing
assert.equal(Snap._ts({ toMillis: () => 5000 }), 5000, 'toMillis wins');
assert.equal(Snap._ts({ seconds: 7 }), 7000, 'seconds fallback');
assert.equal(Snap._ts(1234), 1234, 'raw ms');
assert.equal(Snap._ts(null), 0, 'missing = 0');

// the part labels and the status set match the game side (S18c / S18e)
assert.deepEqual(Object.keys(Snap._part), ['clue', 'name', 'dose', 'tell', 'other'], 'the five parts');
assert.deepEqual(Snap._status, ['รอดู', 'แก้แล้ว', 'ไม่แก้'], 'the three admin statuses');

// ---- the file's own safety rules ----
const src = fs.readFileSync(path.join(pub, 'nika-snap-report.js'), 'utf8');
assert.ok(src.includes('esc(r.text)') && src.includes('esc(r.source)'), 'player text and source are escaped before display (S18 — untrusted input)');
assert.ok(src.includes("where('type', '==', 'snap_card')"), 'reads only snap_card reports');
assert.ok(!src.includes('access_request'), 'never touches the access_request reports');
assert.ok(src.includes('ยังไม่ผ่านการตรวจ'.slice(0, 6)) || adm.includes('ยังไม่ผ่านการตรวจ'), 'the "not fact-checked yet" note stays');
assert.ok(src.includes("s.src = 'snap-cards.js") && src.includes('s.onerror'), 'card names load lazily and a 404 (game PR not merged yet) is survived');

// ---- admin.html wiring ----
assert.ok(adm.includes('<div id="chip-snap"') && adm.includes('id="stat-snap-count"'), 'the 💊 Snap chip is on the Dashboard');
assert.ok(adm.includes('<div id="snap-report-section" class="review-card"') && adm.includes('<div id="snap-report-list">'), 'the section sits in the review queue');
const accessIdx = adm.indexOf('<div id="access-request-section"');
const snapIdx = adm.indexOf('<div id="snap-report-section"');
assert.ok(accessIdx > 0 && snapIdx > accessIdx, 'the snap section sits right by the Access Requests board');
assert.ok(adm.includes('NikaSnapReport.start(db)'), 'the listener starts with the other Firestore listeners');
assert.ok(/snap:\s*\['snap-report-section', '#e11d48'\]/.test(adm), 'the chip click scrolls to the section (openQuickReview)');
assert.ok(/'quiz-pending-section',\s*\n\s*'snap-report-section'/.test(adm), 'the shared "nothing to review" state counts the section');
assert.ok(adm.includes('ยังไม่ผ่านการตรวจ'), 'the section says player reports are an extra layer only');

// the iron version rule: the title and the pinned admin scripts agree
const title = (adm.match(/<title>Nika Admin \((V[\d.]+)\)<\/title>/) || [])[1];
assert.ok(title, 'the title has a version');
['game-top-rank.js', 'game-admin.js', 'profile-log-admin.js', 'nika-snap-report.js'].forEach(f => {
    const m = adm.match(new RegExp(f.replace('.', '\\.') + '\\?v=(V[\\d.]+)'));
    assert.ok(m && m[1] === title, f + ' is pinned to the title version (' + title + '), got ' + (m && m[1]));
});

console.log('snap-report-admin-qa: all checks passed · ' + title);
