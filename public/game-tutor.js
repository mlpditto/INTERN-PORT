/* V101.474 🎓 GameTutor — the shared step-by-step tutorial engine (plan "ทุกเกมมีสอนเล่นแบบ step by step", owner 2026-12-04, step 0).
   V101.474 (owner "กดบทสอนแล้วไม่มีเสียงสอน", approved after #2595): a demo voice line the browser REFUSES to play no longer fails
   silently — the Coach bar grows a bright "🔈 Listen" button that replays that line (the tap is a fresh gesture, which unlocks
   autoplay) and the step walks on normally once it ends. The old silent timer (1.2 s + 45 ms a letter) stays as the fallback when
   the player never taps; ✕ / ⏭ / ↺ / a new line clear the button. Every tutorial on this engine gets it for free.
   V101.521 (owner 2026-12-11 "ในบางเกม มี sub ขึ้นตอนสอนด้วยดีไหมครับ", picked mockup A): the Thai line of every caption (cap[1]) is now
   ON SCREEN under the English one (<prefix>-sub) — the teacher speaks Thai, and a phone has no hover. It is brighter while a voice
   line plays (class say). The hover title (Thai + Korean) stays. Every tutorial on this engine gets it for free.
   V101.540 spec.skip: optional words on the leave button instead of ✕ (♟ Blind Grid 'ข้าม / Skip'; the aria-label stays).
   V101.540 spec.lang (opt-in, ♟ first; owner on PR #2674: one language, never stacked): () => 'th' | 'en'. One caption (th → cap[1],
   en → cap[0]), no Thai sub line, no hover, every button and ARIA label in that language. The voice is spec.voiceLang (default
   'th'): in the other language no clip plays — a reading pause (1.2 s + 45 ms a letter) moves the step on, and no 🔈 Listen.
   No spec.lang = nothing changes.
   What 🃏 liar-anim.js, 💰 sealed-anim.js and 🌙 midnight-anim.js each wrote out by hand, in one place:
   - A · the demo: a list of steps, each with its voice lines, a caption (English; Thai + Korean on hover) and a scene name. One voice
     ends → the next line → the next step after a 0.7 s pause; a voice the phone refuses to play waits 1.2 s + 45 ms a Thai letter
     instead. Beats (after a voice line) and step timers move the game's own demo state.
   - The caption box: the speaker badge, the caption, the step dots, ⏸ / ▶ · ⏭ · ↺ · 📄 Rules · ✕, ▸ Play + ▸ Try it on the last step.
   - Owner rule V101.460 (2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): every start opens
     PAUSED on step 1 — still, no voice, no timers — with a big ▶ Start tutorial; that tap plays the first voice inside it (iPhone / LINE).
   - B · ▸ Try it: stages the player does himself; each stage says what to do, checks the player's own taps (right → the next stage,
     wrong → a hint + its voice) and, if the stage has a `reveal`, shows the answer after the 2nd wrong try with a Next ▸.
   - The highlight on the real screen (prefix-hl), the music ducked while a voice speaks (host.duck), reduced motion (class still),
     the seen flag (written on ✕ / ▸ Play / 📄 Rules / when the game closes it).
   A game supplies only its steps, its demo state + the real screens' html (view), and its Try-it stages. The game's own file keeps
   a `_demo` host: { set(d), render(), duck(on), put(k, v), resume(), cue?(k) } — the host paints d.html() into its popup while d is set,
   calls d.after() after painting and sends the demo's button taps to d.tap(kind, value).
   GameTutor.create(spec) → the tutorial object (start · begin · tryIt · tryNext · stop · pause · next · restart · rules · first · active).
   Used by: 💰 sealed-anim.js (V101.462, the proof — unchanged behaviour), 🧊 count-anim.js (V101.462). docs/features/game-tutor.md. */
(function () {
    'use strict';
    function reduced() { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    function val(x, T) { return typeof x === 'function' ? x(T) : x; }
    /** the caption box CSS every tutorial shares; S = the popup's selector, P = the prefix, c = the colours */
    function baseCss(S, P, c) {
        var p = S + ' .' + P;
        return p + '{position:relative;display:flex;flex-direction:column;gap:10px}'
            + p + '-bar{position:sticky;bottom:0;display:flex;flex-direction:column;gap:6px;background:' + c.bg + ';border:1px solid ' + c.line + ';border-radius:16px;padding:10px;box-shadow:0 -6px 18px rgba(0,0,0,.45)}'
            + p + '-who{position:absolute;top:-14px;left:12px;font-size:.8em;font-weight:800;line-height:1.6;color:' + c.ink + ';white-space:nowrap;background:' + c.bg + ';border:1px solid ' + c.line + ';border-radius:999px;padding:0 9px}'
            + p + '-cap{font-weight:800;font-size:.95em;line-height:1.35;color:' + c.cap + ';text-align:center;min-height:2.7em;display:flex;align-items:center;justify-content:center}'
            + p + '-sub{font-weight:700;font-size:.85em;line-height:1.35;color:' + c.ink + ';text-align:center;opacity:.7;margin-top:-4px;transition:opacity .2s}' + p + '-sub.say{opacity:1}' + p + '-sub:empty{display:none}'   // V101.521 the Thai subtitle
            + p + '-ctl{display:flex;align-items:center;gap:4px}' + p + '-ctl button{background:' + c.btn + ';border:1px solid ' + c.btnLine + ';color:' + c.ink + ';border-radius:10px;min-width:36px;min-height:36px;font-weight:800;font-size:.9em;padding:0 8px}'
            + p + '-dots{flex:1;display:flex;gap:4px}' + p + '-dots i{width:8px;height:8px;border-radius:50%;background:' + c.dot + '}' + p + '-dots i.dn{background:' + c.done + '}' + p + '-dots i.on{background:' + c.now + '}'
            + p + ' .' + P + '-hl{outline:3px solid ' + c.hl + ';outline-offset:3px;border-radius:14px;animation:' + P + '-glow 1.2s ease-in-out infinite}'
            + '@keyframes ' + P + '-glow{50%{outline-color:' + c.glow + '}}'
            + p + '.still *{animation:none!important}'
            + p + '-ctl #' + P + '-rules{white-space:nowrap;font-size:.8em}'
            + p + '-ctl #' + P + '-listen{white-space:nowrap;background:' + c.now + ';border-color:' + c.now + ';color:#111827}'   // V101.474: bright — the voice is waiting on this tap
            + '@media (max-width:359px){' + p + '-ctl{gap:3px}' + p + '-ctl button{min-width:32px;padding:0 5px}' + p + '-dots{gap:3px;min-width:0;flex-wrap:wrap}' + p + '-dots i{width:6px;height:6px}' + p + '-ctl #' + P + '-rules{font-size:.72em}}'
            + p + '-bar .' + P + '-start{width:100%;min-height:52px;font-size:1.1em;font-weight:900}';
    }
    var THEME = { bg: '#0b0a1f', line: '#b45309', ink: '#fde68a', cap: '#fff', btn: '#1d1a3d', btnLine: '#2e2a5a', dot: '#2e2a5a', done: '#b45309', now: '#facc15', hl: '#facc15', glow: 'rgba(250,204,21,.35)' };

    /**
     * spec = {
     *   name: 'SBAnim'            the window global the buttons call (onclick="SBAnim.next()")
     *   pre: 'sba'                the id / class prefix: #sba, #sba-bar, #sba-cap, .sba-hl …
     *   scope: '#sbModal'         the popup, for the CSS
     *   dir: 'sealed-voice/'      the voice files: dir + 'a1' + '.mp3'
     *   seen: 'sbAnimSeen'        the localStorage flag written when it ends
     *   host: () => SB._demo      see above
     *   ready?: () => bool        false = no tutorial (start() returns false)
     *   steps: [{ say: ['a1', 'p2'], cap: [en, th, kr], scene: 'deal', fx?: 'sba-deal' }]
     *   stateAt: (k) => state     the demo state at the start of step k (⏭ / ↺ always land on the same picture)
     *   view: (state, T) => html  the real screen drawn from the state
     *   enter?: (k, T)            step k starts playing (not while waiting or paused): T.later(ms, fn) timers
     *   beat?: (line, T)          after a voice line
     *   mark?: (T)                after painting: T.hl(selector) marks what the step talks about
     *   who?: (T) => text         the speaker badge in the demo (default 🎓 Coach)
     *   rules: ()                 📄 Rules: the game's one-page rules (its ✕ comes back to the tutorial through host.render)
     *   cls?: { go, back, endrow } the game's own button classes for ▸ Play / ▸ Try it / ▶ Start tutorial
     *   theme?: colours (THEME above), css?: the game's own CSS after the shared one
     *   tryIt?: { state: (T) => state, stages: [{ cap, say, fx?, enter?: (T) (the stage starts), tap?: (kind, value, T) => true (right) | false (wrong) | undefined,
     *             hint?: { cap, say }, reveal?: { cap, say?, show?: (T) }, end?: true }] }   cap / reveal.cap may be (T) => [en, th, kr]
     * }
     * T (what the callbacks get): st() · i() · tri() · line() · speaking() · paused() · wait() · shown() · miss() · scene() · fx(v) ·
     *   paint() · cue(k) · hl(sel) · later(ms, fn) · reduced()
     */
    function create(spec) {
        var P = spec.pre, N = spec.name, STEPS = spec.steps, TRY = spec.tryIt || null, STAGES = TRY ? TRY.stages : [];
        var C = spec.cls || {}, GO = C.go || 'gt-go', BACK = C.back || 'gt-back', ENDROW = C.endrow || 'gt-endrow', COACH0 = spec.coach || '🎓 Coach', SKIP0 = spec.skip || '✕';   // V101.540 skip: words instead of ✕ (♟ 'ข้าม / Skip')
        var on = false, wait = false, i = 0, paused = false, aud = null, timers = [], st = null, fx = '', played = [], speaking = '', line = '';
        var tri = -1, tcap = null, hints = 0, miss = 0, shown = false;   // ▸ Try it: the stage, its caption, wrong taps (all · this stage), the answer shown
        var deaf = null;   // V101.474 a refused demo line { f, next, tm }: the 🔈 Listen button replays it; tm = the silent fallback timer
        // V101.540 spec.lang: one language; W(en, th, old) = old when the tutorial has no spec.lang
        function LANG() { return spec.lang ? spec.lang() : ''; }
        function W(en, th, old) { var l = LANG(); return !l ? (old === undefined ? en : old) : l === 'th' ? th : en; }
        function mute() { return !!spec.lang && LANG() !== (spec.voiceLang || 'th'); }   // the clips are in another language: read, do not play
        var COACH = COACH0, SKIP = SKIP0;
        function words() { COACH = spec.lang && !spec.coach ? W('🎓 Coach', '🎓 โค้ช') : COACH0; SKIP = typeof spec.skip === 'function' ? spec.skip(LANG()) : SKIP0; }
        function H() { return spec.host(); }
        function cue(k) { var h = H(); if (h && h.cue) h.cue(k); }
        function duck(v) { H().duck(v); }
        function paint() { H().render(); }
        function lit(v) { var e = document.getElementById(P + '-sub'); if (e) e.classList.toggle('say', !!v); }   // V101.521 the Thai subtitle is brighter while a voice plays
        function hl(sel) { var e = document.querySelector('#' + P + ' ' + sel); if (e) e.classList.add(P + '-hl'); }
        var T = {
            st: function () { return st; }, i: function () { return i; }, tri: function () { return tri; }, line: function () { return line; }, speaking: function () { return speaking; },
            paused: function () { return paused; }, wait: function () { return wait; }, shown: function () { return shown; }, miss: function () { return miss; },
            scene: function () { return tri >= 0 ? 'try' : STEPS[i].scene; }, fx: function (v) { fx = v; }, paint: paint, cue: cue, hl: hl, reduced: reduced,
            later: function (ms, fn) { timers.push(setTimeout(function () { if (on) fn(); }, ms)); }
        };
        function clear() { timers.forEach(clearTimeout); timers = []; if (aud) { aud.onended = null; try { aud.pause(); } catch (e) { } aud = null; duck(false); } speaking = ''; line = ''; deaf = null; lit(false); }
        /** one line (Try it), then `then`; a refused voice just stays quiet */
        function voice1(f, then) {
            clear(); if (!f || mute()) return;   // V101.540 another language: no voice, the caption is read
            played.push(spec.dir + f + '.mp3'); speaking = 'a';
            var done = function () { if (aud) { aud.onended = null; aud = null; duck(false); } speaking = ''; lit(false); if (then) then(); };
            try {
                var x = aud = new Audio(spec.dir + f + '.mp3'); duck(true); lit(true); x.onended = function () { if (aud === x) done(); };
                var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; duck(false); speaking = ''; lit(false); } });
            } catch (e) { aud = null; duck(false); speaking = ''; lit(false); }
        }
        /** the voice lines of this step one after another, then the next step */
        function say(list, k) {
            if (!on || paused) return;
            if (k >= list.length) { timers.push(setTimeout(function () { if (on && !paused) go(i + 1); }, 700)); return; }
            var f = list[k], len = (STEPS[i].cap[1] || '').length;
            speaking = f.charAt(0); line = f; var w = document.getElementById(P + '-who'); if (w) w.textContent = who();
            var next = function () { if (deaf) deaf = null; if (aud) { aud.onended = null; aud = null; duck(false); } lit(false); if (spec.beat) spec.beat(f, T); say(list, k + 1); };
            if (mute()) { var n = Math.max(1, list.length); timers.push(setTimeout(function () { if (on && !paused) next(); }, Math.round((1200 + (STEPS[i].cap[0] || '').length * 45) / n))); return; }   // V101.540 English: a reading pause a step
            played.push(spec.dir + f + '.mp3');
            // V101.474: a refused line paints 🔈 Listen (a new tap = a new gesture = autoplay unlocked) AND arms the old silent
            // timer as the fallback — whichever comes first moves the step on; `deaf` dies with it either way.
            var refuse = function () { deaf = { f: f, next: next, tm: setTimeout(function () { if (on && !paused) next(); }, 1200 + len * 45) }; timers.push(deaf.tm); paint(); };
            try {
                var x = aud = new Audio(spec.dir + f + '.mp3'); duck(true); lit(true);
                x.onended = function () { if (aud === x) next(); };
                var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) { aud.onended = null; aud = null; duck(false); refuse(); } });
            } catch (e) { aud = null; duck(false); refuse(); }
        }
        function go(k) {
            clear();
            if (k >= STEPS.length) { i = STEPS.length - 1; paint(); return; }   // the last step waits on ▸ Play
            i = k; st = spec.stateAt(k); fx = STEPS[k].fx || '';
            paint();
            if (!paused && spec.enter) spec.enter(k, T);
            if (!paused) say(STEPS[k].say, 0);
        }
        // ---- ▸ Try it ----
        function tryGo(k) {
            tri = k; miss = 0; shown = false; if (STAGES[k].enter) STAGES[k].enter(T); tcap = val(STAGES[k].cap, T); fx = STAGES[k].fx || '';
            paint(); var sy = STAGES[k].say;   // V101.485: a stage may say two lines in a row ([b2, b4] = ✓ well done, then what to do next)
            if (sy && sy.push) voice1(sy[0], function () { if (on && tri === k && !shown) voice1(sy[1]); }); else voice1(sy);
        }
        function wrong() {
            var s = STAGES[tri]; hints++; miss++;
            if (s.reveal && miss >= 2) {   // the 2nd wrong try: the answer, then Next ▸
                shown = true; tcap = val(s.reveal.cap, T); cue('no'); fx = ''; if (s.reveal.show) s.reveal.show(T); paint(); voice1(s.reveal.say); return;
            }
            tcap = val(s.hint.cap, T); cue('no'); fx = ''; paint(); voice1(s.hint.say);
        }
        function tap(kind, d) {   // the player's own taps on the real screen during ▸ Try it
            if (!on || tri < 0 || shown) return;
            var s = STAGES[tri]; if (!s.tap) return;
            var r = s.tap(kind, d, T);
            if (r === true) return tryGo(tri + 1);
            if (r === false) return wrong();
        }
        // ---- the caption box ----
        function who() { words(); return spec.who ? spec.who(T) : COACH; }
        function cap() {
            var c = tri >= 0 ? tcap : STEPS[i].cap;
            if (LANG()) return '<div class="' + P + '-cap" id="' + P + '-cap"' + (LANG() === 'th' ? ' lang="th"' : '') + '>' + (LANG() === 'th' ? c[1] || c[0] : c[0]) + '</div>';   // V101.540 one language, no sub
            return '<div class="' + P + '-cap" id="' + P + '-cap" title="' + c[1] + '&#10;' + c[2] + '">' + c[0] + '</div>'
            + '<div class="' + P + '-sub' + (aud ? ' say' : '') + '" id="' + P + '-sub" lang="th">' + (c[1] || '') + '</div>';
        }   // V101.521 Thai on screen (a phone has no hover)
        function dots(n, at, label) { var h = ''; for (var k = 0; k < n; k++) h += '<i class="' + (k === at ? 'on' : k < at ? 'dn' : '') + '"></i>'; return '<span class="' + P + '-dots"' + (label ? ' aria-label="' + W('Step ' + (at + 1) + ' of ' + n, 'ขั้น ' + (at + 1) + ' จาก ' + n) + '"' : '') + '>' + h + '</span>'; }
        function btn(id, fn, label, aria, title) { return '<button type="button" id="' + P + '-' + id + '" onclick="' + N + '.' + fn + '()"' + (aria ? ' aria-label="' + aria + '"' : '') + (title && !LANG() ? ' title="' + title + '"' : '') + '>' + label + '</button>'; }
        var RULES_T = 'The rules on one page · กติกาหน้าเดียว · 규칙 한 페이지';
        function bar() {
            words();
            var RULES = W('📄 Rules', '📄 กติกา'), PLAY = W('▸ Play', '▸ เล่นเลย'), TRYB = W('▸ Try it', '▸ ลองเล่น'), NEXT = W('Next ▸', 'ต่อไป ▸'), START = W('▶ Start tutorial', '▶ เริ่มสอน');
            var SKIPA = W('Skip the tutorial', 'ข้ามบทสอน'), TT = function (t) { return LANG() ? '' : ' title="' + t + '"'; };
            if (tri >= 0) {
                var s = STAGES[tri];
                return '<div class="' + P + '-bar ' + P + '-trybar" id="' + P + '-bar"><div class="' + P + '-who" id="' + P + '-who">' + COACH + '</div>' + cap()
                    + '<div class="' + P + '-ctl">' + dots(STAGES.length, tri) + btn('skip', 'stop', SKIP, W('Skip', 'ข้าม')) + '</div>'
                    + (shown ? '<button type="button" class="' + GO + '" id="' + P + '-tnext" onclick="' + N + '.tryNext()"' + TT('ต่อไป · 다음') + '>' + NEXT + '</button>' : '')
                    + (s.end ? '<button type="button" class="' + GO + '" id="' + P + '-play" onclick="' + N + '.stop()">' + PLAY + '</button>' : '') + '</div>';
            }
            if (wait) return '<div class="' + P + '-bar ' + P + '-waitbar" id="' + P + '-bar"><div class="' + P + '-who" id="' + P + '-who">' + COACH + '</div>' + cap()   // V101.460 opened, waiting for the tap
                + '<div class="' + P + '-ctl">' + dots(STEPS.length, 0, true)
                + btn('rules', 'rules', RULES, '', RULES_T) + btn('skip', 'stop', SKIP, SKIPA) + '</div>'
                + '<button type="button" class="' + GO + ' ' + P + '-start" id="' + P + '-start" onclick="' + N + '.begin()"' + TT('เริ่มสอน · 튜토리얼 시작') + '>' + START + '</button></div>';
            return '<div class="' + P + '-bar" id="' + P + '-bar"><div class="' + P + '-who" id="' + P + '-who">' + who() + '</div>' + cap()
                + '<div class="' + P + '-ctl">' + dots(STEPS.length, i, true)
                + (deaf ? btn('listen', 'listen', W('🔈 Listen', '🔈 ฟัง'), '', 'เสียงถูกเบราว์เซอร์กันไว้ แตะเพื่อฟังบรรทัดนี้ · 눌러서 이 줄 듣기') : '')   // V101.474 the refused line
                + btn('pause', 'pause', paused ? '▶' : '⏸', paused ? W('Play', 'เล่นต่อ') : W('Pause', 'หยุดชั่วคราว')) + btn('next', 'next', '⏭', W('Next step', 'ขั้นต่อไป')) + btn('again', 'restart', '↺', W('From the top', 'เริ่มใหม่'))
                + btn('rules', 'rules', RULES, '', RULES_T) + btn('skip', 'stop', SKIP, SKIPA) + '</div>'
                + (i === STEPS.length - 1 ? '<div class="' + ENDROW + '"><button type="button" class="' + BACK + '" id="' + P + '-play" onclick="' + N + '.stop()">' + PLAY + '</button>'
                    + (TRY ? '<button type="button" class="' + GO + '" id="' + P + '-try" onclick="' + N + '.tryIt()"' + TT('ลองเล่นเองสั้นๆ · 직접 해 보기') + '>' + TRYB + '</button>' : '') + '</div>' : '') + '</div>';
        }
        function html() {
            var sc = tri >= 0 ? 'try ' + P + '-t' + tri : STEPS[i].scene;
            return '<div class="' + P + ' ' + P + '-' + sc + (fx ? ' ' + fx : '') + (reduced() || wait ? ' still' : '') + '" id="' + P + '">' + spec.view(st, T) + bar() + '</div>';
        }
        function after() { if (spec.mark) spec.mark(T); }
        function css() {
            if (document.getElementById(P + '-css')) return;
            var s = document.createElement('style'); s.id = P + '-css'; s.textContent = baseCss(spec.scope, P, spec.theme || THEME) + (spec.css || ''); document.head.appendChild(s);
        }
        var api = {
            start: function () {   // V101.460 opens paused on step 1: nothing plays until ▶ Start tutorial
                if (spec.ready && !spec.ready()) return false;
                css(); on = true; paused = true; wait = true; played = []; i = 0; tri = -1; hints = 0; miss = 0; shown = false; st = spec.stateAt(0);
                H().set({ html: html, after: after, tap: tap }); clear(); fx = ''; paint(); return true;
            },
            first: function () { var seen = null; try { seen = localStorage.getItem(spec.seen); } catch (e) { } return !seen && api.start(); },   // the first open of the game
            begin: function () { if (!on || !wait) return; wait = false; paused = false; go(0); },   // the user's tap: the first voice plays inside it
            tryIt: function () { if (!on || !TRY) return; clear(); wait = false; paused = false; hints = 0; st = TRY.state(T); tryGo(0); },
            tryNext: function () { if (on && tri >= 0 && shown && tri + 1 < STAGES.length) tryGo(tri + 1); },   // after the answer was shown
            stop: function (quiet) {   // ✕ / ▸ Play / the game closed: never again on its own
                if (!on) return; clear(); on = false; wait = false; tri = -1; H().put(spec.seen, '1'); if (!quiet) H().resume();
            },
            pause: function () { if (!on) return; if (wait) return api.begin(); paused = !paused; if (paused) clear(); paint(); if (!paused) say(STEPS[i].say, 0); },
            next: function () { if (on) { wait = false; paused = false; go(Math.min(i + 1, STEPS.length - 1)); } },
            restart: function () { if (on) { wait = false; paused = false; go(0); } },
            rules: function () { if (!on) return; paused = true; clear(); H().put(spec.seen, '1'); spec.rules(); },   // the one-page rules; ✕ there comes back here
            listen: function () {   // V101.474 🔈 on a refused line: this tap is the gesture the browser wanted — play it, then walk on
                if (!on || !deaf) return;
                var d = deaf; deaf = null; clearTimeout(d.tm);
                var fall = function () { if (aud) { aud.onended = null; aud = null; duck(false); } timers.push(setTimeout(function () { if (on && !paused) d.next(); }, 1200)); };
                try {
                    var x = aud = new Audio(spec.dir + d.f + '.mp3'); duck(true); speaking = d.f.charAt(0); line = d.f;
                    x.onended = function () { if (aud === x) d.next(); };
                    var p = x.play(); if (p && p.catch) p.catch(function () { if (aud === x) fall(); });
                } catch (e) { aud = null; fall(); }
                paint();
            },
            active: function () { return on; },
            // for the QA scripts
            _i: function () { return i; }, _try: function () { return tri; }, _hints: function () { return hints; }, _miss: function () { return miss; }, _shown: function () { return shown; },
            _paused: function () { return paused; }, _wait: function () { return wait; }, _played: function () { return played.slice(); }, _steps: STEPS, _st: function () { return st; },
            _deaf: function () { return !!deaf; }   // V101.474 a refused line is waiting on 🔈 Listen
        };
        return api;
    }
    window.GameTutor = { create: create, css: baseCss, THEME: THEME, reduced: reduced };
})();
