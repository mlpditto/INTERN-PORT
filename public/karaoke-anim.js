/* V101.522 🎤 KARA-O · the step tutorial (owner "ทำ Step by Step Tutorial"; script approved by the owner 2026-12-11, voice Botnoi Ava,
   docs/features/karaoke-tutorial.md), on the shared engine public/game-tutor.js — the same build as 🔦 escape-anim.js / ◈ mosaic-anim.js.
   A) 8 steps on the REAL song screen (karaoke.js paints it from this file's state through KAR._demo) with 🏷️ Read It First (label,
   96 BPM) on 🥄 Easy, each with a glowing outline on the place it explains: 1 the songs, then the 🥄 level rail · 2 the two lyric lines,
   the lit word walks, the beat dots · 3 the blank of line 1 + the word buttons · 4 3 · 2 · 1 (a soft tick per count) · 5 the teacher
   taps อ่านฉลาก: green, +100, combo 1 · 6 line 4 (ห้ามขับ) runs out: red, ⏱, combo 0 · 7 the end: 310 · ✓ 3 / 4 · best combo ×2 · ⭐ ·
   🏆, then 📜 Missed words (the ห้ามขับ line) · 8 ↻ Missed only, then 🥄🥄🥄 in the lobby.
   FROZEN MUSIC (T2): the backing track never plays in A and the song's clock is never read — every picture is a fixed song time from
   this file (stateAt), so ⏭ / ↺ rebuild the same score, combo, colours and count. Scores come from the game's own mark() (K7 K8).
   B) ▸ Try it (nothing timed, scored or saved): 1 line 6, no clock (a miss = ✗ on that button + hint b3, the 2nd fills ใช้ภายนอก,
   Next ▸) · 2 line 7, the 3 · 2 · 1 loops slowly and waits (a miss = hint b5, the 2nd fills วันหมดอายุ) · 3 line 8 (พ้นมือ) with
   the real music and the real clock, one time (it starts when voice b6 ends; late or wrong = red as in the game, b8, ↺ Again once
   or Next ▸; right = b7). Line 8 has no 🥄 Easy blank in the song, so its buttons are พ้นมือ + the first two 🥄🥄 wrong words.
   Then "Ready!" → ▸ Play. Nothing writes game_plays, ⭐ karBest, 🏆 or GameLog; the picked song (karSong) and level (karLevel)
   stay as they were.
   Captions EN on screen; the Thai line (= the teacher's voice) is the on-screen subtitle under it (V101.522, game-tutor V101.521), title = TH · KR. Voices public/karaoke-voice/a1…a8 (steps) and
   b1…b8 (Try it) — a missing file falls back to the engine's 🔈 Listen + silent timer (demo) or stays quiet (Try it).
   Opens paused on step 1 with ▶ Start tutorial (owner rule V101.460); the first open (karAnimSeen) and ❓ (outside a song) replay
   it; 📄 Rules = the game's one-page tour. window.KarAnim. */
(function () {
    'use strict';
    var D = function () { return window.KAR && KAR._demo; };
    var SONG = 'label', BEAT = 625;
    /** a caption: English on screen, the Thai subtitle under it; the title = Thai, then Korean */
    function cap(en, th, kr) { return [en, th, kr]; }   // V101.522: cap[1] = the Thai line alone (game-tutor V101.521 shows it as the subtitle)

    // ---- the demo state: one fixed song time each, the fixture run (Read It First, 🥄 Easy, blanks on lines 1 · 4 · 6 · 7) -------------
    function fresh(scr, t) { return { scr: scr, song: SONG, lv: 1, t: t || 0, run: D().run(SONG, 1, null, 7), sub: 0, tap: -1, no: [] }; }
    function word(st, li) { var x = item(st, li); return x ? x.bl.ans : ''; }
    function item(st, li) { var r = st.run.items; for (var k = 0; k < r.length; k++) if (r[k].line === li) return r[k]; return null; }
    function idx(st, li, w) { var x = item(st, li); return x ? x.choices.indexOf(w) : -1; }
    /** the game's own mark (K7 K8) on the demo run: w = the word, null = ⏱ late */
    function hit(st, li, w) { return D().mark(st, li, w === undefined ? word(st, li) : w); }
    /** the fixture: line 1 ✓ · line 4 ⏱ · line 6 ✓ · line 7 ✓ = 100 + 0 + 100 + 110 = 310, ✓ 3 / 4, best combo 2 */
    function fixture(st) { hit(st, 0); hit(st, 3, null); hit(st, 5); hit(st, 6); st.run.done = true; return st; }

    var STEPS = [
        { say: ['a1'], scene: 'lobby', fx: 'kara-pop', cap: cap('Pick a song and a level.', 'เลือกเพลงหนึ่งเพลงก่อนนะคะ แต่ละเพลงสอนเรื่องยาคนละเรื่อง แล้วเลือกระดับความยากค่ะ', '노래와 난이도를 골라요.') },
        { say: ['a2'], scene: 'lyrics', fx: 'kara-pop', cap: cap('Lyrics show two lines. The lit word follows the music.', 'เนื้อเพลงขึ้นทีละสองบรรทัดค่ะ คำที่สว่างคือคำที่เพลงกำลังร้อง จุดด้านล่างเต้นตามจังหวะนะคะ', '가사는 두 줄씩 나와요. 빛나는 단어가 음악을 따라가요.') },
        { say: ['a3'], scene: 'blank', fx: 'kara-pop', cap: cap('A blank comes. Word buttons show when its line starts.', 'บางคำเป็นช่องว่างค่ะ พอถึงบรรทัดที่มีช่องว่าง ปุ่มคำตอบจะขึ้นใต้เนื้อเพลงทันทีนะคะ', '빈칸이 있는 줄이 시작되면 단어 버튼이 나와요.') },
        { say: ['a4'], scene: 'count', cap: cap('3 · 2 · 1 counts down to the blank. Tap before it ends.', 'ช่องว่างจะนับสาม สอง หนึ่ง ตามจังหวะค่ะ ต้องแตะคำตอบก่อนนับจบนะคะ', '3·2·1이 끝나기 전에 눌러요.') },
        { say: ['a5'], scene: 'right', cap: cap('Right: +100, and the combo grows.', 'ตอบถูกได้ร้อยแต้มค่ะ และคอมโบเพิ่มขึ้น ตอบถูกติดกันโบนัสจะมากขึ้นเรื่อยๆ นะคะ', '맞으면 100점, 콤보가 올라가요.') },
        { say: ['a6'], scene: 'late', cap: cap('Late or wrong: the right word shows in red. Combo goes back to 0.', 'ถ้าช้าหรือตอบผิด คำที่ถูกจะขึ้นเป็นสีแดงให้จำไว้ค่ะ แต่คอมโบจะกลับเป็นศูนย์นะคะ', '늦거나 틀리면 정답이 빨간색으로 나오고 콤보는 0이 돼요.') },
        { say: ['a7'], scene: 'end', fx: 'kara-pop', cap: cap('At the end, 📜 shows the words you missed.', 'จบเพลงแล้วจะเห็นคะแนน กดปุ่มคำที่พลาดเพื่อดูบรรทัดที่ตอบไม่ทันได้ค่ะ', '끝나면 📜에서 놓친 단어를 봐요.') },
        { say: ['a8'], scene: 'practice', cap: cap('↻ Missed only practises those lines, no score. Hard has closer choices.', 'กดฝึกเฉพาะบรรทัดที่พลาดได้ ไม่นับคะแนนค่ะ ระดับยากตัวเลือกจะคล้ายกันมากขึ้น ต้องจำให้แม่นนะคะ', '↻는 놓친 줄만 연습해요. 어려움은 보기가 더 비슷해요.') }
    ];
    // the fixed song times (ms): line 1 = 5000–15000, its blank อ่านฉลาก at 10625 (the count 3 · 2 · 1 from 8750); line 4's ห้ามขับ at 40000
    var A2 = [5000, 6250, 7188], A3 = 8438, A4 = [8800, 9400, 10000], A6 = [38200, 38800, 39400, 40050];
    /** the state at the start of step k (made fresh, so ⏭ and ↺ always land on the same picture) */
    function stateAt(k) {
        var sc = STEPS[k].scene, st;
        if (sc === 'lobby') return fresh('lobby');
        if (sc === 'lyrics') return fresh('song', A2[0]);
        if (sc === 'blank') return fresh('song', A3);
        if (sc === 'count') return fresh('song', A4[0]);
        if (sc === 'right') return fresh('song', A4[2]);
        if (sc === 'late') { st = fresh('song', A6[0]); hit(st, 0); st.run.msg = ''; st.run.mcls = ''; return st; }
        if (sc === 'end') return fixture(fresh('end1'));
        st = fixture(fresh('end2')); return st;   // practice: layer 2 first
    }
    function view(st) { return D().view(st); }
    function enter(k, T) {
        var sc = STEPS[k].scene, st = T.st();
        if (sc === 'lobby') T.later(2600, function () { if (!st.sub) { st.sub = 1; T.paint(); } });
        if (sc === 'lyrics') A2.slice(1).forEach(function (t, n) { T.later(1100 * (n + 1), function () { if (st.t < t) { st.t = t; T.paint(); } }); });
        if (sc === 'count') {
            T.cue('tick');
            A4.slice(1).forEach(function (t, n) { T.later(900 * (n + 1), function () { if (st.t < t) { st.t = t; T.cue('tick'); T.paint(); } }); });
        }
        if (sc === 'right') T.later(1200, function () { if (st.tap < 0) { st.tap = idx(st, 0, word(st, 0)); hit(st, 0); T.cue('ok'); T.fx('kara-pop'); T.paint(); } });
        if (sc === 'late') {
            T.cue('tick');
            A6.slice(1, 3).forEach(function (t, n) { T.later(900 * (n + 1), function () { if (st.t < t) { st.t = t; T.cue('tick'); T.paint(); } }); });
            T.later(2700, function () { if (!item(st, 3).res) { st.t = A6[3]; hit(st, 3, null); T.cue('bad'); T.fx('kara-pop'); T.paint(); } });
        }
        if (sc === 'end') T.later(2800, function () { if (st.scr === 'end1') { st.scr = 'end2'; T.cue('tap'); T.fx('kara-pop'); T.paint(); } });
        if (sc === 'practice') T.later(3000, function () { if (st.scr === 'end2') { st.scr = 'lobby'; st.lv = 3; T.cue('tap'); T.fx('kara-pop'); T.paint(); } });
    }
    function beat(f, T) {   // a voice that ended early: the step's picture complete
        var st = T.st();
        if (f === 'a1') st.sub = 1;
        if (f === 'a2') st.t = A2[2];
        if (f === 'a4') st.t = A4[2];
        if (f === 'a5' && st.tap < 0) { st.tap = idx(st, 0, word(st, 0)); hit(st, 0); }
        if (f === 'a6' && !item(st, 3).res) { st.t = A6[3]; hit(st, 3, null); }
        if (f === 'a7') st.scr = 'end2';
        if (f === 'a8') { st.scr = 'lobby'; st.lv = 3; }
        T.fx(''); T.paint();
    }
    function mark(T) {   // what this step is about, on the real screen
        var sc = T.scene(), st = T.st(), hl = T.hl;
        if (sc === 'lobby') hl(st.sub ? '.kar-pick' : '#kar-songs');
        if (sc === 'lyrics') { hl('#kar-lyr'); hl('#kar-beat'); }
        if (sc === 'blank') { hl('#kar-bk0'); hl('#kar-ch'); }
        if (sc === 'count') hl('#kar-bk0');
        if (sc === 'right') { if (st.tap < 0) hl('#kar-ch'); else { hl('#kar-c' + st.tap); hl('#kar-bk0'); hl('#kar-msg'); hl('#kar-sc'); } }
        if (sc === 'late') { hl('#kar-bk3'); if (item(st, 3).res) { hl('#kar-msg'); hl('#kar-sc'); } }
        if (sc === 'end') { if (st.scr === 'end1') { hl('#kar-score'); hl('#kar-missbtn'); } else hl('#kar-miss3'); }
        if (sc === 'practice') hl(st.scr === 'end2' ? '#kar-practice' : '#kar-lv3');
        if (sc === 'try') tryMark(T);
    }

    // ---- ▸ Try it: the player's own taps on the real song screen — nothing scored or saved -------------------------------------------
    // the song times: line 6 (ใช้ภายนอก at 58750) before its count · line 7 (วันหมดอายุ at 67813) looping 3 · 2 · 1 · line 8 (พ้นมือ at
    // 77500) played from the end of line 7 (72500) for real
    var T1 = 55938, LOOP = [66000, 66600, 67250], T3 = 72500;
    function tryState() {
        var st = fresh('song', T1);
        st.run = D().run(SONG, 1, [7], 7); st.run.items = st.run.items.filter(function (x) { return x.line >= 5; });   // lines 6 · 7 · 8
        return st;
    }
    function armed(k, st) { return window.KarAnim && KarAnim.active() && KarAnim._try() === k && KarAnim._st() === st; }
    function stopLoop(st) { if (st.iv) { clearInterval(st.iv); st.iv = 0; } }
    /** stages 1–2: a word tap with no clock — right = the game's mark (green, +points, combo); wrong = ✗ on that button, nothing else */
    function calm(li, next, T, v) {
        var st = T.st(), x = item(st, li); if (!x || x.res || !x.choices[v]) return;
        var w = x.choices[v];
        if (w === x.bl.ans) { stopLoop(st); hit(st, li, w); T.cue('ok'); STAGES[next].say = next === 1 ? ['b2', 'b4'] : 'b6'; return true; }
        if (st.no.indexOf(v) >= 0) return;   // a button already ✗ (disabled) counts once
        st.no.push(v);
        st.run.msg = '✗ Not this one'; st.run.mcls = 'bad'; T.paint(); return false;
    }
    function show(li, next, T) {   // the 2nd miss: the answer fills (green), then Next ▸
        var st = T.st(); stopLoop(st); st.no = []; hit(st, li); STAGES[next].say = next === 1 ? 'b4' : 'b6'; T.paint();
    }
    /** stage 3: the line on the real clock (KAR._demo.live), from the end of line 7, once — a ⏱ late knocks on the engine as a miss */
    function goLive(st) {
        st.t = T3; st.live = true; st.no = [];
        D().live(st, T3, function (t) {
            if (!armed(2, st)) return D().liveStop();
            st.t = t; var x = item(st, 7);
            if (x && !x.res && t >= x.bl.t) { D().tap('late'); return; }
            D().liveDraw(st);
        });
    }
    var STAGES = [
        { say: 'b1', fx: 'kara-pop', cap: cap('Fill the blank: line 6.', 'ลองเล่นเองนะคะ บรรทัดนี้เพลงจะรอเรา เลือกคำที่ถูกแล้วแตะได้เลยค่ะ', '6번째 줄 빈칸을 채워요.'),
            hint: { say: 'b3', cap: cap('Read the end of the line again: which medicine must never be eaten?', 'ลองอ่านท้ายประโยคอีกครั้งนะคะ ยาแบบไหนที่ห้ามเอามากินคะ', '줄 끝을 다시 읽어요: 먹으면 안 되는 약은?') },
            reveal: { cap: cap('The answer: ใช้ภายนอก (for outside use only, never eaten) · Next ▸', 'เฉลย: ใช้ภายนอก ยาใช้ภายนอกห้ามเอามากิน · กด Next ▸', '정답: ใช้ภายนอก (외용, 먹지 않아요) · Next ▸'), show: function (T) { show(5, 1, T); } },
            tap: function (kind, v, T) { if (kind === 'word') return calm(5, 1, T, v); } },
        { say: ['b2', 'b4'], fx: 'kara-pop', cap: cap('Watch the 3 · 2 · 1, then tap.', 'ต่อไปดูช่องว่างนับสาม สอง หนึ่ง แล้วแตะคำที่ถูกนะคะ', '3·2·1을 보고 눌러요.'),
            hint: { say: 'b5', cap: cap('Before you use a medicine, check the date it runs out. Try again.', 'ก่อนใช้ยาต้องดูวันที่ยาหมดอายุนะคะ ลองอีกครั้งค่ะ', '약을 쓰기 전에 유통기한을 봐요. 다시 해 봐요.') },
            reveal: { cap: cap('The answer: วันหมดอายุ (the expiry date) · Next ▸', 'เฉลย: วันหมดอายุ · กด Next ▸', '정답: วันหมดอายุ (유통기한) · Next ▸'), show: function (T) { show(6, 2, T); } },
            enter: function (T) {   // the count loops slowly and waits (no clock: the window never closes)
                var st = T.st(), n = 0; st.no = []; st.run.msg = ''; st.run.mcls = ''; st.t = LOOP[0]; stopLoop(st);
                setTimeout(function () {
                    if (!armed(1, st)) return;
                    st.iv = setInterval(function () {
                        if (!armed(1, st) || item(st, 6).res) return stopLoop(st);
                        n = (n + 1) % LOOP.length; st.t = LOOP[n]; D().liveDraw(st);
                    }, 1100);
                }, 0);
            },
            tap: function (kind, v, T) { if (kind === 'word') return calm(6, 2, T, v); } },
        { say: 'b6', fx: 'kara-pop', cap: cap('Now on the beat.', 'คราวนี้เพลงเล่นจริงแล้วค่ะ ฟังจังหวะ แล้วแตะคำตอบให้ทันก่อนนับจบนะคะ', '이제 박자에 맞춰요.'),
            hint: { say: 'b8', cap: cap('A little late. ↺ Again, or Next ▸.', 'ช้าไปนิดเดียวค่ะ ลองอีกรอบ หรือไปต่อก็ได้นะคะ', '조금 늦었어요. ↺ 다시, 또는 Next ▸.') },
            enter: function (T) {   // the music waits for the teacher (b6) to finish, then plays line 8 once
                var st = T.st(); stopLoop(st); st.t = T3; st.live = false; st.again = false; st.no = []; st.run.msg = ''; st.run.mcls = '';
                st.keep = { score: st.run.score, combo: st.run.combo, best: st.run.best, right: st.run.right };
                STAGES[3].say = null;
                var wait = setInterval(function () {
                    if (!armed(2, st)) return clearInterval(wait);
                    if (T.speaking() || st.live) return;
                    clearInterval(wait); goLive(st);
                }, 250);
            },
            tap: function (kind, v, T) {
                var st = T.st(), x = item(st, 7);
                if (kind === 'next') { if (!x.res || x.res === 'o') return; D().liveStop(); STAGES[3].say = null; return true; }
                if (kind === 'again') {
                    if (st.again || !x.res || x.res === 'o' || D().liveOn()) return;
                    st.again = true; x.res = null; x.pick = null; x.pts = 0;
                    Object.keys(st.keep).forEach(function (k) { st.run[k] = st.keep[k]; }); st.run.msg = ''; st.run.mcls = '';
                    T.fx(''); goLive(st); T.paint(); return;
                }
                if (kind === 'late') { if (x.res) return; D().liveStop(); hit(st, 7, null); return false; }   // ⏱ as in the game: red, combo 0
                if (kind !== 'word' || !D().liveOn() || x.res || st.t < st.run.b.lines[7].start) return;
                var w = x.choices[v]; if (w == null) return;
                D().liveStop(); hit(st, 7, w);
                if (w === x.bl.ans) { STAGES[3].say = 'b7'; T.cue('ok'); return true; }
                return false;   // ✗ as in the game: the right word in red
            } },
        { say: null, fx: 'kara-pop', end: true, cap: cap('Ready!', 'พร้อมเล่นจริงแล้วค่ะ กด ▸ Play ได้เลย', '준비됐어요!'),
            enter: function (T) { D().liveStop(); stopLoop(T.st()); } }
    ];
    function tryMark(T) {
        var k = T.tri(), st = T.st(), hl = T.hl, x;
        if (k === 0 || k === 1) {
            x = item(st, k === 0 ? 5 : 6);
            st.no.forEach(function (i) { var b = document.getElementById('kar-c' + i); if (b) { b.classList.add('bad'); b.disabled = true; } });
            if (x.res) { hl('#kar-c' + x.choices.indexOf(x.bl.ans)); hl('#kar-bk' + x.line); } else { hl('#kar-bk' + x.line); hl('#kar-ch'); }
        }
        if (k === 2) {
            x = item(st, 7);
            if (x.res) { hl('#kar-bk7'); hl('#kar-msg'); } else hl(st.t >= st.run.b.lines[7].start ? '#kar-ch' : '#kar-lyr');
            var bar = document.getElementById('kara-bar');
            if (bar && x.res && x.res !== 'o' && !document.getElementById('kara-again')) {
                bar.insertAdjacentHTML('beforeend', '<div class="kara-endrow" id="kara-again">'
                    + (st.again ? '' : '<button type="button" class="kara-back" id="kara-again1" onclick="KAR._demo.tap(\'again\')" title="ลองบรรทัดนี้อีกครั้ง · 이 줄 다시">↺ Again</button>')
                    + '<button type="button" class="kar-go" id="kara-next" onclick="KAR._demo.tap(\'next\')" title="ต่อไป · 다음">Next ▸</button></div>');
            }
        }
        if (k === 3) { hl('#kar-sc'); hl('#kar-msg'); }
    }

    var M = '#karModal .kara';
    var CSS = M + ' #kar-help{display:none}'
        + M + ':not(.kara-try) .kar button{pointer-events:none}' + M + ' .kar .kar-top button{pointer-events:auto}'   // the demo screen only shows; 🔊 ✕ still work
        + M + '.still .kar-beat i{transition:none}'
        + '#karModal .kara-bar button{font-family:inherit;margin:0;box-shadow:none;cursor:pointer;width:auto;min-height:0}'
        + '#karModal .kara-bar>.kar-go,#karModal .kara-bar .kara-endrow{width:100%}#karModal .kara-bar .kara-endrow{display:flex;gap:8px}#karModal .kara-bar .kara-endrow .kar-go{flex:1;min-height:48px}'
        + '#karModal .kara-bar .kara-endrow .kara-back{flex:none;min-height:48px;padding:0 14px;border:1px solid #4c3a7a;border-radius:14px;background:#221a3d;color:#fbcfe8;font-weight:800;font-size:1em;white-space:nowrap;cursor:pointer}'
        + '#karModal .kara-pop .kar-msg,#karModal .kara-pop .kar-score,#karModal .kara-pop .kar-miss,#karModal .kara-pop .kar-songs,#karModal .kara-pop .kar-bk{animation:kara-pop .45s ease-out}'
        + '@keyframes kara-pop{from{transform:scale(.96);opacity:.5}}';
    window.KarAnim = GameTutor.create({
        name: 'KarAnim', pre: 'kara', scope: '#karModal', dir: 'karaoke-voice/', seen: 'karAnimSeen',
        host: D, ready: function () { return !!(D() && window.KarSongs && KarSongs.get(SONG)); },
        steps: STEPS, stateAt: stateAt, view: view, enter: enter, beat: beat, mark: mark, rules: function () { KAR._demo.rules(); },
        cls: { go: 'kar-go', back: 'kara-back', endrow: 'kara-endrow' },
        theme: { bg: '#170f2b', line: '#be185d', ink: '#fbcfe8', cap: '#fff', btn: '#221a3d', btnLine: '#4c3a7a', dot: '#3b2a5e', done: '#be185d', now: '#f472b6', hl: '#facc15', glow: 'rgba(250,204,21,.35)' },
        css: CSS, tryIt: { state: tryState, stages: STAGES }
    });
    window.KarAnim._fixture = function () { return fixture(fresh('end1')); };   // for the QA script
})();
