// 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — functions/pii-mask.js puts the real text back into the AI's reply
// on the server: placeholders, the AI's variants of them, JSON replies, unknown placeholders and a reply with none.
// Made-up names and numbers only.   node scripts/pii-restore-check.cjs
const assert = require('node:assert/strict');
const pii = require('../functions/pii-mask');

const map = { '[ชื่อ1]': 'นางสมศรี ใจดี', '[ชื่อ2]': 'มาลี', '[HN1]': 'HN 6512345', '[HN2]': 'HN 6400001', '[เลขบัตร1]': '1-2345-67890-12-3', '[โทร1]': '081-234-5678' };
const NAMES_BACK = 'Names come back: placeholders in the AI\'s reply are swapped back to the real text on our server before it reaches the admin\'s browser';

assert.equal(pii.restore('[ชื่อ1] แพ้ยา amoxicillin · ภรรยา [ชื่อ2] โทร [โทร1] · [HN1] · บัตร [เลขบัตร1]', map),
    'นางสมศรี ใจดี แพ้ยา amoxicillin · ภรรยา มาลี โทร 081-234-5678 · HN 6512345 · บัตร 1-2345-67890-12-3', NAMES_BACK);
assert.equal(pii.restore('[HN1] และ [HN2]', map), 'HN 6512345 และ HN 6400001', NAMES_BACK + ' — two different HNs come back correctly');

// the AI's variants
for (const v of ['[ชื่อ 1]', '[ ชื่อ1 ]', '［ชื่อ1］', '(ชื่อ1)', '（ชื่อ 1）', '【ชื่อ1】', '[ชื่อ-1]', '[ชื่อ_1]', '[ชื่อ#1]']) {
    assert.equal(pii.restore('ผู้ป่วย ' + v + ' มารับยา', map), 'ผู้ป่วย นางสมศรี ใจดี มารับยา',
        'A placeholder the AI changed, such as `[ชื่อ 1]`, is still matched — ' + v);
}
for (const v of ['[hn1]', '[Hn 2]', '[เลขบัตร 1]', '[โทร 1]']) assert.notEqual(pii.restore(v, map), v, 'A placeholder the AI changed, such as `[ชื่อ 1]`, is still matched — ' + v);

// a placeholder the AI made up stays as it is; a reply with no placeholders comes back unchanged
assert.equal(pii.restore('[ชื่อ9] กับ [ชื่อ1]', map), '[ชื่อ9] กับ นางสมศรี ใจดี', 'an unknown placeholder is left as it is');
const plain = 'Paracetamol 500 mg q6h prn [1] [note] (2 วัน)';
assert.equal(pii.restore(plain, map), plain, 'a reply with no placeholders comes back unchanged');
assert.equal(pii.restore(plain, {}), plain, 'nothing hidden: the reply comes back unchanged');

// JSON replies stay valid JSON with the real text inside
const tricky = { '[ชื่อ1]': 'คุณ "แดง" \\ ใจดี' };
const back = JSON.parse(pii.restore(JSON.stringify({ reply: 'ถาม [ชื่อ 1] เรื่องยา' }), tricky, true));
assert.equal(back.reply, 'ถาม คุณ "แดง" \\ ใจดี เรื่องยา', NAMES_BACK + ' — a JSON reply stays valid JSON');

// the whole reply payload: text + an error's "Starts: …" head restored, the counts added only to a success
const counts = { names: 2, hn: 1, id: 0, phone: 1 };
const ok = pii.restoreReply({ text: '[ชื่อ1] OK', tokens: 5, model: 'm' }, { map, counts });
assert.equal(ok.text, 'นางสมศรี ใจดี OK', NAMES_BACK);
assert.deepEqual(ok.pii, counts, 'the reply carries the counts per kind (names, HN, ID, phone)');
assert.equal(ok.tokens, 5); assert.equal(ok.model, 'm');
const bad = pii.restoreReply({ error: 'Model returned incomplete output. Starts: [ชื่อ1] แพ้' }, { map, counts });
assert.equal(bad.error, 'Model returned incomplete output. Starts: นางสมศรี ใจดี แพ้', NAMES_BACK + ' — the error text too');
assert.equal(bad.pii, undefined, 'an error carries no counts');
// the three tags whose output reaches interns keep the placeholders; the counts still come back for the grey line / toast
const KEEP = '`case_article`, `case_card_ask` and `case_to_quiz` keep the placeholders (`[ชื่อ1]`, `[HN1]` …) in their reply, because their output reaches interns and must stay anonymous';
assert.deepEqual([...pii.KEEP_PLACEHOLDERS].sort(), ['case_article', 'case_card_ask', 'case_to_quiz'], KEEP);
const art = pii.restoreReply({ text: '{"title":"ป้า [ชื่อ1] กับยาแก้ไอ","body":"[HN1] [ชื่อ 1]"}' }, { map, counts }, true, 'case_article');
assert.equal(art.text, '{"title":"ป้า [ชื่อ1] กับยาแก้ไอ","body":"[HN1] [ชื่อ 1]"}', KEEP);
assert.deepEqual(art.pii, counts, KEEP + '; the grey 🔒 count line or toast still shows for them');
for (const f of ['case_card_ask', 'case_to_quiz']) assert.equal(pii.restoreReply({ text: '[ชื่อ1] [โทร1]' }, { map, counts }, false, f).text, '[ชื่อ1] [โทร1]', KEEP + ' — ' + f);
for (const f of pii.FEATURES.filter(f => !pii.KEEP_PLACEHOLDERS.includes(f))) assert.equal(pii.restoreReply({ text: '[ชื่อ1]' }, { map, counts }, false, f).text, 'นางสมศรี ใจดี', NAMES_BACK + ' — ' + f);

const same = { text: 'x' };
assert.equal(pii.restoreReply(same, null), same, 'an unmasked call is passed through untouched');

console.log('PASS: pii-restore-check — placeholders (and the AI\'s variants) put back on the server, JSON kept valid, a reply with no placeholders unchanged');
