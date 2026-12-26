/* V101.453 🎲 House Rule · practice with 🤖, game 12 (owner approved 2026-12-03, docs/features/house-rule.md; our own rules) — the first
   game on the 🧰 game kit (game-kit.js): the popup, 🔊 / ❓ / ✕, 🎵 music, the one-page voiced tour, the lobby, the bot seats, the
   turn clock, the end row and 🏆 All time Top 5 all come from GameKit. Rules + bots in house-rules.js.
   A hidden house rule decides which cards may join the row. You + 1–3 bots; one 🥄 sets both the rule level and the bots'.
   My turn: tap a card ▸ ▶ Play (fits → ✓ in the row, else ✗ under the last ✓ and I draw 1), or 💡 Guess ▸ 1 of the 8 rule cards ▸
   Confirm (right = I win, wrong = ❤ −1 and that card is crossed out for everyone). An empty hand wins; after 40 turns the fewest
   cards wins (🤝 shared). ⏱ 30 s a turn: out of time = the tapped card, else a random card; the clock never guesses.
   No pts, no beri. Kept: hrSeats, hrLevel, hrSound, hrStats (+ hrTourSeen). game_plays: game 'house', mode '<n>p-l<lv>', rounds =
   turns, score = my cards left (0 on a win), win 'w' when I win (a shared cap win counts), res per my turn p ✓ · x ✗ · g right 💡 ·
   m wrong 💡 · o out of time. Opens at LV.8 (game-lock.js). window.houseOpen, window.HR (tests).
   V101.485 the 🎬 step tutorial (house-anim.js, HRAnim on game-tutor.js; owner-approved script 2026-12-08, docs/features/house-tutorial.md)
   paints these same screens through HR._demo — the first open (hrAnimSeen) shows it paused on step 1; ❓ replays it outside a game
   (mid-game ❓ keeps the one-page tour); while it is open the table's buttons only knock on it, no game_plays row.
   V101.492 (owner 2026-12-08, docs/features/house-rule.md rules 26–30): the 💡 Rules panel is open by default during play, with
   `n/8 left`; a tap strikes a rule as my own private note (ui.note, per game, changes nothing); every card and every colour in text
   carries its shape (🔴● 🟡▲ 🟢■ 🔵◆, HouseRules.dot / tag); ⬅ Players / ↻ Play again end the step tutorial (its own ▸ Play is gone
   from the end screen, house-anim.js). */
(function () {
    'use strict';
    var R = function () { return window.HouseRules; };
    var g = null, ui = null, demo = null;   // demo: V101.485 the step tutorial (house-anim.js) paints the table from its own state
    var CSS = '#hrModal .hr-turn{font-size:.72em;font-weight:800;color:#a7f3d0;white-space:nowrap;margin-right:2px}'
        + '#hrModal .hr-seat .st{font-size:.95em;min-height:1.1em}#hrModal .hp{letter-spacing:-1px;font-size:.9em;color:#f87171}'
        + '#hrModal .hr-cd{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:34px;height:46px;border-radius:7px;border:2px solid;font-weight:900;line-height:1;flex:none;box-sizing:border-box;padding:0;position:relative}'
        + '#hrModal .hr-cd i{font-style:normal;font-size:.62em}#hrModal .hr-cd b{font-size:1.1em}'
        + '#hrModal .hr-cd s{position:absolute;left:2px;top:1px;text-decoration:none;font-size:10px;line-height:1;font-weight:900}#hrModal .hr-x .hr-cd s{font-size:7px;left:1px}'   // V101.492 the colour's shape in the corner
        + '#hrModal .k0{background:#fee2e2;border-color:#dc2626;color:#991b1b}#hrModal .k1{background:#fef9c3;border-color:#ca8a04;color:#854d0e}#hrModal .k2{background:#dcfce7;border-color:#16a34a;color:#166534}#hrModal .k3{background:#dbeafe;border-color:#2563eb;color:#1e40af}'
        + '#hrModal .hr-rowbox{background:#0a1d14;border:1px solid #23533d;border-radius:12px;padding:6px 6px 4px}'
        + '#hrModal .hr-row{display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 4px;scrollbar-width:thin;min-height:80px;align-items:flex-start}'
        + '#hrModal .hr-col{display:flex;flex-direction:column;align-items:center;flex:none}#hrModal .hr-col.last>.hr-cd{box-shadow:0 0 0 2px #fbbf24}'
        + '#hrModal .hr-x{display:flex;flex-direction:column;align-items:center;margin-top:2px}#hrModal .hr-x .hr-cd{width:26px;height:32px;font-size:.78em;transform:rotate(-10deg);opacity:.9}#hrModal .hr-x .hr-cd+.hr-cd{margin-top:-18px;transform:rotate(8deg)}'
        + '#hrModal .hr-x .hr-cd::after{content:"✗";position:absolute;right:-5px;top:-6px;font-size:.8em;color:#f87171;text-shadow:0 0 2px #000}'
        + '#hrModal .hr-line{font-size:.82em;font-weight:800;color:#fde68a;text-align:center;min-height:1.3em;line-height:1.3}'
        + '#hrModal .hr-fold{display:flex;align-items:center;gap:6px;width:100%;border:1px solid #23533d;background:#143326;color:#ecfdf5;border-radius:12px;padding:7px 10px;font-weight:800;font-size:.85em;text-align:left}'
        + '#hrModal .hr-fold small{margin-left:auto;color:#fde68a;font-weight:800;white-space:nowrap}#hrModal .hr-fold.open{border-radius:12px 12px 0 0;padding:5px 10px}'
        + '#hrModal .hr-panel .hr-rules{gap:2px;background:#0a1d14;border:1px solid #23533d;border-top:0;border-radius:0 0 12px 12px;padding:4px}'   // V101.492 the panel, open
        + '#hrModal .hr-panel .hr-rl{padding:3px 6px;font-size:.72em;border-radius:8px;line-height:1.25;min-height:24px;cursor:pointer}#hrModal .hr-panel .hr-rl:disabled{cursor:default}'
        + '#hrModal .hr-panel .hr-rl>i{width:15px;height:15px;line-height:15px}'
        + '#hrModal .hr-panel .hr-rl{justify-content:flex-start}#hrModal .hr-rl.my>span{text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:#fbbf24;color:#86c9a8}#hrModal .hr-rl.my>i{background:#b45309;color:#fff}'   // my note: an amber strike, my own (✗ = crossed for all)
        + '#hrModal .hr-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}'
        + '#hrModal .hr-rl{display:flex;gap:6px;align-items:center;width:100%;box-sizing:border-box;background:#143326;border:1px solid #23533d;border-radius:10px;padding:6px 8px;color:#ecfdf5;font-size:.8em;font-weight:700;text-align:left;line-height:1.3}'
        + '#hrModal .hr-rl>i{font-style:normal;flex:none;width:18px;height:18px;border-radius:50%;background:#23533d;font-size:.8em;line-height:18px;text-align:center}'
        + '#hrModal .hr-rl.out{opacity:.45;text-decoration:line-through}#hrModal button.hr-rl.on{background:#b45309;border-color:#f59e0b}#hrModal .hr-rl.sec{background:#1c3a2a;border-color:#22c55e;box-shadow:0 0 0 2px #22c55e;opacity:1;text-decoration:none}'
        + '#hrModal .hr-mine{display:flex;align-items:center;gap:8px;font-size:.78em;font-weight:800;color:#a7f3d0}#hrModal .hr-mine .hr-tm{flex:1}'
        + '#hrModal .hr-hand{display:flex;flex-wrap:wrap;gap:5px;justify-content:center}#hrModal .hr-hand button.hr-cd{cursor:pointer;transition:transform .12s}#hrModal .hr-hand button.hr-cd.on{transform:translateY(-5px);box-shadow:0 0 0 3px #fbbf24}#hrModal .hr-hand button.hr-cd:disabled{cursor:default;opacity:.8}'
        + '#hrModal .hr-acts{display:flex;gap:8px}#hrModal .hr-acts>button{flex:1;min-width:0}#hrModal .hr-alt{border:1px solid #23533d;border-radius:14px;background:#143326;color:#ecfdf5;font-weight:900;padding:10px 8px;min-height:48px;white-space:nowrap;font-size:.95em}#hrModal .hr-alt:disabled{opacity:.45;cursor:default}'
        + '#hrModal .hr-acts .hr-go{padding:10px 6px;font-size:.95em;overflow:hidden;text-overflow:ellipsis}'
        + '@media (max-width:359px){#hrModal .hr-cd{width:31px;height:42px}#hrModal .hr-hand{gap:4px}#hrModal .hr-panel .hr-rl{font-size:.68em;padding:2px 5px;min-height:21px}}'
        // Short screens keep the rules panel open. The list scrolls inside itself, so the hand and Play / Guess stay on screen.
        + '@media (max-height:800px),(min-width:700px) and (max-height:1100px){'
        + '#hrModal .modal-content:has(.hr-play){display:flex;flex-direction:column;overflow:hidden;height:var(--gvh-hrModal,calc(100dvh - 16px));max-height:var(--gvh-hrModal,calc(100dvh - 16px))}'
        + '#hrModal .modal-content:has(.hr-play)>#hr-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;overflow:hidden}'
        + '#hrModal .hr-play{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;overflow:hidden}'
        + '#hrModal .hr-play>.hr-panel{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;overflow:hidden}'
        + '#hrModal .hr-play>.hr-seats,#hrModal .hr-play>.hr-rowbox,#hrModal .hr-play>.hr-line,#hrModal .hr-play>.hr-mine,#hrModal .hr-play>.hr-hand,#hrModal .hr-play>.hr-acts{flex:0 0 auto}'
        + '#hrModal .hr-panel .hr-fold{flex:0 0 auto;min-height:28px}'
        + '#hrModal .hr-panel .hr-rules{flex:1 1 auto;min-height:48px;overflow-y:scroll;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#f59e0b #0a1d14;box-shadow:inset 0 -12px 10px -8px rgba(245,158,11,.75)}'
        + '#hrModal .hr-panel .hr-rules::-webkit-scrollbar{width:8px}#hrModal .hr-panel .hr-rules::-webkit-scrollbar-thumb{background:#f59e0b;border-radius:8px}#hrModal .hr-panel .hr-rules::-webkit-scrollbar-track{background:#0a1d14}'
        + '#hrModal .hr-lobby .hr-rule1{line-height:1.25}#hrModal .hr-lobby .hr-pick button{min-height:40px;padding:4px 2px 3px}#hrModal .hr-lobby #hr-pod{min-height:34px;padding:4px 8px}#hrModal .hr-lobby #hr-start{min-height:42px;padding:6px 8px}}';

    var K = GameKit.create({
        key: 'hr', game: 'house', name: 'House Rule', icon: '🎲', th: 'กฎบ้าน', ko: '하우스 룰',
        theme: { bg: '#0d2419', card: '#143326', line: '#23533d', accent: '#b45309', hi: '#f59e0b', title: '#fde68a', text: '#e2e8f0', soft: '#a7f3d0', mute: '#86c9a8', ink: '#ecfdf5' },
        rule: ['A secret house rule decides which cards may join the row<br>Play, read ✓ / ✗ · 💡 name the rule or empty your hand',
            'กฎลับข้อหนึ่งตัดสินว่าไพ่ใบไหนวางต่อแถวได้ · วางไพ่ ดู ✓ ✗ แล้วทายกฎ หรือวางให้หมดมือ', '숨은 규칙이 줄에 낼 수 있는 카드를 정해요 · 카드를 내고 ✓ ✗를 보고 규칙을 맞히거나 손패를 비우세요'],
        tour: [['มีกฎลับหนึ่งข้อ ตัดสินว่าไพ่ใบไหนวางต่อแถวได้', 'A secret house rule decides which cards may join the row'],
            ['วางไพ่หนึ่งใบ เข้ากฎอยู่ในแถว ไม่เข้ากฎวางใต้แถวแล้วจั่วเพิ่มหนึ่งใบ', 'Play a card: fits → ✓ in the row · doesn\'t fit → ✗ under it, draw 1'],
            ['ใบก่อนหน้า หมายถึงใบล่าสุดที่อยู่ในแถว', '"The last card" = the last ✓ card in the row'],
            ['หรือทายกฎจากแปดข้อ ถูกชนะทันที ผิดเสียหัวใจ มีสองดวง', '💡 Or name the rule from 8 · right = win · wrong = lose ❤ (you have 2)'],
            ['ไพ่หมดมือก็ชนะ ตาละสามสิบวินาที หมดเวลาสุ่มไพ่ให้', 'Empty your hand to win too · ⏱ 30 s a turn, out of time = a random card']],
        voice: 'house-voice/t', music: 'assets/sounds/house-bgm.mp3',
        seats: [2, 4], seat: 4, level: 2, turn: 30, botMs: [700, 1700], back: 'lobby',
        timeout: ['out of time = a random card is played', 'หมดเวลา = สุ่มไพ่ในมือให้หนึ่งใบ', '시간 초과 = 손패에서 무작위 카드'],
        bots: [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102']],
        css: CSS,
        lobby: function (K) { return '<div class="hr-note" id="hr-lvnote" title="' + K.tt('🥄 one condition · 🥄🥄 two · 🥄🥄🥄 number + colour', 'ระดับ 🥄 ตั้งทั้งความยากของกฎและฝีมือบอท', '🥄 단계가 규칙 난이도와 봇 실력을 함께 정해요') + '">🥄 sets both: the rule and the bots</div>'
            + '<button type="button" class="hr-alt" id="hr-pod" style="width:100%;font-size:.85em" onclick="HR.pod()" title="' + K.tt('Listen to the 5-minute podcast about this game (Thai)', 'ฟังพอดแคสต์ของเกมนี้ 5 นาที', '이 게임의 5분 팟캐스트 듣기 (태국어)') + '">' + podLabel() + '</button>'; },
        reset: function () { podStop(); quit(); g = null; ui = null; },   // V101.492 ⬅ Players / ↻ Play again on the tutorial's end screen end it
        onClose: function () { podStop(); if (window.HRAnim && HRAnim.active()) HRAnim.stop(true); demo = null; },   // V101.485 ✕ ends the tutorial for good (hrAnimSeen)
        tutorial: function () { podStop(); return !!(!g && window.HRAnim && HRAnim.start()); },   // V101.485 the first open (hrAnimSeen) and ❓ outside a game
        start: function (K, seed) { podStop(); quit(); g =R().create(K.players(), seed, K.cfg.lv); ui = { id: K.newId(), sel: -1, guess: false, pick: -1, open: true, note: [], res: [], rec: false }; step(true); },   // V101.492 the panel open, no notes
        view: function (K) { return demo ? demo.html() : !g ? '' : g.over ? endHtml() : tableHtml(); },
        log: function (K) { if (!g || demo) return null; var w = won(); return { id: ui.id, n: g.turns, done: !!g.over, mode: K.mode(), win: g.over ? (w ? 'w' : 'l') : null, score: g.over ? String(w ? 0 : g.players[0].hand.length) : '', res: ui.res }; },
        after: function () { var r = document.getElementById('hr-row'); if (r) r.scrollLeft = r.scrollWidth; if (demo && demo.after) demo.after(); }
    });
    var esc = K.esc;
    // V101.567 🎧 the game's podcast in the lobby (owner 2026-12-20; a NotebookLM Audio Overview, house-voice/podcast.mp3, Thai, 5:19):
    // one tap plays, the next pauses; the 🎵 music ducks under it; ▸ Start, ❓, ✕ stop it. shortcut: no seek bar, add one if a longer episode ships.
    var pod = null;
    function podOn() { return !!(pod && !pod.paused && !pod.ended); }
    function podLabel() { return podOn() ? '⏸ Podcast' : '🎧 Podcast · 5:19'; }
    function podPaint() { var b = document.getElementById('hr-pod'); if (b) b.textContent = podLabel(); }
    function podStop() { if (podOn()) { pod.pause(); K.duck(false); } podPaint(); }
    function quit() { if (demo && window.HRAnim && HRAnim.active()) HRAnim.stop(true); demo = null; }   // V101.492 the tutorial ends, quietly (no lobby paint)
    function won() { return !!(g && g.over && g.over.win.indexOf(0) >= 0); }
    function card(k, tag, extra) {
        var f = R().face(k), t = tag || 'span';
        return '<' + t + ' class="hr-cd k' + f.c + '"' + (extra || '') + ' aria-label="' + R().CNAME[f.c] + ' ' + f.n + '"><s aria-hidden="true">' + R().SHAPES[f.c] + '</s><i aria-hidden="true">' + R().COLORS[f.c] + '</i><b>' + f.n + '</b></' + t + '>';   // V101.492 + the shape
    }
    function hearts(n) { var s = ''; for (var i = 0; i < R().HEARTS; i++) s += i < n ? '❤' : '·'; return s; }
    function ruleText(id) { return R().tag(R().rule(id).en); }   // V101.492 🔴 → 🔴● in every rule text

    // ---- turns ------------------------------------------------------------------------------------------------------------------
    /** after every move: the end, my turn (the clock) or a bot's (0.7–1.7 s) */
    function step(first) {
        if (!g) return;
        if (g.over) return finish();
        if (g.turn === 0) { ui.sel = -1; ui.guess = false; ui.pick = -1; K.clockStart(function () { if (!g || g.over || g.turn !== 0) return; var sel = ui.sel; ui.res.push('o'); R().timeout(g, 0, sel); after0(); }); }
        else { var s = g.turn; K.bot(function () { if (!g || g.over || g.turn !== s) return; R().botTurn(g, s); sound(); step(); }); }
        if (!first) K.render();
    }
    function sound() { var l = g.last; if (!l) return; K.cue(l.act === 'guess' ? (l.right ? (l.s === 0 ? 'win' : 'lose') : 'call') : l.fit ? 'say' : 'no'); }
    function after0() { sound(); step(); }
    function finish() {
        K.clockStop();
        if (!ui.rec) { ui.rec = true; K.record(won()); K.cue(won() ? 'win' : 'lose'); }
        K.render();
    }
    function mine() { return g && !g.over && g.turn === 0; }
    var HR = window.HR = {
        _g: function () { return g; }, _ui: function () { return ui; }, K: K,
        pod: function () {
            if (podOn()) return podStop();
            if (!pod) { pod = new Audio('house-voice/podcast.mp3'); pod.onended = function () { K.duck(false); podPaint(); }; }
            K.duck(true); var p = pod.play(); if (p && p.catch) p.catch(function () { K.duck(false); podPaint(); }); podPaint();
        },
        sel: function (i) { if (demo) return demo.tap && demo.tap('sel', i); if (!mine() || ui.guess) return; ui.sel = ui.sel === i ? -1 : i; K.cue('tap'); K.render(); },
        play: function () { if (demo) return demo.tap && demo.tap('play'); if (!mine() || ui.sel < 0) return; K.clockStop(); var r = R().play(g, 0, ui.sel); if (!r.ok) return; ui.res.push(r.fit ? 'p' : 'x'); after0(); },
        guess: function (on) { if (demo) return demo.tap && demo.tap('guess', on ? 1 : 0); if (!mine() || (on && g.players[0].hearts <= 0)) return; ui.guess = !!on; ui.pick = -1; ui.sel = -1; K.render(); },
        pick: function (j) { if (demo) return demo.tap && demo.tap('pick', j); if (!mine() || !ui.guess || g.crossed[j]) return; ui.pick = j; K.cue('tap'); K.render(); },
        confirm: function () { if (demo) return demo.tap && demo.tap('confirm'); if (!mine() || !ui.guess || ui.pick < 0) return; K.clockStop(); var r = R().guess(g, 0, ui.pick); if (!r.ok) return; ui.res.push(r.right ? 'g' : 'm'); ui.guess = false; after0(); },
        note: function (j) { if (demo) return demo.tap && demo.tap('note', j); if (!g || g.over || !ui || g.crossed[j] == null || g.crossed[j]) return; ui.note = ui.note || []; ui.note[j] = !ui.note[j]; K.cue('tap'); K.render(); },   // V101.492 my own strike-out
        fold: function () { if (demo) return demo.tap && demo.tap('fold'); if (!ui) return; ui.open = !ui.open; K.render(); },
        _demo: {   // V101.485 for house-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { demo = d; K.render(); }, render: function () { K.render(); }, duck: K.duck, cue: K.cue,
            put: function (k, v) { K.put(k, String(v)); },
            resume: function () { demo = null; K.render(); },   // ▸ Play / ✕: back to the lobby
            tap: function (k, v) { if (demo && demo.tap) return demo.tap(k, v); },
            view: function (s) {   // the real table drawn from the tutorial's state (the game's own tableHtml / endHtml)
                var og = g, ou = ui;
                g = s.g; ui = s.ui;
                try { return !g ? K.lobbyHtml() : g.over ? endHtml() : tableHtml(); }
                finally { g = og; ui = ou; }
            }
        }
    };
    window.houseOpen = function () { K.open(); };

    // ---- the table --------------------------------------------------------------------------------------------------------------
    function seats() {
        return '<div class="hr-seats" id="hr-seats">' + g.players.map(function (p, s) {
            return '<div class="hr-seat' + (s ? '' : ' me') + (g.turn === s ? ' now' : '') + '">' + K.face(s, 22, g.players) + K.seatName(s, g.players)
                + '<span>🃏 ' + p.hand.length + ' <span class="hp" aria-label="' + p.hearts + ' hearts">' + hearts(p.hearts) + '</span></span><span class="st">' + (g.turn === s ? '⏳' : '') + '</span></div>';
        }).join('') + '</div>';
    }
    function rowHtml() {
        return '<div class="hr-rowbox"><div class="hr-row" id="hr-row" role="list" aria-label="The row">' + g.row.map(function (r, i) {
            var last = i === g.row.length - 1;
            return '<div class="hr-col' + (last ? ' last' : '') + '" role="listitem"' + (last ? ' title="' + K.tt('The last ✓ card', 'ใบล่าสุดในแถว', '줄의 마지막 카드') + '"' : '') + '>' + card(r.k) + (r.x.length ? '<div class="hr-x">' + r.x.map(function (k) { return card(k); }).join('') + '</div>' : '') + '</div>';
        }).join('') + '</div></div>';
    }
    function lineText() {
        var l = g.last; if (!l) return g.turn === 0 ? 'Your turn · the row starts with ' + R().label(g.row[0].k) : '';
        var who = l.s === 0 ? 'You' : K.name(l.s, g.players), t = l.why === 'time' ? '⏱ ' : '';
        if (l.act === 'guess') return who + ' guessed “' + esc(ruleText(g.cards[l.j])) + '” ✗ · ❤ −1';
        return t + who + ' played ' + R().label(l.k) + (l.fit ? ' ✓' : ' ✗' + (l.drew ? ' and drew 1' : ' (no cards left to draw)'));
    }
    /** the 8 rule cards; mode: '' a plain list (the end) · 'pick' the 💡 sheet · 'note' V101.492 the open panel (a tap = my own note) */
    function rulesHtml(mode) {
        var btn = !!mode, pick = mode === 'pick' || mode === true;
        return '<ol class="hr-rules" id="hr-rules">' + g.cards.map(function (id, j) {
            var out = g.crossed[j], r = R().rule(id), sec = g.over && id === g.secret, tag = btn ? 'button' : 'li', my = !out && !sec && !!(ui.note && ui.note[j]);
            var at = ' class="hr-rl' + (out ? ' out' : '') + (my ? ' my' : '') + (pick && ui.pick === j ? ' on' : '') + (sec ? ' sec' : '') + '" id="hr-r' + j + '" title="' + esc(R().tag(r.th)) + '"'
                + (btn ? ' type="button" onclick="HR.' + (pick ? 'pick' : 'note') + '(' + j + ')"' + (out ? ' disabled' : '') + ' aria-pressed="' + (pick ? ui.pick === j : my) + '"' : '');
            return (btn ? '<li>' : '') + '<' + tag + at + '><i aria-hidden="true">' + (sec ? '🎲' : out ? '✗' : j + 1) + '</i><span>' + esc(R().tag(r.en)) + '</span></' + tag + '>' + (btn ? '</li>' : '');
        }).join('') + '</ol>';
    }
    /** V101.492 how many rules are left to me: 8 − crossed out − my own notes */
    function left() { var n = 0; g.cards.forEach(function (id, j) { if (!g.crossed[j] && !(ui.note && ui.note[j])) n++; }); return n; }
    function panel() {
        var n = left(), all = g.cards.length;
        return '<div class="hr-panel"><button type="button" class="hr-fold' + (ui.open ? ' open' : '') + '" id="hr-fold" onclick="HR.fold()" aria-expanded="' + !!ui.open + '">💡 Rules (' + all + ')'
            + '<small id="hr-left" title="' + K.tt(n + ' of ' + all + ' rules left', 'เหลือ ' + n + ' จาก ' + all + ' ข้อ', all + '개 중 ' + n + '개 남음') + '">' + n + '/' + all + ' left</small>' + (ui.open ? '▴' : '▾') + '</button>'
            + (ui.open ? rulesHtml('note') : '') + '</div>';
    }
    function tableHtml() {
        var me = g.players[0], my = mine(), body;
        if (my && ui.guess) {
            body = '<div class="hr-mine"><span>💡 Name the rule · <span class="hp">' + hearts(me.hearts) + '</span></span>' + K.clockHtml(demo ? 30 : null) + '</div>' + rulesHtml('pick')
                + '<div class="hr-acts"><button type="button" class="hr-alt" id="hr-cancel" onclick="HR.guess(0)">✕ Cancel</button><button type="button" class="hr-go" id="hr-confirm" onclick="HR.confirm()"' + (ui.pick < 0 ? ' disabled' : '') + '>💡 Confirm</button></div>';
        } else {
            var sel = my && ui.sel >= 0 ? me.hand[ui.sel] : null;
            body = panel()
                + '<div class="hr-mine"><span>Your hand · <span class="hp">' + hearts(me.hearts) + '</span></span>' + (my ? K.clockHtml(demo ? 30 : null) : '') + '</div>'
                + '<div class="hr-hand" id="hr-hand">' + me.hand.map(function (k, i) { return card(k, 'button', ' type="button" id="hr-c' + i + '" onclick="HR.sel(' + i + ')"' + (my ? '' : ' disabled') + ' aria-pressed="' + (ui.sel === i) + '"').replace('class="hr-cd', 'class="hr-cd' + (my && ui.sel === i ? ' on' : '')); }).join('') + '</div>'
                + '<div class="hr-acts"><button type="button" class="hr-go" id="hr-play" onclick="HR.play()"' + (sel === null ? ' disabled' : '') + '>▶ Play' + (sel !== null ? ' ' + R().label(sel) : '') + '</button>'
                + '<button type="button" class="hr-alt" id="hr-guess" onclick="HR.guess(1)"' + (my && me.hearts > 0 ? '' : ' disabled') + ' title="' + K.tt('Guess the rule', 'ทายกฎ', '규칙 맞히기') + '">💡 Guess</button></div>';
        }
        return '<div class="hr hr-play">' + K.top('🎲 House Rule', '<span class="hr-turn" id="hr-turn" title="' + K.tt('At most ' + R().CAP + ' turns, then the fewest cards wins', 'ไม่เกิน ' + R().CAP + ' ตา แล้วไพ่เหลือน้อยสุดชนะ', '최대 ' + R().CAP + '턴, 그 뒤 카드가 가장 적은 사람이 승리') + '">Turn ' + Math.min(R().CAP, g.turns + 1) + '</span>') + seats() + rowHtml()
            + '<div class="hr-line" id="hr-line" aria-live="polite">' + lineText() + '</div>' + body + '</div>';
    }

    // ---- the end ----------------------------------------------------------------------------------------------------------------
    function endHtml() {
        var w = g.over.win, me = won(), how = g.over.how;
        var who = w.length > 1 ? '🤝 ' + w.map(function (s) { return s === 0 ? 'You' : K.name(s, g.players); }).join(' · ') + ' share it' : me ? '🏆 You win' : K.name(w[0], g.players) + ' wins';
        var why = how === 'guess' ? '💡 named the rule' : how === 'empty' ? '🃏 emptied the hand' : '⏱ ' + R().CAP + ' turns · fewest cards in hand';
        return K.endHtml('🎲 ' + (me ? 'You win' : 'Result'), '<div class="hr-res' + (me ? ' win' : '') + '" id="hr-final">' + who + '<small>' + why + ' · turn ' + g.turns + '</small></div>'
            + '<div class="hr-lab">The house rule</div>' + rulesHtml(''));
    }
})();
