/* V101.457 📱 iPad round A (owner 2026-12-04: "ขยายหน้าเกม ขยายปุ่ม และแก้ฟอนต์ที่ส่วนกลางใน PR เดียว"): on a tablet-size touch
   screen every game popup is the same phone column, scaled up with CSS zoom (game-tablet.css) — as large as fits: at most 88 % of the
   screen width, the game's tallest screen (table G) still fits the height, between 1 and 1.8×. This file only computes the factor per popup and writes it as CSS variables on <html>; the CSS uses them only inside the same
   media query, so phones (< 700 px or < 600 px tall) and mouse PCs never read them. Docs: docs/features/ipad.md. */
(function () {
    'use strict';
    var Q = '(min-width: 700px) and (min-height: 600px) and (pointer: coarse)';
    // popup id: [phone-column width px, the tallest screen inside the popup in its own px with the 44 px header — lobby, ❓ tour,
    // play, end, 🌐 room; WebKit, 6 iPad sizes, 2026-12-04]. 🥣 Cereal: lobby / play only — its end screen (777) already scrolls on
    // an iPad on its side today, counting it would leave Cereal at 1× there.
    var G = {
        cerealModal: [560, 680], wolfModal: [430, 580], countModal: [400, 705], bwModal: [440, 480], snModal: [420, 505],
        r13Modal: [440, 535], spModal: [440, 712], mmModal: [440, 700], sbModal: [440, 556], llModal: [440, 565],
        bgrModal: [440, 760], hrModal: [440, 675], escModal: [440, 745], ptModal: [440, 610], sgModal: [440, 720]
    };
    // V101.492 🎲 House Rule 515 → 675: its play screen now shows the 💡 Rules panel open (docs/features/house-rule.md rule 28); measured in Chromium.
    // V101.540 ♟ Blind Grid 740 → 760 (771 measured; the 3 % slack covers it, and 760 keeps ×1.01 on an 820 px tall screen): the goal line under the header and the bigger Lock row (docs/features/blind-grid.md); measured in Chromium (771 in both ไทย and English).
    var MAX = 1.8, W_SHARE = 0.88, H_PAD = 24, H_SLACK = 1.03;
    function zoomFor(id, vw, vh) {
        var g = G[id]; if (!g) return 1;
        var z = Math.min(MAX, W_SHARE * vw / g[0], (vh - H_PAD) / (g[1] * H_SLACK));
        return Math.max(1, Math.floor(z * 100) / 100);
    }
    var mq = window.matchMedia ? window.matchMedia(Q) : null;
    function fit() {
        var de = document.documentElement, on = !!(mq && mq.matches), vw = de.clientWidth || window.innerWidth, vh = window.innerHeight;
        Object.keys(G).forEach(function (id) {
            if (!on) { de.style.removeProperty('--gz-' + id); de.style.removeProperty('--gvh-' + id); return; }   // a phone / PC: nothing written
            var z = zoomFor(id, vw, vh);
            de.style.setProperty('--gz-' + id, String(z));
            de.style.setProperty('--gvh-' + id, ((vh - 16) / z).toFixed(1) + 'px');   // the popup's max height (screen − 16 px) in its own zoomed px
        });
    }
    var t = 0;
    function later() { clearTimeout(t); t = setTimeout(fit, 60); }
    window.addEventListener('resize', later);
    window.addEventListener('orientationchange', later);
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', fit); else if (mq.addListener) mq.addListener(fit); }
    fit();
    window.GameTablet = { fit: fit, zoomFor: zoomFor, query: Q, games: G };
})();
