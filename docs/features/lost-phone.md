# Lost phone guide (📍 Settings sheet)

Owner ask 2026-12-19: the 📍 button beside 📌 in Settings opens a slide-up sheet that tells an intern how to find a lost iPhone or Android phone, ring it even when silent, and open the right finder page.

## How to get to it (user POV)

Intern: Settings ▸ **📍** (right after 📌 Add to Home Screen). The sheet opens on the device's own steps: iPhone / iPad shows 🍎 iPhone, Android shows 🤖 Android, a computer starts on 🍎 iPhone. The chips switch to the other system by hand.

## Rules

- Button: `#btn-lost-phone` in `.pi-settings-row`, right after `#btn-home-tip`; 44 × 44 px on a coarse pointer through the existing Settings-row rule. `title` and `aria-label` carry EN · TH · KO.
- Sheet (`public/lost-phone.js`): bottom slide-up overlay (`#lostPhoneOverlay`, z-index 150000), max width 520 px; centred at ≥ 768 px. Close: ✕, backdrop, Esc.
- Text comes only from the owner's `lost-phone-article-draft.md` (**v3**, approved 19 Dec 2026): heading `📍 Find a lost phone`, Thai title line underneath (`มือถือหาย? สั่งดังได้แม้ปิดเสียง`), 4 steps for iPhone (Find My) and 4 for Android (Find Hub), the `✅ Do it now, before you lose it` box (EN + Thai line), and 5 source links. English is bold on top, Thai grey below; Korean rides in `data-kr-*` / `data-kr-title` attributes (DESIGN.md §2.5). No game, admin, or other page text changes. The 4th source link reads **Find My (lost device)** and its `title` is `Apple — Use Find My to locate your lost Apple device or AirTag`.
- Draft v3 vs v1: EN 1 line (`Android: check that Find Hub is on.`), TH 10 lines, KO 6 lines, plus the 4th source title. `lost-phone-qa` checks the full EN / TH / KO text of every step, the Do it now box and the Sources line against v3, so old wording fails.
- Each step and the device-specific button uses the article's wording. iPhone opens `https://www.icloud.com/find`; Android opens `https://www.google.com/android/find`. In LINE the green button calls `liff.openWindow({ url, external: true })` (same as home-tip); elsewhere `window.open`. The 📋 button beside it copies that same finder URL.
- **Thai always shown** (V101.561, owner 2026-12-19 "ไทยขึ้นตลอด"): the overlay has `class="lang-no-toggle"`, so `lang-toggle.js` does not wrap its Thai into `.lang-th` spans. The app starts in EN mode and hides wrapped Thai; this sheet shows the Thai line under the English in both EN and TH mode. Korean stays in `data-kr-*` only. Screenshot: [EN mode 390](img/lost-phone-en-mode-390.png).
- No Firestore reads or writes, no network call of its own, no login. Only tapping the green button or a source link opens a browser page. Mock data only in QA and screenshots.

## Scripts that drive it

- `lost-phone-qa` — wiring and version in `public/index.html` (bracket after 📌, 44 px coarse rule, `lost-phone.js?v=V101.561`), iPhone / iPad (Macintosh + touch) / Android / PC opening device, chips switching, exact 4 + 4 steps and Do it now box matched line for line to draft v3 (EN / TH / KO), 5 source links (exact URLs, titles and labels, 4th = `Find My (lost device)`), copy URL, line open via `liff.openWindow` external, close paths, no console errors, fits at 320 / 390 / 768 px. `SHOTS=1` writes `shots/lost-phone-*.png`.
- `home-tip-qa`, `update-version-qa`, `inline-script-syntax-check` — neighbours and release title.

## What usually lies

- A harness that loads only `lost-phone.js` always shows the Thai; the hiding comes from `lang-toggle.js` + the `.lang-th { display:none }` rule in `index.html`. `lost-phone-qa` loads both for the EN-mode check.

- Playwright's `hasTouch` does not change `navigator.maxTouchPoints` on an iPad UA: set it in an init script like `home-tip-qa` does.
- The global intern `button { min-height:48px }` wins over small sheet controls: keep explicit `min-height` / flex sizing in the sheet CSS and measure at 320 px.
- Opening the overlay before `document.body` exists leaves it unparented; open it from the Settings button or after DOMContentLoaded only.
