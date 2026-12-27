/* V101.406 🔒 Games by LV (owner 2026-11-30: "เตรียมปรับให้ user เล่นได้ตาม LV ด้วย เพิ่มแรงจูงใจในการทำ Quiz"; picks: scheme X = by LV ·
   "ปลดแล้วปลดเลย" · a friend's invite still gets you in; mock-lv-lock/). A game opens at a LV (10 pts a LV, getCrewRankByScore):
     LV.1 🧊 Count Fast · 🔢 Secret number · ⚫ Shadow tiles   LV.2 🪨 Carry 13 · 🥣 Cereal
     LV.3 🪞 Memory Fracture · 🐺 Werewolf                      LV.4 🌙 Midnight Market
     LV.5 💰 Sealed Bid (V101.412)                               LV.6 🃏 Liar's Ledger (V101.422)
     LV.7 ♟ Blind Grid (V101.454)                               LV.8 🎲 House Rule (V101.453)
     LV.9 🔦 Half-Lit Room (V101.455; its 🌐 room badge 4 since V101.456, stage 3)
     LV.3 also 🎪 Party Night (V101.466, a light game for the start; ORDER puts it after 🪞)
     LV.4 also 📈 Signal Market (V101.470) · LV.5 also ◈ Mosaic Auction (V101.477, owner 2026-12-06; ORDER after 💰)
     LV.6 also ⛵ Tide Vault (V101.478, owner 2026-12-07; ORDER after 🃏) · 🧪 Fume Hall (V101.496, owner 2026-12-08; ORDER after ⛵)
     LV.2 also 🎤 KARA-O (V101.519, owner 2026-12-11; ORDER after 🪨, solo: a grey 👤 1 badge, no 🌐 / 🤖)
     LV.1 also 💊 Label Snap (V101.534, owner 2026-12-12; ORDER after ⚫, a learning game for the start; a grey 🤖 4 badge)
     LV.1 also 🚨 CODE ICH (V101.572, owner 2026-12-20; ORDER after 💊, a learning game; solo: a grey 👤 1 badge)
     LV.1 also 🫘 Kidney Rescue (V101.574, K64 owner 2026-12-20; ORDER after 🚨, a learning game; solo: a grey 👤 1 badge)
     LV.1 also 🩺 NSAID Triage (V101.591, owner Q1-A 2026-12-22; ORDER after 🫘, the 5 practice cases of the NSAID helper; solo: a grey 👤 1 badge)
   The lock sits on the doors only — the phone row (#u-games-row), the PC 🎮 Games section (#section-games) and the PC 🎮 menu:
   a locked tile is grey with "🔒 LV.n" (its label says "locked, opens at level n"), a tap opens a small sheet (the LV it needs, the points to go, ▸ Do a quiz = the Mission
   section) instead of the game. The game's own open function is untouched, so an invite link (?spot=, ?mm=, …) still joins a
   friend's room. A line shows the way to the next game: "LV.2 ▬ 6 pts → 🔓 🪞 🐺" (PC: in the section header; phone: the last line of the row).
   Once open, always open: the highest LV counts — this LV, the LV the user has acknowledged (lvSeen: users/{id}.lvSeen + device)
   and this device's own record (gameLvMax). Nothing is locked before the LV is known (the page has not loaded the score yet) or
   in an admin preview, and never for a 🎮 GM (users.gm, set by an admin · V101.412). The lock is on the page only, like the LV.4 🌊 theme. English first; Thai + Korean on hover.
   V101.421 ✨ NEW (owner 2026-12-01): a game that opened since this device last looked carries a small "NEW" until it is tapped once.
   The first time the LV is known on a device, the games already open count as known (nobody sees nine NEW at once); gameKnown keeps them.
   window.GameLock. */
(function () {
    'use strict';
    var NEED = { count: 1, sn: 1, bw: 1, r13: 2, cereal: 2, spot: 3, wolf: 3, mm: 4, sb: 5, liar: 6, grid: 7, house: 8, esc: 9, party: 3, signal: 4, mosaic: 5, tide: 6, fume: 6, karaoke: 2, snap: 1, ich: 1, kidney: 1, nsaid: 1 };
    var GAMES = { cereal: ['🥣', 'Cereal'], wolf: ['🐺', 'Werewolf'], count: ['🧊', 'Count Fast'], bw: ['⚫', 'Shadow tiles'], sn: ['🔢', 'Secret number'], r13: ['🪨', 'Carry 13'], spot: ['🪞', 'Memory Fracture'], mm: ['🌙', 'Midnight Market'], sb: ['💰', 'Sealed Bid'], liar: ['🃏', "Liar's Ledger"], grid: ['♟', 'Blind Grid'], house: ['🎲', 'House Rule'], esc: ['🔦', 'Half-Lit Room'], party: ['🎪', 'Party Night'], signal: ['📈', 'Signal Market'], mosaic: ['◈', 'Mosaic Auction'], tide: ['⛵', 'Tide Vault'], fume: ['🧪', 'Fume Hall'], karaoke: ['🎤', 'KARA-O'], snap: ['💊', 'Label Snap'], ich: ['🚨', 'CODE ICH'], kidney: ['🫘', 'Kidney Rescue'], nsaid: ['🩺', 'NSAID Triage'] };
    var ORDER = ['count', 'sn', 'bw', 'snap', 'ich', 'kidney', 'nsaid', 'r13', 'karaoke', 'cereal', 'spot', 'party', 'wolf', 'mm', 'signal', 'sb', 'mosaic', 'liar', 'tide', 'fume', 'grid', 'house', 'esc'], KEY = 'gameLvMax', PER = 10, KNOWN = 'gameKnown';   // V101.421: the doors' order (by LV) · V101.470 📈 LV.4 after 🌙 · V101.477 ◈ LV.5 after 💰 · V101.478 ⛵ LV.6 after 🃏 · V101.496 🧪 LV.6 after ⛵ · V101.519 🎤 LV.2 after 🪨 · V101.534 💊 LV.1 after ⚫
    var TILES = '#u-games-row .u-game, #section-games .gs-tile, #u-games-menu .btn-sm';
    // V101.425 friends badge E (owner 2026-12-02): the games with a friends room and the most players it takes (functions/room-*.js SEATS;
    // ⚫ is a duel, 🥣 2–3). Painted on the phone row and the PC section; a game gets it when its room ships.
    var ROOM = { sn: 6, bw: 2, r13: 7, cereal: 3, spot: 7, mm: 7, sb: 6, liar: 6, count: 6, wolf: 12, esc: 4, grid: 2, party: 6 };   // V101.428 + 🃏 · V101.429 + 🧊 · V101.430 + 🐺 · V101.431 🐺 12 · V101.456 + 🔦 4 · V101.507 + ♟ 2 · V101.509 + 🎪 6
    var FB_SVG = '<svg viewBox="0 0 24 16" aria-hidden="true"><circle cx="6" cy="5" r="2.6" fill="#a78bfa"/><path d="M1.5 14.5c0-2.8 2-4.6 4.5-4.6s4.5 1.8 4.5 4.6" fill="#a78bfa"/><circle cx="18" cy="5" r="2.6" fill="#a78bfa"/><path d="M13.5 14.5c0-2.8 2-4.6 4.5-4.6s4.5 1.8 4.5 4.6" fill="#a78bfa"/><circle cx="12" cy="4.2" r="3" fill="#7c3aed"/><path d="M6.8 15.5c0-3.3 2.3-5.4 5.2-5.4s5.2 2.1 5.2 5.4" fill="#7c3aed"/></svg>';
    // V101.512 (owner: "ยังมีเกม ที่ไม่ได้บอกจำนวนผู้เล่นอยู่ครับ"): the games without a friends room get a grey 🤖 badge with the most seats at the
    // bots table (the 👥 🤖 a–b hover line), so every door says how many play — and a grey 🤖 never claims a room
    var BOTS = { house: 9, signal: 10, mosaic: 9, tide: 9, fume: 9, snap: 9 };   // owner 2026-12-26: these bot tables hold up to 9
    var SOLO = { karaoke: 1, ich: 1, kidney: 1, nsaid: 1 };   // V101.519 🎤 a solo game: a grey 👤 1 badge (the 👥 1 hover line), no room, no bots
    function badges() {
        document.querySelectorAll('#u-games-row .u-game, #section-games .gs-tile').forEach(function (el) {
            var k = keyOf(el), n = k && ROOM[k];
            if (!n) {
                if (k && SOLO[k] && !el.querySelector('.solo-n')) { var o = document.createElement('i'); o.className = 'n solo-n'; o.setAttribute('data-seats', SOLO[k]); o.title = 'เล่นคนเดียว\n혼자 플레이 · solo'; o.setAttribute('aria-label', 'solo'); el.appendChild(o); return; }
                var m = k && BOTS[k]; if (!m || el.querySelector('.bot-n')) return;
                var r = document.createElement('i'); r.className = 'n bot-n'; r.setAttribute('data-seats', m);
                r.title = 'เล่นกับบอท สูงสุด ' + m + ' คน\n봇과 최대 ' + m + '명 · up to ' + m + ' with bots'; r.setAttribute('aria-label', 'with bots, up to ' + m);
                el.appendChild(r); return;
            }
            // V101.500: a PC section tile with the 🌐 badge says so to screen readers too — from ROOM, so the name cannot drift from the badge
            var al = el.getAttribute('data-gl-label') == null ? 'aria-label' : 'data-gl-label', nm = el.getAttribute(al) || '';
            if (nm && !/ · with friends$/.test(nm)) el.setAttribute(al, nm + ' · with friends');
            if (el.querySelector('.fb-n')) return;
            var b = document.createElement('i'); b.className = 'n fb-n'; b.innerHTML = FB_SVG; b.setAttribute('data-room-max', n);   // the number is drawn by CSS (::after), so the door's text stays its name
            b.title = 'เล่นกับเพื่อนได้ สูงสุด ' + n + ' คน\n친구와 최대 ' + n + '명 · up to ' + n + ' with friends'; b.setAttribute('aria-label', 'friends room, up to ' + n);
            el.appendChild(b);
        });
    }
    function get() { try { return Number(localStorage.getItem(KEY)) || 0; } catch (e) { return 0; } }
    function put(n) { try { localStorage.setItem(KEY, String(n)); } catch (e) { /* blocked */ } }
    function now() { try { return typeof lvNow === 'number' ? lvNow : 0; } catch (e) { return 0; } }
    function score() { try { return typeof myScore === 'number' && isFinite(myScore) ? myScore : 0; } catch (e) { return 0; } }
    function preview() { try { return typeof isPreview !== 'undefined' && !!isPreview; } catch (e) { return false; } }
    /** the highest LV this user has had: once open, always open */
    function best() {
        var n = now(), seen = 0;
        try { seen = typeof lvSeen === 'function' ? Number(lvSeen()) || 0 : 0; } catch (e) { seen = 0; }
        if (n > get()) put(n);
        return Math.max(n, seen, get());
    }
    /** V101.412 🎮 GM (owner 2026-11-30): an admin set users.gm — every game is open, whatever the LV */
    function gm() { try { return typeof myOwnRow === 'function' && myOwnRow().gm === true; } catch (e) { return false; } }
    function locked(k) { return now() > 0 && !preview() && !gm() && NEED[k] > best(); }
    function known() { try { var a = JSON.parse(localStorage.getItem(KNOWN) || 'null'); return Array.isArray(a) ? a : null; } catch (e) { return null; } }
    function know(list) { try { localStorage.setItem(KNOWN, JSON.stringify(list)); } catch (e) { /* blocked */ } }
    /** the open games this device has not tapped since they opened (none before the LV is known, none in a preview) */
    function fresh() {
        if (!now() || preview()) return [];
        var open = ORDER.filter(function (k) { return !locked(k); }), had = known();
        if (!had) { know(open); return []; }
        return open.filter(function (k) { return had.indexOf(k) < 0; });
    }
    function seen(k) { var had = known() || []; if (had.indexOf(k) < 0) { had.push(k); know(had); } }
    function keyOf(el) { var m = /^(?:gs-([a-z0-9]+)|sch-([a-z0-9]+)-btn|u-([a-z0-9]+)-chip)$/.exec((el && el.id) || ''); var k = m && (m[1] || m[2] || m[3]); return k && NEED[k] ? k : null; }
    function fmt(x) { return String(Math.round(x * 100) / 100); }
    /** the points still missing for LV n */
    function toGo(n) { return Math.max(0, (n - 1) * PER - score()); }
    /** the next LV that opens a game, or 0 */
    function nextLv() { var b = best(), ns = ORDER.map(function (k) { return NEED[k]; }).filter(function (n) { return n > b; }); return ns.length ? Math.min.apply(null, ns) : 0; }
    function at(n) { return ORDER.filter(function (k) { return NEED[k] === n; }); }
    function css() {
        if (document.getElementById('gl-css')) return;
        var s = document.createElement('style'); s.id = 'gl-css';
        s.textContent = '.gl-lock{background:#f8fafc!important;box-shadow:none!important}.gl-lock .e,.gl-lock>span[aria-hidden="true"]{filter:grayscale(1);opacity:.45}.gl-lock b,.gl-lock small{color:#94a3b8!important}.gl-lock .n{display:none}'
            + '.gl-b{font:800 11px/1.3 inherit;font-style:normal;color:#6d28d9!important;background:#ede9fe;border-radius:999px;padding:2px 8px;white-space:nowrap}'
            + '#section-games .gs-tile .gl-b{position:absolute;right:9px;bottom:7px}#u-games-menu .btn-sm .gl-b{margin-left:auto;font-size:11px!important;width:auto!important}#u-games-menu .btn-sm.gl-lock small{display:none}'
            + '#u-games-row .u-game .gl-b{font-size:10px!important;line-height:1.3!important;padding:1px 6px;margin-top:2px}#u-games-row .u-game.gl-lock small{display:none}'
            + '.gl-new{font:800 10.5px/1.3 inherit;font-style:normal;letter-spacing:.04em;color:#fff!important;background:#ec4899;border-radius:999px;padding:2px 7px;white-space:nowrap}'
            + '#section-games .gs-tile .gl-new{position:absolute;right:9px;bottom:7px}#u-games-menu .btn-sm .gl-new{margin-left:6px;font-size:10px!important;width:auto!important}'
            + '#u-games-row .u-game .gl-new{position:absolute;top:2px;right:2px;font-size:9px!important;line-height:1.3!important;padding:1px 5px}#u-games-row .u-game{position:relative}'
            + '.gl-line{display:flex;align-items:center;gap:8px;font:700 12.5px inherit;color:#6d28d9;white-space:nowrap}.gl-line[hidden]{display:none}.gl-bar{height:8px;border-radius:999px;background:#e9d5ff;overflow:hidden;min-width:60px}.gl-bar i{display:block;height:100%;background:#7c3aed}'
            + '#gs-lv{margin-left:auto}#gs-lv .gl-bar{width:120px}#gs-lv:not([hidden])+.gs-key{display:none}'
            + '#u-games-lv{grid-column:1/-1;margin:2px 0 0;padding:8px 12px;border-radius:12px;background:#faf5ff}#u-games-lv .gl-bar{flex:1}'
            + '#gameLockModal{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.5)}'
            + '#gameLockModal .gl-sheet{width:min(360px,calc(100vw - 32px));background:#fff;border-radius:20px;padding:20px;text-align:center;color:#0f172a;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:inherit}'
            + '#gameLockModal .big{font-size:44px;line-height:1.1}#gameLockModal h3{margin:6px 0 2px;font-size:19px}#gameLockModal p{margin:0 0 12px;color:#475569;font-size:14px;line-height:1.5}#gameLockModal .gl-bar{width:100%;height:10px;margin:0 0 6px}'
            + '#gameLockModal .k{font-size:12.5px;color:#6d28d9;font-weight:800;margin-bottom:14px}#gameLockModal button{width:100%;margin:0 0 8px;min-height:48px;border-radius:14px;border:0;font:800 15px inherit;cursor:pointer;box-shadow:none}'
            + '#gameLockModal .go{background:#7c3aed;color:#fff}#gameLockModal .no{background:#f1f5f9;color:#334155;margin-bottom:0}#gameLockModal button:focus-visible{outline:3px solid #7c3aed;outline-offset:2px}';
        document.head.appendChild(s);
    }
    function line(id) {
        var n = nextLv(), lv = Math.max(now(), 1);
        if (!n || !now() || preview() || gm()) return '';
        var need = toGo(n), pct = Math.max(0, Math.min(100, Math.round(100 * (1 - need / PER))));
        var names = at(n).map(function (k) { return GAMES[k][1]; }).join(' · ');
        return { text: '<span>LV.' + lv + '</span><span class="gl-bar"><i style="width:' + pct + '%"></i></span><span>' + fmt(need) + ' pts → 🔓 ' + at(n).map(function (k) { return GAMES[k][0]; }).join(' ') + '</span>',
            title: 'LV.' + n + ' opens ' + names + '\nอีก ' + fmt(need) + ' แต้มถึง LV.' + n + ' ปลดล็อก ' + names + '\nLV.' + n + '까지 ' + fmt(need) + '점 · ' + names + ' 열림' };
    }
    /** paint every door: grey + "🔒 LV.n" on the locked ones, the line to the next game */
    function refresh() {
        css(); badges();
        var all = document.querySelectorAll(TILES), nu = fresh();
        for (var i = 0; i < all.length; i++) {
            var el = all[i], k = keyOf(el); if (!k) continue;
            var lock = locked(k), b = el.querySelector('.gl-b');
            el.classList.toggle('gl-lock', lock);
            var name = el.getAttribute('data-gl-label'); if (name == null) { name = el.getAttribute('aria-label') || ''; el.setAttribute('data-gl-label', name); }
            el.setAttribute('aria-label', name + (lock ? ' · locked, opens at level ' + NEED[k] : ''));   // it still answers a tap (the sheet), so it is not aria-disabled
            if (lock) {
                if (!b) { b = document.createElement('span'); b.className = 'gl-b'; el.appendChild(b); }
                b.textContent = '🔒 LV.' + NEED[k];
                b.title = 'Opens at LV.' + NEED[k] + '\nเปิดที่ LV.' + NEED[k] + '\nLV.' + NEED[k] + '에 열림';
            } else if (b) b.remove();
            var nb = el.querySelector('.gl-new'), isNew = !lock && nu.indexOf(k) >= 0;
            if (isNew && !nb) { nb = document.createElement('span'); nb.className = 'gl-new'; nb.textContent = 'NEW'; nb.title = 'ใหม่ · เพิ่งปลดล็อก\n새로 열림'; el.appendChild(nb); }
            else if (!isNew && nb) nb.remove();
            if (isNew) el.setAttribute('aria-label', name + ' · new');
        }
        var l = line();
        var head = document.getElementById('games-section-header'), pc = document.getElementById('gs-lv');
        if (head && !pc) { pc = document.createElement('span'); pc.id = 'gs-lv'; pc.className = 'gl-line'; var key = head.querySelector('.gs-key'); head.insertBefore(pc, key || head.lastElementChild); }
        var row = document.getElementById('u-games-row'), ph = document.getElementById('u-games-lv');
        if (row && !ph) { ph = document.createElement('div'); ph.id = 'u-games-lv'; ph.className = 'gl-line lang-no-toggle'; row.appendChild(ph); }   // inside the row (it spans the 4 columns), so the row stays right above the version line
        [pc, ph].forEach(function (e) { if (!e) return; e.hidden = !l; e.innerHTML = l ? l.text : ''; e.title = l ? l.title : ''; });
        if (typeof window.hubFoldSum === 'function') window.hubFoldSum();   // V101.557 the folded Games bar: 🔓 open / all · ✨ new
    }
    function close() { var m = document.getElementById('gameLockModal'); if (m) m.style.display = 'none'; }
    /** a locked game was tapped: what it needs, and the way to it */
    function sheet(k) {
        css();
        var m = document.getElementById('gameLockModal');
        if (!m) {
            m = document.createElement('div'); m.id = 'gameLockModal'; m.className = 'lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
            m.addEventListener('click', function (e) { if (e.target === m) close(); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
            document.body.appendChild(m);
        }
        var n = NEED[k], need = toGo(n), lv = Math.max(now(), 1), pct = Math.max(0, Math.min(100, Math.round(100 * (1 - need / ((n - lv) * PER || PER)))));
        m.setAttribute('aria-label', GAMES[k][1] + ' is locked');
        m.innerHTML = '<div class="gl-sheet" id="gl-sheet" title="เปิดที่ LV.' + n + ' · ตอนนี้ LV.' + lv + ' · อีก ' + fmt(need) + ' แต้ม · ทำ Quiz เพื่อเก็บแต้ม&#10;LV.' + n + '에 열림 · 지금 LV.' + lv + ' · ' + fmt(need) + '점 남음 · 퀴즈로 점수를 모으세요">'
            + '<div class="big" aria-hidden="true">' + GAMES[k][0] + '</div><h3 id="gl-name">🔒 ' + GAMES[k][1] + '</h3>'
            + '<p id="gl-need">Opens at <b>LV.' + n + '</b> · you are LV.' + lv + '</p><div class="gl-bar"><i style="width:' + pct + '%"></i></div>'
            + '<div class="k" id="gl-togo">' + fmt(need) + ' pts to go</div>'
            + '<button type="button" class="go" id="gl-quiz" onclick="GameLock.quiz()">▸ Do a quiz</button><button type="button" class="no" id="gl-close" onclick="GameLock.close()">Not now</button></div>';
        m.style.display = 'flex';
        var q = document.getElementById('gl-quiz'); if (q) q.focus();
    }
    /** ▸ Do a quiz: the Mission section, opened and in sight */
    function quiz() {
        close();
        try {
            var c = document.getElementById('kanban-content');
            if (c && c.style.display === 'none' && typeof toggleKanban === 'function') toggleKanban();
            var s = document.getElementById('section-kanban'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start', behavior: 'smooth' });
        } catch (e) { /* the sheet is closed either way */ }
    }
    // the doors: a locked one shows the sheet and never reaches its own onclick
    document.addEventListener('click', function (e) {
        // V101.550 K43: 👀 on the card opens the game too, so it also clears its ✨ NEW
        var wb = e.target && e.target.closest ? e.target.closest('.gw-watch') : null;
        if (wb) { var wk = wb.getAttribute('data-game'); if (wk && !locked(wk) && fresh().indexOf(wk) >= 0) { seen(wk); refresh(); } return; }
        var el = e.target && e.target.closest ? e.target.closest(TILES) : null, k = el && keyOf(el);
        if (k && !locked(k) && fresh().indexOf(k) >= 0) { seen(k); refresh(); }   // ✨ NEW goes once the game is opened
        if (!k || !locked(k)) return;
        e.preventDefault(); e.stopPropagation();
        var menu = document.getElementById('u-games-menu'); if (menu && menu.contains(el)) menu.hidden = true;
        sheet(k);
    }, true);
    window.GameLock = { refresh: refresh, locked: locked, close: close, quiz: quiz, need: function (k) { return NEED[k]; }, room: function (k) { return ROOM[k] || 0; }, fresh: fresh,
        /** the games a LV opens, for the LEVEL UP card: "🪞 Memory Fracture · 🐺 Werewolf" */
        opens: function (n) { return at(n).map(function (k) { return GAMES[k][0] + ' ' + GAMES[k][1]; }).join(' · '); } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh); else refresh();
})();
