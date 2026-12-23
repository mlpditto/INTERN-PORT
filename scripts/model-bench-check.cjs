// CI entry for scripts/model-bench.cjs: its offline self-test (no network, no keys).
require('node:child_process').execFileSync(process.execPath, [require('node:path').join(__dirname, 'model-bench.cjs'), '--self-test'], { stdio: 'inherit' });
