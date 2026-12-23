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

ok(L.length === 36, 'S2 data: 36 cards = 24 basic + 12 special (got ' + L.length + ')');
ok(Object.keys(by).length === 36, 'S2 every card id is unique');
const RULED = ['para-tab', 'nasal-dec', 'inh-rel', 'abx-dry', 'insulin'];
ok(JSON.stringify(L.filter(c => c.ruled).map(c => c.id)) === JSON.stringify(RULED) && L.every(c => !c.pending), 'S2 the 5 cards Grok and GPT did not agree on (1 9 12 16 23) are ruled by Claude and dealt; no card is pending');
ok(by['nasal-dec'].th === 'ยาพ่นจมูกลดอาการคัดจมูก (oxymetazoline)', 'S2 card 9 names the drug: (oxymetazoline)');
ok(by['abx-dry'].clue === 'ผงยาในขวด: ผสมน้ำตามฉลากก่อนใช้', 'S2 card 16 clue: ผสมน้ำตามฉลากก่อนใช้ (some brands have no line)');
ok(by['insulin'].clue === 'ปากกาที่ยังไม่เปิด: เก็บตู้เย็น ห้ามแช่แข็ง', 'S2 card 23 clue: an unopened pen goes in the fridge, never frozen');
ok(L.filter(c => c.special).length === 12 && L.slice(24).every(c => c.special) && L.slice(0, 24).every(c => !c.special), 'S2 cards 25–36 are the 12 special cards');
const DK = [1, 2, 3].map(l => D.deck(l));
ok(DK[0].length === 24 && DK[1].length === 24 && DK[2].length === 36, 'S2 dealt: Easy 24 · Medium 24 · Hard 36 (got ' + DK.map(d => d.length).join(' / ') + ')');
DK.forEach((d, i) => ok(d.every(c => !c.pending), 'S2 level ' + (i + 1) + ' never deals a pending card'));
ok(DK[0].every(c => !c.special) && DK[1].every(c => !c.special) && DK[2].filter(c => c.special).length === 12, 'S2 the special cards are dealt on Hard only');
ok(L.every(c => DK[2].includes(c)), 'S2 Hard deals every card (V101.594: abx-dry pairs with ★ 36 metro)');
// Hard deals whole look-alike pairs: every Hard card's partner is dealt on Hard too and points back
DK[2].forEach(c => ok(DK[2].includes(by[c.partner]) && by[c.partner].partner === c.id, 'S4 Hard: ' + c.id + ' has its look-alike (' + c.partner + ') in the Hard deck, mutual'));
L.forEach(c => ok(JSON.stringify(c.checked) === (c.ruled ? '["grok","gpt","claude"]' : '["grok","gpt"]'), 'S14 ' + c.id + (c.ruled ? ' badge Grok · GPT · Claude (Claude ruled)' : ' checked by Grok then GPT (the badge order)')));
const CAPS = { 'nic-gum': '15 ชิ้น/วัน (ฉลากสหราชอาณาจักร)', lopera: '4 เม็ด (8 มก.)/วัน (เอกสารกำกับยา อย. ไทย)', triptan: '200 มก./24 ชม. (ฉลากสหรัฐฯ)' };
Object.keys(CAPS).forEach(id => ok(by[id] && by[id].back.includes(CAPS[id]) && by[id].capCheck, 'S2 ' + id + ' uses the LOWER daily cap with its country (' + CAPS[id] + ') and is marked to check on the Thai label'));
ok(L.filter(c => c.capCheck).length === 3, 'S2 exactly 3 cards wait for the Thai-label cap check');
ok(D.PHARM === 'ยังไม่ผ่านการตรวจโดยเภสัชกร', 'S14 the badge line "ยังไม่ผ่านการตรวจโดยเภสัชกร" stays');
// V101.570 S14: the owner (a pharmacist) passed exactly these 11 cards on 2026-12-20, the ones Duet + Grok agree on; the other 13 + the 9 ★ stay unread
const REVIEWED = ['cala', 'antacid', 'eye-drop', 'eye-oint', 'nasal-ster', 'vag-tab', 'abx-cap', 'cpm', 'nsaid', 'fung-cream', 'insulin'];
ok(JSON.stringify(L.filter(c => c.reviewed && c.reviewed.at === '2026-12-20').map(c => c.id).sort()) === JSON.stringify(REVIEWED.slice().sort()), 'S14 exactly the 11 cards passed on 2026-12-20 carry that review (got ' + L.filter(c => c.reviewed && c.reviewed.at === '2026-12-20').map(c => c.id).join(', ') + ')');
REVIEWED.forEach(id => { const r = by[id] && by[id].reviewed; ok(!!r && r.by === 'owner' && r.role === 'pharmacist' && r.at === '2026-12-20' && r.agree === 'Duet + Grok', 'S14 ' + id + ' reviewed = owner · pharmacist · 2026-12-20 · Duet + Grok'); });
// V101.594 K82: the owner (a pharmacist) passed ★ 34–36 on 2026-12-23 ("A ผ่าน ติดป้ายตรวจแล้ว"); the 9 older ★ (25–33) are not read yet
const REVIEWED3 = ['levo', 'simva', 'metro'];
ok(JSON.stringify(L.filter(c => c.special && c.reviewed).map(c => c.id)) === JSON.stringify(REVIEWED3) && L.slice(24, 33).every(c => !c.reviewed), 'S14 of the ★ cards only 34–36 carry reviewed; 25–33 do not');
REVIEWED3.forEach(id => { const r = by[id] && by[id].reviewed; ok(!!r && r.by === 'owner' && r.role === 'pharmacist' && r.at === '2026-12-23' && Object.isFrozen(r) && !/[A-Z][a-z]+ [A-Z]/.test(JSON.stringify(r)), 'S14 ' + id + ' reviewed = owner · pharmacist · 2026-12-23 (no person name)'); });
const SHA3 = require('crypto').createHash('sha256').update(REVIEWED3.map(id => by[id].th + '|' + by[id].clue + '|' + by[id].back + '|' + by[id].src).join('\n')).digest('hex');
ok(SHA3 === '13ef3fb78671c2d6397bf4b1a605548fa6911e9d1c7b492cc274a28d959f7074', 'S14 ★ 34–36 keep the exact name / label / back / source the owner passed (sha ' + SHA3 + ')');
// V101.593 K39: the owner (a pharmacist) passed the other 13 basic cards of data v7-2026-12-20 on 2026-12-23 ("K39-A = ตรวจครบแล้ว ผ่านทั้ง 24 ใบ")
const REVIEWED2 = ['para-tab', 'nasal-dec', 'supp', 'ster-cream', 'lozenge', 'para-syr', 'ors', 'ear-drop', 'inh-ster', 'inh-rel', 'abx-dry', 'ntg', 'effer'];
REVIEWED2.forEach(id => { const r = by[id] && by[id].reviewed; ok(!!r && r.by === 'owner' && r.role === 'pharmacist' && r.at === '2026-12-23' && Object.isFrozen(r) && !/[A-Z][a-z]+ [A-Z]/.test(JSON.stringify(r)), 'S14 ' + id + ' reviewed = owner · pharmacist · 2026-12-23 (no person name)'); });
ok(L.filter(c => !c.special).length === 24 && L.filter(c => !c.special).every(c => c.reviewed), 'S14 all 24 basic cards carry reviewed (11 on 2026-12-20 + 13 on 2026-12-23)');
ok(D.DATA_VER === 'v8-2026-12-23', 'S14 the data version is v8-2026-12-23 (V101.594 K82: para-tab says adults, owner "A เติม ผู้ใหญ่"; ★ 34–36 added)');
const SHA24 = require('crypto').createHash('sha256').update(L.filter(c => !c.special).map(c => c.id + '|' + c.th + '|' + c.clue + '|' + c.back + '|' + c.src).join('\n')).digest('hex');
// V101.594 K82: the one change since the owner's read is para-tab's clue + "ผู้ใหญ่" (owner, a pharmacist, 2026-12-23 via PO: "A เติม \"ผู้ใหญ่\"")
ok(SHA24 === 'a98e1678e457fc9add21c1c6a6efa225a98d0302995b760a4a0ca0542fbea6ea', 'S14 the 24 basic cards keep the exact name / label / back / source the owner read (sha ' + SHA24 + ')');
ok(D.reviewedDeck(1) && D.reviewedDeck(2) && !D.reviewedDeck(3), 'S14 Easy / Medium decks are all pharmacist-read; Hard (with the 9 ★ 25–33) is not');
// the 11 kept their wording: clue + back exactly as v6 (sha256 of the 11 clue|back lines)
const REV_SHA = require('crypto').createHash('sha256').update(REVIEWED.map(id => by[id].clue + '|' + by[id].back).join('\n')).digest('hex');
ok(REV_SHA === '23508dad4ca9d4ff0ac4507dab36dd610608b4aca108a4e72fdaff4de480e6e6', 'S14 the 11 reviewed cards keep the exact wording the owner read (sha ' + REV_SHA + ')');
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
// S5: a clue points to exactly one card (over all 36, pending too)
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
// the doc's table lists the same 36 ids, clues and backs; ⏸ marks the pending ones, ★ the special ones
const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'features', 'label-snap.md'), 'utf8');
L.forEach((c, i) => {
    const row = doc.split('\n').find(r => r.startsWith('| ' + (i + 1) + ' | ' + c.id + ' |'));
    ok(row, 'doc table row ' + (i + 1) + ' is ' + c.id);
    if (!row) return;
    ok(row.includes(c.pic + ' ' + c.clue), 'doc row ' + c.id + ' has the same clue');
    ok(row.includes(' | ⚖ ') === !!c.ruled && row.includes(' | ★ ') === !!c.special && !row.includes(' | ⏸ '), 'doc row ' + c.id + ' marks Claude-ruled ⚖ / special ★ like the data');
    ok(row.includes(c.th), 'doc row ' + c.id + ' has the same Thai name');
    ok(row.includes(c.back), 'doc row ' + c.id + ' has the same back line');
    ok(row.includes('| ' + (L.indexOf(by[c.partner]) + 1) + ' |'), 'doc row ' + c.id + ' has the same look-alike');
});
ok(fs.existsSync(path.join(__dirname, '..', 'docs', 'features', 'label-snap-facts.md')), 'S2 the sources file docs/features/label-snap-facts.md is in the repo');
console.log((fails ? 'FAILED ' + fails : 'ALL PASS') + ' · ' + n + ' checks');
process.exit(fails ? 1 : 0);
