// V101.273 Christmas add-on (owner picks 2026-11-06): light snow over the whole page (snow A) + a soft music-box loop (S2, an original tune
// synthesized for this app, assets/sounds/xm-musicbox.mp3). Only while the Christmas theme is on (html.xm: 1–31 Dec Bangkok, or an admin sets it).
// V101.448 (owner 2026-12-03: "เสียง Christmas ให้ปิดไว้ก่อน หาก user ต้องการเปิด ให้ทำเหมือนตอนปิด"): music is OFF by default. Long-press the
// profile photo (0.6 s) to turn it on (it starts at once; later visits start it at the first tap / key) and the same hold turns it off again; a normal tap keeps its job (in LINE it opens the app in the browser). The choice is remembered.
(function () {
    'use strict';
    var KEY = 'xm_music', HOLD = 600, FLAKES = 26;
    var audio = null, started = false, snow = null;
    function on() { return document.documentElement.classList.contains('xm'); }
    // V101.296 (owner): on your own birthday (html.bd-me, birthday.js) the Happy Birthday song plays all day — no Christmas music, no hold here
    function bdMe() { return document.documentElement.classList.contains('bd-me'); }
    function wanted() { try { return localStorage.getItem(KEY) === 'on'; } catch (e) { return false; } }   // V101.448: off unless the user turned it on
    function remember(v) { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { /* storage blocked */ } }
    function toast(t) { if (typeof showToast === 'function') showToast(t); }

    function paintSnow() {
        if (!on()) { if (snow) { snow.remove(); snow = null; } hideHint(); return; }
        if (snow) return;
        snow = document.createElement('div');
        snow.className = 'xm-snow';
        snow.setAttribute('aria-hidden', 'true');
        var html = '';
        for (var i = 0; i < FLAKES; i++) {
            var s = (4 + Math.random() * 5).toFixed(1), d = (7 + Math.random() * 6).toFixed(1);
            html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s + 'px;height:' + s + 'px;--d:' + d + 's;--dl:-' + (Math.random() * d).toFixed(1)
                + 's;--x:' + Math.round(Math.random() * 50 - 25) + 'px;--o:' + (0.55 + Math.random() * 0.4).toFixed(2) + '"></i>';
        }
        snow.innerHTML = html;
        document.body.appendChild(snow);
        snowSync();   // the theme may switch on while a game is open
    }

    function player() {
        if (!audio) { audio = new Audio('assets/sounds/xm-musicbox.mp3'); audio.loop = true; audio.volume = 0.35; audio.preload = 'auto'; }
        return audio;
    }
    // V101.286 (owner): quiet while a quiz is open — #quizModal shown = the music pauses; it comes back when the quiz closes
    // V101.369 (owner: "เสียง theme Christmas ไม่ควรแทรกมาเมื่อกดเกม"): the 4 game popups too — they have their own sounds
    var QUIET = ['quizModal', 'cerealModal', 'wolfModal', 'countModal', 'bwModal', 'snModal', 'r13Modal', 'spModal', 'mmModal', 'sbModal', 'llModal', 'bgrModal', 'hrModal', 'escModal', 'ptModal', 'sgModal', 'mosModal', 'tvModal', 'fhModal', 'karModal', 'snapModal', 'ichModal', 'kidneyModal'];   // V101.574 🫘 · V101.572 🚨 (made on open, removed on close)   // V101.470 📈 · V101.477 ◈ · V101.478 ⛵ · V101.496 🧪   // V101.419 every game (was the first four) · V101.422 🃏 · V101.453 🎲 · V101.454 ♟ · V101.455 🔦 · V101.466 🎪
    function inQuiz() { return QUIET.some(function (id) { var q = document.getElementById(id); return !!(q && getComputedStyle(q).display !== 'none'); }); }
    var quizQuiet = false;
    // V101.377 (owner "หิมะควรหยุดตก ตอนเปิดเกม"): the flakes hide while one of the 4 game popups is open (a quiz keeps its snow)
    var GAMES = ['cerealModal', 'cerealTour', 'wolfModal', 'wolfTour', 'countModal', 'bwModal', 'snModal', 'r13Modal', 'spModal', 'mmModal', 'sbModal', 'llModal', 'bgrModal', 'hrModal', 'escModal', 'ptModal', 'sgModal', 'mosModal', 'tvModal', 'fhModal', 'karModal', 'snapModal', 'ichModal', 'kidneyModal', 'nh-sheet', 'nh-eaaci', 'nx-map', 'dq-sheet'];   // V101.512 🧠 Daily Quiz (owner: "หาก Daily Quiz เปิดอยู่ หิมะควรหยุด") · V101.419 every game + the two tours outside a popup (was the first four) · V101.422 🃏 · V101.453 🎲 · V101.454 ♟ · V101.455 🔦 · V101.466 🎪   // V101.591 (owner Q1-A): the 🩺 NSAID helper, its ⚠️ allergy sheet and the 🧪 7-group map hide the snow too (it floated over them)
    function inGame() { return GAMES.some(function (id) { var q = document.getElementById(id); return !!(q && getComputedStyle(q).display !== 'none'); }); }
    // V101.474 (owner "เส้น theme แดงขาว ควรซ่อนไว้เมื่อเล่นเกม เนื่องจากดึงสายตาพอสมควร"): the same game-open watch also flags
    // <html> with .xm-game — christmas.css hides the fixed candy-cane tape (html.xm body::after) under it and brings it back on close.
    function snowSync() { var g = inGame(); document.documentElement.classList.toggle('xm-game', g); if (snow) snow.style.display = g ? 'none' : ''; }
    function quizSync() {
        snowSync();
        if (!audio) return;
        if (inQuiz()) { if (!audio.paused) { quizQuiet = true; audio.pause(); } }
        else if (quizQuiet) { quizQuiet = false; if (started && wanted() && on() && !bdMe()) audio.play().catch(function () { /* needs a new gesture */ }); }
    }
    function watchQuiz() {
        QUIET.forEach(function (id) {
            var q = document.getElementById(id);
            if (!q || q.dataset.xmWatch) return;
            q.dataset.xmWatch = '1';
            new MutationObserver(quizSync).observe(q, { attributes: true, attributeFilter: ['style', 'class'] });
        });
    }
    // the game popups are added to <body> on their first open: watch them as they arrive (and sync, they open shown)
    new MutationObserver(function () { watchQuiz(); quizSync(); }).observe(document.body || document.documentElement, { childList: true });
    function play() {
        if (!on() || inQuiz() || bdMe()) return;
        var p = player().play(); started = true;
        if (p && p.then) p.then(null, function () { started = false; });
    }
    // V101.276 (owner): how to find the switch — once per device: a ring pulses on the photo and a card points at it. Gone after 6 s, on a tap,
    // or as soon as the photo is held. V101.448: music is off by default, so the hint now says how to turn it ON and shows at the first tap
    // (new key, so devices that saw the old "turn it off" hint see this one once).
    var HINT_KEY = 'xm_hint_on_seen', hintEls = null, hintTimer = 0;
    function hintSeen() { try { return localStorage.getItem(HINT_KEY) === '1'; } catch (e) { return !!hintEls; } }
    function hideHint() { clearTimeout(hintTimer); if (hintEls) { hintEls.forEach(function (el) { el.remove(); }); hintEls = null; } }
    function showHint() {
        if (hintSeen() || hintEls || !on()) return;
        var img = document.getElementById('u-img'); if (!img) return;
        var r = img.getBoundingClientRect(); if (!r.width) return;
        try { localStorage.setItem(HINT_KEY, '1'); } catch (e) { /* storage blocked */ }
        var pulse = document.createElement('div'); pulse.className = 'xm-hint-pulse'; pulse.setAttribute('aria-hidden', 'true');
        pulse.style.cssText = 'left:' + (r.left - 3) + 'px;top:' + (r.top - 3) + 'px;width:' + (r.width + 6) + 'px;height:' + (r.height + 6) + 'px';
        var card = document.createElement('div'); card.className = 'xm-hint lang-no-toggle'; card.setAttribute('role', 'status');
        card.innerHTML = '<span class="ring" aria-hidden="true"></span><span>🎵 Hold your photo to turn the music on</span>';   // owner: English only
        card.style.left = Math.max(8, Math.min(window.innerWidth - 280, r.left - 6)) + 'px'; card.style.top = (r.bottom + 12) + 'px';
        card.style.pointerEvents = 'none';   // V101.448: it now shows at the first tap of every page, so it must never catch the next tap; any tap hides it
        setTimeout(function () { document.addEventListener('pointerdown', hideHint, { capture: true, once: true }); }, 0);
        document.body.appendChild(pulse); document.body.appendChild(card);
        hintEls = [pulse, card];
        hintTimer = setTimeout(hideHint, 6000);
    }
    function pause() { if (audio) audio.pause(); }

    // the first gesture anywhere starts the music (when the user turned it on); while it is off, it shows the hint once instead
    function firstGesture(e) {
        if (started || !on() || inQuiz() || bdMe()) return;
        if (wanted()) play(); else if (!(e && e.target && e.target.id === 'u-img')) showHint();   // a press on the photo may be the hold itself
    }
    // V101.283: also touchend / click — iPhone (and LINE on it) only lets sound start inside those, a touchstart / pointerdown from a finger is refused
    ['pointerdown', 'keydown', 'touchstart', 'touchend', 'click'].forEach(function (t) { document.addEventListener(t, firstGesture, { capture: true, passive: true }); });
    document.addEventListener('visibilitychange', function () {
        if (!audio) return;
        if (document.hidden) audio.pause(); else if (started && wanted() && on() && !inQuiz() && !bdMe()) audio.play().catch(function () { /* needs a new gesture */ });
    });

    // long-press the profile photo = music off / on; the click that follows a long-press is swallowed so LINE does not open the browser
    function bindPhoto() {
        var img = document.getElementById('u-img');
        if (!img || img.dataset.xmHold) return;
        img.dataset.xmHold = '1';
        var timer = 0, held = false;
        function start() {
            if (!on() || bdMe()) return;   // birthday.js owns the hold on your birthday
            held = false; hideHint();
            timer = setTimeout(function () {
                held = true;
                var next = !(wanted() && audio && !audio.paused);
                remember(next);
                if (next) { play(); toast('🎵 Music on · เปิดเพลง'); } else { pause(); toast('🔇 Music off · ปิดเพลง (hold the photo to turn it on)'); }
                if (navigator.vibrate) navigator.vibrate(20);
            }, HOLD);
        }
        function stop() { clearTimeout(timer); }
        img.addEventListener('pointerdown', start);
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { img.addEventListener(t, stop); });
        img.addEventListener('click', function (e) { if (held) { held = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
        img.addEventListener('contextmenu', function (e) { if (on()) e.preventDefault(); });   // no "save image" sheet on a long-press
        if (on()) img.title = (img.title ? img.title + ' · ' : '') + 'Hold for music on / off';
    }

    // V101.419 (owner 2026-12-01: "หน้าสอนเล่นจริง ไม่ควรมีหิมะตกผ่าน หรือเมื่อเล่นเกม"): no snow while a game or its tour is open
    setInterval(snowSync, 400);   // V101.474: one sync for the flakes AND the .xm-game flag (the candy-cane tape), with or without snow

    function apply() { paintSnow(); bindPhoto(); watchQuiz(); if (!on() || bdMe()) pause(); }
    // the theme can switch after load (app_settings/theme is read later), so follow the <html> class
    new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
    window.xmMusic = { play: play, pause: pause, isOn: function () { return !!(audio && !audio.paused); } };   // for the QA script
})();
