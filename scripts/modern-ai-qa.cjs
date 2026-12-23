const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { registry, runModernAI } = require('../functions/modern-ai');
(async () => {
    for (const model of registry.models.filter(m => m.adapter !== 'gemini-content')) {
        let request;
        const response = model.adapter === 'responses'
            ? { model:model.id,status:'completed',output:[{content:[{type:'reasoning',text:'private'},{type:'output_text',text:'{"ok":true}'}]}],usage:{input_tokens:2,output_tokens:3,total_tokens:5} }
            : { model:model.id,stop_reason:'end_turn',content:[{type:'thinking',thinking:'private'},{type:'text',text:'{"ok":true}'}],usage:{input_tokens:2,output_tokens:3} };
        const post = async (url,body) => { request={url,body};return {data:response}; };
        const args={model:model.id,prompt:'test',isJson:true,visionData:{base64:'abc',mimeType:'image/png'},generationOptions:{maxOutputTokens:999999}};
        const env={OPENAI_API_KEY:'test',ANTHROPIC_API_KEY:'test'};
        let result=await runModernAI(args,post,env);
        assert.equal(result.text,'{"ok":true}');assert.equal(result.model,model.id);assert.equal(request.body.model,model.id);assert.equal(result.usage.totalTokens,5);
        assert(!JSON.stringify(result).includes('private'));
        if(model.adapter==='responses') {assert(request.url.endsWith('/responses'));assert.equal(request.body.input[0].content[1].type,'input_image');assert.equal(request.body.max_output_tokens,32768);assert.equal(request.body.store,false);}
        else {assert(request.url.endsWith('/messages'));assert.equal(request.body.messages[0].content[1].type,'image');assert.equal(request.body.temperature,undefined);assert.equal(request.body.max_tokens,32768);}
        if (/^claude-(opus|sonnet)-5-6$/.test(model.id)) {
            assert.equal(request.body.output_config.effort, 'low');
            assert.equal(request.body.fallbacks, 'default');
            for (const key of ['thinking', 'temperature', 'top_p', 'top_k', 'tool_choice']) assert(!(key in request.body));
            assert.deepEqual(request.body.messages.map(m => m.role), ['user']);
            response.stop_reason = 'schema_enforcement_failed';
            assert((await runModernAI(args,post,env)).error);
        }
        if(model.adapter==='responses')response.status='incomplete';else response.stop_reason='max_tokens';
        assert((await runModernAI(args,post,env)).error);
        if(model.adapter==='responses'){response.status='completed';response.output[0].content=[{type:'output_text',text:'not JSON'}];}
        else {response.stop_reason='end_turn';response.content=[{type:'text',text:'not JSON'}];}
        assert((await runModernAI(args,post,env)).error);
        await assert.rejects(()=>runModernAI({...args,visionData:{mimeType:'audio/mp3',base64:'abc'}},post,env));
        await assert.rejects(()=>runModernAI(args,post,{}));
    }
    { // Opus 5.6 rides the server-side fallback; a refusal names its category
        let req;const post=async(url,body,opts)=>{req={body,opts};return {data:{model:'claude-opus-5-6',stop_reason:'refusal',stop_details:{type:'refusal',category:'bio',explanation:'x'},content:[],usage:{input_tokens:1,output_tokens:0}}};};
        const r=await runModernAI({model:'claude-opus-5-6',prompt:'t'},post,{ANTHROPIC_API_KEY:'t'});
        assert.equal(req.body.fallbacks,'default');assert.equal(req.opts.headers['anthropic-beta'],'server-side-fallback-2026-07-01');
        assert(r.error.includes('stopped with refusal (bio: x)'),r.error);
    }
    const backend=fs.readFileSync('functions/index.js','utf8');const start=backend.indexOf('exports.callAIProxy =');
    let role=true,auth=true,called=0;
    const c={exports:{},onRequest:(_,fn)=>fn,piiMask:require('../functions/pii-mask'),aiModelRegistry:registry,runModernAI:async({model})=>{called++;return {text:'OK',model,tokens:1};},process:{env:{}},postWithRetry(){},recordAiUsage(){},verifyIdTokenFromHeader:async(_,res)=>auth?{}:(res.status(401).json({error:'unauthorized'}),null),isAdminToken:()=>role,console,sanitizeProxyErrorMessage:()=>'',getSafeProviderError:()=>({})};
    vm.createContext(c);vm.runInContext(backend.slice(start,backend.indexOf('\n});',start)+4),c);
    async function call(provider='anthropic',model='claude-sonnet-5'){const res={status(n){this.code=n;return this},json(d){this.data=d;return this}};await c.exports.callAIProxy({body:{provider,model,prompt:'test'}},res);return res;}
    // Exercise the actual browser dispatcher and proxy independently, including pre-upgrade clients.
    const html=fs.readFileSync('public/admin.html','utf8');
    const pos=html.indexOf('        window.callUniversalAI = async');
    let sent;
    const front={window:{AI_MODEL_REGISTRY:registry,location:{hostname:'mlpditto.github.io'},_aiAuthHeaders:async()=>({})},
        updateAIUsage(){},fetch:async (url,opts)=>{
            assert(url.endsWith('/callAIProxy'));
            sent=JSON.parse(opts.body);
            return {ok:true,text:async()=>JSON.stringify({text:'OK',usage:{},finishReason:'end_turn'})};
        }};
    vm.runInNewContext(html.slice(pos,html.indexOf('\n        };',pos)+11),front);
    for (const id of [...Object.keys(registry.adminClaudeAliases), 'claude-sonnet-5-6','claude-opus-5-6','claude-haiku-5-5','claude-fable-5-2']) {
        const expected=id.includes('sonnet')?'claude-sonnet-5-6':id.includes('opus')?'claude-opus-5-6':id;
        assert.equal((await call('anthropic',id)).data.model,expected);
        await front.window.callUniversalAI(id,'synthetic');
        assert.equal(sent.model,expected);
        assert.equal(sent.provider,'anthropic');
    }
    front.window.AI_MODEL_REGISTRY={models:[]};
    await assert.rejects(front.window.callUniversalAI('claude-opus-5-6','synthetic'), /updated model registry/);
    assert.equal((await call('anthropic','claude-3-opus-20240229')).data.model,'claude-opus-5-6');
    assert.equal((await call('anthropic','claude-3-5-sonnet-20241022')).data.model,'claude-sonnet-5-6');
    assert.equal((await call('anthropic','unknown')).code,400);
    // V102.789: stale Nika tabs sending retired Astra IDs route to gpt-6.3-astra (OpenAI only), and static fallback <select>s carry 6.3
    for (const id of ['gpt-6.2-astra', 'gpt-6-astra', 'gpt-6.3-astra']) {
        assert.equal((await call('openai', id)).data.model, 'gpt-6.3-astra');
    }
    assert.equal((await call('anthropic', 'gpt-6.2-astra')).code, 400);
    assert.match(html, /id="laughtale-ai-model"[^>]*>[^<]*(?:<option[^>]*>[^<]*<\/option>)*<option value="gpt-6\.3-astra">GPT-6\.3 Astra<\/option>/);
    assert.match(html, /id="storyteller-model-select"[^>]*>[^<]*(?:<option[^>]*>[^<]*<\/option>)*<option value="gpt-6\.3-astra">GPT-6\.3 Astra<\/option>/);
    assert.doesNotMatch(html, /<option value="gpt-6\.2-astra">/);
    const allowed=called;
    assert(allowed>0);
    assert.equal((await call('openai')).code,400);assert.equal(called,allowed);
    role=false;assert.equal((await call()).code,403);assert.equal((await call('openai','gpt-6.2-astra')).code,403);assert.equal(called,allowed);
    auth=false;assert.equal((await call()).code,401);assert.equal(called,allowed);
    console.log('PASS: all modern IDs, vision payloads, JSON/truncation, secrets missing, no reasoning disclosure, model/provider mismatch and auth gates');
})();
