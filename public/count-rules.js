/* V101.429 🧊 Count Fast — the puzzles, pure (moved out of count.js so the 🌐 room referee builds the very same pictures). A puzzle is
   made from a random source `r` (a function → [0, 1)): solo passes Math.random (or the test's seeded one), a room passes seeded(seed)
   so every phone and the referee get the same picture from the same seed. picture(mode, level, seed) also turns a cube stack round /
   mirrors the rectangles and picks the colour set, all from the seed. The same file runs on the page (window.CountRules) and in
   functions/ (the room referee; scripts/room-count-check.cjs checks the two copies match). */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(); else root.CountRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    var Q = 5, SEC = 30, LOOKS = 5;
    // 🥄 easy = puzzle levels 0 0 1 1 2 · 🥄🥄 = 0–4 · 🥄🥄🥄 = 2–6 (the 5 questions of a game)
    var LV = { 1: [0, 0, 1, 1, 2], 2: [0, 1, 2, 3, 4], 3: [2, 3, 4, 5, 6] };
    function seeded(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function ri(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }

    // ---- 🟥 rectangles: outlines of a few rectangles on a W×H lattice; count = every rectangle whose 4 sides are drawn --------------
    function rectsIn(hs, vs, W, H) {
        var out = [];
        function hLine(x1, x2, y) { for (var x = x1; x < x2; x++) if (!hs[x + ',' + y]) return false; return true; }
        function vLine(y1, y2, x) { for (var y = y1; y < y2; y++) if (!vs[x + ',' + y]) return false; return true; }
        for (var x1 = 0; x1 < W; x1++) for (var x2 = x1 + 1; x2 <= W; x2++) for (var y1 = 0; y1 < H; y1++) for (var y2 = y1 + 1; y2 <= H; y2++)
            if (hLine(x1, x2, y1) && hLine(x1, x2, y2) && vLine(y1, y2, x1) && vLine(y1, y2, x2)) out.push([x1, y1, x2, y2]);
        return out;
    }
    function rectPuzzle(level, r) {
        var W = 8, H = 6, lo = [5, 7, 9, 11, 13, 16, 20][level], hi = [10, 14, 18, 24, 30, 36, 44][level];
        for (var tries = 0; tries < 400; tries++) {
            var hs = {}, vs = {}, k = 1 + level + ri(r, 0, 1), boxes = [[0, 0, W, H]];
            for (var i = 0; i < k; i++) { var x1 = ri(r, 0, W - 2), y1 = ri(r, 0, H - 2); boxes.push([x1, y1, ri(r, x1 + 1, Math.min(W, x1 + 5)), ri(r, y1 + 1, Math.min(H, y1 + 4))]); }
            boxes.forEach(function (b) {
                for (var x = b[0]; x < b[2]; x++) { hs[x + ',' + b[1]] = 1; hs[x + ',' + b[3]] = 1; }
                for (var y = b[1]; y < b[3]; y++) { vs[b[0] + ',' + y] = 1; vs[b[2] + ',' + y] = 1; }
            });
            var ans = rectsIn(hs, vs, W, H);
            if (ans.length >= lo && ans.length <= hi) return { mode: 'rect', W: W, H: H, hs: hs, vs: vs, ans: ans, n: ans.length };
        }
        return rectPuzzle(Math.max(0, level - 1), r);
    }
    // ---- 🧊 cubes: a staircase height map (back corner tallest, never taller toward you) so every column's top is in sight --------
    function cubePuzzle(level, r) {
        var n = level < 2 ? 3 : level < 5 ? 4 : 5, lo = [4, 6, 8, 11, 14, 18, 22][level], hi = [9, 12, 16, 20, 26, 32, 40][level];
        for (var tries = 0; tries < 400; tries++) {
            var h = [], sum = 0;
            for (var y = 0; y < n; y++) {
                h.push([]);
                for (var c = 0; c < n; c++) {
                    var cap = y === 0 && c === 0 ? ri(r, 2, 4) : Math.min(y ? h[y - 1][c] : 9, c ? h[y][c - 1] : 9);
                    var v = y === 0 && c === 0 ? cap : ri(r, Math.max(0, cap - 2), cap); h[y].push(v); sum += v;
                }
            }
            if (sum >= lo && sum <= hi && h[n - 1][n - 1] === 0) return { mode: 'cube', n: n, h: h, n2: sum };
        }
        return cubePuzzle(Math.max(0, level - 1), r);
    }
    function count(p) { return p.mode === 'rect' ? p.n : p.n2; }
    function turn(h) { return h[0].map(function (x, c) { return h.map(function (row) { return row[c]; }); }); }   // the other side: still a staircase
    /** one question of a room: the same picture on every phone and at the referee */
    function picture(mode, level, seed) {
        var r = seeded(seed), p = mode === 'rect' ? rectPuzzle(level, r) : cubePuzzle(level, r);
        if (p.mode === 'cube' && r() < 0.5) p.h = turn(p.h);
        p.flip = p.mode === 'rect' && r() < 0.5; p.look = ri(r, 0, LOOKS - 1);
        return p;
    }
    /** solo scoring, used by the room too: a right answer = 100 + 5 a second left */
    function points(right, left) { return right ? 100 + Math.max(0, left) * 5 : 0; }
    return { Q: Q, SEC: SEC, LV: LV, LOOKS: LOOKS, seeded: seeded, rectsIn: rectsIn, rectPuzzle: rectPuzzle, cubePuzzle: cubePuzzle, count: count, turn: turn, picture: picture, points: points };
});
