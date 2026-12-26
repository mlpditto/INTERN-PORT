/* V101.478 ⛵ Tide Vault · a cave-dive press-your-luck vs 🤖, game 17 (owner approved 2026-12-07, docs/features/tide-vault.md; our own
   open idea, our own name, art and look). On the 🧰 game kit (game-kit.js): popup, 🎵 (the BGM-only toggle, kept as tvMusic — the
   track is picked later) / 🔊 / ❓ / ✕, the one-page tour (the doc's 6 rules-page lines, English first + Thai under, silent until
   🔈 Listen — voices recorded later), the lobby (seats 3 · 4 · 5 · 6, 🥄 levels, kept as tvSeats / tvLevel), the bot seats, the end row
   and 🏆 All time Top 5 come from GameKit. Rules + bots in tide-rules.js.
   A game = 4 dives. Each dive: Chamber 1 for everyone (the first surge drawn) → at each step (Depth 2 → 6, ⏱ 15 s) 🤿 Push · ⚓ Anchor ·
   🫧 Vent (once a game) in secret, the seat strip shows ⏳ / ✅ only → the step reveal (who Anchored + floor / 🐚, any Vent, the token,
   the 🌊 bar, the chamber split or 🌊 FLOODED!) → ▸ Next (with bots the reveal waits for the tap — owner option A). After Dive 4: places
   by 🏦, the per-dive breakdown (+11 · +16 · 💥0 · +21), 🏆. 📄 Rules and the Dive log open any time in play.
   Rule 11: every screen, sound and aria-live line during a step is drawn from TideRules.view(g, 0) only — another seat's pick never
   reaches the page before the step settles.
   game_plays: game 'tide', mode '<n>p-l<lv>', rounds = the 4 dives, score = my 🏦, win 'w' on a (shared) 1st place, res = each dive's
   banked pearls or 'x' on a flood. Opens at LV.6 (game-lock.js, owner 2026-12-07).
   V101.495: the step tutorial (tide-anim.js) draws on this screen through TV._demo; ❓ outside a game replays it.
   window.tideOpen, window.TV (tests). Stage 2 (own PR): 🌐 friends rooms with the picks kept server-side. */
(function () {
    'use strict';
    var R = function () { return window.TideRules; };
    var g = null, ui = null, rulesOpen = false, demo = null;   // V101.495 demo = the step tutorial (tide-anim.js) while it shows
    var MS = { gap: 450 }, SEC = { step: 15 };
    var PICK = { push: ['🤿', 'Push', 'ดำต่อ', '계속 잠수'], anchor: ['⚓', 'Anchor', 'ทอดสมอ', '닻 내리기'], vent: ['🫧', 'Vent', 'ระบายฟอง', '배출'] };
    var TOUR = [
        ['สี่รอบดำน้ำ ในถ้ำหกห้อง ทุกคนเริ่มที่ห้อง 1 แล้วเลือกแบบลับทุกขั้นค่ะ', '4 dives into a 6-chamber cave. Everyone starts in Chamber 1, then chooses at each step in secret.', '4번 잠수 · 6칸 동굴 · 모두 1번 방에서 시작해 매 단계 비밀로 선택'],
        ['ดำต่อเพื่อแบ่งไข่มุกของห้องถัดไป ไข่มุกที่เหลือเศษจะตกอยู่บนพื้นถ้ำค่ะ', '🤿 Push to split the next chamber’s pearls. Any leftover pearls stay on the cave floor.', '🤿 계속 잠수해 다음 방의 진주를 나눠요 · 남는 진주는 동굴 바닥에'],
        ['ทอดสมอเพื่อออกอย่างปลอดภัย เก็บถุงไข่มุกเข้าคลัง แบ่งไข่มุกบนพื้น ออกคนเดียวได้โบนัสเปลือกหอยบวกสามค่ะ', '⚓ Anchor to leave safely, bank your pouch, and split the floor pearls — leave alone for a 🐚 +3 bonus.', '⚓ 닻을 내려 안전하게 나가 주머니를 보관하고 바닥 진주를 나눠요 · 혼자 나가면 🐚 +3'],
        ['ดูถุงกระแสน้ำที่ทุกคนเห็น บวกหนึ่งถึงบวกสี่ และน้ำวนที่ซ้ำค่าก่อนหน้า ถ้าน้ำขึ้นถึงสิบ ทุกคนที่ยังอยู่ในถ้ำเสียถุงไข่มุกค่ะ', 'Watch the public Tide Bag (+1 to +4 and 🌀 repeat). If the Tide hits 10, everyone still inside loses their pouch.', '공개된 조류 주머니(+1~+4, 🌀 반복)를 보세요 · 조류가 10이 되면 안에 남은 모두가 주머니를 잃어요'],
        ['ระบายฟองได้ครั้งเดียวต่อเกม อยู่ต่อ รับไข่มุกบวกสอง และลดกระแสน้ำขั้นนี้ลงครึ่งหนึ่งให้ทุกคนในถ้ำค่ะ', '🫧 Vent (once a game): stay in, take +2 pearls, and cut this step’s Tide surge in half for everyone inside.', '🫧 배출(게임당 1회): 머물며 진주 +2, 이번 단계 조류를 모두에게 절반으로'],
        ['จบสี่รอบดำน้ำ ใครเก็บไข่มุกเข้าคลังมากที่สุดชนะ ขั้นละสิบห้าวินาที หมดเวลาจะทอดสมอให้อย่างปลอดภัยค่ะ', 'Most pearls banked after 4 dives wins. ⏱ 15 s a step — out of time Anchors safely.', '4번 잠수 후 보관한 진주가 가장 많으면 승리 · ⏱ 단계당 15초 · 시간 초과면 안전하게 닻']];
    var CSS = '#tvModal .tv-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:900;color:#bae6fd;font-size:.92em;min-width:0}#tvModal .tv-head small{color:#93c5fd;font-weight:800;font-size:.82em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#tvModal .tv-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
        + '#tvModal .tv-tide{display:flex;align-items:center;gap:8px;font-weight:900;font-size:.86em;color:#f0f9ff}#tvModal .tv-tide .lab{white-space:nowrap;min-width:0}#tvModal .tv-bar{flex:1;display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;min-width:0}'
        + '#tvModal .tv-bar i{height:12px;border-radius:3px;background:rgba(255,255,255,.12)}#tvModal .tv-bar i.on{background:#38bdf8}#tvModal .tv-bar i.hot{background:#f59e0b}#tvModal .tv-bar i.over{background:#ef4444}'
        + '#tvModal .tv-bag{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;min-width:0}#tvModal .tv-bag .lab{font-size:.72em;font-weight:900;color:#6b8fb3;white-space:nowrap}#tvModal .tv-tok{flex:1;min-width:0;text-align:center;font-weight:900;font-size:.78em;padding:3px 0;border-radius:8px;border:1px solid #2a5d82;background:#12304a;color:#f0f9ff;white-space:nowrap}'
        + '#tvModal .tv-tok.used{opacity:.35;text-decoration:line-through;background:transparent}#tvModal .tv-tok.now{border-color:#f59e0b;box-shadow:0 0 0 1px #f59e0b}'
        + '#tvModal .tv-ch{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}#tvModal .tv-ch>div{border:1px solid #1f4a6b;border-radius:10px;background:#12304a;text-align:center;padding:3px 0;font-size:.74em;font-weight:800;color:#93c5fd;min-width:0;white-space:nowrap}'
        + '#tvModal .tv-ch>div b{display:block;color:#f0f9ff;font-size:1.15em}#tvModal .tv-ch>div.done{opacity:.45}#tvModal .tv-ch>div.next{border-color:#38bdf8;box-shadow:0 0 0 1px #38bdf8}#tvModal .tv-ch>div.here{background:#164e63}'
        + '#tvModal .tv-floor{display:flex;justify-content:space-between;gap:8px;font-size:.78em;font-weight:800;color:#93c5fd}'
        + '#tvModal .tv-pick{grid-auto-flow:row;grid-template-columns:repeat(4,minmax(0,1fr))}#tvModal .tv-seats.wrap{grid-auto-flow:row;grid-template-columns:repeat(3,minmax(0,1fr))}#tvModal .tv-seat .st{font-size:1em;line-height:1.15;min-height:1.15em}#tvModal .tv-seat .bk{color:#f0f9ff;font-weight:900;white-space:nowrap}#tvModal .tv-seat .pc{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}'
        + '#tvModal .tv-seat.out{opacity:.7}#tvModal .tv-seat.fl{border-color:#7f1d1d}'
        + '#tvModal .tv-picks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#tvModal .tv-picks button{min-height:64px;border:2px solid #1f4a6b;border-radius:16px;background:#12304a;color:#f0f9ff;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;padding:4px 2px}'
        + '#tvModal .tv-picks button b{font-size:1.6em;line-height:1}#tvModal .tv-picks button small{font-size:.76em;white-space:nowrap}#tvModal .tv-picks button:disabled{opacity:.4;cursor:default}#tvModal .tv-picks button.on{border-color:#38bdf8;background:#164e63}'
        + '#tvModal .tv-btn{border:0;border-radius:14px;background:#0e7490;color:#fff;font-weight:900;font-size:1em;padding:10px 12px;min-height:48px;white-space:nowrap}#tvModal .tv-btn.ghost{background:#12304a;border:1px solid #1f4a6b;color:#f0f9ff}'
        + '#tvModal .tv-row{display:flex;gap:8px}#tvModal .tv-row>*{flex:1;min-width:0}'
        + '#tvModal .tv-msg{text-align:center;font-weight:800;color:#bae6fd;font-size:.88em;min-height:1.2em}'
        + '#tvModal .tv-rv{display:flex;flex-direction:column;gap:5px}#tvModal .tv-rv>div{background:#12304a;border:1px solid #1f4a6b;border-radius:12px;padding:6px 10px;font-weight:800;font-size:.84em;color:#f0f9ff;line-height:1.35}'
        + '#tvModal .tv-rv>div small{display:block;color:#93c5fd;font-weight:700;font-size:.88em}#tvModal .tv-rv .flood{background:#3b1219;border-color:#7f1d1d;color:#fecaca}#tvModal .tv-rv .safe{background:#123828;border-color:#166534;color:#bbf7d0}'
        + '#tvModal .tv-tbl{width:100%;border-collapse:collapse;font-size:.8em;font-weight:700;table-layout:fixed}#tvModal .tv-tbl td,#tvModal .tv-tbl th{padding:5px 3px;border-bottom:1px solid #1f4a6b;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
        + '#tvModal .tv-tbl th{color:#6b8fb3;font-size:.86em;font-weight:900}#tvModal .tv-tbl td.nm{text-align:left}#tvModal .tv-tbl tr.me td{color:#38bdf8}#tvModal .tv-tbl .x{color:#fca5a5}'
        + '#tvModal .tv-res{border-radius:14px;padding:10px;text-align:center;font-weight:900;background:#12304a;color:#f0f9ff}#tvModal .tv-res.win{background:#123828;color:#bbf7d0}#tvModal .tv-res small{display:block;font-weight:700;font-size:.8em;color:#e2e8f0;margin-top:2px}'
        + '#tvModal .tv-h{font-weight:900;color:#bae6fd;font-size:.9em;text-align:center}#tvModal .tv-sub{font-size:.76em;color:#93c5fd;text-align:center;font-weight:700}'
        + '#tvModal .tv-tabs{display:flex;gap:6px}#tvModal .tv-tabs button{flex:1;min-width:0;min-height:46px;border:1px solid #1f4a6b;border-radius:12px;background:#12304a;color:#f0f9ff;font-weight:800;font-size:.84em;padding:2px 4px}'
        + '#tvModal .tv-rules{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}#tvModal .tv-rules li{background:#12304a;border:1px solid #1f4a6b;border-radius:12px;padding:6px 10px}#tvModal .tv-rules b{display:block;font-size:.85em;color:#fff;line-height:1.35}#tvModal .tv-rules small{display:block;font-size:.74em;color:#93c5fd;line-height:1.4}'
        + '@media (max-width:359px){#tvModal .tv-tok{font-size:.7em}#tvModal .tv-ch>div{font-size:.66em}#tvModal .tv-tbl{font-size:.72em}#tvModal .tv-picks button small{font-size:.7em}}';

    var K = GameKit.create({
        key: 'tv', game: 'tide', name: 'Tide Vault', icon: '⛵', th: 'ห้องนิรภัยน้ำขึ้น · ดำน้ำเก็บไข่มุกก่อนน้ำท่วมถ้ำ', ko: '타이드 볼트 · 물이 차기 전에 진주를 모아 나오기',
        theme: { bg: '#0b1d2a', card: '#12304a', line: '#1f4a6b', accent: '#0e7490', hi: '#38bdf8', title: '#bae6fd', text: '#e2e8f0', soft: '#93c5fd', mute: '#6b8fb3', ink: '#f0f9ff' },
        rule: ['4 dives · 🤿 Push · ⚓ Anchor · 🫧 Vent in secret<br>the Tide hits 10 = pouches lost · most banked wins',
            'ดำน้ำสี่รอบ · เลือกดำต่อ ทอดสมอ หรือระบายฟองแบบลับ · น้ำถึงสิบเสียถุง · เก็บเข้าคลังมากสุดชนะ', '4번 잠수 · 계속 / 닻 / 배출을 비밀로 · 조류 10이면 주머니 잃음 · 가장 많이 보관하면 승리'],
        tour: TOUR, voice: 'tide-voice/t', music: 'assets/sounds/tide-bgm.mp3', musicBtn: true,
        seats: [3, 9], seat: 4, level: 2, turn: SEC.step, unit: 'step', back: 'lobby', backName: 'Lobby',
        bots: [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102'], ['Bear', '1111111'], ['Duck', '0000000'], ['Hen', '2103012'], ['Frog', '0312120'], ['Mole', '3021201']],
        cues: { lock: [[520, .05], [700, .07]], reveal: [[392, .07], [494, .09]], flood: [[220, .12], [165, .22]], safe: [[523, .06], [784, .12]] },
        css: CSS,
        note: function (K) { return '<div class="tv-note" id="tv-clock" title="' + K.tt('', 'ขั้นละ 15 วินาที · หมดเวลาทอดสมอให้ · ดำน้ำ 4 รอบ ราว 4–6 นาที', '단계당 15초 · 시간 초과 = 닻 · 4번 잠수 약 4–6분') + '">⏱ 15 s a step · out of time = ⚓ Anchor · 4 dives · about 4–6 min</div>'; },
        startWith: function (K) { return '<button type="button" class="tv-btn ghost" id="tv-rules" onclick="TV.rules()" title="' + K.tt('The rules page', 'กติกา', '규칙') + '">📄 Rules</button>'; },
        reset: function () { quit(); g = null; ui = null; rulesOpen = false; },
        onClose: function () { rulesOpen = false; if (window.TVAnim && TVAnim.active()) TVAnim.stop(true); demo = null; },   // V101.495 ✕ ends the tutorial for good (tvAnimSeen)
        tutorial: function () { return !!(!g && window.TVAnim && TVAnim.start()); },   // V101.495 the first open (tvAnimSeen) and ❓ outside a game
        after: function () { if (demo && demo.after && !rulesOpen) demo.after(); },
        start: function (K, seed) {
            rulesOpen = false;
            g = R().create(K.players(), seed);
            ui = { id: K.newId(), phase: 'choose', panel: '', rec: false, t: 0, ending: false };
            beginStep();
        },
        view: function (K) { if (rulesOpen) return rulesHtml(); if (demo) return demo.html(); return !g ? '' : ui.phase === 'end' ? endHtml() : playHtml(); },
        log: function (K) {
            if (!g || demo) return null; var over = g.phase === 'over', v = v0(), pl = over ? v.over.places[0] : 0;
            return { id: ui.id, n: g.dives.length, done: ui.phase === 'end', mode: K.mode(), win: over ? (pl === 1 ? 'w' : 'l') : null,
                score: String(g.banked[0]), res: v.seats[0].res.map(String) };
        }
    });
    var esc = K.esc;
    function v0() { return R().view(g, 0); }
    function live() { return g && ui && ui.phase !== 'end'; }
    function quit() { if (demo && window.TVAnim && TVAnim.active()) TVAnim.stop(true); demo = null; }   // V101.495 the tutorial ends, quietly
    function tok(t) { return R().tokenText(t); }
    function nm(s) { return K.name(s, g.players); }
    function names(list) { return list.map(nm).join(', '); }

    // ---- the flow: a step (choose) → the reveal (▸ Next) → the next step / dive / the end ------------------------------------------
    function botR() { return function () { return R().rand(g); }; }
    function beginStep() {
        ui.phase = 'choose'; ui.panel = ''; ui.t++; ui.ending = false;
        var t = ui.t;
        g.players.forEach(function (p, s) {
            if (!p.bot || g.state[s] !== 'in') return;
            K.bot(function () { if (!g || ui.t !== t || g.phase !== 'choose') return; var k = R().botPick(R().view(g, s), p.level, botR()); if (k) R().pick(g, s, k); K.render(); stepDone(); });
        });
        K.clockStart(settle, SEC.step, SEC.step);
        K.render();
        stepDone();   // a step where nobody is left to wait for (cannot happen inside a dive, kept safe)
    }
    function stepDone() { if (g && g.phase === 'choose' && R().allPicked(g) && !ui.ending) { ui.ending = true; K.clockStop(); var t = ui.t; K.later(function () { if (ui && ui.t === t) settle(); }, MS.gap); } }
    function settle() {
        if (!g || g.phase !== 'choose') return;
        ui.ending = false; K.clockStop();
        var rec = R().settle(g);   // rule 8: a seat inside that did not pick Anchors
        ui.phase = 'reveal'; ui.panel = ''; ui.t++;
        K.cue(rec.flooded ? 'flood' : rec.finish ? 'safe' : 'reveal');
        K.render();
    }
    function next() {
        if (!g || ui.phase !== 'reveal') return;
        ui.t++;
        R().next(g);
        if (g.phase === 'over') return toEnd();
        beginStep();
    }
    function toEnd() {
        ui.phase = 'end';
        if (!ui.rec) { ui.rec = true; var pl = v0().over.places[0]; K.record(pl === 1); K.cue(pl === 1 ? 'win' : 'lose'); }
        K.render();
    }

    // ---- screens (everything below reads v = TideRules.view(g, 0) — rules 10–11) ---------------------------------------------------
    var PH = { choose: ['Choose', 'เลือก', '선택'], reveal: ['Step reveal', 'เปิดผลขั้นนี้', '단계 공개'] };
    function title(v) { return 'Dive ' + v.dive + ' of ' + v.dives + ' · Depth ' + (ui.phase === 'choose' ? v.step : v.depth); }
    function head(v) {
        var p = PH[ui.phase] || PH.choose;
        return '<div class="tv-head"><span id="tv-title">' + title(v) + '</span><small id="tv-phase" title="' + K.tt(p[0], p[1], p[2]) + '">' + p[0] + '</small></div>'
            + '<div class="tv-live" id="tv-live" role="status" aria-live="polite">' + title(v) + ' · ' + p[0] + ' · Tide ' + v.tide + ' of 10</div>';
    }
    function tideHtml(v) {
        var bar = ''; for (var i = 1; i <= 10; i++) bar += '<i class="' + (i <= v.tide ? (v.tide >= 10 ? 'over' : i >= 7 ? 'hot' : 'on') : '') + '"></i>';
        return '<div class="tv-tide" id="tv-tide" title="' + K.tt('Tide · 10 floods the cave', 'ระดับน้ำ · ถึง 10 น้ำท่วมถ้ำ', '조류 · 10이면 동굴이 잠겨요') + '"><span class="lab">🌊 <span id="tv-tidev">' + v.tide + '</span>/10</span><span class="tv-bar" role="img" aria-label="Tide ' + v.tide + ' of 10">' + bar + '</span></div>';
    }
    function bagHtml(v) {
        // the 8 tokens in a fixed order; the spent ones crossed (rule 10: every spent and remaining token is public)
        var used = {}; v.spent.forEach(function (t) { used[t] = (used[t] || 0) + 1; });
        var lastTok = ui.phase === 'reveal' && v.last && v.last.token != null ? v.last.token : v.last && v.last.kind === 'start' ? v.last.token : null, marked = false;
        var all = [1, 1, 2, 2, 3, 3, 4, 0];
        return '<div class="tv-bag" id="tv-bag" role="group" aria-label="Tide Bag: ' + v.left.length + ' tokens left" title="' + K.tt('Tide Bag · crossed = drawn this dive', 'ถุงกระแสน้ำ · ขีดฆ่า = จับไปแล้วในรอบนี้', '조류 주머니 · 줄 = 이번 잠수에 뽑힘') + '"><span class="lab">BAG</span>' + all.map(function (t, i) {
            var u = used[t] > 0; if (u) used[t]--;
            var now = u && !marked && lastTok === t && (used[t] === 0); if (now) marked = true;
            return '<span class="tv-tok' + (u ? ' used' : '') + (now ? ' now' : '') + '" id="tv-tok' + i + '">' + tok(t) + '</span>';
        }).join('') + '</div>';
    }
    function chambersHtml(v) {
        var here = v.depth, nx = ui.phase === 'choose' ? v.step : 0;
        return '<div class="tv-ch" id="tv-ch" role="group" aria-label="Chambers">' + v.pools.map(function (p, i) {
            var d = i + 1, cls = d < here ? 'done' : d === here ? 'here' : '';
            return '<div class="' + cls + (d === nx ? ' next' : '') + '" id="tv-ch' + d + '" title="Depth ' + d + ' · ' + p + ' pearls">D' + d + '<b>' + p + '</b></div>';
        }).join('') + '</div>'
            + '<div class="tv-floor"><span id="tv-floorv" title="' + K.tt('Loose pearls on the cave floor', 'ไข่มุกบนพื้นถ้ำ', '동굴 바닥의 진주') + '">Floor 🦪 ' + v.floor + '</span><span id="tv-left">' + v.left.length + ' tokens left</span></div>';
    }
    function seatState(x) {
        if (x.state === 'anchored') return ['⚓', 'anchored'];
        if (x.state === 'flooded') return ['💥', 'flooded'];
        if (x.state === 'safe') return ['🏁', 'back safe'];
        if (ui.phase === 'choose') return x.locked ? ['✅', 'locked in'] : ['⏳', 'choosing'];
        return ['🤿', 'inside'];
    }
    function seatsHtml(v) {
        return '<div class="tv-seats" id="tv-seats"' + (g.n >= 5 ? ' style="grid-auto-flow:row;grid-template-columns:repeat(' + Math.ceil(g.n / 2) + ',minmax(0,1fr))"' : '') + '>' + v.seats.map(function (x, s) {
            var st = seatState(x);
            var lab = nm(s) + ': ' + st[1] + ', banked ' + x.banked + ', pouch ' + x.pouch + (x.vent ? ', vent ready' : ', vent used');
            return '<div class="tv-seat' + (s ? '' : ' me') + (x.state === 'in' ? '' : ' out') + (x.state === 'flooded' ? ' fl' : '') + '" id="tv-seat' + s + '" aria-label="' + esc(lab) + '">' + K.face(s, 20, g.players) + K.seatName(s, g.players)
                + '<span class="st" aria-hidden="true">' + st[0] + '</span><span class="bk">🏦 ' + x.banked + '</span><span class="pc">🎒 ' + x.pouch + (x.vent ? ' 🫧' : '') + '</span></div>';
        }).join('') + '</div>';
    }
    function chooseHtml(v) {
        var me = v.seats[0];
        if (me.state !== 'in') return '<div class="tv-msg" id="tv-msg">' + (me.state === 'flooded' ? '💥 Flooded this dive · watching the others' : '⚓ Anchored · watching the others') + '</div>';
        var mine = v.pick;
        var btns = '<div class="tv-picks" role="group" aria-label="Your move">' + ['push', 'anchor', 'vent'].map(function (k) {
            var P = PICK[k], off = !!mine || (k === 'vent' && !me.vent), on = mine === k;
            var sub = k === 'push' ? 'D' + v.step + ' · ' + v.pools[v.step - 1] + ' 🦪' : k === 'anchor' ? 'bank 🎒 ' + me.pouch : me.vent ? 'once a game' : 'used';
            return '<button type="button" id="tv-' + k + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="TV.pick(\'' + k + '\')"' + (off ? ' disabled' : '') + ' title="' + K.tt(P[1], P[2], P[3]) + '"><b aria-hidden="true">' + P[0] + '</b>' + P[1] + '<small>' + sub + '</small></button>';
        }).join('') + '</div>';
        var msg = mine ? '<div class="tv-msg" id="tv-msg" title="' + K.tt('', 'เลือกแล้ว · รอคนอื่น…', '선택 완료 · 대기 중…') + '">You chose ' + PICK[mine][0] + ' ' + PICK[mine][1] + ' · waiting…</div>' : '';
        return btns + msg;
    }
    function lostLine(rec) { var ks = Object.keys(rec.lost).map(Number); return ks.map(function (s) { return nm(s) + ' −' + rec.lost[s]; }).join(' · '); }
    function revealHtml(v) {
        var r = v.last, out = [];
        if (r.anchors.length) out.push('<div id="tv-ranchor">⚓ ' + esc(names(r.anchors)) + ' anchored<small>' + r.anchors.map(function (s) { return nm(s) + ' +' + (r.got[s] + r.floorEach + (r.lone === s ? 3 : 0)); }).join(' · ') + (r.floorEach ? ' · floor ' + r.floorEach + ' each' : '') + (r.lone >= 0 ? ' · 🐚 lone bonus +3' : '') + '</small></div>');
        else out.push('<div id="tv-ranchor">Nobody anchored</div>');
        if (r.ended) out.push('<div class="safe" id="tv-rend">Everyone is out · the dive ends<small>no surge drawn</small></div>');
        else {
            if (r.vents.length) out.push('<div id="tv-rvent">🫧 ' + esc(names(r.vents)) + ' vented<small>the surge is halved once for everyone inside</small></div>');
            out.push('<div id="tv-rsurge">Surge ' + tok(r.token) + (r.token === 0 ? ' Undertow = +' + r.raw : '') + (r.vents.length ? ' → halved +' + r.eff : '') + ' · 🌊 ' + r.tide + '/10</div>');
            if (r.flooded) out.push('<div class="flood" id="tv-rflood">🌊 FLOODED!<small>' + esc(lostLine(r)) + ' (pouches lost)</small></div>');
            else {
                out.push('<div id="tv-rsplit">Chamber ' + r.depth + ': +' + r.each + ' 🦪 each' + (r.rem ? ' · ' + r.rem + ' to the floor' : '') + (r.vents.length ? '<small>🫧 +2 to each Venter first</small>' : '') + '</div>');
                if (r.finish) out.push('<div class="safe" id="tv-rfinish">🏁 Depth 6 · everyone left banks' + (r.finishEach ? ' + floor ' + r.finishEach + ' each' : '') + '</div>');
            }
        }
        if (r.diveOver) out.push('<div id="tv-rdive">Dive ' + r.dive + ' result<small>' + r.res.map(function (x, s) { return nm(s) + ' ' + (x === 'x' ? '💥0' : '+' + x); }).join(' · ') + '</small></div>');
        var last = r.diveOver && v.dive >= v.dives;
        return '<div class="tv-rv" id="tv-rv">' + out.join('') + '</div><button type="button" class="tv-btn" id="tv-next" onclick="TV.next()">' + (last ? '▸ See the result' : r.diveOver ? '▸ Next dive' : '▸ Next') + '</button>';
    }
    function startLine(v) {
        var r = v.last;
        if (!r || r.kind !== 'start') return '';
        return '<div class="tv-sub" id="tv-start">Chamber 1: +' + r.each + ' 🦪 each' + (r.rem ? ' · ' + r.rem + ' to the floor' : '') + ' · surge ' + tok(r.token) + (r.token === 0 ? ' = +2' : '') + '</div>';
    }
    function diveCell(x) { return x === 'x' ? '<span class="x">💥0</span>' : '+' + x; }
    function logHtml(v) {
        return '<div class="tv-h">Dive log</div><table class="tv-tbl" id="tv-log"><thead><tr><th class="nm" style="width:34%">Player</th>' + [1, 2, 3, 4].map(function (d) { return '<th>D' + d + '</th>'; }).join('') + '<th>🏦</th></tr></thead><tbody>'
            + v.seats.map(function (x, s) { return '<tr class="' + (s ? '' : 'me') + '"><td class="nm">' + nm(s) + '</td>' + [0, 1, 2, 3].map(function (d) { return '<td>' + (d < x.res.length ? diveCell(x.res[d]) : '·') + '</td>'; }).join('') + '<td>' + x.banked + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    function tabs() {
        return '<div class="tv-tabs"><button type="button" id="tv-tlog" onclick="TV.panel(\'log\')" title="' + K.tt('Dive log', 'บันทึกการดำน้ำ', '잠수 기록') + '">Dive log</button>'
            + '<button type="button" id="tv-trules" onclick="TV.rules()" title="' + K.tt('Rules', 'กติกา', '규칙') + '">📄 Rules</button></div>';
    }
    function playHtml() {
        var v = v0(), body;
        if (ui.panel === 'log') body = '<div class="tv-panel" id="tv-plog">' + logHtml(v) + '<button type="button" class="tv-btn ghost" id="tv-back" onclick="TV.panel(\'\')">Back to the dive</button></div>';
        else body = ui.phase === 'choose' ? startLine(v) + chooseHtml(v) : revealHtml(v);
        return '<div class="tv tv-play">' + K.top('⛵ Tide Vault') + head(v) + (ui.phase === 'choose' && v.seats[0].state === 'in' ? K.clockHtml(demo ? ui.clk : undefined) : '') + tideHtml(v) + bagHtml(v) + chambersHtml(v) + seatsHtml(v) + body + tabs() + '</div>';
    }
    function rulesHtml() {
        return '<div class="tv tv-rulespage">' + K.top('📄 Rules') + '<ol class="tv-rules" id="tv-rulelist">' + TOUR.map(function (x) { return '<li title="' + esc(x[2]) + '"><b>' + esc(x[1]) + '</b><small>' + esc(x[0]) + '</small></li>'; }).join('') + '</ol>'
            + '<button type="button" class="tv-btn" id="tv-rback" onclick="TV.rulesEnd()">' + (live() ? 'Back to the dive' : 'Back') + '</button></div>';
    }

    // ---- the end (rules 12–14) ----------------------------------------------------------------------------------------------------------
    function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
    function endHtml(bare) {   // bare = the tutorial's end picture: the result and the places only
        var v = v0(), o = v.over, pl = o.places, me = pl[0], mine = v.seats[0];
        var res = '<div class="tv-res' + (me === 1 ? ' win' : '') + '" id="tv-final">' + (me === 1 ? (o.win.length > 1 ? '🤝 You share 1st' : '🏆 You win') : 'You ' + ordinal(me))
            + '<small id="tv-score">🏦 ' + mine.banked + ' pearls banked · ' + mine.res.map(function (x) { return x === 'x' ? '💥0' : '+' + x; }).join(' · ') + '</small></div>';
        var ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        var table = '<div class="tv-h">Places</div><table class="tv-tbl" id="tv-places"><thead><tr><th style="width:2.2em">#</th><th class="nm" style="width:32%">Player</th><th>🏦</th><th>💥</th><th style="width:34%">Dives</th></tr></thead><tbody>'
            + ord.map(function (s) { var x = v.seats[s]; return '<tr class="' + (s ? '' : 'me') + '"><td>' + pl[s] + '</td><td class="nm">' + nm(s) + '</td><td>' + x.banked + '</td><td>' + x.floods + '</td><td title="' + x.res.map(function (y) { return y === 'x' ? '💥0' : '+' + y; }).join(' · ') + '">' + x.res.map(function (y) { return y === 'x' ? '💥' : y; }).join(' ') + '</td></tr>'; }).join('') + '</tbody></table>'
            + '<div class="tv-sub">Most 🏦 wins · equal → fewest 💥 floods · still equal → a shared place</div>';
        if (bare) return '<div class="tv tv-end">' + K.top('⛵ ' + (me === 1 ? 'You win' : 'Result')) + res + table + '</div>';
        return K.endHtml('⛵ ' + (me === 1 ? 'You win' : 'Result'), res + table);
    }

    // ---- my taps -----------------------------------------------------------------------------------------------------------------------
    window.TV = {
        K: K, _g: function () { return g; }, _ui: function () { return ui; },
        _ms: function (o) { Object.assign(MS, o || {}); return MS; },
        /** tests: the step seconds (the kit's _clock sets the tick length) */
        _sec: function (o) { Object.assign(SEC, o || {}); return SEC; },
        pick: function (k) { if (demo) return demo.tap && demo.tap('pick', k); if (!live() || g.phase !== 'choose' || ui.phase !== 'choose') return; if (R().pick(g, 0, k).ok) { K.cue('lock'); K.render(); stepDone(); } },
        next: function () { if (demo) return demo.tap && demo.tap('next'); if (!live() || ui.phase !== 'reveal') return; next(); },
        panel: function (p) { if (demo) return demo.tap && demo.tap('panel', p); if (!live()) return; ui.panel = p === 'log' ? p : ''; K.render(); },
        rules: function () { rulesOpen = true; K.render(); },
        rulesEnd: function () { rulesOpen = false; K.render(); },
        _demo: {   // V101.495 for tide-anim.js (the step tutorial on the shared engine game-tutor.js)
            set: function (d) { demo = d; rulesOpen = false; K.render(); }, render: function () { K.render(); }, duck: K.duck, cue: K.cue,
            put: function (k, v) { K.put(k, String(v)); },
            resume: function () { demo = null; rulesOpen = false; K.render(); },   // ▸ Play / ✕: back to the lobby
            tap: function (k, v) { if (demo && demo.tap) return demo.tap(k, v); },
            rules: function () { rulesOpen = true; K.render(); },   // 📄 Rules: the rules page; its Back returns to the tutorial
            view: function (s) {   // the real screen drawn from the tutorial's state (the game's own playHtml / endHtml)
                var og = g, ou = ui;
                g = s.g; ui = s.ui;
                try { return ui.phase === 'end' ? endHtml(true) : playHtml(); }
                finally { g = og; ui = ou; }
            }
        }
    };
    window.tideOpen = function () { K.open(); };
})();
