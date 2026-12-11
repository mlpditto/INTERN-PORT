// 🎤 Rx Karaoke song data check (docs/features/karaoke.md K2 K4 K5 K6). No browser: loads public/karaoke-songs.js in a vm.
// node scripts/karaoke-songs-check.cjs
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const win = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'public/karaoke-songs.js'), 'utf8'), { window: win });
const S = win.KarSongs;
let fail = 0, pass = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('✗ ' + msg); } }

ok(S && S.list.length === 3, 'K2 songs at launch: 3');
const ids = new Set();
S.list.forEach(s => {
    const b = S.build(s), N = s.id;
    ok(!ids.has(N) && /^[a-z]+$/.test(N), N + ': a unique lowercase id (the 🏆 board is karaoke-<id>-<lv>)'); ids.add(N);
    ok(s.title && s.en && s.ko && s.topic && s.topic.length === 3, N + ': title (Thai) + English + Korean + topic EN · TH · KO (K14)');
    ok(s.bpm >= 60 && s.bpm <= 140, N + ': a BPM');
    ok(fs.existsSync(path.join(ROOT, 'public', s.src)), N + ': the music file ' + s.src + ' is there');
    ok(s.lines.length === 8, 'K2 ' + N + ': 8 lyric lines');
    ok(b.dur >= 60000 && b.dur <= 90000, 'K2 ' + N + ': 60–90 s (is ' + (b.dur / 1000).toFixed(1) + ' s)');
    let last = -1;
    b.lines.forEach((L, i) => {
        const nb = L.toks.filter(x => x.blank).length;
        ok(nb === 1, N + ' line ' + (i + 1) + ': exactly one blank');
        L.toks.forEach(x => { ok(x.t > last, N + ' line ' + (i + 1) + ': word times rising'); last = x.t; ok(x.t >= L.start && x.t < L.end, N + ' line ' + (i + 1) + ': words inside the line'); });
        ok(L.end <= b.dur, N + ' line ' + (i + 1) + ': inside the music length');
        ok(/^F[1-3]-[1-8]$/.test(L.blank.f), N + ' line ' + (i + 1) + ': a fact id (K3)');
        // K6: the 3-2-1 counts on the last 3 beats of the line, so the blank is sung ≥ 3 beats after the line (and its buttons) start
        ok(L.blank.beats >= 3, 'K6 ' + N + ' line ' + (i + 1) + ': the blank is ≥ 3 beats after the line starts (is ' + L.blank.beats + ')');
        ok(FILLER_OK(L.blank.ans), 'K4 ' + N + ' line ' + (i + 1) + ': the blank is not a filler word (' + L.blank.ans + ')');
        // K5: the wrong choices per level: unique, never the answer
        [[1, 2], [2, 3], [3, 3]].forEach(([lv, n]) => {
            const w = S.wrong(L.blank, lv);
            if (lv === 1 && !L.easy) return;
            ok(w && w.length === n, 'K5 ' + N + ' line ' + (i + 1) + ' lv' + lv + ': ' + (n + 1) + ' buttons');
            ok(w && new Set(w).size === w.length && w.indexOf(L.blank.ans) < 0, 'K5 ' + N + ' line ' + (i + 1) + ' lv' + lv + ': wrong choices unique and not the answer');
        });
    });
    ok(S.blanks(b, 1).length === 4, 'K4 ' + N + ': Easy 4 blanks');
    ok(S.blanks(b, 2).length === 8, 'K4 ' + N + ': Medium 8 blanks');
    ok(S.blanks(b, 3).length === 8, 'K4 ' + N + ': Hard 8 blanks');
    ok(S.blanks(b, 3).filter(L => L.blank.two).length >= 3, 'K4 ' + N + ': Hard has ≥ 3 two-word blanks');
    ok(b.lines.filter(L => L.blank.note).every(L => L.blank.note.length === 3), 'K11 ' + N + ': a safety note is EN · TH · KO');
});
function FILLER_OK(a) { return S.FILLER.indexOf(a) < 0; }
// the shown words join back to the lyric line (no lost or doubled word)
ok(S.build(S.get('label')).lines[0].text === 'หยิบซองยามาแล้ว อ่านฉลาก ก่อนใช้', 'the words join back to the lyric line');
ok(S.build(S.get('course')).lines[6].blank.note[0].indexOf('1669') >= 0, 'F2-7: the 1669 note is on กินให้จบ line 7');

console.log((fail ? '✗ FAIL ' : '✓ PASS ') + pass + ' checks' + (fail ? ', ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
