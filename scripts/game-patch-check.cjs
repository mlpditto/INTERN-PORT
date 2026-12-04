// V101.459 🕒 game patch dates (owner 2026-12-04: "อยากให้มี shadow เล็กๆ แจ้งวันที่อัพเดต patch ของแต่ละเกมด้วยครับ"): scripts/game-patch-gen.cjs
// keeps one path list per game. This check fails when a 🎮 Games section tile has no list (a new game must bring its paths), when a
// list names a game file that does not exist, when a list reaches a shared file (a version bump would redate every game), when the
// committed public/game-patch.json does not match the tiles, or when deploy.yml stops generating it from full history.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { GAMES, bangkokDay } = require('./game-patch-gen.cjs');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
const files = (specs) => execFileSync('git', ['ls-files', '--', ...specs], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);

// 1. every tile in the Games section has a path list, and every list has a tile
const tiles = [...html.matchAll(/class="gs-tile" id="gs-([a-z0-9]+)"/g)].map((m) => m[1]);
assert.equal(tiles.length, 13, '13 tiles in #section-games');
assert.deepEqual([...tiles].sort(), Object.keys(GAMES).sort(), 'scripts/game-patch-gen.cjs GAMES = the #section-games tiles (a new game needs its paths there)');

// 2. every path in a list matches a tracked file (a typo would silently date the game by nothing)
for (const [k, specs] of Object.entries(GAMES)) {
    for (const s of specs.filter((x) => !x.startsWith(':('))) assert.ok(files([s]).length > 0, k + ': ' + s + ' matches no file');
    const own = files(specs);
    assert.ok(own.some((f) => /^public\/[^/]+\.js$/.test(f)), k + ': at least one public/*.js of its own');
    // 3. no shared file — a version bump or a shared change must not redate every game
    for (const shared of ['public/index.html', 'public/game-kit.js', 'public/game-lock.js', 'public/game-patch.js', 'public/game-tablet.js', 'public/game-tablet.css', 'public/christmas.js', 'public/game-patch.json', 'firestore.rules', 'functions/room-act.js', 'functions/index.js', 'public/cereal-admin.js']) {
        assert.ok(!own.includes(shared), k + ' must not count the shared file ' + shared);
    }
}

// 4. the committed copy (local / test runs) has every tile and a YYYY-MM-DD day
const json = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/game-patch.json'), 'utf8'));
assert.deepEqual(Object.keys(json).sort(), [...tiles].sort(), 'public/game-patch.json has one day per tile (run node scripts/game-patch-gen.cjs)');
for (const [k, d] of Object.entries(json)) assert.match(d, /^\d{4}-\d{2}-\d{2}$/, k + ' day');

// 5. Bangkok day (UTC+7)
assert.equal(bangkokDay('2026-12-03T16:59:59Z'), '2026-12-03');
assert.equal(bangkokDay('2026-12-03T17:00:00Z'), '2026-12-04', '00:00 in Bangkok is the next day');
assert.equal(bangkokDay('2026-12-04T06:30:00+07:00'), '2026-12-04');

// 6. deploy.yml: full history, the generator before the upload
const dep = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
assert.match(dep, /fetch-depth:\s*0/, 'deploy.yml checks out the full history (or every date is the last commit)');
const gen = dep.indexOf('node scripts/game-patch-gen.cjs'), up = dep.indexOf('upload-pages-artifact');
assert.ok(gen > 0 && gen < up, 'deploy.yml runs the generator before the Pages upload');

// 7. the page loads the label script
assert.match(html, /<script src="game-patch\.js\?v=V\d+\.\d+" defer><\/script>/, 'index.html loads game-patch.js');
console.log('game-patch-check: ok — ' + tiles.length + ' games, ' + Object.values(GAMES).flat().length + ' path specs');
