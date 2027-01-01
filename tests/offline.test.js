// What happens when the phone is offline, the signal is dead, the server refuses, or the other phone
// changes something: the real Firestore SDK with the network cut. ONLY=<words> runs a subset.
// Only three things are stand-ins: sign-in, the server's answer to a write or to a read that asks it
// by name (__net, and __server for a record that differs there), and a listener being refused (__deny). db writes made by a test reach the app through its own listeners, so they
// also play the other phone.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const APP=process.env.APP||path.join(__dirname,'../index.html'),D=path.join(__dirname,'node_modules');
const AUTH=`(()=>{
  const user={email:'partner-a@example.com'},auth=()=>({onAuthStateChanged(cb){setTimeout(()=>cb(user),0)},signOut:async()=>{sessionStorage.out=1}});
  Object.defineProperty(firebase,'auth',{value:auth});
  const F=firebase.firestore,wait=ms=>new Promise(r=>setTimeout(r,ms));
  window.__net=sessionStorage.net||'offline';window.__deny=JSON.parse(sessionStorage.deny||'[]');window.__late=6000;
  // offline: the SDK's own promise, which never settles. ack: server says yes in 120ms.
  // refuse: server says no in 120ms. late: yes, after __late ms. lateno: no, after __late ms.
  // The SDK stores a write, tells the listeners, and only then sends it, so no answer comes before
  // that: a read queued behind the write marks the moment.
  const stored=()=>firebase.firestore().doc('meta/settings').get({source:'cache'}).then(()=>{},()=>{});
  const answer=(real,value)=>{const n=window.__net;
    if(n==='offline')return real;
    real.catch(()=>{});
    const no=()=>{throw Object.assign(new Error('refused'),{code:'permission-denied'})};
    return stored().then(()=>wait(/late/.test(n)?window.__late:120)).then(n==='ack'||n==='late'?()=>value:no)};
  if(window.__disk===false)F.Firestore.prototype.enablePersistence=()=>Promise.reject(new Error('refused'));
  const DP=F.DocumentReference.prototype,CP=F.CollectionReference.prototype,BP=F.WriteBatch.prototype;
  for(const k of ['set','update','delete']){const f=DP[k];DP[k]=function(...a){return answer(f.apply(this,a))}}
  const g=DP.get;DP.get=function(o){
    if(window.__net!=='ack'||!o||o.source!=='server')return g.apply(this,arguments);
    const there=(window.__server||{})[this.path];
    return wait(120).then(()=>there?{exists:true,data:()=>there}:g.call(this,{source:'cache'}))};
  CP.add=function(d){const r=this.doc();return r.set(d).then(()=>r)};
  const c=BP.commit;BP.commit=function(){return answer(c.apply(this))};
  const denied=p=>{const f=p.onSnapshot;p.onSnapshot=function(...a){const err=a.find((x,i)=>typeof x==='function'&&typeof a[i-1]==='function');
    if(window.__deny.includes(this.path)){setTimeout(()=>{const e=Object.assign(new Error('Missing or insufficient permissions.'),{code:'permission-denied'});if(err)err(e);else console.error('Uncaught Error in snapshot listener',e.code)},50);return()=>{}}
    (window.__err=window.__err||{})[this.path]=err;return f.apply(this,a)}};
  denied(DP);denied(F.CollectionReference.prototype.hasOwnProperty('onSnapshot')?F.CollectionReference.prototype:F.Query.prototype);
})();`;
async function open(browser,{net='offline',deny=[],me='A',ready=true,deadSignal=false,disk=true}={}){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const js=(r,f)=>r.fulfill({contentType:'text/javascript',body:typeof f==='string'&&f.startsWith('(')?f:fs.readFileSync(path.join(D,f))});
  await ctx.route('**/*',r=>{const u=r.request().url();
    if(u.startsWith('https://app.test/'))return r.fulfill({contentType:'text/html',body:fs.readFileSync(APP)});
    if(/leaflet.*\.js/.test(u))return js(r,'leaflet/dist/leaflet.js');
    if(/leaflet.*\.css/.test(u))return r.fulfill({contentType:'text/css',body:fs.readFileSync(path.join(D,'leaflet/dist/leaflet.css'))});
    if(/firebase-app-compat/.test(u))return js(r,'firebase/firebase-app-compat.js');
    if(/firebase-firestore-compat/.test(u))return js(r,'firebase/firebase-firestore-compat.js');
    if(/firebase-auth-compat/.test(u))return js(r,AUTH);
    return r.abort('internetdisconnected')});
  await ctx.addInitScript(o=>{localStorage.setItem('dj_me',o.me);if(!sessionStorage.net){sessionStorage.net=o.net;sessionStorage.deny=JSON.stringify(o.deny)}},{me,net,deny});
  if(!disk)await ctx.addInitScript(()=>{window.__disk=false});
  const page=await ctx.newPage();page.errs=[];
  page.on('pageerror',e=>page.errs.push(e.message));
  await page.goto('https://app.test/');
  if(!me)await page.evaluate(()=>{S.me=null});
  if(ready){await page.waitForFunction(()=>S.ready,null,{timeout:20000});await seed(page)}
  if(ready&&net==='offline'&&!deadSignal)await ctx.setOffline(true);
  return page;
}
async function seed(page){
  await page.evaluate(()=>{
    const thumb=(h)=>{const c=document.createElement('canvas');c.width=120;c.height=90;const x=c.getContext('2d');x.fillStyle=`hsl(${h} 70% 50%)`;x.fillRect(0,0,120,90);return c.toDataURL('image/jpeg',.7)};
    const was=window.__net;window.__net='offline';
    const b=db.batch(),t=1700000000000;
    b.set(db.doc('ideas/idea1'),{title:'Pottery',category:'At home',desc:'- one\n- two',when:null,until:null,loc:null,notes:{A:'',B:''},done:{one:5},created:t});
    b.set(db.doc('ideas/idea2'),{title:'Kayaking',category:'Outdoors',desc:'',when:null,until:null,loc:null,notes:{A:'',B:''},created:t-1});
    b.set(db.doc('dates/mem1'),{title:'Picnic',day:'2026-06-01',locs:[],refl:{A:'',B:''},blind:true,created:t});
    b.set(db.doc('dates/mem2'),{title:'Museum',day:'2026-05-01',locs:[],refl:{A:'',B:''},blind:true,created:t});
    b.set(db.doc('collections/col1'),{title:'Drawings',desc:'',coverId:null,created:t});
    for(let i=1;i<=4;i++){b.set(db.doc('photos/p'+i),{dateId:'mem1',thumb:thumb(i*60),fullId:'f'+i,created:t+i});b.set(db.doc('photoFulls/f'+i),{data:thumb(i*60+10)})}
    for(let i=5;i<=6;i++){b.set(db.doc('photos/p'+i),{dateId:'_album',thumb:thumb(i*60),fullId:'f'+i,created:t+i});b.set(db.doc('photoFulls/f'+i),{data:thumb(i*60+10)})}
    b.commit();window.__net=was;
  });
  await page.waitForFunction(()=>S.ideas.length===2&&S.dates.length===2&&S.photos.length===6&&S.colls.length===1,null,{timeout:20000});
}
const tests=[];const test=(name,fn)=>tests.push([name,fn]);
class Fail extends Error{}
const eq=(got,want,msg)=>{if(JSON.stringify(got)!==JSON.stringify(want))throw new Fail(`${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`)};
// wait for the state the user should see, else say what was waited for
const until=async(page,fn,msg,arg,ms=4000)=>{try{await page.waitForFunction(fn,arg,{timeout:ms})}catch(e){if(!/Timeout/.test(e.message))throw e;throw new Fail(`waited ${ms/1000}s for: ${msg}`)}};
const noSheet=()=>!document.querySelector('.overlay');
const click=(p,sel)=>p.click(sel);
const btn=(p,t,root='body')=>p.locator(`${root} button`,{hasText:t}).first().click();
const net=(p,n)=>p.evaluate(n=>{window.__net=n},n);
const toast=p=>p.innerText('#toast');

// ── saving: nothing on screen waits for a server that isn't there ──
for(const n of ['offline','ack']){
  test(`saving ${n}: new idea → form closes, idea listed once`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openIdeaForm());await p.fill('#f-title','Bakery crawl');await click(p,'.save');
    await until(p,noSheet,'the form to close');
    await until(p,()=>/Bakery crawl/.test(document.querySelector('#body').textContent),'the idea in the list');
    eq(await p.evaluate(()=>S.ideas.filter(i=>i.title==='Bakery crawl').length),1,'copies');
    eq(/when you’re online/.test(await toast(p)),n==='offline','toast mentions syncing later');
  });
  test(`saving ${n}: edit idea → page reopens with the new name, dropped tick pruned`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openIdea('idea1'));await btn(p,'Edit','.ptop');
    await p.fill('#f-title','Clay night');await p.fill('#f-desc','- two');await click(p,'.save');
    await until(p,()=>!document.querySelector('.overlay .form')&&document.querySelectorAll('.overlay').length===1&&/Clay night/.test((document.querySelector('#phead')||{}).textContent),'the page to reopen as Clay night');
    await until(p,()=>!Object.keys(S.ideas.find(i=>i.id==='idea1').done).length,'the stale tick to go');
  });
  test(`saving ${n}: new memory → its page opens, born blind`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openDateForm());await p.fill('#f-title','Boat day');await click(p,'.save');
    await until(p,()=>!document.querySelector('.overlay .form')&&/Boat day/.test((document.querySelector('#phead')||{}).textContent),'the page of Boat day');
    const d=await p.evaluate(()=>{const {id,created,...x}=S.dates.find(d=>d.title==='Boat day'),d=Object.fromEntries(Object.entries(x).sort());return [d,/^[A-Za-z0-9]{20}$/.test(id),typeof created,todayStr()]});
    eq(d.slice(0,3),[{blind:true,day:d[3],locs:[],refl:{A:'',B:''},title:'Boat day'},true,'number'],'what is stored');
  });
  test(`saving ${n}: edit memory → page reopens with the new name`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openDate('mem1'));await btn(p,'Edit','.ptop');
    await p.fill('#f-title','Long picnic');await click(p,'.save');
    await until(p,()=>!document.querySelector('.overlay .form')&&document.querySelectorAll('.overlay').length===1&&/Long picnic/.test((document.querySelector('#phead')||{}).textContent),'the page to reopen as Long picnic');
  });
  test(`saving ${n}: new and edited collection`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openCollForm());await p.fill('#f-title','Postcards');await click(p,'.save');
    await until(p,()=>!document.querySelector('.overlay .form')&&/Postcards/.test((document.querySelector('#phead')||{}).textContent),'the page of Postcards');
    eq(await p.evaluate(()=>S.colls.filter(c=>c.title==='Postcards').length),1,'copies');
    await btn(p,'Edit','.ptop');await p.fill('#f-title','Letters');await click(p,'.save');
    await until(p,()=>!document.querySelector('.overlay .form')&&/Letters/.test((document.querySelector('#phead')||{}).textContent),'the page of Letters');
  });
  test(`saving ${n}: a goal is added once, adds up, and is listed on Ideas`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openGoals(goalYear()));await btn(p,'Add goal');await p.fill('#f-title','Hike');await p.evaluate(()=>goalKind('number'));await p.fill('#f-target','6');await click(p,'.save');
    await until(p,()=>!document.querySelector('.overlay .form')&&/Hike\s*0 of 6/.test(document.querySelector('.overlay').innerText),'the goal in the list');
    await btn(p,'Hike','.overlay');for(const v of ['1','2.5']){await p.locator('.overlay .btn',{hasText:/^Add$/}).click();await p.fill('.ask input',v);await click(p,'[data-yes]')}
    await until(p,()=>S.goals.length===1&&S.goals[0].log.length===2&&/3.5 of 6/.test([...document.querySelectorAll('.overlay')].pop().innerText),'both amounts');
  });
  test(`saving ${n}: home base`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>{setTab('settings');pickHome(0);addLoc({name:'1 Example St',lat:33.7,lng:-84.3,addr:'1 Example St'})});
    await click(p,'.save');await until(p,noSheet,'the form to close');
    await until(p,()=>/1 Example St/.test(document.querySelector('#app').textContent),'Settings to show it');
  });
  test(`saving ${n}: add photos to a collection`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>{openColl('col1');openCollPick('col1')});
    await p.locator('.pick').first().click();await click(p,'#pick-go');
    await until(p,()=>document.querySelectorAll('.overlay').length===1,'the picker to close');
    await until(p,()=>photosOf('col1').length===1&&document.querySelector('#plead img'),'the photo on the page');
  });
  test(`saving ${n}: move a photo, to an existing and to a new collection`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>{setView('album');openViewer(ALBUM,0)});await btn(p,'Move','#viewer');await btn(p,'Drawings','.overlay');
    await until(p,()=>!document.querySelector('.overlay')&&photosOf('col1').length===1,'the sheet to close, photo moved');
    await p.evaluate(()=>openViewer(ALBUM,0));await btn(p,'Move','#viewer');await btn(p,'New collection','.overlay');
    await p.fill('.ask input','Sketches');await click(p,'[data-yes]');
    await until(p,()=>!document.querySelector('.overlay')&&S.colls.some(c=>c.title==='Sketches'&&photosOf(c.id).length===1),'the new collection to hold it',null,6000);
  });
  test(`saving ${n}: delete an idea, a collection; trash a memory`,async open=>{
    const p=await open({net:n});
    await p.evaluate(()=>openIdea('idea1'));await btn(p,'Delete idea','.sheet');await click(p,'[data-yes]');
    await until(p,()=>!document.querySelector('.overlay')&&!S.ideas.some(i=>i.id==='idea1'),'idea page to close');
    await p.evaluate(()=>openDate('mem2'));await btn(p,'Move to trash','.sheet');await click(p,'[data-yes]');
    await until(p,()=>!document.querySelector('.overlay')&&S.dates.find(d=>d.id==='mem2').trash,'memory page to close');
    await p.evaluate(()=>{openMoveSheet(['p5'],ALBUM);return moveDo('col1')});
    await p.evaluate(()=>openColl('col1'));await btn(p,'Delete collection','.sheet');await click(p,'[data-yes]');
    await until(p,()=>!document.querySelector('.overlay')&&!S.colls.length&&photosOf(ALBUM).length===2,'collection page to close, its photo kept');
  });
  test(`saving ${n}: delete a photo in the viewer; its full copy goes too`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openViewer('mem1',1));await btn(p,'Delete','#viewer');await click(p,'[data-yes]');
    await until(p,()=>!document.querySelector('#viewer')&&!S.photos.some(x=>x.id==='p2'),'the viewer to close');
    eq(await p.evaluate(()=>db.doc('photoFulls/f2').get({source:'cache'}).then(d=>d.exists,()=>false)),false,'full copy still there');
    await p.waitForFunction(()=>/Photo deleted/.test(document.querySelector('#toast').textContent));
  });
  test(`saving ${n}: delete selected photos`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>{setView('album');selStart(ALBUM);selToggle(document.querySelector('[data-id=p5]'));selToggle(document.querySelector('[data-id=p6]'))});
    await btn(p,'Delete','#selbar');await click(p,'[data-yes]');
    await until(p,()=>!document.querySelector('#selbar')&&S.photos.length===4,'the selection to end');
  });
  if(n==='ack')test(`saving ${n}: delete forever takes the memory and all its photos`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>{db.doc('dates/mem1').set({trash:{by:'B',at:1}},{merge:true})});
    await until(p,()=>S.dates.find(d=>d.id==='mem1').trash,'trash');await p.evaluate(()=>{setTab('settings')});
    await btn(p,'Delete forever','#app');await click(p,'[data-yes]');
    await until(p,()=>!S.dates.some(d=>d.id==='mem1')&&!photosOf('mem1').length,'memory and photos gone');
    eq(await p.evaluate(()=>S.photos.length),2,'other photos kept');
    await p.reload();await p.waitForFunction(()=>{try{return S.ready&&S.ideas.length}catch(e){return false}},null,{timeout:20000});await p.waitForTimeout(300);
    eq(await p.evaluate(()=>[S.dates.length,S.photos.length]),[1,2],'after a restart');
  });
  test(`saving ${n}: share a reflection`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>openDate('mem1'));await p.fill('#nb-date-A','Lovely');await btn(p,'Share with','#reflbox');
    await until(p,()=>/Shared\. Later/.test(document.querySelector('#reflbox').textContent),'it to read as shared');
  });
  test(`saving ${n}: first words on an old memory bring up Share`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>{db.doc('dates/mem1').update({blind:firebase.firestore.FieldValue.delete()})});
    await until(p,()=>!S.dates.find(d=>d.id==='mem1').blind,'unblind');await p.evaluate(()=>openDate('mem1'));
    await p.fill('#nb-date-A','Hello');await p.evaluate(()=>document.activeElement.blur());
    await until(p,()=>/Share with/.test(document.querySelector('#reflbox').textContent),'the Share button');
  });
  test(`saving ${n}: a clip saves and its sheet closes`,async open=>{
    const p=await open({net:n});await p.evaluate(()=>{openDate('mem1');compressClip=async()=>({full:'data:video/webm;base64,AAAA',thumb:S.photos[0].thumb});openClipEditor(new Blob(['x']),'mem1')});
    await click(p,'.save');await until(p,()=>document.querySelectorAll('.overlay').length===1&&photosOf('mem1').length===5,'the trim sheet to close');
    const r=await p.evaluate(async()=>{const c=S.photos.find(x=>x.kind==='clip');const f=await db.doc('photoFulls/'+c.fullId).get({source:'cache'});return [Object.keys(c).sort(),f.data()]});
    eq(r,[['created','dateId','fullId','id','kind','secs','thumb'],{data:'data:video/webm;base64,AAAA'}],'what is stored');
  });
  test(`saving ${n}: picking 3 photos queues all 3, and they outlive a restart`,async open=>{
    const p=await open({net:n});
    const jpg=Buffer.from((await p.evaluate(()=>S.photos[0].thumb)).split(',')[1],'base64');
    await p.evaluate(()=>{photoTarget='mem2'});
    await p.setInputFiles('#photoInput',[1,2,3].map(i=>({name:i+'.jpg',mimeType:'image/jpeg',buffer:jpg})));
    await until(p,()=>photosOf('mem2').length===3,'3 photos',null,9000);
    await until(p,()=>/3 photos added/.test(document.querySelector('#toast').textContent),'it to say so',null,9000);
    eq(await p.evaluate(()=>Object.keys(photosOf('mem2')[0]).sort()),['created','dateId','fullId','id','thumb'],'fields');
    await p.reload();await p.waitForFunction(()=>{try{return S.ready&&S.photos.length}catch(e){return false}},null,{timeout:20000});await p.waitForTimeout(300);
    const r=await p.evaluate(async()=>{const l=photosOf('mem2');return Promise.all(l.map(x=>db.doc('photoFulls/'+x.fullId).get({source:'cache'}).then(d=>!!d.data().data)))});
    eq(r,[true,true,true],'photos with a full copy after a restart');
  });
}
test('saving offline: tapping Save again and again makes one idea',async open=>{
  const p=await open();await p.evaluate(()=>openIdeaForm());await p.fill('#f-title','Once');
  await p.evaluate(()=>{const b=document.querySelector('.save');b.click();b.click();b.click()});
  await until(p,()=>S.ideas.some(i=>i.title==='Once'),'the idea');await p.waitForTimeout(2200);
  eq(await p.evaluate(()=>S.ideas.filter(i=>i.title==='Once').length),1,'copies');
});
test('saving an answer that comes late leaves the form you have open since alone',async open=>{
  const p=await open({net:'late'});await p.evaluate(()=>{window.__late=3500;openIdeaForm()});await p.fill('#f-title','First');await click(p,'.save');
  await p.waitForTimeout(300);await p.evaluate(()=>{while(document.querySelector('.overlay'))closeTop();openDateForm()});await p.fill('#f-title','Half written');
  await p.waitForTimeout(4000);
  eq(await p.evaluate(()=>(document.querySelector('.overlay #f-title')||{}).value),'Half written','the form being written');
});
test('saving refused at once: the form stays with its words, says so, and can be saved again',async open=>{
  const p=await open({net:'refuse'});await p.evaluate(()=>openDateForm());await p.fill('#f-title','Boat day');await click(p,'.save');
  await until(p,()=>/could not save/i.test(document.querySelector('#toast').textContent),'it to say it could not save');
  eq(await p.evaluate(()=>[document.querySelector('.overlay #f-title').value,document.querySelector('.save').disabled]),['Boat day',false],'the form');
  await net(p,'ack');await click(p,'.save');await until(p,()=>!document.querySelector('.overlay .form'),'the second try to save');
});
test('saving refused late: still said',async open=>{
  const p=await open({net:'lateno'});await p.evaluate(()=>{window.__late=3000;openIdeaForm()});await p.fill('#f-title','First');await click(p,'.save');
  await until(p,noSheet,'the form to close');await until(p,()=>/could not save/i.test(document.querySelector('#toast').textContent),'it to say it could not save');
});

test('saving slow but online: a photo that takes 3s to go up is not called offline, and counts when it is up',async open=>{
  const p=await open({net:'late'});const jpg=Buffer.from((await p.evaluate(()=>S.photos[0].thumb)).split(',')[1],'base64');
  await p.evaluate(()=>{window.__late=3000;photoTarget='mem2'});await p.setInputFiles('#photoInput',[{name:'a.jpg',mimeType:'image/jpeg',buffer:jpg}]);
  await p.waitForTimeout(2000);eq(/Uploading photo 1 of 1/.test(await toast(p)),true,'still says uploading at 2s');
  await until(p,()=>document.querySelector('#toast').textContent==='Photo added','“Photo added”');
});
test('saving slow but online: a form closes and says it is still syncing',async open=>{
  const p=await open({net:'late'});await p.evaluate(()=>openIdeaForm());await p.fill('#f-title','Slow');await click(p,'.save');
  await until(p,noSheet,'the form to close');eq(await toast(p),'Saved. Still syncing…','toast');
});
test('saving dead signal (phone thinks it is online): forms and clips still close, and all photos queue',async open=>{
  const p=await open({deadSignal:true});eq(await p.evaluate(()=>navigator.onLine),true,'onLine');
  await p.evaluate(()=>openDateForm());await p.fill('#f-title','Tunnel');await click(p,'.save');
  await until(p,()=>!document.querySelector('.overlay .form'),'the form to close');
  await p.evaluate(()=>{compressClip=async()=>({full:'data:video/webm;base64,AAAA',thumb:S.photos[0].thumb});openClipEditor(new Blob(['x']),'mem1')});
  await click(p,'.save');await until(p,()=>document.querySelectorAll('.overlay').length===1,'the trim sheet to close',null,10000);
  const jpg=Buffer.from((await p.evaluate(()=>S.photos[0].thumb)).split(',')[1],'base64');await p.evaluate(()=>{photoTarget='mem2'});
  await p.setInputFiles('#photoInput',[1,2].map(i=>({name:i+'.jpg',mimeType:'image/jpeg',buffer:jpg})));
  await until(p,()=>photosOf('mem2').length===2,'both photos',null,12000);
});

// An answer, or giving up on one, may only touch the screen that asked for it.
for(const [how,first] of [['shared',p=>btn(p,'Share with','#reflbox')],['first written',p=>p.evaluate(()=>document.activeElement.blur())]]){
  test(`saving offline: words ${how} on one memory never land on the next one opened`,async open=>{
    const p=await open();if(how!=='shared')await p.evaluate(()=>{db.doc('dates/mem1').update({blind:firebase.firestore.FieldValue.delete()})});
    await until(p,h=>h==='shared'||!S.dates.find(d=>d.id==='mem1').blind,'set-up',how);
    await p.evaluate(()=>openDate('mem1'));await p.fill('#nb-date-A','ONE');await first(p);await p.waitForTimeout(150);
    await p.evaluate(()=>{closeAll();openDate('mem2')});await p.click('#nb-date-A');await p.type('#nb-date-A','TWO');
    await p.waitForTimeout(1800);await p.type('#nb-date-A',' more');await p.evaluate(()=>document.activeElement.blur());
    await until(p,()=>S.dates.find(d=>d.id==='mem2').refl.A==='TWO more','memory 2 to keep its words');
    eq(await p.evaluate(()=>S.dates.find(d=>d.id==='mem1').refl.A),'ONE','memory 1');
  });
}
const clip=(p,ms)=>p.evaluate(ms=>{compressClip=()=>new Promise(r=>setTimeout(()=>r({full:'data:video/webm;base64,AAAA',thumb:S.photos[0].thumb}),ms));openClipEditor(new Blob(['x']),'mem1')},ms);
test('saving a clip, then Cancel while it is being made: not kept, and the form opened since stays',async open=>{
  const p=await open({net:'ack'});await clip(p,900);await click(p,'.save');await btn(p,'Cancel','.overlay');
  await p.evaluate(()=>openDateForm());await p.fill('#f-title','Half written');await p.waitForTimeout(1800);
  eq(await p.evaluate(()=>[(document.querySelector('.overlay #f-title')||{}).value,S.photos.some(x=>x.kind==='clip')]),['Half written',false],'form, clip');
});
test('saving offline: a clip cancelled while it waits closes nothing opened since',async open=>{
  const p=await open();await clip(p,0);await click(p,'.save');await until(p,()=>S.photos.some(x=>x.kind==='clip'),'the clip to be queued');await btn(p,'Cancel','.overlay');
  await p.evaluate(()=>openDateForm());await p.fill('#f-title','Half written');await p.waitForTimeout(2000);
  eq(await p.evaluate(()=>(document.querySelector('.overlay #f-title')||{}).value),'Half written','the form');
});
for(const [n,act] of [['delete',async p=>{await btn(p,'Delete','#selbar');await click(p,'[data-yes]')}],['move',async p=>{await btn(p,'Move','#selbar');await btn(p,'Drawings','.overlay');await p.evaluate(()=>closeAll())}]]){
  test(`saving offline: a slow ${n} leaves a selection made since alone`,async open=>{
    const p=await open();await p.evaluate(()=>{setView('album');selStart(ALBUM);selToggle(document.querySelector('[data-id=p6]'))});await act(p);await p.waitForTimeout(200);
    await p.evaluate(()=>{selEnd();selStart(ALBUM);selToggle(document.querySelector('[data-id=p5]'))});await p.waitForTimeout(1900);
    eq(await p.evaluate(()=>SEL&&[...SEL.ids]),['p5'],'the new selection');
  });
}
test('saving offline: a slow “New collection…” moves the photos it was opened for, and closes nothing opened since',async open=>{
  const p=await open();await p.evaluate(()=>openMoveSheet(['p5'],ALBUM));await btn(p,'New collection…','.overlay');await p.fill('.ask input','Trip');await click(p,'[data-yes]');
  await p.evaluate(()=>{closeAll();openMoveSheet(['p6'],ALBUM)});await until(p,()=>{const c=S.colls.find(c=>c.title==='Trip');return c&&photosOf(c.id).length},'the move');await p.waitForTimeout(1800);
  eq(await p.evaluate(()=>[photosOf(S.colls.find(c=>c.title==='Trip').id).map(x=>x.id),document.querySelectorAll('.overlay').length]),[['p5'],1],'moved, sheets');
});
for(const [what,page,form] of [['idea',"openIdea('idea1')","openIdeaForm('idea1')"],['memory',"openDate('mem1')","openDateForm('mem1')"],['collection',"openColl('col1')","openCollForm('col1')"]]){
  test(`saving offline: a trim sheet opening over an edited ${what} leaves one page of it, and stays`,async open=>{
    const p=await open({deadSignal:true});await p.evaluate(js=>eval(js),page);await p.evaluate(js=>eval(js),form);await click(p,'.overlay:last-of-type .save');await p.waitForTimeout(300);
    await p.evaluate(()=>{openClipEditor(new Blob(['x']),'mem1')});await until(p,()=>!document.querySelector('.save[onclick^=save]'),'the form to close');await p.waitForTimeout(100);
    eq(await p.evaluate(()=>[document.querySelectorAll('[id=phead]').length,overlayStack.includes(CLIP&&CLIP.sheet)]),[1,true],'pages, trim sheet');
    if(what!=='memory')return;
    await p.fill('#nb-date-A','New words');await p.evaluate(()=>document.activeElement.blur());await until(p,()=>S.dates.find(d=>d.id==='mem1').refl.A==='New words','the words to be kept');
  });
}
test('saving offline: a new memory leaves a trim sheet that opened meanwhile alone',async open=>{
  const p=await open({deadSignal:true});await p.evaluate(()=>openDateForm());await p.fill('#f-title','Boat day');await click(p,'.save');await p.waitForTimeout(300);
  await p.evaluate(()=>{openClipEditor(new Blob(['x']),'mem1')});await until(p,()=>/Boat day/.test((document.querySelector('#phead')||{}).textContent),'its page');
  eq(await p.evaluate(()=>overlayStack.includes(CLIP&&CLIP.sheet)),true,'trim sheet');
});
test('saving offline: restoring, and marking an idea done, both say so',async open=>{
  const p=await open();await p.evaluate(()=>{openIdea('idea1');markDid('idea1')});await until(p,()=>/^Marked done\. It’ll sync/.test(document.querySelector('#toast').textContent),'“Marked done”');
  await p.evaluate(()=>{db.doc('dates/mem1').set({trash:{by:'B',at:1}},{merge:true});restoreDate('mem1')});await until(p,()=>/^Restored\. It’ll sync/.test(document.querySelector('#toast').textContent),'“Restored”');
});
test('saving offline when the phone keeps nothing on disk: says to keep the app open',async open=>{
  const p=await open({disk:false});await p.evaluate(()=>openIdeaForm());await p.fill('#f-title','First');await click(p,'.save');await until(p,noSheet,'the form to close');
  eq(await toast(p),'Saved. Keep the app open until you’re online.','toast');
});
test('saving offline: “Delete forever” waits for a connection, and nothing goes',async open=>{
  const p=await open();await p.evaluate(()=>{db.doc('dates/mem1').set({trash:{by:'B',at:1}},{merge:true})});
  await until(p,()=>S.dates.find(d=>d.id==='mem1').trash,'trash');await p.evaluate(()=>{setTab('settings')});await btn(p,'Delete forever','#app');
  await until(p,()=>/online/.test(document.querySelector('#toast').textContent),'it to say why');
  eq(await p.evaluate(()=>[!!document.querySelector('.ask'),S.dates.length,photosOf('mem1').length]),[false,2,4],'question, memories, its photos');
});
test('saving “Add from Photos” leaves out a photo the other phone has deleted since',async open=>{
  const p=await open({net:'ack'});await p.evaluate(()=>{openColl('col1');openCollPick('col1')});for(const id of ['p5','p6'])await click(p,`.pick[data-id=${id}]`);
  await p.evaluate(()=>{db.doc('photos/p5').delete()});await until(p,()=>!S.photos.some(x=>x.id==='p5'),'the delete');await click(p,'#pick-go');
  await until(p,()=>photosOf('col1').length&&document.querySelectorAll('.overlay').length===1,'the picker to close');
  eq([await p.evaluate(()=>[S.photos.map(x=>x.id),photosOf('col1').map(x=>x.id)]),await toast(p)],[[['p1','p2','p3','p4','p6'],['p6']],'1 added'],'photos, collection, toast');
});
test('saving “Add from Photos” with nothing left to add: says so, brings nothing back',async open=>{
  const p=await open({net:'ack'});await p.evaluate(()=>{openColl('col1');openCollPick('col1')});await click(p,'.pick[data-id=p5]');
  await p.evaluate(()=>{db.doc('photos/p5').delete()});await until(p,()=>!S.photos.some(x=>x.id==='p5'),'the delete');await click(p,'#pick-go');await p.waitForTimeout(400);
  eq([await p.evaluate(()=>[S.photos.some(x=>x.id==='p5'),document.querySelectorAll('.overlay').length]),await toast(p)],[[false,1],'Nothing left to add'],'back, sheets, toast');
});
test('saving a note on an idea the other phone has deleted: no blank idea comes back, and it says so',async open=>{
  const p=await open({net:'ack'});await p.evaluate(()=>openIdea('idea1'));await p.click('#nb-idea-A');await p.keyboard.type('Bring towels');
  await p.evaluate(()=>{db.doc('ideas/idea1').delete()});await until(p,()=>!S.ideas.some(i=>i.id==='idea1'),'the delete');
  await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(400);
  eq(await p.evaluate(()=>[S.ideas.map(i=>i.title),document.querySelector('#nb-idea-A').value]),[['Kayaking'],'Bring towels'],'ideas, the words still in the box');
  if(!/deleted/.test(await toast(p)))throw new Fail('toast: '+await toast(p));
});
test('saving a form: no words go in after Save that would not be kept; refused, it takes them again',async open=>{
  const p=await open({net:'refuse'});await p.evaluate(()=>openIdeaForm());await p.fill('#f-title','Boat');await p.click('#f-desc');await p.keyboard.type('Pack lunch');
  await p.evaluate(()=>document.querySelector('.save').click());await p.keyboard.type(' and hats');         // like iOS: the tap moves no focus
  eq(await p.inputValue('#f-desc'),'Pack lunch','while saving');
  await until(p,()=>!document.querySelector('.save').disabled,'the refusal');await p.click('#f-desc');await p.keyboard.type('!');eq(await p.inputValue('#f-desc'),'Pack lunch!','after it');
  await net(p,'ack');await click(p,'.save');await until(p,()=>S.ideas.some(i=>i.desc==='Pack lunch!')&&!document.querySelector('.overlay'),'the second try');
});
const jpgs=async(p,n)=>{const b=Buffer.from((await p.evaluate(()=>S.photos[0].thumb)).split(',')[1],'base64');await p.evaluate(()=>{photoTarget='mem2'});return Array.from({length:n},(_,i)=>({name:i+'.jpg',mimeType:'image/jpeg',buffer:b}))};
test('saving photos the server refuses: says that, and does not blame the format',async open=>{
  const p=await open({net:'refuse'});await p.setInputFiles('#photoInput',await jpgs(p,2));
  await until(p,()=>/^0 of 2 added\. The rest couldn’t be saved \(permission-denied\)/.test(document.querySelector('#toast').textContent),'the reason');
});
test('saving a photo the phone cannot read: still the format',async open=>{
  const p=await open({net:'ack'});await p.setInputFiles('#photoInput',[...await jpgs(p,1),{name:'x.heic',mimeType:'image/heic',buffer:Buffer.from('nope')}]);
  await until(p,()=>/^1 of 2 added\. The rest were in a format that didn’t work/.test(document.querySelector('#toast').textContent),'the reason');
});
test('saving a clip the server refuses: does not blame the video, and can be tried again',async open=>{
  const p=await open({net:'refuse'});await clip(p,0);await click(p,'.save');await until(p,()=>/couldn’t save that clip \(permission-denied\)/i.test(document.querySelector('#toast').textContent),'the reason');
  await net(p,'ack');await click(p,'.save');await until(p,noSheet,'the second try');
});
const forever=async p=>{
  await p.evaluate(()=>{db.doc('dates/mem1').set({trash:{by:'B',at:1}},{merge:true})});await until(p,()=>S.dates.find(d=>d.id==='mem1').trash,'trash');
  await p.evaluate(()=>{setTab('settings')});await btn(p,'Delete forever','#app');await click(p,'[data-yes]');
};
test('saving on a dead signal: “Delete forever” deletes nothing, now or later, and says so',async open=>{
  const p=await open({deadSignal:true});await forever(p);
  await until(p,()=>/nothing was deleted/.test(document.querySelector('#toast').textContent),'it to say nothing was deleted',null,9000);
  eq(await p.evaluate(()=>[S.dates.length,photosOf('mem1').length]),[2,4],'memories, its photos');
});
test('saving ack: “Delete forever” deletes nothing if the server says it was restored',async open=>{
  const p=await open({net:'ack'});await p.evaluate(()=>{window.__server={'dates/mem1':{title:'Picnic',trash:null}}});await forever(p);
  await until(p,()=>/already been restored/.test(document.querySelector('#toast').textContent),'it to say so');
  eq(await p.evaluate(()=>[S.dates.length,photosOf('mem1').length]),[2,4],'memories, its photos');
});

test('saving offline: both phones tick the same goal, and neither tick is lost; a goal she deletes stays deleted',async open=>{
  const p=await open();await p.evaluate(()=>{db.doc('goals/g').set({title:'Parks',kind:'list',year:+todayStr().slice(0,4),items:['a.b','c/d','e'],ticks:{},log:[],target:null,created:1})});await until(p,()=>S.goals.length===1,'the goal');
  await p.evaluate(()=>{openGoal('g');db.doc('goals/g').set({ticks:{e:5}},{merge:true});tickGoal('g','a.b');tickGoal('g','c/d')});await p.waitForTimeout(300);
  eq(await p.evaluate(()=>Object.keys(S.goals[0].ticks).sort()),['a.b','c/d','e'],'ticks');await p.evaluate(()=>tickGoal('g','a.b'));await p.waitForTimeout(300);eq(await p.evaluate(()=>Object.keys(S.goals[0].ticks).sort()),['c/d','e'],'after unticking');
  await p.evaluate(()=>{db.doc('goals/g').delete()});await until(p,()=>!S.goals.length&&!document.querySelector('.overlay'),'its page to close');await p.evaluate(()=>tickGoal('g','e'));await p.waitForTimeout(300);eq(await p.evaluate(()=>S.goals.length),0,'goals');
});

// ── loading: a listener that never answers is not an empty journal ──
for(const [who,deny] of [['settings',['meta/settings']],['ideas',['ideas']],['dates',['dates']],['collections',['collections']],['photos',['photos']],['goals',['goals']],['every listener',['meta/settings','meta/places','ideas','dates','collections','photos','goals']]]){
  test(`loading ${who} refused: says it couldn’t load, offers no empty list, no bar`,async open=>{
    const p=await open({ready:false,deny});
    await until(p,()=>/couldn’t load/i.test(document.querySelector('#app').textContent),'“couldn’t load”',null,6000);
    await p.waitForTimeout(300);const t=await p.innerText('#app');
    if(/No ideas yet|Import|Who are you/.test(t))throw new Fail('also shows '+t);
    eq(await p.evaluate(()=>document.querySelector('#bar').hidden),true,'bar hidden');
    await p.evaluate(()=>{sessionStorage.deny='[]'});await btn(p,'Try again','#app');
    await until(p,()=>{try{return S.ready}catch(e){return false}},'Try again to try again',null,20000);
    await p.evaluate(()=>{db.doc('ideas/x').set({title:'Back',category:'Other',created:1})});await until(p,()=>lastScreen==='main','the journal');
  });
}
// the SDK's own limit is 40 MB, about 45 photos: past that it drops the oldest, and scrolling the
// journal would download the same covers again and again
test('loading keeps hundreds of photos on the phone, not the 45 the SDK allows by default',async open=>{
  const p=await open();const mb=await p.evaluate(()=>db._delegate._getSettings().cacheSizeBytes/1048576);
  if(mb!==-1/1048576&&mb<300)throw new Error('keeps only '+mb+' MB');
});
test('loading not recognised as either of you: still says it couldn’t load',async open=>{
  const p=await open({ready:false,me:'',deny:['meta/settings']});
  await until(p,()=>/couldn’t load/i.test(document.querySelector('#app').textContent),'“couldn’t load”',null,6000);
  await btn(p,'Sign out','#app');eq(await p.evaluate(()=>+sessionStorage.out),1,'sign out');
});
test('loading an error after it has loaded keeps what is on screen',async open=>{
  const p=await open();await p.evaluate(()=>{for(const k of ['meta/settings','ideas'])window.__err[k]&&window.__err[k]({code:'unavailable'})});await p.waitForTimeout(200);
  eq(await p.evaluate(()=>[lastScreen,/Pottery/.test(document.querySelector('#app').textContent)]),['main',true],'screen');
  if(!/database error/i.test(await toast(p)))throw new Fail('nothing said: '+await toast(p));
});
test('loading with nothing on the phone and no network: says so, and opens once there is an answer',async open=>{
  const p=await open({ready:false});await until(p,()=>/couldn’t load/i.test(document.querySelector('#app').textContent),'“couldn’t load”',null,15000);
  if(/Import/.test(await p.innerText('#app')))throw new Fail('offers to import');
  await p.evaluate(()=>{db.doc('ideas/x').set({title:'Back',category:'Other',created:1})});await until(p,()=>lastScreen==='main'&&/Back/.test(document.querySelector('#app').textContent),'the journal');
});
test('loading refused after an empty answer from the phone: still couldn’t load',async open=>{
  const p=await open({ready:false});await p.waitForFunction(()=>S.ready,null,{timeout:15000});await p.evaluate(()=>window.__err.ideas(Object.assign(new Error('no'),{code:'permission-denied'})));
  await until(p,()=>/couldn’t load.*permission-denied/i.test(document.querySelector('#app').textContent),'“couldn’t load (permission-denied)”');
});
// the order the listeners answer in, which only a stand-in can choose; seen: the screen after each answer
for(const [n,say,want] of [
  ['one empty answer from the phone, with others still to come, is not “couldn’t load”',[['settings',0,1],['ideas',1,1],['dates',1,1]],['load','load','main']],
  ['settings first is not an empty journal',[['settings',1,0],['dates',1,0],['ideas',1,0]],['load','load','main']],
  ['settings are all the phone has: couldn’t load, not “No ideas yet”',[['settings',1,1],['ideas',0,1],['dates',0,1]],['load','load','lost']],
  ['a brand-new journal opens again on its second visit: the server only confirms what the phone had',[['settings',0,1],['ideas',0,1],['dates',0,1],['ideas',0,0,1]],['load','load','lost','main']],
  ['a brand-new journal opens empty',[['settings',0,0],['ideas',0,0],['dates',0,0]],['load','load','main']],
])test('loading: '+n,async open=>{
  const p=await open({ready:false});
  eq(await p.evaluate(say=>{
    // the SDK reports a change of source alone (its last argument here) only to a listener that asked
    told=false;coreLeft=0;S.lost=null;S.settings=null;S.ready=false;S.blank=false;subbed=false;
    const on={},ref=k=>({doc:id=>ref(id),onSnapshot(...a){const ok=a.find(x=>typeof x==='function');on[k]=(q,sourceOnly)=>{if(!sourceOnly||a[0].includeMetadataChanges)ok(q)}}}),was=db.collection;db.collection=ref;subscribe();db.collection=was;
    return say.map(([k,full,fromCache,sourceOnly])=>{on[k](k==='settings'?{exists:!!full,data:()=>({}),metadata:{fromCache:!!fromCache}}
      :{empty:!full,docs:full?[{id:'x',data:()=>({title:'X',day:'2026-01-01',created:1})}]:[],metadata:{fromCache:!!fromCache}},sourceOnly);return lastScreen})},say),want,'screens');
});
test('loading a slow start is still “Loading”, not an error',async open=>{
  const p=await open({ready:false});eq(await p.evaluate(()=>{S.ready=false;S.settings=null;render();return document.querySelector('#app').textContent.includes('Loading')}),true,'loading');
});

// ── keyboard: whatever covers the page lets go of the keyboard ──
for(const [n,sel,q] of [['idea','#hits .li','pott'],['date','#hits .cell','picn']]){
  test(`keyboard ${n} result: field lets go, page not pinned, changes behind are drawn, search kept`,async open=>{
    const p=await open();if(n==='date')await p.evaluate(()=>setView('dates'));
    await p.type('#q',q);
    await p.evaluate(s=>document.querySelector(s).click(),sel);             // like iOS: a tap moves no focus
    eq(await p.evaluate(()=>document.activeElement.tagName),'BODY','focus');
    await p.evaluate(()=>{db.doc('ideas/idea1').update({title:'Pottery class'});db.doc('dates/mem1').update({title:'Picnic two'})});
    await until(p,([n,s])=>(n==='date'?/Picnic two/:/Pottery class/).test(document.querySelector(s).textContent),'the list behind to redraw',[n,sel]);
    await p.evaluate(()=>closeTop());eq(await p.inputValue('#q'),q,'the search');
  });
}
test('keyboard typing in search is still not interrupted by the other phone',async open=>{
  const p=await open();await p.type('#q','pott');
  await p.evaluate(()=>{db.doc('ideas/idea2').update({title:'Kayaks'})});await until(p,()=>S.ideas.some(i=>i.title==='Kayaks'),'snapshot');
  await p.type('#q','ery');eq(await p.evaluate(()=>[document.activeElement.id,document.activeElement.value]),['q','pottery'],'field');
});
test('keyboard a note being written is saved, not lost, when a photo or a form covers it',async open=>{
  for(const js of ["openViewer('mem1',0)","openDateForm('mem1')"]){
    const p=await open();await p.evaluate(()=>openDate('mem1'));await p.click('#nb-date-A');await p.type('#nb-date-A','Mid-thought');
    await p.evaluate(js);eq(await p.evaluate(()=>document.activeElement.tagName),'BODY','focus after '+js);
    await until(p,()=>S.dates.find(d=>d.id==='mem1').refl.A==='Mid-thought','the note to save');
  }
});
test('keyboard questions still take the keyboard',async open=>{
  const p=await open();await p.evaluate(()=>{ask('Name?','OK',{value:'x'})});eq(await p.evaluate(()=>document.activeElement.tagName),'INPUT','focus');
});

// ── viewer: the viewer follows the photos ──
const del=(p,...ids)=>p.evaluate(ids=>{const b=db.batch();ids.forEach(i=>b.delete(db.doc('photos/'+i)));b.commit()},ids);
const cur=()=>V&&V.list[V.ix].id;
test('viewer one ahead goes: same photo, same element, shorter count, never reached',async open=>{
  const p=await open();await p.evaluate(()=>openViewer('mem1',0));await p.waitForTimeout(400);await p.evaluate(()=>{window.__img=document.querySelector('#v-img')});
  await del(p,'p2');await until(p,()=>document.querySelector('#v-count').textContent==='1 of 3','1 of 3');
  eq(await p.evaluate(()=>window.__img===document.querySelector('#v-img')),true,'picture left alone');
  const seen=[];for(let i=0;i<3;i++){await click(p,'[aria-label="Next photo"]');seen.push(await p.evaluate(cur))}eq(seen,['p3','p4','p1'],'order');
});
test('viewer one before goes: still the same photo',async open=>{
  const p=await open();await p.evaluate(()=>openViewer('mem1',2));await del(p,'p1');
  await until(p,()=>document.querySelector('#v-count').textContent==='2 of 3','2 of 3');eq(await p.evaluate(cur),'p3','photo');
});
test('viewer the one on screen goes: the next takes its place, and it says so',async open=>{
  const p=await open();await p.evaluate(()=>openViewer('mem1',1));await p.waitForTimeout(300);await del(p,'p2');
  await until(p,()=>document.querySelector('#v-count').textContent==='2 of 3','2 of 3');eq(await p.evaluate(cur),'p3','photo');
  await until(p,async()=>document.querySelector('#v-img').src===(await loadFull(S.photos.find(x=>x.id==='p3'))),'its picture');
  if(!/deleted/.test(await toast(p)))throw new Fail('nothing said');
});
test('viewer the last in the row goes while on screen: the one before shows',async open=>{
  const p=await open();await p.evaluate(()=>openViewer('mem1',3));await del(p,'p4');
  await until(p,()=>document.querySelector('#v-count').textContent==='3 of 3','3 of 3');eq(await p.evaluate(cur),'p3','photo');
});
test('viewer all go: the viewer closes and the page scrolls again',async open=>{
  const p=await open();await p.evaluate(()=>openViewer('mem1',1));await del(p,'p1','p2','p3','p4');
  await until(p,()=>!document.querySelector('#viewer'),'the viewer to close');eq(await p.evaluate(()=>[scrollLocks,document.body.style.position]),[0,''],'page');
});
test('viewer down to one: no arrows; a caption from the other phone appears; a new photo joins',async open=>{
  const p=await open();await p.evaluate(()=>openViewer(ALBUM,0));eq(await p.evaluate(cur),'p6','photo');await del(p,'p5');
  await until(p,()=>!document.querySelector('.turn'),'arrows to go');
  await p.evaluate(()=>{db.doc('photos/p6').update({caption:'Hello'})});await until(p,()=>document.querySelector('#v-cap').textContent==='Hello'&&!document.querySelector('#v-cap').hidden,'the caption');
  await p.evaluate(()=>{db.doc('photos/p9').set({...S.photos[0],id:'p9',dateId:'_album',created:1700000009999})});
  await until(p,()=>document.querySelector('#v-count').textContent==='2 of 2','2 of 2');eq(await p.evaluate(cur),'p6','photo');
});
test('viewer moved elsewhere: leaves this list, and is not called deleted',async open=>{
  const p=await open();await p.evaluate(()=>openViewer(ALBUM,0));await p.evaluate(()=>{db.doc('photos/p6').update({dateId:'col1'})});
  await until(p,()=>document.querySelector('#v-count').textContent==='1 of 1','1 of 1');if(!/moved/.test(await toast(p)))throw new Fail('toast: '+await toast(p));
});
test('viewer your own caption shows after the other phone changed something meanwhile',async open=>{
  const p=await open();await p.evaluate(()=>openViewer(ALBUM,0));await btn(p,'Add caption','#viewer');
  await p.evaluate(()=>{db.doc('photos/p1').update({order:9})});await until(p,()=>S.photos.find(x=>x.id==='p1').order===9,'snapshot');
  await p.fill('.ask input','Mine');await click(p,'[data-yes]');await until(p,()=>document.querySelector('#v-cap').textContent==='Mine','the caption');
});
test('viewer it goes while “Delete this photo?” is up: yes deletes only that one',async open=>{
  const p=await open();await p.evaluate(()=>openViewer('mem1',1));await btn(p,'Delete','#viewer');await del(p,'p2');
  await until(p,()=>S.photos.length===5,'snapshot');await click(p,'[data-yes]');await p.waitForTimeout(400);
  eq(await p.evaluate(()=>photosOf('mem1').map(x=>x.id)),['p1','p3','p4'],'left');
});
test('viewer deleting your own: no other photo flashes by',async open=>{
  const p=await open({net:'ack'});await p.evaluate(()=>{openViewer('mem1',1);window.__n=0;new MutationObserver(()=>{if($('viewer')&&V&&V.list[V.ix].id!=='p2')window.__n++}).observe(document.body,{childList:true,subtree:true})});
  await btn(p,'Delete','#viewer');await click(p,'[data-yes]');await until(p,()=>!document.querySelector('#viewer'),'close');eq(await p.evaluate(()=>window.__n),0,'other photos shown');
});
test('viewer a viewer with nothing in it does not break the photos listener',async open=>{
  const p=await open();await p.evaluate(()=>openViewer('mem1',9));await del(p,'p2');await until(p,()=>S.photos.length===5,'snapshot');
  await p.evaluate(()=>closeViewer());eq(p.errs,[],'errors');
});
(async()=>{
  const only=process.env.ONLY&&new RegExp(process.env.ONLY),run=tests.filter(t=>!only||only.test(t[0])),br=await chromium.launch();let bad=0,i=0;
  await Promise.all([1,2,3].map(async()=>{while(i<run.length){const [n,f]=run[i++];let c;
    try{await f(async o=>(c&&await c.context().close(),c=await open(br,o)))}catch(e){bad++;console.log(`FAIL ${n}\n  ${e.message.split('\n')[0]}`)}
    if(c)await c.context().close()}}));
  await br.close();console.log(`${run.length-bad}/${run.length} passed`);process.exit(bad?1:0)})();
