// Pharmacy assignment: real admin markup and local styles, fake users and Firestore.
// No login, external requests or writes to a project.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const html = fs.readFileSync('public/admin.html', 'utf8');
assert.match(html, /createMenuPick\(\(\) => assignedGoals\.adminOpen\(\)\)/);
for (const file of ['assigned-goals.js','assigned-goals.css']) assert.ok(html.includes(file+'?v=V102.'));
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, timezoneId: 'America/Los_Angeles' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.protocol !== 'file:') return route.abort();
      if (url.pathname.endsWith('/admin.html')) return route.fulfill({ contentType:'text/html; charset=utf-8',
        body:html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, tag => tag.startsWith('<script src="assigned-goals.js?') ? tag : '') });
      return route.continue();
    });
    await page.goto(pathToFileURL(process.cwd()+'/public/admin.html').href);
    await page.evaluate(async () => {
      window.usersData = [{id:'a',group:'Extern'}, {id:'b',group:'Intern',displayName:'Example B'},
        {id:'c',group:'Intern'}, {id:'d',group:'Intern',isIgnored:true}];
      window.firebase = {auth:()=>({currentUser:{uid:'admin'}}),firestore:{FieldValue:{serverTimestamp:()=>'TS'}}};
      window.store = {}; window.attempts = []; window.refs = 0;
      window.db = {
        collection(name) {
          if (name !== 'assigned_goals') throw Error('Unexpected collection');
          return { doc:()=>String(++refs),get:async()=>({docs:Object.values(store).map(v=>({data:()=>v}))}) };
        },
        async runTransaction(fn) {
          const writes = {}, reads = [];
          await fn({
            get:async ref=>{if(Object.keys(writes).length) throw Error('Read after write'); reads.push(ref);return {exists:!!store[ref]};},
            set:(ref,value)=>{writes[ref]=value;}
          });
          attempts.push({reads,writes});
          if (attempts.length === 1) throw Error('Commit failed');
          Object.assign(store,writes);
          if (attempts.length === 2) throw Error('Acknowledgement lost');
        }
      };
      await assignedGoals.adminOpen();
    });
    const create = page.getByText('＋ Assign goal',{exact:true});
    await create.click();
    const form = page.locator('.ag-assign'), start = form.locator('[name=start]'), submit = form.locator('[type=submit]');
    const template = form.getByText('แม่แบบ 4 สัปดาห์',{exact:true});
    await form.locator('[name=title]').fill('Custom');
    await form.locator('[name=quiz]').fill('3');
    await form.locator('[name=group]').selectOption('Intern');
    await template.click();
    await start.fill('2028-02-26');
    assert.match(await form.locator('ol').innerText(), /2028-02-26 – 2028-03-03/);
    await submit.click();
    assert.equal(await template.isDisabled(),true);
    assert.equal(await page.evaluate(()=>attempts.length),0);
    await form.locator('.ag-edit').click();
    await start.fill('2026-12-21');
    await start.blur();
    assert.equal(await form.locator('li').count(),5);
    assert.equal(await form.locator('.ag-recipients').innerText(),'ผู้รับ 2 คนในกลุ่มที่เลือก');
    const shot = async name => {
      if (process.env.AG_SHOTS) await page.locator('dialog.ag-modal').last().screenshot({path:process.env.AG_SHOTS+'/'+name+'.png'});
    };
    await shot('assign-template');
    for (const width of [320,390]) {
      await page.setViewportSize({width,height:844});
      assert.ok(await form.evaluate(f=>f.closest('dialog').scrollWidth<=f.closest('dialog').clientWidth+1),'no overflow at '+width);
    }
    await shot('assign-mobile');
    await page.setViewportSize({width:1280,height:1000});
    await submit.click();
    assert.equal(await page.evaluate(()=>attempts.length),0);
    await submit.click();
    assert.equal(await page.evaluate(()=>Object.keys(store).length),0);
    await submit.click();
    await submit.click();
    const {attempts,goals} = await page.evaluate(()=>({attempts,goals:Object.values(store)}));
    assert.equal(attempts.length,3);
    assert.deepEqual(attempts[0].reads,attempts[1].reads);
    assert.deepEqual(attempts[1].reads,attempts[2].reads);
    assert.deepEqual(attempts[2].writes,{});
    assert.equal(goals.length,5);
    assert.deepEqual(goals.map(g=>[g.start,g.end,g.targets]),[
      ['2026-12-21','2026-12-27',{journal:5}], ['2026-12-28','2027-01-03',{journal:5}],
      ['2027-01-04','2027-01-10',{journal:5}], ['2027-01-11','2027-01-17',{journal:5}],
      ['2026-12-21','2027-01-17',{case:6}]
    ]);
    const topics = ['ปฐมนิเทศ','บริหารจัดการยา','ข้อมูลยา','นำเสนอแนวคิด','ปส.9 กรณีศึกษาอย่างน้อย 6 เคส'];
    goals.forEach((g,i)=>{
      assert.ok(g.title.includes(topics[i]) && g.title.includes(' · ') && g.title.length<=120);
      assert.deepEqual(g,{title:g.title,group:'Intern',recipientIds:['b','c'],recipientNames:{b:'Example B',c:'c'},
        targets:g.targets,start:g.start,end:g.end,createdBy:'admin',createdAt:'TS'});
    });
    assert.equal(await page.locator('.ag-modal .ag-card').count(),5);
    await create.click();
    await form.locator('[name=title]').fill('Custom');
    await form.locator('[name=quiz]').fill('3');
    await template.click();
    await form.getByText('Single goal',{exact:true}).click();
    await start.fill('2027-01-01');
    await form.locator('[name=end]').fill('2027-01-07');
    await submit.click(); await submit.click();
    const all = await page.evaluate(()=>Object.values(store));
    assert.equal(all.length,6);
    assert.deepEqual(all[5].targets,{quiz:3});
    assert.equal(all[5].title,'Custom');
    await page.evaluate(()=>{ window.usersData=Array.from({length:501},(_,i)=>({id:String(i),group:'Intern'})); });
    await create.click(); await template.click(); await submit.click();
    assert.match(await form.locator('[role=status]').innerText(),/500/);
    assert.equal(await page.evaluate(()=>Object.keys(store).length),6);
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{ window.usersData=[{id:'x',isIgnored:true}]; });
    await create.click(); await template.click();
    assert.equal(await submit.isDisabled(),true);
    assert.deepEqual(errors,[]);
    console.log('PASS Assign goal: single + 4 weeks, recipients, calendar boundaries, edit, atomic retries, mobile');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
