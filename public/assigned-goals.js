(function(){
 const el=(t,text)=>{const n=document.createElement(t);if(text!==undefined)n.textContent=text;return n;};
 const collections={quiz:'quiz_attempts',journal:'reflective_logs',case:'cases'};
 const labels={quiz:'📚 Quiz',journal:'📝 Journal',case:'🩺 Case'};
 const dateKey=d=>d.toLocaleDateString('en-CA',{timeZone:'Asia/Bangkok'});
 function count(rows,key,goal){const seen=new Set();rows.forEach((r,i)=>{const t=r.timestamp?.toDate?.()||r.createdAt?.toDate?.()||r.submittedAt?.toDate?.();if(!t||dateKey(t)<goal.start||dateKey(t)>goal.end||['draft','rejected','unsuccessful','abandoned'].includes(r.status))return;if(key==='quiz'&&(!r.quizId||r.isPractice||!['approved','pending','completed','graded'].includes(r.status)))return;seen.add(key==='quiz'?r.quizId:r.id||i);});return seen.size;}
 async function progress(uid,goal){const result={};await Promise.all(Object.keys(goal.targets).map(async key=>{const snap=await db.collection(collections[key]).where('userId','==',uid).get();result[key]=count(snap.docs.map(d=>({...d.data(),id:d.id})),key,goal);}));return result;}
 function modal(title){const d=el('dialog');d.className='ag-modal lang-no-toggle';const head=el('header'),h=el('h3',title),close=el('button','×');h.id='ag-title';d.setAttribute('aria-labelledby',h.id);close.setAttribute('aria-label','Close');close.onclick=()=>d.close();head.append(h,close);d.append(head);d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return d;}
 function status(goal,values){if(Object.keys(goal.targets).every(k=>values[k]>=goal.targets[k]))return 'Completed';return dateKey(new Date())>goal.end?'Overdue':dateKey(new Date())<goal.start?'Upcoming':'In progress';}
 function metric(goal,key,n){return n+' / '+goal.targets[key]+' · '+Math.round(n/goal.targets[key]*100)+'%';}
 async function adminOpen(){
  const d=modal('🎯 Assigned goals'),actions=el('div'),create=el('button','＋ Assign goal'),list=el('div');create.onclick=()=>assign(d,load);actions.append(create);d.append(actions,list);
  async function load(){list.textContent='Loading…';try{const snap=await db.collection('assigned_goals').get();if(!d.isConnected)return;list.replaceChildren();if(snap.empty)list.append(el('p','No assigned goals yet.'));snap.docs.sort((a,b)=>b.data().start.localeCompare(a.data().start)).forEach(doc=>{const g=doc.data(),card=el('section');card.className='ag-card';card.append(el('strong',g.title),el('p',g.group+' · '+g.recipientIds.length+' users · '+g.start+' – '+g.end));const track=el('button','View progress');track.onclick=()=>tracking(g);card.append(track);list.append(card);});}catch(e){list.textContent='Could not load goals. Close and try again.';}}
  await load();
 }
 // Pharmacy rotation dates are Bangkok calendar days. Add whole days to the ISO date,
 // independent of the admin's device time zone and daylight saving changes.
 function pharmacyGoals(start){
  const first=Date.parse(start+'T00:00:00Z');
  const day=n=>new Date(first+n*86400000).toISOString().slice(0,10);
  const weeks=[
   'ส.1 ปฐมนิเทศ + กระบวนการคัดเลือกยา + บริการ · W1 orientation + drug selection + service',
   'ส.2 บริหารจัดการยา (จัดซื้อ เก็บรักษา) + บริการ · W2 drug management (purchasing, storage) + service',
   'ส.3 บริการ + ข้อมูลยา / ส่งเสริมสุขภาพ · W3 service + drug information / health promotion',
   'ส.4 นำเสนอแนวคิดหรือสื่อพัฒนาระบบยา + ประเมิน + สรุป · W4 presentation + evaluation + wrap-up'
  ];
  return weeks.map((title,i)=>({title,start:day(i*7),end:day(i*7+6),targets:{journal:5}}))
   .concat({title:'ปส.9 กรณีศึกษาอย่างน้อย 6 เคส · ปส.9 at least 6 case studies',start,end:day(27),targets:{case:6}});
 }
 function assign(parent,onSaved){
  const d=modal('🎯 Assign goal'),form=el('form');
  form.className='ag-assign';
  form.innerHTML=`
   <div class="ag-modes" role="group" aria-label="Assignment type">
    <button type="button" aria-pressed="true">Single goal</button>
    <button type="button" aria-pressed="false">แม่แบบ 4 สัปดาห์</button>
   </div>
   <label class="ag-single">Goal title<input name="title" required maxlength="120" placeholder="Extern · September goals"></label>
   <div class="ag-selection">
    <label>Group<select name="group" required></select></label>
    <label><span class="ag-start-label">Start date</span><input name="start" type="date" required max="9999-12-31"></label>
    <label class="ag-single">End date<input name="end" type="date" required></label>
   </div>
   <p class="ag-recipients"></p>
   <div class="ag-fields ag-single"></div>
   <div class="ag-rotation" hidden>
    <div class="ag-summary"><strong>ฝึกงานร้านยา · 5 เป้าหมาย</strong><span>28 วัน · เวลาไทย</span></div>
    <ol></ol>
    <p class="ag-note">นับ Journal และ Case ที่ส่งแล้วในช่วงวันที่ระบุ รวมวันแรกและวันสุดท้าย</p>
    <p class="ag-note">รายชื่อผู้รับจะยึดตามกลุ่มตอนยืนยัน โดยไม่เปลี่ยนเป้าหมายส่วนตัว</p>
   </div>
   <p class="ag-note ag-single" title="นับผลงานที่ส่งในช่วงวันที่ รวมวันเริ่มและสิ้นสุดตามเวลาไทย Quiz ชุดเดิมนับครั้งเดียว">Existing work in this period counts. Quiz repeats count once. Journal counts submitted daily journals.</p>
   <p class="ag-note ag-single">Recipients are fixed when assigned. Personal goals stay separate.</p>
   <p role="status"></p>
   <div class="ag-actions"><button type="button" class="ag-edit" hidden>Edit</button><button type="submit">Preview assignment</button></div>`;
  d.append(form);
  const fields=form.elements,group=fields.group,start=fields.start;
  const users=(typeof usersData!=='undefined'?usersData:[]).filter(u=>!u.isIgnored);
  [...new Set(users.map(u=>u.group||'Public'))].sort().forEach(g=>{const o=el('option',g);o.value=g;group.append(o);});
  const recipients=()=>users.filter(u=>(u.group||'Public')===group.value);
  Object.keys(labels).forEach(k=>{
   const l=el('label',labels[k]),input=el('input');
   input.name=k;input.type='number';input.min=1;input.max=10000;input.step=1;input.placeholder='No target';
   l.append(input);form.querySelector('.ag-fields').append(l);
  });
  const [single,template]=form.querySelectorAll('.ag-modes button');
  const rotation=form.querySelector('.ag-rotation'),list=rotation.querySelector('ol');
  const msg=form.querySelector('[role=status]'),button=form.querySelector('[type=submit]'),back=form.querySelector('.ag-edit');
  let fourWeeks=false,pending=null,saving=false;
  start.value=dateKey(new Date());

  function refresh(){
   msg.textContent='';
   const n=recipients().length;
   form.querySelector('.ag-recipients').textContent=!n?'No eligible users in this group.':fourWeeks?'ผู้รับ '+n+' คนในกลุ่มที่เลือก':n+' users will receive this goal';
   button.disabled=!n;
   list.replaceChildren();
   if(!fourWeeks||!start.value||!start.validity.valid)return;
   for(const goal of pharmacyGoals(start.value)){
    const row=el('li'),[th,en]=goal.title.split(' · '),[key]=Object.keys(goal.targets);
    const details=el('div'),target=el('b',labels[key]+' '+goal.targets[key]);
    details.append(el('strong',th),el('small',en),el('span',goal.start+' – '+goal.end));
    target.className='ag-'+key;
    row.append(details,target);list.append(row);
   }
  }
  function mode(useTemplate){
   fourWeeks=useTemplate;
   single.setAttribute('aria-pressed',String(!fourWeeks));
   template.setAttribute('aria-pressed',String(fourWeeks));
   form.classList.toggle('ag-four',fourWeeks);
   form.querySelectorAll('.ag-single').forEach(section=>{
    section.hidden=fourWeeks;
    section.querySelectorAll('input').forEach(input=>input.disabled=fourWeeks);
   });
   rotation.hidden=!fourWeeks;
   form.querySelector('.ag-start-label').textContent=fourWeeks?'วันแรกของผลัด':'Start date';
   start.max=fourWeeks?'9999-12-04':'9999-12-31';
   button.textContent=fourWeeks?'ตรวจสอบ 5 เป้าหมาย':'Preview assignment';
   refresh();
  }
  single.onclick=()=>mode(false);template.onclick=()=>mode(true);
  group.onchange=refresh;start.oninput=refresh;
  refresh();
  back.onclick=()=>{
   pending=null;back.hidden=true;
   form.querySelectorAll('select,input,.ag-modes button').forEach(n=>n.disabled=false);
   mode(fourWeeks);
  };
  form.onsubmit=async e=>{
   e.preventDefault();
   if(saving)return;
   if(!pending){
    const selected=recipients(),ids=selected.map(u=>u.id);
    if(!ids.length||ids.length>500){msg.textContent='Select a group with 1 to 500 users.';return;}
    let goals;
    if(fourWeeks){
     goals=pharmacyGoals(start.value);
    }else{
     const targets={};
     for(const k of Object.keys(labels))if(fields[k].value)targets[k]=Number(fields[k].value);
     const title=fields.title.value.trim(),end=fields.end.value;
     if(!Object.keys(targets).length||end<start.value||!title){msg.textContent='Choose at least one target, a title and a valid date range.';return;}
     goals=[{title,targets,start:start.value,end}];
    }
    const common={group:group.value,recipientIds:ids,recipientNames:Object.fromEntries(selected.map(u=>[u.id,u.displayName||u.id])),
     createdBy:firebase.auth().currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()};
    pending=goals.map(goal=>({ref:db.collection('assigned_goals').doc(),goal:{...common,...goal}}));
    form.querySelectorAll('input,select,.ag-modes button').forEach(n=>n.disabled=true);
    msg.textContent=fourWeeks?'ยืนยันการมอบหมายให้กลุ่ม '+group.value+' · '+ids.length+' คน · '+goals[0].start+' – '+goals[4].end:
     ids.length+' users · '+Object.entries(goals[0].targets).map(([k,n])=>labels[k]+': '+n).join(' · ')+' · '+goals[0].start+' – '+goals[0].end;
    button.textContent=fourWeeks?'ยืนยันมอบหมาย 5 เป้าหมาย':'Confirm assignment';
    back.hidden=false;
    return;
   }
   saving=true;button.disabled=true;back.disabled=true;
   try{
    // Read before writing. Keep the same IDs on retry, including after a lost acknowledgement.
    await db.runTransaction(async tx=>{
     const docs=await Promise.all(pending.map(p=>tx.get(p.ref)));
     pending.forEach((p,i)=>{if(!docs[i].exists)tx.set(p.ref,p.goal);});
    });
    d.close();await onSaved();
   }catch(e){
    msg.textContent='Could not assign. Retry uses the same assignment.';button.disabled=false;saving=false;
   }
  };
 }
 async function tracking(goal){const d=modal(goal.title),wrap=el('div');wrap.className='ag-table';const table=el('table'),head=el('tr');['User',...Object.keys(goal.targets).map(k=>labels[k]),'Status'].forEach(s=>head.append(el('th',s)));table.append(head);wrap.append(table);d.append(el('p',goal.start+' – '+goal.end+' · Bangkok time'),wrap);for(const uid of goal.recipientIds){if(!d.isConnected)break;const row=el('tr');row.append(el('td',goal.recipientNames[uid]||uid));const cells=Object.keys(goal.targets).map(()=>el('td','Loading…'));row.append(...cells);const state=el('td','');row.append(state);table.append(row);try{const values=await progress(uid,goal);Object.keys(goal.targets).forEach((k,i)=>cells[i].textContent=metric(goal,k,values[k]));state.textContent=status(goal,values);}catch(e){cells.forEach(c=>c.textContent='—');state.textContent='Could not load';}}}
 let userLoad=0;
 async function userOpen(uid){const host=document.getElementById('assigned-goals');if(!host||!uid)return;const run=++userLoad;host.textContent='Loading assigned goals…';try{const snap=await db.collection('assigned_goals').where('recipientIds','array-contains',uid).get();if(run!==userLoad)return;host.replaceChildren();if(snap.empty)return;host.append(el('h4','Assigned by admin'));for(const doc of snap.docs){if(run!==userLoad)return;const g=doc.data(),card=el('section');card.className='ag-card';card.append(el('strong',g.title),el('p',g.start+' – '+g.end));host.append(card);try{const values=await progress(uid,g);Object.keys(g.targets).forEach(k=>card.append(el('p',labels[k]+' · '+metric(g,k,values[k]))));card.append(el('small',status(g,values)));}catch(e){card.append(el('p','Could not load progress. Reopen SMART GOALS to retry.'));}}}catch(e){if(run===userLoad)host.textContent='Could not load assigned goals. Reopen SMART GOALS to retry.';}}
 window.assignedGoals={adminOpen,userOpen,count,status};
})();
