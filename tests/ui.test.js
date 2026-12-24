// Behaviour of the redesign, through what a person sees and taps. ONLY=N2,D1 runs a subset.
const {boot,fx}=require('./boot.js');const {chromium}=require('playwright');
const T=[];const test=(id,name,f,opt)=>T.push({id,name,f,opt,cap:/^S[123]$/.test(id)?55:20});
const eq=(a,b,m='')=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)};
const yes=(c,m)=>{if(!c)throw Error(m)};
// extra cases: a hidden word in a sealed reflection, a memory without photos, two on one day, one in the trash
const rich=f=>{const m1=f.dates.find(d=>d.id==='m1');m1.refl={A:'',B:'marzipan secret'};m1.sealed={B:1};m1.blind=true;
 f.dates.push({id:'np',title:'The one nobody photographed',day:'2026-11-28',locs:[],refl:{A:'',B:''},created:5,trash:null,blind:true},
  {id:'tw',title:'Second thing that day',day:'2026-12-19',locs:[],refl:{A:'',B:''},created:4,trash:null},
  {id:'tr',title:'Binned day',day:'2026-12-18',locs:[],refl:{A:'',B:''},created:3,trash:{by:'B',at:1}});
 f.photos.find(p=>p.id==='p35').dateId='tr';f.dates.sort((a,b)=>b.day.localeCompare(a.day)||b.created-a.created);
 f.ideas.push({id:'old',title:'Lantern parade',category:'Other',desc:'',when:'2026-10-03',until:null,loc:null,notes:{A:'',B:''},did:[],created:1});return f};
const btn=(pg,n,o={})=>pg.getByRole('button',{name:n,exact:true,...o});
const bar=pg=>pg.getByRole('navigation',{name:'Main'});
const go=async(pg,view)=>{await bar(pg).getByRole('button',{name:'Journal',exact:true}).click();if(view)await btn(pg,view).click()};
const dlg=pg=>pg.getByRole('dialog').last();
const yb=async(pg,t)=>(await pg.getByText(t,{exact:true}).first().boundingBox()).y;
const writes=pg=>pg.evaluate(()=>W);

test('N1','two tabs with add between them; the journal offers Days, Year, Photos and Map',async pg=>{
 eq((await bar(pg).getByRole('button').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')||x.textContent.trim()))),['Ideas','Add an idea','Journal']);
 await go(pg);for(const v of['Days','Year','Photos','Map'])yes(await btn(pg,v).isVisible(),v+' missing')});
test('N2','+ adds whatever the screen holds',async pg=>{
 await btn(pg,'Add an idea').click();yes(await dlg(pg).getByText('New idea').isVisible(),'no idea form');await btn(pg,'Cancel').click();
 await go(pg);await btn(pg,'Log a date').click();yes(await dlg(pg).getByText('Log a date').isVisible(),'no date form');await btn(pg,'Cancel').click();
 await btn(pg,'Photos').click();const c=pg.waitForEvent('filechooser');await bar(pg).getByRole('button',{name:'Add photos'}).click();yes((await c).isMultiple(),'one file only');
 eq(await pg.evaluate(()=>photoTarget),'_album')});
test('N3','idea search reads notes, keeps the keyboard, and Cancel brings the list back',async pg=>{
 await btn(pg,'Search').click();const f=pg.getByRole('searchbox');yes(await f.evaluate(e=>e===document.activeElement),'field not focused');
 await f.pressSequentially('mr fox');yes(await f.evaluate(e=>e===document.activeElement),'focus lost while typing');
 yes(await btn(pg,/Movie nights/).isVisible(),'no match by note');eq(await btn(pg,/Oakland/).count(),0);
 await f.fill('zzz');yes(await pg.getByText('Nothing matches “zzz”').isVisible(),'no empty message');
 await btn(pg,'Cancel').click();yes(await btn(pg,/Oakland/).isVisible(),'list not back');eq(await pg.getByRole('searchbox').count(),0)});
test('N4','a tab tap works while the search field has focus',async pg=>{
 await btn(pg,'Search').click();await pg.getByRole('searchbox').fill('oak');await go(pg);yes(await btn(pg,'Days').isVisible(),'stuck on search');
 await bar(pg).getByRole('button',{name:'Ideas'}).click();yes(await btn(pg,/Movie nights/).isVisible(),'old search still filtering')});
test('N5','journal search spans every month and opens the memory',async pg=>{
 await go(pg);await btn(pg,'Search').click();await pg.getByRole('searchbox').fill('perseids');await btn(pg,/Perseids from the dock/).click();yes(await pg.getByRole('dialog',{name:'Perseids from the dock'}).isVisible(),'did not open')});
test('N6','settings open from either tab and close back to where you were',async pg=>{
 await go(pg,'Year');await pg.getByRole('button',{name:/^Settings/}).click();yes(await pg.getByRole('heading',{name:'Settings'}).isVisible(),'no settings');
 for(const t of['Home base','Backup','Account','Version'])yes(await pg.getByRole('heading',{name:t}).isVisible(),t+' missing');
 await btn(pg,'Close').click();yes(await pg.getByRole('heading',{name:'December'}).isVisible(),'not back on Year')});
test('D1','Days lists every live memory, newest first, and never one in the trash',async pg=>{
 await go(pg);const seen=()=>pg.evaluate(()=>[...document.querySelectorAll('[data-mem]')].map(e=>e.dataset.mem));
 for(let i=0;i<25;i++){await pg.mouse.wheel(0,3000);await pg.waitForTimeout(60)}
 const s=await seen(),want=await pg.evaluate(()=>liveDates().map(d=>d.id));eq(s,want);yes(!s.includes('tr'),'trash shown');eq(s.slice(0,2),['m1','tw'])},{fx:rich});
test('D2','a long journal arrives in pieces but all of it is reachable',async pg=>{
 await go(pg);const n=()=>pg.locator('[data-mem]').count();yes(await n()<40,'all 80 drawn at once');
 for(let i=0;i<60&&await n()<80;i++){await pg.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await pg.waitForTimeout(80)}eq(await n(),80)},
 {fx:f=>{const p=f.photos[0];f.dates=[];f.photos=[];for(let i=0;i<80;i++){const d=new Date(Date.UTC(2026,11,20-i*3)).toISOString().slice(0,10);f.dates.push({id:'d'+i,title:'Day '+i,day:d,locs:[],refl:{A:'',B:''},created:1000-i,trash:null});f.photos.push({...p,id:'q'+i,dateId:'d'+i,fullId:'f1'})}return f}});
test('D3','the header and the bar take the colour of the memory on screen, and Ideas is plain',async pg=>{
 const c=()=>pg.evaluate(()=>[document.querySelector('header'),document.querySelector('nav')].map(e=>getComputedStyle(e).backgroundColor));
 eq(await c(),['rgb(255, 255, 255)','rgb(255, 255, 255)']);await go(pg);await pg.waitForTimeout(600);
 const day=i=>pg.evaluate(i=>getComputedStyle(document.querySelectorAll('[data-mem]')[i]).backgroundColor,i);
 const a=await c(),d0=await day(0);eq(a,[d0,d0]);yes(d0!=='rgb(255, 255, 255)','no colour taken');
 await pg.evaluate(()=>{const e=document.querySelectorAll('[data-mem]')[2];scrollTo(0,e.offsetTop+20)});await pg.waitForTimeout(600);const d2=await day(2);eq(await c(),[d2,d2]);yes(d2!==d0,'same colour everywhere');
 await bar(pg).getByRole('button',{name:'Ideas'}).click();await pg.waitForTimeout(600);eq(await c(),['rgb(255, 255, 255)','rgb(255, 255, 255)'])});
test('D4','any photo colour gives readable words (4.5:1), quiet text included',async pg=>{
 const w=await pg.evaluate(()=>{const L=h=>{const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  const mix=(k,g,a)=>'#'+[1,3,5].map(i=>Math.round(parseInt(k.substr(i,2),16)*a+parseInt(g.substr(i,2),16)*(1-a)).toString(16).padStart(2,'0')).join('');
  const quiet=+getComputedStyle(document.documentElement).getPropertyValue('--quiet');let worst=99;
  for(let h=0;h<360;h+=5)for(const c of[0,.03,.1,.3])for(const l of[0,.2,.41,.43,.5,.53,.8,1]){const[g,k]=toneFor(h,c,l),q=mix(k,g,quiet),x=L(q),y=L(g);worst=Math.min(worst,(Math.max(x,y)+.05)/(Math.min(x,y)+.05))}return worst});
 yes(w>=4.5,'worst contrast '+w.toFixed(2))});
test('D5','a grey photo does not invent a colour',async pg=>{const s=await pg.evaluate(()=>{const g=toneFor(200,0,.6)[0];return [1,3,5].map(i=>parseInt(g.substr(i,2),16))});yes(Math.max(...s)-Math.min(...s)<6,'tinted: '+s)});
test('D6','the cover on screen sharpens to the full-size photo',async pg=>{
 await go(pg);await pg.waitForFunction(()=>{const i=document.querySelector('[data-mem] img');return i&&i.naturalWidth>400},null,{timeout:4000})});
test('D7','a cover that cannot load stays as its small copy, with no error',async(pg,errors)=>{
 await pg.evaluate(()=>{fullCache.clear();for(const k in FULLS)delete FULLS[k];LOAD_TRIES.splice(0,3,50)});await go(pg);await pg.waitForTimeout(800);
 yes(await pg.evaluate(()=>{const i=document.querySelector('[data-mem] img');return i.complete&&i.naturalWidth>0&&i.naturalWidth<=400}),'cover vanished');eq(errors,[])});
test('D8','a memory without photos still shows in Days and offers to add them',async pg=>{
 await go(pg);const b=btn(pg,/The one nobody photographed/);await b.scrollIntoViewIfNeeded();await b.click();yes(await dlg(pg).getByRole('button',{name:'Add photos'}).first().isVisible(),'no add photos')},{fx:rich});
test('D9','a memory without photos is plain, whatever colour came before it',async pg=>{
 await go(pg,'Days');await pg.waitForTimeout(300);
 const c=await pg.evaluate(()=>{const x=[...document.querySelectorAll('.day')].map(e=>[e.dataset.mem,getComputedStyle(e).backgroundColor]);return Object.fromEntries(x)});
 yes(c.m1!=='rgb(255, 255, 255)','the first memory has no colour, so this proves nothing');eq(c.tw,'rgb(255, 255, 255)');yes(await btn(pg,/Second thing that day.*No photos yet/s).isVisible(),'does not say it has no photos')},{fx:rich});
test('D10','every photo of a day sits above its name, so none can be taken for the next day\'s',async pg=>{
 await go(pg,'Days');await pg.waitForTimeout(300);
 eq(await pg.evaluate(()=>[...document.querySelectorAll('.day')].filter(d=>{const y=d.querySelector('.h').getBoundingClientRect().top;return [...d.querySelectorAll('img')].some(i=>i.getBoundingClientRect().bottom>y)}).map(d=>d.dataset.mem)),[])},{fx:rich});
test('Y1','Year runs from this month back to the oldest memory, empty months included',async pg=>{
 await go(pg,'Year');eq(await pg.getByRole('heading',{level:2}).allTextContents(),['December','November','October','September','August','July','June','May','April'])});
test('Y2','a day opens its memory; a day with two asks which',async pg=>{
 await go(pg,'Year');yes(/(^|\D)6(\D|$)/.test(await btn(pg,/Buford Highway food crawl/).innerText()),'the photo hides which day it is');await btn(pg,/Buford Highway food crawl/).click();yes(await pg.getByRole('dialog',{name:'Buford Highway food crawl'}).isVisible(),'did not open');await dlg(pg).getByRole('button',{name:'Close'}).click();
 await btn(pg,/Garden Lights.*Second thing/).click();await dlg(pg).getByRole('button',{name:/Second thing that day/}).click();yes(await pg.getByRole('dialog',{name:'Second thing that day'}).isVisible(),'did not open the second')},{fx:rich});
test('Y3','a year change is labelled',async pg=>{await go(pg,'Year');yes(await pg.getByRole('heading',{name:'2025'}).isVisible(),'no 2025 label')},{fx:f=>{f.dates.push({id:'ny',title:'Last year',day:'2025-11-02',locs:[],refl:{A:'',B:''},created:1,trash:null});return f}});
test('P1','Photos shows memory, collection and loose photos, newest first, none from the trash',async pg=>{
 await go(pg,'Photos');const ids=await pg.locator('#wall [data-id]').evaluateAll(e=>e.map(x=>x.dataset.id));
 const all=await pg.evaluate(()=>({n:S.photos.length,tr:S.photos.filter(p=>p.dateId==='tr').map(p=>p.id)}));eq(ids.length,all.n-all.tr.length);yes(!ids.some(i=>all.tr.includes(i)),'trash photo shown');
 yes(ids.indexOf('p1')<ids.indexOf('p5'),'December 19 should come before December 6')},{fx:rich});
test('P2','several photos can be deleted; Move is only for photos outside a memory',async pg=>{
 await go(pg,'Photos');await btn(pg,'Select').click();const cell=id=>pg.locator(`#wall [data-id="${id}"]`);
 await cell('p1').click();yes(await btn(pg,'Move').isDisabled(),'a memory photo can be moved');await cell('p1').click();
 await cell('p38').click();yes(await btn(pg,'Move').isEnabled(),'a loose photo cannot be moved');
 await btn(pg,'Delete').click();await dlg(pg).getByRole('button',{name:'Delete'}).click();await pg.waitForTimeout(100);eq((await writes(pg)).filter(w=>w[0]==='delete').map(w=>w[2]).sort(),['f38','p38'])});
test('P3','a photo from a memory leads to that memory',async pg=>{
 await go(pg,'Photos');await pg.locator('#wall [data-id="p4"]').click();await pg.locator('#viewer').getByRole('button',{name:/Buford Highway food crawl/}).click();yes(await pg.getByRole('dialog',{name:'Buford Highway food crawl'}).isVisible(),'no memory');eq(await pg.locator('#viewer').count(),0)});
test('P4','collections open, and a new one can be made',async pg=>{
 await go(pg,'Photos');await btn(pg,/Drawings from the dream/).click();eq(await dlg(pg).locator('[data-id]').count(),3);await dlg(pg).getByRole('button',{name:'Close'}).click();await btn(pg,'New collection').click();yes(await dlg(pg).getByLabel(/Title/).isVisible(),'no form')});
test('M1','a memory keeps every action',async pg=>{
 await go(pg);await btn(pg,/Garden Lights/).click();const d=pg.getByRole('dialog',{name:'Garden Lights, the cold one'});
 for(const n of['Edit','Close','Add photos or a clip','Arrange','Select','Share with Ms. Chairgirl','Move to trash'])yes(await d.getByRole('button',{name:n,exact:true}).count()===1,n+' missing')});
test('M2','the first photo leads the page and every photo is there once',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(350);const r=await pg.evaluate(()=>[...document.querySelectorAll('.sheet [data-id]')].map(e=>[e.dataset.id,Math.round(e.getBoundingClientRect().top)]));
 eq(r.map(x=>x[0]),['p4','p5','p6','p7']);yes(r[0][1]<=0,'cover starts at '+r[0][1])});
test('M3','a photo opens at its own place in the set',async pg=>{
 await pg.evaluate(()=>{S.dates.find(d=>d.id==='m2').coverId='p6';openDate('m2')});await pg.locator('.sheet [data-id="p7"]').click();yes(await pg.locator('#viewer').getByText('4 of 4').isVisible(),'wrong place')});
test('M4','a sealed reflection never reaches the page, in Days, search or the memory',async pg=>{
 const has=()=>pg.evaluate(()=>document.documentElement.outerHTML.includes('marzipan'));
 await go(pg);yes(!await has(),'in Days');await btn(pg,/Garden Lights/).click();yes(!await has(),'in the memory');yes(await pg.getByText('Written and waiting. Share yours to open it.').isVisible(),'no waiting line');
 await dlg(pg).getByRole('button',{name:'Close'}).click();await btn(pg,'Search').click();await pg.getByRole('searchbox').fill('marzipan');eq(await btn(pg,/Garden Lights/).count(),0,'search gives the sealed words away:')},{fx:rich});
test('M5','sharing opens both sides',async pg=>{
 await pg.evaluate(()=>openDate('m1'));await dlg(pg).getByPlaceholder('What do you remember?').fill('cold hands');await btn(pg,'Share with Ms. Chairgirl').click();yes(await pg.getByText('marzipan secret').isVisible(),'partner still hidden');eq(await btn(pg,'Share with Ms. Chairgirl').count(),0)},{fx:rich});
test('M6','you come first on your own phone',async pg=>{
 await pg.evaluate(()=>{S.me='B';openDate('m2')});eq((await dlg(pg).getByRole('heading',{level:3}).allTextContents()).slice(0,2).map(t=>t.trim()),['Ms. Chairgirl','Mr. Soccerboy'])});
test('M7','the page takes its cover’s colour and follows a new cover',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(500);const c=()=>pg.evaluate(()=>getComputedStyle(document.querySelector('.sheet')).backgroundColor);const a=await c();yes(a!=='rgb(255, 255, 255)','no colour');
 await pg.evaluate(()=>setCover('m2','p7'));await pg.waitForTimeout(500);yes(await c()!==a,'colour did not follow the cover');eq(await pg.evaluate(()=>document.querySelector('.sheet [data-id]').dataset.id),'p7')});
test('M8','arranging moves a photo and sets the cover by button',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await btn(pg,'Arrange').click();await btn(pg,'Move photo 1 later').click();eq(await pg.evaluate(()=>photosOf('m2').map(p=>p.id)),['p5','p4','p6','p7']);
 await btn(pg,'Make photo 3 the cover').click();eq(await pg.evaluate(()=>S.dates.find(d=>d.id==='m2').coverId),'p6');await btn(pg,'Done').click();yes(await btn(pg,'Arrange').isVisible(),'still arranging')});
test('M10','the page name lines up with Edit once the big title has gone by',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(300);await pg.evaluate(()=>{document.querySelector('.sheet-body').scrollTop=900});await pg.waitForTimeout(400);
 const [a,b]=await pg.evaluate(()=>['.float b','.float .word'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return r.height?r.top+r.height/2:-1}));
 yes(a>0,'name not shown');yes(Math.abs(a-b)<=2,`name centred at ${a}, Edit at ${b}`)});
test('M11','changing your home does not draw its old label under the pin',async pg=>{
 await pg.evaluate(()=>pickHome(0));await pg.waitForTimeout(400);
 eq(await pg.locator('#pickmap .pin-home b').allTextContents(),['Chair Palace'])});
test('M9','a snapshot from the other phone does not redraw a page that has not changed',async pg=>{
 await go(pg);await pg.waitForTimeout(300);await pg.evaluate(()=>{window.n0=document.querySelector('[data-mem]');render()});yes(await pg.evaluate(()=>n0===document.querySelector('[data-mem]')),'Days was rebuilt');
 await pg.evaluate(()=>{openDate('m2');window.n1=document.querySelector('.sheet [data-id]');refreshPhotoGrid()});yes(await pg.evaluate(()=>n1===document.querySelector('.sheet [data-id]')),'the memory page was rebuilt')});
test('I1','the soonest dated idea leads; past ones do not; done ones go last',async pg=>{
 const o=await pg.locator('#app').innerText();const at=t=>o.indexOf(t);yes(at('Comedy show')>=0&&at('Comedy show')<at('Getaway cabin')&&at('Getaway cabin')<at('Someday')&&at('Someday')<at('Lantern parade')&&at('Lantern parade')<at('Done')&&at('Done')<at('Clay night'),o.slice(0,300));
 yes(/In 3 days, Dec 27/.test(o),'no countdown');yes(/was Oct 3/.test(o),'past date unmarked')},{fx:rich});
test('I2','a category narrows the list and can be undone',async pg=>{
 await btn(pg,'Outdoors').click();yes(await btn(pg,/Oakland/).isVisible(),'missing');eq(await btn(pg,/Movie nights/).count(),0);await btn(pg,'All').click();yes(await btn(pg,/Movie nights/).isVisible(),'not back')});
test('I3','Pick one for us draws only from undated, undone ideas in view, and Another is another',async pg=>{
 await btn(pg,'Adventure').click();await btn(pg,'Pick one for us').click();const t=()=>dlg(pg).getByRole('heading').textContent();const s=[];for(let i=0;i<6;i++){s.push(await t());await btn(pg,'Another').click()}
 yes(s.every((x,i)=>['Indoor skydiving','Roller skating'].includes(x)&&(!i||x!==s[i-1])),s.join('|'));const last=await t();await btn(pg,'This one').click();yes(await pg.getByRole('dialog',{name:last}).isVisible(),'did not open the pick')});
test('I4','ticking, doing again and taking one off',async pg=>{
 await btn(pg,/Movie nights/).click();await dlg(pg).getByRole('checkbox',{name:'The Wild Robot'}).click();yes(await pg.evaluate(()=>!!S.ideas.find(i=>i.id==='i3').done['The Wild Robot']),'not ticked');yes(await dlg(pg).getByText('Done (3)').isVisible(),'count');
 await btn(pg,'We did this').click();yes(await dlg(pg).getByText('Done once').isVisible(),'not counted');await btn(pg,'We did it again').click();yes(await dlg(pg).getByText('Done twice').isVisible(),'not twice');
 await btn(pg,'Undo last time').click();await dlg(pg).getByRole('button',{name:'Take one off'}).click();yes(await dlg(pg).getByText('Done once').isVisible(),'not taken off')});
test('I5','an idea on the map offers both map apps',async pg=>{await btn(pg,/Oakland/).click();for(const n of['Apple Maps','Google Maps'])yes(await dlg(pg).getByRole('link',{name:n}).isVisible(),n)});
test('A1','no browser pop-ups: every question is asked in the app, and Cancel changes nothing',async pg=>{
 await pg.evaluate(()=>{window.confirm=window.prompt=window.alert=()=>{throw Error('browser pop-up')}});
 const ask=async(js,no='Cancel')=>{const n=(await writes(pg)).length;await pg.evaluate(js+';0');await pg.locator('.ask').getByRole('button',{name:no}).click();await pg.waitForTimeout(50);eq((await writes(pg)).length,n,js);eq(await pg.locator('.ask').count(),0)};
 for(const js of["openIdea('i4');delIdea('i4')","closeAll();openIdea('i13');undoDid('i13')","closeAll();openDate('m2');delDate('m2')","selStart('m2');selAll();selDelete()","closeAll();openColl('c1');delColl('c1')","closeAll();openViewer('m2',0);vDelete()","closeViewer();openViewer(ALBUM,0);vCaption()","closeViewer();openMoveSheet(['p38'],ALBUM);moveToNew()","closeAll();openDateForm('m2');renameLoc(0)"])await ask(js);});
test('A2','Settings holds the trash: restore, or delete for good if your partner binned it',async pg=>{
 await pg.getByRole('button',{name:/^Settings/}).click();yes(await pg.getByText('Binned day').isVisible(),'not listed');await btn(pg,'Delete forever').click();await dlg(pg).getByRole('button',{name:'Delete forever'}).click();await pg.waitForTimeout(100);
 yes((await writes(pg)).some(w=>w[0]==='delete'&&w[2]==='tr'),'not deleted')},{fx:rich});
test('V1','a sideways swipe turns the page; a pinch-zoomed photo does not',async pg=>{
 await pg.evaluate(()=>openViewer('m2',0));const sw=(x0,x1)=>pg.evaluate(([x0,x1])=>{const b=document.querySelector('#viewer .v-img'),e=(t,x)=>b.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:x,clientY:400,bubbles:true}));e('pointerdown',x0);e('pointermove',(x0+x1)/2);e('pointermove',x1);e('pointerup',x1)},[x0,x1]);
 await sw(300,120);yes(await pg.getByText('2 of 4').isVisible(),'no next');await sw(120,300);yes(await pg.getByText('1 of 4').isVisible(),'no back');await pg.evaluate(()=>{vSetScale(2,{x:0,y:0});vApplyZoom()});await sw(300,120);yes(await pg.getByText('1 of 4').isVisible(),'turned while zoomed')});
test('G5','both homes can be seen on the journal map as it opens',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(700);
 eq(await pg.evaluate(()=>[...document.querySelectorAll('#bigmap .pin-home')].map(e=>{const r=e.getBoundingClientRect(),at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!at&&!!at.closest('.pin-home')})),[true,true])});
test('G1','the map shows places we have been and ideas, and either can be hidden',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);const n=()=>pg.evaluate(()=>[document.querySelectorAll('.pin-mem').length,document.querySelectorAll('#bigmap .pin-idea').length]);const a=await n();yes(a[0]>0&&a[1]===5,'pins '+a);
 await pg.getByRole('checkbox',{name:'Ideas'}).click();await pg.waitForTimeout(200);eq((await n())[1],0);await pg.getByRole('checkbox',{name:'Memories'}).click();await pg.waitForTimeout(200);eq(await n(),[0,0])});
test('G2','crowded places share one pin that opens up when tapped, and none is lost',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(500);const tot=()=>pg.evaluate(()=>[...document.querySelectorAll('.pin-mem')].reduce((n,e)=>n+(+e.dataset.n),0));const want=await pg.evaluate(()=>new Set(liveDates().flatMap(d=>d.locs.map(placeKey))).size);eq(await tot(),want);
 const c=pg.locator('.pin-mem:not([data-n="1"])');yes(await c.count()>0,'nothing grouped in this view');const z=await pg.evaluate(()=>bigMap.getZoom());await c.first().evaluate(e=>e.closest('.leaflet-marker-icon').click());await pg.waitForTimeout(900);yes(await pg.evaluate(()=>bigMap.getZoom())>z,'did not zoom in');eq(await tot(),want)});
test('G3','a place on the map leads to its memory',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>{const g=bigPlaces().find(g=>g.name==='MudFire');bigMap.setView([g.lat,g.lng],16,{animate:false})});await pg.waitForTimeout(400);
 await pg.locator('.leaflet-marker-icon',{has:pg.locator('[aria-label=MudFire]')}).evaluate(e=>e.click());await pg.locator('.leaflet-popup').getByRole('button',{name:/Clay night at MudFire/}).click();yes(await pg.getByRole('dialog',{name:'Clay night at MudFire'}).isVisible(),'no memory')});
test('G4','a change from the other phone does not reset the map you are looking at',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>{bigMap.setView([34,-84],13,{animate:false});render()});await pg.waitForTimeout(200);eq(await pg.evaluate(()=>bigMap.getZoom()),13)});
// every screen: size of targets, contrast, names, overflow
const screens={ideas:"setTab('ideas')",'ideas search':"setTab('ideas');openFind()",'an idea':"setTab('ideas');openIdea('i3')",'idea with a place':"openIdea('i5')",'idea form':"openIdeaForm('i5')",'date form':"openDateForm('m2')",pick:"setTab('ideas');pickIdea()",
 days:"setTab('journal');setView('days')",'days, further down':"setView('days');scrollTo(0,1800)",year:"setView('year')",photos:"setView('photos')",'photos selecting':"setView('photos');selStart(ALL)",map:"setView('map')",'journal search':"setView('days');openFind()",
 memory:"setView('days');openDate('m1')",'memory, end':"openDate('m2');document.querySelector('.sheet-body').scrollTop=9999",'memory without photos':"openDate('np')",'memory arranging':"openDate('m2');toggleArrange()",'memory selecting':"openDate('m2');selStart('m2')",
 collection:"openColl('c1')",'collection form':"openCollForm('c1')",'add to collection':"openCollPick('c1')",'move sheet':"openMoveSheet(['p38'],ALBUM)",ask:"openDate('m2');delDate('m2')",viewer:"openViewer(ALBUM,0)",settings:"setTab('settings')",'home form':"pickHome(0)",
 'no ideas':"S.ideas=[];setTab('ideas')",'no memories':"S.dates=[];S.photos=[];S.colls=[];setTab('journal');setView('days')",'no year':"S.dates=[];setTab('journal');setView('year')",'no photos':"S.dates=[];S.photos=[];S.colls=[];setTab('journal');setView('photos')",login:"S.user=null;render()",who:"S.me=null;render()"};
const probe=()=>{const out=[];const top=[...document.querySelectorAll('.overlay,#viewer')].pop()||document.body;const H=innerHeight,Wd=innerWidth;
 const vis=e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height||r.bottom<=0||r.top>=H||r.right<=0||r.left>=Wd)return null;return e.checkVisibility({visibilityProperty:true})?r:null};
 for(const e of top.querySelectorAll('button,a,select,input:not([type=file]),textarea,[role=checkbox],summary')){const r=vis(e);if(!r||e.closest('.leaflet-control-attribution'))continue;
  if(e.matches('a')&&e.closest('.rt-p,li'))continue;if(Math.min(r.width,r.height)<43.5&&!(e.type==='range'))out.push('small: '+(e.getAttribute('aria-label')||e.textContent.trim().slice(0,24)||e.id)+` ${Math.round(r.width)}x${Math.round(r.height)}`);
  if(!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels&&e.labels.length||e.placeholder))out.push('no name: '+e.outerHTML.slice(0,90))}
 for(const m of top.querySelectorAll('.leaflet-marker-icon'))if(!m.textContent.trim().replace(/^\d+$/,'')&&!m.querySelector('[aria-label]'))out.push('unnamed pin: '+m.innerHTML.slice(0,60));
 for(const i of top.querySelectorAll('img'))if(!i.closest('.leaflet-tile-pane')&&!i.hasAttribute('alt'))out.push('no alt: '+i.outerHTML.slice(0,60));
 const L=c=>{c=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};const P=s=>{const m=s.match(/[\d.]+/g).map(Number);return m.length<4?[...m,1]:m};
 const w=document.createTreeWalker(top,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.data.trim())continue;const e=n.parentElement,rg=document.createRange();rg.selectNodeContents(n);const r=rg.getBoundingClientRect();if(!vis(e)||!r.width||e.closest('.leaflet-container,script,style,.sr,:disabled,[aria-hidden=true]')||r.bottom<0||r.top>H)continue;
  let a=1,bg=null,overImg=false;for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(p!==top&&!bg)a*=+s.opacity;const c=P(s.backgroundColor);if(!bg&&c[3]>.5)bg=c;if(!bg&&p.querySelector(':scope>img'))overImg=true}
  if(overImg&&!bg)continue;bg=bg||[255,255,255,1];const f=P(getComputedStyle(e).color);const al=a*f[3],m=f.slice(0,3).map((v,i)=>v*al+bg[i]*(1-al));const x=L(m),y=L(bg),cr=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);if(cr<4.5)out.push(`contrast ${cr.toFixed(2)}: ${n.data.trim().slice(0,30)}`);
  if(parseFloat(getComputedStyle(e).fontSize)<13)out.push(`tiny text ${getComputedStyle(e).fontSize}: ${n.data.trim().slice(0,30)}`)}
 for(const f of top.querySelectorAll('input:not([type=range]):not([type=file]),textarea,select'))if(vis(f)&&parseFloat(getComputedStyle(f).fontSize)<16)out.push('field under 16px: '+f.id);
 const sw=Math.max(document.documentElement.scrollWidth,...[...top.querySelectorAll('.sheet-body')].map(b=>b.scrollWidth-b.clientWidth+Wd));if(sw>Wd)out.push('sideways scroll '+sw);return[...new Set(out)]};
const sweep=vp=>async(pg,errors)=>{const bad=[];await pg.evaluate(()=>{window.__s=JSON.stringify([S.ideas,S.dates,S.photos,S.colls])});
 for(const[n,js]of Object.entries(screens)){await pg.evaluate(js=>{closeAll();if($('viewer'))closeViewer();[S.ideas,S.dates,S.photos,S.colls]=JSON.parse(__s);S.user={email:'you@example.com'};S.me='A';SEL=null;S.finding=false;render();eval(js)},js);await pg.waitForTimeout(450);
  if(process.env.SHOTS)await pg.screenshot({path:`${process.env.SHOTS}/${n.replace(/\W+/g,'-')}${vp||''}.png`});const r=await pg.evaluate(probe);if(r.length)bad.push(n+'\n      '+r.slice(0,8).join('\n      '))}
 if(bad.length)throw Error('\n    '+bad.join('\n    '));eq(errors,[])};
// ---- found in review: the other phone changing things at the wrong moment. SAFARI imitates a browser that doesn't hold your place for you.
const SAFARI=pg=>pg.addStyleTag({content:'*{overflow-anchor:none!important}'});
const hers=(pg,js)=>pg.evaluate(js+';refreshPhotoGrid();render();0');
test('R1','captioning a photo the other phone just deleted does not bring back a ghost of it',async pg=>{
 await pg.evaluate(()=>{openViewer(ALBUM,0);W.length=0;vCaption();0});await hers(pg,"window.gone=V.list[0].id;S.photos=S.photos.filter(p=>p.id!==gone)");
 await pg.locator('.ask input').fill('hello');await pg.locator('[data-yes]').click();await pg.waitForTimeout(150);eq((await writes(pg)).length,0)});
test('R2','a question closes itself, never the sheet that opened under it',async pg=>{
 await pg.evaluate(()=>{openDate('m2');delDate('m2');openOverlay('<div class="sheet-body form">trim</div>','Trim your clip');0});
 await pg.locator('.ask [data-no]').click();eq(await pg.locator('.ask').count(),0);yes(await pg.getByRole('dialog',{name:'Trim your clip'}).count()===1,'the trim sheet went instead')});
test('R3','trashing a memory the other one just trashed leaves the decision with whoever it was',async pg=>{
 await pg.evaluate(()=>{openDate('m2');W.length=0;delDate('m2');0});await hers(pg,"S.dates.find(d=>d.id==='m2').trash={by:'B',at:5}");
 await pg.locator('.ask [data-yes]').click();await pg.waitForTimeout(150);eq((await writes(pg)).length,0)});
test('R4','photos arriving in an open memory do not move the words you are writing',async pg=>{
 await SAFARI(pg);await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(300);await pg.evaluate(()=>document.querySelector('#reflbox textarea').focus({preventScroll:true}));
 const y=()=>pg.evaluate(()=>document.querySelector('#reflbox textarea').getBoundingClientRect().top),a=await y();
 await hers(pg,"for(let i=0;i<3;i++)S.photos.push({...S.photos.find(p=>p.dateId==='m2'),id:'n'+i,created:9e12+i,order:undefined})");
 yes(Math.abs(await y()-a)<2,`moved from ${a} to ${await y()}`)});
const stays=(id,view,sel,change)=>test(id,`what you are reading stays put when something arrives above it (${view})`,async pg=>{
 await SAFARI(pg);if(view!=='ideas')await go(pg,view);await pg.waitForTimeout(250);await pg.evaluate(()=>scrollTo(0,700));await pg.waitForTimeout(100);
 const pick=await pg.evaluate(sel=>{const e=[...document.querySelectorAll(sel)].find(e=>e.getBoundingClientRect().top>80);return [e.dataset.id||e.getAttribute('onclick'),e.getBoundingClientRect().top]},sel);
 await hers(pg,change);const b=await pg.evaluate(([sel,k])=>[...document.querySelectorAll(sel)].find(e=>(e.dataset.id||e.getAttribute('onclick'))===k).getBoundingClientRect().top,[sel,pick[0]]);
 yes(Math.abs(b-pick[1])<2,`moved from ${pick[1]} to ${b}`)},{fx:f=>{const g=rich(f);for(let i=0;i<20;i++)g.ideas.push({id:'x'+i,title:'Filler '+i,category:'Other',desc:'',when:null,until:null,loc:null,notes:{A:'',B:''},did:[],created:0});return g}});
stays('R5','Days','.day',"S.dates.unshift({id:'zz',title:'Brand new',day:'2026-12-24',locs:[],refl:{A:'',B:''},created:9e12,trash:null})");
stays('R6','ideas','.li',"S.ideas.unshift({id:'zz',title:'Brand new',category:'Other',desc:'',when:null,loc:null,notes:{A:'',B:''},did:[],created:9e12})");
test('R7','a home changed on the other phone shows on an open map',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await hers(pg,"S.settings={homes:[S.settings.homes[0],{label:'New nest',lat:33.9,lng:-84.2,addr:null}]}");await pg.waitForTimeout(200);
 eq((await pg.locator('#bigmap .pin-home b').allTextContents()).sort(),['New nest','Soccerboy HQ'])});
test('R8','an idea you are reading on the map stays open through changes and zooming',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(500);await pg.evaluate(()=>{const i=mappedIdeas().find(i=>/Cloudland/.test(i.title));bigMap.setView([i.loc.lat,i.loc.lng],13,{animate:false})});await pg.waitForTimeout(200);
 await pg.locator('.leaflet-marker-icon',{has:pg.locator('[aria-label*=Cloudland]')}).evaluate(e=>e.click());const pop=pg.locator('.leaflet-popup').getByRole('button',{name:'Open idea'});yes(await pop.isVisible(),'no popup');
 await hers(pg,"S.ideas[0].title+='!'");await pg.waitForTimeout(400);yes(await pop.count()===1,'closed by a change');await pg.evaluate(()=>{bigMap.setZoom(14,{animate:false})});await pg.waitForTimeout(400);yes(await pop.count()===1,'closed by zooming')});
test('R9','the header takes the right colour when a page closes, without a scroll',async pg=>{
 await go(pg,'Days');await pg.waitForTimeout(300);await pg.evaluate(()=>openDate('m1'));await hers(pg,"S.dates.find(d=>d.id==='m1').coverId=S.photos.find(p=>p.dateId==='m5').id;S.photos.find(p=>p.dateId==='m5').dateId='m1'");await pg.waitForTimeout(400);
 await pg.evaluate(()=>closeTop());await pg.waitForTimeout(500);
 const [a,b]=await pg.evaluate(()=>['.top','.day'].map(q=>getComputedStyle(document.querySelector(q)).backgroundColor));eq(a,b)});
test('R10','rows you scrolled sideways stay where you left them',async pg=>{
 await pg.evaluate(()=>{document.querySelector('.cats').scrollLeft=200});await hers(pg,"S.ideas[0].title+='!'");yes(await pg.evaluate(()=>document.querySelector('.cats').scrollLeft)>=199,'categories jumped back');
 await pg.evaluate(()=>{for(let i=0;i<5;i++)S.colls.push({id:'c'+i,title:'More '+i,desc:'',created:1});setView('photos');document.querySelector('.strip').scrollLeft=300});await hers(pg,"S.colls[1].title+='!'");yes(await pg.evaluate(()=>document.querySelector('.strip').scrollLeft)>=299,'collections jumped back')});
test('R11','a photo cannot be moved to where it already is',async pg=>{
 await go(pg,'Photos');await pg.evaluate(()=>{selStart(ALL);const p=S.photos.find(p=>p.dateId===S.colls[0].id);SEL.ids.add(p.id);selMove();0});
 const t=await pg.evaluate(()=>S.colls[0].title);eq(await dlg(pg).getByRole('button',{name:t,exact:true}).count(),0)});
test('R12','a new photo does not redraw the one leading the page',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(300);await pg.evaluate(()=>{window.led=document.querySelector('#plead .ph')});
 await hers(pg,"S.photos.push({...S.photos.find(p=>p.dateId==='m2'),id:'n1',created:9e12,order:undefined})");yes(await pg.evaluate(()=>led.isConnected),'redrawn')});
test('R13','a memory waiting for your word in the trash is announced where Settings opens',async pg=>{
 yes(await pg.getByRole('button',{name:/^Settings, 1 in the trash for you to decide/}).isVisible(),'nothing says so')},{fx:rich});
test('R14','selecting on the wall ends when you open a collection',async pg=>{
 await go(pg,'Photos');await pg.evaluate(()=>selStart(ALL));await pg.locator('.coll').first().click();await pg.waitForTimeout(100);eq(await pg.locator('#app .selbar').count(),0)});
test('R15','words typed while the first save is on its way are kept',async pg=>{
 await pg.evaluate(()=>{const d=S.dates.find(d=>d.id==='m3');delete d.blind;delete d.sealed;openDate('m3')});await pg.waitForTimeout(200);
 const f=()=>dlg(pg).locator('#reflbox textarea');await f().fill('one');await pg.evaluate(()=>{const t=document.querySelector('#reflbox textarea');saveNote('date','m3','A');t.value='one two'});await pg.waitForTimeout(200);eq(await f().inputValue(),'one two')});
test('R16','a memory, collection, or idea opens at its top',async pg=>{
 for(const js of ["openDate('m2')","openDate('m1')","openColl(S.colls[0].id)","openIdea(S.ideas[0].id)"]){
  await pg.evaluate(js+';0');await pg.waitForTimeout(350);eq([js,await pg.evaluate(()=>document.querySelector('.sheet-body').scrollTop)],[js,0]);await pg.evaluate(()=>closeAll())}});
test('R17','the links in a map popup are underlined, like everything else you tap',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>ideaPopup(mappedIdeas()[0].id));
 eq(await pg.evaluate(()=>[...document.querySelectorAll('.leaflet-popup-content :is(a,button)')].map(e=>getComputedStyle(e).textDecorationLine+getComputedStyle(e).borderBottomStyle+(e.querySelector('u')?'u':'')).filter(t=>/^nonenone$/.test(t)).length),0)});
test('R18','the number on the gear is explained beside Trash in Settings',async pg=>{
 await pg.getByRole('button',{name:/^Settings/}).click();yes(await pg.getByRole('heading',{name:/^Trash 1 for you to decide$/}).isVisible(),'not there')},{fx:rich});
test('R19','a memory in a map note is underlined and opens',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>{const g=bigPlaces().find(g=>g.name==='MudFire');popAt(g,-34,placePopup([g]))});
 const b=pg.locator('.leaflet-popup').getByRole('button',{name:/Clay night/});eq(await b.locator('span').first().evaluate(e=>getComputedStyle(e).textDecorationLine),'underline');await b.click();yes(await dlg(pg).isVisible(),'did not open')});
test('S1','every screen at 390: targets 44px, contrast 4.5, everything named, nothing sideways',sweep(''),{fx:rich});
test('S2','the same on a small phone (360 wide)',sweep('-360'),{fx:rich,vp:{width:360,height:640}});
test('S3','the same held sideways',sweep('-land'),{fx:rich,vp:{width:844,height:390}});
test('S4','long names never overflow',async pg=>{for(const js of["setTab('ideas')","openIdea('i1')","closeAll();setTab('journal')","openDate('m1')","closeAll();setView('year')","setView('photos')","openColl('c1')","closeAll();setTab('ideas');S.ideaFilter='At home';pickIdea()"]){await pg.evaluate(js);await pg.waitForTimeout(200);const r=await pg.evaluate(()=>{const W=innerWidth;return[...document.querySelectorAll('h1,h2,h3,p,button')].filter(e=>!e.matches('.sr')&&e.offsetParent!==null&&!e.closest('.cats,.strip,.leaflet-container,.sr')&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||(!e.closest('.cats,.strip,.leaflet-container')&&e.getBoundingClientRect().right>W+1)).map(e=>e.tagName+':'+e.textContent.slice(0,30))});eq(r,[],js)}},
 {fx:f=>{const t='Supercalifragilisticexpialidocious Botanical Garden Lights, the extraordinarily long';f.ideas[0].title=t;f.ideas.find(i=>i.id==='i6').title=t;f.dates[0].title=t;f.colls[0].title=t;return f}});
test('S5','with reduced motion nothing slides or fades',async pg=>{await pg.evaluate(()=>openIdea('i3'));eq(await pg.evaluate(()=>[...document.querySelectorAll('.overlay,.sheet,header,nav,#toast')].filter(e=>{const s=getComputedStyle(e);return parseFloat(s.animationDuration)>.01||parseFloat(s.transitionDuration)>.01}).length),0)},{calm:true});
test('S6','the keyboard focus is visible and Escape closes the top sheet',async pg=>{await pg.keyboard.press('Tab');yes(await pg.evaluate(()=>parseFloat(getComputedStyle(document.activeElement).outlineWidth)>=2),'no ring');await pg.evaluate(()=>openIdea('i3'));eq(await pg.getByRole('dialog').count(),1);await pg.keyboard.press('Escape');eq(await pg.getByRole('dialog').count(),0)});
(async()=>{const only=process.env.ONLY&&process.env.ONLY.split(',');const run=T.filter(t=>!only||only.includes(t.id));const br=await chromium.launch();let bad=0,i=0;const lines={};
 await Promise.all([...Array(+process.env.J||3)].map(async()=>{while(i<run.length){const t=run[i++],t0=Date.now();let c;try{c=await boot({...t.opt,br});await c.pg.evaluate(()=>document.fonts.ready);c.pg.setDefaultTimeout(2500);await Promise.race([t.f(c.pg,c.errors),new Promise((_,n)=>setTimeout(()=>n(Error('gave up after '+(t.cap||20)+'s')),(t.cap||20)*1000).unref())]);if(c.errors.length)throw Error('script errors: '+c.errors.join('|'));lines[t.id]='ok   '+t.id+' '+t.name}catch(e){bad++;lines[t.id]='FAIL '+t.id+' '+t.name+'\n     '+e.message.split('\n').slice(0,60).join('\n').replace(/Call log[\s\S]*/,'').slice(0,+process.env.LEN||900)}console.log(lines[t.id]+` (${((Date.now()-t0)/1000).toFixed(1)}s)`);if(c)await Promise.race([c.ctx.close(),new Promise(r=>setTimeout(r,2000))])}}));
 console.log(`${run.length-bad}/${run.length} passed`);process.exit(bad?1:0)})();
