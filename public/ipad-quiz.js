// V101.493 📲 iPad Quiz round 1A (docs/features/ipad-quiz.md). On a phone a quiz card that can be started gets
// "📲 Do it on an iPad" → a sheet with a QR code the iPad camera scans: ?link=CODE&quiz=<id> (the Connect Google code,
// 15 min, one use) or, when Google is already connected, the plain ?quiz=<id>. On an iPad / tablet the same card says
// what is recorded (🛡). Device detection lives in cheat-detector.js (window.cheatDevice).
(function () {
    const QR_SRC = 'libs/qrcode-generator.js?v=1.5.0';
    const CODE_MS = 15 * 60 * 1000;
    let timer = null;

    function kind() { return window.cheatDevice ? window.cheatDevice.kind() : 'PC'; }
    // R1: phone-size screens only. A touch screen of unknown make counts as a phone when its short side is < 700 px.
    function isPhone() {
        const k = kind();
        if (k === 'iPhone' || k === 'Android phone') return true;
        if (k !== 'PC') return false;
        return !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) && Math.min(screen.width, screen.height) < 700;
    }
    function isTablet() { const k = kind(); return k === 'iPad' || k === 'Android tablet'; }

    // A card whose footer can start the quiz (Start / Resume), not a done / locked one.
    function startable(card) {
        return !!card.querySelector('.assign-footer button[onclick*="confirmRunQuiz("], .assign-footer button[onclick*="runQuiz("]');
    }

    function decorate(card, q) {
        if (!card || !q || !q.id || card.querySelector('.ipq-line')) return;
        const foot = card.querySelector('.assign-footer');
        if (!foot || foot.style.display === 'none' || !startable(card)) return;
        let el;
        if (isPhone()) {
            el = document.createElement('button');
            el.type = 'button';
            el.className = 'ipq-line ipq-go lang-no-toggle';
            el.textContent = '📲 Do it on an iPad · ทำบน iPad';
            el.onclick = (e) => { e.stopPropagation(); open(q.id); };
        } else if (isTablet()) {
            el = document.createElement('div');
            el.className = 'ipq-line ipq-note lang-no-toggle';
            el.textContent = '🛡 Leaving the quiz, split screen and copy are recorded · การออกจากหน้า แบ่งจอ และคัดลอก จะถูกบันทึก';
        } else return;
        foot.after(el);
    }

    function loadQr() {
        if (window.qrcode) return Promise.resolve();
        return new Promise((ok, no) => {
            const s = document.createElement('script');
            s.src = QR_SRC; s.onload = ok; s.onerror = () => no(new Error('qr'));
            document.head.appendChild(s);
        });
    }

    function newCode() {
        return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    }

    // R2 / step 5: the link the QR carries. No new collection: the same web_link_codes doc Connect Google writes.
    async function makeLink(quizId) {
        const db = window.db;
        const uid = window.userId;
        const authUser = window.firebase && firebase.auth().currentUser;
        if (!db || !uid || !authUser) throw new Error('not signed in');
        const base = location.origin + location.pathname;
        let hasGoogle = false;
        try {
            const d = await db.collection('users').doc(uid).get();
            const g = d && d.exists ? (d.data() || {}).googleLink : null;
            hasGoogle = !!(g && g.uid);
        } catch (_) { }
        if (hasGoogle) return { url: base + '?quiz=' + encodeURIComponent(quizId), expiresAt: 0 };
        const prof = (typeof userProfile !== 'undefined' && userProfile) || {};
        const code = newCode();
        const expiresAt = Date.now() + CODE_MS;
        await db.collection('web_link_codes').doc(code).set({
            userId: uid,
            rawLiffUserId: prof.userId || uid,
            displayName: prof.displayName || '',
            createdByAuthUid: authUser.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            expiresAt: firebase.firestore.Timestamp.fromMillis(expiresAt),
            used: false
        });
        return { url: base + '?link=' + code + '&quiz=' + encodeURIComponent(quizId), expiresAt };
    }

    function close() {
        clearInterval(timer); timer = null;
        const s = document.getElementById('ipq-sheet');
        if (s) s.remove();
    }

    function sheet(link) {
        close();
        const wrap = document.createElement('div');
        wrap.id = 'ipq-sheet';
        wrap.className = 'ipq-sheet lang-no-toggle';
        wrap.innerHTML = '<div class="ipq-card" role="dialog" aria-label="Do it on an iPad">'
            + '<button type="button" class="ipq-x" aria-label="Close">✕</button>'
            + '<div class="ipq-title">📲 Do it on an iPad · ทำบน iPad</div>'
            + '<div class="ipq-qr"></div>'
            + '<div class="ipq-hint">Scan with the iPad camera · สแกนด้วยกล้อง iPad</div>'
            + '<div class="ipq-time"></div>'
            + '<a class="ipq-url" target="_blank" rel="noopener"></a></div>';
        wrap.querySelector('.ipq-x').onclick = close;
        wrap.onclick = (e) => { if (e.target === wrap) close(); };
        const qr = qrcode(0, 'M');
        qr.addData(link.url);
        qr.make();
        wrap.querySelector('.ipq-qr').innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2 });
        const a = wrap.querySelector('.ipq-url');
        a.href = link.url; a.textContent = link.url;
        document.body.appendChild(wrap);
        const t = wrap.querySelector('.ipq-time');
        if (!link.expiresAt) { t.textContent = 'Google is connected: sign in with it on the iPad · เชื่อม Google แล้ว เข้าด้วย Google บน iPad'; return; }
        const tick = () => {
            const left = Math.max(0, Math.round((link.expiresAt - Date.now()) / 1000));
            t.textContent = '⏳ ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
            if (left === 0) {
                clearInterval(timer); timer = null;
                wrap.querySelector('.ipq-qr').innerHTML = '<div class="ipq-expired">⌛ Expired, tap 📲 again · หมดเวลา กด 📲 ใหม่</div>';
                a.remove();
            }
        };
        tick();
        timer = setInterval(tick, 1000);
    }

    async function open(quizId) {
        try {
            const [link] = await Promise.all([makeLink(quizId), loadQr()]);
            sheet(link);
        } catch (e) {
            console.warn('[ipad-quiz] could not make the QR:', e && e.message);
            if (typeof showToast === 'function') showToast('Could not make the iPad link — try again · สร้างลิงก์ไม่สำเร็จ');
        }
    }

    function css() {
        if (document.getElementById('ipq-style')) return;
        const st = document.createElement('style');
        st.id = 'ipq-style';
        st.textContent = '.ipq-line{display:block;width:100%;margin-top:8px;font-size:.82em;text-align:center}'
            + '.ipq-go{background:#eef2ff;color:#3730a3;border:1px dashed #a5b4fc;border-radius:10px;padding:8px 10px;font-weight:700;cursor:pointer}'
            + '.ipq-note{color:#64748b;line-height:1.45}'
            + '.ipq-sheet{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center}'
            + '.ipq-card{position:relative;background:#fff;color:#1e293b;width:100%;max-width:420px;border-radius:18px 18px 0 0;padding:20px 18px 26px;text-align:center}'
            + '.ipq-x{position:absolute;top:8px;right:10px;background:none;border:0;font-size:1.2em;color:#64748b;min-height:auto}'
            + '.ipq-title{font-weight:800;margin-bottom:10px}.ipq-qr svg{width:220px;height:220px}'
            + '.ipq-hint{font-size:.86em;color:#475569;margin-top:6px}.ipq-time{font-weight:800;margin-top:6px;font-size:.95em}'
            + '.ipq-url{display:block;margin-top:8px;font-size:.7em;color:#94a3b8;word-break:break-all}'
            + '.ipq-expired{padding:60px 10px;font-weight:700;color:#b91c1c}';
        document.head.appendChild(st);
    }
    css();

    window.IPQ = { decorate, open, close, isPhone, isTablet, _makeLink: makeLink };
})();
