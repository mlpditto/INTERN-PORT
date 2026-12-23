// Run with Playwright installed, or set PLAYWRIGHT_MODULE to its package path.
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dir = path.resolve(__dirname, '../public');
const html = fs.readFileSync(path.join(dir, 'admin.html'), 'utf8');
const modal = html.slice(html.indexOf('    <div id="alabastaCaseCardModal"'), html.indexOf('    <!-- V94.32 Phase 3 escalation: off-screen'));
const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]);
for (const match of html.matchAll(/<link[^>]*href="([^"?]+\.css)[^"]*"[^>]*>/gi)) {
    if (!match[1].includes('://') && fs.existsSync(path.join(dir, match[1]))) styles.push(fs.readFileSync(path.join(dir, match[1]), 'utf8'));
}
const extract = (start, end) => html.slice(html.indexOf(start), html.indexOf(end, html.indexOf(start)));
(async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
        page.on('dialog', dialog => dialog.dismiss());
        await page.route('https://studio.test/**', r => r.fulfill({body:'<html></html>', contentType:'text/html'}));
        await page.goto('https://studio.test/');
        await page.setContent('<style>' + styles.join('\n') + '</style>' + modal);
        // its own <style>, like the page's own <link>: an unclosed block at the end of another sheet must not swallow it
        await page.addScriptTag({ path: path.join(dir, 'pii-mask.js') });
        await page.addStyleTag({content: fs.readFileSync(path.join(dir, 'case-split-studio.css'), 'utf8')});
        await page.evaluate(() => {
            window.rebuilds = 0; window.requests = []; window.writes = []; window.failImage = false;
            window.getAlabastaCaseById = () => ({note:'sample'});
            window.getCaseCardCompositeMode = () => localStorage.getItem('test-mode') || 'ai';
            window.selectCaseCardCompositeMode = mode => localStorage.setItem('test-mode',mode);
            window.getCaseCardLayout = () => (localStorage.getItem('test-mode')==='html-overlay' ? 'minimal' : (localStorage.getItem('test-layout') || 'infographic'));
            window.selectCaseCardLayout = layout => localStorage.setItem('test-layout',layout);
            window.switchAndRegenerateAlabastaCaseCard = value => document.getElementById('alabasta-case-card-model').value = value;
            window.rebuildAlabastaCaseCardPromptFromInputs = async () => {
                rebuilds++;
                document.getElementById('alabasta-case-card-prompt').value = 'rebuilt prompt';
                return 'rebuilt prompt';
            };
            window.refineAlabastaCaseCardPromptWithSelectedModel = async () => { document.getElementById('alabasta-case-card-prompt').value = 'refined prompt'; };
            window.buildSafeAlabastaCaseVisualPayload = () => ({visualMode:'educational_case_card'});
            window.fbSets = [];
            window.CASE_SYSTEM_BY_KEY = { skin: { label: { en: 'Skin', ko: '피부', th: 'ระบบผิวหนัง' } } };
            window.db = {collection:()=>({doc:()=>({update:async value=>writes.push(value), get:async()=>({exists:true,data:()=>({tally:{'gpt-image-2_5-flare':{infographic:{up:2,down:1}}}})}), set:async (data,opts)=>fbSets.push({data,opts})})})};
            window.firebase = {firestore:{FieldValue:{serverTimestamp:()=>123, increment:n=>({inc:n})}}};
            window.ALLOWED_EMAIL = 'test'; window.syncAlabastaCaseBridgeMarker = () => {};
            window.callUniversalAI = async (model, prompt) => {
                requests.push({model,prompt});
                await new Promise(resolve=>setTimeout(resolve,60));
                if (failImage) throw new Error('test failure');
                return {model, text:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='};
            };
            document.getElementById('alabasta-case-card-id').value='test-case';
            document.getElementById('alabasta-case-card-safe-summary').value='Reviewed summary';
            document.getElementById('alabasta-case-card-prompt').value='Edited prompt';
            document.getElementById('alabastaCaseCardModal').style.display='flex';
        });
        for (const [start,end] of [
            ['        function setAlabastaCaseCardImageLoadingState(', '        async function populateAlabastaCaseCardModal('],
            ['        // V102.438 (owner): the medicine dispensed', '        async function rebuildAlabastaCaseCardPromptFromInputs('],
            ['        async function saveAlabastaCaseCardScaffold()', '        // V94.32 Phase 3 escalation: HTML overlay'],
            ['        // V102.425: the case id sits', '        async function _renderCaseCardHtmlComposite('],
            ['        async function generateAlabastaCaseCardImage()', '        function buildAlabastaPoneglyphDraft']
        ]) await page.addScriptTag({content:extract(start,end)});
        await page.addScriptTag({content:fs.readFileSync(path.join(dir,'case-studio-steps.js'),'utf8')});
        await page.evaluate(()=>document.dispatchEvent(new Event('DOMContentLoaded')));
        // ONE page (V102.408): no steps, no Continue / Back; summary + source + prompt on the left; image settings, preview and actions on the right
        assert.equal(await page.locator('.case-studio-workflow, .case-studio-panel[data-step]').count(),0,'no step bar / step panels');
        for (const name of ['Continue','Back','Edit settings']) assert.equal(await page.getByRole('button',{name,exact:true}).count(),0,name+' is gone');
        assert.equal(await page.evaluate(()=>document.querySelectorAll('.case-studio-inputs #alabasta-case-card-safe-summary, .case-studio-inputs #alabasta-case-card-prompt, .case-studio-inputs .alabasta-casecard-details').length),3,'summary, prompt and source on the left');
        assert.equal(await page.evaluate(()=>!!document.querySelector('.case-studio-preview > .case-studio-settings .cs-seg')),true,'image settings on the right, above the preview');
        assert.equal(await page.locator('#alabasta-case-card-save-btn').isHidden(),true,'Save draft waits for an image');
        assert.equal(await page.evaluate(()=>rebuilds),0);
        // chip rails (quiz-cover look): 2 modes, 5 models; the selects are hidden value holders; the active chip is amber
        assert.equal(await page.locator('#cs-mode-lbl + .cs-seg button').count(),2);
        // V102.417 lean: one row of short template names, the Mode switch on the heading row, only one fold open, the footer always in view
        await page.setViewportSize({width:1440,height:640});
        const lean = await page.evaluate(()=>{
            const q = s => document.querySelector(s), r = el => el.getBoundingClientRect();
            const tpl = q('#cs-layout-lbl + .cs-seg'), mode = q('.cs-mode-inline'), h4 = q('.case-studio-settings h4'), gen = q('#alabasta-case-card-generate-btn'), shell = q('.alabasta-casecard-shell');
            return { tplH: Math.round(r(tpl).height), modeAbs: getComputedStyle(mode).position, modeOnHeading: r(mode).top < r(tpl).top && Math.abs(r(mode).top - r(h4).top) < 12, tplLabels: [...tpl.querySelectorAll('button')].map(e => e.textContent.trim()), genInHeader: !!gen.closest('.alabasta-casecard-header'), genInView: r(gen).bottom <= innerHeight + 1, footShown: getComputedStyle(q('.alabasta-casecard-footer')).display !== 'none', shellScrolls: shell.scrollHeight > shell.clientHeight + 1 };
        });
        assert.ok(lean.tplH <= 44, 'the template rail is ONE row: ' + lean.tplH);
        assert.ok(await page.locator('#cs-model-lbl + .cs-seg').evaluate(el => el.getBoundingClientRect().height) <= 44, 'the model chips are ONE single line');
        // V102.418: numbered steps on the headings, drawn by CSS (no text added → the labels stay as they were)
        // V102.428: two numbered headings — the status line moved into the bar on the image and only shows when the image is stale
        assert.deepEqual(await page.evaluate(() => ['#alabasta-case-card-step-1 > label', '.case-studio-settings h4'].map(s => { const e = document.querySelector(s); return [e.dataset.n, getComputedStyle(e, '::before').content]; })), [['1', '"1"'], ['2', '"2"']], 'steps 1-2');
        assert.equal(await page.evaluate(() => !!document.querySelector('.alabasta-genmage-toolbar-meta .case-studio-workflow-status') && getComputedStyle(document.querySelector('.case-studio-workflow-status')).display), 'none', 'the status sits in the image bar, quiet until stale');
        assert.equal(await page.locator('.case-studio-settings h4').innerText(), 'Image');
        assert.equal(lean.modeAbs, 'absolute'); assert.equal(lean.modeOnHeading, true, 'Mode sits on the Image heading row');
        assert.deepEqual(lean.tplLabels, ['📊 Case', '🍽️ Lifestyle', '🫃 Symptoms', '✅ Self-care', '✨ Minimal'], 'short labels');
        // V102.428 lean A: Save draft · Generate live on the one-line header (no footer); the modal fits the screen, nothing to scroll
        // V102.435: no text Close button (✕ is the one way out)
        assert.deepEqual(await page.evaluate(()=>({ btn: !!document.querySelector('.alabasta-casecard-header [onclick="closeAlabastaCaseCardModal()"]') || !!document.querySelector('.alabasta-casecard-action-group [onclick="closeAlabastaCaseCardModal()"]'), x: !!document.querySelector('#alabastaCaseCardModal .close-modal[onclick="closeAlabastaCaseCardModal()"]') })), { btn: false, x: true }, 'Close button gone, ✕ stays');
        assert.deepEqual([lean.genInHeader, lean.genInView, lean.footShown, lean.shellScrolls], [true, true, false, false], 'actions on the header, no footer, the modal does not scroll: ' + JSON.stringify(lean));
        assert.deepEqual(await page.locator('#cs-model-lbl + .cs-seg button').evaluateAll(els=>els.map(e=>e.textContent.trim().replace(/\s*★$/,''))),['3','2 Lite','Pro','Image 2','Flare','Sunburst','Grok 2.0'],'short model names');
        assert.ok((await page.locator('#cs-model-lbl + .cs-seg button[data-value="as/gemini-nano-banana-3"]').getAttribute('title')).includes('Nano Banana 3'),'the full name stays in the tooltip');
        await page.evaluate(()=>{ document.getElementById('alabasta-case-card-step-2').open = true; });
        await page.waitForFunction(()=>document.getElementById('alabasta-case-card-step-2').open);
        await page.evaluate(()=>{ document.querySelector('.alabasta-casecard-details').open = true; });
        await page.waitForFunction(()=>document.querySelector('.alabasta-casecard-details').open);
        assert.equal(await page.evaluate(()=>document.getElementById('alabasta-case-card-step-2').open),false,'opening the source details closes the prompt fold');
        await page.evaluate(()=>{ document.getElementById('alabasta-case-card-step-2').open = true; });
        await page.waitForFunction(()=>document.getElementById('alabasta-case-card-step-2').open);
        assert.equal(await page.evaluate(()=>document.querySelector('.alabasta-casecard-details').open),false,'and the other way round');
        await page.evaluate(()=>{ document.getElementById('alabasta-case-card-step-2').open = false; });
        assert.equal(await page.locator('#cs-model-lbl + .cs-seg button').count(),7,'five Gemini / GPT chips + Muse Image 2 + Grok Imagine');
        // V102.429 style 5: the models sit in one pill per maker, the logo once at its start (no logo inside a chip)
        assert.deepEqual(await page.locator('#cs-model-lbl + .cs-seg > .cs-maker').evaluateAll(gs=>gs.map(g=>[g.dataset.owner, g.firstElementChild.matches('.cs-logo[data-owner="'+g.dataset.owner+'"]'), [...g.querySelectorAll('button')].map(b=>b.textContent.trim().replace(/\s*★$/,''))])),
            [['gemini',true,['3','2 Lite','Pro']],['meta',true,['Image 2']],['openai',true,['Flare','Sunburst']],['grok',true,['Grok 2.0']]],'Gemini · Meta · OpenAI · Grok, one logo each');
        assert.equal(await page.locator('#cs-model-lbl + .cs-seg button .cs-logo').count(),0,'no logo repeated inside the chips');
        // layout rail: Infographic (default) | Minimal; the HTML-overlay mode forces minimal and locks the rail
        assert.equal(await page.locator('#cs-layout-lbl').innerText(),'Template');
        assert.deepEqual(await page.locator('#cs-layout-lbl + .cs-seg button').evaluateAll(els=>els.map(e=>e.dataset.value)),['infographic','lifestyle','symptoms','selfcare','minimal'],'five templates');
        assert.equal(await page.locator('#cs-layout-lbl + .cs-seg button[aria-checked=true]').getAttribute('data-value'),'infographic','the case infographic is the default');
        for (const t of ['lifestyle','symptoms','selfcare']) {
            await page.locator('#cs-layout-lbl + .cs-seg button[data-value="'+t+'"]').click();
            await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
            assert.equal(await page.evaluate(()=>localStorage.getItem('test-layout')),t,'the '+t+' chip drives the template');
            assert.equal(await page.locator('#cs-layout-lbl + .cs-seg button[aria-checked=true]').getAttribute('data-value'),t);
        }
        await page.locator('#cs-layout-lbl + .cs-seg button[data-value="infographic"]').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        // V102.416: the prompt sits right under the summary; the long source details come last
        assert.deepEqual(await page.evaluate(()=>[...document.querySelector('.case-studio-inputs .case-studio-panel').children].map(e=>e.id||e.className.split(' ')[0])),['alabasta-case-card-step-1','alabasta-case-card-step-2','alabasta-casecard-details'],'summary → prompt → source details');
        // a one-line hint for the chosen model, a ★ on the model suggested for the template (nothing switches by itself), our own votes
        const rail = '#cs-model-lbl + .cs-seg button';
        assert.equal(await page.locator('.cs-model-hint').innerText(),'Good all-round · fast enough','the hint of the chosen model');
        assert.deepEqual(await page.locator(rail+'.cs-sug').evaluateAll(els=>els.map(e=>e.dataset.value)),['gpt-image-2.6-sunburst'],'★ on Sunburst for the case infographic');
        assert.equal(await page.locator('#case-studio-image-model').inputValue(),'as/gemini-nano-banana-3','the model is NOT switched by the suggestion');
        await page.locator('#cs-layout-lbl + .cs-seg button[data-value="selfcare"]').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        assert.deepEqual(await page.locator(rail+'.cs-sug').evaluateAll(els=>els.map(e=>e.dataset.value)),['gpt-image-2.6-flare'],'the ★ follows the template');
        assert.ok((await page.locator(rail+'[data-value="gpt-image-2.6-flare"]').getAttribute('title')).includes('Fast drafts') && (await page.locator(rail+'[data-value="gpt-image-2.6-flare"]').getAttribute('title')).includes('👍 2/3 here'), 'the chip title: hint + the saved votes');
        await page.locator('#cs-layout-lbl + .cs-seg button[data-value="infographic"]').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        assert.equal(await page.locator('#cs-layout-lbl + .cs-seg button[aria-checked=true]').getAttribute('data-value'),'infographic','infographic is the default');
        await page.locator('#cs-layout-lbl + .cs-seg button[data-value="minimal"]').click();
        assert.equal(await page.evaluate(()=>localStorage.getItem('test-layout')),'minimal');
        await page.locator('#cs-layout-lbl + .cs-seg button[data-value="infographic"]').click();
        await page.locator('#cs-mode-lbl + .cs-seg button[data-value="html-overlay"]').click();
        assert.equal(await page.locator('#cs-layout-lbl + .cs-seg button').evaluateAll(els=>els.every(e=>e.disabled)),true,'illustration-only mode locks the layout');
        assert.equal(await page.locator('#cs-layout-lbl + .cs-seg button[aria-checked=true]').getAttribute('data-value'),'minimal','and shows minimal');
        await page.locator('#cs-mode-lbl + .cs-seg button[data-value="ai"]').click();

        assert.equal(await page.locator('#case-studio-image-model, #case-studio-mode').evaluateAll(els=>els.every(el=>el.offsetParent===null)),true,'no dropdowns');
        assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#cs-model-lbl + .cs-seg button[aria-checked=true]')].map(c=>c.dataset.value)),await page.evaluate(()=>[document.getElementById('case-studio-image-model').value]),'exactly the active model is checked');
        assert.deepEqual(await page.locator('#cs-model-lbl + .cs-seg button[aria-checked=true]').evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el).color]),['rgb(30, 27, 46)','rgb(255, 255, 255)'],'the active chip is a small dark capsule');
        assert.equal(await page.locator('#cs-model-lbl + .cs-seg button:not([aria-checked=true])').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)','the others are plain text on the light pill (no dark console)');
        assert.equal(await page.locator('.cs-maker[data-owner="gemini"] > .cs-logo').evaluate(el=>getComputedStyle(el).backgroundImage.includes('gemini-spark-color.svg')),true,'the Gemini pill carries its logo');
        assert.equal(await page.locator('.cs-maker[data-owner="openai"] > .cs-logo').evaluate(el=>getComputedStyle(el).backgroundImage.includes('openai-blossom-black.svg')),true,'OpenAI logo in black on the light pill');
        await page.locator('#cs-mode-lbl + .cs-seg button[data-value="html-overlay"]').click();
        assert.equal(await page.evaluate(()=>localStorage.getItem('test-mode')),'html-overlay','the mode chip drives the mode');
        await page.locator('#cs-mode-lbl + .cs-seg button[data-value="ai"]').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        const r0 = await page.evaluate(()=>rebuilds);
        await page.locator('#alabasta-case-card-step-2 summary').click();
        await page.locator('#alabasta-case-card-prompt').fill('My custom prompt');
        await page.locator('#cs-model-lbl + .cs-seg button[data-value="gpt-image-2.6-flare"]').click();
        for (const width of [1440,768,390,320]) {
            await page.setViewportSize({width,height:1000});
            const overflow = await page.locator('.case-studio-grid').evaluate(el=>el.scrollWidth>el.clientWidth+1);
            assert.equal(overflow,false,'layout '+width);
        }
        await page.locator('#alabasta-case-card-generate-btn').click();
        await page.waitForFunction(()=>!document.getElementById('alabasta-case-card-save-btn').hidden);
        assert.deepEqual(await page.evaluate(()=>requests[0]),{model:'gpt-image-2.6-flare',prompt:'My custom prompt'});
        assert.equal(await page.evaluate(()=>rebuilds),r0,'an unchanged summary / layout does not rebuild the prompt');
        await page.locator('#alabasta-case-card-save-btn').click();
        await page.waitForFunction(()=>writes.some(w=>w.caseVisualPrompt==='My custom prompt'));
        assert.equal(await page.evaluate(()=>rebuilds),r0,'save must preserve custom prompt');
        await page.locator('#cs-model-lbl + .cs-seg button[data-value="as/gemini-3-pro-image"]').click();
        assert.equal(await page.locator('.case-studio-workflow-status').innerText(),'Settings changed — generate a new image.');
        assert.equal(await page.locator('#alabasta-case-card-save-btn').isDisabled(),true,'a stale image cannot be saved');
        const previous = await page.locator('#alabasta-case-card-image-preview').getAttribute('src');
        await page.evaluate(()=>failImage=true);
        await page.locator('#alabasta-case-card-generate-btn').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        assert.equal(await page.locator('#alabasta-case-card-image-preview').getAttribute('src'),previous,'a failed generation keeps the previous image');
        assert.equal(await page.locator('#alabasta-case-card-save-btn').isDisabled(),true,'and it stays stale');
        await page.evaluate(()=>failImage=false);
        await page.locator('#alabasta-case-card-generate-btn').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        assert.equal(await page.locator('#alabasta-case-card-save-btn').isDisabled(),false,'a fresh image can be saved');
        // V102.416: 👍 / 👎 on the finished image: counted per model + template, once per image, shown as "👍 n/m here"
        assert.equal(await page.locator('.cs-rate').isVisible(),true,'a finished image can be rated');
        await page.locator('.cs-rate [data-vote="up"]').click();
        await page.waitForFunction(()=>fbSets.length===1);
        const fb = await page.evaluate(()=>JSON.parse(JSON.stringify(fbSets[0])));
        assert.deepEqual(fb,{data:{tally:{'as_gemini-3-pro-image':{infographic:{up:{inc:1}}}},updatedAt:123},opts:{merge:true}},'counted for the model that made it, under the template');
        assert.equal(await page.locator('.cs-rate').isVisible(),false,'one vote per image');
        assert.ok((await page.locator('#cs-model-lbl + .cs-seg button[data-value="as/gemini-3-pro-image"]').getAttribute('title')).includes('👍 1/1 here'),'the tally shows at once');
        assert.equal(await page.locator('.cs-model-hint').innerText(),'High quality · slower and pricier · 👍 1/1 here');
        const before = await page.evaluate(()=>rebuilds);
        await page.locator('#cs-layout-lbl + .cs-seg button[data-value="minimal"]').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        assert.equal(await page.evaluate(()=>rebuilds),before+1,'a layout change rebuilds the prompt right away (an edit made afterwards is kept)');
        assert.equal(await page.locator('.case-studio-workflow-status').innerText(),'Settings changed — generate a new image.','and makes the image stale');
        await page.locator('#alabasta-case-card-safe-summary').fill('Changed summary');
        await page.locator('#alabasta-case-card-generate-btn').click();
        await page.waitForFunction(()=>!document.getElementById('alabastaCaseCardModal').classList.contains('case-studio-busy'));
        assert.equal(await page.evaluate(()=>rebuilds),before+2,'a changed summary rebuilds the prompt inside Generate (the layout switch above was the +1)');
        assert.equal(await page.locator('.cs-rate').isVisible(),true,'a new image can be rated again');
        await page.locator('.cs-rate [data-vote="down"]').click();
        await page.waitForFunction(()=>fbSets.length===2);
        assert.equal(await page.evaluate(()=>Object.keys(fbSets[1].data.tally['as_gemini-3-pro-image'])[0] && fbSets[1].data.tally['as_gemini-3-pro-image'][Object.keys(fbSets[1].data.tally['as_gemini-3-pro-image'])[0]].down.inc),1,'a 👎 is counted too');
        await page.evaluate(()=>resetCaseStudioSteps());
        assert.equal(await page.locator('#alabasta-case-card-save-btn').isHidden(),true,'a new case: no Save until an image exists');
        assert.equal(await page.locator('#alabasta-case-card-generate-btn').innerText(),'Generate image');
        // V102.403: Category chips (Korean = own toggle), readable image brief, technical payload on a button, summary size + count
        assert.ok(/ids\.safeSummary\.value = payload\.safeSummary;[\s\S]{0,420}if \(window\.renderCaseCardAdvanced\) window\.renderCaseCardAdvanced\(\)/.test(html), 'populate refreshes the Category / brief view');
        // V102.414: the "patient agreed" box — saved on the case, the summary is rebuilt; a failed / cancelled change flips the box back
        assert.ok(/ids\.safeSummary\.dataset\.auto = payload\.safeSummary;[\s\S]{0,300}consentEl\.checked = !!\(caseItem\.privacyConsent && caseItem\.privacyConsent\.details\)/.test(html), 'populate mirrors privacyConsent on the box');
        assert.equal(await page.locator('#alabasta-case-card-step-1 #alabasta-case-card-consent').count(), 1, 'the box sits in the summary card');
        assert.match(await page.locator('.cs-consent').innerText(), /Patient agreed/);
        // V102.438: the dispensed medicine has its own field under the summary
        assert.equal(await page.locator('#alabasta-case-card-step-1 #alabasta-case-card-dispensed').count(), 1, 'the Dispensed field sits in the summary card');
        assert.match(await page.locator('.cs-disp').innerText(), /Dispensed/);
        const rb0 = await page.evaluate(() => rebuilds);
        await page.locator('#alabasta-case-card-dispensed').fill('ibuprofen 400 mg');
        await page.locator('#alabasta-case-card-dispensed').blur();
        await page.waitForFunction(n => rebuilds > n, rb0);
        assert.ok(/caseVisualDispensed: alabastaCaseCardDispensed\(\)/.test(html), 'saved on the case');
        assert.ok(/dispEl\.value = String\(caseItem\.caseVisualDispensed \|\| ''\)/.test(html), 'populate restores it');
        assert.ok(/### DISPENSED MEDICINE ###[\s\S]{0,400}no brand, no price, no pharmacy name/.test(html), 'the prompt names it, generic only');
        await page.evaluate(() => { window.consentCalls = []; window.onCaseCardConsentChange = async v => { consentCalls.push(v); return v; }; });
        await page.locator('#alabasta-case-card-consent').check();
        await page.waitForFunction(() => consentCalls.length === 1);
        assert.equal(await page.evaluate(() => consentCalls[0]), true);
        assert.equal(await page.locator('#alabasta-case-card-consent').isChecked(), true, 'kept when the change went through');
        await page.evaluate(() => { window.onCaseCardConsentChange = async () => false; });
        await page.evaluate(() => document.getElementById('alabasta-case-card-consent').click());   // (a refused change flips the box back at once, so Playwright's uncheck() would see "no change")
        await page.waitForFunction(() => document.getElementById('alabasta-case-card-consent').checked === true);
        assert.equal(await page.locator('#alabasta-case-card-consent').isChecked(), true, 'flipped back when the change was refused');
        await page.evaluate(() => { document.getElementById('alabasta-case-card-consent').checked = false; });
        await page.evaluate(() => {
            document.getElementById('alabasta-case-card-taxonomy').value = 'Skin \uD53C\uBD80 - Rash, Redness, Itching, Lesion';
            document.getElementById('alabasta-case-card-safe-payload').value = JSON.stringify({ primarySystemKey: 'skin', privacyStatus: 'patient_safe_anonymized', symptomTags: ['Rash', 'Redness'], stylePreset: 'clean medical infographic', textContent: { title: 'Skin \uD53C\uBD80 Case Brief' }, negativePrompt: ['no real patient photo', 'no ID card', 'no hospital form', 'no tiny unreadable text', 'no crowded poster', 'no graphic or scary medical imagery'] });
            document.getElementById('alabasta-case-card-safe-summary').value = 'Male boxer with an itchy rash on the back';
            renderCaseCardAdvanced();
        });
        await page.evaluate(() => { document.querySelector('.alabasta-casecard-details').open = true; });
        const vis = sel => page.locator(sel).first().isVisible();
        assert.deepEqual(await page.locator('.cs-chip').allInnerTexts(), ['Skin \uD53C\uBD80', 'Rash', 'Redness', 'Itching', 'Lesion'].map((t, i) => i === 0 ? 'Skin' : t).map(t => t), 'chips: the system first, then the symptoms (Korean hidden → not in the visible text)');
        // V102.418: ONE flag chip cycles the Category language EN → TH → KR; only the system has three names; the saved taxonomy value is untouched
        const sys = () => page.locator('.cs-chip.sys').innerText();
        assert.equal(await page.locator('.cs-lang-btn').count(), 1, 'one chip');
        assert.equal(await page.locator('.cs-lang-btn').innerText(), '\uD83C\uDDFA\uD83C\uDDF8', 'English first (US flag)');
        assert.equal(await sys(), 'Skin');
        await page.locator('.cs-lang-btn').click();
        assert.equal(await page.locator('.cs-lang-btn').innerText(), '\uD83C\uDDF9\uD83C\uDDED', 'then Thai (TH flag)');
        assert.equal(await sys(), 'ระบบผิวหนัง');
        assert.equal(await page.evaluate(() => localStorage.getItem('caseStudioLang')), 'th');
        assert.equal(await page.locator('.cs-chip:not(.sys)').first().innerText(), 'Rash', 'the symptom tags are English only');
        await page.locator('.cs-lang-btn').click();
        assert.equal(await page.locator('.cs-lang-btn').innerText(), '\uD83C\uDDF0\uD83C\uDDF7', 'then Korean (KR flag)');
        assert.equal(await sys(), '피부');
        assert.match(await page.locator('.cs-lang-btn').getAttribute('title'), /Category language: 한국어 — click for English/);
        await page.locator('.cs-lang-btn').click();
        assert.equal(await sys(), 'Skin', 'and round again to English');
        assert.equal(await page.locator('.cs-lang-btn').evaluate(el => getComputedStyle(el).fontFamily.includes('Twemoji Country Flags')), true, 'flags render on Windows too (flag font)');
        const items = await page.locator('.cs-ing li').allInnerTexts();
        assert.deepEqual(items.map(t => t.replace(/^\W+/, '')), ['Title: Skin Case Brief', 'Focus: Rash \u00B7 Redness', 'Style: clean medical infographic', 'Privacy: Anonymized \u00B7 patient-safe', 'Avoids: real patient photo, ID card, hospital form, tiny unreadable text +2 more'], JSON.stringify(items));
        assert.equal(await vis('#alabasta-case-card-safe-payload'), false, 'raw JSON hidden by default');
        await page.locator('.cs-tech-btn').click();
        assert.equal(await vis('#alabasta-case-card-safe-payload'), true, 'the button opens the technical payload');
        assert.equal(await page.locator('#alabasta-case-card-taxonomy').evaluate(el => el.value.includes('Skin \uD53C\uBD80 - Rash')), true, 'the saved taxonomy value (bilingual) is untouched');
        await page.evaluate(() => resetCaseStudioSteps());
        assert.equal(await vis('#alabasta-case-card-safe-payload'), false, 'reset hides it again');
        assert.equal((await page.locator('.cs-count').innerText()).trim(), '9 words');
        assert.equal(await page.locator('#alabasta-case-card-safe-summary').evaluate(el => parseFloat(getComputedStyle(el).minHeight)), 220, 'phone: the summary is the big box (the page scrolls as before)');
        await page.setViewportSize({width:1440,height:860});
        assert.equal(await page.locator('#alabasta-case-card-safe-summary').evaluate(el => parseFloat(getComputedStyle(el).minHeight)), 120, 'desktop: the summary grows into the left column (at least 120 px)');
        await page.setViewportSize({width:320,height:1000});
        assert.ok(/Ready \u2014 review the summary, pick a model, then generate\./.test(html), 'status line says what to do next');
        // "edited" mark · "+N more" opens in place · Original note grows to its text
        await page.evaluate(() => { document.querySelector('.alabasta-casecard-details').open = true; renderCaseCardAdvanced(); });
        assert.equal((await page.locator('.cs-count').innerText()).includes('edited'), false, 'a fresh case is not "edited"');
        await page.locator('#alabasta-case-card-safe-summary').fill('Male boxer with an itchy rash on the back, edited');
        assert.match(await page.locator('.cs-count').innerText(), /words · edited$/, 'typing marks the summary as edited');
        await page.evaluate(() => renderCaseCardAdvanced());
        assert.equal((await page.locator('.cs-count').innerText()).includes('edited'), false, 'a new case clears it');
        const avoids = page.locator('.cs-ing li', { hasText: 'Avoids' });
        assert.equal(await avoids.locator('.cs-more').innerText(), '+2 more');
        assert.equal(await avoids.innerText().then(t => t.includes('crowded poster')), false, 'collapsed: only the first four');
        await avoids.locator('.cs-more').click();
        assert.equal(await avoids.innerText().then(t => t.includes('graphic or scary medical imagery')), true, 'expanded in place, nothing else opens');
        assert.equal(await avoids.locator('.cs-more').getAttribute('aria-expanded'), 'true');
        assert.equal(await avoids.locator('.cs-more').innerText(), 'show less');
        await avoids.locator('.cs-more').click();
        assert.equal(await avoids.locator('.cs-more').innerText(), '+2 more');
        await page.evaluate(() => { document.getElementById('alabasta-case-card-original').value = Array.from({ length: 30 }, (_, i) => 'line ' + i).join('\n'); renderCaseCardAdvanced(); });
        const hOrig = await page.locator('#alabasta-case-card-original').evaluate(el => parseFloat(el.style.height));
        assert.ok(hOrig > 200 && hOrig <= 362, 'the Original note grows with its text, capped: ' + hOrig);
        await page.evaluate(() => resetCaseStudioSteps());
        assert.deepEqual(errors,[]);
        console.log('PASS: 4 widths, steps/back/reset, stale image gating, edited prompt generation/save, model selection, summary rebuild, failure recovery. AI and Firestore stubbed.');
        if (process.env.STUDIO_SCREENSHOT) {
            await page.setViewportSize({width:1440,height:1100});
            await page.evaluate(()=>{document.getElementById('alabasta-case-card-image-wrap').style.display='none';document.querySelector('.alabasta-casecard-shell').scrollTop=0;});
            await page.locator('.alabasta-casecard-shell').screenshot({path:process.env.STUDIO_SCREENSHOT});
        }
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
