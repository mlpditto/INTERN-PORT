# 🔗 PR preview links (Cloudflare Pages)

Every pull request to `production` gets its own copy of the site, so a change can be tried on a phone before it is merged.
Owner asked for it 2026-12-08.

## How to get to it (user POV)

1. Open a PR to `production` (from a branch of this repo).
2. About 2 minutes later the PR gets one comment: `🔗 Preview: https://pr-<number>.intern-port-preview.pages.dev`.
3. Each new push to the PR updates the same link and the same comment (the commit it shows changes).

## Rules

- One link per PR: `pr-<PR number>.intern-port-preview.pages.dev`; the comment is edited, never repeated.
- The preview is `public/` exactly as it is in the PR, with three changes:
  - files over 24 MB are left out (Cloudflare Pages takes up to 25 MiB a file), today only the on-device AI model;
  - every page answers `X-Robots-Tag: noindex, nofollow`, so search engines do not list it;
  - `.nojekyll`, as on GitHub Pages.
- Not the real site: LINE and Google sign-in only accept the real domains, so they fail on a preview. Firebase data is the real
  data, so anything saved there while signed in is real (today nothing can be, without sign-in).
- PRs from forks and from Dependabot get no secrets, so they get no preview (the job is skipped, not failed).
- The real site still deploys only from `production` through `deploy.yml`, unchanged.

## Setup (done 2026-12-08)

- Cloudflare Pages project `intern-port-preview` (direct upload, production branch `production`).
- Repo secret `CLOUDFLARE_API_TOKEN`: an API token with only *Cloudflare Pages: Edit*. Repo variable `CLOUDFLARE_ACCOUNT_ID`.

## Scripts that drive it

- `.github/workflows/preview.yml`

## What usually lies

- A green check with no comment: the PR came from a fork or Dependabot (skipped on purpose).
- "Sign-in does not work on the preview": expected, see the rules.
- An old preview after the PR closes: Cloudflare keeps it; it is unlisted and noindex.
