/* V101.439 💰 Sealed Bid · the animated tutorial (owner 2026-12-03: "Sealed Bid ควรมีสอนแบบ Liar's Ledger"), the same kind as 🃏:
   A) a short demo plays on the REAL game screens (sealed.js paints them from a scripted state through SB._demo) — everyone has 💰 25
   and the prize is ⭐ 4 (next ⭐ 3); you tap +5 and 🔒 Seal; Baron, Duchess and Broker seal one by one; the bids open: Duchess's 7 takes ⭐ 4
   and pays 💰 7; next round Baron and Broker tie at 6, both pay and the prize rolls over (⭐ 3 + 3 = ⭐ 6); after 8 prizes the most ⭐
   wins and the most 💰 left gets ⭐ +3. Each step has a caption (English, Thai + Korean on hover) and its voice: the teacher (Kore)
   explains, the players (Puck) speak up. ⏸ / ▶ · ⏭ next step · ↺ from the top · 📄 the one-page rules · ✕ skip.
   B) ▸ Try it: a short round where YOU play: the prize is ⭐ 6, bid 8 and 🔒 Seal (you take it); Next prize ▸; only ⭐ 1 now, so
   bid 0 and keep your 💰. Each step waits for your own tap; a wrong one gets a hint (voice b2 / b5); done (b6) → ▸ Play.
   Shown on the first open (sbAnimSeen), ❓ replays it. Reduced motion: no movement, the same captions and voices. No music.
   V101.443 (owner): the bots are Baron · Duchess · Broker · Collector · Heiress (the lines that say a name were re-recorded), and the
   badge on the caption box names the speaker: 🎓 Coach, or 🤖 <bot> while that bot's line plays (Try it = always 🎓 Coach).
   V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): every start (the first open and ❓)
   opens PAUSED on step 1 — the first picture still, no voice, no timers — with a big ▶ Start tutorial; that tap plays the first
   voice (inside the tap, for iPhone / LINE) and from there it runs as before. Reduced motion waits for the tap too.
   window.SBAnim. */
(function () {
    'use strict';
    var D = function () { return window.SB && SB._demo; }, R = function () { return window.SealedRules; };
    var on = false, wait = false, i = 0, paused = false, aud = null, timers = [], st = null, fx = '', played = [], speaking = '';
    var tri = -1, tcap = null, hints = 0;   // ▸ Try it: the step (0 bid 8 · 1 next · 2 bid 0 · 3 done), its caption, wrong taps
    var PS = [{ id: 'me', name: 'You' }, { id: 'bot1', name: 'Baron', bot: true, level: 2 }, { id: 'bot2', name: 'Duchess', bot: true, level: 2 }, { id: 'bot3', name: 'Broker', bot: true, level: 2 }];
    function game(order) { var g = R().create(PS, 7); g.order = order.slice(); return g; }
    function ui0(id) { return { id: id, bid: 0, left: 20, shown: {}, pend: {}, hist: [], busy: false, auto: -1, seen: 0 }; }
    function bids(g, list) { list.forEach(function (v, s) { if (v != null && g.bids[s] === null) R().bid(g, s, v); }); }

    var TRY = [
        ['Your turn: the prize is ⭐ 6 · bid 8 (+5, +3), then 🔒 Seal', 'ถึงตาคุณ: รางวัล ⭐ 6 · ใส่ 8 (+5, +3) แล้วกด 🔒 ปิดซอง', '내 차례: 상품 ⭐ 6 · 8 입찰 (+5, +3), 그리고 🔒 봉인'],
        ['You take ⭐ 6 and pay 💰 8 · tap Next prize ▸', 'คุณได้ ⭐ 6 จ่าย 💰 8 · กด Next prize ▸', '⭐ 6 획득, 💰 8 지불 · Next prize ▸'],
        ['Only ⭐ 1 now · keep your 💰: tap 0, then 🔒 Seal', 'รอบนี้แค่ ⭐ 1 · เก็บ 💰 ไว้: กด 0 แล้วกด 🔒 ปิดซอง', '이번엔 ⭐ 1뿐 · 💰 아끼기: 0, 그리고 🔒 봉인'],
        ['Well done! You kept your 💰 · the most 💰 left at the end gets ⭐ +3 · ready to play', 'เก่งมาก! เก็บ 💰 ไว้ได้ · จบเกม 💰 เหลือมากสุดได้ ⭐ +3 · พร้อมเล่นแล้ว', '잘했어요! 💰 아낌 · 끝에 💰 최다 ⭐ +3 · 이제 시작']
    ];
    var HINT = { 0: ['Not yet · make it 8, then 🔒 Seal', 'ยังไม่ใช่ · ทำให้เป็น 8 ก่อน แล้วค่อยกด 🔒 ปิดซอง', '아직 · 8로 맞추고 🔒 봉인'],
        2: ['Tap 0 first, then 🔒 Seal', 'กด 0 ก่อน แล้วค่อยกด 🔒 ปิดซอง', '먼저 0, 그리고 🔒 봉인'] };
    function tryState() {   // ⭐ 6 now, ⭐ 1 next; the bots have sealed 6 · 5 · 2
        var g = game([6, 1, 4, 3, 3, 5, 2, 1]); bids(g, [null, 6, 5, 2]);
        return { g: g, ui: ui0('try') };
    }
    function voice1(f, then) {   // one line, then `then`
        clear(); played.push('sealed-voice/' + f + '.mp3'); speaking = 'a';
        var done = function () { if (aud) { aud.onended = null; aud = null; D().duck(false); } speaking = ''; if (then) then(); };
        try {
            var x = aud = new Audio('sealed-voice/' + f + '.mp3'); D().duck(true); x.onended = function () { if (aud === x) done(); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; D().duck(false); speaking = ''; } });
        } catch (e) { aud = null; D().duck(false); speaking = ''; }
    }
    function tryGo(k) {
        tri = k; tcap = TRY[k]; fx = k === 1 || k === 3 ? 'sba-flip' : 'sba-pop';
        paint(); voice1(['b1', 'b3', 'b4', 'b6'][k]);
    }
    function setBid(v) { var c = st.g.players[0].chips; v = Math.max(0, Math.min(c, Math.round(v))); if (v !== st.ui.bid) { st.ui.bid = v; D().cue('tap'); } fx = ''; paint(); }
    function hint() { hints++; tcap = HINT[tri]; D().cue('no'); fx = ''; paint(); voice1(tri === 0 ? 'b2' : 'b5'); }
    function tap(kind, d) {   // my own taps during ▸ Try it
        if (!on || tri < 0) return;
        if (tri === 0 || tri === 2) {
            if (kind === 'add') return setBid(st.ui.bid + d);
            if (kind === 'to') return setBid(d);
            if (kind === 'seal' && st.ui.bid === (tri === 0 ? 8 : 0)) {
                R().bid(st.g, 0, st.ui.bid); D().cue(tri === 0 ? 'win' : 'lose'); return tryGo(tri + 1);
            }
            return hint();
        }
        if (tri === 1 && kind === 'next') { R().next(st.g); bids(st.g, [null, 3, 1, 0]); D().cue('tap'); return tryGo(2); }   // ⭐ 1: Baron 3 · Duchess 1 · Broker 0 sealed
    }

    // [voice files, caption EN, TH, KR, scene]
    var STEPS = [
        [['a1'], 'Everyone has 💰 25 · 8 ⭐ prizes, one a round · you see the next one too', 'ทุกคนมี 💰 25 · รางวัล ⭐ 8 ใบ เปิดทีละใบ · เห็นใบถัดไปด้วย', '모두 💰 25 · ⭐ 상품 8개, 한 라운드에 하나 · 다음 상품도 보임', 'deal'],
        [['a2', 'p2'], 'Everyone bids in secret at once · +5, then 🔒 Seal', 'ทุกคนใส่ราคาลับพร้อมกัน · กด +5 แล้วกด 🔒 ปิดซอง', '모두 동시에 비밀 입찰 · +5, 그리고 🔒 봉인', 'bid'],
        [['a3'], 'Baron, Duchess and Broker seal too · nobody sees a bid until all are in', 'บารอน ดัชเชส โบรกเกอร์ ปิดซองด้วย · ไม่มีใครเห็นราคาจนกว่าจะครบ', '남작, 공작부인, 브로커도 봉인 · 모두 낼 때까지 아무도 못 봄', 'wait'],
        [['p4', 'a4'], 'The bids open: Duchess bid the most · takes ⭐ 4 and pays 💰 7 · the others pay nothing', 'เปิดซอง: ดัชเชสให้สูงสุด · ได้ ⭐ 4 จ่าย 💰 7 · คนอื่นไม่เสียอะไร', '공개: 공작부인이 최고가 · ⭐ 4 획득, 💰 7 지불 · 나머지는 0', 'show'],
        [['p5', 'a5'], 'Tie at the top: Baron and Broker bid 6 · both pay, nobody wins · the prize rolls over', 'เสมอสูงสุด: บารอนกับโบรกเกอร์ 6 เท่ากัน · จ่ายทั้งคู่ ไม่มีใครได้ · รางวัลทบไป', '최고가 동점: 남작·브로커 6 · 둘 다 지불, 낙찰 없음 · 상품 이월', 'tie'],
        [['a6'], 'So this prize is ⭐ 3 + 3 rolled over = ⭐ 6', 'รางวัลรอบนี้จึงเป็น ⭐ 3 + ทบ 3 = ⭐ 6', '이번 상품은 ⭐ 3 + 이월 3 = ⭐ 6', 'roll'],
        [['a7'], 'After 8 prizes the most ⭐ wins · the most 💰 left gets ⭐ +3 · your turn to play!', 'ครบ 8 ใบ ⭐ มากสุดชนะ · 💰 เหลือมากสุดได้ ⭐ +3 · ไปเล่นกันเลย!', '8개 후 ⭐ 최다 승리 · 💰 최다 남김 ⭐ +3 · 이제 플레이!', 'end']
    ];
    // the bids of the whole demo game: You · Baron · Duchess · Broker (round 1 Duchess takes ⭐ 4, round 2 a tie, then you end with the most 💰)
    var BIDS = [[5, 3, 7, 0], [4, 6, 2, 6], [7, 5, 3, 6], [2, 10, 4, 7], [0, 0, 2, 0], [6, 3, 5, 9], [2, 1, 0, 1], [0, 0, 1, 0]];
    function reduced() { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    /** the state at the start of step k (replayed from the top, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var g = game([4, 3, 3, 6, 1, 5, 2, 1]), u = ui0('demo');
        if (k >= 2) { u.bid = 5; R().bid(g, 0, 5); }   // you sealed 5 (step 1)
        if (k >= 3) bids(g, BIDS[0]);                    // everyone sealed: Duchess's 7 takes it (step 2)
        if (k >= 4) { R().next(g); bids(g, BIDS[1]); }   // the tie
        if (k >= 5) { R().next(g); u.bid = 0; }          // ⭐ 3 + 3 rolled over
        if (k >= 6) { for (var r = 2; r < BIDS.length; r++) { bids(g, BIDS[r]); R().next(g); } }   // to the end
        return { g: g, ui: u };
    }
    function cap() { var c = tri >= 0 ? tcap : STEPS[i].slice(1); return '<div class="sba-cap" id="sba-cap" title="' + c[1] + '&#10;' + c[2] + '">' + c[0] + '</div>'; }
    // V101.443 the badge names the speaker: 🎓 Coach (the teacher, Try it, or nothing playing) · 🤖 <bot> on a player line (its seat)
    var line = '', PWHO = { p2: 0, p4: 2, p5: 1 };   // my 5 · Duchess's 7 · Baron in the tie
    function who() {
        if (tri >= 0 || speaking !== 'p' || !(line in PWHO)) return '🎓 Coach';
        var s = PWHO[line], p = st && st.g.players[s]; return s === 0 ? '🙂 You' : '🤖 ' + (p ? p.name : '');
    }
    function bar() {
        if (tri >= 0) return '<div class="sba-bar sba-trybar" id="sba-bar"><div class="sba-who" id="sba-who">🎓 Coach</div>' + cap()
            + '<div class="sba-ctl"><span class="sba-dots">' + TRY.map(function (x, k) { return '<i class="' + (k === tri ? 'on' : k < tri ? 'dn' : '') + '"></i>'; }).join('') + '</span>'
            + '<button type="button" id="sba-skip" onclick="SBAnim.stop()" aria-label="Skip">✕</button></div>'
            + (tri === 3 ? '<button type="button" class="sb-go" id="sba-play" onclick="SBAnim.stop()">▸ Play</button>' : '') + '</div>';
        if (wait) return '<div class="sba-bar sba-waitbar" id="sba-bar"><div class="sba-who" id="sba-who">🎓 Coach</div>' + cap()   // V101.460 opened, waiting for the tap
            + '<div class="sba-ctl"><span class="sba-dots" aria-label="Step 1 of ' + STEPS.length + '">' + STEPS.map(function (x, k) { return '<i class="' + (k === 0 ? 'on' : '') + '"></i>'; }).join('') + '</span>'
            + '<button type="button" id="sba-rules" onclick="SBAnim.rules()" title="The rules on one page · กติกาหน้าเดียว · 규칙 한 페이지">📄 Rules</button>'
            + '<button type="button" id="sba-skip" onclick="SBAnim.stop()" aria-label="Skip the tutorial">✕</button></div>'
            + '<button type="button" class="sb-go sba-start" id="sba-start" onclick="SBAnim.begin()" title="เริ่มสอน · 튜토리얼 시작">▶ Start tutorial</button></div>';
        var dots = STEPS.map(function (x, k) { return '<i class="' + (k === i ? 'on' : k < i ? 'dn' : '') + '"></i>'; }).join('');
        return '<div class="sba-bar" id="sba-bar"><div class="sba-who" id="sba-who">' + who() + '</div>' + cap()
            + '<div class="sba-ctl"><span class="sba-dots" aria-label="Step ' + (i + 1) + ' of ' + STEPS.length + '">' + dots + '</span>'
            + '<button type="button" id="sba-pause" onclick="SBAnim.pause()" aria-label="' + (paused ? 'Play' : 'Pause') + '">' + (paused ? '▶' : '⏸') + '</button>'
            + '<button type="button" id="sba-next" onclick="SBAnim.next()" aria-label="Next step">⏭</button>'
            + '<button type="button" id="sba-again" onclick="SBAnim.restart()" aria-label="From the top">↺</button>'
            + '<button type="button" id="sba-rules" onclick="SBAnim.rules()" title="The rules on one page · กติกาหน้าเดียว · 규칙 한 페이지">📄 Rules</button>'
            + '<button type="button" id="sba-skip" onclick="SBAnim.stop()" aria-label="Skip the tutorial">✕</button></div>'
            + (i === STEPS.length - 1 ? '<div class="sb-endrow"><button type="button" class="sb-x sb-back" id="sba-play" onclick="SBAnim.stop()">▸ Play</button><button type="button" class="sb-go" id="sba-try" onclick="SBAnim.tryIt()" title="ลองเล่นเองสั้นๆ · 직접 해 보기">▸ Try it</button></div>' : '') + '</div>';
    }
    function html() {
        var sc = tri >= 0 ? 'try sba-t' + tri : STEPS[i][4];
        return '<div class="sba sba-' + sc + (fx ? ' ' + fx : '') + (reduced() || wait ? ' still' : '') + '" id="sba">' + D().view(st.g, st.ui) + bar() + '</div>';
    }
    function after() {   // marks on the real screen: what this step is about
        var sc = tri >= 0 ? 'try' : STEPS[i][4], hl = function (sel) { var e = document.querySelector('#sba ' + sel); if (e) e.classList.add('sba-hl'); };
        if (tri === 0) hl(st.ui.bid === 8 ? '#sb-seal' : st.ui.bid === 0 ? '#sb-q3' : st.ui.bid === 5 ? '#sb-q2' : st.ui.bid < 8 ? '#sb-plus' : '#sb-minus');
        if (tri === 1) hl('button#sb-next'); if (tri === 2) hl(st.ui.bid === 0 ? '#sb-seal' : '#sb-q0'); if (tri === 3) hl('#sb-out');
        if (sc === 'deal') { hl('#sb-seats'); hl('#sb-prize'); } if (sc === 'bid') hl(st.ui.bid === 5 ? '#sb-seal' : '#sb-q3');
        if (sc === 'wait') hl('#sb-seats'); if (sc === 'show' || sc === 'tie') hl('#sb-out'); if (sc === 'roll') hl('#sb-prize'); if (sc === 'end') hl('#sb-final');
    }
    function clear() { timers.forEach(clearTimeout); timers = []; if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; D().duck(false); } speaking = ''; line = ''; }
    function paint() { D().render(); }
    /** say the voice lines of this step one after another, then go on */
    function say(list, k) {
        if (!on || paused) return;
        if (k >= list.length) { timers.push(setTimeout(function () { if (on && !paused) go(i + 1); }, 700)); return; }
        var f = list[k], len = (STEPS[i][2] || '').length;
        speaking = f.charAt(0); line = f; var w = document.getElementById('sba-who'); if (w) w.textContent = who();
        var next = function () { if (aud) { aud.onended = null; aud = null; D().duck(false); } beat(f); say(list, k + 1); };
        played.push('sealed-voice/' + f + '.mp3');
        try {
            var x = aud = new Audio('sealed-voice/' + f + '.mp3'); D().duck(true);
            x.onended = function () { if (aud === x) next(); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; D().duck(false); timers.push(setTimeout(next, 1200 + len * 45)); } });
        } catch (e) { aud = null; D().duck(false); timers.push(setTimeout(next, 1200 + len * 45)); }
    }
    /** what moves after a voice line: your +5, your seal */
    function beat(f) {
        if (f === 'a2') { st.ui.bid = 5; D().cue('tap'); fx = 'sba-pop'; paint(); }
        if (f === 'p2') { R().bid(st.g, 0, 5); D().cue('seal'); fx = ''; paint(); }
    }
    function go(k) {
        clear();
        if (k >= STEPS.length) { i = STEPS.length - 1; paint(); return; }   // the last step waits on ▸ Play
        i = k; st = stateAt(k); fx = k === 0 ? 'sba-deal' : k === 3 || k === 4 ? 'sba-flip' : 'sba-pop';
        paint();
        if (STEPS[k][4] === 'wait' && !paused) [[1, 900], [2, 1900]].forEach(function (b) {   // Baron, then Duchess seal; Broker still thinks
            timers.push(setTimeout(function () { if (on && st.g.bids[b[0]] === null) { R().bid(st.g, b[0], BIDS[0][b[0]]); D().cue('seat'); fx = ''; paint(); } }, b[1]));
        });
        if (!paused) say(STEPS[k][0], 0);
    }
    var CSS = '#sbModal .sba{position:relative;display:flex;flex-direction:column;gap:10px}'
        + '#sbModal .sba .sb-top #sb-help,#sbModal .sba .sb-top #sb-resign,#sbModal .sba .sb-top #sb-back{display:none}'
        + '#sbModal .sba-bar{position:sticky;bottom:0;display:flex;flex-direction:column;gap:6px;background:#0b0a1f;border:1px solid #b45309;border-radius:16px;padding:10px;box-shadow:0 -6px 18px rgba(0,0,0,.45)}'
        + '#sbModal .sba-who{position:absolute;top:-14px;left:12px;font-size:.8em;font-weight:800;line-height:1.6;color:#fde68a;white-space:nowrap;background:#0b0a1f;border:1px solid #b45309;border-radius:999px;padding:0 9px}'
        + '#sbModal .sba-cap{font-weight:800;font-size:.95em;line-height:1.35;color:#fff;text-align:center;min-height:2.7em;display:flex;align-items:center;justify-content:center}'
        + '#sbModal .sba-ctl{display:flex;align-items:center;gap:4px}#sbModal .sba-ctl button{background:#1d1a3d;border:1px solid #2e2a5a;color:#fde68a;border-radius:10px;min-width:36px;min-height:36px;font-weight:800;font-size:.9em;padding:0 8px}'
        + '#sbModal .sba-dots{flex:1;display:flex;gap:4px}#sbModal .sba-dots i{width:8px;height:8px;border-radius:50%;background:#2e2a5a}#sbModal .sba-dots i.dn{background:#b45309}#sbModal .sba-dots i.on{background:#facc15}'
        + '#sbModal .sba .sba-hl{outline:3px solid #facc15;outline-offset:3px;border-radius:14px;animation:sba-glow 1.2s ease-in-out infinite}'
        + '@keyframes sba-glow{50%{outline-color:rgba(250,204,21,.35)}}'
        + '#sbModal .sba-deal .sb-seat{animation:sba-deal .5s ease-out both}#sbModal .sba-deal .sb-seat:nth-child(2){animation-delay:.12s}#sbModal .sba-deal .sb-seat:nth-child(3){animation-delay:.24s}#sbModal .sba-deal .sb-seat:nth-child(4){animation-delay:.36s}'
        + '#sbModal .sba-deal .sb-prize{animation:sba-pop .6s .5s ease-out both}@keyframes sba-deal{from{transform:translateY(-40px);opacity:0}}'
        + '#sbModal .sba-pop #sb-val,#sbModal .sba-pop .sb-prize b{animation:sba-pop .45s ease-out}@keyframes sba-pop{40%{transform:scale(1.25)}}'
        + '#sbModal .sba-flip .sb-rev>div{animation:sba-flip .5s ease-out both}#sbModal .sba-flip .sb-rev>div:nth-child(2){animation-delay:.12s}#sbModal .sba-flip .sb-rev>div:nth-child(3){animation-delay:.24s}#sbModal .sba-flip .sb-rev>div:nth-child(4){animation-delay:.36s}'
        + '@keyframes sba-flip{from{transform:rotateX(90deg);opacity:.2}}'
        + '#sbModal .sba.still *{animation:none!important}'
        + '#sbModal .sba .sb-bid button,#sbModal .sba .sb-quick button,#sbModal .sba #sb-seal,#sbModal .sba .sb-show .sb-go,#sbModal .sba .sb-end .sb-endrow button{pointer-events:none}'
        + '#sbModal .sba .sb-show button#sb-next,#sbModal .sba .sb-end .sb-endrow{display:none}#sbModal .sba-t1 .sb-show button#sb-next{display:block}'
        + '#sbModal .sba-ctl #sba-rules{white-space:nowrap;font-size:.8em}'
        + '@media (max-width:359px){#sbModal .sba-ctl{gap:3px}#sbModal .sba-ctl button{min-width:32px;padding:0 5px}#sbModal .sba-dots{gap:3px;min-width:0;flex-wrap:wrap}#sbModal .sba-dots i{width:6px;height:6px}#sbModal .sba-ctl #sba-rules{font-size:.72em}}'
        + '#sbModal .sba-try .sb-bid button,#sbModal .sba-try .sb-quick button,#sbModal .sba-try #sb-seal,#sbModal .sba-t1 .sb-show .sb-go{pointer-events:auto}#sbModal .sba-bar .sb-endrow #sba-play{min-height:48px}';
    CSS += '#sbModal .sba-bar .sba-start{width:100%;min-height:52px;font-size:1.1em;font-weight:900}';   // V101.460 the big ▶ Start tutorial
    function css() { if (document.getElementById('sba-css')) return; var s = document.createElement('style'); s.id = 'sba-css'; s.textContent = CSS; document.head.appendChild(s); }
    window.SBAnim = {
        start: function () { if (!D() || !R()) return false; css(); on = true; paused = true; wait = true; played = []; i = 0; tri = -1; hints = 0; st = stateAt(0); D().set({ html: html, after: after, tap: tap }); clear(); fx = ''; paint(); return true; },   // V101.460 opens paused on step 1: nothing plays until ▶ Start tutorial,
        begin: function () { if (!on || !wait) return; wait = false; paused = false; go(0); },   // V101.460 the user's tap: the first voice plays inside it
        tryIt: function () { if (!on) return; clear(); wait = false; paused = false; hints = 0; st = tryState(); tryGo(0); },
        stop: function (quiet) {   // ✕ / ▸ Play / the game closed: never again on its own
            if (!on) return; clear(); on = false; wait = false; tri = -1; D().put('sbAnimSeen', '1'); if (!quiet) D().resume();
        },
        pause: function () { if (!on) return; if (wait) return SBAnim.begin(); paused = !paused; if (paused) clear(); paint(); if (!paused) say(STEPS[i][0], 0); },
        next: function () { if (on) { wait = false; paused = false; go(Math.min(i + 1, STEPS.length - 1)); } },
        restart: function () { if (on) { wait = false; paused = false; go(0); } },
        rules: function () { if (!on) return; paused = true; clear(); D().put('sbAnimSeen', '1'); SB.tour(); },   // the one-page rules; ✕ there comes back here
        active: function () { return on; },
        // for scripts/sealed-anim-qa.cjs
        _i: function () { return i; }, _try: function () { return tri; }, _hints: function () { return hints; }, _paused: function () { return paused; }, _wait: function () { return wait; }, _played: function () { return played.slice(); }, _steps: STEPS, _st: function () { return st; }
    };
})();
