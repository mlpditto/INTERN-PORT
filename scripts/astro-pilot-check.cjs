// Astro pilot check (docs/features/astro-pilot.md). Reads source only; no npm install needed.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(root, p));

const cfg = read('astro-pilot/astro.config.mjs');
assert.match(cfg, /output:\s*'static'/, 'Static output only (output: static)');
assert.match(cfg, /base:\s*'\/intro'/, 'Served under /intro/ (base: /intro)');
assert.match(cfg, /locales:\s*\['th',\s*'en'\]/, 'Two languages: th and en');
assert.match(cfg, /defaultLocale:\s*'th'/, 'Thai is the default language');

assert.ok(exists('astro-pilot/src/pages/index.astro'), 'Thai page exists at /intro/');
assert.ok(exists('astro-pilot/src/pages/en/index.astro'), 'English page exists at /intro/en/');
assert.ok(exists('astro-pilot/package-lock.json'), 'Pilot has its own lockfile (npm ci)');

const layout = read('astro-pilot/src/layouts/Intro.astro');
assert.match(layout, /noindex, nofollow/, 'Pages carry noindex, nofollow');
assert.ok(!/<script/i.test(layout), 'Pages ship no JavaScript');
assert.ok(!/liff|firebase/i.test(layout + read('astro-pilot/src/i18n.js')), 'Pilot uses no LIFF or Firebase');

const copy = read('astro-pilot/copy-games.mjs');
assert.match(copy, /\.\.\/public\//, 'Game files are copied from public/ (not forked)');
assert.match(read('astro-pilot/.gitignore'), /public\/games\//, 'Copied game files are git-ignored');

// Every solo page: its real files exist in public/, game-tutor.js loads first, -anim.js after it, nothing online, and
// copy-games.mjs copies the same list into the build.
const solo = ['count', 'secret', 'sealed', 'rock13'];
for (const g of solo) {
  assert.ok(exists('astro-pilot/src/pages/games/' + g + '/index.astro'), 'Game page exists: /intro/games/' + g + '/');
  const pg = read('astro-pilot/src/pages/games/' + g + '/index.astro');
  const files = (pg.match(/files=\{\[([^\]]*)\]/) || [])[1].split(',').map((x) => x.trim().replace(/'/g, ''));
  assert.strictEqual(files[0], 'game-tutor.js', g + ': game-tutor.js loads first');
  const anim = files.findIndex((f) => /-anim\.js$/.test(f));
  assert.ok(anim === -1 || anim > 0, g + ': -anim.js loads after game-tutor.js');
  for (const f of files) assert.ok(exists('public/' + f), g + ': real game file exists in public/: ' + f);
  assert.ok(!/online/.test(pg), g + ': solo only (no -online.js)');
  const row = (copy.match(new RegExp('^\\s*' + g + ':\\s*\\[([^\\]]*)\\]', 'm')) || [])[1] || '';
  for (const f of files) assert.ok(row.includes("'" + f + "'"), 'copy-games.mjs copies ' + g + '/' + f);
  assert.ok(layout.includes("'games/" + g + "/'"), 'Intro page links to the solo page: ' + g);
}

const rules = read('astro-pilot/src/rules.js');
const keys = Object.keys(require(path.join(root, 'public/game-patch.json')));
for (const k of keys) assert.ok(rules.includes("key: '" + k + "'"), 'Guide has rules for game: ' + k);
assert.ok(!/\b(AI|GPT|Gemini|Claude|Grok|OpenAI|Google|Anthropic|Paxa|Botnoi)\b/.test(rules), 'No AI, model or company names in the rules');

assert.ok(!exists('public/intro'), 'Nothing is added to public/ (no public/intro)');

const deploy = read('.github/workflows/deploy.yml');
assert.ok(!/astro/i.test(deploy), 'deploy.yml does not build the pilot (real site never gets /intro/)');

const preview = read('.github/workflows/preview.yml');
const step = preview.slice(preview.indexOf('Build the Astro pilot'));
assert.ok(preview.includes('Build the Astro pilot'), 'preview.yml builds the pilot');
assert.match(step, /continue-on-error:\s*true/, 'Pilot build can never fail the preview (continue-on-error)');
assert.ok(preview.indexOf('Build the Astro pilot') < preview.indexOf('Deploy to Cloudflare Pages'), 'Pilot is built before the preview upload');

console.log('astro-pilot-check: all passed');
