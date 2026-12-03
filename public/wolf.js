/* V101.353 🐺 Werewolf solo — you and 4–9 🤖 on this phone (V101.387: any table of 5–10, was 5 / 7 / 9) (owner pick B, mockup-werewolf-solo/: seats with a speech tag under
   each name, the whole table on one screen). Flow: lobby → your role card → 🌙 night (your power on a seat) → ☀️ day (bots
   speak as tags; you tap a seat, then 🤨 / 👍 / 🔮) → 🗳 vote (the bots' counts on the seats, you add yours or ⏭) → night …
   → reveal. Rules = wolf-rules.js (the same file the Telegram bot uses), the bots = wolf-ai.js; this file draws and stores.
   A player's role shows when they die. No timer (the bots answer at once). State = localStorage wolf_v1_<userId>; reads and
   writes nothing in Firestore. Entry: the 🐺 button beside 🥣 on Schedule (wolfOpen). Handlers hang off window.WW.
   V101.399 (owner pick A, mockup-wolf-me-seat/): seat 1 is you — your pixel face (PixelAvatar) and the name from the pixel sheet's
   Name field (users.nickName); the lobby header carries the face (tap = ✏️).
   V101.431 (owner 2026-12-02): 5–12 seats and the 🎲 extras that wolf-rules.js already knows — 🏹 hunter (shoots when it dies),
   💘 cupid (pairs two lovers on night 1), 😈 minion (knows the wolves, wins with them), 🃏 jester (wins alone if voted out), 🧱 the
   mason pair (know each other). Ticks under the role tiles, kept on the phone (wolfExtras, shared with the 🌐 room); a tick that the
   table size does not take is grey with the reason. */
(function () {
    'use strict';
    var W = window.WolfRules, AI = window.WolfAI;
    if (!W || !AI) { console.warn('[wolf] wolf-rules.js / wolf-ai.js must load first'); return; }

    var NAMES = ['Tom', 'Ann', 'Ben', 'Jo', 'Max', 'May', 'Sam', 'Kim', 'Lee', 'Ray', 'Zoe'];   // V101.431: + Ray, Zoe (12 seats)   // V101.398 (owner 2026-11-28): English, one syllable; the Telegram bot keeps its own pool (functions/wolf-bot.js)
    var FACES = ['🦊', '🐰', '🐱', '🐻', '🐼', '🐯', '🐨', '🐸', '🐵', '🐶', '🐷'];
    var RNAME = { wolf: 'มนุษย์หมาป่า', seer: 'ผู้หยั่งรู้', guard: 'บอดี้การ์ด', witch: 'แม่มด', villager: 'ชาวบ้าน', hunter: 'นักล่า', cupid: 'คิวปิด', minion: 'สมุนหมาป่า', jester: 'ตัวตลก', mason: 'ช่างก่อ' };
    var RHOW = {
        wolf: 'ทุกคืนเลือกกัด 1 คน',
        seer: 'ทุกคืนเช็ก 1 คน ว่าเป็น 🐺 ไหม',
        guard: 'ทุกคืนเลือกคุ้มกัน 1 คน · ห้ามคนเดิม 2 คืนติด',
        witch: '💊 ชุบคนถูกกัด 1 ครั้ง · ☠️ วางยา 1 ครั้ง',
        villager: 'ไม่มีพลัง · หาหมาป่าจากคำพูดแล้วโหวตออก',
        hunter: 'ตายเมื่อไร ยิงพาไปได้ 1 คน',
        cupid: 'คืนแรกจับคู่รัก 2 คน · คนหนึ่งตาย อีกคนตายตาม',
        minion: 'รู้ว่าใครเป็น 🐺 แต่ 🐺 ไม่รู้จักคุณ · ชนะพร้อม 🐺',
        jester: 'ชนะคนเดียวถ้าถูกหมู่บ้านโหวตออก',
        mason: 'ชาวบ้าน 2 คนที่รู้จักกัน'
    };
    var E = W.EMOJI, MAX_GAMES = 10;
    // V101.355 (owner picks B + L4 + card A, mockup-werewolf-lobby-ux/): role tiles with a short name, a one-line tip under the tapped
    // tile, the bot level as three nights (dark tiles like the game's night), the side's 🏆 goal on the role card
    var SHORT = { wolf: 'หมาป่า', seer: 'ผู้หยั่งรู้', guard: 'การ์ด', witch: 'แม่มด', villager: 'ชาวบ้าน', hunter: 'นักล่า', cupid: 'คิวปิด', minion: 'สมุน', jester: 'ตัวตลก', mason: 'ช่างก่อ' };
    // V101.431 🎲 the extras (English first on the tick, Thai + Korean on hover) and why a tick does not fit the table
    var EXTRAS = ['hunter', 'cupid', 'minion', 'jester', 'mason'];
    var XEN = { hunter: 'Hunter', cupid: 'Cupid', minion: 'Minion', jester: 'Jester', mason: 'Masons' };
    var XKO = { hunter: '사냥꾼 · 죽으면 한 명을 쏜다', cupid: '큐피드 · 첫날 밤 연인 두 명', minion: '하수인 · 늑대를 안다', jester: '광대 · 투표로 쫓겨나면 승리', mason: '석공 두 명 · 서로를 안다' };
    var WHY = { 'hunter-needs-6': '6+ คน', 'cupid-needs-6': '6+ คน', 'jester-needs-6': '6+ คน', 'minion-needs-7': '7+ คน', 'masons-need-7': '7+ คน', sum: 'ไม่มี 👤 ให้แทน' };
    function deck(n, ex) { var c = W.defaultCounts(n); EXTRAS.forEach(function (r) { if ((ex || []).indexOf(r) >= 0) c = W.addExtra(c, r); }); return c; }
    /** why extra r cannot join the other ticks at n seats ('' = it can) */
    function blocked(n, ex, r) { var alone = W.countsError(deck(n, [r]), n); if (alone) return WHY[alone] || alone;   // too few seats says so first
        var rest = ex.filter(function (x) { return x !== r; }), c = deck(n, rest.concat([r])); if (c[r] === (deck(n, rest)[r] || 0)) return WHY.sum; var e = W.countsError(c, n); return e ? (WHY[e] || e) : ''; }
    function ticks() { var v = []; try { v = JSON.parse(localStorage.getItem('wolfExtras') || '[]'); } catch (_) { v = []; } return EXTRAS.filter(function (r) { return (v || []).indexOf(r) >= 0; }); }
    function liveTicks(n) { var ex = ticks(); return ex.filter(function (r) { return !blocked(n, ex, r); }); }
    /** which side a seat wins with: 'wolf' (🐺 😈) · 'jester' · 'village' */
    function side(r) { return r === 'wolf' || r === 'minion' ? 'wolf' : r === 'jester' ? 'jester' : 'village'; }
    function wonBy(x, id) { var w = x.result.winner, r = x.st.roles[id]; return w === 'lovers' ? (x.st.lovers || []).indexOf(id) >= 0 : w === side(r); }
    var TIP = { wolf: 'กัด 1 คนทุกคืน · ชนะเมื่อเท่ากับคนที่เหลือ', seer: 'ส่อง 1 คนทุกคืน ว่าเป็น 🐺 ไหม', guard: 'คุ้มกัน 1 คนทุกคืน · ห้ามคนเดิม 2 คืนติด',
        witch: '💊 ชุบคนถูกกัด 1 ครั้ง · ☠️ วางยา 1 ครั้ง', villager: 'ไม่มีพลัง · หา 🐺 จากคำพูดแล้วโหวตออก',
        hunter: 'ตายเมื่อไร ยิงพาไป 1 คน', cupid: 'คืนแรกจับคู่รัก · ตายตามกัน', minion: 'รู้ว่าใครคือ 🐺 · ชนะพร้อม 🐺', jester: 'ชนะคนเดียวถ้าถูกโหวตออก', mason: 'ชาวบ้าน 2 คนที่รู้จักกัน' };
    // V101.359 (owner pick C, round3): the chosen night says what the bots do, in one line under the row (like the role tip)
    var LVTIP = { 1: 'บอทเดาเกือบสุ่ม · เหมาะเล่นครั้งแรก', 2: 'บอทจำว่าใครพูดอะไร · 🔮 เปิดตัว · 🐺 แย้งกลับ', 3: 'บอทหลอกเก่ง · 🐺 อาจอ้างเป็น 🔮' };
    // V101.360 (owner pick B, mockup-werewolf-telegram-guide/): play with friends — the Telegram bot (no bots in the game). One row under
    // ▸ เริ่ม; a tap opens the guide in place (▾ / ▴), a tap on the row again folds it. The bot is public (@NikaWerewolf_bot), no token here.
    var TG_BOT = 'NikaWerewolf_bot';
    var NIGHTS = [[1, '🌆', 'หัวค่ำ', 'ง่าย'], [2, '🌙', 'เที่ยงคืน', 'กลาง'], [3, '🌕', 'คืนเดือนเพ็ญ', 'ยาก']];
    function goal(r) { return r === 'wolf' || r === 'minion' ? '🏆 ชนะเมื่อ 🐺 เท่ากับคนที่เหลือ' : r === 'jester' ? '🏆 ชนะเมื่อถูกโหวตออก' : '🏆 ชนะเมื่อ 🐺 ออกครบ'; }

    function key() { var u = ''; try { u = typeof userId !== 'undefined' ? userId : ''; } catch (_) { /* not declared */ } return 'wolf_v1_' + (u || 'anon'); }
    function load() { try { var d = JSON.parse(localStorage.getItem(key()) || 'null'); if (d && Array.isArray(d.games)) return d; } catch (_) { /* blocked storage */ } return { games: [] }; }
    function save() { if (g) g.upd = Date.now(); try { localStorage.setItem(key(), JSON.stringify(store)); } catch (_) { /* storage may be blocked (LIFF) */ } }

    var store = { games: [] }, g = null, sel = null;     // g = the open game; sel = the tapped seat
    // V101.430 🌐 Friends (owner 2026-12-02: every game gets friends): wolf-online.js — WWOnline.lobbyHtml() under 🌐, WWOnline.html() draws a room
    var multi = false;
    function net() { return window.WWOnline && WWOnline.active() ? WWOnline : null; }
    var ui = { n: (function () { try { var v = +localStorage.getItem('wolfSeats'); return v >= 5 && v <= 12 ? v : 7; } catch (_) { return 7; } })(), level: 2, tip: 'wolf' };   // V101.431: the table size is kept
    var rng = Math.random;

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function nm(id) { return id === g.me && window.PixelAvatar && PixelAvatar.name ? PixelAvatar.name() : g.names[id]; }   // V101.399 your seat = your name (the pixel sheet's Name)
    function face(id) { if (id === g.me && window.PixelAvatar) { var px = PixelAvatar.mine(); if (px) return PixelAvatar.face(px, 26, ''); if (PixelAvatar.line && PixelAvatar.line()) return PixelAvatar.myFace(26, ''); } return g.faces[id]; }   // V101.399 your seat = your pixel
    function alive() { return g.ids.filter(function (id) { return g.st.alive[id]; }); }
    function myRole() { return g.st.roles[g.me]; }
    function meAlive() { return !!g.st.alive[g.me]; }
    function holder(r) { return W.withRole(g.st.roles, g.st.alive, r)[0] || null; }

    // ---- the game ---------------------------------------------------------------------------------------
    function newGame(n, level, extras) {
        var ids = [], names = {}, faces = {}, pool = NAMES.map(function (x, i) { return i; });
        for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
        for (var k = 1; k <= n; k++) {
            var id = 'p' + k; ids.push(id);
            if (k === 1) { names[id] = 'คุณ'; faces[id] = '🙂'; } else { names[id] = NAMES[pool[k - 2]]; faces[id] = FACES[pool[k - 2]]; }
        }
        extras = EXTRAS.filter(function (r) { return (extras || []).indexOf(r) >= 0; });
        var st = W.newState(W.deal(ids, deck(n, extras), rng));
        return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.now(), upd: Date.now(), status: 'playing',
            n: n, level: level, me: 'p1', extras: extras, shot: false, lastShot: null, ids: ids, names: names, faces: faces, st: st, phase: 'role', day: 1,
            checks: {}, claims: [], said: [], votes: [], deaths: [], tags: {}, draft: {}, botVotes: null, lastNight: null, lastVote: null,
            saves: 0, heals: 0, poisoned: null, result: null };
    }
    // V101.357 sound (owner pick B, wolf-sound.js): every cue comes from a tap
    // V101.447 the nightfall howl and the two morning bells duck the music for as long as they sound (the music has howls of its own);
    // the other cues are short and play over it. wolf-sound.js is unchanged; the room's cues come through here too (WW._net.cue).
    var CUE_DUCK = { night: 2200, morning: 2200 };   // the howl: a 2.2 s saw sweep · the bells: at 0 and 0.6 s, 1.6 s each = 2.2 s
    function snd(k) {
        if (CUE_DUCK[k] && sndOn()) { duck(true); setTimeout(function () { duck(false); }, CUE_DUCK[k]); }
        if (window.WWSound) WWSound.play(k);
    }
    /* 🎵 V101.447 background music (owner pick: wolf-d4), the same as Liar's Ledger and Carry 13: only while this window is open (🤖 and
       🌐 rooms alike), loops low (0.25), paused when the page is hidden; it starts from a tap (the open / 🔊) because phones and LINE block
       sound before a gesture. It ducks to 0.08 while a voice clip plays (the 📖 tour and the first-turn hints, wolf-tutorial.js via
       WW._duck) and under the nightfall howl and the morning bells (snd above). The game's one 🔊 / 🔇 (wolfSound, WWSound.on) switches
       the cues and the music together; nothing in the game listens to audio, so the music's own howls are only heard. */
    var bgm = null, VOL = 0.25, DUCK = 0.08, ducks = 0;
    function sndOn() { return !window.WWSound || WWSound.on(); }
    function shown() { var m = document.getElementById('wolfModal'); return !!(m && m.style.display === 'flex'); }
    function music(on) {
        if (!on || !sndOn() || !shown() || document.hidden) { if (bgm) { try { bgm.pause(); } catch (e) { } } return; }
        try {
            if (!bgm) { bgm = new Audio('assets/sounds/wolf-bgm.mp3'); bgm.loop = true; bgm.preload = 'auto'; }
            bgm.volume = ducks > 0 ? DUCK : VOL;
            var p = bgm.play(); if (p && p.catch) p.catch(function () { });
        } catch (e) { }
    }
    function duck(on) { ducks = Math.max(0, ducks + (on ? 1 : -1)); if (bgm) bgm.volume = ducks > 0 ? DUCK : VOL; }
    document.addEventListener('visibilitychange', function () { music(!document.hidden); });
    function finishIf() {
        var w = W.winner(g.st); if (!w) return false;
        g.status = 'finished'; g.phase = 'over'; g.result = { winner: w, day: g.day };
        snd(wonBy(g, g.me) ? 'win' : 'lose');
        return true;
    }
    /** V101.438 ⏱ the next round, or the round limit: after round W.MAX_ROUNDS the game ends, decided by who is left (W.capWinner) */
    function nextRound() {
        g.day++;
        if (g.day > W.MAX_ROUNDS) { g.status = 'finished'; g.phase = 'over'; g.result = { winner: W.capWinner(g.st), day: g.day - 1, capped: true }; snd(wonBy(g, g.me) ? 'win' : 'lose'); return false; }
        startNight(); return true;
    }
    /** 🏹 V101.431: a hunter just died — a 🤖 shoots at once, I get the 'shot' screen. true = wait for me */
    function hunterDied(after) {
        var h = g.ids.filter(function (id) { return g.st.roles[id] === 'hunter' && !g.st.alive[id]; })[0];
        if (!h || g.shot || g.st.jesterWin) return false;
        g.shot = true; g.after = after;
        if (h !== g.me) { shoot(h, AI.hunterPick(g, h)); return false; }
        g.phase = 'shot'; sel = null; return true;
    }
    function shoot(h, t) {
        var before = {}; g.ids.forEach(function (id) { before[id] = g.st.alive[id]; });
        if (t && !W.shotError(g.st, h, t)) g.st = W.eliminate(g.st, t, 'shot');
        g.lastShot = { by: h, t: t && !W.shotError({ roles: g.st.roles, alive: before }, h, t) ? t : null, day: g.day };
        g.ids.forEach(function (id) { if (before[id] && !g.st.alive[id]) g.deaths.push({ id: id, day: g.day, how: 'shot' }); });
    }
    function startNight() {
        g.phase = 'night'; g.draft = {}; sel = null; g.tags = {};
        // the wolves' bite is fixed before the witch looks, so a 🧪 player sees the real victim
        if (!(meAlive() && myRole() === 'wolf')) g.draft.bite = W.wolfTarget(AI.wolfVotes(g, rng), rng);
        else g.draft.mates = AI.wolfVotes(g, rng);   // V101.358 (owner pick A): your bot mates say who they want — you still decide
    }
    function endNight() {
        var d = g.draft, picks = { bite: d.bite || null, guard: null, seer: null, heal: false, poison: null };
        var seer = holder('seer'), guard = holder('guard'), witch = holder('witch');
        if (seer) picks.seer = seer === g.me ? d.seer || null : AI.seerPick(g, seer, rng);
        if (guard) picks.guard = guard === g.me ? d.guard || null : AI.guardPick(g, guard, rng);
        if (witch && (g.st.witch.heal || g.st.witch.poison)) {
            var wp = witch === g.me ? { heal: !!d.heal, poison: d.poison || null } : AI.witchPick(g, witch, picks.bite, rng);
            if (wp.heal && picks.bite && !W.pickError(g.st, witch, 'heal', picks.bite)) picks.heal = true;
            if (wp.poison && !W.pickError(g.st, witch, 'poison', wp.poison)) picks.poison = wp.poison;
        }
        if (picks.guard && W.pickError(g.st, guard, 'guard', picks.guard)) picks.guard = null;
        if (picks.seer && W.pickError(g.st, seer, 'seer', picks.seer)) picks.seer = null;
        var cu = W.nightTurns(g.st), cupid = Object.keys(cu).filter(function (id) { return cu[id] === 'cupid'; })[0];   // 💘 night 1
        if (cupid) { var pr = cupid === g.me ? d.pair : AI.cupidPick(g, cupid, rng); if (pr && pr.length === 2 && !W.loversError(g.st, pr[0], pr[1])) g.st = W.setLovers(g.st, pr[0], pr[1]); }
        var r = W.resolveNight(g.st, picks);
        if (r.seen) { g.checks[seer] = g.checks[seer] || {}; g.checks[seer][r.seen.id] = r.seen.wolf; }
        if (picks.bite && picks.guard === picks.bite) g.saves++;
        if (picks.bite && picks.heal) g.heals++;
        if (picks.poison) g.poisoned = { by: witch, t: picks.poison, day: g.day };
        g.st = r.state;
        r.dead.forEach(function (id) { g.deaths.push({ id: id, day: g.day, how: 'night' }); });
        g.lastNight = r.dead;
        if (hunterDied('day')) return;
        if (finishIf()) return;
        snd(r.dead.length ? 'death' : 'morning');
        startDay();
    }
    /** after the 🏹 shot: on to the day / night it interrupted */
    function afterShot() {
        if (finishIf()) return;
        if (g.after === 'day') { snd('morning'); startDay(); return; }
        if (nextRound()) snd('night');
    }
    function startDay() { g.phase = 'day'; sel = null; g.tags = {}; botsTalk(); }
    function botsTalk() {
        var t = AI.talk(g), mine = g.tags[g.me];
        t.claims.forEach(function (c) { g.claims.push(c); });
        g.tags = t.tags; if (mine) g.tags[g.me] = mine;
    }
    function say(k, t, wolf) {
        if (!meAlive() || g.phase !== 'day' || !t || t === g.me || !g.st.alive[t]) return;
        var day = g.day, me = g.me;
        g.said = g.said.filter(function (x) { return !(x.by === me && x.day === day); });
        g.claims = g.claims.filter(function (x) { return !(x.by === me && x.day === day); });
        if (k === 'claim') {
            var real = myRole() === 'seer' && g.checks[me] && (t in g.checks[me]) && g.checks[me][t] === !!wolf;
            g.claims.push({ by: me, day: day, t: t, wolf: !!wolf, fake: !real });
            g.tags[me] = { k: 'claim', t: t, wolf: !!wolf };
        } else {
            g.said.push({ day: day, by: me, k: k, t: t });
            g.tags[me] = { k: k, t: t };
        }
        botsTalk();   // the bots re-read the table after you speak
    }
    function toVote() {
        Object.keys(g.tags).forEach(function (b) { var x = g.tags[b]; if (b !== g.me && (x.k === 'sus' || x.k === 'trust')) g.said.push({ day: g.day, by: b, k: x.k, t: x.t, soft: !!x.soft }); });
        g.phase = 'vote'; sel = null; g.botVotes = AI.votes(g);
        snd('vote');
    }
    function castVote(t) {
        var v = {}; Object.keys(g.botVotes || {}).forEach(function (b) { v[b] = g.botVotes[b]; });
        if (meAlive()) v[g.me] = t || 'skip';
        var r = W.tallyVotes(g.st, v);
        Object.keys(v).forEach(function (b) { g.votes.push({ day: g.day, by: b, t: v[b] }); });
        g.lastVote = { out: r.out, counts: r.counts };
        if (r.out) {
            var before = {}; g.ids.forEach(function (id) { before[id] = g.st.alive[id]; });
            g.st = W.eliminate(g.st, r.out); snd('out');
            g.ids.forEach(function (id) { if (before[id] && !g.st.alive[id]) g.deaths.push({ id: id, day: g.day, how: 'vote' }); });   // 💘 a lover goes too
        }
        if (finishIf()) return;   // 🃏 voted out wins at once
        if (hunterDied('night')) return;
        if (finishIf()) return;
        if (!nextRound()) return;
        if (r.out) setTimeout(function () { snd('night'); }, 900); else snd('night');
    }

    // ---- drawing ----------------------------------------------------------------------------------------
    function root() {
        var m = document.getElementById('wolfModal');
        if (!m) {
            m = document.createElement('div'); m.id = 'wolfModal'; m.className = 'modal lang-no-toggle'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Werewolf');
            m.innerHTML = '<div class="modal-content"><div id="ww-body"></div></div>';
            m.addEventListener('click', function (e) { if (e.target === m) WW.close(); });
            document.body.appendChild(m);
        }
        return m;
    }
    function render() {
        var m = root(), N = net();
        if (N) { m.classList.toggle('dark', N.isNight()); document.getElementById('ww-body').innerHTML = N.html(); return; }   // V101.430 a 🌐 room: the referee runs it
        var html = !g ? lobbyHtml() : ui.peek ? roleHtml(true) : g.phase === 'role' ? roleHtml() : g.phase === 'night' ? nightHtml() : g.phase === 'day' ? dayHtml() : g.phase === 'vote' ? voteHtml() : g.phase === 'shot' ? shotHtml() : endHtml();
        m.classList.toggle('dark', !!g && g.phase === 'night' && !ui.peek);
        document.getElementById('ww-body').innerHTML = html;
        if (window.WWTour) WWTour.coach(coachKey());   // V101.357 (pick B): one hint at a time on the first real turn
        if (g && window.GameLog) { var fin = g.status === 'finished';   // V101.370 🎮 game time for the admin (game-log.js): a round = a night + a day
            GameLog.see('wolf', { id: g.id, n: fin ? g.day : g.day - 1, done: fin, mode: g.n + ' ' + g.level, win: fin && g.result ? (wonBy(g, g.me) ? 'w' : 'l') : null, score: fin && g.result ? 'D' + g.result.day : '' }); }
    }
    function coachKey() {
        if (!g || ui.peek || g.status !== 'playing' || !meAlive()) return null;
        if (g.phase === 'night') { var r = myRole(); if (r === 'witch' && !(g.st.witch.heal || g.st.witch.poison)) r = 'villager'; return 'night-' + r; }
        return g.phase === 'day' ? 'day' : g.phase === 'vote' ? 'vote' : null;
    }
    function top(title, pills, noSound, lead) {   // V101.357: 🔊 / 🔇 in the game screens (the lobby header has ❓ instead — one row at 320 px)
        var on = !window.WWSound || WWSound.on();
        return '<div class="ww-top">' + (lead || '') + '<h3>' + title + '</h3>' + (pills || '') + (noSound ? '' : '<button type="button" class="ww-x" id="ww-snd" onclick="WW.snd()" aria-label="Sound" aria-pressed="' + on + '">' + (on ? '🔊' : '🔇') + '</button>')
            + '<button type="button" class="ww-x"' + (noSound ? '' : ' style="margin-left:6px"') + ' onclick="WW.back()" aria-label="Close">✕</button></div>';
    }
    function pill(s, cls) { return '<span class="ww-pill' + (cls ? ' ' + cls : '') + '">' + s + '</span>'; }
    function rolePill() { return '<button type="button" class="ww-pill acc ww-me" id="ww-me" onclick="WW.peek(true)" title="ดูบทของคุณ">' + E[myRole()] + ' ' + (meAlive() ? 'คุณ' : '💀') + '</button>'; }   // V101.355: tap = the role card again
    function count() { return pill('👥 ' + alive().length + '/' + g.n); }
    function tagHtml(id) {
        if (!g.st.alive[id]) return '<span class="tag' + (g.st.roles[id] === 'wolf' ? ' r' : '') + '">' + E[g.st.roles[id]] + ' ' + RNAME[g.st.roles[id]] + '</span>';
        var x = g.tags[id]; if (!x || x.k === 'quiet') return '';
        if (x.k === 'sus') return '<span class="tag r">🤨 ' + esc(nm(x.t)) + '</span>';
        if (x.k === 'trust') return '<span class="tag g">👍 ' + esc(nm(x.t)) + '</span>';
        return '<span class="tag v">🔮 ' + esc(nm(x.t)) + ' ' + (x.wolf ? '🐺' : '👤') + '</span>';
    }
    /* What only I know about a seat, in its top-right corner: my wolf mates, my 🔮 checks. */
    function mark(id) {
        if (id === g.me || !g.st.alive[id]) return '';
        if ((myRole() === 'wolf' || myRole() === 'minion') && g.st.roles[id] === 'wolf') return '<span class="mk">🐺</span>';   // 😈 knows the wolves
        if (myRole() === 'mason' && g.st.roles[id] === 'mason') return '<span class="mk">🧱</span>';
        if (g.st.lovers && g.st.lovers.indexOf(g.me) >= 0 && g.st.lovers.indexOf(id) >= 0) return '<span class="mk">💘</span>';
        if (g.phase === 'night' && g.draft.pair && g.draft.pair.indexOf(id) >= 0) return '<span class="mk">💘</span>';
        var c = g.checks[g.me]; if (c && (id in c)) return '<span class="mk">' + (c[id] ? '🐺' : '👤') + '</span>';
        return '';
    }
    /** opts: { can(id) → tappable, on: selected id, votes: { id: n }, tags: bool } */
    function seats(opts) {
        var h = '<div class="ww-seats">';
        g.ids.forEach(function (id, i) {
            var dead = !g.st.alive[id], can = !dead && opts.can && opts.can(id);
            var cls = 'ww-seat' + (id === g.me ? ' me' : '') + (dead ? ' dead' : '') + (can ? ' pick' : '') + (opts.on === id ? ' on' : '');
            h += '<button type="button" class="' + cls + '" data-id="' + id + '"' + (can ? ' onclick="WW.tap(\'' + id + '\')"' : ' disabled') + '>'
                + '<span class="n">' + (i + 1) + '</span>' + (opts.votes && opts.votes[id] ? '<span class="vc">' + opts.votes[id] + '</span>' : mark(id))
                + '<span class="f">' + (dead ? '💀' : face(id)) + '</span>' + esc(nm(id)) + (opts.tags === false && !dead ? '' : tagHtml(id)) + (opts.extra && !dead ? opts.extra(id) : '') + '</button>';
        });
        return h + '</div>';
    }
    function deadWords(list) { return list && list.length ? list.map(function (id) { return '💀 ' + esc(nm(id)) + ' ' + E[g.st.roles[id]]; }).join(' · ') : 'คืนสงบ ไม่มีใครตาย'; }
    function shotWords() { var x = g.lastShot; return !x ? '' : x.t ? '🏹 ' + esc(nm(x.by)) + ' ยิง ' + esc(nm(x.t)) + ' ' + E[g.st.roles[x.t]] : '🏹 ' + esc(nm(x.by)) + ' ไม่ยิงใคร'; }
    function voteWords() { var v = g.lastVote; return !v ? '' : v.out ? '🗳 ' + esc(nm(v.out)) + ' ถูกโหวตออก ' + E[g.st.roles[v.out]] : '🗳 เสมอ · ไม่มีใครออก'; }

    function lobbyHtml() {
        var ex = liveTicks(ui.n), c = deck(ui.n, ex), was = ui.prevN ? deck(ui.prevN, liveTicks(ui.prevN)) : null, h = '<div class="ww ww-lobby">' + top('<span title="มนุษย์หมาป่า · 늑대인간">🐺 Werewolf</span>', pill('<span title="เล่นกับบอท · 봇과 대결">🤖<span class="tx"> vs bots</span></span>', 'acc') + (window.WWTour ? '<button type="button" class="ww-pill ww-help" id="ww-help" onclick="WWTour.open()" title="วิธีเล่น">❓</button>' : ''), true, window.PixelAvatar ? PixelAvatar.faceBtn() : '') + (window.PixelAvatar ? PixelAvatar.readyLine() : '') + (window.GameTop ? GameTop.line('wolf') : '');   // V101.375 🏆 Top 3 · V101.399 your pixel face on the title row (tap = ✏️, name inside)
        // V101.387 (owner: "รองรับได้ถึง 10 player"): every table size the engine deals, like the Telegram room (was 5 / 7 / 9)
        // V101.430 🤖 Bots │ 🌐 Friends (the room list, as the other games)
        if (window.WWOnline) h += '<div class="ww-modes" id="ww-mode" role="group" aria-label="Mode" style="display:flex;gap:6px;justify-content:center;margin:4px 0 2px">' + [[0, '🤖 Bots', 'เล่นกับบอท · 봇'], [1, '🌐 Friends', 'เล่นกับเพื่อน · 친구']].map(function (k) { var on = !!k[0] === multi; return '<button type="button" id="ww-mode-' + k[0] + '" class="ww-chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" title="' + k[2] + '" onclick="WW.online(' + k[0] + ')">' + k[1] + '</button>'; }).join('') + '</div>';
        if (multi && window.WWOnline) return h + WWOnline.lobbyHtml() + '</div>';
        h += '<div class="ww-row ww-seatrow"><span class="ww-mini">👥 คน</span>' + [5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return '<button type="button" class="ww-chip' + (ui.n === n ? ' on' : '') + '" onclick="WW.set(\'n\',' + n + ')">' + n + '</button>'; }).join('') + '</div>';
        var rs = W.ROLES.filter(function (r) { return c[r]; }), tip = rs.indexOf(ui.tip) >= 0 ? ui.tip : null;
        h += '<div class="ww-tiles" id="ww-roles" style="grid-template-columns:repeat(' + (rs.length > 6 ? Math.ceil(rs.length / 2) : rs.length) + ',minmax(0,1fr))">' + rs.map(function (r) {
            return '<button type="button" class="ww-tile' + (tip === r ? ' on' : '') + (was && was[r] !== c[r] ? ' bump' : '') + '" data-role="' + r + '" aria-pressed="' + (tip === r) + '" onclick="WW.set(\'tip\',\'' + (tip === r ? '' : r) + '\')"><span class="e">' + E[r] + '</span>' + SHORT[r] + '<b>' + c[r] + '</b></button>';
        }).join('') + '</div>';
        if (tip) h += '<div class="ww-tip" id="ww-tip">' + E[tip] + ' <b>' + SHORT[tip] + '</b> ' + TIP[tip] + '</div>';
        // V101.431 🎲 extras: a tick swaps a 👤 for the role (🧱 two); grey with the reason when this table size does not take it
        h += '<div class="ww-row ww-extras" id="ww-extras"><span class="ww-mini" title="บทเสริม · แทน 👤 ชาวบ้าน&#10;추가 역할 · 👤 대신">🎲</span>' + EXTRAS.map(function (r) {
            var on = ex.indexOf(r) >= 0, why = on ? '' : blocked(ui.n, ex, r);
            return '<button type="button" class="ww-chip ww-x-' + r + (on ? ' on' : '') + '" id="ww-x-' + r + '" aria-pressed="' + on + '"' + (why ? ' disabled' : '') + ' title="' + XEN[r] + ' · ' + RNAME[r] + ' · ' + TIP[r] + '&#10;' + XKO[r] + (why ? '&#10;' + why : '') + '" onclick="WW.extra(\'' + r + '\')">' + E[r] + (why ? '<small>' + why + '</small>' : '') + '</button>';
        }).join('') + '</div>';
        h += '<div class="ww-nights" id="ww-levels" role="group" aria-label="Bot level">' + NIGHTS.map(function (x) {
            return '<button type="button" class="' + (ui.level === x[0] ? 'on' : '') + '" aria-pressed="' + (ui.level === x[0]) + '" onclick="WW.set(\'level\',' + x[0] + ')"><i>' + x[1] + '</i>' + x[2] + '<small>' + x[3] + '</small></button>';
        }).join('') + '</div>';
        var lv = NIGHTS.filter(function (x) { return x[0] === ui.level; })[0];
        if (lv) h += '<div class="ww-lvtip" id="ww-lvtip">' + lv[1] + ' <b>' + lv[2] + '</b> ' + LVTIP[lv[0]] + '</div>';
        h += '<button type="button" class="ww-primary" id="ww-start" onclick="WW.start()">▸ เริ่มเกม · สุ่มบท</button>';
        h += '<button type="button" class="ww-tgrow' + (ui.tg ? ' open' : '') + '" id="ww-tgrow" aria-expanded="' + !!ui.tg + '" onclick="WW.tg()"><span>✈️</span><span>เล่นกับเพื่อนใน Telegram · ไม่มีบอท</span><span class="ar">' + (ui.tg ? '▴' : '▾') + '</span></button>';
        if (ui.tg) h += '<div class="ww-tg" id="ww-tg">'
            + '<ol><li><i>➕</i><span>เพิ่มบอทเข้ากลุ่ม Telegram ของแก๊ง</span></li><li><i>⌨️</i><span>ในกลุ่มพิมพ์ <b>/werewolf</b></span></li>'
            + '<li><i>👥</i><span>เพื่อน 5–12 คนกด <b>▸ เข้าร่วม</b> แล้วกด <b>Start</b> ในแชทบอท</span></li><li><i>🌙</i><span>หัวห้องกด <b>▸ เริ่ม</b> · บทส่งทาง DM · โหวตในกลุ่ม</span></li></ol>'
            + '<div class="ww-tgb"><button type="button" class="p" id="ww-tg-add" onclick="WW.tgOpen(\'add\')">➕ เพิ่มบอทเข้ากลุ่ม</button><button type="button" class="s" id="ww-tg-chat" onclick="WW.tgOpen(\'chat\')">💬 เปิดแชทบอท</button></div>'
            + '<div class="ww-tgnote">➕ จะเปิด Telegram ให้เลือกกลุ่ม · บอท @' + TG_BOT + '</div></div>';
        var games = store.games.slice().sort(function (a, b) { return b.upd - a.upd; });
        if (games.length) {
            var cur = games.filter(function (x) { return x.status === 'playing'; })[0];
            h += '<div class="ww-lbl">🎮 ' + games.length + '</div>';
            games.forEach(function (x) {
                var r = E[x.st.roles[x.me]], fin = x.status === 'finished', won = fin && wonBy(x, x.me);
                var bar = fin ? (won ? ' r-w' : ' r-l') : ' r-p';
                var words = fin ? r + ' คุณ · วัน ' + x.result.day : r + ' คุณ · ' + (x.phase === 'night' ? '🌙 คืน ' : '☀️ วัน ') + x.day + ' · 👥 ' + W.aliveIds(x.st.alive).length + '/' + x.n;
                h += '<button type="button" class="ww-game' + bar + (x === cur ? ' cur' : '') + '" data-game="' + x.id + '" onclick="WW.resume(\'' + x.id + '\')">' + words + (fin ? '<span class="res ' + (won ? 'w' : 'l') + '">' + (won ? 'ชนะ' : 'แพ้') + '</span><span class="go" title="ดูผล" aria-label="ดูผล">👁</span>' : '<span class="go cont">▸ เล่นต่อ</span>') + '</button>';
            });
        } else h += '<div class="ww-empty" id="ww-empty">🎮 ยังไม่มีเกม · ▸ เริ่มได้เลย</div>';
        return h + '</div>';
    }
    function roleHtml(peek) {
        var r = myRole(), mates = r === 'wolf' || r === 'minion' || r === 'mason' ? g.ids.filter(function (id) { return id !== g.me && g.st.roles[id] === (r === 'mason' ? 'mason' : 'wolf'); }) : [];
        var c = deck(g.n, g.extras || []);
        var mateWord = r === 'minion' ? '🐺 หมาป่า (ไม่รู้จักคุณ): ' : r === 'mason' ? '🧱 อีกคน: ' : '🐺 เพื่อน: ';
        // V101.357 (owner pick A + flip-in, mockup-werewolf-card/): a colour per role (🐺 red · 🔮 violet · 🛡️ blue · 🧪 green · 👤 amber), ✨ บทพิเศษ
        // above a power role, the deck as an icon row with your role framed, a villager line, more air; the card turns in once (not on 👤 คุณ peek)
        var rs = W.ROLES.filter(function (x) { return c[x]; });
        return '<div class="ww ww-rolepg' + (r === 'wolf' ? ' wolf' : '') + '">' + top('🎭 บทของคุณ')
            + '<div class="ww-card r-' + r + (peek ? '' : ' flip') + '" id="ww-card">' + (r === 'villager' ? '' : '<div class="sp">✨ บทพิเศษ</div>') + '<div class="big">' + E[r] + '</div><h4>' + RNAME[r] + '</h4><p>' + RHOW[r] + '</p>'
            + (mates.length ? '<p class="mates">' + mateWord + mates.map(function (id) { return g.faces[id] + ' ' + esc(nm(id)) + (g.st.alive[id] ? '' : ' 💀'); }).join(' · ') + '</p>' : '')
            + '<span class="ww-goal" id="ww-goal">' + goal(r) + '</span></div>'
            + '<div class="ww-cnt r-' + r + '" id="ww-cnt" style="grid-template-columns:repeat(' + (rs.length > 6 ? Math.ceil(rs.length / 2) : rs.length) + ',minmax(0,1fr))">' + rs.map(function (x) { return '<span class="' + (x === r ? 'me' : '') + '"><i>' + E[x] + '</i>' + SHORT[x] + ' <b>' + c[x] + '</b></span>'; }).join('') + '</div>'
            + (r === 'villager' ? '<div class="ww-vil" id="ww-vil">🌙 ชาวบ้านไม่ต้องทำอะไรตอนกลางคืน · กด 🌙 แล้วไปเช้าได้เลย</div>' : '')
            + (peek ? '<button type="button" class="ww-primary" id="ww-peek-back" onclick="WW.peek(false)">↩ กลับเกม</button>'
                : '<button type="button" class="ww-primary" id="ww-go" onclick="WW.night()">🌙 เข้าสู่คืนแรก</button>') + '</div>';
    }
    function nightHtml() {
        var r = myRole(), d = g.draft, me = g.me, h = '', ask = '', btn = '', can = null, on = sel, extra = null;
        var note = g.lastVote && g.day > 1 ? voteWords() : '';
        if (g.lastShot && g.lastShot.day === g.day - 1) note = (note ? note + ' · ' : '') + shotWords();   // 🏹 after a vote
        var cuT = W.nightTurns(g.st);
        if (!meAlive()) { ask = '💀 ดูอยู่'; btn = '☀️ ไปเช้า'; }
        else if (cuT[me] === 'cupid') {   // 💘 V101.431 night 1: pick two lovers (yourself allowed)
            var pr = d.pair || []; ask = '💘 จับคู่รัก 2 คน'; can = function () { return true; }; on = null;
            btn = pr.length === 2 ? '💘 คู่รัก ' + esc(nm(pr[0])) + ' + ' + esc(nm(pr[1])) + ' ▸' : '';
            note = (note ? note + ' · ' : '') + 'แตะ 2 ที่นั่ง · ตัวเองก็ได้ · คนหนึ่งตาย อีกคนตายตาม';
        } else if (r === 'wolf') {
            var mv = d.mates || {}, want = {};
            Object.keys(mv).forEach(function (m) { if (g.st.alive[m] && mv[m]) (want[mv[m]] = want[mv[m]] || []).push(m); });
            ask = '🐺 กัดใคร?' + (Object.keys(want).length ? ' · เพื่อนเลือกแล้ว' : ''); can = function (id) { return g.st.roles[id] !== 'wolf'; }; on = d.bite || sel;
            extra = function (id) {
                var ws = want[id]; if (!ws) return '';
                var why = g.level === 3 && AI.wolfWhy ? AI.wolfWhy(g, id) : null;
                return (g.level === 3 && ws.length > 1 ? '<span class="ww-wc">' + ws.length + '</span>' : '')
                    + '<span class="ww-want">🐺 ' + ws.map(function (m) { return esc(nm(m)); }).join(' · ') + '</span>'   // the pill already says เพื่อนเลือกแล้ว; the seat is too narrow for more
                    + (why ? '<span class="ww-why">' + why + '</span>' : '');
            };
            btn = d.bite ? '🐺 กัด ' + esc(nm(d.bite)) + ' ▸' : '';
        } else if (r === 'seer') {
            var done = g.checks[me] || {};
            if (d.seer) { ask = '🔮 ' + esc(nm(d.seer)) + ' = ' + (done[d.seer] ? '🐺 หมาป่า' : '👤 ไม่ใช่หมาป่า'); btn = '☀️ ไปเช้า'; on = d.seer; }
            else if (!alive().some(function (id) { return id !== me && !(id in done); })) { ask = '🔮 ส่องครบทุกคนแล้ว'; btn = '☀️ ไปเช้า'; }   // V101.356: nobody left to check — the night must still go on
            else { ask = '🔮 เช็กใคร?'; can = function (id) { return id !== me && !(id in done); }; btn = sel ? '🔮 ดู ' + esc(nm(sel)) : ''; }
        } else if (r === 'guard') {
            ask = '🛡️ คุ้มกันใคร?'; can = function (id) { return id !== g.st.lastGuard; }; on = d.guard || sel;
            if (g.st.lastGuard && g.st.alive[g.st.lastGuard]) note = (note ? note + ' · ' : '') + 'เมื่อคืนคุ้มกัน ' + esc(nm(g.st.lastGuard)) + ' · คืนนี้เลือกคนอื่น';   // V101.356: not about someone already dead
            btn = d.guard ? '🛡️ คุ้มกัน ' + esc(nm(d.guard)) + ' ▸' : '';
        } else if (r === 'witch' && (g.st.witch.heal || g.st.witch.poison)) {
            ask = '🧪 ใช้ยาไหม?'; on = d.poison || null;
            if (d.aim) { can = function (id) { return id !== me; }; on = d.poison || sel; }
            note = (note ? note + ' · ' : '') + (d.bite ? '🐺 คืนนี้กัด ' + esc(nm(d.bite)) : '🐺 คืนนี้ไม่มีใครถูกกัด');
            btn = '☀️ ไปเช้า';
        } else { ask = '😴 หลับตา…'; btn = '☀️ ไปเช้า'; }
        h += '<div class="ww">' + top('🌙 คืน ' + g.day, pill(ask, 'ask'));
        h += seats({ can: can, on: on, tags: false, extra: extra });
        if (note) h += '<div class="ww-note" id="ww-night-note">' + note + '</div>';
        if (meAlive() && r === 'witch' && (g.st.witch.heal || g.st.witch.poison)) {
            h += '<div class="ww-row">';
            if (g.st.witch.heal && d.bite) h += '<button type="button" class="ww-chip' + (d.heal ? ' on' : '') + '" id="ww-heal" onclick="WW.heal()">💊 ชุบ ' + esc(nm(d.bite)) + '</button>';
            if (g.st.witch.poison) h += '<button type="button" class="ww-chip' + (d.aim ? ' on' : '') + '" id="ww-poison" onclick="WW.aim()">☠️ วางยา' + (d.poison ? ' ' + esc(nm(d.poison)) : '') + '</button>';
            h += '</div>';
        }
        if (r === 'seer' && meAlive() && !d.seer && sel) btn = '🔮 ดู ' + esc(nm(sel));
        h += '<button type="button" class="ww-primary" id="ww-night-go" onclick="WW.nightGo()"' + (btn ? '' : ' disabled') + '>' + (btn || ({ wolf: '🐺 แตะคนที่จะกัด', seer: '🔮 แตะคนที่จะเช็ก', cupid: '💘 แตะ 2 ที่นั่ง' }[r] || '🛡️ แตะคนที่จะคุ้มกัน')) + '</button>';
        return h + '</div>';
    }
    function dayHtml() {
        var h = '<div class="ww">' + top('☀️ วัน ' + g.day, count() + rolePill());
        h += seats({ can: meAlive() ? function (id) { return id !== g.me; } : null, on: sel });
        var lines = [];
        if (g.lastNight) lines.push('🌙 ' + deadWords(g.lastNight));
        if (g.lastShot && g.lastShot.day === g.day) lines.push(shotWords());
        var lv = g.st.lovers && g.st.lovers.indexOf(g.me) >= 0 ? g.st.lovers.filter(function (x) { return x !== g.me; })[0] : null;
        if (lv) lines.push('💘 คู่รักของคุณ: ' + esc(nm(lv)) + ' · ตายตามกัน');
        if (g.checks[g.me] && Object.keys(g.checks[g.me]).length) lines.push('🔮 ' + Object.keys(g.checks[g.me]).map(function (id) { return esc(nm(id)) + ' ' + (g.checks[g.me][id] ? '🐺' : '👤'); }).join(' · '));
        h += '<div class="ww-note" id="ww-day-note">' + lines.join('<br>') + (meAlive() && !sel ? (lines.length ? '<br>' : '') + 'แตะที่นั่ง แล้วเลือกคำพูด' : '') + '</div>';
        if (meAlive() && sel) {
            var n = esc(nm(sel));
            h += '<div class="ww-say" id="ww-say"><button type="button" class="ww-chip" onclick="WW.say(\'sus\')">🤨 สงสัย ' + n + '</button><button type="button" class="ww-chip" onclick="WW.say(\'trust\')">👍 เชื่อ ' + n + '</button>'
                + '<button type="button" class="ww-chip" onclick="WW.say(\'claim\',true)">🔮 อ้าง ' + n + ' 🐺</button><button type="button" class="ww-chip" onclick="WW.say(\'claim\',false)">🔮 อ้าง ' + n + ' 👤</button></div>';
        }
        h += '<button type="button" class="ww-primary" id="ww-to-vote" onclick="WW.toVote()">🗳 ไปโหวต</button>';
        return h + '</div>';
    }
    function voteHtml() {
        var counts = {}; Object.keys(g.botVotes || {}).forEach(function (b) { var t = g.botVotes[b]; if (t !== 'skip') counts[t] = (counts[t] || 0) + 1; });
        var skips = Object.keys(g.botVotes || {}).filter(function (b) { return g.botVotes[b] === 'skip'; }).length;
        var h = '<div class="ww wolf">' + top('🗳 โหวต วัน ' + g.day, count());
        h += seats({ can: meAlive() ? function (id) { return id !== g.me; } : null, on: sel, votes: counts });
        h += '<div class="ww-row">' + (meAlive() ? '<button type="button" class="ww-chip' + (sel === 'skip' ? ' on' : '') + '" id="ww-skip" onclick="WW.tap(\'skip\')">⏭ ข้าม</button>' : '')
            + '<span class="ww-note">' + (skips ? '⏭ ' + skips + ' · ' : '') + 'เสมอ = ไม่มีใครออก</span></div>';
        var label = !meAlive() ? '▸ นับโหวต' : sel === 'skip' ? '⏭ ข้าม' : sel ? '🗳 โหวต ' + esc(nm(sel)) : '🗳 แตะคนที่จะโหวต';
        h += '<button type="button" class="ww-primary" id="ww-vote" onclick="WW.vote()"' + (meAlive() && !sel ? ' disabled' : '') + '>' + label + '</button>';
        return h + '</div>';
    }
    function shotHtml() {   // 🏹 V101.431: I am the hunter and I just died — take one living player along (or not)
        var h = '<div class="ww wolf">' + top('🏹 นักล่า', pill('💀 คุณตาย · ยิงใคร?', 'ask'));
        h += seats({ can: function (id) { return !!g.st.alive[id]; }, on: sel });
        h += '<div class="ww-row"><button type="button" class="ww-chip" id="ww-noshot" onclick="WW.shoot(true)">⏭ ไม่ยิง</button></div>';
        h += '<button type="button" class="ww-primary" id="ww-shoot" onclick="WW.shoot()"' + (sel ? '' : ' disabled') + '>' + (sel ? '🏹 ยิง ' + esc(nm(sel)) : '🏹 แตะคนที่จะยิง') + '</button>';
        return h + '</div>';
    }
    function endHtml() {
        var w = g.result.winner, mine = wonBy(g, g.me);
        var h = '<div class="ww">' + top((w === 'wolf' ? '🐺 หมาป่าชนะ' : w === 'jester' ? '🃏 ตัวตลกชนะ' : w === 'lovers' ? '💘 คู่รักชนะ' : '🏆 ฝั่งชาวบ้านชนะ'), pill(mine ? '🎉 คุณชนะ' : '😵 คุณแพ้', mine ? 'win' : 'lose'));
        if (g.result.capped) h += '<div class="ww-note" id="ww-cap" title="Round limit — decided by who is left&#10;12라운드 제한 · 남은 사람으로 판정">⏱ ครบ 12 รอบ · ตัดสินจากคนที่เหลือ</div>';   // V101.438
        h += '<div class="ww-res" id="ww-res">';
        var order = g.ids.slice().sort(function (a, b) { return W.ROLES.indexOf(g.st.roles[a]) - W.ROLES.indexOf(g.st.roles[b]); });
        order.forEach(function (id) {
            var r = g.st.roles[id], dd = g.deaths.filter(function (x) { return x.id === id; })[0], bits = [];
            bits.push(dd ? (dd.how === 'vote' ? '💀 โหวตออก วัน ' + dd.day : dd.how === 'shot' ? '🏹 ถูกยิง วัน ' + dd.day : '💀 ตายคืน ' + dd.day) : '✅ รอด');
            if (g.st.lovers && g.st.lovers.indexOf(id) >= 0) bits.push('💘 คู่รัก');
            if (r === 'hunter' && g.lastShot) bits.push(g.lastShot.t ? '🏹 ยิง ' + esc(nm(g.lastShot.t)) : '🏹 ไม่ยิง');
            var cl = g.claims.filter(function (c) { return c.by === id; });
            if (cl.some(function (c) { return c.fake; })) bits.push('🤥 อ้างว่าเป็น 🔮');
            else if (cl.length) bits.push('🔮 บอกจริง ' + cl.length + ' ครั้ง');
            if (r === 'guard' && g.saves) bits.push('🛡️ กันกัดได้ ' + g.saves);
            if (r === 'witch') { if (g.heals) bits.push('💊 ชุบ ' + g.heals); if (g.poisoned) bits.push('☠️ ' + esc(nm(g.poisoned.t))); }
            h += '<div class="r' + (id === g.me ? ' me' : '') + '"><b>' + E[r] + ' ' + esc(nm(id)) + '</b>' + bits.join(' · ') + '</div>';
        });
        h += '</div>' + (window.GameTop ? GameTop.endBoard('wolf') : '') + '<button type="button" class="ww-primary" id="ww-again" onclick="WW.again()">↺ เล่นใหม่</button>';   // V101.427 🏆 All time Top 5
        return h + '</div>';
    }

    // ---- actions ----------------------------------------------------------------------------------------
    function put() { store.games = store.games.filter(function (x) { return x.id !== g.id; }); store.games.unshift(g); store.games = store.games.slice(0, MAX_GAMES); save(); }
    window.WW = {
        open: function () { store = load(); g = null; sel = null; ui.peek = false; render(); root().style.display = 'flex'; music(true); if (window.WWTour && !WWTour.seen()) WWTour.open(); },   // V101.447 the tap that opened it starts the music
        snd: function () { if (window.WWSound) WWSound.toggle(); render(); music(sndOn()); },   // V101.447 one 🔊 / 🔇 for the cues and the music
        _snd: function () { var on = sndOn(); return '<button type="button" class="ww-x" id="ww-snd" onclick="WW.snd()" aria-label="Sound" aria-pressed="' + on + '">' + (on ? '🔊' : '🔇') + '</button>'; },   // the same button in a 🌐 room's header (wolf-online.js)
        _duck: function (on) { duck(!!on); },   // a voice clip starts (true) / ends (false): wolf-tutorial.js
        close: function () { if (window.WWOnline) WWOnline.close(); if (window.WWTour && WWTour.isOpen && WWTour.isOpen()) WWTour.close(); if (g) put(); else save(); music(false); var m = document.getElementById('wolfModal'); if (m) m.style.display = 'none'; },
        back: function () { if (net()) { WWOnline.leave(); return; } if (ui.peek) { ui.peek = false; render(); return; } if (g) { put(); g = null; sel = null; render(); } else WW.close(); },
        peek: function (on) { ui.peek = !!on; render(); },
        tg: function () { ui.tg = !ui.tg; render(); },
        online: function (v) { multi = !!v; g = null; sel = null; if (!multi && window.WWOnline) WWOnline.close(); render(); },   // V101.430 🤖 │ 🌐
        _net: { render: function () { var m = document.getElementById('wolfModal'); if (m && m.style.display !== 'none') render(); }, cue: function (k) { if (k) snd(k); } },   // for wolf-online.js
        // t.me/<bot>?startgroup=… asks Telegram to pick a group and add the bot; outside LINE a new tab, inside LINE the phone's browser / app
        tgOpen: function (k) {
            var url = 'https://t.me/' + TG_BOT + (k === 'add' ? '?startgroup=werewolf' : '');
            try { if (window.liff && liff.isInClient && liff.isInClient()) { liff.openWindow({ url: url, external: true }); return url; } } catch (_) { /* fall through */ }
            window.open(url, '_blank', 'noopener'); return url;
        },
        set: function (k, v) { if (k === 'n' && ui.n !== v) { ui.prevN = ui.n; try { localStorage.setItem('wolfSeats', String(v)); } catch (_) { /* blocked */ } } ui[k] = v || null; if (k !== 'tip') ui[k] = v; render(); if (k === 'n') ui.prevN = null; },
        extra: function (r) {   // 🎲 V101.431 tick / untick, kept on the phone (the 🌐 room uses the same ticks)
            var ex = ticks(), i = ex.indexOf(r); if (i >= 0) ex.splice(i, 1); else if (!blocked(ui.n, liveTicks(ui.n), r)) ex.push(r);
            try { localStorage.setItem('wolfExtras', JSON.stringify(EXTRAS.filter(function (x) { return ex.indexOf(x) >= 0; }))); } catch (_) { /* blocked */ }
            render();
        },
        start: function () { g = newGame(ui.n, ui.level, liveTicks(ui.n)); put(); render(); },
        shoot: function (none) { if (!g || g.phase !== 'shot') return; var t = none ? null : sel; if (!none && !t) return; shoot(g.me, t); if (t) snd('out'); sel = null; afterShot(); put(); render(); },
        resume: function (id) { g = store.games.filter(function (x) { return x.id === id; })[0] || null; sel = null; ui.peek = false; render(); },
        again: function () { var n = g.n, l = g.level, x = g.extras || []; put(); g = newGame(n, l, x); put(); render(); },
        night: function () { startNight(); put(); render(); snd('night'); },
        tap: function (id) {
            if (g.phase === 'night') {
                var r = myRole();
                if (W.nightTurns(g.st)[g.me] === 'cupid' && meAlive()) { var p = (g.draft.pair || []).slice(), k = p.indexOf(id); if (k >= 0) p.splice(k, 1); else { p.push(id); if (p.length > 2) p.shift(); } g.draft.pair = p; }   // 💘
                else if (r === 'wolf') { g.draft.bite = id; snd('bite'); } else if (r === 'guard') { g.draft.guard = id; snd('guard'); }
                else if (r === 'witch' && g.draft.aim) { g.draft.poison = id; snd('poison'); }
                else sel = id;
            } else sel = sel === id ? null : id;
            render();
        },
        heal: function () { g.draft.heal = !g.draft.heal; if (g.draft.heal) snd('heal'); render(); },
        aim: function () { if (g.draft.aim) { g.draft.aim = false; g.draft.poison = null; } else g.draft.aim = true; render(); },
        nightGo: function () {
            if (meAlive() && W.nightTurns(g.st)[g.me] === 'cupid' && !(g.draft.pair && g.draft.pair.length === 2)) return;   // 💘 two seats first
            if (meAlive() && myRole() === 'seer' && !g.draft.seer && sel) {   // see the answer first, then ☀️
                g.draft.seer = sel; g.checks[g.me] = g.checks[g.me] || {}; g.checks[g.me][sel] = g.st.roles[sel] === 'wolf'; snd(g.checks[g.me][sel] ? 'seeWolf' : 'seeGood'); sel = null; put(); render(); return;
            }
            endNight(); put(); render();
        },
        say: function (k, wolf) { say(k, sel, wolf); sel = null; put(); render(); },
        toVote: function () { toVote(); put(); render(); },
        vote: function () { castVote(sel); sel = null; put(); render(); },
        // for scripts/wolf-solo-qa.cjs
        _game: function () { return g; }, _rng: function (f) { rng = f; },
        _music: function () { return { on: !!(bgm && !bgm.paused), vol: bgm ? bgm.volume : 0, loop: !!(bgm && bgm.loop), src: bgm ? bgm.src : '' }; }
    };
    window.wolfOpen = function () { WW.open(); };
})();
