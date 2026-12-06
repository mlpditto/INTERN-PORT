/* 📌 Add to Home Screen guide — V101.476 (owner 2026-12-06 "ฝั่ง user ควรมีตัวสอนสร้าง bookmark … User ส่วนมากมี iPad iPhone").
   Opened by the 📌 button in Settings (openHomeTip). Shows the steps for the device it runs on (🍎 iPhone / iPad first, 🤖 Android, 💻 computer;
   the chips switch by hand). Inside LINE there is no Safari Share button, so step 0 is "open in Safari" (liff.openWindow external) — the
   same call the LINE photo uses (openAppInBrowser, V101.135). The link box copies the plain app address (no ?query, no #hash).
   Standalone overlay (z-index 150000, like the 📖 guide). English leads, Thai under it. */
(function () {
    'use strict';
    var URL0 = 'https://mlpditto.github.io/INTERN-PORT/';
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function ua() { return navigator.userAgent || ''; }
    function isIOS() { return /iPhone|iPad|iPod/.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1); }   // iPadOS reports a Mac
    function isAndroid() { return /Android/.test(ua()); }
    function inLine() { try { if (window.liff && liff.isInClient && liff.isInClient()) return true; } catch (_) { /* not ready */ } return / Line\//.test(ua()); }
    function device() { return isIOS() ? 'ios' : isAndroid() ? 'android' : 'pc'; }
    function appUrl() { return location.protocol === 'https:' && /github\.io$/.test(location.hostname) ? location.origin + location.pathname : URL0; }

    var SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-3px"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
    var STEPS = {
        ios: [
            ['Open this page in <b>Safari</b>', 'เปิดหน้านี้ใน <b>Safari</b>'],
            ['Tap Share ' + SHARE + ' — bottom bar on iPhone, top right on iPad', 'แตะปุ่มแชร์ ' + SHARE + ' — iPhone อยู่แถบล่าง · iPad อยู่มุมขวาบน'],
            ['Scroll down → <b>Add to Home Screen</b> ➕', 'เลื่อนลง → <b>เพิ่มไปยังหน้าจอโฮม</b> ➕'],
            ['Tap <b>Add</b> — the app icon appears on your Home Screen', 'แตะ <b>เพิ่ม</b> — ไอคอนแอปจะอยู่บนหน้าจอโฮม']
        ],
        android: [
            ['Open this page in <b>Chrome</b>', 'เปิดหน้านี้ใน <b>Chrome</b>'],
            ['Tap ⋮ at the top right', 'แตะ ⋮ มุมขวาบน'],
            ['Tap <b>Add to Home screen</b>', 'แตะ <b>เพิ่มลงในหน้าจอหลัก</b>'],
            ['Tap <b>Add</b>', 'แตะ <b>เพิ่ม</b>']
        ],
        pc: [
            ['Press <b>Ctrl + D</b> (Mac: <b>⌘ + D</b>)', 'กด <b>Ctrl + D</b> (Mac: <b>⌘ + D</b>)'],
            ['Pick a folder → <b>Done</b>', 'เลือกโฟลเดอร์ → <b>เสร็จสิ้น</b>']
        ]
    };
    var ALT = {
        ios: ['Bookmark instead: same Share menu → <b>Add Bookmark</b> 📖', 'หรือเก็บเป็นบุ๊กมาร์ก: เมนูแชร์เดิม → <b>เพิ่มบุ๊กมาร์ก</b> 📖'],
        android: ['Bookmark instead: ⋮ → ☆', 'หรือเก็บเป็นบุ๊กมาร์ก: ⋮ → ☆'],
        pc: null
    };
    var CHIP = { ios: '🍎 iPhone / iPad', android: '🤖 Android', pc: '💻 Computer' };

    var css = '#homeTipOverlay{position:fixed;inset:0;z-index:150000;background:rgba(15,23,42,.55);display:none;align-items:center;justify-content:center;padding:14px}' +
        '#homeTipOverlay.open{display:flex}' +
        '#homeTipOverlay .ht-box{background:var(--bg-card,#fff);color:var(--text-main,#1e293b);width:100%;max-width:440px;max-height:calc(100vh - 28px);overflow-y:auto;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.3);padding:14px 16px 16px;box-sizing:border-box}' +
        '#homeTipOverlay .ht-head{display:flex;align-items:center;gap:8px}' +
        '#homeTipOverlay h3{flex:1;margin:0;font-size:1.08em;font-weight:900}' +
        '#homeTipOverlay .ht-x{width:auto;min-height:0;border:0;background:transparent;color:var(--text-sub,#64748b);font-size:20px;line-height:1;cursor:pointer;padding:0 4px}' +
        '#homeTipOverlay .ht-sub{margin:2px 0 10px;color:var(--text-sub,#64748b);font-size:.85em}' +
        '#homeTipOverlay .ht-line{background:#fef3c7;color:#78350f;border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:.88em}' +
        '#homeTipOverlay .ht-line button{display:block;width:100%;margin-top:8px;min-height:40px;border:0;border-radius:10px;background:#06c755;color:#fff;font-weight:900;font-size:.95em;cursor:pointer}' +
        '#homeTipOverlay .ht-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}' +
        '#homeTipOverlay .ht-chip{width:auto;min-height:0;border:1px solid var(--border-color,#e2e8f0);background:transparent;color:var(--text-sub,#64748b);border-radius:999px;padding:5px 11px;font-size:.82em;font-weight:800;cursor:pointer;white-space:nowrap}' +
        '#homeTipOverlay .ht-chip[aria-pressed="true"]{background:var(--primary,#4361ee);border-color:var(--primary,#4361ee);color:#fff}' +
        '#homeTipOverlay ol{margin:0;padding:0;list-style:none;counter-reset:ht}' +
        '#homeTipOverlay li{counter-increment:ht;position:relative;padding:7px 0 7px 36px;border-bottom:1px dashed var(--border-color,#e2e8f0);font-size:.92em;line-height:1.4}' +
        '#homeTipOverlay li::before{content:counter(ht);position:absolute;left:0;top:7px;width:26px;height:26px;border-radius:50%;background:var(--primary,#4361ee);color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:.85em}' +
        '#homeTipOverlay li small,#homeTipOverlay .ht-alt small{display:block;color:var(--text-sub,#64748b);font-size:.9em}' +
        '#homeTipOverlay .ht-alt{margin-top:8px;font-size:.85em}' +
        '#homeTipOverlay .ht-url{display:flex;gap:6px;margin-top:12px}' +
        '#homeTipOverlay .ht-url input{flex:1;min-width:0;font:inherit;font-size:.82em;padding:8px;border:1px solid var(--border-color,#e2e8f0);border-radius:10px;background:var(--col-bg,#f1f5f9);color:inherit}' +
        '#homeTipOverlay .ht-url button{width:auto;min-height:0;flex:0 0 auto;border:0;border-radius:10px;background:var(--primary,#4361ee);color:#fff;font-weight:800;font-size:.85em;padding:0 12px;cursor:pointer;white-space:nowrap}';

    var overlay = null, cur = device();
    function render() {
        var box = overlay.querySelector('.ht-box'), line = inLine();
        var h = '<div class="ht-head"><h3>📌 Add to Home Screen</h3><button type="button" class="ht-x" aria-label="Close" title="Close · ปิด · 닫기">✕</button></div>' +
            '<p class="ht-sub">Open the app in one tap, like any other app · เปิดแอปได้ในแตะเดียวเหมือนแอปทั่วไป</p>';
        if (line) h += '<div class="ht-line" id="ht-inline">LINE has no “Add to Home Screen”. Open the app in ' + (cur === 'ios' ? 'Safari' : 'your browser') + ' first, then follow the steps.' +
            '<small style="display:block;margin-top:2px">ในไลน์เพิ่มไปหน้าจอโฮมไม่ได้ · เปิดใน ' + (cur === 'ios' ? 'Safari' : 'เบราว์เซอร์') + ' ก่อน แล้วทำตามขั้นตอนด้านล่าง</small>' +
            '<button type="button" id="ht-open">🧭 Open in ' + (cur === 'ios' ? 'Safari' : 'browser') + ' · เปิดใน' + (cur === 'ios' ? ' Safari' : 'เบราว์เซอร์') + '</button></div>';
        h += '<div class="ht-chips" role="group" aria-label="Device">' + ['ios', 'android', 'pc'].map(function (k) {
            return '<button type="button" class="ht-chip" data-k="' + k + '" aria-pressed="' + (k === cur) + '">' + CHIP[k] + '</button>'; }).join('') + '</div>';
        h += '<ol id="ht-steps">' + STEPS[cur].map(function (s) { return '<li>' + s[0] + '<small>' + s[1] + '</small></li>'; }).join('') + '</ol>';
        if (ALT[cur]) h += '<div class="ht-alt">' + ALT[cur][0] + '<small>' + ALT[cur][1] + '</small></div>';
        h += '<div class="ht-url"><input id="ht-link" readonly value="' + esc(appUrl()) + '" aria-label="App link"><button type="button" id="ht-copy" title="Copy link · คัดลอกลิงก์ · 링크 복사">📋 Copy</button></div>';
        box.innerHTML = h;
    }
    function copy() {
        var inp = overlay.querySelector('#ht-link'), btn = overlay.querySelector('#ht-copy'), ok = function () { btn.textContent = '✓ Copied'; setTimeout(function () { if (btn.isConnected) btn.textContent = '📋 Copy'; }, 1800); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(inp.value).then(ok, function () { inp.select(); try { document.execCommand('copy'); ok(); } catch (_) { /* user copies by hand */ } });
        else { inp.select(); try { document.execCommand('copy'); ok(); } catch (_) { /* user copies by hand */ } }
    }
    function openOut() {
        try { if (window.liff && liff.isInClient && liff.isInClient()) { liff.openWindow({ url: appUrl(), external: true }); return; } } catch (_) { /* fall through */ }
        window.open(appUrl(), '_blank');
    }
    function close() { if (overlay) overlay.classList.remove('open'); }
    function open() {
        if (!overlay) {
            var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
            overlay = document.createElement('div'); overlay.id = 'homeTipOverlay'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Add to Home Screen');
            overlay.innerHTML = '<div class="ht-box"></div>';
            overlay.addEventListener('click', function (e) {
                var t = e.target;
                if (t === overlay || t.closest('.ht-x')) close();
                else if (t.closest('.ht-chip')) { cur = t.closest('.ht-chip').dataset.k; render(); }
                else if (t.closest('#ht-copy')) copy();
                else if (t.closest('#ht-open')) openOut();
            });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('open')) close(); });
            document.body.appendChild(overlay);
        }
        cur = device(); render(); overlay.classList.add('open');
    }
    window.openHomeTip = open;
    window.closeHomeTip = close;
})();
