/* V101.474 📈 Signal Market · a hidden-rule stock market vs 🤖, game 15 (owner approved "Ok" 2026-12-05, docs/features/signal-market.md;
   our own market and rules) — on the 🧰 game kit (game-kit.js): popup, 🎵 (V101.474 the BGM-only toggle, kept as sgMusic — the owner:
   "ควรมีปุ่มให้ปิด BGM ของเกมได้ด้วย"; 🔊 still rules cues + voices) / 🔊 / ❓ / ✕, 🎵 music, the one-page voiced tour, the lobby, the
   bot seats, the end row and 🏆 All time Top 5 come from GameKit. Rules + bots + the price engine in signal-rules.js.
   A night = 12 rounds (lobby chips 12 · 16 · 20 · 24, kept as sgRounds) × 25 s on ONE shared clock (rule 1); you + 3–9 🤖 (4–10
   seats, rule 2 — owner 2026-12-05: up to 10 players; the wealth strip wraps to 2 rows past 6 seats, the wolf.js pattern);
   500 🪙 · 7 sector stocks ⚡ Energy VOLT · 💻 Tech NOVA · 💊 Health MEDI · 🛒 Retail MART · 🍜 Food BITE · ✈️ Travel TRIP ·
   🎬 Media SHOW (owner 2026-12-05 "ควรมีถึง 7", was the 4 animals; the 7th card sits full-width under the 2-column grid;
   the card shows emoji + sector + a small ticker, the Thai sector word on hover) at 100 🪙, floor 10 (rule 3); − / + trades any
   number of times during the round
   (rule 4); the prices move only at the round close, each stock by its hidden rule (rules 5–9, drawn 7 of 22 at the deal); the same
   hint sheet for everyone at 25 / 50 / 75 % of the night with ▢▢▢ blanks (rule 10); 🔍 Peek ×2 — the use is public (a 🔍 badge on
   the seat), the content private (rule 11); the end reveals the 7 drawn rules on the price graphs with the fired rounds marked
   (rule 12); the board shows prices + mini graphs, last-round buys / sells, totals held and everyone's wealth + rank (rule 35);
   richest wins, equal wealth = 🤝 a shared win (rules 36–37).
   ⏸ Pause (rule 46, solo vs bots): always there, no limit — the round clock, the bots and the prices all freeze and trading is
   disabled while paused; ▶ resumes instantly; ❓ and 📜 (the hint sheet) pause the same clock too. The game runs its OWN 1 s loop
   (not the kit clock) so ⏸ / ❓ / 📜 freeze the clock AND the bot plan together; the bots' trades are planned per round at random
   moments inside the 25 s (rule 40) and simply wait while frozen.
   🎵 assets/sounds/signal-bgm.mp3 (the owner picks the track with the BGM skill — the kit falls back to silence while the file is
   not there). Voice signal-voice/t1…t7.mp3, one per rules-page line (recorded later; 🔈 Listen is silent until the files land).
   No pts, no beri. Kept: sgSeats, sgLevel, sgRounds, sgSound, sgStats, sgTourSeen, sgAnimSeen.
   V101.471 🎬 the step tutorial (signal-anim.js, SGAnim on game-tutor.js; script + voices approved 2026-12-06): the kit's open shows
   it on the first open (spec.tutorial, gated by sgAnimSeen) and ❓ replays it; while `demo` is set this file paints demo.html(),
   log() returns null (no game_plays), step() holds a running night (clock + bots + prices), and SG.buy/sell/peek/hints/sheetEnd/pause/go route to
   demo.tap — SG._demo is the host { set, render, duck, cue, put, resume, tap, view(state) }.
   game_plays: game 'signal', mode '<n>p-l<lv>-r<rounds>' (rule 38), score = my final wealth, win 'w' on a (shared) win, res =
   ['p<my place>', 'c<rules I cracked early>'] (a 🔍 after the last reveal shows a rule in full before the end).
   V101.472 (owner 2026-12-06, five asks): (a) PC "ขยายออกข้างมากขึ้นกว่าแนวยาว" — @media (min-width:900px) and (pointer:fine):
   the modal 940 px, the 7 cards in 4 columns (4 + 3); phones and iPads (pointer: coarse) unchanged. (b) the paused screen keeps
   the whole board readable (thin sticky .sg-pbar + ▶ Resume; 📜 opens the sheet while paused). (c) a READ BREAK after every
   close but the last: phase 'read' — the board with the fresh ▲▼, trading + 🔍 held, ▶ Next round (SG.go) whenever ready; a
   reveal round opens the sheet in the break. (d) the round head on one lean line ("Round 4 of 12 · 🔔 hints 3 · 6 · 9").
   (e) hints piece 1 opens WITH the deal (signal-rules.js revealLevel 1–4, full = 5 — only on the result or a late 🔍).
   The first-open guide overlay + hiding the end row during the tutorial live in signal-anim.js.
   V101.473 (owner confirmed the mockup's UX notes, proposal C): C2 the 40 px ring clock in the head row (teal → yellow < 10 s
   → red + blink < 5 s; still + ⏸ while paused / reading; drawClock just moves it) replaces the straight bar · C1 a PC side
   panel at ≥ 1200 px + mouse (260 px wealth rankings + MY CASH left, the board right, no double strip; 900–1199 px keeps the
   V101.472 layout) · C3 the sheet glows the just-opened words ~2 s (reduced motion: still) and carries a small 🔍 per stock
   (SG.peek, the card's own conditions) · C4 the pause bar counts "· 01:23" (pStart/pDraw, a 0.5 s ticker) · C5 the end shows
   "You cracked n/7 rules" + 📤 share as plain text (Web Share / clipboard — no other player's name, no links).
   UI only — prices, bots, fairness and the log untouched (the sheet 🔍 calls the same peek()).
   Opens at LV.4 (game-lock.js, owner 2026-12-05). window.signalOpen, window.SG (tests). Stage 2 (own PR): 🌐 friends rooms +
   the group pause votes (doc rules 47–48 — NOT built here).
   V101.529 👀 Watch bots + 🎙️ commentary (owner 2026-12-12 "เพิ่ม Version ดูบอต แข่งแล้วมีทีมบรรยายให้ฟัง", docs/features/signal-watch.md):
   👀 Watch bots (left of ▸ Start, SG.watch) starts a match where EVERY seat is a bot (W1; the lobby's seats / level / rounds +
   "👀 Watch · bot levels" 🥄 As picked / 🎲 Mixed, kept as sgWatchMix — W2), on the same engine (W3). ui.watch: the close and the
   break run 3 game-seconds each on the same loop (W4, no ▶ Next round), ⏸ freezes the loop + the booth (W5), speed chips 1x/2x/4x
   = 1000/500/250 ms a game-second (W6, kept as sgWatchSpeed), every bot's portfolio (W7), no 🔍 for anyone (W8). The booth
   (🎙️ Max + 📊 Mai, lines from signal-commentary.js) is docked in the page flow — phone: between the controls and the cards; PC
   ≥ 900 px + mouse: its own column (C7). N1/N2: log() is null, no K.record, no awardAct, no db — watching saves nothing.
   V101.531 🔊 the voiced booth (owner 2026-12-12 "เสียงจาก Microsoft พอใช้ได้", doc V1–V9): each shown booth line may add one short
   Thai clip (public/signal-booth-voice/, Microsoft Niwat = Max · Premwadee = Mai), one at a time, ≤ 2 waiting — vSay / vNext / vTick.
   V101.588 (owner 2026-12-20 "ยังพากย์ไม่เต็มระบบ"): every booth line is read aloud from short pieces (names, stocks, numbers
   too), the same two Microsoft voices; a voiced line waits for the one being read (V4). */
(function () {
    'use strict';
    var R = function () { return window.SignalRules; };
    var C = function () { return window.SignalCommentary; };
    var wantWatch = false, pump = null, WAIT = 3, WSPEED_KEY = 'sgWatchSpeed', WMIX_KEY = 'sgWatchMix';
    var WATCH_BOTS = [['Yak', '2101210']];   // the 10th seat of a full watch table (the 9 play bots + 1)
    var LVI = { 1: ['🥄', 'Easy'], 2: ['🥄🥄', 'Medium'], 3: ['🧠', 'Hard'] };
    var g = null, ui = null, tick = null, MS = { close: 2400, end: 700 };
    var demo = null;   // V101.471 the step tutorial (signal-anim.js on game-tutor.js) paints the screens from its own state
    var SEC = 25, ROUNDS_KEY = 'sgRounds';
    var DOCK = '(min-width:1400px) and (pointer:fine)';   // V101.554: room for board + booth + the docked 📜 sheet
    function wide() { return !!(window.matchMedia && window.matchMedia(DOCK).matches); }
    var CSS = '#sgModal .sg-head{text-align:center;line-height:1.3}#sgModal .sg-head b{display:block;color:#fde68a;font-size:.95em}#sgModal .sg-head small{color:#9fd8c8;font-weight:700;font-size:.78em}'
        + '#sgModal .sg-rh b,#sgModal .sg-rh small{display:inline;white-space:nowrap}#sgModal .sg-rh small{opacity:.85}'   // V101.472 the round head on ONE lean line
        + '#sgModal .sg-rh{display:flex;align-items:center;justify-content:center;gap:8px}#sgModal .sg-rh .rt{min-width:0}'   // V101.473: the ring on the same line, 320 px safe
        // V101.473 C1 the PC side panel (≥ 1200 px + mouse): rankings + MY CASH left, the board right, no double strip
        + '#sgModal .sg-wrap,#sgModal .sg-main{display:flex;flex-direction:column;gap:10px;min-width:0}#sgModal .sg-side{display:none}'
        + '#sgModal .sg-rank{background:#123229;border:1px solid #1f5244;border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:3px}'
        + '#sgModal .sg-rk{display:flex;align-items:center;gap:7px;padding:5px 6px;border-radius:10px;font-weight:800;color:#ecfdf5;font-size:.82em}'
        + '#sgModal .sg-rk em{font-style:normal;color:#9fd8c8;width:1.2em;text-align:right;flex:none}'
        + '#sgModal .sg-rk .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '#sgModal .sg-rk .pk{color:#fbbf24;font-size:.85em}#sgModal .sg-rk b{color:#fde68a;white-space:nowrap}'
        + '#sgModal .sg-rk.me{background:#0c211b;box-shadow:inset 0 0 0 1px #2dd4bf}'
        + '#sgModal .sg-mycash{background:#123229;border:1px solid #1f5244;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:2px}'
        + '#sgModal .sg-mycash small{color:#9fd8c8;font-weight:800;letter-spacing:1.5px;font-size:.68em}#sgModal .sg-mycash b{color:#fde68a;font-size:1.5em}'
        // the wide modal only while a play screen is up (:has — the lobby / tour keep 940 px); older browsers without :has
        // simply stay on the V101.472 layout (@supports gates the whole panel)
        + '@media (min-width:1200px) and (pointer:fine){@supports selector(:has(a)){'
        + ':root #sgModal .modal-content:has(.sg-play){max-width:1180px}'
        + '#sgModal .sg-play .sg-wrap{flex-direction:row;align-items:flex-start;gap:14px}'
        + '#sgModal .sg-play .sg-side{display:flex;flex-direction:column;gap:10px;flex:0 0 260px;position:sticky;top:0}'
        + '#sgModal .sg-play .sg-main{flex:1}#sgModal .sg-play .sg-main .sg-strip{display:none}}}'
        // V101.473 C3 the just-opened words glow ~2 s (reduced motion: a still highlight) + the sheet's small 🔍
        + '#sgModal .sg-new{background:rgba(251,191,36,.3);color:inherit;border-radius:4px;padding:0 2px;animation:sg-newf 1.2s ease-out 2s forwards}'
        + '@keyframes sg-newf{to{background:rgba(251,191,36,0)}}'
        + '@media (prefers-reduced-motion:reduce){#sgModal .sg-new{animation:none}}'
        + '#sgModal .pkb.sm{min-height:20px;padding:0 5px;margin-left:6px;flex:none;font-size:.8em}'
        // V101.473 C4/C5: the pause stopwatch · the cracked row · 📤 share
        + '#sgModal .sg-pbar .pt{text-decoration:none;color:#fbbf24;font-variant-numeric:tabular-nums}'
        // V101.474 owner "พยายาม lean เพื่อลด scroll down" (the Result page): the night's verdict, my place, 🧩 n/7 and 📤 Share
        // merge into ONE compact bar under the podium (the kit's .sg-res card look kept; a phone may wrap it to two lines).
        + '#sgModal .sg-res{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 10px}'
        + '#sgModal .sg-res .ln{font-size:.92em;min-width:0}'
        + '#sgModal #sg-crack{color:#fbbf24;cursor:help}'
        + '#sgModal .sg-share{border:1px solid #1f5244;border-radius:999px;background:#0c211b;color:#ecfdf5;font-weight:900;min-height:36px;font-size:.8em;padding:0 12px;flex:none}'

        + '#sgModal .sg-strip{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}#sgModal .sg-sc{min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;background:#123229;border:1px solid #1f5244;border-radius:10px;padding:4px 1px;font-size:.68em;font-weight:800;color:#9fd8c8;line-height:1.2}'
        + '#sgModal .sg-sc .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ecfdf5}#sgModal .sg-sc .nm.lg{font-size:.8em;letter-spacing:-.3px}#sgModal .sg-sc b{color:#fde68a;font-size:1.1em}#sgModal .sg-sc.me{border-color:#2dd4bf}#sgModal .sg-sc .pk{min-height:1em;font-size:.9em;color:#fbbf24}'
        // V101.473 C2 the ring clock (replaces the straight .sg-tm bar): teal → yellow < 10 s → red + blink < 5 s; hold = still + ⏸
        + '#sgModal .sg-ring{width:40px;height:40px;flex:none}#sgModal .sg-ring .rbg{fill:none;stroke:#1f5244;stroke-width:4}'
        + '#sgModal .sg-ring .rfg{fill:none;stroke:#2dd4bf;stroke-width:4;stroke-linecap:round;transition:stroke-dashoffset .9s linear,stroke .3s}'
        + '#sgModal .sg-ring.warn .rfg{stroke:#fbbf24}#sgModal .sg-ring.low .rfg{stroke:#ef4444}'
        + '#sgModal .sg-ring .rtx{fill:#fde68a;font-size:13px;font-weight:800}#sgModal .sg-ring.low .rtx{fill:#f87171}'
        + '#sgModal .sg-ring.low{animation:sg-blink 1s steps(2,start) infinite}@keyframes sg-blink{50%{opacity:.55}}'
        + '#sgModal .sg-ring.hold{animation:none}#sgModal .sg-ring.hold .rfg{transition:none}'
        + '@media (prefers-reduced-motion:reduce){#sgModal .sg-ring{animation:none!important}#sgModal .sg-ring .rfg{transition:none}}'
        + '#sgModal .sg-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}#sgModal .sg-st:last-child:nth-child(odd){grid-column:1/-1}#sgModal .sg-st{background:#123229;border:1px solid #1f5244;border-radius:14px;padding:6px;display:flex;flex-direction:column;gap:3px;min-width:0}'
        + '#sgModal .sg-st .tp{display:flex;align-items:center;gap:4px;font-weight:900;color:#ecfdf5;font-size:.85em}#sgModal .sg-st .tp .tk{font-size:.66em;color:#6ea295;font-weight:800;letter-spacing:.3px;white-space:nowrap}#sgModal .sg-st .tp .snm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '#sgModal .sg-st .pp{display:flex;align-items:center;gap:4px}#sgModal .sg-st .pp .pr{color:#fde68a;font-weight:900;font-size:.85em;white-space:nowrap}#sgModal .sg-st .pp .d{margin-left:auto;font-size:.72em;font-weight:800;color:#9fd8c8}#sgModal .sg-st .pp .d.up{color:#4ade80}#sgModal .sg-st .pp .d.dn{color:#f87171}'
        + '#sgModal .sg-st svg{width:100%;height:24px;display:block}#sgModal .sg-st .bd{font-size:.64em;color:#9fd8c8;font-weight:700;display:flex;gap:6px;white-space:nowrap}#sgModal .sg-st .bd span{min-width:0;overflow:hidden;text-overflow:ellipsis}'
        // V101.472 owner "ควรมีปุ่ม buy sell สีให้ชัดเจน": + (buy) = clear green · − (sell) = clear red, the stock-market language;
        // the +/− glyphs (and the Buy/Sell aria-labels + titles) stay so colour is never the only signal; disabled only fades.
        + '#sgModal .sg-st .tr{display:flex;align-items:center;gap:4px}#sgModal .sg-st .tr b{flex:0 0 auto;min-width:1.4em;text-align:center;color:#ecfdf5;font-size:.9em}#sgModal .sg-st .tr button{flex:1;min-width:0;border:0;border-radius:10px;background:#16a34a;color:#fff;font-weight:900;font-size:.92em;padding:7px 0;min-height:38px;white-space:nowrap}#sgModal .sg-st .tr button.sl{background:#dc2626}#sgModal .sg-st .tr button:disabled{opacity:.4;cursor:default}'
        + '#sgModal small.tth{display:block;color:#9fd8c8;opacity:.85;margin-top:1px}'
        + '#sgModal .sg-st .pkb{border:1px dashed #1f5244;border-radius:8px;background:none;color:#fbbf24;font-weight:800;font-size:.68em;padding:2px 4px;min-height:22px}#sgModal .sg-st .pkb:disabled{opacity:.35}#sgModal .sg-st .pkb.out{opacity:.3}'   // V101.474: "🔍 0" — the quota spent fades even harder
        + '#sgModal .sg-cash{display:flex;align-items:center;gap:8px;font-weight:900;color:#fde68a;font-size:.95em}#sgModal .sg-cash small{color:#9fd8c8;font-weight:700;font-size:.78em}'
        // V101.501 (review 2026-12-09: 7 stocks to scroll past before ⏸ Pause): the ⏸ Pause · 📜 Hints row is sticky at the bottom of
        // the popup, like the paused bar, so it is in reach at once on a phone; on a screen where all fits it sits where it was
        + '#sgModal .sg-acts{position:sticky;z-index:3;background:#0c211b;box-shadow:0 -10px 12px -6px #0c211b;bottom:calc(-16px - env(safe-area-inset-bottom));margin-bottom:calc(-16px - env(safe-area-inset-bottom));padding:6px 0 calc(16px + env(safe-area-inset-bottom))}'   // covers the popup's bottom padding too, so no card shows under it
        + '#sgModal .sg-acts{display:flex;gap:8px}#sgModal .sg-acts button{flex:1;min-width:0;border:1px solid #1f5244;border-radius:14px;background:#123229;color:#ecfdf5;font-weight:900;font-size:.95em;padding:10px 4px;min-height:46px;white-space:nowrap}#sgModal .sg-acts button.on{border-color:#fbbf24;color:#fbbf24}'
        + '#sgModal .sg-line{font-size:.8em;font-weight:800;color:#fde68a;text-align:center;min-height:1.3em}'
        + '#sgModal .sg-bigtip{font-size:.74em;font-weight:800;color:#9fd8c8;text-align:center;background:#123229;border:1px dashed #1f5244;border-radius:10px;padding:5px 8px}'
        + '#sgModal .sg-sheet{display:flex;flex-direction:column;gap:8px}#sgModal .sg-hint{background:#123229;border:1px solid #1f5244;border-radius:12px;padding:8px 10px}#sgModal .sg-hint b{display:flex;gap:6px;color:#ecfdf5;font-size:.85em}#sgModal .sg-hint b .lv{margin-left:auto;color:#fbbf24;font-size:.78em}#sgModal .sg-hint small{display:block;color:#9fd8c8;font-weight:700;font-size:.8em;line-height:1.5;word-break:break-word}'
        + '#sgModal .sg-close{display:flex;flex-direction:column;gap:6px}#sgModal .sg-mv{display:flex;align-items:center;gap:8px;background:#123229;border:1px solid #1f5244;border-radius:12px;padding:8px 10px;font-weight:800;color:#ecfdf5}#sgModal .sg-mv .pc{margin-left:auto;font-size:1.05em}#sgModal .sg-mv .pc.up{color:#4ade80}#sgModal .sg-mv .pc.dn{color:#f87171}#sgModal .sg-mv small{color:#9fd8c8;font-weight:700}'
        + '#sgModal .sg-pod{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:end;gap:6px;text-align:center}#sgModal .sg-pod>div{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;font-weight:800;font-size:.8em;color:#ecfdf5}'
        + '#sgModal .sg-pod .blk{width:100%;border-radius:10px 10px 0 0;background:#1f5244;display:flex;align-items:flex-start;justify-content:center;padding-top:4px;font-size:1.4em}#sgModal .sg-pod .p1 .blk{height:70px;background:#b45309}#sgModal .sg-pod .p2 .blk{height:50px}#sgModal .sg-pod .p3 .blk{height:36px}'
        + '#sgModal .sg-pod .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sgModal .sg-pod b{color:#fde68a}'
        + '#sgModal .sg-ruls{display:flex;flex-direction:column;gap:8px}'   // V101.474 lean: the 7 graphs sit tighter (and 2-up on a PC below)
        + '#sgModal .sg-rul{background:#123229;border:1px solid #1f5244;border-radius:12px;padding:8px}#sgModal .sg-rul svg{width:100%;height:36px;display:block}#sgModal .sg-rul b{display:flex;flex-wrap:wrap;gap:2px 6px;color:#ecfdf5;font-size:.82em}#sgModal .sg-rul b .fi{margin-left:auto;color:#fbbf24;font-size:.75em}#sgModal .sg-rul small{display:block;color:#9fd8c8;font-weight:700;font-size:.74em;line-height:1.45;white-space:normal;word-break:break-word}'
        // V101.472 the thin paused bar (was a full-screen .sg-pause panel): sticky over the board so the cards stay readable
        + '#sgModal .sg-pbar{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;gap:8px;background:#123229;border:1px solid #fbbf24;border-radius:14px;padding:8px 10px;box-shadow:0 -6px 18px rgba(0,0,0,.45);color:#fde68a;font-weight:800;font-size:.78em}'
        + '#sgModal .sg-pbar span{flex:1;min-width:0}#sgModal .sg-pbar button{border:1px solid #1f5244;border-radius:12px;background:#0c211b;color:#ecfdf5;font-weight:900;font-size:1.05em;min-height:40px;padding:0 10px;white-space:nowrap}'
        + '#sgModal .sg-pbar .rs{background:#0d9488;border-color:#0d9488;color:#fff;font-size:1em;padding:0 14px}'
        + '@media (max-width:359px){#sgModal .sg-sc{font-size:.6em}#sgModal .sg-st .tp{font-size:.78em}#sgModal .sg-st .bd{font-size:.58em}#sgModal .sg-acts button{font-size:.85em}}'
        // V101.472 a PC browser (owner 2026-12-06: "ขยายออกข้างมากขึ้นกว่าแนวยาว"): a wide mouse screen only — tablets are
        // pointer: coarse (game-tablet.css) and phones are < 900 px, so both keep the phone column exactly as before.
        // The modal opens out to 940 px and the 7 cards sit 4 + 3 in four columns (no full-width 7th); the strip, the heads,
        // the cash row, the ⏸ / 📜 row and the Coach bar simply span the wider modal.
        + '@media (min-width:900px) and (pointer:fine){:root #sgModal .modal-content{max-width:940px}#sgModal .sg-grid{grid-template-columns:repeat(4,1fr)}#sgModal .sg-st:last-child:nth-child(odd){grid-column:auto}'
        + '#sgModal .sg-ruls{display:grid;grid-template-columns:1fr 1fr;gap:8px}#sgModal .sg-ruls .sg-rul:last-child:nth-child(odd){grid-column:1/-1}}'   // V101.474 lean end: the 7 graphs 2-up on a PC, the odd last one full-width
        + '@media (max-width:359px){#sgModal .sg-top h3{font-size:.95em}#sgModal .sg-st .tr button{font-size:.78em}}'   // V101.474: the header holds 🎵 🔊 ❓ ✕ — the title gives 2 px back at 320
        // V101.529 👀 watch mode: the controls row, the docked booth (C7: in the page flow, never sticky over the cards on a phone;
        // its own column on a PC), the portfolios. Phone order: head · controls · booth · cards · portfolios.
        + '#sgModal .sg-wbtn{background:#123229;border:1px solid #2dd4bf;color:#ecfdf5}'
        + '#sgModal .sg-wgrid,#sgModal .sg-whd,#sgModal .sg-wbd{display:flex;flex-direction:column;gap:10px;min-width:0}'
        // V101.535 U1 ONE control row (ring = ⏸ / ▶ · Round n/R · s · the speed pill · 📜) + U2 the round strip
        + '#sgModal .sg-wbar{display:flex;gap:8px;align-items:center;background:#0f2a23;border:1px solid #1f5244;border-radius:14px;padding:4px 6px;min-width:0}#sgModal .sg-wbar.pz{border-color:#fbbf24;box-shadow:0 0 0 1px #fbbf24}'
        + '#sgModal .sg-wring{border:0;background:none;padding:0;margin:0;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:50%;cursor:pointer;flex:none}#sgModal .sg-wring:focus-visible{outline:2px solid #fbbf24}'
        + '#sgModal .sg-ring.pz .rbg{stroke:#fbbf24}#sgModal .sg-ring.pz .rtx{fill:#fbbf24}#sgModal .sg-ring.hold.pz{animation:sg-blink 1s steps(2,start) infinite}'
        + '#sgModal .sg-wbar .rt{flex:1;min-width:0;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sgModal .sg-wbar .rt b{color:#fde68a;font-size:.92em}#sgModal .sg-wbar .rt small{color:#9fd8c8;font-weight:700;font-size:.76em}'
        + '#sgModal .sg-wbar .pzt{color:#fbbf24!important;display:block}@media (max-width:400px){#sgModal .sg-wbar .rw{display:none}#sgModal .sg-wbar{gap:6px}}'   // U3: on phones the row reads "2/12 · 9 s" so the round never truncates
        + '#sgModal .sg-spd{display:flex;background:#123229;border:1px solid #1f5244;border-radius:999px;padding:2px;flex:none}#sgModal .sg-spd button{border:0;border-radius:999px;background:none;color:#9fd8c8;font-weight:900;font-size:.8em;min-height:34px;min-width:34px;padding:0 6px}#sgModal .sg-spd button.on{background:#0d9488;color:#fff}'
        + '#sgModal #sg-whints{flex:none;border:1px solid #1f5244;border-radius:12px;background:#123229;color:#ecfdf5;min-height:38px;min-width:38px;padding:0 6px;font-size:1em}'
        + '#sgModal .sg-wstrip{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;align-items:center;margin-top:-4px}#sgModal .sg-wstrip i{width:9px;height:9px;border-radius:50%;background:#1f5244;font-style:normal;font-size:8px;line-height:13px;text-align:center}'
        + '#sgModal .sg-wstrip i.h{width:13px;height:13px}#sgModal .sg-wstrip i.d{background:#22c55e}#sgModal .sg-wstrip i.c{background:#fbbf24;box-shadow:0 0 0 2px #0c211b,0 0 0 3px #fbbf24}'
        + '#sgModal .sg-rk .mv{display:inline-block;background:#0c211b;border:1px solid #1f5244;border-radius:999px;padding:0 6px;color:#ecfdf5;font-weight:800;white-space:nowrap}#sgModal .sg-rk .mv.fl{animation:sg-mvfl .9s ease-out 1}@keyframes sg-mvfl{0%{background:#fbbf24;color:#0c211b}100%{background:#0c211b}}'
        + '@media (prefers-reduced-motion:reduce){#sgModal .sg-ring.pz,#sgModal .sg-rk .mv.fl{animation:none!important}}'
        + '#sgModal .sg-booth{background:#0f2a23;border:1px solid #1f5244;border-radius:14px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;min-width:0}'
        + '#sgModal .sg-say{min-height:5.2em;border-left:3px solid #1f5244;padding-left:8px;min-width:0}#sgModal .sg-say.now{border-left-color:#fbbf24}'
        + '#sgModal .sg-say .wh{display:flex;align-items:baseline;gap:5px;font-size:.72em;color:#9fd8c8;font-weight:800}#sgModal .sg-say .wh b{color:#fde68a}#sgModal .sg-say .wh small{opacity:.8}'
        + '#sgModal .sg-say p{margin:2px 0 0;font-size:.84em;font-weight:700;color:#ecfdf5;line-height:1.35;word-break:break-word}#sgModal .sg-say small.tth{font-size:.74em;word-break:break-word}'
        + '#sgModal .sg-pf{background:#123229;border:1px solid #1f5244;border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:3px}'
        + '#sgModal .sg-why{background:#123229;border:1px solid #1f5244;border-radius:14px;padding:8px 10px;color:#ecfdf5;font-weight:700;font-size:.85em;text-align:left}#sgModal .sg-why p{margin:6px 0 0}#sgModal .sg-why small{display:block;color:#9fd8c8}#sgModal .sg-pfr{display:grid;grid-template-columns:24px minmax(0,1fr);align-items:center;column-gap:6px;padding:4px 4px;border-radius:10px;font-weight:800;color:#ecfdf5;font-size:.82em}'
        + '#sgModal .sg-pfr .nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sgModal .sg-pfr .nm i{font-style:normal;font-size:.8em;margin-left:3px}'
        + '#sgModal .sg-pfr .hd{grid-column:2;color:#9fd8c8;font-size:.86em;font-weight:700;white-space:normal;word-break:break-word}'
        + '#sgModal .sg-pfr.ld{background:#0c211b;box-shadow:inset 0 0 0 1px #fbbf24}'
        // V101.543 L1 the rank bar (in the page flow, C7) · L2 compact stock cards on a phone, watch only: 4 a row, icon · name · price · ▲▼
        + '#sgModal .sg-whd .sg-rank{display:grid;grid-template-columns:1fr 1fr;gap:3px 5px;margin-top:-4px}'
        + '#sgModal .sg-whd .sg-rk{display:grid;grid-template-columns:1.1em 18px minmax(0,1fr) auto;align-items:center;column-gap:4px;background:#123229;border:1px solid #1f5244;border-radius:10px;padding:2px 5px;font-weight:800;color:#ecfdf5;font-size:.76em;min-width:0;line-height:1.25}'
        + '#sgModal .sg-whd .sg-rk em{font-style:normal;color:#9fd8c8;text-align:right}#sgModal .sg-whd .sg-rk .nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sgModal .sg-whd .sg-rk b{color:#fde68a;white-space:nowrap}#sgModal .sg-whd .sg-rk.ld{box-shadow:inset 0 0 0 1px #fbbf24}'
        + '#sgModal .sg-whd .sg-rk .mt{grid-column:3/-1;display:flex;gap:4px;align-items:center;min-width:0;white-space:nowrap;overflow:hidden;font-size:.9em}#sgModal .sg-whd .sg-rk .dl,#sgModal .sg-whd .sg-rk .pm{color:#9fd8c8;font-weight:800;flex:none}#sgModal .sg-whd .sg-rk .up{color:#4ade80}#sgModal .sg-whd .sg-rk .dn{color:#f87171}'
        + '#sgModal .sg-whd .sg-rk .mv{background:#0c211b;border:1px solid #1f5244;border-radius:999px;padding:0 5px;min-width:0;overflow:hidden;text-overflow:ellipsis}'
        + '@media (max-width:599px){#sgModal .sg-watch .sg-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}#sgModal .sg-watch .sg-st:last-child:nth-child(odd){grid-column:auto}#sgModal .sg-watch .sg-st{padding:4px 5px;border-radius:10px;gap:1px}'
        + '#sgModal .sg-watch .sg-st svg,#sgModal .sg-watch .sg-st .bd,#sgModal .sg-watch .sg-st .tk{display:none}#sgModal .sg-watch .sg-st .tp{font-size:.72em;gap:2px}#sgModal .sg-watch .sg-st .pp{flex-wrap:wrap;gap:0 3px}#sgModal .sg-watch .sg-st .pp .pr{font-size:.76em}#sgModal .sg-watch .sg-st .pp .d{font-size:.66em}}'
        + '@media (min-width:900px) and (pointer:fine){#sgModal .sg-wgrid{display:grid;grid-template-columns:minmax(0,1fr) 300px;grid-template-areas:"hd hd" "bd bt";align-items:start;gap:12px}'
        + '#sgModal .sg-whd{grid-area:hd}#sgModal .sg-wbd{grid-area:bd}#sgModal .sg-wgrid>.sg-booth{grid-area:bt;position:sticky;top:0}'
        + '#sgModal .sg-pf{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px}#sgModal .sg-pf .sg-lab{grid-column:1/-1}#sgModal .sg-whd .sg-rank{grid-template-columns:repeat(5,minmax(0,1fr))}}'
        + '@media (min-width:1200px) and (pointer:fine){@supports selector(:has(a)){:root #sgModal .modal-content:has(.sg-watch){max-width:1180px}}}'
        // V101.554 (owner 2026-12-18 "ดูเกมเดินไปพร้อมอ่านคำใบ้"): a wide PC Watch docks the 📜 sheet as a third column and the match goes on.
        // The docked sheet is redrawn with every bot move, so the new-word glow stays still there (a restarting fade would blink).
        + '#sgModal #sg-whints.on{border-color:#fbbf24;color:#fbbf24}'
        // the Watch result on a PC: the booth's closing lines and 📊 Match analysis sit side by side (they were two full-width boxes, half empty)
        + '#sgModal .sg-wsum{display:flex;flex-direction:column;gap:10px;min-width:0}@media (min-width:900px) and (pointer:fine){#sgModal .sg-wsum{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}}'
        + '@media ' + DOCK + '{@supports selector(:has(a)){:root #sgModal .modal-content:has(.sg-wgrid.dk){max-width:1500px}}'
        + '#sgModal .sg-wgrid.dk{grid-template-columns:minmax(0,1fr) 300px 320px;grid-template-areas:"hd hd hd" "bd bt sh"}#sgModal .sg-wgrid.dk>.sg-sheet{grid-area:sh}#sgModal .sg-wgrid.dk>.sg-wbd{position:sticky;top:0}#sgModal .sg-wgrid.dk .sg-new{animation:none}}';

    var K = GameKit.create({
        key: 'sg', game: 'signal', name: 'Signal Market', icon: '📈', th: 'ซิกแนล มาร์เก็ต · ตลาดหุ้นกฎลับ', ko: '시그널 마켓 · 숨은 규칙 주식 시장',
        theme: { bg: '#0c211b', card: '#123229', line: '#1f5244', accent: '#0d9488', hi: '#2dd4bf', title: '#fde68a', text: '#e2e8f0', soft: '#9fd8c8', mute: '#6ea295', ink: '#ecfdf5' },
        rule: ['7 stocks · each follows a hidden rule · prices move at the round close<br>hints at 25 · 50 · 75% · richest at the end wins',
            'หุ้นเจ็ดตัว แต่ละตัวมีกฎลับ ราคาขยับตอนปิดรอบ · มีคำใบ้สามช่วง จบเกมใครรวยสุดชนะ', '주식 7개 · 숨은 규칙 · 라운드 마감에 가격 변동 · 힌트 3번 · 가장 부자가 승리'],
        tour: [['ตลาดหุ้นเจ็ดตัว เลือกเล่นสิบสองถึงยี่สิบสี่รอบ รอบละยี่สิบห้าวินาทีนะคะ', 'A market of 7 stocks · 12–24 rounds · 25 s each', '주식 7개 · 12–24라운드 · 라운드당 25초'],
            ['เริ่มด้วยเหรียญห้าร้อย ซื้อและขายได้ตลอดรอบค่ะ', 'Start with 500 🪙 · buy and sell any time during the round', '500 🪙로 시작 · 라운드 중 자유롭게 사고팔기'],
            ['ราคาขยับตอนปิดรอบเท่านั้น หุ้นแต่ละตัวทำตามกฎลับของตัวเองนะคะ', 'Prices move only at the round close · each stock follows its own hidden rule', '가격은 마감에만 · 종목마다 숨은 규칙'],
            ['มีคำใบ้ตอนหนึ่งส่วนสี่ ครึ่งทาง และสามส่วนสี่ของเกม ค่อยๆ เผยกฎทีละคำค่ะ', 'Hints at 25 · 50 · 75% of the game fill the rule in word by word', '게임의 25·50·75%에 힌트가 단어씩 공개'],   // V101.475 owner "ยังมีคำว่า คืน?" — no night wording (เล่นกลางวันได้); the t4 voice matches (owner-approved re-record, copied in — never regenerate)
            ['กดส่องได้สองครั้งต่อเกม เห็นคำใบ้ถัดไปของหุ้นหนึ่งตัวก่อนเวลานะคะ', '🔍 Peek twice a game · see one stock’s next hint early', '🔍 게임당 2번 · 한 종목의 다음 힌트를 먼저'],   // V101.474 owner: the Peek quota reads "per game" (อาจเล่นกลางวัน); the t5 voice matches (owner-approved re-record, copied in — never regenerate)
            ['กดพักได้ไม่จำกัด นาฬิกา บอท และราคาจะหยุดรอ แต่ซื้อขายไม่ได้ระหว่างพักค่ะ', '⏸ Pause any time · the clock, the bots and the prices wait (no trading while paused)', '⏸ 언제든 일시정지 · 시계·봇·가격이 멈춰요'],
            ['จบเกมใครรวยสุดชนะ นับเงินสดรวมหุ้นคูณราคาปิดนะคะ', 'Richest at the end wins · cash + shares × the closing price', '마지막에 가장 부자가 승리 · 현금 + 주식×종가']],   // V101.475: the t7 voice matches (owner-approved re-record, copied in — never regenerate)
        voice: 'signal-voice/t', music: 'assets/sounds/signal-bgm.mp3',
        musicBtn: true,   // V101.474 (owner "ควรมีปุ่มให้ปิด BGM ของเกมได้ด้วย"): the kit's 🎵 BGM-only toggle in the header (kept as sgMusic); 🔊 still rules cues + voices
        seats: [4, 10], seat: 4, level: 2, turn: SEC, unit: 'round',   // owner 2026-12-05: up to 10 players
        bots: [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102'], ['Bear', '1111111'], ['Duck', '0000000'],
            ['Hen', '2103012'], ['Frog', '0312120'], ['Mole', '3021201'], ['Swan', '1203021']],   // 9 bots = a full table of 10
        cues: { trade: [[620, .04]], bell: [[880, .07], [1100, .1]], up: [[523, .06], [659, .09]], down: [[392, .08], [330, .12]] },
        css: CSS,
        note: function (K) { return '<div class="sg-note" id="sg-clock" title="' + K.tt('', 'รอบละ 25 วินาที · ราคาขยับตอนปิดรอบ · ⏸ พักได้ไม่จำกัด', '라운드당 25초 · 마감에 가격 변동 · ⏸ 무제한') + '">⏱ 25 s a round · prices move at the close · ⏸ pause any time</div>'; },
        lobby: function (K) { return roundPick() + watchPick() + bigTip(); },
        /** V101.529 👀 Watch bots sits left of ▸ Start (the kit's gorow) */
        startWith: function (K) { return '<button type="button" class="sg-go sg-wbtn" id="sg-watch" onclick="SG.watch()" title="' + K.tt('Watch a table of bots with the commentary team — no points, nothing saved', 'ดูบอทแข่งกันพร้อมทีมบรรยาย ไม่ได้แต้ม ไม่บันทึกอะไร', '봇 경기 관전 + 해설 · 점수 없음, 저장 없음') + '">👀 Watch bots</button>'; },
        reset: function () { stopTick(); wStop(); vStop(); g = null; ui = null; },   // V101.531 V6 ⬅ Lobby stops the voice
        onClose: function () { stopTick(); wStop(); vStop(); pStop(); if (window.SGAnim) SGAnim.stop(true); demo = null; },
        /** V101.471 the first open (the kit gates on sgAnimSeen) and ❓ show the step tutorial (signal-anim.js) */
        tutorial: function () { return !!(window.SGAnim && SGAnim.start()); },
        after: function () { if (demo && demo.after) demo.after(); },
        start: function (K, seed) {
            stopTick(); wStop(); vStop(); vc.last = {}; vc.heard = {}; vc.log = [];
            var watch = wantWatch; wantWatch = false;   // V101.529: SG.watch() → a watch match; ↻ Play again / ▸ Start → play
            var ps = watch ? watchPlayers(K, seed) : K.players();
            g = R().create(ps, rounds(), seed);
            ui = { id: K.newId(), phase: 'trade', paused: false, sheet: false, rec: false, left: SEC, plan: [], sec: SEC, tickMs: 1000 };
            if (watch) {
                ui.watch = true; ui.speed = wSpeed(); ui.tickMs = 1000 / ui.speed; ui.wait = 0;
                ui.px = ps.map(function (p) { return p.px; });
                ui.booth = C().create(g, (seed ^ 0x2545F491) >>> 0); ui.say = { pbp: null, ana: null }; ui.last = ''; ui.q = []; ui.log = [];
                wSay(C().startLines(ui.booth, g)); wPump();
            }
            beginRound();
        },
        view: function (K) { return demo ? demo.html() : !g ? '' : ui.phase === 'end' ? endHtml() :ui.watch ? watchHtml() : playHtml(); },
        log: function (K) { if (demo || !g || ui.watch) return null; var w = won(); return { id: ui.id, n: g.r, done: ui.phase === 'end', mode: K.mode() + '-r' + g.R, win: g.over ? (w ? 'w' : 'l') : null, score: String(R().wealth(g)[0]), res: resCodes() }; }
    });
    var esc = K.esc;
    function won() { return !!(g && g.over && g.over.win.indexOf(0) >= 0); }
    // V101.473 C4: how long the pause has run, live on the thin bar ("· 01:23") — a half-second ticker, nothing else moves
    var pT = null;
    function mmss(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); }
    function pDraw() { var e = document.getElementById('sg-ptime'); if (e && ui && ui.paused && ui.pz) e.textContent = mmss(Date.now() - ui.pz); }
    function pStart() { pStop(); pT = setInterval(pDraw, 500); }
    function pStop() { if (pT) { clearInterval(pT); pT = null; } }
    function rounds() { var v = +K.get(ROUNDS_KEY); return R().ROUNDS.indexOf(v) >= 0 ? v : 12; }
    function stocks() { return R().STOCKS; }
    /** rule 38: res = my final place + the rules I cracked early (a 🔍 at the last reveal shows one in full before the end) */
    function cracked() { return g.peekAt[0].filter(function (x) { return x >= 5; }).length; }   // V101.472: in-full = level 5
    function resCodes() { var w = R().wealth(g); return ['p' + R().places(w)[0], 'c' + cracked()]; }

    // ---- the lobby's rounds chips (rule 1: 12 · 16 · 20 · 24, kept as sgRounds) ---------------------------------------------------
    function roundPick() {
        return '<div class="sg-lab" title="' + K.tt('Rounds in a game', 'จำนวนรอบต่อเกม', '라운드 수') + '">Rounds</div><div class="sg-pick" role="group" aria-label="Rounds">'
            + R().ROUNDS.map(function (n) { return '<button type="button" id="sg-r' + n + '" class="' + (rounds() === n ? 'on' : '') + '" aria-pressed="' + (rounds() === n) + '" onclick="SG.rounds(' + n + ')">' + n + '<small>rounds</small></button>'; }).join('') + '</div>';
    }
    /** owner 2026-12-05: at 7+ seats a one-line tip — a big table reads better on an iPad or a PC browser (hidden below 7) */
    function bigTip() {
        var n = parseInt(K.mode(), 10) || 4;
        return n >= 7 ? '<div class="sg-bigtip" id="sg-bigtip" title="' + K.tt('', 'ผู้เล่น 7 คนขึ้นไป แนะนำ iPad หรือเบราว์เซอร์บนคอมพิวเตอร์', '7명 이상은 iPad나 PC 브라우저 권장') + '">👥 7+ players · best on an iPad or a PC browser</div>' : '';
    }

    // ---- V101.529 👀 watch mode: the table, the speed, the booth ---------------------------------------------------------------------
    function wMixed() { return K.get(WMIX_KEY) === '1'; }
    function wSpeed() { var v = +K.get(WSPEED_KEY); return [1, 2, 4].indexOf(v) >= 0 ? v : 1; }
    /** W2 the lobby row: 🥄 As picked (every bot at the 🥄 level above) or 🎲 Mixed (Easy + Medium + Hard at one table) */
    function watchPick() {
        var m = wMixed();
        return '<div class="sg-lab" title="' + K.tt('Bot levels when you watch', 'ระดับบอทตอนดูบอทแข่ง', '관전할 때 봇 난이도') + '">👀 Watch · bot levels</div><div class="sg-pick" role="group" aria-label="Watch bot levels">'
            + '<button type="button" id="sg-wm0" class="' + (m ? '' : 'on') + '" aria-pressed="' + !m + '" onclick="SG.wmix(0)" title="' + K.tt('Every bot at the level picked above', 'บอททุกตัวระดับเดียวกับที่เลือกด้านบน', '모든 봇이 위에서 고른 난이도') + '">🥄 As picked<small>one level</small></button>'
            + '<button type="button" id="sg-wm1" class="' + (m ? 'on' : '') + '" aria-pressed="' + m + '" onclick="SG.wmix(1)" title="' + K.tt('Easy, Medium and Hard bots at one table', 'บอทง่าย กลาง ยาก ปนกันในโต๊ะเดียว', '쉬움·보통·어려움 봇이 한 테이블에') + '">🎲 Mixed<small>easy · mid · hard</small></button></div>';
    }
    /** W1 every seat a bot: the 9 play bots + Yak, levels as picked or 🎲 mixed (its own seeded draw — g's stream untouched) */
    function watchPlayers(K, seed) {
        var n = K.cfg.n, B = (K.spec.bots || []).concat(WATCH_BOTS), mix = wMixed() ? C().mixLevels(n, R().rng((seed ^ 0x9E3779B9) >>> 0)) : null, ps = [];
        for (var s = 0; s < n; s++) ps.push({ id: 'bot' + s, name: B[s % B.length][0], px: B[s % B.length][1], bot: true, level: mix ? mix[s] : K.cfg.lv });
        return ps;
    }
    /** the seat's name / face — a watch table has no "You" (seat 1 is a bot) */
    function nm(s) { return ui && ui.watch ? esc(g.players[s].name) : K.name(s, g.players); }
    function fc(s, sz) {
        if (!(ui && ui.watch)) return K.face(s, sz, g.players);
        var PA = window.PixelAvatar, px = ui.px && ui.px[s];
        try { if (PA && px && PA.ok(px)) return PA.face(px, sz, 'sg-av'); } catch (e) { /* the letter below */ }
        return '<span class="sg-av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc(g.players[s].name.charAt(0)) + '</span>';
    }
    /** C5 the booth queue: lines wait their turn (V101.543 ≤ 8 waiting, the oldest D1 trade line drops first); an empty booth speaks at once */
    function wSay(lines) {
        if (!ui || !lines || !lines.length) return;
        ui.q = C().sayQueue(ui.q, lines);
        if (!ui.say.pbp && !ui.say.ana) wShow();
    }
    /** one line onto the booth — held while paused / the sheet is open / ❓ (W5). V101.588 V4: at 1x a voiced line waits until the
     *  line being read has finished (≤ VOICE_HOLD), so the text on screen and the voice stay together; 2x / 4x never wait */
    function wShow() {
        if (!ui || !ui.watch || demo || frozen() || !ui.q.length) return;
        if ((ui.speed || 1) < 2 && (vc.on || vc.q.length) && sndOk() && C().voiced(ui.q[0].key, 1) && Date.now() - vc.since < VOICE_HOLD) return;   // V101.588 V4 only 1x waits; 2x / 4x never hold the text
        var ln = ui.q.shift();
        ui.say[ln.who] = ln; ui.last = ln.who; ui.log.push(ln); if (ui.log.length > 240) ui.log.shift();   // V101.543 the D1 trade lines make the log longer
        vSay(ln);   // V101.531 V2 / V3 the line's clip joins the voice queue as the line shows (V4: the text never waits for it)
        var e = document.getElementById('sg-booth');
        if (e) e.innerHTML = sayHtml('pbp') + sayHtml('ana');
    }
    /** W6 the booth's pace follows the speed: a line every 2.6 s at 1x (≥ 0.9 s at 4x) */
    function wPump() { if (pump) clearInterval(pump); pump = setInterval(wShow, Math.max(900, Math.round(2600 / ((ui && ui.speed) || 1)))); }
    function wStop() { if (pump) { clearInterval(pump); pump = null; } }

    // ---- V101.531 🔊 the voiced booth (docs/features/signal-watch.md V1–V8) · V101.588 every line read aloud ------------------
    // ONE reused <audio> (V8: the 👀 Watch bots tap unlocks it, so iPhone / LINE plays the clips that follow). A line's clip joins
    // when the line shows (V2 / V3 signal-commentary.js clipFor = the line's Thai pieces), ≤ 2 wait (V4 voiceQueue); its pieces
    // play back to back (onended → the next piece); a 0.4 s watcher holds it while frozen (V6), stops it on 🔇 (V7) and starts
    // the next; the music ducks under it (K.duck). vStop() on ⬅ Lobby / ✕ / a new match / hidden page.
    function sndOk() { return !K.soundOn || K.soundOn(); }
    var VOICE_HOLD = 30000;   // V101.588 one limit for V4 + V10: the longest line (a 10-bot recap) reads in about 24 s; a voice stuck longer than this holds nothing
    var vc = { el: null, on: false, q: [], last: {}, heard: {}, log: [], unlock: null, timer: null, cur: null, pi: 0, since: 0 };
    function vUrl(c, k) { return C().VOICE_DIR + c.v + '/' + c.parts[k] + '.mp3'; }
    function vAudio() { if (!vc.el && typeof Audio !== 'undefined') { try { vc.el = new Audio(); vc.el.preload = 'auto'; } catch (e) { vc.el = null; } } return vc.el; }
    /** V8 inside the 👀 tap: play the reused element once, muted, so later clips may start without a tap */
    function vUnlock() {
        var el = vAudio(); if (!el) return;
        var u = vc.unlock = {};
        try { el.muted = true; el.src = C().VOICE_DIR + 'M/' + C().pieceId('ครับ') + '.mp3'; var p = el.play(); var fin = function () { if (vc.unlock === u) { vc.unlock = null; try { el.pause(); } catch (e) { } } el.muted = false; }; if (p && p.then) p.then(fin, fin); else fin(); } catch (e) { el.muted = false; }
    }
    function vDone() { if (!vc.on) return; vc.on = false; vc.cur = null; K.duck(false); vNext(); if (ui && ui.watch) wShow(); }   // the queued clip starts first (fresh vc.since), then the next text may show
    /** the next piece of the line being read; after its last piece the line is done */
    function vPiece() {
        var el = vc.el, c = vc.cur; if (!el || !c) return vDone();
        if (vc.pi >= c.parts.length) return vDone();
        var url = vUrl(c, vc.pi);
        try { el.src = url; var p = el.play(); if (p && p.catch) p.catch(function (e) { if (vPaused(e)) return; if (vc.cur === c && el.src.indexOf(c.parts[vc.pi]) >= 0) vDone(); }); } catch (e) { vDone(); }
        if (vc.pi + 1 < c.parts.length) vWarm(vUrl(c, vc.pi + 1));
    }
    /** a play() refused because ⏸ / 📜 / ❓ paused it while loading: the line stays, the watcher plays it again on ▶ */
    function vPaused(e) { return frozen() || !!(e && e.name === 'AbortError'); }
    /** fetch a piece ahead so it starts without a gap (the browser cache serves the <audio>) */
    function vWarm(url) { try { if (window.fetch && location.protocol !== 'file:') fetch(url).catch(function () { }); } catch (e) { } }
    function vNext() {
        if (!ui || !ui.watch || vc.on || !vc.q.length || !sndOk() || frozen()) return vArm();
        var el = vAudio(), c = vc.q.shift(); if (!el) { vc.q = []; return; }
        vc.unlock = null; el.muted = false;
        el.onended = function () { if (vc.cur !== c) return; vc.pi++; vPiece(); };
        el.onerror = function () { if (vc.cur === c) vDone(); };   // V8 a piece that fails ends the line, nothing waits on it
        vc.cur = c; vc.pi = 0; vc.on = true; vc.since = Date.now(); K.duck(true); vc.log.push(c.id); if (vc.log.length > 600) vc.log.shift();
        vPiece();
        vArm();
    }
    /** the watcher: V7 🔇 stops at once · V6 ⏸ / 📜 / ❓ hold the clip, ▶ goes on · then the next clip */
    function vTick() {
        if (!sndOk()) return vStop();
        var el = vc.el;
        if (vc.on && el) {
            if (frozen()) { if (!el.paused) try { el.pause(); } catch (e) { } vc.since = Date.now(); }
            else if (Date.now() - vc.since >= VOICE_HOLD) { try { el.pause(); } catch (e) { } vDone(); }   // V8 a stuck <audio> (no ended / error) ends its line, the next lines still play
            else if (el.paused) { try { var p = el.play(); if (p && p.catch) p.catch(function (e) { if (!vPaused(e)) vDone(); }); } catch (e) { vDone(); } }
        }
        if (!vc.on) vNext();
        if (!vc.on && !vc.q.length && vc.timer) { clearInterval(vc.timer); vc.timer = null; }
    }
    function vArm() { if (!vc.timer && (vc.on || vc.q.length)) vc.timer = setInterval(vTick, 400); }
    /** a shown booth line → its clip in the queue (V1 watch only · V7 nothing queues while 🔇) */
    function vSay(ln) {
        if (!ui || !ui.watch || demo || !sndOk()) return;
        var c = C().clipFor(vc.last, ln, ui.speed || 1, null, vc.heard);
        if (c && c.parts.length) vWarm(vUrl(c, 0));
        vc.q = C().voiceQueue(vc.q, c);
        vNext();
    }
    function vStop() {
        vc.q = []; vc.unlock = null;
        if (vc.timer) { clearInterval(vc.timer); vc.timer = null; }
        if (vc.el) { vc.el.onended = null; vc.el.onerror = null; try { vc.el.pause(); } catch (e) { } }
        vc.cur = null;
        if (vc.on) { vc.on = false; K.duck(false); }
    }
    if (document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.hidden) vStop(); });

    // ---- the night's own loop: ONE clock the ⏸ / ❓ / 📜 all freeze (rule 46) -----------------------------------------------------
    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
    function frozen() { return !ui || ui.paused || ui.sheet || K.touring(); }
    /** V101.588 V10 at 1x the match waits for the booth: while a line is still waiting or being read (the voice on), the clock,
     *  the bots and the prices hold, so every line is shown and read (a whole line takes 3–14 s; a round has 31 s). 2x / 4x and
     *  🔇 never wait. A voice that hangs > VOICE_HOLD no longer holds anything. */
    function boothBusy() {
        if (!ui || !ui.watch || (ui.speed || 1) >= 2 || !sndOk()) return false;
        return ui.q.length > 0 || ((vc.on || vc.q.length > 0) && Date.now() - vc.since < VOICE_HOLD);
    }
    function beginRound() {
        ui.phase = 'trade'; ui.left = ui.sec;
        // rule 40: each bot acts at its own random moments inside the round (2 moments when the round is long enough)
        ui.plan = [];
        g.players.forEach(function (p, s) { if (p.bot) ui.plan.push({ s: s, at: 1 + Math.floor(Math.random() * Math.max(1, ui.sec - 4)), done: false }); });
        stopTick();
        tick = setInterval(step, ui.tickMs);
        K.render();
    }
    function step() {
        if (demo || !g || !ui || frozen()) return;   // V101.471 the tutorial (❓ mid-night) holds the clock, the bots and the prices
        // V101.529 W4: a watch match runs the close and the break on the same loop (3 game-seconds each, ⏸ / speed apply)
        if (boothBusy()) return drawClock();   // V101.588 V10 the clock waits for the booth (1x)
        if (ui.watch && (ui.phase === 'close' || ui.phase === 'read')) { if (--ui.wait > 0) return; return ui.phase === 'close' ? afterClose() : beginRound(); }
        if (ui.phase !== 'trade') return;
        ui.left--;
        var acted = false;
        ui.plan.forEach(function (p) { if (!p.done && p.at >= ui.left) { p.done = true; botGo(p.s); acted = true; } });
        if (ui.left <= 0) return closeRound();
        if (ui.left <= 5 && !ui.watch) K.cue('tick');
        if (acted) K.render(); else drawClock();
    }
    /** a bot's turn (rule 40); in watch mode the booth books it (C2 a big trade) */
    function botGo(s) {
        var f = function () { R().botTrades(g, s, function () { return R().rand(g); }); };
        if (ui.watch) wSay(C().botAct(ui.booth, g, s, f, R(), true)); else f();   // V101.543 D1 every trade called live, with D2 the why
    }
    function drawClock() {   // V101.473: the ring moves without a re-render
        var f = document.getElementById('sg-rfg'), t = document.getElementById('sg-rtx'), rg = document.getElementById('sg-ring');
        if (f) f.style.strokeDashoffset = (RING_C * (1 - Math.max(0, Math.min(1, ui.left / ui.sec)))).toFixed(1);
        if (t) t.textContent = String(Math.max(0, ui.left));
        if (rg) rg.setAttribute('class', ringCls());
        var ws = document.getElementById('sg-wsec'); if (ws) ws.textContent = wSecTxt();   // V101.535 U1 the row's seconds
    }
    function closeRound() {
        if (!g || ui.phase !== 'trade') return;
        stopTick();
        ui.plan.forEach(function (p) { if (!p.done) { p.done = true; botGo(p.s); } });   // the stragglers still act inside the round
        var before = R().revealLevel(g);
        if (ui.watch) { var w0 = R().wealth(g); ui.rk = { w: w0, pl: R().places(w0) }; }   // V101.543 L1 the rank bar's Δ🪙 + ▲▼ are this close's
        ui.out = R().close(g);
        ui.reveal = R().revealLevel(g) > before;
        ui.phase = 'close';
        K.cue(ui.out.pct.reduce(function (a, b) { return a + b; }, 0) >= 0 ? 'up' : 'down');
        if (ui.watch) {   // V101.529 C2: the booth calls the close (+ a 25/50/75 % hint); W4 the close runs on the loop
            ui.q = ui.q.filter(function (l) { return l.key !== 'trade'; });   // V101.543 C5 the trade lines still waiting drop (M1 counts them)
            wSay(C().closeLines(ui.booth, g, ui.out, ui.reveal ? 25 * (R().revealLevel(g) - 1) : 0, R()));
            ui.wait = WAIT; tick = setInterval(step, ui.tickMs);
        } else K.later(afterClose, MS.close);
        K.render();
    }
    function afterClose() {
        if (!g || ui.phase !== 'close') return;
        if (g.over && ui.watch) {   // V101.529 N1 / N2: the watch end records nothing (no K.record, log() stays null)
            stopTick(); wStop(); ui.phase = 'end'; ui.q = [];
            vc.q = vc.q.filter(function (c) { return c.end; });   // V101.531 V4 the end clips come next, the round talk still waiting drops
            C().endLines(ui.booth, g, R()).forEach(function (ln) { ui.say[ln.who] = ln; ui.log.push(ln); vSay(ln); }); ui.last = '';
            K.cue('win'); K.render(); return;
        }
        if (ui.watch) { ui.phase = 'read'; ui.wait = WAIT; if (ui.reveal) K.cue('bell'); K.render(); return; }   // W4 no ▶ Next round tap, no sheet popping open
        if (g.over) { ui.phase = 'end'; if (!ui.rec) { ui.rec = true; K.record(won()); K.cue(won() ? 'win' : 'lose'); } K.render(); return; }   // the last close → the result, no button
        // V101.472 owner "หน้าแต่ละก่อนเข้า round ปิดเร็วมาก ควรมีให้กดพร้อมกันว่าผ่านได้ หรือมีเวลาให้อ่าน": a READ BREAK after
        // every close — the clock and the bots stand down, the whole board shows the fresh ▲▼ (trading + 🔍 wait), and the
        // player taps ▶ Next round whenever ready, no time limit. A reveal round (3/6/9…) opens the hint sheet right here;
        // closing it lands back on the read board. (Stage 2 friends rooms: everyone taps "พร้อม" or a shared ~3 min — doc 47–48.)
        ui.phase = 'read';
        if (ui.reveal) { ui.sheet = true; K.cue('bell'); }
        K.render();
    }

    // ---- screens -------------------------------------------------------------------------------------------------------------------
    function v0() { return R().view(g, 0); }
    function spark(histJ, w, h, fired) {
        var hs = histJ, n = hs.length, max = Math.max.apply(null, hs), min = Math.min.apply(null, hs);
        if (max === min) { max += 1; min -= 1; }
        var pt = function (v, i) { return (i / Math.max(1, n - 1) * w).toFixed(1) + ',' + (h - 3 - (v - min) / (max - min) * (h - 6)).toFixed(1); };
        var dots = (fired || []).map(function (r2) { if (r2 >= n) return ''; var xy = pt(hs[r2], r2).split(','); return '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="2.4" fill="#fbbf24"/>'; }).join('');
        return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#2dd4bf" stroke-width="1.6" points="' + hs.map(pt).join(' ') + '"/>' + dots + '</svg>';
    }
    function strip() {
        var v = v0(), hi = Math.max.apply(null, v.wealth), lead = v.wealth.filter(function (x) { return x === hi; }).length === 1;
        // past 6 seats the strip wraps to 2 rows (the wolf.js seat-grid pattern), so 10 players still fit 320 px
        var wrap = g.n > 6 ? ' style="grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:repeat(' + Math.ceil(g.n / 2) + ',minmax(0,1fr))"' : '';
        return '<div class="sg-strip" id="sg-strip"' + wrap + '>' + g.players.map(function (p, s) {
            return '<div class="sg-sc' + (s ? '' : ' me') + '">' + K.face(s, 20, g.players) + K.seatName(s, g.players) + '<b>' + v.wealth[s] + (lead && v.wealth[s] === hi ? '👑' : '') + '</b><span class="pk" id="sg-pk' + s + '" title="' + K.tt('🔍 peeks used (what was seen stays private)', 'ใช้ส่องไปแล้ว เนื้อหาเป็นความลับ', '🔍 사용 공개 · 내용은 비밀') + '">' + (v.peeks[s] ? '🔍' + v.peeks[s] + ' used' : '') + '</span></div>';
        }).join('') + '</div>';
    }
    // V101.473 C2 (mockup ✓): the round clock is a 40 px SVG ring in the head row — teal, yellow under 10 s, red (blinking)
    // under 5 s; paused / read / sheet / tour = a STILL ring with ⏸ in the middle. drawClock() moves it without a re-render.
    var RING_C = 100.5;   // 2π × r16
    function ringCls() { return 'sg-ring' + (frozen() || ui.phase !== 'trade' ? ' hold' + (ui.watch && ui.paused ? ' pz' : '') : ui.left <= 5 ? ' low' : ui.left <= 9 ? ' warn' : ''); }
    function ringHtml() {
        var hold = frozen() || ui.phase !== 'trade', pct = Math.max(0, Math.min(1, ui.left / ui.sec));
        return '<svg class="' + ringCls() + '" id="sg-ring" viewBox="0 0 40 40" role="img" aria-label="Round clock · ' + Math.max(0, ui.left) + ' s">'
            + '<circle class="rbg" cx="20" cy="20" r="16"/>'
            + '<circle class="rfg" id="sg-rfg" cx="20" cy="20" r="16" stroke-dasharray="' + RING_C + '" stroke-dashoffset="' + (RING_C * (1 - pct)).toFixed(1) + '" transform="rotate(-90 20 20)"/>'
            + '<text class="rtx" id="sg-rtx" x="20" y="25" text-anchor="middle">' + (hold ? (ui.watch && ui.paused ? '▶' : ui.watch && !frozen() ? '🔔' : '⏸') : Math.max(0, ui.left)) + '</text></svg>';
    }
    function head() {
        var marks = [1, 2, 3].map(function (k) { return g.R * k / 4; }).join(' · ');
        // V101.472 owner: "น่าจะ lean + inline ได้" — one line: "Round 4 of 12 · 🔔 hints 3 · 6 · 9" (the hint part smaller + fainter);
        // V101.473: the ring clock sits on the same line (left of the text), still one row at 320 px
        // V101.475 owner "Peek 2 มีแสดงที่ทุก card เลย?": the shared quota lives HERE once (· 🔍 ×2) — the card buttons carry no number
        return '<div class="sg-head sg-rh">' + ringHtml() + '<span class="rt"><b id="sg-title">Round ' + Math.min(g.R, g.r + 1) + ' of ' + g.R + '</b> <small id="sg-marks" title="' + K.tt('The hint sheet opens at the close of these rounds', 'ใบคำใบ้เปิดเมื่อจบรอบเหล่านี้', '힌트는 이 라운드 마감에') + '">· 🔔 hints ' + marks + '</small>' + (ui.watch ? '' : ' <small id="sg-pkleft" title="' + K.tt('Peeks left — 2 a game, shared across all stocks', 'สิทธิ์ส่องที่เหลือ เกมละสองครั้ง ใช้กับหุ้นตัวไหนก็ได้', '남은 Peek · 게임당 2번') + '">· 🔍 ×' + v0().peeksLeft + '</small>') + '</span></div>';   // V101.529 W8: no 🔍 quota on a watch table
    }
    function cards() {
        var v = v0(), paused = frozen() || ui.phase === 'read';   // V101.472: the read break shows the board but holds trading + 🔍
        return '<div class="sg-grid" id="sg-grid">' + stocks().map(function (st, j) {
            var p = v.price[j], prev = v.hist.length > 1 ? v.hist[v.hist.length - 2][j] : p, d = p - prev;
            var canBuy = !paused && v.cash >= p, canSell = !paused && v.mine[j] > 0;
            var canPeek = !g.over && v.peeksLeft > 0 && v.hints[j].level <= R().revealLevel(g) && R().revealLevel(g) < 5;   // V101.472: levels run 1–4 + 5 = in full
            return '<div class="sg-st" id="sg-st' + j + '"><div class="tp" title="' + K.tt(st.name + ' · ' + st.tk, st.th) + '"><span aria-hidden="true">' + st.icon + '</span><span class="snm">' + st.name + '</span><span class="tk">· ' + st.tk + '</span></div>'
                + '<div class="pp"><span class="pr" id="sg-price' + j + '">' + p + ' 🪙</span><span class="d ' + (d > 0 ? 'up' : d < 0 ? 'dn' : '') + '">' + (d > 0 ? '▲' + d : d < 0 ? '▼' + -d : '·') + '</span></div>'
                + spark(v.hist.map(function (h2) { return h2[j]; }), 100, 24)
                + '<div class="bd" id="sg-bd' + j + '" title="' + K.tt('Last round: bought / sold · everyone’s shares held', 'รอบที่แล้ว ซื้อ/ขาย · หุ้นที่ทุกคนถือรวมกัน', '지난 라운드 매수/매도 · 전체 보유') + '"><span>last 🛒' + (v.lastBuys ? v.lastBuys[j] : '—') + ' 💸' + (v.lastSells ? v.lastSells[j] : '—') + '</span><span>all ' + v.held[j] + (ui.watch ? '' : ' · me ' + v.mine[j]) + '</span></div>'
                + (ui.watch ? '</div>' : '<div class="tr"><button type="button" class="sl" id="sg-sell' + j + '" onclick="SG.sell(' + j + ')"' + (canSell ? '' : ' disabled') + ' aria-label="Sell 1 ' + st.name + '" title="' + K.tt('Sell 1 share now', 'ขายทันที 1 หุ้น', '지금 1주 매도') + '">− Sell</button><b id="sg-mine' + j + '" title="' + K.tt('Shares I hold', 'หุ้นที่เราถือ', '보유 주식') + '">' + v.mine[j] + '</b><button type="button" id="sg-buy' + j + '" onclick="SG.buy(' + j + ')"' + (canBuy ? '' : ' disabled') + ' aria-label="Buy 1 ' + st.name + '" title="' + K.tt('Buy 1 share now', 'ซื้อทันที 1 หุ้น', '지금 1주 매수') + '">+ Buy</button></div>'
                // V101.475 owner "Peek 2 มีแสดงที่ทุก card เลย?": the quota is ONE shared ×2, so the number left the buttons
                // (7 cards × "·2" read as 2 each) and sits once in the round head; the button is just "🔍 Peek", faded when out
                + '<button type="button" class="pkb' + (v.peeksLeft ? '' : ' out') + '" id="sg-peek' + j + '" onclick="SG.peek(' + j + ')"' + (canPeek && !paused ? '' : ' disabled') + ' title="' + K.tt('See this stock’s next hint early (' + v.peeksLeft + ' of 2 left per game)', 'ดูคำใบ้ถัดไปของหุ้นนี้ก่อนเวลา เหลือ ' + v.peeksLeft + ' จาก 2 ครั้งต่อเกม', '이 종목의 다음 힌트를 먼저 · 게임당 2번') + '">🔍 Peek</button></div>');   // V101.529 watch: the board only (no − / + / 🔍)
        }).join('') + '</div>';
    }
    function tradeHtml() {
        var v = v0();
        // V101.472 owner "เล่นกับ bot ควรมีให้กดหยุดดูกราฟได้": the paused screen keeps the whole board — all 7 cards, graphs and
        // numbers stay readable (trading faded + disabled, rule 46 unchanged underneath); the big Paused panel became a thin
        // sticky bar over the acts row, and 📜 still opens the hint sheet for thinking (reading, not trading).
        if (ui.paused) return head() + cards()
            + '<div class="sg-cash" id="sg-cash">🪙 ' + v.cash + '<small>cash · wealth ' + v.wealth[0] + '</small></div>'
            + '<div class="sg-pbar" id="sg-paused"><span title="' + K.tt('No trading — the clock, the bots and the prices wait', 'พัก นาฬิกา บอท และราคาหยุดรอ ซื้อขายไม่ได้', '일시정지 · 거래 불가') + '">⏸ Paused · no trading · tap ▶ to go on · <u class="pt" id="sg-ptime">' + mmss(Date.now() - (ui.pz || Date.now())) + '</u></span>'
            + '<button type="button" id="sg-hints" onclick="SG.hints()" title="' + K.tt('My hint sheet — reading while paused', 'เปิดใบคำใบ้อ่านระหว่างพัก', '힌트 시트') + '">📜</button>'
            + '<button type="button" class="rs" id="sg-pause" onclick="SG.pause()" aria-pressed="true">▶ Resume</button></div>';
        return head() + cards()
            + '<div class="sg-cash" id="sg-cash">🪙 ' + v.cash + '<small>cash · wealth ' + v.wealth[0] + '</small></div>'
            + '<div class="sg-line" id="sg-line">' + (v.lastBuys ? 'Prices move at the close · the board shows last round’s trades' : 'Round 1 · trade — the rules wake at the first close') + '</div>'
            + '<div class="sg-acts"><button type="button" id="sg-pause" onclick="SG.pause()" aria-pressed="false" title="' + K.tt('Pause — the clock, the bots and the prices freeze', 'พัก นาฬิกา บอท และราคาหยุด', '일시정지') + '">⏸ Pause</button>'
            + '<button type="button" id="sg-hints" onclick="SG.hints()" title="' + K.tt('My hint sheet (reading pauses the clock)', 'ใบคำใบ้ของฉัน เปิดอ่านแล้วเวลาหยุด', '힌트 시트 · 읽는 동안 멈춤') + '">📜 Hints</button></div>';
    }
    function readHtml() {
        // V101.472 the read break after a close (owner: "ควรมีให้กดพร้อมกันว่าผ่านได้ หรือมีเวลาให้อ่าน"): the whole board with
        // the fresh ▲▼ stays readable as long as the player likes; − / + / 🔍 wait (cards() fades them); ▶ Next round goes on.
        var v = v0(), rn = ui.out ? ui.out.round : g.r;
        return head() + cards()
            + '<div class="sg-cash" id="sg-cash">🪙 ' + v.cash + '<small>cash · wealth ' + v.wealth[0] + '</small></div>'
            + '<div class="sg-pbar" id="sg-read"><span title="' + K.tt('Read the close — the clock and the bots wait, no time limit', 'อ่านผลปิดรอบได้ตามสบาย นาฬิกาและบอทหยุดรอ', '마감 결과를 천천히 읽기 · 시간 무제한') + '">Round ' + rn + ' closed · read the board</span>'
            + '<button type="button" id="sg-hints" onclick="SG.hints()" title="' + K.tt('My hint sheet', 'ใบคำใบ้ของฉัน', '힌트 시트') + '">📜</button>'
            + '<button type="button" class="rs" id="sg-go" onclick="SG.go()">▶ Next round</button></div>';
    }
    function sheetHtml(cont) {
        var v = v0();
        // V101.473 C3 (mockup ✓): the words the LATEST piece opened glow pale yellow for ~2 s (reduced motion: a still
        // highlight), and each stock carries a small 🔍 right on the sheet — the same peek as the card button, same
        // conditions (so it waits while paused / in the read break, exactly like the cards).
        return '<div class="sg-sheet" id="sg-sheet"><div class="sg-head"><b>' + (cont ? '🔔 Hint sheet · the next piece opens' : ui.watch ? '📜 Hint sheet · the shared hints' : '📜 My hint sheet') + '</b><small>every stock’s rule · piece 1 from the deal · ▢▢▢ keeps the word count</small></div>'
            + stocks().map(function (st, j) {
                var lv = v.hints[j].level, cur = v.hints[j].text.split(' '), prv = R().hintText(g, 0, j, lv - 1).split(' ');
                var txt = cur.map(function (w2, i) { return w2 !== '▢▢▢' && prv[i] === '▢▢▢' ? '<mark class="sg-new">' + esc(w2) + '</mark>' : esc(w2); }).join(' ');
                var canPeek = !ui.watch && !g.over && v.peeksLeft > 0 && lv <= R().revealLevel(g) && R().revealLevel(g) < 5 && ui.phase === 'trade' && !ui.paused;   // V101.529 W8
                return '<div class="sg-hint" id="sg-hint' + j + '"><b><span aria-hidden="true">' + st.icon + '</span>' + st.name
                    + '<button type="button" class="pkb sm" id="sg-speek' + j + '" onclick="SG.peek(' + j + ')"' + (canPeek ? '' : ' disabled') + ' aria-label="Peek ' + st.name + '" title="' + K.tt('See this stock’s next hint early (' + v.peeksLeft + ' of 2 left per game)', 'ดูคำใบ้ถัดไปของหุ้นนี้ก่อนเวลา เหลือ ' + v.peeksLeft + ' จาก 2 ครั้งต่อเกม', '이 종목의 다음 힌트를 먼저 · 게임당 2번') + '">🔍</button>'
                    + '<span class="lv">' + (lv >= 5 ? 'in full' : 'piece ' + lv + '/4') + '</span></b><small>' + txt + '</small>' + (v.hints[j].th ? '<small class="tth">' + esc(v.hints[j].th) + '</small>' : '') + '</div>';   // V101.475: Thai appears only at "in full" (a translation earlier would leak the ▢▢▢ words)
            }).join('')
            + '<button type="button" class="sg-go" id="sg-cont" onclick="SG.' + (cont ? 'go()' : 'sheetEnd()') + '">' + (cont ? '▸ Round ' + (g.r + 1) : ui.dock ? '✕ Close hints' : '▸ Back to the market') + '</button></div>';
    }
    function closeHtml() {
        var o = ui.out;
        return '<div class="sg-head"><b id="sg-ctitle">Round ' + o.round + ' · the close</b><small>each stock moved by its hidden rule</small></div><div class="sg-close" id="sg-close">'
            + stocks().map(function (st, j) {
                var d = o.to[j] - o.from[j];
                return '<div class="sg-mv"><span aria-hidden="true">' + st.icon + '</span>' + st.name + '<small>' + o.from[j] + ' → ' + o.to[j] + ' 🪙</small><span class="pc ' + (d > 0 ? 'up' : d < 0 ? 'dn' : '') + '">' + (d > 0 ? '▲ +' : d < 0 ? '▼ −' : '· ') + Math.abs(d) + '</span></div>';
            }).join('') + '</div>' + strip();
    }
    // V101.473 C1 (mockup ✓, PC ≥ 1200 px + mouse only): a fixed ~260 px left panel — the wealth RANKINGS top-down for every
    // seat (face · name · wealth, You highlighted, 👑 on a sole leader) + a big MY CASH box under them; the board takes the
    // right side and the top wealth strip hides (no double). 900–1199 px keeps the V101.472 wide layout; phones/iPads as is.
    function sideHtml() {
        var v = v0(), hi = Math.max.apply(null, v.wealth), lead = v.wealth.filter(function (x) { return x === hi; }).length === 1;
        var ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return v.wealth[b] - v.wealth[a] || a - b; });
        return '<div class="sg-rank" id="sg-rank"><div class="sg-lab" title="' + K.tt('Everyone’s total wealth, best first', 'ทรัพย์สินรวมของทุกคน เรียงจากมากไปน้อย', '전원의 재산 순위') + '">Wealth rankings</div>'
            + ord.map(function (s, i) {
                return '<div class="sg-rk' + (s === 0 ? ' me' : '') + '"><em>' + (i + 1) + '</em>' + K.face(s, 22, g.players) + '<span class="nm">' + K.name(s, g.players) + '</span><span class="pk">' + (v.peeks[s] ? '🔍' + v.peeks[s] : '') + '</span><b>' + v.wealth[s] + (lead && v.wealth[s] === hi ? '👑' : '') + '</b></div>';
            }).join('') + '</div>'
            + '<div class="sg-mycash" id="sg-mycash"><small>MY CASH</small><b>🪙 ' + v.cash + '</b></div>';
    }
    function playHtml() {
        var body = ui.sheet ? sheetHtml(false) : ui.phase === 'close' ? closeHtml() : ui.phase === 'read' ? readHtml() : tradeHtml();   // V101.472: the 'hint' phase became the read break (sheet open)
        return '<div class="sg sg-play">' + K.top('📈 Signal Market')
            + '<div class="sg-wrap"><aside class="sg-side" id="sg-side" aria-label="Wealth rankings">' + sideHtml() + '</aside>'
            + '<div class="sg-main">' + (ui.sheet ? '' : strip()) + body + '</div></div></div>';
    }

    // ---- the end (rules 12, 36–37): podium + the 7 drawn rules on the graphs ------------------------------------------------------
    function endHtml() {
        var v = v0(), w = v.wealth, pl = R().places(w), win = v.over.win, me = !ui.watch && won();
        var ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        var col = function (pos) { var ss = ord.filter(function (s) { return pl[s] === pos; }); return '<div class="p' + pos + '">' + ss.map(function (s) { return fc(s, 26) + '<span class="nm">' + nm(s) + '</span><b>' + w[s] + '</b>'; }).join('') + '<div class="blk">' + ['🥇', '🥈', '🥉'][pos - 1] + '</div></div>'; };
        var who = win.length > 1 ? '🤝 ' + win.map(function (s) { return nm(s); }).join(' · ') + ' share the win' : me ? '🏆 You win the game' : (ui.watch ? '🏆 ' : '') + nm(win[0]) + ' wins the game';
        // V101.474 owner "พยายาม lean เพื่อลด scroll down": one head line (like the round head) + the 7 graphs in a tight stack
        // (2-up on a PC ≥ 900 px, the CSS above); the graphs shrank 46 → 36 px — the 🟡 fired dots still read.
        var reveal = '<div class="sg-head sg-rh"><b>The 7 rules revealed</b><small title="' + K.tt('🟡 = the rounds the rule fired · the other 15 in the pool stay sealed', 'จุดเหลือง = รอบที่กฎทำงาน · อีก 15 กฎในคลังไม่ถูกเฉลย', '🟡 = 규칙이 발동한 라운드 · 나머지 15개는 비공개') + '">· 🟡 fired · 15 sealed</small></div>'
            + '<div class="sg-ruls" id="sg-ruls">' + v.over.rules.map(function (x, j) {
                return '<div class="sg-rul" id="sg-rul' + j + '"><b><span aria-hidden="true">' + stocks()[j].icon + '</span>' + stocks()[j].name + ' · ' + x.icon + ' ' + esc(x.name) + '<span class="fi">fired ' + x.fired.length + '×</span></b>'
                    + spark(v.hist.map(function (h2) { return h2[j]; }), 100, 36, x.fired) + '<small>' + esc(x.text) + '</small>' + (x.th ? '<small class="tth">' + esc(x.th) + '</small>' : '') + '</div>';   // V101.475 owner "เพิ่ม version คำใบ้ภาษาไทยด้วย"
            }).join('') + '</div>';
        var pod = '<div class="sg-pod" id="sg-pod">' + col(2) + col(1) + col(3) + '</div>';
        if (ui.watch) return wEndHtml(pod, who, reveal);   // V101.529: no You / 🧩 / 📤, no 🏆 Top 5, no ↻ Play again
        // V101.473 C5 → V101.474 lean: the verdict · my place · 🧩 n/7 (res c — 🔍 at level 5 = read in full early) · 📤 Share
        // all on ONE bar under the podium; the share text itself is unchanged (plain text, no other names, no links).
        var n = cracked();
        var fin = '<div class="sg-res' + (me ? ' win' : '') + '" id="sg-final"><span class="ln">' + who
            + ' · <span id="sg-mine">You ' + ordinal(pl[0]) + ' · ' + w[0] + ' 🪙</span> · <span id="sg-crack" title="' + K.tt('You cracked ' + n + '/7 rules — ' + (n ? 'read in full before the end with 🔍' : 'a 🔍 after the last reveal shows a rule in full'), 'ถอดกฎได้ ' + n + ' จาก 7 ข้อ', '규칙 ' + n + '/7 해독') + '">🧩 ' + n + '/7</span></span>'
            + '<button type="button" class="sg-share" id="sg-share" onclick="SG.share()" title="' + K.tt('Share my result as plain text — no names, no links', 'แชร์ผลเป็นข้อความล้วน ไม่มีชื่อผู้เล่นอื่น ไม่มีลิงก์', '결과를 텍스트로 공유 · 이름/링크 없음') + '">📤 Share</button></div>';
        return K.endHtml('📈 ' + (me ? 'You win' : 'Result'), pod + fin + reveal);
    }

    // ---- V101.529 👀 the watch screens ------------------------------------------------------------------------------------------------
    /** C1 one voice of the booth: who (icon · name · role, the role in Thai/Korean on hover), the English line, the Thai line
     *  under it, the Korean on hover */
    function sayHtml(who) {
        var c = C().CAST[who], ln = ui.say[who];
        return '<div class="sg-say' + (ui.last === who ? ' now' : '') + '" id="sg-say-' + who + '"><span class="wh" title="' + K.tt(c.role, c.th, c.ko) + '"><span aria-hidden="true">' + c.icon + '</span><b>' + c.name + '</b><small>' + c.role + '</small></span>'
            + (ln ? '<p class="en" lang="en" title="' + esc(ln.ko) + '">' + esc(ln.en) + '</p><small class="tth" lang="th">' + esc(ln.th) + '</small>' : '<p class="en">…</p>') + '</div>';
    }
    function boothHtml() { return '<section class="sg-booth" id="sg-booth" aria-live="polite" aria-label="Commentary">' + sayHtml('pbp') + sayHtml('ana') + '</section>'; }
    /** V101.535 U1 the row's seconds: "12 s" while trading, the close / the break otherwise */
    function wSecTxt() { return '· ' + (ui.phase === 'trade' ? Math.max(0, ui.left) + ' s' : ui.phase === 'close' ? 'close' : ui.phase === 'read' ? 'break' : '') + (boothBusy() ? ' 🎙️' : ''); }   // V101.588 V10 🎙️ = the clock waits for the booth
    /** V101.535 U1 ONE control row: the ring clock IS ⏸ / ▶ (W5) · Round n/R · seconds · the 1x 2x 4x pill (W6) · 📜; paused = ▶ in
     *  a blinking yellow ring, a yellow edge on the row and a small "⏸ Paused" tag (no full-width Pause bar) */
    function wbarHtml() {
        var pz = !!ui.paused;
        return '<div class="sg-wbar' + (pz ? ' pz' : '') + '" id="sg-wbar"><button type="button" id="sg-wpause" class="sg-wring' + (pz ? ' on' : '') + '" onclick="SG.pause()" aria-pressed="' + pz + '" aria-label="' + (pz ? 'Resume' : 'Pause') + '" title="' + K.tt(pz ? 'Resume — the match goes on from the same second' : 'Pause — the clock, the bots, the prices and the commentary wait', pz ? 'เล่นต่อจากวินาทีเดิม' : 'พัก นาฬิกา บอท ราคา และผู้บรรยายหยุดรอ', pz ? '계속 · 같은 초부터' : '일시정지 · 시계·봇·가격·해설 정지') + '">' + ringHtml() + '</button>'
            + '<span class="rt"><b id="sg-title"><span class="rw">Round </span>' + Math.min(g.R, g.r + 1) + '/' + g.R + '</b> <small id="sg-wsec">' + wSecTxt() + '</small>' + (pz ? ' <small class="pzt" id="sg-wpz">⏸ Paused</small>' : '') + '</span>'
            + '<div class="sg-spd" role="group" aria-label="Speed">' + [1, 2, 4].map(function (x) { return '<button type="button" id="sg-sp' + x + '" class="' + (ui.speed === x ? 'on' : '') + '" aria-pressed="' + (ui.speed === x) + '" onclick="SG.speed(' + x + ')" title="' + K.tt('Speed ' + x + 'x', 'ความเร็ว ' + x + ' เท่า', x + '배속') + '">' + x + 'x</button>'; }).join('') + '</div>'
            + '<button type="button" id="sg-whints"' + (ui.dock ? ' class="on"' : '') + ' aria-pressed="' + !!ui.dock + '" onclick="SG.hints()" aria-label="Hint sheet" title="' + (wide()
                ? K.tt('The shared hint sheet — opens beside the board, the match goes on', 'ใบคำใบ้ที่ทุกคนเห็น เปิดข้างกระดาน เกมเดินต่อ', '공유 힌트 시트 · 보드 옆에 열림, 경기 계속')
                : K.tt('The shared hint sheet (reading pauses the match)', 'ใบคำใบ้ที่ทุกคนเห็น เปิดอ่านแล้วเกมหยุด', '공유 힌트 시트 · 읽는 동안 멈춤')) + '">📜</button></div>';
    }
    /** V101.535 U2 the round strip: R dots — done green · current yellow · 🔔 on the hint rounds (25 / 50 / 75 %) */
    function stripHtml() {
        var hint = {}, cur = g.over ? 0 : g.r + 1, h = '';
        [1, 2, 3].forEach(function (k) { hint[g.R * k / 4] = 1; });
        for (var k = 1; k <= g.R; k++) h += '<i class="' + (k <= g.r ? 'd' : k === cur ? 'c' : '') + (hint[k] ? ' h' : '') + '" title="Round ' + k + (hint[k] ? ' · 🔔 hint' : '') + '">' + (hint[k] ? '🔔' : '') + '</i>';
        return '<div class="sg-wstrip" id="sg-wstrip" role="img" aria-label="Round ' + Math.min(g.R, g.r + 1) + ' of ' + g.R + ' · hints at rounds ' + Object.keys(hint).join(', ') + '">' + h + '</div>';
    }
    /** V101.535 M3 a bot's chip: its net trades this round (the close + the break keep the round's book) — 🛒 +q icon · 💸 −q icon */
    function chipOf(s) {
        var b = ui.booth, row = b && (ui.phase === 'trade' ? b.round[s] : b.moves && b.moves[s]);
        if (!row) return '';
        var buy = [], sell = [];
        row.forEach(function (q, j) { if (q) (q > 0 ? buy : sell).push(j); });
        var cut = function (a, sg) { var t = a.slice(0, 3).map(function (j) { return sg + Math.abs(row[j]) + stocks()[j].icon; }).join(' '); return a.length > 3 ? t + '…' : t; };
        return (buy.length ? '🛒' + cut(buy, '+') : '') + (buy.length && sell.length ? ' ' : '') + (sell.length ? '💸' + cut(sell, '\u2212') : '');
    }
    /** W7 every bot's portfolio, richest first: face · name · level, then cash + the shares it holds (place, wealth and the
     *  round's trades live in the rank bar only) */
    function pfHtml() {
        var w = R().wealth(g), p = g.hist[g.hist.length - 1], ld = C().soleLeader(w);
        var ord = g.players.map(function (x, s) { return s; }).sort(function (a, b) { return w[b] - w[a] || a - b; });
        return '<div class="sg-pf" id="sg-pf"><div class="sg-lab" title="' + K.tt('Every bot: cash + shares × price = wealth', 'บอททุกตัว เงินสด + หุ้น × ราคา = ทรัพย์สิน', '모든 봇: 현금 + 주식 × 가격 = 재산') + '">Portfolios</div>' + ord.map(function (s) {
            var lv = LVI[g.players[s].level] || LVI[2];
            var hd = g.hold[s].map(function (q, j) { return q ? '<span title="' + esc(stocks()[j].name) + ' · ' + q + ' × ' + p[j] + ' 🪙">' + stocks()[j].icon + q + '</span>' : ''; }).filter(Boolean).join(' ');
            return '<div class="sg-pfr' + (s === ld ? ' ld' : '') + '" id="sg-pf' + s + '">' + fc(s, 22) + '<span class="nm">' + nm(s) + '<i title="' + lv[1] + '">' + lv[0] + '</i></span>'
                + '<small class="hd">🪙 ' + g.cash[s] + ' cash · ' + (hd || 'no shares') + '</small></div>';
        }).join('') + '</div>';
    }
    function chipHtml(s, was) {
        var c = chipOf(s); ui.chips[s] = c;
        return c ? '<span class="mv' + (c !== was[s] ? ' fl' : '') + '" id="sg-mv' + s + '" title="' + K.tt('This round: bought (🛒) / sold (💸)', 'รอบนี้ ซื้อ (🛒) / ขาย (💸)', '이번 라운드 매수 (🛒) / 매도 (💸)') + '">' + c + '</span> ' : '';
    }
    /** V101.543 L1 the rank bar: every bot richest first — place · face · name · wealth, then the 🪙 change and ▲▼ places of the
     *  last close (ui.rk = wealth + places just before it; trading never changes wealth, so it holds until the next close) + the M3 chip */
    function rankHtml() {
        var w = R().wealth(g), pl = R().places(w), ld = C().soleLeader(w), rk = ui.rk;
        var ord = g.players.map(function (x, s) { return s; }).sort(function (a, b) { return w[b] - w[a] || a - b; });
        var was = ui.chips || {}; ui.chips = {};
        return '<div class="sg-rank" id="sg-rank" aria-label="Ranking">' + ord.map(function (s) {
            var dv = rk ? w[s] - rk.w[s] : 0, mv = rk ? rk.pl[s] - pl[s] : 0;
            var mt = (rk ? '<small class="dl' + (dv > 0 ? ' up' : dv < 0 ? ' dn' : '') + '" title="' + K.tt('Wealth change at the last close', 'ทรัพย์สินที่เปลี่ยนตอนปิดรอบล่าสุด', '지난 마감 재산 변화') + '">' + (dv > 0 ? '+' + dv : dv < 0 ? '−' + -dv : '±0') + '</small>' : '')
                + (mv ? '<small class="pm ' + (mv > 0 ? 'up' : 'dn') + '" title="' + K.tt('Places moved at the last close', 'อันดับที่ขยับตอนปิดรอบล่าสุด', '지난 마감 순위 변동') + '">' + (mv > 0 ? '▲' + mv : '▼' + -mv) + '</small>' : '')
                + chipHtml(s, was);
            return '<div class="sg-rk' + (s === ld ? ' ld' : '') + '" id="sg-rk' + s + '"><em>' + pl[s] + '</em>' + fc(s, 18) + '<span class="nm">' + nm(s) + '</span><b>' + w[s] + (s === ld ? '👑' : '') + '</b>'
                + '<span class="mt">' + (mt || '<small class="dl">·</small>') + '</span></div>';
        }).join('') + '</div>';
    }
    function watchHtml() {
        var top = K.top('👀 Watch · Signal Market');
        if (ui.sheet) return '<div class="sg sg-watch">' + top + sheetHtml(false) + '</div>';
        return '<div class="sg sg-watch">' + top + '<div class="sg-wgrid' + (ui.dock ? ' dk' : '') + '"><div class="sg-whd">' + wbarHtml() + stripHtml() + rankHtml() + '</div>' + boothHtml()
            + '<div class="sg-wbd">' + cards() + pfHtml() + '</div>' + (ui.dock ? sheetHtml(false) : '') + '</div></div>';
    }
    /** the watch end: podium · the winner · the booth's closing summary · the 7 rules revealed · ⬅ Lobby · 👀 Watch again
     *  (N1: not K.endHtml — no 🏆 Top 5 board, no ↻ Play again into a scored game) */
    function whyHtml() {
        return '<div class="sg-why" id="sg-why"><div class="sg-lab">📊 Match analysis</div>' + C().analysis(g, R()).map(function (l) {
            return '<p><span aria-hidden="true">' + l.icon + '</span> <span lang="en" title="' + esc(l.ko) + '">' + esc(l.en) + '</span><small lang="th">' + esc(l.th) + '</small></p>';
        }).join('') + '</div>';
    }
    function wEndHtml(pod, who, reveal) {
        return '<div class="sg sg-end sg-watch">' + K.top('👀 Watch · Result') + pod
            + '<div class="sg-res" id="sg-final"><span class="ln">' + who + ' · ' + R().wealth(g)[g.over.win[0]] + ' 🪙 · <small style="display:inline" title="' + K.tt('', 'โหมดดูบอท ไม่ได้แต้ม ไม่บันทึกอะไร', '관전 모드 · 점수 없음, 저장 없음') + '">👀 watched · no points</small></span></div>'
            + '<div class="sg-wsum">' + boothHtml() + whyHtml() + '</div>' + reveal
            + '<div class="sg-endrow"><button type="button" class="sg-x sg-back" id="sg-wlobby" onclick="SG.K.lobby()" title="' + K.tt('Back to the lobby', 'กลับไปหน้าเริ่มเกม', '로비로') + '">⬅ Lobby</button>'
            + '<button type="button" class="sg-go" id="sg-wagain" onclick="SG.watch()" title="' + K.tt('Watch another match', 'ดูบอทแข่งอีกรอบ', '다시 관전') + '">👀 Watch again</button></div></div>';
    }
    function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }

    // ---- my taps -------------------------------------------------------------------------------------------------------------------
    function trading() { return !demo && g && !g.over && !ui.watch && ui.phase === 'trade' && !frozen(); }
    var SG = window.SG = {
        _g: function () { return g; }, _ui: function () { return ui; }, K: K,
        _ms: function (o) { Object.assign(MS, o || {}); return MS; },
        /** tests: a short round (sec) on a fast loop (ms a tick) */
        _speed: function (sec, ms) { if (ui) { ui.sec = sec; ui.left = Math.min(ui.left, sec); ui.tickMs = ms || ui.tickMs; ui.plan.forEach(function (p) { p.at = Math.min(p.at, Math.max(1, sec - 1)); }); if (tick && ui.phase === 'trade') { stopTick(); tick = setInterval(step, ui.tickMs); } } },
        _close: function () { closeRound(); },
        /** V101.531 the voiced booth's state (tests): the clip playing, the queue, the clips started */
        _voice: function () { return { on: vc.on, paused: !!(vc.el && vc.el.paused), src: vc.el && vc.el.src ? vc.el.src.replace(/^.*signal-booth-voice\//, '') : '', q: vc.q.map(function (c) { return c.id; }), log: vc.log.slice(), cur: vc.cur ? vc.cur.say.slice() : [], piece: vc.pi }; },
        rounds: function (n) { if (R().ROUNDS.indexOf(n) >= 0) { K.put(ROUNDS_KEY, String(n)); K.render(); } },
        buy: function (j) { if (demo) return demo.tap && demo.tap('buy', j); if (!trading()) return; if (R().trade(g, 0, j, 1).ok) { K.cue('trade'); K.render(); } },
        sell: function (j) { if (demo) return demo.tap && demo.tap('sell', j); if (!trading()) return; if (R().trade(g, 0, j, -1).ok) { K.cue('trade'); K.render(); } },
        /** 🔍 (rule 11): the use is public at once, what I read is mine; it opens my sheet (which pauses the clock like 📜) */
        peek: function (j) { if (demo) return demo.tap && demo.tap('peek', j); if (!g || g.over || ui.watch || ui.phase !== 'trade' || ui.paused) return; if (R().peek(g, 0, j).ok) { K.cue('bell'); ui.sheet = true; K.render(); } },   // V101.529 W8: nobody peeks on a watch table (ui.watch)
        hints: function () { if (demo) return demo.tap && demo.tap('hints'); if (!g || (ui.phase !== 'trade' && ui.phase !== 'read' && !(ui.watch && ui.phase === 'close'))) return; if (ui.watch && wide()) ui.dock = !ui.dock; else ui.sheet = true; K.render(); },   // V101.472: readable in the pause + the read break too
        sheetEnd: function () { if (demo) return demo.tap && demo.tap('sheetEnd'); if (!ui) return; ui.sheet = false; ui.dock = false; K.render(); },
        /** ⏸ (rule 46): the one loop stops reading the clock — bots and prices freeze with it; no limit */
        pause: function () { if (demo) return demo.tap && demo.tap('pause'); if (!g || (ui.phase !== 'trade' && !(ui.watch && ui.phase !== 'end'))) return; ui.paused = !ui.paused; if (ui.paused) { ui.pz = Date.now(); pStart(); } else { ui.pz = 0; pStop(); } K.cue('tap'); K.render(); vTick(); },   // V101.531 V6 the clip pauses / goes on with ⏸ / ▶   // V101.473 C4: the bar counts the pause · V101.529 W5: a watch match pauses in the close / break too
        go: function () { if (demo) return demo.tap && demo.tap('go'); if (!g || ui.watch || ui.phase !== 'read' || ui.sheet) return; beginRound(); },   // V101.472 ▶ Next round ends the read break
        /** V101.529 👀 Watch bots: a match with every seat a bot + the commentary (nothing saved — N1) */
        watch: function () { if (demo) return; wantWatch = true; vUnlock(); K.start(); },   // V101.531 V8 the tap unlocks the voice
        /** W2 🥄 As picked (0) / 🎲 Mixed (1), kept as sgWatchMix */
        wmix: function (v) { K.put(WMIX_KEY, v ? '1' : '0'); K.render(); },
        /** W6 1x / 2x / 4x — the loop, the close, the break and the booth all follow; works while paused (kept as sgWatchSpeed) */
        speed: function (x) {
            if ([1, 2, 4].indexOf(x) < 0) return;
            K.put(WSPEED_KEY, String(x));
            if (!ui || !ui.watch || ui.phase === 'end') return;
            ui.speed = x; ui.tickMs = 1000 / x;
            vc.q = vc.q.filter(function (c) { return C().voiced(c.key, x); });   // V101.588 V4 the clips the new speed does not read drop
            if (vc.cur && !C().voiced(vc.cur.key, x)) { if (vc.el) try { vc.el.pause(); } catch (e) { } vDone(); }
            if (tick) { stopTick(); tick = setInterval(step, ui.tickMs); }
            wPump(); K.render();
        },
        /** V101.473 C5 📤: my result as plain text — Web Share where it exists, the clipboard otherwise; never another
         *  player's name, never a link. Returns the text (tests). */
        share: function () {
            if (demo || !g || !g.over) return '';
            var w = R().wealth(g), pl = R().places(w);
            var txt = '📈 Signal Market — ' + ordinal(pl[0]) + ' place · ' + w[0] + ' 🪙 · cracked ' + cracked() + '/7 hidden rules (' + g.n + ' players · ' + g.R + ' rounds)';
            var ok = function (t2) { var b = document.getElementById('sg-share'); if (b) b.textContent = t2; };
            if (navigator.share) navigator.share({ text: txt }).then(function () { ok('✓ Shared'); }).catch(function () {});
            else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { ok('✓ Copied'); }, function () {});
            return txt;
        },
        _demo: {   // V101.471 for signal-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { demo = d; K.render(); }, render: function () { K.render(); }, duck: K.duck, cue: K.cue,
            put: function (k, v) { K.put(k, v); }, resume: function () { demo = null; K.render(); },
            tap: function (k, v) { if (demo && demo.tap) demo.tap(k, v); },   // the ▸ Try it stage timers (a time-out counts as a miss)
            /** the real screens drawn from the tutorial's state {g, ui} (the game's own playHtml / endHtml) */
            view: function (s) { var og = g, ou = ui; g = s.g; ui = s.ui; try { return ui.phase === 'end' ? endHtml() : playHtml(); } finally { g = og; ui = ou; } }
        }
    };
    window.signalOpen = function () { K.open(); };
    /** V101.550 K43: 👀 on the game card jumps straight into a watch match (skips the language picker / tutorial) */
    window.signalWatch = function () { if (window.GameLock && GameLock.locked('signal')) return; if (demo) return; wantWatch = true; vUnlock(); K.watch(); };
})();
