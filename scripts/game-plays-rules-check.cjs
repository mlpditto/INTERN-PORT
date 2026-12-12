// 🏆 anti-cheat (owner 2026-12-12, pick ก): the game_plays rule keeps the values the boards rank in range.
// This check runs in CI (no emulator): the rule text has the 3 parts, the 🎤 ceilings match the real top score of every song + level
// in karaoke-songs.js (a longer song must raise them, or its best plays would be refused), and game-log.js still writes what the rule
// asks for (an int sec, the server time in `at`). The emulator test of the rule itself: scripts/rules-game-plays.emu.cjs.
const fs = require('fs'), assert = require('assert');
const rules = fs.readFileSync('firestore.rules', 'utf8').replace(/\r/g, '');
const m = rules.match(/match \/game_plays\/\{playId\} \{([\s\S]*?)\n    \}/);
assert.ok(m, 'game_plays rules');
const r = m[1];
assert.ok(/playShape\(request\.resource\.data\) && playClock\(request\.resource\.data\) && playRank\(request\.resource\.data\)/.test(r), 'create asks shape + clock + rank');
for (const f of ['playShape', 'playClock', 'playRank']) assert.ok(new RegExp('function ' + f + '\\(d\\)').test(r), f + ' is defined');
assert.ok(/d\.at == request\.time/.test(r), 'clock: at = the server time');
assert.ok(/d\.sec \* 1000 <= d\.endedAt - d\.startedAt \+ 1000/.test(r), 'clock: sec ≤ startedAt → endedAt');

// 🎤 the top score of a song + level = every blank right in a row: 100 + 10 × min(combo, 10) each (karaoke.js)
global.window = global;
require('../public/karaoke-songs.js');
const S = window.KarSongs, top = { 1: 0, 2: 0, 3: 0 };
for (const song of S.list) for (const lv of [1, 2, 3]) {
    const n = S.blanks(S.build(S.get(song.id)), lv).length;
    let s = 0; for (let c = 0; c < n; c++) s += 100 + 10 * Math.min(c, 10);
    top[lv] = Math.max(top[lv], s);
}
const k = fs.readFileSync('public/karaoke.js', 'utf8');
assert.ok(/x\.pts = 100 \+ 10 \* Math\.min\(run\.combo, 10\)/.test(k), 'karaoke.js still scores 100 + 10 × min(combo, 10)');
const cap = r.match(/d\.mode\.matches\('\.\*-l1'\) \? (\d+) : (\d+)/);
assert.ok(cap, '🎤 ceiling in the rule');
assert.strictEqual(+cap[1], top[1], '🎤 Easy ceiling = the top score of the longest Easy song (' + top[1] + ')');
assert.strictEqual(+cap[2], Math.max(top[2], top[3]), '🎤 Medium / Hard ceiling = the top score of the longest song (' + Math.max(top[2], top[3]) + ')');

// 💊 Label Snap: one point a card, so the ceiling = the most cards a level deals (snap-cards.js deck(lv), Hard 28); a wrong tap may leave the score below 0
const SNAP_C = require('../public/snap-cards.js'), SNAP_N = Math.max(...[1, 2, 3].map(l => SNAP_C.deck(l).length));
const sc = r.match(/d\.game != 'snap' \|\| \(d\.score\.matches\('\[0-9\]\{1,2\}'\) && int\(d\.score\) <= (\d+)\) \|\| d\.score\.matches\('-\[0-9\]\{1,3\}'\)/);
assert.ok(sc, '💊 ceiling in the rule');
assert.strictEqual(+sc[1], SNAP_N, '💊 ceiling = the most cards a level deals (' + SNAP_N + ')');
assert.ok(/'snap'\]/.test(r), '💊 snap is a known game');

// game-log.js writes what the rule asks for
const g = fs.readFileSync('public/game-log.js', 'utf8');
assert.ok(/sec: Math\.round\(/.test(g), 'game-log.js: sec is a whole number');
assert.ok(/doc\.at = firebase\.firestore\.FieldValue\.serverTimestamp\(\)/.test(g), 'game-log.js: at = the server time');
assert.ok(/score: String\(/.test(g) && /mode: String\(/.test(g), 'game-log.js: score and mode are strings');
assert.ok(/if \(r\.length\) return write\(doc\)/.test(g), 'game-log.js: never writes a play with no rounds');
console.log('game-plays-rules-check: OK — shape + clock + rank in the rule; 💊 ≤ ' + SNAP_N + '; 🎤 ceilings ' + top[1] + ' / ' + Math.max(top[2], top[3]) + ' = the songs; game-log.js writes what the rule asks');
