// 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — runs scripts/pii-mask-check.py with the functions-py venv.
// The Python check runs the real OpenThai 2.0 NLP Core Lite model, so it needs the venv (Python 3.14 + iapp-ai[nlp]).
// CI (qa.yml) has no Python venv: there it SKIPS and passes; the Node checks (pii-restore-check, ai-proxy-mask-check,
// pii-mask-ui-qa) use a fake piiMask and do run on CI. Set it up locally with:
//   py -3.14 -m venv functions-py/venv && functions-py/venv/Scripts/python -m pip install -r functions-py/requirements.txt
//   node scripts/pii-mask-check.cjs
const fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const py = [path.join(root, 'functions-py', 'venv', 'Scripts', 'python.exe'), path.join(root, 'functions-py', 'venv', 'bin', 'python')].find(p => fs.existsSync(p));
if (!py) {
    console.log('SKIP: pii-mask-check — no functions-py/venv here' + (process.env.CI ? ' (CI has no Python model; this check runs locally)' : '; set it up to run the model check (see the header of this file)'));
    process.exit(0);
}
const r = spawnSync(py, [path.join(__dirname, 'pii-mask-check.py')], { stdio: 'inherit', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
process.exit(r.status === null ? 1 : r.status);
