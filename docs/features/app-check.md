# 🛡️ Bot check: Cloudflare Turnstile → Firebase App Check (V101.524, monitor mode)

The real site proves to Firebase that a request comes from our page in a real browser, not from a script that copied the
public API key. Owner asked for it 2026-12-12, **monitor mode first**: Firebase only counts, nothing is blocked.

## How to get to it (user POV)

Nothing to see and nothing to press.

1. Open the site (GitHub Pages, the backup `intern-port.pages.dev`, or later `mlp-int.work`).
2. In the background the page gets an invisible Cloudflare Turnstile check (no puzzle, no box on screen).
3. The page swaps it for a Firebase App Check token; every Firestore / Functions request after that carries the token.
4. If any of this fails (slow network, old phone, Cloudflare down), the page works exactly as before, only without a token.

## Rules

- **Monitor only.** App Check enforcement stays OFF for Firestore, Functions and Storage. It is turned on only after the owner
  has seen the verified / unverified numbers and said yes (owner rule 2026-12-12).
- **Fail-open.** The page never waits on Turnstile to boot; a failed check means "send without a token", never "block".
- Runs only on `mlpditto.github.io`, `intern-port.pages.dev`, `mlp-int.work` (and `www.`). Off on `localhost`, `file://` (QA)
  and PR previews (`*.intern-port-preview.pages.dev`), so tests and previews never call Cloudflare.
- Turnstile widget `intern-port-appcheck`, mode **invisible**, domains as above. Site key `0x4AAAAAAGrKbkBR9Wx5dThI` is
  public and sits in `public/app-check.js`.
- The Turnstile **secret** is only in Firebase Secret Manager as `TURNSTILE_SECRET`. Never in a file, a commit or a chat.
- `appCheckTurnstile` (plain HTTPS, POST `{ token }`) checks the token with Cloudflare `siteverify`; only a good token whose
  hostname is one of the hosts above gets an App Check token for web app `1:367076866368:web:9c6559652cb0a78ddce2a5`.
  Anything else: 400 (no token), 403 (Cloudflare said no / wrong host), 502 (Cloudflare unreachable). No sign-in needed:
  it runs before sign-in.
- App Check token life: 1 hour; the SDK renews it by itself before it runs out.
- CORS: only the hosts above may call `appCheckTurnstile` from a browser.

## Reading the numbers (the monitor report)

- Firebase console → App Check → APIs → Cloud Firestore / Cloud Functions: verified vs unverified requests, last 7 days.
- Expect some unverified requests for good reasons: the admin page (`admin.html` sends no token yet), old cached pages,
  LINE in-app browsers that block Turnstile, Cloud Functions called by schedulers. Enforcing before those are understood
  would lock real users out, which is why the owner approves the switch.

## Scripts that drive it

- `scripts/app-check-qa.cjs`: the `appCheckTurnstile` logic offline (good token, Cloudflare no, wrong host, no token,
  Cloudflare down, mint fails, secret missing); the page: script order, `start()` right after `initializeApp`, off on file://,
  a stubbed Turnstile + exchange gives a token, a failing Turnstile rejects without blocking, version banner.

## What usually lies

- "App Check is on" in the console only means tokens are being sent. Enforcement is a separate switch per product, and must
  stay off until the owner approves.
- A 403 from `appCheckTurnstile` in the function log during monitor mode is not a user-visible error.
- Turnstile tokens are single use and live 300 s; every App Check renewal makes a fresh one.
- The Functions SDK fetches an App Check token before each callable, which is why the exchange is a plain HTTPS endpoint
  and not a callable (a callable would wait on itself).
