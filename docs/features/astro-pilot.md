# 🧪 Astro pilot: intro page (experiment, not on the real site)

A trial of the Astro web framework next to the game. The game (`public/index.html`) is not moved or changed.
ทดลอง Astro เป็นหน้าแนะนำแยก ไม่แตะตัวเกม

## How to get to it (user POV)
1. Open the PR preview link that the PR bot posts (`https://pr-<n>.intern-port-preview.pages.dev`).
2. Add `/intro/` to the link: the Thai intro page opens.
3. Tap **English** to switch to `/intro/en/`; tap **ภาษาไทย** to go back.
4. Tap **เข้าแอป / Open the app**: it opens the real app at https://www.mlp-int.work/.

On the real site there is no `/intro/` page: `deploy.yml` uploads `public/` only and never builds `astro-pilot/`.

## Rules
- Source lives in `astro-pilot/` (its own `package.json` and lockfile). Nothing is added to `public/`.
- Static output only (`output: 'static'`), served under `/intro/` (`base: '/intro'`).
- Two languages: Thai is the default at `/intro/`, English at `/intro/en/` (Astro `i18n`, no prefix for Thai).
- The built pages ship no JavaScript (0 `<script>` tags) and carry `noindex, nofollow`.
- Only `preview.yml` builds it (Node 24, `npm ci && npm run build`), with `continue-on-error`, so a broken pilot can never break a PR preview or the real deploy.
- The page text is draft copy for the owner to rewrite; it states no facts beyond what the app already shows.
- No LIFF, Firebase, rules or functions are used by the pilot.

## Scripts that drive it
- `scripts/astro-pilot-check.cjs`: checks the rules above from the source (no install needed): config is static + `/intro` + th/en, both pages exist, nothing in `public/intro`, `deploy.yml` does not build the pilot, `preview.yml` builds it with `continue-on-error`.

## What usually lies
- **Version**: the pilot was asked for as Astro 6.3 (May 2026). It is pinned to 7.5.1, the current release (11 Dec 2026), which includes all of 6.3. Astro 7 needs Node ≥ 22.23.
- **"It is on the site"**: a green preview does not mean the real site has it. Only the preview has `/intro/`.
- **Advanced routing** (the 6.3 headline) needs a server (an adapter such as Cloudflare Workers). This site is static on GitHub Pages, so the pilot does not use it.
- **Install size**: `npm ci` pulls ~190 packages (~150 MB) on each preview run, about 1 min; the built output is ~4 KB.
