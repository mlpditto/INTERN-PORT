// Runs every scripts/rules-*.emu.cjs one after another against the emulators that are already up:
//   firebase emulators:exec --only firestore,auth --project intern-port-edfa7 "node scripts/rules-emu-all.cjs"
// CI runs this in qa.yml (job `rules`). Exit 1 when any file fails.
// Not run here: rules-profile-log (needs the functions emulator and PROFILE_LOG_RUN=1) and
// rules-event-stamp-join (needs a scratch copy of the rules with one clause swapped, see its header).
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const SKIP = ['rules-profile-log.emu.cjs', 'rules-event-stamp-join.emu.cjs'];
const files = fs.readdirSync(__dirname).filter(f => /^rules-.*\.emu\.cjs$/.test(f) && !SKIP.includes(f)).sort();
const failed = files.filter(f => {
    console.log('\n=== ' + f);
    return spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit', timeout: 180000 }).status !== 0;
});
console.log(`\n${files.length - failed.length}/${files.length} rules files passed` + (failed.length ? ' · FAILED: ' + failed.join(', ') : ''));
process.exit(failed.length ? 1 : 0);
