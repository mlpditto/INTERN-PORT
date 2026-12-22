// Shared catalog for text tasks, Settings and saved preferences.
(function () {
    const models = window.TEXT_AI_MODELS = [
        // V101.49: `short` = chip text (name + version). `label` stays the full official name —
        // it is shown elsewhere and the audit toolbar filters on its first word.
        // V102.774 (owner 2026-12-19): the Gemini tab is Helium · Hydrogen · Gemma. Lite 3.5 / Flash 3.8 / Neon 4 / Carbon 4 leave every rail (saved picks move to
        // Helium); Google has announced no shutdown for them, so the fixed internal calls that name gemini-3.8-flash / 3.5 Flash-Lite keep working.
        // Ids and prices from aistudio.google.com/docs/models + /pricing (read 2026-12-19): both $1.50 / $7.50 per MTok, 1M context; the proxy sends thinkingLevel low.
        // Not yet measured here: Thai, JSON, Thai text inside a picture — so neither is in THAI_IMAGE_OK.
        { id: 'as/gemini-helium', label: 'Gemini Helium', short: 'Helium', hint: 'Gemini Helium (18 ธ.ค. 2026) รุ่นล่าสุด สำหรับงานทั่วไปถึงวิเคราะห์ · 최신 Gemini Helium, 일반·분석 작업용' },
        { id: 'as/gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', short: 'Hydrogen 4', hint: 'Gemini 4 Hydrogen ราคาเท่า Helium สำหรับงานทั่วไป · Gemini 4 Hydrogen, Helium과 같은 요금' },
        // V102.242: Gemma 4 26B A4B (Google open weights, MoE with 4B active) via OpenRouter — grouped under the Gemini tab (the tab = the first word of `label`),
        // billed by OpenRouter (isGoogleBilledModel is false for or/google/). Phase 0 probe 2026-10-15: Thai from an image exact, JSON + Thai quiz JSON + Thai translation pass, ~4 s, ~$0.00005 per quiz item.
        { id: 'or/google/gemma-4-26b-a4b-it', label: 'Gemini Gemma 4 26B A4B', short: 'Gemma 4 26B', hint: 'Gemma 4 ของ Google เร็วและประหยัดมาก อ่านภาษาไทยจากรูปได้ ผ่าน OpenRouter 구글 Gemma 4, 매우 빠르고 저렴, OpenRouter 경유' },
        { id: 'gpt-6-luna', label: 'GPT 6 Luna', short: 'Luna 6', hint: 'GPT รุ่นประหยัด ค่าเริ่มต้นสำหรับงานทั่วไป' },
        { id: 'gpt-6.1-terra', label: 'GPT 6.1 Terra', short: 'Terra 6.1', hint: 'GPT สำหรับงานวิเคราะห์ที่ซับซ้อนขึ้น (รับภาพ · ราคา $1/$5 ต่อล้านโทเค็น)' },   // V102.516: 5.6 Terra → 6.1 Terra (2026-10-26, half the price)
        { id: 'gpt-6.2-sol', label: 'GPT 6.2 Sol', short: 'Sol 6.2', hint: 'GPT สำหรับงานที่ต้องการรายละเอียดมากขึ้น' },
        { id: 'gpt-6.3-astra', label: 'GPT 6.3 Astra', short: 'Astra 6.3', hint: 'GPT รุ่นใหญ่ ใช้เมื่อต้องการความสามารถสูง' },
        { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', short: 'Haiku 5.5', hint: 'Claude รุ่นประหยัด สำหรับงานสั้น' },
        // V102.788: new picks use 5.6. Keep the previous labels for history.
        { id: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6', short: 'Sonnet 5.6', hint: 'Claude สำหรับงานเขียนและวิเคราะห์' },
        { id: 'claude-opus-5-6', label: 'Claude Opus 5.6', short: 'Opus 5.6', hint: 'Claude รุ่นใหญ่ ถูกกว่า Fable สำหรับงานวิเคราะห์ที่ซับซ้อน' },
        { id: 'claude-fable-5-2', label: 'Claude Fable 5.2', short: 'Fable 5.2', hint: 'Claude สำหรับงานที่ต้องการรายละเอียดมากขึ้น' },
        { id: 'or/qwen/qwen4-35b-a3b', label: 'Qwen 4 35B A3B', short: 'Qwen 4 35B', hint: 'Qwen 4 รุ่นประหยัดที่สุด ($0.02 / $0.15 ต่อล้านโทเค็น) รับภาพ ผ่าน OpenRouter · 가장 저렴한 Qwen 4, 이미지 입력, OpenRouter 경유' },   // V102.774: replaces Qwen 3.8 Flash
        // V102.518: Qwen 3.8 Omni Flash (OpenRouter 2026-09-21, $0.15/$0.47 per MTok, 1M ctx, text + image + audio + video in) — the cheap multimodal chip
        { id: 'or/qwen/qwen3.8-omni-flash', label: 'Qwen 3.8 Omni Flash', short: 'Qwen Omni Flash 3.8', hint: 'Qwen รุ่น Omni รับภาพ เสียง และวิดีโอ ราคาประหยัด ผ่าน OpenRouter · Qwen 3.8 Omni Flash, 이미지·오디오·비디오 입력, 저렴한 요금, OpenRouter 경유' },
        { id: 'or/qwen/qwen4-max', label: 'Qwen 4 Max', short: 'Qwen Max 4', hint: 'Qwen รุ่นใหญ่ ภาษาไทยดี สำหรับคัดและเปรียบเทียบข้อสอบ ผ่าน OpenRouter' },
        { id: 'or/deepseek/deepseek-v4.1-flash-1214', label: 'DeepSeek V4.1 Flash', short: 'DeepSeek Flash V4.1', hint: 'DeepSeek รุ่นประหยัด ผ่าน OpenRouter' },
        { id: 'or/deepseek/deepseek-v4-pro-0813', label: 'DeepSeek V4 Pro', short: 'DeepSeek Pro V4', hint: 'DeepSeek รุ่นใหญ่ เหมาะกับงานวิเคราะห์ ผ่าน OpenRouter' },
        // V102.268: Meta Muse Spark Open (open weights, 1M context; text / image / video / audio in, text out) via OpenRouter — its own Muse tab, drawn with the Meta mark.
        { id: 'or/meta/muse-spark-open', label: 'Muse Spark Open', short: 'Muse Spark Open', hint: 'Muse Spark Open ของ Meta (open weights, บริบท 1M) ผ่าน OpenRouter รับภาพ วิดีโอ เสียง เหมาะกับงานโค้ดและงาน agent 메타 Muse Spark Open (오픈 웨이트, 컨텍스트 1M), OpenRouter 경유, 이미지·영상·음성 입력, 코드·에이전트 작업에 적합' },
        { id: 'or/meta/muse-ember-1.1', label: 'Muse Ember 1.1', short: 'Muse Ember 1.1', hint: 'Muse Ember 1.1 ของ Meta รุ่นประหยัด ($0.07 / $0.35 ต่อล้านโทเค็น) รับภาพ วิดีโอ เสียง ผ่าน OpenRouter · 메타 Muse Ember 1.1, 저렴한 요금, OpenRouter 경유' },   // V102.774
        // V102.432: Kimi K3.1 Pro (Moonshot AI, open-weight reasoning, 1M context, text / image / video in) via OpenRouter — $2/$10 per MTok.
        // V102.588 (owner): out of the trial list into the main list — every rail + the AI Settings default; last, so its tab sits beside the trial Grok / Ollama tabs.
        { id: 'or/moonshotai/kimi-k3.1-pro', label: 'Kimi K3.1 Pro', short: 'Kimi K3.1 Pro', hint: 'Kimi K3.1 Pro ของ Moonshot AI (reasoning, บริบท 1M, รับภาพ) ผ่าน OpenRouter Moonshot AI Kimi K3.1 Pro, 추론 모델, OpenRouter 경유' },
    ];
    // Official marks (assets/logos, from openai.com/brand and anthropic.com/press-kit). Owners
    // without a small official mark (Qwen, DeepSeek) carry their name in `short` instead.
    // V101.55: Gemini spark (colour mark, via @lobehub/icons-static-svg, MIT). V101.59: the spark names
    // the owner, so Gemini's `short` drops the word like GPT / Claude.
    // V102.11: Qwen / DeepSeek / Grok marks (assets/logos, already on the provider tabs) on every chip too — their
    // `short` keeps the name, since aiModelShortName shows it where no logo is drawn.
    const LOGO_OWNERS = { GPT: 'openai', Claude: 'claude', Gemini: 'gemini', Qwen: 'qwen', DeepSeek: 'deepseek', Grok: 'grok', Muse: 'meta', Kimi: 'kimi', Ollama: 'ollama' };   // V102.589: + Ollama, so its vendor icon is the logo, not the word
    // V101.52: opt-in trial models. Only the audit toolbar offers them; they are NOT in
    // TEXT_AI_MODELS, so no other rail, select, Settings default or normaliser sees them.
    // Grok 4.7 trial (GROK_OPENROUTER_INTEGRATION_PLAN.md step C, 2026-09-24): Audit + Analyze.
    const trialModels = window.TEXT_AI_TRIAL_MODELS = [
        { id: 'or/x-ai/grok-4.7', label: 'Grok 4.7', short: 'Grok 4.7', hint: 'Grok 4.7 (SpaceXAI) รุ่นทดลอง สำหรับ Audit / Analyze ผ่าน OpenRouter' },
        // V102.76: Ollama on the admin's own computer (ollama-local.js; the browser calls localhost:11434 directly).
        { id: 'ol/local', label: 'Ollama local', short: 'Ollama', hint: 'Ollama บนเครื่องนี้ (localhost:11434) รุ่นทดลอง ใช้ได้เมื่อ Ollama เปิดอยู่และอนุญาตเว็บนี้ใน OLLAMA_ORIGINS — ไม่คิดค่าใช้จ่าย ช้ากว่าโมเดลออนไลน์' },
        // V102.642 (owner): Inkling 2 Small (Thinking Machines, open weights, text + image in) as the second chip under the Ollama tab (the tab = the
        // first word of `label`) — but it is called through OpenRouter ($0.30/$1 per MTok), so data leaves this computer, unlike `ol/local`.
        // The `:free` variant answers 403 "only available on agentic harnesses" to this app (probe 2026-11-15), so this is the paid id.
        { id: 'or/thinkingmachines/inkling-2-small', label: 'Ollama Inkling 2 Small', short: 'Inkling 2 Small', hint: 'Inkling 2 Small ของ Thinking Machines รุ่นทดลอง รับภาพ เร็ว ราคาประหยัด — เรียกผ่าน OpenRouter (ข้อมูลออกนอกเครื่อง ไม่ใช่ Ollama บนเครื่องนี้) · Thinking Machines Inkling 2 Small, 이미지 입력, OpenRouter 경유' }
    ];
    // V101.57: Gemini called directly (Vertex, or AI Studio `as/`) is billed to the Google Cloud
    // billing account; `or/google/…` is billed by OpenRouter. The chip shows it (text-ai-chips.css).
    // V102.463: the chips that READ THAI IN A PICTURE get a Thai-flag border (text-ai-chips.css). Only models measured with Thai image text
    // (2026-09-25 smoke: exact Thai transcription incl. a hard set; Gemma 4 probe 2026-10-15) — an untested model stays plain, and Luna 6 invents Thai (0/3).
    window.THAI_IMAGE_OK = ['gemini-3.8-flash', 'as/gemini-3.5-flash-lite', 'or/google/gemma-4-26b-a4b-it'];
    window.readsThaiImage = id => window.THAI_IMAGE_OK.indexOf(String(id || '')) >= 0;
    window.isGoogleBilledModel = id => /^(gemini-|as\/)/.test(String(id || ''));
    // V102.528 (owner): the blue dot now says the call is paid by the Google Cloud credits first (Developer Program credits cover the Gemini API,
    // Cloud TTS and Firebase) — the same words on every rail that carries the dot.
    window.CREDIT_TIP = ' · 🔵 paid by Google Cloud credits first · จ่ายด้วยเครดิต Google Cloud ก่อนตัดบัตร · Google Cloud 크레딧으로 먼저 결제';
    // V101.70: DeepSeek V4 Pro takes text only (OpenRouter input_modalities ["text"]), so image features hide it.
    // V4.1 Flash lists ["text","image"] and read Thai 2/3 in the 2026-09-25 smoke — it stays.
    window.isTextOnlyAIModel = id => /^(or\/deepseek\/deepseek-v4-pro|ol\/)/.test(String(id || ''));   // V102.76: + local Ollama (text only here)
    // V101.64: GPT-6 Luna/Sol replace 5.6, DeepSeek V4 Pro moves to its 0813 GA snapshot — saved picks move to their successor, not to the default.
    // Migrate only Nika's explicit model preferences. Some pickers compare raw stored IDs.
    const claudeAliases = window.AI_MODEL_REGISTRY?.adminClaudeAliases || {};
    try {
        for (const key of ['ai_default_analyzer_model', 'ai_default_qfp_model', 'ai_default_translate_model', 'ai_default_review_model',
            'ai_default_codex_vision_model', 'ai_default_drug_codex_model', 'ai_default_disease_codex_model', 'ai_sugg_score_model',
            'ai_review_feedback_model', 'articleDraftModel', 'articleQModel', 'rankAiModel', 'quizTagAiModel', 'quiz_scene_ai_model']) {
            const id = localStorage.getItem(key);
            if (Object.hasOwn(claudeAliases, id)) localStorage.setItem(key, claudeAliases[id]);
        }
    } catch (_) { /* storage may be blocked */ }
    const RETIRED_TEXT_AI_MODELS = { 'gpt-5.6-luna': 'gpt-6-luna', 'gpt-5.6-sol': 'gpt-6.2-sol', 'or/deepseek/deepseek-v4-pro': 'or/deepseek/deepseek-v4-pro-0813', ...claudeAliases, 'claude-fable-5-1': 'claude-fable-5-2',
        'claude-haiku-4-5': 'claude-haiku-5-5', 'gpt-6-sol': 'gpt-6.2-sol', 'or/deepseek/deepseek-v4.1-flash': 'or/deepseek/deepseek-v4.1-flash-1214', 'or/deepseek/deepseek-v4.1-flash-1017': 'or/deepseek/deepseek-v4.1-flash-1214',
        'gpt-5.6-terra': 'gpt-6.1-terra', 'gpt-6.1-sol': 'gpt-6.2-sol', 'gpt-6-astra': 'gpt-6.3-astra', 'gpt-6.2-astra': 'gpt-6.3-astra', 'or/qwen/qwen3.8-max-0902': 'or/qwen/qwen4-max', 'as/gemini-4-argon': 'as/gemini-helium', 'as/gemini-4-neon': 'as/gemini-helium', 'as/gemini-4-carbon': 'as/gemini-helium', 'gemini-3.8-flash': 'as/gemini-helium', 'as/gemini-3.5-flash-lite': 'as/gemini-helium', 'or/qwen/qwen3.8-flash': 'or/qwen/qwen4-35b-a3b' };   // V102.774: the four older Gemini → Helium · Qwen 3.8 Flash → Qwen 4 35B · DeepSeek Flash → the 1214 snapshot   // V102.726: Argon → Neon   // V102.689: Qwen 3.8 Max → Qwen 4 Max   // V102.688: Sol 6.1 / Astra 6 → 6.2 (2026-11-18)   // V102.516: Terra 5.6 → 6.1   // V102.365: Haiku 4.5 → 5.5 · Sol 6 → 6.1 · DeepSeek Flash → the 1017 snapshot
    window.normalizeTextAIModel = value => { value = RETIRED_TEXT_AI_MODELS[value] || value; return models.some(m => m.id === value) ? value : 'gpt-6-luna'; };
    // A trial id stays as-is where a caller explicitly picked it; anything else normalises as before.
    window.resolveTrialTextAIModel = value => trialModels.some(m => m.id === value) ? value : window.normalizeTextAIModel(value);
    window.isTrialTextAIModel = value => trialModels.some(m => m.id === value);
    // V102.726: retired models that old records still name — never offered, only read back (history chips, compare badges)
    const legacyModels = window.LEGACY_TEXT_AI_MODELS = [
        { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', short: 'Sonnet 5.5' },
        { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', short: 'Opus 5.5' },
        { id: 'as/gemini-4-argon', label: 'Gemini 4 Argon', short: 'Argon 4', hint: 'Gemini 4 Argon (retired 2026-12-15)' }, { id: 'gpt-6.2-astra', label: 'GPT 6.2 Astra', short: 'Astra 6.2', hint: 'GPT 6.2 Astra (retired 2026-12-16)' },
        // V102.774: off the rails 2026-12-19, still named by old records
        { id: 'as/gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', short: 'Lite 3.5', hint: 'Gemini 3.5 Flash-Lite (off the rails 2026-12-19)' }, { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', short: 'Flash 3.8', hint: 'Gemini 3.8 Flash (off the rails 2026-12-19)' },
        { id: 'as/gemini-4-neon', label: 'Gemini 4 Neon', short: 'Neon 4', hint: 'Gemini 4 Neon (off the rails 2026-12-19)' }, { id: 'as/gemini-4-carbon', label: 'Gemini 4 Carbon', short: 'Carbon 4', hint: 'Gemini 4 Carbon (off the rails 2026-12-19)' },
        { id: 'or/qwen/qwen3.8-flash', label: 'Qwen 3.8 Flash', short: 'Qwen Flash 3.8', hint: 'Qwen 3.8 Flash (off the rails 2026-12-19)' }, { id: 'or/deepseek/deepseek-v4.1-flash-1017', label: 'DeepSeek V4.1 Flash', short: 'DeepSeek Flash V4.1', hint: 'DeepSeek V4.1 Flash, 1017 snapshot (replaced 2026-12-19)' }];
    window.textAIModelInfo = id => models.find(m => m.id === id) || trialModels.find(m => m.id === id) || legacyModels.find(m => m.id === id || m.id.replace(/^as\//, '') === id);
    window.textAIModel = id => window.normalizeTextAIModel(document.getElementById(id)?.value);
    window.selectStoredTextAIModel = (button, key) => {
        localStorage.setItem(key, button.dataset.value);
        button.parentElement.querySelectorAll('button').forEach(b => {
            b.classList.toggle('active', b === button);
            b.setAttribute('aria-pressed', String(b === button));
        });
    };
    const bindings = new Map();
    const preferences = {
        'toolbar-ai-translate-model': ['default-translate-model', 'ai_default_translate_model'],
        'ai-analyzer-model-val': ['default-analyzer-model', 'ai_default_analyzer_model'],
        'ai-model-review': ['default-review-model', 'ai_default_review_model'],
        'ai-model-selector': ['default-qfp-model', 'ai_default_qfp_model']
    };
    function options(select) {
        const value = window.normalizeTextAIModel(select.value);
        select.replaceChildren(...models.map(m => new Option(m.label, m.id)));
        select.value = value;
    }
    // V101.20: optional `filter(model)` narrows the rail (e.g. vision-capable chips only).
    // V101.49: lean inline chips — [owner logo] name version; no provider headings. The OpenRouter
    // route shows as the chip border (text-ai-chips.css) and in the tooltip.
    // V101.52: `extra` appends opt-in trial models (audit toolbar only).
    window.textAIChipContents = (value, action = '', filter = null, extra = []) => [...(filter ? models.filter(filter) : models), ...extra].map(m => {
        const owner = LOGO_OWNERS[m.label.split(' ')[0]];
        const logo = owner ? `<span class="text-ai-logo" data-owner="${owner}" aria-hidden="true"></span>` : '';
        const google = window.isGoogleBilledModel(m.id), thai = window.readsThaiImage(m.id);
        return `<button type="button" class="glass-toggle-item${m.id === value ? ' active' : ''}" data-value="${m.id}"${owner ? ` data-vendor="${owner}"` : ''}${google ? ' data-bill="google"' : ''}${thai ? ' data-thai="1"' : ''} aria-label="${m.label}" aria-pressed="${m.id === value}" title="${m.label} · ${m.id}${thai ? ' · พื้นสีธงไทย = อ่านภาษาไทยในรูปได้ (ทดสอบแล้ว)' : ''}${google ? window.CREDIT_TIP : ''} — ${m.hint}"${action ? ` onclick="${action}"` : ''}>${logo}${m.short}</button>`;
    }).join('');
    window.textAIChipsHtml = (id, value, action, extra = []) => `<div class="text-ai-chips lang-no-toggle" role="group" aria-label="AI model"${id ? ` id="${id}"` : ''}>${window.textAIChipContents(value, action, null, extra)}</div>`;
    // V102.487 vendor-first rail: vendor icons first, only that vendor's models (the other chips stay in the DOM, hidden).
    // V102.515 (owner, design B): the vendor's chips sit RIGHT AFTER its icon — the icon bar is display:contents so icons and chips share the
    // rail's flex line, and flex `order` seats the chips behind the pressed icon (icon i → order 2i, chips → 2k+1). Chips stay direct children,
    // so every `.text-ai-chips > button` rule and query keeps working. Chips carry no vendor word — the icon says it (aria-label keeps the full name).
    // Rails that already carry their own provider tabs (.audit-providers / .cmp-vendors) and the AI Settings modal keep their layout.
    const vendorOf = b => (b.getAttribute('aria-label') || '').split(' ')[0];
    function showVendor(rail, vendor) {
        const icons = [...rail.querySelectorAll('.mr-vendor')];
        icons.forEach((v, i) => { v.setAttribute('aria-pressed', String(v.dataset.provider === vendor)); v.style.order = i * 2; });
        const k = Math.max(0, icons.findIndex(v => v.dataset.provider === vendor));
        rail.querySelectorAll(':scope > button').forEach(b => { b.hidden = vendorOf(b) !== vendor; b.style.order = k * 2 + 1; });
    }
    function vendorFirst(rail) {
        const chips = [...rail.querySelectorAll(':scope > button')];
        const vendors = [...new Set(chips.map(vendorOf))];
        chips.forEach(b => { const v = vendorOf(b); b.childNodes.forEach(n => { if (n.nodeType === 3 && n.textContent.trim().indexOf(v + ' ') === 0) n.textContent = n.textContent.replace(v + ' ', ''); }); });   // "DeepSeek Flash V4.1" → "Flash V4.1"
        const logo = {}; chips.forEach(b => { const o = b.dataset.vendor; if (o && !logo[vendorOf(b)]) logo[vendorOf(b)] = o; });
        const bar = document.createElement('span');
        bar.className = 'mr-vendors'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Model vendor');
        bar.innerHTML = vendors.map(v => `<button type="button" class="mr-vendor" data-provider="${v}" aria-pressed="false" aria-label="${v}" title="${v}">${logo[v] ? `<span class="text-ai-logo" data-owner="${logo[v]}" aria-hidden="true"></span>` : v}</button>`).join('');
        bar.addEventListener('click', e => { const v = e.target.closest('.mr-vendor'); if (v) showVendor(rail, v.dataset.provider); });
        rail.prepend(bar);
        rail.dataset.vendorFirst = '1';
    }
    window.syncRegistryModelSelect = function (id) {
        const input = document.getElementById(id);
        if (!input) return;
        input.value = window.normalizeTextAIModel(input.value);
        const binding = bindings.get(id);
        binding?.rail.querySelectorAll('[data-value]').forEach(b => {
            const on = b.dataset.value === input.value;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
        });
        if (binding?.rail.dataset?.vendorFirst) showVendor(binding.rail, vendorOf(binding.rail.querySelector('[data-value="' + input.value + '"]') || document.body));
        const pref = preferences[id];
        if (pref) {
            const select = document.getElementById(pref[0]);
            if (select) select.value = input.value;
            bindings.get(pref[0])?.rail.querySelectorAll('[data-value]').forEach(b => {
                b.classList.toggle('active', b.dataset.value === input.value);
                b.setAttribute('aria-pressed', String(b.dataset.value === input.value));
            });
            localStorage.setItem(pref[1], input.value);
        }
        if (binding?.key) localStorage.setItem(binding.key, input.value);
    };
    function bind(id, host, key) {
        const input = document.getElementById(id);
        if (!input || bindings.has(id)) return;
        if (input.tagName === 'SELECT') options(input);
        const pref = preferences[id];
        key = key || pref?.[1];
        input.value = window.normalizeTextAIModel((key && localStorage.getItem(key)) || input.value);
        // Compact controls keep the catalog and persisted preference without a chip rail.
        if (input.hasAttribute('data-native-model')) {
            bindings.set(id, { rail: input, key });
            input.addEventListener('change', () => window.syncRegistryModelSelect(id));
            window.syncRegistryModelSelect(id);
            return;
        }
        if (!host) { host = document.createElement('div'); input.after(host); }
        host.className = 'text-ai-chips lang-no-toggle';
        host.removeAttribute('style');
        host.setAttribute('role', 'group');
        host.setAttribute('aria-label', 'AI model');
        host.dataset.modelInput = id;
        host.parentElement.classList.add('text-ai-row');
        host.parentElement.parentElement?.classList.add('text-ai-row');
        if (id === 'tts-polish-model' && input.previousElementSibling?.matches('i.fa-robot')) input.previousElementSibling.hidden = true;
        host.innerHTML = window.textAIChipContents(input.value);
        host.querySelectorAll('button').forEach(button => {
            button.onclick = () => {
                input.value = button.dataset.value;
                if (pref) window.syncModelDefault(id, input.value);
                window.syncRegistryModelSelect(id);
                input.dispatchEvent(new Event('change', { bubbles: true }));
                if (id === 'laughtale-ai-model' || id === 'storyteller-model-select') {
                    ['laughtale-ai-model', 'storyteller-model-select'].forEach(window.syncRegistryModelSelect);
                }
            };
        });
        if (input.tagName === 'SELECT') input.style.display = 'none';
        if (!host.parentElement.querySelector('.audit-providers, .cmp-vendors')) vendorFirst(host);   // V102.589 (owner: "A everywhere"): the AI Settings modal too
        bindings.set(id, { rail: host, key });
        input.addEventListener('change', () => window.syncRegistryModelSelect(id));
        window.syncRegistryModelSelect(id);
    }
    window.initRegistryModelSelectors = function () {
        Object.values(preferences).forEach(([id]) => {
            const select = document.getElementById(id);
            if (select) options(select);
        });
        const controls = [
            ['ai-analyzer-model-val', '#ai-analyze-model-toggle'],
            ['toolbar-ai-translate-model', '#ai-translate-model-toggle'],
            ['ai-tagging-model-val', '#unused-tag-rail', 'ai_default_tagging_model'],
            ['ai-model-grammar', '.reflective-grammar-model-chip', 'ai_default_grammar_model'],
            ['dxa-ai-model-val', '#dxa-ai-chip-rail', 'ai_default_disease_codex_model'],
            ['alabasta-case-card-refine-model', '.alabasta-casecard-tools-chip-rail', 'ai_default_casecard_refine_model']
        ];
        controls.forEach(([id, selector, key]) => {
            let host = document.querySelector(selector) || document.querySelector(`[onclick*="'${id}'"][data-value]`)?.parentElement;
            if (host?.matches('button')) host = host.parentElement;
            bind(id, host, key);
        });
        // V102.118: Reflective Review's rail is built after its hidden select inside #rr-model-row (admin.html
        // rrInitModelRow adds the provider tabs); the V95.46 dropdown shell it used to replace is gone.
        bind('ai-model-review', null);
        ['research-model-select', 'tts-polish-model', 'laughtale-ai-model', 'storyteller-model-select', 'lp-ai-model', 'case-note-ai-model', 'bp-ai-model'].forEach(id => bind(id, null, 'ai_text_' + id));
        const qfp = document.getElementById('ai-model-selector');
        if (qfp) window.syncModelDefault('ai-model-selector', localStorage.getItem('ai_default_qfp_model') || qfp.value);
        Object.values(preferences).forEach(([id, key]) => bind(id, null, key));
        const description = document.getElementById('model-desc-box');
        if (description) description.hidden = true;
    };
    // V102.508: a rail built after load (the Review 📰 panel) gets the same bound, vendor-first rail as the page's own inputs.
    window.bindRegistryModelInput = (id, key) => bind(id, null, key);
    document.addEventListener('DOMContentLoaded', window.initRegistryModelSelectors);
    // V102.589 (owner: "A everywhere") — ONE model-picker look on every screen, without touching the ~20 places that draw a picker:
    // • a rail with its own vendor tabs (providerModelRailHtml's .audit-providers, Compare B's .cmp-vendors) keeps its markup, ids and
    //   handlers; text-ai-chips.css puts tabs + chips on one flex line and seatTabRow() orders the picked vendor's chips right after its icon;
    // • a plain rail of every model (textAIChipsHtml: short-answer grading, Quiz compare, …) becomes the vendor-first rail.
    // A MutationObserver does both whenever a picker is drawn or a tab is pressed (browseAuditProvider / cmpBrowseVendor set aria-pressed).
    const TAB = '.audit-provider, .cmp-vendor', TAB_ROW = '.audit-model-row, .cmp-b';
    function seatTabRow(row) {
        const items = [];
        [...row.children].forEach(c => { if (c.matches('.audit-providers, .cmp-vendors, .text-ai-chips')) items.push(...c.children); else items.push(c); });
        const icons = items.filter(e => e.matches(TAB));
        if (!icons.length) return;
        const k = Math.max(0, icons.findIndex(t => t.getAttribute('aria-pressed') === 'true'));
        let seen = false;
        items.forEach(e => {
            if (e.matches(TAB)) { seen = true; e.style.order = icons.indexOf(e) * 2; }
            else if (e.parentElement.matches('.text-ai-chips')) e.style.order = k * 2 + 1;
            else e.style.order = seen ? 999 : -1;   // what sits before the icons stays first, what sits after stays last
        });
        row.dataset.oneStyle = '1';
    }
    function hasTabs(row) { return !!(row && row.querySelector(':scope > .audit-providers > .audit-provider, :scope > .cmp-vendors > .cmp-vendor')); }
    function oneStyle(node) {
        if (!node || node.nodeType !== 1 || !node.matches) return;
        const rows = new Set(node.matches(TAB_ROW) ? [node] : []);
        const up = node.closest(TAB_ROW); if (up) rows.add(up);
        node.querySelectorAll(TAB_ROW).forEach(r => rows.add(r));
        rows.forEach(r => { if (hasTabs(r)) seatTabRow(r); });
        const rails = node.matches('.text-ai-chips') ? [node] : [...node.querySelectorAll('.text-ai-chips')];
        rails.forEach(r => {
            if (r.dataset.vendorFirst || r.parentElement?.querySelector(':scope > .audit-providers, :scope > .cmp-vendors') || hasTabs(r.closest(TAB_ROW)) || !r.querySelector(':scope > button[data-value]')) return;
            vendorFirst(r);
            const on = r.querySelector(':scope > button[aria-pressed="true"], :scope > button.active') || r.querySelector(':scope > button[data-value]');
            showVendor(r, vendorOf(on));
        });
    }
    window.oneStyleModelPickers = oneStyle;
    const watch = () => {
        oneStyle(document.body);
        new MutationObserver(list => list.forEach(m => {
            if (m.type === 'attributes') { if (m.target.matches(TAB)) { const r = m.target.closest(TAB_ROW); if (r) seatTabRow(r); } return; }
            m.addedNodes.forEach(oneStyle);
        })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    };
    if (typeof MutationObserver === 'function') { if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch); }
})();
