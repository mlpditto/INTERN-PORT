# 👀 Watch bots from the game card (K43, V101.550)

Owner pick 2026-12-14 (K43): **A — bottom-left corner of the game card**. Mockup: `C:\Users\HP\OpenBot\Shared\ux-watch-bots-card\K43-position-compare.html`.
Only the two games with a spectator mode get the button: 📈 Signal Market (`signal`) and 🧪 Fume Hall (`fume`).

## How to get to it (user POV)

1. Open the hub and find the games row on a phone (under History) or the 🎮 Games section on a PC browser.
2. On the Signal card or the Fume card, tap the small round **👀** button in the **bottom-left corner of the card**.
3. The game opens straight into its own watch mode: every seat is a bot and the match / run starts at once. You do not pass the lobby and no points or history are saved.
4. Tapping the rest of the card still opens the game normally (lobby, tutorial and play as before).
5. The bottom-left corner is the same spot on every card that has the button, so it is easy to find and does not sit on the game icon or the title.

## Rules (กติกา) — each line is checked by `scripts/watch-bots-card-qa.cjs`

W1. **Only the two watchable games.** Signal Market and Fume Hall cards carry a `<button class="gw-watch">` at the bottom-left of the card, on the phone row (`#u-games-row`) and in the PC Games section (`#section-games`). No other card has one.
W2. **Separate tap.** The watch button is a sibling of the game card button, never nested inside it. Tapping 👀 calls `signalWatch()` / `fumeWatch()` and does not fire the card's own `signalOpen()` / `fumeOpen()`.
W3. **Straight to watch.** `window.signalWatch()` / `window.fumeWatch()` start the game with the bots at every seat, even when the language picker or the tutorial was never seen: it skips those gates and plays no tutorial. The watch table is the same as tapping 👀 inside the lobby (Signal: 4–10 bots, 12–24 rounds; Fume: 3–6 bots, 9 rooms). Nothing is saved.
W4. **Normal tap unchanged.** Tapping the card itself still opens the lobby / language picker / tutorial exactly as before.
W5. **Locked stays locked.** A game the player has not unlocked (GameLock) hides its 👀 button together with the card (`gl-lock + .gw-watch`); a direct call to the watch entry returns when the game is locked. Watching does not bypass the level rule.
W6. **Fits 320 and 390 px.** At 390 and 320 px the watch button stays inside its card, the card's title / icon is not covered, the row does not scroll sideways and the button stays at the bottom-left corner. The card reserves room under its title on phones (padding-bottom) and to the left of its icon on PC (padding-left).
W7. **Three languages.** `title` and `aria-label` on the button each name the action in Thai, English and Korean (same meaning: ดูบอทแข่งกันเอง · Watch bots · 봇 경기 관전).
W8. **Keyboard and motion.** The button is a real `<button type="button">`, shows a visible `:focus-visible` outline and has no transition; reduced motion removes the press scale.
W9. **Dark mode.** Under `prefers-color-scheme: dark` (or `body.dark-mode`, the site's convention in admin CSS) both game-card grids take the mockup's dark tokens (card `#182e30`, border `#3a6862`, ink `#edf6f4`) and the 👀 button uses `#234946` / `#59998f` / `#b8ece2`.
W10. **✨ NEW goes once opened.** Tapping 👀 counts as opening the game, so its NEW badge clears at once (game-lock.js click listener).

## Scripts that drive it

- `scripts/watch-bots-card-qa.cjs` — the new check: markup (two wrappers, ids, class, `data-game`, three languages, not nested), tap 👀 on phone 390 + 320 and PC 1280 starts watch mode directly, card tap still opens the normal lobby, locked hides 👀, 320/390 fit, no errors, dark tokens.
- `scripts/games-row-qa.cjs` and `scripts/games-section-qa.cjs` — updated to read the 20 game cards (`.u-game` / `.gs-tile`) instead of every `<button>` in the row.
- `scripts/game-names-qa.cjs` — reads the 20 `.u-game` cards for the name-fit check.
- `scripts/fume-qa.cjs` / `scripts/signal-qa.cjs` — unchanged expectations for the cards themselves; both still open their lobby from the card.

## What usually lies

- **The mockup's mint card skin is not copied.** The mockup paints the watchable card `#eef8f6` to show the button; the real hub keeps its existing card skin (white in light mode, dark tokens above in dark mode). Only the round 👀 pill uses the mockup's button tokens.
- **PC tiles are not 3-column cards.** They are wide tiles with the icon on the left, so the corner button sits in a reserved left margin (padding-left 32 px) instead of under the title.
- **Language picker is skipped on purpose.** A direct 👀 tap starts the watch match even if `sgLang` / `sfLang` was never chosen; the game's own watch screens still follow the site's current language toggle.
- **The button is hidden while locked, not disabled.** It is removed from the flow with `display:none` when the sibling card has `gl-lock`, so it cannot be tabbed to.
