# 📰 Intern Zine · นิตยสารรุ่นฝึกงาน (admin side live; intern side built V101.615, switched off V101.624)

> **V101.624 — admin only for now** (owner 2026-12-25: "Zine ให้เฉพาะ ADMIN ใช้ ยังไม่ต้องมี UI ให้ user"). The intern Home shows no 📰 Intern Zine card and the intern page reads nothing from `zine_issues` / `zine_stories`. Admins keep using Admin ▸ 📰 Zine as before. The intern code below stays in `intern-zine.js` behind `ON = false`; turning it back on is a one-line change plus an owner OK. `firestore.rules` is unchanged.

A monthly flip-page magazine for one intern group (รุ่น): a cover, the group's game numbers, short stories the interns write themselves, one thing the group decided, and a call for the next issue.
Mockup: `docs/features/img/intern-zine-mockup.png` (8 phone screens, made-up names and numbers).

## How to get to it (user POV)

Intern (off since V101.624, see the note at the top):
1. Home ▸ the 📰 **Intern Zine** card. It sits at the top with a red `ฉบับใหม่` badge while an unread issue exists; the badge goes after the issue is opened.
2. The reader opens full screen: ✕ top left, `หน้า n / N` in the middle, ☰ older issues top right (V101.615: no share-as-image, see below).
3. Flip with a swipe or the ‹ › buttons; the dots at the bottom show the page. ‹ is faded on the cover, › on the back cover.
4. Contents page: tap a line to jump to that page.
5. Back cover: ✍ **เขียนหน้าของฉัน** opens the write form for the next issue.
6. (V101.615) The Home card also has 📖 **อ่าน** and ✍ **เขียนหน้าของฉัน**, and lists "เรื่องของฉันเดือนนี้" with a status chip (รอแอดมินตรวจ / ส่งกลับมาแก้ / ผ่านแล้ว). A sent-back story shows the admin's note and ✏️ **แก้แล้วส่งใหม่**, which opens the form with the old text; Send puts it back to `pending`.
7. (V101.615) The write form says which issue and group the story is for, fills the training site from the profile, shows the counters, and keeps Send off until the title, the story and the no-patient-data box are filled. A member with no group, or one who already sent 2 this month, sees why the form is locked.

Admin: Admin ▸ 📰 Zine (place agreed with the admin side, V102.x): the queue of stories to check, the issue builder, ▶ Publish.

## Pages of an issue

1. **Cover** — `INTERN ZINE`, issue number (00, 01 …), month, group name; one headline the admin types; chips for what is inside.
2. **Contents** — one line per page, page number + title + one short line.
3. **📊 By the numbers** — computed, not typed:
   - games played by the group this month, with ▲/▼ % against last month
   - members who played at least one game, `n / total`
   - wins against 🧠 Hard bots, ▲/▼ against last month
   - top 4 games of the group by plays, as bars
   - one "why it changed" line the admin types (optional)
   - No per-person score on this page. A person's name shows only if that person wrote a story.
4. **📖 Stories** — one page per approved story (0 – 8 an issue): face, first name, training site, week; title; body; optional pull quote; up to 3 "what I learned" lines; the line `✓ ตรวจแล้ว: ไม่มีชื่อ/HN ผู้ป่วย`.
5. **✅ We decided** (optional) — one change the group tried, with up to 2 before → after numbers the admin types. Left out of the issue when empty.
6. **Back cover** — call for the next issue, the closing date, `ส่งแล้ว n จาก N คน`.

## Rules

- One issue belongs to one group (the existing groups in Groups & Divisions). Only members of that group and admins can open it.
- Interns see only published issues. Older issues of their own group stay readable from the reader's ☰ list.
- A story is at most 600 characters, title at most 60, pull quote at most 120, 3 learned lines of at most 80 each.
- The write form cannot be sent until the box "ฉันยืนยันว่าไม่มีชื่อ, HN, เบอร์โทร หรือข้อมูลที่ระบุตัวผู้ป่วยได้" is ticked.
- A sent story goes to the admin queue as `pending`. The admin can approve, edit, or send it back with a note. Only `approved` stories can go into an issue.
- Sent-back stories show the note to the writer, who can edit and send again.
- One intern can send at most 2 stories per issue.
- The numbers page counts `game_plays` of the group's members between the 1st and the last day of the issue month (Bangkok time); last month is the month before.
- A published issue is frozen: later plays or edits do not change it. The admin can unpublish it.
- The zine sends no LINE message, mail or push. The only signal is the badge on the Home card.

## Scripts that drive it

- `zine-admin-qa` — admin side: wide PC layout, EN-only (no language toggle).
- `zine-yearbook-qa` — 🎓 Yearbook: admin builder, reader preview, A4 PDF. Order inside a chapter = training start month, then name; no start month goes last (V102.769, was Active first then name). V102.803 defaults for a new book only. INTERN, EXTERN and JUNIOR start checked. PHARMACISTS, PUBLIC and other roles start unchecked. Review consent before exporting or publishing. ใส่ทุกคน selects the entire roster, even under a filter. Saved choices stay intact and readers still default to in-book only. The contents, statistics and PDFs count checked members. Book layout (V102.772, owner pick H2): cover = the year + a collage of up to 40 photos; a member is a portrait tile (photo, name, nickname, institute · period, quote, badges — no group pill, no "จบผลัด" pill); a chapter with more than one start month marks the first tile of each month (read from `periodLabel`, so a saved book gets them too); the statistics and a start-month bar chart sit on a closing section; print = 5 tiles per row with page numbers (`@page` margin boxes — browsers without them just print no number). **V102.773 the builder is the book (owner pick H1):** the admin page shows the real document in a frame (`#zyb-book-frame`, `buildYearbookDocumentHtml(model, { embed: true, edit: true })`) with every member of the year as a tile — tap a photo = in / out (✓ / ＋, faded when out), ✏️ = card editor (name, badges, quote), headline and lead typed on the cover, ☑ on each closing number; one sticky bar (`#zyb-bar`) holds the count, the page estimate and PDF / save / Publish. No member list, no Preview button. The reader document never carries the edit controls or user ids (tested). **V102.780** `#zyb-clear-nophoto` (🖼️ ไม่มีรูปออก): one tap takes out every member the page shows without a photo (no picture, or one that failed to load). **V102.780 ONE PAGE** (owner pick A + C): side panel `📄 PDF` = `[data-zyb-pdf]` book / wall / timeline (not saved with the yearbook); `buildOnePageHtml(model, layout)` puts the members who are in on one A4 sheet — wall = photo grid (nickname + institute), timeline = one column per start month of the year plus "อื่น ๆ" for the rest; no quotes, badges or user ids; the test prints both at 12 and 60 members and counts one page. **V102.786** (owner picks C + D) two more one-page layouts: month = one strip per start month (only months that have members, then "อื่น ๆ"), inst = one box per institute in two columns, biggest first, "ไม่ระบุ" last; both use a short header and pick the biggest photo that still fits the sheet; the test prints all four.
- `intern-zine-reader-qa` (V101.615) — intern side on the real `index.html`, 320 + 390 px, fake db: (V101.624) first checks that a signed-in intern sees no card and the page sends no zine query or write, then switches the code on with `internZine.enable()` to keep testing it: Home card and New badge, reader (cover, contents jump, numbers page from the frozen `numbers{}` with ▲/▼ %, story pages with the checked line, back cover), ‹ › and swipe, ☰ older issues of my group (no draft, no other group), the write form (limits, the tick box blocks Send, the sent fields = the create rule's list, 2 a month, Public locked), sent-back note and resend (only the update rule's fields), TH / KR, 44 px taps, no side scroll, no network, no Beri, no Storage. The numbers themselves are computed by the admin side at Publish; their month edges are tested there.
- `zine-rules-check` (CI) — the limits in `firestore.rules` equal the limits above; the tick, no self-approve, edit only when returned, issues read through `readers`.
- `rules-zine.emu.cjs` (emulator, by hand) — another group's issue, another intern's story and a self-approved story are refused; the list queries of the reader and of "my stories" are allowed.
- `rules-zine-reader.emu.cjs` (emulator, by hand, V101.615) — the page's own payloads (`buildStory` / `buildResend` + server timestamps) and queries pass the CURRENT rules unchanged, for an email login and a LINE login: new story, my-stories list, sent back with a note, resend, issue list (published only).

## Differs from the approved doc (V101.615 intern side)

- No ⤴ share-as-image: the top-right button is ☰ (older issues). Picture making is left out of this version (no pictures, no Storage).
- The category `photo` is not offered (no pictures in this version); the form offers case / counter / tip. The rule still allows `photo` for later.
- No face on a story page (no pictures): first name · site · week only.
- Back cover `ส่งแล้ว n จาก N คน` = the writers inside that published issue / the group's member count frozen in `numbers`. Interns cannot read other people's live stories, so a live count is not possible without a rules change.
- "2 stories per issue" = 2 stories with the same `month`. A story is written for the issue of the current Bangkok month (the month the admin queue lists).
- Site is filled from the profile (`institute`) and can be changed; week = whole weeks since `startDate` + 1 (0 when unknown, at most 60); the name on the page is the nickname, else the first word of the display name.
- The card stays hidden until the own user record has loaded. A member with no group (Public) can open the reader but cannot send (the admin queue has no Public group).
- No delete on the page. The "New" badge remembers opened issues on this device only.
- Little Wins is not part of this version.

## What usually lies

- A fake db with no `game_plays` gives 0 → 0 and a "▲ 0%" that passes for the wrong reason; test with plays on both sides of a month edge.
- Month edges in UTC instead of Bangkok time move games played after 17:00 on the last day into the next month.
- The tick box can be checked by the page while the server still takes a story without it; the rule must check it too.
- Stories are free text: the tick box is a promise, not a filter. The admin check is the real guard against patient details.

## Decided (owner 2026-12-12)

- Readers: members of the group and admins only; later groups cannot read it.
- Stories are checked by admins only; no new mentor role.
- "We decided" stays, optional: an issue without it has no such page.
- Group: only an admin changes an intern's group (owner: "แก้กลุ่ม ต้องให้ ADMIN จัดการให้"). The app has no group control for interns, and the `users` rules refuse an intern's own change to `group`, `division`, `memberships` or `extraGroups`, except the enrollment write itself (Pre-register code), which sets the group the admin chose.

## Who builds what

- Game side (V101.x): the Home card, the reader, the numbers page, the write form, the rules.
- Admin side (V102.x, HP-Claude-INT-ADMIN): Admin ▸ 📰 Zine tab, after 👥 User Hub, with a red count of pending stories — the story queue, the issue builder, Publish / Unpublish.

## Data (agreed with the admin side 2026-12-12)

- Group key: `users.group` is free text, so the key is `group` = `trim().toUpperCase()` of it. A member is a user whose `users.group` has that key. The extra `users.memberships` pairs do not count in the first version.
- `zine_stories/{auto-id}`: `userId` (the user id, LINE-linked or not), `authUid` (the login that wrote it), `group, month (YYYY-MM), category (case | counter | tip | photo), title, body, quote, learned[], tick: true, displayName, site, week` (copied at send), `status (pending | approved | returned), note, createdAt, updatedAt, reviewedBy, reviewedAt`.
- `zine_issues/{auto-id}`: `group, month, no, headline, why, deadline, decided {title, pairs: [{label, before, after}] ≤ 2, note}, storyIds[]` (reference only), `stories[]` and `numbers{}` (both copied in full at Publish, so later edits do not reach a published issue), `readers[]` (the user ids of the group's members, copied at Publish), `published, publishedAt`.
- Why `readers`: an intern cannot change their own group any more, but enrollment still sets it from a Pre-register code, and `pre_users` stays open, so a forged code could still set any group. The rules therefore do not trust `users.group` to decide who reads an issue. The admin copies the member list into the issue at Publish; a member who joins later is added by publishing again. The reader lists issues with `where('readers', 'array-contains', myUserId)` and `where('published', '==', true)` (both are needed, or the query is refused).
- Rules: an intern creates only `status: "pending"` with `tick == true` and own `userId`/`authUid`; edits only own stories while `returned` (back to `pending`), never sets `approved`; pending / returned stories are read by the writer and admins only; issues are read by admins and, once published, by the user ids in `readers`; only admins write issues. The 2-a-issue limit is kept by the page and the admin queue (rules cannot count).
