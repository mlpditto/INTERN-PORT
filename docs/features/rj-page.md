# 🖼 RJ Gallery page · หน้ารวมงาน infographic RJ (V101.625)

Owner 2026-12-25 (via RJ-Infographic): pick **B**, a separate page `public/rj.html` that lists every RJ / N-RJ / quiz artwork, posted or not, with one link button in admin. Drafts may be public. The admin tabs are not changed (one link only). This is separate from the 📰 Ranya Journal upload in the Poneglyph Gallery (`rj-gallery.js`, V102.779), which stores uploads in Firebase; this page uses no Firebase.

## How to get to it (user POV)

1. Admin page → the tab bar → **🖼 RJ Gallery ↗** (last item, opens a new tab). Or open `rj.html` directly: no login, anyone with the link can see it.
2. Two lanes: **✅ ลงเพจแล้ว** (posted) and **📝 ยังไม่ลง** (everything else that is current). One column on phones.
3. Chips **ทั้งหมด / RJ / N-RJ / ควิซ** and a search box (title or code) filter both lanes; the lane counts follow the filter.
4. **ดูฉบับเก่า** shows a third lane with the replaced or deleted versions; press again (**ซ่อนฉบับเก่า**) to hide it.
5. Each card: thumbnail, title, status badge, category, code and date, **ดูภาพ** (viewer), **เปิดภาพ** (the image in a new tab), **โพสต์ ↗** when the register has a post URL.
6. Multi-sheet sets (9arm clip 7 sheets, K79 v1–v4 4 parts each) are one card; the viewer steps through every sheet (‹ › or arrow keys, Esc closes).

## Rules

- Source: the shared table `rj_artwork_register` (code, made_on, topic, output_file, post_url, status), read-only snapshot in `public/rj/rj-data.js`. Every row appears exactly once (grouped sets count each row), except rows the owner hid.
- **Hidden: N-RJ Drink SOP (RJ-261223-23…34, 12 sheets with the shop's cost tables)**, owner 2026-12-25 "ซ่อน Drink SOP ก่อน". `HIDE` in the build tool; the data keeps only the count (`hidden_rows`).
- Lane: status starting `posted` / `โพสต์แล้ว` → ลงเพจแล้ว; starting `ฉบับเก่า` / `ลบแล้ว` → old (hidden by default, codes kept); everything else → ยังไม่ลง. Snapshot 2026-12-25: 13 / 66 / 15 of 106 rows (+ 12 hidden).
- Category: code `QZ-` → ควิซ; `N-RJ` in status or topic → N-RJ; else RJ.
- Thumbnail: the first PNG of `output_file` (all PNGs when a row has several pages, e.g. Azoles p1/p2; review copies named `*-checked*` skipped); when there is no PNG, page 1 of the PDF (up to 4 pages) is rendered. 600 px wide WebP in `public/rj/t/`. PDFs and full-size files are not uploaded.
- View only: no post, send, delete or upload button; no network call, no Firebase, no login.
- Not shown: `image_model`, `checked_by`, the long internal status notes (only a short badge), and title notes in brackets that name an AI tool or the review machine.
- `post_url` is shown only when it is an https link and the item is not old.

## Refreshing the data

The page does not read the database live. To refresh, rebuild `public/rj/` with the build tool kept outside the repo (`C:\Users\HP\OpenBot\Shared\ranya-journey\rj-page-build\`, it reads the register read-only and the files under `Shared\`) and open a PR with a new V101 number.

## Scripts that drive it

- `scripts/rj-page-qa.cjs`: at 1280 / 390 / 320 px: lane counts equal the data, every register row once except the hidden ones, Drink SOP not on the page, old lane hidden until ดูฉบับเก่า, every thumbnail loads, chip filters and search, a grouped set opens all its sheets, Esc closes, post links https only, no post/send/delete buttons, no AI vendor names in the text, no network call, no page error, no sideways scroll.
- `scripts/nika-dashboard-v2-qa.cjs` / `scripts/deck-modes-qa.cjs`: the admin tab bar still has 9 `.tab-btn` (the new link is an `<a>` without that class).

## What usually lies

- A refreshed snapshot changes the counts; the script reads the expected numbers from `rj-data.js`, so check the page by eye too.
- `output_file` paths are mixed (relative to `Shared\ranya-journey\`, `Shared\`, an agent folder, or absolute, with `.pdf` / `-v2.pdf` shorthands); a file the build cannot find is skipped and listed by the build.
- The page is public (GitHub Pages): anything put in the snapshot is visible to anyone with the link.
