// V101.534 💊 Label Snap — the card data against docs/features/label-snap.md S2 S5 S14 (no browser).
// node scripts/snap-cards-check.cjs
'use strict';
const path = require('path'), fs = require('fs');
const D = require(path.join(__dirname, '..', 'public', 'snap-cards.js'));
let fails = 0, n = 0;
function ok(c, m) { n++; if (!c) { fails++; console.error('FAIL ' + m); } }
const L = D.list, by = {};
L.forEach(c => { by[c.id] = c; });
const seg = s => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].length;

ok(L.length === 24, 'S2 deck: 24 cards (got ' + L.length + ')');
ok(Object.keys(by).length === 24, 'S2 every card id is unique');
const SHAPES = ['tab', 'bottle', 'sachet', 'dropper', 'tube', 'spray', 'inhaler', 'bullet', 'oval', 'cap', 'oblong', 'loz', 'jar', 'pen', 'fizz', 'dry'];
L.forEach(c => {
    ['id', 'th', 'en', 'short', 'pic', 'clue', 'back', 'src', 'partner'].forEach(k => ok(typeof c[k] === 'string' && c[k].trim(), 'S2 ' + c.id + ' has ' + k));
    ok(/[฀-๿]/.test(c.th), 'S2 ' + c.id + ' has a Thai name');
    ok(/^[A-Za-z]/.test(c.en), 'S2 ' + c.id + ' has an English name');
    ok(Array.isArray(c.art) && SHAPES.includes(c.art[0]) && /^#[0-9a-f]{6}$/i.test(c.art[1]) && /^#[0-9a-f]{6}$/i.test(c.art[2]), 'S2 ' + c.id + ' has its own drawn picture (an SVG shape + 2 colours)');
    const p = seg(c.pic); ok(p >= 1 && p <= 2, 'S2 ' + c.id + ' clue has 1–2 pictograms (got ' + p + ': ' + c.pic + ')');
    ok(/[฀-๿]/.test(c.clue) && /[฀-๿]/.test(c.back), 'S16 ' + c.id + ' clue and back line are Thai');
    ok(/^https:\/\//.test(c.src), 'S2 ' + c.id + ' has a source link');
    ok(by[c.partner] && c.partner !== c.id, 'S2 ' + c.id + ' look-alike partner exists');
    ok(by[c.partner] && by[c.partner].partner === c.id, 'S2 ' + c.id + ' partner points back (mutual pairs, for Hard)');
    ok(c.short.length <= 20, 'S15 ' + c.id + ' card face name is short (≤ 20 chars)');
});
// S5: a clue points to exactly one card
const lines = {}, pics = {};
L.forEach(c => { (lines[c.clue] = lines[c.clue] || []).push(c.id); (pics[c.pic] = pics[c.pic] || []).push(c.id); });
Object.keys(lines).forEach(k => ok(lines[k].length === 1, 'S5 no two cards share a clue line: ' + lines[k].join(', ')));
Object.keys(pics).forEach(k => ok(pics[k].length === 1, 'S5 no two cards share a pictogram pair: ' + pics[k].join(', ')));
// a clue never names another card's face name
L.forEach(c => L.forEach(o => { if (o !== c && o.short.length > 4 && !/ /.test(o.short)) ok(c.clue.indexOf(o.short) < 0 || c.clue.indexOf(c.short) >= 0, 'S5 ' + c.id + ' clue does not name card ' + o.id); }));
// S14: the gate
ok(D.SNAP_CHECKED === false, 'S14 SNAP_CHECKED stays false until the owner signs off the fact check');
ok(D.NOTE === 'ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ', 'S14 the banner line is "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ"');
// S18d / S18e: the report doc id snap_<cardId>_<uid> and the rules' cardId / dataVer limits
L.forEach(c => ok(/^[a-z0-9-]{2,20}$/.test(c.id), 'S18e card id fits the report rule [a-z0-9-]{2,20}: ' + c.id));
ok(typeof D.DATA_VER === 'string' && /^[a-z0-9.-]{1,20}$/.test(D.DATA_VER), 'S18d DATA_VER (the card-data version in every report and its doc id) fits [a-z0-9.-]{1,20}');
// the doc's table lists the same 24 ids, clues and backs
const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'features', 'label-snap.md'), 'utf8');
L.forEach((c, i) => {
    const row = doc.split('\n').find(r => r.startsWith('| ' + (i + 1) + ' | ' + c.id + ' |'));
    ok(row, 'doc table row ' + (i + 1) + ' is ' + c.id);
    if (!row) return;
    ok(row.includes(c.pic + ' ' + c.clue), 'doc row ' + c.id + ' has the same clue');
    ok(row.includes(c.back), 'doc row ' + c.id + ' has the same back line');
    ok(row.includes('| ' + (L.indexOf(by[c.partner]) + 1) + ' |'), 'doc row ' + c.id + ' has the same look-alike');
});
ok(fs.existsSync(path.join(__dirname, '..', 'docs', 'features', 'label-snap-facts.md')), 'S2 the sources file docs/features/label-snap-facts.md is in the repo');
console.log((fails ? 'FAILED ' + fails : 'ALL PASS') + ' · ' + n + ' checks');
process.exit(fails ? 1 : 0);
