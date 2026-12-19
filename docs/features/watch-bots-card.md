# 👀 Watch bots from the game card (K43, V101.555)

Owner pick 2026-12-17: C (lean height). The 👀 button moved from the bottom-left corner (pick A, 2026-12-14, V101.550) to the **top-right corner** of the card, and every game card got shorter.
Mockup: `C:\Users\HP\OpenBot\Shared\ux-watch-bots-card\K43-position-compare.html`.
Before (A) / after (C): [390 before](img/watch-bots-card-before-390.png) · [390 after](img/watch-bots-card-after-390.png) · [1280 before](img/watch-bots-card-before-1280.png) · [1280 after](img/watch-bots-card-after-1280.png).
Only the three games with a spectator mode get the button: 📈 Signal Market (`signal`), 🧪 Fume Hall (`fume`) and 💰 Sealed Bid (`sealed`, V101.562).

## How to get to it (user POV)

1. Open the hub and find the games row on a phone (under History) or the 🎮 Games section on a PC browser.
2. On the Signal, Fume or Sealed Bid card, tap the small round **👀** button in the **top-right corner of the card**.
3. The game opens straight into its own watch mode: every seat is a bot and the match / run starts at once. You do not pass the lobby and no points or history are saved.
4. Tapping the rest of the card still opens the game normally (lobby, tutorial and play as before).
5. The top-right corner is the same spot on both cards, phone and PC. The room count moves out of the way (left on phone, left of 👀 on PC).

## Rules (กติกา) — each line is checked by `scripts/watch-bots-card-qa.cjs`

W1. **Only the three watchable games.** Signal Market, Fume Hall and Sealed Bid cards carry a `<button class="gw-watch">` at the top-right of the card (6 px in), on the phone row (`#u-games-row`) and in the PC Games section (`#section-games`): 6 buttons in all. No other card has one.
W2. **Separate tap.** The watch button is a sibling of the game card button, never nested inside it, and its `onclick` starts with `event.stopPropagation()`. Tapping 👀 calls `signalWatch()` / `fumeWatch()` / `sealedWatch()` and does not fire the card's own `signalOpen()` / `fumeOpen()` / `sealedOpen()`.
W3. **Straight to watch.** `window.signalWatch()` / `window.fumeWatch()` / `window.sealedWatch()` start the game with the bots at every seat, even when the language picker or the tutorial was never seen: it skips those gates and plays no tutorial. The watch table is the same as tapping 👀 inside the lobby (Signal: 4–10 bots, 12–24 rounds; Fume: 3–6 bots, 9 rooms; Sealed Bid: 3–6 bots, 8 prizes). Nothing is saved.
W4. **Normal tap unchanged.** Tapping the card itself still opens the lobby / language picker / tutorial exactly as before.
W5. **Locked stays locked.** A game the player has not unlocked (GameLock) hides its 👀 button together with the card (`gl-lock + .gw-watch`); a direct call to the watch entry returns when the game is locked. Watching does not bypass the level rule.
W6. **Size and tap area.** The visible button is 22 × 22 px; a `::before` with `inset: -11px` gives a 44 × 44 px tap area.
W7. **Nothing covered.** At 320 and 390 px (phone) and 768 / 1024 / 1280 px (PC) the button does not overlap the icon, the 3-language name, the room count `.n` or the ✨ NEW / 🔒 labels. The room count moves: PC `right: 34px`, phone `left: 3px` (together with `.gl-new`). No width scrolls sideways.
W8. **Lean height.** Every game card is trimmed: phone `.u-game` min-height 50 px (padding 6 px 0), PC `.gs-tile` min-height 60 px (padding 6 px 12 px, so the patch line `.gs-up` still fits inside 60). The 👀 cards are no taller than the other cards (phone ≤ 52 px, PC ≤ 61 px) and the name is not cut.
W9. **One label in three languages.** `title` and `aria-label` are the same string: `Watch bots · ดูบอทเล่น · 봇 관전`, identical on both games and both layouts.
W10. **Keyboard and motion.** The button is a real `<button type="button">` placed after its card, so Tab goes card → 👀. It shows a solid 3 px `:focus-visible` outline and has no transition; reduced motion removes the press scale.
W11. **No dark skin.** The hub has no dark theme, so on a phone set to dark mode the game cards and the 👀 button keep the light skin (card `#fff`, 👀 `#d4eee8`). The mockup's dark tokens were removed 2026-12-18 (owner): they turned 20 cards dark on a page that stays light.
W12. **✨ NEW goes once opened.** Tapping 👀 counts as opening the game, so its NEW badge clears at once (game-lock.js click listener runs in the capture phase, before the button's `stopPropagation`).

## Scripts that drive it

- `scripts/watch-bots-card-qa.cjs` — markup (three wrappers, ids, class, `data-game`, one TH/EN/KO label, `stopPropagation`, not nested, 6 👀 buttons in all), top-right corner + 44 px tap area + no overlap at 320/390 and 768/1024/1280, lean heights, tap 👀 starts watch mode directly (Signal, Fume and Sealed), card tap still opens the normal lobby, locked hides 👀, Tab order, focus ring, light skin kept on a dark-mode phone.
- `scripts/game-patch-qa.cjs` — PC tiles are no taller with the patch line than without (guards the 6 px padding).
- `scripts/games-row-qa.cjs` and `scripts/games-section-qa.cjs` — read the 20 game cards (`.u-game` / `.gs-tile`) instead of every `<button>` in the row.
- `scripts/game-names-qa.cjs` — reads the 20 `.u-game` cards for the name-fit check.
- `scripts/game-lock-qa.cjs` — lock and NEW labels on the cards.
- `scripts/fume-qa.cjs` / `scripts/signal-qa.cjs` — unchanged expectations for the cards themselves; both still open their lobby from the card.

## What usually lies

- **The mockup's mint card skin is not copied.** The real hub keeps its existing card skin (white, also on a dark-mode phone). Only the round 👀 pill uses the mockup's button tokens.
- **The room count is not where it is on other cards.** On the two 👀 cards it sits left of the button on PC and on the left on phone; a screenshot that shows it top-right on those cards is from pick A or older.
- **Lean height applies to all cards, not just the 👀 ones.** If only Signal / Fume look short, the trim CSS did not load.
- **Language picker / tour is skipped on purpose.** A direct 👀 tap starts the watch match even if `sgLang` / `sfLang` was never chosen or Sealed's lobby tour / animated tutorial was never seen; the game's own watch screens still follow the site's current language toggle.
- **The button is hidden while locked, not disabled.** It is removed with `display:none` when the sibling card has `gl-lock`, so it cannot be tabbed to.
- **LINE on a real phone is not covered by the harness.** QA runs in Chromium at phone widths; the LIFF in-app browser needs a manual tap check.
