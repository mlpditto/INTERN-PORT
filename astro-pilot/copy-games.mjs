// Astro pilot: copy the REAL game files from ../public into public/games/<game>/ before the build (not a fork: the game
// code stays in one place). Each game gets its own folder so the games' relative paths (assets/sounds/…, <game>-voice/…)
// resolve under /intro/games/<game>/. The copies are git-ignored. docs/features/astro-pilot.md
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const games = {
  count: ['game-tutor.js', 'count-rules.js', 'count.js', 'count-anim.js', 'count-voice', 'assets/sounds/count-bgm.mp3'],
  secret: ['game-tutor.js', 'secret.js', 'secret-anim.js', 'secret-voice', 'assets/sounds/secret-bgm.mp3'],
};
rmSync('public/games', { recursive: true, force: true });
for (const [g, files] of Object.entries(games)) {
  for (const f of files) {
    const to = `public/games/${g}/${f}`;
    mkdirSync(to.replace(/\/[^/]+$/, ''), { recursive: true });
    cpSync(`../public/${f}`, to, { recursive: true });
  }
}
console.log('copied', Object.keys(games).join(', '));
