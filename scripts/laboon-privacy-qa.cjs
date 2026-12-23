// Synthetic data only. Execute the actual case tools, stop at the AI boundary.
// scripts/ai-proxy-mask-check.cjs separately intercepts the provider after masking.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = f => fs.readFileSync('public/' + f, 'utf8');
const html = read('admin.html');
const cut = (a, b) => {
    const i = html.indexOf(a), j = html.indexOf(b, i + a.length);
    assert.ok(i > 0 && j > i, a);
    return html.slice(i, j);
};
const item = Object.freeze({
    id: 'DocNotForAI', caseId: '98017654', caseIdPrev: 'PREV.99/5', caseGroup: { base: 'BASE-XY' },
    customer: 'คุณสมมติ ทดสอบ', displayName: 'DemoIntern', userId: 'DemoUID', customerTel: '0001112222',
    disease: 'cough คุณสมมติ  ทดสอบ 98017654', diseaseSystemLabel: 'Respiratory BASE-XY',
    note: 'สมมติ ทดสอบ cough for two days, 120 mg. AliasXX HN: 555-0123 HN: 9801-7654 / 98017654 / PREV.99/5, BASE-XY. DemoIntern DemoUID 0001112222',
    editHistory: [{ field: 'customer', from: 'AliasXX', to: 'คุณสมมติ ทดสอบ' }],
    privacyConsent: { details: true }
});
const els = {}, el = id => els[id] ||= { value: '', innerHTML: '', style: {}, dataset: {}, querySelector: () => null };
const hidden = /DocNotForAI|สมมติ|ทดสอบ|DemoIntern|DemoUID|9801|7654|PREV|BASE-XY|000111|EditOnly|XQ-887|AliasXX|555-0123/i;
const safe = text => { assert.doesNotMatch(text, hidden); assert.match(text, /cough/); };
const sent = new Map();
let quiz;
const ctx = {
    document: { addEventListener() {}, getElementById: el, createElement: () => ({}), head: { appendChild() {} } },
    getAlabastaCaseById: id => id === item.id ? item : null, casesData: [item],
    textAIModel: () => 'test', forceShowModal() {}, forceHideModal() {}, showToast() {},
    confirm: () => true, alert: m => assert.fail(m), safeJsonParse: JSON.parse, escapeHtml: s => s,
    piiPostSweep: () => [], openQuizModal() {}, setTimeout: f => f(), fillQuizForm: q => { quiz = q; },
    callUniversalAI: async (model, prompt, json, vision, key, opts) => {
        assert.equal(vision, null);
        sent.set(opts.feature, { prompt, json });
        if (opts.feature === 'casecard_image') return { text: 'data:image/png;base64,AA==' };
        if (opts.feature === 'case_to_quiz') return { tokens: 1, text: '{"questions":[{"q":"test"}]}' };
        if (opts.feature === 'case_note_translate') return { text: '{"en":"cough"}' };
        return { text: 'Case A · cough · [patient]' };
    }
};
ctx.window = ctx;
vm.createContext(ctx);
for (const file of ['pii-mask.js', 'case-review-ai.js', 'case-article.js']) vm.runInContext(read(file), ctx);
vm.runInContext([
    cut('function buildAlabastaCaseSnapshot(', 'function getAlabastaCaseTaxonomy('),
    cut('function closeAlabastaLaboonModal(', 'function closeAlabastaPoneglyphModal('),
    cut('async function translateEditCaseNote(', 'function ecnSetMetaText('),
    cut('function buildCaseToQuizPrompt(', 'window.applyQuizImprovements ='),
    cut('async function translateAlabastaSummaryToEnglish(', 'function alabastaCaseCardDispensed('),
    cut('async function refineAlabastaCaseCardPromptWithModel(', 'function setAlabastaCaseCardImageLoadingState('),
    cut('async function alabastaCaseCardMakeImage(', 'function buildAlabastaPoneglyphDraft(')
].join('\n'), ctx);

(async () => {
    ctx.openAlabastaLaboon(item.id);
    const output = el('alabasta-laboon-output');
    safe(output.value);
    assert.match(output.value, /Case A/);
    assert.equal(el('alabasta-laboon-ref').textContent, item.caseId, 'reference stays in admin UI only');
    output.value += '\n' + item.note;
    ctx.sendAlabastaCaseToLaboon();
    safe(el('tts-input').value);
    ctx.openAlabastaLaboon(item.id);
    await ctx.generateAlabastaLaboonBrief();
    const brief = sent.get('laboon_brief');
    assert.equal(brief.json, false);
    assert.doesNotMatch(brief.prompt, /Case Ref:|Customer:|User:|Submitted At:/);
    assert.match(brief.prompt, /Case A[\s\S]*120 mg/);
    assert.match(output.value, /Case A · cough/);
    ctx.sendAlabastaCaseToLaboon();
    safe(el('tts-input').value);

    for (const build of [ctx.caseReviewAi.buildPrompt, ctx.caseArticle.prompt]) {
        safe(build(item));
        assert.doesNotMatch(build({ ...item, note: 'x'.repeat(1496) + '98017654' }), hidden);
    }
    el('edit-case-note-id').value = item.id;
    el('edit-case-note-ref').value = 'XQ-887';
    el('edit-case-note-customer').value = 'EditOnly';
    el('edit-case-note-text').value = item.note + ' EditOnly XQ-887';
    await ctx.translateEditCaseNote();
    await ctx.generateQuizFromCase(item.id);
    safe(JSON.stringify(quiz));

    el('alabasta-case-card-id').value = item.id;
    for (const field of ['safe-summary', 'taxonomy', 'prompt']) el('alabasta-case-card-' + field).value = item.note;
    el('alabasta-case-card-safe-payload').value = JSON.stringify({ title: item.disease });
    await ctx.translateAlabastaSummaryToEnglish(item.note, item.disease, true, item);
    await ctx.refineAlabastaCaseCardPromptWithModel('test');
    await ctx.alabastaCaseCardMakeImage(item, item.note, 'test', 'ai');
    for (const feature of ['laboon_brief', 'case_note_translate', 'case_to_quiz', 'casecard_translate', 'casecard_prompt', 'casecard_image']) {
        assert.ok(sent.has(feature), feature);
        safe(sent.get(feature).prompt);
    }
    assert.equal(ctx.piiAi.caseText('Cough Q.A+(X) HN 771-123', { customer: 'Q.A+(X)', caseId: 'HN 771123' }), 'Cough [patient] HN [case]');
    assert.equal(ctx.piiAi.caseText('120 mg', { caseId: '2' }), '120 mg');
    assert.equal(ctx.piiAi.caseText('John 20 HN 12345', {}), 'John 20 [case]');
    ctx.openAlabastaLaboon(item.id);
    ctx.callUniversalAI = async () => { throw new Error(ctx.piiAi.OFFLINE); };
    await ctx.generateAlabastaLaboonBrief();
    assert.equal(el('alabasta-laboon-meta').textContent, ctx.piiAi.OFFLINE);
    assert.equal(el('alabasta-laboon-generate-btn').disabled, false);
    safe(output.value);
    console.log('PASS: anonymous Laboon manual + generated handoff, note translation, review, quiz, article, card translation/refinement/image');
})().catch(e => { console.error(e); process.exitCode = 1; });
