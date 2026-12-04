#!/usr/bin/env node
// V101.459 🕒 "Update 261203" on every 🎮 Games section tile (owner 2026-12-04: "อยากให้มี shadow เล็กๆ แจ้งวันที่อัพเดต patch ของแต่ละเกมด้วยครับ";
// format "Update" + YYMMDD, owner 2026-12-04). The date is the last commit (Bangkok day) that touched the game's OWN files — the
// lists below. Shared files (index.html, game-kit.js, game-lock.js, game-tablet.js/.css, christmas.js, firestore.rules, functions/room-act.js, …) are left
// out on purpose, so a version bump or a shared change does not redate every game. Tests (scripts/) and docs do not count either.
//
//   node scripts/game-patch-gen.cjs           write public/game-patch.json   (deploy.yml runs this; it needs full history: fetch-depth 0)
//   node scripts/game-patch-gen.cjs --print   print it, write nothing
//
// A new game = a new #section-games tile (gs-<key>) + its paths here; scripts/game-patch-check.cjs fails until both exist.
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'game-patch.json');
const sound = (n) => 'public/assets/sounds/' + n + '-bgm.mp3';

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
};

function git(args) { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim(); }

/** an ISO time → the Bangkok day (UTC+7, no DST) as YYYY-MM-DD */
function bangkokDay(iso) { return new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10); }

function build() {
    if (git(['rev-parse', '--is-shallow-repository']) === 'true') throw new Error('shallow clone: the dates would be wrong — check out with fetch-depth: 0');
    const out = {};
    for (const [k, paths] of Object.entries(GAMES)) {
        const iso = git(['log', '-1', '--format=%cI', '--', ...paths]);
        if (!iso) throw new Error(k + ': no commit touches ' + paths.join(' '));
        out[k] = bangkokDay(iso);
    }
    return out;
}

module.exports = { GAMES, bangkokDay };

if (require.main === module) {
    try {
        const json = JSON.stringify(build(), null, 2) + '\n';
        if (process.argv.includes('--print')) process.stdout.write(json);
        else { fs.writeFileSync(OUT, json); process.stdout.write('wrote ' + path.relative(ROOT, OUT) + '\n' + json); }
    } catch (e) { console.error('game-patch-gen: ' + e.message); process.exit(1); }
}
