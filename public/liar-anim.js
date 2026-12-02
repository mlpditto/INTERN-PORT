/* V101.433 🃏 Liar's Ledger · the animated tutorial (owner pick A, 2026-12-02): a short demo plays on the REAL game screens (liar.js
   paints them from a scripted state through LL._demo) — the cards are dealt, Fern says ≥ 5, you raise to 7, Mint bluffs ≥ 14, Poom calls
   🤥 Liar, every card turns over, the total counts up to 11 and Mint loses a ❤. Each step has a caption (English, Thai + Korean on hover)
   and its voice: the teacher (Kore) explains, the players (Puck) say their number. ⏸ / ▶ · ⏭ next step · ↺ from the top · 📄 the one-page
   rules · ✕ skip. Shown on the first open (llAnimSeen), ❓ replays it. Reduced motion: no movement, the same captions and voices.
   V101.434 ▸ Try it (owner pick B): after the demo, a short round on the same real screen where YOU play: Fern says ≥ 6, you
   ＋ to 8 and Raise; Mint says ≥ 16 and you call 🤥 Liar (the table holds only 10). Each step waits for your own tap; a wrong one
   gets a hint (voice b2 / b4); done (b5) → ▸ Play. ✕ skips it.
   window.LLAnim. */
(function () {
    'use strict';
    var D = function () { return window.LL && LL._demo; }, R = function () { return window.LiarRules; };
    var on = false, i = 0, paused = false, aud = null, timers = [], st = null, fx = '', played = [];
    var tri = -1, tcap = null, hints = 0;   // V101.434 ▸ Try it: the step (0 raise · 1 call · 2 done), its caption, wrong taps
    var TRY = [
        ['Your turn: Fern says ≥ 6 · ＋ to 8, then Raise', 'ถึงตาคุณ: เฟิร์นพูด ≥ 6 · กด ＋ เป็น 8 แล้วกด Raise', '내 차례: 펀 ≥ 6 · ＋로 8, 그리고 Raise'],
        ['Mint says ≥ 16 · your cards add up to only 3 — call 🤥 Liar', 'มิ้นท์พูด ≥ 16 · ไพ่ของคุณรวมแค่ 3 · กด 🤥 จับโกหก', '민트 ≥ 16 · 내 카드 합은 3뿐 — 🤥 거짓말!'],
        ['Well done! 10 < 16 · Mint bluffed and loses a ❤ · ready to play', 'เก่งมาก! 10 < 16 · มิ้นท์โกหก เสีย 1 ❤ · พร้อมเล่นแล้ว', '잘했어요! 10 < 16 · 민트 ❤ 1 잃음 · 이제 시작']
    ];
    var HINT = [['Not yet · ＋ until it shows 8, then Raise', 'ยังไม่ใช่ · กด ＋ จนเป็น 8 แล้วค่อยกด Raise', '아직 · ＋로 8까지, 그다음 Raise'],
        ['Try the red 🤥 Liar button', 'ลองกดปุ่ม 🤥 จับโกหกสีแดง', '빨간 🤥 버튼을 눌러 보세요']];
    function tryState() {
        var ps = [{ id: 'me', name: 'You' }, { id: 'b1', name: 'Mint', bot: true, level: 2 }, { id: 'b2', name: 'Poom', bot: true, level: 2 }, { id: 'b3', name: 'Fern', bot: true, level: 2 }];
        var g = R().create(ps, 11), H = [[1, 1, 1], [2, 0, 1], [0, 2, 0], [1, 0, 1]];   // 10 on the table
        g.players.forEach(function (p, k) { p.hand = H[k].slice(); }); g.turn = 3; g.starter = 3; R().say(g, 3, 6);
        return { g: g, ui: { id: 'try', n: R().minSay(g), left: 30, hist: [], busy: false, seen: 0 } };
    }
    function voice1(f, then) {   // one line, then `then`
        clear(); played.push('liar-voice/' + f + '.mp3'); speaking = 'a';
        var done = function () { if (aud) { aud.onended = null; aud = null; D().duck(false); } speaking = ''; if (then) then(); };
        try {
            var x = aud = new Audio('liar-voice/' + f + '.mp3'); D().duck(true); x.onended = function () { if (aud === x) done(); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; D().duck(false); speaking = ''; } });
        } catch (e) { aud = null; D().duck(false); speaking = ''; }
    }
    function tryGo(k) {
        tri = k; tcap = TRY[k]; fx = 'lla-pop';
        if (k === 1) { R().say(st.g, 1, 16); st.g.turn = 0; st.ui.n = R().minSay(st.g); D().cue('say'); }   // Mint's claim lands on my turn (the others pass in this little round)
        if (k === 2) { fx = 'lla-flip'; }
        paint(); voice1(['b1', 'b3', 'b5'][k]);
    }
    function tap(kind, d) {   // my own taps during ▸ Try it
        if (!on || tri < 0) return;
        if (tri === 0) {
            if (kind === 'add') { st.ui.n = Math.max(R().minSay(st.g), Math.min(R().top(st.g), st.ui.n + d)); D().cue('tap'); fx = ''; return paint(); }
            if (kind === 'raise' && st.ui.n === 8) { R().say(st.g, 0, 8); D().cue('say'); return tryGo(1); }
            hints++; tcap = HINT[0]; D().cue('no'); fx = ''; paint(); return voice1('b2');
        }
        if (tri === 1) {
            if (kind === 'liar') { R().call(st.g, 0); D().cue('call'); return tryGo(2); }
            if (kind === 'add') { st.ui.n = Math.max(R().minSay(st.g), Math.min(R().top(st.g), st.ui.n + d)); D().cue('tap'); fx = ''; return paint(); }
            hints++; tcap = HINT[1]; D().cue('no'); fx = ''; paint(); return voice1('b4');
        }
    }
    // [voice files, caption EN, TH, KR, scene]
    var STEPS = [
        [['a1'], 'Everyone gets 3 hidden cards, 0 to 5 · you see only yours', 'ทุกคนได้ไพ่ลับคนละ 3 ใบ เลข 0–5 · เห็นแค่ไพ่ของตัวเอง', '모두 비밀 카드 3장 (0–5) · 내 카드만 보임', 'deal'],
        [['a2', 'p2'], 'Fern starts: "the whole table adds up to at least 5"', 'เฟิร์นเริ่มก่อน: "ไพ่ทั้งโต๊ะรวมกันอย่างน้อย 5"', '펀이 먼저: "테이블 합계 최소 5"', 'fern'],
        [['a3', 'p3'], 'Your turn: say a higher number · ＋ to 7, then Raise', 'ถึงตาเรา: ต้องพูดสูงกว่า · กด ＋ เป็น 7 แล้วกด Raise', '내 차례: 더 큰 수 · ＋로 7, 그리고 Raise', 'me'],
        [['p4', 'a4'], 'Mint says ≥ 14 · that is high — maybe a bluff', 'มิ้นท์พูด ≥ 14 · สูงมาก อาจโกหก', '민트: ≥ 14 · 높다 — 거짓말일지도', 'mint'],
        [['a5', 'p5'], 'Poom does not believe it and calls 🤥 Liar', 'ภูมิไม่เชื่อ จึงกด 🤥 จับโกหก', '품은 믿지 않고 🤥 거짓말!', 'poom'],
        [['a6'], 'Every card turns over: 11 < 14 · Mint bluffed and loses a ❤', 'เปิดไพ่ทุกใบ: 11 < 14 · มิ้นท์โกหก เสีย 1 ❤', '모든 카드 공개: 11 < 14 · 민트 ❤ 1 잃음', 'show'],
        [['a7'], '❤ 0 = out · the last one standing wins · your turn to play!', 'หมด ❤ ออกจากเกม · คนสุดท้ายชนะ · ไปเล่นกันเลย!', '❤ 0 = 탈락 · 마지막 한 명 승리 · 이제 플레이!', 'end'],
    ];
    var HANDS = [[1, 3, 2], [0, 1, 1], [2, 0, 1], [0, 0, 0]];   // You · Mint · Poom · Fern = 11 on the table
    function reduced() { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    function fresh() {
        var ps = [{ id: 'me', name: 'You' }, { id: 'b1', name: 'Mint', bot: true, level: 2 }, { id: 'b2', name: 'Poom', bot: true, level: 2 }, { id: 'b3', name: 'Fern', bot: true, level: 2 }];
        var g = R().create(ps, 7); g.players.forEach(function (p, s) { p.hand = HANDS[s].slice(); }); g.turn = 3; g.starter = 3;
        return { g: g, ui: { id: 'demo', n: 1, left: 30, hist: [], busy: false, seen: 0 } };
    }
    /** the state at the start of step k (replayed from the top, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var s = fresh(), g = s.g;
        if (k >= 2) { R().say(g, 3, 5); s.ui.n = R().minSay(g); }   // Fern said ≥ 5 (step 1 says it)
        if (k >= 3) R().say(g, 0, 7);    // I raised to 7 (step 2)
        if (k >= 4) R().say(g, 1, 14);   // Mint said ≥ 14 (step 3)
        if (k >= 5) R().call(g, 2);      // Poom called 🤥 (step 4)
        return s;
    }
    function cap() { if (tri >= 0) return '<div class="lla-cap" id="lla-cap" title="' + tcap[1] + '&#10;' + tcap[2] + '">' + tcap[0] + '</div>'; var c = STEPS[i]; return '<div class="lla-cap" id="lla-cap" title="' + c[2] + '&#10;' + c[3] + '">' + c[1] + '</div>'; }
    function bar() {
        if (tri >= 0) return '<div class="lla-bar lla-trybar" id="lla-bar"><div class="lla-who" id="lla-who">🎓</div>' + cap()
            + '<div class="lla-ctl"><span class="lla-dots">' + TRY.map(function (x, k) { return '<i class="' + (k === tri ? 'on' : k < tri ? 'dn' : '') + '"></i>'; }).join('') + '</span>'
            + '<button type="button" id="lla-skip" onclick="LLAnim.stop()" aria-label="Skip">✕</button></div>'
            + (tri === 2 ? '<button type="button" class="ll-go" id="lla-play" onclick="LLAnim.stop()">▸ Play</button>' : '') + '</div>';
        var dots = STEPS.map(function (x, k) { return '<i class="' + (k === i ? 'on' : k < i ? 'dn' : '') + '"></i>'; }).join('');
        return '<div class="lla-bar" id="lla-bar"><div class="lla-who" id="lla-who">' + (who() || '🎓') + '</div>' + cap()
            + '<div class="lla-ctl"><span class="lla-dots" aria-label="Step ' + (i + 1) + ' of ' + STEPS.length + '">' + dots + '</span>'
            + '<button type="button" id="lla-pause" onclick="LLAnim.pause()" aria-label="' + (paused ? 'Play' : 'Pause') + '">' + (paused ? '▶' : '⏸') + '</button>'
            + '<button type="button" id="lla-next" onclick="LLAnim.next()" aria-label="Next step">⏭</button>'
            + '<button type="button" id="lla-again" onclick="LLAnim.restart()" aria-label="From the top">↺</button>'
            + '<button type="button" id="lla-rules" onclick="LLAnim.rules()" title="The rules on one page · กติกาหน้าเดียว · 규칙 한 페이지">📄 Rules</button>'
            + '<button type="button" id="lla-skip" onclick="LLAnim.stop()" aria-label="Skip the tutorial">✕</button></div>'
            + (i === STEPS.length - 1 ? '<div class="ll-endrow"><button type="button" class="ll-x ll-back" id="lla-play" onclick="LLAnim.stop()">▸ Play</button><button type="button" class="ll-go" id="lla-try" onclick="LLAnim.tryIt()" title="ลองเล่นเองสั้นๆ · 직접 해 보기">▸ Try it</button></div>' : '') + '</div>';
    }
    var speaking = '';
    function who() { return speaking === 'p' ? '🗣' : speaking === 'a' ? '🎓' : ''; }
    function html() {
        var sc = tri >= 0 ? 'try' : STEPS[i][4], view = D().view(st.g, st.ui, st.g.phase === 'show' ? 'show' : 'turn');
        return '<div class="lla lla-' + sc + (fx ? ' ' + fx : '') + (reduced() ? ' still' : '') + '" id="lla">' + view + bar() + '</div>';
    }
    function after() {   // marks on the real screen: what this step is about
        var sc = tri >= 0 ? 'try' : STEPS[i][4], hl = function (sel) { var e = document.querySelector('#lla ' + sel); if (e) e.classList.add('lla-hl'); };
        if (tri === 0) hl(st.ui.n === 8 ? '#ll-raise' : st.ui.n < 8 ? '#ll-plus' : '#ll-minus'); if (tri === 1) hl('.ll-liar'); if (tri === 2) hl('#ll-out');
        if (sc === 'deal') hl('.ll-cards'); if (sc === 'fern' || sc === 'mint') hl('#ll-claim'); if (sc === 'me') hl(st.ui.n === 7 ? '#ll-raise' : '#ll-plus');
        if (sc === 'poom') hl('.ll-liar'); if (sc === 'show') { hl('#ll-total'); hl('#ll-out'); } if (sc === 'end') hl('#ll-out');
        if (sc === 'show' && !reduced()) countUp();
    }
    function countUp() {   // the table total counts up 0 → 11
        var b = document.querySelector('#lla #ll-total b'); if (!b) return; var tot = st.g.res.total, k = 0;
        (function tick() { if (!on || STEPS[i][4] !== 'show') return; b.textContent = 'Table total ' + k; if (k++ < tot) timers.push(setTimeout(tick, 70)); })();
    }
    function clear() { timers.forEach(clearTimeout); timers = []; if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; D().duck(false); } speaking = ''; }
    function paint() { D().render(); }
    /** say the voice lines of this step one after another, then go on */
    function say(list, k) {
        if (!on || paused) return;
        if (k >= list.length) { timers.push(setTimeout(function () { if (on && !paused) go(i + 1); }, 700)); return; }
        var f = list[k], len = (STEPS[i][2] || '').length;
        speaking = f.charAt(0); var w = document.getElementById('lla-who'); if (w) w.textContent = who();
        var next = function () { if (aud) { aud.onended = null; aud = null; D().duck(false); } beat(f); say(list, k + 1); };
        played.push('liar-voice/' + f + '.mp3');
        try {
            var x = aud = new Audio('liar-voice/' + f + '.mp3'); D().duck(true);
            x.onended = function () { if (aud === x) next(); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; D().duck(false); timers.push(setTimeout(next, 1200 + len * 45)); } });
        } catch (e) { aud = null; D().duck(false); timers.push(setTimeout(next, 1200 + len * 45)); }
    }
    /** what moves after a voice line: your ＋ to 7, the raise, Mint's claim, the call */
    function beat(f) {
        if (f === 'a3') { st.ui.n = 7; D().cue('tap'); paint(); }
        if (f === 'p3') { R().say(st.g, 0, 7); D().cue('say'); fx = 'lla-pop'; paint(); }
        if (f === 'p2') { R().say(st.g, 3, 5); st.ui.n = R().minSay(st.g); D().cue('say'); fx = 'lla-pop'; paint(); }
        if (f === 'p4') { R().say(st.g, 1, 14); D().cue('say'); fx = 'lla-pop'; paint(); }
        if (f === 'p5') { R().call(st.g, 2); D().cue('call'); fx = 'lla-flip'; paint(); }
    }
    function go(k) {
        clear();
        if (k >= STEPS.length) { i = STEPS.length - 1; paint(); return; }   // the last step waits on ▸ Play
        i = k; st = stateAt(k); fx = k === 0 ? 'lla-deal' : k === 5 ? 'lla-flip' : 'lla-pop';
        paint();
        if (!paused) say(STEPS[k][0], 0);
    }
    var CSS = '#llModal .lla{position:relative;display:flex;flex-direction:column;gap:10px}'
        + '#llModal .lla .ll-top #ll-help,#llModal .lla .ll-top #ll-resign{display:none}'
        + '#llModal .lla-bar{position:sticky;bottom:0;display:flex;flex-direction:column;gap:6px;background:#0b0a1f;border:1px solid #4c3fa3;border-radius:16px;padding:10px;box-shadow:0 -6px 18px rgba(0,0,0,.45)}'
        + '#llModal .lla-who{position:absolute;top:-14px;left:12px;font-size:1.2em;background:#0b0a1f;border:1px solid #4c3fa3;border-radius:999px;padding:0 6px}'
        + '#llModal .lla-cap{font-weight:800;font-size:.95em;line-height:1.35;color:#fff;text-align:center;min-height:2.7em;display:flex;align-items:center;justify-content:center}'
        + '#llModal .lla-ctl{display:flex;align-items:center;gap:4px}#llModal .lla-ctl button{background:#1d1a3d;border:1px solid #2e2a5a;color:#e9d5ff;border-radius:10px;min-width:36px;min-height:36px;font-weight:800;font-size:.9em;padding:0 8px}'
        + '#llModal .lla-dots{flex:1;display:flex;gap:4px}#llModal .lla-dots i{width:8px;height:8px;border-radius:50%;background:#2e2a5a}#llModal .lla-dots i.dn{background:#4c3fa3}#llModal .lla-dots i.on{background:#38bdf8}'
        + '#llModal .lla .lla-hl{outline:3px solid #facc15;outline-offset:3px;border-radius:14px;animation:lla-glow 1.2s ease-in-out infinite}'
        + '@keyframes lla-glow{50%{outline-color:rgba(250,204,21,.35)}}'
        + '#llModal .lla-deal .ll-cards .ll-card{animation:lla-deal .5s ease-out both}#llModal .lla-deal .ll-cards .ll-card:nth-child(2){animation-delay:.15s}#llModal .lla-deal .ll-cards .ll-card:nth-child(3){animation-delay:.3s}'
        + '@keyframes lla-deal{from{transform:translateY(-60px) rotate(-12deg);opacity:0}}'
        + '#llModal .lla-pop #ll-claim b,#llModal .lla-pop #ll-val{animation:lla-pop .45s ease-out}@keyframes lla-pop{40%{transform:scale(1.25)}}'
        + '#llModal .lla-flip .ll-rev .ll-card{animation:lla-flip .6s ease-out both}@keyframes lla-flip{from{transform:rotateY(90deg)}}'
        + '#llModal .lla.still *{animation:none!important}#llModal .lla .ll-step button,#llModal .lla .ll-acts .ll-go{pointer-events:none}#llModal .lla #ll-next{display:none}'
        + '#llModal .lla-ctl #lla-rules{white-space:nowrap;font-size:.8em}'
        + '#llModal .lla-try .ll-step button,#llModal .lla-try .ll-acts .ll-go{pointer-events:auto}#llModal .lla-bar .ll-endrow #lla-play{min-height:48px}';
    function css() { if (document.getElementById('lla-css')) return; var s = document.createElement('style'); s.id = 'lla-css'; s.textContent = CSS; document.head.appendChild(s); }
    window.LLAnim = {
        start: function () { if (!D() || !R()) return false; css(); on = true; paused = false; played = []; i = 0; tri = -1; hints = 0; st = stateAt(0); D().set({ html: html, after: after, tap: tap }); go(0); return true; },
        tryIt: function () { if (!on) return; clear(); paused = false; hints = 0; st = tryState(); tryGo(0); },   // V101.434 ▸ Try it
        stop: function (quiet) {   // ✕ / ▸ Play / the game closed: never again on its own
            if (!on) return; clear(); on = false; tri = -1; D().put('llAnimSeen', '1'); if (!quiet) D().resume();
        },
        pause: function () { if (!on) return; paused = !paused; if (paused) clear(); paint(); if (!paused) say(STEPS[i][0], 0); },
        next: function () { if (on) { paused = false; go(Math.min(i + 1, STEPS.length - 1)); } },
        restart: function () { if (on) { paused = false; go(0); } },
        rules: function () { if (!on) return; paused = true; clear(); D().put('llAnimSeen', '1'); LL.tour(); },   // the one-page rules; ✕ there comes back here
        active: function () { return on; },
        // for scripts/liar-anim-qa.cjs
        _i: function () { return i; }, _try: function () { return tri; }, _hints: function () { return hints; }, _paused: function () { return paused; }, _played: function () { return played.slice(); }, _steps: STEPS, _st: function () { return st; }
    };
})();
