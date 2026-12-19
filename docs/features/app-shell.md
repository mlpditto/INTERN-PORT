# App shell & modals

What both pages do before any feature: script syntax, version banner, toasts, modal stacking.

## How to get to it (user POV)

Intern: open the LIFF app (new-version banner, toasts). Admin: any modal that opens over the User Hub.

## Scripts that drive it

- `inline-script-syntax-check` — every inline <script> in both pages parses, module scripts included
- `update-version-qa` — the version title stays inside the byte range old tabs poll
- `update-banner-lean-qa` — intern "new version" banner is one ~32 px row
- `index-toast-fit-qa` — intern toast fits its message (no 250 px floor)
- `mobile-native-touch-qa` — intern on a touch phone (V101.336, mockup-mobile-native): every text field ≥ 16 px so iOS does not zoom in (fin amount and enroll code keep their bigger size), and the 12 hover rules that lift, scale or look "selected" sit under `(hover: hover) and (pointer: fine)` so a tap leaves nothing stuck; desktop unchanged. V101.337: buttons / links no tap flash + dim while pressed (onclick cards keep the flash), scroll boxes `overscroll-behavior: contain` (not body), every Nvh height has an Ndvh line. Emulation cannot show the real iOS zoom — try it in LINE
- `toast-checkin-countdown-qa` — the 🔥 check-in toast drains and closes itself after 10 s; hover / touch pauses, ✕ closes, other toasts stay
- `admin-toast-fit-qa` — admin toast fits its message, wraps at the 560 px cap
- `divisions-modal-over-userhub-qa` — Divisions & Groups paints above the User Hub, Visibility above that
- `liff-preview-over-userhub-qa` — the LIFF Preview phone frame paints above the User Hub
- `home-tip-qa` — 📌 Add to Home Screen guide (public/home-tip.js)
- `lost-phone-qa` — 📍 Find a lost phone sheet (public/lost-phone.js): iPhone / Android steps, Do it now box, 5 sources, LINE open, copy link
- `halloween-header-qa` — admin header wears the season 20 Oct – 2 Nov (Bangkok), then goes back on its own
- `halloween-create-menu-qa` — admin Create menu in the Halloween look, same dates

## What usually lies

- A modal that is still `display:none` measures 0 px high and 0 px wide — a size assertion then passes for nothing. Assert `display:flex` (or wait a rAF after opening) before measuring.
- The intern page's global `button { min-height:48px }` and admin's `.gs-profile-card button { min-height:44px }` silently win over component CSS; check computed heights, not the stylesheet.
