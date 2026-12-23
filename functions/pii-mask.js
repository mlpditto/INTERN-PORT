// 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — callAIProxy's side.
// For the listed feature tags, callAIProxy sends the prompt to piiMask (Python codebase `pii`, OpenThai 2.0 NLP Core
// Lite) first, sends only the masked prompt to the provider, and puts the real text back into the reply here, on the
// server, before it reaches the admin's browser. Fail closed: no mask in 10 s (or any error) = no AI call.
// No dependencies: the HTTP post is passed in, so the QA scripts can run this with a fake piiMask.

// the ✨ AI calls that carry intern-written case, note or journal text (the same list is in public/pii-mask.js)
const FEATURES = [
    "case_review_ai", "case_note_translate", "case_card_ask", "case_article",
    "lnr_ai_review",
    "reflective_feedback", "writing_analysis", "learning_entry", "learning_summary",
    "case_to_quiz", "laboon_brief", "casecard_translate", "casecard_prompt", "casecard_image"
];
// Replies reused as teaching material, image prompts or speech must stay anonymous.
const KEEP_PLACEHOLDERS = ["case_article", "case_card_ask", "case_to_quiz", "laboon_brief", "casecard_translate", "casecard_prompt", "casecard_image"];
const URL = "https://us-central1-intern-port-edfa7.cloudfunctions.net/piiMask";
const TIMEOUT_MS = 10000;
const OFFLINE = "🔒 Name check is offline · AI not sent · try again in a minute";

const isCount = (v) => Number.isInteger(v) && v >= 0;

// prompt -> { text, map, counts } or throws (the caller answers OFFLINE and sends nothing to the provider)
async function mask(prompt, { key, post, feature, url = URL, timeoutMs = TIMEOUT_MS } = {}) {
    // Older Laboon tabs still send an identifying snapshot. Do not rely on Thai NER
    // to recognise its unlabelled numbers, Latin names or repeated literal values.
    if (feature === "laboon_brief") {
        const ids = [];
        prompt = prompt.replace(/^(?:Case Ref|User|Customer):[ \t]*(.*)$/gim, (_, v) => {
            if (v.trim() && v.trim() !== "-") {
                if (ids.length >= 12 || v.length > 512) throw new Error("Invalid Laboon snapshot");
                ids.push(v.trim());
            }
            return "";
        });
        for (const id of ids.sort((a, b) => b.length - a.length)) {
            prompt = prompt.replace(new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "[private]");
        }
    }
    if (!key) throw new Error("PII_MASK_KEY is not set");
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("piiMask took longer than " + timeoutMs + " ms")), timeoutMs); });
    try {
        const r = await Promise.race([
            post(url, { text: String(prompt) }, { headers: { "x-pii-key": key, "Content-Type": "application/json" }, timeout: timeoutMs }),
            late
        ]);
        const d = r && r.data;
        const c = d && d.counts;
        if (!d || typeof d.text !== "string" || !d.map || typeof d.map !== "object" || !c || !["names", "hn", "id", "phone"].every(k => isCount(c[k]))) {
            throw new Error("piiMask returned an unexpected reply");
        }
        return { text: d.text, map: d.map, counts: { names: c.names, hn: c.hn, id: c.id, phone: c.phone } };
    } finally { clearTimeout(timer); }
}

// a placeholder as the AI may write it back: [ชื่อ1], [ชื่อ 1], [ ชื่อ1 ], ［ชื่อ1］, (ชื่อ1), [hn 2], [เลขบัตร-1] …
const RE = /[[［(（【]\s*(ชื่อ|HN|เลขบัตร|โทร)\s*[-_#]?\s*(\d{1,4})\s*[\]］)）】]/gi;

// text -> text with the real values back; a placeholder not in the map (the AI made it up) is left as it is.
// json = the reply is JSON text, so a value is put back JSON-escaped and the JSON stays valid.
function restore(text, map, json = false) {
    if (typeof text !== "string" || !map || !Object.keys(map).length) return text;
    return text.replace(RE, (whole, tag, num) => {
        const t = /^hn$/i.test(tag) ? "HN" : tag;
        const v = map["[" + t + Number(num) + "]"];
        if (typeof v !== "string") return whole;
        return json ? JSON.stringify(v).slice(1, -1) : v;
    });
}

// the reply payload -> the same payload with `text` (and an error's "Starts: …" head) restored and the counts added.
// A KEEP_PLACEHOLDERS feature gets the counts but keeps every placeholder.
function restoreReply(payload, masked, json = false, feature = "") {
    if (!payload || typeof payload !== "object" || !masked) return payload;
    const out = { ...payload };
    if (!KEEP_PLACEHOLDERS.includes(feature)) {
        if (typeof out.text === "string") out.text = restore(out.text, masked.map, json);
        if (typeof out.error === "string") out.error = restore(out.error, masked.map, false);
    }
    if (!out.error) out.pii = { ...masked.counts };
    return out;
}

module.exports = { FEATURES, KEEP_PLACEHOLDERS, URL, TIMEOUT_MS, OFFLINE, mask, restore, restoreReply };
