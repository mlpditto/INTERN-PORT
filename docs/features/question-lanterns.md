# 🏮 Question Lanterns (V101.626 · V102.807, draft, not live)

One board where interns ask without a name and vote; a presenter answers from the top. Owner picked the look "B · big top" and asked for a draft PR on 2026-12-24.
**Needs a rules deploy before it can work**, and the owner has not approved the merge, the rules or any write to the real database yet (2026-12-27: "get it ready", then ask again).

Owner decisions (2026-12-25): who asked = admins agree to look it up only when a question breaks the rules (a habit, not a lock; the ask sheet does not promise it, 2026-12-27) · one board for all groups · only admin accounts present · no limit per person yet · try it on a phone before going live.

Pictures (made-up questions): ![Journal, list, ask, presenter](img/question-lanterns.png)

## How to get to it (user POV)

- Intern: Home ▸ Mission ▸ **Journal** ▸ the 🏮 **Question Lanterns** row on top (owner 2026-12-27: "โคมคำถาม ย้ายไปอยู่ใน Journal"; nothing on Home). Vote, take the vote back, ＋ Release a lantern, 🗑 on an own question. Tap the moon = a lantern flies (Easter egg).
- Admin: ⋯ ▸ **🏮 Lanterns** = the presenter view: 22 px questions, ✓ Answered, ↩ Not yet, 🗑 Remove (two taps). It never says who asked.

## Rules

- One board for everyone. 5–200 characters, no name unless one is typed (≤ 30). EN · TH · KO. The latest 100 questions are read, most votes first.
- The no-patient-data warning always shows in the ask sheet; 7 or more digits in a row (phone, ID, HN) are stopped before sending.
- "No name" means no name on the board. Who asked is kept apart; the asker and any admin can read it at any time. The ask sheet says so: others do not see the name (or see only the typed nickname), an admin can check who asked.
- A LIFF preview opened by an admin can look but writes nothing.
- No AI, no points, no LINE message, no callable function, no index.

## Data (proposal, in `firestore.rules`, not deployed)

| Collection | Fields | Read | Write |
|---|---|---|---|
| `lantern_questions/{qid}` | `text`, `name`, `status` open / done, `votes`, `createdAt` | enrolled members, admins | create: member, with the two docs below · votes ±1: member, with the vote doc · status: admin · delete: asker, admin |
| `lantern_askers/{qid}` | `pid`, `createdAt` | the asker, admins | only together with its question |
| `lantern_votes/{qid}_{pid}` | `qid`, `pid`, `at` | that person only, not admins (the first vote is the asker's) | one per person; only together with the ±1 |

`pid` = the linked user of the sign-in (`user_auth_links`, proven link), else the sign-in's own uid. Member = `users/{pid}` has a `score` or a `group`.

## Known limits

- Nothing limits or logs an admin who reads `lantern_askers`: the rules let them at any time. No screen shows it.
- Anyone with the Firebase console can see who asked and voted. In a very small group people may guess.
- Membership is as strong as `users` is today: not tamper-proof (see the note above `match /users`).
- No limit on how many questions one person sends. Removing a question leaves its vote docs (question id, person, time) behind.
- The latest 100 questions are read, answered ones included: past that, old waiting questions drop off the board without a notice. Remove old answered ones now and then.
- A typed nickname is not checked against the profile.

## Go live and roll back (each step needs the owner's yes)

The rules and the merge are two separate approvals. Rules first: without them the page can only say it cannot open the board.

1. **Before.** Production merged in, CI green. `node scripts/owner-status.cjs` on `production` says `firestore.rules` is identical to live (it was on 2026-12-27; live since 2026-12-23). If not, stop. Keep a copy of the live rules file. `git diff origin/production -- firestore.rules` shows only added lines, all lantern blocks (+55 −0).
2. **Rules**, from this branch: `firebase deploy --only firestore:rules --project intern-port-edfa7`. Always name the project: the CLI default on a PC can be another app, and its rules would be replaced.
3. **Check the rules.** `node scripts/owner-status.cjs` on this branch says identical; the intern page and admin.html still open as before. Nothing on the live site uses the 3 new collections yet.
4. **Web**, soon after: merge the PR, wait for the Pages deploy. Until the merge, a rules deploy from `production` would take the lantern blocks out again.
5. **Check the web.** Both titles show the new versions. LINE can keep the old page until it is closed and opened again. Real sign-in can only be tried now: one intern and one admin open the board in LINE on a phone; ask, vote, take it back, mark answered, remove the test question.

Roll back, web first:

1. Revert the merge commit in a PR and merge it. The Journal row and the ⋯ button go away. This is enough when only the page is wrong; the live rules can stay, unused.
2. To take the rules out too: the revert also took the lantern blocks out of `production:firestore.rules`. Check that the diff against live is only those 55 lines, then run the same command from `production`. Never deploy an older saved file: it would undo rules that went live later.
3. If the rules are wrong before the merge: run the same command from `production`.

Questions already sent stay in the database until an admin deletes them.

## Scripts that drive it

- `question-lanterns-qa` — the real index.html at 320 / 390 / 1024 px (TH · EN · KO) and the real admin.html at 390 / 1024 px, in-memory db: vote, undo, failure, ask, a slow send with the board opened again, remove, answered, focus, contrast ≥ 4.5, targets ≥ 44 px, no sideways scroll. `SHOT=<dir>` writes the pictures.
- `rules-question-lanterns.emu` — the rules on the emulator with the page's own batches.

## What usually lies

- The PR preview has no sign-in, so the board says it cannot open there. Before the rules are deployed the live page would say the same.
- The page builds the vote doc id from `userId`; a LINE link that is not proven yet is a different person for the rules, so its writes are refused.
