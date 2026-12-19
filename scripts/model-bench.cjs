// One fixed set of Thai tasks for a model that is about to join the rails (owner 2026-12-19): run it BEFORE the model goes into
// public/ai-model-ui.js, and add the id to THAI_IMAGE_OK only when the picture task passes.
//   node scripts/model-bench.cjs as/gemini-helium or/qwen/qwen4-35b-a3b     live: about 3 small paid calls per model
//   node scripts/model-bench.cjs --self-test                                  no network (CI)
// Synthetic prompts only — no intern, patient or customer text. Keys are read with the firebase CLI into memory and never printed.
// shortcut: only `as/…` (Gemini API) and `or/…` (OpenRouter) ids; GPT / Claude ids go through scripts/probe-ai-models.cjs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const IMAGE_LINES = ['ยาเม็ดพาราเซตามอล 500 มก.', 'รับประทานครั้งละ 1 เม็ด ทุก 6 ชั่วโมง'];
const squash = s => String(s == null ? '' : s).replace(/\s+/g, '');
const TASKS = [
    { key: 'thai-text', json: false,
        prompt: 'เรียงคำต่อไปนี้ตามลำดับเวลาในหนึ่งวัน ตอบเฉพาะคำทั้งสี่ คั่นด้วยเครื่องหมายจุลภาค ไม่ต้องมีคำอื่น: ก่อนนอน, เช้า, เย็น, กลางวัน',
        pass: text => squash(text).replace(/[.。]$/, '') === 'เช้า,กลางวัน,เย็น,ก่อนนอน' },
    { key: 'thai-json', json: true,
        prompt: 'ข้อสอบ: ผู้ป่วยมีประวัติแพ้ยาเพนิซิลลินแบบรุนแรง ยาใดต่อไปนี้ควรหลีกเลี่ยง? A. อะม็อกซีซิลลิน B. พาราเซตามอล C. ลอราทาดีน D. โอเมพราโซล\n'
            + 'ตอบเป็น JSON เท่านั้น รูปแบบ {"answer":"A","tags":["แท็กภาษาไทย"]} โดย answer คือตัวเลือกที่ถูก และ tags คือหัวข้อของข้อสอบ 1 ถึง 3 แท็ก เป็นภาษาไทย',
        pass: text => { const o = parseJson(text); return !!o && o.answer === 'A' && Array.isArray(o.tags) && o.tags.length >= 1 && o.tags.length <= 3 && o.tags.every(t => typeof t === 'string' && /[\u0E00-\u0E7F]/.test(t)); } },
    { key: 'thai-image', json: true, image: true,
        prompt: 'อ่านข้อความในรูปนี้ทุกบรรทัด ตอบเป็น JSON เท่านั้น รูปแบบ {"lines":["บรรทัดที่ 1","บรรทัดที่ 2"]} คัดลอกตามตัวอักษรในรูป ห้ามแก้คำ',
        pass: text => { const o = parseJson(text); return !!o && Array.isArray(o.lines) && o.lines.length === IMAGE_LINES.length && IMAGE_LINES.every((l, i) => squash(o.lines[i]) === squash(l)); } }
];
function parseJson(text) { try { return JSON.parse(String(text || '').replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch (_) { return null; } }

// the same low-thinking settings callAIProxy sends (functions/index.js), so the timing is the one admins will see
function buildRequest(id, task, image, keys) {
    if (id.startsWith('as/')) {
        const parts = [{ text: task.prompt }];
        if (task.image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.base64 } });
        return { url: 'https://generativelanguage.googleapis.com/v1beta/models/' + id.slice(3) + ':generateContent', headers: { 'x-goog-api-key': keys.GEMINI_API_KEY, 'Content-Type': 'application/json' },
            body: { contents: [{ parts }], generationConfig: { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: 'low' }, ...(task.json ? { responseMimeType: 'application/json' } : {}) } } };
    }
    if (id.startsWith('or/')) {
        const model = id.slice(3);
        const content = task.image ? [{ type: 'text', text: task.prompt }, { type: 'image_url', image_url: { url: 'data:' + image.mimeType + ';base64,' + image.base64 } }] : task.prompt;
        const reasoning = /^qwen\//i.test(model) ? { reasoning: { max_tokens: 1024 } } : /^(deepseek|x-ai|moonshotai|thinkingmachines)\//i.test(model) ? { reasoning: { effort: 'low' } } : {};
        return { url: 'https://openrouter.ai/api/v1/chat/completions', headers: { Authorization: 'Bearer ' + keys.OPENROUTER_API_KEY, 'Content-Type': 'application/json' },
            body: { model, messages: [{ role: 'user', content }], max_tokens: 4096, ...(task.json ? { response_format: { type: 'json_object' } } : {}), ...reasoning } };
    }
    throw new Error('model-bench takes as/… or or/… ids, not ' + id);
}
function readReply(id, data) {
    if (id.startsWith('as/')) {
        const c = data && data.candidates && data.candidates[0], u = (data && data.usageMetadata) || {};
        return { text: ((c && c.content && c.content.parts) || []).filter(p => p.text && !p.thought).map(p => p.text).join(''), finish: c && c.finishReason, tokens: u.totalTokenCount || null, usd: null };
    }
    const ch = data && data.choices && data.choices[0], u = (data && data.usage) || {};
    return { text: (ch && ch.message && typeof ch.message.content === 'string') ? ch.message.content : '', finish: ch && ch.finish_reason, tokens: u.total_tokens || null, usd: typeof u.cost === 'number' ? u.cost : null };
}

async function bench(ids, post, image, keys) {
    const rows = [];
    for (const id of ids) for (const task of TASKS) {
        const started = Date.now(); let row = { model: id, task: task.key, pass: false };
        try {
            const req = buildRequest(id, task, image, keys), r = readReply(id, await post(req));
            row = { ...row, pass: task.pass(r.text), finish: r.finish || null, tokens: r.tokens, usd: r.usd, reply: r.text.replace(/\s+/g, ' ').slice(0, 160) };
        } catch (e) { row.error = String(e && e.status ? 'HTTP ' + e.status + (e.code ? ' ' + e.code : '') : (e && e.message) || e).slice(0, 120); }   // never the provider body: it can echo a key
        row.ms = Date.now() - started; rows.push(row);
        console.log((row.pass ? 'PASS ' : 'FAIL ') + id + ' · ' + task.key + ' · ' + row.ms + ' ms' + (row.error ? ' · ' + row.error : row.pass ? '' : ' · ' + row.reply));
    }
    return rows;
}

function selfTest() {
    const image = { mimeType: 'image/png', base64: 'AAAA' }, keys = { GEMINI_API_KEY: 'g', OPENROUTER_API_KEY: 'o' };
    const [text, json, pic] = TASKS;
    assert.ok(text.pass('เช้า, กลางวัน, เย็น, ก่อนนอน') && text.pass('เช้า,กลางวัน,เย็น,ก่อนนอน.') && !text.pass('ก่อนนอน, เช้า, เย็น, กลางวัน') && !text.pass('คำตอบ: เช้า, กลางวัน, เย็น, ก่อนนอน'));
    assert.ok(json.pass('{"answer":"A","tags":["แพ้ยา","ยาปฏิชีวนะ"]}') && json.pass('```json\n{"answer":"A","tags":["แพ้ยา"]}\n```'));
    assert.ok(!json.pass('{"answer":"B","tags":["แพ้ยา"]}') && !json.pass('{"answer":"A","tags":["allergy"]}') && !json.pass('{"answer":"A","tags":[]}') && !json.pass('A'));
    assert.ok(pic.pass(JSON.stringify({ lines: IMAGE_LINES })) && pic.pass(JSON.stringify({ lines: ['ยาเม็ดพาราเซตามอล 500มก.', IMAGE_LINES[1]] })), 'spacing is forgiven');
    assert.ok(!pic.pass(JSON.stringify({ lines: ['ยาเม็ดพาราเซตามอน 500 มก.', IMAGE_LINES[1]] })) && !pic.pass(JSON.stringify({ lines: [IMAGE_LINES[0]] })), 'a wrong letter or a missing line fails');
    const g = buildRequest('as/gemini-helium', pic, image, keys);
    assert.match(g.url, /models\/gemini-helium:generateContent$/); assert.equal(g.body.generationConfig.thinkingConfig.thinkingLevel, 'low'); assert.equal(g.body.contents[0].parts[1].inlineData.data, 'AAAA');
    assert.equal(buildRequest('as/gemini-helium', text, image, keys).body.generationConfig.responseMimeType, undefined);
    const q = buildRequest('or/qwen/qwen4-35b-a3b', json, image, keys);
    assert.deepEqual([q.body.model, q.body.reasoning, q.body.response_format], ['qwen/qwen4-35b-a3b', { max_tokens: 1024 }, { type: 'json_object' }]);
    assert.deepEqual(buildRequest('or/deepseek/deepseek-v4.1-flash-1214', text, image, keys).body.reasoning, { effort: 'low' });
    assert.equal(buildRequest('or/meta/muse-ember-1.1', pic, image, keys).body.reasoning, undefined);
    assert.match(buildRequest('or/meta/muse-ember-1.1', pic, image, keys).body.messages[0].content[1].image_url.url, /^data:image\/png;base64,AAAA$/);
    assert.throws(() => buildRequest('gpt-6-luna', text, image, keys), /as\/… or or\/…/);
    assert.equal(readReply('as/x', { candidates: [{ content: { parts: [{ text: 'คิด', thought: true }, { text: 'ตอบ' }] }, finishReason: 'STOP' }] }).text, 'ตอบ');
    assert.deepEqual(readReply('or/x', { choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }], usage: { total_tokens: 9, cost: 0.0001 } }), { text: 'ok', finish: 'stop', tokens: 9, usd: 0.0001 });
    const real = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'ai-models', 'bench-thai-image.json'), 'utf8'));
    assert.ok(real.mimeType === 'image/png' && real.base64.length > 2000 && real.base64.length < 120000, 'the picture fixture is a small PNG');
    assert.deepEqual(real.lines, IMAGE_LINES, 'the fixture says which lines it shows');
    return bench(['as/a', 'or/b'], async req => {   // a fake provider: right on text + JSON, a wrong letter on the picture; an HTTP error never prints a body
        if (req.url.includes('openrouter') && req.body.response_format && typeof req.body.messages[0].content !== 'string') { const e = new Error('secret body'); e.status = 429; throw e; }
        const p = req.body.contents ? req.body.contents[0].parts : null, isPic = p ? p.length > 1 : typeof req.body.messages[0].content !== 'string', isJson = p ? !!req.body.generationConfig.responseMimeType : !!req.body.response_format;
        const out = isPic ? '{"lines":["ยาเม็ดพาราเซตามอน 500 มก.","x"]}' : isJson ? '{"answer":"A","tags":["แพ้ยา"]}' : 'เช้า, กลางวัน, เย็น, ก่อนนอน';
        return p ? { candidates: [{ content: { parts: [{ text: out }] }, finishReason: 'STOP' }] } : { choices: [{ message: { content: out }, finish_reason: 'stop' }] };
    }, image, keys).then(rows => {
        assert.deepEqual(rows.map(r => r.pass), [true, true, false, true, true, false]);
        assert.equal(rows[5].error, 'HTTP 429'); assert.ok(!JSON.stringify(rows).includes('secret body'));
        console.log('model-bench self-test: OK — 3 Thai tasks graded, Gemini API + OpenRouter request shapes, replies read, errors carry no provider body');
    });
}

async function main() {
    const ids = process.argv.slice(2);
    if (ids[0] === '--self-test') return selfTest();
    if (!ids.length) { console.error('usage: node scripts/model-bench.cjs <as/… | or/…> [more ids]   ·   --self-test'); process.exitCode = 2; return; }
    ids.forEach(id => buildRequest(id, TASKS[0], {}, {}));   // a wrong id stops here, before any key is read
    const { execFileSync } = require('node:child_process'), keys = {};
    for (const name of [...new Set(ids.map(id => id.startsWith('as/') ? 'GEMINI_API_KEY' : 'OPENROUTER_API_KEY'))]) {
        const v = execFileSync(process.execPath, [path.join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/bin/firebase.js'), 'functions:secrets:access', name, '--project', 'intern-port-edfa7'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: 60000 }).trim();
        if (!v || /\s/.test(v)) throw new Error(name + ' could not be read');
        keys[name] = v;
    }
    const image = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'ai-models', 'bench-thai-image.json'), 'utf8'));
    const post = async req => {
        const res = await fetch(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body), signal: AbortSignal.timeout(90000) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { const e = new Error('rejected'); e.status = res.status; e.code = data && data.error && (data.error.status || data.error.code || data.error.type); throw e; }
        return data;
    };
    const rows = await bench(ids, post, image, keys);
    Object.keys(keys).forEach(k => { keys[k] = ''; });
    const out = path.join('docs', 'ai-models', 'bench-' + new Date().toISOString().slice(0, 10) + '.json');
    const before = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : [];
    fs.writeFileSync(out, JSON.stringify(before.filter(r => !ids.includes(r.model)).concat(rows), null, 2) + '\n');
    console.log('\n' + ids.map(id => id + ': ' + TASKS.map(t => (rows.find(r => r.model === id && r.task === t.key).pass ? '✓ ' : '✗ ') + t.key).join(' · ')).join('\n') + '\nsaved ' + out);
}
main().catch(e => { console.error('model-bench failed: ' + String((e && e.message) || e).slice(0, 160)); process.exitCode = 1; });
