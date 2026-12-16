# Guides (intern, admin, deck)

Markdown guides served through guide.js with chip rails, feedback boxes and built PDFs.

## How to get to it (user POV)

Intern: Settings ▸ 📖 Guide. Admin: 📖 header button; 🏴‍☠️ deck badge (deck guide lives in grand-line-deck.md).

## Scripts that drive it

- `intern-guide-qa` — intern guide with a feedback box per section → admin_notifications. Refreshed for the V101.533 screen (owner "Update ส่วน Guide ให้เป็นปัจจุบัน"): 9 sections (new 🎮 Games), the rail order, the server award numbers (functions/award-act.js), the shop at ≥ 500 Beri, and the Games LV table checked game by game against public/game-lock.js NEED
- `admin-guide-qa` — admin guide opens once after first login; chip rail. V102.529 (owner: no scrolling): every `###` block of a section folds under its heading (`<details class="ag-fold">`, closed, one open at a time), consecutive folds sit in a two-column grid (one column ≤ 600 px) and table rows are 4 px — the tab map and the Jev section fit 1366×768 / 1100×700 without a scrollbar (measured with real marked); the deck guide shares the renderer
- `guide-feedback-admin-qa` — admin ▸ 📖 Guide feedback list, newest first
- `guide-pdf-qa` — built PDFs match the markdown sha256 in intern-guide.pdf.json
- `admin-guide-icons-qa` — Admin guide 🔣 Icons: EN / TH / KO list the same icons in the same order

## What usually lies

- Guide pages pull `marked` / `purify` from a CDN; a harness that blocks all network must let those two through (or stub them) or every section is empty.
- Editing a guide .md without rebuilding the PDF fails `guide-pdf-qa` on CI by design.
