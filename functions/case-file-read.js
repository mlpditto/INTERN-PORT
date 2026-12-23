// V102.547: the PDF an intern attaches to a Case. Text only: never a score, never a verdict. The patient's identifiers must not come back into Firestore.
// V102.794 (owner 2026-12-23): nothing is read after Send any more. The admin covers names, HN and the rest in the browser (public/case-cover.js) and
// only those finished JPEG pages come here. This module never opens the stored file, so an uncovered PDF or photo has no way to a vendor.
// V102.550: the admin can pick another reader, and only then do the covered pages go to that vendor.
// V102.713 (owner 2026-11-28): the default reader is iApp OpenThai OCR (Thai print, tables) → Gemini on the TEXT only, with the same rules: it
// sorts the lines under their headings and writes [hidden] for any patient identifier, so the raw OCR text is never stored.
// Too little text from iApp (handwriting) → Gemini reads the covered pictures.
const axios = require('axios');
const { extractJson } = require('./modern-ai');

const MODEL = 'gemini-3.8-flash', IAPP = 'iapp-gemini';
const READERS = { [IAPP]: 'iapp', [MODEL]: 'gemini-aistudio', 'claude-opus-5-6': 'anthropic', 'gpt-6-sol': 'openai' };
const MAX_PAGES = 30, MAX_B64 = 2 * 1024 * 1024, MAX_TOTAL = 18 * 1024 * 1024;   // base64 length; the same limits as public/case-cover.js
const THIN = 40;   // fewer letters than this per page from iApp = probably handwriting → Gemini reads the pictures
const LIM = { rows: 240, label: 60, text: 1000, marks: 20, parts: 20 };
const MAX_OUT = 32000, TIMEOUT = 270000;
const IAPP_TIME = 150000;   // all pages together: a long file on a slow day must leave Gemini time inside the function's 300 s
const KINDS = ['hn', 'name', 'id', 'address', 'phone'];

const PROMPT = 'These images are the pages, in order, of a pharmacy intern\'s case log, typed, scanned or handwritten, in Thai and English. Copy what is written, line by line, in reading order, in the same language. '
    + 'Do not correct, translate, summarise or judge it. Use the printed heading as the label when there is one (CC, HPI, PMH, U/D, MH, ALL, DRPs, Plan, Assessment), otherwise "Note". '
    + 'Set unsure true on a line when you cannot read it with confidence. '
    + 'NEVER copy a patient name, HN, national ID number, address or phone number: write [hidden] in its place and add one entry to identifiers with its page and kind. '
    + 'A black bar or a covered area is not an identifier. Do not guess a covered value. '
    + 'One file can hold several patient cases. A case often starts halfway down a page and runs onto the next. List every case in cases, in reading order, with a short clinical title (never an identifier) and pageFrom, pageTo: two cases can share a page. Give every row its case number, starting at 1. Always give your best split: the admin checks it.';
// the same job on iApp's text: no page is sent, only what iApp read on the covered pages (a name the admin missed must not come back)
const TEXT_PROMPT = 'Below is the OCR text (Markdown, tables as HTML) of a pharmacy intern\'s case log, in Thai and English, page by page after "=== page N ===". ' + PROMPT.replace(/^These images are the pages, in order, of a pharmacy intern\'s case log, typed, scanned or handwritten, in Thai and English\. /, '')
    + ' Set unsure true on a line whose OCR text looks broken or garbled.';
const SYSTEM = 'Answer ONLY with JSON of the form {"pages":3,"rows":[{"page":1,"case":1,"label":"CC","text":"...","unsure":false}],"identifiers":[{"page":1,"kind":"hn"}],"cases":[{"title":"COPD exacerbation","pageFrom":1,"pageTo":3}]}. kind is one of hn, name, id, address, phone.';

function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, max); }

// only this intern's own folder, one flat file name: the path comes from a field the intern wrote
function allowedPath(path, authUid) {
    return !!authUid && typeof path === 'string' && path.startsWith('case-files/' + authUid + '/') && /^case-files\/[^/]+\/[A-Za-z0-9_-]+\.(pdf|jpg|png|webp)$/.test(path);
}

// covered pages only: a PDF, a PNG or a page over the limit cannot come through here
function validImages(images) {
    return Array.isArray(images) && images.length >= 1 && images.length <= MAX_PAGES
        && images.every(s => typeof s === 'string' && s.length > 100 && s.length <= MAX_B64 && s.startsWith('/9j/'))
        && images.reduce((n, s) => n + s.length, 0) <= MAX_TOTAL;
}

// null = not usable; never throws
function parseRead(raw) {
    let j;
    try { j = JSON.parse(String(raw || '').replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch (e) { return null; }
    if (!j || !Array.isArray(j.rows)) return null;
    const page = v => { const n = Math.floor(Number(v)); return n >= 1 && n <= 999 ? n : 1; };
    const rows = j.rows.slice(0, LIM.rows).map(r => ({ page: page(r && r.page), ...(Number.isInteger(r && r.case) && r.case > 0 ? { case: r.case } : {}), label: clean(r && r.label, LIM.label) || 'Note', text: clean(r && r.text, LIM.text), unsure: !!(r && r.unsure) })).filter(r => r.text);
    const identifiers = (Array.isArray(j.identifiers) ? j.identifiers : []).slice(0, LIM.marks).map(m => ({ page: page(m && m.page), kind: KINDS.includes(m && m.kind) ? m.kind : 'name' }));
    if (!rows.length && !identifiers.length) return null;
    const pages = Math.max(page(j.pages), ...rows.map(r => r.page), ...identifiers.map(m => m.page));
    const found = (Array.isArray(j.cases) ? j.cases : []).slice(0, LIM.parts).map((c, i) => ({ no: i + 1, title: clean(c && c.title, LIM.label), from: page(c && c.pageFrom), to: page(c && c.pageTo) }));
    const many = found.length > 1, usable = many && validParts(found, pages);   // the admin checks every split, so Gemini's best try goes through
    return { pages, rows, identifiers, parts: usable ? found : [], ...(many && !usable ? { unsplit: true } : {}) };
}

// in order, no page left out; the next case may start on the page the last one ended on
function validParts(parts, pages) {
    if (!Array.isArray(parts) || !parts.length || parts.length > LIM.parts) return false;
    let end = 0;
    for (const p of parts) {
        if (!p || !Number.isInteger(p.from) || !Number.isInteger(p.to) || p.to < p.from) return false;
        if (end ? p.from !== end && p.from !== end + 1 : p.from !== 1) return false;
        end = p.to;
    }
    return end === pages;
}

function partRead(read, part) {
    const inside = x => x.page >= part.from && x.page <= part.to;
    const own = r => (part.no && r.case ? r.case === part.no : inside(r));   // the reader's own case number; a page can hold two cases
    return { pages: part.to - part.from + 1, rows: read.rows.filter(own), identifiers: read.identifiers.filter(inside) };
}

// One real Case per part: the sent case stays as the first card, so its +0.1 and mirror are untouched. Reviewed cards are never removed.
async function applySplit(db, ref, c, parts, read, FieldValue) {
    const groupId = (c.caseGroup && c.caseGroup.id) || ref.id, base = (c.caseGroup && c.caseGroup.base) || c.caseId;
    const snap = await db.collection('cases').where('caseGroup.id', '==', groupId).get();
    const docs = snap.empty ? [{ ref, data: c }] : snap.docs.map(d => ({ ref: d.ref, data: d.data() })).sort((a, b) => a.data.caseGroup.index - b.data.caseGroup.index);
    if (docs.slice(parts.length).some(d => (d.data.status || 'pending') !== 'pending')) throw new Error('reviewed card');
    const first = docs[0].data, stamp = FieldValue.serverTimestamp(), batch = db.batch();
    docs.slice(parts.length).forEach(d => batch.delete(d.ref));
    parts.forEach((part, i) => {
        const doc = docs[i], total = parts.length;
        const fields = {
            caseId: total > 1 ? `${base} · ${i + 1}/${total}` : base,
            caseGroup: total > 1 ? { id: groupId, base, index: i + 1, total, from: part.from, to: part.to, title: part.title, filePages: read.pages } : FieldValue.delete(),
            caseFile: first.caseFile,
            caseFileRead: { status: 'done', model: read.model || MODEL, at: stamp, ...partRead(read, part) }
        };
        if (doc) { batch.update(doc.ref, fields); return; }
        const { authUid, userId, displayName, pictureUrl, customer, customerTel, disease, diseaseSystemKey, diseaseSystemLabel, timestamp } = first;
        batch.set(db.collection('cases').doc(), { authUid, userId, displayName, pictureUrl, customer, customerTel, disease, diseaseSystemKey, diseaseSystemLabel, symptomTags: [], note: '', status: 'pending', timestamp, ...fields });
    });
    await batch.commit();
    return parts.length;
}

async function readClaude(images, key, model) {
    const files = images.map(data => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }));
    const res = await axios.post('https://api.anthropic.com/v1/messages', {
        model, max_tokens: MAX_OUT, output_config: { effort: 'low' }, system: SYSTEM, fallbacks: 'default',
        messages: [{ role: 'user', content: [...files, { type: 'text', text: PROMPT }] }]
    }, { timeout: TIMEOUT, maxBodyLength: Infinity, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'Content-Type': 'application/json' } });
    if (res.data.stop_reason !== 'end_turn') throw new Error('Claude file read incomplete: ' + res.data.stop_reason);
    const u = res.data.usage || {}, text = (res.data.content || []).filter(c => c.type === 'text').map(c => c.text || '').join('');
    return { read: parseRead(extractJson(text)), inputTokens: u.input_tokens || 0, outputTokens: u.output_tokens || 0, tokens: (u.input_tokens || 0) + (u.output_tokens || 0) };
}

async function readOpenAI(images, key, model) {
    const files = images.map(data => ({ type: 'input_image', image_url: 'data:image/jpeg;base64,' + data }));
    const res = await axios.post('https://api.openai.com/v1/responses', {
        model, store: false, reasoning: { effort: 'low' }, instructions: SYSTEM, text: { format: { type: 'json_object' } }, max_output_tokens: MAX_OUT,
        input: [{ role: 'user', content: [...files, { type: 'input_text', text: PROMPT }] }]
    }, { timeout: TIMEOUT, maxBodyLength: Infinity, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } });
    const u = res.data.usage || {}, text = (res.data.output || []).flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text || '').join('');
    return { read: parseRead(extractJson(text)), inputTokens: u.input_tokens || 0, outputTokens: u.output_tokens || 0, tokens: u.total_tokens || 0 };
}

async function readGemini(parts, prompt, key, timeout = TIMEOUT) {
    const res = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`, {
        contents: [{ role: 'user', parts: [...parts, { text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
        systemInstruction: { parts: [{ text: SYSTEM }] }
    }, { timeout, maxBodyLength: Infinity });
    const answer = (((res.data.candidates || [])[0] || {}).content || {}).parts;
    const usage = res.data.usageMetadata || {};
    return { read: parseRead((answer || []).map(p => p.text || '').join('')), inputTokens: usage.promptTokenCount || 0, outputTokens: usage.candidatesTokenCount || 0, tokens: usage.totalTokenCount || 0 };
}

// iApp OpenThai OCR Markdown, one covered page per request, four at a time → "=== page N ===" sections. Never stored, never logged.
// Out of time or a failed page: no further page goes to iApp, and Gemini reads the pictures instead.
async function iappText(images, key) {
    const pages = new Array(images.length), end = Date.now() + IAPP_TIME;
    let next = 0;
    const work = async () => {
        while (next < images.length) {
            const i = next++, form = new FormData(), left = end - Date.now();
            if (left <= 0) throw new Error('out of time at page ' + (i + 1) + ' of ' + images.length);
            form.append('file', new Blob([Buffer.from(images[i], 'base64')], { type: 'image/jpeg' }), 'page.jpg');
            const d = (await axios.post('https://api.iapp.co.th/v3/store/ocr/document/markdown', form, { headers: { apikey: key }, timeout: Math.min(60000, left), maxBodyLength: Infinity, maxContentLength: Infinity })).data || {};
            pages[i] = Array.isArray(d.pages) && d.pages.length ? d.pages.map(p => String(p.markdown || '')).join('\n') : String(d.markdown || '');
        }
    };
    await Promise.all(Array.from({ length: Math.min(4, images.length) }, () => work().catch(e => { next = images.length; throw e; })));
    const letters = pages.reduce((n, p) => n + p.replace(/<[^>]+>|[\s#*|>_-]/g, '').length, 0);
    return { text: pages.map((p, i) => '=== page ' + (i + 1) + ' ===\n' + p).join('\n\n'), thin: letters / pages.length < THIN };
}

// images = the covered pages, base64 JPEG, in order. The file itself never comes here.
// out.model = the reader that really answered: iApp → Gemini text, or Gemini on the pictures when iApp's text was too thin or iApp failed
async function readPages(images, keys, model = IAPP) {
    const start = Date.now(), left = () => TIMEOUT - (Date.now() - start);
    if (READERS[model] === 'anthropic') return { ...(await readClaude(images, keys.anthropic, model)), model };
    if (READERS[model] === 'openai') return { ...(await readOpenAI(images, keys.openai, model)), model };
    if (READERS[model] === 'iapp' && keys.iapp) {
        let ocr = null;
        try { ocr = await iappText(images, keys.iapp); } catch (e) { console.warn('[case-file-read] iApp', e.response ? e.response.status : e.message); }
        if (ocr && !ocr.thin) return { ...(await readGemini([{ text: ocr.text }], TEXT_PROMPT, keys.gemini, left())), model: IAPP, iappPages: images.length };
    }
    return { ...(await readGemini(images.map(data => ({ inlineData: { mimeType: 'image/jpeg', data } })), PROMPT, keys.gemini, left())), model: MODEL };
}

module.exports = { MODEL, IAPP, READERS, MAX_PAGES, MAX_B64, MAX_TOTAL, THIN, TEXT_PROMPT, allowedPath, validImages, parseRead, readPages, validParts, partRead, applySplit };
