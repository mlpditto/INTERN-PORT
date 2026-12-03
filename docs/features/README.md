# INTERN-PORT feature map

Behaviour-level inventory of the two pages (`public/index.html` intern, `public/admin.html` admin) and the Cloud Functions, as the QA harness sees them. Agents use it to find which scripts cover a change and what evidence counts; humans use it as the regression checklist. One file per area; every `scripts/*-qa.cjs` and `*-check.cjs` is named in exactly one file.

## Harness conventions

- **Run one script:** `node scripts/<name>.cjs` from the repo root. Playwright scripts need `PLAYWRIGHT_MODULE` pointing at an installed `playwright` package (on HP: `%LOCALAPPDATA%\Temp\pwnode\node_modules\playwright`). Always `TZ=Asia/Bangkok`; CI (`.github/workflows/qa.yml`) runs every script with it pinned.
- **Four harness shapes.** (A) admin `file://public/admin.html` in Chromium with `window.firebase` as a self-returning Proxy, `window.db` / `window.auth` fakes and `callUniversalAI` stubbed, network blocked; (B) intern `file://public/index.html` on a 390×844 touch phone with the `__fake` facade, `userId='U1'`, `window.myUserDoc`; (C) "no browser": the REAL function sliced out of a page by marker strings and run in `vm`; (D) `functions/` code in `vm` with `post` / Firestore / mail stubbed. Nothing leaves the page in any of them.
- **Proof bar.** A script passes only when the real markup / function ran the user path and the observable result was read back (DOM, computed CSS, captured writes, prompt text). "It opens" is not a pass; a hidden container measuring 0 px is not a pass.
- **Known local-only failures** (pass on CI): `empty-quiz-sweep-qa` on a CRLF checkout; `quiz-chips-fit-qa`, `quiz-filters-lean-qa` load flakes; `users-rows-lean-qa` between 00:00 and 07:00 Bangkok. Anything else that fails locally: re-run it on a detached `origin/production` worktree before blaming the change.
- **Drift is fixed in the same PR** as the UI change: when a script is added, renamed or moved, update its line here.

## Full sweep

Walk the areas top to bottom for a broad regression: intern surfaces first, then shared content, then admin boards, then the quiz pipeline, then the AI layer.

- [app-shell](app-shell.md): What both pages do before any feature: script syntax, version banner, toasts, modal stacking.
- [auth-registration](auth-registration.md): LIFF sign-in, enrollment code, Request Access, pre-register, and the admin end of those requests.
- [intern-profile](intern-profile.md): The profile header, Info modal with ⚙ Settings, Personal Info persona cards, Know thyself, avatar.
- [schedule](schedule.md): The intern Schedule page (week strip, month card, agenda buckets, check-in pill, FIN), goals, holidays on both sides.
- [quiz-runner](quiz-runner.md): Quiz cards on the home Mission list, the start card, Read first page, the runner, term highlight.
- [quiz-feedback](quiz-feedback.md): The "How was this quiz?" sheet, its AI next-topic chips, the reminder popup, and the admin feedback panel with bonus / repair.
- [history](history.md): The home History accordion: header totals, rows, bucket labels by language, reflective detail, rail cards, delete menu.
- [journal-reflective](journal-reflective.md): The one-page Journal, admin Reflective Review (model rows, writing analysis, diff preview, bonus, tip), note review.
- [codex-intern](codex-intern.md): The intern DD Codex home, My Path queue, the lean Drug / Disease entry pages, and the Drug / Disease submit forms with Fill-from-image.
- [articles](articles.md): Admin 📰 Articles list / editor with AI draft, translate, Codex drafts and links; the intern daily article sheet; 📰 blocks on Codex entries.
- [cases-submit](cases-submit.md): The intern ＋ launcher (Submit New), case / product / event forms, My Cases rows, and the admin e-mail on a new case.
- [explore-shops](explore-shops.md): Explore tiles, the Open tooltip, the review sheet, and the admin Explore Links cards with logo / category tools.
- [beri-shop](beri-shop.md): The intern Beri shop and the admin Beri Reward / "A Shop for Killers" panels.
- [award-server](award-server.md): 🪙 every intern point / Beri award goes through the `awardAct` callable — the server computes amount, caps, windows, ledger (V101.415, round 1; rules lock = round 2).
- [flood-watch](flood-watch.md): Open-Meteo / canal-gauge flood alerts: the intern popup, the profile river strip, the 10 km summary, district tables and tiers in functions.
- [cereal-killer](cereal-killer.md): The 🥣 Cereal Killer deduction game: board + engine, the pass-and-play game from Schedule ▸ 🥣 (lobby, killer / hand-off / detective turns, reveal).
- [werewolf](werewolf.md): The 🐺 Werewolf party game — solo vs 🤖 on LIFF (V101.353); Telegram bot @NikaWerewolf_bot live (Phases 0–3).
- [count-game](count-game.md): 🧊 นับไว — solo Count the Rectangles + Count the Cubes, number pad, answer then the answer shows (V101.362); 🧘 no-timer mode + small numbered pictures / top-view table answers (V101.371).
- [shadow](shadow.md): ⚫⚪ ไพ่เงา — hidden-number duel vs 🤖 (0–8, see only the colour), 3 levels, 🧠 memory mode at 🥄🥄🥄 (V101.365).
- [secret-number](secret-number.md): 🔢 เลขลับ — guess 🤖's 1–100 with the fewest 🎫; 4 help levels (🟩 ✏️ 📏 🧠), tour read aloud (V101.378).
- [rock13](rock13.md): 🪨 Carry 13 — keep 3 carriers under 13; 3–7 players with 🤖, ⏭ Pass, 🌈; tour of the rules read aloud (V101.382); 🌐 live rooms with friends (V101.389).
- [pixel-avatar](pixel-avatar.md): 🧑‍🎨 My pixel — build a 16×16 pixel character from parts (✏️ in the 🪨 🔢 ⚫ lobbies, 🎲 one made on the first visit); it is your face in online rooms and 🏆 Top 3 (V101.392).
- [spot](spot.md): 🪞 Memory Fracture — remember a drug shelf 60 s, 🎲 bet 💎, spot the changes 90 s (look-alike names, strengths, colours); 🥄 levels, 3 rounds, practice, voiced rules tour (V101.400); 🌐 live rooms with friends, 💎 bets and round ranks (V101.401); 🖼 Art scenes: gallery wall → pharmacy jars → one painting in tiles, public-domain pictures (V101.407).
- [midnight](midnight.md): 🌙 Midnight Market — swap face-down loot twice a heist to match what the 🕴 Fence buys; 📡 trackers, 👁 one peek, a secret partner (final = total × partner's); you + 3–6 🤖, 🥄 levels, voiced rules tour (V101.402); 🌐 live rooms for 3–7 with 🤖 up to 4 seats (V101.404).
- [midnight-tutorial](midnight-tutorial.md): 🌙 Midnight Market's animated tutorial on the real table (7 steps, teacher Kore + players Puck, Thai), ⏸ ⏭ ↺ 📄 Rules ✕, first open (`mmAnimSeen`) and ❓, then ▸ Try it: 👁 Peek 💼 1 and take your 💎 6 back from the 🗑; 🎵 music `midnight-bgm.mp3` like 🃏; 🤖 Fox · Owl · Cat · Raven · Bat · Weasel; a speaker badge (🎓 Coach / 🤖 Cat) (V101.445).
- [sealed](sealed.md): 💰 Sealed Bid — bid in secret for 8 ⭐ prizes; the top bid wins and pays, a tie at the top pays and rolls over, the most 💰 left gets ⭐ +3; you + 2–5 🤖, 🥄 levels, voiced rules tour; opens at LV.5 (V101.412)
- [game-kit](game-kit.md): 🧰 the shared shell, 🎵 music + cues, ❓ one-page tour, lobby (2–N seats, 🥄 1–3, 🏆 Top 5, faces), bot seats, turn clock and end row for new games 11–32; loaded by index.html since 🎲 House Rule (V101.453), ♟ Blind Grid on it too (V101.454) (`scripts/game-kit-qa.cjs`, helper `scripts/lib/game-kit-harness.cjs`).
- [blind-grid](blind-grid.md): ♟ Blind Grid — you vs 🟠 Fox on a 5 × 5 board, both pick a square in secret, the same square = 🧱 unless one 🛡, 12 rounds, the biggest joined group wins; 🥄 levels, voiced one-page tour, music, 🏆 Top 5 = wins vs 🧠; opens at LV.7 (V101.454) (`scripts/grid-rules-check.cjs`, `scripts/grid-qa.cjs`).
- [house-rule](house-rule.md): 🎲 House Rule — a secret rule decides which cards join the row; play ✓ / ✗ (✗ draws 1), 💡 name the rule from 8 (wrong = ❤ −1, crossed out for all) or empty your hand; you + 1–3 🤖, one 🥄 = rule + bots, voiced one-page tour, 🎵, 🏆 Top 5; the first game on the kit; opens at LV.8 (V101.453) (`scripts/house-rules-check.cjs`, `scripts/house-qa.cjs`).
- [escape](escape.md): 🔦 Half-Lit Room — co-op escape room, game 13 (LV.9): every phone sees half the clues of 4–5 locks, solo with 🤖 Pip or 🌐 friends 2–4 (owner approved 2026-12-03). Stage 1: the seeded puzzle generator, solvers and Pip's chip answers `public/escape-gen.js` and `scripts/escape-gen-check.cjs` (24 000 rooms, every lock checked against rule 4). Stage 2 (V101.455): 🤖 solo with Pip on the kit `public/escape.js` — lobby, 8 lock panels, Pip's chips, 💡 / wrong penalties, lights out, voiced one-page tour, 🎵 (provisional), 🔒 LV.9, `game_plays`, 🏆 Top 5 `escape1/2/3` (`scripts/escape-qa.cjs`). 🌐 friends rooms = stage 3.
- [tester-codes](tester-codes.md): 🧪 group tester codes / LINE link → a minimal account (device read with one ✓), admin 🧪 panel (V101.384 / V102.711).
- [game-time](game-time.md): 🎮 seconds per round for all 4 games → admin Dashboard table per person (intern V101.370 / admin V102.704).
- Games row (V101.368): on phones the 4 game doorways (🥣 🐺 🧊 ⚫) are one row of named cards under History, above the version (`#u-games-row`, `scripts/games-row-qa.cjs`); PC keeps the header rail.
- [game-lock](game-lock.md): 🔒 games by LV — LV.1 🧊 🔢 ⚫ · LV.2 🪨 🥣 · LV.3 🪞 🐺 · LV.4 🌙 · LV.5 💰 · LV.6 🃏 · LV.7 ♟; a locked door shows what it needs and ▸ Do a quiz; once open, always open; invites still enter (V101.406).
- 🎮 Games section on PC (V101.405, owner pick B): a card under History, a bar like Mission / History, open by default — the 8 games as wide tiles (emoji, English name, what it is, 🌐 on the games with rooms; Thai + Korean on hover), same handlers as the phone row. The header folds it (click, Enter, Space) and the device remembers (`gamesSectionOpen`); it is not one of the accordions that close each other. ≥ 768 px only (4 a row, 2 a row under 1024 px); phones keep `#u-games-row`; the header 🎮 menu stays. QA `scripts/games-section-qa.cjs`.
- [room-guest-kick](room-guest-kick.md): 👥 🌐 Friends rooms — a LINE user not registered in the app joins / hosts as a guest (· guest, no game_plays); the host's ✕ removes a player in the waiting room only, a removed player cannot rejoin (V101.449).
- 🌐 Friends rooms list, nobody signed in (V101.408; 🪞 🌙 🪨 🔢 ⚫ — `*-online.js`): the list says "open in LINE" and asks for the sign-in again only 5 s later while it is still on screen (it used to ask inside its own redraw — without end, the page froze); when the sign-in arrives the rooms load and the line goes. QA: `scripts/rooms-signin-retry-qa.cjs`.
- ❓ How to play is silent until asked (V101.411, owner 2026-11-29: "tutorial ไม่ auto play ทันที ให้ user กด หากต้องการฟัง"): the eight voiced tours (🪨 🔢 🪞 🌙 one page · ⚫ 🧊 🐺 🥣 scenes) open with no voice; the header has 🔈 Listen (Thai + Korean on hover) → the lines / this scene and the next ones are read, ⏹ Stop stops. Nothing is remembered (the old `r13Voice` / `snVoice` / `spotVoice` / `mmVoice` / `countVoice` keys are no longer read) and the game's own 🔊 switch is not touched. The first-turn hints of 🐺 and 🥣 still read themselves with the game's 🔊 on. QA: the tour sections of `rock13-qa`, `secret-qa`, `spot-qa`, `midnight-qa`, `shadow-tour-qa`, `count-voice-qa`, `wolf-tutorial-qa`, `cereal-voice-qa`.
- Game names (V101.393 / admin V102.714): English everywhere — phone row short (Cereal · Wolf · Count · Shadow · Secret · Carry 13), PC 🎮 menu and popup titles full (Werewolf · Count Fast · Shadow tiles · Secret number), the ⚫⚪ LINE cards, the admin 🎮 chips. Hover (`title`) = a Thai line + a Korean line in every language state, so these buttons carry no `data-th-title` / `data-kr-title` (`scripts/game-names-qa.cjs`). V101.394: the PC menu subtitles are English too (2-player detective · vs bots · count shapes · number duel · guess 1–100 · stay under 13), menu 286 px. V101.400: a 7th game (🪞 Memory · Memory Fracture · spot changes), the phone row is 7 columns (label clamp(8.5px, 2.6vw, 11px)), the PC menu 322 px.
- [content-creator](content-creator.md): The social-content division: intern post form, admin content board, separate CAFE points.
- [guides](guides.md): Markdown guides served through guide.js with chip rails, feedback boxes and built PDFs.
- [translations](translations.md): EN / TH / KO toggle, Translate Missing, stale quiz translations, the Korean gap ratchet.
- [badges](badges.md): Earned badges, the exported badge board PNG with labels / quote / options, and count parity with the intern app.
- [internship-hours](internship-hours.md): Hours from the MLP time clock: pairing, sync writes, the User Hub bar, the intern Period card goal.
- [user-hub](user-hub.md): The admin per-user modal: header, profile cards, group picker, History timeline, manual adjustments, log work, birthday, LIFF preview.
- [user-hub-documents](user-hub-documents.md): The 📎 Documents sheet with two-model AI review and history, 📄 Import CV, certificate files.
- [elite-board-users](elite-board-users.md): The admin Users / Elite Board list: toolbar, division rail, lean rows with Q·J·C chips, last seen, hidden (Camp) users.
- [divisions-groups](divisions-groups.md): The Divisions & Groups window, division colours / links / Look, memberships on both sides, the division field rule.
- [admin-dashboard](admin-dashboard.md): The Dashboard home: Review Kanban, Archive modal, LINE quota chip, the Delete requests queue.
- [quiz-engine](quiz-engine.md): The Assignments ▸ Quiz Engine page: rows, pills, pager, filters, coverage, the blank-quiz sweep.
- [quiz-editor](quiz-editor.md): The admin quiz editor: header pill, toolbar, Bulk Paste, resource rows, materials modal, covers and the Read first AI draft.
- [quiz-generation](quiz-generation.md): Everything that makes questions with AI: Curate (evidence check, history, copy), Expand quiz styles / regions, the Suggested popup, custom links, batch quota.
- [quiz-quality](quiz-quality.md): The review toolbar: Quality Audit scorecard, Rewrites, Clinical angle, the Comparison modal with Model B and Jev, duplicate cleanup.
- [quiz-review-attempts](quiz-review-attempts.md): Admin review of a quiz attempt, pending-table recounts, practice attempts, re-scoring multi-answer choices, the Participants table.
- [quiz-insight](quiz-insight.md): Learning performance rows per cluster and the tag drill-down (wrong questions) inside the User Hub.
- [quiz-tags](quiz-tags.md): The tag normaliser, hygiene panel, tagList mirror, legacy markers, and the AI Learning Path strip with tag promotion.
- [codex-admin](codex-admin.md): The admin Codex forms (lean heads, emoji-first drug form), published list, Incomplete view, AI auto-draft, batch draft, files, seeds, paediatric dosing.
- [alabasta](alabasta.md): The admin case / product review inbox: lean panes, status rail, reject chips, bulk delete, product photo tools.
- [grand-line-deck](grand-line-deck.md): The admin design / video hub: composer, deck workflow stepper, styles, image engines, clips with captions, the deck guide, Log Pose knowledge search.
- [ai-models](ai-models.md): functions/index.js + modern-ai.js routing (Gemini, Haiku, Typhoon, Grok, Ollama), the registry-driven rails on every page, AI settings and usage.
- [pdpa-mask](pdpa-mask.md): 🔒 names, HN, ID and phone numbers hidden before the case / note / journal ✨ AI calls (piiMask, OpenThai 2.0 NLP Core Lite) and put back in the reply.
