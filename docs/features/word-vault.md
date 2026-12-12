# 🗃️ Word Vault · คลังคำลับ

Open **Word Vault** in the desktop Games section, the desktop 🎮 menu, or the mobile games row. It is a solo game available at LV.1. The close button returns to the same page and launch control. The game page also runs on its own from a downloaded copy of `public/word-vault.html`.

- Each game draws three rounds from nine puzzles. Each round shows a clue and six files. Open the two matching files one at a time.
- Start with four credits. A wrong choice costs one credit. One extra hint per round costs one credit and is unavailable at one credit.
- Find all six matches to win. Running out of credits ends the game. The review explains matches in the rounds played.
- Credits and matches belong to the current game. The game makes no external requests and writes no portfolio points, rankings, or play history.
- Updates appear under the desktop game tile and in admin Patch notes.

`scripts/word-vault-qa.cjs` exercises the nine puzzles, win, loss, replay, keyboard, and small-screen feedback. It also opens the game from all three controls in the real portfolio page with sign-in stubbed, checks close and reopen, and verifies that the portfolio stays loaded.
