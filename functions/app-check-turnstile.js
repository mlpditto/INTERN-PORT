// V101.524 🛡️ Turnstile → Firebase App Check (docs/features/app-check.md).
// The page sends a Cloudflare Turnstile token; when Cloudflare says it is good and came from one of our hosts,
// we hand back a Firebase App Check token for the web app. Monitor mode only: nothing in Firebase is enforced.
// Pure module: fetch and the token minter are passed in, so scripts/app-check-check.cjs runs it offline.

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const APP_ID = '1:367076866368:web:9c6559652cb0a78ddce2a5';
const TTL_MS = 60 * 60 * 1000;   // 1 hour (App Check allows 30 min .. 7 days)
const ORIGINS = ['https://mlpditto.github.io', 'https://intern-port.pages.dev', 'https://mlp-int.work', 'https://www.mlp-int.work'];

function hostAllowed(host) {
    const h = String(host || '').toLowerCase();
    return h === 'mlpditto.github.io' || h === 'intern-port.pages.dev' || h === 'mlp-int.work' || h.endsWith('.mlp-int.work');
}

// → { status, body }. Never throws; every failure is a 4xx/5xx with a short reason.
async function exchange({ token, ip, secret, fetchFn, mintFn }) {
    if (!secret) return { status: 500, body: { error: 'not configured' } };
    if (typeof token !== 'string' || token.length < 10 || token.length > 4096) return { status: 400, body: { error: 'missing token' } };
    let v;
    try {
        const form = new URLSearchParams({ secret, response: token });
        if (ip) form.set('remoteip', String(ip));
        const r = await fetchFn(SITEVERIFY, { method: 'POST', body: form });
        v = await r.json();
    } catch (e) {
        return { status: 502, body: { error: 'turnstile unreachable' } };
    }
    if (!v || v.success !== true) return { status: 403, body: { error: 'turnstile failed', codes: (v && v['error-codes']) || [] } };
    if (!hostAllowed(v.hostname)) return { status: 403, body: { error: 'wrong host' } };
    try {
        const t = await mintFn(APP_ID, { ttlMillis: TTL_MS });
        return { status: 200, body: { token: t.token, ttlMillis: t.ttlMillis || TTL_MS } };
    } catch (e) {
        return { status: 500, body: { error: 'mint failed' } };
    }
}

module.exports = { exchange, hostAllowed, ORIGINS, APP_ID, TTL_MS, SITEVERIFY };
