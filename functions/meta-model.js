// ♾️ Meta Model API, called directly (admin V102.776): Muse Image 2 and Muse Video 2.
// Docs read 2026-12-19: dev.meta.ai/docs/muse-image · /muse-video · /pricing-rate-limits
//   image  POST /v1/images/generations (or /images/edits with input images) → data[].b64_json, synchronous
//   video  POST /v1/videos → job · GET /v1/videos/{id} until "completed" · GET /v1/videos/{id}/content → the MP4
// The clip keeps the two-call contract of the other clip engines in callAIProxy:
//   generationOptions.video = { state: "submit", seconds, aspectRatio } → { pending, interactionId }
//   generationOptions.video = { state: "poll", interactionId }          → { pending } or the clip
const BASE = "https://api.meta.ai/v1";
const IMAGE_MODEL = "muse-image-2.0";
const VIDEO_MODEL = "muse-video-2.0";
const USD_PER_IMAGE = 0.01;
const USD_PER_SECOND = 0.08;
// `size` is pixels ("WxH"); a ratio such as "16x9" is a 400. Shapes the callers ask for, inside 262,144–4,608,000 px.
const SIZE_BY_RATIO = { "16:9": "1280x720", "9:16": "720x1280", "4:3": "1024x768", "3:4": "768x1024", "1:1": "1024x1024" };
const VIDEO_RATIOS = ["16:9", "9:16", "4:3", "3:4", "1:1", "21:9"];

function imageSize(opts) {
    const o = opts || {};
    if (SIZE_BY_RATIO[o.aspectRatio]) return SIZE_BY_RATIO[o.aspectRatio];
    const m = /^(\d{3,4})x(\d{3,4})$/.exec(String(o.size || ""));
    if (!m) return null;                                   // no size → the model picks
    const w = Number(m[1]), h = Number(m[2]), px = w * h;
    return px >= 262144 && px <= 4608000 && w / h <= 4 && h / w <= 4 ? m[0] : null;
}

function imageRequest(prompt, visionData, opts) {
    const size = imageSize(opts);
    const body = { model: IMAGE_MODEL, prompt: String(prompt || "").trim(), n: 1, output_format: "png", ...(size ? { size } : {}) };
    const b64 = visionData && (visionData.image_base64 || visionData.base64);
    if (!b64) return { path: "/images/generations", body };
    const mime = visionData.image_mimetype || visionData.mimeType || "image/png";
    return { path: "/images/edits", body: { ...body, images: [{ image_url: `data:${mime};base64,${String(b64).replace(/^data:[^;]+;base64,/, "")}` }] } };
}

function videoSeconds(video) { return Math.min(30, Math.max(4, Math.round(Number(video && video.seconds) || 8))); }

function videoBody(prompt, video) {
    const v = video || {};
    return { model: VIDEO_MODEL, prompt: String(prompt || "").trim(), duration: videoSeconds(v), ratio: VIDEO_RATIOS.includes(v.aspectRatio) ? v.aspectRatio : "9:16", resolution: "720p" };
}

const errHead = (err) => JSON.stringify((err.response && err.response.data) || err.message || "").slice(0, 300);
const errStatus = (err) => (err.response && err.response.status === 400 ? 400 : 502);

// → { status, json, pending? }. `pending` = a poll tick: the caller sends it without a usage row.
async function handle({ axios, apiKey, model, prompt, visionData, generationOptions }) {
    if (!apiKey) return { status: 503, json: { error: "Muse Image/Video 2 is not enabled yet (waiting for META_MODEL_API_KEY on server)." } };
    const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
    const startedAt = Date.now();
    const video = generationOptions && generationOptions.video;

    if (model === VIDEO_MODEL && video) {
        let data;
        try {
            if (video.state === "poll") {
                if (!video.interactionId) return { status: 400, json: { error: "Missing interactionId for the clip poll." } };
                data = (await axios.get(`${BASE}/videos/${encodeURIComponent(video.interactionId)}`, { headers, timeout: 30000 })).data;
            } else {
                // a plain post, never retried: a second submit would be a second paid render
                data = (await axios.post(`${BASE}/videos`, videoBody(prompt, video), { headers, timeout: 60000 })).data;
            }
        } catch (err) {
            return { status: errStatus(err), json: { error: `Muse Video ${video.state === "poll" ? "poll" : "submit"} failed (${(err.response && err.response.status) || "no response"}): ${errHead(err)}`, model } };
        }
        const id = (data && data.id) || video.interactionId || null;
        const status = String((data && data.status) || "").toLowerCase();
        if (status !== "completed") {
            if (status === "failed" || (data && data.error)) return { status: 502, json: { error: `Muse Video ${status || "error"}: ${JSON.stringify((data && data.error) || data).slice(0, 300)}`, model, interactionId: id } };
            return { status: 200, pending: true, json: { pending: true, status: status || "queued", interactionId: id, model } };
        }
        const bin = await axios.get(`${BASE}/videos/${encodeURIComponent(id)}/content`, { headers: { Authorization: headers.Authorization }, responseType: "arraybuffer", timeout: 120000, maxContentLength: 60 * 1024 * 1024 });
        const seconds = Math.round(Number(data.seconds)) || videoSeconds(video);
        const estCostUsd = Math.round(seconds * USD_PER_SECOND * 10000) / 10000;
        return { status: 200, json: {
            videoDataUrl: `data:video/mp4;base64,${Buffer.from(bin.data).toString("base64")}`,
            seconds, costUsd: estCostUsd, tokens: 0,
            usage: { inputTokens: null, outputTokens: null, totalTokens: null, estCostUsd },
            latencyMs: Date.now() - startedAt, interactionId: id, model
        } };
    }

    if (model !== IMAGE_MODEL) return { status: 400, json: { error: `Meta Model API: ${String(model || "no model")} is not served here (only ${IMAGE_MODEL} and ${VIDEO_MODEL}).` } };
    const reqst = imageRequest(prompt, visionData, generationOptions);
    let data;
    try {
        // one attempt: a retried image is a second paid image
        data = (await axios.post(BASE + reqst.path, reqst.body, { headers, timeout: 180000, maxContentLength: 60 * 1024 * 1024 })).data;
    } catch (err) {
        return { status: errStatus(err), json: { error: `Muse Image failed (${(err.response && err.response.status) || "no response"}): ${errHead(err)}`, model } };
    }
    const first = data && Array.isArray(data.data) ? data.data[0] : null;
    if (!first || !first.b64_json) return { status: 502, json: { error: "Muse Image returned no image data.", model } };
    return { status: 200, json: {
        imageDataUrl: `data:image/${data.output_format || "png"};base64,${first.b64_json}`,
        text: "", tokens: 0, model,
        usage: { costUsd: USD_PER_IMAGE, totalTokens: null },
        latencyMs: Date.now() - startedAt
    } };
}

module.exports = { handle, imageRequest, imageSize, videoBody, IMAGE_MODEL, VIDEO_MODEL, USD_PER_IMAGE, USD_PER_SECOND };
