#!/usr/bin/env node
// V101.463 🕒 "v1.12 · Update 261203" on every 🎮 Games section tile + 📝 patch notes for admin (owner 2026-12-04: "อยากให้มี shadow เล็กๆ
// แจ้งวันที่อัพเดต patch ของแต่ละเกมด้วยครับ"; "ปรับให้แต่ละเกมมีเลข version ... และมีที่ให้ ADMIN อ่าน patch note ได้"). docs/features/game-patch.md.
//
// A game's history = the commits on the production line (git log --first-parent) that touched the game's OWN files — the lists below.
// Shared files (index.html, game-kit.js, game-lock.js, game-tablet.js / .css, christmas.js, firestore.rules, functions/room-act.js, …)
// are left out on purpose, so a version bump or a shared change does not redate every game. Tests (scripts/) and docs do not count.
//   date    = the Bangkok day of the last such commit
//   version = v<major>.<patch>: patch = how many such commits since the game's current major started; major = 1 unless MAJOR says so
//   notes   = the latest 20 such commits, newest first: { date, v (the version that commit made), title, pr, th }
//             title = the commit subject without its "(#1234)" and "(intern V… / admin V…)" tags; pr = that number;
//             th = a "TH: …" line in the commit message (squash merges keep the commit messages, not the PR description),
//             or scripts/patch-notes-th.json { "<pr>": "…" } (wins). Never an author, never an e-mail.
//
//   node scripts/game-patch-gen.cjs           write public/game-patch.json + public/game-patch-notes.json (deploy.yml; needs fetch-depth: 0)
//   node scripts/game-patch-gen.cjs --print   print both, write nothing
//
// A new game = a new #section-games tile (gs-<key>) + its paths here; scripts/game-patch-check.cjs fails until both exist.
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const sound = (n) => 'public/assets/sounds/' + n + '-bgm.mp3';
const NOTES = 20;

/** gs-<key> tile → git pathspecs of that game's own files (public/<game>*.js, css, voice/art folders, BGM, functions/room-<game>.js, rules) */
const GAMES = {
    count: ['public/count*', sound('count'), 'functions/room-count.js', 'functions/count-rules.js'],
    sn: ['public/secret*', sound('secret'), 'functions/room-secret.js'],
    bw: ['public/shadow*', sound('shadow')],
    r13: ['public/rock13*', sound('rock13'), 'functions/room-rock13.js', 'functions/rock13-rules.js'],
    cereal: ['public/cereal*', ':(exclude)public/cereal-admin.js', sound('cereal'), 'functions/cereal-*'],
    spot: ['public/spot*', sound('spot'), 'functions/room-spot.js', 'functions/spot-scene.js'],
    wolf: ['public/wolf*', sound('wolf'), 'functions/room-wolf.js', 'functions/wolf-*'],
    mm: ['public/midnight*', sound('midnight'), 'functions/room-midnight.js', 'functions/midnight-rules.js'],
    sb: ['public/sealed*', sound('sealed'), 'functions/room-sealed.js', 'functions/sealed-rules.js'],
    liar: ['public/liar*', sound('liar'), 'functions/room-liar.js', 'functions/liar-rules.js'],
    grid: ['public/grid*', sound('grid')],
    house: ['public/house*', sound('house')],
    esc: ['public/escape*', sound('escape'), 'functions/room-escape.js', 'functions/escape-gen.js'],
    party: ['public/party*', sound('party')],
    signal: ['public/signal*', sound('signal')],   // BGM signal-f 'Red Alert' — owner's pick 2026-12-05
    mosaic: ['public/mosaic*'],   // V101.477 ◈ (its BGM joins the list when the owner picks one)
    tide: ['public/tide*'],   // V101.478 ⛵ (its BGM joins the list when the owner picks one)
    fume: ['public/fume*'],
    karaoke: ['public/karaoke*'],   // V101.519 🎤 (the songs' backing tracks live in public/karaoke/)   // V101.496 🧪 (its BGM joins the list when the owner picks one)
    snap: ['public/snap*'],   // V101.534 💊 (no BGM yet)
    ich: ['public/code-ich*'],   // V101.572 🚨 (the game page + its sheet; no BGM)
    kidney: ['public/kidney-rescue*'],   // V101.574 🫘 (the game page + its sheet; no BGM)
    nsaid: ['public/nsaid-history*', 'public/assets/nsaid-history/*'],   // V101.591 🩺 NSAID Triage (the helper's practice cases + the step-1 icons; no BGM)
};

/** the only manual part: a new major for a game from a Bangkok day on (its patch counts again from 1), e.g.
 *  esc: [{ from: '2027-01-15', major: 2 }]. Keys are the tile keys above; majors only go up. Empty = every game is v1. */
const MAJOR = {};

function git(root, args) { return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim(); }

/** an ISO time → the Bangkok day (UTC+7, no DST) as YYYY-MM-DD */
function bangkokDay(iso) { return new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10); }

/** the major a game is on at a Bangkok day */
function majorAt(list, day) { let m = 1; for (const e of list || []) if (day >= e.from && e.major > m) m = e.major; return m; }

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** commit subject (+ body) → { title, pr } without the PR / version tags */
function clean(subject, body) {
    let s = String(subject || '').trim(), pr = null, m;
    if ((m = /^Merge pull request #(\d+) from \S+/.exec(s))) { pr = +m[1]; s = (String(body || '').split('\n').find((l) => l.trim()) || s).trim(); }
    if ((m = /\s*\(#(\d+)\)\s*$/.exec(s))) { pr = pr || +m[1]; s = s.slice(0, m.index); }
    s = s.replace(/\s*\((?:[^()]*\bV\d+\.\d+[^()]*)\)\s*$/, '').replace(EMAIL, '').trim();
    return { title: s, pr };
}
/** a "TH: …" line of the commit message (a squash merge keeps it; "* TH: …" in a multi-commit squash too) */
function thai(body) {
    const m = /^[ \t]*(?:\*[ \t]*)?TH:[ \t]*(.+)$/m.exec(String(body || ''));
    return m ? m[1].replace(EMAIL, '').trim() || null : null;
}
function readTh(root) { try { return JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'patch-notes-th.json'), 'utf8')); } catch (e) { return {}; } }

/** { patch: { key: { date, v } }, notes: { key: { v, notes: [...] } } } from the git history in root */
function build(root, opts) {
    root = root || ROOT; opts = opts || {};
    const games = opts.games || GAMES, major = opts.major || MAJOR, th = opts.th || readTh(root);
    const today = opts.today || bangkokDay(new Date().toISOString());
    if (git(root, ['rev-parse', '--is-shallow-repository']) === 'true') throw new Error('shallow clone: the dates would be wrong — check out with fetch-depth: 0');
    const patch = {}, notes = {};
    for (const [k, paths] of Object.entries(games)) {
        const raw = git(root, ['log', '--first-parent', '--reverse', '--format=%cI%x1f%s%x1f%b%x1e', '--', ...paths]);
        const commits = raw.split('\x1e').map((x) => x.replace(/^\s+/, '')).filter(Boolean).map((x) => { const [iso, subject, body] = x.split('\x1f'); return { iso, subject, body }; });
        if (!commits.length) throw new Error(k + ': no commit touches ' + paths.join(' '));
        let cur = 0, n = 0;
        const all = commits.map((c) => {
            const date = bangkokDay(c.iso), mj = majorAt(major[k], date);
            if (mj !== cur) { cur = mj; n = 0; }
            n++;
            const t = clean(c.subject, c.body), note = { date, v: 'v' + mj + '.' + n, title: t.title, pr: t.pr };
            const h = (t.pr && th[String(t.pr)]) || thai(c.body);
            if (h) note.th = String(h).replace(EMAIL, '').trim();
            return note;
        });
        const last = all[all.length - 1], now = majorAt(major[k], today);
        const v = now > cur ? 'v' + now + '.0' : last.v;   // a major that started after the last patch: v<major>.0
        patch[k] = { date: last.date, v };
        notes[k] = { v, notes: all.slice(-NOTES).reverse() };
    }
    return { patch, notes };
}

module.exports = { GAMES, MAJOR, NOTES, bangkokDay, majorAt, clean, thai, build };

if (require.main === module) {
    try {
        const { patch, notes } = build();
        const a = JSON.stringify(patch, null, 2) + '\n', b = JSON.stringify(notes, null, 1) + '\n';
        if (process.argv.includes('--print')) process.stdout.write(a + b);
        else {
            fs.writeFileSync(path.join(ROOT, 'public', 'game-patch.json'), a);
            fs.writeFileSync(path.join(ROOT, 'public', 'game-patch-notes.json'), b);
            process.stdout.write('wrote public/game-patch.json + public/game-patch-notes.json\n' + a);
        }
    } catch (e) { console.error('game-patch-gen: ' + e.message); process.exit(1); }
}
