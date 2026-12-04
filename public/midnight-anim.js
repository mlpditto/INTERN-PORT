/* V101.445 🌙 Midnight Market · the animated tutorial, the same kind as 💰 Sealed Bid (sealed-anim.js) and 🃏 Liar's Ledger (liar-anim.js):
   A) a short demo plays on the REAL game screens (midnight.js paints them from a scripted state through MM._demo) — 4 seats, your
   🤝 buddy is Cat: one hidden card each, 3 at the 💼 Buyer, 1 in the 🗑 Bin; Fox swaps with the Bin (➡ in turn); Owl takes the
   📡 from Cat, so Cat gets +3; your turn: you tap the 🗑 and ⇄ Swap (your 🖼 3 is parked there); ⬅ backwards, your turn again:
   👁 Peek at 💼 2 = 🖼, so you take your 🖼 3 back; the cards turn: 🖼 3 × 2 = 6, the 📡 −3; the end: final = your total × your
   buddy's. Each step has a caption (English, Thai + Korean on hover) and its voice: the teacher (Kore) explains, the players (Puck)
   speak up; the round badge names the speaker (🎓 Coach · 🤖 Cat · 🗣 You). ⏸ / ▶ · ⏭ next step · ↺ from the top · 📄 the one-page rules · ✕ skip.
   B) ▸ Try it: your second swap, where YOU play: 👁 Peek, then 💼 1 (it is 💎); your 💎 6 is in the 🗑 (its tag): tap 🗑, then
   ⇄ Swap → 💎 6 × 1 = ⭐ 6. Each step waits for your own tap; a wrong one gets a hint (voice b2 / b4); done (b5) → ▸ Play.
   Shown on the first open (mmAnimSeen), ❓ replays it. Reduced motion: no movement, the same captions and voices. The game's music (midnight.js, assets/sounds/midnight-bgm.mp3)
   goes on underneath, ducked while a voice speaks.
   V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): every start (the first open and ❓)
   opens PAUSED on step 1 — the first picture still, no voice, no timers — with a big ▶ Start tutorial; that tap plays the first
   voice (inside the tap, for iPhone / LINE) and from there it runs as before. Reduced motion waits for the tap too.
   window.MMAnim. */
(function () {
    'use strict';
    var D = function () { return window.MM && MM._demo; }, R = function () { return window.MidnightRules; };
    var VO = 'midnight-voice/';
    var on = false, wait = false, i = 0, paused = false, aud = null, timers = [], st = null, fx = '', played = [], speaking = '';   // who speaks now: '🎓 Coach', '🤖 Cat', '🗣 You' or ''
    var SPK = { p3: '🤖 Cat', p4: '🗣 You', p5: '🗣 You' }, COACH = '🎓 Coach';
    var tri = -1, tcap = null, hints = 0;   // ▸ Try it: the step (0 peek · 1 swap · 2 done), its caption, wrong taps
    var PS = [{ id: 'me', name: 'You' }, { id: 'bot1', name: 'Fox', bot: true, level: 2 }, { id: 'bot2', name: 'Owl', bot: true, level: 2 }, { id: 'bot3', name: 'Cat', bot: true, level: 2 }];
    function card(s) { return { k: s.charAt(0), n: +s.slice(1) }; }
    /** a heist dealt as written: [You, Fox, Owl, Cat, 💼1, 💼2, 💼3, 🗑]; your buddy is Cat (the ring You → Cat → Fox → Owl) */
    function dealt(spec, first) {
        var g = R().create(PS, 7), keys = ['p0', 'p1', 'p2', 'p3', 'f0', 'f1', 'f2', 'b'];
        g.partner = [3, 2, 0, 1]; g.first = first; g.heist = 1; g.at = {};
        spec.split(' ').forEach(function (c, k) { g.at[keys[k]] = card(c); });
        g.know = [0, 1, 2, 3].map(function (s) { var K = {}; K['p' + s] = g.at['p' + s]; return K; });
        g.bonus = [0, 0, 0, 0]; g.log = []; g.res = null; g.pass = 1; g.ti = 0; g.phase = 'swap';
        return g;
    }
    function ui0(id) { return { id: id, sel: null, peek: false, hit: null, hist: [], left: 45, auto: -1, busy: false }; }
    function mv(s, to) {   // seat s swaps with `to`, as the real table does
        var g = st.g, u = st.ui; if (!R().swap(g, s, to)) return false;
        u.hit = g.phase === 'show' ? null : ['p' + s, to]; u.sel = null; u.peek = false; return true;
    }

    // the demo heist: Fox ↔ 🗑 · Owl takes the 📡 from Cat (+3) · Cat ↔ Fox · You ↔ 🗑 │ You 👁 💼2, You ↔ 🗑 · Cat ↔ 🗑 · Owl ↔ Fox · Fox ↔ Owl
    var DEMO = 'A3 G4 J5 T-3 G3 A1 A2 J6', MOVES = [[1, 'b'], [2, 'p3'], [3, 'p1'], [0, 'b'], [0, 'b'], [3, 'b'], [2, 'p1'], [1, 'p2']];
    function upto(n) { while (st.g.log.length < n && st.g.phase === 'swap') { var m = MOVES[st.g.log.length]; if (!m || !mv(m[0], m[1])) return; } }   // a move the rules refuse ends it (never a loop)
    function peekF1() { if (st.g.players[0].peek > 0) { R().peek(st.g, 0, 'f1'); st.ui.peek = false; return true; } return false; }

    var TRY = [
        ['Your turn · swap 2 of 2 · first 👁 Peek, then tap 💼 1', 'ถึงตาคุณ · สลับครั้งที่ 2 · กด 👁 แอบดู แล้วแตะ 💼 1', '내 차례 · 교환 2/2 · 먼저 👁 보기, 그리고 💼 1'],
        ['The Buyer has 💎 · your 💎 6 is in the 🗑 (see its tag) · tap 🗑, then ⇄ Swap', 'นายหน้ามี 💎 · 💎 6 ของคุณอยู่ใน 🗑 ถัง (ดูป้าย) · แตะ 🗑 แล้วกด ⇄ Swap', '장물아비에 💎 · 내 💎 6은 🗑에 (태그) · 🗑, 그리고 ⇄ Swap'],
        ['Well done! 💎 6 × 1 = ⭐ 6 · remember where your cards go · ready to play', 'เก่งมาก! 💎 6 × 1 = ⭐ 6 · จำไว้ว่าไพ่ไปอยู่ไหน · พร้อมเล่นแล้ว', '잘했어요! 💎 6 × 1 = ⭐ 6 · 카드 위치를 기억하기 · 이제 시작']
    ];
    var HINT = { 0: ['Not yet · tap 👁 Peek, then 💼 1', 'ยังไม่ใช่ · กด 👁 แอบดู แล้วแตะ 💼 1', '아직 · 👁 보기, 그리고 💼 1'],
        1: ['Tap the 🗑 with the 💎 6 tag, then ⇄ Swap', 'แตะ 🗑 ถังที่มีป้าย 💎 6 แล้วกด ⇄ Swap', '💎 6 태그가 있는 🗑, 그리고 ⇄ Swap'] };
    // your second swap: you parked 💎 6 in the 🗑 on your first; the others have swapped since (the 📡 went round them)
    var TRYDEAL = 'J6 A1 T-3 A2 J5 A3 G4 G3', TRYMOVES = [[0, 'b'], [1, 'f1'], [2, 'p1'], [3, 'p2'], [3, 'f2'], [2, 'p3'], [1, 'p2']];
    function tryState() {
        st = { g: dealt(TRYDEAL, 0), ui: ui0('try') };
        TRYMOVES.forEach(function (m) { mv(m[0], m[1]); });
        return st;
    }
    function voice1(f, then) {   // one line, then `then`
        clear(); played.push(VO + f + '.mp3'); speaking = COACH;
        var done = function () { if (aud) { aud.onended = null; aud = null; D().duck(false); } speaking = ''; if (then) then(); };
        try {
            var x = aud = new Audio(VO + f + '.mp3'); D().duck(true); x.onended = function () { if (aud === x) done(); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; D().duck(false); speaking = ''; } });
        } catch (e) { aud = null; D().duck(false); speaking = ''; }
    }
    function tryGo(k) {
        tri = k; tcap = TRY[k]; fx = k === 2 ? 'mma-flip' : 'mma-pop';
        paint(); voice1(['b1', 'b3', 'b5'][k]);
    }
    function hint() { hints++; tcap = HINT[tri]; D().cue('no'); fx = ''; paint(); voice1(tri === 0 ? 'b2' : 'b4'); }
    function tap(kind, key) {   // my own taps during ▸ Try it
        if (!on || tri < 0) return;
        var g = st.g, u = st.ui;
        if (tri === 0) {
            if (kind === 'peek') { u.peek = !u.peek; u.sel = null; fx = ''; return paint(); }
            if (kind === 'pick' && u.peek && key === 'f0') { R().peek(g, 0, 'f0'); u.peek = false; D().cue('peek'); return tryGo(1); }
            return hint();
        }
        if (tri === 1) {
            if (kind === 'pick') { if (R().targets(g, 0).indexOf(key) < 0) return; u.sel = u.sel === key ? null : key; fx = ''; return paint(); }
            if (kind === 'swap' && u.sel === 'b') { mv(0, 'b'); D().cue('show'); return tryGo(2); }
            if (kind === 'swap') return hint();
        }
    }

    // [voice files, caption EN, TH, KR, scene]
    var STEPS = [
        [['a1'], 'One hidden card each · you see only yours · 3 at the 💼 Buyer, 1 in the 🗑 Bin', 'ทุกคนได้ไพ่คว่ำคนละใบ เห็นแค่ของตัวเอง · 3 ใบอยู่ที่ 💼 นายหน้า · 1 ใบอยู่ใน 🗑 ถัง', '각자 비밀 카드 1장 · 내 것만 보임 · 💼 장물아비 3장, 🗑 휴지통 1장', 'deal'],
        [['a2'], 'Everyone must swap twice: ➡ in turn, then ⬅ backwards · all see who swapped, never the card', 'ทุกคนต้องสลับ 2 ครั้ง: ➡ ตามคิว แล้ว ⬅ ย้อนคิว · เห็นว่าใครสลับกับใคร แต่ไม่เห็นไพ่', '모두 두 번 교환: ➡ 순서대로, ⬅ 거꾸로 · 누가 바꿨는지만 보이고 카드는 안 보임', 'pass'],
        [['a3', 'p3'], '📡 Tracker = minus · only to a player · Owl took it from Cat, so Cat gets +3', '📡 เครื่องติดตาม แต้มติดลบ · ส่งได้แค่ผู้เล่น · นกฮูกเอาไปจากแมว แมวได้ +3', '📡 추적기 = 마이너스 · 플레이어에게만 · 부엉이가 고양이에게서 가져가서 고양이 +3', 'track'],
        [['a4', 'p4'], 'Your turn · tap a card, then ⇄ Swap · ⏱ 45 s, time out = auto swap', 'ถึงตาคุณ · แตะไพ่ แล้วกด ⇄ Swap · ⏱ 45 วินาที หมดเวลาระบบสลับให้', '내 차례 · 카드를 누르고 ⇄ Swap · ⏱ 45초, 시간 끝나면 자동 교환', 'me'],
        [['a5', 'p5'], '⬅ Your turn again · 👁 Peek once a game: 💼 2 is 🖼 · take your 🖼 3 back from the 🗑', '⬅ ถึงตาคุณอีกครั้ง · 👁 แอบดูได้เกมละครั้ง: 💼 2 เป็น 🖼 · เอา 🖼 3 คืนจากถัง', '⬅ 다시 내 차례 · 👁 게임당 한 번: 💼 2는 🖼 · 🗑에서 🖼 3 되찾기', 'peek'],
        [['a6'], 'All cards turn · your card = its number × the 💼 cards of its kind: 🖼 3 × 2 = 6 · 📡 is minus', 'เปิดไพ่ทั้งหมด · แต้ม = เลขบนไพ่ × จำนวนใบชนิดเดียวกันที่ 💼 มี: 🖼 3 × 2 = 6 · 📡 ติดลบ', '모두 공개 · 점수 = 숫자 × 💼의 같은 종류 수: 🖼 3 × 2 = 6 · 📡 마이너스', 'show'],
        [['a7'], '🤝 A secret buddy: final = your total × your buddy\'s · 3 heists · the most wins · your turn to play!', '🤝 คู่หูลับ: แต้มสุดท้าย = แต้มรวมคุณ × แต้มรวมคู่หู · 3 รอบ · มากสุดชนะ · ไปเล่นกันเลย!', '🤝 비밀 버디: 최종 = 내 합계 × 버디 합계 · 3라운드 · 최고점 승리 · 이제 플레이!', 'end']
    ];
    function reduced() { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    /** the state at the start of step k (replayed from the top, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        st = { g: dealt(DEMO, 1), ui: ui0('demo') };
        if (k >= 2) upto(1);                    // Fox ↔ 🗑 (step 1)
        if (k >= 3) upto(3);                    // Owl takes the 📡 from Cat (+3), Cat ↔ Fox (step 2)
        if (k >= 4) upto(4);                    // You ↔ 🗑 (step 3)
        if (k >= 5) { peekF1(); upto(8); }      // 👁 💼 2, You ↔ 🗑 again, the others, the cards turn (step 4)
        if (k >= 6) {                           // two more heists, then the end
            var g = st.g, T = [14, 9, 5, 12]; g.players.forEach(function (p, s) { p.total = T[s]; }); g.heist = g.heists; R().next(g);
        }
        return st;
    }
    function cap() { var c = tri >= 0 ? tcap : STEPS[i].slice(1); return '<div class="mma-cap" id="mma-cap" title="' + c[1] + '&#10;' + c[2] + '">' + c[0] + '</div>'; }
    function who() { return speaking || COACH; }   // the speaker's name in the round badge (owner: 🎓 / 🗣 alone said nothing)
    function bar() {
        if (tri >= 0) return '<div class="mma-bar mma-trybar" id="mma-bar"><div class="mma-who" id="mma-who">' + COACH + '</div>' + cap()
            + '<div class="mma-ctl"><span class="mma-dots">' + TRY.map(function (x, k) { return '<i class="' + (k === tri ? 'on' : k < tri ? 'dn' : '') + '"></i>'; }).join('') + '</span>'
            + '<button type="button" id="mma-skip" onclick="MMAnim.stop()" aria-label="Skip">✕</button></div>'
            + (tri === 2 ? '<button type="button" class="mm-go" id="mma-play" onclick="MMAnim.stop()">▸ Play</button>' : '') + '</div>';
        if (wait) return '<div class="mma-bar mma-waitbar" id="mma-bar"><div class="mma-who" id="mma-who">🎓 Coach</div>' + cap()   // V101.460 opened, waiting for the tap
            + '<div class="mma-ctl"><span class="mma-dots" aria-label="Step 1 of ' + STEPS.length + '">' + STEPS.map(function (x, k) { return '<i class="' + (k === 0 ? 'on' : '') + '"></i>'; }).join('') + '</span>'
            + '<button type="button" id="mma-rules" onclick="MMAnim.rules()" title="The rules on one page · กติกาหน้าเดียว · 규칙 한 페이지">📄 Rules</button>'
            + '<button type="button" id="mma-skip" onclick="MMAnim.stop()" aria-label="Skip the tutorial">✕</button></div>'
            + '<button type="button" class="mm-go mma-start" id="mma-start" onclick="MMAnim.begin()" title="เริ่มสอน · 튜토리얼 시작">▶ Start tutorial</button></div>';
        var dots = STEPS.map(function (x, k) { return '<i class="' + (k === i ? 'on' : k < i ? 'dn' : '') + '"></i>'; }).join('');
        return '<div class="mma-bar" id="mma-bar"><div class="mma-who" id="mma-who">' + who() + '</div>' + cap()
            + '<div class="mma-ctl"><span class="mma-dots" aria-label="Step ' + (i + 1) + ' of ' + STEPS.length + '">' + dots + '</span>'
            + '<button type="button" id="mma-pause" onclick="MMAnim.pause()" aria-label="' + (paused ? 'Play' : 'Pause') + '">' + (paused ? '▶' : '⏸') + '</button>'
            + '<button type="button" id="mma-next" onclick="MMAnim.next()" aria-label="Next step">⏭</button>'
            + '<button type="button" id="mma-again" onclick="MMAnim.restart()" aria-label="From the top">↺</button>'
            + '<button type="button" id="mma-rules" onclick="MMAnim.rules()" title="The rules on one page · กติกาหน้าเดียว · 규칙 한 페이지">📄 Rules</button>'
            + '<button type="button" id="mma-skip" onclick="MMAnim.stop()" aria-label="Skip the tutorial">✕</button></div>'
            + (i === STEPS.length - 1 ? '<div class="mma-endrow"><button type="button" class="mm-go mma-alt" id="mma-play" onclick="MMAnim.stop()">▸ Play</button><button type="button" class="mm-go" id="mma-try" onclick="MMAnim.tryIt()" title="ลองเล่นเองสั้นๆ · 직접 해 보기">▸ Try it</button></div>' : '') + '</div>';
    }
    function html() {
        var sc = tri >= 0 ? 'try mma-t' + tri : STEPS[i][4];
        return '<div class="mma mma-' + sc + (fx ? ' ' + fx : '') + (reduced() || wait ? ' still' : '') + '" id="mma">' + D().view(st.g, st.ui) + bar() + '</div>';
    }
    function after() {   // marks on the real screen: what this step is about
        var sc = tri >= 0 ? 'try' : STEPS[i][4], u = st.ui, hl = function (sel) { var e = document.querySelector('#mma ' + sel); if (e) e.classList.add('mma-hl'); };
        if (tri === 0) hl(u.peek ? '#mm-s-f0' : '#mm-peek'); if (tri === 1) hl(u.sel === 'b' ? '#mm-swap' : '#mm-s-b'); if (tri === 2) hl('#mm-res .mm-row.me');
        if (sc === 'deal') { hl('#mm-mine'); hl('.mm-fence'); } if (sc === 'pass') hl('#mm-strip'); if (sc === 'track') hl('#mm-guide');
        if (sc === 'me') hl(u.sel ? '#mm-swap' : '#mm-s-b');
        if (sc === 'peek') hl(u.peek ? '#mm-s-f1' : st.g.players[0].peek > 0 ? '#mm-peek' : u.sel ? '#mm-swap' : '#mm-s-b');
        if (sc === 'show') hl('#mm-res'); if (sc === 'end') hl('#mm-final');
    }
    function clear() { timers.forEach(clearTimeout); timers = []; if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; D().duck(false); } speaking = ''; }
    function paint() { D().render(); }
    /** say the voice lines of this step one after another, then go on */
    function say(list, k) {
        if (!on || paused) return;
        if (k >= list.length) { timers.push(setTimeout(function () { if (on && !paused) go(i + 1); }, 700)); return; }
        var f = list[k], len = (STEPS[i][2] || '').length;
        speaking = SPK[f] || COACH; var w = document.getElementById('mma-who'); if (w) w.textContent = who();
        var next = function () { if (aud) { aud.onended = null; aud = null; D().duck(false); } beat(f); say(list, k + 1); };
        played.push(VO + f + '.mp3');
        try {
            var x = aud = new Audio(VO + f + '.mp3'); D().duck(true);
            x.onended = function () { if (aud === x) next(); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; D().duck(false); timers.push(setTimeout(next, 1200 + len * 45)); } });
        } catch (e) { aud = null; D().duck(false); timers.push(setTimeout(next, 1200 + len * 45)); }
    }
    /** what moves after a voice line (each one also makes sure the timed moves of its step are done) */
    function beat(f) {
        var n = st.g.log.length;
        if (f === 'a2') upto(1);
        if (f === 'a3') upto(2);
        if (f === 'p3') upto(3);
        if (f === 'a4') st.ui.sel = 'b';
        if (f === 'p4') upto(4);
        if (f === 'a5') { peekF1(); st.ui.sel = 'b'; }
        if (f === 'p5') upto(5);
        if (st.g.log.length > n) D().cue('swap');
        fx = ''; paint();
    }
    function go(k) {
        clear();
        if (k >= STEPS.length) { i = STEPS.length - 1; paint(); return; }   // the last step waits on ▸ Play
        i = k; stateAt(k); fx = k === 0 ? 'mma-deal' : k === 5 || k === 6 ? 'mma-flip' : 'mma-pop';
        paint();
        var at = function (ms, fn) { timers.push(setTimeout(function () { if (on && !paused && i === k && tri < 0) { fn(); fx = ''; paint(); } }, ms)); };
        if (!paused) {
            if (k === 1) at(1300, function () { if (st.g.log.length < 1) { upto(1); D().cue('swap'); } });                       // Fox ↔ 🗑
            if (k === 2) at(1100, function () { if (st.g.log.length < 2) { upto(2); D().cue('bonus'); } });                      // Owl takes the 📡: Cat +3
            if (k === 4) { at(900, function () { if (st.g.players[0].peek > 0) st.ui.peek = true; });                              // 👁 on …
                at(3200, function () { if (peekF1()) D().cue('peek'); }); }                                                       // … 💼 2 = 🖼
            say(STEPS[k][0], 0);
        }
    }
    var M = '#mmModal ';
    var CSS = M + '.mma{position:relative;display:flex;flex-direction:column;gap:10px}'
        + M + '.mma .mm-top #mm-help,' + M + '.mma .mm-top #mm-resign,' + M + '.mma .mm-top #mm-back,' + M + '.mma .mm-top .mm-ch{display:none}'
        + M + '.mma-bar{position:sticky;bottom:0;display:flex;flex-direction:column;gap:6px;background:#0f172a;border:1px solid #f59e0b;border-radius:16px;padding:10px;box-shadow:0 -6px 18px rgba(15,23,42,.35);z-index:2}'
        + M + '.mma-who{position:absolute;top:-13px;left:12px;font-size:.78em;font-weight:900;line-height:1.6;color:#fde68a;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis;background:#0f172a;border:1px solid #f59e0b;border-radius:999px;padding:0 9px}'
        + M + '.mma-cap{font-weight:800;font-size:.95em;line-height:1.35;color:#fff;text-align:center;min-height:2.7em;display:flex;align-items:center;justify-content:center}'
        + M + '.mma-ctl{display:flex;align-items:center;gap:4px}' + M + '.mma-ctl button{background:#1e293b;border:1px solid #334155;color:#fde68a;border-radius:10px;min-width:36px;min-height:36px;font-weight:800;font-size:.9em;padding:0 8px}'
        + M + '.mma-dots{flex:1;display:flex;gap:4px}' + M + '.mma-dots i{width:8px;height:8px;border-radius:50%;background:#334155}' + M + '.mma-dots i.dn{background:#b45309}' + M + '.mma-dots i.on{background:#facc15}'
        + M + '.mma-endrow{display:flex;gap:8px}' + M + '.mma-endrow .mm-go{flex:1}' + M + '.mma-bar .mm-go{background:#facc15;color:#0f172a}' + M + '.mma-bar .mm-go.mma-alt{background:#1e293b;color:#fde68a;border:1px solid #334155}'
        + M + '.mma .mma-hl{outline:3px solid #f59e0b;outline-offset:3px;border-radius:14px;animation:mma-glow 1.2s ease-in-out infinite}'
        + '@keyframes mma-glow{50%{outline-color:rgba(245,158,11,.3)}}'
        + M + '.mma-deal .mm-seat{animation:mma-deal .5s ease-out both}' + M + '.mma-deal .mm-seat:nth-child(2){animation-delay:.12s}' + M + '.mma-deal .mm-seat:nth-child(3){animation-delay:.24s}'
        + M + '.mma-deal .mm-fence .mm-card{animation:mma-deal .5s .4s ease-out both}' + M + '.mma-deal #mm-mine .mm-card{animation:mma-pop .6s .7s ease-out both}@keyframes mma-deal{from{transform:translateY(-40px);opacity:0}}'
        + M + '.mma-pop .mm-card.hit,' + M + '.mma-pop #mm-mine.hit .mm-card,' + M + '.mma-pop .mm-kn{animation:mma-pop .45s ease-out}@keyframes mma-pop{40%{transform:scale(1.2)}}'
        + M + '.mma-flip .mm-card.up{animation:mma-flip .5s ease-out both}' + M + '.mma-flip .mm-row:nth-child(2) .mm-card{animation-delay:.12s}' + M + '.mma-flip .mm-row:nth-child(3) .mm-card{animation-delay:.24s}' + M + '.mma-flip .mm-row:nth-child(4) .mm-card{animation-delay:.36s}'
        + '@keyframes mma-flip{from{transform:rotateY(90deg);opacity:.2}}'
        + M + '.mma.still *{animation:none!important}'
        + M + '.mma .mm-card,' + M + '.mma #mm-swap,' + M + '.mma #mm-peek,' + M + '.mma #mm-next{pointer-events:none}'
        + M + '.mma .mm-show #mm-next,' + M + '.mma .mm-end>.mm-go,' + M + '.mma .mm-end>.mm-x{display:none}'
        + M + '.mma-ctl #mma-rules{white-space:nowrap;font-size:.8em}'
        + '@media (max-width:359px){' + M + '.mma-ctl{gap:3px}' + M + '.mma-ctl button{min-width:32px;padding:0 5px}' + M + '.mma-dots{gap:3px;min-width:0;flex-wrap:wrap}' + M + '.mma-dots i{width:6px;height:6px}' + M + '.mma-ctl #mma-rules{font-size:.72em}}'
        + M + '.mma-try .mm-card.back,' + M + '.mma-try #mm-swap,' + M + '.mma-try #mm-peek{pointer-events:auto}' + M + '.mma-bar .mma-endrow .mm-go,' + M + '.mma-bar #mma-play{min-height:48px}';
    CSS += '#mmModal .mma-bar .mma-start{width:100%;min-height:52px;font-size:1.1em;font-weight:900}';   // V101.460 the big ▶ Start tutorial
    function css() { if (document.getElementById('mma-css')) return; var s = document.createElement('style'); s.id = 'mma-css'; s.textContent = CSS; document.head.appendChild(s); }
    window.MMAnim = {
        start: function () { if (!D() || !R()) return false; css(); on = true; paused = true; wait = true; played = []; i = 0; tri = -1; hints = 0; stateAt(0); D().set({ html: html, after: after, tap: tap }); clear(); fx = ''; paint(); return true; },   // V101.460 opens paused on step 1: nothing plays until ▶ Start tutorial,
        begin: function () { if (!on || !wait) return; wait = false; paused = false; go(0); },   // V101.460 the user's tap: the first voice plays inside it
        tryIt: function () { if (!on) return; clear(); wait = false; paused = false; hints = 0; tryState(); tryGo(0); },
        stop: function (quiet) {   // ✕ / ▸ Play / the game closed: never again on its own
            if (!on) return; clear(); on = false; wait = false; tri = -1; D().put('mmAnimSeen', '1'); if (!quiet) D().resume();
        },
        pause: function () { if (!on) return; if (wait) return MMAnim.begin(); paused = !paused; if (paused) clear(); paint(); if (!paused) say(STEPS[i][0], 0); },
        next: function () { if (on) { wait = false; paused = false; go(Math.min(i + 1, STEPS.length - 1)); } },
        restart: function () { if (on) { wait = false; paused = false; go(0); } },
        rules: function () { if (!on) return; paused = true; clear(); D().put('mmAnimSeen', '1'); MM.tour(); },   // the one-page rules; ✕ / ▸ there comes back here
        active: function () { return on; },
        // for scripts/midnight-anim-qa.cjs
        _i: function () { return i; }, _try: function () { return tri; }, _hints: function () { return hints; }, _paused: function () { return paused; }, _wait: function () { return wait; }, _played: function () { return played.slice(); }, _steps: STEPS, _st: function () { return st; }
    };
})();
