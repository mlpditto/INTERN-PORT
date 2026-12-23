# Explore shops & reviews

Explore tiles, the Open tooltip, the review sheet, and the admin Explore Links cards with logo / category tools.

## How to get to it (user POV)

Intern: home ▸ Explore. Admin: Dashboard ▸ Review Links.

## Scripts that drive it

- `explore-tiles-qa` — one tinted tile, whole tile opens, two best unearned double-width
- `explore-open-tooltip-qa` — the cap note is the Open button tooltip (Thai in data-th-title)
- `review-stars-qa` — lean review sheet: ★ rating, quick tags, counter, ฿ + Send
- `review-links-lean-qa` — admin cards: 48 px logo, icon-only pause + delete
- `review-link-image-url-qa` — logo from a direct picture link (server + modal row)
- `shop-logo-search-check` — findShopLogo: one search call → guarded fetch → title compare (offline)
- `shop-logo-search-ui-qa` — 🔎 Search: found pictures arrive unticked, amber when the name differs
- `shop-category-check` — Jev suggests a category per shop, failures isolated
- `shop-category-ui-qa` — ⚡ Categories: ≥ 80 % ticked, doubtful amber
- `explore-youtube-qa` — 📺 YouTube channel tiles: 2 built-in + admin type youtube, new tab + noopener, no Beri / iframe / tools, 320 / 390

## What usually lies

- Jev / logo callables are stubbed; a stub that always succeeds hides the "failures isolated" paths — keep one shop failing.

## 📺 YouTube channels (V101.602, Draft)

Owner 2026-12-23 via PO: "แบบ ก: เพิ่มการ์ด "ช่อง YouTube" ใน Explore" with https://www.youtube.com/@9arm. and https://www.youtube.com/@SundayboyInvest.

### How to get to it (user POV)
1. Home ▸ Mission ▸ Explore. Above the shop tiles: a row **📺 YouTube channels**.
2. One tile per channel: a letter disc, the channel name, its @handle, and **▶ Open channel**.
3. Tap the tile → YouTube opens in a new tab. Nothing else happens in the app.

### Rules (each line checked by `explore-youtube-qa`)
- Y1. Two built-in channels, in this order: **9arm** `https://www.youtube.com/@9arm.` (the trailing dot is part of the real handle; `@9arm` without it is a different, small channel) and **SundayBoyInvest** `https://www.youtube.com/@SundayboyInvest`.
- Y2. A tile is a plain link: `target="_blank"`, `rel="noopener noreferrer"`, https `youtube.com/@…` only. No embedded player (no iframe), no YouTube logo, no channel pictures (letter disc only), no YouTube API.
- Y3. No Beri: no 🪙 coin, no review / copy / reviews buttons, no `explOpenLink` call, no Firestore write.
- Y4. Admin-only adding: the built-in list is code; a `review_links` doc the admin saves with type **▶️ YouTube** (the admin form already has it) also shows here as a channel tile (same rules, no Beri) and is left out of the shop grid. The same URL twice shows once.
- Y5. The channel row shows even when there are no shop links.
- Y6. Phone: no side scroll at 320 / 390 px; tiles ≥ 44 px tall.

### What usually lies
- `@9arm.` looks like a typo. It is not: the 1.6 M-subscriber channel is `@9arm.` (checked 2026-12-23).
- On 2026-12-23 no live `review_links` doc had type `youtube`, so Y4 changes nothing that is live; a YouTube link the admin adds later earns no Beri.
