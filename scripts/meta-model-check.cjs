// ♾️ V102.776: Muse Image 2 / Muse Video 2 through the Meta Model API (functions/meta-model.js) on a fake axios — no network,
// no key. Request shapes follow dev.meta.ai/docs/muse-image and /muse-video (read 2026-12-19). Then the wiring: callAIProxy
// routes provider "meta" (admin-only), admin.html sends mm/<model> there, and every Muse chip sits after its default.
//   node scripts/meta-model-check.cjs
const fs = require('node:fs'), assert = require('node:assert/strict');
const M = require('../functions/meta-model');
const backend = fs.readFileSync('functions/index.js', 'utf8');
const admin = fs.readFileSync('public/admin.html', 'utf8');

function fakeAxios(replies) {
    const calls = [];
    const next = (method) => async (url, a, b) => {
        calls.push({ method, url, body: method === 'post' ? a : undefined, cfg: method === 'post' ? b : a });
        const r = replies.shift();
        if (r instanceof Error) throw r;
        return r;
    };
    return { calls, post: next('post'), get: next('get') };
}
const httpErr = (status, data) => Object.assign(new Error('http ' + status), { response: { status, data } });
const run = (ax, extra) => M.handle(Object.assign({ axios: ax, apiKey: 'test-key', model: M.IMAGE_MODEL, prompt: ' a cat ' }, extra));

(async () => {
    // ---------- sizes ----------
    assert.equal(M.imageSize({ aspectRatio: '16:9', size: '1024x1024' }), '1280x720', 'a known shape wins over a size hint');
    assert.equal(M.imageSize({ size: '1792x1024' }), '1792x1024', 'a valid WxH passes');
    assert.equal(M.imageSize({ size: '16x9' }), null, 'a ratio is never sent as size (the API answers 400)');
    assert.equal(M.imageSize({ size: '4096x4096' }), null, 'too many pixels → the model picks');
    assert.equal(M.imageSize({ size: '4000x500' }), null, 'wider than 4:1 → the model picks');
    assert.equal(M.imageSize({}), null);

    // ---------- image ----------
    let ax = fakeAxios([{ data: { data: [{ b64_json: 'QUJD' }], output_format: 'png' } }]);
    let out = await run(ax, { generationOptions: { size: '1024x1024' } });
    assert.equal(ax.calls.length, 1, 'one attempt');
    assert.equal(ax.calls[0].url, 'https://api.meta.ai/v1/images/generations');
    assert.deepEqual(ax.calls[0].body, { model: 'muse-image-2.0', prompt: 'a cat', n: 1, output_format: 'png', size: '1024x1024' });
    assert.equal(ax.calls[0].cfg.headers.Authorization, 'Bearer test-key');
    assert.equal(out.status, 200);
    assert.equal(out.json.imageDataUrl, 'data:image/png;base64,QUJD');
    assert.equal(out.json.usage.costUsd, 0.01);
    assert.ok(!JSON.stringify(out.json).includes('test-key'), 'the key never reaches the browser');

    ax = fakeAxios([{ data: { data: [{ b64_json: 'QUJD' }] } }]);
    await run(ax, { visionData: { image_base64: 'data:image/jpeg;base64,WFla', image_mimetype: 'image/jpeg' } });
    assert.equal(ax.calls[0].url, 'https://api.meta.ai/v1/images/edits', 'a base image → the edit endpoint');
    assert.deepEqual(ax.calls[0].body.images, [{ image_url: 'data:image/jpeg;base64,WFla' }]);
    assert.ok(!('size' in ax.calls[0].body), 'no size → the model picks');

    ax = fakeAxios([httpErr(400, { error: { code: 'content_policy_violation' } })]);
    out = await run(ax);
    assert.equal(out.status, 400);
    assert.match(out.json.error, /Muse Image failed \(400\).*content_policy_violation/);
    assert.equal(ax.calls.length, 1, 'a failed image is not retried (a retry is a second paid image)');

    ax = fakeAxios([httpErr(429, { error: 'slow down' })]);
    assert.equal((await run(ax)).status, 502);
    ax = fakeAxios([{ data: { data: [] } }]);
    assert.equal((await run(ax)).status, 502, 'no image data → 502');

    out = await M.handle({ axios: fakeAxios([]), apiKey: '', model: M.IMAGE_MODEL, prompt: 'x' });
    assert.equal(out.status, 503);
    assert.match(out.json.error, /not enabled yet.*META_MODEL_API_KEY/);
    ax = fakeAxios([]);
    out = await run(ax, { model: 'muse-spark-1.3' });
    assert.equal(out.status, 400, 'only the two models are served');
    assert.equal(ax.calls.length, 0);

    // ---------- video ----------
    assert.deepEqual(M.videoBody(' go ', { seconds: 8, aspectRatio: '9:16', resolution: '1080p' }), { model: 'muse-video-2.0', prompt: 'go', duration: 8, ratio: '9:16', resolution: '720p' });
    assert.equal(M.videoBody('x', { seconds: 99 }).duration, 30);
    assert.equal(M.videoBody('x', { seconds: 1 }).duration, 4);
    assert.equal(M.videoBody('x', { aspectRatio: '2:1' }).ratio, '9:16', 'an unknown shape → the house vertical clip');

    const V = { model: M.VIDEO_MODEL };
    ax = fakeAxios([{ data: { id: 'video_1', status: 'queued' } }]);
    out = await run(ax, { ...V, generationOptions: { video: { state: 'submit', seconds: 8, aspectRatio: '9:16' } } });
    assert.equal(ax.calls[0].method + ' ' + ax.calls[0].url, 'post https://api.meta.ai/v1/videos');
    assert.deepEqual([out.pending, out.json.pending, out.json.interactionId, out.json.status], [true, true, 'video_1', 'queued']);

    ax = fakeAxios([{ data: { id: 'video_1', status: 'in_progress' } }]);
    out = await run(ax, { ...V, generationOptions: { video: { state: 'poll', interactionId: 'video_1' } } });
    assert.equal(ax.calls[0].method + ' ' + ax.calls[0].url, 'get https://api.meta.ai/v1/videos/video_1');
    assert.equal(out.pending, true);

    ax = fakeAxios([{ data: { id: 'video_1', status: 'completed', seconds: '8' } }, { data: Buffer.from('MP4') }]);
    out = await run(ax, { ...V, generationOptions: { video: { state: 'poll', interactionId: 'video_1' } } });
    assert.equal(ax.calls[1].url, 'https://api.meta.ai/v1/videos/video_1/content');
    assert.equal(ax.calls[1].cfg.responseType, 'arraybuffer');
    assert.equal(out.json.videoDataUrl, 'data:video/mp4;base64,' + Buffer.from('MP4').toString('base64'));
    assert.deepEqual([out.pending, out.json.seconds, out.json.usage.estCostUsd], [undefined, 8, 0.64], 'a finished clip is a paid row: 8 s × $0.08');

    ax = fakeAxios([{ data: { id: 'video_1', status: 'failed', error: { code: 'content_policy_violation', retryable: false } } }]);
    out = await run(ax, { ...V, generationOptions: { video: { state: 'poll', interactionId: 'video_1' } } });
    assert.equal(out.status, 502);
    assert.match(out.json.error, /Muse Video failed.*content_policy_violation/);

    out = await run(fakeAxios([]), { ...V, generationOptions: { video: { state: 'poll' } } });
    assert.equal(out.status, 400, 'a poll needs its job id');
    ax = fakeAxios([httpErr(400, { error: 'bad ratio' })]);
    out = await run(ax, { ...V, generationOptions: { video: { state: 'submit' } } });
    assert.equal(out.status, 400);
    assert.equal(ax.calls.length, 1, 'a failed submit is not retried (a retry is a second paid render)');

    // ---------- wiring: callAIProxy ----------
    assert.doesNotMatch(backend, /exports\.callAIProxy = onRequest\(\{[^}]*"META_MODEL_API_KEY"/, 'callAIProxy does not bind META_MODEL_API_KEY while the secret is pending (so deploy succeeds without a fake key)');
    const gate = backend.indexOf('if (!callerIsAdmin && provider !== "typhoon")'), branch = backend.indexOf('if (provider === "meta")');
    assert.ok(gate > 0 && branch > gate, 'the Meta branch runs after the admin-only gate');
    assert.ok(!/LLM_[A-Za-z0-9]{8,}/.test(backend + fs.readFileSync('functions/meta-model.js', 'utf8') + admin), 'no Meta key in the repo');

    // ---------- wiring: admin.html ----------
    assert.match(admin, /modelName\.startsWith\('mm\/'\)\) \{\s*proxyProvider = "meta";/, 'mm/<model> → provider "meta"');
    assert.match(admin, /\|\| proxyProvider === 'meta'/, 'Muse has no local-key fallback');
    assert.equal((admin.match(/data-value="mm\/[^"]+"[^>]*aria-disabled="true"[^>]*data-api-pending="/g) || []).length, 4, 'all 4 Muse chips are greyed out and carry a hover tooltip while waiting for the API key');
    assert.match(admin, /window\.API_PENDING_MODELS = new Set\(\['mm\/muse-image-2\.0', 'mm\/muse-video-2\.0'\]\)/, 'pending Muse models are guarded in JS');
    const chips = (from, to) => { const i = admin.indexOf(from), j = admin.indexOf(to, i); assert.ok(i > 0 && j > i, 'rail found: ' + from); return [...admin.slice(i, j).matchAll(/data-value="([^"]+)"/g)].map(m => m[1]); };
    const design = chips('aria-label="Engine quick switch"', 'id="design-engine"');
    assert.equal(design[design.indexOf('as/gemini-nano-banana-3') + 1], 'mm/muse-image-2.0', 'Design: Muse Image 2 right after Nano Banana 3');
    assert.equal(design[design.indexOf('as/gemini-omni-1.2-flash') + 1], 'mm/muse-video-2.0', 'Design: Muse Video right after Clip 9:16');
    assert.equal(design[0], 'as/gemini-nano-banana-3', 'the default stays first');
    const card = chips('id="alabasta-case-card-quick-rail"', '</section>');
    assert.equal(card[card.indexOf('as/gemini-3-pro-image') + 1], 'mm/muse-image-2.0', 'Case Card: Muse right after the Gemini group (the rail is one logo per maker)');
    const pk = chips('id="dcaPkVisualModelRail"', '</span>');
    assert.deepEqual(pk.slice(0, 2), ['as/gemini-nano-banana-3', 'mm/muse-image-2.0'], 'PK Visual: Muse second');
    assert.match(admin, /id="dcaPkVisualModelBtn"[^>]*>🍌 Nano Banana 3 ▾</, 'PK Visual says which Nano Banana');
    ['mm/muse-image-2.0', 'mm/muse-video-2.0'].forEach(id => assert.ok(new RegExp("DESIGN_ENGINE_VALID = \\[[^\\]]*'" + id + "'").test(admin), id + ' is a valid saved pick'));
    assert.match(admin, /'mm\/muse-video-2\.0':\s*\{[^}]*seconds: 8, usd: 0\.08, max: 30, vendor: 'meta'/, 'the clip engine table knows Muse Video ($0.08/s — the chip ghost is written from it)');
    assert.match(admin, /validImageModels = \[[^\]]*'mm\/muse-image-2\.0'/, 'Case Card keeps a saved Muse pick');
    assert.equal((admin.match(/id="design-engine" value="as\/gemini-nano-banana-3"/) || []).length, 1, 'default engine unchanged');
    assert.equal((admin.match(/data-value="mm\/[^"]+"[^>]*>(?!<span class="text-ai-logo" data-owner="meta")/g) || []).length, 1, 'every Muse chip carries the Meta mark — but the Case Card one, whose maker logo is drawn by case-studio-steps.js');

    console.log('meta-model-check: OK (image + edit + errors, clip submit/poll/done/failed, admin-only wiring, chip order)');
})().catch(e => { console.error(e); process.exit(1); });
