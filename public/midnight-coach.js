/* V101.432 🧭 Midnight Market Coach (owner 2026-12-02, pick A: "explain why I got my points, and who probably knows which card is
   where" — the game's own data, no AI, no network). Pure: lines(g, name) reads a heist that has just been revealed (g.phase 'show' or
   'end', g.res, g.at, g.log, g.players, g.partner[0]) — the same object in practice (MidnightRules) and in a room (MMOnline.view()) —
   and returns up to 4 lines { k, en, th, ko }: k = 'score' · 'buddy' · 'know' (up to 2) · 'tip'.
   What others "could know" is rebuilt from what every seat saw: the public swap log and the cards turned at the reveal (the swaps are
   walked back from the final places to the deal, then forward with the same rule the referee and the bots use — a seat knows the card
   it was dealt, every card it took, and where any card it knew went). 👁 peeks are private, so they are never used.
   window.MidnightCoach; module.exports for node (scripts/midnight-coach-check.cjs). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.MidnightCoach = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var KIND = { J: '💎', G: '🪙', A: '🖼', T: '📡' };
    var KTH = { J: 'อัญมณี', G: 'ทอง', A: 'ภาพ', T: 'เครื่องติดตาม' }, KKO = { J: '보석', G: '금', A: '그림', T: '추적기' };
    function num(n) { return n < 0 ? '−' + (-n) : String(n); }
    function card(c) { return KIND[c.k] + ' ' + num(c.n); }
    function slot(key) { return key === 'b' ? '🗑' : '💼' + (+key.slice(1) + 1); }
    function pk(s) { return 'p' + s; }
    function swapKnow(K, a, b) { var t = K[a]; if (K[b]) K[a] = K[b]; else delete K[a]; if (t) K[b] = t; else delete K[b]; }

    /** what every seat could know at the end of the heist, from the deal and the public swaps only */
    function knowledge(g) {
        var at = {}, i, s;
        for (s = 0; s < g.n; s++) { var r = g.res && g.res[s], h = g.at[pk(s)]; if (!h || (r && (r.card.k !== h.k || r.card.n !== h.n))) return null; }   // the table does not match the result: say nothing about knowledge
        Object.keys(g.at).forEach(function (key) { at[key] = g.at[key]; });
        for (i = g.log.length - 1; i >= 0; i--) { var l = g.log[i], me = pk(l.by), t = at[me]; at[me] = at[l.to]; at[l.to] = t; }   // walk back to the deal
        var K = []; for (s = 0; s < g.n; s++) { K[s] = {}; K[s][pk(s)] = at[pk(s)]; }
        g.log.forEach(function (l) {
            var me = pk(l.by), t = at[me]; at[me] = at[l.to]; at[l.to] = t;
            for (var q = 0; q < g.n; q++) swapKnow(K[q], me, l.to);
            K[l.by][me] = at[me]; if (l.to.charAt(0) === 'p') K[+l.to.slice(1)][l.to] = at[l.to];
        });
        return K;
    }

    function lines(g, name) {
        if (!g || !g.res || !g.res[0] || !g.at || !g.log) return [];
        name = name || function (s) { return s === 0 ? 'You' : 'P' + s; };
        var out = [], r = g.res[0], c = r.card, taker = -1;
        g.log.forEach(function (l) { if (l.bonus === 0) taker = l.by; });
        // 1 · why my score
        var en, th, ko;
        if (c.k === 'T') { en = 'Your ' + card(c) + ' counts against you'; th = 'เครื่องติดตาม ' + num(c.n) + ' ของคุณ เป็นแต้มติดลบ'; ko = '추적기 ' + num(c.n) + '은(는) 감점'; }
        else if (r.mult) { en = 'Your ' + card(c) + ' × ' + r.mult + ' ' + KIND[c.k] + ' in the Buyer = ' + num(r.pts); th = KTH[c.k] + ' ' + c.n + ' ของคุณ × ' + r.mult + ' ใบที่นายหน้าซื้อ = ' + num(r.pts); ko = KKO[c.k] + ' ' + c.n + ' × 구매자의 ' + r.mult + '장 = ' + num(r.pts); }
        else { en = 'No ' + KIND[c.k] + ' in the Buyer, so your ' + card(c) + ' scored 0'; th = 'นายหน้าไม่ได้ซื้อ' + KTH[c.k] + ' ' + KTH[c.k] + ' ' + c.n + ' ของคุณจึงได้ 0'; ko = '구매자에게 ' + KKO[c.k] + '이(가) 없어 ' + c.n + '점이 0점'; }
        if (r.bonus) {
            var who = taker >= 0 ? name(taker) : 'someone';
            en += ', +' + r.bonus + ' because ' + who + ' took your 📡'; th += ' · +' + r.bonus + ' เพราะ ' + who + ' เอาเครื่องติดตามไปจากคุณ'; ko += ' · ' + who + '이(가) 추적기를 가져가 +' + r.bonus;
        }
        out.push({ k: 'score', en: en, th: th, ko: ko });
        // 2 · my buddy (multiplies my total)
        var m = g.partner && g.partner[0];
        if (m != null && m !== 0 && g.res[m] && g.players[m]) {
            var ms = g.res[m].sum, mt = g.players[m].total, me = g.players[0].total;
            out.push({ k: 'buddy', en: name(m) + ' ' + (ms >= 0 ? '+' : '') + num(ms) + ' this heist → so far ⭐ ' + num(me) + ' × ' + num(mt) + ' = ' + num(me * mt),
                th: 'บัดดี้ ' + name(m) + ' ได้ ' + num(ms) + ' รอบนี้ → ตอนนี้ ' + num(me) + ' × ' + num(mt) + ' = ' + num(me * mt),
                ko: '파트너 ' + name(m) + ' 이번 ' + num(ms) + ' → 지금 ' + num(me) + ' × ' + num(mt) + ' = ' + num(me * mt) });
        }
        // 3 · what others could know (from the public swaps), the two most useful facts
        var K = knowledge(g), facts = [], used = {};
        if (K) {
            var mine = pk(0);
            for (var q = 1; q < g.n && facts.length < 1; q++) if (K[q][mine] && !used[q]) {   // who could know my card (one; a Buyer fact gets the other line)
                used[q] = 1; facts.push({ k: 'know', en: name(q) + ' knew your card (' + card(c) + ') · it went through their hands', th: name(q) + ' รู้ว่าคุณถือ ' + card(c) + ' · ไพ่ใบนี้ผ่านมือเขามา', ko: name(q) + '은(는) 내 카드 ' + card(c) + '을(를) 알았음 · 그 손을 거쳐 옴' });
            }
            ['f0', 'f1', 'f2'].forEach(function (f) {   // who could know a Buyer card — the one of my kind first
                if (facts.length >= 2) return;
                for (var q2 = 1; q2 < g.n; q2++) if (K[q2][f] && !used[q2] && (g.at[f].k === c.k || facts.length < 1)) {
                    used[q2] = 1; facts.push({ k: 'know', en: name(q2) + ' knew ' + slot(f) + ' was ' + card(g.at[f]) + ' · they saw where it went', th: name(q2) + ' รู้ว่า ' + slot(f) + ' คือ ' + card(g.at[f]) + ' · เห็นว่าไพ่ไปทางไหน', ko: name(q2) + '은(는) ' + slot(f) + '이(가) ' + card(g.at[f]) + '임을 알았음' });
                    return;
                }
            });
            if (taker >= 0 && facts.length < 2 && !used[taker]) facts.push({ k: 'know', en: name(taker) + ' knew they took your 📡 — and now knows where it sits', th: name(taker) + ' รู้ว่าเอาเครื่องติดตามไปจากคุณ และรู้ว่าตอนนี้อยู่ที่ไหน', ko: name(taker) + '은(는) 추적기를 가져간 걸 알고 있음' });
        }
        out = out.concat(facts.slice(0, 2));
        // 4 · one tip for the next heist
        var tip;
        if (c.k === 'T') tip = { en: 'Holding 📡 at the end costs you — pass it to a player; if they take it, you get +3', th: 'ถือเครื่องติดตามตอนจบเสียแต้ม · ส่งให้ผู้เล่นคนอื่น ถ้าเขาเอาไปคุณได้ +3', ko: '추적기는 끝까지 들고 있으면 감점 · 다른 사람에게 넘기면 +3' };
        else if (!r.mult && g.players[0].peek > 0) tip = { en: 'Use your 👁 on a Buyer slot early: it tells you which kind pays', th: 'ใช้ 👁 ดูช่องนายหน้าตั้งแต่ต้น จะรู้ว่าของชนิดไหนได้แต้ม', ko: '👁로 구매자 칸을 먼저 보면 어떤 종류가 점수인지 알 수 있음' };
        else if (!r.mult) tip = { en: 'Swapping with a 💼 slot shows you nothing new — follow who swapped with the Buyer instead', th: 'สังเกตว่าใครสลับกับนายหน้า จะเดาได้ว่านายหน้ามีของอะไร', ko: '누가 구매자와 바꿨는지 보면 구매자 카드를 추측할 수 있음' };
        else if (m != null && m !== 0 && g.players[m] && g.players[m].total <= 0) tip = { en: '🤝 ' + name(m) + "'s total multiplies yours — pass good loot their way", th: 'แต้มของบัดดี้ ' + name(m) + ' คูณกับของคุณ · ส่งของดีให้เขาบ้าง', ko: '파트너 ' + name(m) + '의 점수가 곱해짐 · 좋은 카드를 넘겨 주기' };
        else tip = { en: 'Keep loot that matches the Buyer, and pass 📡 to a rival, not your buddy', th: 'เก็บของที่ตรงกับนายหน้า และส่งเครื่องติดตามให้คู่แข่ง ไม่ใช่บัดดี้', ko: '구매자와 맞는 카드는 지키고 추적기는 라이벌에게' };
        tip.k = 'tip'; out.push(tip);
        return out;
    }
    return { lines: lines, knowledge: knowledge };
});
