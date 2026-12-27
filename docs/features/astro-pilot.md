# 🧪 Astro pilot: intro page (experiment, not on the real site)

A trial of the Astro web framework next to the game. The game (`public/index.html`) is not moved or changed.
ทดลอง Astro เป็นหน้าแนะนำแยก ไม่แตะตัวเกม

## How to get to it (user POV)
1. Open the PR preview link that the PR bot posts (`https://pr-<n>.intern-port-preview.pages.dev`).
2. Add `/intro/` to the link: the Thai intro page opens.
3. Tap **English** to switch to `/intro/en/`; tap **ภาษาไทย** to go back.
4. Tap **เข้าแอป / Open the app**: it opens the real app at https://www.mlp-int.work/.
5. Scroll to **กติกาแต่ละเกม / Rules of each game**: one card per game (all 20). Tap a card to open how to play, the win condition, the score, and whether it is solo and/or with friends.
6. Four games have **▶ ลองเล่นบนหน้านี้ (คนเดียว) / Try it on this page (solo)**: 🧊 Count Fast (`/intro/games/count/`), 🔢 Secret number (`/intro/games/secret/`), 💰 Sealed Bid (`/intro/games/sealed/`) and 🪨 Carry 13 (`/intro/games/rock13/`). Each opens the real game in solo mode against bots on this device; **← Guide** goes back. The other 16 games have no solo page.

On the real site there is no `/intro/` page: `deploy.yml` uploads `public/` only and never builds `astro-pilot/`.

## Rules
- Source lives in `astro-pilot/` (its own `package.json` and lockfile). Nothing is added to `public/`.
- Static output only (`output: 'static'`), served under `/intro/` (`base: '/intro'`).
- Two languages: Thai is the default at `/intro/`, English at `/intro/en/` (Astro `i18n`, no prefix for Thai).
- The guide pages ship no JavaScript (0 `<script>` tags); the 4 game pages load only their own game files. All carry `noindex, nofollow`.
- Only `preview.yml` builds it (Node 24, `npm ci && npm run build`), with `continue-on-error`, so a broken pilot can never break a PR preview or the real deploy.
- The page text is draft copy for the owner to rewrite; it states no facts beyond what the app already shows.
- No LIFF, Firebase, rules or functions are used by the pilot.
- Game rules come from `astro-pilot/src/rules.js`, written from the game code (numbers checked against the JS; where a doc disagreed, the code won). Each game: name th/en, solo/online, 2–3 how-to bullets, win, score. No AI, model or company names.
- Game pages load the REAL game files: `copy-games.mjs` copies them from `public/` into `astro-pilot/public/games/<game>/` at build time (git-ignored), so the game code is never forked. Solo only: no room, no Top 3 board, no play log, no LINE share; best scores stay in this device's localStorage (as in the app).

## Scripts that drive it
- `scripts/astro-pilot-check.cjs`: checks the rules above from the source (no install needed): config is static + `/intro` + th/en, both guide pages exist, nothing in `public/intro`, `deploy.yml` does not build the pilot, `preview.yml` builds it with `continue-on-error`. For each solo page (count, secret, sealed, rock13) it checks the page exists, `game-tutor.js` loads first, `-anim.js` loads after it, every listed file is real in `public/`, there is no online file, and `copy-games.mjs` copies the same list.

## What usually lies
- **Game files list**: each game page needs `game-tutor.js` before its `-anim.js` (else "GameTutor is not defined" and no tutorial). A game that gains a new file in `public/` must be added to `copy-games.mjs` and its page.
- **Version**: the pilot was asked for as Astro 6.3 (May 2026). It is pinned to 7.5.1, the current release (11 Dec 2026), which includes all of 6.3. Astro 7 needs Node ≥ 22.23.
- **"It is on the site"**: a green preview does not mean the real site has it. Only the preview has `/intro/`.
- **Advanced routing** (the 6.3 headline) needs a server (an adapter such as Cloudflare Workers). This site is static on GitHub Pages, so the pilot does not use it.
- **Install size**: `npm ci` pulls ~190 packages (~150 MB) on each preview run, about 1 min; the guide pages are ~40 KB (TH) and ~24 KB (EN) with the 20 rules cards, and each game page folder is 1–3 MB, mostly voice and music that load only when played.
- **Which games can get a solo page**: only games that already work against bots without Firebase or a room. Sealed Bid and Carry 13 fit: their scripts are `game-tutor.js` first, then `<game>-rules.js`, `<game>-sound.js` (Carry 13 only), `<game>.js`, `<game>-anim.js`. A page must pass the game's own `open` function name (`sealedOpen`, `rock13Open`). Sealed Bid and Carry 13 still show their normal lobby and online buttons, but the pilot loads no online file, so only the solo/bot path works here. Adding another game means: a page under `astro-pilot/src/pages/games/<game>/index.astro`, its files in `copy-games.mjs`, its key in `played` in `Intro.astro`, and adding the game name to the `solo` list in `scripts/astro-pilot-check.cjs`.
