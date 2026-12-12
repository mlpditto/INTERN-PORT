/* V101.375 🏆 Top 3 line under each game's title (owner pick B, mockup-game-top3/): 🏆 + three faces with 🥇🥈🥉 and wins (🧊 นับไว:
   best time with 5/5) + "คุณ #n". A tap opens the board in place: สัปดาห์นี้ │ ตลอดกาล, the three rows and your place; tap again folds
   it. Data = the gameTop callable (functions/game-top-rank.js over game_plays), asked at most every 2 minutes and after each finished
   game; nothing shows until it answers or when it fails. Each game's lobby calls GameTop.line(game, dark). window.GameTop.
   V101.427 (owner 2026-12-02): Top 5 (was 3), and every ranked game's end screen shows the 🏆 All time board (GameTop.endBoard): five rows
   (medal / rank · face · name · value) and my place under them when I am not in the five; it asks again right after a game ends.
   V101.455 🔦 Half-Lit Room: a board per level (escape1–3) = the fastest escape, shown as m:ss like 🧊.
   V101.466 🎪 Party Night: nights won against 🧠 Hard (the 🧠 Hard · นับเกมที่ชนะ note, as 🎲).
   V101.540 (♟ one language, PR #2674): line(game, dark, lang) / endBoard(game, dark, lang) — lang 'th' | 'en' = every word in that
   language only (kept on the element as data-gtop-lang). Without lang: exactly as before. */
(function () {
    'use strict';
    var data = null, at = 0, busy = false, open = {}, per = 'week', dirty = 0;
    var MED = ['🥇', '🥈', '🥉', '4', '5'];
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function kr(game) { return /^karaoke-|^snap[1-3]$/.test(game); }   // V101.519 🎤 a score board · V101.534 💊
    function tm(game) { return game === 'count' || /^escape[1-3]$/.test(game); }   // V101.455 🔦 a time board
    function fmt(game, v) { if (game === 'secret') return v + '🎫'; if (!tm(game)) return String(v); v = Math.round(v); return Math.floor(v / 60) + ':' + ('0' + (v % 60)).slice(-2); }
    function av(p) { if (p.px && window.PixelAvatar && PixelAvatar.ok(p.px)) return PixelAvatar.face(p.px, 20, 'gtop-av'); return p.pic ? '<img class="gtop-av" src="' + esc(p.pic) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="gtop-av">' + esc((p.name || '?').slice(0, 1)) + '</span>'; }
    function css() {
        if (document.getElementById('gtop-css')) return;
        var s = document.createElement('style'); s.id = 'gtop-css';
        s.textContent = '.gtop{display:flex;flex-direction:column;gap:6px;cursor:pointer;-webkit-tap-highlight-color:transparent;font-size:12px;font-weight:800;color:#0f172a}'
            + '.gtop.dk{color:#e9d5ff}.gtop-l{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-items:center}'
            + '.gtop-c{display:inline-flex;align-items:center;gap:2px;padding:2px 6px 2px 2px;border-radius:999px;background:#f1f5f9}.gtop.dk .gtop-c{background:#1d1a3d}'
            + '.gtop-av{width:20px;height:20px;border-radius:50%;object-fit:cover;background:#e2e8f0;color:#475569;display:inline-flex;align-items:center;justify-content:center;font-size:11px;flex:none}'
            + '.gtop-me{color:#7c3aed}.gtop.dk .gtop-me{color:#a78bfa}.gtop-e{opacity:.7;font-weight:700}.gtop:empty{display:none}'
            + '.gtop-b{display:flex;flex-direction:column;gap:5px;border:1px solid #e2e8f0;border-radius:14px;padding:8px}.gtop.dk .gtop-b{border-color:#3f3a74}'
            + '.gtop-rail{display:flex;gap:6px;justify-content:center}.gtop-rail button{font:inherit;font-size:12px;width:auto;min-height:0;margin:0;padding:4px 12px;border-radius:999px;border:1px solid #e2e8f0;background:none;color:inherit;box-shadow:none}'
            + '.gtop.dk .gtop-rail button{border-color:#3f3a74}.gtop-rail button.on{background:#7c3aed;border-color:#7c3aed;color:#fff}.gtop.dk .gtop-rail button.on{background:#a78bfa;border-color:#a78bfa;color:#1a1733}'
            + '.gtop-r{display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:10px;background:#f8fafc}.gtop.dk .gtop-r{background:#1d1a3d}.gtop-r .nm{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
            + '.gtop-r>b:first-child{min-width:20px;text-align:center}.gtop-r.me{outline:2px solid #a78bfa}'
            + '.gtop-end{cursor:default;width:100%;box-sizing:border-box}.gtop-end .gtop-h{display:flex;align-items:center;gap:8px;font-size:12px;color:#64748b}.gtop-end.dk .gtop-h{color:#c4b5fd}'
            + '.gtop-end .gtop-h:before,.gtop-end .gtop-h:after{content:"";flex:1;height:1px;background:currentColor;opacity:.35}';
        document.head.appendChild(s);
    }
    function load(force) {
        if (busy || (!force && data && Date.now() - at < 120000)) return;
        try {
            if (!window.firebase || !firebase.functions || typeof userId !== 'string' || !userId) return;
            busy = true;
            firebase.functions().httpsCallable('gameTop')({ userId: userId }).then(function (r) {
                busy = false; data = r && r.data && r.data.games ? r.data.games : null; at = Date.now(); paint();
            }, function () { busy = false; at = Date.now(); });
        } catch (e) { busy = false; }
    }
    /** V101.540 a word in the asked language: en / th; no lang = the old word d */
    function w(lang, en, th, d) { return lang === 'en' ? en : lang === 'th' ? th : d; }
    function inner(game, lang) {
        var b = data && data[game] && data[game][per]; if (!b) return '';
        var unit = tm(game) || game === 'secret' ? '' : kr(game) ? w(lang, ' pts', ' แต้ม', ' แต้ม') : w(lang, ' wins', ' ชนะ', ' ชนะ'), YOU = w(lang, 'You #', 'คุณ #', 'คุณ #'), me = b.me ? '<span class="gtop-me">' + YOU + b.me.r + '</span>' : '';
        if (!open[game]) {
            if (!b.top.length) return '';   // V101.397 an empty week shows nothing (DESIGN 2.2: hide the empty); .gtop:empty is display:none
            return '<div class="gtop-l">🏆 ' + b.top.map(function (p, i) { return '<span class="gtop-c">' + av(p) + MED[i] + fmt(game, p.v) + '</span>'; }).join('') + me + '</div>';
        }
        return '<div class="gtop-b"><div class="gtop-rail" role="group" aria-label="' + w(lang, 'Period', 'ช่วงเวลา', 'Period') + '">' + [['week', w(lang, 'This week', 'สัปดาห์นี้', 'สัปดาห์นี้')], ['all', w(lang, 'All time', 'ตลอดกาล', 'ตลอดกาล')]].map(function (k) {
            return '<button type="button" class="' + (per === k[0] ? 'on' : '') + '" aria-pressed="' + (per === k[0]) + '" onclick="event.stopPropagation();GameTop.per(\'' + k[0] + '\')">' + k[1] + '</button>';
        }).join('') + '</div>'
            + (game === 'count' ? '<div class="gtop-e" style="text-align:center">🥄🥄🥄 ยาก · ✓ 5/5 เวลาดีสุด</div>' : game === 'sealed' || game === 'midnight' ? '<div class="gtop-e" style="text-align:center">🧠 Hard · 🌐 ห้องเพื่อน · นับเกมที่ชนะ</div>' : game === 'spot' ? '<div class="gtop-e" style="text-align:center">🥄🥄🥄 Hard · 🌐 ห้องเพื่อน · นับเกมที่ชนะ</div>' : game === 'grid' && lang ? '<div class="gtop-e" style="text-align:center">' + w(lang, '🧠 Hard · games won', '🧠 ยาก · นับเกมที่ชนะ') + '</div>' : game === 'liar' || game === 'grid' || game === 'house' || game === 'party' || game === 'signal' || game === 'mosaic' || game === 'tide' || game === 'fume' ? '<div class="gtop-e" style="text-align:center">🧠 Hard · นับเกมที่ชนะ</div>' : game === 'secret' ? '<div class="gtop-e" style="text-align:center">🧠 ไม่มีตัวช่วย · 🎫 น้อยสุด</div>' : /^escape[1-3]$/.test(game) ? '<div class="gtop-e" style="text-align:center">' + ['🥄', '🥄🥄', '🥄🥄🥄'][+game.slice(-1) - 1] + ' · หนีออกเร็วสุด</div>' : /^snap[1-3]$/.test(game) ? '<div class="gtop-e" style="text-align:center">' + ['🥄', '🥄🥄', '🥄🥄🥄'][+game.slice(-1) - 1] + ' · คะแนนสูงสุด</div>' : kr(game) ? '<div class="gtop-e" style="text-align:center">' + ['🥄', '🥄🥄', '🥄🥄🥄'][+game.slice(-1) - 1] + ' · คะแนนสูงสุดของเพลงนี้</div>' : '')   // V101.375 the board counts ยาก only
            + (b.top.length ? b.top.map(function (p, i) { return '<div class="gtop-r"><b>' + MED[i] + '</b>' + av(p) + '<span class="nm">' + esc(p.name) + '</span><b>' + fmt(game, p.v) + unit + '</b></div>'; }).join('') : '<div class="gtop-e" style="text-align:center">' + w(lang, 'Empty · win first for 🥇', 'ยังว่าง · ชนะก่อนได้ 🥇', 'ยังว่าง · ชนะก่อนได้ 🥇') + '</div>')
            + (b.me ? '<div class="gtop-me" style="text-align:center">' + YOU + b.me.r + ' · ' + fmt(game, b.me.v) + unit + '</div>' : '') + '</div>';
    }
    /** V101.427 the end-screen board: 🏆 All time, five rows, my place under them when I am outside the five */
    function endInner(game, lang) {
        var b = data && data[game] && data[game].all; if (!b || !b.top.length) return '';
        var unit = tm(game) || game === 'secret' ? '' : kr(game) ? w(lang, ' pts', ' แต้ม', ' pts') : w(lang, ' wins', ' ชนะ', ' wins'), mine = b.me && b.me.r <= b.top.length ? b.me.r : 0;
        if (lang) return '<div class="gtop-h">' + w(lang, '🏆 All time', '🏆 ตลอดกาล') + '</div>'   // V101.540 one language
            + b.top.map(function (p, i) { return '<div class="gtop-r' + (mine === i + 1 ? ' me' : '') + '"><b>' + MED[i] + '</b>' + av(p) + '<span class="nm">' + esc(p.name) + '</span><b>' + fmt(game, p.v) + unit + '</b></div>'; }).join('')
            + (b.me && !mine ? '<div class="gtop-me" style="text-align:center">' + w(lang, 'You #', 'คุณ #') + b.me.r + ' · ' + fmt(game, b.me.v) + unit + '</div>' : '');
        return '<div class="gtop-h" title="ตลอดกาล · 전체 기간">🏆 All time</div>'
            + b.top.map(function (p, i) { return '<div class="gtop-r' + (mine === i + 1 ? ' me' : '') + '"><b>' + MED[i] + '</b>' + av(p) + '<span class="nm">' + esc(p.name) + '</span><b>' + fmt(game, p.v) + unit + '</b></div>'; }).join('')
            + (b.me && !mine ? '<div class="gtop-me" style="text-align:center" title="อันดับของคุณ · 내 순위">You #' + b.me.r + ' · ' + fmt(game, b.me.v) + unit + '</div>' : '');
    }
    function paint() {
        document.querySelectorAll('[data-gtop]').forEach(function (el) { el.innerHTML = inner(el.getAttribute('data-gtop'), el.getAttribute('data-gtop-lang') || ''); });
        document.querySelectorAll('[data-gtop-end]').forEach(function (el) { el.innerHTML = endInner(el.getAttribute('data-gtop-end'), el.getAttribute('data-gtop-lang') || ''); });
    }
    window.GameTop = {
        /** the line for a lobby: an empty div until the board arrives */
        line: function (game, dark, lang) {
            css(); load(dirty > at); lang = lang === 'th' || lang === 'en' ? lang : '';
            return '<div class="gtop lang-no-toggle' + (dark ? ' dk' : '') + '" data-gtop="' + game + '"' + (lang ? ' data-gtop-lang="' + lang + '"' : '') + ' role="button" tabindex="0" aria-label="Top 5" onclick="GameTop.toggle(\'' + game + '\')">' + inner(game, lang) + '</div>';
        },
        toggle: function (game) { open[game] = !open[game]; paint(); },
        per: function (k) { per = k === 'all' ? 'all' : 'week'; paint(); },
        /** V101.427 a game's end screen: 🏆 All time Top 5 (empty until the board answers; nothing on a failed read) */
        endBoard: function (game, dark, lang) {
            css(); load(dirty > at); lang = lang === 'th' || lang === 'en' ? lang : '';
            return '<div class="gtop gtop-end lang-no-toggle' + (dark ? ' dk' : '') + '" data-gtop-end="' + game + '"' + (lang ? ' data-gtop-lang="' + lang + '"' : '') + ' aria-label="' + w(lang, 'All-time Top 5', 'Top 5 ตลอดกาล', 'All-time Top 5') + '">' + endInner(game, lang) + '</div>';
        },
        /** a game just ended: ask again next time a lobby shows, and now when an end board is on screen (the play is written first) */
        played: function () { dirty = Date.now(); setTimeout(function () { if (document.querySelector('[data-gtop-end]')) load(true); }, 1500); },
        _set: function (d) { data = d; at = Date.now(); paint(); }
    };
})();
