// Bulk Paste parser (parseBulkQuestions, the REAL function cut out of public/admin.html).
// V102.233: a paste where EVERY option sits in its own paragraph (blank line between "ก. …" / "ข. …" / …) while the next question's
// "N. stem" line follows the last option with NO blank line used to come out garbled (stem = an option, options = the next stem…).
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8').replace(/\r\n/g, '\n');
const start = html.indexOf('function parseBulkQuestions(text)');
assert.ok(start > 0, 'parseBulkQuestions found');
let depth = 0, k = html.indexOf('{', start);
for (; k < html.length; k++) { if (html[k] === '{') depth++; else if (html[k] === '}') { depth--; if (!depth) break; } }
const ctx = vm.createContext({});
vm.runInContext(html.slice(start, k + 1), ctx);
const parse = t => JSON.parse(JSON.stringify(ctx.parseBulkQuestions(t)));   // out of the vm realm, so deepEqual compares plain arrays
const shape = qs => qs.map(q => q.options.length);

// 1 · the real paste from the owner: 15 questions × 4 options, one option per paragraph
const real = fs.readFileSync(path.join(__dirname, 'fixtures', 'bulk-paste-thai-paragraph-options.txt'), 'utf8');
const r = parse(real);
assert.equal(r.length, 15, 'fifteen questions (was 14, garbled): ' + r.length);
assert.deepEqual(shape(r), Array(15).fill(4), 'every question has its four options');
assert.equal(r[0].q, 'MALA คืออะไร?', 'Q1 stem without the pasted number: ' + r[0].q);
assert.deepEqual(r[0].options, ['ภาวะน้ำตาลในเลือดต่ำรุนแรงจาก metformin', 'ภาวะเลือดเป็นกรดจากกรดแลคติกที่เกี่ยวข้องกับการใช้ metformin', 'ภาวะตับอักเสบเฉียบพลันจาก metformin', 'ภาวะไตวายเฉียบพลันจาก metformin โดยตรง'], 'Q1 options, prefixes stripped');
assert.equal(r[1].q, 'ข้อใดเป็นข้อห้ามใช้ metformin อย่างเด็ดขาด?', 'Q2 stem is the question, not an option');
assert.equal(r[1].options[0], 'ผู้ป่วยเบาหวานชนิดที่ 2 ที่ eGFR 55 ml/min/1.73m²');
assert.equal(r[14].q, 'ข้อใดถูกต้องที่สุดเกี่ยวกับการป้องกัน MALA ในร้านยา/หน่วยบริการปฐมภูมิ?', 'last stem');
assert.equal(r[14].options[3], 'แนะนำให้ผู้ป่วยตรวจเลือดปีละครั้งก็เพียงพอ ไม่ต้องให้คำแนะนำอื่น', 'last option');
assert.ok(r.every(x => !/^[ก-ง]\.\s/.test(x.q) && x.options.every(o => !/^[ก-ง]\.\s/.test(o))), 'no stray "ก." prefixes left in stems or options');

// 2 · the same layout in Latin letters
const latin = ['1. What is a?', '', 'A. one', '', 'B. two', '', 'C. three', '', 'D. four', '2. What is b?', '', 'A. alpha', '', 'B. beta', '', 'C. gamma', '', 'D. delta', '3. What is c?', '', 'A. x', '', 'B. y', '', 'C. z', '', 'D. w'].join('\n');
const l = parse(latin);
assert.deepEqual(l.map(q => q.q), ['What is a?', 'What is b?', 'What is c?']); assert.deepEqual(shape(l), [4, 4, 4]);

// 3 · regressions: the shapes the parser already handled stay as they were
const blank = '1. Stem one?\nA. a1\nB. b1\nC. c1\n\n2. Stem two?\nA. a2\nB. b2\nC. c2';
const b = parse(blank); assert.deepEqual(b.map(q => q.q), ['Stem one?', 'Stem two?'], 'blank-line separated questions'); assert.deepEqual(shape(b), [3, 3]);
const forms = '1. First?\nก. อ1\nข. อ2\nค. อ3\n2. Second?\nก. บ1\nข. บ2\nค. บ3\n3. Third?\nก. ซ1\nข. ซ2\nค. ซ3';
const f = parse(forms); assert.deepEqual(f.map(q => q.q), ['First?', 'Second?', 'Third?'], 'Google-Forms style, no blank lines'); assert.deepEqual(shape(f), [3, 3, 3]);
const single = parse('Which drug?\nA. one\nB. two\nC. three'); assert.equal(single.length, 1); assert.equal(single[0].q, 'Which drug?'); assert.deepEqual(single[0].options, ['one', 'two', 'three']);
// a lone numbered-option question with blank lines between OPTIONS only (not enough numbered stems to be a sequence) is left to the old rules
assert.equal(parse('').length, 0); assert.equal(parse('   ').length, 0);

// 4 · V102.343: the source dropped the FIRST option's letter (owner's Google Forms paste, 2026-10-20) — the unlabelled
// line belongs to the options, not to the end of the stem
const noA = parse('4. ผู้ป่วยโรคไตเรื้อรัง เภสัชกรควรดำเนินการอย่างไรเหมาะสมที่สุด\n1 point\nเลือกสูตรพลังงานสูงที่สุด\nข. สูตรเบาหวาน\nค. จำกัดโปรตีนเอง\nง. ประเมินภาวะโภชนาการร่วมกับทีม\n5. ผู้ป่วยเบาหวาน เภสัชกรควรแนะนำอย่างไร\n1 point\nก. ใช้แทนทุกมื้อ\nข. อธิบายข้อจำกัด\nค. หยุดทุกชนิด\nง. ใช้ต่อได้เลย');
assert.deepEqual(shape(noA), [4, 4], 'Q4 gets its unlabelled first option back: ' + JSON.stringify(shape(noA)));
assert.equal(noA[0].q, 'ผู้ป่วยโรคไตเรื้อรัง เภสัชกรควรดำเนินการอย่างไรเหมาะสมที่สุด', 'Q4 stem no longer ends with an answer');
assert.equal(noA[0].options[0], 'เลือกสูตรพลังงานสูงที่สุด', 'the unlabelled line is option 1');
const noALatin = parse('Which drug?\nThe first one\nB. two\nC. three\nD. four');
assert.equal(noALatin[0].q, 'Which drug?'); assert.deepEqual(noALatin[0].options, ['The first one', 'two', 'three', 'four'], 'same with A. missing');
const twoLineStem = parse('A 60-year-old man on warfarin.\nWhich drug interacts?\nA. one\nB. two\nC. three');
assert.equal(twoLineStem[0].q, 'A 60-year-old man on warfarin.\nWhich drug interacts?', 'a real two-line stem with options from A. stays whole');

// 5 · V102.343: ONE pasted numbered question drops its own "4. " (the editor numbers it: was "4. 4. …"); "2.5 mg …" is not a number prefix
assert.equal(parse('4. Which is right?\nก. หนึ่ง\nข. สอง\nค. สาม')[0].q, 'Which is right?', 'single "4. " stripped');
assert.equal(parse('(7) Which is right?\nA. one\nB. two\nC. three')[0].q, 'Which is right?', 'single "(7) " stripped');
assert.equal(parse('2.5 mg of drug X is given. Which is right?\nA. one\nB. two\nC. three')[0].q, '2.5 mg of drug X is given. Which is right?', 'a decimal is kept');

// 6 · V102.744: a quiz-PAGE copy (owner's oHCM paste, 2026-12-12) — "ข้อ Nยังไม่ตอบ" status lines are the
// ONLY separators (no blank lines, no "N." markers) and options are GLUED to their Thai letter
// ("กSuper-relaxed", "กลด LVOT…"). Used to parse as one giant >7-line block → 0 questions.
const page = [
    'ยากลุ่ม CMIs ออกฤทธิ์โดยการปรับสมดุลของ myosin ให้ไปอยู่ในสภาวะใดมากขึ้น',
    'กSuper-relaxed (SRX) state',
    'ขActive power-stroke state',
    'คDisordered relaxed (DRX) state',
    'งActin-bound state',
    'ข้อ 2ยังไม่ตอบ',
    'ข้อใด ไม่ใช่ เป้าหมายการรักษาทางคลินิกของยากลุ่ม CMIs ในผู้ป่วย oHCM',
    'กลด LVOT pressure gradient',
    'ขเพิ่ม peak VO2',
    'คเพิ่ม NYHA class',
    'งลด NT-proBNP/Troponin',
    'ข้อ 3ยังไม่ตอบ',
    'ข้อใดไม่ใช่ความแตกต่างของ aficamten และ mavacamten',
    'กAficamten มีค่าครึ่งชีวิตที่สั้นกว่า mavacamten',
    'ขAficamten เข้าสู่ระดับยาคงที่ในเลือดได้ช้ากว่า mavacamten',
    'คAficamten มีการกำจัดยาออกจากร่างกายได้รวดเร็วกว่า mavacamten',
    'งAficamten ใช้เวลาย้อนกลับฤทธิ์ของยาได้เร็วกว่า mavacamten'
].join('\n');
const pg = parse(page);
assert.equal(pg.length, 3, 'three questions from the quiz-page copy (was 0): ' + pg.length);
assert.deepEqual(shape(pg), [4, 4, 4], 'four options each: ' + JSON.stringify(shape(pg)));
assert.equal(pg[0].q, 'ยากลุ่ม CMIs ออกฤทธิ์โดยการปรับสมดุลของ myosin ให้ไปอยู่ในสภาวะใดมากขึ้น', 'Q1 stem whole');
assert.deepEqual(pg[0].options, ['Super-relaxed (SRX) state', 'Active power-stroke state', 'Disordered relaxed (DRX) state', 'Actin-bound state'], 'glued letters stripped');
assert.equal(pg[1].q, 'ข้อใด ไม่ใช่ เป้าหมายการรักษาทางคลินิกของยากลุ่ม CMIs ในผู้ป่วย oHCM', 'a stem starting with "ข้อใด" is never cut to "อใด…"');
assert.equal(pg[1].options[0], 'ลด LVOT pressure gradient', '"กลด …" is option ก = "ลด …"');
assert.equal(pg[2].options[0], 'Aficamten มีค่าครึ่งชีวิตที่สั้นกว่า mavacamten', 'Q3 options keep their drug text');
assert.ok(pg.every(x => x.correct.length === 0), 'no answer key invented — correct stays empty');
// lines that merely start with Thai letters but do NOT run ก→ข→ค→ง are left exactly as pasted
const notRun = parse('Which?\nก one\nค two\nข three');
assert.deepEqual(notRun[0].options, ['ก one', 'ค two', 'ข three'], 'out-of-order letters are not treated as glued options');

// 7 · V102.744: bulkPasteUnread (the ⚠️ panel) — status lines and glued option lines are not flagged as unread
const start2 = html.indexOf('function bulkPasteUnread(text, rows)');
assert.ok(start2 > 0, 'bulkPasteUnread found');
let depth2 = 0, k2 = html.indexOf('{', start2);
for (; k2 < html.length; k2++) { if (html[k2] === '{') depth2++; else if (html[k2] === '}') { depth2--; if (!depth2) break; } }
vm.runInContext(html.slice(start2, k2 + 1), ctx);
const bad = JSON.parse(JSON.stringify(ctx.bulkPasteUnread(page, ctx.parseBulkQuestions(page))));
assert.deepEqual(bad, [], 'no ⚠️ lines on the quiz-page copy: ' + JSON.stringify(bad));

// 8 · V102.783 (owner's MHT paste, 2026-12-20: every row read "1. 1. …", "10. 10) …"): one stem the number rule cannot read
// (an invisible character before "1.") must not leave the pasted number on EVERY stem; numbers that are not one clean run go too
const zw = parse('\u200B1. First stem here?\n*\n10 points\nA) a\nB) b\n\n2. Second stem here?\n*\n10 points\nA) a\nB) b\n\n10) Third stem here?\nA) a\nB) b');
assert.deepEqual(zw.map(q => q.q), ['First stem here?', 'Second stem here?', 'Third stem here?'], 'zero-width char before "1.": ' + JSON.stringify(zw.map(q => q.q)));
assert.deepEqual(JSON.parse(JSON.stringify(ctx.bulkPasteUnread('\u200B1. First stem here?\nA) a\nB) b', ctx.parseBulkQuestions('\u200B1. First stem here?\nA) a\nB) b')))), [], 'and that line is not ⚠️');
assert.deepEqual(parse('1. One here?\nA) a\nB) b\n\n1. Two here?\nA) a\nB) b').map(q => q.q), ['One here?', 'Two here?'], 'a repeated number is still a number');
assert.deepEqual(parse('2.5 mg of drug X. Which is right?\nA) a\nB) b\n\n1. Two here?\nA) a\nB) b').map(q => q.q), ['2.5 mg of drug X. Which is right?', 'Two here?'], 'a decimal stays, in a set too');

console.log('PASS: Bulk Paste parser — one-option-per-paragraph pastes (Thai ก./ข./ค./ง. and Latin A./B./C./D.) give 15/3 whole questions; a dropped first-option letter goes back to the options; a single "4. " question is not numbered twice; a quiz-page copy ("ข้อ Nยังไม่ตอบ" separators, glued ก/ข/ค/ง options) gives 3×4 with stems whole, no invented answers and no ⚠️ lines; blank-line, Google-Forms and single-question pastes unchanged');
