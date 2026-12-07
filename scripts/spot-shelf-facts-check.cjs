// V101.482 — 💊 Shelf drug facts after the fact check (owner 2026-12-07, CC-Seek: 2 models, ISMP / EMC / DailyMed / Thai FDA).
// Proves: Thai strengths (glipiZIDE 5, prednisoLONE 5, metroNIDAZOLE 200/400); glyBURIDE with breakfast (cc), Atorvastatin any time,
// ALPRAZolam 3 a day; rOPINIRole is sleepy; glipiZIDE ↔ glyBURIDE is never "another drug class"; glyBURIDE moved away from meals
// (hs / am) is ⚠️; every drug on every shelf has a strength from its own list; functions/ copy is the same file.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const S = require(path.resolve('public/spot-scene.js'));
const D = Object.fromEntries(S.DRUGS.map((d) => [d[0], d]));
assert.deepEqual(D.glipiZIDE[1], [5]); assert.deepEqual(D.prednisoLONE[1], [5]); assert.deepEqual(D.metroNIDAZOLE[1], [200, 400]);
assert.deepEqual(S.SIG.glyBURIDE, [1, 'cc']); assert.deepEqual(S.SIG.Atorvastatin, [1, '']); assert.deepEqual(S.SIG.ALPRAZolam, [3, '']);
assert.equal(S.sigText(S.SIG.glyBURIDE), '1×1 cc');
const SRC = fs.readFileSync(path.resolve('public/spot-scene.js'), 'utf8');
assert.ok(/SLEEPY = \[[^\]]*'rOPINIRole'/.test(SRC), 'ropinirole is sleepy');
assert.ok(!/LASA_RISK = \[[^\]]*'gl(ipiZIDE|yBURIDE)'/.test(SRC), 'sulfonylurea pair is not another class');
assert.equal(fs.readFileSync(path.resolve('functions/spot-scene.js'), 'utf8').replace(/\r/g, ''), SRC.replace(/\r/g, ''), 'functions copy matches');
let suAway = 0;
for (let l = 1; l <= 3; l++) for (let seed = 1; seed <= 2000; seed++) {
    const sc = S.make(l, seed);
    sc.orig.concat(sc.changed).filter(Boolean).forEach((s) => { const d = S.DRUGS.find((x) => x[0] === s.name); assert.ok(d && d[1].includes(s.dose), s.name + ' ' + s.dose + ' is a real strength'); });
    sc.diffs.forEach((d) => {
        if (d.kind === 'lasa' && /gl(ipiZIDE|yBURIDE)/.test(d.say)) assert.ok(!d.danger, 'glipizide ↔ glyburide: no ⚠️ ' + d.say);
        if (/sulfonylurea away from meals/.test(d.danger || '')) { suAway++; assert.ok(/glyBURIDE: 1×1 cc → 1×1 (hs|am)/.test(d.say), d.say); }
        if (d.kind === 'sig' && /glyBURIDE: 1×1 cc → 1×1 pc/.test(d.say)) assert.ok(!d.danger, 'cc → pc is still with food');
    });
}
assert.ok(suAway > 0, 'glyburide away from meals shows up');
console.log('spot-shelf-facts-check: OK — Thai strengths, glyburide cc / atorvastatin any time / alprazolam 3×, ropinirole sleepy, SU pair same class, 6000 shelves real strengths, functions copy same');
