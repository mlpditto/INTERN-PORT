# Friends rooms: guests and the host's ✕ (intern V101.449)

Two owner requests of 2026-12-03 for the 🌐 Friends rooms (the `roomAct` callable, `functions/room-act.js` + one `functions/room-*.js` per game, and the clients `public/*-online.js`):

1. **Guests can join** (owner pick "ให้เล่นได้แบบแขก"). A LINE user who opened the app but never registered (a `user_auth_links/{authUid}` doc, no `users/{effectiveUserId}` doc) used to get "Open the app in LINE first" on Join. Now they play as a guest.
2. **The host can remove a player, only in the waiting room** (owner pick "เฉพาะห้องรอก่อนเริ่ม").

Games: 🔢 Secret number, 🪨 Carry 13, 🪞 Memory Fracture, 🌙 Midnight Market, 💰 Sealed Bid, 🃏 Liar's Ledger, 🧊 Count Fast, 🐺 Werewolf, and ⚫⚪ Shadow tiles (guests only, see below). 🥣 Cereal is a different system (`cerealAct`) and is not included.

## User POV

**A guest joins.** They open an invite link (or type the 4-digit code) and press Join, as anyone does. They sit in the room under their LINE name (first 20 characters; "Guest" when LINE gives none) and LINE photo. Everyone sees "· guest" after their name in the waiting room. They can also open a room of their own and be its host. They play the whole game like everyone else.

**The host in the waiting room.** Next to every other player's name there is a small red ✕ ("Remove <name>"). Tap → "Remove <name> from the room?" → OK: the player leaves the list at once and the seat is free. Cancel: nothing happens. Nobody else sees a ✕, the host has none on their own row, and once the game has started the ✕ is gone.

**The removed player.** Their room screen closes back to the rooms list with "The host removed you from this room", and the room is no longer in their list. Typing the code again gives the same message: they cannot come back into that room.

## Rules

- Identity (`me()` in `room-act.js`): no link → `permission-denied` (the client's "Open the app in LINE first" is then right). Link + users doc → the player as before. Link, no users doc → `{ uid, authUid, name: link.displayName trimmed ≤ 20 or 'Guest', pic: link.pictureUrl if https (≤ 500), px: '', guest: true }`.
- Guests earn nothing: room games award no points or Beri to anyone, and the clients skip the `game_plays` write for a guest (`GameLog.see` is not called), so a guest never appears in 🏆 Top 5 (the `gameTop` callable also skips any userId without a users doc). Nothing else in a room reads a users doc.
- `kick` (`roomAct({ game, action: 'kick', roomId, target })`, one implementation in `room-act.js` before the game dispatch — the waiting room has the same shape in all games: `authUids`, `order`, `players` keyed by auth uid, no per-game seat maps yet):
  - caller must be in the room (`permission-denied`), the room must be `lobby` (`started`), the caller must be the host `creatorAuth` (`not-host`), the target cannot be the host (`host`) and must be in the room (`not-in-room`), the room's game must match (`invalid-argument`).
  - the target leaves `authUids`, `order`, `players` and is added to `kicked: [authUid]` on the room doc.
- Every game's `join` refuses a uid in `kicked` with `failed-precondition` / code `kicked` ("The host removed you from this room"), before the "already in" check.
- The removed phone finds out either way: its room snapshot no longer lists it in `authUids`, or (on the real rules, `rooms` read = members only) its listener fails with `permission-denied` while the room was waiting. Both close the room view with the message. Every client's error map has `kicked`.
- ⚫⚪ Shadow tiles: the second player's join starts the game at once, so a waiting room never has anyone but the host and the ✕ never shows. The server still answers `kick` (always refused: `not-in-room` or `started`), `join` refuses a kicked uid, and the client has the message.

## Not covered

- No removing a player after the start (owner pick). A player who wants out uses 🏳 Leave as before.
- 🥣 Cereal rooms (`cerealAct`).
- A removed player can still open a new room of their own or join other rooms.
- No change to `firestore.rules` (clients never write rooms).

## Deploy

`roomAct` must be deployed after merge (functions `room-act.js` and every `room-*.js` changed). Until then the old server answers `kick` with `invalid-argument` (the client shows "Failed · try again") and guests still get "Open the app in LINE first".

## Tests

- `scripts/room-kick-lib.cjs` (shared, not run by itself) — called at the end of every `scripts/room-*-check.cjs` (`room-act-check` for ⚫⚪, `room-secret`, `room-rock13`, `room-spot`, `room-midnight`, `room-sealed`, `room-liar`, `room-count`, `room-wolf`): guest create / join with a link and no users doc (name trimmed to 20, 'Guest' when empty, http picture dropped, `guest: true`), no link → `permission-denied`; kick by the host in the waiting room; kick by a non-host, of the host, of someone not in the room, by an outsider, for another game, after the start — all refused; a kicked uid cannot join again nor act on the room.
- `scripts/secret-online-qa.cjs`: a guest joins (· guest); the host sees ✕ on the two other rows and not on their own, the others see none; Cancel on the confirm keeps the player; OK → the guest's phone is back at the rooms with the message and no room row, rejoining gives the message; a second player removed while their listener is denied gets the same; a guest hosts and plays a game and writes no `game_plays` while the registered friend does.
- `scripts/liar-online-qa.cjs`: the same ✕ / message / no-rejoin path on the 🃏 seat tiles.
