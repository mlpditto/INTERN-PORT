# 🪂 Backup copy on Cloudflare Pages (V101.524)

A second copy of the real site at **https://intern-port.pages.dev**, built from the same `production` commit as GitHub
Pages and using the same Firebase (Firestore, Functions, Auth). Owner asked for it 2026-12-12 as a fallback.

## How to get to it (user POV)

1. Open https://intern-port.pages.dev/ : same page, same version number in the title as GitHub Pages.
2. Sign in with LINE / Google, play, see the 🏆 boards: the same data as the main site.

## Rules

- Every push to `production` deploys GitHub Pages first, then the same `public/` to Cloudflare Pages project `intern-port`
  (`deploy.yml`, step "Sync backup to Cloudflare Pages"). That step can never fail the GitHub Pages deploy.
- Same as the PR previews: files over 24 MB are left out (the on-device AI model), `X-Robots-Tag: noindex, nofollow`,
  `.nojekyll`.
- Firebase allows the host: `intern-port.pages.dev` is in Firebase Auth authorized domains and in the browser API key's
  allowed referrers (both done 2026-12-12).
- The domain `mlp-int.work` and its DNS are **not** touched. Moving it is the owner's call.
- LINE inside the LINE app (LIFF) still opens the LIFF endpoint (GitHub Pages); the backup is for a normal browser.

## Scripts that drive it

- `.github/workflows/deploy.yml` (the sync step).
- Check by hand after a deploy: `curl -s "https://intern-port.pages.dev/?t=$(date +%s)" | grep -o "<title>[^<]*"` shows
  the same version as GitHub Pages.

## What usually lies

- Files look different when compared byte by byte with GitHub Pages after a manual deploy from Windows: CRLF line endings
  from a Windows checkout. CI deploys (Linux) match exactly.
- An old version on the backup: the sync step was skipped (no `CLOUDFLARE_API_TOKEN`) or failed; look at the step log in
  the `deploy.yml` run, GitHub Pages is still fine.
