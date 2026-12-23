// V102.797: pdf.js 3.11.174 opens files other people send, so every getDocument call in public/ turns isEvalSupported off,
// the setting the published advisory (CVE-2024-4367, fixed in pdf.js 4.2.67) says to turn off. A new call without it fails here.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const OFF = /\bisEvalSupported\s*:\s*false\b/;
// the text between the brackets of each call; strings with a bracket inside are not used in these calls
function calls(src) {
    const out = [];
    for (const m of src.matchAll(/\bgetDocument\s*(?:\?\.)?\s*\(/g)) {
        let i = m.index + m[0].length, depth = 1; const from = i;
        while (i < src.length && depth) { if (src[i] === '(') depth++; else if (src[i] === ')') depth--; i++; }
        out.push({ line: src.slice(0, m.index).split('\n').length, arg: src.slice(from, i - 1) });
    }
    return out;
}
const bad = (src) => calls(src).filter(c => !OFF.test(c.arg));
// the check itself: it sees a missing setting, a true one and a bare address, and accepts the right form
assert.equal(bad('pdfjsLib.getDocument({ data })').length, 1);
assert.equal(bad('pdfjsLib.getDocument(url)').length, 1);
assert.equal(bad('x.getDocument({ data: f(a), isEvalSupported: true })').length, 1);
assert.equal(bad('x.getDocument({\n data: f(a),\n isEvalSupported: false })').length, 0);

const files = fs.readdirSync('public', { recursive: true }).map(f => path.join('public', String(f))).filter(f => /\.(html|m?js)$/.test(f) && fs.statSync(f).isFile());
let n = 0; const missing = [], uses = [];
for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    n += calls(src).length; bad(src).forEach(c => missing.push(f + ':' + c.line));
    if (/pdfjsLib|pdfjs-dist|pdf\.js\//.test(src)) uses.push(f.replace(/\\/g, '/'));
}
assert.deepEqual(missing, [], 'getDocument without isEvalSupported: false');
assert.ok(n >= 5, 'the known calls are found: ' + n);
assert.deepEqual(uses.sort(), ['public/admin.html', 'public/case-cover.js', 'public/case-file-review.js'], 'a new page that uses pdf.js: check its calls, then add it here');
console.log('PASS: pdf.js — ' + n + ' getDocument calls in ' + uses.length + ' files, all with isEvalSupported: false');
