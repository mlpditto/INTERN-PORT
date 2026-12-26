/* V101.402 🌙 Midnight Market · practice with 🤖 (owner 2026-11-29, docs/VAULT-SWAP-PLAN.md PR 1; screen pick A = the dark table,
   mock-vault/vault-swap-mockups.png; a game-show mechanic with our own name, heist mood and drawings). You + 3–6 bots, 🥄 1–3.
   A heist: your card shows below, everyone else's is face down on the table with the 💼 Buyer (3) and the 🗑 Bin (1). The strip on
   top is the queue: ➡ pass 1, ⬅ pass 2. On your turn: tap a card, then ⇄ Swap (you must); 👁 then a Buyer / Bin card looks at it
   once a game. A card you know where it is (you held it, or looked) carries a small tag. Under a name: what that seat swapped with.
   📊 after the two passes all cards turn; after 3 heists the partners show and final = total × partner's total.
   Rules in midnight-rules.js. A ❓ tour of the rules only, ONE page (5 lines, English first), read aloud in Thai line after line
   (midnight-voice/t1…t5.mp3) — no tactics (owner: every game gets a voiced tutorial of the rules).
   game_plays: game 'midnight', mode '<seats>p-l<level>', score = the final, win 'w' when you rank first.
   window.MM, window.midnightOpen.
   V101.403 (owner 2026-11-30: "ไม่ค่อยเข้าใจความหมาย · ไม่มีตัวแสดงเวลานับให้ตัดสินใจ · ควรแสดงให้ทราบว่าใครเป็น buddy · ใช้ You · สีต่างจากคนอื่น
   แต่เชื่อมกับ Buddy", pick E1, mock-midnight-clarity2/midnight-round2.png): one colour for YOU (teal, solid: the "You" pill in
   the queue, the ring of your card, your rows) and the same hue outlined for your 🤝 buddy (card, name, rows); a turn box under
   the table — "Your turn · swap 1 of 2" with a 45 s countdown and bar, or "<name> is choosing…" — with the last swap as a
   sentence; the sum You ⭐ × 🤝 buddy ⭐ = final beside your card, under the reveal and on top of the result; 💼 BUYER WANTS
   (the 🕴 glyph was unreadable on some phones) and a dashed red 🗑 BIN. Time out: the card you tapped is swapped; nothing tapped
   → the Bin (a 📡 in hand → a player at random). The lobby says so before the game.
   V101.404 🤖 Practice │ 🌐 Friends: the rooms are midnight-online.js (MMOnline). A room hands this file the game as I may see it,
   turned so that my seat is seat 0 (MMOnline.view() → { g, ui }), and the same table / reveal / result are drawn; taps go to
   the room (swap, peek, next) and the room's clock replaces the local one. mode 'live' there.
   V101.445 (the same kind as 💰 Sealed Bid and 🃏 Liar's Ledger) the first open plays the animated tutorial (midnight-anim.js,
   mmAnimSeen) on these same screens through MM._demo, then ▸ Try it; ❓ replays it and its 📄 Rules is the one-page tour above. */
(function () {
    'use strict';
    var NAME = 'Midnight Market', R = function () { return window.MidnightRules; };
    var g = null, ui = null, tour = -1, aud = null, tread = -1, timer = null, clock = null, STEP = 900, TICK = 1000, TURN = 45, cfg = { n: 5, lv: 2 }, multi = false, demo = null;   // demo: the tutorial paints the screens (midnight-anim.js)
    function net() { return window.MMOnline && MMOnline.active() ? MMOnline : null; }   // a 🌐 room is open
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
    var a = +get('mmSeats'), b = +get('mmLevel'); if (a >= 4 && a <= 7) cfg.n = a; if (b >= 1 && b <= 3) cfg.lv = b;
    var BOTS = [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102'], ['Raven', '1111111'], ['Bat', '0000000'], ['Weasel', '2412034']];   // 🤖 names + pixel faces (V101.445 owner: character names; Thai จิ้งจอก นกฮูก แมว อีกา ค้างคาว เพียงพอน)
    var KIND = { J: ['💎', '#38bdf8', '#082f49', 'Jewels'], G: ['🪙', '#facc15', '#422006', 'Gold'], A: ['🖼', '#f472b6', '#500724', 'Art'], T: ['📡', '#7f1d1d', '#fff', 'Tracker'] };
    function num(n) { return n < 0 ? '−' + (-n) : String(n); }

    // ---- sound: short cues made in the phone (no files) ----------------------------------------------------------------------
    var ac = null;
    function sndOn() { return get('mmSound') !== 'off'; }
    function cue(k) {
        if (!sndOn()) return;
        try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            var P = { swap: [[420, .05], [620, .07]], mine: [[520, .06], [780, .1]], peek: [[900, .05], [1200, .08]], no: [[180, .18]], show: [[523, .08], [659, .08], [784, .14]], tick: [[1000, .03]], bonus: [[880, .08], [1320, .12]] }[k] || [], t = ac.currentTime;
            P.forEach(function (p) {
                var o = ac.createOscillator(), v = ac.createGain(); o.type = k === 'no' ? 'square' : 'sine'; o.frequency.value = p[0];
                v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.1, t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + p[1]);
                o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + p[1] + .02); t += p[1];
            });
        } catch (e) { }
    }

    // ---- 🎵 V101.445 background music (owner pick: midnight-a2, our own synth loop), the same as 🃏 liar.js: only while this game is
    // open, low (0.25), ducked to 0.08 while a voice speaks, off with 🔇 (kept), paused when the page is hidden; it starts from a tap
    // (open / 🔊) because phones and LINE block sound before a gesture
    var bgm = null, VOL = 0.25, DUCK = 0.08, ducks = 0;
    function shown() { var m = document.getElementById('mmModal'); return !!(m && m.style.display !== 'none'); }
    function music(on) {
        if (!on || !sndOn() || !shown() || document.hidden) { if (bgm) { try { bgm.pause(); } catch (e) { } } return; }
        try {
            if (!bgm) { bgm = new Audio('assets/sounds/midnight-bgm.mp3'); bgm.loop = true; bgm.preload = 'auto'; }
            bgm.volume = ducks > 0 ? DUCK : VOL;
            var p = bgm.play(); if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }
    function duck(on) { ducks = Math.max(0, ducks + (on ? 1 : -1)); if (bgm) bgm.volume = ducks > 0 ? DUCK : VOL; }
    // V101.568 🎧 the game's podcast in the lobby (owner 2026-12-20, as 🎲 House Rule V101.567).
    // V101.621 the episode is K50 midnight-v9-no-male (owner 2026-12-24: "ลงแบบไม่มีผู้ชายไปก่อน"; one woman's voice, VoxCPM2, Thai, 5:09);
    // it replaces the NotebookLM Audio Overview (5:15, still in git at c44280a8). To ship v10: overwrite midnight-voice/podcast.mp3, change POD below.
    var POD = { src: 'midnight-voice/podcast.mp3?v=k50-v9', len: '5:09' };   // ?v= busts the browser cache when the file changes under the same name
    // one tap plays, the next pauses; the music ducks under it; stop() (▸ Start, ❓, ✕) ends it. shortcut: no seek bar, add one if a longer episode ships.
    var pod = null, bar = false;   // V101.622 bar: the 🎧 on the 🌙 card started it → the bottom player shows (hidden while the 🌙 window is open)
    function podOn() { return !!(pod && !pod.paused && !pod.ended); }
    function podLabel() { return podOn() ? '⏸ Podcast' : '🎧 Podcast · ' + POD.len; }
    function podPaint() {
        var b = document.getElementById('mm-pod'); if (b) b.textContent = podLabel();
        var c = document.querySelectorAll('.gw-pod'); for (var i = 0; i < c.length; i++) c[i].setAttribute('aria-pressed', String(podOn()));
        podBar();
    }
    // V101.622 🎧 on the 🌙 card (owner pick A, 2026-12-24): the same one Audio as the lobby button, so the two can never play at once.
    // Opening 🌙 while it plays keeps it playing (the lobby button shows ⏸ and controls it); ▸ Start, ❓, ✕, 🌐 and the first-open tutorial pause it as before.
    var PB_PLAY = 'Play the podcast · ฟังพอดแคสต์ต่อ · 팟캐스트 재생', PB_PAUSE = 'Pause the podcast · หยุดพอดแคสต์ชั่วคราว · 팟캐스트 일시정지', PB_CLOSE = 'Close the podcast · ปิดพอดแคสต์ · 팟캐스트 닫기';
    function mmss(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    // V101.623 lean + float (owner 2026-12-24: "Podcast ปรับให้ lean และ float ย้ายตำแหน่งได้"): a 48 px pill — ▶/⏸ in a progress ring · 🌙 time · ✕.
    // Drag it (finger / mouse: a move of 8 px or more is a drag, less is a tap) or focus it and use the arrow keys (Shift = bigger steps).
    // It stays on screen, clear of the safe areas and the ➕ tab; the place is kept in localStorage.mmPodPos as fractions of the free room,
    // so a turn of the phone or a resize keeps it on the same side. The page no longer gets bottom room (the pill is small and can be moved).
    var PB_MOVE = 'Drag, or use the arrow keys, to move it · ลากหรือกดลูกศรเพื่อย้าย · 드래그하거나 화살표 키로 이동';
    var pbPos = null, pbDrag = null, pbMoved = false;
    try { var sp = JSON.parse(localStorage.getItem('mmPodPos') || 'null'); if (sp && isFinite(sp.x) && isFinite(sp.y)) pbPos = { x: +sp.x, y: +sp.y }; } catch (e) { }
    function pbSafe() {   // the screen's safe-area insets (iPhone notch / home bar), read once from a probe
        var q = document.createElement('div'); q.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
        document.body.appendChild(q); var c = getComputedStyle(q), r = { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 }; q.remove(); return r;
    }
    function pbRoom(b) {   // where the pill may sit: [minX, maxX] × [minY, maxY]
        var sa = pbSafe(), M = 8, w = b.offsetWidth, h = b.offsetHeight;
        return { x0: M + sa.l, x1: Math.max(M + sa.l, innerWidth - w - M - sa.r), y0: M + sa.t, y1: Math.max(M + sa.t, innerHeight - h - 20 - sa.b), w: w, h: h };
    }
    function pbFab(x, y, w, h) {   // off the ➕ tab (its resting place, also while it has slid away): go above it, or left of it
        var f = document.getElementById('unified-fab-btn'); if (!f || !f.offsetWidth) return [x, y];
        var fl = f.offsetLeft - 8, ft = f.offsetTop - 8, fr = f.offsetLeft + f.offsetWidth + 8, fb = f.offsetTop + f.offsetHeight + 8;
        if (x + w <= fl || x >= fr || y + h <= ft || y >= fb) return [x, y];
        if (ft - h >= 8) return [x, ft - h];
        return [Math.max(8, fl - w), y];
    }
    function pbPlace(x, y, keep) {   // put the pill at (x, y) px, inside the room and off ➕; keep = remember it
        var b = document.getElementById('mm-podbar'); if (!b || b.hidden) return;
        var r = pbRoom(b); x = Math.min(r.x1, Math.max(r.x0, x)); y = Math.min(r.y1, Math.max(r.y0, y));
        if (keep !== null) { var o = pbFab(x, y, r.w, r.h); x = Math.min(r.x1, Math.max(r.x0, o[0])); y = Math.min(r.y1, Math.max(r.y0, o[1])); }
        b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; b.style.bottom = 'auto';
        if (keep) { pbPos = { x: r.x1 > r.x0 ? (x - r.x0) / (r.x1 - r.x0) : 0, y: r.y1 > r.y0 ? (y - r.y0) / (r.y1 - r.y0) : 1 }; try { localStorage.setItem('mmPodPos', JSON.stringify({ x: +pbPos.x.toFixed(3), y: +pbPos.y.toFixed(3) })); } catch (e) { } }
    }
    function pbHome() {   // the saved place (or bottom-left), re-fitted to this screen
        var b = document.getElementById('mm-podbar'); if (!b || b.hidden) return;
        var r = pbRoom(b), p = pbPos || { x: 0, y: 1 };
        pbPlace(r.x0 + p.x * (r.x1 - r.x0), r.y0 + p.y * (r.y1 - r.y0), false);
    }
    function pbWire(b) {
        function move(e) {
            if (!pbDrag || e.pointerId !== pbDrag.id) return;
            var dx = e.clientX - pbDrag.x, dy = e.clientY - pbDrag.y;
            if (!pbDrag.on) { if (Math.abs(dx) + Math.abs(dy) < 8) return; pbDrag.on = true; b.classList.add('pb-drag'); }
            e.preventDefault(); pbPlace(pbDrag.l + dx, pbDrag.t + dy, null);   // free while dragging (only the screen edge holds it)
        }
        function end(e) {
            if (!pbDrag || e.pointerId !== pbDrag.id) return;
            var was = pbDrag.on; pbDrag = null; b.classList.remove('pb-drag');
            window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
            if (was) { pbMoved = true; pbPlace(b.offsetLeft, b.offsetTop, true); setTimeout(function () { pbMoved = false; }, 30); }   // only the click of this very drag is eaten (a finger drag has none)
        }
        b.addEventListener('pointerdown', function (e) {   // the moves are read on the window: a quick finger or mouse leaves the pill at once
            if (e.button > 0) return; pbMoved = false; pbDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: b.offsetLeft, t: b.offsetTop, on: false };
            window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
        });
        b.addEventListener('click', function (e) { if (pbMoved) { pbMoved = false; e.preventDefault(); e.stopPropagation(); } }, true);   // a drag that ends on a button is not a tap
        b.addEventListener('keydown', function (e) {
            var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return;
            e.preventDefault(); var st = e.shiftKey ? 64 : 16; pbPlace(b.offsetLeft + k[0] * st, b.offsetTop + k[1] * st, true);
        });
        window.addEventListener('resize', pbHome); window.addEventListener('orientationchange', pbHome);
    }
    function podBar() {
        var b = document.getElementById('mm-podbar');
        if (!(bar && pod && !pod.ended && !shown())) { if (b) b.hidden = true; return; }
        var fresh = !b || b.hidden;
        if (!b) {
            b = document.createElement('div'); b.id = 'mm-podbar'; b.setAttribute('role', 'region'); b.tabIndex = 0;
            b.setAttribute('aria-label', 'Midnight Market podcast · พอดแคสต์ Midnight Market · 미드나잇 마켓 팟캐스트'); b.setAttribute('aria-description', PB_MOVE); b.title = PB_MOVE;
            b.innerHTML = '<button type="button" class="pb-pp" id="mm-podbar-pp" onclick="MM.pod()"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" stroke="rgba(15,23,42,.18)"/><circle id="mm-podbar-ring" cx="22" cy="22" r="20" stroke="#7c3aed" stroke-linecap="round" stroke-dasharray="125.66" stroke-dashoffset="125.66"/></svg><span id="mm-podbar-ic"></span></button>'
                + '<span class="pb-tm" id="mm-podbar-tm"></span>'
                + '<button type="button" class="pb-x" id="mm-podbar-x" onclick="MM.podClose()" aria-label="' + PB_CLOSE + '" title="' + PB_CLOSE + '">✕</button>'
                + '<span class="pb-sr" id="mm-podbar-p" role="progressbar" aria-label="Podcast progress · ความคืบหน้า · 진행" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></span>';
            document.body.appendChild(b); pbWire(b);
        }
        b.hidden = false;
        var d = pod.duration > 0 && isFinite(pod.duration) ? pod.duration : 0, t = pod.currentTime || 0, pct = d ? Math.min(100, Math.round(t / d * 100)) : 0;
        document.getElementById('mm-podbar-tm').textContent = '🌙 ' + mmss(t);
        var pp = document.getElementById('mm-podbar-pp'), on = podOn(); document.getElementById('mm-podbar-ic').textContent = on ? '⏸' : '▶'; pp.setAttribute('aria-label', on ? PB_PAUSE : PB_PLAY); pp.title = on ? PB_PAUSE : PB_PLAY;
        document.getElementById('mm-podbar-ring').setAttribute('stroke-dashoffset', String(+(125.66 * (1 - pct / 100)).toFixed(2)));
        var pr = document.getElementById('mm-podbar-p'); pr.setAttribute('aria-valuenow', String(pct)); pr.setAttribute('aria-valuetext', mmss(t) + ' / ' + (d ? mmss(d) : POD.len));
        if (fresh) pbHome();
    }
    function podStop() { if (podOn()) { pod.pause(); duck(false); } podPaint(); }
    function podTap() {
        if (podOn()) return podStop();
        if (!pod) { pod = new Audio(POD.src); pod.onended = function () { duck(false); bar = false; podPaint(); }; pod.ontimeupdate = podBar; pod.onloadedmetadata = podBar; }
        duck(true); var p = pod.play(); if (p && p.catch) p.catch(function () { duck(false); podPaint(); }); podPaint();
    }
    document.addEventListener('visibilitychange', function () { music(!document.hidden); });

    // ---- ❓ the tour: the rules only, one page; the voice reads the 5 lines one after another and frames the one it is on -------
    /* V101.411 the tour is silent until asked (owner 2026-11-29: "tutorial ไม่ auto play ทันที ให้ user กด หากต้องการฟัง"): 🔈 Listen reads it, ⏹ Stop stops it; nothing is remembered */
    function ear(on) { return '<button type="button" class="mm-x" id="mm-voice" onclick="MM.voice()" aria-label="' + (on ? 'Stop the voice' : 'Listen') + '" aria-pressed="' + !!on + '" title="' + (on ? 'หยุดเสียงบรรยาย · 음성 정지' : 'ฟังเสียงบรรยาย · 음성 듣기') + '" style="width:auto;min-width:0;height:auto;min-height:0;font-size:.78em;font-weight:800;line-height:1.2;padding:5px 10px;border:1px solid currentColor;border-radius:999px;white-space:nowrap;color:inherit;opacity:.85">' + (on ? '⏹ Stop' : '🔈 Listen') + '</button>'; }
    function hush() { if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; duck(false); } tread = -1; }
    function mark(i) { tread = i; var r = document.querySelectorAll('#mm-tour .mm-rule'); for (var k = 0; k < r.length; k++) r[k].classList.toggle('now', k === i); var b = document.getElementById('mm-voice'); if (b) b.outerHTML = ear(i >= 0); }
    function say(i) {   // reads line i, then the next one, to the end
        hush();
        try {
            var x = aud = new Audio('midnight-voice/t' + (i + 1) + '.mp3'); mark(i); duck(true);
            x.onended = function () { if (aud !== x) return; aud = null; duck(false); if (tour >= 0 && i < TOUR.length - 1) say(i + 1); else mark(-1); };
            var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud = null; duck(false); mark(-1); } });
        } catch (e) { aud = null; duck(false); mark(-1); }
    }
    var TOUR = [   // [Thai line (what the voice reads), English line]
        ['🃏 ทุกคนได้ไพ่คว่ำคนละ 1 ใบ เห็นเฉพาะของตัวเอง · อีก 3 ใบอยู่ที่นายหน้า · 1 ใบอยู่ในถัง', 'One hidden card each · 3 at the 💼 Buyer · 1 in the 🗑 Bin.'],
        ['⇄ ทุกคนต้องสลับไพ่ 2 ครั้งต่อรอบ · ครั้งแรกเรียงตามคิว ครั้งที่สองย้อนคิว · สลับกับเพื่อน นายหน้า หรือถังก็ได้', 'Everyone must swap twice: ➡ in turn, then ⬅ backwards.'],
        ['📊 จบรอบเปิดไพ่ทั้งหมด · ไพ่ชนิดเดียวกับที่นายหน้ามี ได้แต้มตามเลข คูณจำนวนใบของชนิดนั้น · ไม่ตรงได้ศูนย์', 'Your loot scores its number × the Buyer\'s cards of its kind.'],
        ['📡 เครื่องติดตามแต้มติดลบ · ถืออยู่ต้องสลับกับผู้เล่นเท่านั้น · ถ้ามีคนมาสลับเอาไป เราได้บวก 3 · 👁 แอบดูไพ่นายหน้าหรือถังได้ 1 ครั้งต่อเกม', '📡 Tracker: minus, players only; taken from you = +3 · 👁 one peek.'],
        ['🤝 ทุกคนมีคู่หูลับ 1 คน · เล่น 3 รอบ · แต้มสุดท้ายเท่ากับแต้มรวมของเรา คูณแต้มรวมของคู่หู · มากที่สุดชนะ', '🤝 Final = your total × your buddy\'s · 3 heists.']
    ];
    function tourHtml() {
        return '<div class="mm mm-tour" id="mm-tour"><div class="mm-top"><h3 title="How to play · วิธีเล่น · 게임 방법">🌙 Midnight Market</h3>'
            + ear(tread >= 0)
            + '<button type="button" class="mm-x" onclick="MM.tourEnd()" aria-label="Close the tour">✕</button></div>'
            + '<ol class="mm-rules" id="mm-tcap">' + TOUR.map(function (s, i) { return '<li class="mm-rule' + (i === tread ? ' now' : '') + '"><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + s[1] + '</b><small>' + s[0] + '</small></div></li>'; }).join('') + '</ol>'
            + '<button type="button" class="mm-go" id="mm-tnext" onclick="MM.tourEnd()">▸ Start</button></div>';
    }

    // ---- pieces ----------------------------------------------------------------------------------------------------------------
    var X = '<button type="button" class="mm-x" onclick="MM.close()" aria-label="Close">✕</button>';
    var HQ = '<button type="button" class="mm-x" id="mm-help" onclick="MM.help()" aria-label="How to play" title="How to play">❓</button>';
    function SND() { return '<button type="button" class="mm-x" id="mm-snd" onclick="MM.sound()" aria-label="Sound" aria-pressed="' + sndOn() + '">' + (sndOn() ? '🔊' : '🔇') + '</button>'; }
    function top(title, extra) {
        var N = net(), on = N && N.playing();
        return '<div class="mm-top"><h3>' + title + '</h3>' + (extra || '') + (on ? '<button type="button" class="mm-x" id="mm-resign" onclick="MMOnline.resign()" aria-label="Leave the game" title="Leave the game · a 🤖 takes your seat">🏳</button>' : '') + SND() + HQ
            + (N ? '<button type="button" class="mm-x" id="mm-back" onclick="MMOnline.leave()" aria-label="Back to the rooms">✕</button>' : X) + '</div>';
    }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function nm(s) { return s === 0 ? 'You' : esc(g.players[s].name); }
    function av(s, sz) {
        var N = net(); if (N) return N.face(s, sz);
        // V101.424 (owner 2026-12-02): my seat uses my chosen face — the pixel, or my LINE photo when I picked it (PixelAvatar.myFace), not a bare initial
        var PA = window.PixelAvatar, f = '';
        try { f = !PA ? '' : s === 0 ? (PA.myFace ? PA.myFace(sz, 'mm-av') : PA.face(PA.mine(), sz, 'mm-av')) : PA.face(BOTS[s - 1][1], sz, 'mm-av'); } catch (e) { f = ''; }
        return f || '<span class="mm-av" style="width:' + sz + 'px;height:' + sz + 'px">' + nm(s).charAt(0) + '</span>';
    }
    var DIAL = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="#facc15" stroke-width="2.5"/><circle cx="20" cy="20" r="4" fill="#facc15"/>'
        + [0, 45, 90, 135, 180, 225, 270, 315].map(function (d) { return '<line x1="20" y1="7" x2="20" y2="11" stroke="#facc15" stroke-width="2" transform="rotate(' + d + ' 20 20)"/>'; }).join('')
        + '<line x1="20" y1="20" x2="27" y2="13" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/></svg>';
    function lab(key) { return key === 'b' ? '🗑' : key.charAt(0) === 'f' ? '💼' + (+key.slice(1) + 1) : nm(+key.slice(1)); }
    // V101.501 (review 2026-12-09: holding 📡, a 💼 / 🗑 card could not be picked and nothing said why) — the rule is unchanged
    // (midnight-rules.js targets(): a 📡 in hand swaps with a player only); the faded cards and the ⇄ button now say it
    function tracked() { return !!(g && g.at.p0 && g.at.p0.k === 'T'); }
    var TRK = '📡 Tracker in hand: swap with a player only · not 💼 / 🗑&#10;ถือ 📡 อยู่ สลับได้กับผู้เล่นเท่านั้น · ไม่ใช่นายหน้าหรือถัง&#10;📡을 들고 있으면 플레이어와만 교환 · 💼 / 🗑 불가';
    function say1(key) { return key === 'b' ? 'the Bin' : key.charAt(0) === 'f' ? 'Buyer slot ' + (+key.slice(1) + 1) : nm(+key.slice(1)); }
    /** a card on the table: face down for you, with a tag when you know it */
    function slot(key, badge, bud) {
        var my = R().turn(g) === 0, ok = my && (ui.peek ? R().canPeek(g, 0, key) : R().targets(g, 0).indexOf(key) >= 0), k = g.know[0][key];
        var hit = ui.hit && (ui.hit[0] === key || ui.hit[1] === key), why = my && !ok && !ui.peek && tracked() && key.charAt(0) !== 'p';   // V101.501 the rule (a 📡 swaps with players only) says itself on the faded card
        return '<button type="button" class="mm-card back' + (ui.sel === key ? ' sel' : '') + (hit ? ' hit' : '') + (my && !ok ? ' off' : '') + '" id="mm-s-' + key + '"' + (ok ? '' : ' disabled') + (why ? ' title="' + TRK + '"' : '')
            + ' onclick="MM.pick(\'' + key + '\')" aria-label="' + say1(key) + (bud ? ' · your buddy' : '') + (k ? ' · ' + KIND[k.k][3] + ' ' + num(k.n) : '') + (why ? ' · not with a 📡 in hand' : '') + '" aria-pressed="' + (ui.sel === key) + '">' + DIAL
            + (k ? '<i class="mm-kn" style="background:' + KIND[k.k][1] + ';color:' + KIND[k.k][2] + '">' + KIND[k.k][0] + num(k.n) + '</i>' : '') + (badge ? '<span class="fc">' + badge + '</span>' : '') + (bud ? '<i class="mm-hand" aria-hidden="true">🤝</i>' : '') + '</button>';
    }
    function face(c, cls) { return '<span class="mm-card up ' + (cls || '') + '" style="background:' + KIND[c.k][1] + ';color:' + KIND[c.k][2] + '" title="' + KIND[c.k][3] + '"><em>' + KIND[c.k][0] + '</em><b>' + num(c.n) + '</b></span>'; }
    function strip() {
        var q = R().queue(g);
        return '<div class="mm-strip' + (q.length >= 8 ? ' mm-many' : '') + '" id="mm-strip"><span id="mm-pass" title="' + (g.pass === 1 ? 'Swap 1 · in turn' : 'Swap 2 · backwards') + '">' + (g.pass === 1 ? '➡ 1' : '⬅ 2') + '</span><span class="q">'
            + q.map(function (s, i) { return '<span class="w' + (s === 0 ? ' me' : '') + (i === g.ti ? ' on' : i < g.ti ? ' dn' : '') + '" title="' + nm(s) + '">' + av(s, 22) + (s === 0 ? '<b>You</b>' : '') + '</span>'; }).join('') + '</span></div>';
    }
    function moved(s) { for (var i = g.log.length - 1; i >= 0; i--) if (g.log[i].by === s) return '↔ ' + lab(g.log[i].to); return ''; }
    /** the last swap as a sentence */
    function lastSay() {
        var l = g.log[g.log.length - 1]; if (!l) return '';
        var t = l.to === 'p0' ? nm(l.by) + ' took your card' : nm(l.by) + ' swapped with ' + (l.to === 'b' ? 'the Bin' : l.to.charAt(0) === 'f' ? 'Buyer ' + (+l.to.slice(1) + 1) : nm(+l.to.slice(1)));
        return (l.auto || (ui.auto === g.log.length && l.by === 0) ? '⏱ ' : '') + t + (l.bonus >= 0 ? ' · 📡 ' + nm(l.bonus) + ' +3' : '');
    }
    /** You ⭐ × 🤝 buddy ⭐ = final, as it stands now */
    function sumLine(word) {
        var m = g.partner[0], x = g.players[0].total, y = g.players[m].total;
        return '<div class="mm-sum" id="mm-sum" title="Final = your total × your buddy\'s total&#10;แต้มสุดท้าย = แต้มรวมของคุณ × แต้มรวมของบัดดี้&#10;최종 점수 = 내 합계 × 버디 합계">'
            + '<span class="mm-you" id="mm-total">You ⭐ ' + num(x) + '</span><span class="op">×</span><span class="mm-bud" id="mm-mate">🤝 ' + nm(m) + ' ⭐ ' + num(y) + '</span><span class="op">=</span><span class="eq" id="mm-now">' + num(x * y) + '</span>' + (word ? '<span class="op">' + word + '</span>' : '') + '</div>';
    }
    /** the turn box: whose turn, what to do, the seconds left */
    function guide() {
        var t = R().turn(g), say = lastSay();
        if (t !== 0) return '<div class="mm-guide wait" id="mm-guide" aria-live="polite"><div><b>' + nm(t) + ' is choosing…</b><small id="mm-ev">' + (say || '&nbsp;') + '</small></div>' + (net() ? '<span class="mm-sec wait" id="mm-sec">' + ui.left + '</span>' : '') + '</div>';
        return '<div class="mm-guide" id="mm-guide" aria-live="polite" title="ตาคุณ · สลับครั้งที่ ' + g.pass + ' จาก 2 · แตะไพ่แล้วกด ⇄ Swap · หมดเวลาระบบสลับให้&#10;내 차례 · 교환 ' + g.pass + '/2 · 카드를 누르고 ⇄ Swap · 시간이 끝나면 자동 교환">'
            + '<div><b>Your turn · swap ' + g.pass + ' of 2</b><small id="mm-ev">' + (ui.peek ? '👁 Tap a 💼 / 🗑 card to look' : say || 'Tap a card, then ⇄ Swap') + '</small></div>'
            + '<span class="mm-sec' + (ui.left <= 5 ? ' low' : '') + '" id="mm-sec">' + ui.left + '</span><i class="mm-bar"><i id="mm-bar" style="width:' + Math.round(100 * ui.left / TURN) + '%"></i></i></div>';
    }
    function fence(open) {
        return '<div class="mm-fence"><div class="grp"><span class="mm-lab">💼 ' + (open ? 'BUYER BOUGHT' : 'BUYER WANTS') + '</span><div>' + [0, 1, 2].map(function (i) { return open ? face(g.at['f' + i]) : slot('f' + i); }).join('') + '</div></div>'
            + '<span class="sep"></span><div class="grp bin"><span class="mm-lab">🗑 BIN</span><div>' + (open ? face(g.at.b) : slot('b')) + '</div></div></div>';
    }

    // ---- screens ---------------------------------------------------------------------------------------------------------------
    function lobbyHtml() {
        var seats = '<span class="mm-grp" role="group" aria-label="Players"><span class="mm-lbl" title="Players">👥</span>' + [4, 5, 6, 7].map(function (n) { return '<button type="button" id="mm-n' + n + '" class="' + (cfg.n === n ? 'on' : '') + '" aria-pressed="' + (cfg.n === n) + '" title="You + 🤖 ' + (n - 1) + '" onclick="MM.set(\'n\',' + n + ')">' + n + '</button>'; }).join('') + '</span>';
        var lv = '<span class="mm-grp" role="group" aria-label="Bot level"><span class="mm-lbl" title="Bot level">🤖</span>' + [1, 2, 3].map(function (n) { return '<button type="button" id="mm-lv' + n + '" class="' + (cfg.lv === n ? 'on' : '') + '" aria-pressed="' + (cfg.lv === n) + '" title="Level ' + n + '" onclick="MM.set(\'lv\',' + n + ')">' + '🥄'.repeat(n) + '</button>'; }).join('') + '</span>';
        var mode = window.MMOnline ? '<div class="mm-mode" role="group" aria-label="Mode">' + [[0, '🤖 Practice'], [1, '🌐 Friends']].map(function (k) { var on = !!k[0] === multi; return '<button type="button" id="mm-mode-' + k[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="MM.online(' + k[0] + ')">' + k[1] + '</button>'; }).join('') + '</div>' : '';
        var head = '<div class="mm">' + top('🌙 ' + NAME) + (window.GameTop ? GameTop.line('midnight', true) : '')   // V101.523 🏆 Top 5: wins vs 🧠 Hard or in a room
            + '<div class="mm-note" title="⇄ สลับไพ่คว่ำ 2 ครั้ง → ให้ตรงกับที่ 💼 นายหน้ารับซื้อ · 3 รอบ&#10;⇄ 카드를 두 번 바꾸고 → 💼 장물아비가 사는 것과 맞추기 · 3라운드">⇄ swap twice → match the 💼 Buyer · 3 heists</div>'
            + mode;
        if (multi && window.MMOnline) return head + '<div class="mm-note" id="mm-key" title="3–9 คน · ไม่ครบ 4 เติม 🤖 · สลับแต่ละครั้งมีเวลา ' + TURN + ' วินาที&#10;3–9명 · 4명이 안 되면 🤖 · 교환마다 ' + TURN + '초">👥 3–9 · 🤖 fill to 4 · ⏱ ' + TURN + ' s a swap</div>' + MMOnline.lobbyHtml() + '</div>';
        return head + '<div class="mm-rail">' + seats + lv + '</div>'
            + '<button type="button" class="mm-go" id="mm-pod" style="background:#fff;color:#0f172a;border:2px solid #e2e8f0;font-size:.9em" onclick="MM.pod()" title="ฟังพอดแคสต์ของเกมนี้ 5 นาที&#10;이 게임의 5분 팟캐스트 듣기 (태국어)">' + podLabel() + '</button>'
            + '<div class="mm-note" id="mm-clock" title="สลับแต่ละครั้งมีเวลา ' + TURN + ' วินาที · หมดเวลาระบบสลับให้: ไพ่ที่แตะไว้ ถ้ายังไม่ได้แตะคือถัง&#10;교환마다 ' + TURN + '초 · 시간이 끝나면 자동 교환: 고른 카드, 없으면 휴지통">⏱ ' + TURN + ' s a swap · time out = auto swap</div>'
            + '<button type="button" class="mm-go" id="mm-start" onclick="MM.start()">▸ Start</button></div>';
    }
    function playHtml() {
        var t = R().turn(g), my = t === 0, others = [], i, mine = g.at.p0, mate = g.partner[0];
        for (i = 1; i < g.n; i++) others.push(i);
        var go = !my ? '<button type="button" class="mm-go wait" id="mm-swap" disabled>… ' + nm(t) + '</button>'
            : ui.peek ? '<button type="button" class="mm-go alt" id="mm-swap" onclick="MM.peek()">👁 Tap a 💼 / 🗑 card · ✕</button>'
            : '<button type="button" class="mm-go' + (!ui.sel && tracked() ? ' trk' : '') + '" id="mm-swap"' + (ui.sel && !ui.busy ? '' : ' disabled') + (!ui.sel && tracked() ? ' title="' + TRK + '"' : '') + ' onclick="MM.swap()">' + (ui.sel ? '⇄ Swap with ' + lab(ui.sel) : tracked() ? '📡 Tap a player · not 💼 / 🗑' : '👆 Tap a card') + '</button>';
        return '<div class="mm mm-play">' + top('🌙 ' + NAME, '<span class="mm-pill" id="mm-heist" title="รอบปล้นที่ ' + g.heist + ' จาก ' + g.heists + '">Heist ' + g.heist + '/' + g.heists + '</span>') + strip()   // V101.475 owner "Midnight Market หรือ Heist เกมเดียวกัน?": the game name stays in the head — Heist n/3 is the round counter, now a pill
            + '<div class="mm-felt">' + fence(false) + '<div class="mm-seats' + (others.length >= 7 ? ' mm-crowd' : '') + '" style="grid-template-columns:repeat(' + others.length + ',minmax(0,1fr))">'
            + others.map(function (s) { var note = moved(s), bud = s === mate; return '<div class="mm-seat' + (t === s ? ' turn' : '') + (bud ? ' bud' : '') + '" id="mm-seat-' + s + '">' + slot('p' + s, av(s, 18), bud) + '<span class="nm">' + nm(s) + '</span><small class="' + (note === '↔ You' ? 'y' : '') + '">' + note + '</small></div>'; }).join('') + '</div></div>'
            + guide() + (ui.msg ? '<div class="mm-err" id="mm-msg">' + esc(ui.msg) + '</div>' : '')
            + '<div class="mm-me"><span id="mm-mine" class="mm-mine' + (ui.hit && (ui.hit[0] === 'p0' || ui.hit[1] === 'p0') ? ' hit' : '') + '"><span class="mm-cap">YOU</span>' + face(mine, 'big') + '</span><div class="t">' + sumLine()
            + '<button type="button" class="mm-chip' + (ui.peek ? ' on' : '') + '" id="mm-peek"' + (my && g.players[0].peek > 0 ? '' : ' disabled') + ' onclick="MM.peek()" title="Look at one 💼 / 🗑 card · once a game&#10;แอบดูไพ่ของนายหน้าหรือถัง 1 ใบ · เกมละ 1 ครั้ง&#10;💼 / 🗑 카드 한 장 보기 · 게임당 1번" aria-pressed="' + !!ui.peek + '">👁 Peek · ' + g.players[0].peek + '</button>'
            + '</div></div>' + go + '</div>';
    }
    function showHtml() {
        var order = g.players.map(function (p, i) { return i; }).sort(function (x, y) { return g.res[y].sum - g.res[x].sum || x - y; });
        return '<div class="mm mm-show">' + top('🌙 ' + NAME, '<span class="mm-pill" id="mm-heist">📊 Heist ' + g.heist + '/' + g.heists + '</span>' + coachBtn()) + '<div class="mm-felt">' + fence(true) + '</div>'
            + '<div class="mm-rows" id="mm-res">' + order.map(function (s) {
                var r = g.res[s], c = r.card, bits = [];
                if (c.k !== 'T') bits.push(r.mult ? KIND[c.k][0] + ' ×' + r.mult : 'no buyer'); else if (g.heist < g.heists && g.next === s) bits.push('starts next');
                if (r.bonus) { if (c.k !== 'T' && !r.mult) bits.pop(); bits.push('+' + r.bonus + ' 📡'); }
                var note = bits.join(' · ');
                return '<div class="mm-row' + (s === 0 ? ' me' : s === g.partner[0] ? ' bud' : '') + '">' + av(s, 24) + '<span class="nm">' + who(s) + (g.heist > 1 ? ' <small>⭐ ' + num(g.players[s].total) + '</small>' : '') + '</span><small>' + note + '</small>' + face(c, 'sm') + '<b class="p ' + (r.sum > 0 ? 'g' : r.sum < 0 ? 'r' : '') + '">' + (r.sum > 0 ? '+' : '') + num(r.sum) + '</b></div>';
            }).join('') + '</div>'
            + sumLine('so far') + coach() + (net() && !net().host() ? '<button type="button" class="mm-go wait" id="mm-next" disabled>⏳ Host · <span id="mm-sec">' + ui.left + '</span></button></div>'
                : '<button type="button" class="mm-go" id="mm-next"' + (ui.busy ? ' disabled' : '') + ' onclick="MM.next()">' + (g.heist < g.heists ? '▸ Heist ' + (g.heist + 1) : '▸ Result') + '</button></div>');
    }
    // V101.432 🧭 Coach (owner pick A): why my points, what others could know, one tip — MidnightCoach reads the revealed heist, no AI.
    // Open by default for the first 2 heists this device sees, then folded; a tap on the head opens / folds it and the choice is kept.
    var coachSeen = {};
    var coachFit = false;   // an open-by-default panel that did not fit folded itself (this heist only)
    function coachChosen() { var v = get('mmCoachOpen'); return v === '1' || v === '0' ? v : null; }
    function coachOpen() { var v = coachChosen(); if (v) return v === '1'; return !coachFit && (+get('mmCoachN') || 0) <= 2; }
    function coachBtn() {
        if (!window.MidnightCoach || demo) return '';
        var id = (ui && ui.id || '') + ':' + g.heist; if (!coachSeen[id]) { coachSeen[id] = 1; put('mmCoachN', String((+get('mmCoachN') || 0) + 1)); }   // count the heist before the toggle is drawn
        var open = coachOpen();
        return '<button type="button" class="mm-x mm-ch' + (open ? ' on' : '') + '" id="mm-coach-head" aria-expanded="' + open + '" aria-controls="mm-coach" onclick="MM.coach()" title="Coach · why your points, who could know what, a tip&#10;โค้ช · ทำไมได้แต้มนี้ ใครรู้อะไร และเคล็ดลับ&#10;코치 · 점수 이유, 누가 무엇을 알았나, 팁" aria-label="Coach">🧭</button>';
    }
    function coach() {
        var C = window.MidnightCoach; if (!C || demo) return '';
        var L = C.lines(g, function (s) { return s === 0 ? 'You' : g.players[s].name; }); if (!L.length) return '';
        if (!coachOpen()) return '';
        var ic = { score: '⭐', buddy: '🤝', know: '👁', tip: '💡' };
        return '<div class="mm-coach open" id="mm-coach"><ul id="mm-coach-lines" aria-label="Coach">' + L.map(function (l) { return '<li class="' + l.k + '" title="' + esc(l.th) + '&#10;' + esc(l.ko) + '"><i aria-hidden="true">' + ic[l.k] + '</i>' + esc(l.en) + '</li>'; }).join('') + '</ul></div>';
    }
    /** a name in a row: You in my colour, my buddy outlined */
    function who(s) { return s === 0 ? '<span class="mm-you">You</span>' : s === g.partner[0] ? '<span class="mm-bud">🤝 ' + nm(s) + '</span>' : nm(s); }
    function endHtml() {
        var rk = R().ranking(g), medal = ['🥇', '🥈', '🥉'], place = rk.indexOf(0) + 1;
        return '<div class="mm mm-end">' + top('🌙 Result') + sumLine()
            + '<div class="mm-big" id="mm-final">' + (place === 1 ? '🏆 You win' : '#' + place + ' of ' + g.n + ' · 🏆 ' + nm(rk[0])) + '</div>'
            + '<div class="mm-note">final = your total × your buddy\'s total</div>'
            + '<div class="mm-rows" id="mm-rank">' + rk.map(function (s, i) {
                var b = g.partner[s], f = g.final[s];
                return '<div class="mm-row' + (s === 0 ? ' me' : s === g.partner[0] ? ' bud' : '') + '"><b class="rk">' + (medal[i] || i + 1) + '</b>' + av(s, 24) + '<span class="nm">' + who(s) + '</span><small>' + num(g.players[s].total) + ' × ' + av(b, 16) + ' ' + num(g.players[b].total) + '</small><b class="p ' + (f > 0 ? 'g' : f < 0 ? 'r' : '') + '">' + num(f) + '</b></div>';
            }).join('') + '</div>'
            + (net() ? '<button type="button" class="mm-go" id="mm-rooms" onclick="MMOnline.leave()">⬅ Rooms</button></div>'
                : '<button type="button" class="mm-go" id="mm-again" onclick="MM.start()">↻ Again</button><button type="button" class="mm-x" style="align-self:center" onclick="MM.lobby()">⬅ Players</button></div>');
    }

    var CSS = '#mmModal .mm-coach{border:1px solid #e2e8f0;border-radius:12px;background:#fff;padding:6px 8px 0}#mmModal .mm-x.mm-ch{color:#334155;padding:2px 2px;min-width:30px;flex:none;border-radius:999px}#mmModal .mm-ch i{font-style:normal;font-size:.8em;margin-left:2px}#mmModal .mm-x.mm-ch.on{background:#ede9fe;border-color:#c4b5fd;color:#5b21b6}'
        + '#mmModal .mm-coach ul{list-style:none;margin:0 0 6px;padding:0;display:flex;flex-direction:column;gap:4px}#mmModal .mm-coach li{display:flex;gap:6px;font-size:.8em;line-height:1.35;color:#334155;text-align:left}#mmModal .mm-coach li i{font-style:normal;flex:none}#mmModal .mm-coach li.tip{color:#6d28d9;font-weight:700}'
        + '#mmModal .modal-content{max-width:440px;padding:12px;border-radius:20px;background:#fffdf8;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px)}'
        + '#mmModal .mm{display:flex;flex-direction:column;gap:8px;color:#0f172a}#mmModal button{font-family:inherit;width:auto;min-height:0;margin:0;box-shadow:none;cursor:pointer}'
        + '#mmModal .mm-top{display:flex;align-items:center;gap:6px}#mmModal .mm-top h3{margin:0;font-size:1.05em;color:#0f172a;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#mmModal .mm-pill{border:1px solid #e2e8f0;border-radius:999px;padding:3px 9px;font-size:.82em;font-weight:900;white-space:nowrap;background:#fff}'
        + '#mmModal .mm-x{background:none;border:0;font-size:1.15em;color:#94a3b8;padding:2px 4px;min-width:32px;min-height:32px}'
        + '#mmModal .mm-av{border-radius:50%;background:#e2e8f0;display:inline-flex;align-items:center;justify-content:center;flex:none;overflow:hidden;font-weight:900;font-size:.8em;color:#334155}'
        + '#mmModal .mm-strip{display:flex;align-items:center;gap:6px;font-size:.84em;font-weight:900;color:#334155}#mmModal .mm-strip .q{display:flex;gap:3px;flex:1;align-items:center;min-width:0}'
        + '#mmModal .mm-strip .w{border-radius:50%;padding:2px;border:2px solid transparent;display:inline-flex}#mmModal .mm-strip .w.on{border-color:#f59e0b;box-shadow:0 0 0 2px #fef3c7}#mmModal .mm-strip .w.dn{opacity:.35}'
        + '#mmModal .mm-card{width:44px;max-width:100%;aspect-ratio:11/15;border-radius:9px;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;position:relative;flex:none;box-sizing:border-box;padding:0}'
        + '#mmModal .mm-card.back{background:repeating-linear-gradient(45deg,#1e293b 0 6px,#26344b 6px 12px);border:2px solid #475569}#mmModal .mm-card.back svg{width:60%;height:auto}'
        + '#mmModal .mm-card.back.off{opacity:.38}#mmModal .mm-card.back:disabled{cursor:default}#mmModal .mm-card.sel{border-color:#facc15;box-shadow:0 0 0 3px rgba(250,204,21,.45)}#mmModal .mm-card.hit{border-color:#38bdf8}'
        + '#mmModal .mm-kn{position:absolute;right:-5px;top:-7px;font-style:normal;font-size:10px;line-height:1.3;border-radius:999px;padding:0 4px;font-weight:900;border:1px solid #0f172a;white-space:nowrap}'
        + '#mmModal .mm-card.up em{font-style:normal;font-size:19px;line-height:1}#mmModal .mm-card.up b{font-size:18px;line-height:1.1}'
        + '#mmModal .mm-card.big{width:60px;border-radius:12px}#mmModal .mm-card.big em{font-size:27px}#mmModal .mm-card.big b{font-size:25px}#mmModal .mm-card.sm{width:32px;border-radius:7px}#mmModal .mm-card.sm em{font-size:14px}#mmModal .mm-card.sm b{font-size:13px}'
        + '#mmModal #mm-mine.hit .mm-card{box-shadow:0 0 0 3px #38bdf8}'
        + '#mmModal .mm-felt{background:#0f172a;border-radius:16px;padding:10px 8px;color:#e2e8f0;display:flex;flex-direction:column;gap:10px}#mmModal .mm-lab{font-size:.7em;font-weight:900;color:#94a3b8;letter-spacing:.02em;white-space:nowrap}'
        + '#mmModal .mm-fence{display:flex;align-items:flex-end;gap:6px;justify-content:center}#mmModal .mm-fence .grp{display:flex;flex-direction:column;align-items:center;gap:6px}#mmModal .mm-fence .grp>div{display:flex;gap:6px}#mmModal .mm-fence .sep{width:1px;align-self:stretch;background:#334155;margin:0 4px}'
        + '#mmModal .mm-seats{display:grid;gap:4px}#mmModal .mm-seat{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:.68em;font-weight:800;color:#e2e8f0;min-width:0;border-radius:10px;padding:6px 0 2px}'
        + '#mmModal .mm-seat.turn{background:#1e293b;box-shadow:0 0 0 1px #f59e0b}#mmModal .mm-seat .nm{margin-top:8px;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#mmModal .mm-card .fc{position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);display:inline-flex;border:2px solid #0f172a;border-radius:50%}'
        + '#mmModal .mm-seat small{font-size:.92em;color:#fbbf24;min-height:1.3em;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'
        + '#mmModal .mm-ev{font-size:.8em;font-weight:800;color:#475569;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#mmModal .mm-me{display:flex;gap:10px;align-items:center}#mmModal .mm-me .t{flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0}'
        + '#mmModal .mm-chip{border:1px solid #e2e8f0;border-radius:999px;padding:4px 10px;font-size:.84em;font-weight:900;background:#fff;color:#0f172a;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;min-height:32px}'
        + '#mmModal button.mm-chip{min-height:36px}#mmModal .mm-chip.on{border-color:#f59e0b;background:#fffbeb}#mmModal .mm-chip:disabled{opacity:.4;cursor:default}'
        + '#mmModal .mm-go{background:#0f172a;color:#facc15;border:0;border-radius:14px;padding:11px 16px;font-weight:900;font-size:1.05em;min-height:48px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#mmModal .mm-go.trk{font-size:.9em;padding-left:10px;padding-right:10px}'
        + '#mmModal .mm-go.alt{background:#fffbeb;color:#92400e;border:2px solid #fcd34d}#mmModal .mm-go:disabled{background:#e2e8f0;color:#64748b;cursor:default}'
        + '#mmModal .mm-note{font-size:.82em;color:#64748b;text-align:center;font-weight:700}'
        + '#mmModal .mm-rail{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#mmModal .mm-grp{display:inline-flex;align-items:center;gap:4px}#mmModal .mm-lbl{font-size:1.05em}'
        + '#mmModal .mm-grp button{border:2px solid #e2e8f0;border-radius:12px;background:#fff;min-width:40px;min-height:40px;padding:4px 8px;font-weight:900;font-size:.95em;color:#0f172a}#mmModal .mm-grp button.on{border-color:#0f172a;background:#fef9c3}'
        + '#mmModal .mm-rows{display:flex;flex-direction:column;gap:4px}#mmModal .mm-row{display:flex;align-items:center;gap:8px;padding:5px 9px;border-radius:12px;background:#f8fafc;font-size:.88em;font-weight:800;text-align:left}#mmModal .mm-row.me{background:#ccfbf1;box-shadow:inset 4px 0 0 #0d9488}#mmModal .mm-row.bud{background:#f0fdfa;box-shadow:inset 0 0 0 2px #5eead4}'
        + '#mmModal .mm-row .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mmModal .mm-row small{color:#64748b;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:3px}'
        + '#mmModal .mm-row .nm small{display:inline;font-size:.85em}#mmModal .mm-row b.p{min-width:34px;text-align:right}#mmModal .mm-row b.p.g{color:#15803d}#mmModal .mm-row b.p.r{color:#b91c1c}#mmModal .mm-row b.rk{min-width:20px;text-align:center}'
        + '#mmModal .mm-big{font-size:1.5em;font-weight:900;text-align:center}'
        + '#mmModal .mm-mode{display:flex;gap:6px;justify-content:center}#mmModal .mm-mode button{border:1px solid #cbd5e1;border-radius:999px;padding:6px 12px;font-size:.85em;font-weight:800;color:#0f172a;background:#fff;min-height:36px}#mmModal .mm-mode .on{background:#0f172a;border-color:#0f172a;color:#facc15}'
        + '#mmModal .mm-err{color:#b91c1c;font-weight:800;text-align:center;font-size:.85em}#mmModal .mm-sec.wait{color:#64748b}'
        /* V101.403 you (teal, solid) + your buddy (the same hue, outlined), the turn box, the sum, 💼 / dashed 🗑 */
        + '#mmModal .mm-you{background:#0d9488;color:#fff;border-radius:999px;padding:2px 8px;font-weight:900;display:inline-flex;align-items:center;gap:3px;white-space:nowrap}'
        + '#mmModal .mm-bud{color:#0f766e;border:2px solid #0d9488;border-radius:999px;padding:0 6px;font-weight:900;background:#f0fdfa;display:inline-flex;align-items:center;gap:3px;white-space:nowrap}'
        + '#mmModal .mm-strip .w.me{border-color:#0d9488;background:#0d9488;border-radius:999px;padding:2px 8px 2px 2px;align-items:center;gap:4px;color:#fff;font-size:.86em}#mmModal .mm-strip .w.me.on{box-shadow:0 0 0 3px #fcd34d}#mmModal .mm-strip .w.me.dn{opacity:.55}'
        + '#mmModal .mm-seat.bud .mm-card{border-color:#5eead4;box-shadow:0 0 0 2px rgba(94,234,212,.35)}#mmModal .mm-seat.bud .mm-card.hit{border-color:#38bdf8}#mmModal .mm-seat.bud .mm-card.sel{border-color:#facc15;box-shadow:0 0 0 3px rgba(250,204,21,.45)}'
        + '#mmModal .mm-seat.bud .nm{color:#042f2e;background:#5eead4;border-radius:999px;padding:0 4px;line-height:1.45;font-weight:900;overflow:visible;max-width:none}#mmModal .mm-seats.mm-crowd .mm-seat.bud .nm{overflow:hidden;max-width:100%;text-overflow:ellipsis}#mmModal .mm-seat small.y{color:#5eead4}'
        + '#mmModal .mm-hand{position:absolute;left:-6px;top:-8px;font-style:normal;font-size:11px;line-height:1.35;background:#5eead4;border-radius:999px;padding:0 4px;border:1px solid #0f172a}'
        + '#mmModal .mm-fence .bin .mm-lab{color:#fca5a5}#mmModal .mm-fence .bin .mm-card.back{border-style:dashed;border-color:#f87171}#mmModal .mm-fence .bin .mm-card.back.sel{border-style:solid;border-color:#facc15}#mmModal .mm-fence .bin .mm-card.up{outline:2px dashed #f87171;outline-offset:-2px}'
        + '#mmModal .mm-guide{position:relative;display:flex;align-items:center;gap:8px;border-radius:12px;padding:6px 10px 9px;overflow:hidden;text-align:left;background:#f0fdfa;border:2px solid #0d9488}#mmModal .mm-guide.wait{background:#f8fafc;border:1px solid #e2e8f0;padding:6px 10px}'
        + '#mmModal .mm-guide>div{flex:1;min-width:0}#mmModal .mm-guide b{display:block;font-size:.95em;color:#115e59}#mmModal .mm-guide.wait b{color:#334155}#mmModal .mm-guide small{display:block;font-size:.74em;font-weight:700;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#mmModal .mm-sec{font-weight:900;font-size:1.25em;color:#b45309;font-variant-numeric:tabular-nums}#mmModal .mm-sec.low{color:#dc2626}#mmModal .mm-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:#fde68a}#mmModal .mm-bar i{display:block;height:100%;background:#f59e0b}'
        + '#mmModal .mm-sum{display:flex;align-items:center;gap:4px;font-size:.78em;font-weight:900;flex-wrap:wrap}#mmModal .mm>.mm-sum{justify-content:center}#mmModal .mm-sum .mm-you,#mmModal .mm-sum .mm-bud{min-height:26px}'
        + '#mmModal .mm-sum .eq{background:#0f172a;color:#facc15;border-radius:10px;padding:2px 8px;min-height:26px;display:inline-flex;align-items:center}#mmModal .mm-sum .op{color:#64748b}'
        + '#mmModal .mm-mine{display:flex;flex-direction:column;align-items:center;gap:2px}#mmModal .mm-mine .mm-card{box-shadow:0 0 0 3px #0d9488}#mmModal .mm-cap{font-size:.66em;font-weight:900;color:#0f766e;letter-spacing:.04em}'
        + '#mmModal .mm-many{gap:4px}#mmModal .mm-many .q{gap:2px}#mmModal .mm-many .w{padding:1px;border-width:1px}#mmModal .mm-many .w .mm-av{width:20px!important;height:20px!important}#mmModal .mm-many .w .mm-av svg{width:18px;height:18px}#mmModal .mm-many .w.me{padding:2px 7px}#mmModal .mm-many .w.me .mm-av{display:none}'   /* 8–9 seats: smaller faces, my pill is the word only, so the queue stays on one line */
        + '@media (max-width:359px){#mmModal .mm-strip{gap:4px}#mmModal .mm-strip .q{gap:2px}#mmModal .mm-strip .w{padding:1px;border-width:1px}#mmModal .mm-strip .w .mm-av{width:18px!important;height:18px!important}#mmModal .mm-strip .w .mm-av svg{width:16px;height:16px}#mmModal .mm-strip .w.me{padding:1px 6px 1px 1px}#mmModal .mm-seats{gap:2px}#mmModal .mm-seat .nm{font-size:.9em;letter-spacing:-.02em}}'   /* V101.445 "Weasel" fits 7 seats at 320 px */
        + '@media (max-height:620px){#mmModal .mm-play{gap:6px}#mmModal .mm-play .mm-felt{padding:8px 8px 6px;gap:8px}#mmModal .mm-play .mm-card.big{width:48px}#mmModal .mm-play .mm-card.big em{font-size:21px}#mmModal .mm-play .mm-card.big b{font-size:19px}#mmModal .mm-play .mm-go{min-height:44px;padding:8px 16px}#mmModal .mm-play .mm-guide{padding:4px 10px 7px}#mmModal .mm-play button.mm-chip{min-height:30px;padding:2px 10px}}'
        + '@media (max-height:700px){#mmModal .mm-show{gap:6px}#mmModal .mm-show .mm-felt{padding:7px 8px}#mmModal .mm-show .mm-fence .mm-card{width:32px;border-radius:7px}#mmModal .mm-show .mm-fence .mm-card em{font-size:14px}#mmModal .mm-show .mm-fence .mm-card b{font-size:13px}'
        + '#mmModal .mm-show .mm-rows{gap:3px}#mmModal .mm-show .mm-row{padding:2px 9px}#mmModal .mm-show .mm-row .mm-card{width:25px;border-radius:6px}#mmModal .mm-show .mm-row .mm-card em{font-size:11px}#mmModal .mm-show .mm-row .mm-card b{font-size:11px}#mmModal .mm-show .mm-go{min-height:44px;padding:8px 16px}}'
        + '#mmModal .mm-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}#mmModal .mm-rule{display:flex;gap:10px;align-items:center;text-align:left;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:5px 10px}'
        + '#mmModal .mm-rule>i{flex:none;width:24px;height:24px;border-radius:50%;background:#0f172a;color:#facc15;font-style:normal;font-weight:900;font-size:.8em;line-height:24px;text-align:center}#mmModal .mm-rule.now{border-color:#f59e0b;box-shadow:0 0 0 2px #fde68a}'
        + '#mmModal .mm-rule>div{min-width:0;flex:1}#mmModal .mm-rule>div>b{display:block;font-weight:700;font-size:.86em;line-height:1.3;color:#0f172a}#mmModal .mm-rule>div>small{display:block;font-size:.72em;font-weight:600;line-height:1.35;color:#64748b}'
        + '#mmModal .mm-tour .mm-go{position:sticky;bottom:0;box-shadow:0 -6px 0 #fffdf8,0 14px 0 #fffdf8}'
        + '@media (prefers-reduced-motion:reduce){#mmModal *{transition:none!important;animation:none!important}}';
    function root() {
        var m = document.getElementById('mmModal');
        if (!m) {
            if (!document.getElementById('mm-css')) { var st = document.createElement('style'); st.id = 'mm-css'; st.textContent = CSS; document.head.appendChild(st); }
            m = document.createElement('div'); m.id = 'mmModal'; m.className = 'modal lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', NAME);
            m.innerHTML = '<div class="modal-content"><div id="mm-body"></div></div>';
            m.addEventListener('click', function (e) { if (e.target === m) MM.close(); });
            document.body.appendChild(m);
        }
        return m;
    }
    function render() {
        var m = root(), N = tour < 0 ? net() : null, v = N ? N.view() : null;
        if (v && !v.html) { g = v.g; ui = v.ui; }
        document.getElementById('mm-body').innerHTML = tour >= 0 ? tourHtml() : demo ? demo.html() : v && v.html ? v.html : !g ? lobbyHtml() : g.phase === 'end' ? endHtml() : g.phase === 'show' ? showHtml() : playHtml();
        m.style.display = 'flex';
        if (demo && tour < 0 && demo.after) demo.after();
        if (g && g.phase === 'show' && tour < 0 && !demo && !coachChosen() && document.getElementById('mm-coach')) {   // open by default but the result would scroll: fold it
            var mc = m.querySelector('.modal-content');
            if (mc && mc.scrollHeight > mc.clientHeight + 1) { coachFit = true; document.getElementById('mm-body').innerHTML = showHtml(); }
        }
        if (g && g.phase !== 'show') coachFit = false;
        if (g && tour < 0 && !N && !demo && window.GameLog) {
            var end = g.phase === 'end';
            GameLog.see('midnight', { id: ui.id, n: ui.hist.length, done: end, mode: g.n + 'p-l' + cfg.lv, win: end ? (R().ranking(g)[0] === 0 ? 'w' : 'l') : null, score: end ? String(g.final[0]) : '', res: ui.hist });
        }
    }

    // ---- the table: bots swap one by one with a short pause, then it is your turn ----------------------------------------------
    function stop(keepPod) { if (!keepPod) podStop(); clearTimeout(timer); timer = null; clearInterval(clock); clock = null; }
    function after() {   // a swap was made
        var l = g.log[g.log.length - 1]; if (l) ui.hit = ['p' + l.by, l.to];
        if (g.phase === 'show') { ui.hist.push(String(g.res[0].sum)); ui.hit = null; cue('show'); }
        ui.sel = null; ui.peek = false; if (g.phase === 'swap' && R().turn(g) === 0) ui.left = TURN; render(); run();
    }
    // my turn: TURN seconds, one tick a second; only the number and the bar change between renders
    function second() {
        if (!g || tour >= 0 || demo || net() || g.phase !== 'swap' || R().turn(g) !== 0) return;
        ui.left--;
        var e = document.getElementById('mm-sec'), b = document.getElementById('mm-bar');
        if (e) { e.textContent = ui.left; e.classList.toggle('low', ui.left <= 5); } if (b) b.style.width = Math.round(100 * ui.left / TURN) + '%';
        if (ui.left > 0) { if (ui.left <= 5) cue('tick'); return; }
        // time out: the card I tapped; nothing tapped → the Bin; a 📡 in my hand (players only) → a player at random
        var T = R().targets(g, 0), to = ui.sel && T.indexOf(ui.sel) >= 0 ? ui.sel : T.indexOf('b') >= 0 ? 'b' : T[Math.floor(Math.random() * T.length)];
        stop(); R().swap(g, 0, to); ui.auto = g.log.length; cue('no'); after();
    }
    function run() {
        stop(); if (!g || tour >= 0 || demo || net() || g.phase !== 'swap') return;
        var s = R().turn(g); if (s === 0) { clock = setInterval(second, TICK); return; }
        timer = setTimeout(function () {
            timer = null; if (!g || g.phase !== 'swap' || R().turn(g) !== s) return;
            var m = R().botMove(g, s); if (m.peek) R().peek(g, s, m.peek);
            var took = m.to === 'p0' && g.at.p0.k === 'T';
            R().swap(g, s, m.to); cue(took ? 'bonus' : m.to === 'p0' ? 'mine' : 'swap'); after();
        }, STEP);
    }

    window.MM = {
        open: function () {
            stop(true); g = null; root().style.display = 'flex'; music(true);   // the tap that opened the game starts the music · V101.622 a playing podcast goes on
            if (!get('mmAnimSeen') && window.MMAnim) podStop();   // V101.622 …but not over the first-open tutorial's voice
            podPaint();
            if (!get('mmAnimSeen') && window.MMAnim && MMAnim.start()) return;   // V101.445 the first open: the animated tutorial
            if (!get('mmTourSeen')) return MM.tour(); render();
        },
        help: function () { stop(); hush(); if (window.MMAnim && MMAnim.start()) return; MM.tour(); },   // ❓ replays the animated tutorial
        online: function (v) { if (demo && window.MMAnim) MMAnim.stop(true); demo = null; stop(); multi = !!v; g = null; if (!multi && window.MMOnline) MMOnline.close(); render(); },   // V101.404 🤖 │ 🌐
        tour: function () { stop(); tour = 0; render(); },
        tourEnd: function () { hush(); tour = -1; put('mmTourSeen', '1'); if (demo) return render(); render(); run(); },   // 📄 Rules from the tutorial: back to it
        voice: function () { if (tour < 0) return; if (tread >= 0) { hush(); render(); } else say(0); },   // V101.411 🔈 Listen / ⏹ Stop
        sound: function () { put('mmSound', sndOn() ? 'off' : 'on'); music(sndOn()); var x = document.getElementById('mm-snd'); if (x) { x.textContent = sndOn() ? '🔊' : '🔇'; x.setAttribute('aria-pressed', sndOn()); } },
        set: function (k, v) { if (k === 'n' && v >= 4 && v <= 7) { cfg.n = v; put('mmSeats', String(v)); } if (k === 'lv' && v >= 1 && v <= 3) { cfg.lv = v; put('mmLevel', String(v)); } render(); },
        lobby: function () { stop(); g = null; render(); },
        pod: podTap,
        podClose: function () { bar = false; podStop(); podPaint(); },   // V101.622 ✕ on the bottom player
        start: function (seed) {
            stop();
            var PA = window.PixelAvatar, ps = [{ id: 'me', name: (PA && PA.nameOf && PA.nameOf()) || 'You' }];
            for (var i = 1; i < cfg.n; i++) ps.push({ id: 'bot' + i, name: BOTS[i - 1][0], bot: true, level: cfg.lv });
            g = R().create(ps, seed || Math.floor(Math.random() * 2147483647) + 1);
            ui = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), sel: null, peek: false, hit: null, hist: [], left: TURN, auto: -1 };
            render(); run();
        },
        pick: function (key) {
            if (demo) return demo.tap && demo.tap('pick', key);
            if (!g || g.phase !== 'swap' || R().turn(g) !== 0) return;
            var N = net();
            if (ui.peek) { if (N) { if (!R().canPeek(g, 0, key)) return; ui.peek = false; return N.peek(key); } if (!R().peek(g, 0, key)) return; ui.peek = false; cue('peek'); return render(); }
            if (R().targets(g, 0).indexOf(key) < 0) return;
            ui.sel = ui.sel === key ? null : key; render();
        },
        peek: function () { if (demo) return demo.tap && demo.tap('peek'); if (!g || R().turn(g) !== 0 || g.players[0].peek < 1) return; ui.peek = !ui.peek; ui.sel = null; render(); },
        swap: function () { if (demo) return demo.tap && demo.tap('swap'); if (!g || !ui.sel || R().turn(g) !== 0) return; var N = net(); if (N) return N.swap(ui.sel); if (!R().swap(g, 0, ui.sel)) return cue('no'); cue('swap'); after(); },
        coach: function () { put('mmCoachOpen', coachOpen() ? '0' : '1'); render(); },   // V101.432 🧭 open / fold, kept (an explicit "open" may scroll)
        next: function () { if (demo) return demo.tap && demo.tap('next'); if (!g || g.phase !== 'show') return; var N = net(); if (N) return N.next(); R().next(g); ui.hit = null; ui.left = TURN; render(); run(); },
        close: function () { if (window.MMAnim) MMAnim.stop(true); demo = null; stop(); hush(); tour = -1; music(false); if (window.MMOnline) MMOnline.close(); var m = document.getElementById('mmModal'); if (m) m.style.display = 'none'; podPaint(); },   // V101.622 back on the hub: the bottom player shows again if 🎧 started it
        _demo: {   // V101.445 for midnight-anim.js
            set: function (d) { demo = d; if (d) stop(); render(); }, render: function () { render(); }, cue: function (k) { cue(k); }, duck: duck, get: get, put: put,
            view: function (gs, us) { var og = g, ou = ui; g = gs; ui = us; try { return g.phase === 'end' ? endHtml() : g.phase === 'show' ? showHtml() : playHtml(); } finally { g = og; ui = ou; } },
            resume: function () { demo = null; MM.tourEnd(); }   // back to the lobby, or to a heist in progress (its clock goes on)
        },
        _net: { cue: function (k) { cue(k); }, render: function () { render(); }, reset: function () { stop(); g = null; }, TURN: function () { return TURN; } },   // for midnight-online.js
        // for scripts/midnight-qa.cjs
        _music: function () { return { on: !!(bgm && !bgm.paused), vol: bgm ? bgm.volume : 0, loop: !!(bgm && bgm.loop), src: bgm ? bgm.src : '' }; },
        _g: function () { return g; }, _step: function (ms) { STEP = ms; }, _render: function () { render(); }, _clock: function (sec, ms) { TURN = sec; if (ms != null) TICK = ms; if (ui) ui.left = sec; }, _second: function () { second(); }, _left: function () { return ui ? ui.left : -1; }
    };
    window.midnightOpen = function () { MM.open(); };
    window.midnightPodCorner = function () { bar = true; podTap(); };   // V101.622 🎧 on the 🌙 card: play / pause here, the game stays shut
})();
