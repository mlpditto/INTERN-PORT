/* V101.407 🪞 Memory Fracture · the 🖼 Art scenes (owner 2026-11-30: "อยากเพิ่มหมวดภาพที่มีชื่อเสียงด้วยที่หมดลิขสิทธิ์ไปแล้ว" → three formats were
   drawn (mock-art/), the owner liked all three and picked one a round, by difficulty: A the gallery wall → C old pharmacy jars →
   B one painting cut into tiles). Pure, like spot-scene.js: a kind + a level + a seed make the same scene and the same changes
   anywhere, in the same shape ({ cols, rows, orig, changed, diffs: [{ kind, cells, say }] }), so SpotScene.score judges it.
   • 'wall'  famous paintings in frames, artist + date under each. Changes: 🔀 two swap · ↔ mirrored (only works that are clearly
     not symmetric) · 🖼 the frame gold ↔ dark · 🏷 the date on the label · 🎨 colours shifted · ⚫ black & white · 🔍 zoomed in ·
     🌗 darker · 🔄 another work by the same painter (one not on the wall; its own real label).
   • 'jars'  pharmacy jars (albarelli, 1400s–1800s) on the shelf, the date on a tag. Changes: 🔀 · 🔄 a different jar · 🏷 the date ·
     🎨 · ⚫ · 🔍 · 🌗. Twin jars never swap with each other.
   V101.417 (owner 2026-12-01) a painting or a jar never disappears or appears any more (➖ gone / ➕ added are out): it stays and
   LOOKS different (SVG filters + a closer crop in the draw; see LOOK).
   • 'tiles' one painting cut into a grid. Changes: 🎨 a tile in negative · 🔃 a tile upside down · ↔ a tile mirrored · 🔀 two tiles
     swap — only on tiles where it shows (TILE below: measured once from the pictures by tools/art-stats in the agent workspace).
   Pictures: public/spot-art/*.jpg, small copies of The Metropolitan Museum of Art's Open Access images (public domain, CC0);
   the object numbers are in docs/features/spot.md. window.SpotArt; module.exports for node. */
(function (root) {
    'use strict';
    var DIR = 'spot-art/', ORDER = ['wall', 'jars', 'tiles'], ICON = { wall: '🖼', jars: '🏺', tiles: '🧩' };
    // file · artist on the label · title · date as the museum gives it · width · height · mirror shows (1) or the picture is near symmetric (0)
    var ART = [
        ['vermeer', 'Vermeer', 'Young Woman with a Water Pitcher', 'c. 1662', 520, 584, 1], ['wave', 'Hokusai', 'The Great Wave', 'c. 1830–32', 520, 350, 1],
        ['vangogh', 'Van Gogh', 'Self-Portrait with a Straw Hat', '1887', 502, 626, 1], ['harvest', 'Bruegel', 'The Harvesters', '1565', 520, 384, 1],
        ['degas', 'Degas', 'The Dance Class', '1874', 520, 560, 1], ['rembrandt', 'Rembrandt', 'Self-Portrait', '1660', 515, 626, 0],
        ['wheat', 'Van Gogh', 'Wheat Field with Cypresses', '1889', 520, 414, 1], ['klimt', 'Klimt', 'Mäda Primavesi', '1912–13', 463, 624, 0],
        ['socrates', 'David', 'The Death of Socrates', '1787', 520, 346, 1], ['toledo', 'El Greco', 'View of Toledo', 'c. 1599–1600', 520, 586, 0],
        ['cezanne', 'Cézanne', 'The Card Players', '1890–92', 520, 414, 0], ['irises', 'Van Gogh', 'Irises', '1890', 520, 412, 0],
        ['delaware', 'Leutze', 'Washington Crossing the Delaware', '1851', 520, 304, 1], ['cypress', 'Van Gogh', 'Cypresses', '1889', 495, 624, 1],
        ['memling', 'Memling', 'The Annunciation', '1480–89', 456, 624, 1], ['seurat', 'Seurat', 'Circus Sideshow', '1887–88', 520, 348, 0]
    ];
    // file · date on the tag · width · height · twin (jars that look alike: they never swap with each other)
    var JARS = [
        ['jar1', 'c. 1500–10', 232, 300, 0], ['jar2', '1573', 226, 300, 0], ['jar3', '1475–1500', 232, 300, 1], ['jar4', '1475–1500', 232, 300, 1],
        ['jar5', 'c. 1545', 230, 300, 2], ['jar6', 'c. 1542', 228, 300, 2], ['jar7', '1530–60', 224, 300, 3], ['jar8', '1530–60', 232, 300, 3],
        ['jar9', 'c. 1505–10', 224, 300, 0], ['jar10', 'c. 1500', 228, 300, 0], ['jar11', '1480–1500', 268, 300, 0], ['jar12', '1500–20', 262, 300, 0],
        ['jar13', '1543', 230, 300, 0], ['jar14', '18th–19th c.', 226, 300, 0], ['jar15', '1400–50', 226, 300, 0], ['jar16', '1400s', 226, 300, 0]
    ];
    // tiles: which tiles show a mirror / a half-turn, and each tile's mean colour (rrggbb…), per work and grid
    var TILE = {"vermeer":{"3x4":{"flip":[0,3,4,6,7,8,9],"turn":[0,1,3,4,5,6,7,8,9,11],"mean":"7a705e7774674f412c6965595e63625c554657554a343939484d473d392f292123342520"},"4x5":{"flip":[0,2,4,6,8,9,10,12,13,14,15],"turn":[0,1,2,4,6,7,8,9,10,12,13,14,15],"mean":"766a57867e6e645d4e4e402d6863577d796c56574f5246325c594f60625e4e55526464584f4a3b2e373f3d3932353937463e2e212229291b1b31211e"},"5x6":{"flip":[0,3,5,7,8,10,11,12,13,15,16,17,18,19,21,22,24],"turn":[0,1,2,3,4,5,7,8,10,11,12,13,14,15,16,17,18,19,21,22,23,24,29],"mean":"71634f918674747062584d3a4d3f2d5f5b4f8781706868625e544153432c615c5277766c545d5f5559555d5a4e535147616057383d3c4a4d4548504b474131313a402925293c38313d362f4a413027282b291f1f2d1c1b32231e"}},"vangogh":{"3x4":{"flip":[0,1,2,3,4,5,6,7,8,9,10,11],"turn":[0,1,2,3,4,5,6,7,8,9,10,11],"mean":"ae8c6cc5a44eb79568ae9162c8a363c49d49927d6cbe9963b79779786b57958872888376"},"4x5":{"flip":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"mean":"a8866cb89864c3a356b28e6fb0925ac39c53c49c45c6a148a78d77bc9666d1ab68c098667e6c5e9b8768b6a484af967b786952887b659289757e7970"},"5x6":{"flip":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29],"mean":"a6866cb28f6fc2a154ba9b6ab28d6dae905cc19e53c8a13cd1aa3cc19d58a68c6fb2916dd0ad72c39b5cc39e4aa389739d8369c8974fc4a371bd9274706051807565b7a68ea59d8ba6947b78654c8079649180688c877577726d"}},"klimt":{"3x4":{"flip":[1,6,8,9,11],"turn":[1,3,4,6,8,9,10,11],"mean":"a587a39583929b7d93ac90a9b5afb5a1869eb2b2a8c0bfbcb1b2a5b7aba0b5aca4aea69b"},"4x5":{"flip":[1,2,5,6,8,9,10,11,12,15,16,19],"turn":[1,2,5,6,8,9,10,11,12,15,16,17,18,19],"mean":"a588a09a8198937b90997d92a987a8b0a1aca894a3a2849da99ea2bab5bab8b2b7a09a9ab6b3a7c1beb9bab8b4b3b0a5b6a89cb6ada5b2aaa2b6ab9f"},"5x6":{"flip":[2,5,6,7,8,11,13,15,16,18,19,20,23,24,25,29],"turn":[0,2,3,5,6,7,10,11,13,15,16,18,19,20,23,24,25,26,27,28,29],"mean":"a4889da285a38e7e87977995997d91a686a5ab90aea49c96a382a1a0849aaa91a6b099b1c1c1bea590a9a38c9ea8a89db8bbb5c4c2c0b5b7b1a6aa9cbab4a7c3bcb4c0bcb6b4b0a9b8b1a4aea095b6aca3b0a49bada69db2a69a"}},"degas":{"3x4":{"flip":[1,3,4,5,6,8,9],"turn":[0,1,2,3,4,5,6,7,8,9,11],"mean":"4b5640535a4451544053513b68604b675c484c46376e695859503d3c31245a4d385d513a"},"4x5":{"flip":[1,4,5,6,7,8,9,10,11,12,13,15,16],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,15,16,17,19],"mean":"48533e4d5641565d4650523e5359424f463264664d574d3b534e3b6e654f78725d655c46332b206b685a655b464e4635382e225444315c4f385e513a"},"5x6":{"flip":[5,6,7,8,9,10,11,12,13,14,15,16,19,25,26],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,19,21,24,25,26,29],"mean":"46503b49543e505842585b4552523e525c46525339585a445e664f4d48385955424d402b716a5579725c64574339312474725c74705f675c45564e3c291f155f594a635c495f553f5047353a31254a3b2b5b4d3760523960533b"}},"cypress":{"3x4":{"flip":[0,1,2,3,4,5,6,7,8,9,10,11],"turn":[0,1,2,3,4,5,6,7,8,9,10,11],"mean":"79957c475e447fa08a51654a47593cc1c0a84d523845523986938b6361395d6240686e40"},"4x5":{"flip":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"mean":"7f98804c5d3b618a76709a8565866b3e4b2c71866ec6bfa2545b3f3c462774846cb7b6a6575d3c39412b5a6e5f6c8176645f3965653f686f446c703b"},"5x6":{"flip":[0,1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29],"mean":"80947d647b5e465b3e689987668f7b78a087415438334327aebea3b8b69a5a6d503c4627374629a6bea8beb7a16062493a3f243c492b989e9187908e5e643d4b50323543316a836a6679665a553363623b6d6e446668396c6a35"}},"memling":{"3x4":{"flip":[0,1,2,3,4,5,6,7,8,9,10,11],"turn":[0,1,2,3,4,5,6,7,8,9,10,11],"mean":"34271b5d32214d1f144d3d3161442e5c493b54362445433f706c5954402d6964505a513d"},"4x5":{"flip":[0,1,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"mean":"2e24195238254f170e48201541372d644a32673625503124503a2d5a4c3b5d5e5459524456301a5e4c3e59615a5e55414f3d2c6a5f4875715b544731"},"5x6":{"flip":[0,1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,28,29],"turn":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29],"mean":"271e1445322050251755180e3e2015322b235b4834683b2874372344251a473732654c345d402a5e5c51605242452d1c55433259514d657067594c39542f1c6140295d605a6a776f59493142372a665841695e456f69534f412b"}}};
    /* V101.417 how a picture may LOOK different (owner 2026-12-01: nothing disappears or appears any more): the filters of the draw,
       and the pictures where one would hardly show — measured once from the files (mean colour strength / brightness): PALE has
       almost no colour (🎨 / ⚫ would not show), DIM is already very dark (🌗 would not show). A 🔍 crop is 1.6× around FOCUS
       (portraits a little above the middle, where the face is). */
    var LOOK = { hue: '🎨', gray: '⚫', zoom: '🔍', dark: '🌗' }, LOOKSAY = { hue: 'colours shifted', gray: 'black & white', zoom: 'zoomed in', dark: 'darker' };
    var PALE = { jar14: 1, jar16: 1 }, DIM = { rembrandt: 1, socrates: 1 }, ZOOM = 1.6;
    var FOCUS = { vermeer: [.5, .3], vangogh: [.5, .4], rembrandt: [.5, .38], klimt: [.5, .3], degas: [.6, .55], cypress: [.5, .45], memling: [.5, .45], toledo: [.5, .45] };
    var LEVELS = {
        wall: { 1: { cols: 3, rows: 3, items: 8, diffs: 4, kinds: ['swap', 'flip', 'frame', 'hue', 'gray'] },
            2: { cols: 4, rows: 3, items: 11, diffs: 6, kinds: ['swap', 'flip', 'frame', 'year', 'hue', 'gray', 'zoom', 'sibling'] },
            3: { cols: 4, rows: 4, items: 14, diffs: 8, kinds: ['swap', 'flip', 'flip', 'frame', 'year', 'year', 'zoom', 'dark', 'sibling', 'gray'] } },
        jars: { 1: { cols: 3, rows: 3, items: 8, diffs: 4, kinds: ['swap', 'other', 'hue', 'gray'] },
            2: { cols: 4, rows: 3, items: 11, diffs: 6, kinds: ['swap', 'other', 'year', 'hue', 'gray', 'zoom'] },
            3: { cols: 4, rows: 4, items: 14, diffs: 8, kinds: ['swap', 'other', 'year', 'year', 'hue', 'gray', 'zoom', 'dark'] } },
        tiles: { 1: { cols: 3, rows: 4, diffs: 4, kinds: ['neg', 'turn', 'swap'] },
            2: { cols: 4, rows: 5, diffs: 6, kinds: ['neg', 'turn', 'swap', 'flip'] },
            3: { cols: 5, rows: 6, diffs: 8, kinds: ['neg', 'turn', 'swap', 'swap', 'flip', 'flip'] } }
    };
    function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function clone(x) { return JSON.parse(JSON.stringify(x)); }
    function range(n) { return Array.from({ length: n }, function (x, i) { return i; }); }
    /** who painted it, as the list says it: the artist, and the title too when the wall may hold several by the same hand */
    function who(a) { var w = ART[a], many = ART.filter(function (x) { return x[1] === w[1]; }).length > 1; return w[1] + (many ? ' (' + w[2] + ')' : ''); }
    /** the other works by the painter of work a that are not in `have` (for 🔄) */
    function sib(a, have) { return range(ART.length).filter(function (i) { return i !== a && ART[i][1] === ART[a][1] && have.indexOf(i) < 0; }); }
    /** would the look change fx show on this picture? */
    function shows(fx, file) { return !((fx === 'hue' || fx === 'gray') && PALE[file]) && !(fx === 'dark' && DIM[file]); }
    /** a date that is close but wrong: the last two digits swapped, or ten / twenty years off */
    function wrongYear(label, r) {
        var m = /\d{4}/.exec(label); if (!m) return null;
        var n = +m[0], sw = Math.floor(n / 100) * 100 + (n % 10) * 10 + Math.floor(n % 100 / 10), c = [n + 10, n - 10, n + 20, n - 20];
        if (sw !== n && Math.abs(sw - n) <= 60) c.push(sw, sw);
        return label.replace(m[0], String(c[Math.floor(r() * c.length)]));
    }

    function makeGrid(kind, level, seed) {   // 'wall' and 'jars': things in the slots of a grid, some slots empty
        var L = LEVELS[kind][level] || LEVELS[kind][1], r = rng(seed), N = L.cols * L.rows, wall = kind === 'wall', SRC = wall ? ART : JARS;
        var cells = shuffle(range(N), r), pick = shuffle(range(SRC.length), r).slice(0, L.items), slots = range(N).map(function () { return null; });
        pick.forEach(function (a, j) { slots[cells[j]] = wall ? { a: a, flip: false, frame: r() < .7 ? 0 : 1, year: SRC[a][3] } : { a: a, year: SRC[a][1] }; });
        var orig = clone(slots), ch = clone(slots), used = {}, diffs = [];
        var name = function (s) { return wall ? who(s.a) : 'the ' + SRC[s.a][1] + ' jar'; };
        var free = function (want) { return shuffle(range(N), r).filter(function (i) { return !used[i] && (want === 'empty' ? !orig[i] : !!orig[i]); }); };
        var spare = function () { var have = orig.concat(ch).filter(Boolean).map(function (s) { return s.a; }); return shuffle(range(SRC.length).filter(function (i) { return have.indexOf(i) < 0; }), r)[0]; };
        var fresh = function (a) { return wall ? { a: a, flip: false, frame: 0, year: SRC[a][3] } : { a: a, year: SRC[a][1] }; };
        var TRY = { swap: function () {
            var f = free(), a = f[0], b = f.filter(function (i) { return i !== a && ch[a] && (wall || !SRC[ch[i].a][4] || SRC[ch[i].a][4] !== SRC[ch[a].a][4]); })[0];
            if (a == null || b == null) return null; var t = ch[a]; ch[a] = ch[b]; ch[b] = t; return { cells: [a, b], say: '🔀 ' + name(ch[b]) + ' ⇄ ' + name(ch[a]) };
        }, sibling: function () {   // 🔄 wall: another work by the same painter that is not on the wall; its own real label (artist + date)
            if (!wall) return null;
            var have = orig.concat(ch).filter(Boolean).map(function (s) { return s.a; });
            var c = free().filter(function (i) { return sib(ch[i].a, have).length; })[0]; if (c == null) return null;
            var s = ch[c], was = s.a, to = shuffle(sib(was, have), r)[0]; s.a = to; s.year = SRC[to][3];
            return { cells: [c], say: '🔄 another painting by ' + SRC[to][1] + ': ' + SRC[was][2] + ' → ' + SRC[to][2] };
        }, other: function () {
            var c = free()[0], a = spare(); if (c == null || a == null) return null; var was = ch[c]; ch[c] = fresh(a); return { cells: [c], say: '🔄 ' + name(was) + ' → ' + name(ch[c]) };
        }, flip: function () {
            var c = free().filter(function (i) { return SRC[ch[i].a][6]; })[0]; if (c == null) return null; ch[c].flip = true; return { cells: [c], say: '↔ ' + name(ch[c]) + ' mirrored' };
        }, frame: function () {
            var c = free()[0]; if (c == null) return null; var s = ch[c]; s.frame = s.frame ? 0 : 1; return { cells: [c], say: '🖼 ' + name(s) + ': frame ' + (s.frame ? 'gold → dark' : 'dark → gold') };
        }, year: function () {
            var c = free().filter(function (i) { return /\d{4}/.test(ch[i].year); })[0]; if (c == null) return null;
            var s = ch[c], was = s.year, to = wrongYear(was, r); if (!to || to === was) return null; s.year = to; return { cells: [c], say: '🏷 ' + (wall ? who(s.a) : 'a jar') + ': ' + was + ' → ' + to };
        } };
        Object.keys(LOOK).forEach(function (fx) {   // 🎨 ⚫ 🔍 🌗: the same picture in the same place, it only looks different
            TRY[fx] = function () {
                var c = free().filter(function (i) { return shows(fx, SRC[ch[i].a][0]); })[0]; if (c == null) return null;
                ch[c].fx = fx; return { cells: [c], say: LOOK[fx] + ' ' + name(ch[c]) + ': ' + LOOKSAY[fx] };
            };
        });
        for (var guard = 0; diffs.length < L.diffs && guard < 300; guard++) {
            var kd = L.kinds[Math.floor(r() * L.kinds.length)];
            if (guard > 80) kd = L.kinds[guard % L.kinds.length];   // go round the allowed changes until the count is reached
            var d = TRY[kd](); if (!d) continue;
            d.cells.forEach(function (c) { used[c] = 1; }); d.kind = kd; diffs.push(d);
        }
        return { kind: kind, level: level, cols: L.cols, rows: L.rows, orig: orig, changed: ch, diffs: diffs };
    }
    function makeTiles(level, seed) {   // one painting cut into cols × rows tiles; a tile = { s: the tile it shows, fx }
        var L = LEVELS.tiles[level] || LEVELS.tiles[1], r = rng(seed), N = L.cols * L.rows, keys = Object.keys(TILE), key = keys[Math.floor(r() * keys.length)];
        var a = ART.map(function (x) { return x[0]; }).indexOf(key), T = TILE[key][L.cols + 'x' + L.rows], used = {}, diffs = [];
        var orig = range(N).map(function (i) { return { s: i, fx: '' }; }), ch = clone(orig);
        var col = function (i) { return [0, 2, 4].map(function (o) { return parseInt(T.mean.substr(i * 6 + o, 2), 16); }); };
        var far = function (i, j) { var x = col(i), y = col(j); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) > 90; };
        var free = function (ok) { return shuffle(range(N), r).filter(function (i) { return !used[i] && (!ok || ok.indexOf(i) >= 0); }); };
        var at = function (i) { return 'row ' + (Math.floor(i / L.cols) + 1) + ', tile ' + (i % L.cols + 1); };
        var TRY = { neg: function () {
            var c = free()[0]; if (c == null) return null; ch[c].fx = 'neg'; return { cells: [c], say: '🎨 ' + at(c) + ': in negative' };
        }, turn: function () {
            var c = free(T.turn)[0]; if (c == null) return null; ch[c].fx = 'turn'; return { cells: [c], say: '🔃 ' + at(c) + ': upside down' };
        }, flip: function () {
            var c = free(T.flip)[0]; if (c == null) return null; ch[c].fx = 'flip'; return { cells: [c], say: '↔ ' + at(c) + ': mirrored' };
        }, swap: function () {
            var f = free(), x = f[0], y = f.filter(function (i) { return i !== x && far(i, x); })[0];
            if (x == null || y == null) return null; var t = ch[x].s; ch[x].s = ch[y].s; ch[y].s = t; return { cells: [x, y], say: '🔀 ' + at(x) + ' ⇄ ' + at(y) };
        } };
        for (var guard = 0; diffs.length < L.diffs && guard < 300; guard++) {
            var kd = guard > 80 ? 'neg' : L.kinds[Math.floor(r() * L.kinds.length)], d = TRY[kd](); if (!d) continue;
            d.cells.forEach(function (c) { used[c] = 1; }); d.kind = kd; diffs.push(d);
        }
        return { kind: 'tiles', level: level, cols: L.cols, rows: L.rows, work: a, orig: orig, changed: ch, diffs: diffs };
    }
    /** the scene of one round: kind 'wall' | 'jars' | 'tiles' */
    function make(kind, level, seed) { return kind === 'tiles' ? makeTiles(level, seed) : makeGrid(kind === 'jars' ? 'jars' : 'wall', level, seed); }
    /** the pictures a scene shows (to load before the clock starts) */
    function images(sc) {
        if (sc.kind === 'tiles') return [DIR + ART[sc.work][0] + '.jpg'];
        var SRC = sc.kind === 'wall' ? ART : JARS, seen = {};
        sc.orig.concat(sc.changed).forEach(function (s) { if (s) seen[SRC[s.a][0]] = 1; });
        return Object.keys(seen).map(function (k) { return DIR + k + '.jpg'; });
    }

    // ---- drawing: one SVG, a .sp-cell per slot (the game taps those), the marks on top ----------------------------------------
    var W = 300;
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
    function T(x, y, t, s, w, f) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + s + '" font-weight="' + (w || 800) + '" fill="' + (f || '#3b2f1c') + '" text-anchor="middle">' + esc(t) + '</text>'; }
    function R(x, y, w, h, f, rx, extra) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + (rx || 0) + '" fill="' + f + '"' + (extra || '') + '/>'; }
    function pic(file, iw, ih, x, y, w, h, flip, fx) {   // the picture, cropped to fill the box; fx: a look change (🎨 ⚫ 🔍 🌗)
        var vb = '0 0 ' + iw + ' ' + ih;
        if (fx === 'zoom') {   // 🔍 a closer crop: a smaller window of the picture, still filling the same box (the nested svg clips it)
            var f = FOCUS[file] || [.5, .5], vw = iw / ZOOM, vh = ih / ZOOM, vx = Math.min(iw - vw, Math.max(0, f[0] * iw - vw / 2)), vy = Math.min(ih - vh, Math.max(0, f[1] * ih - vh / 2));
            vb = vx.toFixed(1) + ' ' + vy.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1);
        }
        var s = '<svg x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice"><image href="' + DIR + file + '.jpg" width="' + iw + '" height="' + ih + '"/></svg>';
        if (fx && fx !== 'zoom') s = '<g filter="url(#spa-' + fx + ')">' + s + '</g>';
        return flip ? '<g transform="translate(' + (2 * x + w).toFixed(1) + ',0) scale(-1,1)">' + s + '</g>' : s;
    }
    /** the box of slot k: [x, y, w, h] */
    function box(sc, k) {
        var c = k % sc.cols, row = Math.floor(k / sc.cols), cw, ch;
        if (sc.kind === 'tiles') { var a = ART[sc.work], H = W * a[5] / a[4]; cw = W / sc.cols; ch = H / sc.rows; return [5 + c * cw, 5 + row * ch, cw, ch]; }
        cw = (W - 12) / sc.cols; ch = sc.kind === 'wall' ? (cw - 8) * 1.12 + 26 : (cw - 16) * 1.3 + 30;
        return [6 + c * cw, 6 + row * ch, cw, ch];
    }
    function height(sc) { if (sc.kind === 'tiles') { var a = ART[sc.work]; return W * a[5] / a[4] + 10 + 16; } return box(sc, sc.cols * sc.rows - 1)[1] + box(sc, 0)[3] + 6; }
    function draw(sc, which, marks) {
        var slots = which === 'changed' ? sc.changed : sc.orig, tiles = sc.kind === 'tiles', WW = tiles ? W + 10 : W, H = height(sc);
        var s = '<svg viewBox="0 0 ' + WW + ' ' + H.toFixed(1) + '" class="sp-shelf sp-art" role="img" aria-label="' + (tiles ? 'A painting in tiles' : sc.kind === 'wall' ? 'Gallery wall' : 'Pharmacy jars') + '">'
            + '<defs><filter id="spa-neg" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0"/></filter>'
            + (tiles ? '' : '<filter id="spa-hue" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="150"/></filter>'   // V101.417 🎨 ⚫ 🌗
                + '<filter id="spa-gray" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/></filter>'
                + '<filter id="spa-dark" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope=".6"/><feFuncG type="linear" slope=".6"/><feFuncB type="linear" slope=".6"/></feComponentTransfer></filter>')
            + '</defs>';
        if (tiles) {
            var a = ART[sc.work], PH = W * a[5] / a[4];
            s += R(0, 0, W + 10, PH + 10, '#8a6a2f', 4) + R(3.5, 3.5, W + 3, PH + 3, 'none', 1, ' stroke="#d9b65f" stroke-width="1"');
            slots.forEach(function (t, i) {
                var b = box(sc, i), sx = (t.s % sc.cols) * a[4] / sc.cols, sy = Math.floor(t.s / sc.cols) * a[5] / sc.rows, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
                var im = '<svg x="' + b[0].toFixed(2) + '" y="' + b[1].toFixed(2) + '" width="' + b[2].toFixed(2) + '" height="' + b[3].toFixed(2) + '" viewBox="' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' ' + (a[4] / sc.cols).toFixed(1) + ' ' + (a[5] / sc.rows).toFixed(1) + '" preserveAspectRatio="none"><image href="' + DIR + a[0] + '.jpg" width="' + a[4] + '" height="' + a[5] + '"/></svg>';
                if (t.fx === 'flip') im = '<g transform="translate(' + (2 * cx).toFixed(2) + ',0) scale(-1,1)">' + im + '</g>';
                if (t.fx === 'turn') im = '<g transform="rotate(180 ' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ')">' + im + '</g>';
                if (t.fx === 'neg') im = '<g filter="url(#spa-neg)">' + im + '</g>';
                s += '<g class="sp-cell" data-k="' + i + '">' + im + R(b[0], b[1], b[2], b[3], 'transparent', 0, ' stroke="#fff" stroke-opacity=".45" stroke-width=".6"') + '</g>';
            });
            s += T((W + 10) / 2, PH + 22, a[1] + ' · ' + a[2] + ' · ' + a[3], 8.5, 800, '#475569');
        } else if (sc.kind === 'wall') {
            s += R(0, 0, W, H, '#e9dfc9', 10);
            slots.forEach(function (it, i) {
                var b = box(sc, i), fw = b[2] - 8, fh = fw * 1.12, x = b[0] + 4, y = b[1] + 2, fs = Math.min(7.5, b[2] / 10.5);
                s += '<g class="sp-cell" data-k="' + i + '">' + R(b[0], b[1], b[2], b[3], 'transparent');
                if (it) {
                    var w = ART[it.a];
                    s += R(x + 1, y + 2, fw, fh, '#00000033', 2) + R(x, y, fw, fh, it.frame ? '#3b2a1a' : '#8a6a2f', 2) + pic(w[0], w[4], w[5], x + 4, y + 4, fw - 8, fh - 8, it.flip, it.fx)
                        + R(x + 2.5, y + 2.5, fw - 5, fh - 5, 'none', 1, ' stroke="' + (it.frame ? '#7a5a34' : '#e3c36a') + '" stroke-width="1"')
                        + R(x + 1, y + fh + 2.5, fw - 2, 19, '#f7efdc', 2) + T(x + fw / 2, y + fh + 10.5, w[1], fs.toFixed(1), 900) + T(x + fw / 2, y + fh + 18.5, it.year, (fs - .6).toFixed(1), 700, '#6b5a3a');
                }
                s += '</g>';
            });
        } else {
            s += R(0, 0, W, H, '#e7dcc7', 10);
            for (var row = 0; row < sc.rows; row++) { var b0 = box(sc, row * sc.cols); s += R(4, b0[1] + (b0[2] - 16) * 1.3 + 5, W - 8, 6, '#a16207', 2); }
            slots.forEach(function (it, i) {
                var b = box(sc, i), iw = b[2] - 16, ih = iw * 1.3, x = b[0] + 8, y = b[1] + 4;
                s += '<g class="sp-cell" data-k="' + i + '">' + R(b[0], b[1], b[2], b[3], 'transparent');
                if (it) {
                    var j = JARS[it.a], tw = Math.min(b[2] - 4, 16 + it.year.length * 4.4);
                    s += pic(j[0], j[2], j[3], x, y, iw, ih, false, it.fx) + R(x, y, iw, ih, 'none', 2, ' stroke="#00000055" stroke-width=".8"')
                        + R(b[0] + b[2] / 2 - tw / 2, y + ih + 13, tw, 12, '#fffaf0', 2, ' stroke="#c8b68a" stroke-width=".6"') + T(b[0] + b[2] / 2, y + ih + 21.8, it.year, Math.min(7.5, b[2] / 9.5).toFixed(1), 800);
                }
                s += '</g>';
            });
        }
        s += '<g pointer-events="none">';   // the marks never catch a tap: tapping a marked slot again reaches the slot (undo)
        (marks || []).forEach(function (m) {
            var b = box(sc, m.k), x = b[0] + 1.5, y = b[1] + 1.5, w = b[2] - 3, h = b[3] - 3, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, n = Math.min(11, b[2] / 3.2);
            if (m.t === 'tap') s += R(x, y, w, h, '#f59e0b33', 5, ' stroke="#f59e0b" stroke-width="3"');
            else if (m.t === 'ok') s += R(x, y, w, h, 'none', 5, ' stroke="#16a34a" stroke-width="3.5"');
            else if (m.t === 'miss') s += R(x, y, w, h, 'none', 5, ' stroke="#7c3aed" stroke-width="2.5" stroke-dasharray="6 4"');
            else s += '<path d="M' + (cx - n).toFixed(1) + ' ' + (cy - n).toFixed(1) + 'l' + (2 * n).toFixed(1) + ' ' + (2 * n).toFixed(1) + 'M' + (cx + n).toFixed(1) + ' ' + (cy - n).toFixed(1) + 'l' + (-2 * n).toFixed(1) + ' ' + (2 * n).toFixed(1) + '" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>';
        });
        return s + '</g></svg>';
    }

    var api = { make: make, draw: draw, images: images, wrongYear: wrongYear, ORDER: ORDER, ICON: ICON, LEVELS: LEVELS, ART: ART, JARS: JARS, TILE: TILE, DIR: DIR, PALE: PALE, DIM: DIM };
    if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SpotArt = api;
})(this);
