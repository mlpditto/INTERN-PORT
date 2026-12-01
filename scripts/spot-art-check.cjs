// V101.417 (owner 2026-12-01) a painting or a jar never disappears or appears: no ➖ / ➕ in any wall / jars level, every change
// lands on a picture and leaves one; 🎨 ⚫ 🔍 🌗 keep the picture, frame and label and are drawn (a filter / a closer crop), never on
// a picture where they would not show; 🔄 only puts another work by the same painter that was not on the wall, with its own label;
// every kind of a level shows up over the seeds; in the drawn SVG a slot differs between the two pictures exactly when listed.
// V101.407 🪞 spot-art.js, the 🖼 Art scenes of Memory Fracture, pure (no browser): the three kinds in the owner's order (wall →
// jars → tiles); every level of every kind over 1000 seeds makes exactly its number of changes, each slot changes at most once, a
// slot differs between the two pictures exactly when a change lists it, and the same seed gives the same scene; the kinds of change
// stay inside what the level allows; a wall only mirrors works marked as not symmetric and only re-dates labels that carry a
// year; twin jars never swap with each other; a re-dated label is a different year in the same wording; a tile round uses a work
// that has tile facts, mirrors / turns only tiles where it shows and swaps only tiles of different colour; SpotScene.score judges
// an art scene; every picture file is there, is a JPEG of the size the list says and the folder holds nothing else.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require(path.resolve('public/spot-art.js'));
const S = require(path.resolve('public/spot-scene.js'));

assert.deepEqual(A.ORDER, ['wall', 'jars', 'tiles'], 'the rounds: A wall → C jars → B tiles (owner: by difficulty)');
assert.equal(A.ART.length, 16); assert.equal(A.JARS.length, 16);
const stats = {}, LOOKS = ['hue', 'gray', 'zoom', 'dark'];
let siblings = 0;
for (const kind of A.ORDER) for (const lv of [1, 2, 3]) {
  const L = A.LEVELS[kind][lv], kinds = {};
  for (let seed = 1; seed <= 1000; seed++) {
    const sc = A.make(kind, lv, seed), tag = `${kind} ${lv} seed ${seed}`;
    assert.equal(sc.diffs.length, L.diffs, tag + ': the number of changes'); assert.equal(sc.orig.length, L.cols * L.rows);
    const cells = sc.diffs.flatMap((d) => d.cells);
    assert.equal(new Set(cells).size, cells.length, tag + ': a slot changes at most once');
    sc.orig.forEach((o, i) => assert.equal(JSON.stringify(o) !== JSON.stringify(sc.changed[i]), cells.includes(i), tag + ` slot ${i}: changed ⇔ listed`));
    sc.diffs.forEach((d) => { kinds[d.kind] = (kinds[d.kind] || 0) + 1; assert.ok(d.say.length > 5); assert.equal(d.cells.length, d.kind === 'swap' ? 2 : 1); });
    assert.deepEqual(A.make(kind, lv, seed), sc, 'same seed, same scene');
    if (kind !== 'tiles') {
      const SRC = kind === 'wall' ? A.ART : A.JARS, on = sc.orig.filter(Boolean).map((s) => s.a);
      assert.equal(on.length, L.items); assert.equal(new Set(on).size, on.length, tag + ': no picture twice');
      assert.equal(new Set(sc.changed.filter(Boolean).map((s) => s.a)).size, sc.changed.filter(Boolean).length, tag + ': no picture twice after the changes');
      sc.diffs.forEach((d) => {
        const c = d.cells[0], was = sc.orig[c], now = sc.changed[c];
        if (d.kind === 'flip') { assert.equal(SRC[now.a][6], 1, tag + ': only a work that is not symmetric is mirrored'); assert.equal(now.flip, true); }
        if (d.kind === 'year') { assert.match(was.year, /\d{4}/); assert.notEqual(now.year, was.year); assert.equal(now.year.replace(/\d{4}/, 'YYYY'), was.year.replace(/\d{4}/, 'YYYY'), 'the same wording, another year'); assert.equal(now.a, was.a); }
        if (d.kind === 'frame') { assert.notEqual(now.frame, was.frame); assert.equal(now.a, was.a); }
        assert.ok(was && now, tag + ': a change lands on a picture and leaves a picture there (nothing disappears or appears)');
        if (LOOKS.includes(d.kind)) { assert.equal(now.fx, d.kind); assert.equal(was.fx, undefined); assert.deepEqual({ ...now, fx: undefined }, { ...was, fx: undefined }, tag + ': a look change keeps the picture, the frame and the label');
          if (d.kind === 'hue' || d.kind === 'gray') assert.ok(!A.PALE[SRC[now.a][0]], tag + ': no 🎨 / ⚫ on a picture without colour'); if (d.kind === 'dark') assert.ok(!A.DIM[SRC[now.a][0]], tag + ': no 🌗 on a dark picture'); }
        if (d.kind === 'sibling') { assert.equal(kind, 'wall'); assert.notEqual(now.a, was.a); assert.equal(SRC[now.a][1], SRC[was.a][1], tag + ': 🔄 the same painter'); assert.ok(!on.includes(now.a), tag + ': 🔄 a work that was not on the wall'); assert.equal(now.year, SRC[now.a][3], tag + ': 🔄 the new work\'s own date'); assert.equal(now.frame, was.frame); assert.equal(now.flip, false); assert.match(d.say, new RegExp('^🔄 another painting by ' + SRC[was.a][1])); siblings++; }
        if (d.kind === 'other') { assert.ok(was && now && now.a !== was.a && !on.includes(now.a)); }
        if (d.kind === 'swap') { const [x, y] = d.cells; assert.equal(sc.changed[x].a, sc.orig[y].a); assert.equal(sc.changed[y].a, sc.orig[x].a); if (kind === 'jars') { const tx = SRC[sc.orig[x].a][4], ty = SRC[sc.orig[y].a][4]; assert.ok(!tx || tx !== ty, tag + ': twin jars never swap with each other'); } }
      });
      A.images(sc).forEach((f) => assert.match(f, /^spot-art\/[a-z0-9]+\.jpg$/));
    } else {
      const key = A.ART[sc.work][0], T = A.TILE[key][L.cols + 'x' + L.rows]; assert.ok(T, tag + ': the work has tile facts');
      const col = (i) => [0, 2, 4].map((o) => parseInt(T.mean.substr(i * 6 + o, 2), 16));
      sc.diffs.forEach((d) => {
        const c = d.cells[0];
        if (d.kind === 'flip') assert.ok(T.flip.includes(c), tag + ': a mirror only where it shows');
        if (d.kind === 'turn') assert.ok(T.turn.includes(c), tag + ': a half-turn only where it shows');
        if (d.kind === 'swap') { const [x, y] = d.cells, p = col(x), q = col(y); assert.ok(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 90, tag + ': swapped tiles differ in colour'); assert.equal(sc.changed[x].s, y); assert.equal(sc.changed[y].s, x); }
      });
      assert.deepEqual(A.images(sc), ['spot-art/' + key + '.jpg']);
    }
    { const cut = (svg) => svg.split('<g class="sp-cell" data-k="').slice(1).map((x) => x.split('<g pointer-events="none">')[0]), o = cut(A.draw(sc, 'orig')), n = cut(A.draw(sc, 'changed'));   // the drawn pictures: a listed slot looks different, the others do not
      assert.equal(o.length, L.cols * L.rows); o.forEach((x, i) => assert.equal(x !== n[i], cells.includes(i), tag + ` slot ${i}: drawn differently ⇔ listed`));
      sc.diffs.forEach((d) => { if (kind !== 'tiles' && LOOKS.includes(d.kind)) assert.ok(d.kind === 'zoom' ? /viewBox="[\d.]+ [\d.]+ [\d.]+ [\d.]+" preserveAspectRatio/.test(n[d.cells[0]]) && !/viewBox="0 0 /.test(n[d.cells[0]]) : n[d.cells[0]].includes('filter="url(#spa-' + d.kind + ')"'), tag + ': ' + d.kind + ' is drawn'); }); }
    for (const which of ['orig', 'changed']) { const svg = A.draw(sc, which, [{ k: 0, t: 'tap' }, { k: 1, t: 'ok' }, { k: 2, t: 'miss' }, { k: 3, t: 'no' }]); assert.equal((svg.match(/class="sp-cell"/g) || []).length, L.cols * L.rows, tag + ': a tappable cell per slot'); assert.ok(!/NaN|undefined/.test(svg), tag + ': a clean picture'); }
  }
  Object.keys(kinds).forEach((k) => assert.ok(L.kinds.includes(k), `${kind} ${lv}: ${k} is a change this level allows`));
  new Set(L.kinds).forEach((k) => assert.ok(kinds[k] >= 20, `${kind} ${lv}: ${k} shows up over the seeds (${kinds[k] || 0})`));
  if (kind !== 'tiles') assert.ok(!L.kinds.includes('gone') && !L.kinds.includes('add'), `${kind} ${lv}: nothing disappears or appears (owner 2026-12-01)`);
  stats[kind + lv] = Object.keys(kinds).sort().map((k) => k + ' ' + kinds[k]).join(', ');
}
assert.ok(siblings > 100, '🔄 happens (' + siblings + ')');
// 🔄 is only possible for a painter with another work: today only Van Gogh has more than one
assert.deepEqual([...new Set(A.ART.filter((w) => A.ART.filter((x) => x[1] === w[1]).length > 1).map((w) => w[1]))], ['Van Gogh']);
// the look filters are in every wall / jars picture (the changed one points at them), none in a tile round's
for (const kind of ['wall', 'jars']) { const svg = A.draw(A.make(kind, 3, 1), 'changed'); for (const f of ['hue', 'gray', 'dark']) assert.ok(svg.includes('<filter id="spa-' + f + '"'), kind + ': filter ' + f); }
// a wrong date: another year, the wording kept; no year → no change
{ let a = 5; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (const lab of ['c. 1662', '1887', '1475–1500', '1400s', 'c. 1830–32']) for (let i = 0; i < 40; i++) { const w = A.wrongYear(lab, r); assert.notEqual(w, lab); assert.equal(w.replace(/\d{4}/, 'Y'), lab.replace(/\d{4}/, 'Y')); assert.ok(Math.abs(+/\d{4}/.exec(w)[0] - +/\d{4}/.exec(lab)[0]) <= 60); }
  assert.equal(A.wrongYear('18th–19th c.', r), null); }
// the shelf's scoring judges an art scene
{ const sc = A.make('wall', 2, 9), all = sc.diffs.map((d) => d.cells[0]), other = sc.orig.map((x, i) => i).filter((i) => !sc.diffs.some((d) => d.cells.includes(i)));
  assert.deepEqual(['n', 'raw', 'pts', 'gem'].map((k) => S.score(sc, all, 1)[k]), [6, 6, 6, 1]);
  assert.deepEqual(['n', 'raw', 'pts', 'gem'].map((k) => S.score(sc, all.slice(0, 4).concat(other.slice(0, 1)), 1.5)[k]), [4, 3, 4.5, -1]); }
// the pictures: every file the lists name, a JPEG of the listed size, and nothing else in the folder
const dir = path.resolve('public/spot-art'), want = A.ART.map((x) => x[0]).concat(A.JARS.map((x) => x[0])).map((k) => k + '.jpg').sort();
assert.deepEqual(fs.readdirSync(dir).sort(), want, 'public/spot-art holds exactly the listed pictures');
let bytes = 0;
for (const row of A.ART.map((x) => [x[0], x[4], x[5]]).concat(A.JARS.map((x) => [x[0], x[2], x[3]]))) {
  const b = fs.readFileSync(path.join(dir, row[0] + '.jpg')); bytes += b.length;
  assert.equal(b.subarray(0, 3).toString('hex'), 'ffd8ff', row[0] + ' is a JPEG');
  let i = 2, size = null;   // the size from the JPEG's frame header
  while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { size = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break; } i += 2 + b.readUInt16BE(i + 2); }
  assert.deepEqual(size, [row[1], row[2]], row[0] + ': the size in the list');
  assert.ok(b.length < 110000, row[0] + ' stays small (' + b.length + ' bytes)');
}
assert.ok(bytes < 1200000, 'all the pictures stay under 1.2 MB (' + bytes + ')');
console.log('spot-art-check: OK — wall → jars → tiles; 9 level tables × 1000 seeds: change counts, nothing gone / added, 🎨 ⚫ 🔍 🌗 drawn, 🔄 same painter not on the wall, drawn ⇔ listed, one change a slot, changed ⇔ listed, seeded; mirrors only where they show; re-dated labels keep their wording; twin jars never swap; tile changes only where they show; SpotScene.score judges it; 32 pictures present, JPEG, listed size, ' + Math.round(bytes / 1024) + ' KB. ' + JSON.stringify(stats));
