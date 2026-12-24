# 🏮 Question Lanterns (draft, not live)

One board where interns ask without a name and vote; a presenter answers from the top. Owner picked the look "B · big top" and asked for a draft PR on 2026-12-24.
**Needs a rules deploy before it can work**, and the owner has not approved the merge, the rules or any write to the real database yet.

Pictures (made-up questions): ![Home, list, ask, EN, KO, presenter](img/question-lanterns.png)

## How to get to it (user POV)

- Intern: Home ▸ the 🏮 **Question Lanterns** row (under the Intern Zine card). Vote, take the vote back, ＋ Release a lantern, 🗑 on an own question. Tap the moon = a lantern flies (Easter egg).
- Admin: ⋯ ▸ **🏮 Lanterns** = the presenter view: 22 px questions, ✓ Answered, ↩ Not yet, 🗑 Remove (two taps). It never says who asked.

## Rules

- One board for everyone. 5–200 characters, no name unless one is typed (≤ 30). EN · TH · KO. The latest 100 questions are read, most votes first.
- The no-patient-data warning always shows in the ask sheet; 7 or more digits in a row (phone, ID, HN) are stopped before sending.
- "No name" means no name on the board. Who asked is kept apart, for the asker (to remove it) and admins (a question that breaks the rules); the ask sheet says so.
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

- Anyone with the Firebase console can see who asked and voted. In a very small group people may guess.
- Membership is as strong as `users` is today: not tamper-proof (see the note above `match /users`).
- No limit on how many questions one person sends. Removing a question leaves its vote docs (question id, person, time) behind.
- A typed nickname is not checked against the profile.

## Scripts that drive it

- `question-lanterns-qa` — the real index.html at 320 / 390 / 1024 px (TH · EN · KO) and the real admin.html at 390 / 1024 px, in-memory db: vote, undo, failure, ask, remove, answered, focus, contrast ≥ 4.5, targets ≥ 44 px, no sideways scroll. `SHOT=<dir>` writes the pictures.
- `rules-question-lanterns.emu` — the rules on the emulator with the page's own batches.

## What usually lies

- The PR preview has no sign-in, so the board says it cannot open there. Before the rules are deployed the live page would say the same.
- The page builds the vote doc id from `userId`; a LINE link that is not proven yet is a different person for the rules, so its writes are refused.
