/* V101.412 💰 Sealed Bid · practice with 🤖 · V101.413 🌐 Friends rooms (sealed-online.js: SBOnline.lobbyHtml() under 🌐, SBOnline.view() draws the room's game here, my seat = 0) (owner 2026-11-30, docs/NEXT-GAMES-PLAN.md §8; screen pick A = − / ＋ and quick picks,
   mock-sealed-bid/sheet-1-bid.png; a game-show sealed-bid auction with our own name, rules and drawings). You + 2–5 bots, 🥄 1–3.
   A round: the prize card (and what rolled over), the next prize, a 20 s clock; set your bid with − / ＋ or 0 · +1 · +3 · +5 · All,
   then 🔒 Seal. The seats on top show 💰 and ⭐ and ✅ when a seat has sealed. Out of time: you bid 0 (the lobby says so).
   Then every bid is shown, highest first: the winner pays, 💥 a tie at the top pays and the prize rolls over.
   After 8 prizes the most 💰 left gets ⭐ +3; most ⭐ wins. Stars are this game only: no pts, no beri (owner).
   Rules in sealed-rules.js. A ❓ tour of the rules only, ONE page (5 lines, English first), silent until 🔈 Listen
   (sealed-voice/t1…t5.mp3, Google Cloud TTS · Kore, the same as the other games).
   game_plays: game 'sealed', mode '<seats>p-l<level>', score = my final ⭐, win 'w' when I am first (a shared first counts),
   res = one per round: 'w<bid>' won · 't<bid>' tied at the top · '<bid>' did not win. Opens at LV.5 (game-lock.js).
   V101.439 (owner: "Sealed Bid ควรมีสอนแบบ Liar's Ledger") the first open plays the animated tutorial (sealed-anim.js, sbAnimSeen) on these
   same screens through SB._demo, then ▸ Try it; ❓ replays it and its 📄 Rules is the one-page tour above.
   window.SB, window.sealedOpen. */
(function () {
    'use strict';
    var NAME = 'Sealed Bid', R = function () { return window.SealedRules; };
    var g = null, ui = null, tour = -1, aud = null, tread = -1, timer = [], clock = null, TICK = 1000, TURN = 20, BOTMS = [600, 2600], cfg = { n: 4, lv: 2 }, multi = false;
    var demo = null;   // V101.439 the tutorial (sealed-anim.js) paints the screens from its own state
    function net() { return !demo && window.SBOnline && SBOnline.active() ? SBOnline : null; }   // V101.413 a 🌐 room is open
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
    var a = +get('sbSeats'), b = +get('sbLevel'); if (a >= 3 && a <= 6) cfg.n = a; if (b >= 1 && b <= 3) cfg.lv = b;
    var BOTS = [['Baron', '1320211'], ['Duchess', '0102031'], ['Broker', '3211102'], ['Collector', '1111111'], ['Heiress', '0000000']];   // 🤖 V101.443 character names (owner) + pixel faces
    var LV = [['🥄', 'Easy'], ['🥄🥄', 'Medium'], ['🥄🥄🥄', 'Hard 🧠']];
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function stats() { try { return JSON.parse(get('sbStats') || '{}') || {}; } catch (e) { return {}; } }   // { '4p-l2': { w, n } } on this phone

    // ---- sound: short cues made in the phone (no files) ----------------------------------------------------------------------
    var ac = null;
    function sndOn() { return get('sbSound') !== 'off'; }
    function cue(k) {
        if (!sndOn()) return;
        try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            var P = { tap: [[620, .04]], seal: [[440, .06], [660, .09]], seat: [[880, .03]], win: [[523, .08], [659, .08], [784, .16]], tie: [[300, .12], [220, .18]], lose: [[392, .1], [330, .14]], tick: [[1000, .03]], no: [[180, .18]] }[k] || [], t = ac.currentTime;
            P.forEach(function (p) {
                var o = ac.createOscillator(), v = ac.createGain(); o.type = k === 'no' || k === 'tie' ? 'square' : 'sine'; o.frequency.value = p[0];
                v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.08, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + p[1]);
                o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + p[1] + .02); t += p[1];
            });
        } catch (e) { }
    }

    // ---- 🎵 V101.442 background music (owner pick: sealed-b2), the same as Liar's Ledger: only while this game is open, low (0.25),
    // ducked to 0.08 while a voice speaks (the tour and sealed-anim.js through _demo.duck), off with 🔇 (sbSound, kept), paused when
    // the page is hidden; it starts from a tap (open / 🔊) because phones and LINE block sound before a gesture
    var bgm = null, VOL = 0.25, DUCK = 0.08, ducks = 0;
    function shown() { var m = document.getElementById('sbModal'); return !!(m && m.style.display !== 'none'); }
    function music(on) {
        if (!on || !sndOn() || !shown() || document.hidden) { if (bgm) { try { bgm.pause(); } catch (e) { } } return; }
        try {
            if (!bgm) { bgm = new Audio('assets/sounds/sealed-bgm.mp3'); bgm.loop = true; bgm.preload = 'auto'; }
            bgm.volume = ducks > 0 ? DUCK : VOL;
            var p = bgm.play(); if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }
    function duck(on) { ducks = Math.max(0, ducks + (on ? 1 : -1)); if (bgm) bgm.volume = ducks > 0 ? DUCK : VOL; }
    document.addEventListener('visibilitychange', function () { music(!document.hidden); });

    // ---- ❓ the tour: the rules only, one page, silent until 🔈 Listen (V101.411); the voice reads line after line --------------
    function ear(on) { return '<button type="button" class="sb-x sb-ear" id="sb-voice" onclick="SB.voice()" aria-label="' + (on ? 'Stop the voice' : 'Listen') + '" aria-pressed="' + !!on + '" title="' + (on ? 'หยุดเสียงบรรยาย · 음성 정지' : 'ฟังเสียงบรรยาย · 음성 듣기') + '">' + (on ? '⏹ Stop' : '🔈 Listen') + '</button>'; }
    function hush() { if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; duck(false); } tread = -1; }
    function mark(i) { tread = i; var r = document.querySelectorAll('#sb-tour .sb-rule'); for (var k = 0; k < r.length; k++) r[k].classList.toggle('now', k === i); var x = document.getElementById('sb-voice'); if (x) x.outerHTML = ear(i >= 0); }
    function say(i) {   // reads line i, then the next one, to the end
        hush();
        try {
            var x = aud = new Audio('sealed-voice/t' + (i + 1) + '.mp3'); mark(i); duck(true);
            x.onended = function () { if (aud !== x) return; aud = null; duck(false); if (tour >= 0 && i < TOUR.length - 1) say(i + 1); else mark(-1); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud = null; duck(false); mark(-1); } });
        } catch (e) { aud = null; mark(-1); }
    }
    var TOUR = [   // [Thai line (what the voice reads), English line]
        ['💰 ทุกคนเริ่มด้วยชิป 25 เหรียญ · รางวัลดาว 8 ใบ เปิดทีละใบ และเห็นใบถัดไปล่วงหน้า', 'Everyone starts with 💰 25 · 8 ⭐ prizes, one at a time; you see the next one.'],
        ['🔒 ทุกรอบใส่ราคาลับพร้อมกัน ตั้งแต่ 0 ถึงชิปที่เหลือ ภายใน 20 วินาที · กด − ＋ หรือปุ่มลัด แล้วกดปิดซองราคา', 'Each round all bid in secret, 0 to your 💰, in 20 s · − ＋ or a quick pick, then 🔒 Seal.'],
        ['🏆 ราคาสูงสุดได้รางวัล และจ่ายชิปตามราคาที่ใส่ · คนอื่นไม่เสียชิปเลย', 'The top bid takes the prize and pays it · the others pay nothing.'],
        ['💥 ราคาสูงสุดเท่ากัน ทุกคนที่เสมอต้องจ่ายชิป แต่ไม่มีใครได้ · รางวัลทบไปรวมกับใบถัดไป', '💥 A tie at the top: the tied all pay, nobody wins, the prize rolls over.'],
        ['⭐ ครบ 8 ใบ ดาวมากที่สุดชนะ · คนเหลือชิปมากที่สุดได้โบนัส 3 ดาว · ดูราคาของเพื่อนทุกรอบ แล้วเดาใจให้ถูก', '⭐ After 8, most ⭐ wins · most 💰 left gets ⭐ +3 · read the others\' bids.']
    ];
    function tourHtml() {
        return '<div class="sb sb-tour" id="sb-tour"><div class="sb-top"><h3 title="How to play · วิธีเล่น · 게임 방법">💰 Sealed Bid</h3>' + ear(tread >= 0)
            + '<button type="button" class="sb-x" onclick="SB.tourEnd()" aria-label="Close the tour">✕</button></div>'
            + '<ol class="sb-rules">' + TOUR.map(function (s, i) { return '<li class="sb-rule' + (i === tread ? ' now' : '') + '"><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + s[1] + '</b><small>' + s[0] + '</small></div></li>'; }).join('') + '</ol>'
            + '<button type="button" class="sb-go" id="sb-tnext" onclick="SB.tourEnd()">▸ Start</button></div>';
    }

    // ---- pieces ----------------------------------------------------------------------------------------------------------------
    function SND() { return '<button type="button" class="sb-x" id="sb-snd" onclick="SB.sound()" aria-label="Sound" aria-pressed="' + sndOn() + '">' + (sndOn() ? '🔊' : '🔇') + '</button>'; }
    function top(title, extra) {
        var N = net(), on = N && N.playing();
        return '<div class="sb-top"><h3>' + title + '</h3>' + (extra || '') + (on ? '<button type="button" class="sb-x" id="sb-resign" onclick="SBOnline.resign()" aria-label="Leave the game" title="Leave the game · a 🤖 takes your seat">🏳</button>' : '') + SND() + '<button type="button" class="sb-x" id="sb-help" onclick="SB.help()" aria-label="How to play" title="How to play">❓</button>'
            + (N ? '<button type="button" class="sb-x" id="sb-back" onclick="SBOnline.leave()" aria-label="Back to the rooms">✕</button>' : '<button type="button" class="sb-x" onclick="SB.close()" aria-label="Close">✕</button>') + '</div>';
    }
    function nm(s) { return s === 0 ? 'You' : esc(g.players[s].name); }
    function av(s, sz) {
        var PA = window.PixelAvatar, f = '', N = net();
        if (N) f = N.face(s, sz);
        else if (PA) { try { f = s === 0 ? (PA.myFace ? PA.myFace(sz, 'sb-av') : PA.face(PA.mine(), sz, 'sb-av')) : PA.face(BOTS[s - 1][1], sz, 'sb-av'); } catch (e) { f = ''; } }
        return f || '<span class="sb-av" style="width:' + sz + 'px;height:' + sz + 'px">' + nm(s).charAt(0) + '</span>';
    }
    function seats() {
        return '<div class="sb-seats" id="sb-seats">' + g.players.map(function (p, s) {
            var done = g.phase === 'bid' && g.bids[s] !== null, lg = s > 0 && g.players.length >= 5 && String(p.name || '').length >= 7;   // V101.443 Duchess · Collector · Heiress fit 6 seats
            return '<div class="sb-seat' + (s === 0 ? ' me' : '') + (done ? ' done' : '') + '" id="sb-seat-' + s + '">' + av(s, 22) + '<span class="nm' + (lg ? ' lg' : '') + '">' + nm(s) + '</span>'
                + '<em>💰 ' + p.chips + '</em><i>⭐ ' + p.stars + '</i>' + (g.phase === 'bid' ? '<span class="st">' + (done ? '✅' : '⏳') + '</span>' : '') + '</div>';
        }).join('') + '</div>';
    }
    // V101.440 (owner pick A): the round is in the header, so the card says PRIZE only; on the bid screen it also holds the next
    // prize (or LAST PRIZE) and the clock with a bar that runs down, instead of a separate row under the card
    function clockBar(l) { return Math.max(0, Math.min(100, l / 20 * 100)) + '%'; }
    function prizeCard(roll, bid) {
        var np = bid ? R().nextPrize(g) : 0;
        return '<div class="sb-prize' + (bid ? ' sb-pz-bid' : '') + '" id="sb-prize"><small>PRIZE</small><b>⭐ ' + (g.res ? g.res.stake : R().stake(g)) + '</b>'
            + (bid ? '<span class="nx' + (np ? '' : ' last') + '" id="sb-next" title="' + (np ? 'รางวัลรอบถัดไป&#10;다음 상품' : 'รางวัลสุดท้าย&#10;마지막 상품') + '">' + (np ? 'next: ⭐ ' + np : 'last prize') + '</span>' : '')
            + ((g.res ? g.res.pot : g.pot) ? '<span class="roll" title="ราคาสูงสุดเสมอรอบก่อน · ทบมาแล้ว&#10;지난 라운드 동점 · 이월">＋ ' + (g.res ? g.res.pot : g.pot) + ' rolled over</span>' : '') + (roll || '')
            + (bid ? '<div class="tm' + (ui.left <= 5 ? ' low' : '') + '" id="sb-tm"><i><u id="sb-bar" style="width:' + clockBar(ui.left) + '"></u></i><span class="t" id="sb-sec">⏱ 0:' + (ui.left < 10 ? '0' : '') + ui.left + '</span></div>' : '')
            + '</div>';
    }

    // ---- screens ---------------------------------------------------------------------------------------------------------------
    var RULE = '<div class="sb-rule1" title="ทุกคนมี 💰 25 · รางวัล 8 ใบ · ใส่ราคาลับ · ราคาสูงสุดได้และจ่าย · เสมอ: ทบไปใบถัดไป&#10;모두 💰 25 · 상품 8개 · 비밀 입찰 · 최고가가 낙찰·지불 · 동점: 이월">Everyone has 💰 25 · 8 prizes · bid in secret<br>Top bid wins and pays · tie at the top: prize rolls over</div>';
    function lobbyHtml() {
        var PA = window.PixelAvatar, st = stats()[cfg.n + 'p-l' + cfg.lv];
        var n = '<div class="sb-lab">Players at the table</div><div class="sb-pick" role="group" aria-label="Players">' + [3, 4, 5, 6].map(function (k) { return '<button type="button" id="sb-n' + k + '" class="' + (cfg.n === k ? 'on' : '') + '" aria-pressed="' + (cfg.n === k) + '" onclick="SB.set(\'n\',' + k + ')">' + k + '<small>you + ' + (k - 1) + ' 🤖</small></button>'; }).join('') + '</div>';
        var lv = '<div class="sb-lab">Bots</div><div class="sb-pick" role="group" aria-label="Bot level">' + LV.map(function (x, i) { var k = i + 1; return '<button type="button" id="sb-lv' + k + '" class="' + (cfg.lv === k ? 'on' : '') + '" aria-pressed="' + (cfg.lv === k) + '" onclick="SB.set(\'lv\',' + k + ')">' + x[0] + '<small>' + x[1] + '</small></button>'; }).join('') + '</div>';
        var mode = window.SBOnline ? '<div class="sb-pick sb-mode" role="group" aria-label="Mode">' + [[0, '🤖 Bots'], [1, '🌐 Friends']].map(function (k) { var on = !!k[0] === multi; return '<button type="button" id="sb-mode-' + k[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="SB.online(' + k[0] + ')">' + k[1] + '</button>'; }).join('') + '</div>' : '';
        var T3 = window.GameTop ? GameTop.line('sealed', true) : '';   // V101.414 🏆 Top 3: wins vs 🧠 Hard or in a room
        if (multi && window.SBOnline) return '<div class="sb">' + top('💰 ' + NAME) + T3 + (PA ? PA.lobbyRow() : '') + RULE + mode + SBOnline.lobbyHtml() + '</div>';   // V101.413 🌐 Friends
        return '<div class="sb">' + top('💰 ' + NAME) + T3 + (PA ? PA.lobbyRow() : '') + RULE + mode + n + lv
            + (st && st.n ? '<div class="sb-won" id="sb-won">🏆 won ' + st.w + ' of ' + st.n + ' at this table</div>' : '')
            + '<div class="sb-note" id="sb-clock" title="แต่ละรอบมีเวลา ' + TURN + ' วินาที · หมดเวลา = ใส่ 0&#10;라운드마다 ' + TURN + '초 · 시간 초과 = 0">⏱ ' + TURN + ' s a round · out of time = bid 0</div>'
            + '<button type="button" class="sb-go" id="sb-start" onclick="SB.start()">▸ Start</button></div>';
    }
    function bidHtml() {
        var c = g.players[0].chips, v = ui.bid, sealed = g.bids[0] !== null;
        var quick = [['0', 0], ['+1', v + 1], ['+3', v + 3], ['+5', v + 5], ['All', c]];
        return '<div class="sb sb-play">' + top('💰 Round ' + g.round + '/' + R().rounds(g)) + seats() + prizeCard('', true)
            + (sealed ? '<div class="sb-sealed" id="sb-mybid">🔒 Your bid 💰 ' + g.bids[0] + '<small>waiting for ' + waitNames() + '</small></div>'
                : '<div class="sb-bid"><button type="button" id="sb-minus" onclick="SB.add(-1)" aria-label="One less"' + (v <= 0 ? ' disabled' : '') + '>−</button><div id="sb-val" aria-live="polite">' + v + '<small>of your 💰 ' + c + '</small></div><button type="button" id="sb-plus" onclick="SB.add(1)" aria-label="One more"' + (v >= c ? ' disabled' : '') + '>＋</button></div>'
                + '<div class="sb-quick" role="group" aria-label="Quick picks">' + quick.map(function (q, i) { return '<button type="button" id="sb-q' + i + '" onclick="SB.to(' + Math.min(c, q[1]) + ')"' + (i && Math.min(c, q[1]) === v ? ' disabled' : '') + '>' + q[0] + '</button>'; }).join('') + '</div>')
            + (ui.msg ? '<div class="sb-err" id="sb-msg">' + esc(ui.msg) + '</div>' : '')
            + '<button type="button" class="sb-go" id="sb-seal"' + (sealed || ui.busy ? ' disabled' : '') + ' onclick="SB.seal()">' + (sealed ? '⏳ Waiting…' : '🔒 Seal my bid') + '</button></div>';
    }
    function waitNames() { var w = R().waiting(g); return w.length ? w.map(nm).join(' · ') : '…'; }
    function showHtml() {
        var r = g.res, order = r.bids.map(function (x, s) { return s; }).sort(function (x, y) { return r.bids[y] - r.bids[x] || x - y; });
        var box = r.win >= 0 ? '<div class="sb-res ' + (r.win === 0 ? 'win' : '') + '" id="sb-out">' + (r.win === 0 ? '🏆 You take ⭐ ' + r.stake : '🏆 ' + nm(r.win) + ' takes ⭐ ' + r.stake) + '<small>pays 💰 ' + r.top + ' · the others keep their chips</small></div>'
            : r.tie.length ? '<div class="sb-res tie" id="sb-out">💥 Tie at the top — nobody wins<small>' + r.tie.map(nm).join(' and ') + ' pay ' + r.top + ' each · ' + (r.lost ? '⭐ ' + r.lost + ' is lost (last prize)' : '⭐ ' + r.stake + ' rolls over') + '</small></div>'
            : '<div class="sb-res tie" id="sb-out">Nobody bid<small>' + (r.lost ? '⭐ ' + r.lost + ' is lost (last prize)' : '⭐ ' + r.stake + ' rolls over to the next prize') + '</small></div>';
        return '<div class="sb sb-show">' + top('💰 Round ' + g.round + '/' + R().rounds(g)) + prizeCard()
            + '<div class="sb-rev" id="sb-rev">' + order.map(function (s) {
                var pay = s === r.win || r.tie.indexOf(s) >= 0;
                return '<div class="' + (s === r.win ? 'win' : r.tie.indexOf(s) >= 0 ? 'tie' : '') + (s === 0 ? ' me' : '') + '">' + av(s, 22) + '<span class="nm">' + nm(s) + '</span>' + (pay ? '<small>pays ' + r.top + '</small>' : '') + (r.auto && r.auto[s] ? '<small title="หมดเวลา = 0 · 시간 초과 = 0">⏱ time out</small>' : '') + '<b>' + r.bids[s] + '</b></div>';
            }).join('') + '</div>' + box
            + (net() && !ui.host ? '<button type="button" class="sb-go" id="sb-next" disabled>⏳ Host · <span id="sb-sec">' + ui.left + '</span></button></div>'
                : '<button type="button" class="sb-go" id="sb-next"' + (ui.busy ? ' disabled' : '') + ' onclick="SB.next()">' + (g.round < R().rounds(g) ? 'Next prize ▸' : '▸ Result') + '</button></div>');
    }
    function endHtml() {
        var rk = R().ranking(g), win = R().winners(g), medal = ['🥇', '🥈', '🥉'], me = win.indexOf(0) >= 0, place = rk.indexOf(0) + 1;
        // V101.420 (owner): when ⭐ tie at the top and 💰 left decides it, say so
        var a = rk[0], b = rk[1], tie = win.length === 1 && b != null && g.final[a] === g.final[b] ? '<b class="sb-tie" id="sb-tie">Tie on ⭐ ' + g.final[a] + ' · ' + nm(a) + ' wins on 💰 left (' + g.players[a].chips + ' vs ' + g.players[b].chips + ')</b>' : '';
        return '<div class="sb sb-end">' + top('💰 Result')
            + '<div class="sb-rev" id="sb-rank">' + rk.map(function (s, i) {
                var p = g.players[s];
                return '<div class="' + (win.indexOf(s) >= 0 ? 'win' : '') + (s === 0 ? ' me' : '') + '"><span class="rk">' + (medal[i] || i + 1) + '</span>' + av(s, 22) + '<span class="nm">' + nm(s) + '</span><small>💰 ' + p.chips + (p.bonus ? ' · ⭐ +' + p.bonus : '') + '</small><b>⭐ ' + g.final[s] + '</b></div>';
            }).join('') + '</div>'
            + '<div class="sb-res' + (me ? ' win' : '') + '" id="sb-final">' + (me ? (win.length > 1 ? '🏆 You share first place' : '🏆 You win') : '#' + place + ' of ' + g.n + ' · 🏆 ' + win.map(nm).join(' · ')) + tie + '<small>most ⭐ after 8 prizes · most 💰 left gets ⭐ +' + g.bonusStars + '</small></div>'
            + (window.GameTop && !demo ? GameTop.endBoard('sealed', true) : '')   // V101.427 🏆 All time Top 5
            + (net() ? '<button type="button" class="sb-go" id="sb-rooms" onclick="SBOnline.leave()">⬅ Rooms</button></div>'
                : '<div class="sb-endrow"><button type="button" class="sb-x sb-back" onclick="SB.lobby()" title="Players and bots · ผู้เล่นและบอท · 플레이어">⬅ Players</button><button type="button" class="sb-go" id="sb-again" onclick="SB.start()">↻ Play again</button></div></div>');   // V101.420 one row (owner: lean)
    }

    var CSS = '#sbModal{z-index:10000}#sbModal .modal-content{max-width:440px;width:calc(100% - 20px);box-sizing:border-box;padding:14px 14px calc(16px + env(safe-area-inset-bottom));border-radius:20px;background:#14122b;color:#e2e8f0;box-shadow:inset 0 0 0 1px #2e2a5a;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow:auto;text-align:left}'
        + '#sbModal .sb{display:flex;flex-direction:column;gap:10px;font-variant-numeric:tabular-nums}#sbModal button{font-family:inherit;width:auto;min-height:0;margin:0;box-shadow:none;cursor:pointer}#sbModal button:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}'
        + '#sbModal .sb-top{display:flex;align-items:center;gap:4px}#sbModal .sb-top h3{margin:0;flex:1;font-size:1.05em;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#sbModal .sb-x{background:none;border:0;color:#8b87c9;font-size:1.1em;padding:2px 4px;min-width:32px;min-height:32px}#sbModal .sb-ear{font-size:.78em;font-weight:800;padding:5px 10px;border:1px solid currentColor;border-radius:999px;white-space:nowrap;color:#fde68a;min-width:0}'
        + '#sbModal .sb-endrow{display:flex;gap:8px;align-items:stretch}#sbModal .sb-endrow .sb-go{flex:1}#sbModal .sb-endrow .sb-back{flex:none;border:1px solid #2e2a5a;border-radius:14px;padding:0 14px;min-height:48px;white-space:nowrap}#sbModal .sb-res .sb-tie{display:block;font-size:.8em;color:#fde68a;margin-top:3px}'
        + '#sbModal .sb-back{align-self:center;font-size:.9em;font-weight:800}#sbModal .sb-mode button{min-height:40px;flex-direction:row;gap:6px;font-size:.95em}#sbModal .sb-err{color:#fca5a5;font-weight:800;text-align:center;font-size:.85em}'
        + '#sbModal .sb-rule1{font-size:.82em;color:#fcd34d;text-align:center;line-height:1.5}#sbModal .sb-note{font-size:.78em;color:#a5b4fc;text-align:center;font-weight:700}#sbModal .sb-won{font-size:.8em;color:#a5b4fc;text-align:center;margin-top:-4px;font-weight:700}'
        + '#sbModal .sb-lab{font-size:.72em;font-weight:900;color:#8b87c9;letter-spacing:.08em;text-transform:uppercase;margin-bottom:-6px}'
        + '#sbModal .sb-pick{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}#sbModal .sb-pick button{border:1px solid #2e2a5a;background:#1d1a3d;color:#e9d5ff;border-radius:12px;padding:7px 2px 6px;font-weight:900;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:48px}'
        + '#sbModal .sb-pick button small{font-size:.68em;font-weight:700;color:#a5b4fc;white-space:nowrap}#sbModal .sb-pick button.on{background:#b45309;border-color:#b45309;color:#fff}#sbModal .sb-pick button.on small{color:#fde68a}'
        + '#sbModal .sb-go{border:0;border-radius:14px;background:#b45309;color:#fff;font-weight:900;font-size:1.05em;padding:12px;min-height:48px}#sbModal .sb-go:disabled{opacity:.45;cursor:default}'
        + '#sbModal .sb-av{border-radius:50%;background:#25224a;display:inline-flex;align-items:center;justify-content:center;flex:none;overflow:hidden;font-weight:900;font-size:.8em;color:#e9d5ff}'
        + '#sbModal .sb-seats{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}'
        + '#sbModal .sb-seat{min-width:0;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:12px;padding:5px 2px;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:.72em;color:#c4b5fd;font-weight:700;line-height:1.2}'
        + '#sbModal .sb-seat .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e9d5ff}#sbModal .sb-seat .nm.lg{font-size:.8em;letter-spacing:-.3px}#sbModal .sb-seat em{font-style:normal;color:#fcd34d}#sbModal .sb-seat i{font-style:normal;color:#86efac}#sbModal .sb-seat.me{border-color:#f59e0b;box-shadow:inset 0 0 0 1px #f59e0b}#sbModal .sb-seat .st{font-size:1.05em}'
        + '#sbModal .sb-prize{align-self:center;min-width:170px;border-radius:18px;padding:10px 12px;text-align:center;background:linear-gradient(160deg,#78350f,#2b1f63);box-shadow:0 0 0 1px #f59e0b,0 0 24px rgba(245,158,11,.4);color:#fff}'
        + '#sbModal .sb-prize small{display:block;font-weight:800;color:#fde68a;font-size:.74em}#sbModal .sb-prize b{display:block;font-size:2.1em;line-height:1.15}#sbModal .sb-prize .roll{display:inline-block;margin-top:3px;font-size:.72em;font-weight:800;background:#b91c1c;border-radius:999px;padding:1px 9px}'
        + '#sbModal .sb-row{display:flex;justify-content:space-between;font-size:.82em;font-weight:800;color:#8b87c9}#sbModal .sb-row .t{color:#fca5a5}#sbModal .sb-row .t.low{color:#f87171}'
        + '#sbModal .sb-pz-bid{align-self:stretch;display:grid;grid-template-columns:auto 1fr auto;align-items:center;column-gap:10px;row-gap:6px;padding:9px 14px;text-align:left}'
        + '#sbModal .sb-pz-bid>small{grid-column:1}#sbModal .sb-pz-bid>b{grid-column:2;text-align:center;font-size:1.9em;line-height:1.1}'
        + '#sbModal .sb-pz-bid .nx{grid-column:3;font-size:.78em;font-weight:800;color:#c4b5fd;background:rgba(0,0,0,.28);border-radius:999px;padding:2px 9px;white-space:nowrap}'
        + '#sbModal .sb-pz-bid .nx.last{color:#fde68a;background:rgba(185,28,28,.55);text-transform:uppercase;letter-spacing:.03em}'
        + '#sbModal .sb-pz-bid .roll{grid-column:1/-1;justify-self:center;margin:0}#sbModal .sb-pz-bid .tm{grid-column:1/-1;display:flex;align-items:center;gap:8px}'
        + '#sbModal .sb-pz-bid .tm i{flex:1;height:6px;border-radius:999px;background:rgba(255,255,255,.14);overflow:hidden}#sbModal .sb-pz-bid .tm u{display:block;height:100%;background:#fbbf24;border-radius:999px;transition:width .9s linear}'
        + '#sbModal .sb-pz-bid .tm .t{font-size:.82em;font-weight:800;color:#fde68a;font-variant-numeric:tabular-nums;white-space:nowrap}'
        + '#sbModal .sb-pz-bid .tm.low u{background:#ef4444}#sbModal .sb-pz-bid .tm.low .t{color:#f87171}'
        + '#sbModal .sb-bid{display:flex;align-items:center;gap:8px}#sbModal .sb-bid button{width:56px;height:56px;border-radius:14px;border:1px solid #4c3fa3;background:#1d1a3d;color:#e9d5ff;font-weight:900;font-size:1.4em}#sbModal .sb-bid button:disabled{opacity:.35;cursor:default}'
        + '#sbModal .sb-bid div{flex:1;text-align:center;font-weight:900;font-size:2.3em;color:#fff;line-height:1}#sbModal .sb-bid div small{display:block;font-size:.33em;color:#a5b4fc;font-weight:700;margin-top:4px}'
        + '#sbModal .sb-quick{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}#sbModal .sb-quick button{border:1px solid #2e2a5a;background:#1d1a3d;color:#fcd34d;border-radius:10px;padding:9px 0;font-weight:900;min-height:42px}#sbModal .sb-quick button:disabled{opacity:.4;cursor:default}'
        + '#sbModal .sb-sealed{background:#1d1a3d;border:1px dashed #f59e0b;border-radius:14px;padding:12px;text-align:center;font-weight:900;color:#fde68a;font-size:1.1em}#sbModal .sb-sealed small{display:block;font-size:.72em;color:#a5b4fc;font-weight:700;margin-top:3px}'
        + '#sbModal .sb-rev{display:flex;flex-direction:column;gap:5px}#sbModal .sb-rev>div{display:flex;align-items:center;gap:8px;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:12px;padding:6px 10px;font-weight:800;color:#e9d5ff}'
        + '#sbModal .sb-rev .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sbModal .sb-rev small{color:#a5b4fc;font-weight:700;font-size:.8em;white-space:nowrap}#sbModal .sb-rev b{font-size:1.1em;color:#fcd34d;min-width:30px;text-align:right;white-space:nowrap}#sbModal .sb-rev .rk{min-width:20px;text-align:center}'
        + '#sbModal .sb-rev>div.me{box-shadow:inset 4px 0 0 #f59e0b}#sbModal .sb-rev>div.win{background:#1c3a2a;border-color:#22c55e}#sbModal .sb-rev>div.win b{color:#86efac}#sbModal .sb-rev>div.tie{background:#3a1c1c;border-color:#ef4444}#sbModal .sb-rev>div.tie b{color:#fca5a5}'
        + '#sbModal .sb-res{border-radius:14px;padding:10px;text-align:center;font-weight:900;background:#25224a;color:#e9d5ff}#sbModal .sb-res.win{background:#1c3a2a;color:#86efac}#sbModal .sb-res.tie{background:#3a1c1c;color:#fca5a5}#sbModal .sb-res small{display:block;font-weight:700;font-size:.8em;color:#e2e8f0;margin-top:2px}'
        + '#sbModal .sb-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}#sbModal .sb-rule{display:flex;gap:10px;align-items:center;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:12px;padding:6px 10px}'
        + '#sbModal .sb-rule>i{flex:none;width:24px;height:24px;border-radius:50%;background:#b45309;color:#fff;font-style:normal;font-weight:900;font-size:.8em;line-height:24px;text-align:center}#sbModal .sb-rule.now{border-color:#f59e0b;box-shadow:0 0 0 2px rgba(245,158,11,.45)}'
        + '#sbModal .sb-rule>div{min-width:0;flex:1}#sbModal .sb-rule b{display:block;font-weight:700;font-size:.86em;line-height:1.3;color:#fff}#sbModal .sb-rule small{display:block;font-size:.72em;font-weight:600;line-height:1.35;color:#a5b4fc}'
        + '#sbModal .pxa-row{background:#1d1a3d;border-color:#2e2a5a}#sbModal .pxa-row b{color:#fff}#sbModal .pxa-row small{color:#a5b4fc}'
        + '@media (max-width:359px){#sbModal .sb-seat{font-size:.64em}#sbModal .sb-bid button{width:48px;height:48px}#sbModal .sb-pick button small{font-size:.6em}}'
        + '@media (prefers-reduced-motion:reduce){#sbModal *{transition:none!important;animation:none!important}}';
    function root() {
        var m = document.getElementById('sbModal');
        if (!m) {
            if (!document.getElementById('sb-css')) { var st = document.createElement('style'); st.id = 'sb-css'; st.textContent = CSS; document.head.appendChild(st); }
            m = document.createElement('div'); m.id = 'sbModal'; m.className = 'modal lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', NAME);
            m.innerHTML = '<div class="modal-content"><div id="sb-body"></div></div>';
            m.addEventListener('click', function (e) { if (e.target === m) SB.close(); });
            document.body.appendChild(m);
        }
        return m;
    }
    function render() {
        var m = root(), N = tour < 0 ? net() : null, v = N ? N.view() : null;
        if (v && !v.html) { g = v.g; ui = v.ui; }
        document.getElementById('sb-body').innerHTML = tour >= 0 ? tourHtml() : demo ? demo.html() : v && v.html ? v.html : !g ? lobbyHtml() : g.phase === 'end' ? endHtml() : g.phase === 'show' ? showHtml() : bidHtml();
        m.style.display = 'flex';
        if (demo && tour < 0 && demo.after) demo.after();
        if (g && tour < 0 && !N && !demo && window.GameLog) {
            var end = g.phase === 'end';
            GameLog.see('sealed', { id: ui.id, n: ui.hist.length, done: end, mode: g.n + 'p-l' + cfg.lv, win: end ? (R().winners(g).indexOf(0) >= 0 ? 'w' : 'l') : null, score: end ? String(g.final[0]) : '', res: ui.hist });
        }
    }

    // ---- a round: the bots seal one by one at random moments, my clock runs; when all have sealed the bids are shown ----------
    function stop() { timer.forEach(clearTimeout); timer = []; clearInterval(clock); clock = null; }
    function round() {   // a new round opens
        stop(); ui.bid = Math.min(ui.bid, g.players[0].chips); ui.left = TURN; ui.shown = {};
        ui.pend = {}; for (var s = 1; s < g.n; s++) ui.pend[s] = R().botBid(g, s);   // the bots decide now, on what everyone can see, and seal a little later
        for (s = 1; s < g.n; s++) (function (k) { timer.push(setTimeout(function () { botSeal(k); cue('seat'); paint(); }, BOTMS[0] + Math.random() * (BOTMS[1] - BOTMS[0]))); })(s);
        clock = setInterval(second, TICK); render();
    }
    function botSeal(k) { if (g.phase === 'bid' && ui.pend[k] != null) { ui.shown[k] = 1; var v = ui.pend[k]; delete ui.pend[k]; R().bid(g, k, v); } }
    function allShown() { for (var s = 1; s < g.n; s++) if (!ui.shown[s]) return false; return true; }
    function paint() {   // a bot sealed: redraw the seats (and the reveal when everybody has)
        if (!g || tour >= 0 || demo) return;
        if (g.phase === 'show') return reveal();
        if (g.phase !== 'bid') return;
        var e = document.getElementById('sb-seats'); if (e) e.outerHTML = seats();
        var w = document.querySelector('#sb-mybid small'); if (w) w.textContent = 'waiting for ' + waitNames();
    }
    function second() {
        if (!g || tour >= 0 || demo || net() || g.phase !== 'bid' || g.bids[0] !== null) return;
        ui.left--;
        SB._tick(ui.left);
        if (ui.left > 0) { if (ui.left <= 5) cue('tick'); return; }
        ui.auto = g.round; cue('no'); seal(0);   // out of time = bid 0
    }
    function seal(v) {
        clearInterval(clock); clock = null;
        if (!R().bid(g, 0, v)) return;
        if (g.phase === 'show') return reveal();   // the bots had all sealed
        cue('seal'); render();
    }
    function reveal() {
        stop(); var r = g.res;
        if (g.phase !== 'show' || ui.seen === g.round) return; ui.seen = g.round;
        ui.hist.push((r.win === 0 ? 'w' : r.tie.indexOf(0) >= 0 ? 't' : '') + r.bids[0]);
        cue(r.win === 0 ? 'win' : r.tie.length ? 'tie' : 'lose');
        ui.busy = true; render(); timer.push(setTimeout(function () { ui.busy = false; var x = document.getElementById('sb-next'); if (x) x.disabled = false; }, 600));
    }
    function record() {   // 🏆 won X of Y at this table, on this phone
        var all = stats(), k = g.n + 'p-l' + cfg.lv, s = all[k] || { w: 0, n: 0 };
        s.n++; if (R().winners(g).indexOf(0) >= 0) s.w++; all[k] = s; put('sbStats', JSON.stringify(all));
    }

    window.SB = {
        open: function () {
            stop(); g = null; root().style.display = 'flex'; music(true);   // V101.442 the tap that opened the game starts the music
            if (!get('sbAnimSeen') && window.SBAnim && SBAnim.start()) return;   // V101.439 the first open: the animated tutorial
            if (!get('sbTourSeen')) return SB.tour(); render();
        },
        help: function () { stop(); hush(); if (window.SBAnim && SBAnim.start()) return; SB.tour(); },   // ❓ replays the animated tutorial
        online: function (v) { if (demo && window.SBAnim) SBAnim.stop(true); demo = null; stop(); multi = !!v; g = null; if (!multi && window.SBOnline) SBOnline.close(); render(); },   // V101.413 🤖 │ 🌐
        tour: function () { stop(); tour = 0; render(); },
        tourEnd: function () {   // back to a round in progress: the bots sealed while the tour was open; my clock goes on
            hush(); tour = -1; put('sbTourSeen', '1');
            if (demo) return render();   // 📄 Rules from the tutorial: back to it
            if (g && g.phase === 'bid' && !net()) { for (var s = 1; s < g.n; s++) botSeal(s); if (g.phase === 'show') return reveal(); if (g.bids[0] === null) clock = setInterval(second, TICK); }
            render();
        },
        voice: function () { if (tour < 0) return; if (tread >= 0) { hush(); render(); } else say(0); },   // 🔈 Listen / ⏹ Stop
        sound: function () { put('sbSound', sndOn() ? 'off' : 'on'); music(sndOn()); var x = document.getElementById('sb-snd'); if (x) { x.textContent = sndOn() ? '🔊' : '🔇'; x.setAttribute('aria-pressed', sndOn()); } },
        set: function (k, v) { if (k === 'n' && v >= 3 && v <= 6) { cfg.n = v; put('sbSeats', String(v)); } if (k === 'lv' && v >= 1 && v <= 3) { cfg.lv = v; put('sbLevel', String(v)); } render(); },
        lobby: function () { stop(); g = null; render(); },
        start: function (seed) {
            stop();
            var PA = window.PixelAvatar, ps = [{ id: 'me', name: (PA && PA.name && PA.name()) || 'You' }];
            for (var i = 1; i < cfg.n; i++) ps.push({ id: 'bot' + i, name: BOTS[i - 1][0], bot: true, level: cfg.lv });
            g = R().create(ps, seed || Math.floor(Math.random() * 2147483647) + 1);
            ui = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), bid: 0, left: TURN, shown: {}, pend: {}, hist: [], busy: false, auto: -1, seen: 0 };
            round();
        },
        add: function (d) { if (demo) return demo.tap && demo.tap('add', d); if (!g || g.phase !== 'bid' || g.bids[0] !== null) return; SB.to(ui.bid + d); },
        to: function (v) { if (demo) return demo.tap && demo.tap('to', v); if (!g || g.phase !== 'bid' || g.bids[0] !== null) return; v = Math.max(0, Math.min(g.players[0].chips, Math.round(v))); if (v === ui.bid) return; ui.bid = v; cue('tap'); render(); },
        seal: function () { if (demo) return demo.tap && demo.tap('seal'); if (!g || g.phase !== 'bid' || g.bids[0] !== null) return; var N = net(); if (N) return N.bid(ui.bid); seal(ui.bid); },
        next: function () {
            if (demo) return demo.tap && demo.tap('next');
            if (!g || g.phase !== 'show' || ui.busy) return;
            var N = net(); if (N) return N.next();
            R().next(g);
            if (g.phase === 'end') { stop(); record(); return render(); }
            round();
        },
        close: function () { if (window.SBAnim) SBAnim.stop(true); demo = null; stop(); hush(); tour = -1; music(false); if (window.SBOnline) SBOnline.close(); var m = document.getElementById('sbModal'); if (m) m.style.display = 'none'; },
        _demo: {   // V101.439 for sealed-anim.js
            set: function (d) { demo = d; if (d) stop(); render(); }, render: function () { render(); }, cue: function (k) { cue(k); }, duck: duck, get: get, put: put,
            view: function (gs, us) { var og = g, ou = ui; g = gs; ui = us; try { return g.phase === 'end' ? endHtml() : g.phase === 'show' ? showHtml() : bidHtml(); } finally { g = og; ui = ou; } },
            resume: function () { demo = null; SB.tourEnd(); }   // back to the lobby, or to a round in progress (its clock goes on)
        },
        _net: { cue: function (k) { cue(k); }, render: function () { render(); }, reset: function () { stop(); g = null; } },   // for sealed-online.js
        // for scripts/sealed-qa.cjs
        _tick: function (l) {   // V101.440 the clock and its bar in the prize card (also called by sealed-online.js)
            l = Math.max(0, l); var e = document.getElementById('sb-sec'), b = document.getElementById('sb-bar'), m = document.getElementById('sb-tm');
            if (e) e.textContent = '⏱ 0:' + (l < 10 ? '0' : '') + l; if (b) b.style.width = clockBar(l); if (m) m.classList.toggle('low', l <= 5);
        },
        _music: function () { return { on: !!(bgm && !bgm.paused), vol: bgm ? bgm.volume : 0, loop: !!(bgm && bgm.loop), src: bgm ? bgm.src : '' }; },
        _g: function () { return g; }, _ui: function () { return ui; }, _bots: function (lo, hi) { BOTMS = [lo, hi]; }, _clock: function (sec, ms) { TURN = sec; if (ms != null) TICK = ms; if (ui) ui.left = sec; }, _render: function () { render(); }
    };
    window.sealedOpen = function () { SB.open(); };
})();
