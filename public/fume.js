/* V101.496 🧪 Fume Hall · walk 9 lab rooms vs 🤖, read your own test strip and the 🧭 Scout's mask, share the clean rooms' 🧪 samples,
   game 18 (owner approved 2026-12-08 with fix B, docs/features/fume-hall.md; our own game, our own name, art and look — the mechanic
   family "hidden hazard rooms + a known count + limited protection" only). On the 🧰 game kit (game-kit.js): popup, 🎵 (the BGM-only
   toggle, kept as fhMusic — the track is picked later) / 🔊 / ❓ / ✕, the one-page tour (the doc's 6 rules-page lines, English first
   + Thai under; voices recorded later), the lobby (seats 3 · 4 · 5 · 6, 🥄 levels, kept as fhSeats / fhLevel), the bot seats, the end
   row and 🏆 All time Top 5 come from GameKit. Rules + bots in fume-rules.js.
   A room: the 🧭 Scout picks 😷 Mask / 🙂 No mask first, in public (⏱ 12 s, out of time = 🙂) → everyone else picks in secret
   (⏱ 12 s, out of time = 🙂), the seat strip shows ⏳ / ✅ only → the reveal (🟢 Clean / ☣ Fumes, everyone's pick, 🧯 spent, 🫁 lost,
   🏥 the clinic, 🧪 +n each) → ▸ Next (with bots the reveal waits for the tap). After room 9 or once ≤ 1 seat is still in: places,
   the per-room line, 🏆. 📄 Rules and the Room log open any time in play.
   Rules 4 + 12: every screen, sound and aria-live line is drawn from FumeRules.view(g, 0) only — my own strip, never another seat's
   strip, the closed rooms, or another seat's secret pick before the reveal.
   game_plays: game 'fume', mode '<n>p-l<lv>', rounds = the rooms played, score = my 🧪 (0 from the clinic), win 'w' on a (shared)
   1st place, res = one code a room I walked ('cm' 'cn' 'fm' 'fn'). Opens at LV.6 (game-lock.js, owner 2026-12-08).
   Clue B1 (rule 2b): 3 wings of 3 doors, each wing's ☣ sign shows once reached (room 4 shows B and C); 🧯 2; a Scout who chose 🙂
   in a 🟢 room gets 🧭 +3 🧪 (shown in the reveal).
   🚪 Forks F1–F9 (owner approved 2026-12-09, tune A): after rooms 3, 6 and 9 (while ≥ 2 seats are in) the fork screen
   "🚪 Fork · Wing A" — the clue card (from the run's public history), 🚪 Left / 🚪 Right picked in secret (⏱ 15 s, out of time =
   the wrong door) → the fork reveal (☣ behind which door, everyone's door, 🧪 −3 wrong / 🧪 +3 right). The 7th rules line has no voice
   yet (voices: 6). res adds 'dr' / 'dw' / 'dt' (shown 🚪🧪 · 🚪💥 · 🚪⏱💥).
   window.fumeOpen, window.FH (tests; window.Fume = the same). Stage 2 (own PR): 🌐 friends rooms with the strips kept server-side. */
(function () {
    'use strict';
    var R = function () { return window.FumeRules; };
    var g = null, ui = null, rulesOpen = false;
    var MS = { gap: 450 }, SEC = { room: 12, fork: 15 };
    var DOOR = { left: ['🚪', 'Left', 'ประตูซ้าย', '왼쪽 문'], right: ['🚪', 'Right', 'ประตูขวา', '오른쪽 문'] }, DN = [['Left', 'Right'], ['ซ้าย', 'ขวา'], ['왼쪽', '오른쪽']];
    var PICK = { mask: ['😷', 'Mask', 'ใส่หน้ากาก', '마스크 쓰기'], none: ['🙂', 'No mask', 'ไม่ใส่หน้ากาก', '마스크 없이'] };
    var TOUR = [
        ['เดินผ่านห้องแล็บเก้าห้อง แบ่งเป็นสามปีก มีสี่ห้องที่แก๊สรั่ว ป้ายของแต่ละปีกบอกว่าในปีกนั้นรั่วกี่ห้องค่ะ', 'Walk through 9 lab rooms in 3 wings. 4 rooms leak — each wing\'s sign says how many inside it.', '실험실 9곳, 구역 3개 · 4곳에서 가스가 새요 · 구역 표지판이 그 안에 몇 곳인지 알려줘요'],
        ['คุณมีปอดสามช่องและไส้กรองสองอัน เข้าห้องที่มีแก๊สโดยไม่ใส่หน้ากาก เสียปอดหนึ่งช่อง ถ้าปอดหมดต้องไปห้องพยาบาลค่ะ', 'You have 🫁 3 lungs and 🧯 2 filters. Fumes without a mask cost 1 🫁. At 0 you go to the clinic.', '🫁 폐 3 · 🧯 필터 2 · 마스크 없이 가스를 만나면 🫁 −1 · 0이면 진료소로'],
        ['ทุกห้องคุณได้แถบตรวจของตัวเอง ถูกเจ็ดในสิบครั้ง ไม่มีใครเห็นนอกจากคุณค่ะ', 'Each room you get your own test strip. It is right 7 times in 10. Nobody else sees it.', '방마다 나만의 검사지 · 10번 중 7번 맞아요 · 다른 사람은 못 봐요'],
        ['หัวหน้าสำรวจเลือกใส่หน้ากากหรือไม่ใส่ก่อน ให้ทุกคนเห็น แล้วคนอื่นเลือกแบบลับค่ะ', 'The 🧭 Scout chooses 😷 or 🙂 first, out loud. Then everyone else chooses in secret.', '🧭 정찰대장이 먼저 😷 또는 🙂를 공개로 골라요 · 나머지는 비밀로'],
        ['ใส่หน้ากากใช้ไส้กรองหนึ่งอัน ห้องที่ไม่รั่วมีตัวอย่างสิบสองชิ้น แบ่งให้ทุกคนที่ไม่ใส่หน้ากาก หัวหน้าสำรวจที่ไม่ใส่หน้ากากได้เพิ่มอีกสามชิ้นค่ะ', 'A mask uses a filter. Clean rooms share 12 🧪 among everyone without a mask — a bare Scout gets 3 more.', '마스크는 필터 1개 · 깨끗한 방의 🧪 12개는 마스크 안 쓴 사람끼리 · 마스크 안 쓴 정찰대장은 3개 더'],
        ['อย่าโดนส่งห้องพยาบาล และเก็บตัวอย่างให้ได้มากที่สุดจึงจะชนะ แต่ละห้องมีเวลาสิบสองวินาที ถ้าหมดเวลาถือว่าไม่ใส่หน้ากากค่ะ', 'Stay out of the clinic with the most 🧪 to win. ⏱ 12 s a room — out of time means no mask.', '진료소에 가지 않고 🧪가 가장 많으면 승리 · ⏱ 방마다 12초 · 시간 초과 = 마스크 없음'],
        ['จบแต่ละปีกจะเจอทางแยก อ่านคำใบ้แล้วเลือกประตู เลือกผิดเสียตัวอย่างสามชิ้น เลือกถูกได้เพิ่มสามชิ้นค่ะ', '🚪 After each wing, a fork: read the clue, pick a door. Wrong door −3 🧪, right door +3 🧪.', '구역이 끝나면 갈림길 · 단서를 읽고 문을 골라요 · 틀리면 🧪 −3, 맞으면 🧪 +3']];   // F9: line 7 (no voice yet)
    var CSS = '#fhModal .fh-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:900;color:#a7f3d0;font-size:.92em;min-width:0}#fhModal .fh-head span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#fhModal .fh-head small{color:#86efac;font-weight:800;font-size:.82em;white-space:nowrap}'
        + '#fhModal .fh-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
        + '#fhModal .fh-doors{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:3px}#fhModal .fh-doors>div{border:1px solid #1f4d42;border-radius:8px;background:#16302a;text-align:center;padding:2px 0;font-size:.7em;font-weight:800;color:#86efac;min-width:0;white-space:nowrap;overflow:hidden}'
        + '#fhModal .fh-doors>div b{display:block;font-size:1.35em;line-height:1.25}#fhModal .fh-doors>div.shut b{opacity:.45}#fhModal .fh-doors>div.now{border-color:#34d399;box-shadow:0 0 0 1px #34d399;background:#134e4a}#fhModal .fh-doors>div.f{background:#3b1d2e;border-color:#7e2a55}#fhModal .fh-doors>div.c{background:#123828;border-color:#166534}'
        + '#fhModal .fh-wings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:-4px}#fhModal .fh-wings>span{text-align:center;font-size:.72em;font-weight:900;color:#86efac;border-bottom:2px solid #1f4d42;white-space:nowrap;overflow:hidden}#fhModal .fh-wings>span.on{color:#fbcfe8;border-color:#a21caf}#fhModal .fh-wings>span.on.z{color:#bbf7d0;border-color:#16a34a}#fhModal .fh-doors>div.wl{margin-left:3px}'
        + '#fhModal .fh-sum{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:.78em;font-weight:800;color:#86efac}'
        + '#fhModal .fh-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;border-radius:12px;padding:6px 10px;font-weight:900;font-size:.88em;border:1px solid #1f4d42;background:#16302a;color:#f0fdf4}#fhModal .fh-strip.f{background:#3b1d2e;border-color:#a21caf}#fhModal .fh-strip.c{background:#123828;border-color:#16a34a}#fhModal .fh-strip small{font-weight:700;color:#cbd5e1;font-size:.82em;white-space:nowrap}'
        + '#fhModal .fh-scout{text-align:center;font-weight:900;font-size:.88em;color:#f0fdf4}'
        + '#fhModal .fh-seats.wrap{grid-auto-flow:row;grid-template-columns:repeat(3,minmax(0,1fr))}#fhModal .fh-seat .st{font-size:1em;line-height:1.15;min-height:1.15em}#fhModal .fh-seat .rs{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;font-weight:800}#fhModal .fh-seat .sm{color:#f0fdf4;font-weight:900;white-space:nowrap}'
        + '#fhModal .fh-seat.out{opacity:.6}#fhModal .fh-seat.sc{border-color:#34d399}'
        + '#fhModal .fh-picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#fhModal .fh-picks button{min-height:64px;border:2px solid #1f4d42;border-radius:16px;background:#16302a;color:#f0fdf4;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;padding:4px 2px}'
        + '#fhModal .fh-picks button b{font-size:1.6em;line-height:1}#fhModal .fh-picks button small{font-size:.76em;white-space:nowrap}#fhModal .fh-picks button:disabled{opacity:.4;cursor:default}#fhModal .fh-picks button.on{border-color:#34d399;background:#134e4a;opacity:1}'
        + '#fhModal .fh-btn{border:0;border-radius:14px;background:#0f766e;color:#fff;font-weight:900;font-size:1em;padding:10px 12px;min-height:48px;white-space:nowrap}#fhModal .fh-btn.ghost{background:#16302a;border:1px solid #1f4d42;color:#f0fdf4}'
        + '#fhModal .fh-msg{text-align:center;font-weight:800;color:#a7f3d0;font-size:.88em;min-height:1.2em}'
        + '#fhModal .fh-rv{display:flex;flex-direction:column;gap:5px}#fhModal .fh-rv>div{background:#16302a;border:1px solid #1f4d42;border-radius:12px;padding:6px 10px;font-weight:800;font-size:.84em;color:#f0fdf4;line-height:1.35}'
        + '#fhModal .fh-rv>div small{display:block;color:#86efac;font-weight:700;font-size:.88em}#fhModal .fh-rv .f{background:#3b1d2e;border-color:#7e2a55;color:#fbcfe8}#fhModal .fh-rv .c{background:#123828;border-color:#166534;color:#bbf7d0}#fhModal .fh-rv .k{background:#3b1219;border-color:#7f1d1d;color:#fecaca}'
        + '#fhModal .fh-tbl{width:100%;border-collapse:collapse;font-size:.8em;font-weight:700;table-layout:fixed}#fhModal .fh-tbl td,#fhModal .fh-tbl th{padding:5px 3px;border-bottom:1px solid #1f4d42;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#fhModal .fh-tbl th{color:#6b9a8b;font-size:.86em;font-weight:900}#fhModal .fh-tbl td.nm{text-align:left}#fhModal .fh-tbl tr.me td{color:#34d399}'
        + '#fhModal .fh-res{border-radius:14px;padding:10px;text-align:center;font-weight:900;background:#16302a;color:#f0fdf4}#fhModal .fh-res.win{background:#123828;color:#bbf7d0}#fhModal .fh-res small{display:block;font-weight:700;font-size:.8em;color:#e2e8f0;margin-top:2px;white-space:normal;word-break:break-word}'
        + '#fhModal .fh-h{font-weight:900;color:#a7f3d0;font-size:.9em;text-align:center}#fhModal .fh-sub{font-size:.76em;color:#86efac;text-align:center;font-weight:700}'
        + '#fhModal .fh-tabs{display:flex;gap:6px}#fhModal .fh-tabs button{flex:1;min-width:0;min-height:46px;border:1px solid #1f4d42;border-radius:12px;background:#16302a;color:#f0fdf4;font-weight:800;font-size:.84em;padding:2px 4px}'
        + '#fhModal .fh-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}#fhModal .fh-rules li{background:#16302a;border:1px solid #1f4d42;border-radius:12px;padding:6px 10px}#fhModal .fh-rules b{display:block;font-size:.85em;color:#fff;line-height:1.35}#fhModal .fh-rules small{display:block;font-size:.74em;color:#86efac;line-height:1.4}'
        + '#fhModal .fh-clue{background:#1e293b;border:1px solid #475569;border-radius:12px;padding:8px 10px;color:#f0fdf4;font-weight:800;font-size:.86em;line-height:1.4;text-align:center}#fhModal .fh-clue small{display:block;color:#86efac;font-weight:700;font-size:.86em;margin-top:3px}'
        + '#fhModal .fh-signs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:5px}#fhModal .fh-signs>span{border:1px dashed #64748b;border-radius:10px;padding:4px 6px;font-size:.92em;min-width:0;overflow-wrap:anywhere}'
        + '@media (max-width:359px){#fhModal .fh-doors>div{font-size:.62em}#fhModal .fh-tbl{font-size:.72em}#fhModal .fh-picks button small{font-size:.7em}#fhModal .fh-strip{font-size:.8em}}';

    var K = GameKit.create({
        key: 'fh', game: 'fume', name: 'Fume Hall', icon: '🧪', th: 'ห้องแล็บแก๊สรั่ว · อ่านแถบตรวจ เลือกใส่หน้ากาก เก็บตัวอย่าง', ko: '퓸 홀 · 검사지를 읽고 마스크를 고르고 샘플 모으기',
        theme: { bg: '#0f1a17', card: '#16302a', line: '#1f4d42', accent: '#0f766e', hi: '#34d399', title: '#a7f3d0', text: '#e2e8f0', soft: '#86efac', mute: '#6b9a8b', ink: '#f0fdf4' },
        rule: ['9 lab rooms in 3 wings · 4 leak · your own strip + the 🧭 Scout\'s mask<br>😷 uses a 🧯 · fumes bare = −1 🫁 · most 🧪 out of the clinic wins',
            'ห้องแล็บเก้าห้องในสามปีก รั่วสี่ห้อง · ดูแถบตรวจของตัวเองและหน้ากากของหัวหน้าสำรวจ · ไม่ไปห้องพยาบาลและเก็บตัวอย่างได้มากสุดชนะ', '실험실 9곳, 구역 3개 · 4곳 누출 · 내 검사지 + 🧭 정찰대장의 마스크 · 진료소에 안 가고 🧪 가장 많으면 승리'],
        tour: TOUR, voice: 'fume-voice/t', voices: 6, music: 'assets/sounds/fume-bgm.mp3', musicBtn: true,
        seats: [3, 6], seat: 4, level: 2, turn: SEC.room, unit: 'room', back: 'lobby', backName: 'Lobby',
        bots: [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102'], ['Bear', '1111111'], ['Duck', '0000000']],
        cues: { lock: [[520, .05], [700, .07]], reveal: [[392, .07], [494, .09]], fumes: [[233, .12], [175, .2]], clean: [[523, .06], [784, .12]], clinic: [[196, .12], [147, .24]] },
        css: CSS,
        note: function (K) { return '<div class="fh-note" id="fh-clock" title="' + K.tt('', 'ห้องละ 12 วินาที · หมดเวลา = ไม่ใส่หน้ากาก · 9 ห้อง ราว 3–4 นาที', '방마다 12초 · 시간 초과 = 마스크 없음 · 9개 방 약 3–4분') + '">⏱ 12 s a room · out of time = 🙂 No mask · 9 rooms · about 3–4 min</div>'; },
        startWith: function (K) { return '<button type="button" class="fh-btn ghost" id="fh-rules" onclick="FH.rules()" title="' + K.tt('The rules page', 'กติกา', '규칙') + '">📄 Rules</button>'; },
        reset: function () { g = null; ui = null; rulesOpen = false; },
        onClose: function () { rulesOpen = false; },
        start: function (K, seed) {
            rulesOpen = false;
            g = R().create(K.players(), seed);
            ui = { id: K.newId(), phase: 'pick', panel: '', rec: false, t: 0, ending: false };
            beginRoom();
        },
        view: function (K) { if (rulesOpen) return rulesHtml(); return !g ? '' : ui.phase === 'end' ? endHtml() : playHtml(); },
        log: function (K) {
            if (!g) return null; var over = g.phase === 'over', v = v0(), pl = over ? v.over.places[0] : 0;
            return { id: ui.id, n: g.rooms.length, done: ui.phase === 'end', mode: K.mode(), win: over ? (pl === 1 ? 'w' : 'l') : null,
                score: String(R().score(g, 0)), res: v.seats[0].res.slice() };
        }
    });
    var esc = K.esc;
    function v0() { return R().view(g, 0); }
    function live() { return g && ui && ui.phase !== 'end'; }
    function nm(s) { return K.name(s, g.players); }
    function names(list) { return list.map(nm).join(', '); }

    // ---- the flow: the Scout (public) → the others (secret) → the reveal (▸ Next) → the next room / the end ---------------------------
    function botR() { return function () { return R().rand(g); }; }
    function beginRoom() {
        ui.phase = 'pick'; ui.panel = ''; ui.t++; ui.ending = false;
        var t = ui.t, sc = g.scout, p = g.players[sc];
        if (p.bot) K.bot(function () { if (!g || ui.t !== t || g.phase !== 'scout') return; var k = R().botPick(R().view(g, sc), p.level, botR()); R().scout(g, k || 'none'); K.cue('lock'); beginChoose(); });
        K.clockStart(scoutOut, SEC.room, SEC.room);   // rule 5: a Scout out of time is 🙂
        K.render();
    }
    function scoutOut() { if (!g || g.phase !== 'scout') return; R().scout(g, 'none', true); beginChoose(); }   // V101.502 the clock's 🙂: no Scout bonus
    function beginChoose() {
        ui.t++; ui.ending = false;
        var t = ui.t;
        g.players.forEach(function (p, s) {
            if (!p.bot || s === g.scout || g.state[s] !== 'in') return;
            K.bot(function () { if (!g || ui.t !== t || g.phase !== 'choose') return; var k = R().botPick(R().view(g, s), p.level, botR()); if (k) R().pick(g, s, k); K.render(); stepDone(); });
        });
        K.clockStart(settle, SEC.room, SEC.room);
        K.render();
        stepDone();
    }
    function stepDone() { if (g && (g.phase === 'choose' || g.phase === 'fork') && R().allPicked(g) && !ui.ending) { ui.ending = true; K.clockStop(); var t = ui.t; K.later(function () { if (ui && ui.t === t) settle(); }, MS.gap); } }
    function settle() {
        if (!g || (g.phase !== 'choose' && g.phase !== 'fork')) return;
        ui.ending = false; K.clockStop();
        var rec = R().settle(g);   // rule 5: a seat still in that did not pick goes 🙂 · F4: at a fork, the wrong door
        ui.phase = g.phase === 'freveal' ? 'freveal' : 'reveal'; ui.panel = ''; ui.t++;
        if (ui.phase === 'freveal') K.cue(rec.right.indexOf(0) >= 0 ? 'clean' : rec.wrong.indexOf(0) >= 0 ? 'fumes' : 'reveal');
        else K.cue(rec.clinic.length ? 'clinic' : rec.leak ? 'fumes' : 'clean');
        K.render();
    }
    function next() {
        if (!g || (ui.phase !== 'reveal' && ui.phase !== 'freveal')) return;
        ui.t++;
        R().next(g);
        if (g.phase === 'over') return toEnd();
        if (g.phase === 'fork') return beginFork();
        beginRoom();
    }
    /** F1–F4: the fork — every seat still in picks a door in secret (⏱ 15 s, out of time = the wrong door) */
    function beginFork() {
        ui.phase = 'fork'; ui.panel = ''; ui.t++; ui.ending = false;
        var t = ui.t;
        g.players.forEach(function (p, s) {
            if (!p.bot || g.state[s] !== 'in') return;
            K.bot(function () { if (!g || ui.t !== t || g.phase !== 'fork') return; var d = R().botDoor(R().view(g, s), p.level, botR()); if (d) R().door(g, s, d); K.render(); stepDone(); });
        });
        K.clockStart(settle, SEC.fork, SEC.fork);
        K.render();
        stepDone();
    }
    function toEnd() {
        ui.phase = 'end';
        if (!ui.rec) { ui.rec = true; var pl = v0().over.places[0]; K.record(pl === 1); K.cue(pl === 1 ? 'win' : 'lose'); }
        K.render();
    }

    // ---- screens (everything below reads v = FumeRules.view(g, 0) — rules 11–12) -----------------------------------------------------
    function pe(k) { return k ? PICK[k][0] : '·'; }
    function step(v) { return v.phase === 'scout' ? 'scout' : v.phase === 'choose' ? 'choose' : v.phase === 'fork' || v.phase === 'freveal' ? v.phase : 'reveal'; }
    var PH = { fork: ['Pick a door', 'เลือกประตู', '문 고르기'], freveal: ['Fork reveal', 'เปิดประตู', '문 공개'], scout: ['Scout first', 'หัวหน้าสำรวจเลือกก่อน', '정찰대장 먼저'], choose: ['Choose', 'เลือก', '선택'], reveal: ['Room reveal', 'เปิดห้อง', '방 공개'] };
    function title(v) { var f = v.fork || v.lfork; return f ? '🚪 Fork · Wing ' + WN[f.wing] : 'Room ' + v.room + ' of ' + v.rooms; }
    function head(v) {
        var p = PH[step(v)];
        return '<div class="fh-head"><span id="fh-title">' + title(v) + '</span><small id="fh-phase" title="' + K.tt(p[0], p[1], p[2]) + '">' + p[0] + '</small></div>'
            + '<div class="fh-live" id="fh-live" role="status" aria-live="polite">' + title(v) + ' · ' + p[0] + wingTxt(v, ' · ') + ' · ' + v.leaksLeft + ' leaks in ' + v.roomsLeft + ' rooms left</div>';
    }
    var WN = ['A', 'B', 'C'];
    function wingTxt(v, pre) {   // rule 2b: 'Wing A ☣ 1 in 2 rooms left' — the current wing's sign
        var w = v.wings && v.wings[v.wing]; if (!w || w.left == null || !w.roomsLeft) return '';
        return pre + 'Wing ' + WN[v.wing] + ' ☣ ' + w.left + ' in ' + w.roomsLeft + (w.roomsLeft === 1 ? ' room' : ' rooms') + ' left';
    }
    function wingsHtml(v) {
        return '<div class="fh-wings" id="fh-wings" aria-hidden="true">' + (v.wings || []).map(function (w, i) {
            return '<span id="fh-wing' + i + '" class="' + (w.leaks == null ? '' : 'on' + (w.leaks ? '' : ' z')) + '" title="' + (w.leaks == null ? K.tt('Wing ' + WN[i] + ' · its sign shows when you reach it', 'ปีก ' + WN[i] + ' · ป้ายขึ้นเมื่อเดินถึง', WN[i] + ' 구역 · 도착하면 표지판이 보여요') : K.tt('Wing ' + WN[i] + ' · ' + w.leaks + ' of its 3 rooms leak', 'ปีก ' + WN[i] + ' · รั่ว ' + w.leaks + ' ใน 3 ห้อง', WN[i] + ' 구역 · 3곳 중 ' + w.leaks + '곳 누출')) + '">' + WN[i] + ' ☣ ' + (w.leaks == null ? '?' : w.leaks) + '</span>';
        }).join('') + '</div>';
    }
    function doorsHtml(v) {
        var out = [];
        for (var i = 0; i < v.rooms; i++) {
            var h = v.hist[i], now = !h && i === v.room - 1;
            out.push('<div class="' + (h ? (h.leak ? 'f' : 'c') : 'shut') + (now ? ' now' : '') + (i && i % 3 === 0 ? ' wl' : '') + '" id="fh-door' + (i + 1) + '" title="Room ' + (i + 1) + (h ? (h.leak ? ' · ☣ fumes' : ' · 🟢 clean') : now ? ' · now' : ' · closed') + '">' + (i + 1) + '<b aria-hidden="true">' + (h ? (h.leak ? '☣' : '🟢') : '🚪') + '</b></div>');
        }
        return wingsHtml(v) + '<div class="fh-doors" id="fh-doors" role="group" aria-label="The 9 rooms">' + out.join('') + '</div>'
            + '<div class="fh-sum">' + (wingTxt(v, '') ? '<span id="fh-wleft" title="' + K.tt('This wing\'s sign: leaks left in its closed rooms', 'ป้ายปีกนี้: ห้องรั่วที่ยังไม่เปิดในปีก', '이 구역 표지판: 남은 누출') + '">' + wingTxt(v, '') + '</span>' : '') + '<span id="fh-left" title="' + K.tt('Leaks still hidden in the closed rooms', 'ห้องรั่วที่ยังไม่เปิด', '아직 닫힌 방의 누출') + '">☣ ' + v.leaksLeft + ' leaks in ' + v.roomsLeft + ' rooms left</span><span id="fh-in">' + v.inside + ' still in</span></div>';
    }
    function myStrip(v) { return v.strip != null ? v.strip : v.mine; }
    function stripHtml(v) {
        var s = myStrip(v);
        if (s == null) return '';
        return '<div class="fh-strip ' + (s ? 'f' : 'c') + '" id="fh-strip" title="' + K.tt('Only you see your strip', 'แถบตรวจนี้เห็นแค่คุณ', '내 검사지는 나만 봐요') + '"><span>Your strip: ' + (s ? '🟣 fumes' : '🟢 clean') + '</span><small>right 7 times in 10</small></div>';
    }
    function scoutHtml(v) {
        var me = v.scout === 0, who = me ? 'You are' : nm(v.scout) + ' is';
        var line = v.scoutPick ? '🧭 ' + (me ? 'You' : nm(v.scout)) + ': ' + pe(v.scoutPick) + ' ' + PICK[v.scoutPick][1] : '🧭 ' + who + ' the Scout · choosing first…';
        return '<div class="fh-scout" id="fh-scout">' + line + '</div>';
    }
    function seatState(x, s, v) {
        if (x.state === 'clinic') return ['🏥', 'in the clinic'];
        if (v.phase === 'fork') return x.locked ? ['✅', 'door picked'] : ['⏳', 'picking a door'];
        if (v.lfork) { var f = v.lfork, k2 = f.picks[s]; return f.right.indexOf(s) >= 0 ? ['🧪', DOOR[k2][1] + ' door, right'] : f.auto.indexOf(s) >= 0 ? ['⏱', 'out of time'] : f.wrong.indexOf(s) >= 0 ? ['💥', DOOR[k2][1] + ' door, wrong'] : ['·', '']; }
        if (v.phase === 'scout') return s === v.scout ? ['⏳', 'Scout, choosing'] : ['·', 'waiting for the Scout'];
        if (v.phase === 'choose') { if (s === v.scout) return [pe(v.scoutPick), 'Scout, ' + PICK[v.scoutPick][1]]; return x.locked || (s === 0 && v.pick) ? ['✅', 'locked in'] : ['⏳', 'choosing']; }
        var k = v.last && v.last.picks[s]; return k ? [pe(k), PICK[k][1]] : ['·', ''];
    }
    function seatsHtml(v) {
        return '<div class="fh-seats' + (g.n >= 5 ? ' wrap' : '') + '" id="fh-seats">' + v.seats.map(function (x, s) {
            var st = seatState(x, s, v), sc = s === v.scout && x.state === 'in' && !v.fork && !v.lfork;   // F2: no Scout turn at a fork
            var lab = nm(s) + (sc ? ' (Scout)' : '') + ': ' + st[1] + ', lungs ' + x.lungs + ', filters ' + x.filters + ', samples ' + x.samples;
            return '<div class="fh-seat' + (s ? '' : ' me') + (x.state === 'in' ? '' : ' out') + (sc ? ' sc' : '') + '" id="fh-seat' + s + '" aria-label="' + esc(lab) + '">' + K.face(s, 20, g.players) + K.seatName(s, g.players)
                + '<span class="st" aria-hidden="true">' + (sc ? '🧭' : '') + st[0] + '</span><span class="sm">🧪 ' + x.samples + '</span><span class="rs">🫁' + x.lungs + ' 🧯' + x.filters + '</span></div>';
        }).join('') + '</div>';
    }
    function pickHtml(v) {
        var me = v.seats[0];
        if (me.state !== 'in') return '<div class="fh-msg" id="fh-msg">🏥 In the clinic · watching the others</div>';
        var mine = v.pick, scoutTurn = v.phase === 'scout', myTurn = scoutTurn ? v.scout === 0 : v.scout !== 0;
        var btns = '<div class="fh-picks" role="group" aria-label="Your choice">' + ['mask', 'none'].map(function (k) {
            var P = PICK[k], off = !!mine || !myTurn || (k === 'mask' && me.filters <= 0), on = mine === k;
            var sub = k === 'mask' ? (me.filters > 0 ? 'uses a 🧯 · ' + me.filters + ' left' : 'no 🧯 left') : 'share 🧪 if clean';
            return '<button type="button" id="fh-' + k + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="FH.pick(\'' + k + '\')"' + (off ? ' disabled' : '') + ' title="' + K.tt(P[1], P[2], P[3]) + '"><b aria-hidden="true">' + P[0] + '</b>' + P[1] + '<small>' + sub + '</small></button>';
        }).join('') + '</div>';
        var msg = '';
        if (mine) msg = v.scout === 0 && scoutTurn === false ? 'You showed ' + pe(mine) + ' ' + PICK[mine][1] + ' · the others choose…' : 'You chose ' + pe(mine) + ' ' + PICK[mine][1] + ' · waiting…';
        else if (scoutTurn && v.scout === 0) msg = 'You are the 🧭 Scout · everyone sees your choice';
        else if (scoutTurn) msg = 'Wait for the 🧭 Scout';
        return btns + (msg ? '<div class="fh-msg" id="fh-msg">' + msg + '</div>' : '');
    }
    function revealHtml(v) {
        var r = v.last, out = [];
        var seatsIn = r.picks.map(function (k, s) { return k ? s : -1; }).filter(function (s) { return s >= 0; });
        out.push('<div class="' + (r.leak ? 'f' : 'c') + '" id="fh-rdoor">Room ' + r.room + ': ' + (r.leak ? '☣ Fumes!' : '🟢 Clean') + '</div>');
        var m = seatsIn.filter(function (s) { return r.picks[s] === 'mask'; }), n = seatsIn.filter(function (s) { return r.picks[s] === 'none'; });
        out.push('<div id="fh-rpicks">😷 ' + (m.length ? esc(names(m)) : 'nobody') + ' · 🙂 ' + (n.length ? esc(names(n)) : 'nobody')
            + '<small>🧭 ' + esc(nm(r.scout)) + ' showed ' + pe(r.scoutPick) + (r.auto.length ? ' · out of time = 🙂: ' + esc(names(r.auto)) : '') + (r.masked.length ? ' · 🧯 −1: ' + esc(names(r.masked)) : '') + '</small></div>');
        if (r.leak) out.push('<div class="f" id="fh-rhit">' + (r.hit.length ? '🫁 −1: ' + esc(names(r.hit)) : 'Everyone wore a mask · no 🫁 lost') + '</div>');
        else out.push('<div class="c" id="fh-rshare">' + (r.share ? '🧪 +' + r.share + ' each: ' + esc(names(r.bare)) + (r.bonus ? ' · 🧭 +' + r.bonus + ' ' + esc(nm(r.scout)) : '') + (r.share * r.bare.length < v.pool ? '<small>12 split ' + r.bare.length + ' ways · ' + (v.pool - r.share * r.bare.length) + ' lost</small>' : '') : 'Nobody went bare · the 12 🧪 stay in the room') + '</div>');
        if (r.clinic.length) out.push('<div class="k" id="fh-rclinic">🏥 ' + esc(names(r.clinic)) + ' sent to the clinic</div>');
        if (r.end) out.push('<div id="fh-rend">The run ends<small>' + (r.room >= v.rooms ? 'all 9 rooms walked' : '1 seat or fewer still in') + '</small></div>');
        return '<div class="fh-rv" id="fh-rv">' + out.join('') + '</div><button type="button" class="fh-btn" id="fh-next" onclick="FH.next()">' + (r.end ? '▸ See the result' : r.fork ? '▸ To the fork' : '▸ Next room') + '</button>';
    }
    // ---- 🚪 the fork (F1–F6): the clue in English, Thai + Korean on hover (L = 0 en · 1 th · 2 ko) --------------------------------------
    function factTxt(f, L) {   // F3: a fact of the opened rooms
        if (f.t === 'leak') return ['room ' + f.room + (f.no ? ' was clean' : ' leaked'), 'ห้อง ' + f.room + (f.no ? ' ไม่รั่ว' : ' รั่ว'), f.room + '번 방이 ' + (f.no ? '깨끗했다면' : '샜다면')][L];
        return [f.k + ' or more seats went 🙂 in room ' + f.room, 'ห้อง ' + f.room + ' มีคนไม่ใส่หน้ากาก 🙂 ตั้งแต่ ' + f.k + ' คน', f.room + '번 방에서 🙂가 ' + f.k + '명 이상이면'][L];
    }
    function signTxt(x, L) {
        if (x.t === 'clean') return ['I am clean', 'ประตูนี้ไม่มีแก๊ส', '나는 깨끗해요'][L];
        if (x.t === 'ofumes') return ['The other door has fumes', 'อีกประตูมีแก๊ส', '다른 문에 가스가 있어요'][L];
        if (L === 2) return x.t === 'leak' ? x.room + '번 방은 ' + (x.no ? '깨끗했어요' : '샜어요') : x.room + '번 방에서 🙂 ' + x.k + '명 이상';
        var t = factTxt(x, L); return t.charAt(0).toUpperCase() + t.slice(1);
    }
    function clueTxt(c, L) {
        if (c.kind === 'signs') return ['Exactly one sign tells the truth.', 'มีป้ายเดียวที่พูดจริง', '표지판 하나만 진실이에요'][L];
        var a = DN[L][c.door], b = DN[L][1 - c.door];
        return ['Fumes are behind ' + a + ' if ' + factTxt(c.fact, 0) + ' — otherwise ' + b + '.', 'แก๊สอยู่หลังประตู' + a + ' ถ้า' + factTxt(c.fact, 1) + ' — ไม่อย่างนั้นอยู่หลังประตู' + b, factTxt(c.fact, 2) + ' 가스는 ' + a + ' 문 뒤 · 아니면 ' + b + ' 문 뒤'][L];
    }
    function clueHtml(c, more) {
        var signs = c.kind !== 'signs' ? '' : '<div class="fh-signs">' + [0, 1].map(function (d) { return '<span id="fh-sign' + d + '" title="' + K.tt('', 'ป้ายประตู' + DN[1][d] + ': ' + signTxt(c.signs[d], 1), DN[2][d] + ' 문 표지판: ' + signTxt(c.signs[d], 2)) + '">🚪 ' + DN[0][d] + ': “' + signTxt(c.signs[d], 0) + '”</span>'; }).join('') + '</div>';
        return '<div class="fh-clue" id="fh-clue">' + signs + '<b id="fh-cluetxt" title="' + K.tt('', clueTxt(c, 1), clueTxt(c, 2)) + '">' + clueTxt(c, 0) + '</b>' + (more ? '<small>' + more + '</small>' : '') + '</div>';
    }
    function forkHtml(v) {
        var me = v.seats[0], mine = v.door, out = me.state !== 'in';
        var btns = out ? '' : '<div class="fh-picks" role="group" aria-label="Your door">' + ['left', 'right'].map(function (k) {
            var P = DOOR[k], on = mine === k;
            return '<button type="button" id="fh-d' + k + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="FH.door(\'' + k + '\')"' + (mine ? ' disabled' : '') + ' title="' + K.tt(P[1] + ' door', P[2], P[3]) + '"><b aria-hidden="true">' + P[0] + '</b>' + P[1] + '<small>pick in secret</small></button>';
        }).join('') + '</div>';
        var msg = out ? '🏥 In the clinic · watching the others' : mine ? 'You chose 🚪 ' + DOOR[mine][1] + ' · waiting…' : 'Read the clue · wrong door 🧪 −3 · right door 🧪 +3';
        return clueHtml(v.fork.clue, 'The opened rooms and the Room log hold the answer') + btns + '<div class="fh-msg" id="fh-msg" title="' + K.tt('', 'เลือกผิดเสีย 🧪 3 · เลือกถูกได้ 🧪 3 · หมดเวลา = ประตูผิด', '틀리면 🧪 −3 · 맞으면 🧪 +3 · 시간 초과 = 틀린 문') + '">' + msg + '</div>';
    }
    function forkRevealHtml(v) {   // F4: which door had fumes, everyone's door, 🧪 −3 wrong / 🧪 +3 right
        var f = v.lfork, out = [], by = function (k) { return f.picks.map(function (x, s) { return x === k ? s : -1; }).filter(function (s) { return s >= 0; }); };
        out.push('<div class="f" id="fh-fdoor">☣ Fumes behind 🚪 ' + DN[0][f.fumes] + '<small>' + clueTxt(f.clue, 0) + '</small></div>');
        out.push('<div id="fh-fpicks">' + ['left', 'right'].map(function (k) { var a = by(k); return '🚪 ' + DOOR[k][1] + ': ' + (a.length ? esc(names(a)) : 'nobody'); }).join(' · ') + (f.auto.length ? '<small>⏱💥 out of time = the wrong door: ' + esc(names(f.auto)) + '</small>' : '') + '</div>');
        out.push('<div class="c" id="fh-fright">' + (f.right.length ? '🧪 +' + f.gain + ' each: ' + esc(names(f.right)) : 'Nobody took the clean door') + '</div>');
        if (f.wrong.length) out.push('<div class="f" id="fh-fwrong">🧪 −' + f.cost + ': ' + esc(names(f.wrong)) + '<small>never below 0 · no 🫁 lost</small></div>');
        if (f.end) out.push('<div id="fh-rend">The run ends<small>all 9 rooms walked</small></div>');
        return '<div class="fh-rv" id="fh-rv">' + out.join('') + '</div><button type="button" class="fh-btn" id="fh-next" onclick="FH.next()">' + (f.end ? '▸ See the result' : '▸ Next room') + '</button>';
    }
    function code(c) { if (c && c[0] === 'd') return c === 'dr' ? '🚪🧪' : c === 'dw' ? '🚪💥' : '🚪⏱💥';   // F5
        return c ? (c[0] === 'f' ? '☣' : '🟢') + (c[1] === 'm' ? '😷' : '🙂') + (c === 'fn' ? '💥' : '') : '·'; }
    function logHtml(v) {
        return '<div class="fh-h">Room log</div><table class="fh-tbl" id="fh-log"><thead><tr><th class="nm" style="width:28%">Player</th><th>Rooms</th><th style="width:16%">🧪</th></tr></thead><tbody>'
            + v.seats.map(function (x, s) { var line = x.res.map(code).join(' '); return '<tr class="' + (s ? '' : 'me') + '"><td class="nm">' + nm(s) + '</td><td title="' + line + '">' + (line || '·') + '</td><td>' + x.samples + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    function tabs() {
        return '<div class="fh-tabs"><button type="button" id="fh-tlog" onclick="FH.panel(\'log\')" title="' + K.tt('Room log', 'บันทึกห้อง', '방 기록') + '">Room log</button>'
            + '<button type="button" id="fh-trules" onclick="FH.rules()" title="' + K.tt('Rules', 'กติกา', '규칙') + '">📄 Rules</button></div>';
    }
    function playHtml() {
        var v = v0(), body, need = v.seats[0].state === 'in' && (ui.phase === 'fork' ? !v.door : ui.phase === 'pick' && !v.pick && (v.phase === 'scout' ? v.scout === 0 : v.scout !== 0));
        if (ui.panel === 'log') body = '<div class="fh-panel" id="fh-plog">' + logHtml(v) + '<button type="button" class="fh-btn ghost" id="fh-back" onclick="FH.panel(\'\')">Back to the hall</button></div>';
        else body = ui.phase === 'pick' ? stripHtml(v) + scoutHtml(v) + pickHtml(v) : ui.phase === 'fork' ? forkHtml(v) : ui.phase === 'freveal' ? forkRevealHtml(v) : revealHtml(v);
        return '<div class="fh fh-play">' + K.top('🧪 Fume Hall') + head(v) + (need ? K.clockHtml() : '') + doorsHtml(v) + seatsHtml(v) + body + tabs() + '</div>';
    }
    function rulesHtml() {
        return '<div class="fh fh-rulespage">' + K.top('📄 Rules') + '<ol class="fh-rules" id="fh-rulelist">' + TOUR.map(function (x) { return '<li title="' + esc(x[2]) + '"><b>' + esc(x[1]) + '</b><small>' + esc(x[0]) + '</small></li>'; }).join('') + '</ol>'
            + '<button type="button" class="fh-btn" id="fh-rback" onclick="FH.rulesEnd()">' + (live() ? 'Back to the hall' : 'Back') + '</button></div>';
    }

    // ---- the end (rules 9–10) ----------------------------------------------------------------------------------------------------------
    function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
    function endHtml() {
        var v = v0(), o = v.over, pl = o.places, me = pl[0], mine = v.seats[0];
        var res = '<div class="fh-res' + (me === 1 ? ' win' : '') + '" id="fh-final">' + (me === 1 ? (o.win.length > 1 ? '🤝 You share 1st' : '🏆 You win') : 'You ' + ordinal(me))
            + '<small id="fh-score">' + (mine.state === 'in' ? '🧪 ' + mine.samples + ' samples · 🫁 ' + mine.lungs + ' · 🧯 ' + mine.filters : '🏥 Sent to the clinic in room ' + mine.reach + ' · 🧪 ' + mine.samples) + '</small>'
            + '<small id="fh-line">' + mine.res.map(code).join(' ') + '</small></div>';
        if (v.seats.every(function (x) { return x.state === 'clinic'; })) res += '<div class="fh-sub" id="fh-nobody">🏥 Nobody left · the last ones standing win by 🧪</div>';   // rule 9b
        var ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        var table = '<div class="fh-h">Places</div><table class="fh-tbl" id="fh-places"><thead><tr><th style="width:2.2em">#</th><th class="nm" style="width:32%">Player</th><th>🧪</th><th>🫁</th><th>🧯</th><th style="width:18%"></th></tr></thead><tbody>'
            + ord.map(function (s) { var x = v.seats[s]; return '<tr class="' + (s ? '' : 'me') + '"><td>' + pl[s] + '</td><td class="nm">' + nm(s) + '</td><td>' + x.samples + '</td><td>' + x.lungs + '</td><td>' + x.filters + '</td><td title="' + (x.state === 'in' ? 'still in' : 'clinic, room ' + x.reach) + '">' + (x.state === 'in' ? '✓' : '🏥' + x.reach) + '</td></tr>'; }).join('') + '</tbody></table>'
            + '<div class="fh-sub">Still in first · most 🧪 → more 🫁 → more 🧯 · the clinic by the room reached → most 🧪 · else a shared place</div>';
        return K.endHtml('🧪 ' + (me === 1 ? 'You win' : 'Result'), res + table);
    }

    // ---- my taps -----------------------------------------------------------------------------------------------------------------------
    window.FH = window.Fume = {
        K: K, _g: function () { return g; }, _ui: function () { return ui; },
        _ms: function (o) { Object.assign(MS, o || {}); return MS; },
        /** tests: the room seconds (the kit's _clock sets the tick length) */
        _sec: function (o) { Object.assign(SEC, o || {}); return SEC; },
        pick: function (k) {
            if (!live() || ui.phase !== 'pick') return;
            if (g.phase === 'scout') { if (g.scout === 0 && R().scout(g, k).ok) { K.cue('lock'); beginChoose(); } return; }
            if (g.phase === 'choose' && R().pick(g, 0, k).ok) { K.cue('lock'); K.render(); stepDone(); }
        },
        door: function (k) { if (live() && ui.phase === 'fork' && R().door(g, 0, k).ok) { K.cue('lock'); K.render(); stepDone(); } },
        next: function () { if (!live() || (ui.phase !== 'reveal' && ui.phase !== 'freveal')) return; next(); },
        panel: function (p) { if (!live()) return; ui.panel = p === 'log' ? p : ''; K.render(); },
        rules: function () { rulesOpen = true; K.render(); },
        rulesEnd: function () { rulesOpen = false; K.render(); }
    };
    window.fumeOpen = function () { K.open(); };
})();
