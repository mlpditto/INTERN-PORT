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
   window.fumeOpen, window.FH (tests; window.Fume = the same). Stage 2 (own PR): 🌐 friends rooms with the strips kept server-side.
   V101.538 (owner "Fume Hall เพิ่ม version ภาษาไทย" + "UI เสียง ซ้ำซ้อน?"): 🇹🇭 the site's language switch (lang-toggle.js cycleLang →
   body.lang-th-on, kept as uiLangTH; the same read as pk-deck.js / daily-quiz.js) turns every Fume Hall line Thai — labels, the room
   log, 📄 Rules, the reveal, the end — and the kit's own lobby / end words are swapped after each draw (spec.after; the shared kit is
   not changed). English stays as it was; Korean stays on hover. A 'lang-changed' event redraws an open popup. The 🎵 / 🔊 pair keeps
   both buttons but each gets its own caption, hover and aria-label in EN / TH: 🎵 = the background music only (fhMusic), 🔊 = all
   game sound — the effects, the clock ticks and the music (fhSound); the ❓ rules voice plays only from 🔈 Listen.
   🚪 In Thai the fork adds a heading, the clue as plain if → then (built from the real clue) and what each door costs / gives
   (FumeRules.COST / GAIN). 👀 Watch bots (docs/features/fume-watch.md W1–W9): the lobby's 👀 button starts a run where every seat is
   a bot (Fox · Owl · Cat · Bear · Duck · Yak), played beat by beat on the same engine with a 🎙️ narrator line (EN / TH pairs, every
   bot's strip told), ⏸ · 1x 2x 4x (fhWatchSpeed) · ⏭ · ⏩; log() is null and K.record is never called — nothing is saved.
   🎙️ Thai voice (owner 2026-12-13, Kore only): in Thai mode with 🔊 on, each beat plays a short fixed clip fume-voice/w/w01–w17
   (the subtitle keeps names and numbers) and 🔈 Listen reads rules line 7 (t7); English mode stays subtitles only, t1–t6 as before. */
(function () {
    'use strict';
    var R = function () { return window.FumeRules; };
    var g = null, ui = null, rulesOpen = false;
    var MS = { gap: 450, beat: 2600 }, SEC = { room: 12, fork: 15 };
    var WATCH_BOTS = [['Yak', '2101210']], WSPEED_KEY = 'fhWatchSpeed', wantWatch = false;   // W1: the 6th seat of a watch table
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
        + '#fhModal .fh-pick{grid-auto-flow:row;grid-template-columns:repeat(4,minmax(0,1fr))}#fhModal .fh-seats.wrap{grid-auto-flow:row;grid-template-columns:repeat(3,minmax(0,1fr))}#fhModal .fh-seat .st{font-size:1em;line-height:1.15;min-height:1.15em}#fhModal .fh-seat .rs{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;font-weight:800}#fhModal .fh-seat .sm{color:#f0fdf4;font-weight:900;white-space:nowrap}'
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
        + '#fhModal .fh-fhead{text-align:center;font-weight:900;color:#fde68a;font-size:.9em;line-height:1.35}#fhModal .fh-fwhat{display:block;color:#fde68a;font-weight:800;font-size:.84em;margin-top:2px}'
        + '#fhModal .fh-signs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:5px}#fhModal .fh-signs>span{border:1px dashed #64748b;border-radius:10px;padding:4px 6px;font-size:.92em;min-width:0;overflow-wrap:anywhere}'
        + '#fhModal .fh-mus,#fhModal .fh-snd{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;padding:2px 3px}#fhModal .fh-mus::after,#fhModal .fh-snd::after{content:attr(data-cap);font-size:.5em;font-weight:800;color:#86efac;white-space:nowrap;margin-top:1px}'
        + '#fhModal .fh-wbtn{display:flex;flex-direction:column;align-items:center;width:100%;white-space:normal}#fhModal .fh-wbtn small{font-size:.72em;font-weight:700;color:#86efac}'
        + '#fhModal .fh-wctl{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}#fhModal .fh-wctl button{min-height:44px;min-width:0;border:1px solid #1f4d42;border-radius:10px;background:#16302a;color:#f0fdf4;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 1px;line-height:1.1}'
        + '#fhModal .fh-wctl button small{font-size:.62em;font-weight:700;color:#86efac;white-space:normal;max-width:100%;overflow-wrap:anywhere;text-align:center}#fhModal .fh-wctl button.on{background:#0f766e;border-color:#34d399}'
        + '#fhModal .fh-wbox{background:#1e293b;border:1px solid #475569;border-radius:12px;padding:7px 10px;min-height:3.2em}#fhModal .fh-wsay{color:#fef9c3;font-weight:900;font-size:.88em;line-height:1.4}#fhModal .fh-wsay::before{content:"🎙️ "}'
        + '#fhModal .fh-wlog{margin-top:3px}#fhModal .fh-wsay,#fhModal .fh-wlog>div{overflow-wrap:anywhere}#fhModal .fh-wlog>div{color:#94a3b8;font-weight:700;font-size:.74em;line-height:1.35}'
        + '@media (max-width:359px){#fhModal .fh-doors>div{font-size:.62em}#fhModal .fh-tbl{font-size:.72em}#fhModal .fh-picks button small{font-size:.7em}#fhModal .fh-strip{font-size:.8em}}';

    var K = GameKit.create({
        key: 'fh', game: 'fume', name: 'Fume Hall', icon: '🧪', th: 'ห้องแล็บแก๊สรั่ว · อ่านแถบตรวจ เลือกใส่หน้ากาก เก็บตัวอย่าง', ko: '퓸 홀 · 검사지를 읽고 마스크를 고르고 샘플 모으기',
        theme: { bg: '#0f1a17', card: '#16302a', line: '#1f4d42', accent: '#0f766e', hi: '#34d399', title: '#a7f3d0', text: '#e2e8f0', soft: '#86efac', mute: '#6b9a8b', ink: '#f0fdf4' },
        rule: ['9 lab rooms in 3 wings · 4 leak · your own strip + the 🧭 Scout\'s mask<br>😷 uses a 🧯 · fumes bare = −1 🫁 · most 🧪 out of the clinic wins',
            'ห้องแล็บเก้าห้องในสามปีก รั่วสี่ห้อง · ดูแถบตรวจของตัวเองและหน้ากากของหัวหน้าสำรวจ · ไม่ไปห้องพยาบาลและเก็บตัวอย่างได้มากสุดชนะ', '실험실 9곳, 구역 3개 · 4곳 누출 · 내 검사지 + 🧭 정찰대장의 마스크 · 진료소에 안 가고 🧪 가장 많으면 승리'],
        tour: TOUR, voice: 'fume-voice/t', get voices() { return isTh() ? 7 : 6; },   // V101.538: t7 (Kore, Thai) is read in Thai mode only; English keeps t1–t6 as before
        music: 'assets/sounds/fume-bgm.mp3', musicBtn: true,
        seats: [3, 9], seat: 4, level: 2, turn: SEC.room, unit: 'room', back: 'lobby', backName: 'Lobby',
        bots: [['Fox', '1320211'], ['Owl', '0102031'], ['Cat', '3211102'], ['Bear', '1111111'], ['Duck', '0000000'], ['Hen', '2102012'], ['Frog', '0312120'], ['Mole', '3021201']],
        cues: { lock: [[520, .05], [700, .07]], reveal: [[392, .07], [494, .09]], fumes: [[233, .12], [175, .2]], clean: [[523, .06], [784, .12]], clinic: [[196, .12], [147, .24]] },
        css: CSS,
        note: function (K) { return '<div class="fh-note" id="fh-clock" title="' + K.tt('', 'ห้องละ 12 วินาที · หมดเวลา = ไม่ใส่หน้ากาก · 9 ห้อง ราว 3–4 นาที', '방마다 12초 · 시간 초과 = 마스크 없음 · 9개 방 약 3–4분') + '">' + L('⏱ 12 s a room · out of time = 🙂 No mask · 9 rooms · about 3–4 min', '⏱ ห้องละ 12 วินาที · หมดเวลา = 🙂 ไม่ใส่หน้ากาก · 9 ห้อง · ราว 3–4 นาที') + '</div>'; },
        /** W1: 👀 Watch bots — a full-width row under the 🥄 levels */
        lobby: function (K) { return '<button type="button" class="fh-btn ghost fh-wbtn" id="fh-watch" onclick="FH.watch()" title="' + K.tt('Watch the bots play one full run with a narrator — no points, nothing saved', 'ดูบอทเล่นครบหนึ่งรอบพร้อมคำบรรยาย ไม่ได้แต้ม ไม่บันทึกอะไร', '봇이 한 판을 끝까지 하는 것을 해설과 함께 보기 · 점수 없음, 저장 없음') + '">' + L('👀 Watch bots', '👀 ดูบอทเล่น') + '<small>' + L('see one full run first · no points', 'ดูบอทเดินครบ 9 ห้องก่อน · ไม่ได้แต้ม') + '</small></button>'; },
        startWith: function (K) { return '<button type="button" class="fh-btn ghost" id="fh-rules" onclick="FH.rules()" title="' + K.tt('The rules page', 'กติกา', '규칙') + '">' + L('📄 Rules', '📄 กติกา') + '</button>'; },
        after: function (K) { soundLabels(); if (isTh()) kitThai(K); if (wOn() && ui.phase === 'end') { var a = document.getElementById('fh-again'); if (a) a.textContent = L('▸ Play it yourself', '▸ ลองเล่นเอง'); } },
        reset: function () { wHush(); g = null; ui = null; rulesOpen = false; },
        onClose: function () { wHush(); rulesOpen = false; },
        start: function (K, seed) {
            rulesOpen = false;
            wHush(); var watch = wantWatch; wantWatch = false;   // W1: FH.watch() → a watch run; ▸ Start / ↻ → play
            var ps = watch ? watchPlayers(K) : K.players();
            g = R().create(ps, seed);
            ui = { id: K.newId(), phase: 'pick', panel: '', rec: false, t: 0, ending: false };
            if (watch) { ui.watch = { speed: wSpeed(), paused: false, lines: [], stage: '', t: 0, px: ps.map(function (x) { return x.px; }) }; wOpen(); wArm(); return; }
            beginRoom();
        },
        view: function (K) { if (rulesOpen) return rulesHtml(); return !g ? '' : ui.phase === 'end' ? (wOn() ? watchEndHtml() : endHtml()) : playHtml(); },
        log: function (K) {
            if (!g || wOn()) return null;   // W8: a watch run writes no game_plays row
            var over = g.phase === 'over', v = v0(), pl = over ? v.over.places[0] : 0;
            return { id: ui.id, n: g.rooms.length, done: ui.phase === 'end', mode: K.mode(), win: over ? (pl === 1 ? 'w' : 'l') : null,
                score: String(R().score(g, 0)), res: v.seats[0].res.slice() };
        }
    });
    var esc = K.esc;
    function v0() { return R().view(g, 0); }
    function live() { return g && ui && ui.phase !== 'end'; }
    function wOn() { return !!(ui && ui.watch); }
    function nm(s) { return wOn() ? esc(g.players[s].name) : s === 0 && isTh() ? 'คุณ' : K.name(s, g.players); }   // W1: no "You" on a watch table
    function seatName(s) { return wOn() ? '<span class="nm">' + nm(s) + '</span>' : s === 0 && isTh() ? '<span class="nm">คุณ</span>' : K.seatName(s, g.players); }
    function face(s) {
        if (!wOn()) return K.face(s, 20, g.players);
        var PA = window.PixelAvatar, px = ui.watch.px[s];
        try { if (PA && px && PA.ok(px)) return PA.face(px, 20, 'fh-av'); } catch (e) { /* the letter below */ }
        return '<span class="fh-av" style="width:20px;height:20px">' + esc(g.players[s].name.charAt(0)) + '</span>';
    }

    // ---- V101.538 🇹🇭 the site's language switch (lang-toggle.js: body.lang-th-on, kept as uiLangTH) — Thai when it is on, else English
    function isTh() { var b = document.body; return !!(b && b.classList.contains('lang-th-on')); }
    function L(en, th) { return isTh() ? th : en; }
    document.addEventListener('lang-changed', function () { if (!isTh()) wHush(); if (K.shown()) K.render(); });
    /** 🎵 / 🔊 (owner "UI เสียง ซ้ำซ้อน?"): the kit draws both; here each gets a caption (CSS ::after, so the 🔊/🔇 text the kit swaps
        stays as it is), a hover and an aria-label that say what it controls — 🎵 the music only, 🔊 every game sound */
    var SND = {
        mus: { cap: ['Music', 'เพลง'], aria: ['Music: background music on / off', 'เพลง: เปิด / ปิดเพลงประกอบ'],
            tip: ['🎵 Music · background music only, on / off (effects stay on)', '🎵 เพลง · เปิด / ปิดเฉพาะเพลงประกอบ (เสียงเอฟเฟกต์ยังอยู่)', '🎵 배경음악만 켜기 / 끄기'] },
        snd: { cap: ['All sound', 'เสียงทั้งหมด'], aria: ['All sound: effects, clock ticks and music on / off', 'เสียงทั้งหมด: เปิด / ปิดเสียงเอฟเฟกต์ เสียงนับเวลา และเพลง'],
            tip: ['🔊 All sound · effects, clock ticks and music, on / off (the ❓ rules voice plays only when you tap 🔈 Listen)', '🔊 เสียงทั้งหมด · เปิด / ปิดเสียงเอฟเฟกต์ เสียงนับเวลา และเพลง (เสียงบรรยายในหน้า ❓ ดังเฉพาะเมื่อกด 🔈 ฟัง)', '🔊 모든 소리 · 효과음, 시계, 음악 켜기 / 끄기'] }
    };
    function soundLabels() {
        var t = isTh() ? 1 : 0;
        Object.keys(SND).forEach(function (k) {
            var o = SND[k];
            document.querySelectorAll('#fhModal .fh-' + k).forEach(function (b) { b.setAttribute('data-cap', o.cap[t]); b.setAttribute('aria-label', o.aria[t]); b.title = (t ? [o.tip[1], o.tip[0], o.tip[2]] : o.tip).join('\n'); });
        });
        var h = document.getElementById('fh-help'), c = document.getElementById('fh-close');
        if (t && h) h.setAttribute('aria-label', 'วิธีเล่น'); if (t && c) c.setAttribute('aria-label', 'ปิด');
    }
    /** the kit's own lobby / end words in Thai (the kit stays English-first for every other game) */
    function kitThai(K) {
        var q = function (s) { return document.querySelector('#fhModal ' + s); }, set = function (s, x) { var e = q(s); if (e) e.textContent = x; };
        var r = q('#fh-rule1'); if (r) r.innerHTML = 'ห้องแล็บ 9 ห้องใน 3 ปีก · รั่ว 4 ห้อง · ดูแถบตรวจของคุณ + หน้ากากของ 🧭 หัวหน้าสำรวจ<br>😷 ใช้ 🧯 · เจอแก๊สโดยไม่ใส่หน้ากาก = −1 🫁 · ไม่ไปห้องพยาบาลและมี 🧪 มากสุดชนะ';
        document.querySelectorAll('#fhModal .fh-lab').forEach(function (e) { e.textContent = /^Players/.test(e.textContent) ? 'จำนวนผู้เล่น' : 'บอท'; });
        for (var n = 3; n <= 6; n++) set('#fh-n' + n + ' small', 'คุณ + ' + (n - 1) + ' 🤖');
        ['ง่าย', 'กลาง', 'ยาก 🧠'].forEach(function (x, i) { set('#fh-lv' + (i + 1) + ' small', x); });
        set('#fh-start', '▸ เริ่ม');
        var st = K.stats()[K.mode()]; if (st && st.n) set('#fh-won', '🏆 ชนะ ' + st.w + ' จาก ' + st.n + ' เกมที่โต๊ะนี้');
        set('#fh-games', '⬅ หน้าเริ่ม'); set('#fh-again', '↻ เล่นอีกครั้ง');
    }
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
    function title(v) { var f = v.fork || v.lfork; return f ? L('🚪 Fork · Wing ', '🚪 ทางแยก · ปีก ') + WN[f.wing] : L('Room ' + v.room + ' of ' + v.rooms, 'ห้อง ' + v.room + ' จาก ' + v.rooms); }
    function leftTxt(v) { return L(v.leaksLeft + ' leaks in ' + v.roomsLeft + ' rooms left', 'เหลือห้องรั่ว ' + v.leaksLeft + ' ใน ' + v.roomsLeft + ' ห้อง'); }
    function head(v) {
        var p = PH[step(v)], ph = L(p[0], p[1]);
        return '<div class="fh-head"><span id="fh-title">' + title(v) + '</span><small id="fh-phase" title="' + K.tt(p[0], p[1], p[2]) + '">' + ph + '</small></div>'
            + '<div class="fh-live" id="fh-live" role="status" aria-live="polite">' + title(v) + ' · ' + ph + wingTxt(v, ' · ') + ' · ' + leftTxt(v) + '</div>';
    }
    var WN = ['A', 'B', 'C'];
    function wingTxt(v, pre) {   // rule 2b: 'Wing A ☣ 1 in 2 rooms left' — the current wing's sign
        var w = v.wings && v.wings[v.wing]; if (!w || w.left == null || !w.roomsLeft) return '';
        return pre + L('Wing ' + WN[v.wing] + ' ☣ ' + w.left + ' in ' + w.roomsLeft + (w.roomsLeft === 1 ? ' room' : ' rooms') + ' left', 'ปีก ' + WN[v.wing] + ' ☣ เหลือรั่ว ' + w.left + ' ใน ' + w.roomsLeft + ' ห้อง');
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
            out.push('<div class="' + (h ? (h.leak ? 'f' : 'c') : 'shut') + (now ? ' now' : '') + (i && i % 3 === 0 ? ' wl' : '') + '" id="fh-door' + (i + 1) + '" title="' + L('Room ', 'ห้อง ') + (i + 1) + (h ? (h.leak ? L(' · ☣ fumes', ' · ☣ มีแก๊ส') : L(' · 🟢 clean', ' · 🟢 ไม่รั่ว')) : now ? L(' · now', ' · ห้องนี้') : L(' · closed', ' · ยังปิด')) + '">' + (i + 1) + '<b aria-hidden="true">' + (h ? (h.leak ? '☣' : '🟢') : '🚪') + '</b></div>');
        }
        return wingsHtml(v) + '<div class="fh-doors" id="fh-doors" role="group" aria-label="' + L('The 9 rooms', 'ห้องทั้ง 9') + '">' + out.join('') + '</div>'
            + '<div class="fh-sum">' + (wingTxt(v, '') ? '<span id="fh-wleft" title="' + K.tt('This wing\'s sign: leaks left in its closed rooms', 'ป้ายปีกนี้: ห้องรั่วที่ยังไม่เปิดในปีก', '이 구역 표지판: 남은 누출') + '">' + wingTxt(v, '') + '</span>' : '') + '<span id="fh-left" title="' + K.tt('Leaks still hidden in the closed rooms', 'ห้องรั่วที่ยังไม่เปิด', '아직 닫힌 방의 누출') + '">☣ ' + leftTxt(v) + '</span><span id="fh-in">' + L(v.inside + ' still in', 'ยังอยู่ ' + v.inside + ' คน') + '</span></div>';
    }
    function myStrip(v) { return v.strip != null ? v.strip : v.mine; }
    function stripHtml(v) {
        var s = myStrip(v);
        if (s == null) return '';
        return '<div class="fh-strip ' + (s ? 'f' : 'c') + '" id="fh-strip" title="' + K.tt('Only you see your strip', 'แถบตรวจนี้เห็นแค่คุณ', '내 검사지는 나만 봐요') + '"><span>' + L('Your strip: ' + (s ? '🟣 fumes' : '🟢 clean'), 'แถบตรวจของคุณ: ' + (s ? '🟣 มีแก๊ส' : '🟢 ไม่มีแก๊ส')) + '</span><small>' + L('right 7 times in 10', 'ถูก 7 ใน 10 ครั้ง') + '</small></div>';
    }
    function pn(k) { return PICK[k][isTh() ? 2 : 1]; }   // 😷 Mask / ใส่หน้ากาก
    function dn(k) { return DOOR[k][isTh() ? 2 : 1]; }   // 🚪 Left / ประตูซ้าย
    function scoutHtml(v) {
        var me = v.scout === 0 && !wOn(), who = me ? 'You are' : nm(v.scout) + ' is';
        var line = v.scoutPick ? '🧭 ' + nm(v.scout) + ': ' + pe(v.scoutPick) + ' ' + pn(v.scoutPick) : '🧭 ' + L(who + ' the Scout · choosing first…', (me ? 'คุณ' : nm(v.scout) + ' ') + 'เป็นหัวหน้าสำรวจ · กำลังเลือกก่อน…');
        return '<div class="fh-scout" id="fh-scout">' + line + '</div>';
    }
    function seatState(x, s, v) {
        if (x.state === 'clinic') return ['🏥', L('in the clinic', 'อยู่ห้องพยาบาล')];
        if (wOn() && v.phase === 'fork' && x.state === 'in') { var dk = g.dpick[s]; return dk ? ['🚪', dn(dk)] : ['⏳', L('picking a door', 'กำลังเลือกประตู')]; }   // W4: the watcher sees every door
        if (wOn() && v.phase === 'choose' && s !== v.scout && x.state === 'in') { var wk = g.pick[s]; return wk ? [pe(wk), pn(wk)] : ['⏳', L('choosing', 'กำลังเลือก')]; }   // W4: … and every pick
        if (v.phase === 'fork') return x.locked ? ['✅', L('door picked', 'เลือกประตูแล้ว')] : ['⏳', L('picking a door', 'กำลังเลือกประตู')];
        if (v.lfork) { var f = v.lfork, k2 = f.picks[s]; return f.right.indexOf(s) >= 0 ? ['🧪', L(DOOR[k2][1] + ' door, right', DOOR[k2][2] + ' ถูก')] : f.auto.indexOf(s) >= 0 ? ['⏱', L('out of time', 'หมดเวลา')] : f.wrong.indexOf(s) >= 0 ? ['💥', L(DOOR[k2][1] + ' door, wrong', DOOR[k2][2] + ' ผิด')] : ['·', '']; }
        if (v.phase === 'scout') return s === v.scout ? ['⏳', L('Scout, choosing', 'หัวหน้าสำรวจ กำลังเลือก')] : ['·', L('waiting for the Scout', 'รอหัวหน้าสำรวจ')];
        if (v.phase === 'choose') { if (s === v.scout) return [pe(v.scoutPick), L('Scout, ', 'หัวหน้าสำรวจ ') + pn(v.scoutPick)]; return x.locked || (s === 0 && v.pick) ? ['✅', L('locked in', 'เลือกแล้ว')] : ['⏳', L('choosing', 'กำลังเลือก')]; }
        var k = v.last && v.last.picks[s]; return k ? [pe(k), pn(k)] : ['·', ''];
    }
    function seatsHtml(v) {
        return '<div class="fh-seats" id="fh-seats"' + (g.n >= 5 ? ' style="grid-auto-flow:row;grid-template-columns:repeat(' + Math.ceil(g.n / 2) + ',minmax(0,1fr))"' : '') + '>' + v.seats.map(function (x, s) {
            var st = seatState(x, s, v), sc = s === v.scout && x.state === 'in' && !v.fork && !v.lfork;   // F2: no Scout turn at a fork
            var lab = isTh() ? nm(s) + (sc ? ' (หัวหน้าสำรวจ)' : '') + ': ' + st[1] + ', ปอด ' + x.lungs + ', ไส้กรอง ' + x.filters + ', ตัวอย่าง ' + x.samples
                : nm(s) + (sc ? ' (Scout)' : '') + ': ' + st[1] + ', lungs ' + x.lungs + ', filters ' + x.filters + ', samples ' + x.samples;
            return '<div class="fh-seat' + (s || wOn() ? '' : ' me') + (x.state === 'in' ? '' : ' out') + (sc ? ' sc' : '') + '" id="fh-seat' + s + '" aria-label="' + esc(lab) + '">' + face(s) + seatName(s)
                + '<span class="st" aria-hidden="true">' + (sc ? '🧭' : '') + st[0] + '</span><span class="sm">🧪 ' + x.samples + '</span><span class="rs">🫁' + x.lungs + ' 🧯' + x.filters + '</span></div>';
        }).join('') + '</div>';
    }
    function pickHtml(v) {
        var me = v.seats[0];
        if (me.state !== 'in') return '<div class="fh-msg" id="fh-msg">' + L('🏥 In the clinic · watching the others', '🏥 อยู่ห้องพยาบาล · ดูคนอื่นเล่นต่อ') + '</div>';
        var mine = v.pick, scoutTurn = v.phase === 'scout', myTurn = scoutTurn ? v.scout === 0 : v.scout !== 0;
        var btns = '<div class="fh-picks" role="group" aria-label="' + L('Your choice', 'ตัวเลือกของคุณ') + '">' + ['mask', 'none'].map(function (k) {
            var P = PICK[k], off = !!mine || !myTurn || (k === 'mask' && me.filters <= 0), on = mine === k;
            var sub = k === 'mask' ? (me.filters > 0 ? L('uses a 🧯 · ' + me.filters + ' left', 'ใช้ 🧯 1 อัน · เหลือ ' + me.filters) : L('no 🧯 left', 'ไม่มี 🧯 เหลือ')) : L('share 🧪 if clean', 'ห้องไม่รั่วได้แบ่ง 🧪');
            return '<button type="button" id="fh-' + k + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="FH.pick(\'' + k + '\')"' + (off ? ' disabled' : '') + ' title="' + K.tt(P[1], P[2], P[3]) + '"><b aria-hidden="true">' + P[0] + '</b>' + pn(k) + '<small>' + sub + '</small></button>';
        }).join('') + '</div>';
        var msg = '';
        if (mine) msg = v.scout === 0 && scoutTurn === false ? L('You showed ' + pe(mine) + ' ' + PICK[mine][1] + ' · the others choose…', 'คุณเลือก ' + pe(mine) + ' ' + PICK[mine][2] + ' ให้ทุกคนเห็นแล้ว · คนอื่นกำลังเลือก…') : L('You chose ' + pe(mine) + ' ' + PICK[mine][1] + ' · waiting…', 'คุณเลือก ' + pe(mine) + ' ' + PICK[mine][2] + ' · รอคนอื่น…');
        else if (scoutTurn && v.scout === 0) msg = L('You are the 🧭 Scout · everyone sees your choice', 'คุณเป็น 🧭 หัวหน้าสำรวจ · ทุกคนจะเห็นสิ่งที่คุณเลือก');
        else if (scoutTurn) msg = L('Wait for the 🧭 Scout', 'รอ 🧭 หัวหน้าสำรวจเลือกก่อน');
        return btns + (msg ? '<div class="fh-msg" id="fh-msg">' + msg + '</div>' : '');
    }
    function revealHtml(v) {
        var r = v.last, out = [];
        var seatsIn = r.picks.map(function (k, s) { return k ? s : -1; }).filter(function (s) { return s >= 0; });
        var nob = L('nobody', 'ไม่มีใคร'), left = r.share ? v.pool - r.share * r.bare.length : 0;   // r.bare exists in a clean room only
        out.push('<div class="' + (r.leak ? 'f' : 'c') + '" id="fh-rdoor">' + L('Room ', 'ห้อง ') + r.room + ': ' + (r.leak ? L('☣ Fumes!', '☣ มีแก๊ส!') : L('🟢 Clean', '🟢 ไม่รั่ว')) + '</div>');
        var m = seatsIn.filter(function (s) { return r.picks[s] === 'mask'; }), n = seatsIn.filter(function (s) { return r.picks[s] === 'none'; });
        out.push('<div id="fh-rpicks">😷 ' + (m.length ? esc(names(m)) : nob) + ' · 🙂 ' + (n.length ? esc(names(n)) : nob)
            + '<small>🧭 ' + esc(nm(r.scout)) + L(' showed ', ' เลือก ') + pe(r.scoutPick) + (r.auto.length ? L(' · out of time = 🙂: ', ' · หมดเวลา = 🙂: ') + esc(names(r.auto)) : '') + (r.masked.length ? ' · 🧯 −1: ' + esc(names(r.masked)) : '') + '</small></div>');
        if (r.leak) out.push('<div class="f" id="fh-rhit">' + (r.hit.length ? '🫁 −1: ' + esc(names(r.hit)) : L('Everyone wore a mask · no 🫁 lost', 'ทุกคนใส่หน้ากาก · ไม่มีใครเสีย 🫁')) + '</div>');
        else out.push('<div class="c" id="fh-rshare">' + (r.share ? L('🧪 +' + r.share + ' each: ', '🧪 +' + r.share + ' คนละเท่ากัน: ') + esc(names(r.bare)) + (r.bonus ? ' · 🧭 +' + r.bonus + ' ' + esc(nm(r.scout)) : '') + (left > 0 ? '<small>' + L('12 split ' + r.bare.length + ' ways · ' + left + ' lost', 'แบ่ง 12 ชิ้นให้ ' + r.bare.length + ' คน · เศษ ' + left + ' ชิ้นหายไป') + '</small>' : '') : L('Nobody went bare · the 12 🧪 stay in the room', 'ทุกคนใส่หน้ากาก · ตัวอย่าง 12 🧪 ยังอยู่ในห้อง')) + '</div>');
        if (r.clinic.length) out.push('<div class="k" id="fh-rclinic">🏥 ' + esc(names(r.clinic)) + L(' sent to the clinic', ' ถูกส่งไปห้องพยาบาล') + '</div>');
        if (r.end) out.push('<div id="fh-rend">' + L('The run ends', 'จบการสำรวจ') + '<small>' + (r.room >= v.rooms ? L('all 9 rooms walked', 'เดินครบ 9 ห้องแล้ว') : L('1 seat or fewer still in', 'เหลือผู้เล่นไม่เกิน 1 คน')) + '</small></div>');
        return '<div class="fh-rv" id="fh-rv">' + out.join('') + '</div>' + (wOn() ? '' : '<button type="button" class="fh-btn" id="fh-next" onclick="FH.next()">') + (wOn() ? '' : r.end ? L('▸ See the result', '▸ ดูผล') : r.fork ? L('▸ To the fork', '▸ ไปทางแยก') : L('▸ Next room', '▸ ห้องถัดไป')) + (wOn() ? '' : '</button>');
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
        if (c.kind === 'signs') return ['Exactly one sign tells the truth.', 'ป้ายสองอันนี้พูดจริงแค่อันเดียว หาอันที่จริงแล้วจะรู้ว่าแก๊สอยู่ประตูไหน', '표지판 하나만 진실이에요'][L];
        var a = DN[L][c.door], b = DN[L][1 - c.door];
        // V101.538: Thai reads as plain cause → effect, built from the real clue (c.fact + c.door): "ถ้าห้อง 7 รั่ว แก๊สอยู่ประตูขวา ไม่งั้นอยู่ประตูซ้าย"
        return ['Fumes are behind ' + a + ' if ' + factTxt(c.fact, 0) + ' — otherwise ' + b + '.', 'ถ้า' + factTxt(c.fact, 1) + ' แก๊สอยู่ประตู' + a + ' ไม่งั้นอยู่ประตู' + b, factTxt(c.fact, 2) + ' 가스는 ' + a + ' 문 뒤 · 아니면 ' + b + ' 문 뒤'][L];
    }
    function clueHtml(c, more) {
        var th = isTh() ? 1 : 0;   // V101.538: in Thai the card shows the Thai clue, English + Korean on hover
        var signs = c.kind !== 'signs' ? '' : '<div class="fh-signs">' + [0, 1].map(function (d) { return '<span id="fh-sign' + d + '" title="' + (th ? K.tt('', '🚪 ' + DN[0][d] + ': ' + signTxt(c.signs[d], 0), DN[2][d] + ' 문 표지판: ' + signTxt(c.signs[d], 2)) : K.tt('', 'ป้ายประตู' + DN[1][d] + ': ' + signTxt(c.signs[d], 1), DN[2][d] + ' 문 표지판: ' + signTxt(c.signs[d], 2))) + '">🚪 ' + DN[th][d] + ': “' + signTxt(c.signs[d], th) + '”</span>'; }).join('') + '</div>';
        return '<div class="fh-clue" id="fh-clue">' + signs + '<b id="fh-cluetxt" title="' + K.tt('', clueTxt(c, 1 - th), clueTxt(c, 2)) + '">' + clueTxt(c, th) + '</b>' + (more ? '<small>' + more + '</small>' : '') + '</div>';
    }
    function forkHtml(v) {
        var me = v.seats[0], mine = v.door, out = me.state !== 'in', watch = wOn();
        var btns = out || watch ? '' : '<div class="fh-picks" role="group" aria-label="' + L('Your door', 'ประตูของคุณ') + '">' + ['left', 'right'].map(function (k) {
            var P = DOOR[k], on = mine === k;
            return '<button type="button" id="fh-d' + k + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="FH.door(\'' + k + '\')"' + (mine ? ' disabled' : '') + ' title="' + K.tt(P[1] + ' door', P[2], P[3]) + '"><b aria-hidden="true">' + P[0] + '</b>' + dn(k) + '<small>' + L('pick in secret', 'เลือกแบบลับ') + '</small></button>';
        }).join('') + '</div>';
        var cost = R().COST, gain = R().GAIN;   // V101.538: the real fork numbers from fume-rules (F4), not typed in here
        var msg = watch ? L('The bots pick a door in secret…', 'บอทกำลังเลือกประตูแบบลับ…') : out ? L('🏥 In the clinic · watching the others', '🏥 อยู่ห้องพยาบาล · ดูคนอื่นเล่นต่อ') : mine ? L('You chose 🚪 ' + DOOR[mine][1] + ' · waiting…', 'คุณเลือก 🚪 ' + DOOR[mine][2] + ' · รอคนอื่น…') : L('Read the clue · wrong door 🧪 −' + cost + ' · right door 🧪 +' + gain, 'อ่านคำใบ้ แล้วเลือกประตูก่อนหมดเวลา');
        // V101.538 (Thai): a heading that says what the fork is, and a plain line of what each door does to your 🧪
        var head = isTh() ? '<div class="fh-fhead" id="fh-fhead">ทางแยก: เลือกประตูซ้ายหรือขวา ประตูหนึ่งมีแก๊ส</div>' : '';
        var what = isTh() ? '<span class="fh-fwhat" id="fh-fwhat">เข้าประตูที่มีแก๊ส เสีย 🧪 ' + cost + ' · เข้าประตูที่ไม่มีแก๊ส ได้ 🧪 ' + gain + '</span>' : '';
        return head + clueHtml(v.fork.clue, what + L('The opened rooms and the Room log hold the answer', 'ดูคำตอบได้จากห้องที่เปิดแล้วและบันทึกห้อง')) + btns + '<div class="fh-msg" id="fh-msg" title="' + K.tt('', 'เลือกผิดเสีย 🧪 ' + cost + ' · เลือกถูกได้ 🧪 ' + gain + ' · หมดเวลา = ประตูผิด', '틀리면 🧪 −' + cost + ' · 맞으면 🧪 +' + gain + ' · 시간 초과 = 틀린 문') + '">' + msg + '</div>';
    }
    function forkRevealHtml(v) {   // F4: which door had fumes, everyone's door, 🧪 −3 wrong / 🧪 +3 right
        var f = v.lfork, out = [], by = function (k) { return f.picks.map(function (x, s) { return x === k ? s : -1; }).filter(function (s) { return s >= 0; }); };
        var th = isTh() ? 1 : 0;
        out.push('<div class="f" id="fh-fdoor">' + L('☣ Fumes behind 🚪 ', '☣ แก๊สอยู่หลัง 🚪 ประตู') + DN[th][f.fumes] + '<small>' + clueTxt(f.clue, th) + '</small></div>');
        out.push('<div id="fh-fpicks">' + ['left', 'right'].map(function (k) { var a = by(k); return '🚪 ' + DN[th][k === 'left' ? 0 : 1] + ': ' + (a.length ? esc(names(a)) : L('nobody', 'ไม่มีใคร')); }).join(' · ') + (f.auto.length ? '<small>' + L('⏱💥 out of time = the wrong door: ', '⏱💥 หมดเวลา = ผิดประตู: ') + esc(names(f.auto)) + '</small>' : '') + '</div>');
        out.push('<div class="c" id="fh-fright">' + (f.right.length ? L('🧪 +' + f.gain + ' each: ', '🧪 +' + f.gain + ' คนละเท่ากัน: ') + esc(names(f.right)) : L('Nobody took the clean door', 'ไม่มีใครเลือกประตูที่ไม่มีแก๊ส')) + '</div>');
        if (f.wrong.length) out.push('<div class="f" id="fh-fwrong">🧪 −' + f.cost + ': ' + esc(names(f.wrong)) + '<small>' + L('never below 0 · no 🫁 lost', 'ไม่ต่ำกว่า 0 · ไม่เสีย 🫁') + '</small></div>');
        if (f.end) out.push('<div id="fh-rend">' + L('The run ends', 'จบการสำรวจ') + '<small>' + L('all 9 rooms walked', 'เดินครบ 9 ห้องแล้ว') + '</small></div>');
        return '<div class="fh-rv" id="fh-rv">' + out.join('') + '</div>' + (wOn() ? '' : '<button type="button" class="fh-btn" id="fh-next" onclick="FH.next()">' + (f.end ? L('▸ See the result', '▸ ดูผล') : L('▸ Next room', '▸ ห้องถัดไป')) + '</button>');
    }
    function code(c) { if (c && c[0] === 'd') return c === 'dr' ? '🚪🧪' : c === 'dw' ? '🚪💥' : '🚪⏱💥';   // F5
        return c ? (c[0] === 'f' ? '☣' : '🟢') + (c[1] === 'm' ? '😷' : '🙂') + (c === 'fn' ? '💥' : '') : '·'; }
    function logHtml(v) {
        return '<div class="fh-h">' + L('Room log', 'บันทึกห้อง') + '</div><table class="fh-tbl" id="fh-log"><thead><tr><th class="nm" style="width:28%">' + L('Player', 'ผู้เล่น') + '</th><th>' + L('Rooms', 'ห้อง') + '</th><th style="width:16%">🧪</th></tr></thead><tbody>'
            + v.seats.map(function (x, s) { var line = x.res.map(code).join(' '); return '<tr class="' + (s || wOn() ? '' : 'me') + '"><td class="nm">' + nm(s) + '</td><td title="' + line + '">' + (line || '·') + '</td><td>' + x.samples + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    function tabs() {
        return '<div class="fh-tabs"><button type="button" id="fh-tlog" onclick="FH.panel(\'log\')" title="' + K.tt('Room log', 'บันทึกห้อง', '방 기록') + '">' + L('Room log', 'บันทึกห้อง') + '</button>'
            + '<button type="button" id="fh-trules" onclick="FH.rules()" title="' + K.tt('Rules', 'กติกา', '규칙') + '">' + L('📄 Rules', '📄 กติกา') + '</button></div>';
    }
    function playHtml() {
        var v = v0(), body, need = !wOn() && v.seats[0].state === 'in' && (ui.phase === 'fork' ? !v.door : ui.phase === 'pick' && !v.pick && (v.phase === 'scout' ? v.scout === 0 : v.scout !== 0));
        if (ui.panel === 'log') body = '<div class="fh-panel" id="fh-plog">' + logHtml(v) + '<button type="button" class="fh-btn ghost" id="fh-back" onclick="FH.panel(\'\')">' + L('Back to the hall', 'กลับไปที่ห้องโถง') + '</button></div>';
        else if (wOn()) body = ui.phase === 'pick' ? scoutHtml(v) : ui.phase === 'fork' ? forkHtml(v) : ui.phase === 'freveal' ? forkRevealHtml(v) : revealHtml(v);
        else body = ui.phase === 'pick' ? stripHtml(v) + scoutHtml(v) + pickHtml(v) : ui.phase === 'fork' ? forkHtml(v) : ui.phase === 'freveal' ? forkRevealHtml(v) : revealHtml(v);
        return '<div class="fh fh-play' + (wOn() ? ' fh-watching' : '') + '">' + K.top(wOn() ? '👀 Fume Hall' : '🧪 Fume Hall') + head(v) + (wOn() ? wCtl() + wBox() : '') + (need ? K.clockHtml() : '') + doorsHtml(v) + seatsHtml(v) + body + tabs() + '</div>';
    }
    function rulesHtml() {
        var th = isTh();   // V101.538: Thai first (English under) when the site is in Thai; English first (Thai under) otherwise
        return '<div class="fh fh-rulespage">' + K.top(L('📄 Rules', '📄 กติกา')) + '<ol class="fh-rules" id="fh-rulelist">' + TOUR.map(function (x) { return '<li title="' + esc(x[2]) + '"><b>' + esc(th ? x[0] : x[1]) + '</b><small>' + esc(th ? x[1] : x[0]) + '</small></li>'; }).join('') + '</ol>'
            + '<button type="button" class="fh-btn" id="fh-rback" onclick="FH.rulesEnd()">' + (live() ? L('Back to the hall', 'กลับไปที่ห้องโถง') : L('Back', 'กลับ')) + '</button></div>';
    }

    // ---- the end (rules 9–10) ----------------------------------------------------------------------------------------------------------
    function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
    function endHtml() {
        var v = v0(), o = v.over, pl = o.places, me = pl[0], mine = v.seats[0];
        var res = '<div class="fh-res' + (me === 1 ? ' win' : '') + '" id="fh-final">' + (me === 1 ? (o.win.length > 1 ? L('🤝 You share 1st', '🤝 คุณได้ที่ 1 ร่วม') : L('🏆 You win', '🏆 คุณชนะ')) : L('You ' + ordinal(me), 'คุณได้ที่ ' + me))
            + '<small id="fh-score">' + (mine.state === 'in' ? L('🧪 ' + mine.samples + ' samples · 🫁 ' + mine.lungs + ' · 🧯 ' + mine.filters, '🧪 ตัวอย่าง ' + mine.samples + ' ชิ้น · 🫁 ' + mine.lungs + ' · 🧯 ' + mine.filters) : L('🏥 Sent to the clinic in room ' + mine.reach + ' · 🧪 ' + mine.samples, '🏥 ถูกส่งไปห้องพยาบาลที่ห้อง ' + mine.reach + ' · 🧪 ' + mine.samples)) + '</small>'
            + '<small id="fh-line">' + mine.res.map(code).join(' ') + '</small></div>';
        if (v.seats.every(function (x) { return x.state === 'clinic'; })) res += '<div class="fh-sub" id="fh-nobody">' + L('🏥 Nobody left · the last ones standing win by 🧪', '🏥 ไม่เหลือใครแล้ว · คนที่อยู่ได้นานที่สุดชนะด้วย 🧪') + '</div>';   // rule 9b
        return K.endHtml('🧪 ' + (me === 1 ? L('You win', 'คุณชนะ') : L('Result', 'ผลการเล่น')), res + placesHtml(v));
    }
    function placesHtml(v) {
        var pl = v.over.places, ord = g.players.map(function (p, s) { return s; }).sort(function (a, b) { return pl[a] - pl[b] || a - b; });
        return '<div class="fh-h">' + L('Places', 'อันดับ') + '</div><table class="fh-tbl" id="fh-places"><thead><tr><th style="width:2.2em">#</th><th class="nm" style="width:32%">' + L('Player', 'ผู้เล่น') + '</th><th>🧪</th><th>🫁</th><th>🧯</th><th style="width:18%"></th></tr></thead><tbody>'
            + ord.map(function (s) { var x = v.seats[s]; return '<tr class="' + (s || wOn() ? '' : 'me') + '"><td>' + pl[s] + '</td><td class="nm">' + nm(s) + '</td><td>' + x.samples + '</td><td>' + x.lungs + '</td><td>' + x.filters + '</td><td title="' + (x.state === 'in' ? L('still in', 'ยังอยู่') : L('clinic, room ', 'ห้องพยาบาล ห้อง ') + x.reach) + '">' + (x.state === 'in' ? '✓' : '🏥' + x.reach) + '</td></tr>'; }).join('') + '</tbody></table>'
            + '<div class="fh-sub">' + L('Still in first · most 🧪 → more 🫁 → more 🧯 · the clinic by the room reached → most 🧪 · else a shared place', 'คนที่ยังอยู่มาก่อน · 🧪 มากสุด → 🫁 มากกว่า → 🧯 มากกว่า · คนที่ไปห้องพยาบาลเรียงตามห้องที่ไปถึง → 🧪 มากสุด · เท่ากันได้อันดับร่วม') + '</div>';
    }
    function watchEndHtml() {   // W8: the winner, the places, 👀 Watch again — no K.record, no 🏆 count
        var v = v0(), win = v.over.win;
        return K.endHtml(L('👀 Watch · result', '👀 ดูบอทเล่น · ผล'), '<div class="fh-res win" id="fh-wwin">' + esc(L(winLine(win)[0], winLine(win)[1])) + '<small>' + L('You watched the bots · nothing saved, no points', 'โหมดดูบอทเล่น · ไม่บันทึก ไม่ได้แต้ม') + '</small></div>'
            + (ui.watch.lines.length ? wBox() : '') + placesHtml(v) + '<button type="button" class="fh-btn ghost" id="fh-wagain" onclick="FH.watch()">' + L('👀 Watch again', '👀 ดูอีกครั้ง') + '</button>');
    }

    // ---- 👀 watch mode (docs/features/fume-watch.md W1–W9): every seat a bot, beat by beat, a 🎙️ narrator line in EN + TH -----------
    function wSpeed() { var x = +K.get(WSPEED_KEY); return [1, 2, 4].indexOf(x) >= 0 ? x : 1; }
    /** W1: the first 5 play bots + Yak, then Hen · Frog · Mole at 7–9 seats (every name once), all at the 🥄 level picked */
    function watchPlayers(K) {
        var P = K.spec.bots || [], B = P.slice(0, 5).concat(WATCH_BOTS, P.slice(5)), ps = [];
        for (var s = 0; s < K.cfg.n; s++) ps.push({ id: 'bot' + s, name: B[s % B.length][0], px: B[s % B.length][1], bot: true, level: K.cfg.lv });
        return ps;
    }
    /** W6: a line is kept as [en, th], so the switch redraws every line in the other language */
    function wSay(en, th, clip) { var w = ui.watch; w.lines.push([en, th]); if (w.lines.length > 80) w.lines.shift(); if (clip) wClip(clip, w.quiet); }
    /* V101.538 🎙️ the Thai narrator (owner 2026-12-13: Thai only, Kore): one short fixed clip per event, fume-voice/w/w01–w17.mp3; the
       subtitle keeps the names and numbers. Thai mode + 🔊 only (English stays subtitles only). One clip at a time through the kit's
       voiceClip (the music ducks under it); a beat that comes while one plays waits in one slot (the newest wins); the end clip cuts in;
       ⏩ is silent but for the end; ⏸, ⬅ Lobby, ✕, a new run and a switch to English stop it. */
    var WC = { on: null, tok: null, next: null };
    function wHush() { WC.next = null; WC.tok = null; if (WC.on) { WC.on.stop(); WC.on = null; } }
    function wClip(id, quiet) {
        var end = id === 'w16' || id === 'w17';
        if (!isTh() || !K.soundOn()) { wHush(); return; }
        if (quiet && !end) return;
        if (WC.on && !end) { WC.next = id; return; }
        wHush(); wPlay(id);
    }
    function wPlay(id) {
        var tok = WC.tok = {};
        var c = K.voiceClip('fume-voice/w/' + id + '.mp3', function () {
            if (WC.tok !== tok) return; WC.on = null; WC.tok = null;
            var n = WC.next; WC.next = null; if (n && wOn() && !ui.watch.paused && isTh() && K.soundOn()) wPlay(n);
        });
        if (WC.tok === tok) WC.on = c;
    }
    function wHold() { return rulesOpen || (ui && ui.panel); }
    /** W3 / W5: the next beat after 2.6 s / speed (the kit's timers: they stop with ⬅ Lobby / ✕ and wait while ❓ is open) */
    function wArm() {
        var w = ui && ui.watch; if (!w || w.paused || ui.phase === 'end') return;
        var t = ++w.t;
        K.later(function () { if (!ui || ui.watch !== w || w.t !== t || w.paused) return; if (!wHold()) { wBeat(); K.render(); } wArm(); }, Math.round(MS.beat / w.speed));
    }
    function stripTxt(x) { return x == null ? ['?', '?'] : x ? ['🟣 fumes', '🟣 มีแก๊ส'] : ['🟢 clean', '🟢 ไม่มีแก๊ส']; }
    function inList() { var a = []; g.state.forEach(function (x, s) { if (x === 'in') a.push(s); }); return a; }
    function winLine(win) {
        var n = names(win);
        return win.length > 1 ? ['🤝 ' + n + ' share 1st', '🤝 ' + n + ' ได้ที่ 1 ร่วมกัน'] : ['🏆 ' + n + ' wins with 🧪 ' + g.samples[win[0]], '🏆 ' + n + ' ชนะด้วย 🧪 ' + g.samples[win[0]]];
    }
    /** beat: a room opens, the 🧭 Scout named */
    function wOpen() {
        var v = v0(), sc = nm(g.scout), W = WN[v.wing] || '';
        ui.phase = 'pick'; ui.watch.stage = 'open';
        wSay('Room ' + v.room + ' of ' + v.rooms + ' · Wing ' + W + ' · ' + sc + ' is the 🧭 Scout and picks first, in public · ☣ ' + v.leaksLeft + ' leaks in ' + v.roomsLeft + ' rooms left',
            'ห้อง ' + v.room + ' จาก ' + v.rooms + ' · ปีก ' + W + ' · ' + sc + ' เป็น 🧭 หัวหน้าสำรวจ เลือกก่อนให้ทุกคนเห็น · เหลือห้องรั่ว ' + v.leaksLeft + ' ใน ' + v.roomsLeft + ' ห้อง', 'w01');
    }
    /** one beat of the run (W3); quiet = ⏩ (no cues) */
    function wBeat(quiet) {
        var w = ui.watch, st = w.stage, cue = function (k) { if (!quiet) K.cue(k); };
        w.quiet = !!quiet; if (!K.soundOn() || !isTh()) wHush();
        if (ui.phase === 'end') return;
        if (g.phase === 'scout') {   // the Scout reads its strip and picks, in public (W4: the strip is told)
            var sc = g.scout, strip = stripTxt(g.strip), k = R().botPick(R().view(g, sc), g.players[sc].level, botR()) || 'none';
            if (!R().scout(g, k).ok) { k = 'none'; R().scout(g, k); }
            w.stage = 'scouted'; cue('lock');
            return wSay(nm(sc) + '\u2019s strip says ' + strip[0] + ' → ' + pe(k) + ' ' + PICK[k][1] + (k === 'mask' ? ' (uses a 🧯)' : ''),
                'แถบตรวจของ ' + nm(sc) + ' ขึ้น ' + strip[1] + ' → เลือก ' + pe(k) + ' ' + PICK[k][2] + (k === 'mask' ? ' (ใช้ 🧯 1 อัน)' : ''), k === 'mask' ? 'w02' : 'w03');
        }
        if (g.phase === 'choose' && st !== 'picked') {   // the others read their strips and pick
            var items = [];
            inList().forEach(function (s) {
                if (s === g.scout) return;
                var k2 = R().botPick(R().view(g, s), g.players[s].level, botR()) || 'none';
                if (!R().pick(g, s, k2).ok) { k2 = 'none'; R().pick(g, s, k2); }
                items.push(nm(s) + ' ' + stripTxt(g.own[s])[0].split(' ')[0] + '→' + pe(k2));
            });
            w.stage = 'picked'; cue('lock');
            return items.length ? wSay('The others read their strips and pick in secret: ' + items.join(' · '), 'คนอื่นดูแถบตรวจแล้วเลือกแบบลับ: ' + items.join(' · '), 'w04')
                : wSay('Nobody else is still in', 'ไม่เหลือคนอื่นแล้ว');
        }
        if (g.phase === 'choose') {   // the reveal
            var r = R().settle(g), N = function (a) { return names(a); };
            ui.phase = 'reveal'; w.stage = 'rev'; cue(r.clinic.length ? 'clinic' : r.leak ? 'fumes' : 'clean');
            var kl = r.clinic.length ? [' · 🏥 ' + N(r.clinic) + ' sent to the clinic', ' · 🏥 ' + N(r.clinic) + ' ต้องไปห้องพยาบาล'] : ['', ''];
            if (r.leak) return wSay('Room ' + r.room + ': ☣ Fumes! ' + (r.hit.length ? '🫁 −1: ' + N(r.hit) : 'Everyone wore a mask, no 🫁 lost') + kl[0],
                'ห้อง ' + r.room + ': ☣ มีแก๊ส! ' + (r.hit.length ? 'เสีย 🫁 1: ' + N(r.hit) : 'ทุกคนใส่หน้ากาก ไม่มีใครเสีย 🫁') + kl[1], r.clinic.length ? 'w09' : r.hit.length ? 'w05' : 'w06');
            var bn = r.bonus ? ' · 🧭 +' + r.bonus + ' ' + nm(r.scout) : '';
            return wSay('Room ' + r.room + ': 🟢 Clean! ' + (r.share ? '🧪 +' + r.share + ' each: ' + N(r.bare) + bn : 'Nobody went bare, the ' + g.pool + ' 🧪 stay in the room'),
                'ห้อง ' + r.room + ': 🟢 ไม่รั่ว! ' + (r.share ? 'ได้ 🧪 +' + r.share + ' คนละเท่ากัน: ' + N(r.bare) + bn : 'ทุกคนใส่หน้ากาก ตัวอย่าง ' + g.pool + ' 🧪 ยังอยู่ในห้อง'), r.share ? 'w07' : 'w08');
        }
        if (g.phase === 'reveal' || g.phase === 'freveal') {
            R().next(g);
            if (g.phase === 'over') {   // the end beat
                ui.phase = 'end'; cue('win'); var wl = winLine(g.over.win);
                return wSay('The run ends · ' + wl[0], 'จบการสำรวจ · ' + wl[1], g.over.win.length > 1 ? 'w17' : 'w16');
            }
            if (g.phase === 'fork') {   // the fork opens: what it is and what each door does (W7: the engine's cost / gain)
                ui.phase = 'fork'; w.stage = 'fopen';
                return wSay('🚪 Fork after Wing ' + WN[g.fork.wing] + ': pick Left or Right — one door has fumes · fumes door 🧪 −' + g.cost + ' · clean door 🧪 +' + g.gain,
                    '🚪 ทางแยก: เลือกประตูซ้ายหรือขวา ประตูหนึ่งมีแก๊ส · เข้าประตูที่มีแก๊ส เสีย 🧪 ' + g.cost + ' · เข้าประตูที่ไม่มีแก๊ส ได้ 🧪 ' + g.gain, 'w10');
            }
            return wOpen();
        }
        if (g.phase === 'fork' && st === 'fopen') {   // the clue, read as if → then, and what the opened rooms say
            var c = g.fork.clue, d = R().solve(c, g.rooms); w.stage = 'fclue';
            if (d == null) return wSay('The clue: ' + clueTxt(c, 0), 'คำใบ้: ' + clueTxt(c, 1), 'w11');
            if (c.kind === 'signs') return wSay('The clue: two signs, exactly one tells the truth. Only fumes behind ' + DN[0][d] + ' makes exactly one sign true → ' + DN[0][1 - d] + ' is safe',
                'คำใบ้: ป้ายสองอัน พูดจริงแค่อันเดียว · ลองทั้งสองแบบ มีแค่ "แก๊สอยู่ประตู' + DN[1][d] + '" ที่ทำให้ป้ายจริงอันเดียว → ประตู' + DN[1][1 - d] + 'ปลอดภัย', 'w12');
            var tr = R().truth(g.rooms, c.fact);
            return wSay('The clue: ' + clueTxt(c, 0) + ' The opened rooms say "' + factTxt(c.fact, 0) + '" is ' + (tr ? 'true' : 'false') + ' → fumes behind ' + DN[0][d] + ', so ' + DN[0][1 - d] + ' is safe',
                'คำใบ้: ' + clueTxt(c, 1) + ' · ดูห้องที่เปิดแล้ว: "' + factTxt(c.fact, 1) + '" ' + (tr ? 'เป็นจริง' : 'ไม่จริง') + ' → แก๊สอยู่ประตู' + DN[1][d] + ' ประตู' + DN[1][1 - d] + 'ปลอดภัย', 'w11');
        }
        if (g.phase === 'fork' && st === 'fclue') {   // every bot's door
            var ds = [[], []];
            inList().forEach(function (s) {
                var dk = R().botDoor(R().view(g, s), g.players[s].level, botR()) || 'left'; R().door(g, s, dk);
                var i = dk === 'left' ? 0 : 1; ds[0].push(nm(s) + ' ' + DN[0][i]); ds[1].push(nm(s) + ' ' + DN[1][i]);
            });
            w.stage = 'fdoors'; cue('lock');
            return wSay('Doors, picked in secret: ' + ds[0].join(' · '), 'เลือกประตูแบบลับ: ' + ds[1].join(' · '), 'w13');
        }
        if (g.phase === 'fork') {   // the fork reveal
            var f = R().settle(g); ui.phase = 'freveal'; w.stage = 'frev'; cue('reveal');
            return wSay('☣ Fumes behind ' + DN[0][f.fumes] + '! ' + (f.right.length ? '🧪 +' + f.gain + ': ' + names(f.right) : 'Nobody took the clean door') + (f.wrong.length ? ' · 🧪 −' + f.cost + ': ' + names(f.wrong) : ''),
                '☣ แก๊สอยู่หลังประตู' + DN[1][f.fumes] + '! ' + (f.right.length ? 'ได้ 🧪 ' + f.gain + ': ' + names(f.right) : 'ไม่มีใครเลือกประตูที่ไม่มีแก๊ส') + (f.wrong.length ? ' · เสีย 🧪 ' + f.cost + ': ' + names(f.wrong) : ''), f.right.length ? 'w14' : 'w15');
        }
    }
    /** W5: ⏸ · 1x 2x 4x · ⏭ · ⏩ (each ≥ 44 px) */
    function wCtl() {
        var w = ui.watch, b = function (id, ic, cap, on, fn, aria) { return '<button type="button" id="fh-' + id + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '" aria-label="' + aria + '" title="' + aria + '" onclick="' + fn + '"><b aria-hidden="true">' + ic + '</b>' + (cap ? '<small class="fh-wcap">' + cap + '</small>' : '') + '</button>'; };
        return '<div class="fh-wctl" id="fh-wctl" role="group" aria-label="' + L('Watch controls', 'ปุ่มควบคุมการดู') + '">'
            + b('wpause', w.paused ? '▶' : '⏸', w.paused ? L('Resume', 'เล่นต่อ') : L('Pause', 'หยุด'), w.paused, 'FH.wpause()', w.paused ? L('Resume', 'เล่นต่อ') : L('Pause', 'หยุดชั่วคราว'))
            + [1, 2, 4].map(function (x) { return b('wsp' + x, x + 'x', '', w.speed === x, 'FH.wspeed(' + x + ')', L('Speed ' + x + 'x', 'ความเร็ว ' + x + ' เท่า')); }).join('')
            + b('wnext', '⏭', L('Next', 'ถัดไป'), false, 'FH.wnext()', L('Next step now', 'ไปขั้นถัดไปเลย'))
            + b('wskip', '⏩', L('Result', 'ดูผล'), false, 'FH.wskip()', L('Skip to the result', 'ข้ามไปดูผล')) + '</div>';
    }
    /** W6: the 🎙️ narrator box — the line now + the 2 before it, in the site's language */
    function wBox() {
        var ls = ui.watch.lines, n = ls.length, th = isTh() ? 1 : 0;
        return '<div class="fh-wbox" id="fh-wbox" role="status" aria-live="polite"><div class="fh-wsay" id="fh-wsay">' + (n ? esc(ls[n - 1][th]) : '') + '</div><div class="fh-wlog" id="fh-wlog">'
            + ls.slice(Math.max(0, n - 3), Math.max(0, n - 1)).reverse().map(function (x) { return '<div class="fh-wold">' + esc(x[th]) + '</div>'; }).join('') + '</div></div>';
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
        rulesEnd: function () { rulesOpen = false; K.render(); },
        // 👀 watch mode (W1, W5)
        watch: function () { wantWatch = true; K.start(); },
        wpause: function () { var w = wOn() && ui.watch; if (!w || ui.phase === 'end') return; w.paused = !w.paused; w.t++; if (w.paused) wHush(); K.cue('tap'); K.render(); wArm(); },
        wspeed: function (x) { var w = wOn() && ui.watch; if (!w || [1, 2, 4].indexOf(x) < 0) return; w.speed = x; K.put(WSPEED_KEY, String(x)); w.t++; K.render(); wArm(); },
        wnext: function () { var w = wOn() && ui.watch; if (!w || ui.phase === 'end') return; w.t++; wBeat(); K.render(); wArm(); },
        wskip: function () { var w = wOn() && ui.watch; if (!w) return; w.t++; for (var i = 0; i < 200 && ui.phase !== 'end'; i++) wBeat(true); K.render(); },
        _w: function () { return ui && ui.watch; }
    };
    window.fumeOpen = function () { K.open(); };
    /** V101.550 K43: 👀 on the game card jumps straight into a watch run (skips the language picker / tutorial) */
    window.fumeWatch = function () { if (window.GameLock && GameLock.locked('fume')) return; wantWatch = true; K.watch(); };
})();
