/* V101.483 🔗 Connect Google nudge (owner 2026-12-07, mockup pick C = both): an intern whose users/{id} has no googleLink sees
   (1) a small G badge on the header avatar with an amber ring that pulses — tap it = Info, where the Connect Google row is moved
       out of the folded 🔗 Social to the top of the sheet and glows;
   (2) a banner under the profile card that drops in (a shine runs across it, the G wiggles) — Connect, or ✕ = hidden for 7 days.
   When googleLink appears (the own-doc listener fires after the phone's browser finishes the link), the badge turns into a green ✓,
   Google-coloured dots burst out of it, the banner slides away, and the ✓ fades after a few seconds. The Info row goes back into
   🔗 Social. prefers-reduced-motion: no animation.
   (3) owner pick A (2026-12-07): a connected intern keeps a small Google seal (4-colour G ring + green ✓) at the avatar's bottom-left (V101.484),
       always on — tap = Info. Right after linking, the ✓ burst badge settles into this seal instead of fading away. Painted by gnPaint(userDoc) from the own-doc listener in index.html. */
(function () {
    'use strict';
    var HIDE_KEY = 'gnHideUntil', WEEK = 7 * 864e5, wasMissing = null;

    function hiddenNow() { try { return Date.now() < Number(localStorage.getItem(HIDE_KEY) || 0); } catch (e) { return false; } }

    function badge(make) {
        var b = document.getElementById('gn-badge'), img = document.getElementById('u-img');
        if (!b && make && img && img.parentElement) {
            b = document.createElement('button');
            b.type = 'button'; b.id = 'gn-badge'; b.className = 'gn-badge';
            b.title = 'Google not connected — tap to connect · ยังไม่เชื่อม Google'; b.setAttribute('aria-label', 'Connect Google');
            b.innerHTML = '<i class="fa-brands fa-google" aria-hidden="true"></i>';
            b.onclick = function (e) { e.stopPropagation(); if (typeof openPersonalInfoModal === 'function') openPersonalInfoModal(); };
            img.parentElement.appendChild(b);
        }
        return b;
    }

    function seal(on) {
        var sl = document.getElementById('gn-seal'), img = document.getElementById('u-img');
        if (!on) { if (sl && sl.parentElement) sl.parentElement.removeChild(sl); return null; }
        if (!sl && img && img.parentElement) {
            sl = document.createElement('button');
            sl.type = 'button'; sl.id = 'gn-seal'; sl.className = 'gn-seal';
            sl.title = 'Google connected · เชื่อม Google แล้ว'; sl.setAttribute('aria-label', 'Google connected');
            sl.onclick = function (e) { e.stopPropagation(); if (typeof openPersonalInfoModal === 'function') openPersonalInfoModal(); };
            img.parentElement.appendChild(sl);
        }
        return sl;
    }

    function banner(make) {
        var bn = document.getElementById('gn-banner'), anchor = document.getElementById('status-row');
        if (!bn && make && anchor && anchor.parentElement) {
            bn = document.createElement('div');
            bn.id = 'gn-banner'; bn.className = 'gn-banner'; bn.setAttribute('role', 'status');
            bn.innerHTML = '<span class="gn-g" aria-hidden="true"></span>' +
                '<span class="gn-txt"><b>Connect Google · iPad / PC</b><small>เข้าแอปบน iPad / PC โดยไม่ต้องผ่าน LINE</small></span>' +
                '<button type="button" class="gn-go" id="gn-go">Connect</button>' +
                '<button type="button" class="gn-x" id="gn-x" title="Hide for 7 days · ซ่อน 7 วัน" aria-label="Hide for 7 days">✕</button>';
            anchor.parentElement.insertAdjacentElement('afterend', bn);
            bn.querySelector('#gn-go').onclick = function () { if (typeof connectGoogleAccount === 'function') connectGoogleAccount(); };
            bn.querySelector('#gn-x').onclick = function () {
                try { localStorage.setItem(HIDE_KEY, String(Date.now() + WEEK)); } catch (e) {}
                leave(bn);
            };
        }
        return bn;
    }

    function leave(bn) {
        if (!bn) return;
        bn.classList.add('gn-gone');
        setTimeout(function () { if (bn.parentElement) bn.parentElement.removeChild(bn); }, 400);
    }

    // the Info row: top of the sheet while missing, back inside 🔗 Social once connected
    function placeRow(missing) {
        var row = document.getElementById('pi-google-row'), top = document.getElementById('pi-settings'), soc = document.querySelector('#personalInfoModal .pi-socials');
        if (!row || !top || !soc) return;
        if (missing && row.previousElementSibling !== top) top.insertAdjacentElement('afterend', row);
        else if (!missing && row.parentElement !== soc) soc.querySelector('summary').insertAdjacentElement('afterend', row);
        row.classList.toggle('gn-glow', !!missing);
    }

    function burst(b) {
        var c = ['#ea4335', '#fbbc05', '#34a853', '#4285f4'];
        for (var i = 0; i < 14; i++) {
            var s = document.createElement('span'), a = i / 14 * Math.PI * 2;
            s.className = 'gn-spark'; s.style.background = c[i % 4];
            s.style.setProperty('--x', (Math.cos(a) * 30).toFixed(1) + 'px'); s.style.setProperty('--y', (Math.sin(a) * 30).toFixed(1) + 'px');
            b.appendChild(s);
        }
    }

    function gnPaint(d) {
        if (!d) return;
        var missing = !(d.googleLink && d.googleLink.uid);
        if (typeof isGoogleBrowserSession !== 'undefined' && isGoogleBrowserSession === true) missing = false;   // already signed in with Google
        placeRow(missing);
        if (missing) {
            seal(false);
            badge(true);
            if (!hiddenNow()) banner(true); else leave(document.getElementById('gn-banner'));
        } else {
            leave(document.getElementById('gn-banner'));
            var b = badge(false);
            if (b && wasMissing === true && !b.classList.contains('gn-ok')) {
                b.classList.add('gn-ok'); b.title = 'Google connected · เชื่อม Google แล้ว'; b.onclick = null;
                b.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
                burst(b);
                setTimeout(function () { b.classList.add('gn-fade'); setTimeout(function () { if (b.parentElement) b.parentElement.removeChild(b); var sl = seal(true); if (sl) sl.classList.add('gn-seal-in'); }, 600); }, 5000);
            } else {
                if (b && !b.classList.contains('gn-ok')) b.parentElement.removeChild(b);
                if (!b || !b.classList.contains('gn-ok')) seal(true);
            }
        }
        wasMissing = missing;
    }

    window.gnPaint = gnPaint;
})();
