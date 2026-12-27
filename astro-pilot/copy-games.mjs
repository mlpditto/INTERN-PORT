// Astro pilot: copy the REAL game files from ../public into public/games/<game>/ before the build (not a fork: the game
// code stays in one place). Each game gets its own folder so the games' relative paths (assets/sounds/…, <game>-voice/…)
// resolve under /intro/games/<game>/. The copies are git-ignored. docs/features/astro-pilot.md
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const games = {
  count: ['game-tutor.js', 'count-rules.js', 'count.js', 'count-anim.js', 'count-voice', 'assets/sounds/count-bgm.mp3'],
  secret: ['game-tutor.js', 'secret.js', 'secret-anim.js', 'secret-voice', 'assets/sounds/secret-bgm.mp3'],
  sealed: ['game-tutor.js', 'sealed-rules.js', 'sealed.js', 'sealed-anim.js', 'sealed-voice', 'assets/sounds/sealed-bgm.mp3'],
  rock13: ['game-tutor.js', 'rock13-rules.js', 'rock13-sound.js', 'rock13.js', 'rock13-anim.js', 'rock13-voice', 'assets/sounds/rock13-bgm.mp3'],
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
