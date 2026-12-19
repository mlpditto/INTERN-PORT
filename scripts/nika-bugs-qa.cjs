// Real Nika tab and switchTab, fake reports, no outbound network or GitHub requests.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const html = fs.readFileSync('public/admin.html', 'utf8').replace(/\r/g, '');
const tab = html.match(/<button class="tab-btn" onclick="switchTab\('tab-bugs'\)"[^>]*>🐞 Bugs<\/button>/);
assert.ok(tab, 'Bugs tab in Nika');
const host = html.match(/<div id="tab-bugs"[^>]*><\/div>/)[0];
const switcher = html.match(/function switchTab\(id\) \{[\s\S]*?\n        \}/)[0];
const code = fs.readFileSync('public/nika-bugs.js', 'utf8');
assert.doesNotMatch(code, /innerHTML|(?<!photos)\.set\(|\.update\(|\.delete\(\)|getDownloadURL/);
assert.match(html, /auth\.onAuthStateChanged\(async user => \{\s+window\.nikaBugs\?\.close\(\)/);
assert.match(html, /nika-bugs\.js\?v=V102\.\d+/);
assert.match(html, /nika-bugs\.css\?v=V102\.\d+/);
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1150, height: 900 }, timezoneId: 'Asia/Bangkok' });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route('**/*', r => { errors.push('outbound request'); return r.abort(); });
    const theme=html.slice(html.indexOf(':root {',html.indexOf('var adminApp =')),html.indexOf('}',html.indexOf('body.dark-mode {',html.indexOf('var adminApp =')))+1);
    await p.setContent('<meta charset="utf-8"><style>'+theme+'.tab-content:not(.active){display:none}body{font:15px Arial;background:var(--bg-body);margin:12px}</style>' +
      '<div class="tab-nav">' + tab[0] + '</div><div id="other" class="tab-content"></div>' + host);
    await p.addStyleTag({ path: 'public/nika-bugs.css' });
    await p.evaluate(() => {
      window.calls = []; window.reads = 0; window.photos = 0; window.revoked = 0;
      const revoke = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = url => { revoked++; revoke(url); };
      const now = Date.parse('2026-12-19T14:30:00+07:00');
      const docs = [
        { status:'held', held:'mask', masked:false, text:'The score stays blank after I finish a round.', steps:'Open the results after the timer ends.', errorsTeam:['TypeError: score is undefined'], image:'bug-shots/mockUID/mock0001.jpg' },
        { status:'open', issue:1234, dupOf:1234, text:'The watch button overlaps the title on my phone.' },
        { status:'closed', fixed:true, issue:1212, text:'The last question disappears on rotation.', closedAtMs:now },
        { status:'publishing', text:'The page stays blank after the countdown.' },
        { status:'held', held:'github', text:'กลับหน้าแรกไม่ได้หลังจบเกม', steps:'<script>bad()</script>', errorsTeam:['<img src=x>'], image:'bug-shots/other/mock0005.jpg' },
        { status:'closed', issue:'javascript:bad()', text:'The time shown on the home page is incorrect.', steps:'x'.repeat(1500), fixed:false },
        { status:'open', dryRun:{body:'hidden draft'}, text:'Dry run example' },
        { status:'held', held:'github', issue:1201, text:'The leaderboard shows the same score twice.' }
      ];
      window.rows = docs.map((d,i)=>({ id:'mock000'+(i+1), data:()=>Object.assign({ page:'game:demo', ver:'V101.563', lang:'th', screen:'390×844', ua:'Mobile browser', uid:'mockUID', reporter:'r-0123abcd', masked:true, createdAtMs:now-i*60000 },d) }));
      window.db = { collection(name) {
        if(name!=='bug_reports') throw Error('unexpected collection');
        return { orderBy(f,d) {
          if(f!=='createdAtMs'||d!=='desc') throw Error('wrong order');
          let offset=0, limit;
          return {startAfter(doc){offset=rows.indexOf(doc)+1;return this},limit(n){limit=n;return this},async get(){
            reads++; if(window.readFail)throw Error('do not leak details');
            return {docs:rows.slice(offset,offset+limit)};
          }};
        }, doc(id){return {get:async()=>Object.assign({exists:true},rows.find(r=>r.id===id))}} };
      }};
      window.auth={currentUser:{getIdToken:async()=> 'fixture-only'}};
      window.adminApp={options:{storageBucket:'example.invalid'},auth:()=>auth,functions:()=>({httpsCallable:name=>async arg=>{
        calls.push({name,arg}); await new Promise(r=>setTimeout(r,80));
        if(window.fail)throw {details:{code:fail},message:'sensitive details'};
        const row=rows.find(r=>r.id===arg.id), old=row.data();
        row.data=()=>({...old,status:'open',masked:true,issue:1288});
        return {data:{id:arg.id,issue:1288}};
      }})};
      window.fetch=async (url,opts)=>{
        photos++;
        if(!url.endsWith('/bug-shots%2FmockUID%2Fmock0001.jpg?alt=media')||opts.headers.Authorization!=='Firebase fixture-only')throw Error('bad photo');
        const canvas=document.createElement('canvas');
        const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg'));
        return new Response(blob);
      };
    });
    await p.addScriptTag({ content: code });
    await p.addScriptTag({ content: switcher });
    assert.equal(await p.evaluate(()=>reads),0);
    const panel=p.locator('#tab-bugs');
    const items=panel.locator('details');
    await p.click('.tab-btn');
    await items.first().waitFor();
    assert.equal(await items.count(),8);
    assert.equal(await panel.locator('a').count(),3);
    assert.equal(await panel.locator('a').first().getAttribute('href'),'https://github.com/mlpditto/INTERN-PORT/issues/1234');
    assert.match(await panel.innerText(),/Fixed/);
    assert.match(await panel.innerText(),/Publishing/);
    assert.doesNotMatch(await panel.innerText(),/mockUID|hidden draft|score stays blank|TypeError/);
    assert.equal(await panel.locator('img,script').count(),0);
    assert.equal(await p.evaluate(()=>photos),0);
    await items.first().locator('summary').press('Enter');
    await items.first().locator('summary').evaluate(s=>s.blur());
    await items.nth(1).locator('summary').click();
    assert.match(await panel.innerText(),/score stays blank/);
    assert.match(await panel.innerText(),/TypeError/);
    const capture=async name=>{if(process.env.NIKA_BUG_SHOTS)await panel.screenshot({path:process.env.NIKA_BUG_SHOTS+'/'+name+'.png'})};
    for (const w of [1150,390,320]) {
      await p.setViewportSize({width:w,height:960});
      assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth),'fits '+w);
      if(w!==320)await capture('bugs-'+w);
    }
    await p.evaluate(()=>document.body.classList.add('dark-mode'));
    await items.nth(5).locator('summary').click();
    assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth && getComputedStyle(e).color==='rgb(241, 245, 249)'));
    await items.first().getByRole('button',{name:/screenshot/i}).click();
    await items.first().locator('img').waitFor();
    assert.equal(await p.evaluate(()=>photos),1);
    assert.match(await items.first().locator('img').getAttribute('src'),/^blob:/);
    assert.equal(await items.nth(4).getByRole('button',{name:/screenshot/i,includeHidden:true}).count(),0);
    assert.equal(await panel.getByText('Create Issue now',{exact:true}).count(),2);
    const start=items.first().getByText('Create Issue now',{exact:true});
    await start.click();
    assert.equal(await p.evaluate(()=>calls.length),0);
    await items.first().getByText('Cancel',{exact:true}).click();
    for (const reason of ['offline','state','']) {
      await p.evaluate(v=>{window.fail=v},reason);
      await start.click();
      const send=items.first().getByText('Publish to GitHub',{exact:true});
      await send.evaluate(b=>{b.click();b.click()});
      await p.waitForFunction(()=>!document.querySelector('#tab-bugs [aria-busy=true]'));
      if(reason){
        assert.match(await panel.innerText(),reason==='offline'?/unavailable/i:/changed/i);
        assert.doesNotMatch(await panel.innerText(),/sensitive details/);
      }
    }
    await panel.locator('a[href$="/1288"]').waitFor();
    assert.equal(await p.evaluate(()=>revoked),1);
    assert.deepEqual(await p.evaluate(()=>calls),Array(3).fill({name:'bugPublish',arg:{id:'mock0001'}}));
    assert.equal(await items.first().getByText('Create Issue now').count(),0);
    await p.evaluate(()=>switchTab('other'));
    assert.equal(await panel.textContent(),'');
    await p.evaluate(()=>{window.readFail=true});
    await p.click('.tab-btn');
    await panel.getByText(/could not load/i).waitFor();
    await p.evaluate(()=>{window.readFail=false;window.rows=[]});
    await panel.getByRole('button',{name:/refresh/i}).click();
    await panel.getByText(/no reports/i).waitFor();
    await p.evaluate(()=>{
      window.rows=Array.from({length:31},(_,i)=>({id:'sample00'+i,data:()=>({masked:true,status:'open',text:'Example '+i})}));
    });
    await panel.getByRole('button',{name:/refresh/i}).click();
    await panel.getByText('Load more').waitFor();
    assert.equal(await items.count(),30);
    await panel.getByText('Load more').click();
    await panel.getByText('Example 30',{exact:true}).waitFor();
    assert.equal(await items.count(),31);
    assert.equal(await panel.getByText('Load more').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('PASS Nika Bugs: lazy reads, team details, safe links & images, held, double-click, offline/state, refresh, 320/390/1150px');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
