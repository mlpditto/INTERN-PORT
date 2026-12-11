/* V101.519 🎤 KARA-O · fill the missing word of a drug song on the beat, game 19 (owner approved 2026-12-11,
   docs/features/karaoke.md K1–K14; our own songs: our own words and our own music, no real song, melody, artist, lyric or karaoke
   brand; nothing is recorded, the game never asks for the microphone). On the 🧰 game kit (game-kit.js): popup, 🔊 / ❓ / ✕, the
   one-page tour (English first + Thai under; 🔈 Listen reads the 6 Thai lines, karaoke-voice/t1…t6.mp3, Botnoi voice Ava), the lobby (🥄 levels kept as karLevel, the song kept as karSong),
   the end row and 🏆 Top 5 per song + level come from GameKit. The songs are data in karaoke-songs.js (KarSongs).
   K9 the music is the clock: every frame reads the song's own audio time (audio.currentTime), never a separate timer, so a slow
   phone cannot drift; 🔇 mutes the song (audio.muted) but it still runs and the beat bar pulses. If the phone will not play the
   file at all, a quiet clock from the ▸ Start tap stands in (the same as 🔇).
   K6 buttons show when the line with the blank starts; the blank counts 3 · 2 · 1 on the last 3 beats (a 'tick' per count).
   K7 the window closes when the music reaches the blank (⏱ late = wrong); only the first tap counts.
   K8 right = 100 + 10 × the combo before it (cap 10). K10 ❓ pauses the song, closing ❓ goes on from the audio's own time; ✕ / ⬅
   ends it with no score and no log. K11 two-layer end: score · ✓ n / N · best combo · ⭐ my best (this phone, karBest) · 🏆 ·
   ⬅ Games · ↻ Play again · 📜 Missed words → only the missed lines (+ a safety note) · ⬅ · ↻ Missed only (practice: no score,
   no ⭐, no 🏆, no log). K12 game_plays: game 'karaoke', mode '<song>-l<lv>', score, res = 'o' right / 'x' wrong / 't' late a
   blank + 'c<best combo>'; 🏆 board 'karaoke-<song>-<lv>' (game-top-rank.js: the best score).
   V101.522 the 🎬 step tutorial (karaoke-anim.js, KarAnim on game-tutor.js; owner-approved script 2026-12-11,
   docs/features/karaoke-tutorial.md) paints this same song screen through KAR._demo from its own fixed demo state (frozen music: no
   backing track, never aud.currentTime) — the first open (karAnimSeen) shows it paused on step 1; ❓ outside a song replays it; 📄 Rules
   = the one-page tour. While it shows, every tap only knocks on it (demo.tap); nothing is logged, no ⭐ karBest, no karSong / karLevel.
   window.karaokeOpen, window.KAR (tests). */
(function () {
    'use strict';
    var S = function () { return window.KarSongs; };
    var run = null, res = null, layer = 1, aud = null, raf = 0, manual = false;
    // V101.522 the step tutorial: demo = the engine's { html, after, tap } while it shows · dst = the demo state last painted ·
    // dpaint = painting a demo state (no cues, no ⭐ read) · dsong = its song · dtick = Try it stage 3 ticks on its real clock · live = that clock
    var demo = null, dst = null, dpaint = false, dsong = null, dtick = false, live = null;
    var TOUR = [
        ['เพลงเล่นแบบไม่มีเสียงร้อง เนื้อเพลงขึ้นทีละสองบรรทัด คำที่กำลังร้องจะสว่างตามจังหวะค่ะ', 'The song plays with no singer. The lyrics show 2 lines at a time; the word being sung lights up on the beat.', '노래가 반주만 나와요 · 가사는 2줄씩 · 부르는 단어가 박자에 맞춰 밝아져요'],
        ['บางคำเป็นช่องว่าง พอถึงบรรทัดที่มีช่องว่าง ปุ่มคำตอบจะขึ้นใต้เนื้อเพลงค่ะ', 'Some words are blanks ____. When their line starts, word buttons show under the lyrics.', '몇 단어는 빈칸 ____ · 그 줄이 시작되면 단어 버튼이 나와요'],
        ['แตะคำที่ถูกก่อนเพลงร้องถึงช่องว่าง ช่องจะนับสาม สอง หนึ่ง ตามจังหวะค่ะ', 'Tap the right word before the music reaches the blank. The blank counts 3 · 2 · 1 on the beat.', '음악이 빈칸에 닿기 전에 맞는 단어를 눌러요 · 빈칸이 박자에 맞춰 3 · 2 · 1'],
        ['ตอบถูกได้ร้อยแต้มบวกโบนัสคอมโบ ตอบผิดหรือช้า คำที่ถูกจะขึ้นเป็นสีแดง และคอมโบกลับเป็นศูนย์ค่ะ', 'Right = 100 + 10 × combo. Wrong or late: the right word shows in red and the combo goes back to 0.', '정답 = 100 + 10 × 콤보 · 틀리거나 늦으면 정답이 빨갛게, 콤보는 0'],
        ['จบเพลงแล้วดูคำที่พลาด และกดฝึกเฉพาะบรรทัดที่พลาดได้ค่ะ', 'At the end, 📜 Missed words lists the lines you missed, and ↻ Missed only practises just those.', '끝나면 📜 놓친 단어 · ↻ 놓친 줄만 연습'],
        ['ปิดเสียงได้ เพลงยังเดินต่อและมีแถบจังหวะให้ดู ปุ่มคำถามหยุดเพลงไว้ ปิดหน้าต่างเพลงจะจบโดยไม่นับแต้มค่ะ', '🔇 mutes the music; the song still runs and the beat bar pulses. ❓ pauses it. ✕ ends it with no score.', '🔇 음소거해도 노래는 계속, 박자 막대가 깜빡여요 · ❓ 일시정지 · ✕ 점수 없이 종료']];
    var CSS = '#karModal .kar-songs{display:flex;flex-direction:column;gap:6px}#karModal .kar-songs button{display:flex;align-items:center;gap:10px;min-height:52px;border:1px solid #3b2a5e;border-radius:14px;background:#221a3d;color:#f5f3ff;padding:6px 10px;text-align:left;min-width:0}'
        + '#karModal .kar-songs button.on{border-color:#f472b6;box-shadow:inset 0 0 0 1px #f472b6;background:#3a1d4a}#karModal .kar-songs button>i{font-style:normal;font-size:1.3em;flex:none}#karModal .kar-songs button>span{flex:1;min-width:0;display:flex;flex-direction:column}'
        + '#karModal .kar-songs b{font-size:.95em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#karModal .kar-songs small{font-size:.72em;color:#d8b4fe;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#karModal .kar-songs em{font-style:normal;font-size:.74em;font-weight:800;color:#fde68a;white-space:nowrap;flex:none;text-align:right}'
        + '#karModal .kar-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:900;font-size:.84em;color:#f9a8d4;min-width:0}#karModal .kar-head span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#karModal .kar-head small{color:#fde68a;font-size:.95em;white-space:nowrap}'
        + '#karModal .kar-lyr{background:#120d24;border:1px solid #3b2a5e;border-radius:16px;padding:10px 10px 8px;display:flex;flex-direction:column;gap:6px}'
        + '#karModal .kar-ln{min-height:2.9em;line-height:1.45;font-size:1.12em;font-weight:800;color:#8b7fb0;overflow-wrap:anywhere}#karModal .kar-ln.cur{color:#c4b5fd}#karModal .kar-ln.nx{font-size:.95em;min-height:2.9em;opacity:.75}'
        + '#karModal .kar-ln .w.on{color:#fff;text-shadow:0 0 8px rgba(244,114,182,.8)}#karModal .kar-ln .w.sung{color:#f9a8d4}'
        + '#karModal .kar-bk{display:inline-block;min-width:4.6em;text-align:center;border-bottom:3px solid #f472b6;padding:0 3px;color:#fde68a;border-radius:4px 4px 0 0}#karModal .kar-bk.cnt{background:#f472b6;color:#1e1033}#karModal .kar-bk.ok{color:#86efac;border-color:#22c55e;background:rgba(34,197,94,.14)}#karModal .kar-bk.bad{color:#fca5a5;border-color:#ef4444;background:rgba(239,68,68,.16)}'
        + '#karModal .kar-beat{display:flex;gap:6px;justify-content:center;align-items:center;height:12px}#karModal .kar-beat i{width:10px;height:10px;border-radius:50%;background:#3b2a5e;transition:transform .08s}#karModal .kar-beat i.on{background:#f472b6;transform:scale(1.35)}#karModal .kar-beat i.on.d{background:#fde68a}'
        + '#karModal .kar-ch{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-height:104px;align-content:start}#karModal .kar-ch button{min-height:48px;border:2px solid #4c3a7a;border-radius:14px;background:#221a3d;color:#fff;font-weight:900;font-size:1em;padding:4px 6px;min-width:0;overflow-wrap:anywhere;line-height:1.2}'
        + '#karModal .kar-ch button.odd{grid-column:1 / -1}#karModal .kar-ch button:disabled{opacity:.45;cursor:default}#karModal .kar-ch button.ok{border-color:#22c55e;background:#14532d;opacity:1}#karModal .kar-ch button.bad{border-color:#ef4444;background:#7f1d1d;opacity:1}'
        + '#karModal .kar-wait{grid-column:1 / -1;text-align:center;color:#8b7fb0;font-weight:800;font-size:.85em;align-self:center}'
        + '#karModal .kar-msg{text-align:center;font-weight:900;font-size:.9em;min-height:1.3em;color:#f9a8d4}#karModal .kar-msg.ok{color:#86efac}#karModal .kar-msg.bad{color:#fca5a5}'
        + '#karModal .kar-score{text-align:center;font-weight:900}#karModal .kar-score b{display:block;font-size:2em;color:#fde68a;line-height:1.1}#karModal .kar-score small{display:block;font-size:.8em;color:#d8b4fe;margin-top:2px}#karModal .kar-score .nb{color:#86efac}'
        + '#karModal .kar-btn{border:1px solid #4c3a7a;border-radius:14px;background:#221a3d;color:#fff;font-weight:900;font-size:.95em;padding:10px 12px;min-height:48px;white-space:nowrap}'
        + '#karModal .kar-miss{display:flex;flex-direction:column;gap:6px}#karModal .kar-miss>div{background:#221a3d;border:1px solid #3b2a5e;border-radius:12px;padding:7px 10px;font-weight:800;font-size:.92em;line-height:1.45;color:#e9d5ff}'
        + '#karModal .kar-miss em{font-style:normal;color:#86efac;border-bottom:2px solid #22c55e}#karModal .kar-miss small{display:block;font-size:.78em;color:#fca5a5;font-weight:700}#karModal .kar-miss .nt{display:block;margin-top:4px;padding:5px 8px;border-radius:10px;background:#3b1219;border:1px solid #7f1d1d;color:#fecaca;font-size:.8em;font-weight:800}'
        + '#karModal .kar-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
        + '@media (max-width:359px){#karModal .kar-ln{font-size:1em}#karModal .kar-ch button{font-size:.92em}}';
    var ICON = { label: '🏷️', course: '💊', ask: '🗣️' };

    var K = GameKit.create({
        key: 'kar', game: 'karaoke', name: 'KARA-O', icon: '🎤', th: 'คาราโอเกะยา · เติมคำในเพลงให้ทันจังหวะ', ko: 'KARA-O 노래방 · 박자에 맞춰 빈칸 채우기',
        theme: { bg: '#170f2b', card: '#221a3d', line: '#3b2a5e', accent: '#be185d', hi: '#f472b6', title: '#fbcfe8', text: '#e9d5ff', soft: '#d8b4fe', mute: '#a78bfa', ink: '#f5f3ff' },
        rule: ['Fill the missing word before the music sings it<br>Right = 100 + 10 × combo · wrong or late = 0',
            'เติมคำที่หายไปให้ทันก่อนเพลงร้องถึง · ถูกได้ 100 + 10 × คอมโบ · ผิดหรือช้าได้ 0', '음악이 부르기 전에 빈칸을 채워요 · 정답 100 + 10 × 콤보 · 틀리거나 늦으면 0'],
        tour: TOUR, voice: 'karaoke-voice/t', seats: [1, 1], seat: 1, level: 2, levelLab: 'Level',
        cues: { ok: [[659, .06], [880, .1]], bad: [[220, .14]] },
        css: CSS,
        board: function (K) { return 'karaoke-' + (run && !run.practice ? run.s.id : song().id) + '-' + (run && !run.practice ? run.lv : K.cfg.lv); },
        lobby: function (K) { return songsHtml(); },
        won: function (K) { var b = best(song().id, K.cfg.lv); return b ? '<div class="kar-won" id="kar-won" style="font-size:.8em;color:#d8b4fe;text-align:center;font-weight:700;margin-top:-4px" title="' + K.tt('', 'คะแนนดีสุดของเพลงนี้ ระดับนี้ (เครื่องนี้)', '이 노래 · 이 난이도 내 최고 점수 (이 기기)') + '">⭐ My best ' + num(b.s) + ' · ✓ ' + b.r + ' / ' + b.n + '</div>' : ''; },
        note: function (K) { var b = S().build(song()); return '<div class="kar-note" id="kar-clock" style="font-size:.78em;color:#d8b4fe;text-align:center;font-weight:700" title="' + K.tt('', 'เพลงเป็นนาฬิกา · ต้องตอบก่อนเพลงร้องถึงช่องว่าง · ' + S().blanks(b, K.cfg.lv).length + ' ช่อง', '음악이 시계예요 · 빈칸 전에 답해요 · 빈칸 ' + S().blanks(b, K.cfg.lv).length + '개') + '">🎵 ' + mmss(b.dur) + ' · ' + S().blanks(b, K.cfg.lv).length + ' blanks · tap before the music sings it</div>'; },
        reset: function () { quit(); stopAudio(); run = null; res = null; layer = 1; },
        onClose: function () { quit(); stopAudio(); if (run && !run.done) run = null; },   // K10: ✕ / ⬅ ends the song with no score, no log (V101.522 and the tutorial, for good)
        start: function (K, seed) { if (demo) return; begin(K.cfg.lv, seed, null); },
        view: function (K) { if (demo) return demo.html(); return run && !run.done ? playHtml() : res ? endView() : ''; },
        tutorial: function () { return !!(!run && window.KarAnim && KarAnim.start()); },   // V101.522 the first open (karAnimSeen) and ❓ outside a song
        after: function () {
            drawn = { li: -2, tok: -2, beat: -1, cnt: -1, ch: '' };
            if (demo) { if (dst && dst.scr === 'song') paintAs(dst, function () { draw(dst.t); }); if (demo.after) demo.after(); return; }   // V101.522 the frozen frame
            if (run && !run.done) frame();
        },
        log: function (K) {
            if (demo) return null;   // V101.522 the tutorial logs nothing
            var r = run && !run.practice ? run : res;   // K11: practice never logs
            if (!r || r.practice) return null;
            return { id: r.id, n: r.items.filter(function (x) { return x.res; }).length, done: !!r.done, mode: r.s.id + '-l' + r.lv,
                win: r.done ? (r.right === r.items.length ? 'w' : 'l') : null, score: String(r.score),
                res: r.items.map(function (x) { return x.res || '-'; }).concat(['c' + r.best]) };
        }
    });
    var esc = K.esc, drawn = { li: -2, tok: -2, beat: -1, cnt: -1, ch: '' };
    function quit() { liveStop(); if (demo && window.KarAnim && KarAnim.active()) KarAnim.stop(true); demo = null; dst = null; }   // V101.522 the tutorial ends, quietly
    var set0 = K.set; K.set = function (k, v) { if (demo) return; set0(k, v); };   // V101.522 the demo lobby's 🥄 buttons change nothing

    // ---- the song picked in the lobby (kept as karSong) and ⭐ my best (karBest, this phone) ------------------------------------
    function song() { if (dpaint && dsong) return S().get(dsong); return S().get(K.get('karSong')) || S().list[0]; }
    function bests() { if (dpaint) return {}; try { return JSON.parse(K.get('karBest') || '{}') || {}; } catch (e) { return {}; } }
    function best(id, lv) { return bests()[id + '-l' + lv] || null; }
    function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function mmss(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
    function songsHtml() {
        var cur = song().id, lv = K.cfg.lv;
        return '<div class="kar-lab" style="font-size:.72em;font-weight:900;color:#a78bfa;letter-spacing:.08em;text-transform:uppercase;margin-bottom:-6px" title="' + K.tt('Songs', 'เพลง', '노래') + '">Song</div><div class="kar-songs" id="kar-songs" role="group" aria-label="Songs">'
            + S().list.map(function (s) {
                var b = best(s.id, lv), on = s.id === cur;
                return '<button type="button" id="kar-song-' + s.id + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="KAR.pick(\'' + s.id + '\')" title="' + K.tt(s.en + ' · ' + s.topic[0], s.title + ' · ' + s.topic[1], s.ko + ' · ' + s.topic[2]) + '">'
                    + '<i aria-hidden="true">' + (ICON[s.id] || '🎵') + '</i><span><b>' + esc(s.title) + '</b><small>' + esc(s.en) + ' · ' + esc(s.topic[0]) + '</small></span><em>' + mmss(S().build(s).dur) + (b ? '<br>⭐ ' + num(b.s) : '') + '</em></button>';
            }).join('') + '</div>';
    }
    function pick(id) { if (demo || !S().get(id)) return; K.put('karSong', id); K.render(); }

    // ---- a run: the real song, or ↻ Missed only (practice: just the missed lines) -----------------------------------------------
    function rng(seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    /** lines = null → the whole song; else the line indexes to practise (K11) */
    function begin(lv, seed, lines) {
        stopAudio();
        var s = lines ? res.s : song(), b = S().build(s), r = rng(seed || 1), segs = lines ? lines.slice() : null;
        var items = S().blanks(b, lv).filter(function (L) { return !segs || segs.indexOf(L.i) >= 0; }).map(function (L) {
            return { line: L.i, bl: L.blank, choices: shuffle([L.blank.ans].concat(S().wrong(L.blank, lv)), r), res: null, pick: null, pts: 0 };
        });
        run = { id: K.newId(), s: s, b: b, lv: lv, items: items, score: 0, combo: 0, best: 0, right: 0, done: false, practice: !!segs, segs: segs, seg: 0, msg: '', mcls: '', fb: null, paused: false };
        if (!segs) { res = null; layer = 1; }
        play(segs ? b.lines[segs[0]].start : 0);
    }
    function play(ms) {
        var r = run;
        try {
            aud = new Audio(r.s.src); aud.preload = 'auto';
            try { aud.currentTime = ms / 1000; } catch (e) { }
            aud.muted = !K.soundOn();
            aud.onloadedmetadata = function () { if (ms && run === r && !r.fb) { try { aud.currentTime = ms / 1000; } catch (e) { } } };   // a phone may skip a seek before the file is ready
            aud.onended = function () { if (run === r && !r.practice) finish(); };
            aud.onerror = function () { if (run === r && !r.fb) quiet(ms); };
            var p = aud.play(); if (p && p.catch) p.catch(function () { if (run === r && !r.fb) quiet(now()); });
        } catch (e) { quiet(ms); }
        loop();
    }
    /** K9 fallback: the phone cannot play the file → a quiet clock from where the song was, so the lyrics still move (as 🔇) */
    function quiet(ms) { if (!run) return; run.fb = { base: ms || 0, at: performance.now() }; }
    /** K9: the song's own time in ms, re-read every frame (never saved across a pause) */
    function now() {
        if (!run) return 0;
        if (run.fb) return run.fb.base + (run.paused ? 0 : performance.now() - run.fb.at);
        return aud && typeof aud.currentTime === 'number' ? aud.currentTime * 1000 : 0;
    }
    function seek(ms) { if (run.fb) { run.fb.base = ms; run.fb.at = performance.now(); } else if (aud) { try { aud.currentTime = ms / 1000; } catch (e) { } } }
    function stopAudio() { if (raf) { cancelAnimationFrame(raf); raf = 0; } if (aud) { aud.onended = null; aud.onerror = null; try { aud.pause(); } catch (e) { } aud = null; } }
    function loop() { if (raf) cancelAnimationFrame(raf); if (manual) return; raf = requestAnimationFrame(function step() { raf = 0; if (!run || run.done || run.paused) return; frame(); if (run && !run.done && !run.paused) raf = requestAnimationFrame(step); }); }
    /** K10: ❓ pauses the song; closing ❓ goes on from the audio's own time */
    function pause() { if (!run || run.done || run.paused) return; if (run.fb) run.fb.base = now(); run.paused = true; if (aud) { try { aud.pause(); } catch (e) { } } if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function resume() {
        if (!run || run.done || !run.paused) return; run.paused = false;
        if (run.fb) run.fb.at = performance.now();
        else if (aud) { var r = run; try { var p = aud.play(); if (p && p.catch) p.catch(function () { if (run === r && !r.fb) quiet(now()); }); } catch (e) { } }
        loop();
    }

    // ---- one frame: follow the audio time ---------------------------------------------------------------------------------------
    function curLine(t) {
        var b = run.b;
        if (run.practice) return run.segs[run.seg];
        var li = -1; for (var i = 0; i < b.lines.length; i++) if (b.lines[i].start <= t) li = i;
        return li;
    }
    function frame() {
        if (!run || run.done) return;
        var t = now(), b = run.b;
        if (run.practice) {   // ↻ Missed only: at a line's end jump to the next missed line's start (K11)
            var L0 = b.lines[run.segs[run.seg]];
            if (t >= L0.end - 20) { if (run.seg + 1 >= run.segs.length) return finish(); run.seg++; seek(b.lines[run.segs[run.seg]].start); t = now(); }
        } else if (t >= b.dur - 30) return finish();
        // K7: a blank the music reached with no answer = ⏱ late
        run.items.forEach(function (x) { if (!x.res && t >= x.bl.t && (!run.practice || x.line === run.segs[run.seg] || run.segs.indexOf(x.line) < run.seg)) mark(x, null); });
        draw(t);
    }
    function item(li) { for (var i = 0; i < run.items.length; i++) if (run.items[i].line === li) return run.items[i]; return null; }
    function mark(x, w) {
        x.pick = w; var right = w === x.bl.ans;
        if (right) { x.pts = 100 + 10 * Math.min(run.combo, 10); run.score += x.pts; run.combo++; run.right++; run.best = Math.max(run.best, run.combo); x.res = 'o'; }
        else { x.res = w == null ? 't' : 'x'; run.combo = 0; }
        run.msg = right ? '✓ +' + x.pts + (run.combo > 1 ? ' · combo ' + run.combo : '') : w == null ? '⏱ Too late · ' + x.bl.ans : '✗ ' + x.bl.ans;
        run.mcls = right ? 'ok' : 'bad';
        if (!dpaint) K.cue(right ? 'ok' : 'bad');
        drawn.ch = ''; drawn.tok = -2;
    }
    /** a tap on a word button (K7: only the first tap, only before the music reaches the blank) */
    function tap(i) {
        if (demo) return demo.tap && demo.tap('word', i);   // V101.522 the tutorial's own taps
        if (!run || run.done || run.paused) return;
        frame();   // the late check first, on the audio's own time
        var x = item(curLine(now()));
        if (!x || x.res || !x.choices[i]) return;
        mark(x, x.choices[i]);
        draw(now());
        emitLog();
    }
    function emitLog() { if (window.GameLog) { var s = K.spec.log(K); if (s) GameLog.see('karaoke', s); } }

    // ---- the song screen: drawn once, then only the parts that change ---------------------------------------------------------------
    function lineHtml(L, cls, live) {
        if (!L) return '<div class="kar-ln ' + cls + '"></div>';
        var x = item(L.i);
        return '<div class="kar-ln ' + cls + '"' + (live ? ' id="kar-cur"' : '') + '>' + L.toks.map(function (w, k) {
            var sp = w.sp ? ' ' : '';
            if (!w.blank) return sp + '<span class="w" data-k="' + k + '">' + esc(w.w) + '</span>';
            if (!x) return sp + '<span class="w" data-k="' + k + '">' + esc(w.w) + '</span>';   // not a blank on this level (K4 Easy)
            var c = x.res === 'o' ? ' ok' : x.res ? ' bad' : '';
            return sp + '<span class="kar-bk' + c + '" id="kar-bk' + L.i + '" data-k="' + k + '">' + (x.res ? esc(x.bl.ans) : '____') + '</span>';
        }).join('') + '</div>';
    }
    function playHtml() {
        var s = run.s, n = run.items.length, LV = ['🥄 Easy', '🥄🥄 Medium', '🥄🥄🥄 Hard'][run.lv - 1];
        return '<div class="kar kar-play">' + K.top('🎤 ' + esc(s.en))
            + '<div class="kar-head"><span id="kar-title" title="' + esc(s.title) + '">' + (run.practice ? '↻ Missed only · ' : '') + esc(s.title) + ' · ' + LV + '</span><small id="kar-sc">' + (run.practice ? '✓ ' + run.right + ' / ' + n : '⭐ ' + num(run.score) + ' · ×' + run.combo) + '</small></div>'
            + '<div class="kar-lyr" id="kar-lyr" aria-hidden="true"></div>'
            + '<div class="kar-beat" id="kar-beat" title="' + K.tt('The beat', 'จังหวะเพลง', '박자') + '"><i></i><i></i><i></i><i></i></div>'
            + '<div class="kar-ch" id="kar-ch" role="group" aria-label="Word buttons"></div>'
            + '<div class="kar-msg" id="kar-msg" role="status" aria-live="polite"></div></div>';
    }
    function draw(t) {
        var b = run.b, li = curLine(t), lyr = document.getElementById('kar-lyr');
        if (!lyr) return;
        // the 2 lyric lines (K13: fixed heights, so a lit word never makes them jump)
        if (drawn.li !== li || drawn.tok === -2) {
            var L = li >= 0 ? b.lines[li] : null, nx;
            if (run.practice) nx = run.seg + 1 < run.segs.length ? b.lines[run.segs[run.seg + 1]] : null;
            else nx = b.lines[li + 1] || null;
            lyr.innerHTML = li < 0 ? '<div class="kar-ln cur" id="kar-cur" style="text-align:center;color:#f9a8d4">♪ Intro · ' + Math.max(1, Math.ceil((b.lines[0].start - t) / b.beat)) + '</div>' + lineHtml(b.lines[0], 'nx', false)
                : lineHtml(L, 'cur', true) + lineHtml(nx, 'nx', false);
            drawn.li = li; drawn.tok = -1; drawn.cnt = -1; drawn.ch = '';
        }
        if (li < 0) { var ci = document.getElementById('kar-cur'); if (ci) ci.textContent = '♪ Intro · ' + Math.max(1, Math.ceil((b.lines[0].start - t) / b.beat)); }
        // the sung word lights up
        if (li >= 0) {
            var toks = b.lines[li].toks, k = -1; for (var j = 0; j < toks.length; j++) if (toks[j].t <= t) k = j;
            if (k !== drawn.tok) {
                var ws = document.querySelectorAll('#kar-cur [data-k]');
                for (var q = 0; q < ws.length; q++) { var kk = +ws[q].getAttribute('data-k'); ws[q].classList.toggle('on', kk === k); ws[q].classList.toggle('sung', kk < k); }
                drawn.tok = k;
            }
        }
        // K6: 3 · 2 · 1 on the last 3 beats before the blank (a tick per count)
        var x = li >= 0 ? item(li) : null, bk = x && document.getElementById('kar-bk' + li);
        if (x && bk) {
            if (x.res) { bk.textContent = x.bl.ans; bk.className = 'kar-bk ' + (x.res === 'o' ? 'ok' : 'bad'); }
            else {
                var c = Math.ceil((x.bl.t - t) / b.beat);
                if (c >= 1 && c <= 3) { if (drawn.cnt !== c) { bk.textContent = String(c); bk.className = 'kar-bk cnt'; if (!dpaint || dtick) K.cue('tick'); drawn.cnt = c; } }
                else if (drawn.cnt !== 0) { bk.textContent = '____'; bk.className = 'kar-bk'; drawn.cnt = 0; }
            }
        }
        // K6: the word buttons, from the line's start, every level
        var key = li + ':' + (x ? x.res || '' : '-');
        if (drawn.ch !== key) {
            var ch = document.getElementById('kar-ch');
            if (ch) ch.innerHTML = x ? x.choices.map(function (w, i) {
                var c2 = x.res ? (w === x.bl.ans ? ' ok' : w === x.pick ? ' bad' : '') : '', odd = x.choices.length % 2 && i === x.choices.length - 1 ? ' odd' : '';
                return '<button type="button" id="kar-c' + i + '" class="' + (c2 + odd).trim() + '"' + (x.res ? ' disabled' : '') + ' onclick="KAR.tap(' + i + ')">' + esc(w) + '</button>';
            }).join('') : '<div class="kar-wait" id="kar-wait">' + (li < 0 ? '♪ Get ready' : '♪ Sing along') + '</div>';
            drawn.ch = key;
            var m = document.getElementById('kar-msg'); if (m) { m.textContent = run.msg; m.className = 'kar-msg ' + run.mcls; }
            var sc = document.getElementById('kar-sc'); if (sc) sc.textContent = run.practice ? '✓ ' + run.right + ' / ' + run.items.length : '⭐ ' + num(run.score) + ' · ×' + run.combo;
        }
        // K9: the beat bar pulses on every beat (so a muted song never looks frozen)
        var bt = Math.floor(t / b.beat);
        if (bt !== drawn.beat) {
            var dots = document.querySelectorAll('#kar-beat i'), w4 = ((bt % 4) + 4) % 4;
            for (var d = 0; d < dots.length; d++) { dots[d].classList.toggle('on', d === w4); dots[d].classList.toggle('d', d === 0); }
            drawn.beat = bt;
        }
    }

    // ---- the end (K11) ------------------------------------------------------------------------------------------------------
    function finish() {
        var r = run; if (!r || r.done) return;
        r.done = true; stopAudio();
        r.items.forEach(function (x) { if (!x.res) { x.res = 't'; } });
        if (r.practice) { layer = 'p'; res.practiceLast = r; run = null; K.cue(r.right === r.items.length ? 'win' : 'lose'); K.render(); return; }
        var k = r.s.id + '-l' + r.lv, all = bests(), old = all[k];
        r.newBest = !old || r.score > old.s;
        if (r.newBest) { all[k] = { s: r.score, r: r.right, n: r.items.length }; K.put('karBest', JSON.stringify(all)); }
        res = r; layer = 1;
        K.cue(r.right === r.items.length ? 'win' : 'lose');
        K.render();   // the kit's log writes the one game_plays doc (K12)
        run = null;
    }
    function missed(r) { return r.items.filter(function (x) { return x.res !== 'o'; }); }
    function endView() { return layer === 2 ? missHtml() : layer === 'p' ? practiceHtml() : endHtml1(); }
    function endHtml1() {
        var r = res, n = r.items.length, m = missed(r).length, b = best(r.s.id, r.lv);
        var inner = '<div class="kar-score" id="kar-score"><b id="kar-pts">' + num(r.score) + '</b><small>' + esc(r.s.title) + ' · ' + ['🥄 Easy', '🥄🥄 Medium', '🥄🥄🥄 Hard'][r.lv - 1] + '</small>'
            + '<small id="kar-right">✓ ' + r.right + ' / ' + n + ' · best combo ×' + r.best + '</small>'
            + '<small id="kar-best"' + (r.newBest ? ' class="nb"' : '') + ' title="' + K.tt('', 'คะแนนดีสุดของเพลงนี้ ระดับนี้ (เครื่องนี้)', '이 노래 · 이 난이도 내 최고 (이 기기)') + '">' + (r.newBest ? '⭐ New best!' : '⭐ My best ' + num(b ? b.s : r.score)) + '</small></div>'
            + (m ? '<button type="button" class="kar-btn" id="kar-missbtn" onclick="KAR.layer(2)" title="' + K.tt('The lines you missed', 'บรรทัดที่พลาด', '놓친 줄') + '">📜 Missed words (' + m + ')</button>' : '');
        return K.endHtml('🎤 ' + (m ? 'Song done' : 'All right! 🎉'), inner);
    }
    function missHtml() {
        var r = res, b = r.b;
        var list = missed(r).map(function (x) {
            var L = b.lines[x.line], txt = L.toks.map(function (w) { return (w.sp ? ' ' : '') + (w.blank ? '<em>' + esc(w.w) + '</em>' : esc(w.w)); }).join('');
            var note = x.bl.note ? '<span class="nt" title="' + esc(x.bl.note[1]) + ' · ' + esc(x.bl.note[2]) + '">🚑 ' + esc(x.bl.note[0]) + '</span>' : '';
            return '<div id="kar-miss' + x.line + '">' + txt + '<small>' + (x.res === 't' ? '⏱ Too late' : '✗ You: ' + esc(x.pick)) + '</small>' + note + '</div>';
        }).join('');
        return '<div class="kar kar-end">' + K.top('📜 Missed words') + '<div class="kar-miss" id="kar-miss">' + list + '</div>'
            + '<div class="kar-endrow" style="display:flex;gap:8px"><button type="button" class="kar-btn" id="kar-back1" onclick="KAR.layer(1)" title="' + K.tt('Back to the score', 'กลับไปหน้าคะแนน', '점수로') + '">⬅ Back</button>'
            + '<button type="button" class="kar-go" id="kar-practice" style="flex:1;min-width:0" onclick="KAR.practice()" title="' + K.tt('Play just these lines · practice: no score', 'ฝึกเฉพาะบรรทัดเหล่านี้ · ไม่นับแต้ม', '이 줄만 연습 · 점수 없음') + '">↻ Missed only</button></div></div>';
    }
    function practiceHtml() {
        var p = res.practiceLast, n = p ? p.items.length : 0;
        return '<div class="kar kar-end">' + K.top('↻ Practice done')
            + '<div class="kar-score" id="kar-pscore"><b>✓ ' + (p ? p.right : 0) + ' / ' + n + '</b><small>Practice · no score, no ⭐, no 🏆</small></div>'
            + '<div class="kar-endrow" style="display:flex;gap:8px"><button type="button" class="kar-btn" id="kar-back1" onclick="KAR.layer(1)" title="' + K.tt('Back to the score', 'กลับไปหน้าคะแนน', '점수로') + '">⬅ Back</button>'
            + '<button type="button" class="kar-go" id="kar-practice" style="flex:1;min-width:0" onclick="KAR.practice()">↻ Missed only</button></div></div>';
    }
    function setLayer(n) { if (demo || !res) return; layer = n; K.render(); }
    function practice() { if (demo || !res) return; var ls = missed(res).map(function (x) { return x.line; }); if (!ls.length) return; begin(res.lv, Math.floor(Math.random() * 2147483647) + 1, ls); K.render(); }

    // ---- the kit's ❓ and 🔊 follow the song (K9 K10) -------------------------------------------------------------------------
    var tour0 = K.tour, tourEnd0 = K.tourEnd, sound0 = K.sound, away = false;
    K.tour = function () { pause(); tour0(); };
    K.tourEnd = function () { tourEnd0(); resume(); };
    // an app switch / a phone call pauses the song like ❓, and coming back goes on from the audio's own time ("What usually lies")
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { if (run && !run.done && !run.paused) { away = true; pause(); } }
        else if (away) { away = false; if (!K.touring()) resume(); }
    });
    K.sound = function () { sound0(); if (aud) aud.muted = !K.soundOn(); };

    // ---- V101.522 the step tutorial's host (karaoke-anim.js on game-tutor.js) ------------------------------------------------------
    /** paint a demo state s = { scr: 'lobby' | 'song' | 'end1' | 'end2', song, lv, t, run } with the game's own html; the game's
        run / res / layer / 🥄 level are put back at once, nothing is cued, no ⭐ is read */
    function paintAs(s, fn) {
        var r0 = run, s0 = res, l0 = layer, p0 = dpaint, g0 = dsong, v0 = K.cfg.lv;
        run = s.scr === 'song' ? s.run : null; res = s.scr === 'end1' || s.scr === 'end2' ? s.run : null; layer = s.scr === 'end2' ? 2 : 1;
        dpaint = true; dsong = s.song || 'label'; K.cfg.lv = s.lv || 1;
        try { return fn(); } finally { run = r0; res = s0; layer = l0; dpaint = p0; dsong = g0; K.cfg.lv = v0; }
    }
    /** a demo run: the song's blanks on level lv (+ extra lines with lv's first wrong words), choices shuffled by a fixed seed; no id, no audio */
    function demoRun(id, lv, extra, seed) {
        var s = S().get(id), b = S().build(s), r = rng(seed || 7), ls = S().blanks(b, lv).map(function (L) { return L.i; }).concat(extra || []);
        var items = ls.map(function (i) {
            var L = b.lines[i], wr = (S().wrong(L.blank, lv) || S().wrong(L.blank, 2).slice(0, lv === 1 ? 2 : 3));
            return { line: i, bl: L.blank, choices: shuffle([L.blank.ans].concat(wr), r), res: null, pick: null, pts: 0 };
        });
        return { id: 'demo', s: s, b: b, lv: lv, items: items, score: 0, combo: 0, best: 0, right: 0, done: false, practice: false, segs: null, seg: 0, msg: '', mcls: '', fb: null, paused: false, demo: true };
    }
    /** Try it stage 3: the real music from ms, one line; fn(t) every frame on the song's own time (a refused file = a quiet clock, as 🔇) */
    function liveStart(s, ms, fn) {
        liveStop();
        var L = live = { a: null, base: ms, at: performance.now(), fb: false, fn: fn, raf: 0 };
        var fall = function () { if (live === L && !L.fb) { L.fb = true; L.base = ms; L.at = performance.now(); } };
        try {
            var a = L.a = new Audio(S().get(s.song || 'label').src); a.preload = 'auto';
            try { a.currentTime = ms / 1000; } catch (e) { }
            a.muted = !K.soundOn();
            a.onerror = fall;
            var p = a.play(); if (p && p.catch) p.catch(fall);
        } catch (e) { L.a = null; fall(); }
        L.raf = requestAnimationFrame(function step() { if (live !== L) return; L.fn(liveNow()); if (live === L) L.raf = requestAnimationFrame(step); });
    }
    function liveNow() { var L = live; if (!L) return 0; if (L.fb || !L.a) return L.base + performance.now() - L.at; return typeof L.a.currentTime === 'number' ? L.a.currentTime * 1000 : L.base; }
    function liveStop() { var L = live; live = null; if (!L) return; if (L.raf) cancelAnimationFrame(L.raf); if (L.a) { L.a.onerror = null; try { L.a.pause(); } catch (e) { } } }

    window.karaokeOpen = function () { K.open(); };
    window.KAR = {
        K: K, pick: pick, tap: tap, layer: setLayer, practice: practice,
        // test hooks (scripts/karaoke-qa.cjs): a manual clock drives frames, never requestAnimationFrame
        _manual: function (on) { manual = !!on; if (manual && raf) { cancelAnimationFrame(raf); raf = 0; } },
        _frame: function () { frame(); },
        _now: now, _run: function () { return run; }, _res: function () { return res; }, _aud: function () { return aud; },
        _demo: {   // V101.522 for karaoke-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { liveStop(); stopAudio(); demo = d; dst = null; K.render(); },
            render: function () { K.render(); }, duck: function (on) { K.duck(on); }, cue: function (k) { K.cue(k); },
            put: function (k, v) { K.put(k, String(v)); },
            resume: function () { demo = null; dst = null; liveStop(); K.lobby(); },   // ▸ Play / ✕: back to the lobby
            tap: function (k, v) { if (demo && demo.tap) return demo.tap(k, v); },
            rules: function () { K.tour(); },   // 📄 Rules = the one-page tour; its ▸ / ✕ paints the tutorial again
            run: demoRun, song: function (id) { return S().build(S().get(id || 'label')); },
            /** the REAL screen drawn from a demo state (lobby · the song at a fixed time · the end, layer 1 or 2) */
            view: function (s) {
                dst = s;
                return paintAs(s, function () { return s.scr === 'lobby' ? K.lobbyHtml() : s.scr === 'end1' ? endHtml1() : s.scr === 'end2' ? missHtml() : playHtml(); });
            },
            /** the game's own mark (K7 K8: points, combo, colours) on a demo run: w = the word, null = ⏱ late */
            mark: function (s, li, w) { return paintAs({ scr: 'song', run: s.run, song: s.song, lv: s.lv }, function () { var x = item(li); if (x && !x.res) mark(x, w); return x; }); },
            /** the line on the screen at song time t (the game's curLine) */
            line: function (s, t) { return paintAs({ scr: 'song', run: s.run, song: s.song, lv: s.lv }, function () { return curLine(t); }); },
            /** Try it stage 3 only: the real clock + music for one line; draw() follows it (ticks on) */
            live: liveStart, liveStop: liveStop, liveNow: liveNow, liveOn: function () { return !!live; }, liveAud: function () { return live && live.a; },
            liveDraw: function (s) { if (!demo || dst !== s) return; dtick = true; try { paintAs(s, function () { draw(s.t); }); } finally { dtick = false; } }
        }
    };
})();
