/* V101.534 💊 Label Snap · read a piece of a medicine label, grab the right card before the bots — game 20 (owner approved 2026-12-12
   via PO, docs/features/label-snap.md S1–S17; our own game: our own cards, pictures, label lines and screens — only the genre idea
   "see a fragment → race to grab the matching card → a wrong grab costs" is borrowed). On the 🧰 game kit (game-kit.js): popup,
   🔊 / ❓ / ✕, the one-page tour, the lobby (🥄 kept as snapLevel), the end row and 🏆 Top 5 per level (board 'snap1'…'snap3').
   The rules are pure in snap-rules.js (SnapRules), the cards are data in snap-cards.js (SnapCards; deck(lv) = the cards a level deals, 24 / 24 / 36).
   The game clock: its own 100 ms tick that only runs while the popup shows, the ❓ tour is closed and the page is not hidden
   (a phone call or an app switch stops the round clock, the bots wait too). S1 you + 🦊 Fox · 🦉 Owl · 🐱 Cat, always 4.
   S13 game_plays: game 'snap', mode 'l<lv>', score = my points, res = the seat that took each card ('0' = me) + 'r<rights>',
   'w<wrongs>', 'p<place>'; ✕ / ⬅ mid-game = no log. S14 while SnapCards.SNAP_CHECKED is false: the orange lobby banner and
   "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ" under every card back (V101.570: a card a pharmacist read shows a person icon instead). S18 "แจ้งข้อมูลผิด": 🚩 on the card back marks a card (no form, the clock runs on), the form lives on the end screen and writes one
   reports/snap_<cardId>_<dataVer>_<uid> doc (rules: own uid, one per card per person per data version, admins read). window.snapOpen, window.SNAP (tests). */
(function () {
    'use strict';
    var R = function () { return window.SnapRules; }, C = function () { return window.SnapCards; };
    var g = null, ui = null, iv = 0, last = 0, manual = false;
    var LVN = ['🥄 Easy', '🥄🥄 Medium', '🥄🥄🥄 Hard'];
    var TOUR = [
        ['กรอบสีทองด้านบนแสดงชิ้นส่วนฉลากยา มีรูปสัญลักษณ์หรือคำเตือนหนึ่งบรรทัด', 'The gold frame shows a piece of a medicine label: a pictogram and / or one warning or how-to line.', '금색 틀에 약 라벨 조각이 나와요 · 그림 기호 또는 주의 문구 한 줄'],
        ['แตะการ์ดยาที่ฉลากนั้นเป็นของมัน ให้ไวกว่าบอท', 'Tap the medicine card that label belongs to, before the bots.', '그 라벨의 약 카드를 봇보다 먼저 눌러요'],
        ['ถูกก่อนได้หนึ่งแต้มและได้การ์ดใบนั้น ด้านหลังการ์ดบอกสิ่งที่ควรแนะนำผู้ป่วย', 'Right first = +1 and the card is yours. Its back shows what to tell the patient.', '먼저 맞히면 +1, 카드를 가져요 · 뒷면에 환자에게 할 말'],
        ['แตะผิดเสียหนึ่งแต้ม และถูกล็อกสองวินาที', 'A wrong tap = −1 and you are locked for 2 s 🔒.', '틀리면 −1, 2초 잠김 🔒'],
        ['การ์ดละสิบวินาที ไม่มีใครถูกการ์ดนั้นกลับไปต่อท้าย การ์ดหมดแล้วแต้มมากสุดชนะ', '10 s a card: nobody right → its clue goes to the back. All cards taken → most points wins.', '카드마다 10초 · 아무도 못 맞히면 뒤로 · 카드를 다 가져가면 점수 최고가 승리']];
    var CSS = '#snapModal .snap-banner{background:#7c2d12;border:1px solid #f97316;color:#ffedd5;border-radius:12px;padding:6px 10px;font-size:.8em;font-weight:800;text-align:center;line-height:1.35}'
        + '#snapModal .snap-seats{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-flow:row}#snapModal .snap-seat b{font-size:1.25em;color:#fde68a;line-height:1.1}#snapModal .snap-seat .lk{min-height:1.1em;font-size:.95em}#snapModal .snap-seat.locked{opacity:.6}#snapModal .snap-seat.got{border-color:#22c55e;box-shadow:0 0 0 2px #22c55e}'
        + '#snapModal .snap-head{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:900;font-size:.8em;color:#7dd3fc;white-space:nowrap}'
        + '#snapModal .snap-bar{height:6px;border-radius:999px;background:rgba(255,255,255,.14);overflow:hidden}#snapModal .snap-bar u{display:block;height:100%;background:#fbbf24;border-radius:999px}#snapModal .snap-bar.low u{background:#ef4444}'
        + '#snapModal .snap-frame{position:relative;border:3px solid #d4a017;border-radius:14px;background:linear-gradient(#fffbea,#fef3c7);color:#3b2a06;min-height:104px;box-sizing:border-box;padding:8px 10px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;text-align:center;box-shadow:inset 0 0 0 2px #fde68a,0 0 0 1px #7c5a0a}'
        + '#snapModal .snap-clue{display:flex;flex-direction:column;align-items:center;gap:2px;transition:filter .15s}#snapModal .snap-clue.blur{filter:blur(7px)}#snapModal .snap-card .snap-en-name{font-size:.62em;overflow-wrap:normal;word-break:normal;hyphens:auto}#snapModal .snap-card .snap-en-name.snap-en-long{font-size:.56em}#snapModal .snap-en{font-size:11px;font-weight:700;color:#b45309;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:1px 8px;margin-top:2px}#snapModal .snap-pic{font-size:1.7em;line-height:1.15}#snapModal .snap-line{font-size:max(15px,1.05em);font-weight:800;line-height:1.4;overflow-wrap:anywhere}'
        + '#snapModal .snap-frame small{font-size:.74em;font-weight:800;color:#7c5a0a}#snapModal .snap-cback{display:flex;flex-direction:column;align-items:center;gap:3px;width:100%}#snapModal .snap-cback .who{font-weight:900;font-size:.82em;color:#166534}#snapModal .snap-cback .who.bot{color:#9a3412}'
        + '#snapModal .snap-cback .nm{font-weight:900;font-size:.95em}#snapModal .snap-cback .tp{font-size:.86em;font-weight:700;line-height:1.4;overflow-wrap:anywhere}#snapModal .snap-cback .tp b{color:#0e7490}#snapModal .snap-warn{font-size:.72em!important;color:#c2410c!important;font-weight:900}'
        + '#snapModal .snap-next{position:absolute;right:6px;bottom:6px;border:0;border-radius:10px;background:#0e7490;color:#fff;font-weight:900;padding:4px 10px;min-height:32px}'
        + '#snapModal .snap-board{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}#snapModal .snap-card{min-width:0;min-height:80px;border:2px solid #cbd5e1;border-radius:12px;background:#f8fafc;color:#0f172a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 2px}'
        + '#snapModal .snap-card svg,#snapModal .snap-card .snap-img{width:36px;height:36px;flex:none}#snapModal .snap-img{object-fit:contain;pointer-events:none;-webkit-user-select:none;user-select:none}#snapModal .snap-card span{font-size:.68em;font-weight:800;line-height:1.15;text-align:center;overflow-wrap:anywhere;max-width:100%}#snapModal .snap-card.glow{border-color:#f59e0b;box-shadow:0 0 0 3px #fbbf24}#snapModal .snap-card.bad{border-color:#ef4444;background:#fee2e2}'
        + '#snapModal .snap-card.off{visibility:hidden}#snapModal .snap-card:disabled{cursor:default}#snapModal .snap-msg{text-align:center;font-weight:900;font-size:.86em;min-height:1.3em;color:#7dd3fc}#snapModal .snap-msg.bad{color:#fca5a5}#snapModal .snap-msg.ok{color:#86efac}'
        + '#snapModal .snap-pile{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}#snapModal .snap-pile .snap-card{min-height:64px}#snapModal .snap-pile .snap-card.on{border-color:#0e7490;box-shadow:0 0 0 2px #0e7490}#snapModal .snap-h{font-weight:900;color:#7dd3fc;font-size:.82em}'
        + '#snapModal .snap-pback{background:#fffbea;color:#3b2a06;border:2px solid #d4a017;border-radius:12px;padding:7px 10px;font-size:.86em;font-weight:700;line-height:1.4}#snapModal .snap-pback b{display:block;font-weight:900}'
        + '#snapModal .snap-prev{display:flex;gap:5px;justify-content:center}#snapModal .snap-prev span{display:flex;flex-direction:column;align-items:center;font-size:.72em;font-weight:800;color:#e2e8f0;min-width:0}'
        + '#snapModal .snap-flag{position:absolute;left:6px;bottom:6px;border:1px solid #c2410c;border-radius:10px;background:#fff7ed;color:#9a3412;font-weight:900;padding:3px 8px;min-height:32px;font-size:.78em}#snapModal .snap-flag.on{background:#c2410c;color:#fff}'
        + '#snapModal .snap-cback{padding-bottom:30px}#snapModal .snap-chk{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px 8px;font-size:1em!important;color:#9aa3b8!important}#snapModal .snap-chk .ic{display:inline-flex;align-items:center;gap:5px;color:#9aa3b8;font-weight:900;font-size:.8em}#snapModal .snap-chk svg{width:15px;height:15px;flex:none}#snapModal .snap-pback .snap-chk{justify-content:flex-start;margin-top:3px}#snapModal .snap-card .fl{font-size:.8em;line-height:1}'
        + '#snapModal .snap-ropen{margin-top:6px;border:1px solid #c2410c;border-radius:10px;background:#fff7ed;color:#9a3412;font-weight:900;padding:5px 10px;min-height:36px}#snapModal .snap-rdone{display:block;margin-top:6px;color:#166534;font-weight:900}'
        + '#snapModal .snap-rep{margin-top:6px;display:flex;flex-direction:column;gap:5px;font-weight:700}#snapModal .snap-rh{font-weight:900;color:#9a3412}'
        + '#snapModal .snap-parts{display:flex;flex-wrap:wrap;gap:4px}#snapModal .snap-parts button{border:1px solid #94a3b8;border-radius:999px;background:#fff;color:#0f172a;font-weight:800;font-size:.86em;padding:4px 9px;min-height:32px}#snapModal .snap-parts button[aria-pressed="true"]{background:#0e7490;border-color:#0e7490;color:#fff}'
        + '#snapModal .snap-rep textarea,#snapModal .snap-rep input{width:100%;box-sizing:border-box;border:1px solid #94a3b8;border-radius:8px;padding:6px 8px;font:inherit;font-size:16px;font-weight:600;background:#fff;color:#0f172a}#snapModal .snap-rep textarea{resize:vertical;min-height:58px}'
        + '#snapModal .snap-rcount{align-self:flex-end;font-size:.78em;color:#64748b}#snapModal .snap-rwarn{color:#b91c1c;font-weight:900;font-size:.86em}#snapModal .snap-rmsg{font-weight:900;font-size:.86em;color:#b91c1c;min-height:0}#snapModal .snap-rmsg:empty{display:none}'
        + '#snapModal .snap-rbtns{display:flex;gap:6px}#snapModal .snap-rbtns button{flex:1;border:0;border-radius:10px;font-weight:900;min-height:40px}#snapModal #snap-rsend{background:#0e7490;color:#fff}#snapModal #snap-rsend:disabled{opacity:.45}#snapModal #snap-rcancel{background:#e2e8f0;color:#0f172a}'
        + '@media (max-width:359px){#snapModal .snap-card span{font-size:.62em}#snapModal .snap-card svg,#snapModal .snap-card .snap-img{width:32px;height:32px}#snapModal .snap-line{font-size:15px}}';

    var K = GameKit.create({
        key: 'snap', game: 'snap', name: 'Label Snap', icon: '💊', th: 'แยกฉลากไว · อ่านชิ้นส่วนฉลาก แตะการ์ดยาให้ไวกว่าบอท', ko: '라벨 스냅 · 라벨 조각을 보고 약 카드를 먼저 누르기',
        theme: { bg: '#0f1b24', card: '#16283a', line: '#24425c', accent: '#0e7490', hi: '#fbbf24', title: '#fde68a', text: '#e2e8f0', soft: '#7dd3fc', mute: '#64a3c4', ink: '#f0f9ff' },
        rule: ['Read the label piece · tap its medicine card first<br>Right first = +1 · wrong = −1 + 🔒 2 s',
            'อ่านชิ้นส่วนฉลาก แตะการ์ดยาให้ไวกว่าบอท · ถูกก่อนได้ +1 · ผิด −1 และล็อก 2 วินาที', '라벨 조각을 보고 약 카드를 먼저 눌러요 · 먼저 맞히면 +1 · 틀리면 −1 + 2초 잠김'],
        tour: TOUR, seats: [4, 4], seat: 4, level: 1, levelLab: 'Level',
        bots: [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102']],
        cues: { grab: [[784, .05], [1047, .1]], wrong: [[196, .16]], lost: [[440, .05], [349, .08]], miss: [[300, .08], [250, .12]] },
        css: CSS,
        board: function (K) { return 'snap' + (g ? g.lv : K.cfg.lv); },
        lobby: function (K) { return banner('snap-banner', K.cfg.lv) + preview(); },
        note: function (K) { return '<div class="snap-note" id="snap-clock" title="' + K.tt('', 'การ์ดละ 10 วินาที · แตะผิด −1 และล็อก 2 วินาที · 24 ใบ (ยาก 32 ใบ)', '카드마다 10초 · 틀리면 −1 + 2초 잠김 · 24장 (어려움 32장)') + '">⏱ 10 s a card · wrong = −1 + 🔒 2 s · 24 cards (Hard 36)</div>'; },
        reset: function () { halt(); g = null; ui = null; },
        onClose: function () { halt(); if (g && g.phase !== 'over') { g = null; ui = null; } },   // S13: left early = no log
        start: function (K, seed) {
            halt();
            g = R().create(C().deck(K.cfg.lv), K.cfg.lv, seed, 4);
            ui = { id: K.newId(), gt: 0, msg: '', mcls: '', bad: -1, rec: false, pick: -1, players: K.players(), flag: {}, rep: repNew(null) };
            R().start(g, 0);
            run();
        },
        view: function (K) { return !g ? '' : g.phase === 'over' ? endView() : playHtml(); },
        after: function () { if (g && g.phase !== 'over') paint(); },
        log: function (K) {
            if (!g || !ui) return null;
            var over = g.phase === 'over', me = g.seats[0], pl = R().places(g)[0];
            return { id: ui.id, n: g.taken, done: over, mode: 'l' + g.lv, win: over ? (pl === 1 ? 'w' : 'l') : null, score: String(me.score),
                res: g.takers.map(String).concat(['r' + me.rights, 'w' + me.wrongs, 'p' + pl]) };
        }
    });
    var esc = K.esc;

    // ---- the clock: game time only moves while the game is really in front of the player ----------------------------------------
    function halt() { if (iv) { clearInterval(iv); iv = 0; } }
    function run() {
        halt(); last = performance.now();
        if (manual) return;
        iv = setInterval(function () {
            var n = performance.now(), d = n - last; last = n;
            if (!g || g.phase === 'over' || !K.shown() || K.touring() || document.hidden) return;
            at(ui.gt + Math.min(d, 400));
        }, 100);
    }
    /** move the game clock to t and run what is due (bots, ⏱ time-up, the next round) */
    function at(t) {
        if (!g || g.phase === 'over') return;
        ui.gt = t;
        var ev = R().step(g, t), big = false;
        ev.forEach(function (e) {
            if (e.type === 'bot') {
                if (e.res === 'take') { K.cue('lost'); say(K.name(e.s, ui.players) + ' took it', ''); big = true; }
                else if (e.res === 'wrong') { say(K.name(e.s, ui.players) + ' ✗ −1 · 🔒', ''); }
            } else if (e.type === 'miss') { K.cue('miss'); say('⏱ Time up · nobody scores · it goes to the back', ''); big = true; }
            else if (e.type === 'round') { ui.msg = ''; ui.bad = -1; big = true; }
            else if (e.type === 'over') big = true;
        });
        if (g.phase === 'over') return finish();
        if (big) K.render(); else paint();
    }
    function say(m, c) { ui.msg = m; ui.mcls = c; }

    // ---- my taps -----------------------------------------------------------------------------------------------------------------
    function tap(slot) {
        if (!g || g.phase === 'over') return;
        var id = g.board[slot], r = R().tap(g, 0, id, ui.gt);
        if (r === 'take') { K.cue('grab'); say('✓ +1 · yours', 'ok'); ui.bad = -1; K.render(); }
        else if (r === 'wrong') { K.cue('wrong'); say('✗ −1 · locked 2 s 🔒', 'bad'); ui.bad = slot; K.render(); }
        else if (r === 'lock') { say('🔒 Locked · wait', 'bad'); paint(); }
    }
    /** ▸ on the card back / the time-up pause: the next card now */
    function next() { if (!g || !R().next(g, ui.gt)) return; ui.msg = ''; ui.bad = -1; if (g.phase === 'over') return finish(); K.render(); }
    function finish() {
        halt();
        if (!ui.rec) { ui.rec = true; var pl = R().places(g)[0]; K.record(pl === 1); K.cue(pl === 1 ? 'win' : 'lose'); }
        K.render();   // the kit's log writes the one game_plays doc (S13)
    }

    // ---- the pictures: our own flat SVG, one shape per card kind (no brand, no real package) -----------------------------------------
    // V101.595 K83 (owner 2026-12-23 "ภาพลองให้ AI วาดให้สมจริงมากขึ้น" → K83-A: realistic, an accent colour on each cap or band): one
    // AI-drawn picture per card (Gemini, no text / brand / logo, the same colours as the old SVG so they hint no more), public/snap-img/<id>.webp
    // 112 px; the alt text names the form only, never the drug. A card without a picture keeps the SVG below.
    var IMG_V = 'V101.595', IMG_ALT = {
        'para-tab': 'ยาเม็ดกลมสีขาว',
        'para-syr': 'ขวดยาน้ำสีชากับถ้วยตวง',
        'ors': 'ซองผงยา',
        'cala': 'ขวดโลชันสีชมพู',
        'antacid': 'ขวดยาน้ำแขวนตะกอนฝาเทา',
        'eye-drop': 'ขวดหยอดฝาสีฟ้า',
        'eye-oint': 'หลอดยาปลายเล็ก',
        'ear-drop': 'ขวดหยอดฝาสีส้ม',
        'nasal-dec': 'ขวดพ่นจมูกฝาสีฟ้าอมเขียว',
        'nasal-ster': 'ขวดพ่นจมูกฝาสีม่วง',
        'inh-ster': 'ยาสูดพ่นสีน้ำตาล',
        'inh-rel': 'ยาสูดพ่นสีน้ำเงิน',
        'supp': 'ยารูปหัวกระสุนในแผง',
        'vag-tab': 'ยาเม็ดรีใหญ่สีชมพูอ่อน',
        'abx-cap': 'แคปซูลสีแดงเหลือง',
        'abx-dry': 'ขวดผงยาฝาแดง',
        'cpm': 'ยาเม็ดกลมสีเหลืองสด',
        'nsaid': 'ยาเม็ดรียาวสีชมพูเข้ม',
        'ster-cream': 'หลอดครีมฝาสีม่วง',
        'fung-cream': 'หลอดครีมฝาสีเขียว',
        'lozenge': 'ยาอมเม็ดสีแดง',
        'ntg': 'ขวดแก้วเล็กสีชา',
        'insulin': 'ปากกาฉีดยาฝาสีฟ้า',
        'effer': 'เม็ดฟู่ในแก้วน้ำ',
        'varen': 'ยาเม็ดสีขาวบนแผงสีน้ำเงิน',
        'nic-gum': 'เม็ดสี่เหลี่ยมสีเทาในแผง',
        'lopera': 'แคปซูลสีเขียว',
        'triptan': 'ยาเม็ดรียาวสีชมพูส้ม',
        'alendro': 'ยาเม็ดสีขาวเม็ดเดียวในแผงสีเทา',
        'mtx': 'ยาเม็ดเล็กสีเหลืองเข้มในแผง',
        'ec-pill': 'ยาเม็ดเดียวสีม่วงอ่อนในแผง',
        'predni': 'ยาเม็ดสีส้มอ่อน',
        'colch': 'ยาเม็ดเล็กสีม่วง',
        'levo': 'ยาเม็ดกลมสีขาวบนแผงสีม่วง',
        'simva': 'ยาเม็ดรียาวสีชมพูอ่อน',
        'metro': 'ยาเม็ดสีขาวบนแผงสีเขียวอมฟ้า'
    };
    function art(c, sz) {
        if (IMG_ALT[c.id]) return '<img class="snap-img" src="snap-img/' + c.id + '.webp?v=' + IMG_V + '" alt="' + IMG_ALT[c.id] + '" width="' + (sz || 36) + '" height="' + (sz || 36) + '" decoding="async" draggable="false">';
        var s = c.art[0], a = c.art[1], b = c.art[2], k = '#334155', body;
        var B = {
            tab: '<circle cx="20" cy="20" r="13" fill="' + a + '" stroke="' + b + '" stroke-width="3"/><path d="M9 20h22" stroke="' + b + '" stroke-width="2"/>',
            bottle: '<rect x="11" y="13" width="18" height="23" rx="4" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="14" y="5" width="12" height="8" rx="2" fill="' + k + '"/><rect x="13" y="20" width="14" height="9" rx="2" fill="' + b + '"/>',
            sachet: '<path d="M8 9l3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3v25H8z" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="12" y="17" width="16" height="10" rx="2" fill="' + b + '"/>',
            dropper: '<rect x="12" y="17" width="16" height="19" rx="4" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><path d="M16 17l2-11h4l2 11z" fill="' + b + '" stroke="' + k + '" stroke-width="1.5"/><circle cx="20" cy="27" r="3" fill="#fff"/>',
            tube: '<path d="M6 15h22l6 3v4l-6 3H6z" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="2" y="16" width="5" height="8" rx="1" fill="' + b + '" stroke="' + k + '"/><rect x="11" y="18" width="12" height="4" rx="1" fill="' + b + '"/>',
            spray: '<rect x="12" y="16" width="16" height="20" rx="4" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="17" y="4" width="6" height="12" rx="3" fill="' + b + '" stroke="' + k + '"/><path d="M12 16h16" stroke="' + k + '" stroke-width="3"/>',
            inhaler: '<path d="M14 5h10v20h8v10H14z" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="16" y="2" width="6" height="12" rx="2" fill="' + b + '" stroke="' + k + '"/>',
            bullet: '<path d="M14 34V18a6 10 0 0 1 12 0v16z" fill="' + a + '" stroke="' + b + '" stroke-width="2.5"/>',
            oval: '<ellipse cx="20" cy="20" rx="15" ry="9" fill="' + a + '" stroke="' + b + '" stroke-width="2.5"/>',
            cap: '<rect x="5" y="13" width="30" height="14" rx="7" fill="' + b + '" stroke="' + k + '" stroke-width="1.5"/><path d="M12 13h8v14h-8a7 7 0 0 1 0-14z" fill="' + a + '"/>',
            oblong: '<rect x="6" y="12" width="28" height="16" rx="8" fill="' + a + '" stroke="' + b + '" stroke-width="2.5"/><path d="M20 12v16" stroke="' + b + '" stroke-width="2"/>',
            loz: '<rect x="9" y="9" width="22" height="22" rx="7" fill="' + a + '" stroke="' + k + '" stroke-width="1.5" transform="rotate(45 20 20)"/><circle cx="20" cy="20" r="4" fill="' + b + '"/>',
            jar: '<rect x="11" y="13" width="18" height="22" rx="3" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="10" y="7" width="20" height="6" rx="2" fill="' + k + '"/><circle cx="20" cy="24" r="4" fill="' + b + '"/>',
            pen: '<rect x="4" y="16" width="26" height="9" rx="3" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="30" y="18" width="5" height="5" fill="' + b + '" stroke="' + k + '"/><path d="M35 20.5h3" stroke="' + k + '" stroke-width="1.5"/><rect x="9" y="18" width="9" height="5" rx="1" fill="' + b + '"/>',
            fizz: '<path d="M10 9h20l-3 27H13z" fill="' + b + '" stroke="' + k + '" stroke-width="1.5"/><circle cx="20" cy="29" r="5" fill="' + a + '" stroke="' + k + '"/><circle cx="16" cy="19" r="1.6" fill="' + a + '"/><circle cx="23" cy="15" r="1.3" fill="' + a + '"/><circle cx="21" cy="22" r="1" fill="' + a + '"/>',
            dry: '<rect x="11" y="13" width="18" height="23" rx="4" fill="' + a + '" stroke="' + k + '" stroke-width="1.5"/><rect x="14" y="5" width="12" height="8" rx="2" fill="' + b + '"/><path d="M11 22h18" stroke="' + b + '" stroke-width="2" stroke-dasharray="3 2"/><rect x="12" y="25" width="16" height="10" rx="2" fill="#e5e7eb"/>'
        };
        body = B[s] || B.tab;
        return '<svg viewBox="0 0 40 40" width="' + (sz || 36) + '" height="' + (sz || 36) + '" aria-hidden="true" focusable="false">' + body + '</svg>';
    }

    // ---- the lobby extras: S14 banner + the 4 seats (S1) --------------------------------------------------------------------------
    function banner(id, lv) {
        if (C().SNAP_CHECKED || (C().reviewedDeck && C().reviewedDeck(lv))) return '';   // V101.593: no sample banner when every card of this level was read by a pharmacist
        return '<div class="snap-banner" id="' + id + '" title="' + K.tt('Sample data, not yet checked by a pharmacist', 'ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ', '샘플 데이터 · 아직 검토 전') + '">⚠️ Sample data, not yet checked · ' + esc(C().NOTE) + '</div>';
    }
    function preview() {
        var ps = K.players();
        return '<div class="snap-prev" id="snap-prev" title="' + K.tt('You + 3 bots', 'คุณ + บอท 3 ตัว', '나 + 봇 3') + '">' + ps.map(function (p, s) { return '<span>' + K.face(s, 26, ps) + K.name(s, ps) + '</span>'; }).join('') + '</div>';
    }

    // ---- the play screen -----------------------------------------------------------------------------------------------------------
    function seatsHtml() {
        var t = ui.gt, R0 = g.round;
        return '<div class="snap-seats" id="snap-seats">' + g.seats.map(function (S, s) {
            var lk = S.lock > t, got = g.phase === 'back' && R0 && R0.by === s;
            return '<div class="snap-seat' + (s === 0 ? ' me' : '') + (lk ? ' locked' : '') + (got ? ' got' : '') + '" id="snap-s' + s + '">' + K.face(s, 22, ui.players) + K.seatName(s, ui.players)
                + '<b id="snap-sc' + s + '">' + S.score + '</b><span class="lk" id="snap-lk' + s + '">' + (lk ? '🔒' : '') + '</span></div>';
        }).join('') + '</div>';
    }
    function clueHtml(c) {
        var easy = g.lv === 1;
        var en = !!(g.round && g.round.en && c.clueEn);   // V101.594 S19: an English round (draft, not yet checked → the tag says so)
        return (easy ? '<div class="snap-pic" id="snap-pic">' + esc(c.pic) + '</div>' : '') + '<div class="snap-line" id="snap-line"' + (en ? ' lang="en"' : '') + '>' + esc(en ? c.clueEn : c.clue) + '</div>'
            + (en ? '<small class="snap-en" id="snap-en" title="' + K.tt('English label line · draft, not yet checked by a pharmacist', 'โจทย์ภาษาอังกฤษ · คำแปลยังไม่ผ่านการตรวจโดยเภสัชกร', '영어 문제 · 번역 약사 검토 전') + '">EN' + (C().EN_CHECKED ? '' : ' · ' + esc(C().EN_NOTE)) + '</small>' : '');
    }
    /** S14 the checked-by badge on a card back: ✓ + the checkers' own icons in check order (no names), then the pharmacist line */
    var MARK = { grok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3.5 2.5 5 6.5 4.5 11.5l-2 2.5h-5l-2-2.5C7 8.5 8.5 4.5 12 2z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M10.5 18.5L12 22l1.5-3.5z" fill="currentColor"/></svg>',
        gpt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L4.5 17h15z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="4" r="2.3" fill="currentColor"/><circle cx="4.5" cy="17" r="2.3" fill="currentColor"/><circle cx="19.5" cy="17" r="2.3" fill="currentColor"/></svg>',
        claude: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 9.1 4.7 4.7 0 0 0 7 18.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.2 13.6l2 2 3.8-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',   // C1 cloud ✓ = Claude ruled (owner 2026-12-12)
    };
    // V101.570 S14 the person icon closes the row on a card a pharmacist read (`reviewed` in snap-cards.js); then the pharmacist line goes
    var PERSON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    function chk(c, id) {
        if (C().SNAP_CHECKED) return '';
        var by = (c.checked || []).filter(function (k) { return MARK[k]; }), n = by.length, rv = !!c.reviewed;
        var tip = rv ? K.tt('Checked by ' + n + ' AI models and a pharmacist', 'ตรวจด้วย AI ' + n + ' ตัว และเภสัชกรแล้ว', 'AI ' + n + '개 · 약사 확인')
            : K.tt('Checked by ' + n + ' AI models · not yet by a pharmacist', 'ตรวจด้วย AI ' + n + ' ตัว · ยังไม่ผ่านเภสัชกร', 'AI ' + n + '개 확인 · 약사 검토 전');
        return '<small class="snap-chk" id="' + id + '">' + (n || rv ? '<span class="ic" id="' + id + '-ic" data-by="' + by.join(' ') + '" data-rv="' + (rv ? 1 : 0) + '" title="' + tip + '">✓ ' + by.map(function (k) { return MARK[k]; }).join('') + (rv ? PERSON : '') + '</span>' : '')
            + (rv ? '' : '<span class="snap-warn">' + esc(C().PHARM) + '</span>') + '</small>';
    }
    function frameHtml() {
        var R0 = g.round, c = g.by[R0.card];
        if (g.phase === 'back') {
            var me = R0.by === 0;
            return '<div class="snap-frame" id="snap-frame"><div class="snap-cback" id="snap-back"><span class="who' + (me ? '' : ' bot') + '">' + (me ? '✓ You took it · +1' : K.name(R0.by, ui.players) + ' took it') + '</span>'
                + '<span class="nm">' + esc(c.th) + '</span><span class="tp" id="snap-tp"><b>บอกคนไข้:</b> ' + esc(c.back) + '</span>'
                + chk(c, 'snap-bnote') + '</div>'
                + (sentHas(c.id) ? '' : '<button type="button" class="snap-flag' + (ui.flag[c.id] ? ' on' : '') + '" id="snap-flag" onclick="SNAP.flag()" aria-pressed="' + !!ui.flag[c.id] + '" title="' + K.tt('Something wrong on this card? Mark it, fill the form at the end', 'ข้อมูลการ์ดนี้ผิด? จดไว้ก่อน แล้วกรอกตอนจบเกม', '카드 내용이 틀렸나요? 표시해 두고 끝나면 보고') + '">' + (ui.flag[c.id] ? '✓ จดไว้ · กรอกตอนจบ' : '🚩') + '</button>')
                + '<button type="button" class="snap-next" id="snap-next" onclick="SNAP.next()" title="' + K.tt('Next card', 'การ์ดถัดไป', '다음 카드') + '">▸</button></div>';
        }
        if (g.phase === 'miss') {
            return '<div class="snap-frame" id="snap-frame"><small>⏱ Time up · nobody scores</small><div class="snap-clue" id="snap-clue">' + clueHtml(c) + '</div>'
                + '<button type="button" class="snap-next" id="snap-next" onclick="SNAP.next()" title="' + K.tt('Next card', 'การ์ดถัดไป', '다음 카드') + '">▸</button></div>';
        }
        return '<div class="snap-frame" id="snap-frame" title="' + K.tt('A piece of a medicine label', 'ชิ้นส่วนฉลากยา', '약 라벨 조각') + '"><div class="snap-clue' + (ui.gt < R0.sharp ? ' blur' : '') + '" id="snap-clue" aria-live="polite">' + clueHtml(c) + '</div></div>';
    }
    function boardHtml() {
        var glow = g.phase === 'miss' && g.last ? g.last.id : null;
        return '<div class="snap-board" id="snap-board" role="group" aria-label="Medicine cards">' + g.board.map(function (id, i) {
            if (!id) return '<div class="snap-card off" id="snap-c' + i + '" aria-hidden="true"></div>';
            var c = g.by[id], cl = (id === glow ? ' glow' : '') + (i === ui.bad ? ' bad' : ''), eo = !!(g.round && g.round.enOpt && c.en);   // S19b: English card names this round
            return '<button type="button" class="snap-card' + cl + '" id="snap-c' + i + '" data-id="' + id + '" onclick="SNAP.tap(' + i + ')" title="' + K.tt(c.en, c.th, '') + '">' + art(c) + '<span' + (eo ? ' lang="en" class="snap-en-name' + (/\S{13,}/.test(c.en) ? ' snap-en-long' : '') + '"' : '') + '>' + esc(eo ? c.en : c.short) + '</span></button>';
        }).join('') + '</div>';
    }
    function playHtml() {
        var n = g.total, k = Math.min(n, g.taken + 1);
        return '<div class="snap snap-play">' + K.top('💊 Label Snap') + seatsHtml()
            + '<div class="snap-head"><span id="snap-k">🃏 Card ' + k + ' / ' + n + '</span><span>' + LVN[g.lv - 1] + '</span></div>'
            + '<div class="snap-bar" id="snap-bar"><u id="snap-bu" style="width:100%"></u></div>'
            + frameHtml() + boardHtml()
            + '<div class="snap-msg ' + (ui.mcls || '') + '" id="snap-msg" role="status" aria-live="polite">' + esc(ui.msg) + '</div></div>';
    }
    /** the light per-tick update: the time bar, the blur, the 🔒 */
    function paint() {
        if (!g || !ui || g.phase === 'over') return;
        var t = ui.gt, R0 = g.round, bu = document.getElementById('snap-bu'), bar = document.getElementById('snap-bar');
        if (bu && R0) {
            var left = g.phase === 'clue' ? Math.max(0, Math.min(1, (R0.end - t) / R().ROUND)) : 0;
            bu.style.width = (left * 100).toFixed(1) + '%'; if (bar) bar.classList.toggle('low', g.phase === 'clue' && left < .3);
        }
        var cl = document.getElementById('snap-clue'); if (cl && R0 && g.phase === 'clue') cl.classList.toggle('blur', t < R0.sharp);
        g.seats.forEach(function (S, s) {
            var lk = S.lock > t, e = document.getElementById('snap-lk' + s), box = document.getElementById('snap-s' + s);
            if (e) e.textContent = lk ? '🔒' : ''; if (box) box.classList.toggle('locked', lk);
        });
    }

    // ---- the end (S11): places, my pile (tap = re-read the back) ----------------------------------------------------------------
    function endView() {
        var pl = R().places(g), order = g.seats.map(function (S, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        var rows = order.map(function (s) {
            var S = g.seats[s];
            return '<div class="' + (s === 0 ? 'me ' : '') + (pl[s] === 1 ? 'win' : '') + '" id="snap-r' + s + '"><span class="rk">' + pl[s] + '</span>' + K.face(s, 22, ui.players) + '<span class="nm">' + K.name(s, ui.players) + '</span><small>✓ ' + S.rights + ' · ✗ ' + S.wrongs + '</small><b>' + S.score + '</b></div>';
        }).join('');
        var mine = g.seats[0].pile, extra = flaggedOut(), all = reads(), pick = ui.pick >= 0 && all[ui.pick] ? g.by[all[ui.pick]] : null;
        function tile(id, i) {
            var c = g.by[id], fl = sentHas(id) ? '<span class="fl">✓</span>' : ui.flag[id] ? '<span class="fl" title="' + K.tt('Marked to report', 'จดไว้แจ้ง', '보고 표시') + '">🚩</span>' : '';
            return '<button type="button" class="snap-card' + (i === ui.pick ? ' on' : '') + '" id="snap-p' + i + '" data-id="' + id + '" onclick="SNAP.pile(' + i + ')" title="' + K.tt(c.en, c.th, '') + '">' + art(c, 30) + '<span>' + esc(c.short) + '</span>' + fl + '</button>';
        }
        var pback = pick ? '<div class="snap-pback" id="snap-pback"><b>' + esc(pick.th) + '</b>บอกคนไข้: ' + esc(pick.back) + chk(pick, 'snap-pchk') + repHtml(pick) + '</div>' : '';
        var pile = (mine.length ? '<div class="snap-h" title="' + K.tt('Tap a card to read its back again', 'แตะการ์ดเพื่ออ่านด้านหลังอีกครั้ง', '카드를 눌러 뒷면 다시 읽기') + '">🗂️ My pile (' + mine.length + ') · tap to re-read</div><div class="snap-pile" id="snap-pile">' + mine.map(tile).join('') + '</div>' : '<div class="snap-h" id="snap-pile0">🗂️ No cards this time</div>')
            + (extra.length ? '<div class="snap-h" id="snap-flagh" title="' + K.tt('Cards you marked that a bot took · tap to report', 'การ์ดที่จดไว้แต่บอทได้ไป · แตะเพื่อแจ้ง', '표시했지만 봇이 가져간 카드 · 눌러서 보고') + '">🚩 จดไว้ (' + extra.length + ') · tap to report</div><div class="snap-pile" id="snap-flagged">' + extra.map(function (id, j) { return tile(id, mine.length + j); }).join('') + '</div>' : '')
            + pback;
        var me = pl[0];
        var inner = '<div class="snap-res' + (me === 1 ? ' win' : '') + '" id="snap-res">' + (me === 1 ? '🏆 You win!' : 'Place ' + me + ' of 4') + '<small>' + LVN[g.lv - 1] + ' · ' + g.seats[0].score + ' points</small></div>'
            + '<div class="snap-rev" id="snap-rev">' + rows + '</div>' + pile + banner('snap-banner2', g.lv);
        return K.endHtml('💊 ' + (me === 1 ? 'All cards taken 🎉' : 'All cards taken'), inner);
    }
    function pile(i) { if (!g || g.phase !== 'over') return; ui.pick = ui.pick === i ? -1 : i; if (ui.rep.open && ui.rep.open !== reads()[ui.pick]) ui.rep = repNew(null); K.render(); }

    // ---- S18 report a wrong card: 🚩 on the back marks it (never a form mid-race), the form lives on the end screen --------------
    var VER = 'V101.534', SENT = 'snapReported', MAXT = 200, MAXS = 120;
    var PARTS = [['clue', 'คำใบ้ฉลาก'], ['name', 'ชื่อยา'], ['dose', 'ขนาดยา'], ['tell', 'สิ่งที่บอกคนไข้'], ['other', 'อื่น ๆ']];
    var sender = function (docId, d) {
        if (typeof db === 'undefined' || !db || !db.collection) return Promise.reject({ code: 'unavailable' });
        return db.collection('reports').doc(docId).set(d);
    };
    function repNew(id) { return { open: id, part: '', text: '', src: '', msg: '', busy: false, done: null, old: null }; }
    function sentKey(id) { return id + '@' + C().DATA_VER; }
    function sentList() { try { return JSON.parse(localStorage.getItem(SENT) || '[]') || []; } catch (e) { return []; } }
    function sentHas(id) { return sentList().indexOf(sentKey(id)) >= 0; }
    function sentAdd(id) { try { var a = sentList(); if (a.indexOf(sentKey(id)) < 0) { a.push(sentKey(id)); localStorage.setItem(SENT, JSON.stringify(a.slice(-200))); } } catch (e) { /* private mode */ } }
    /** cards I marked during play that a bot took (S18b) */
    function flaggedOut() { var mine = g.seats[0].pile; return Object.keys(ui.flag).filter(function (id) { return ui.flag[id] && mine.indexOf(id) < 0 && g.by[id]; }); }
    function reads() { return g.seats[0].pile.concat(flaggedOut()); }
    /** 🚩 on the card back: mark / unmark, nothing else — the clock keeps running (S18a) */
    function flag() {
        if (!g || g.phase !== 'back' || !g.round) return;
        var id = g.round.card; ui.flag[id] = !ui.flag[id]; K.render();
    }
    function repOk() { return !!ui.rep.part && ui.rep.text.trim().length >= 4 && !ui.rep.busy; }
    function repHtml(c) {
        if (sentHas(c.id)) return '<span class="snap-rdone" id="snap-rdone">' + (ui.rep.done === c.id ? '✓ ส่งแล้ว ขอบคุณ · แอดมินจะตรวจ' : ui.rep.old === c.id ? '✓ แจ้งการ์ดนี้ไปแล้ว' : '✓ แจ้งแล้ว') + '</span>';
        if (ui.rep.open !== c.id) return '<button type="button" class="snap-ropen" id="snap-ropen" onclick="SNAP.repOpen()" title="' + K.tt('Report wrong data on this card', 'แจ้งว่าข้อมูลการ์ดนี้ผิด', '이 카드의 잘못된 정보 보고') + '">🚩 แจ้งข้อมูลผิด</button>';
        var r = ui.rep;
        return '<div class="snap-rep" id="snap-rep"><div class="snap-rh">🚩 แจ้งข้อมูลผิด · ผิดตรงไหน?</div>'
            + '<div class="snap-parts" id="snap-parts" role="group" aria-label="ส่วนที่ผิด">' + PARTS.map(function (p) {
                return '<button type="button" id="snap-part-' + p[0] + '" aria-pressed="' + (r.part === p[0]) + '" onclick="SNAP.repPart(\'' + p[0] + '\')">' + p[1] + '</button>';
            }).join('') + '</div>'
            + '<textarea id="snap-rtext" maxlength="' + MAXT + '" rows="2" placeholder="ผิดอย่างไร เช่น ขนาดยาไม่ตรงฉลาก" aria-label="ผิดอย่างไร" oninput="SNAP.repText(this.value)">' + esc(r.text) + '</textarea>'
            + '<span class="snap-rcount" id="snap-rcount">' + r.text.length + '/' + MAXT + '</span>'
            + '<input id="snap-rsrc" maxlength="' + MAXS + '" placeholder="แหล่งอ้างอิง (ถ้ามี)" aria-label="แหล่งอ้างอิง" value="' + esc(r.src) + '" oninput="SNAP.repSrc(this.value)">'
            + '<div class="snap-rwarn" id="snap-rwarn">⚠️ ห้ามใส่ชื่อหรือข้อมูลคนไข้</div>'
            + '<div class="snap-rmsg" id="snap-rmsg" role="status">' + esc(r.msg) + '</div>'
            + '<div class="snap-rbtns"><button type="button" id="snap-rsend" onclick="SNAP.repSend()"' + (repOk() ? '' : ' disabled') + '>' + (r.busy ? 'กำลังส่ง…' : 'ส่ง') + '</button><button type="button" id="snap-rcancel" onclick="SNAP.repCancel()">ยกเลิก</button></div></div>';
    }
    function pickId() { return g && g.phase === 'over' && ui.pick >= 0 ? reads()[ui.pick] || null : null; }
    function repOpen() { var id = pickId(); if (!id || sentHas(id)) return; ui.rep = repNew(id); K.render(); }
    function repCancel() { ui.rep = repNew(null); K.render(); }
    function repPart(p) { if (!ui.rep.open || !PARTS.some(function (x) { return x[0] === p; })) return; ui.rep.part = p; ui.rep.msg = ''; K.render(); }
    /** typing never re-renders (the phone keyboard stays up): only the counter and ส่ง change */
    function repText(v) {
        ui.rep.text = String(v || '').slice(0, MAXT);
        var n = document.getElementById('snap-rcount'), b = document.getElementById('snap-rsend');
        if (n) n.textContent = ui.rep.text.length + '/' + MAXT; if (b) b.disabled = !repOk();
    }
    function repSrc(v) { ui.rep.src = String(v || '').slice(0, MAXS); }
    function repSend() {
        var id = ui.rep.open;
        if (!id || id !== pickId() || !repOk()) return Promise.resolve(false);
        var u = null; try { u = window.firebase && firebase.auth && firebase.auth().currentUser; } catch (e) { u = null; }
        if (!u || !u.uid) { ui.rep.msg = 'ส่งไม่ได้ ลองใหม่อีกครั้ง'; K.render(); return Promise.resolve(false); }
        var dv = C().DATA_VER, d = { type: 'snap_card', game: 'snap', cardId: id, dataVer: dv, part: ui.rep.part, text: ui.rep.text.trim(), source: ui.rep.src.trim(),
            uid: u.uid, userId: typeof userId === 'string' ? userId.slice(0, 128) : '', lv: g.lv, appVer: VER, status: 'รอดู', at: firebase.firestore.FieldValue.serverTimestamp() };
        ui.rep.busy = true; ui.rep.msg = ''; K.render();
        var p; try { p = Promise.resolve(sender('snap_' + id + '_' + dv + '_' + u.uid, d)); } catch (e) { p = Promise.reject(e); }
        return p.then(function () {
            sentAdd(id); ui.rep = repNew(null); ui.rep.done = id; K.render(); return true;
        }, function (e) {
            if (e && e.code === 'permission-denied') { sentAdd(id); ui.rep = repNew(null); ui.rep.old = id; K.render(); return false; }
            ui.rep.busy = false; ui.rep.msg = 'ส่งไม่ได้ ลองใหม่อีกครั้ง'; K.render(); return false;
        });
    }

    window.snapOpen = function () { K.open(); };
    window.SNAP = {
        K: K, tap: tap, next: next, pile: pile, art: art,
        flag: flag, repOpen: repOpen, repCancel: repCancel, repPart: repPart, repText: repText, repSrc: repSrc, repSend: repSend,
        _sender: function (fn) { sender = fn; }, PARTS: PARTS,
        // test hooks (scripts/snap-qa.cjs): a manual clock — _at(ms) moves the game time, no interval runs
        _manual: function (on) { manual = !!on; if (manual) halt(); else if (g && g.phase !== 'over') run(); },
        _at: function (ms) { at(ms); }, _now: function () { return ui ? ui.gt : 0; }, _g: function () { return g; }, _ui: function () { return ui; }, _chk: function (c, id) { return chk(c, id); }
    };
})();
