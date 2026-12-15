/* V101.564 Line icons that move once — see icon-motion.css.
 * A tap on one of the eight buttons, or a mission / work tab turning active
 * (switchMissionTab / switchWorkTab / a deep link), plays the icon's move one time.
 * Only a class on the <svg> changes: ids, handlers, titles and badges stay as they were.
 * Reduced motion: the CSS turns every move off, so the class does nothing there. */
(function () {
    'use strict';
    var IDS = ['mtab-quiz', 'mtab-reflection', 'mtab-explore', 'wtab-analytics', 'wtab-history', 'u-schedule-chip', 'u-info-btn', 'fw-btn'];
    var TABS = { 'mtab-quiz': 1, 'mtab-reflection': 1, 'mtab-explore': 1, 'wtab-analytics': 1, 'wtab-history': 1 };

    function play(btn) {
        var svg = btn && btn.querySelector('svg.lc');
        if (!svg) return;
        svg.classList.remove('lc-play');
        void svg.getBoundingClientRect();   // restart the move when it is tapped again
        svg.classList.add('lc-play');
        clearTimeout(svg._lcT);
        svg._lcT = setTimeout(function () { svg.classList.remove('lc-play'); }, 1500);
    }

    function init() {
        IDS.forEach(function (id) {
            var btn = document.getElementById(id);
            if (!btn || btn._lcBound) return;
            btn._lcBound = true;
            btn.addEventListener('click', function () { play(btn); });
            if (!TABS[id] || typeof MutationObserver !== 'function') return;
            var was = btn.classList.contains('active');
            new MutationObserver(function () {
                var now = btn.classList.contains('active');
                if (now && !was) play(btn);
                was = now;
            }).observe(btn, { attributes: true, attributeFilter: ['class'] });
        });
    }

    window.iconMotion = { play: play };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
