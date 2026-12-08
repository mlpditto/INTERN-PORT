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
   the group pause votes (doc rules 47–48 — NOT built here). */
(function () {
    'use strict';
    var R = function () { return window.SignalRules; };
    var g = null, ui = null, tick = null, MS = { close: 2400, end: 700 };
    var demo = null;   // V101.471 the step tutorial (signal-anim.js on game-tutor.js) paints the screens from its own state
    var SEC = 25, ROUNDS_KEY = 'sgRounds';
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
        + '@media (max-width:359px){#sgModal .sg-top h3{font-size:.95em}#sgModal .sg-st .tr button{font-size:.78em}}';   // V101.474: the header holds 🎵 🔊 ❓ ✕ — the title gives 2 px back at 320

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
        lobby: function (K) { return roundPick() + bigTip(); },
        reset: function () { stopTick(); g = null; ui = null; },
        onClose: function () { stopTick(); pStop(); if (window.SGAnim) SGAnim.stop(true); demo = null; },
        /** V101.471 the first open (the kit gates on sgAnimSeen) and ❓ show the step tutorial (signal-anim.js) */
        tutorial: function () { return !!(window.SGAnim && SGAnim.start()); },
        after: function () { if (demo && demo.after) demo.after(); },
        start: function (K, seed) {
            stopTick();
            g = R().create(K.players(), rounds(), seed);
            ui = { id: K.newId(), phase: 'trade', paused: false, sheet: false, rec: false, left: SEC, plan: [], sec: SEC, tickMs: 1000 };
            beginRound();
        },
        view: function (K) { return demo ? demo.html() : !g ? '' : ui.phase === 'end' ? endHtml() : playHtml(); },
        log: function (K) { if (demo || !g) return null; var w = won(); return { id: ui.id, n: g.r, done: ui.phase === 'end', mode: K.mode() + '-r' + g.R, win: g.over ? (w ? 'w' : 'l') : null, score: String(R().wealth(g)[0]), res: resCodes() }; }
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

    // ---- the night's own loop: ONE clock the ⏸ / ❓ / 📜 all freeze (rule 46) -----------------------------------------------------
    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
    function frozen() { return !ui || ui.paused || ui.sheet || K.touring(); }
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
        if (demo || !g || !ui || ui.phase !== 'trade' || frozen()) return;   // V101.471 the tutorial (❓ mid-night) holds the clock, the bots and the prices
        ui.left--;
        var acted = false;
        ui.plan.forEach(function (p) { if (!p.done && p.at >= ui.left) { p.done = true; R().botTrades(g, p.s, function () { return R().rand(g); }); acted = true; } });
        if (ui.left <= 0) return closeRound();
        if (ui.left <= 5) K.cue('tick');
        if (acted) K.render(); else drawClock();
    }
    function drawClock() {   // V101.473: the ring moves without a re-render
        var f = document.getElementById('sg-rfg'), t = document.getElementById('sg-rtx'), rg = document.getElementById('sg-ring');
        if (f) f.style.strokeDashoffset = (RING_C * (1 - Math.max(0, Math.min(1, ui.left / ui.sec)))).toFixed(1);
        if (t) t.textContent = String(Math.max(0, ui.left));
        if (rg) rg.setAttribute('class', ringCls());
    }
    function closeRound() {
        if (!g || ui.phase !== 'trade') return;
        stopTick();
        ui.plan.forEach(function (p) { if (!p.done) { p.done = true; R().botTrades(g, p.s, function () { return R().rand(g); }); } });   // the stragglers still act inside the round
        var before = R().revealLevel(g);
        ui.out = R().close(g);
        ui.reveal = R().revealLevel(g) > before;
        ui.phase = 'close';
        K.cue(ui.out.pct.reduce(function (a, b) { return a + b; }, 0) >= 0 ? 'up' : 'down');
        K.later(afterClose, MS.close);
        K.render();
    }
    function afterClose() {
        if (!g || ui.phase !== 'close') return;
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
    function ringCls() { return 'sg-ring' + (frozen() || ui.phase !== 'trade' ? ' hold' : ui.left <= 5 ? ' low' : ui.left <= 9 ? ' warn' : ''); }
    function ringHtml() {
        var hold = frozen() || ui.phase !== 'trade', pct = Math.max(0, Math.min(1, ui.left / ui.sec));
        return '<svg class="' + ringCls() + '" id="sg-ring" viewBox="0 0 40 40" role="img" aria-label="Round clock · ' + Math.max(0, ui.left) + ' s">'
            + '<circle class="rbg" cx="20" cy="20" r="16"/>'
            + '<circle class="rfg" id="sg-rfg" cx="20" cy="20" r="16" stroke-dasharray="' + RING_C + '" stroke-dashoffset="' + (RING_C * (1 - pct)).toFixed(1) + '" transform="rotate(-90 20 20)"/>'
            + '<text class="rtx" id="sg-rtx" x="20" y="25" text-anchor="middle">' + (hold ? '⏸' : Math.max(0, ui.left)) + '</text></svg>';
    }
    function head() {
        var marks = [1, 2, 3].map(function (k) { return g.R * k / 4; }).join(' · ');
        // V101.472 owner: "น่าจะ lean + inline ได้" — one line: "Round 4 of 12 · 🔔 hints 3 · 6 · 9" (the hint part smaller + fainter);
        // V101.473: the ring clock sits on the same line (left of the text), still one row at 320 px
        // V101.475 owner "Peek 2 มีแสดงที่ทุก card เลย?": the shared quota lives HERE once (· 🔍 ×2) — the card buttons carry no number
        return '<div class="sg-head sg-rh">' + ringHtml() + '<span class="rt"><b id="sg-title">Round ' + Math.min(g.R, g.r + 1) + ' of ' + g.R + '</b> <small id="sg-marks" title="' + K.tt('The hint sheet opens at the close of these rounds', 'ใบคำใบ้เปิดเมื่อจบรอบเหล่านี้', '힌트는 이 라운드 마감에') + '">· 🔔 hints ' + marks + '</small> <small id="sg-pkleft" title="' + K.tt('Peeks left — 2 a game, shared across all stocks', 'สิทธิ์ส่องที่เหลือ เกมละสองครั้ง ใช้กับหุ้นตัวไหนก็ได้', '남은 Peek · 게임당 2번') + '">· 🔍 ×' + v0().peeksLeft + '</small></span></div>';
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
                + '<div class="bd" id="sg-bd' + j + '" title="' + K.tt('Last round: bought / sold · everyone’s shares held', 'รอบที่แล้ว ซื้อ/ขาย · หุ้นที่ทุกคนถือรวมกัน', '지난 라운드 매수/매도 · 전체 보유') + '"><span>last 🛒' + (v.lastBuys ? v.lastBuys[j] : '—') + ' 💸' + (v.lastSells ? v.lastSells[j] : '—') + '</span><span>all ' + v.held[j] + ' · me ' + v.mine[j] + '</span></div>'
                + '<div class="tr"><button type="button" class="sl" id="sg-sell' + j + '" onclick="SG.sell(' + j + ')"' + (canSell ? '' : ' disabled') + ' aria-label="Sell 1 ' + st.name + '" title="' + K.tt('Sell 1 share now', 'ขายทันที 1 หุ้น', '지금 1주 매도') + '">− Sell</button><b id="sg-mine' + j + '" title="' + K.tt('Shares I hold', 'หุ้นที่เราถือ', '보유 주식') + '">' + v.mine[j] + '</b><button type="button" id="sg-buy' + j + '" onclick="SG.buy(' + j + ')"' + (canBuy ? '' : ' disabled') + ' aria-label="Buy 1 ' + st.name + '" title="' + K.tt('Buy 1 share now', 'ซื้อทันที 1 หุ้น', '지금 1주 매수') + '">+ Buy</button></div>'
                // V101.475 owner "Peek 2 มีแสดงที่ทุก card เลย?": the quota is ONE shared ×2, so the number left the buttons
                // (7 cards × "·2" read as 2 each) and sits once in the round head; the button is just "🔍 Peek", faded when out
                + '<button type="button" class="pkb' + (v.peeksLeft ? '' : ' out') + '" id="sg-peek' + j + '" onclick="SG.peek(' + j + ')"' + (canPeek && !paused ? '' : ' disabled') + ' title="' + K.tt('See this stock’s next hint early (' + v.peeksLeft + ' of 2 left per game)', 'ดูคำใบ้ถัดไปของหุ้นนี้ก่อนเวลา เหลือ ' + v.peeksLeft + ' จาก 2 ครั้งต่อเกม', '이 종목의 다음 힌트를 먼저 · 게임당 2번') + '">🔍 Peek</button></div>';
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
        return '<div class="sg-sheet" id="sg-sheet"><div class="sg-head"><b>' + (cont ? '🔔 Hint sheet · the next piece opens' : '📜 My hint sheet') + '</b><small>every stock’s rule · piece 1 from the deal · ▢▢▢ keeps the word count</small></div>'
            + stocks().map(function (st, j) {
                var lv = v.hints[j].level, cur = v.hints[j].text.split(' '), prv = R().hintText(g, 0, j, lv - 1).split(' ');
                var txt = cur.map(function (w2, i) { return w2 !== '▢▢▢' && prv[i] === '▢▢▢' ? '<mark class="sg-new">' + esc(w2) + '</mark>' : esc(w2); }).join(' ');
                var canPeek = !g.over && v.peeksLeft > 0 && lv <= R().revealLevel(g) && R().revealLevel(g) < 5 && ui.phase === 'trade' && !ui.paused;
                return '<div class="sg-hint" id="sg-hint' + j + '"><b><span aria-hidden="true">' + st.icon + '</span>' + st.name
                    + '<button type="button" class="pkb sm" id="sg-speek' + j + '" onclick="SG.peek(' + j + ')"' + (canPeek ? '' : ' disabled') + ' aria-label="Peek ' + st.name + '" title="' + K.tt('See this stock’s next hint early (' + v.peeksLeft + ' of 2 left per game)', 'ดูคำใบ้ถัดไปของหุ้นนี้ก่อนเวลา เหลือ ' + v.peeksLeft + ' จาก 2 ครั้งต่อเกม', '이 종목의 다음 힌트를 먼저 · 게임당 2번') + '">🔍</button>'
                    + '<span class="lv">' + (lv >= 5 ? 'in full' : 'piece ' + lv + '/4') + '</span></b><small>' + txt + '</small>' + (v.hints[j].th ? '<small class="tth">' + esc(v.hints[j].th) + '</small>' : '') + '</div>';   // V101.475: Thai appears only at "in full" (a translation earlier would leak the ▢▢▢ words)
            }).join('')
            + '<button type="button" class="sg-go" id="sg-cont" onclick="SG.' + (cont ? 'go()' : 'sheetEnd()') + '">' + (cont ? '▸ Round ' + (g.r + 1) : '▸ Back to the market') + '</button></div>';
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
        var v = v0(), w = v.wealth, pl = R().places(w), win = v.over.win, me = won();
        var ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        var col = function (pos) { var ss = ord.filter(function (s) { return pl[s] === pos; }); return '<div class="p' + pos + '">' + ss.map(function (s) { return K.face(s, 26, g.players) + '<span class="nm">' + K.name(s, g.players) + '</span><b>' + w[s] + '</b>'; }).join('') + '<div class="blk">' + ['🥇', '🥈', '🥉'][pos - 1] + '</div></div>'; };
        var who = win.length > 1 ? '🤝 ' + win.map(function (s) { return K.name(s, g.players); }).join(' · ') + ' share the win' : me ? '🏆 You win the game' : K.name(win[0], g.players) + ' wins the game';
        // V101.474 owner "พยายาม lean เพื่อลด scroll down": one head line (like the round head) + the 7 graphs in a tight stack
        // (2-up on a PC ≥ 900 px, the CSS above); the graphs shrank 46 → 36 px — the 🟡 fired dots still read.
        var reveal = '<div class="sg-head sg-rh"><b>The 7 rules revealed</b><small title="' + K.tt('🟡 = the rounds the rule fired · the other 15 in the pool stay sealed', 'จุดเหลือง = รอบที่กฎทำงาน · อีก 15 กฎในคลังไม่ถูกเฉลย', '🟡 = 규칙이 발동한 라운드 · 나머지 15개는 비공개') + '">· 🟡 fired · 15 sealed</small></div>'
            + '<div class="sg-ruls" id="sg-ruls">' + v.over.rules.map(function (x, j) {
                return '<div class="sg-rul" id="sg-rul' + j + '"><b><span aria-hidden="true">' + stocks()[j].icon + '</span>' + stocks()[j].name + ' · ' + x.icon + ' ' + esc(x.name) + '<span class="fi">fired ' + x.fired.length + '×</span></b>'
                    + spark(v.hist.map(function (h2) { return h2[j]; }), 100, 36, x.fired) + '<small>' + esc(x.text) + '</small>' + (x.th ? '<small class="tth">' + esc(x.th) + '</small>' : '') + '</div>';   // V101.475 owner "เพิ่ม version คำใบ้ภาษาไทยด้วย"
            }).join('') + '</div>';
        // V101.473 C5 → V101.474 lean: the verdict · my place · 🧩 n/7 (res c — 🔍 at level 5 = read in full early) · 📤 Share
        // all on ONE bar under the podium; the share text itself is unchanged (plain text, no other names, no links).
        var n = cracked();
        var fin = '<div class="sg-res' + (me ? ' win' : '') + '" id="sg-final"><span class="ln">' + who
            + ' · <span id="sg-mine">You ' + ordinal(pl[0]) + ' · ' + w[0] + ' 🪙</span> · <span id="sg-crack" title="' + K.tt('You cracked ' + n + '/7 rules — ' + (n ? 'read in full before the end with 🔍' : 'a 🔍 after the last reveal shows a rule in full'), 'ถอดกฎได้ ' + n + ' จาก 7 ข้อ', '규칙 ' + n + '/7 해독') + '">🧩 ' + n + '/7</span></span>'
            + '<button type="button" class="sg-share" id="sg-share" onclick="SG.share()" title="' + K.tt('Share my result as plain text — no names, no links', 'แชร์ผลเป็นข้อความล้วน ไม่มีชื่อผู้เล่นอื่น ไม่มีลิงก์', '결과를 텍스트로 공유 · 이름/링크 없음') + '">📤 Share</button></div>';
        return K.endHtml('📈 ' + (me ? 'You win' : 'Result'), '<div class="sg-pod" id="sg-pod">' + col(2) + col(1) + col(3) + '</div>' + fin + reveal);
    }
    function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }

    // ---- my taps -------------------------------------------------------------------------------------------------------------------
    function trading() { return !demo && g && !g.over && ui.phase === 'trade' && !frozen(); }
    var SG = window.SG = {
        _g: function () { return g; }, _ui: function () { return ui; }, K: K,
        _ms: function (o) { Object.assign(MS, o || {}); return MS; },
        /** tests: a short round (sec) on a fast loop (ms a tick) */
        _speed: function (sec, ms) { if (ui) { ui.sec = sec; ui.left = Math.min(ui.left, sec); ui.tickMs = ms || ui.tickMs; ui.plan.forEach(function (p) { p.at = Math.min(p.at, Math.max(1, sec - 1)); }); if (tick && ui.phase === 'trade') { stopTick(); tick = setInterval(step, ui.tickMs); } } },
        _close: function () { closeRound(); },
        rounds: function (n) { if (R().ROUNDS.indexOf(n) >= 0) { K.put(ROUNDS_KEY, String(n)); K.render(); } },
        buy: function (j) { if (demo) return demo.tap && demo.tap('buy', j); if (!trading()) return; if (R().trade(g, 0, j, 1).ok) { K.cue('trade'); K.render(); } },
        sell: function (j) { if (demo) return demo.tap && demo.tap('sell', j); if (!trading()) return; if (R().trade(g, 0, j, -1).ok) { K.cue('trade'); K.render(); } },
        /** 🔍 (rule 11): the use is public at once, what I read is mine; it opens my sheet (which pauses the clock like 📜) */
        peek: function (j) { if (demo) return demo.tap && demo.tap('peek', j); if (!g || g.over || ui.phase !== 'trade' || ui.paused) return; if (R().peek(g, 0, j).ok) { K.cue('bell'); ui.sheet = true; K.render(); } },
        hints: function () { if (demo) return demo.tap && demo.tap('hints'); if (!g || (ui.phase !== 'trade' && ui.phase !== 'read')) return; ui.sheet = true; K.render(); },   // V101.472: readable in the pause + the read break too
        sheetEnd: function () { if (demo) return demo.tap && demo.tap('sheetEnd'); if (!ui) return; ui.sheet = false; K.render(); },
        /** ⏸ (rule 46): the one loop stops reading the clock — bots and prices freeze with it; no limit */
        pause: function () { if (demo) return demo.tap && demo.tap('pause'); if (!g || ui.phase !== 'trade') return; ui.paused = !ui.paused; if (ui.paused) { ui.pz = Date.now(); pStart(); } else { ui.pz = 0; pStop(); } K.cue('tap'); K.render(); },   // V101.473 C4: the bar counts the pause
        go: function () { if (demo) return demo.tap && demo.tap('go'); if (!g || ui.phase !== 'read' || ui.sheet) return; beginRound(); },   // V101.472 ▶ Next round ends the read break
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
})();
