# 🃏 Liar's Ledger · animated tutorial (V101.433) · tap to start (V101.460)

`public/liar-anim.js` (`window.LLAnim`): a 7-step demo on the REAL game screens (`liar.js` paints them through `LL._demo`) — the deal, Dealer ≥ 5, you raise to 7, Ace bluffs ≥ 14, Joker calls 🤥 Liar, the reveal 11 < 14, Ace loses a ❤ — each step with a caption (English, Thai + Korean on hover) and its voice (teacher Kore, players Puck), then ▸ Try it (V101.434). Shown on the first open (`llAnimSeen`), ❓ replays it; ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕.

## Tap to start (V101.460)

Since V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ") the animated tutorial **never starts by itself**. Every start — the first open (`llAnimSeen` not set yet) and ❓ — opens **paused on step 1**: the first picture of the real screen, still (no deal / flip / glow movement), no voice made, no timers, the step stays 1. The caption box shows step 1's caption, 📄 Rules, ✕ skip, and a big **▶ Start tutorial** (Thai + Korean on hover: เริ่มสอน · 튜토리얼 시작). That tap starts it exactly as before (step 1's movement and voice, then voice → next step); the first voice is played inside the tap, so iPhone / LINE allow the sound. After that nothing changed: ⏸ / ▶, ⏭, ↺ (plays at once — the user has already tapped), ▸ Try it. ⏸ / ⏭ / ↺ called while waiting also start it. Reduced motion waits for the tap too. 📄 Rules while waiting comes back still waiting. The `llAnimSeen` rule is unchanged (the first open still shows the tutorial). Code: `LLAnim.start()` opens waiting, `LLAnim.begin()` is the tap; QA `scripts/liar-anim-qa.cjs` checks: opened → no voice, step 1 for 3 s with the scene unchanged, ▶ Start tutorial / ✕ / 📄 Rules shown, the tap plays a1 inside it — on the first open, on ❓, and with reduced motion.

## Scripts that drive it

- `liar-rules-check` — 🃏 liar-rules.js: seats, ❤, hidden cards, "at least n" or call 🤥 Liar
- `liar-try-qa` — ▸ Try it after the demo on the real index.html, 390×844
- `room-liar-check` — functions/room-liar.js through the roomAct callable on an in-memory Firestore
