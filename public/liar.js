/* V101.422 🃏 Liar's Ledger · practice with 🤖 (owner pick 2026-12-01, docs/NEXT-GAMES-PLAN.md §9–10; screen pick A = the claim card on top,
   your 3 cards, − N ＋ then ⬆ Raise │ 🤥 Liar!, mock-liar/A-turn.png + sheet-2-flow.png; a bluffing game about a hidden total with our own name,
   rules and drawings). You + 1–5 bots, 🥄 1–3 (liar-rules.js levels: plain, plain+, 🧠 one-step lookahead).
   A round: everyone still in gets 3 hidden cards (0–5). In turn: say "the cards on the table add up to at least N" (higher than the last)
   or call 🤥 Liar on the last claim. All cards turn: total ≥ N → the caller loses a ❤, else the claimer. The loser starts the next round;
   ❤ 0 = out; the last one in wins. 30 s for my turn; out of time = one more than the last claim (R.timeout). When I am out, the bots
   play on (⏩ Skip to the end). No pts, no beri (owner). Rules in liar-rules.js. A ❓ tour of the rules only, ONE page (5 lines,
   English first), silent until 🔈 Listen (liar-voice/t1…t5.mp3, Google Cloud TTS · Kore, the same as the other games).
   game_plays: game 'liar', mode '<seats>p-l<level>', win 'w' when I am the last one in, score = my place '<k>/<n>',
   res = one per round: 'L' I lost a ❤ · 'W' my call / claim made another lose · '.' not mine. Opens at LV.6 (game-lock.js).
   V101.428 🌐 Friends (owner 2026-12-02): liar-online.js — LLOnline.lobbyHtml() under 🌐, LLOnline.view() draws a room here (my seat = 0).
   window.LL, window.liarOpen. */
(function () {
    'use strict';
    var NAME = "Liar's Ledger", R = function () { return window.LiarRules; };
    var g = null, ui = null, tour = -1, aud = null, tread = -1, timer = [], clock = null, TICK = 1000, TURN = 30, BOTMS = [700, 1700], cfg = { n: 4, lv: 2 }, multi = false;
    var demo = null;   // V101.433 the animated tutorial (liar-anim.js) paints the real screens from its own scripted state
    function net() { return window.LLOnline && LLOnline.active() ? LLOnline : null; }   // V101.428 a 🌐 room is open
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
    var a = +get('llSeats'), b = +get('llLevel'); if (a >= 2 && a <= 6) cfg.n = a; if (b >= 1 && b <= 3) cfg.lv = b;
    var BOTS = [['Ace', '1320211'], ['Joker', '0102031'], ['Dealer', '3211102'], ['Shark', '1111111'], ['Queen', '0000000']];   // 🤖 V101.443 character names (owner) + pixel faces
    var LV = [['🥄', 'Easy'], ['🥄🥄', 'Medium'], ['🥄🥄🥄', 'Hard 🧠']];
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function stats() { try { return JSON.parse(get('llStats') || '{}') || {}; } catch (e) { return {}; } }   // { '4p-l2': { w, n } } on this phone

    // ---- sound: short cues made in the phone (no files) ----------------------------------------------------------------------
    var ac = null;
    function sndOn() { return get('llSound') !== 'off'; }
    function cue(k) {
        if (!sndOn()) return;
        try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            var P = { tap: [[620, .04]], say: [[523, .05], [659, .07]], call: [[330, .08], [262, .16]], win: [[523, .08], [659, .08], [784, .16]], lose: [[392, .1], [294, .18]], tick: [[1000, .03]], no: [[180, .18]] }[k] || [], t = ac.currentTime;
            P.forEach(function (p) {
                var o = ac.createOscillator(), v = ac.createGain(); o.type = k === 'no' || k === 'call' ? 'square' : 'sine'; o.frequency.value = p[0];
                v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.08, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + p[1]);
                o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + p[1] + .02); t += p[1];
            });
        } catch (e) { }
    }

    // ---- 🎵 V101.433 background music (owner pick: liar-anime3, our own synth loop): only while this game is open, low (0.25),
    // ducked to 0.08 while a voice speaks, off with 🔇 (kept), paused when the page is hidden; it starts from a tap (open / 🔊)
    // because phones and LINE block sound before a gesture
    var bgm = null, VOL = 0.25, DUCK = 0.08, ducks = 0;
    function shown() { var m = document.getElementById('llModal'); return !!(m && m.style.display !== 'none'); }
    function music(on) {
        if (!on || !sndOn() || !shown() || document.hidden) { if (bgm) { try { bgm.pause(); } catch (e) { } } return; }
        try {
            if (!bgm) { bgm = new Audio('assets/sounds/liar-bgm.mp3'); bgm.loop = true; bgm.preload = 'auto'; }
            bgm.volume = ducks > 0 ? DUCK : VOL;
            var p = bgm.play(); if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }
    function duck(on) { ducks = Math.max(0, ducks + (on ? 1 : -1)); if (bgm) bgm.volume = ducks > 0 ? DUCK : VOL; }
    document.addEventListener('visibilitychange', function () { music(!document.hidden); });

    // ---- ❓ the tour: the rules only, one page, silent until 🔈 Listen; the voice reads line after line ------------------------
    function ear(on) { return '<button type="button" class="ll-x ll-ear" id="ll-voice" onclick="LL.voice()" aria-label="' + (on ? 'Stop the voice' : 'Listen') + '" aria-pressed="' + !!on + '" title="' + (on ? 'หยุดเสียงบรรยาย · 음성 정지' : 'ฟังเสียงบรรยาย · 음성 듣기') + '">' + (on ? '⏹ Stop' : '🔈 Listen') + '</button>'; }
    function hush() { if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; duck(false); } tread = -1; }
    function mark(i) { tread = i; var r = document.querySelectorAll('#ll-tour .ll-rule'); for (var k = 0; k < r.length; k++) r[k].classList.toggle('now', k === i); var x = document.getElementById('ll-voice'); if (x) x.outerHTML = ear(i >= 0); }
    function speak(i) {   // reads line i, then the next one, to the end
        hush();
        try {
            var x = aud = new Audio('liar-voice/t' + (i + 1) + '.mp3'); mark(i); duck(true);
            x.onended = function () { if (aud !== x) return; aud = null; duck(false); if (tour >= 0 && i < TOUR.length - 1) speak(i + 1); else mark(-1); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud = null; duck(false); mark(-1); } });
        } catch (e) { aud = null; mark(-1); }
    }
    var TOUR = [   // [Thai line (what the voice reads), English line]
        ['❤ ทุกคนมี 3 ชีวิต · ทุกรอบได้ไพ่ลับคนละ 3 ใบ เลข 0 ถึง 5 · เห็นแค่ไพ่ของตัวเอง', 'Everyone has ❤ 3 · each round, 3 hidden cards each (0–5) · you see only yours.'],
        ['🗣 ผลัดกันพูดว่า ไพ่ทั้งโต๊ะรวมกันอย่างน้อยเท่าไร · ต้องพูดสูงกว่าคนก่อน', 'In turn, say "the table adds up to at least N" · higher than the last one.'],
        ['🤥 หรือกดจับโกหกคนที่พูดล่าสุด · แล้วเปิดไพ่ทุกใบ', 'Or call 🤥 Liar on the last claim · every card turns over.'],
        ['💔 ผลรวมถึงที่พูด คนจับเสียชีวิต · ไม่ถึง คนพูดเสียชีวิต · คนเสียเริ่มรอบถัดไป', 'Total ≥ N: the caller loses a ❤ · less: the claimer does · the loser starts next.'],
        ['🏆 ชีวิตหมดออกจากเกม · เหลือคนสุดท้ายชนะ · ตาละ 30 วินาที หมดเวลาจะพูดเพิ่ม 1 ให้', '❤ 0 = out · the last one standing wins · 30 s a turn; out of time = +1.']
    ];
    function tourHtml() {
        return '<div class="ll ll-tour" id="ll-tour"><div class="ll-top"><h3 title="How to play · วิธีเล่น · 게임 방법">🃏 ' + NAME + '</h3>' + ear(tread >= 0)
            + '<button type="button" class="ll-x" onclick="LL.tourEnd()" aria-label="Close the tour">✕</button></div>'
            + '<ol class="ll-rules">' + TOUR.map(function (s, i) { return '<li class="ll-rule' + (i === tread ? ' now' : '') + '"><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + s[1] + '</b><small>' + s[0] + '</small></div></li>'; }).join('') + '</ol>'
            + '<button type="button" class="ll-go" id="ll-tnext" onclick="LL.tourEnd()">▸ Start</button></div>';
    }

    // ---- pieces ----------------------------------------------------------------------------------------------------------------
    function SND() { return '<button type="button" class="ll-x" id="ll-snd" onclick="LL.sound()" aria-label="Sound" aria-pressed="' + sndOn() + '">' + (sndOn() ? '🔊' : '🔇') + '</button>'; }
    function top(title) {
        var N = net(), on = N && N.playing();
        return '<div class="ll-top"><h3>' + title + '</h3>' + (on ? '<button type="button" class="ll-x" id="ll-resign" onclick="LLOnline.resign()" aria-label="Leave the game" title="Leave the game · a 🤖 takes your seat">🏳</button>' : '') + SND() + '<button type="button" class="ll-x" id="ll-help" onclick="LL.help()" aria-label="How to play" title="How to play · วิธีเล่น · 게임 방법">❓</button>'
            + (N ? '<button type="button" class="ll-x" id="ll-back" onclick="LLOnline.leave()" aria-label="Back to the rooms">✕</button>' : '<button type="button" class="ll-x" onclick="LL.close()" aria-label="Close">✕</button>') + '</div>';
    }
    function nm(s) { return s === 0 ? 'You' : esc(g.players[s].name); }
    function av(s, sz) {
        var PA = window.PixelAvatar, f = '', N = net();
        if (N) f = N.face(s, sz);
        else if (PA) { try { f = s === 0 ? (PA.myFace ? PA.myFace(sz, 'll-av') : PA.face(PA.mine(), sz, 'll-av')) : PA.face(BOTS[s - 1][1], sz, 'll-av'); } catch (e) { f = ''; } }
        return f || '<span class="ll-av" style="width:' + sz + 'px;height:' + sz + 'px">' + nm(s).charAt(0) + '</span>';
    }
    function hearts(p) { var h = ''; for (var i = 0; i < g.lives; i++) h += i < p.lives ? '❤' : '<span class="off">❤</span>'; return '<span class="hp" aria-label="' + p.lives + ' lives">' + h + '</span>'; }
    function seats() {
        return '<div class="ll-seats" id="ll-seats"' + (g.players.length > 6 ? ' style="grid-auto-flow:row;grid-template-columns:repeat(' + Math.ceil(g.players.length / 2) + ',minmax(0,1fr))"' : '') + '>' + g.players.map(function (p, s) {
            var out = p.lives <= 0, now = g.phase === 'talk' && g.turn === s;
            return '<div class="ll-seat' + (s === 0 ? ' me' : '') + (now ? ' now' : '') + (out ? ' out' : '') + '" id="ll-seat-' + s + '">' + av(s, 22) + '<span class="nm">' + nm(s) + '</span>' + (out ? '<span class="hp">💀</span>' : hearts(p)) + '</div>';
        }).join('') + '</div>';
    }
    function cards(hand, cls) { return '<div class="ll-cards' + (cls ? ' ' + cls : '') + '">' + hand.map(function (c) { return '<span class="ll-card">' + c + '</span>'; }).join('') + '</div>'; }
    function talkLine() {   // this round so far, the last few claims
        if (!g.talk.length) return '';
        var t = g.talk.slice(-4);
        return '<div class="ll-talk" id="ll-talk" title="คำพูดในรอบนี้ · 이번 라운드의 말">' + (g.talk.length > 4 ? '… ' : '') + t.map(function (x) { return '<span' + (x.by === 0 ? ' class="me"' : '') + '>' + nm(x.by) + ' ≥ ' + x.n + (x.auto ? ' ⏱' : '') + '</span>'; }).join('') + '</div>';
    }

    // ---- screens ---------------------------------------------------------------------------------------------------------------
    var RULE = '<div class="ll-rule1" title="ไพ่ลับคนละ 3 ใบ (0–5) · พูดว่าทั้งโต๊ะรวมกันอย่างน้อย N · พูดสูงขึ้น หรือจับโกหก · ฝ่ายผิดเสีย ❤ · เหลือคนสุดท้ายชนะ&#10;각자 비밀 카드 3장 (0–5) · 테이블 합이 최소 N이라고 말하기 · 더 높게 말하거나 거짓말 잡기 · 틀린 쪽 ❤ 잃음 · 마지막 생존자 승리">3 hidden cards each (0–5) · say "the table holds at least N"<br>Raise or call 🤥 Liar · wrong side loses a ❤ · last one standing wins</div>';
    function lobbyHtml() {
        var PA = window.PixelAvatar, st = stats()[cfg.n + 'p-l' + cfg.lv];
        var n = '<div class="ll-lab">Players at the table</div><div class="ll-pick" role="group" aria-label="Players">' + [2, 3, 4, 5, 6].map(function (k) { return '<button type="button" id="ll-n' + k + '" class="' + (cfg.n === k ? 'on' : '') + '" aria-pressed="' + (cfg.n === k) + '" onclick="LL.set(\'n\',' + k + ')">' + k + '<small>you + ' + (k - 1) + ' 🤖</small></button>'; }).join('') + '</div>';
        var lv = '<div class="ll-lab">Bots</div><div class="ll-pick" role="group" aria-label="Bot level">' + LV.map(function (x, i) { var k = i + 1; return '<button type="button" id="ll-lv' + k + '" class="' + (cfg.lv === k ? 'on' : '') + '" aria-pressed="' + (cfg.lv === k) + '" onclick="LL.set(\'lv\',' + k + ')">' + x[0] + '<small>' + x[1] + '</small></button>'; }).join('') + '</div>';
        var T3 = window.GameTop ? GameTop.line('liar', true) : '';   // 🏆 Top 3: wins vs 🧠 Hard or in a room
        var mode = window.LLOnline ? '<div class="ll-pick ll-mode" role="group" aria-label="Mode">' + [[0, '🤖 Bots'], [1, '🌐 Friends']].map(function (k) { var on = !!k[0] === multi; return '<button type="button" id="ll-mode-' + k[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="LL.online(' + k[0] + ')">' + k[1] + '</button>'; }).join('') + '</div>' : '';
        if (multi && window.LLOnline) return '<div class="ll">' + top('🃏 ' + NAME) + T3 + (PA ? PA.lobbyRow() : '') + RULE + mode + LLOnline.lobbyHtml() + '</div>';   // V101.428 🌐 Friends
        return '<div class="ll">' + top('🃏 ' + NAME) + T3 + (PA ? PA.lobbyRow() : '') + RULE + mode + n + lv
            + (st && st.n ? '<div class="ll-won" id="ll-won">🏆 won ' + st.w + ' of ' + st.n + ' at this table</div>' : '')
            + '<button type="button" class="ll-go" id="ll-start" onclick="LL.start()" title="ตาของคุณมีเวลา ' + TURN + ' วินาที · หมดเวลา = พูดเพิ่ม 1&#10;내 차례 ' + TURN + '초 · 시간 초과 = +1">▸ Start<small class="ll-sub" id="ll-clock">⏱ ' + TURN + ' s a turn · out of time = +1</small></button></div>';
    }
    function claimCard() {
        var c = g.claim, k = R().tableCards(g);
        if (!c) return '<div class="ll-claim" id="ll-claim"><small>ROUND ' + g.round + ' · ' + (g.turn === 0 ? 'you start' : nm(g.turn) + ' starts') + '</small><b>—</b><span>' + k + ' cards on the table · no claim yet</span></div>';
        return '<div class="ll-claim" id="ll-claim"><small>' + (c.by === 0 ? 'YOU SAY' : nm(c.by).toUpperCase() + ' SAYS') + ' · round ' + g.round + '</small><b>≥ ' + c.n + '</b><span>the ' + k + ' cards on the table add up to at least ' + c.n + '</span></div>';
    }
    function turnHtml() {
        var me = g.players[0], out = me.lives <= 0, mine = g.turn === 0 && g.phase === 'talk', min = R().minSay(g), mx = R().top(g), k = R().tableCards(g);
        var h = '<div class="ll ll-play">' + top('🃏 ' + NAME) + seats() + claimCard() + talkLine();
        if (out && net()) return h + '<div class="ll-res lose" id="ll-outnote">💀 You are out<small>watching · ' + nm(g.turn) + ' is thinking…</small></div>'
            + '<div class="ll-endrow"><button type="button" class="ll-go alt" id="ll-rooms" onclick="LLOnline.leave()">⬅ Rooms</button></div></div>';
        if (out) return h + '<div class="ll-res lose" id="ll-outnote">💀 You are out<small>the bots play on · ' + nm(g.turn) + ' is thinking…</small></div>'
            + '<div class="ll-endrow"><button type="button" class="ll-x ll-back" onclick="LL.lobby()">⬅ Players</button><button type="button" class="ll-go" id="ll-skip" onclick="LL.skip()">⏩ Skip to the end</button></div></div>';
        h += '<div class="ll-lab ll-mine">Your cards</div>' + cards(me.hand, '') ;
        if (!mine) return h + '<div class="ll-row"><span id="ll-who">' + nm(g.turn) + ' is thinking…</span><span>' + k + ' cards on the table</span></div>'
            + '<div class="ll-acts"><button type="button" class="ll-go" disabled>⬆ Raise</button><button type="button" class="ll-go ll-liar" disabled>🤥 Liar!</button></div></div>';
        var v = ui.n, can = min <= mx;
        return h + '<div class="ll-row"><span>your turn · ' + k + ' cards on the table</span><span class="t' + (ui.left <= 5 ? ' low' : '') + '" id="ll-sec">⏱ 0:' + (ui.left < 10 ? '0' : '') + ui.left + '</span></div>'
            + (can ? '<div class="ll-step"><button type="button" id="ll-minus" onclick="LL.add(-1)" aria-label="One less"' + (v <= min ? ' disabled' : '') + '>−</button><div id="ll-val" aria-live="polite">' + v + '<small>raise to · at least ' + min + '</small></div><button type="button" id="ll-plus" onclick="LL.add(1)" aria-label="One more"' + (v >= mx ? ' disabled' : '') + '>＋</button></div>'
                : '<div class="ll-note">nothing higher to say · call 🤥 Liar</div>')
            + '<div class="ll-acts"><button type="button" class="ll-go" id="ll-raise" onclick="LL.raise()"' + (can ? '' : ' disabled') + '>⬆ Raise to ' + (can ? v : '—') + '</button>'
            + '<button type="button" class="ll-go ll-liar" id="ll-call" onclick="LL.liar()"' + (g.claim ? '' : ' disabled title="Nobody has said a number yet · ยังไม่มีใครพูด · 아직 아무도 말하지 않음"') + '>🤥 Liar!</button></div></div>';
    }
    function showHtml() {
        var r = g.res, rows = r.hands.map(function (hd, s) { return hd.length ? s : -1; }).filter(function (s) { return s >= 0; });
        var who = r.caller === 0 ? 'YOU CALLED 🤥' : nm(r.caller).toUpperCase() + ' CALLED 🤥';
        var why = r.truth ? (r.loser === 0 ? 'you called Liar on a true claim' : nm(r.loser) + ' called Liar on a true claim') : (r.loser === 0 ? 'you were caught bluffing' : nm(r.loser) + ' was caught bluffing');
        var left = g.players[r.loser].lives, last = R().alive(g).length <= 1;
        return '<div class="ll ll-show">' + top('🃏 ' + NAME)
            + '<div class="ll-claim sm" id="ll-called"><small>' + who + ' · ' + (r.claimer === 0 ? 'you' : nm(r.claimer)) + ' said</small><b>≥ ' + r.claim + '</b></div>'
            + '<div class="ll-rev" id="ll-rev">' + rows.map(function (s) { var sum = r.hands[s].reduce(function (x, y) { return x + y; }, 0); return '<div class="' + (s === 0 ? 'me' : '') + (s === r.loser ? ' lost' : '') + '"><span class="nm">' + nm(s) + '</span>' + cards(r.hands[s], 'sm') + '<b>' + sum + '</b></div>'; }).join('') + '</div>'
            // V101.436 (owner: "2 ส่วนนี้ inline กันได้"): the total and who loses a ❤ in one box, side by side; the why lives in the total's line
            + '<div class="ll-res ll-verd ' + (r.loser === 0 ? 'lose' : 'win') + '" id="ll-out" title="' + why + '">'
            + '<div class="ll-total" id="ll-total"><b>Table total ' + r.total + '</b><small>' + r.total + (r.truth ? ' ≥ ' : ' < ') + r.claim + ' · ' + (r.claimer === 0 ? 'you' : nm(r.claimer)) + (r.truth ? ' told the truth' : ' bluffed') + '</small></div>'
            + '<div class="ll-lost">💔 ' + (r.loser === 0 ? 'You lose a ❤' : nm(r.loser) + ' loses a ❤') + '<small>' + (r.out ? (r.loser === 0 ? 'you are out' : 'out of the game') : left + ' ❤ left') + '</small></div></div>'
            + (net() && !ui.host ? '<button type="button" class="ll-go" id="ll-next" disabled>⏳ Host · <span id="llo-hostsec">' + ui.left + '</span></button></div>'
                : '<button type="button" class="ll-go" id="ll-next"' + (ui.busy ? ' disabled' : '') + ' onclick="LL.next()">' + (last ? '▸ Result' : 'Next round ▸') + '</button></div>');
    }
    function endHtml() {
        var rk = R().ranking(g), medal = ['🥇', '🥈', '🥉'], me = g.winner === 0, place = rk.indexOf(0) + 1, mineOut = g.players[0].outAt;
        return '<div class="ll ll-end">' + top('🃏 Result')
            + '<div class="ll-rev" id="ll-rank">' + rk.map(function (s, i) {
                var p = g.players[s];
                return '<div class="' + (s === g.winner ? 'win' : '') + (s === 0 ? ' me' : '') + '"><span class="rk">' + (medal[i] || i + 1) + '</span>' + av(s, 22) + '<span class="nm">' + nm(s) + '</span>' + (p.lives > 0 ? hearts(p) : '<small>out · round ' + g.hist[p.outAt - 1].round + '</small><span class="hp">💀</span>') + '</div>';
            }).join('') + '</div>'
            + '<div class="ll-res' + (me ? ' win' : '') + '" id="ll-final">' + (me ? '🏆 You win' : '🏆 ' + nm(g.winner) + ' wins') + '<small>' + (me ? 'last one with a ❤ · ' + g.round + ' rounds' : 'last one with a ❤ · you were #' + place + ' of ' + g.n + (mineOut ? ', out in round ' + g.hist[mineOut - 1].round : '')) + '</small></div>'
            + (window.GameTop ? GameTop.endBoard('liar', true) : '')   // V101.427 🏆 All time Top 5
            + (net() ? '<button type="button" class="ll-go" id="ll-rooms" onclick="LLOnline.leave()">⬅ Rooms</button></div>'
                : '<div class="ll-endrow"><button type="button" class="ll-x ll-back" onclick="LL.lobby()" title="Players and bots · ผู้เล่นและบอท · 플레이어">⬅ Players</button><button type="button" class="ll-go" id="ll-again" onclick="LL.start()">↻ Play again</button></div></div>');
    }

    var CSS = '#llModal{z-index:10000}#llModal .modal-content{max-width:440px;width:calc(100% - 20px);box-sizing:border-box;padding:14px 14px calc(16px + env(safe-area-inset-bottom));border-radius:20px;background:#13122a;color:#e2e8f0;box-shadow:inset 0 0 0 1px #2e2a5a;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow:auto;text-align:left}'
        + '#llModal .ll{display:flex;flex-direction:column;gap:10px;font-variant-numeric:tabular-nums}#llModal button{font-family:inherit;width:auto;min-height:0;margin:0;box-shadow:none;cursor:pointer}#llModal button:focus-visible{outline:3px solid #38bdf8;outline-offset:2px}'
        + '#llModal .ll-top{display:flex;align-items:center;gap:4px}#llModal .ll-top h3{margin:0;flex:1;font-size:1.05em;color:#e9d5ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#llModal .ll-x{background:none;border:0;color:#8b87c9;font-size:1.1em;padding:2px 4px;min-width:32px;min-height:32px}#llModal .ll-ear{font-size:.78em;font-weight:800;padding:5px 10px;border:1px solid currentColor;border-radius:999px;white-space:nowrap;color:#7dd3fc;min-width:0}'
        + '#llModal .ll-rule1{font-size:.82em;color:#7dd3fc;text-align:center;line-height:1.5}#llModal .ll-note{font-size:.78em;color:#a5b4fc;text-align:center;font-weight:700}#llModal .ll-won{font-size:.8em;color:#a5b4fc;text-align:center;margin-top:-4px;font-weight:700}'
        + '#llModal .ll-lab{font-size:.72em;font-weight:900;color:#8b87c9;letter-spacing:.08em;text-transform:uppercase;margin-bottom:-6px;text-align:center}'
        + '#llModal .ll-pick{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}#llModal .ll-pick button{border:1px solid #2e2a5a;background:#1d1a3d;color:#e9d5ff;border-radius:12px;padding:7px 2px 6px;font-weight:900;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:48px}'
        + '#llModal .ll-mode button{min-height:40px;font-size:.92em}#llModal .ll-go.alt{background:#25224a;color:#e9d5ff}'
        + '#llModal .ll-pick button small{font-size:.66em;font-weight:700;color:#a5b4fc;white-space:nowrap}#llModal .ll-pick button.on{background:#0369a1;border-color:#0369a1;color:#fff}#llModal .ll-pick button.on small{color:#bae6fd}'
        + '#llModal .ll-go{border:0;border-radius:14px;background:#0369a1;color:#fff;font-weight:900;font-size:1.05em;padding:12px;min-height:48px}#llModal .ll-go:disabled{opacity:.45;cursor:default}#llModal .ll-go .ll-sub{display:block;font-size:.72em;font-weight:700;opacity:.8;margin-top:2px}#llModal .ll-go.ll-liar{background:#be123c}'
        + '#llModal .ll-endrow,#llModal .ll-acts{display:flex;gap:8px;align-items:stretch}#llModal .ll-endrow .ll-go,#llModal .ll-acts .ll-go{flex:1}#llModal .ll-back{flex:none;border:1px solid #2e2a5a;border-radius:14px;padding:0 14px;min-height:48px;white-space:nowrap;font-size:.9em;font-weight:800}'
        + '#llModal .ll-av{border-radius:50%;background:#25224a;display:inline-flex;align-items:center;justify-content:center;flex:none;overflow:hidden;font-weight:900;font-size:.8em;color:#e9d5ff}'
        + '#llModal .ll-seats{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}'
        + '#llModal .ll-seat{min-width:0;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:12px;padding:5px 2px;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:.72em;color:#c4b5fd;font-weight:700;line-height:1.2}'
        + '#llModal .ll-seat .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e9d5ff}#llModal .ll-seat.me{border-color:#38bdf8;box-shadow:inset 0 0 0 1px #38bdf8}#llModal .ll-seat.now{background:#0c4a6e}#llModal .ll-seat.out{opacity:.45}'
        + '#llModal .hp{color:#fb7185;letter-spacing:-1px;white-space:nowrap}#llModal .hp .off{color:#4c3a5a}'
        + '#llModal .ll-claim{align-self:stretch;border-radius:18px;padding:10px 12px;text-align:center;background:linear-gradient(160deg,#0c4a6e,#2b1f63);box-shadow:0 0 0 1px #38bdf8,0 0 24px rgba(56,189,248,.3);color:#fff}'
        + '#llModal .ll-claim small{display:block;font-weight:800;color:#bae6fd;font-size:.74em;letter-spacing:.04em}#llModal .ll-claim b{display:block;font-size:2.1em;line-height:1.15}#llModal .ll-claim span{display:block;font-size:.8em;color:#e0f2fe}#llModal .ll-claim.sm{align-self:center;min-width:200px}'
        + '#llModal .ll-talk{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;font-size:.74em;font-weight:800;color:#a5b4fc}#llModal .ll-talk span{background:#1d1a3d;border:1px solid #2e2a5a;border-radius:999px;padding:1px 8px}#llModal .ll-talk span.me{border-color:#38bdf8;color:#bae6fd}'
        + '#llModal .ll-cards{display:flex;justify-content:center;gap:10px}#llModal .ll-card{width:62px;height:84px;border-radius:12px;background:#f8fafc;color:#0f172a;font-weight:900;font-size:2em;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 0 #94a3b8}'
        + '#llModal .ll-cards.sm{gap:4px}#llModal .ll-cards.sm .ll-card{width:30px;height:36px;font-size:1em;border-radius:8px;box-shadow:0 3px 0 #94a3b8}'
        + '#llModal .ll-row{display:flex;justify-content:space-between;gap:8px;font-size:.82em;font-weight:800;color:#8b87c9}#llModal .ll-row .t{color:#fca5a5;white-space:nowrap}#llModal .ll-row .t.low{color:#f87171}'
        + '#llModal .ll-step{display:flex;align-items:center;gap:8px}#llModal .ll-step button{width:56px;height:56px;border-radius:14px;border:1px solid #4c3fa3;background:#1d1a3d;color:#e9d5ff;font-weight:900;font-size:1.4em}#llModal .ll-step button:disabled{opacity:.35;cursor:default}'
        + '#llModal .ll-step div{flex:1;text-align:center;font-weight:900;font-size:2.3em;color:#fff;line-height:1}#llModal .ll-step div small{display:block;font-size:.33em;color:#a5b4fc;font-weight:700;margin-top:4px}'
        + '#llModal .ll-rev{display:flex;flex-direction:column;gap:5px}#llModal .ll-rev>div{display:flex;align-items:center;gap:8px;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:12px;padding:6px 10px;font-weight:800;color:#e9d5ff}'
        + '#llModal .ll-rev .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#llModal .ll-rev small{color:#a5b4fc;font-weight:700;font-size:.8em;white-space:nowrap}#llModal .ll-rev b{font-size:1.1em;color:#7dd3fc;min-width:24px;text-align:right}#llModal .ll-rev .rk{min-width:20px;text-align:center}'
        + '#llModal .ll-rev>div.me{box-shadow:inset 4px 0 0 #38bdf8}#llModal .ll-rev>div.win{background:#1c3a2a;border-color:#22c55e}#llModal .ll-rev>div.lost{background:#3a1c1c;border-color:#ef4444}'
        + '#llModal .ll-verd{display:flex;align-items:center;gap:10px;text-align:left}#llModal .ll-verd .ll-total{flex:none;text-align:center;padding-right:10px;border-right:1px solid rgba(255,255,255,.18)}#llModal .ll-verd .ll-total small{max-width:9.5em}#llModal .ll-verd .ll-lost{flex:1;min-width:0}'
        + '#llModal .ll-total{text-align:center}#llModal .ll-total b{display:block;font-size:1.15em;color:#fff}#llModal .ll-total small{display:block;font-size:.8em;color:#a5b4fc;font-weight:700}'
        + '#llModal .ll-res{border-radius:14px;padding:10px;text-align:center;font-weight:900;background:#25224a;color:#e9d5ff}#llModal .ll-res.win{background:#1c3a2a;color:#86efac}#llModal .ll-res.lose{background:#3a1c1c;color:#fca5a5}#llModal .ll-res small{display:block;font-weight:700;font-size:.8em;color:#e2e8f0;margin-top:2px}'
        + '#llModal .ll-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}#llModal .ll-rule{display:flex;gap:10px;align-items:center;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:12px;padding:6px 10px}'
        + '#llModal .ll-rule>i{flex:none;width:24px;height:24px;border-radius:50%;background:#0369a1;color:#fff;font-style:normal;font-weight:900;font-size:.8em;line-height:24px;text-align:center}#llModal .ll-rule.now{border-color:#38bdf8;box-shadow:0 0 0 2px rgba(56,189,248,.45)}'
        + '#llModal .ll-rule>div{min-width:0;flex:1}#llModal .ll-rule b{display:block;font-weight:700;font-size:.86em;line-height:1.3;color:#fff}#llModal .ll-rule small{display:block;font-size:.72em;font-weight:600;line-height:1.35;color:#a5b4fc}'
        + '#llModal .pxa-row{background:#1d1a3d;border-color:#2e2a5a}#llModal .pxa-row b{color:#fff}#llModal .pxa-row small{color:#a5b4fc}'
        + '@media (max-width:359px){#llModal .ll-seat{font-size:.62em}#llModal .ll-step button{width:48px;height:48px}#llModal .ll-pick button small{font-size:.56em}#llModal .ll-card{width:54px;height:72px}}'
        + '@media (prefers-reduced-motion:reduce){#llModal *{transition:none!important;animation:none!important}}';
    function root() {
        var m = document.getElementById('llModal');
        if (!m) {
            if (!document.getElementById('ll-css')) { var st = document.createElement('style'); st.id = 'll-css'; st.textContent = CSS; document.head.appendChild(st); }
            m = document.createElement('div'); m.id = 'llModal'; m.className = 'modal lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', NAME);
            m.innerHTML = '<div class="modal-content"><div id="ll-body"></div></div>';
            m.addEventListener('click', function (e) { if (e.target === m) LL.close(); });
            document.body.appendChild(m);
        }
        return m;
    }
    function render() {
        var m = root(), N = tour < 0 ? net() : null, v = N ? N.view() : null;
        if (v && !v.html) { g = v.g; ui = v.ui; }
        document.getElementById('ll-body').innerHTML = tour >= 0 ? tourHtml() : demo ? demo.html() : v && v.html ? v.html : !g ? lobbyHtml() : g.phase === 'end' ? endHtml() : g.phase === 'show' ? showHtml() : turnHtml();
        if (demo && demo.after) demo.after();
        m.style.display = 'flex';
        if (g && tour < 0 && !demo && !N && window.GameLog) {
            var end = g.phase === 'end';
            GameLog.see('liar', { id: ui.id, n: ui.hist.length, done: end, mode: g.n + 'p-l' + cfg.lv, win: end ? (g.winner === 0 ? 'w' : 'l') : null, score: end ? (R().ranking(g).indexOf(0) + 1) + '/' + g.n : '', res: ui.hist });
        }
    }

    // ---- a turn: a bot answers after a short think; my clock runs on my turn only ------------------------------------------------
    function stop() { timer.forEach(clearTimeout); timer = []; clearInterval(clock); clock = null; }
    function step() {   // whoever's turn it is now
        stop();
        if (!g || tour >= 0 || demo) return;
        if (net()) return render();   // a room: the referee moves the bots and keeps the clock
        if (g.phase === 'show') return reveal();
        if (g.phase !== 'talk') return render();
        if (g.turn === 0) { ui.n = R().minSay(g); ui.left = TURN; clock = setInterval(second, TICK); return render(); }
        var out = g.players[0].lives <= 0, d = out ? BOTMS[0] / 2 : BOTMS[0] + Math.random() * (BOTMS[1] - BOTMS[0]);
        if (out && document.getElementById('ll-skip')) paintOut(); else render();   // out: the bots play on under a steady ⏩ (no full redraw under the finger)
        timer.push(setTimeout(botAct, d));
    }
    function paintOut() {   // I am out and watching: swap only the seats, the claim, the talk and who is thinking
        var set = function (id, h) { var e = document.getElementById(id); if (e) e.outerHTML = h; };
        set('ll-seats', seats()); set('ll-claim', claimCard());
        var t = document.getElementById('ll-talk'), th = talkLine(); if (t) t.outerHTML = th || '<div id="ll-talk"></div>'; else if (th) { var c = document.getElementById('ll-claim'); if (c) c.insertAdjacentHTML('afterend', th); }
        var w = document.querySelector('#ll-outnote small'); if (w) w.textContent = 'the bots play on · ' + nm(g.turn) + ' is thinking…';
    }
    function botAct() {
        if (!g || g.phase !== 'talk' || g.turn === 0) return;
        var s = g.turn, m = R().botMove(g, s);
        if (m.call) { R().call(g, s); cue('call'); } else { if (!R().say(g, s, m.say)) R().timeout(g); cue('say'); }
        step();
    }
    function second() {
        if (!g || tour >= 0 || demo || g.phase !== 'talk' || g.turn !== 0) return;
        ui.left--;
        var e = document.getElementById('ll-sec'); if (e) { e.textContent = '⏱ 0:' + (ui.left < 10 ? '0' : '') + Math.max(0, ui.left); e.classList.toggle('low', ui.left <= 5); }
        if (ui.left > 0) { if (ui.left <= 5) cue('tick'); return; }
        cue('no'); R().timeout(g); step();   // out of time = one more than the last claim
    }
    function reveal() {
        stop(); var r = g.res;
        if (g.phase !== 'show' || ui.seen === g.round) return render(); ui.seen = g.round;
        ui.hist.push(r.loser === 0 ? 'L' : r.caller === 0 || r.claimer === 0 ? 'W' : '.');
        cue(r.loser === 0 ? 'lose' : r.caller === 0 || r.claimer === 0 ? 'win' : 'say');
        ui.busy = true; render(); timer.push(setTimeout(function () { ui.busy = false; var x = document.getElementById('ll-next'); if (x) x.disabled = false; }, 600));
    }
    function record() {   // 🏆 won X of Y at this table, on this phone
        var all = stats(), k = g.n + 'p-l' + cfg.lv, s = all[k] || { w: 0, n: 0 };
        s.n++; if (g.winner === 0) s.w++; all[k] = s; put('llStats', JSON.stringify(all));
    }
    function finish() { stop(); record(); cue(g.winner === 0 ? 'win' : 'lose'); render(); }

    window.LL = {
        open: function () {
            stop(); g = null; root().style.display = 'flex'; music(true);   // the tap that opened the game starts the music
            if (!get('llAnimSeen') && window.LLAnim) return LLAnim.start();   // V101.433 the first open: the animated tutorial
            if (!get('llTourSeen')) return LL.tour(); render();
        },
        help: function () { stop(); hush(); if (window.LLAnim) return LLAnim.start(); LL.tour(); },   // ❓ replays the animated tutorial
        tour: function () { stop(); tour = 0; render(); },
        tourEnd: function () { hush(); tour = -1; put('llTourSeen', '1'); if (demo) return render(); if (g && g.phase !== 'end' && !net()) return step(); render(); },   // back to a game in progress (or the tutorial)
        voice: function () { if (tour < 0) return; if (tread >= 0) { hush(); render(); } else speak(0); },   // 🔈 Listen / ⏹ Stop
        sound: function () { put('llSound', sndOn() ? 'off' : 'on'); music(sndOn()); var x = document.getElementById('ll-snd'); if (x) { x.textContent = sndOn() ? '🔊' : '🔇'; x.setAttribute('aria-pressed', sndOn()); } },
        set: function (k, v) { if (k === 'n' && v >= 2 && v <= 6) { cfg.n = v; put('llSeats', String(v)); } if (k === 'lv' && v >= 1 && v <= 3) { cfg.lv = v; put('llLevel', String(v)); } render(); },
        lobby: function () { stop(); g = null; render(); },
        online: function (v) { stop(); multi = !!v; g = null; if (!multi && window.LLOnline) LLOnline.close(); render(); },   // V101.428 🤖 │ 🌐
        start: function (seed) {
            stop();
            var PA = window.PixelAvatar, ps = [{ id: 'me', name: (PA && PA.name && PA.name()) || 'You' }];
            for (var i = 1; i < cfg.n; i++) ps.push({ id: 'bot' + i, name: BOTS[i - 1][0], bot: true, level: cfg.lv });
            g = R().create(ps, seed || Math.floor(Math.random() * 2147483647) + 1);
            ui = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), n: 1, left: TURN, hist: [], busy: false, seen: 0 };
            step();
        },
        add: function (d) { if (demo && demo.tap) return demo.tap('add', d); if (!g || g.phase !== 'talk' || g.turn !== 0) return; var v = Math.max(R().minSay(g), Math.min(R().top(g), ui.n + d)); if (v === ui.n) return; ui.n = v; cue('tap'); render(); },
        raise: function () { if (demo && demo.tap) return demo.tap('raise'); if (!g || g.phase !== 'talk' || g.turn !== 0) return; var N = net(); if (N) return N.say(ui.n); if (R().say(g, 0, ui.n)) { cue('say'); step(); } },
        liar: function () { if (demo && demo.tap) return demo.tap('liar'); if (!g || g.phase !== 'talk' || g.turn !== 0 || !g.claim) return; var N = net(); if (N) return N.liar(); if (R().call(g, 0)) { cue('call'); step(); } },
        next: function () {
            if (demo && demo.tap) return demo.tap('next');
            var N = net(); if (N) return N.next();
            if (!g || g.phase !== 'show' || ui.busy) return;
            R().next(g);
            if (g.phase === 'end') return finish();
            step();
        },
        skip: function () {   // I am out: play the bots to the end at once
            if (!g || g.players[0].lives > 0) return;
            stop(); var guard = 0;
            while (g.phase !== 'end' && guard++ < 5000) {
                if (g.phase === 'talk') { var s = g.turn, m = R().botMove(g, s); if (m.call) R().call(g, s); else if (!R().say(g, s, m.say)) R().timeout(g); }
                else if (g.phase === 'show') { if (ui.seen !== g.round) { ui.seen = g.round; ui.hist.push('.'); } R().next(g); }
            }
            finish();
        },
        close: function () { stop(); hush(); tour = -1; if (window.LLAnim) LLAnim.stop(true); demo = null; music(false); if (window.LLOnline) LLOnline.close(); var m = document.getElementById('llModal'); if (m) m.style.display = 'none'; },
        _net: { cue: function (k) { cue(k); }, render: function () { render(); }, reset: function () { stop(); g = null; } },   // for liar-online.js
        // V101.433 for liar-anim.js: paint the real turn / reveal screen from a scripted state, without touching the real game
        _demo: {
            set: function (d) { demo = d; if (d) stop(); render(); }, render: function () { render(); }, cue: function (k) { cue(k); }, duck: duck, get: get, put: put,
            view: function (gs, us, kind) { var og = g, ou = ui; g = gs; ui = us; try { return kind === 'show' ? showHtml() : turnHtml(); } finally { g = og; ui = ou; } },
            resume: function () { demo = null; if (g && g.phase !== 'end' && !net()) return step(); render(); }
        },
        _music: function () { return { on: !!(bgm && !bgm.paused), vol: bgm ? bgm.volume : 0, loop: !!(bgm && bgm.loop), src: bgm ? bgm.src : '' }; },
        // for scripts/liar-qa.cjs
        _g: function () { return g; }, _ui: function () { return ui; }, _bots: function (lo, hi) { BOTMS = [lo, hi]; }, _clock: function (sec, ms) { TURN = sec; if (ms != null) TICK = ms; if (ui) ui.left = sec; }, _render: function () { render(); }
    };
    window.liarOpen = function () { LL.open(); };
})();
