// V101.463 🕒 game patch dates (owner 2026-12-04: "อยากให้มี shadow เล็กๆ แจ้งวันที่อัพเดต patch ของแต่ละเกมด้วยครับ"): scripts/game-patch-gen.cjs
// keeps one path list per game. This check fails when a 🎮 Games section tile has no list (a new game must bring its paths), when a
// list names a game file that does not exist, when a list reaches a shared file (a version bump would redate every game), when the
// committed public/game-patch.json / game-patch-notes.json do not match the tiles, when v<major>.<patch> or the notes are counted wrong
// on a throw-away git history, when an e-mail or an author gets into the notes, or when deploy.yml stops generating them from full history.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { GAMES, MAJOR, NOTES, bangkokDay, majorAt, clean, thai, build } = require('./game-patch-gen.cjs');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
const files = (specs) => execFileSync('git', ['ls-files', '--', ...specs], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);

// 1. every tile in the Games section has a path list, and every list has a tile
const tiles = [...html.matchAll(/class="gs-tile" id="gs-([a-z0-9]+)"/g)].map((m) => m[1]);
assert.equal(tiles.length, 23, '23 tiles in #section-games (V101.591 🩺 · V101.574 🫘 · V101.572 🚨 · V101.534 💊 · V101.519 🎤 · V101.496 🧪 · V101.478 ⛵ · V101.477 ◈ · V101.470 📈)');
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

// 4. the committed copies (local / test runs): one { date, v } per tile; notes per tile, newest first, ≤ 20, no e-mail, no author
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const json = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/game-patch.json'), 'utf8'));
assert.deepEqual(Object.keys(json).sort(), [...tiles].sort(), 'public/game-patch.json has one entry per tile (run node scripts/game-patch-gen.cjs)');
for (const [k, d] of Object.entries(json)) { assert.match(d.date, /^\d{4}-\d{2}-\d{2}$/, k + ' day'); assert.match(d.v, /^v\d+\.\d+$/, k + ' version'); }
const notesRaw = fs.readFileSync(path.join(ROOT, 'public/game-patch-notes.json'), 'utf8'), notes = JSON.parse(notesRaw);
assert.deepEqual(Object.keys(notes).sort(), [...tiles].sort(), 'public/game-patch-notes.json: one list per tile');
assert.ok(!EMAIL.test(notesRaw) && !/co-authored-by|author/i.test(notesRaw), 'no e-mail, no author in the notes');
for (const [k, g] of Object.entries(notes)) {
    assert.equal(g.v, json[k].v, k + ': the same version in both files');
    assert.ok(Array.isArray(g.notes) && g.notes.length >= 1 && g.notes.length <= NOTES, k + ': 1–' + NOTES + ' notes');
    assert.equal(g.notes[0].date, json[k].date, k + ': the newest note is the tile day');
    g.notes.forEach((n, i) => {
        assert.deepEqual(Object.keys(n).filter((x) => !['date', 'v', 'title', 'pr', 'th'].includes(x)), [], k + ' note keys');
        assert.match(n.date, /^\d{4}-\d{2}-\d{2}$/); assert.match(n.v, /^v\d+\.\d+$/); assert.ok(typeof n.title === 'string' && n.title.length > 0, k + ' title');
        assert.ok(n.pr === null || Number.isInteger(n.pr), k + ' pr'); assert.ok(n.th === undefined || typeof n.th === 'string');
        assert.ok(!/\(#\d+\)\s*$/.test(n.title) && !/\((?:intern|admin) V\d/.test(n.title), k + ': title without its tags: ' + n.title);
        if (i) assert.ok(n.date <= g.notes[i - 1].date, k + ': newest first');
    });
}

// 5. the manual major map: tile keys, YYYY-MM-DD, majors ≥ 2 and going up
for (const [k, list] of Object.entries(MAJOR)) {
    assert.ok(tiles.includes(k), 'MAJOR.' + k + ' is a tile key'); let prev = 1, from = '';
    for (const e of list) { assert.match(e.from, /^\d{4}-\d{2}-\d{2}$/); assert.ok(Number.isInteger(e.major) && e.major > prev && e.from > from, 'MAJOR.' + k + ': majors and days go up'); prev = e.major; from = e.from; }
}
assert.equal(majorAt(undefined, '2026-12-04'), 1); assert.equal(majorAt([{ from: '2026-12-05', major: 2 }], '2026-12-04'), 1); assert.equal(majorAt([{ from: '2026-12-05', major: 2 }], '2026-12-05'), 2);
const th = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/patch-notes-th.json'), 'utf8'));
assert.ok(th && typeof th === 'object' && !Array.isArray(th) && Object.entries(th).every(([k, v]) => /^\d+$/.test(k) && typeof v === 'string' && !EMAIL.test(v)), 'scripts/patch-notes-th.json = { "<pr>": "Thai line" }');

// 6. Bangkok day (UTC+7) + the title / Thai line
assert.equal(bangkokDay('2026-12-03T16:59:59Z'), '2026-12-03');
assert.equal(bangkokDay('2026-12-03T17:00:00Z'), '2026-12-04', '00:00 in Bangkok is the next day');
assert.equal(bangkokDay('2026-12-04T06:30:00+07:00'), '2026-12-04');
assert.deepEqual(clean('🔦 Half-Lit Room — friends rooms 2–4 (intern V101.456) (#2575)'), { title: '🔦 Half-Lit Room — friends rooms 2–4', pr: 2575 });
assert.deepEqual(clean('Certificate card (admin V102.732)'), { title: 'Certificate card', pr: null });
assert.deepEqual(clean('Merge pull request #12 from x/feat-a', '\nAdd the A game\n'), { title: 'Add the A game', pr: 12 });
assert.equal(thai('a\n\nTH: แก้เสียง\nCo-authored-by: X <x@y.co>'), 'แก้เสียง'); assert.equal(thai('* TH: เพิ่มห้อง'), 'เพิ่มห้อง'); assert.equal(thai('no thai'), null);

// 7. counting on a real (throw-away) git history: own files only, the production line, majors, 20 notes, Thai, no e-mail
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gpatch-'));
try {
    const g = (args, env) => execFileSync('git', args, { cwd: tmp, encoding: 'utf8', env: Object.assign({}, process.env, env || {}) });
    const commit = (file, msg, iso) => { fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true }); fs.appendFileSync(path.join(tmp, file), msg + '\n'); g(['add', '-A']); g(['commit', '-q', '-m', msg], { GIT_AUTHOR_DATE: iso, GIT_COMMITTER_DATE: iso }); };
    g(['init', '-q', '-b', 'production']); g(['config', 'user.name', 'Tester']); g(['config', 'user.email', 'tester@example.com']); g(['config', 'commit.gpgsign', 'false']); g(['config', 'core.autocrlf', 'false']);
    commit('public/aa.js', '🅰 first (intern V1.1) (#10)', '2026-11-01T10:00:00+07:00');
    commit('public/aa.js', 'fix A (#11)\n\ndetail\nTH: แก้บั๊ก a@b.co\nCo-authored-by: X <x@y.com>', '2026-11-02T23:30:00Z');
    commit('public/index.html', 'shared only (intern V1.2) (#13)', '2026-11-04T10:00:00+07:00');
    commit('public/aa-voice/x.mp3', 'voice (#12)', '2026-11-05T10:00:00+07:00');
    for (let i = 1; i <= 22; i++) commit('public/bb.js', 'bb ' + i, '2026-11-0' + (1 + (i >> 2)) + 'T10:00:00+07:00');
    const games = { aa: ['public/aa*'], bb: ['public/bb*'] };
    let r = build(tmp, { games, major: {}, th: {}, today: '2026-12-04' });
    assert.deepEqual(r.patch, { aa: { date: '2026-11-05', v: 'v1.3' }, bb: { date: '2026-11-06', v: 'v1.22' } }, 'v1.<own commits>; the shared commit is not counted');
    assert.deepEqual(r.notes.aa.notes, [{ date: '2026-11-05', v: 'v1.3', title: 'voice', pr: 12 }, { date: '2026-11-03', v: 'v1.2', title: 'fix A', pr: 11, th: 'แก้บั๊ก' }, { date: '2026-11-01', v: 'v1.1', title: '🅰 first', pr: 10 }], 'notes newest first, Bangkok days, Thai line, no e-mail');
    assert.equal(r.notes.bb.notes.length, 20); assert.equal(r.notes.bb.notes[0].v, 'v1.22'); assert.equal(r.notes.bb.notes[19].v, 'v1.3'); assert.equal(r.notes.bb.notes[0].pr, null);
    assert.ok(!/example\.com|Tester|x@y|a@b/.test(JSON.stringify(r)), 'no author, no e-mail');
    r = build(tmp, { games, major: { aa: [{ from: '2026-11-03', major: 2 }] }, th: { 12: 'เสียงใหม่' }, today: '2026-12-04' });
    assert.deepEqual(r.notes.aa.notes.map((n) => n.v), ['v2.2', 'v2.1', 'v1.1'], 'a major from a day: its patch counts from 1'); assert.equal(r.patch.aa.v, 'v2.2'); assert.equal(r.notes.aa.notes[0].th, 'เสียงใหม่', 'patch-notes-th.json by PR');
    r = build(tmp, { games, major: { aa: [{ from: '2026-12-01', major: 2 }] }, th: {}, today: '2026-12-04' });
    assert.equal(r.patch.aa.v, 'v2.0', 'a major with no patch yet = v2.0'); assert.equal(r.notes.aa.notes[0].v, 'v1.3');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// 8. deploy.yml: full history, the generator before the upload
const dep = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
assert.match(dep, /fetch-depth:\s*0/, 'deploy.yml checks out the full history (or every date is the last commit)');
const gen = dep.indexOf('node scripts/game-patch-gen.cjs'), up = dep.indexOf('upload-pages-artifact');
assert.ok(gen > 0 && gen < up, 'deploy.yml runs the generator before the Pages upload');

// 9. the page loads the label script
assert.match(html, /<script src="game-patch\.js\?v=V\d+\.\d+" defer><\/script>/, 'index.html loads game-patch.js');
console.log('game-patch-check: ok — ' + tiles.length + ' games, ' + Object.values(GAMES).flat().length + ' path specs; v<major>.<patch> counted on a test history; notes shape, no e-mail');
