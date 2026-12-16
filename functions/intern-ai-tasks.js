// 🔒 2026-12-16: the intern page's AI calls as named tasks — the SERVER writes the prompt, picks the model and the reply size.
// The page sends { task, input }; callAIProxy swaps that for the request below before anything else runs. A caller cannot
// send its own instructions through a task (free text only ever sits in the data slot of a fixed prompt).
// Stage 2: callAIProxy refuses a non-admin request WITHOUT `task`, and the page no longer carries any of these prompts — this file is the only copy.
'use strict';

const MODEL = 'typhoon-v2.5-30b-a3b-instruct';
const LANG = { th: 'Thai', en: 'English', ko: 'Korean', ja: 'Japanese', zh: 'Simplified Chinese' };
const PRODUCT_CATEGORIES = {
    otc: 'OTC Medicine 일반의약품', supplement: 'Supplement 건강기능식품', cosmeceutical: 'Cosmeceutical 기능성화장품', medical_supply: 'Medical Supply 의료용품',
    mother_baby: 'Mother & Baby 유아용품', personal_care: 'Personal Care 생활용품', other: 'Other 기타'
};
const CODEX_LINES = {
    disease: [
        'NAME_EN: <disease name in English, or ->', 'NAME_TH: <Thai name, or ->', 'ICD10: <ICD-10 code ONLY if it is printed in the image, otherwise ->',
        'CATEGORY: <disease group or specialty, or ->', 'SYMPTOMS: <presenting symptoms on ONE line, items separated by ; or ->',
        'DIAGNOSIS: <diagnostic criteria / investigations on ONE line, ; separated, or ->', 'TREATMENT: <management / treatment on ONE line, ; separated, or ->'
    ],
    drug: [
        'GENERIC: <generic name, or ->', 'BRANDS: <brand names separated by commas, or ->', 'ATC: <ATC code ONLY if it is printed in the image, otherwise ->',
        'CLASS: <drug class, or ->', 'INDICATION: <indications on ONE line, ; separated, or ->', 'DOSING: <dosing on ONE line exactly as printed, ; separated, or ->',
        'SIDE_EFFECTS: <side effects on ONE line, ; separated, or ->'
    ]
};

class Bad extends Error {}
// free text: a string within the limit (too long is refused, never cut — a cut translation would look complete)
function text(v, max, name, need) {
    if (v === undefined || v === null) v = '';
    if (typeof v !== 'string') throw new Bad(name + ' must be text');
    if (need && !v.trim()) throw new Bad(name + ' is empty');
    if (v.length > max) throw new Bad(name + ' is too long (max ' + max + ' characters)');
    return v;
}
// a one-line field: line breaks folded to a space, so it cannot start a new instruction line
const line = (v, max, name, need) => text(v, max, name, need).replace(/\s+/g, ' ').trim();
const list = (v, n, max, name) => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string').slice(0, n).map(x => line(x, max, name)).filter(Boolean);

function translate(i) {
    if (!Object.prototype.hasOwnProperty.call(LANG, i.lang)) throw new Bad('lang');
    return { prompt: `Translate the following text to ${LANG[i.lang]}. Output ONLY the translation, no explanations, no quotes, no markdown fences.\n\n${text(i.text, 12000, 'text', true)}`, max: 8192 };
}
function codexVision(subject) {
    return () => ({
        prompt: 'You are reading an image about a ' + subject + ' (infographic, textbook page, package or label). Extract ONLY what is visible in the image. '
            + 'Reply with exactly these lines, one per line, in this order, and nothing else:\n'
            + CODEX_LINES[subject].join('\n') + '\n'
            + 'UNSURE: <anything unreadable or uncertain, or ->\n'
            + 'Write - when the image does not show it. Never invent codes, doses or facts. Keep the language of the image (Thai stays Thai, English stays English).',
        max: 2048, image: true
    });
}

// 🔒 stage 3: a translate task only translates text that is IN the document the page is showing (input.docId) — the server reads
// the document itself, so a caller cannot hand in a question of its own to be "translated" into an answer.
const DOC = { intern_quiz_translate: 'quizzes', intern_drug_translate: 'drug_codex', intern_disease_translate: 'disease_codex' };
const DOC_TTL = 60000, docs = new Map();   // one quiz is ~60 calls in a burst: read it once. shortcut: per-instance memory, an edit shows up to 60 s late (the page then shows the original text)
function texts(v, out) {
    if (typeof v === 'string') { if (v.trim()) out.add(v.trim()); }
    else if (Array.isArray(v) || (v && Object.getPrototypeOf(v) === Object.prototype)) for (const k of Object.keys(v)) texts(v[k], out);   // plain data only: never walks a Timestamp or a reference
    return out;
}
// → an error message, or null when the task may go on
async function fromDoc(db, task, input, now = Date.now()) {
    const col = DOC[task];
    if (!col) return null;
    const id = input && input.docId, key = col + '/' + id;
    if (typeof id !== 'string' || !/^[^/]{1,200}$/.test(id) || /^\.\.?$|^__.*__$/.test(id)) return 'AI task input: docId';
    let d = docs.get(key);
    if (!d || now - d.at > DOC_TTL) {
        const snap = await db.collection(col).doc(id).get();
        if (docs.size > 200) docs.clear();
        docs.set(key, d = { at: now, texts: snap.exists ? texts(snap.data(), new Set()) : null });
    }
    if (!d.texts) return 'AI task input: docId';
    if (typeof input.text !== 'string' || !d.texts.has(input.text.trim())) return 'AI task input: text is not part of this document';
    return null;
}

const TASKS = {
    intern_quiz_translate: translate, intern_drug_translate: translate, intern_disease_translate: translate,

    intern_quiz_next_topics(i) {
        if (!['en', 'ko', 'th'].includes(i.lang)) throw new Bad('lang');
        const title = line(i.title, 120, 'title'), tags = list(i.tags, 12, 60, 'tags'), weak = list(i.weak, 3, 60, 'weak');
        const score = Number.isInteger(i.score) && i.score >= 0 && i.score <= 100 ? i.score : null;
        return { prompt: [
            'You suggest topics for the NEXT quiz of a medical intern (pharmacy / medicine).',
            'The intern just finished a quiz.',
            'Quiz: ' + (title || '(untitled)'),
            'Tags: ' + (tags.join(', ') || '(none)'),
            score === null ? '' : 'Score: ' + score + '%',
            weak.length ? 'Weak areas: ' + weak.join(', ') : '',
            '',
            'Reply with exactly 4 lines. One topic per line, at most 28 characters each, no numbering, no bullets, no explanation.',
            'Mix: one follow-up on this quiz, one weak area (if any), two related topics worth learning next. A topic does NOT have to match an existing quiz.',
            'Do not repeat the quiz title. Write the topics in ' + LANG[i.lang] + '.'
        ].filter(x => x !== '').join('\n'), max: 1024 };
    },

    intern_product_description(i) {
        if (!Object.prototype.hasOwnProperty.call(PRODUCT_CATEGORIES, i.category)) throw new Bad('category');
        return { prompt: [
            'ตอบเป็นภาษาไทยเท่านั้น',
            '',
            'You are helping a Thai pharmacy write a short product blurb for its LINE MAN storefront.',
            '',
            'RULES:',
            '- 2 to 3 short sentences, under 400 characters in total.',
            '- Describe only what the product plainly is and what it is generally used for.',
            '- Do NOT invent dosing, indications, medical claims, ingredients, or any number that was not given to you.',
            '- If you are not sure what the product is, say so plainly instead of guessing.',
            '- Plain sentences only. No markdown, no bullets, no headings, no surrounding quotes.',
            '',
            'PRODUCT:',
            `<<<name>>> ${line(i.name, 200, 'name', true)}`,
            `<<<category>>> ${PRODUCT_CATEGORIES[i.category]}`,
            `<<<pack>>> ${line(i.pack, 120, 'pack') || '-'}`,
            '',
            'SELF-CHECK before answering: is every sentence Thai, and is every claim traceable to the PRODUCT block above?'
        ].join('\n'), max: 1024 };
    },

    intern_product_vision() {
        return { prompt: [
            'บรรทัด DESC ต้องเป็นภาษาไทยเท่านั้น',
            '',
            "You are reading a photo of a product box for a Thai pharmacy's storefront listing.",
            '',
            'Reply with EXACTLY these four lines and nothing else. No markdown, no fences, no commentary.',
            'NAME: <product name exactly as printed on the box, keeping its original language>',
            'PACK: <pack size printed on the box, e.g. 10 tablets/strip or 60 ml>',
            'CATEGORY: <one of: ' + Object.keys(PRODUCT_CATEGORIES).join(' | ') + '>',
            'DESC: <2-3 short Thai sentences on what it is and what it is generally used for>',
            '',
            'RULES:',
            '- Read ONLY what is visible in the photo.',
            '- Do NOT invent dosing, indications, ingredients, or any number that is not printed.',
            '- If a field is not legible, write exactly "-" for it. "-" is a correct answer; guessing is not.',
            '- Never state a price.',
            '',
            'SELF-CHECK before answering: are there exactly four lines, is DESC Thai, and is every word traceable to the photo?'
        ].join('\n'), max: 2048, image: true };
    },

    intern_drug_vision: codexVision('drug'),
    intern_disease_vision: codexVision('disease'),

    intern_case_daily_log(i) {
        return { prompt: ['Read this community pharmacy case note and sort it into labelled lines.',
            'Use only what the note says. Add no diagnosis, advice or plan of your own. If the note does not say, leave that label empty.',
            'Keep the language of the note; keep drug names and medical terms in English. One line per label, no other text.',
            'PT: sex and age', 'CC: chief complaint', 'HPI: present illness', 'PMH: past history', 'UD: underlying disease', 'MH: current drugs', 'ALL: drug allergy', 'DRPS: the problem or drug-related problem the note states',
            '', 'Note:', text(i.story, 2000, 'story', true)].join('\n'), max: 2048 };
    },

    intern_case_daily_log_check(i) {
        const plan = text(i.plan, 2000, 'plan'), asm = text(i.assessment, 2000, 'assessment');
        if (!plan.trim() && !asm.trim()) throw new Bad('plan or assessment is empty');
        return { prompt: ['A pharmacy student wrote this Plan and Assessment for a community pharmacy case.',
            'List at most 4 short points they have NOT covered, such as follow-up, red flags, counselling or drug choice reasons.',
            'Name the missing point only. Never write the plan or assessment for them, and never give the answer.',
            'Keep the language of the student. One point per line, each starting with "- ". If nothing important is missing, reply OK.',
            '', 'Case:', text(i.facts, 9000, 'facts'), '', 'Plan:', plan, '', 'Assessment:', asm].join('\n'), max: 1024 };
    }
};

// → { body } the request callAIProxy goes on with, or { error }
function build(task, input, visionData) {
    if (!Object.prototype.hasOwnProperty.call(TASKS, task)) return { error: 'Unknown AI task.' };
    let t;
    try { t = TASKS[task](input && typeof input === 'object' ? input : {}); }
    catch (e) { if (e instanceof Bad) return { error: 'AI task input: ' + e.message }; throw e; }
    const body = { provider: 'typhoon', model: MODEL, prompt: t.prompt, isJson: false, generationOptions: { maxOutputTokens: t.max }, feature: task };
    if (t.image) {
        const v = visionData || {};
        if (typeof v.image_base64 !== 'string' || !v.image_base64 || v.image_base64.length > 4000000 || !/^image\/(jpeg|png|webp)$/.test(v.image_mimetype)) return { error: 'AI task input: image' };
        body.visionData = { image_base64: v.image_base64, image_mimetype: v.image_mimetype };
    }
    return { body };
}

module.exports = { TASKS: Object.keys(TASKS), MODEL, build, fromDoc };
