# 🕒 Game versions, patch dates and patch notes

Owner 2026-12-04: "อยากให้มี shadow เล็กๆ แจ้งวันที่อัพเดต patch ของแต่ละเกมด้วยครับ" (format the same day: "Update 261203"), then
"ปรับให้แต่ละเกมมีเลข version ... และมีที่ให้ ADMIN อ่าน patch note ได้". Intern V101.463 / admin V102.735.

## What the intern sees
- Each tile of the PC 🎮 Games section (`#section-games`, **≥ 768 px only** — owner: no phone change) has one small faint line under
  its subtitle: `v1.12 · Update 261203` — the game's version and the Bangkok day of its last patch (YYMMDD), the same text in EN / TH / KR.
  Within the last 3 days the line is a little violet. No badge. The tile is no taller; the line stays clear of 👥 / NEW / 🔒 LV.n.
- `public/game-patch.js` reads `game-patch.json?v=<page version>` once (only when the section is on screen), keeps it in memory;
  no file / a broken file = no line, no error. The phone row and the 🎮 menu never show it.

## What the admin sees
- Dashboard 🎮 card (game-admin.js): a **📝 Patch notes** chip beside ⏱ เวลา │ 🏆 อันดับ → the games in the card's order, each with its
  version → the latest 20 notes of that game, newest first: `v1.12 · 261203 · title #2570` (link to the PR), the Thai line under it when
  there is one. The list scrolls inside the card (≤ 320 px); fits 390 px. Read once from `game-patch-notes.json?v=<admin version>`; no file =
  no chip. In a week nobody played, the card shows the notes alone.

## Where the numbers come from (automatic)
`scripts/game-patch-gen.cjs` runs in `deploy.yml` (checkout `fetch-depth: 0`, right after checkout) and writes `public/game-patch.json`
`{ key: { date, v } }` and `public/game-patch-notes.json` `{ key: { v, notes: [{ date, v, title, pr, th? }] } }`. Copies are committed for
local runs (they go stale between deploys — the deploy writes fresh ones).
- A game's history = commits on the production line (`git log --first-parent`) that touched **the game's own files** (the path list per
  tile key in the script). Shared files — index.html, game-kit.js, game-lock.js, game-tablet.js / .css, christmas.js, firestore.rules,
  functions/room-act.js, cereal-admin.js — do not count, so a version bump or a shared fix redates nothing. Tests and docs do not count.
- **date** = Bangkok day of the last such commit. **version** `v<major>.<patch>`: patch = how many such commits since the current major
  started. **major** = 1 for every game unless the manual `MAJOR` map in the script says otherwise:
  `const MAJOR = { esc: [{ from: '2027-01-15', major: 2 }] };` — keys are tile keys (count, sn, bw, r13, cereal, spot, wolf, mm, sb, liar,
  grid, house, esc); from that Bangkok day the patch counts again from 1 (`v2.1`, …; `v2.0` until the first commit). Empty today.
- **title** = the commit subject without its `(#1234)` and `(intern V… / admin V…)` tags; **pr** = that number. Never an author or e-mail.
- **th** (optional Thai line): squash merges here keep the **commit messages** (a multi-commit PR becomes `* subject` lines), not the PR
  description — a `TH:` line written only in the PR body is lost. So: put `TH: …` in a commit message body, or add it later in
  `scripts/patch-notes-th.json` `{ "2570": "เพื่อนเข้าห้องได้" }` (keyed by PR number; wins over the commit line; picked up at the next deploy).
- A new game = a new tile + its paths in the script; `scripts/game-patch-check.cjs` fails until both exist.

## Tests
`scripts/game-patch-check.cjs` (tiles ↔ path lists, files exist, no shared file, both JSON shapes, no e-mail, MAJOR map, version counting
and majors on a throw-away git history, deploy wiring) · `scripts/game-patch-qa.cjs` (intern tiles) · `scripts/game-patch-admin-qa.cjs` (admin).
