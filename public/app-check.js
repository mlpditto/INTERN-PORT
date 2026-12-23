// V101.524 🛡️ Cloudflare Turnstile → Firebase App Check, MONITOR MODE (owner 2026-12-12, docs/features/app-check.md).
// Every Firestore / Functions request from the real site then carries an App Check token, so Firebase can count
// verified vs unverified requests. Nothing is enforced: a request without a token still works exactly as before.
// Fail-open by design: no Turnstile, no token, a slow network or an old phone never blocks the page.
// Only runs on the real hosts; on localhost / file:// (QA) and on PR previews it stays off.
(function () {
    var SITE_KEY = '0x4AAAAAAGrKbkBR9Wx5dThI';   // public site key (the secret lives only in Secret Manager)
    var EXCHANGE = 'https://us-central1-intern-port-edfa7.cloudfunctions.net/appCheckTurnstile';
    var HOSTS = /^(mlpditto\.github\.io|intern-port\.pages\.dev|(www\.)?mlp-int\.work)$/;
    var TS_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    var state = { on: false, ok: 0, fail: 0, last: '' };
    var tsLoad = null;

    function loadTurnstile() {
        if (window.turnstile) return Promise.resolve(window.turnstile);
        if (tsLoad) return tsLoad;
        tsLoad = new Promise(function (res, rej) {
            var s = document.createElement('script');
            s.src = TS_SRC; s.async = true; s.defer = true;
            var to = setTimeout(function () { rej(new Error('turnstile load timeout')); }, 10000);
            s.onload = function () { clearTimeout(to); window.turnstile ? res(window.turnstile) : rej(new Error('turnstile missing')); };
            s.onerror = function () { clearTimeout(to); rej(new Error('turnstile load failed')); };
            (document.head || document.documentElement).appendChild(s);
        });
        tsLoad.catch(function () { tsLoad = null; });   // try again on the next token
        return tsLoad;
    }

    function bodyReady() {
        if (document.body) return Promise.resolve();
        return new Promise(function (res) { document.addEventListener('DOMContentLoaded', function () { res(); }, { once: true }); });
    }

    // one fresh Turnstile token (single use, Cloudflare keeps it valid 300 s)
    function turnstileToken() {
        return Promise.all([loadTurnstile(), bodyReady()]).then(function (r) {
            var ts = r[0];
            return new Promise(function (res, rej) {
                var box = document.createElement('div');
                box.setAttribute('aria-hidden', 'true');
                box.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none';
                document.body.appendChild(box);
                var id = null, done = false;
                var to = setTimeout(function () { fin(null, new Error('turnstile timeout')); }, 15000);
                function fin(tok, err) {
                    if (done) return; done = true; clearTimeout(to);
                    try { if (id !== null) ts.remove(id); } catch (e) { /* gone */ }
                    if (box.parentNode) box.parentNode.removeChild(box);
                    tok ? res(tok) : rej(err || new Error('turnstile error'));
                }
                try {
                    id = ts.render(box, {
                        sitekey: SITE_KEY,
                        action: 'appcheck',
                        callback: function (t) { fin(t); },
                        'error-callback': function (c) { fin(null, new Error('turnstile ' + c)); return true; },
                        'expired-callback': function () { fin(null, new Error('turnstile expired')); },
                        'timeout-callback': function () { fin(null, new Error('turnstile challenge timeout')); },
                    });
                } catch (e) { fin(null, e); }
            });
        });
    }

    // the App Check CustomProvider contract: → { token, expireTimeMillis }; a rejection makes Firebase send the
    // request without a token (counted as unverified), it does not stop the request
    function getToken() {
        return turnstileToken().then(function (t) {
            return fetch(EXCHANGE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: t }) });
        }).then(function (r) {
            return r.json().then(function (b) {
                if (!r.ok || !b || !b.token) throw new Error('exchange ' + r.status + ' ' + ((b && b.error) || ''));
                state.ok++; state.last = 'ok';
                return { token: b.token, expireTimeMillis: Date.now() + (Number(b.ttlMillis) || 3600000) };
            });
        }).catch(function (e) {
            state.fail++; state.last = String((e && e.message) || e).slice(0, 80);
            throw e;
        });
    }

    // called once, right after firebase.initializeApp() and before the first Firestore / Functions request
    function start() {
        try {
            if (!HOSTS.test(location.hostname)) return false;
            if (typeof firebase === 'undefined' || !firebase.appCheck || !firebase.appCheck.CustomProvider) return false;
            firebase.appCheck().activate(new firebase.appCheck.CustomProvider({ getToken: getToken }), true);
            state.on = true;
            return true;
        } catch (e) {
            state.last = 'start ' + String((e && e.message) || e).slice(0, 60);
            return false;
        }
    }

    window.ipAppCheck = { start: start, state: state, _getToken: getToken, SITE_KEY: SITE_KEY, HOSTS: HOSTS };
})();
