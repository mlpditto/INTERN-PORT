# Point awards on the server (awardAct)

Round 1 of "move point awards to the server" (owner 2026-11-30, intern V101.415). The intern page no longer writes `users.score` / `users.beri` or an award ledger doc itself; it asks one callable, `awardAct({ kind, ...ids })` (`functions/award-act.js`, exported in `functions/index.js`). The server decides the amount, the caps, the time windows and the Bangkok date by its own clock, then writes the balance and its ledger doc in one transaction.

Round 2 (owner 2026-12-01) locks `firestore.rules`: a non-admin client can no longer write these, not even on their own doc:

- **users:** `score`, `beri`, `infoPts`, `checkinCurrentStreak` / `checkinBestStreak` / `checkinLastDate` / `checkinTotalCount`, `activityBonusLastDate` (and `gm` as before). A new doc may still start at `score: 0` with `enrollmentCode` + `createdAt`. `beriShopUnlocked` may only turn on, and only once the stored `beri` is ≥ 500 (the page persists "the shop never re-locks").
- **ledgers and counters:** `beri_ledger`, `beri_daily`, `review_link_clicks`, `beri_redemptions`, `daily_bonus_quiz`, `beri_rewards.stock`, the `reflective_logs` claim flip. Reads are unchanged.
- **`checkin_logs`:** a client may only add exam-session.html's `exam_session_completed` row, with no `amount`.

Admins keep every write (`delete-requests.js` score revert and `reflection-compact.js` bonus adjust run as admin). An old cached page that still writes these fails quietly (a console warning) until it reloads. Proof: `scripts/rules-award-lock.emu.cjs` (emulator; `SOFT=1` on the production rules lists the 30 cases this closes), plus the updated `rules-users-registered`, `rules-users-gm` and `rules-reflective-claim`.

## How to get to it (user POV)

Nothing changes on screen. These still pay (and toast) as before: check-in, quiz submit (Rank Beri, the morning bonus, the streak bonus), Journal, case / product submit, Explore links, the Beri shop, FIN expenses, the article quiz link and article shares, the reflective bonus claim, a quest that runs past its deadline, and filling Persona fields.

## Identity and trust

- Caller = `request.auth.uid` → `user_auth_links/{authUid}.effectiveUserId` (the same as `me()` in `room-act.js`). If there is no link or no users doc, the server refuses with `permission-denied`.
- The users doc must count as registered (`score` / `group` / `enrollmentCode` / `createdAt`), or the call fails with `failed-precondition` and `details.code = 'not-registered'` (no CODE, no earning).
- The server ignores any amount, date, userId or star count the client sends.
- Server constants (the source of truth): `C` in `award-act.js`.

## Kinds

| kind | client site | server checks | writes / ledger id |
|---|---|---|---|
| `info` | index `infoFieldPoints` | diffs the 27 counted fields in the saved doc against `users.infoPts` | `score ±0.1` each, `infoPts` (no ledger, as before) |
| `exploreLink {linkId}` | `explOpenLink` | the link's current `beriReward`; once per link; skipped whole if `beri_daily.amount` + reward > 100 | `review_link_clicks/{link}_{user}`, `beri_daily/{user}_{date}.amount`, `beri_ledger/explore_link__{link}_{user}`, link `beriReward −1` (floor 1) |
| `shopRedeem {rewardId}` | `redeemBeriReward` | active, stock, shop lock (`beriShopUnlocked` or balance ≥ 500), balance ≥ cost | `beri_redemptions/{auto}`, `beri −cost`, `stock −1`, `beri_ledger/shop_redeem__{redemption}` |
| `quizRank {quizId}` | `rankAwardBeri` (after Submit saved the attempt) | grades every Rank question of `quiz_attempts/{quiz}_{user}.answers` against `quizzes/{quiz or quizRevisionId}.questions` with `functions/rank-quiz.js` (= `public/rank-quiz.js`); ★4 +1, ★5 +2; status pending / approved / completed, not a poll; 50 a day | `beri_daily.rankAmount`, `beri_ledger/quiz_rank__{quiz}_{user}_{step}` |
| `productSubmit {productId}` | `awardProductSubmitBonus` | the caller's own `product_listings` doc, made in the last 24 h | `score +0.01`, `checkin_logs/product_submit_bonus_{productId}` |
| `morningQuiz {quizId}` | `tryClaimMorningQuizBonus` | server time 08:00–12:00 Bangkok; standard quiz, not a poll; the caller's attempt is submitted and its server timestamp falls in today's window; one person a day | `daily_bonus_quiz/{date}`, `score +0.1`, `checkin_logs/morning_quiz_bonus_{date}` |
| `streakBonus` | `awardEngagementBonusIfDue` | counts the submission days on the server (reflective_logs, learning_path_entries, cases by userId or authUid, quiz_attempts, review_link_reviews, review_link_suggestions, product_listings, activity check-ins); needs today in the set; every 7th day; once a day | `score +0.05`, `activityBonusLastDate`, `checkin_logs/streak_bonus_{user}_{date}` |
| `finExpense {expenseId, catName}` | `finAwardBeri` | once per expense id; 5 a day | `beri +1`, `beri_daily.finAmount`, `beri_ledger/fin_expense__{expense}_{user}` |
| `checkin {source}` | `tryDailyCheckin` | once a Bangkok day (server clock) | `score +0.01`, streak fields, `checkinTotalCount`, `checkin_logs/daily_checkin_{user}_{date}` |
| `reflectiveLog {logId}` | `submitReflectiveLog` | the caller's own `reflective_logs` doc, made in the last 24 h | `score +0.1`, `checkin_logs/reflective_log_{logId}` |
| `claimReflective {logIds}` | `claimReflectivePoints` | reads `adminBonus` from the docs; the caller's logs only, `pointsClaimed !== true`, bonus > 0 | `pointsClaimed`, `claimedAt`, `adminAcknowledged:false`, `score + sum`, `checkin_logs/reflective_bonus_{logId}` |
| `questFail {questId}` | `failQuest` | `quest_submissions/{quest}_{user}` is `received` and the deadline has passed (server clock); the status changes only once | `status:'unsuccessful'`, `cooldownUntil` (+15 min), `score −0.1` (no ledger, as before) |
| `caseSubmit {caseDocId}` | `submitCase` → `awardCaseSubmitBonus` | the caller's own `cases` doc (userId or authUid), made in the last 24 h | `score +0.1`, `checkin_logs/case_submit_bonus_{caseDocId}` |
| `articleQuiz {articleId}` | articles.js `awardQuizBeri` | the article exists; once per article | `beri +1`, `beri_ledger/article_quiz__{article}_{user}` |
| `dailyQuiz {}` | daily-quiz.js `next()` (V101.487) | today's (Bangkok) `users/{uid}.dailyQuiz.<day>` is done, ≥3 questions, every answer given; once per day | `beri +1`, `beri_ledger/daily_quiz__{day}_{user}` |
| `articleShare {articleId, where}` | articles.js `markShared` | `where` is `line` or `fb`; the article exists | `articleSeen[id].shared / sharedAt`, `score +0.1` on the first share |

## Decisions

- Product +0.01, Reflective Log +0.1 and Case +0.1 are paid once per item (deterministic ids). Before this change they used auto-id `checkin_logs` rows and paid per click. The 24 h rule makes sure an old item that the old page already paid cannot be claimed again.
- `claimReflective` now writes `reflective_bonus_{logId}` (deterministic) instead of an auto id. Fields are unchanged.
- Registration (`claimEnrollment` path): a brand-new users doc still starts at `score: 0`, which the rules allow at enrollment. An existing doc no longer has its `score` rewritten.
- FIN expenses live only on the intern's device, so the server cannot verify one. The daily cap and the once-per-id rule are the defence, as before.
- Rank answers come from the attempt doc that the client writes. The grade is the server's own, against the quiz's own key. Rewriting your answers after a submit does not help, because the ledger id pays each question once.
- Left on the client (admin actions, round 2 decides): `delete-requests.js` score revert and `reflection-compact.js` admin bonus adjust.

## Scripts that drive it

- `award-act-check` — every kind on an in-memory Firestore: the award and its ledger doc, the dedupe, caps, Bangkok windows (injected `now`), refusals without a link or a CODE, adminBonus read from the DB, questFail before and after the deadline, and Rank graded on the server. It also checks that `index.html` / `articles.js` hold no `increment()` on score / beri, and that `functions/rank-quiz.js` = `public/rank-quiz.js`.

## What usually lies

- **Deploy order:** `awardAct` is a Cloud Function, and `deploy.yml` does not deploy functions. Deploy it before the intern page ships. Otherwise every award fails quietly: the submit still works, and only a console warning shows.
- `public/rank-quiz.js` changed but `functions/rank-quiz.js` did not: the server grades with the old copy. The check script fails on this drift.
