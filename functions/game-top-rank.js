/* V101.375 🏆 Top 3 per game (owner 2026-11-26: "แต่ละเกม ให้เก็บคะแนนผู้ชนะไว้ด้วย ประกาศ Top 3 แต่ละเกม ให้แต่ละ user ทราบ ส่วน ADMIN
   จะทราบทั้งหมด"; picks: count wins · this week + all time · line B, mockup-game-top3/). Ranks game_plays (game-log.js writes one
   per finished game): 🥣 🐺 ⚫⚪ 🪨 (V101.382) = games won (win 'w'); 🔢 เลขลับ (V101.378) = the fewest 🎫 of a 🧠 (mode h4) game; 🔢🌐 'secretOn' (V101.381, owner "Yes, add a board") = เลขลับ หลายคน games won (mode online | live), its own board; 🧊 นับไว = the best total seconds of a 🥄🥄🥄 (mode ' l3') game with all 5 right. A tie goes to
   who got there first. The week starts Monday 00:00 Bangkok. Pure; the same file runs in the gameTop callable (functions/) and on
   the admin page (public/, window.GameTopRank) — scripts/game-top-qa.cjs checks the two copies are the same.
   V101.414 💰 Sealed Bid (owner 2026-11-30 "จะมีกระดาน 🏆 Top 3 ของตัวเอง") = games won against 🧠 Hard bots (mode '<n>p-l3') or in a 🌐 room
   (mode 'live'); a shared first place counts as a win. V101.422 🃏 Liar's Ledger: the same (wins against 🧠 Hard bots, later a room).
   V101.453 🎲 House Rule: the same (wins against 🧠 Hard bots; a shared 40-turn win counts).
   V101.454 ♟ Blind Grid (owner 2026-12-03: 🏆 Top 5 like every game) = games won against the 🧠 Hard bot (mode 'l3').
   V101.455 🔦 Half-Lit Room (owner 2026-12-03): one board per level, escape1 / escape2 / escape3, made from game 'escape' by the
   '-l<lv>' at the end of mode (solo 'solo-l2', later friends 'live3-l2' together) = the fastest escape: score (seconds used,
   penalties included) of a play with win 'w', lower is better, one row per person (their best), a tie goes to the earlier play.
   V101.466 🎪 Party Night: nights won against 🧠 Hard bots (mode '<n>p-l3'), as 🎲 🃏 💰; a 🤝 shared win counts.
   V101.477 ◈ Mosaic Auction: games won against 🧠 Hard bots (mode '<n>p-l3'), as 🎪; a shared 1st place counts.
   V101.478 ⛵ Tide Vault: games won against 🧠 Hard bots (mode '<n>p-l3'), as ◈; a shared 1st place counts.
   V101.496 🧪 Fume Hall: games won against 🧠 Hard bots (mode '<n>p-l3'), as ⛵; a shared 1st place counts.
   V101.534 💊 Label Snap: a board per level ('snap1'–'snap3', mode 'l<lv>'), each person's best score of a finished game.
   V101.519 🎤 Rx Karaoke: a board per song + level ('karaoke-<song>-<lv>', mode '<song>-l<lv>'), each person's best score of a
   finished song (higher is better, a tie goes to the earlier play); a new song needs its 3 boards in GAMES.
   V101.523 🪞 Memory Fracture (owner 2026-12-12) = games won at 🥄🥄🥄 Hard (mode 'l3', 🖼 'art-l3') or in a 🌐 room ('live');
   🌙 Midnight Market = games won against 🧠 Hard bots ('<n>p-l3') or in a room, as 💰. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.GameTopRank = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var GAMES = ['cereal', 'wolf', 'count', 'bw', 'secret', 'secretOn', 'rock13', 'sealed', 'liar', 'grid', 'house', 'escape1', 'escape2', 'escape3', 'party', 'signal', 'mosaic', 'tide', 'fume', 'karaoke-label-1', 'karaoke-label-2', 'karaoke-label-3', 'karaoke-course-1', 'karaoke-course-2', 'karaoke-course-3', 'karaoke-ask-1', 'karaoke-ask-2', 'karaoke-ask-3', 'snap1', 'snap2', 'snap3', 'spot', 'midnight'], BKK = 7 * 3600e3, TOP = 5;   // V101.427 Top 5 (owner)

    /** Monday 00:00 Bangkok of the week holding `now`, as epoch ms */
    function weekStart(now) {
        var d = new Date(now + BKK), day = (d.getUTCDay() + 6) % 7;   // Monday = 0
        return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day) - BKK;
    }
    function multi(p) { var m = String(p.mode || ''); return m === 'online' || m === 'live'; }
    /** does play p belong to board g ('secretOn' = เลขลับ หลายคน, 'secret' = practice only) */
    function is(p, g) {
        var kr = /^karaoke-([a-z]+)-([1-3])$/.exec(g);   // V101.519 🎤 a board per song + level
        if (kr) return p.game === 'karaoke' && String(p.mode || '') === kr[1] + '-l' + kr[2];
        var sn = /^snap([1-3])$/.exec(g);   // V101.534 💊 a board per level (mode 'l<lv>')
        if (sn) return p.game === 'snap' && String(p.mode || '') === 'l' + sn[1];
        var e = /^escape([1-3])$/.exec(g);
        if (e) return p.game === 'escape' && new RegExp('-l' + e[1] + '$').test(String(p.mode || ''));   // 🔦 a board per level
        return g === 'secretOn' ? p.game === 'secret' && multi(p) : p.game === g && !(g === 'secret' && multi(p));
    }
    /** one play's value, or null when it does not count */
    function value(p, g) {
        if (g === 'secretOn') return p.win === 'w' ? 1 : null;
        if (p.game === 'count') {
            var s = String(p.score || '').split('/'), right = +s[0], of = +s[1];
            return right > 0 && right === of && p.sec > 0 && / l3\b/.test(String(p.mode || '')) ? p.sec : null;   // ยาก only (owner pick)
        }
        if (p.game === 'signal') { return p.win === 'w' && /p-l3-r\d+$/.test(String(p.mode || '')) ? 1 : null; }   // V101.470 📈 nights won vs 🧠 Hard (<n>p-l3-r<rounds>)
        if (p.game === 'sealed' || p.game === 'liar' || p.game === 'house' || p.game === 'party' || p.game === 'mosaic' || p.game === 'tide' || p.game === 'fume' || p.game === 'midnight') { var md = String(p.mode || ''); return p.win === 'w' && (/p-l3$/.test(md) || md === 'live') ? 1 : null; }   // 💰 🃏 (V101.422) 🧠 Hard or a room
        if (p.game === 'spot') { var sm = String(p.mode || ''); return p.win === 'w' && (sm === 'l3' || sm === 'art-l3' || sm === 'live') ? 1 : null; }   // V101.523 🪞 Hard or a room
        if (p.game === 'karaoke') { var ks = +p.score; return p.win != null && ks > 0 ? ks : null; }   // V101.519 🎤 a finished song's score (best of each person)
        if (p.game === 'snap') { var ss = +p.score; return p.win != null && ss > 0 ? ss : null; }   // V101.534 💊 a finished game's cards (best of each person)
        if (p.game === 'escape') { var sc = +p.score; return p.win === 'w' && sc > 0 ? sc : null; }   // 🔦 (V101.455) seconds used, fewest first
        if (p.game === 'grid') return p.win === 'w' && String(p.mode || '') === 'l3' ? 1 : null;   // ♟ (V101.454) 🧠 Hard
        if (p.game === 'secret') { var t = +p.score; return p.win === 'w' && t > 0 && String(p.mode || '') === 'h4' ? t : null; }   // 🧠 only
        return p.win === 'w' ? 1 : null;
    }
    /** [{ userId, v, at, n }] best first for one game (n = games played in the period); keepZero (the admin) also lists who played
        and never counted (v null, last) */
    function board(plays, game, skip, keepZero) {
        var by = {}, asc = game === 'count' || game === 'secret' || /^escape/.test(game), best = /^karaoke-|^snap[1-3]$/.test(game);   // 🔦 lower is better · 🎤 the best score
        plays.forEach(function (p) {
            if (!is(p, game) || !p.userId || (skip && skip(p.userId))) return;
            var r = by[p.userId] || (by[p.userId] = { userId: p.userId, v: null, at: 0, n: 0 }), v = value(p, game), at = +p.endedAt || 0;
            r.n++;
            if (v == null) return;
            if (asc) { if (r.v == null || v < r.v || (v === r.v && at < r.at)) { r.v = v; r.at = at; } }
            else if (best) { if (r.v == null || v > r.v || (v === r.v && at < r.at)) { r.v = v; r.at = at; } }   // 🎤 the tie goes to the earlier play
            else { r.v = (r.v || 0) + v; r.at = Math.max(r.at, at); }   // wins: the tie goes to the earlier last win
        });
        function key(r) { return r.v == null ? (asc ? Infinity : -1) : r.v; }
        return Object.keys(by).map(function (k) { return by[k]; }).filter(function (r) { return keepZero || r.v != null; })
            .sort(function (a, b) { var d = asc ? key(a) - key(b) : key(b) - key(a); return (d === d ? d : 0) || (a.v == null ? b.n - a.n : a.at - b.at); });
    }
    /** { week: ms, boards: { game: { week: [...], all: [...] } } } — full ordered lists */
    function rank(plays, now, skip) {
        var ws = weekStart(now), wk = plays.filter(function (p) { return (+p.endedAt || 0) >= ws; }), boards = {};
        GAMES.forEach(function (g) { boards[g] = { week: board(wk, g, skip), all: board(plays, g, skip) }; });
        return { week: ws, boards: boards };
    }
    /** what an intern sees: top 5 (V101.427, was 3) with who(userId) = { name, pic }, and their own place (r 1-based) or null */
    function forIntern(ranked, me, who) {
        var out = {};
        GAMES.forEach(function (g) {
            out[g] = {};
            ['week', 'all'].forEach(function (k) {
                var list = ranked.boards[g][k], i = -1;
                list.forEach(function (r, j) { if (i < 0 && r.userId === me) i = j; });
                out[g][k] = { top: list.slice(0, TOP).map(function (r) { var w = who(r.userId) || {}; return { v: r.v, name: w.name || '…', pic: w.pic || '', px: w.px || '' }; }),
                    me: i < 0 ? null : { r: i + 1, v: list[i].v } };
            });
        });
        return out;
    }
    return { GAMES: GAMES, TOP: TOP, is: is, weekStart: weekStart, value: value, board: board, rank: rank, forIntern: forIntern };
});
