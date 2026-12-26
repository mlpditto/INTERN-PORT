/* V101.477 ◈ Mosaic Auction · a sealed-bid tile auction on a 3×3 board vs 🤖, game 16 (owner approved 2026-12-06,
   docs/features/mosaic-auction.md; our own open idea, our own name, art and look). On the 🧰 game kit
   (game-kit.js): popup, 🎵 (the BGM-only toggle, kept as mosMusic) / 🔊 / ❓ / ✕, the one-page tour (the doc's 6 rules-page lines,
   English first + Thai under, silent until 🔈 Listen — voices recorded later), the lobby (seats 6 · 7 · 8, 🥄 levels, kept as
   mosSeats / mosLevel), the bot seats, the end row and 🏆 All time Top 5 come from GameKit. Rules + bots in mosaic-rules.js.
   A game = 7 rounds: Choose a shape (20 s, ● ▲ ■, Lock) → Place your bid (25 s, tap coins, Clear, Seal bid · n) → Round reveal (5 s,
   or Next round) → after round 7 "Placing tiles…" → the result (my board as the system laid it, lines · cells · coins left, the
   places of the whole table, every Secret price, my bid history). My board / Round history / 📄 Rules open any time in play.
   Rule 11: every screen, colour, sound and aria-live line during play is drawn from MosaicRules.view(g, 0) only — the winner of a
   shape (me included) gets exactly what everyone gets; my board stays an empty preview until the end.
   game_plays: game 'mosaic', mode '<n>p-l<lv>', score = my lines, win 'w' on a (shared) 1st place, res = ['p<place>', 'l<lines>',
   'c<cells>', 'k<coins left>'] (+ 'z' when I was in the bottom group). Opens at LV.5 (game-lock.js, owner 2026-12-06).
   window.mosaicOpen, window.MOS (tests). Stage 2 (own PR): 🌐 friends rooms with the secrets kept server-side. */
(function () {
    'use strict';
    var R = function () { return window.MosaicRules; };
    var g = null, ui = null, rulesOpen = false, demo = null;   // V101.494 demo = the step tutorial (mosaic-anim.js) while it shows
    var MS = { gap: 450, place: 1400, reveal: 5000 }, SEC = { choose: 20, bid: 25 };
    var SHC = ['#f5b981', '#5eead4', '#d8c4f8'];   // ● copper · ▲ teal · ■ lilac (the same for every seat)
    var TOUR = [
        ['เจ็ดรอบ แต่ละรอบเลือกรูปทรง ● ▲ ■ แล้วประมูลด้วยเหรียญแบบปิดซองค่ะ', '7 rounds. Each round: pick a shape ● ▲ ■, then bid coins for it in secret.', '7라운드 · 매 라운드 도형 ● ▲ ■ 를 고르고 비밀로 입찰'],
        ['เหรียญที่ยื่นประมูลต้องจ่ายทุกเหรียญ จะชนะหรือแพ้ก็ตาม ยื่นอย่างน้อยหนึ่งทุกรอบ ยื่นศูนย์จะไปอยู่ท้ายตารางค่ะ', 'Every coin you bid is paid, win or lose. Bid at least 1 each round — a 0 puts you at the bottom.', '입찰한 코인은 이기든 지든 모두 지불 · 매 라운드 최소 1 · 0이면 꼴찌 그룹'],
        ['คนให้สูงสุดในทรงนั้นได้แผ่นเท่าจำนวนคนที่เลือกทรงนั้น ถ้าเสมอกันแบ่งเท่ากัน ปัดเศษทิ้งค่ะ', 'The top bid on a shape wins one tile for each player who picked it. Ties share, rounded down.', '최고 입찰자가 그 도형을 고른 인원수만큼 타일 획득 · 동점은 나눠 갖고 내림'],
        ['ไม่มีใครถูกบอกว่าใครชนะ เห็นแค่ราคา และราคาที่แพงที่สุดของรอบจะเป็นความลับค่ะ', 'Nobody is told who won. Only the price shows — and the dearest price of the round stays Secret.', '누가 이겼는지 아무도 모름 · 가격만 공개 · 라운드 최고가는 비밀'],
        ['จบเกม ระบบวางแผ่นของเราให้ได้เส้นมากที่สุด ทั้งแนวนอน แนวตั้ง และแนวทแยงค่ะ', 'At the end your tiles are laid for the most lines (rows, columns, diagonals).', '끝나면 타일이 가장 많은 줄(가로·세로·대각선)이 되도록 놓여요'],
        ['เส้นมากที่สุดชนะ เท่ากันดูช่องที่เติม แล้วดูเหรียญที่เหลือค่ะ', 'Most lines → most cells → most coins left wins.', '줄 → 채운 칸 → 남은 코인 순으로 승리']];
    var CSS = '#mosModal .mos-rcard{display:flex;flex-direction:column;gap:6px;padding:8px 12px;background:#172a39;border:1px solid #2a4257;border-radius:14px;min-width:0;align-items:stretch;text-align:left}#mosModal .mos-rcard>*{width:100%;box-sizing:border-box}'   // V101.536: Round · phase · ⏱ in ONE padded card, so the Coach outline (outside it) never touches the text
        + '#mosModal .mos-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:900;color:#f5d0a9;font-size:.92em;min-width:0}#mosModal .mos-head small{color:#9fb8cc;font-weight:800;font-size:.82em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#mosModal .mos-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
        + '#mosModal .mos-pick{grid-auto-flow:row;grid-template-columns:repeat(4,minmax(0,1fr))}#mosModal .mos-seat .st{font-size:1.05em;line-height:1.1;min-height:1.1em}#mosModal .mos-seat .bs{font-size:.86em;color:#9fb8cc;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}#mosModal .mos-seat .bs.ok{color:#b7e59a}'
        + '#mosModal .sh0{color:' + SHC[0] + '}#mosModal .sh1{color:' + SHC[1] + '}#mosModal .sh2{color:' + SHC[2] + '}'
        + '#mosModal .mos-shapes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#mosModal .mos-shapes button{min-height:76px;border:2px solid #2a4257;border-radius:16px;background:#172a39;color:#eef4fa;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0}'
        + '#mosModal .mos-shapes button b{font-size:1.9em;line-height:1}#mosModal .mos-shapes button small{font-size:.72em;color:#9fb8cc;white-space:nowrap}#mosModal .mos-shapes button.on{border-color:#f5b981;background:#24323a;box-shadow:0 0 0 2px rgba(245,185,129,.35)}#mosModal .mos-shapes button:disabled{opacity:.55;cursor:default}'
        + '#mosModal .mos-btn{border:0;border-radius:14px;background:#b8642e;color:#fff;font-weight:900;font-size:1em;padding:10px 12px;min-height:48px;white-space:nowrap}#mosModal .mos-btn:disabled{opacity:.45;cursor:default}'
        + '#mosModal .mos-btn.ghost{background:#172a39;border:1px solid #2a4257;color:#eef4fa}#mosModal .mos-row{display:flex;gap:8px}#mosModal .mos-row>*{flex:1;min-width:0}'
        + '#mosModal .mos-msg{text-align:center;font-weight:800;color:#f5d0a9;font-size:.88em;min-height:1.2em}#mosModal .mos-warn{text-align:center;font-weight:800;color:#ff9a90;font-size:.82em;background:#2a1d24;border:1px solid #5a2f35;border-radius:10px;padding:5px 8px}'
        + '#mosModal .mos-mine{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:800;color:#eef4fa;font-size:.88em;background:#143836;border:1px solid #1f5d58;border-radius:12px;padding:7px 10px}#mosModal .mos-mine small{color:#5eead4;font-weight:800}'
        + '#mosModal .mos-coins{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#mosModal .mos-coin{width:46px;height:46px;min-height:46px;border-radius:50%;border:2px solid #f5b981;background:#24323a;color:#f5d0a9;font-weight:900;font-size:1.05em;padding:0}'
        + '#mosModal .mos-coin.on{background:#f5b981;color:#101e2b}#mosModal .mos-coin:disabled{opacity:.45;cursor:default}#mosModal .mos-coin.sealed{background:#5eead4;border-color:#5eead4;color:#101e2b;opacity:1}'
        + '#mosModal .mos-rv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#mosModal .mos-rv>div{background:#172a39;border:1px solid #2a4257;border-radius:14px;padding:8px 4px;text-align:center;display:flex;flex-direction:column;gap:2px;min-width:0}'
        + '#mosModal .mos-rv b{font-size:1.6em;line-height:1.1}#mosModal .mos-rv small{color:#9fb8cc;font-weight:800;font-size:.74em;white-space:nowrap}#mosModal .mos-rv .pr{font-weight:900;color:#eef4fa;font-size:1.05em;white-space:nowrap}#mosModal .mos-rv .pr.sec{color:#d8c4f8}#mosModal .mos-rv .pr.none{color:#7890a6}'
        + '#mosModal .mos-tabs{display:flex;gap:6px}#mosModal .mos-tabs button{flex:1;min-width:0;min-height:46px;border:1px solid #2a4257;border-radius:12px;background:#172a39;color:#eef4fa;font-weight:800;font-size:.82em;padding:2px 4px;line-height:1.15;white-space:normal;overflow-wrap:anywhere}'
        + '#mosModal .mos-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-width:220px;width:100%;margin:0 auto}#mosModal .mos-cell{aspect-ratio:1;border:2px dashed #2a4257;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.7em;opacity:.55;min-width:0}'
        + '#mosModal .mos-cell.on{border-style:solid;border-color:currentColor;background:#24323a;opacity:1}#mosModal .mos-cell.ln{box-shadow:0 0 0 2px #b7e59a}'
        + '#mosModal .mos-panel{display:flex;flex-direction:column;gap:8px}#mosModal .mos-h{font-weight:900;color:#f5d0a9;font-size:.9em;text-align:center}#mosModal .mos-sub{font-size:.76em;color:#9fb8cc;text-align:center;font-weight:700}'
        + '#mosModal .mos-tbl{width:100%;border-collapse:collapse;font-size:.8em;font-weight:700;table-layout:fixed}#mosModal .mos-tbl td,#mosModal .mos-tbl th{padding:5px 3px;border-bottom:1px solid #2a4257;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#mosModal .mos-tbl th{color:#7890a6;font-size:.86em;font-weight:900}#mosModal .mos-tbl td.nm{text-align:left}#mosModal .mos-tbl tr.me td{color:#5eead4}#mosModal .mos-tbl .sec{color:#d8c4f8}#mosModal .mos-tbl .none{color:#7890a6}'
        + '#mosModal .mos-res{border-radius:14px;padding:10px;text-align:center;font-weight:900;background:#172a39;color:#eef4fa}#mosModal .mos-res.win{background:#1f3a2a;color:#b7e59a}#mosModal .mos-res small{display:block;font-weight:700;font-size:.8em;color:#e2e8f0;margin-top:2px}'
        + '#mosModal .mos-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;counter-reset:r}#mosModal .mos-rules li{background:#172a39;border:1px solid #2a4257;border-radius:12px;padding:6px 10px}#mosModal .mos-rules b{display:block;font-size:.85em;color:#fff;line-height:1.35}#mosModal .mos-rules small{display:block;font-size:.74em;color:#9fb8cc;line-height:1.4}'
        + '#mosModal .mos-tip{font-size:.78em;color:#d8c4f8;background:#1d2440;border:1px solid #3b3f6b;border-radius:12px;padding:7px 10px;line-height:1.4}#mosModal .mos-tip small{display:block;color:#9fb8cc}'
        + '@media (max-width:359px){#mosModal .mos-tabs button{font-size:.74em}#mosModal .mos-tbl{font-size:.72em}#mosModal .mos-coin{width:44px;height:44px;min-height:44px}#mosModal .mos-top h3{font-size:.95em}}';

    var K = GameKit.create({
        key: 'mos', game: 'mosaic', name: 'Mosaic Auction', icon: '◈', th: 'โมเสกประมูล · ประมูลปิดซองเรียงแผ่นโมเสก', ko: '모자이크 옥션 · 비밀 입찰 타일 경매',
        theme: { bg: '#101e2b', card: '#172a39', line: '#2a4257', accent: '#b8642e', hi: '#f5b981', title: '#f5d0a9', text: '#e2e8f0', soft: '#9fb8cc', mute: '#7890a6', ink: '#eef4fa' },
        rule: ['7 rounds · pick ● ▲ ■ · bid coins in secret<br>every coin is paid · most lines wins',
            'เจ็ดรอบ เลือกทรงแล้วประมูลปิดซอง · จ่ายทุกเหรียญ · เส้นมากสุดชนะ', '7라운드 · 도형 선택 후 비밀 입찰 · 모든 코인 지불 · 줄이 가장 많으면 승리'],
        tour: TOUR, voice: 'mosaic-voice/t', music: 'assets/sounds/mosaic-bgm.mp3', musicBtn: true,
        seats: [6, 9], seat: 6, level: 2, turn: SEC.choose, unit: 'round', back: 'lobby', backName: 'Lobby',
        bots: [['Ivy', '1320211'], ['Ash', '0102031'], ['Oak', '3211102'], ['Elm', '1111111'], ['Fern', '0000000'], ['Sage', '1203021'], ['Moss', '0312120'], ['Hen', '2103012']],
        cues: { lock: [[520, .05], [700, .07]], reveal: [[440, .08], [554, .08], [659, .12]] },
        css: CSS,
        note: function (K) { return '<div class="mos-note" id="mos-clock" title="' + K.tt('', 'เลือกทรง 20 วินาที · ประมูล 25 วินาที · 7 รอบ ราว 6 นาที', '도형 20초 · 입찰 25초 · 7라운드 약 6분') + '">⏱ choose 20 s · bid 25 s · 7 rounds · about 6 min</div>'; },
        startWith: function (K) { return '<button type="button" class="mos-btn ghost" id="mos-rules" onclick="MOS.rules()" title="' + K.tt('The rules page', 'กติกา', '규칙') + '">📄 Rules</button>'; },
        reset: function () { quit(); g = null; ui = null; rulesOpen = false; },
        onClose: function () { rulesOpen = false; if (window.MOSAnim && MOSAnim.active()) MOSAnim.stop(true); demo = null; },   // V101.494 ✕ ends the tutorial for good (mosAnimSeen)
        tutorial: function () { return !!(!g && window.MOSAnim && MOSAnim.start()); },   // V101.494 the first open (mosAnimSeen) and ❓ outside a game
        after: function () { var b = document.getElementById('mos-start'); if (b && !g && !demo) b.textContent = '▸ Play with bots'; if (demo && demo.after && !rulesOpen) demo.after(); },
        start: function (K, seed) {
            rulesOpen = false;
            g = R().create(K.players(), seed);
            ui = { id: K.newId(), phase: 'choose', sel: -1, pick: [], panel: '', rec: false, t: 0 };
            beginChoose();
        },
        view: function (K) { if (rulesOpen) return rulesHtml(); if (demo) return demo.html(); return !g ? '' : ui.phase === 'end' ? endHtml() : playHtml(); },
        log: function (K) {
            if (!g || demo) return null; var over = g.phase === 'over', v = over ? v0() : null, pl = over ? v.over.places[0] : 0, m = over ? v.over.mine : null;
            return { id: ui.id, n: g.r, done: ui.phase === 'end', mode: K.mode(), win: over ? (pl === 1 ? 'w' : 'l') : null, score: over ? String(m.lines) : '0',
                res: over ? ['p' + pl, 'l' + m.lines, 'c' + m.cells, 'k' + m.coins].concat(m.bottom ? ['z'] : []) : [] };
        }
    });
    var esc = K.esc;
    function v0() { return R().view(g, 0); }
    function shp(i) { return R().SHAPES[i]; }
    function glyph(i) { return i >= 0 ? '<span class="sh' + i + '" aria-hidden="true">' + shp(i).icon + '</span>' : ''; }
    function ordinal(n) { return n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'); }
    function live() { return g && ui && ui.phase !== 'end'; }
    function quit() { if (demo && window.MOSAnim && MOSAnim.active()) MOSAnim.stop(true); demo = null; }   // V101.494 the tutorial ends, quietly

    // ---- the round's flow: choose → bid → reveal (rule 1) ------------------------------------------------------------------------
    function isHard(s) { return g.players[s].level >= 3; }
    function botR() { return function () { return R().rand(g); }; }
    function beginChoose() {
        ui.phase = 'choose'; ui.sel = -1; ui.pick = []; ui.t++;
        var t = ui.t;
        g.players.forEach(function (p, s) {
            if (!p.bot) return;
            var go = function () { if (!g || ui.t !== t || g.phase !== 'choose') return; R().choose(g, s, R().botChoose(R().view(g, s), p.level, botR())); K.render(); chooseDone(); };
            if (isHard(s)) K.bot(function () { K.bot(go); }); else K.bot(go);   // 🥄🥄🥄 waits to read the crowd (rule 23)
        });
        K.clockStart(endChoose, SEC.choose, SEC.choose);
        K.render();
    }
    function chooseDone() { if (g && g.phase === 'choose' && R().allLocked(g) && !ui.ending) { ui.ending = true; K.clockStop(); var t = ui.t; K.later(function () { if (ui && ui.t === t) endChoose(); }, MS.gap); } }
    function endChoose() {
        if (!g || g.phase !== 'choose') return;
        ui.ending = false; K.clockStop();
        R().closeChoose(g);   // rule 9: anyone not locked gets a random shape (me too)
        ui.phase = 'bid'; ui.pick = []; ui.t++;
        var t = ui.t;
        g.players.forEach(function (p, s) {
            if (!p.bot) return;
            K.bot(function () { if (!g || ui.t !== t || g.phase !== 'bid') return; var c = R().botBid(R().view(g, s), p.level, botR()); if (c.length) R().bid(g, s, c); K.render(); bidDone(); });
        });
        K.clockStart(settle, SEC.bid, SEC.bid);
        K.render();
        bidDone();   // rule 10: a table where I have no coins left still moves on
    }
    function bidDone() { if (g && g.phase === 'bid' && R().allSealed(g) && !ui.ending) { ui.ending = true; K.clockStop(); var t = ui.t; K.later(function () { if (ui && ui.t === t) settle(); }, MS.gap); } }
    function settle() {
        if (!g || g.phase !== 'bid') return;
        ui.ending = false; K.clockStop();
        R().settle(g);   // rule 9: no bid sealed = 0
        ui.phase = 'reveal'; ui.panel = ''; ui.t++;
        K.cue('reveal');   // rule 11: the same cue for every seat — never a win / lose sound during play
        var t = ui.t;
        K.later(function () { if (ui && ui.t === t) nextRound(); }, MS.reveal);
        K.render();
    }
    function nextRound() {
        if (!g || ui.phase !== 'reveal') return;
        ui.t++;
        if (g.over) { R().next(g); ui.phase = 'placing'; ui.panel = ''; K.render(); var t = ui.t; K.later(function () { if (ui && ui.t === t) toEnd(); }, MS.place); return; }
        R().next(g); beginChoose();
    }
    function toEnd() {
        ui.phase = 'end';
        if (!ui.rec) { ui.rec = true; var pl = v0().over.places[0]; K.record(pl === 1); K.cue(pl === 1 ? 'win' : 'lose'); }
        K.render();
    }

    // ---- screens (everything below reads v = MosaicRules.view(g, 0) — rule 11–13) --------------------------------------------------
    var PH = { choose: ['Choose a shape', 'เลือกรูปทรง', '도형 고르기'], bid: ['Place your bid', 'ยื่นประมูล', '입찰하기'], reveal: ['Round reveal', 'เปิดผลรอบ', '라운드 공개'], placing: ['Placing tiles…', 'กำลังวางแผ่น…', '타일 놓는 중…'] };
    function liveText(v) { var p = PH[ui.phase] || PH.choose; return 'Round ' + v.round + ' of ' + v.rounds + ' · ' + p[0]; }
    function head(v) {
        var p = PH[ui.phase] || PH.choose;
        return '<div class="mos-head"><span id="mos-title">Round ' + v.round + ' of ' + v.rounds + '</span><small id="mos-phase" title="' + K.tt(p[0], p[1], p[2]) + '">' + p[0] + '</small></div>'
            + '<div class="mos-live" id="mos-live" role="status" aria-live="polite">' + liveText(v) + '</div>';
    }
    function seatsHtml(v) {
        var wrap = g.n > 6 ? ' style="grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:repeat(' + Math.ceil(g.n / 2) + ',minmax(0,1fr))"' : '';
        return '<div class="mos-seats" id="mos-seats"' + wrap + '>' + v.seats.map(function (x, s) {
            var st = x.shape >= 0 ? glyph(x.shape) : '<span aria-hidden="true">·</span>', bs = '';
            if (ui.phase === 'bid') bs = '<span class="bs' + (x.sealed ? ' ok' : '') + '">' + (x.sealed ? 'Sealed' : 'Bidding') + '</span>';
            else if (ui.phase === 'choose') bs = '<span class="bs' + (x.locked ? ' ok' : '') + '">' + (x.locked ? 'Locked' : '…') + '</span>';
            var lab = K.name(s, g.players) + ': ' + (x.shape >= 0 ? shp(x.shape).name : 'not locked') + (ui.phase === 'bid' ? ', ' + (x.sealed ? 'sealed' : 'bidding') : '');
            return '<div class="mos-seat' + (s ? '' : ' me') + '" id="mos-seat' + s + '" aria-label="' + esc(lab) + '">' + K.face(s, 20, g.players) + K.seatName(s, g.players) + '<span class="st">' + st + '</span>' + bs + '</div>';
        }).join('') + '</div>';
    }
    function chooseHtml(v) {
        var mine = v.seats[0].shape, locked = mine >= 0;
        var cur = locked ? mine : ui.sel;
        var btns = '<div class="mos-shapes" role="group" aria-label="Shapes">' + [0, 1, 2].map(function (i) {
            var on = cur === i;
            return '<button type="button" id="mos-sh' + i + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="MOS.pick(' + i + ')"' + (locked ? ' disabled' : '') + ' title="' + K.tt(shp(i).name, shp(i).th, shp(i).ko) + '" aria-label="' + shp(i).name + ', ' + v.crowd[i] + ' locked"><b class="sh' + i + '">' + shp(i).icon + '</b><small>' + v.crowd[i] + ' locked</small></button>';
        }).join('') + '</div>';
        var act = locked ? '<div class="mos-msg" id="mos-msg" title="' + K.tt('', 'ล็อกทรงแล้ว · กำลังรอ…', '도형 선택 완료 · 대기 중…') + '">Choice locked · waiting…</div>'
            : '<button type="button" class="mos-btn" id="mos-lock" onclick="MOS.lock()"' + (ui.sel < 0 ? ' disabled' : '') + ' title="' + K.tt('Lock this shape', 'ล็อกทรงนี้', '이 도형으로 확정') + '">' + (ui.sel >= 0 ? 'Lock ' + shp(ui.sel).icon : 'Lock') + '</button>';
        return btns + act;
    }
    function bidHtml(v) {
        var sh = v.seats[0].shape, out = '';
        out += '<div class="mos-mine" id="mos-for"><span>Your shape ' + glyph(sh) + ' · ' + v.crowd[sh] + ' chose it</span><small>' + (v.left) + ' left</small></div>';
        if (v.noCoins) return out + '<div class="mos-warn" id="mos-nocoins" title="' + K.tt('', 'เหรียญหมดแล้ว · รอบนี้นับเป็น 0', '코인 없음 · 이번 라운드는 0') + '">No coins left · this round counts as 0</div>';
        if (v.warn) out += '<div class="mos-warn" id="mos-warn" title="' + K.tt('', 'เหรียญเหลือน้อยกว่ารอบที่เหลือ', '남은 코인이 남은 라운드보다 적어요') + '">⚠ ' + v.purse.length + ' coins left for ' + v.roundsLeft + ' rounds</div>';
        var sealed = v.sealed, used = sealed ? sealed.coins.slice() : null;
        var coins = '<div class="mos-lab" title="' + K.tt('My coins', 'เหรียญของฉัน', '내 코인') + '">My coins</div><div class="mos-coins" id="mos-coins" role="group" aria-label="My coins">' + v.purse.map(function (c, i) {
            var on = ui.pick.indexOf(i) >= 0, sc = false;
            if (used) { var j = used.indexOf(c); if (j >= 0) { used.splice(j, 1); sc = true; } }
            return '<button type="button" class="mos-coin' + (sc ? ' sealed' : on ? ' on' : '') + '" id="mos-c' + i + '" aria-pressed="' + (sc || on) + '" aria-label="Coin ' + c + '" onclick="MOS.coin(' + i + ')"' + (sealed ? ' disabled' : '') + '>' + c + '</button>';
        }).join('') + '</div>';
        var tot = total();
        var act = sealed ? '<div class="mos-msg" id="mos-msg" title="' + K.tt('', 'ยื่นแล้ว · กำลังรอ…', '입찰 완료 · 대기 중…') + '">Bid sealed · ' + sealed.total + ' · waiting…</div>'
            : '<div class="mos-row"><button type="button" class="mos-btn ghost" id="mos-clear" onclick="MOS.clear()"' + (ui.pick.length ? '' : ' disabled') + ' title="' + K.tt('Clear', 'ล้าง', '지우기') + '">Clear</button>'
            + '<button type="button" class="mos-btn" id="mos-seal" onclick="MOS.seal()"' + (tot >= 1 ? '' : ' disabled') + ' title="' + K.tt('Seal my bid', 'ยื่นประมูล', '입찰 확정') + '">Seal bid · ' + tot + '</button></div>';
        return out + coins + act;
    }
    function priceTxt(x) { return x.none ? 'No bids' : x.price == null ? 'Secret' : String(x.price); }
    function revealHtml(v) {
        var rv = v.reveals[v.reveals.length - 1];
        return '<div class="mos-rv" id="mos-rv">' + rv.shapes.map(function (x, i) {
            return '<div id="mos-rv' + i + '"><b class="sh' + i + '" aria-hidden="true">' + shp(i).icon + '</b><small>' + x.n + ' chose</small><span class="pr' + (x.none ? ' none' : x.price == null ? ' sec' : '') + '" id="mos-pr' + i + '"' + (x.price == null && !x.none ? ' title="' + K.tt('Secret · revealed after the game', 'ราคาลับ · เปิดเมื่อจบเกม', '비밀 · 게임 후 공개') + '"' : '') + '>' + priceTxt(x) + '</span><small>' + (x.none ? 'no tiles' : x.price == null ? 'the dearest' : 'winning bid') + '</small></div>';
        }).join('') + '</div>'
            + '<button type="button" class="mos-btn" id="mos-next" onclick="MOS.next()">' + (v.roundsLeft ? 'Next round' : 'See final boards') + '</button>';
    }
    function boardHtml(cells, lines) {
        var on = {}; (lines || []).forEach(function (l) { l.forEach(function (i) { on[i] = 1; }); });
        return '<div class="mos-board" id="mos-board" role="img" aria-label="' + (cells ? 'My board' : 'Board preview') + '">' + R().BOARD.map(function (sh, i) {
            var f = cells && cells[i] >= 0;
            return '<div class="mos-cell sh' + sh + (f ? ' on' : '') + (f && on[i] ? ' ln' : '') + '" id="mos-cell' + i + '">' + shp(sh).icon + '</div>';
        }).join('') + '</div>';
    }
    function histRows(v, over) {
        return '<table class="mos-tbl" id="mos-hist"><thead><tr><th>Round</th><th>' + glyph(0) + '</th><th>' + glyph(1) + '</th><th>' + glyph(2) + '</th><th>You</th></tr></thead><tbody>'
            + v.reveals.map(function (rv, k) {
                var m = v.mine[k];
                return '<tr><td>' + rv.round + '</td>' + rv.shapes.map(function (x) {
                    var p = x.none ? '<span class="none" title="No bids">—</span>' : x.price == null ? '<span class="sec">Secret</span>' : (x.secret && over ? '<span class="sec" title="' + K.tt('Was Secret', 'ราคาลับของรอบ', '비밀이었던 가격') + '">🔓 ' + x.price + '</span>' : String(x.price));
                    return '<td title="' + x.n + ' chose">' + x.n + ' · ' + p + '</td>';
                }).join('') + '<td>' + glyph(m.shape) + ' ' + m.total + '</td></tr>';
            }).join('') + '</tbody></table>';
    }
    function panelHtml(v) {
        if (ui.panel === 'board') return '<div class="mos-panel" id="mos-pboard"><div class="mos-h">My board</div><div class="mos-sub">The board stays a preview until the end · your tiles are laid after round 7</div>'
            + boardHtml(null) + '<div class="mos-mine"><span>My coins</span><small id="mos-pcoins">' + (v.purse.length ? v.purse.join(' · ') : 'none') + ' = ' + R().sum(v.purse) + '</small></div>'
            + '<button type="button" class="mos-btn ghost" id="mos-back" onclick="MOS.panel(\'\')">Back to round</button></div>';
        if (ui.panel === 'hist') return '<div class="mos-panel" id="mos-phist"><div class="mos-h">Round history</div>' + (v.reveals.length ? histRows(v, false) : '<div class="mos-sub">No round revealed yet</div>')
            + '<button type="button" class="mos-btn ghost" id="mos-back" onclick="MOS.panel(\'\')">Back to round</button></div>';
        return '';
    }
    function tabs() {
        return '<div class="mos-tabs"><button type="button" id="mos-tboard" onclick="MOS.panel(\'board\')" title="' + K.tt('My board', 'กระดานของฉัน', '내 보드') + '">My board</button>'
            + '<button type="button" id="mos-thist" onclick="MOS.panel(\'hist\')" title="' + K.tt('Round history', 'ประวัติรอบ', '라운드 기록') + '">Round history</button>'
            + '<button type="button" id="mos-trules" onclick="MOS.rules()" title="' + K.tt('Rules', 'กติกา', '규칙') + '">📄 Rules</button></div>';
    }
    function playHtml() {
        var v = v0(), body;
        if (ui.phase === 'placing') body = '<div class="mos-msg" id="mos-placing" style="padding:24px 0">Placing tiles…</div>';
        else if (ui.panel) body = panelHtml(v);
        else body = (ui.phase === 'choose' ? chooseHtml(v) : ui.phase === 'bid' ? bidHtml(v) : revealHtml(v));
        return '<div class="mos mos-play">' + K.top('◈ Mosaic Auction') + '<div class="mos-rcard" id="mos-rcard">' + head(v) + (ui.phase === 'choose' || ui.phase === 'bid' ? K.clockHtml(demo ? ui.clk : undefined) : '') + '</div>' + seatsHtml(v) + body + (ui.phase === 'placing' ? '' : tabs()) + '</div>';
    }
    function rulesHtml() {
        return '<div class="mos mos-rulespage">' + K.top('📄 Rules') + '<ol class="mos-rules" id="mos-rulelist">' + TOUR.map(function (x) { return '<li title="' + esc(x[2]) + '"><b>' + esc(x[1]) + '</b><small>' + esc(x[0]) + '</small></li>'; }).join('') + '</ol>'
            + '<div class="mos-tip" id="mos-rule14">Good to know: a shape only one player picked still shows its price — the table can work out who won it.<small>รู้ไว้: ทรงที่มีคนเลือกคนเดียวยังแสดงราคาตามปกติ ทุกคนจึงอนุมานได้ว่าใครชนะทรงนั้น</small></div>'
            + '<button type="button" class="mos-btn" id="mos-rback" onclick="MOS.rulesEnd()">' + (g && ui && ui.phase !== 'end' ? 'Back to round' : 'Back') + '</button></div>';
    }

    // ---- the end (rules 16–20) --------------------------------------------------------------------------------------------------------
    function endHtml(bare) {   // bare = the tutorial's end picture: the result, my board and the places only
        var v = v0(), o = v.over, m = o.mine, pl = o.places, me = pl[0];
        var L = o.board, lines = R().LINES.filter(function (l) { return l.every(function (i) { return L.cells[i] >= 0; }); });
        var res = '<div class="mos-res' + (me === 1 ? ' win' : '') + '" id="mos-final">' + (me === 1 ? (o.win.length > 1 ? '🤝 You share 1st' : '🏆 You win') : 'You ' + ordinal(me))
            + '<small id="mos-score">' + m.lines + ' lines · ' + m.cells + ' cells filled · ' + m.coins + ' coins left' + (m.full ? ' · Full board' : '') + (m.bottom ? ' · bottom group (a 0 bid)' : '') + '</small></div>';
        var lost = L.lost[0] + L.lost[1] + L.lost[2];
        var board = '<div class="mos-h">My board</div>' + boardHtml(L.cells, lines) + '<div class="mos-sub" id="mos-tiles">Tiles won ' + m.tiles.map(function (n, i) { return shp(i).icon + ' ' + n; }).join(' · ') + (lost ? ' · ' + lost + ' extra lost' : '') + '</div>';
        var ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        var table = '<div class="mos-h">Places</div><table class="mos-tbl" id="mos-places"><thead><tr><th style="width:2.2em">#</th><th class="nm" style="width:38%">Player</th><th>Lines</th><th>Cells</th><th>Coins</th></tr></thead><tbody>'
            + ord.map(function (s) { var x = o.seats[s]; return '<tr class="' + (s ? '' : 'me') + '"><td>' + pl[s] + (x.bottom ? '⬇' : '') + '</td><td class="nm">' + K.name(s, g.players) + '</td><td>' + x.lines + '</td><td>' + x.cells + (x.full ? '★' : '') + '</td><td>' + (x.coins == null ? '—' : x.coins) + '</td></tr>'; }).join('') + '</tbody></table>'
            + '<div class="mos-sub">⬇ bottom group (a 0 bid) · ★ Full board · only your own coins show</div>';
        if (bare) return '<div class="mos mos-end">' + K.top('◈ ' + (me === 1 ? 'You win' : 'Result')) + res + board + table + '</div>';
        var hist = '<div class="mos-h">Every price · 🔓 = was Secret</div>' + histRows(v, true);
        var mine = '<div class="mos-h">My bids</div><table class="mos-tbl" id="mos-mybids"><thead><tr><th>Round</th><th>Shape</th><th>Coins</th><th>Bid</th></tr></thead><tbody>'
            + v.mine.map(function (x) { return '<tr><td>' + x.round + '</td><td>' + glyph(x.shape) + '</td><td>' + (x.coins.length ? x.coins.join('+') : '—') + '</td><td>' + x.total + '</td></tr>'; }).join('') + '</tbody></table>';
        return K.endHtml('◈ ' + (me === 1 ? 'You win' : 'Result'), res + board + table + hist + mine);
    }
    function total() { var v = v0(); return ui.pick.reduce(function (a, i) { return a + (v.purse[i] || 0); }, 0); }

    // ---- my taps -----------------------------------------------------------------------------------------------------------------------
    var MOS = window.MOS = {
        K: K, _g: function () { return g; }, _ui: function () { return ui; },
        _ms: function (o) { Object.assign(MS, o || {}); return MS; },
        /** tests: the choose / bid seconds (the kit's _clock sets the tick length) */
        _sec: function (o) { Object.assign(SEC, o || {}); return SEC; },
        pick: function (i) { if (demo) return demo.tap && demo.tap('pick', i); if (!live() || g.phase !== 'choose' || g.choice[0] >= 0 || !(i >= 0 && i <= 2)) return; ui.sel = i; K.cue('tap'); K.render(); },
        lock: function () { if (demo) return demo.tap && demo.tap('lock'); if (!live() || g.phase !== 'choose' || ui.sel < 0) return; if (R().choose(g, 0, ui.sel).ok) { K.cue('lock'); K.render(); chooseDone(); } },
        coin: function (i) { if (demo) return demo.tap && demo.tap('coin', i); if (!live() || g.phase !== 'bid' || g.bid[0]) return; var k = ui.pick.indexOf(i); if (k >= 0) ui.pick.splice(k, 1); else if (i >= 0 && i < g.purse[0].length) ui.pick.push(i); K.cue('tap'); K.render(); },
        clear: function () { if (demo) return demo.tap && demo.tap('clear'); if (!live() || g.phase !== 'bid') return; ui.pick = []; K.render(); },
        seal: function () {
            if (demo) return demo.tap && demo.tap('seal');
            if (!live() || g.phase !== 'bid' || g.bid[0]) return;
            var v = v0(), coins = ui.pick.map(function (i) { return v.purse[i]; });
            if (R().bid(g, 0, coins).ok) { ui.pick = []; K.cue('seal'); K.render(); bidDone(); }
        },
        next: function () { if (demo) return demo.tap && demo.tap('next'); if (!live() || ui.phase !== 'reveal') return; nextRound(); },
        panel: function (p) { if (demo) return demo.tap && demo.tap('panel', p); if (!live()) return; ui.panel = p === 'board' || p === 'hist' ? p : ''; K.render(); },
        rules: function () { rulesOpen = true; K.render(); },
        rulesEnd: function () { rulesOpen = false; K.render(); },
        _demo: {   // V101.494 for mosaic-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { demo = d; rulesOpen = false; K.render(); }, render: function () { K.render(); }, duck: K.duck, cue: K.cue,
            put: function (k, v) { K.put(k, String(v)); },
            resume: function () { demo = null; rulesOpen = false; K.render(); },   // ▸ Play / ✕: back to the lobby
            tap: function (k, v) { if (demo && demo.tap) return demo.tap(k, v); },
            rules: function () { rulesOpen = true; K.render(); },   // 📄 Rules: the rules page; its Back returns to the tutorial
            view: function (s) {   // the real screen drawn from the tutorial's state (the game's own playHtml / endHtml)
                var og = g, ou = ui;
                g = s.g; ui = s.ui;
                try { return ui.phase === 'end' ? endHtml(true) : playHtml(); }
                finally { g = og; ui = ou; }
            }
        }
    };
    window.mosaicOpen = function () { K.open(); };
})();
