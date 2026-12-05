/* V101.378 🔢 เลขลับ · โหมดฝึก 🤖 (owner 2026-11-26: game 1 of docs/MIND-GAMES-PLAN.md, inspired by a game-show mechanic, our own name and
   look; picks: the 5th tile in the games row · help levels 🟩 the app crosses out (C1) → ✏️ you cross out (C2) → 📏 the range bar only
   (B) → 🧠 no help, the log only (A) · a ❓ tour read aloud in Thai, mockup-secret-number/). 🤖 thinks of 1–100; each question from the
   menu costs 🎫 1 and is answered truthfully; a wrong guess costs 🎫 1 more. Score = 🎫 used, fewer is better; a best per help level
   (snBest_h<n>); game_plays: game 'secret', mode 'h<n>', win 'w', score = 🎫 (🏆 Top 3 counts 🧠 only). window.SN, window.secretOpen.
   V101.385 refresh (owner 2026-11-27: English first, no tactics, pick B mockup-secret-refresh/): the 🟩 count is a mini bar beside 🎫,
   live cells tinted + framed, ruled-out cells struck + hatched, a wrong guess flashes with one line above the grid, the log shows the
   last 3 (+n more), a question with no number can be asked once (its chip then shows the answer), the same numbered question is
   never charged twice; the end shows 🏅 New best (+ light confetti) and 📤 Share, and no longer says how to play well.
   V101.465 (plan "ทุกเกมมีสอนเล่นแบบ step by step", script approved by the owner 2026-12-05): the step tutorial secret-anim.js (SNAnim, on
   the shared engine game-tutor.js) paints these same screens through SN._demo — the first open (snAnimSeen) shows it paused on step 1,
   ❓ replays it, its 📄 Rules is the one-page tour above; a 🌐 invite link (?sn=) skips it. While it is open nothing is played or logged. */
(function () {
    'use strict';
    var MAX = 100, rng = Math.random, g = null, help = 1, toast = null, pend = null, cross = false, multi = false, logAll = false;
    var demo = null;   // V101.465 the step tutorial (secret-anim.js) paints the screens from its own state
    var HELP = { 1: ['🟩', 'Auto'], 2: ['✏️', 'Mark'], 3: ['📏', 'Range'], 4: ['🧠', 'None'] };
    // the question menu: [id, chip, needs numbers, test(n, a, b), the asked line]
    var QS = [
        ['gt', '> __?', 1, function (n, a) { return n > a; }, function (a) { return '> ' + a + '?'; }],
        ['even', 'Even?', 0, function (n) { return n % 2 === 0; }, function () { return 'Even?'; }],
        ['div3', '÷3?', 0, function (n) { return n % 3 === 0; }, function () { return '÷3?'; }],
        ['prime', 'Prime?', 0, function (n) { if (n < 2) return false; for (var d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }, function () { return 'Prime?'; }],
        ['unit', 'Ends in __?', 1, function (n, a) { return n % 10 === a; }, function (a) { return 'Ends in ' + a + '?'; }],
        ['range', 'In __–__?', 2, function (n, a, b) { return n >= Math.min(a, b) && n <= Math.max(a, b); }, function (a, b) { return 'In ' + Math.min(a, b) + '–' + Math.max(a, b) + '?'; }]
    ];
    /** a log entry for the same question with the same numbers (a range in either order) */
    function asked(id, a, b) { for (var i = 0; g && i < g.log.length; i++) { var L = g.log[i]; if (L.id === id && (id === 'range' ? Math.min(L.a, L.b) === Math.min(a, b) && Math.max(L.a, L.b) === Math.max(a, b) : L.a === a)) return L; } return null; }
    function q(id) { for (var i = 0; i < QS.length; i++) if (QS[i][0] === id) return QS[i]; return null; }
    function get(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
    function set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    /** numbers still possible after every answer (and every wrong guess) */
    function live() {
        var out = [];
        for (var n = 1; n <= MAX; n++) {
            var ok = g.wrong.indexOf(n) < 0;
            for (var i = 0; ok && i < g.log.length; i++) { var L = g.log[i], Q = q(L.id); if (Q[3](n, L.a, L.b) !== L.ans) ok = false; }
            if (ok) out.push(n);
        }
        return out;
    }
    function S(k) { if (sndOn() && window.BWSound && BWSound.on && BWSound.on() && BWSound.play) { try { BWSound.play(k); } catch (e) { } } }   // V101.444 this game's 🔇 silences its blips too

    /* 🎵 V101.444 background music (owner pick: secret-c), the same as Liar's Ledger: only while this window is open (🤖 Practice and
       🌐 Friends rooms alike), low (0.25), ducked to 0.08 while the ❓ voice reads, paused when the page is hidden; it starts from a tap
       (the open / 🔊) because phones and LINE block sound before a gesture. Secret number had no sound switch of its own (its blips
       follow ⚫⚪'s shadowSound), so this adds 🔊 / 🔇 to the header, kept on the phone as snSound = 'off' (like llSound / countSound). */
    var bgm = null, VOL = 0.25, DUCK = 0.08, ducks = 0;
    function sndOn() { try { return localStorage.getItem('snSound') !== 'off'; } catch (e) { return true; } }
    function snd() { return '<button type="button" class="sn-x" id="sn-snd" onclick="SN.sound()" aria-label="Music" aria-pressed="' + sndOn() + '" title="เพลง · 음악">' + (sndOn() ? '🔊' : '🔇') + '</button>'; }
    function shown() { var m = document.getElementById('snModal'); return !!(m && m.style.display === 'flex'); }
    function music(on) {
        if (!on || !sndOn() || !shown() || document.hidden) { if (bgm) { try { bgm.pause(); } catch (e) { } } return; }
        try {
            if (!bgm) { bgm = new Audio('assets/sounds/secret-bgm.mp3'); bgm.loop = true; bgm.preload = 'auto'; }
            bgm.volume = ducks > 0 ? DUCK : VOL;
            var p = bgm.play(); if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }
    function duck(on) { ducks = Math.max(0, ducks + (on ? 1 : -1)); if (bgm) bgm.volume = ducks > 0 ? DUCK : VOL; }
    document.addEventListener('visibilitychange', function () { music(!document.hidden); });

    // ---- ❓ the tour: ONE page (V101.395, owner pick A, mock-secret-tour/): the 5 rules as lines, read aloud one after another
    //      (public/secret-voice/t1…t5.mp3, Paxa foithong, made once); the line being read is framed -----------------------------------
    var tour = -1, aud = null, tread = -1;
    function seen() { try { return !!localStorage.getItem('snTourSeen'); } catch (e) { return true; } }
    /* V101.411 the tour is silent until asked (owner 2026-11-29: "tutorial ไม่ auto play ทันที ให้ user กด หากต้องการฟัง"): 🔈 Listen reads it, ⏹ Stop stops it; nothing is remembered */
    function ear(on) { return '<button type="button" class="sn-x" id="sn-voice" onclick="SN.voice()" aria-label="' + (on ? 'Stop the voice' : 'Listen') + '" aria-pressed="' + !!on + '" title="' + (on ? 'หยุดเสียงบรรยาย · 음성 정지' : 'ฟังเสียงบรรยาย · 음성 듣기') + '" style="width:auto;min-width:0;height:auto;min-height:0;font-size:.78em;font-weight:800;line-height:1.2;padding:5px 10px;border:1px solid currentColor;border-radius:999px;white-space:nowrap;color:inherit;opacity:.85">' + (on ? '⏹ Stop' : '🔈 Listen') + '</button>'; }
    function hush() { if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; duck(false); } tread = -1; }
    function mark(i) { tread = i; var r = document.querySelectorAll('#sn-tour .sn-rule'); for (var k = 0; k < r.length; k++) r[k].classList.toggle('now', k === i); var b = document.getElementById('sn-voice'); if (b) b.outerHTML = ear(i >= 0); }
    function say(i) {   // reads line i, then the next one, to the end
        hush();
        try {
            var a = aud = new Audio('secret-voice/t' + (i + 1) + '.mp3'); mark(i); duck(true);
            a.onended = function () { if (aud !== a) return; aud = null; duck(false); if (tour >= 0 && i < TOUR.length - 1) say(i + 1); else mark(-1); };
            var p = a.play(); if (p && p.catch) p.catch(function () { if (aud === a) { aud = null; duck(false); mark(-1); } /* needs a tap first */ });
        } catch (e) { if (aud) { aud = null; duck(false); } mark(-1); }
    }
    var TOUR = [   // [Thai line (what the voice reads), English line]
        ['🤖 คิดเลขลับไว้ 1 ตัว · ตั้งแต่ 1 ถึง 100', 'The bot keeps a number from 1 to 100.'],
        ['แตะคำถาม เช่น “มากกว่า 50 ?” · 🤖 ตอบจริงเสมอ · ใช้ 🎫 1 ใบ', 'Ask from the menu — always a true answer, 1 🎫.'],
        ['ตารางขีดเลขที่ตัดทิ้งได้ให้ · แตะเลขที่เหลือ = ทาย · ผิดเสีย 🎫 1', 'The board crosses out; tap a number to guess.'],
        ['ใช้ 🎫 น้อยสุด = เก่งสุด · อยากยากขึ้น: ✏️ ขีดเอง · 📏 · 🧠', 'Fewest 🎫 wins · harder: cross out yourself, or no help.'],
        // V101.380 🌐 หลายคน (secret-online.js)
        ['🌐 เล่นกับเพื่อน: ทุกคนมีเลขลับ · ตาคุณถาม 1 คน 1 ข้อ · คำตอบเห็นคนเดียว · ทายถูก ⭐ +3 · เพื่อนออก', 'With friends: ask one, only you see the answer; a right guess ⭐ +3.']
    ];
    function tourHtml() {
        return '<div class="sn sn-tour" id="sn-tour"><div class="sn-top"><h3 title="How to play · วิธีเล่น · 게임 방법">🔢 Secret number</h3>'
            + ear(tread >= 0)
            + '<button type="button" class="sn-x" onclick="SN.tourEnd()" aria-label="Close the tour">✕</button></div>'
            + '<ol class="sn-rules" id="sn-tcap">' + TOUR.map(function (s, i) { return '<li class="sn-rule' + (i === tread ? ' now' : '') + '"><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + s[1] + '</b><small>' + s[0] + '</small></div></li>'; }).join('') + '</ol>'   // V101.385 English first; the small Thai line is what the voice reads
            + '<button type="button" class="sn-go" id="sn-tnext" onclick="SN.tourEnd()">▸ Start</button></div>';
    }

    // ---- drawing -----------------------------------------------------------------------------------------------------------------
    var CSS = '#snModal .modal-content{max-width:420px;padding:14px;border-radius:20px}'
        + '#snModal .sn{display:flex;flex-direction:column;gap:9px;color:#0f172a}#snModal button{font-family:inherit;width:auto;min-height:0;margin:0;box-shadow:none;cursor:pointer}'
        + '#snModal .sn-top{display:flex;align-items:center;gap:6px}#snModal .sn-top h3{margin:0;font-size:1.1em;color:#0f766e;flex:1;white-space:nowrap}'
        + '#snModal .sn-pill{border:1px solid #e2e8f0;border-radius:999px;padding:3px 10px;font-size:.8em;font-weight:800;white-space:nowrap}'
        + '#snModal .sn-x{background:none;border:0;font-size:1.15em;color:#94a3b8;padding:2px 4px}'
        + '#snModal .sn-chips,#snModal .sn-lvs{display:flex;flex-wrap:wrap;gap:6px}#snModal .sn-chips button,#snModal .sn-lvs button,#snModal .sn-lvs span{border:1px solid #99f6e4;border-radius:999px;padding:6px 11px;font-size:.82em;font-weight:800;color:#115e59;background:#f0fdfa}'
        + '#snModal .sn-chips button.on,#snModal .sn-lvs .on{background:#0d9488;color:#fff;border-color:#0d9488}'
        + '#snModal .sn-row{display:flex;gap:8px;align-items:center}#snModal .sn-row input{width:64px;font-size:16px;font-weight:900;text-align:center;border:2px solid #99f6e4;border-radius:12px;padding:8px 4px;color:#0f766e}'
        + '#snModal .sn-go{background:#0d9488;color:#fff;border:0;border-radius:14px;padding:11px 16px;font-weight:900;font-size:1em}#snModal .sn-go.alt{background:#fff;color:#0f766e;border:2px solid #0d9488}#snModal .sn-go:disabled{opacity:.45}'
        + '#snModal .sn-log{display:flex;flex-direction:column;gap:4px;font-size:.85em;max-height:150px;overflow:auto}#snModal .sn-log div{display:flex;justify-content:space-between;align-items:center;background:#f8fafc;border-radius:10px;padding:5px 9px}'
        + '#snModal .yes{color:#15803d}#snModal .no{color:#b91c1c}'
        + '#snModal .sn-grid{display:grid;grid-template-columns:repeat(10,1fr);gap:2px}#snModal .sn-grid button,#snModal .sn-grid span{font-size:.72em;text-align:center;padding:5px 0;border-radius:5px;background:#f0fdfa;color:#115e59;font-weight:800;border:0}'
        + '#snModal .sn-grid .out{background:#f1f5f9 repeating-linear-gradient(135deg,transparent 0 4px,#e2e8f0 4px 5px);color:#cbd5e1;text-decoration:line-through;font-weight:500}#snModal .sn-grid .bad{background:#fee2e2;color:#b91c1c}'
        + '#snModal #sn-grid button:not(.out){background:#ccfbf1;box-shadow:inset 0 0 0 1px #5eead4}#snModal .sn-grid .flash{animation:snFlash .5s 2}@keyframes snFlash{50%{background:#fca5a5}}'
        + '#snModal .sn-chips button.done{opacity:.55;background:#f8fafc;border-color:#e2e8f0}#snModal .sn-left{display:inline-flex;align-items:center;gap:4px}#snModal .sn-left i{width:34px;height:6px;border-radius:9px;background:#e2e8f0;display:block;overflow:hidden}#snModal .sn-left b{display:block;height:6px;background:#14b8a6}'
        + '#snModal .sn-more{background:none;border:0;color:#64748b;font-weight:800;font-size:.75em;align-self:center}#snModal .sn-badge{align-self:center;background:#fef3c7;color:#92400e;border-radius:999px;padding:3px 12px;font-weight:900;font-size:.9em}'
        + '#snModal .sn-conf{position:relative;height:0;pointer-events:none}#snModal .sn-conf i{position:absolute;width:5px;height:9px;border-radius:1px;animation:snFall 1.6s ease-out forwards}@keyframes snFall{from{transform:translateY(-20px) rotate(0)}to{transform:translateY(70px) rotate(300deg);opacity:0}}'
        + '#snModal .sn-top h3{min-width:0;overflow:hidden;text-overflow:ellipsis}@media (max-width:360px){#snModal .sn-left i{width:22px}}'
        + '@media (prefers-reduced-motion:reduce){#snModal .sn-grid .flash,#snModal .sn-conf i{animation:none}#snModal .sn-conf{display:none}}'
        + '#snModal .sn-bar{position:relative;height:30px;border-radius:10px;background:#e2e8f0;overflow:hidden}#snModal .sn-bar i{position:absolute;top:0;bottom:0;background:#5eead4}#snModal .sn-bar b{position:absolute;top:6px;font-size:.75em;color:#134e4a}'
        + '#snModal .sn-note{font-size:.78em;color:#64748b;text-align:center}#snModal .sn-toast{font-size:.85em;font-weight:800;color:#b45309;text-align:center}'
        + '#snModal .sn-big{font-size:2.6em;font-weight:900;color:#0f766e;text-align:center}'
        + '#snModal .sn-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}#snModal .sn-rule{display:flex;gap:10px;align-items:center;text-align:left;background:#f0fdfa;border:1px solid #99f6e4;border-radius:12px;padding:5px 10px}'
        + '#snModal .sn-rule>i{flex:none;width:24px;height:24px;border-radius:50%;background:#0d9488;color:#fff;font-style:normal;font-weight:900;font-size:.8em;line-height:24px;text-align:center}#snModal .sn-rule.now{border-color:#0d9488;box-shadow:0 0 0 2px #99f6e4}'
        + '#snModal .sn-rule b{display:block;font-weight:700;font-size:.86em;line-height:1.3;color:#134e4a}#snModal .sn-rule small{display:block;font-size:.72em;font-weight:600;line-height:1.35;color:#64748b}#snModal .sn-tour .sn-go{position:sticky;bottom:0;box-shadow:0 -6px 0 #fff,0 14px 0 #fff}'   /* ▸ Start stays in sight when a short phone scrolls the lines */
        + '#snModal .sn-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}#snModal .sn-stats div{background:#f0fdfa;border-radius:14px;padding:10px 4px;font-weight:900;font-size:1.2em}#snModal .sn-stats small{display:block;font-size:.6em;color:#0f766e}';
    function root() {
        var m = document.getElementById('snModal');
        if (!m) {
            if (!document.getElementById('sn-css')) { var st = document.createElement('style'); st.id = 'sn-css'; st.textContent = CSS; document.head.appendChild(st); }
            m = document.createElement('div'); m.id = 'snModal'; m.className = 'modal lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Secret number');
            m.innerHTML = '<div class="modal-content"><div id="sn-body"></div></div>';
            m.addEventListener('click', function (e) { if (e.target === m) SN.close(); });
            document.body.appendChild(m);
        }
        return m;
    }
    var X = '<button type="button" class="sn-x" onclick="SN.close()" aria-label="Close">✕</button>';
    var HQ = '<button type="button" class="sn-x" id="sn-help" onclick="SN.howTo()" aria-label="How to play" title="How to play">❓</button>';   // V101.465 ❓ replays the step tutorial (its 📄 Rules = the tour)
    function lobbyHtml() {
        var M = multi && window.SNOnline;   // V101.380
        return '<div class="sn"><div class="sn-top"><h3 title="เลขลับ · 비밀 숫자">🔢 Secret number</h3>' + HQ + snd() + X + '</div>'
            + (window.GameTop ? GameTop.line(M ? 'secretOn' : 'secret') : '') + (window.PixelAvatar ? PixelAvatar.lobbyRow() : '')   // V101.392 🧑‍🎨 my pixel + ✏️
            + (window.SNOnline ? '<div class="sn-lvs" role="group" aria-label="Mode">' + [[0, '🤖 Practice'], [1, '🌐 Friends']].map(function (k) { var on = !!k[0] === !!multi; return '<button type="button" id="sn-mode-' + k[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="SN.multi(' + k[0] + ')">' + k[1] + '</button>'; }).join('') + '</div>' : '')
            + (M ? SNOnline.lobbyHtml() + '</div>' : '<div class="sn-note">🤖 picks 1–100 · 🎫 1 a question · fewest wins</div>'
            + '<div class="sn-lvs" role="group" aria-label="Help">' + [1, 2, 3, 4].map(function (k) { var b = get('snBest_h' + k); return '<button type="button" id="sn-h' + k + '" class="' + (help === k ? 'on' : '') + '" aria-pressed="' + (help === k) + '" onclick="SN.help(' + k + ')">' + HELP[k][0] + ' ' + HELP[k][1] + (b ? ' · ' + b + '🎫' : '') + '</button>'; }).join('') + '</div>'
            + '<button type="button" class="sn-go" id="sn-start" onclick="SN.start()">▸ Start</button></div>');
    }
    function askHtml() {
        var Q = pend ? q(pend) : null, h = '<div class="sn-chips" role="group" aria-label="Questions">' + QS.map(function (x) {
            var d = !x[2] && asked(x[0], 0, 0);   // a question with no number: once, then its chip shows the answer
            return '<button type="button" data-q="' + x[0] + '" class="' + (pend === x[0] ? 'on' : '') + (d ? ' done' : '') + '"' + (d ? ' disabled' : ' onclick="SN.pick(\'' + x[0] + '\')"') + '>' + x[1] + (d ? (d.ans ? ' ✓' : ' ✗') : '') + '</button>';
        }).join('') + '</div>';
        if (Q) {
            h += '<div class="sn-row">' + (Q[2] ? '<input id="sn-a" type="number" inputmode="numeric" min="' + (Q[0] === 'unit' ? 0 : 1) + '" max="' + (Q[0] === 'unit' ? 9 : MAX) + '" placeholder="' + (Q[0] === 'unit' ? '0–9' : '1–100') + '" aria-label="Number">' : '')
                + (Q[2] === 2 ? '<span>–</span><input id="sn-b" type="number" inputmode="numeric" min="1" max="100" placeholder="1–100" aria-label="To">' : '')
                + '<button type="button" class="sn-go" id="sn-ask" onclick="SN.ask()">Ask 🎫</button></div>';
        }
        return h;
    }
    function playHtml() {
        var L = live(), h = '<div class="sn"><div class="sn-top"><h3 title="Secret number">🔢 ' + HELP[help][0] + '</h3>'
            + (help === 1 ? '<span class="sn-pill sn-left" id="sn-left" title="Still possible">' + L.length + ' <i><b style="width:' + L.length + '%"></b></i></span>' : '')
            + '<span class="sn-pill" id="sn-used">🎫 ' + used() + '</span>' + HQ + snd() + X + '</div>';
        if (toast) h += '<div class="sn-toast" id="sn-toast">' + toast + '</div>';
        if (help === 1 || help === 2) {
            h += '<div class="sn-grid" id="sn-grid" title="Tap a number to guess">';
            for (var n = 1; n <= MAX; n++) {
                var out = help === 1 ? L.indexOf(n) < 0 : g.mine.indexOf(n) >= 0, bad = g.wrong.indexOf(n) >= 0;
                h += '<button type="button" data-n="' + n + '" class="' + (bad ? 'out bad' + (n === g.wrong[g.wrong.length - 1] && g.flash ? ' flash' : '') : out ? 'out' : '') + '" onclick="SN.cell(' + n + ')"' + (bad ? ' disabled' : '') + '>' + n + '</button>';
            }
            h += '</div>' + (help === 1 ? ''
                : '<div class="sn-row"><button type="button" class="sn-go' + (cross ? '' : ' alt') + '" id="sn-cross" onclick="SN.mode(1)" aria-pressed="' + cross + '">✏️ Mark</button><button type="button" class="sn-go' + (cross ? ' alt' : '') + '" id="sn-aim" onclick="SN.mode(0)" aria-pressed="' + !cross + '">🎯 Guess</button></div>');
        } else if (help === 3) {
            var lo = L[0], hi = L[L.length - 1];
            h += '<div class="sn-bar" id="sn-bar"><i style="left:' + (lo - 1) + '%;width:' + (hi - lo + 1) + '%"></i><b style="left:6px">1</b><b style="right:6px">100</b></div><div class="sn-note" id="sn-range">' + lo + '–' + hi + '</div>';
        }
        h += askHtml();
        if (help >= 3) h += '<div class="sn-row"><input id="sn-g" type="number" inputmode="numeric" min="1" max="100" placeholder="__" aria-label="Your guess"><button type="button" class="sn-go alt" id="sn-guess" onclick="SN.guessBox()">🎯 Guess</button></div>';
        if (g.log.length) {   // the last 3, the rest one tap away
            var rows = g.log.slice().reverse(), shown = logAll ? rows : rows.slice(0, 3);
            h += '<div class="sn-log" id="sn-log">' + shown.map(function (x, i) { return '<div><span>' + (g.log.length - i) + ' · ' + esc(x.txt) + '</span><b class="' + (x.ans ? 'yes">✓ Yes' : 'no">✗ No') + '</b></div>'; }).join('') + '</div>'
                + (rows.length > 3 ? '<button type="button" class="sn-more" id="sn-more" onclick="SN.more()">' + (logAll ? 'less ▴' : '+' + (rows.length - 3) + ' more ▾') + '</button>' : '');
        }
        return h + '</div>';
    }
    function endHtml() {
        var b = get('snBest_h' + help), nb = g.newBest, sec = Math.round((g.endAt - g.at) / 1000);
        var conf = nb ? '<div class="sn-conf" aria-hidden="true">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<i style="left:' + (6 + i * 8) + '%;top:' + (i * 13 % 30) + 'px;background:' + ['#14b8a6', '#f59e0b', '#a78bfa', '#f43f5e'][i % 4] + ';animation-delay:' + (i % 4) * 0.08 + 's"></i>'; }).join('') + '</div>' : '';
        return '<div class="sn">' + conf + '<div class="sn-top"><h3>🔢 It was ' + g.n + ' · ' + HELP[help][0] + '</h3>' + snd() + X + '</div>'
            + '<div class="sn-big" id="sn-final">🎯 ' + g.n + '</div>'
            + (nb ? '<div class="sn-badge" id="sn-best">🏅 New best · ' + b + ' 🎫</div>' : '<div class="sn-note" id="sn-best">Best ' + b + ' 🎫</div>')   // no tip on how to play (owner: no tactics)
            + '<div class="sn-stats" id="sn-stats"><div>' + used() + '<small>🎫 used</small></div><div>' + g.wrong.length + '<small>wrong</small></div><div>' + Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2) + '<small>time</small></div></div>'
            + (window.GameTop ? GameTop.endBoard('secret') : '')   // V101.427 🏆 All time Top 5 (🧠 games; practice end only)
            + '<div class="sn-row"><button type="button" class="sn-go" style="flex:1" id="sn-again" onclick="SN.start()">↻ Again</button><button type="button" class="sn-go alt" style="flex:1" id="sn-share" onclick="SN.share()">📤 Share</button></div>'
            + '<button type="button" class="sn-x" style="align-self:center" onclick="SN.lobby()">⬅ Change help</button></div>';
    }
    function used() { return g.log.length + g.wrong.length; }
    function render() {
        var m = root(); document.getElementById('sn-body').innerHTML = tour >= 0 ? tourHtml() : demo ? demo.html() : window.SNOnline && SNOnline.active() ? SNOnline.html() : !g ? lobbyHtml() : g.end ? endHtml() : playHtml(); m.style.display = 'flex';
        if (demo && tour < 0 && demo.after) demo.after();   // V101.465 the tutorial's highlights
        if (g && tour < 0 && !demo && window.GameLog) GameLog.see('secret', { id: g.id, n: used(), done: g.end, mode: 'h' + help, win: g.end ? 'w' : null, score: String(used()), res: [] });
    }
    function guess(n) {
        if (!g || g.end) return;
        if (n === g.n) {
            g.end = true; g.endAt = Date.now(); var b = get('snBest_h' + help);
            g.newBest = !b || used() < b; if (g.newBest) set('snBest_h' + help, used()); S('endW');
        } else if (g.wrong.indexOf(n) < 0) { g.wrong.push(n); g.flash = true; toast = '✗ Not ' + n + ' · 🎫 +1'; S('lose'); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { } }
        render(); g.flash = false;
    }

    window.SN = {
        open: function () { g = null; toast = null; root().style.display = 'flex'; music(true); if (window.SNAnim && SNAnim.first()) return; if (!seen()) return SN.tour(); render(); },   // V101.465 the first open: the step tutorial, paused on step 1   // V101.444 the tap that opened it starts the music
        howTo: function () { if (window.SNAnim && SNAnim.start()) return; SN.tour(); },   // V101.465 ❓ replays the step tutorial; without it, the tour
        tour: function () { tour = 0; render(); },
        tourEnd: function () { hush(); tour = -1; try { localStorage.setItem('snTourSeen', '1'); } catch (e) { } render(); },   // demo set: back to the tutorial (its 📄 Rules)
        voice: function () { if (tour < 0) return; if (tread >= 0) { hush(); render(); } else say(0); },   // V101.411 🔈 Listen / ⏹ Stop
        help: function (k) { if (demo) return; help = HELP[k] ? k : 1; render(); },
        multi: function (v) { if (demo) { if (window.SNAnim) SNAnim.stop(true); demo = null; } multi = !!v; g = null; render(); },   // V101.465 a 🌐 invite link (?sn=) skips the tutorial   // V101.380 🤖 │ 🌐
        _render: function () { var m = document.getElementById('snModal'); if (m && m.style.display === 'flex') render(); },
        lobby: function () { if (demo) return; g = null; toast = null; render(); },
        start: function () { if (demo) return; logAll = false; g = { id: Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36), n: 1 + Math.floor(rng() * MAX), log: [], wrong: [], mine: [], end: false, at: Date.now() }; pend = null; cross = false; toast = null; render(); },
        pick: function (id) { if (demo) return demo.tap && demo.tap('pick', id); if (!g || g.end || !q(id)) return; if (!q(id)[2] && asked(id, 0, 0)) { toast = 'Already asked'; return render(); } pend = id; toast = null; render(); var f = document.getElementById('sn-a'); if (f) f.focus(); if (!q(id)[2]) SN.ask(); },
        ask: function () {
            if (demo) return demo.tap && demo.tap('ask', { a: +((document.getElementById('sn-a') || {}).value), b: +((document.getElementById('sn-b') || {}).value) });   // V101.465 ▸ Try it asks on the real screen
            var Q = pend && q(pend); if (!g || g.end || !Q) return;
            var a = Q[2] ? +(document.getElementById('sn-a') || {}).value : 0, b = Q[2] === 2 ? +(document.getElementById('sn-b') || {}).value : 0;
            var lo = Q[0] === 'unit' ? 0 : 1, hi = Q[0] === 'unit' ? 9 : MAX;
            if (Q[2] && !(Number.isInteger(a) && a >= lo && a <= hi && (Q[2] < 2 || (Number.isInteger(b) && b >= 1 && b <= MAX)))) { toast = 'Enter ' + lo + '–' + hi; return render(); }
            if (asked(Q[0], a, b)) { toast = 'Already asked'; return render(); }   // never charge 🎫 for the same question twice
            g.log.push({ id: Q[0], a: a, b: b, ans: !!Q[3](g.n, a, b), txt: Q[4](a, b) }); pend = null; toast = null; S('pick'); render();
        },
        cell: function (n) { if (demo) return demo.tap && demo.tap('cell', n); if (!g || g.end) return; if (help === 2 && cross) { var i = g.mine.indexOf(n); if (i < 0) g.mine.push(n); else g.mine.splice(i, 1); return render(); } guess(n); },
        mode: function (c) { if (demo) return; cross = !!c; render(); },
        guessBox: function () { if (demo) return; var v = +(document.getElementById('sn-g') || {}).value; if (!Number.isInteger(v) || v < 1 || v > MAX) { toast = 'Enter 1–100'; return render(); } guess(v); },
        more: function () { if (demo) return; logAll = !logAll; render(); },
        share: function () {
            if (!g || !g.end) return;
            var text = '🔢 Secret number · got ' + g.n + ' with ' + used() + ' 🎫 (' + HELP[help][0] + ' ' + HELP[help][1] + ')\nhttps://liff.line.me/' + (typeof USER_LIFF_ID !== 'undefined' ? USER_LIFF_ID : '');
            try { if (window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker') && (!liff.isLoggedIn || liff.isLoggedIn())) return liff.shareTargetPicker([{ type: 'text', text: text }]); } catch (e) { }
            try { window.open('https://line.me/R/share?text=' + encodeURIComponent(text), '_blank', 'noopener'); } catch (e) { }
            return text;
        },
        sound: function () { try { localStorage.setItem('snSound', sndOn() ? 'off' : 'on'); } catch (e) { } music(sndOn()); var b = document.querySelectorAll('#sn-snd'); for (var i = 0; i < b.length; i++) { b[i].textContent = sndOn() ? '🔊' : '🔇'; b[i].setAttribute('aria-pressed', sndOn()); } },   // V101.444 🔊 / 🔇 the music, kept
        _snd: snd,   // the same button in a 🌐 room's header (secret-online.js)
        close: function () { if (window.SNAnim) SNAnim.stop(true); demo = null; if (window.SNOnline) SNOnline.close(); hush(); tour = -1; g = null; music(false); var m = document.getElementById('snModal'); if (m) m.style.display = 'none'; },
        _demo: {   // V101.465 for secret-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { demo = d; render(); }, render: function () { render(); }, duck: duck, put: function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } },
            resume: function () { demo = null; render(); },   // back to the lobby
            view: function (s) {   // the real screens drawn from the tutorial's state (the game's own live(), used(), endHtml())
                var og = g, oh = help, om = multi, op = pend, ot = toast, oc = cross, ol = logAll, ob, bk = 'snBest_h' + (s.help || 1);
                g = s.g; help = s.help || 1; multi = false; pend = s.pend || null; toast = s.toast || null; cross = false; logAll = false;
                if (g && g.end && s.best != null) { try { ob = localStorage.getItem(bk); localStorage.setItem(bk, String(s.best)); } catch (e) { } }   // the demo's end shows 🏅, put back below
                try { return g ? (g.end ? endHtml() : playHtml()) : lobbyHtml(); }
                finally { if (g && g.end && s.best != null) { try { ob == null ? localStorage.removeItem(bk) : localStorage.setItem(bk, ob); } catch (e) { } } g = og; help = oh; multi = om; pend = op; toast = ot; cross = oc; logAll = ol; }
            }
        },
        // for scripts/secret-qa.cjs
        _music: function () { return { on: !!(bgm && !bgm.paused), vol: bgm ? bgm.volume : 0, loop: !!(bgm && bgm.loop), src: bgm ? bgm.src : '' }; },
        _g: function () { return g; }, _rng: function (f) { rng = f; }, _live: function () { return live(); }, _qs: QS
    };
    window.secretOpen = function () { SN.open(); };
})();
