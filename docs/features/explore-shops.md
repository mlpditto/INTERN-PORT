# Explore shops & reviews

Explore tiles, the Open tooltip, the review sheet, and the admin Explore Links cards with logo / category tools.

## How to get to it (user POV)

Intern: home ▸ Mission ▸ Explore ▸ 🍜 Food or 📺 Watch. Admin: Dashboard ▸ Review Links.

## Scripts that drive it

- `explore-tiles-qa` — one tinted tile, whole tile opens, all the same size, best reward first, earned shops in a fold
- `explore-doors-qa` — the two doors, back + focus, the ✓ Earned fold, the ⋮ sheet, 320 / 390 / 1024
- `explore-open-tooltip-qa` — the cap note is the Open button tooltip (Thai in data-th-title)
- `review-stars-qa` — lean review sheet: ★ rating, quick tags, counter, ฿ + Send
- `review-links-lean-qa` — admin cards: 48 px logo, icon-only pause + delete
- `review-link-image-url-qa` — logo from a direct picture link (server + modal row)
- `shop-logo-search-check` — findShopLogo: one search call → guarded fetch → title compare (offline)
- `shop-logo-search-ui-qa` — 🔎 Search: found pictures arrive unticked, amber when the name differs
- `shop-category-check` — Jev suggests a category per shop, failures isolated
- `shop-category-ui-qa` — ⚡ Categories: ≥ 80 % ticked, doubtful amber
- `explore-youtube-qa` — 📺 YouTube channel tiles: 2 built-in with covers + admin type youtube with a letter cover, @handle only when it differs, new tab + noopener, no Beri / iframe / tools, 320 / 390

## What usually lies

- Jev / logo callables are stubbed; a stub that always succeeds hides the "failures isolated" paths — keep one shop failing.

## 🚪 Two doors (Draft)

Owner 2026-12-27: "ควรแยกการดู YouTube กับการสั่งอาหาร", then picked option 2 of the mockups.

### Rules (each line checked by `explore-doors-qa`)
- D1. Explore always opens on two big doors: 🍜 Food and 📺 Watch. Switching tabs and coming back starts there again.
- D2. The Food door says how many shops can still pay Beri ("5 to earn", "✓ All earned", "No links yet"). A shop opened over the daily cap still counts: it can pay another day; the Watch door says how many channels.
- D3. Each door opens its own view with a back button; shops and channels never share a view. Focus goes to back, and on return to the door it came from.
- D4. Shops: 2 cards a row on a phone, 4+ on a PC, all the same low size, 64 px (owner 2026-12-27: "Card ใน Food เล็กลง … line น้อยกว่านี้"): the logo with the 🪙 on it, the name (2 lines at most) and ⋮, nothing else. The colour is the category; the category word and the full name are in the ⋮ sheet, best reward first.
- D5. Shops that already paid sit in a fold "✓ Earned N", closed unless no shop is left. A live update keeps the fold and the keyboard focus as they were.
- D6. One tap on a card opens the shop (and earns Beri once, as before). ⋮ opens a sheet with review (or its state), copy link and other people's reviews. The open sheet follows live updates and closes when the shop is taken away; ×, Esc or a tap outside closes it and focus returns to ⋮.
- D7. No side scroll at 320 / 390 / 1024 px; every button is at least 44 px.

No change to data, database rules or how Beri is counted.

## 📺 YouTube channels (V101.602; cover tiles V101.605, Draft)

Owner 2026-12-23 via PO: "แบบ ก: เพิ่มการ์ด "ช่อง YouTube" ใน Explore" with https://www.youtube.com/@9arm. and https://www.youtube.com/@SundayboyInvest.
V101.605, owner via PO: "ทำปก ลด text ซ้ำ" (a cover per channel, less repeated text), then "ภาพจริงของช่องทำเป็นเล็กๆ มุมซ้ายล่าง ทับภาพที่เราวาด" (the channel's real picture, small, bottom-left, over our cover).

### How to get to it (user POV)
1. Home ▸ Mission ▸ Explore. Tap the door **📺 Watch**.
2. One tile per channel: a 16:9 cover with the channel's own picture in a small circle at the bottom-left and a small ▶ badge at the bottom-right, then the channel name on one line. The @handle shows under it only when it is not just the name again.
3. Tap the tile → YouTube opens in a new tab. Nothing else happens in the app.

### Rules (each line checked by `explore-youtube-qa`)
- Y1. Two built-in channels, in this order: **9arm** `https://www.youtube.com/@9arm.` (the trailing dot is part of the real handle; `@9arm` without it is a different, small channel) and **SundayBoyInvest** `https://www.youtube.com/@SundayboyInvest`.
- Y2. A tile is a plain link: `target="_blank"`, `rel="noopener noreferrer"`, https `youtube.com/@…` only. No embedded player (no iframe), no YouTube logo, no channel banner, no YouTube API. Pictures: our own cover (Y7) and, for built-in channels only, the channel's profile picture (Y8).
- Y3. No Beri: no 🪙 coin, no review / copy / reviews buttons, no `explOpenLink` call, no Firestore write.
- Y4. Admin-only adding: the built-in list is code; a `review_links` doc the admin saves with type **▶️ YouTube** (the admin form already has it) also shows here as a channel tile (same rules, no Beri) and is left out of the shop grid. The same URL twice shows once.
- Y5. The channels show even when there are no shop links.
- Y6. Phone: no side scroll at 320 / 390 px; tiles ≥ 44 px tall; no name or @handle cut off.
- Y7. Covers (V101.605): each built-in channel has its own cover file `public/explore-yt/<id>.webp` (320×180, under 30 KB, with alt text). The covers are AI drawings (Gemini web, Nano Banana) of the channel's topic: no logo, profile picture, banner, face or text from the channel. A channel the admin adds has no cover file, so it gets a gradient and its first letter, with a colour made from its name; a cover field in the link data is ignored. If a cover file fails to load, the same gradient + letter shows. No text is repeated on a tile: no "Open channel" words; the @handle only when it differs from the name (compared without case, dots or spaces). The whole tile is one link with the label "Open the YouTube channel <name> (new tab)"; the ▶ badge is hidden from screen readers.
- Y8. Channel picture (V101.605): the 2 built-in channels show their own profile picture, round, 40 px (36 px at ≤ 360 px), white edge, bottom-left of the cover, not over the ▶ badge. It is loaded when shown from the URL written in `EXPLORE_YT` (YouTube's image server `yt3.googleusercontent.com`, 88 px size), with no Referer, and is not changed. No copy is kept in this repo. If it does not load, the circle is removed and the cover stays. An admin-added channel gets no picture (an `avatar` field in link data is ignored).

### What usually lies
- `@9arm.` looks like a typo. It is not: the 1.6 M-subscriber channel is `@9arm.` (checked 2026-12-23).
- Why the channel picture is loaded from YouTube and not copied into the repo: the picture belongs to the channel owner and shows a face. Loading it from its own address keeps no copy in this public repo (or its history), and if the owner changes or removes it, the app follows. The cost: each visitor's browser asks Google's image server for 2 small pictures (no Referer sent), and if YouTube changes the address the circle just disappears until the URL in code is updated.
- Admin channels get no real picture because finding it automatically means reading the YouTube page or API from a server (a new function or key), which is not simple or small.
- Why admin channels get a letter cover and not an upload field: it needs no admin.html change, no storage and no picture taken from the channel. A real cover for a new channel is a code change (add the file + `cover` in `EXPLORE_YT`).
- `9arm` vs `@9arm.` and `SundayBoyInvest` vs `@SundayboyInvest` count as the same, so neither built-in tile shows its @handle.
- On 2026-12-23 no live `review_links` doc had type `youtube`, so Y4 changes nothing that is live; a YouTube link the admin adds later earns no Beri.
