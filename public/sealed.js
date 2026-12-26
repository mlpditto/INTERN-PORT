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
   V101.562 👀 Watch bots (docs/features/sealed-watch.md W1–W9): every seat a bot (Baron · Duchess · Broker · Collector · Heiress ·
   Magnate), 3–6 seats at the picked 🥄 level or 🎲 Mixed (sbWatchMix), beat by beat — prize → one seal per bot → one open per
   envelope (lowest bid first) → result — with a text narrator box above the board (EN lead + TH under + KO hover, no audio at all),
   ⏸/▶ · 1x 2x 4x (sbWatchSpeed) · ⏭ · ⏩. log()/GameLog.see is skipped and record() is never called — nothing is saved.
   V101.618 K68 (owner "เสียงผู้ชาย ms เสียงผู้หญิง vox"; preview passed 2026-12-23 "ผ่าน"): 4 short voice reactions in watch mode, sealed-voice/w1…w4.mp3 —
   odd = Max (Microsoft th-TH-NiwatNeural), even = Mai (VoxCPM2); 🔊/🔇 #sb-wsnd uses sbSound (sealed-watch.md V1–V6).
   window.SB, window.sealedOpen, window.sealedWatch. */
(function () {
    'use strict';
    var NAME = 'Sealed Bid', R = function () { return window.SealedRules; };
    var g = null, ui = null, tour = -1, aud = null, tread = -1, timer = [], clock = null, TICK = 1000, TURN = 20, BOTMS = [600, 2600], cfg = { n: 4, lv: 2 }, multi = false;
    var demo = null;   // V101.439 the tutorial (sealed-anim.js) paints the screens from its own state
    var WATCH_BOTS = [], WSPEED_KEY = 'sbWatchSpeed', WMIX_KEY = 'sbWatchMix', BEAT = 2200, wTimer = null;
    function net() { return !demo && !watchOn() && window.SBOnline && SBOnline.active() ? SBOnline : null; }   // V101.413 a 🌐 room is open
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
    function isTh() { var b = document.body; return !!(b && b.classList.contains('lang-th-on')); }   // V101.562 the site switch: body.lang-th-on (lang-toggle.js)
    function L(en, th) { return isTh() ? th : en; }
    function tt(en, th, ko) { return esc(en) + ' · ' + esc(th) + ' · ' + esc(ko); }   // hover: English · Thai · Korean
    var a = +get('sbSeats'), b = +get('sbLevel'); if (a >= 3 && a <= 6) cfg.n = a; if (b >= 1 && b <= 3) cfg.lv = b;
    var BOTS = [['Baron', '1320211'], ['Duchess', '0102031'], ['Broker', '3211102'], ['Collector', '1111111'], ['Heiress', '0000000']];   // 🤖 V101.443 character names (owner) + pixel faces
    WATCH_BOTS = BOTS.concat([['Magnate', '2431205']]);
    var LV = [['🥄', 'Easy'], ['🥄🥄', 'Medium'], ['🥄🥄🥄', 'Hard 🧠']];
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function stats() { try { return JSON.parse(get('sbStats') || '{}') || {}; } catch (e) { return {}; } }   // { '4p-l2': { w, n } } on this phone

    // ---- sound: short cues made in the phone (no files) ----------------------------------------------------------------------
    var ac = null;
    function sndOn() { return get('sbSound') !== 'off'; }
    function cue(k) {
        if (watchOn() || !sndOn()) return;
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
        if (watchOn()) on = false;   // V101.562 W7: watch mode is silent — no bgm, no cues
        if (!on || !sndOn() || !shown() || document.hidden) { if (bgm) { try { bgm.pause(); } catch (e) { } } return; }
        try {
            if (!bgm) { bgm = new Audio('assets/sounds/sealed-bgm.mp3'); bgm.loop = true; bgm.preload = 'auto'; }
            bgm.volume = ducks > 0 ? DUCK : VOL;
            var p = bgm.play(); if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }
    function duck(on) { ducks = Math.max(0, ducks + (on ? 1 : -1)); if (bgm) bgm.volume = ducks > 0 ? DUCK : VOL; }
    // V101.568 🎧 the game's podcast in the lobby (owner 2026-12-20, as 🎲 House Rule V101.567; a NotebookLM Audio Overview, Thai, 5:56):
    // one tap plays, the next pauses; the music ducks under it; stop() (▸ Start, ❓, 👀, ✕) ends it. shortcut: no seek bar, add one if a longer episode ships.
    var pod = null;
    function podOn() { return !!(pod && !pod.paused && !pod.ended); }
    function podLabel() { return podOn() ? '⏸' : '🎧'; }
    function podPaint() { var b = document.getElementById('sb-pod'); if (b) b.textContent = podLabel(); }
    function podStop() { if (podOn()) { pod.pause(); duck(false); } podPaint(); }
    function podTap() {
        if (podOn()) return podStop();
        if (!pod) { pod = new Audio('sealed-voice/podcast.mp3'); pod.onended = function () { duck(false); podPaint(); }; }
        duck(true); var p = pod.play(); if (p && p.catch) p.catch(function () { duck(false); podPaint(); }); podPaint();
    }
    document.addEventListener('visibilitychange', function () { music(!document.hidden); if (document.hidden) wHush(); });   // V101.618 V3: no voice in the background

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
    function nm(s) { if (ui && ui.watch) return esc(g.players[s].name); return s === 0 ? 'You' : esc(g.players[s].name); }
    function av(s, sz) {
        var PA = window.PixelAvatar, f = '', N = net();
        if (watchOn()) {
            if (PA) { try { f = PA.face(WATCH_BOTS[s % WATCH_BOTS.length][1], sz, 'sb-av'); } catch (e) { f = ''; } }
            return f || '<span class="sb-av" style="width:' + sz + 'px;height:' + sz + 'px">' + nm(s).charAt(0) + '</span>';
        }
        if (N) f = N.face(s, sz);
        else if (PA) { try { f = s === 0 ? (PA.myFace ? PA.myFace(sz, 'sb-av') : PA.face(PA.mine(), sz, 'sb-av')) : PA.face(BOTS[s - 1][1], sz, 'sb-av'); } catch (e) { f = ''; } }
        return f || '<span class="sb-av" style="width:' + sz + 'px;height:' + sz + 'px">' + nm(s).charAt(0) + '</span>';
    }
    function seats() {
        if (ui && ui.watch) return wSeats();
        return '<div class="sb-seats" id="sb-seats"' + (g.players.length > 6 ? ' style="grid-auto-flow:row;grid-template-columns:repeat(' + Math.ceil(g.players.length / 2) + ',minmax(0,1fr))"' : '') + '>' + g.players.map(function (p, s) {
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

    // ---- V101.562 👀 Watch bots (docs/features/sealed-watch.md W1–W9, C1–C4, E1): every seat a bot, one watch beat at a time ----------
    function watchOn() { return !!(g && ui && ui.watch); }
    function wSpeed() { var x = +get(WSPEED_KEY); return [1, 2, 4].indexOf(x) >= 0 ? x : 1; }
    function wMixed() { return get(WMIX_KEY) === '1'; }
    function wSay(en, th, ko) { var w = ui.watch; w.lines.push({ en: en, th: th, ko: ko }); if (w.lines.length > 80) w.lines.shift(); }
    // V101.618 V1–V6: wBeat only marks the reaction (w.vo = 1…4); the caller speaks it, so ⏩ Result can skip without a word.
    // 1 Max·MS "มาดูซิจะเปิดเจออะไรครับ" (odd round, first open) · 2 Mai·Vox "ลุ้นมากตอนเปิดซองค่ะ" (even round, last open)
    // 3 Max·MS "ยินดีด้วยที่ประมูลได้ครับ" (a winner) · 4 Mai·Vox "เสียใจด้วยที่ประมูลแพ้ค่ะ" (a tie at the top)
    var wvo = null;
    function wHush() { if (wvo) { try { wvo.pause(); } catch (e) { } wvo = null; } }
    function wSpeak(next) {   // next: ⏭ speaks its beat even while paused
        var w = ui && ui.watch, k = w && w.vo; if (w) w.vo = 0;
        if (!k || !watchOn() || (w.paused && !next) || !sndOn() || !shown() || document.hidden) return;
        wHush();
        try { var a = wvo = new Audio('sealed-voice/w' + k + '.mp3'); a.onended = function () { if (wvo === a) wvo = null; }; var p = a.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { }
    }
    function wStartScore() { var w = ui.watch, r = R(); w.pre = g.players.map(function (p) { return { chips: p.chips, stars: p.stars }; }); w.stake = r.stake(g); w.nextPr = r.nextPrize(g); w.potIn = g.pot; w.sealed = 0; w.opened = 0; w.order = null; w.showRes = false; }
    /** W4 beat 1 (or the next round after a result): snapshot, then the prize line from the engine */
    function wStartRound() {
        var w = ui.watch, r = R(), S = r.rounds(g), pot = g.pot, np = r.nextPrize(g), base = r.prize(g);
        wStartScore(); w.stage = 'seal';
        wSay('Round ' + g.round + ' of ' + S + ' · prize ⭐ ' + (base + pot) + (pot ? ' (⭐ ' + base + ' + ⭐ ' + pot + ' rolled over)' : '') + ' · ' + (np ? 'next up ⭐ ' + np : 'the last prize'),
            'รอบ ' + g.round + ' จาก ' + S + ' · รางวัล ⭐ ' + (base + pot) + (pot ? ' (⭐ ' + base + ' + ⭐ ' + pot + ' ทบมา)' : '') + ' · ' + (np ? 'รอบถัดไป ⭐ ' + np : 'รางวัลสุดท้าย'),
            '라운드 ' + g.round + '/' + S + ' · 상품 ⭐ ' + (base + pot) + (pot ? ' (⭐ ' + base + ' + ⭐ ' + pot + ' 이월)' : '') + ' · ' + (np ? '다음 상품 ⭐ ' + np : '마지막 상품'));
    }
    function wEndVals() {
        var win = R().winners(g), wn = win.map(function (s) { return g.players[s].name; }).join(' & '), f = g.final[win[0]];
        var most = Math.max.apply(null, g.players.map(function (p) { return p.chips; }));
        var bp = g.players.map(function (p, s) { return s; }).filter(function (s) { return most > 0 && g.players[s].chips === most; });
        var bn = bp.map(function (s) { return g.players[s].name; }).join(' & ');
        return { win: win, wn: wn, f: f, most: most, bn: bn, multi: win.length > 1, many: bp.length > 1, bonus: g.bonusStars };
    }
    function wEndLine() {
        var e = wEndVals(), en, th, ko;
        en = '🏆 ' + e.wn + (e.multi ? ' share first place with ⭐ ' + e.f : ' wins with ⭐ ' + e.f) + ' · ' + (e.most > 0 ? (e.many ? e.bn + ' share the most 💰 left (' + e.most + ') and each earns ⭐ +' + e.bonus : e.bn + ' has the most 💰 left (' + e.most + ') and earns ⭐ +' + e.bonus) : 'nobody has chips left · no bonus');
        th = '🏆 ' + e.wn + (e.multi ? ' ได้ที่ 1 ร่วมกันด้วย ⭐ ' + e.f : ' ชนะด้วย ⭐ ' + e.f) + ' · ' + (e.most > 0 ? (e.many ? e.bn + ' เหลือ 💰 มากที่สุดเท่ากัน (' + e.most + ') ต่างได้ ⭐ +' + e.bonus : e.bn + ' เหลือ 💰 มากที่สุด (' + e.most + ') ได้ ⭐ +' + e.bonus) : 'ไม่มีใครเหลือชิป · ไม่มีโบนัส');
        ko = '🏆 ' + e.wn + (e.multi ? ' 공동 우승 · ⭐ ' + e.f : ' 우승 · ⭐ ' + e.f) + ' · ' + (e.most > 0 ? '💰가 가장 많은 ' + e.bn + '(' + e.most + ')이 ⭐ +' + e.bonus + ' 획득' : '남은 코인 없음 · 보너스 없음');
        return [en, th, ko];
    }
    /** W4: one beat of the watch run; pure state, the caller renders and re-arms */
    function wBeat() {
        if (!watchOn() || ui.phase === 'end') return;
        var w = ui.watch, n = g.n, s, v, r;
        if (w.stage === 'prize') { wStartRound(); return; }   // first round of the run
        if (w.stage === 'seal') {
            if (w.sealed >= n) { w.stage = 'open'; w.opened = 0; if (!w.order) w.order = g.players.map(function (p, k) { return k; }).sort(function (a, b) { return g.res.bids[a] - g.res.bids[b] || a - b; }); }
            else {
                s = w.sealed; v = R().botBid(g, s); if (!R().bid(g, s, v)) R().bid(g, s, 0); w.sealed++;
                if (w.sealed === n) w.order = g.players.map(function (p, k) { return k; }).sort(function (a, b) { return g.res.bids[a] - g.res.bids[b] || a - b; });
                wSay(g.players[s].name + ' seals an envelope', g.players[s].name + ' ปิดซองลับ', g.players[s].name + ' 봉투를 봉인합니다');
                return;
            }
        }
        if (w.stage === 'open') {
            s = w.order[w.opened]; v = g.res.bids[s]; w.opened++;
            if (g.round % 2 ? w.opened === 1 : w.opened === n) w.vo = g.round % 2 ? 1 : 2;   // V1
            if (w.opened >= n) w.stage = 'result';
            wSay(g.players[s].name + ' opens: 💰 ' + v, g.players[s].name + ' เปิดซอง: 💰 ' + v, g.players[s].name + ' 봉투 공개: 💰 ' + v);
            return;
        }
        if (w.stage === 'result') {
            r = g.res; w.showRes = true; w.stage = 'next';
            w.vo = r.win >= 0 ? 3 : r.tie.length ? 4 : 0;   // V1: nobody bid = no voice
            if (r.win >= 0) wSay('🏆 ' + g.players[r.win].name + ' takes ⭐ ' + r.stake + ' and pays 💰 ' + r.top, '🏆 ' + g.players[r.win].name + ' รับ ⭐ ' + r.stake + ' และจ่าย 💰 ' + r.top, '🏆 ' + g.players[r.win].name + ' ⭐ ' + r.stake + ' 획득, 💰 ' + r.top + ' 지불');
            else if (r.tie.length) {
                var tn = r.tie.map(function (k) { return g.players[k].name; }).join(' & ');
                wSay('💥 Tie at the top — ' + tn + ' pay 💰 ' + r.top + ' each · ' + (r.lost ? '⭐ ' + r.lost + ' is lost (last prize)' : '⭐ ' + r.stake + ' rolls over'),
                    '💥 เสมอกันที่ราคาสูงสุด — ' + tn + ' จ่ายคนละ 💰 ' + r.top + ' · ' + (r.lost ? '⭐ ' + r.lost + ' หายไป (รางวัลสุดท้าย)' : '⭐ ' + r.stake + ' ทบไปรอบถัดไป'),
                    '💥 최고가 동점 — ' + tn + ' 각 💰 ' + r.top + ' 지불 · ' + (r.lost ? '⭐ ' + r.lost + ' 소멸' : '⭐ ' + r.stake + ' 이월'));
            } else wSay('Nobody bid · ' + (r.lost ? '⭐ ' + r.lost + ' is lost (last prize)' : '⭐ ' + r.stake + ' rolls over to the next prize'),
                'ไม่มีใครเสนอราคา · ' + (r.lost ? '⭐ ' + r.lost + ' หายไป (รางวัลสุดท้าย)' : '⭐ ' + r.stake + ' ทบไปรางวัลถัดไป'),
                '아무도 입찰하지 않음 · ⭐ ' + r.stake + (r.lost ? ' 소멸' : ' 이월'));
            return;
        }
        if (w.stage === 'next') {
            R().next(g);
            if (g.phase === 'end') { ui.phase = 'end'; w.showRes = true; var el = wEndLine(); wSay(el[0], el[1], el[2]); return; }
            wStartRound(); return;
        }
    }
    /** W5: one timer; w.t invalidates a stale callback; pause, speed and leave all reset it */
    function wArm() {
        var w = ui && ui.watch; if (!w || w.paused || ui.phase === 'end') return;
        var t = ++w.t;
        wTimer = setTimeout(function () {
            wTimer = null;
            if (!watchOn() || ui.watch !== w || w.t !== t || w.paused || ui.phase === 'end') return;
            wBeat(); render(); wSpeak(); wArm();
        }, Math.round(BEAT / w.speed));
    }
    function wKill() { if (wTimer) { clearTimeout(wTimer); wTimer = null; } if (ui && ui.watch) ui.watch.t++; }
    function wTop(round, end) {
        var title = round ? L('👀 Watch · Round ' + round + '/' + R().rounds(g), '👀 ดูบอทเล่น · รอบ ' + round + '/' + R().rounds(g)) : L('👀 Watch · 💰 Sealed Bid', '👀 ดูบอทเล่น · 💰 Sealed Bid');
        return '<div class="sb-top sb-wtop"><h3 title="' + tt('Watch mode · every seat a bot', 'โหมดดูบอทเล่น · ทุกที่นั่งเป็นบอท', '관전 모드 · 모든 자리가 봇') + '">' + title + '</h3>'
            + (round ? '<span class="sb-wrnd" id="sb-wrnd" title="' + tt('Round ' + g.round + ' of ' + R().rounds(g), 'รอบ ' + g.round + ' จาก ' + R().rounds(g), '라운드 ' + g.round + '/' + R().rounds(g)) + '">' + L('R ', 'รอบ ') + g.round + '/' + R().rounds(g) + '</span>' : '')
            + '<button type="button" class="sb-x" id="sb-wsnd" onclick="SB.wsound()" aria-pressed="' + sndOn() + '" aria-label="' + (sndOn() ? L('Voice on · tap to mute', 'เสียงพากย์เปิด · แตะเพื่อปิด') : L('Voice off · tap to turn on', 'เสียงพากย์ปิด · แตะเพื่อเปิด')) + '" title="' + tt('Voice on / off', 'เปิด / ปิดเสียงพากย์', '음성 켜기 / 끄기') + '">' + (sndOn() ? '🔊' : '🔇') + '</button>'   // V101.618 V3
            + (end ? '' : '<button type="button" class="sb-x" id="sb-wback" onclick="SB.lobby()" aria-label="' + L('Lobby', 'ล็อบบี้') + '" title="' + tt('Lobby', 'กลับล็อบบี้', '로비로') + '">⬅</button>') + '</div>';
    }
    /** W5: ⏸/▶ · 1x 2x 4x · ⏭ · ⏩, every button ≥ 44 px */
    function wCtl() {
        var w = ui.watch, pl = w.paused;
        var b = function (id, ic, cap, on, fn, aria) { return '<button type="button" id="sb-' + id + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '" aria-label="' + aria + '" title="' + aria + '" onclick="' + fn + '"><b aria-hidden="true">' + ic + '</b>' + (cap ? '<small>' + cap + '</small>' : '') + '</button>'; };
        return '<div class="sb-wctl" id="sb-wctl" role="group" aria-label="' + L('Watch controls', 'ปุ่มควบคุมการดู') + '">'
            + b('wpause', pl ? '▶' : '⏸', pl ? L('Resume', 'เล่นต่อ') : L('Pause', 'หยุด'), pl, 'SB.wpause()', pl ? L('Resume watching', 'เล่นต่อ') : L('Pause watching', 'หยุดชั่วคราว'))
            + [1, 2, 4].map(function (x) { return b('wsp' + x, x + 'x', '', w.speed === x, 'SB.wspeed(' + x + ')', tt(x + 'x speed', 'ความเร็ว ' + x + ' เท่า', x + '배속')); }).join('')
            + b('wnext', '⏭', L('Next', 'ถัดไป'), false, 'SB.wnext()', L('Next beat now', 'ไปขั้นถัดไปเลย'))
            + b('wskip', '⏩', L('Result', 'ดูผล'), false, 'SB.wskip()', L('Skip to the result', 'ข้ามไปดูผล')) + '</div>';
    }
    /** C1: the text narrator — English lead, Thai underneath, Korean on hover; no audio; the 2 lines before stay under it.
     *  .lang-no-toggle: lang-toggle.js must not wrap the Thai into hidden .lang-th spans (the app starts in EN mode), so the Thai
     *  line shows under the English in both modes, like the 📍 sheet (V101.561). */
    function wBox() {
        var ls = ui.watch.lines, n = ls.length; if (!n) return '';
        var cur = ls[n - 1];
        return '<div class="sb-wbox lang-no-toggle" id="sb-wbox" role="status" aria-live="polite"><span class="sb-wmic" aria-hidden="true">🎙️</span><div class="sb-wtxt">'
            + '<p class="en" lang="en" id="sb-wsay" title="' + esc(cur.ko) + '">' + esc(cur.en) + '</p>'
            + '<small class="tth" id="sb-wth" lang="th">' + esc(cur.th) + '</small>'
            + (n > 1 ? '<div class="sb-wlog" id="sb-wlog">' + ls.slice(Math.max(0, n - 3), n - 1).reverse().map(function (x) { return '<div class="sb-wold" title="' + esc(x.ko) + '"><span class="en" lang="en">' + esc(x.en) + '</span> <span class="tth" lang="th">' + esc(x.th) + '</span></div>'; }).join('') + '</div>' : '')
            + '</div></div>';
    }
    /** W1, W3, C3: the seats show the pre-round snapshot until the result beat; no "me" seat */
    function wSeats() {
        var w = ui.watch, st = w.stage;
        return '<div class="sb-seats sb-wseats" id="sb-seats">' + g.players.map(function (p, s) {
            var sn = w.pre ? w.pre[s] : p, real = w.showRes && g.res, chips = real ? p.chips : sn.chips, stars = real ? p.stars : sn.stars;
            var opened = w.order ? w.order.slice(0, w.opened).indexOf(s) >= 0 : false;
            var sym = (st === 'seal' || st === 'prize') ? (s < w.sealed ? '✅' : '⏳') : (opened ? '🔓' : '🔒');
            return '<div class="sb-seat" id="sb-seat-' + s + '">' + av(s, 22) + '<span class="nm">' + nm(s) + '</span><em>💰 ' + chips + '</em><i>⭐ ' + stars + '</i><span class="st" aria-hidden="true">' + sym + '</span></div>';
        }).join('') + '</div>';
    }
    function wPrize() {
        var w = ui.watch;
        return '<div class="sb-prize sb-wpz" id="sb-prize"><small>PRIZE</small><b>⭐ ' + w.stake + '</b>'
            + '<span class="sb-wpzsub" id="sb-wnextpr">' + (w.nextPr ? L('Next ⭐ ' + w.nextPr, 'ถัดไป ⭐ ' + w.nextPr) : L('Last prize', 'รางวัลสุดท้าย')) + '</span>'
            + (w.potIn ? '<span class="sb-wpzroll" id="sb-wroll" title="' + tt('Rolled over from the last round', 'ทบมาจากรอบก่อน', '지난 라운드에서 이월') + '">＋ ' + w.potIn + ' ' + L('rolled over', 'ทบมา') + '</span>' : '') + '</div>';
    }
    /** C3: envelopes in opening order (lowest bid first) once all are sealed; 🔒 until opened, then 💰 value */
    function wEnvelopes() {
        var w = ui.watch, st = w.stage; if (!w.order) return '';
        return '<div class="sb-wenvs" id="sb-envs" aria-label="' + L('Bot envelopes', 'ซองของบอท') + '">' + w.order.map(function (s) {
            var i = w.order.indexOf(s), open = (st === 'open' || st === 'result' || st === 'next') && i < w.opened && g.res;
            return '<div class="sb-wenv' + (open ? ' opened' : '') + '" data-seat="' + s + '">' + av(s, 20) + '<span class="nm">' + nm(s) + '</span>' + (open ? '<b class="sb-wenvb">💰 ' + g.res.bids[s] + '</b>' : '<span class="sb-wenvl" aria-label="' + L('sealed', 'ปิดซอง') + '">🔒</span>') + '</div>';
        }).join('') + '</div>';
    }
    function wResult() {
        var r = g.res; if (!r) return '';
        if (r.win >= 0) return '<div class="sb-res win" id="sb-wres">🏆 ' + nm(r.win) + ' ' + L('takes ⭐ ' + r.stake, 'รับ ⭐ ' + r.stake) + '<small>' + L('pays 💰 ' + r.top + ' · the others keep their chips', 'จ่าย 💰 ' + r.top + ' · คนอื่นไม่เสียชิป') + '</small></div>';
        if (r.tie.length) return '<div class="sb-res tie" id="sb-wres">💥 ' + L('Tie at the top — nobody wins', 'เสมอกันที่ราคาสูงสุด — ไม่มีใครได้รางวัล') + '<small>' + r.tie.map(nm).join(' · ') + L(' pay 💰 ' + r.top + ' each · ', ' จ่ายคนละ 💰 ' + r.top + ' · ') + (r.lost ? L('⭐ ' + r.lost + ' is lost (last prize)', '⭐ ' + r.lost + ' หายไป (รางวัลสุดท้าย)') : L('⭐ ' + r.stake + ' rolls over', '⭐ ' + r.stake + ' ทบไปรอบถัดไป')) + '</small></div>';
        return '<div class="sb-res tie" id="sb-wres">' + L('Nobody bid', 'ไม่มีใครเสนอราคา') + '<small>' + (r.lost ? L('⭐ ' + r.lost + ' is lost (last prize)', '⭐ ' + r.lost + ' หายไป (รางวัลสุดท้าย)') : L('⭐ ' + r.stake + ' rolls over to the next prize', '⭐ ' + r.stake + ' ทบไปรางวัลถัดไป')) + '</small></div>';
    }
    function watchHtml() {
        var w = ui.watch;
        return '<div class="sb sb-watch" id="sb-watchpad">' + wTop(g.round) + wCtl() + wBox() + wSeats() + wPrize() + wEnvelopes() + (w.showRes ? wResult() : '') + '</div>';
    }
    /** E1: ranking table + 💰 left + ⭐ final + ⭐ +3 bonus, 👀 Watch again, ▸ Play it yourself, ⬅ Lobby; nothing saved */
    function watchEndHtml() {
        var rk = R().ranking(g), win = R().winners(g), medal = ['🥇', '🥈', '🥉'], e = wEndVals();
        var a = rk[0], b = rk[1];
        var tie = win.length === 1 && b != null && g.final[a] === g.final[b] ? '<b class="sb-tie" id="sb-wtie">' + L('Tie on ⭐ ' + g.final[a] + ' · ' + nm(a) + ' wins on 💰 left (' + g.players[a].chips + ' vs ' + g.players[b].chips + ')', '⭐ เท่ากันที่ ' + g.final[a] + ' · ' + nm(a) + ' ชนะเพราะ 💰 เหลือมากกว่า (' + g.players[a].chips + ' vs ' + g.players[b].chips + ')') + '</b>' : '';
        var wnames = win.map(nm).join(' & ');
        var hero = e.multi ? L('🤝 ' + wnames + ' share 1st with ⭐ ' + e.f, '🤝 ' + wnames + ' ได้ที่ 1 ร่วมกันด้วย ⭐ ' + e.f) : L('🏆 ' + wnames + ' wins with ⭐ ' + e.f, '🏆 ' + wnames + ' ชนะด้วย ⭐ ' + e.f);
        var rows = rk.map(function (s, i) {
            var p = g.players[s];
            return '<tr class="' + (win.indexOf(s) >= 0 ? 'win' : '') + '" id="sb-rank-' + s + '"><td>' + (medal[i] || (i + 1)) + '</td><td class="nm">' + av(s, 18) + '<span>' + nm(s) + '</span></td><td>' + p.chips + '</td><td>' + (p.bonus ? '+' + p.bonus : '–') + '</td><td><b>⭐ ' + g.final[s] + '</b></td></tr>';
        }).join('');
        return '<div class="sb sb-end sb-wend" id="sb-watchpad">' + wTop(0, true)
            + '<div class="sb-whero" id="sb-wfin"><span class="sb-wpill">' + L(g.round + ' / ' + R().rounds(g) + ' prizes', g.round + ' / ' + R().rounds(g) + ' รางวัล') + '</span><b id="sb-whero">' + hero + '</b><small id="sb-wnote">' + L('You watched the bots · nothing saved, no points', 'คุณดูบอทเล่น · ไม่บันทึก ไม่ได้แต้ม') + '</small></div>'
            + (ui.watch.lines.length ? wBox() : '')
            + '<div class="sb-wtblwrap"><table class="sb-tbl" id="sb-wrank" aria-label="' + L('Final standings', 'อันดับสุดท้าย') + '"><thead><tr><th style="width:2.3em">#</th><th class="nm">' + L('Bot', 'บอท') + '</th><th style="width:4.2em">💰 ' + L('Left', 'เหลือ') + '</th><th style="width:4.2em">⭐ ' + L('Bonus', 'โบนัส') + '</th><th style="width:4em">⭐ ' + L('Total', 'รวม') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
            + tie
            + '<div class="sb-wrowo"><button type="button" class="sb-go sb-wghost" id="sb-wagain" onclick="SB.watch()">' + L('👀 Watch again', '👀 ดูอีกครั้ง') + '</button></div>'
            + '<div class="sb-endrow"><button type="button" class="sb-x sb-back" id="sb-wlobby" onclick="SB.lobby()">' + L('⬅ Lobby', '⬅ ล็อบบี้') + '</button><button type="button" class="sb-go" id="sb-play" onclick="SB.play()">' + L('▸ Play it yourself', '▸ เล่นเอง') + '</button></div></div>';
    }

    // ---- screens ---------------------------------------------------------------------------------------------------------------
    var RULE = '<div class="sb-rule1" title="ทุกคนมี 💰 25 · รางวัล 8 ใบ · ใส่ราคาลับ · ราคาสูงสุดได้และจ่าย · เสมอ: ทบไปใบถัดไป&#10;모두 💰 25 · 상품 8개 · 비밀 입찰 · 최고가가 낙찰·지불 · 동점: 이월">Everyone has 💰 25 · 8 prizes · bid in secret<br>Top bid wins and pays · tie at the top: prize rolls over</div>';
    function lobbyHtml() {
        var PA = window.PixelAvatar, st = stats()[cfg.n + 'p-l' + cfg.lv];
        var n = '<div class="sb-lab">Players at the table</div><div class="sb-pick" role="group" aria-label="Players">' + [3, 4, 5, 6].map(function (k) { return '<button type="button" id="sb-n' + k + '" class="' + (cfg.n === k ? 'on' : '') + '" aria-pressed="' + (cfg.n === k) + '" onclick="SB.set(\'n\',' + k + ')">' + k + '<small>you + ' + (k - 1) + ' 🤖</small></button>'; }).join('') + '</div>';
        var lv = '<div class="sb-lab">Bots</div><div class="sb-pick" role="group" aria-label="Bot level">' + LV.map(function (x, i) { var k = i + 1; return '<button type="button" id="sb-lv' + k + '" class="' + (cfg.lv === k ? 'on' : '') + '" aria-pressed="' + (cfg.lv === k) + '" onclick="SB.set(\'lv\',' + k + ')">' + x[0] + '<small>' + x[1] + '</small></button>'; }).join('') + '</div>';
        var mode = window.SBOnline ? '<div class="sb-pick sb-mode" role="group" aria-label="Mode">' + [[0, '🤖 Bots'], [1, '🌐 Friends']].map(function (k) { var on = !!k[0] === multi; return '<button type="button" id="sb-mode-' + k[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="SB.online(' + k[0] + ')">' + k[1] + '</button>'; }).join('') + '</div>' : '';
        var mixed = wMixed();
        // V101.562 one compact row (the iPad lobby must still fit 820 px): [👀 Watch bots] [🥄 As picked │ 🎲 Mixed]
        var wm = '', wbtn = '<div class="sb-wrow"><button type="button" class="sb-go sb-wghost" id="sb-watch" onclick="SB.watch()" title="' + tt('Watch bots · every seat a bot, no audio, nothing saved', 'ดูบอทเล่น · ทุกที่นั่งเป็นบอท ไม่มีเสียง ไม่บันทึก', '봇 관전 · 모든 자리가 봇, 소리 없음, 저장 없음') + '">' + L('👀 Watch bots', '👀 ดูบอทเล่น') + '</button>'
            + '<div class="sb-pick sb-wpick" role="group" aria-label="' + L('Watch bot levels', 'ระดับบอทตอนดูบอทเล่น') + '">'
            + '<button type="button" id="sb-wm0" class="' + (!mixed ? 'on' : '') + '" aria-pressed="' + !mixed + '" onclick="SB.wMix(0)" title="' + tt('As picked · every bot at the 🥄 level above', 'ตามที่เลือก · บอททุกตัวใช้ระดับด้านบน', '선택대로 · 모든 봇이 위의 🥄 레벨') + '" aria-label="' + L('As picked', 'ตามที่เลือก') + '">🥄</button>'
            + '<button type="button" id="sb-wm1" class="' + (mixed ? 'on' : '') + '" aria-pressed="' + mixed + '" onclick="SB.wMix(1)" title="' + tt('Mixed · Easy, Medium and Hard bots at one table', 'ผสม · บอทง่าย กลาง ยาก ปนกันที่โต๊ะเดียว', '혼합 · 쉬움·보통·어려움 봇') + '" aria-label="' + L('Mixed levels', 'ระดับผสม') + '">🎲</button></div>'
            + '<button type="button" class="sb-go sb-wghost" id="sb-pod" style="flex:none;width:48px" onclick="SB.pod()" aria-label="Podcast 5:56" title="' + tt('Podcast · 5:56 · about this game (Thai)', 'ฟังพอดแคสต์ของเกมนี้ 6 นาที', '이 게임의 6분 팟캐스트 듣기 (태국어)') + '">' + podLabel() + '</button></div>';   // V101.568 in the 👀 row: the iPad lobby has no room for one more row
        var T3 = window.GameTop ? GameTop.line('sealed', true) : '';   // V101.414 🏆 Top 3: wins vs 🧠 Hard or in a room
        if (multi && window.SBOnline) return '<div class="sb">' + top('💰 ' + NAME) + T3 + (PA ? PA.lobbyRow() : '') + RULE + mode + SBOnline.lobbyHtml() + '</div>';   // V101.413 🌐 Friends
        return '<div class="sb">' + top('💰 ' + NAME) + T3 + (PA ? PA.lobbyRow() : '') + RULE + mode + n + lv + wm + wbtn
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
        // V101.562 👀 Watch bots (docs/features/sealed-watch.md): control row, narrator box, envelopes, end table
        + '#sbModal .sb-wtop h3{font-size:.94em}#sbModal #sb-wsnd{flex:none;min-width:44px;min-height:44px}#sbModal .sb-wrnd{flex:none;font-size:.72em;font-weight:900;color:#a5b4fc;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:999px;padding:2px 7px;white-space:nowrap}'
        + '#sbModal .sb-wctl{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}#sbModal .sb-wctl button{min-height:44px;min-width:0;border:1px solid #2e2a5a;border-radius:10px;background:#1d1a3d;color:#e9d5ff;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 1px;line-height:1.1}#sbModal .sb-wctl button b{font-size:1.02em;font-weight:900;line-height:1.1}#sbModal .sb-wctl button small{font-size:.56em;font-weight:700;color:#a5b4fc;white-space:normal;max-width:100%;overflow-wrap:anywhere;text-align:center;line-height:1.1}#sbModal .sb-wctl button.on{background:#b45309;border-color:#f59e0b;color:#fff}#sbModal .sb-wctl button.on small{color:#fde68a}'
        + '#sbModal .sb-wbox{display:flex;gap:6px;align-items:flex-start;background:#1e293b;border:1px solid #475569;border-radius:12px;padding:7px 9px;min-height:3.2em;position:static}#sbModal .sb-wmic{flex:none;font-size:1em;line-height:1.25}#sbModal .sb-wtxt{flex:1;min-width:0}'
        + '#sbModal .sb-wbox p.en{margin:0;color:#fef9c3;font-weight:800;font-size:.85em;line-height:1.35;overflow-wrap:anywhere}#sbModal .sb-wbox .tth{display:block;color:#cbd5e1;font-weight:600;font-size:.77em;line-height:1.35;margin-top:2px;overflow-wrap:anywhere}'
        + '#sbModal .sb-wlog{margin-top:4px;padding-top:3px;border-top:1px solid #334155}#sbModal .sb-wold{color:#94a3b8;font-weight:600;font-size:.7em;line-height:1.35;overflow-wrap:anywhere}#sbModal .sb-wold .en{display:inline;color:#cbd5e1;font-weight:700;font-size:1em;margin:0}#sbModal .sb-wold .tth{display:inline;font-size:1em;margin:0;color:#94a3b8;font-weight:600}'
        + '#sbModal .sb-wpz{align-self:stretch;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 8px;min-width:0;padding:7px 12px;border-radius:14px;background:linear-gradient(160deg,#78350f,#2b1f63);box-shadow:0 0 0 1px #f59e0b,0 0 14px rgba(245,158,11,.28);color:#fff}'
        + '#sbModal .sb-wpz small{display:inline;font-size:.68em;letter-spacing:.08em;color:#fde68a}#sbModal .sb-wpz b{display:inline;font-size:1.35em;line-height:1}#sbModal .sb-wpz .sb-wpzsub{font-size:.72em;font-weight:800;color:#c4b5fd;background:rgba(0,0,0,.25);border-radius:999px;padding:2px 8px;white-space:nowrap}#sbModal .sb-wpz .sb-wpzroll{font-size:.68em;font-weight:800;color:#fff;background:#b91c1c;border-radius:999px;padding:2px 8px;white-space:nowrap}'
        + '#sbModal .sb-wenvs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}#sbModal .sb-wenv{display:flex;align-items:center;gap:5px;min-width:0;background:#1d1a3d;border:1px solid #2e2a5a;border-radius:10px;padding:4px 6px;font-size:.76em;font-weight:800;color:#c4b5fd;line-height:1.2}#sbModal .sb-wenv .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e9d5ff}#sbModal .sb-wenv .sb-wenvb{font-size:.92em;color:#fcd34d;white-space:nowrap}#sbModal .sb-wenv .sb-wenvl{font-size:.85em;flex:none}#sbModal .sb-wenv.opened{border-color:#b45309;background:#2a1d1d}'
        + '#sbModal .sb-wrow{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:stretch}#sbModal .sb-wrow .sb-go{min-height:44px;padding:8px}#sbModal .sb-wpick{grid-auto-columns:48px}#sbModal .sb-wpick button{min-height:44px;padding:4px 2px;font-size:1.1em}'
        + '#sbModal .sb-wghost{background:#1d1a3d;border:1px solid #4c3fa3;color:#e9d5ff}#sbModal .sb-wghost small{display:block;font-size:.68em;font-weight:700;color:#a5b4fc;margin-top:1px;line-height:1.25}'
        + '#sbModal .sb-wend{gap:8px}#sbModal .sb-whero{text-align:center;background:#1c3a2a;border:1px solid #22c55e;border-radius:14px;padding:7px 10px;color:#bbf7d0}#sbModal .sb-whero .sb-wpill{display:inline-block;font-size:.64em;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#86efac;background:rgba(0,0,0,.25);border-radius:999px;padding:1px 8px}#sbModal .sb-whero b{display:block;font-size:1.02em;font-weight:900;color:#dcfce7;line-height:1.3}#sbModal .sb-whero small{display:block;font-size:.68em;font-weight:700;color:#a7f3d0;margin-top:1px}'
        + '#sbModal .sb-tbl{width:100%;border-collapse:collapse;table-layout:fixed;font-size:.78em;font-weight:700}#sbModal .sb-tbl th{font-size:.86em;color:#8b87c9;font-weight:900;text-align:center;padding:3px 2px;border-bottom:1px solid #2e2a5a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sbModal .sb-tbl td{padding:3px 2px;text-align:center;border-bottom:1px solid #241f4f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sbModal .sb-tbl th.nm,#sbModal .sb-tbl td.nm{text-align:left}#sbModal .sb-tbl td.nm .sb-av{vertical-align:middle;margin-right:3px}#sbModal .sb-tbl td.nm span{vertical-align:middle}#sbModal .sb-tbl tr.win td{color:#86efac}#sbModal .sb-tbl td b{color:#fcd34d}#sbModal .sb-wend .sb-tie{display:block;text-align:center;font-size:.74em;color:#fde68a}#sbModal .sb-wrowo{display:flex;gap:8px}#sbModal .sb-wrowo .sb-go{flex:1}'
        + '@media (max-width:359px){#sbModal .sb-seat{font-size:.64em}#sbModal .sb-bid button{width:48px;height:48px}#sbModal .sb-pick button small{font-size:.6em}#sbModal .sb-wctl button small{font-size:.5em}#sbModal .sb-tbl{font-size:.72em}}'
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
        var body = tour >= 0 ? tourHtml() : demo ? demo.html() : v && v.html ? v.html : !g ? lobbyHtml() : ui && ui.watch ? (g.phase === 'end' ? watchEndHtml() : watchHtml()) : g.phase === 'end' ? endHtml() : g.phase === 'show' ? showHtml() : bidHtml();
        document.getElementById('sb-body').innerHTML = body;
        m.style.display = 'flex';
        if (demo && tour < 0 && demo.after) demo.after();
        if (g && tour < 0 && !N && !demo && !watchOn() && window.GameLog) {
            var end = g.phase === 'end';
            GameLog.see('sealed', { id: ui.id, n: ui.hist.length, done: end, mode: g.n + 'p-l' + cfg.lv, win: end ? (R().winners(g).indexOf(0) >= 0 ? 'w' : 'l') : null, score: end ? String(g.final[0]) : '', res: ui.hist });
        }
    }

    // ---- a round: the bots seal one by one at random moments, my clock runs; when all have sealed the bids are shown ----------
    function stop() { podStop(); timer.forEach(clearTimeout); timer = []; clearInterval(clock); clock = null; if (wTimer) { clearTimeout(wTimer); wTimer = null; } wHush(); if (ui && ui.watch) { ui.watch.t++; ui.watch = null; } }   // V101.562 leaving (✕ · Lobby · open · start) ends the watch run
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
        pod: podTap,
        // ---- V101.562 👀 Watch bots (docs/features/sealed-watch.md) ----
        watch: function () {
            if (window.SBAnim) SBAnim.stop(true);
            demo = null; tour = -1; stop(); hush(); music(false);
            var ps = [], mixed = wMixed();
            for (var s = 0; s < cfg.n; s++) ps.push({ id: 'bot' + s, name: WATCH_BOTS[s][0], bot: true, level: mixed ? (s % 3) + 1 : cfg.lv });
            g = R().create(ps, Math.floor(Math.random() * 2147483647) + 1);
            ui = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), bid: 0, left: TURN, shown: {}, pend: {}, hist: [], busy: false, auto: -1, seen: 0, phase: 'watch',
                watch: { levels: ps.map(function (p) { return p.level; }), speed: wSpeed(), paused: false, lines: [], stage: 'prize', t: 0, sealed: 0, opened: 0, order: null, showRes: false, pre: null, stake: 0, nextPr: 0, potIn: 0 } };
            wBeat(); render(); wSpeak(); wArm();
        },
        wsound: function () { put('sbSound', sndOn() ? 'off' : 'on'); if (!sndOn()) wHush(); render(); },   // V101.618 V3: the game's own switch
        wMix: function (v) { put(WMIX_KEY, v ? '1' : '0'); render(); },
        wpause: function () {
            var w = ui && ui.watch; if (!w || !watchOn() || ui.phase === 'end') return;
            w.paused = !w.paused; w.t++; if (w.paused) { if (wTimer) { clearTimeout(wTimer); wTimer = null; } wHush(); }   // V2: ⏸ stops the voice
            render(); if (!w.paused) wArm();
        },
        wspeed: function (x) {
            var w = ui && ui.watch; if (!w || [1, 2, 4].indexOf(x) < 0) return;
            w.speed = x; put(WSPEED_KEY, String(x)); w.t++; if (wTimer) { clearTimeout(wTimer); wTimer = null; }
            render(); wArm();
        },
        wnext: function () {
            var w = ui && ui.watch; if (!w || !watchOn() || ui.phase === 'end') return;
            w.t++; if (wTimer) { clearTimeout(wTimer); wTimer = null; }
            wBeat(); render(); wSpeak(true); wArm();
        },
        wskip: function () {
            var w = ui && ui.watch; if (!w || !watchOn()) return;
            w.t++; if (wTimer) { clearTimeout(wTimer); wTimer = null; }
            for (var i = 0; i < 400 && ui.phase !== 'end'; i++) wBeat();
            w.vo = 0; wHush(); render(); wArm();   // V2: ⏩ speaks no line
        },
        play: function () {   // E1: ▸ Play it yourself — a normal game with me at seat 0
            if (window.SBAnim) SBAnim.stop(true);
            demo = null; tour = -1; stop(); ui = null; g = null; SB.start(); music(true);
        },
        _w: function () { return ui && ui.watch; },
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
    window.sealedWatch = function () { if (window.GameLock && GameLock.locked('sb')) return; if (window.SB) SB.watch(); };   // V101.562 W6: card 👀 skips lobby, tour and tutorial
    document.addEventListener('lang-changed', function () { if (!shown() || demo || tour >= 0) return; if (!g || watchOn()) render(); });   // V101.562 C4
})();
