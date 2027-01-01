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
// three years of dates: 2026 as in the samples, 40 across 2025, and one that started it all in June 2024
const years=f=>{rich(f);const p=f.photos[0];for(let i=0;i<40;i++){const day=new Date(Date.UTC(2025,11,28-i*9)).toISOString().slice(0,10);f.dates.push({id:'y'+i,title:'Day '+i,day,locs:i?[]:[{name:'Old mill',lat:33.95,lng:-84.55}],refl:{A:'',B:''},created:100-i,trash:null});if(i%4)f.photos.push({...p,id:'q'+i,dateId:'y'+i,fullId:'f1'})}
 f.dates.push({id:'first',title:'The very first one',day:'2024-06-08',locs:[],refl:{A:'',B:''},created:1,trash:null});return f};
const btn=(pg,n,o={})=>pg.getByRole('button',{name:n,exact:true,...o});
const bar=pg=>pg.getByRole('navigation',{name:'Main'});
const go=async(pg,view)=>{await bar(pg).getByRole('button',{name:'Journal',exact:true}).click();if(view)await btn(pg,view).click()};
const find=pg=>pg.getByRole('searchbox');
const dlg=pg=>pg.getByRole('dialog').last();
const yb=async(pg,t)=>(await pg.getByText(t,{exact:true}).first().boundingBox()).y;
const writes=pg=>pg.evaluate(()=>W);

test('N1','two tabs with add between them; the journal offers Dates, Album, and Map',async pg=>{
 eq((await bar(pg).getByRole('button').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')||x.textContent.trim()))),['Ideas','Add idea','Journal']);
 await go(pg);eq(await pg.getByRole('group',{name:'Show'}).getByRole('button').allTextContents(),['Dates','Album','Map'])});
test('N2','the middle button adds whatever the screen holds, and says so',async pg=>{
 await btn(pg,'Add idea').click();yes(await dlg(pg).getByText('New idea').isVisible(),'no idea form');await btn(pg,'Cancel').click();
 await go(pg);await btn(pg,'Log a date').click();yes(await dlg(pg).getByText('Log a date').isVisible(),'no date form');await btn(pg,'Cancel').click();
 await btn(pg,'Album').click();const c=pg.waitForEvent('filechooser');await bar(pg).getByRole('button',{name:'Add photos'}).click();yes((await c).isMultiple(),'one file only');
 eq(await pg.evaluate(()=>photoTarget),'_album')});
test('N3','search is always there, reads notes, keeps the keyboard, and clearing it brings the list back',async pg=>{
 const f=find(pg);yes(await f.isVisible(),'no search field');await f.click();
 await f.pressSequentially('mr fox');yes(await f.evaluate(e=>e===document.activeElement),'focus lost while typing');
 yes(await btn(pg,/Movie nights/).isVisible(),'no match by note');eq(await btn(pg,/Oakland/).count(),0);
 await f.fill('zzz');yes(await pg.getByText('Nothing matches “zzz”').isVisible(),'no empty message');
 await btn(pg,'Clear search').click();yes(await btn(pg,/Oakland/).isVisible(),'list not back');eq(await f.inputValue(),'')});
test('N4','a tab tap works while the search field has focus, and leaves the search behind',async pg=>{
 await find(pg).fill('oak');await go(pg);yes(await btn(pg,/Garden Lights/).isVisible(),'stuck on search');eq(await find(pg).inputValue(),'');
 await bar(pg).getByRole('button',{name:'Ideas'}).click();yes(await btn(pg,/Movie nights/).isVisible(),'old search still filtering')});
test('N5','journal search covers every year from any view, says which day, and opens the date',async pg=>{
 for(const v of['Dates','Album','Map']){await go(pg,v);await find(pg).fill('very first');const b=btn(pg,/The very first one/);yes(/Jun 8/.test(await b.innerText())&&/2024/.test(await b.innerText()),'day not shown: '+await b.innerText());await btn(pg,'Clear search').click();eq(await b.count(),0,v)}
 await find(pg).fill('very first');await btn(pg,/The very first one/).click();yes(await pg.getByRole('dialog',{name:'The very first one'}).isVisible(),'did not open')},{fx:years});
test('N8','search matches the start of a word, never its middle: ideas, dates, and collections',async pg=>{
 const n=(tab,q)=>pg.evaluate(([t,q])=>{setTab(t);const f=document.querySelector('input[type=search]');f.value=q;f.dispatchEvent(new Event('input',{bubbles:true}));return[...document.querySelectorAll('#hits .cell strong,#hits .coll strong,#hits .li .t')].map(e=>e.firstChild.textContent)},[tab,q]);
 await pg.evaluate(()=>{const d=(id,title,x)=>({id,title,day:'2026-07-0'+id,locs:[],refl:{A:'',B:''},created:1,trash:null,...x});
  S.dates=[d(5,'Two-park day'),d(4,'Été à Paris'),d(3,'Fireworks (parking was bad)'),d(2,'Grant Park'),d(1,'Backyard sparklers')];
  S.colls=[{id:'k',title:'Ballpark drawings',desc:'',coverId:null,created:1}];S.ideas=[{id:'x',title:'Spark show',category:'Other',desc:'',notes:{A:'',B:''},created:1},{id:'y',title:'Dog park',category:'Other',desc:'',notes:{A:'',B:''},created:1}]});
 for(const[q,want]of[['park',['Two-park day','Fireworks (parking was bad)','Grant Park']],['PARK gra',['Grant Park']],['(parking',['Fireworks (parking was bad)']],['arklers',[]],['té',[]],['été',['Été à Paris']],['draw',['Ballpark drawings']]])eq(await n('journal',q),want,q);
 eq(await n('ideas','park'),['Dog park'],'ideas')});
test('N6','settings open from either tab and close back to where you were',async pg=>{
 await go(pg);await btn(pg,/^See 2025/).click();await pg.getByRole('button',{name:/^Settings/}).click();yes(await pg.getByRole('heading',{name:'Settings'}).isVisible(),'no settings');
 for(const t of['Homes','Backup','Account','Version'])yes(await pg.getByRole('heading',{name:t}).isVisible(),t+' missing');
 await btn(pg,'Back').click();yes(await btn(pg,/^Day 0$|Day 0/).first().isVisible(),'not back on 2025')},{fx:years});
test('N7','the map is where you left it after a search',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>{bigMap.setView([34,-84],13,{animate:false})});await find(pg).fill('clay');await pg.waitForTimeout(100);yes(!await pg.locator('#bigmap').isVisible(),'map still under the results');
 await btn(pg,'Clear search').click();await pg.waitForTimeout(200);eq(await pg.evaluate(()=>[bigMap.getZoom(),bigMap.getSize().y>200]),[13,true])});
const mems=pg=>pg.evaluate(()=>[...document.querySelectorAll('#pages [data-mem]')].map(e=>e.dataset.mem));
test('D1','Dates shows one year, every live date in it, newest first, and never one in the trash',async pg=>{
 await go(pg);const s=await mems(pg);eq(s,await pg.evaluate(()=>liveDates().filter(d=>d.day.startsWith('2026')).map(d=>d.id)));yes(!s.includes('tr'),'trash shown');eq(s.slice(0,2),['m1','tw'])},{fx:years});
test('D2','every year is reachable by going on from the one before, down to the first date',async pg=>{
 await go(pg);const got=[...await mems(pg)];for(const y of['2025','2024']){await btn(pg,new RegExp('^See '+y)).click();eq(await pg.evaluate(()=>scrollY),0,y+' does not start at its top');got.push(...await mems(pg))}
 eq(got,await pg.evaluate(()=>liveDates().map(d=>d.id)));eq(await btn(pg,/^See/).count(),0);yes(await pg.getByText('That’s the beginning').isVisible(),'no end')},{fx:years});
test('D3','each month is its own page with its name and how many dates it holds',async pg=>{
 await go(pg);const m=await pg.locator('#pages .month').evaluateAll(e=>e.map(x=>[x.querySelector('h2').textContent,x.querySelector('small').textContent,x.querySelectorAll('[data-mem]').length]));
 eq(m.slice(0,2),[['December','3 dates',3],['November','3 dates',3]]);eq(m.find(x=>x[0]==='August'),['August','1 date',1]);yes(!m.some(x=>!x[2]),'an empty month takes up a page')},{fx:rich});
const jump=pg=>pg.getByRole('button',{name:/^Go to another/});
test('D4','the month button names the month you are looking at as you scroll',async pg=>{
 await go(pg);yes(/Dec 2026/.test(await jump(pg).innerText()),'starts on '+await jump(pg).innerText());
 await pg.evaluate(()=>{const e=[...document.querySelectorAll('.month')].find(e=>/September/.test(e.textContent));scrollTo(0,e.offsetTop-80)});await pg.waitForTimeout(150);yes(/Sep 2026/.test(await jump(pg).innerText()),'says '+await jump(pg).innerText())});
test('D5','the month button leads to any month of any year; empty months say so',async pg=>{
 await go(pg);await jump(pg).click();eq(await dlg(pg).getByRole('group',{name:'Year'}).getByRole('button').allTextContents(),['2026','2025','2024']);
 yes(await dlg(pg).getByText('No dates').count()>0,'empty months not marked');eq(await dlg(pg).getByRole('button',{name:/^Jan/}).count(),0,'an empty month can be tapped:');
 await dlg(pg).getByRole('button',{name:'2025'}).click();await dlg(pg).getByRole('button',{name:/^Mar.*3 dates/s}).click();await pg.waitForTimeout(200);
 eq(await pg.getByRole('dialog').count(),0);yes(/Mar 2025/.test(await jump(pg).innerText()),'says '+await jump(pg).innerText());
 const y=await pg.evaluate(()=>[...document.querySelectorAll('.month')].find(e=>/March/.test(e.textContent)).getBoundingClientRect().top);yes(y>50&&y<110,'March starts at '+y)},{fx:years});
test('D6','covers sharpen as you reach them, in Dates and on a date’s page',async pg=>{
 await pg.evaluate(()=>{fullCache.clear();window.reads=[];const w=loadFull;loadFull=p=>{reads.push(p.id);return w(p)}});await go(pg);
 const cells=()=>pg.evaluate(()=>[...document.querySelectorAll('#pages .cell .ph:not(.none)')].map(e=>{const i=e.querySelector('img'),b=e.getBoundingClientRect(),p=S.photos.find(p=>p.id===i.dataset.t);return{id:p.id,seen:b.top<innerHeight&&b.bottom>0,far:b.top>innerHeight*2,sharp:i.src!==p.thumb,w:i.naturalWidth,h:i.naturalHeight,need:Math.round(e.clientWidth*devicePixelRatio)}}));
 await pg.waitForFunction(()=>{const l=[...document.querySelectorAll('#pages .cell .ph:not(.none) img')].filter(i=>i.getBoundingClientRect().top<innerHeight);return l.length>2&&l.every(i=>i.src!==S.photos.find(p=>p.id===i.dataset.t).thumb)},null,{timeout:5000});
 await pg.waitForTimeout(900);const c=await cells();yes(c.some(x=>x.far),'nothing far away to check');eq(c.filter(x=>x.far&&x.sharp).map(x=>x.id),[],'loaded before you were near:');
 // no bigger than it is shown, or a page of them fills a phone's memory
 eq(c.filter(x=>x.sharp&&(x.w!==x.h||x.w>x.need)).map(x=>[x.id,x.w,x.h,x.need]),[],'held bigger than shown:');
 // coming back shows them sharp at once, with nothing read again
 const n=await pg.evaluate(()=>{setView('album');reads.length=0;fullCache.clear();setView('dates');return[...document.querySelectorAll('#pages .cell .ph:not(.none) img')].slice(0,3).filter(i=>i.src===S.photos.find(p=>p.id===i.dataset.t).thumb).length});
 await pg.waitForTimeout(500);eq([n,await pg.evaluate(ids=>reads.filter(i=>ids.includes(i)),c.filter(x=>x.sharp).map(x=>x.id))],[0,[]],'soft, or read again:');
 await btn(pg,/Garden Lights/).click();await pg.waitForFunction(()=>{const i=document.querySelector('#plead img');return i&&i.naturalWidth>400},null,{timeout:4000})},{fx:years});
test('D12','dates look the same wherever they are listed: two across, with no white edge',async pg=>{
 const look=s=>pg.evaluate(s=>{const c=[...document.querySelectorAll(s+' .cell')],x=c.map(e=>Math.round(e.getBoundingClientRect().left)),p=[...document.querySelectorAll(s+' .cell .ph')];
  return{across:new Set(x).size,edge:[...new Set(p.map(e=>getComputedStyle(e).borderTopWidth))].join(),square:p.every(e=>Math.abs(e.offsetWidth-e.offsetHeight)<=1),fills:p.every(e=>Math.abs(e.offsetWidth-e.parentElement.offsetWidth)<=1)}},s);
 await go(pg);eq(await look('#pages'),{across:2,edge:'0px',square:true,fills:true},'Dates');
 await find(pg).fill('a');eq(await look('#hits'),{across:2,edge:'0px',square:true,fills:true},'search');await btn(pg,'Clear search').click();
 await pg.evaluate(()=>openPlace('Old mill',S.dates.filter(d=>!d.trash).slice(0,5).map(d=>d.id)));
 eq(await look('.low'),{across:2,edge:'0px',square:true,fills:true},'a place')},{fx:years});
test('D14','a cover sharpened in a search is sharp in Dates too',async pg=>{
 const soft=s=>pg.evaluate(s=>{const i=document.querySelector(s+' .cell[data-mem=m1] img');return i.src===S.photos.find(p=>p.id===i.dataset.t).thumb},s);
 await pg.evaluate(()=>{const w=loadFull;window.hold=true;loadFull=async p=>{if(hold)throw 0;return w(p)}});await go(pg);await pg.waitForTimeout(400);eq(await soft('#pages'),true,'soft to begin with');
 await pg.evaluate(()=>{hold=false});await find(pg).fill('garden lights');await pg.waitForTimeout(700);eq(await soft('#hits'),false,'soft in the search');
 await btn(pg,'Clear search').click();await pg.evaluate(()=>{hold=true});await pg.waitForTimeout(500);eq(await soft('#pages'),false,'soft in Dates')});
test('D13','a cover in Dates that cannot load stays as its small copy, with no error',async(pg,errors)=>{
 await pg.evaluate(()=>{fullCache.clear();for(const k in FULLS)delete FULLS[k];LOAD_TRIES.splice(0,3,50)});await go(pg);await pg.waitForTimeout(900);
 eq(await pg.evaluate(()=>[...document.querySelectorAll('#pages .cell .ph:not(.none) img')].filter(i=>!i.complete||!i.naturalWidth||i.src!==S.photos.find(p=>p.id===i.dataset.t).thumb).length),0,'covers lost:');eq(errors,[])});
test('D7','a cover that cannot load stays as its small copy, with no error',async(pg,errors)=>{
 await pg.evaluate(()=>{fullCache.clear();for(const k in FULLS)delete FULLS[k];LOAD_TRIES.splice(0,3,50)});await go(pg);await btn(pg,/Garden Lights/).click();await pg.waitForTimeout(800);
 yes(await pg.evaluate(()=>{const i=document.querySelector('#plead img');return i.complete&&i.naturalWidth>0&&i.naturalWidth<=400}),'cover vanished');eq(errors,[])});
test('D8','a date without photos still shows, says so, and offers to add them',async pg=>{
 await go(pg);const b=btn(pg,/No photos yet.*The one nobody photographed/s);await b.scrollIntoViewIfNeeded();await b.click();yes(await dlg(pg).getByRole('button',{name:'Add photos'}).first().isVisible(),'no add photos')},{fx:rich});
test('D9','two on one day each show, with their day',async pg=>{
 await go(pg);for(const n of[/Garden Lights/,/Second thing that day/])yes(/^\s*(No photos yet\s*)?19\s*Sat/.test(await btn(pg,n).innerText()),'no day: '+await btn(pg,n).innerText())},{fx:rich});
test('D10','a date’s name sits under its own photo, nearer to it than to the next row',async pg=>{
 await go(pg);eq(await pg.evaluate(()=>{const c=[...document.querySelectorAll('#pages .cell')],b=(e,q)=>e.querySelector(q).getBoundingClientRect();return c.filter(e=>{const own=b(e,'.when').top-b(e,'.ph').bottom,below=c.map(x=>b(x,'.ph').top-b(e,'strong').bottom).filter(d=>d>0);return own<0||own>=Math.min(...below)}).map(e=>e.dataset.mem)}),[])},{fx:rich});
test('D11','the app keeps one look whatever photo is on screen',async pg=>{
 const c=()=>pg.evaluate(()=>[getComputedStyle(document.body).backgroundColor,getComputedStyle(document.querySelector('nav')).backgroundColor,document.querySelector('meta[name=theme-color]').content]);const a=await c();
 await go(pg);await pg.evaluate(()=>scrollTo(0,900));await pg.waitForTimeout(300);eq(await c(),a);await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(300);eq(await c(),a);eq(await pg.evaluate(()=>getComputedStyle(document.querySelector('.sheet')).backgroundColor),a[0])});
test('P1','Album holds collections and loose photos, newest first, and nothing from a date',async pg=>{
 await go(pg,'Album');const ids=await pg.locator('#wall [data-id]').evaluateAll(e=>e.map(x=>x.dataset.id));
 eq(ids,await pg.evaluate(()=>S.photos.filter(p=>p.dateId==='_album').sort((a,b)=>b.created-a.created).map(p=>p.id)));yes(ids.length>3,'nothing to see');yes(await btn(pg,/Drawings from the dream.*3 photos/s).isVisible(),'no collection')},{fx:rich});
test('P2','several loose photos can be deleted or moved',async pg=>{
 await go(pg,'Album');await btn(pg,'Select').click();yes(await btn(pg,'Move').isDisabled()&&await btn(pg,'Delete').isDisabled(),'nothing is selected yet');const cell=id=>pg.locator(`#wall [data-id="${id}"]`);
 await cell('p38').click();yes(await btn(pg,'Move').isEnabled(),'a loose photo cannot be moved');
 await btn(pg,'Delete').click();await dlg(pg).getByRole('button',{name:'Delete'}).click();await pg.waitForTimeout(100);eq((await writes(pg)).filter(w=>w[0]==='delete').map(w=>w[2]).sort(),['f38','p38'])});
test('P3','a date’s photos can be deleted from its page but never moved out of it',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await btn(pg,'Select').click();await pg.locator('.sheet [data-id=p4]').click();eq(await btn(pg,'Move').count(),0);yes(await btn(pg,'Delete').isEnabled(),'cannot be deleted')});
test('P4','collections open, and a new one can be made',async pg=>{
 await go(pg,'Album');await btn(pg,/Drawings from the dream/).click();eq(await dlg(pg).locator('[data-id]').count(),3);await dlg(pg).getByRole('button',{name:'Back'}).click();await btn(pg,'New collection').click();yes(await dlg(pg).getByLabel(/Title/).isVisible(),'no form')});
test('P5','many collections do not push the loose photos away, and all can be shown',async pg=>{
 await go(pg,'Album');eq(await pg.locator('.coll').count(),6);yes(await pg.evaluate(()=>document.querySelector('#wall').getBoundingClientRect().top)<900,'loose photos too far down');await btn(pg,'All 15 collections').click();eq(await pg.locator('.coll').count(),15)},{fx:f=>{for(let i=0;i<14;i++)f.colls.push({id:'k'+i,title:'More '+i,desc:'',coverId:null,created:1});return f}});
test('P6','many loose photos arrive in pieces but all are reachable',async pg=>{
 await go(pg,'Album');const n=()=>pg.locator('#wall [data-id]').count();yes(await n()<150,'all 300 drawn at once');
 for(let i=0;i<60&&await n()<300;i++){await pg.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await pg.waitForTimeout(80)}eq(await n(),300)},
 {fx:f=>{const p=f.photos.find(p=>p.dateId==='_album');f.photos=[];for(let i=0;i<300;i++)f.photos.push({...p,id:'q'+i,created:i});return f}});
test('P7','a search finds collections too, by title or by a caption in them',async pg=>{
 await go(pg,'Album');for(const q of['dream','robot dog']){await find(pg).fill(q);yes(await btn(pg,/Drawings from the dream/).isVisible(),q)}},{fx:f=>{f.photos.find(p=>p.dateId==='c1').caption='The robot dog';return f}});
test('M1','a date keeps every action',async pg=>{
 await go(pg);await btn(pg,/Garden Lights/).click();const d=pg.getByRole('dialog',{name:'Garden Lights, the cold one'});
 for(const n of['Edit','Back','Add photos or a clip','Arrange','Select','Share with Ms. Chairgirl','Move to trash'])yes(await d.getByRole('button',{name:n,exact:true}).count()===1,n+' missing')});
test('M2','the first photo leads the page and every photo is there once',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(350);const r=await pg.evaluate(()=>[...document.querySelectorAll('.sheet [data-id]')].map(e=>[e.dataset.id,Math.round(e.getBoundingClientRect().top)]));
 eq(r.map(x=>x[0]),['p4','p5','p6','p7']);yes(r[0][1]>=44&&r[0][1]<110,'cover starts at '+r[0][1])});
test('M3','a photo opens at its own place in the set',async pg=>{
 await pg.evaluate(()=>{S.dates.find(d=>d.id==='m2').coverId='p6';openDate('m2')});await pg.locator('.sheet [data-id="p7"]').click();yes(await pg.locator('#viewer').getByText('4 of 4').isVisible(),'wrong place')});
test('M4','a sealed reflection never reaches the page: not in Dates, search, or its own page',async pg=>{
 const has=()=>pg.evaluate(()=>document.documentElement.outerHTML.includes('marzipan'));
 await go(pg);yes(!await has(),'in Dates');await btn(pg,/Garden Lights/).click();yes(!await has(),'in the memory');yes(await pg.getByText('Already written. Share yours to read it.').isVisible(),'no waiting line');
 await dlg(pg).getByRole('button',{name:'Back'}).click();await find(pg).fill('marzipan');eq(await btn(pg,/Garden Lights/).count(),0,'search gives the sealed words away:')},{fx:rich});
test('M5','sharing opens both sides',async pg=>{
 await pg.evaluate(()=>openDate('m1'));await dlg(pg).getByPlaceholder('What do you remember?').fill('cold hands');await btn(pg,'Share with Ms. Chairgirl').click();yes(await pg.getByText('marzipan secret').isVisible(),'partner still hidden');eq(await btn(pg,'Share with Ms. Chairgirl').count(),0)},{fx:rich});
test('M6','you come first on your own phone',async pg=>{
 await pg.evaluate(()=>{S.me='B';openDate('m2')});eq((await dlg(pg).getByRole('heading',{level:3}).allTextContents()).slice(0,2).map(t=>t.trim()),['Ms. Chairgirl','Mr. Soccerboy'])});
test('M7','the page leads with its cover and follows a new one',async pg=>{
 await pg.evaluate(()=>openDate('m2'));eq(await pg.evaluate(()=>document.querySelector('.sheet [data-id]').dataset.id),'p4');
 await pg.evaluate(()=>setCover('m2','p7'));eq(await pg.evaluate(()=>document.querySelector('.sheet [data-id]').dataset.id),'p7')});
test('M8','arranging moves a photo and sets the cover by button',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await btn(pg,'Arrange').click();await btn(pg,'Move photo 1 later').click();eq(await pg.evaluate(()=>photosOf('m2').map(p=>p.id)),['p5','p4','p6','p7']);
 await btn(pg,'Make photo 3 the cover').click();eq(await pg.evaluate(()=>S.dates.find(d=>d.id==='m2').coverId),'p6');await btn(pg,'Done').click();yes(await btn(pg,'Arrange').isVisible(),'still arranging')});
test('M10','the page name lines up with Edit once the big title has gone by',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(300);await pg.evaluate(()=>{document.querySelector('.sheet-body').scrollTop=900});await pg.waitForTimeout(400);
 const [a,b]=await pg.evaluate(()=>['.ptop b','.ptop .edit'].map(q=>{const e=document.querySelector(q),r=e.getBoundingClientRect();return e.checkVisibility({visibilityProperty:true})?r.top+r.height/2:-1}));
 yes(a>0,'name not shown');yes(Math.abs(a-b)<=2,`name centred at ${a}, Edit at ${b}`)});
test('M11','changing your home does not draw its old label under the pin',async pg=>{
 await pg.evaluate(()=>pickHome(0));await pg.waitForTimeout(400);
 eq(await pg.locator('#pickmap .pin-home b').allTextContents(),['Chair Palace']);eq(await pg.evaluate(()=>IC.A.includes(document.querySelector('#pickmap .pin-idea path').getAttribute('d'))),true,'your own picture on the pin')});
test('M9','a snapshot from the other phone does not redraw a page that has not changed',async pg=>{
 await go(pg);await pg.waitForTimeout(300);await pg.evaluate(()=>{window.n0=document.querySelector('[data-mem]');render()});yes(await pg.evaluate(()=>n0===document.querySelector('[data-mem]')),'Dates was rebuilt');
 await pg.evaluate(()=>{openDate('m2');window.n1=document.querySelector('.sheet [data-id]');refreshPhotoGrid()});yes(await pg.evaluate(()=>n1===document.querySelector('.sheet [data-id]')),'the memory page was rebuilt')});
test('I1','the soonest dated idea leads; past ones do not; done ones go last',async pg=>{
 const o=await pg.locator('#app').innerText();const at=t=>o.indexOf(t);yes(at('Comedy show')>=0&&at('Comedy show')<at('Getaway cabin')&&at('Getaway cabin')<at('Someday')&&at('Someday')<at('Lantern parade')&&at('Lantern parade')<at('Done')&&at('Done')<at('Clay night'),o.slice(0,300));
 yes(/December\s*27\s*Sunday, in 3 days/.test(o),'no countdown');yes(/was Oct 3/.test(o),'past date unmarked')},{fx:rich});
test('I2','Someday is in groups, one for each kind, with every idea in exactly one',async pg=>{
 const g=()=>pg.locator('.group').evaluateAll(e=>e.map(x=>[x.querySelector('h3').textContent,x.querySelectorAll('.li').length]));
 eq((await g()).map(x=>x[0]),['Food & drink','Outdoors','Arts & culture','At home','Adventure']);const all=()=>pg.evaluate(()=>someday().length),n=async()=>(await g()).reduce((a,x)=>a+x[1],0);eq(await n(),await all());
 yes(await btn(pg,/Comedy show/).isVisible()&&await btn(pg,/Clay night/).isVisible(),'dated or done ideas went missing');
 eq(await pg.locator('.group svg').evaluateAll(e=>e.filter(x=>{const a=x.getBoundingClientRect(),b=x.closest('h3,.li').getBoundingClientRect();return a.top<b.top||a.bottom>b.bottom||a.left<b.left||a.right>b.right}).length),0,'icons or arrows outside their row:');yes(await pg.locator('.group h3 svg').count()===5,'no icons');
 await hers(pg,"S.ideas=S.ideas.concat([{...S.ideas[3],id:'zz',title:'From long ago',category:'Picnics'},{...S.ideas[3],id:'zy',title:'No kind',category:undefined}])");eq((await g()).pop(),['Other',2],'a kind the app doesn’t know');eq(await n(),await all())});
test('I3','Pick one for us draws only from undated, undone ideas, and Another is another',async pg=>{
 await pg.evaluate(()=>{for(const i of S.ideas)if(!i.when&&!didOf(i).length&&i.category!=='Adventure')i.when='2026-10-03';render()});await btn(pg,'Pick one for us').click();const t=()=>dlg(pg).getByRole('heading').textContent();const s=[];for(let i=0;i<6;i++){s.push(await t());await btn(pg,'Another').click()}
 yes(s.every((x,i)=>['Indoor skydiving','Roller skating'].includes(x)&&(!i||x!==s[i-1])),s.join('|'));const last=await t();await btn(pg,'See this one').click();yes(await pg.getByRole('dialog',{name:last}).isVisible(),'did not open the pick')});
test('I4','ticking, doing again and taking one off',async pg=>{
 await btn(pg,/Movie nights/).click();await dlg(pg).getByRole('checkbox',{name:'The Wild Robot'}).click();yes(await pg.evaluate(()=>!!S.ideas.find(i=>i.id==='i3').done['The Wild Robot']),'not ticked');yes(await dlg(pg).getByText('Ticked off (3)').isVisible(),'count');
 await btn(pg,'We did this').click();yes(await dlg(pg).getByText('Done once').isVisible(),'not counted');await btn(pg,'We did it again').click();yes(await dlg(pg).getByText('Done twice').isVisible(),'not twice');
 await btn(pg,'Undo last time').click();await dlg(pg).getByRole('button',{name:'Take one off'}).click();yes(await dlg(pg).getByText('Done once').isVisible(),'not taken off')});
test('I9','you can’t have done an idea before its day comes; from its first day on, or with no day, you can',async pg=>{
 const shown=(when,until=null,did=[])=>pg.evaluate(([when,until,did])=>{closeAll();const i=S.ideas.find(i=>i.id==='i3');Object.assign(i,{when,until,did});openIdea('i3');return[...document.querySelectorAll('.sheet button')].map(b=>b.textContent.trim()).filter(t=>/^(We did|Undo)/.test(t))},[when,until,did]);
 eq(await shown(null),['We did this'],'no day');eq(await shown('2026-12-25'),[],'tomorrow');eq(await shown('2026-12-25','2026-12-27'),[],'a run from tomorrow');eq(await shown('2026-12-24'),['We did this'],'today');eq(await shown('2026-12-23','2026-12-26'),['We did this'],'under way');eq(await shown('2026-12-01'),['We did this'],'past');
 eq(await shown('2026-12-25',null,[1]),['Undo last time'],'done before, and on again tomorrow');yes(await dlg(pg).getByText('Done once').isVisible(),'the count is gone');eq(await shown('2026-12-24',null,[1]),['We did it again','Undo last time'],'done before, and on today')});
test('I7','an idea’s page and its form say nothing you can already see; the last day is called that',async pg=>{
 const lines=()=>dlg(pg).locator('.note:visible,.blank p:visible').allTextContents();
 await btn(pg,/Oakland/).click();eq(await lines(),[]);await btn(pg,'Edit').click();eq(await lines(),['Or tap the map to drop a pin']);for(const l of['Day','Last day'])yes(await dlg(pg).getByLabel(l,{exact:true}).isVisible(),'no '+l);await btn(pg,'Cancel').click();await pg.evaluate(()=>{closeAll();openDateForm('')});yes(await dlg(pg).getByLabel('Day',{exact:true}).isVisible(),'the two forms differ')});
test('G10','a line of explanation is there only if something would be lost without it',async pg=>{
 const lines=async js=>{await pg.evaluate(js+';0');await pg.waitForTimeout(80);return (await pg.locator('.note:visible,.blank p:visible,.set p:visible,#colls>p:visible,#wall>p:visible,.hello p:visible').allTextContents()).map(t=>t.trim()).filter(Boolean)};
 eq(await lines("setTab('ideas')"),[],'Ideas');eq(await lines("setTab('journal');setView('dates')"),[],'Dates');eq(await lines("setView('album')"),[],'Album');eq(await lines("openColl('c1')"),[],'a collection');
 eq(await lines("closeAll();openDate('m1')"),['Private until you’ve both shared'],'a date');eq(await lines("closeAll();openDateForm('')"),['Or tap the map to drop a pin'],'logging a date');eq(await lines("closeAll();openCollForm('')"),[],'a new collection');
 await pg.evaluate("closeAll();setTab('settings')");await pg.getByText('check for updates').waitFor();const set=await lines("S.ver=BUILD;paintVer()");eq(set.map(t=>t.replace(/^[\d-]+\.\d+/,'(build)')),['you@example.com','(build), up to date'],'Settings');eq(await pg.locator('#verline button').count(),0,'opening Settings already checked:');
 for(const js of["app.innerHTML=loginScreen()","app.innerHTML=whoAmI()"])eq(await lines(js.replace('app',"document.getElementById('app')")),[],js)});
test('G11','an empty screen has a name and a way to start, and only the Gallery needs a line',async pg=>{
 const t=async v=>{await go(pg,v);return (await pg.locator(v==='Album'?'#colls,#loose':'#pages').allInnerTexts()).join(' ').replace(/\s+/g,' ').trim()};
 eq(await t('Dates'),'No dates yet');eq(await t('Album'),'Collections New collection Gallery Photos that aren’t from a date go here')},{fx:f=>{f.dates=[];f.photos=[];f.colls=[];return f}});
test('G12','the title counts down only once you are close to the end',async pg=>{
 await pg.evaluate(()=>openIdeaForm(''));const f=dlg(pg).getByLabel(/^Title/),c=()=>pg.locator('#f-count').textContent();
 eq(await c(),'');await f.fill('x'.repeat(59));eq(await c(),'');await f.fill('x'.repeat(60));eq(await c(),'20 left');await f.fill('x'.repeat(80));eq(await c(),'0 left')});
test('G13','Clear is there only while there is a date to clear',async pg=>{
 await pg.evaluate(()=>openIdeaForm(''));const c=()=>dlg(pg).getByRole('button',{name:/^Clear the/});eq(await c().count(),0,'nothing to clear:');await pg.waitForTimeout(500);
 const f=pg.locator('#f-when'),y=async()=>(await f.boundingBox()).y,was=await y();await f.fill('2027-05-07');eq(await c().count(),1);eq(await y(),was,'the field moved:');await btn(pg,'Clear the day').click();eq(await f.inputValue(),'');eq(await c().count(),0,'after clearing:');
 await pg.evaluate(()=>{closeAll();openIdeaForm(S.ideas.find(i=>i.when&&i.until).id)});eq(await c().count(),2,'a run of days:')},{fx:rich});
test('P8','photos that belong to nothing live in the Gallery, and it is called that everywhere',async pg=>{
 await go(pg,'Album');yes(await pg.getByRole('heading',{name:'Gallery',exact:true}).isVisible(),'no heading');await btn(pg,/Drawings from the dream/).click();
 await btn(pg,'Add from Gallery').click();yes(await pg.getByRole('dialog',{name:'Add from Gallery'}).isVisible(),'picker');await btn(pg,'Cancel').click();
 await btn(pg,'Delete collection').click();yes(await dlg(pg).getByText('Its 3 photos will move to Gallery.').isVisible(),'the question');await btn(pg,'Cancel').click();
 await dlg(pg).getByRole('button',{name:'Select',exact:true}).click();await dlg(pg).locator('[data-id]').first().click();await dlg(pg).getByRole('button',{name:'Move',exact:true}).click();await dlg(pg).getByRole('button',{name:'Gallery',exact:true}).click();yes(await pg.getByText('Moved to Gallery').isVisible(),'the answer')});
test('I8','a dated row adds only what its little calendar leaf leaves out',async pg=>{
 eq(await btn(pg,/Getaway cabin/).locator('small').textContent(),'2027')},{fx:rich});
test('G7','one place is marked beside its address as it is on the map',async pg=>{
 await btn(pg,/Oakland/).click();yes(await dlg(pg).locator('.stop .pin-idea').isVisible(),'idea');await btn(pg,'Back').click();await go(pg);await btn(pg,/Garden Lights/).first().click();eq(await dlg(pg).locator('.stop .n').allTextContents(),[''])});
test('I6','a kind with nothing in Someday has no group',async pg=>{
 eq(await pg.locator('.group h3').allTextContents(),['Food & drink','Outdoors','Arts & culture','At home','Adventure'])});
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
 eq(await pg.evaluate(()=>[...document.querySelectorAll('#bigmap .pin-home svg')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(),at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!at&&!!at.closest('.pin-home')})),[true,true])});
test('G1','the map shows dates and ideas, and either can be hidden',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);const n=()=>pg.evaluate(()=>[document.querySelectorAll('.pin-mem').length,document.querySelectorAll('#bigmap .pin-idea').length]);const a=await n();yes(a[0]>0&&a[1]===5,'pins '+a);
 const l=pg.getByRole('combobox',{name:'Ideas on the map'}),v=pg.getByRole('checkbox',{name:'Visited'});const o=await l.locator('option').allTextContents();eq([o[0],o.at(-1)],['All ideas','No ideas']);
 await l.selectOption('No ideas');await pg.waitForTimeout(200);eq(await n(),[a[0],0]);await v.click();await pg.waitForTimeout(200);eq(await n(),[0,0]);
 await l.selectOption('Outdoors');await pg.waitForTimeout(200);const b=await n();yes(!b[0]&&b[1]>0&&b[1]<5,'one kind '+b);await l.selectOption('All ideas');await v.click();await pg.waitForTimeout(200);eq(await n(),a)});
test('G9','the ideas control wears the same bulb as the pins it shows',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);eq(await pg.evaluate(()=>{const p=e=>e.querySelector('svg path').getAttribute('d'),s=document.querySelector('#mapkeys select').parentElement;return s.querySelector('svg')&&p(s)===p(document.querySelector('#bigmap .pin-idea'))}),true)});
test('G14','a pin never covers the name of a home',async pg=>{
 const hid=()=>pg.evaluate(()=>{const b=[...document.querySelectorAll('.sheet .pin-home b')].filter(e=>e.getClientRects().length).map(e=>[e.textContent,e.getBoundingClientRect()]),p=[...document.querySelectorAll('.sheet :is(.pin-idea,.pin-n)')].map(e=>e.getBoundingClientRect());return[p.length>0,b.filter(([,a])=>p.some(c=>a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom)).map(x=>x[0])]});
 for(const f of[()=>{},()=>{S.settings.homes[1]=null}])for(const dx of[-.012,0,.012]){await pg.evaluate(f);await pg.evaluate(dx=>{closeAll();const h=S.settings.homes[0],i=S.ideas.find(i=>i.loc);i.loc={name:'Near home',lat:h.lat+.003,lng:h.lng+dx};openIdea(i.id)},dx);await pg.waitForTimeout(350);eq(await hid(),[true,[]],'idea '+dx);
  await pg.evaluate(dx=>{closeAll();const h=S.settings.homes[0],d=S.dates.find(d=>d.id==='m2');d.locs=[{name:'Near home',lat:h.lat+.003,lng:h.lng+dx},{name:'Far',lat:h.lat+.2,lng:h.lng}];openDate('m2')},dx);await pg.waitForTimeout(350);await dlg(pg).locator('.map').scrollIntoViewIfNeeded();eq(await hid(),[true,[]],'date '+dx)}});
test('G8','homes too close to tell apart share one pin that names both',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(700);const vis=()=>pg.evaluate(()=>[...document.querySelectorAll('#bigmap .pin-home')].filter(e=>e.getClientRects().length).map(e=>[...e.querySelectorAll('svg')].filter(x=>x.getClientRects().length).length));
 await pg.evaluate(()=>{bigMap.setZoom(6,{animate:false})});await pg.waitForTimeout(200);eq(await vis(),[2]);
 await pg.locator('#bigmap .pin-home:visible').click();for(const t of['Soccerboy HQ','Chair Palace'])yes((await pg.locator('.leaflet-popup').innerText()).includes(t),t);
 await pg.evaluate(()=>{bigMap.setZoom(13,{animate:false})});await pg.waitForTimeout(200);eq(await vis(),[1,1])});
test('G2','crowded places share one pin that opens up when tapped, and none is lost',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(500);const tot=()=>pg.evaluate(()=>[...document.querySelectorAll('.pin-mem')].reduce((n,e)=>n+(+e.dataset.n),0));const want=await pg.evaluate(()=>new Set(liveDates().flatMap(d=>d.locs.map(placeKey))).size);eq(await tot(),want);
 const c=pg.locator('.pin-mem:not([data-n="1"])');yes(await c.count()>0,'nothing grouped in this view');const z=await pg.evaluate(()=>bigMap.getZoom());await c.first().evaluate(e=>e.closest('.leaflet-marker-icon').click());await pg.waitForTimeout(900);yes(await pg.evaluate(()=>bigMap.getZoom())>z,'did not zoom in');eq(await tot(),want)});
test('G3','a place on the map leads to its date, or to its dates when there are several',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);const tap=async n=>{await pg.evaluate(n=>{const g=bigPlaces().find(g=>g.name===n);bigMap.setView([g.lat,g.lng],17,{animate:false})},n);await pg.waitForTimeout(400);await pg.locator('.leaflet-marker-icon',{has:pg.locator(`[aria-label*="${n}"]`)}).evaluate(e=>e.click())};
 await tap('MudFire');yes(await pg.getByRole('dialog',{name:'Clay night at MudFire'}).isVisible(),'no date');await btn(pg,'Back').click();
 yes(/2 dates/.test(await pg.evaluate(()=>[...document.querySelectorAll('.pin-mem')].map(e=>e.textContent).join())),'the pin does not say how many');
 await tap('Grant Park');await dlg(pg).getByRole('button',{name:/The market again/}).click();yes(await pg.getByRole('dialog',{name:'The market again'}).isVisible(),'did not open the second');await btn(pg,'Back').click();eq(await pg.getByRole('dialog').count(),0)},
 {fx:f=>{f.dates.push({id:'gp',title:'The market again',day:'2026-03-07',locs:[f.dates.find(d=>d.id==='m7').locs[0]],refl:{A:'',B:''},created:1,trash:null});return f}});
test('G6','the map shows every year until you pick one',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);const names=()=>pg.evaluate(()=>bigPlaces().map(g=>g.name)),y=btn(pg,/^Go to another year/);yes(/All years/.test(await y.innerText()),'says '+await y.innerText());yes((await names()).includes('Old mill')&&(await names()).includes('MudFire'),'not every year');
 await y.click();eq(await dlg(pg).getByRole('button',{name:/^Mar/}).count(),0,'months offered on the map:');await dlg(pg).getByRole('button',{name:'2025'}).click();await pg.waitForTimeout(200);eq(await names(),['Old mill']);yes(/2025/.test(await y.innerText()),'button did not follow')},{fx:years});
test('G4','a change from the other phone does not reset the map you are looking at',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>{bigMap.setView([34,-84],13,{animate:false});render()});await pg.waitForTimeout(200);eq(await pg.evaluate(()=>bigMap.getZoom()),13)});
// ---- goals for the year. The sample year is 2026, and it is December 24.
const goals=async pg=>{await btn(pg,/^2026 goals/).click();return pg.getByRole('dialog',{name:'2026 goals'})};
const goal=(pg,id)=>pg.evaluate(id=>S.goals.find(g=>g.id===id),id);
const says=(pg,t)=>pg.getByText(t,{exact:true}).last().isVisible();
test('K1','the year’s goals come first on Ideas, and their page shows how far along each one is',async pg=>{
 const r=btn(pg,/^2026 goals/);yes(/1 of 5 done/.test(await r.innerText()),'says '+await r.innerText());yes((await r.boundingBox()).y<await yb(pg,'Coming up'),'below Coming up');
 const d=await goals(pg);eq(await d.locator('.li').evaluateAll(e=>e.map(x=>x.innerText.replace(/\s+/g,' ').trim())),['Take a trip abroad done','Try 12 new restaurants 5 of 12','A phone-free date 3 of 12 months','See these parks 1 of 3','Save for the cabin 1,250 of 3,000']);
 await btn(pg,/Try 12/).click();yes(await pg.getByRole('dialog',{name:'Try 12 new restaurants'}).isVisible(),'did not open')});
test('K2','a new goal asks only for what its kind needs, and can’t be saved without it',async pg=>{
 await goals(pg);await btn(pg,'Add goal').click();const d=dlg(pg),kind=n=>d.getByRole('radio',{name:n,exact:true}).click(),f=async()=>[await d.getByLabel('Number to reach').isVisible(),await d.getByLabel('List',{exact:true}).and(pg.locator('textarea')).isVisible()];
 const no=async(t)=>{await btn(pg,'Save').click();yes(await says(pg,t),'no “'+t+'”');eq((await writes(pg)).length,0,t)};
 eq(await f(),[false,false],'once');await no('Give it a title');await d.getByLabel(/^Title/).fill('Hike');
 await kind('Number');eq(await f(),[true,false],'number');for(const v of['','0','-4','lots']){await d.getByLabel('Number to reach').fill(v);await no('Give it a number to reach')}
 await kind('List');eq(await f(),[false,true],'list');await no('List at least one thing');
 await kind('Monthly');eq(await f(),[false,false],'monthly');await kind('Number');await d.getByLabel('Number to reach').fill('$3,000.50');await btn(pg,'Save').click();
 eq((await writes(pg)).map(w=>[w[1],w[2].title,w[2].kind,w[2].target,w[2].year]),[['goals','Hike','number',3000.5,2026]])});
test('K3','a goal you do once is done with one tap, and can be put back',async pg=>{
 await goals(pg);await btn(pg,/trip abroad/).click();yes(await says(pg,'Done Mar 3'),'no day');await btn(pg,'Mark not done').click();yes(await btn(pg,'We did it').isVisible(),'not put back');eq((await goal(pg,'g1')).ticks,{});
 await btn(pg,'We did it').click();yes(await says(pg,'Done Dec 24'),'not done');await btn(pg,'Back').last().click();yes(/1 of 5 done/.test(await btn(pg,/^2026 goals/).innerText()),'Ideas did not follow')});
test('K4','a number goal adds any amount, takes the last one off, and can go past its number',async pg=>{
 await goals(pg);await btn(pg,/Save for the cabin/).click();await btn(pg,'Add').click();eq(await pg.locator('.ask input').inputValue(),'250','not the last amount:');await btn(pg,'Cancel').click();const add=async v=>{await btn(pg,'Add').click();await pg.locator('.ask input').fill(v);await pg.locator('.ask [data-yes]').click()};
 for(const v of['','0','-5','some']){await add(v);yes(await says(pg,'Type a number above 0'),'took “'+v+'”')}eq((await writes(pg)).length,0);
 await add('1,249.5');yes(await says(pg,'2,499.5 of 3,000'),'not added');await btn(pg,'Take off the last 1,249.5').click();yes(await says(pg,'1,250 of 3,000'),'not taken off');
 await add('1750');yes(await says(pg,'3,000 of 3,000'),'not reached');await add('1');yes(await says(pg,'3,001 of 3,000'),'stopped at the number');await btn(pg,'Back').last().click();yes(/2 of 5 done/.test(await btn(pg,/^2026 goals/).innerText()),'not done');
 await btn(pg,/Try 12/).click();await btn(pg,'Add').click();eq(await pg.locator('.ask input').inputValue(),'1','not one at a time by default:')});
test('K5','an every-month goal has a box for each month that has come, starting with the month you set it',async pg=>{
 await pg.clock.setSystemTime(new Date('2026-05-10T10:00:00-04:00'));await goals(pg);await btn(pg,/phone-free/).click();const on=()=>dlg(pg).getByRole('checkbox').evaluateAll(e=>e.map(x=>x.textContent.trim()+(x.getAttribute('aria-checked')==='true'?'+':'')+(x.disabled?'-':'')));
 eq(await on(),['Jan+','Feb+','Mar','Apr+','May','Jun-','Jul-','Aug-','Sep-','Oct-','Nov-','Dec-']);await dlg(pg).getByRole('checkbox',{name:'May'}).click();await dlg(pg).getByRole('checkbox',{name:'Jan'}).click();eq((await on()).slice(0,5),['Jan','Feb+','Mar','Apr+','May+']);yes(await says(pg,'3 of 12 months'),'count');
 await hers(pg,"closeAll();Object.assign(S.goals.find(g=>g.id==='g3'),{created:Date.UTC(2026,9,5),ticks:{}});openGoal('g3')");eq(await on(),['Oct-','Nov-','Dec-']);yes(await says(pg,'0 of 3 months'),'counts months before it was set')});
test('K6','a list goal is ticked off thing by thing, and done when nothing is left',async pg=>{
 await goals(pg);await btn(pg,/these parks/).click();const t=n=>dlg(pg).getByRole('checkbox',{name:n});await t('Tallulah Gorge').click();yes(await says(pg,'0 of 3'),'not unticked');for(const n of['Providence Canyon','Tallulah Gorge','Sweetwater Creek'])await t(n).click();
 yes(await says(pg,'3 of 3'),'count');await btn(pg,'Back').last().click();yes(/2 of 5 done/.test(await btn(pg,/^2026 goals/).innerText()),'not done')});
test('K7','a year holds ten goals: then Add goal gives way to a line that says so, and the other phone can’t be overrun',async pg=>{
 const d=await goals(pg);await btn(pg,'Add goal').click();await dlg(pg).getByLabel(/^Title/).fill('One more');await hers(pg,"for(let i=0;i<5;i++)S.goals.push({...S.goals[0],id:'x'+i})");await btn(pg,'Save').click();eq((await writes(pg)).length,0,'an eleventh was saved:');yes(await says(pg,'A year holds 10 goals'),'nothing said');
 await btn(pg,'Cancel').click();await pg.evaluate(()=>paintGoals());eq(await btn(pg,'Add goal').count(),0);yes(await d.getByText('10 is the most a year holds').isVisible(),'no reason given')});
test('K8','each year keeps its own goals: next year’s can be set from December, and unfinished ones copied into this one',async pg=>{
 await goals(pg);await btn(pg,'See 2027').click();eq(await dlg(pg).locator('.li').count(),0,'next year starts empty:');await btn(pg,'Add goal').click();yes(await dlg(pg).getByText('New goal for 2027').isVisible(),'which year?');await pg.evaluate(()=>closeAll());
 const to=async d=>{await pg.clock.setSystemTime(new Date(d));await pg.evaluate(()=>{closeAll();render()})};await to('2026-11-30T10:00:00-05:00');await goals(pg);eq(await btn(pg,'See 2027').count(),0,'offered in November:');
 await to('2027-01-01T10:00:00-05:00');eq(await btn(pg,/^2026 goals/).count(),0,'still on last year:');yes(/none yet/.test(await btn(pg,/^2027 goals/).innerText()),'an empty year says nothing');await btn(pg,/^2027 goals/).click();await btn(pg,'See 2026').click();eq(await btn(pg,'Add goal').count(),0,'a year that is over takes new goals:');
 await btn(pg,/trip abroad/).click();eq(await btn(pg,'Copy to 2027').count(),0,'a finished one is offered:');await btn(pg,'Back').last().click();
 await btn(pg,/these parks/).click();await btn(pg,'Copy to 2027').click();await pg.waitForTimeout(100);const w=(await writes(pg)).at(-1);eq([w[1],w[2].year,w[2].items,w[2].ticks,w[2].from],['goals',2027,['Providence Canyon','Sweetwater Creek'],{},'g4']);
 await hers(pg,"S.goals.push({...S.goals[3],id:'n',year:2027,from:'g4'});paintGoals()");eq(await btn(pg,'Copy to 2027').count(),0,'offered twice:')});
test('K9','editing keeps the progress, and its kind stays as it was made',async pg=>{
 await goals(pg);await btn(pg,/these parks/).click();await btn(pg,'Edit').click();const d=dlg(pg);eq(await d.getByRole('radio').count(),0);eq(await d.locator('textarea').inputValue(),'Providence Canyon\nTallulah Gorge\nSweetwater Creek');
 await d.locator('textarea').fill('- Providence Canyon\n\nCloudland Canyon\nCloudland Canyon ');await btn(pg,'Save').click();await pg.waitForTimeout(100);eq((await writes(pg)).at(-1).slice(1),['goals','g4',{title:'See these parks',items:['Providence Canyon','Cloudland Canyon'],ticks:{'Tallulah Gorge':'<FieldValue.delete>'}},{merge:true}])});
test('K10','a goal can be deleted, after a question',async pg=>{
 await goals(pg);await btn(pg,/trip abroad/).click();await btn(pg,'Delete goal').click();await pg.locator('.ask [data-yes]').click();await pg.waitForTimeout(100);eq((await writes(pg)).at(-1),['delete','goals','g1']);eq(await pg.getByRole('dialog').count(),1,'not back at the goals:')});
test('K11','a goal the other phone deleted closes, and nothing you do brings it back as a blank',async pg=>{
 await goals(pg);await btn(pg,/these parks/).click();await btn(pg,'Edit').click();await hers(pg,"S.goals=S.goals.filter(g=>g.id!=='g4');paintGoals()");await btn(pg,'Save').click();await pg.waitForTimeout(100);eq((await writes(pg)).length,0);yes(await says(pg,'Not saved: this goal has been deleted'),'nothing said');
 await btn(pg,'Cancel').click();eq(await pg.getByRole('dialog').evaluateAll(e=>e.map(x=>x.getAttribute('aria-label'))),['2026 goals'])});
// every screen: size of targets, contrast, names, overflow
const screens={ideas:"setTab('ideas')",'ideas search':"setTab('ideas');search('a')",'an idea':"setTab('ideas');openIdea('i3')",'idea with a place':"openIdea('i5')",'idea form':"openIdeaForm('i5')",'date form':"openDateForm('m2')",pick:"setTab('ideas');pickIdea()",goals:"openGoals(2026)",'goal once':"openGoals(2026);openGoal('g1')",'goal number':"openGoal('g5')",'goal monthly':"openGoal('g3')",'goal list':"openGoal('g4')",'goal form':"openGoalForm('',2026);goalKind('number')",'goal form list':"openGoalForm('',2026);goalKind('list')",'no goals':"S.goals=[];render();openGoals(2026)",
 dates:"setTab('journal');setView('dates')",'dates, further down':"setView('dates');scrollTo(0,900)",'go to a month':"setView('dates');openJump()",album:"setView('album')",'album selecting':"setView('album');selStart(ALBUM)",map:"setView('map')",'map years':"setView('map');openJump()",'journal search':"setView('dates');search('a')",'nothing found':"setView('dates');search('zzz')",
 'a date':"setView('dates');openDate('m1')",'a date, end':"openDate('m2');document.querySelector('.sheet-body').scrollTop=9999",'date without photos':"openDate('np')",'date arranging':"openDate('m2');toggleArrange()",'date selecting':"openDate('m2');selStart('m2')",
 collection:"openColl('c1')",'collection form':"openCollForm('c1')",'add to collection':"openCollPick('c1')",'move sheet':"openMoveSheet(['p38'],ALBUM)",ask:"openDate('m2');delDate('m2')",viewer:"openViewer(ALBUM,0)",settings:"setTab('settings')",'home form':"pickHome(0)",
 'no ideas':"S.ideas=[];setTab('ideas')",'no dates':"S.dates=[];S.photos=[];S.colls=[];setTab('journal');setView('dates')",'no album':"S.photos=[];S.colls=[];setTab('journal');setView('album')",login:"S.user=null;render()",who:"S.me=null;render()"};
const probe=()=>{const out=[];const top=[...document.querySelectorAll('.overlay,#viewer')].pop()||document.body;const H=innerHeight,Wd=innerWidth;
 const vis=e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height||r.bottom<=0||r.top>=H||r.right<=0||r.left>=Wd)return null;return e.checkVisibility({visibilityProperty:true})?r:null};
 for(const e of top.querySelectorAll('button,a,select,input:not([type=file]),textarea,[role=checkbox],summary')){const r=vis(e);if(!r||e.closest('.leaflet-control-attribution'))continue;
  if(e.matches('a')&&e.closest('.rt-p,li'))continue;if(Math.min(r.width,r.height)<43.5&&!(e.type==='range'))out.push('small: '+(e.getAttribute('aria-label')||e.textContent.trim().slice(0,24)||e.id)+` ${Math.round(r.width)}x${Math.round(r.height)}`);
  if(!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels&&e.labels.length||e.placeholder))out.push('no name: '+e.outerHTML.slice(0,90))}
 for(const m of top.querySelectorAll('.leaflet-marker-icon'))if(!m.textContent.trim().replace(/^\d+$/,'')&&!m.querySelector('[aria-label]'))out.push('unnamed pin: '+m.innerHTML.slice(0,60));
 for(const i of top.querySelectorAll('img'))if(!i.closest('.leaflet-tile-pane')&&!i.hasAttribute('alt'))out.push('no alt: '+i.outerHTML.slice(0,60));
 const L=c=>{c=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};const P=s=>{const m=s.match(/[\d.]+/g).map(Number);return m.length<4?[...m,1]:m};
 const w=document.createTreeWalker(top,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.data.trim())continue;const e=n.parentElement,rg=document.createRange();rg.selectNodeContents(n);const r=rg.getBoundingClientRect();if(!vis(e)||!r.width||e.closest('.leaflet-container,script,style,.sr,:disabled,[aria-hidden=true]')||r.bottom<0||r.top>H)continue;
  let a=1,bg=null,overImg=false;for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(p!==top&&!bg)a*=+s.opacity;const k=s.backgroundImage.match(/radial-gradient\([^)]*?\)[^)]*?(rgb\(\d+, \d+, \d+\))/),c=P(k?k[1]:s.backgroundColor);if(!bg&&c[3]>.5)bg=c;   // a ticket's paper is painted, not a plain color
   if(!bg&&p.querySelector(':scope>img'))overImg=true}
  if(overImg&&!bg)continue;bg=bg||[255,255,255,1];const f=P(getComputedStyle(e).color);const al=a*f[3],m=f.slice(0,3).map((v,i)=>v*al+bg[i]*(1-al));const x=L(m),y=L(bg),cr=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);if(cr<4.5)out.push(`contrast ${cr.toFixed(2)}: ${n.data.trim().slice(0,30)}`);
  if(parseFloat(getComputedStyle(e).fontSize)<13)out.push(`tiny text ${getComputedStyle(e).fontSize}: ${n.data.trim().slice(0,30)}`)}
 for(const f of top.querySelectorAll('input:not([type=range]):not([type=file]),textarea,select'))if(vis(f)&&parseFloat(getComputedStyle(f).fontSize)<16)out.push('field under 16px: '+f.id);
 const sw=Math.max(document.documentElement.scrollWidth,...[...top.querySelectorAll('.sheet-body')].map(b=>b.scrollWidth-b.clientWidth+Wd));if(sw>Wd)out.push('sideways scroll '+sw);return[...new Set(out)]};
const sweep=vp=>async(pg,errors)=>{const bad=[];await pg.evaluate(()=>{window.__s=JSON.stringify([S.ideas,S.dates,S.photos,S.colls,S.goals])});
 for(const[n,js]of Object.entries(screens)){await pg.evaluate(js=>{closeAll();if($('viewer'))closeViewer();[S.ideas,S.dates,S.photos,S.colls,S.goals]=JSON.parse(__s);S.user={email:'you@example.com'};S.me='A';SEL=null;S.q='';S.year='';S.mapYear='';render();eval(js)},js);await pg.waitForTimeout(450);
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
stays('R5','Dates','#pages .cell',"S.dates.unshift({id:'zz',title:'Brand new',day:'2026-12-24',locs:[],refl:{A:'',B:''},created:9e12,trash:null})");
stays('R6','ideas','.li',"S.ideas.unshift({id:'zz',title:'Brand new',category:'Other',desc:'',when:null,loc:null,notes:{A:'',B:''},did:[],created:9e12})");
test('R7','a home changed on the other phone shows on an open map',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await hers(pg,"S.settings={homes:[S.settings.homes[0],{label:'New nest',lat:33.9,lng:-84.2,addr:null}]}");await pg.waitForTimeout(200);
 eq((await pg.locator('#bigmap .pin-home b').allTextContents()).sort(),['New nest','Soccerboy HQ'])});
test('R8','an idea you are reading on the map stays open through changes and zooming',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(500);await pg.evaluate(()=>{const i=mappedIdeas().find(i=>/Cloudland/.test(i.title));bigMap.setView([i.loc.lat,i.loc.lng],13,{animate:false})});await pg.waitForTimeout(200);
 await pg.locator('.leaflet-marker-icon',{has:pg.locator('[aria-label*=Cloudland]')}).evaluate(e=>e.click());const pop=pg.locator('.leaflet-popup').getByRole('button',{name:'Open idea'});yes(await pop.isVisible(),'no popup');
 await hers(pg,"S.ideas[0].title+='!'");await pg.waitForTimeout(400);yes(await pop.count()===1,'closed by a change');await pg.evaluate(()=>{bigMap.setZoom(14,{animate:false})});await pg.waitForTimeout(400);yes(await pop.count()===1,'closed by zooming')});
test('R10','nothing hides off to the side: every filter and collection is in view',async pg=>{
 const out=()=>pg.evaluate(()=>[...document.querySelectorAll('#app *')].filter(e=>/auto|scroll/.test(getComputedStyle(e).overflowX)||e.matches('button')&&e.getBoundingClientRect().right>innerWidth).map(e=>e.className));eq(await out(),[]);
 await go(pg,'Album');eq(await out(),[])},{vp:{width:360,height:640}});
test('R11','a photo cannot be moved to where it already is',async pg=>{
 await pg.evaluate(()=>{openColl('c1');selStart('c1');SEL.ids.add(photosOf('c1')[0].id);selMove();0});
 yes(await dlg(pg).getByRole('button',{name:'Gallery',exact:true}).isVisible(),'no sheet');eq(await dlg(pg).getByRole('button',{name:'Drawings from the dream',exact:true}).count(),0)});
test('R12','a new photo does not redraw the one leading the page',async pg=>{
 await pg.evaluate(()=>openDate('m2'));await pg.waitForTimeout(300);await pg.evaluate(()=>{window.led=document.querySelector('#plead .ph')});
 await hers(pg,"S.photos.push({...S.photos.find(p=>p.dateId==='m2'),id:'n1',created:9e12,order:undefined})");yes(await pg.evaluate(()=>led.isConnected),'redrawn')});
test('R13','a memory waiting for your word in the trash is announced where Settings opens',async pg=>{
 yes(await pg.getByRole('button',{name:/^Settings, 1 in the trash for you to decide/}).isVisible(),'nothing says so')},{fx:rich});
test('R14','selecting on the wall ends when you open a collection',async pg=>{
 await go(pg,'Album');await pg.evaluate(()=>selStart(ALBUM));await pg.locator('.coll').first().click();await pg.waitForTimeout(100);eq(await pg.locator('#app .selbar').count(),0)});
test('R15','words typed while the first save is on its way are kept',async pg=>{
 await pg.evaluate(()=>{const d=S.dates.find(d=>d.id==='m3');delete d.blind;delete d.sealed;openDate('m3')});await pg.waitForTimeout(200);
 const f=()=>dlg(pg).locator('#reflbox textarea');await f().fill('one');await pg.evaluate(()=>{const t=document.querySelector('#reflbox textarea');saveNote('date','m3','A');t.value='one two'});await pg.waitForTimeout(200);eq(await f().inputValue(),'one two')});
test('R16','a memory, collection, or idea opens at its top',async pg=>{
 for(const js of ["openDate('m2')","openDate('m1')","openColl(S.colls[0].id)","openIdea(S.ideas[0].id)"]){
  await pg.evaluate(js+';0');await pg.waitForTimeout(350);eq([js,await pg.evaluate(()=>document.querySelector('.sheet-body').scrollTop)],[js,0]);await pg.evaluate(()=>closeAll())}});
// How much a thing stands out from what is behind it (WCAG: 3 to 1 for a button's edge or face).
const SCREENS=["setTab('ideas')","openGoals(2026)","closeAll();openGoal('g1')","closeAll();openGoal('g5')","closeAll();openGoal('g3')","closeAll();openGoal('g4')","closeAll();openGoalForm('',2026)","closeAll()","openIdea('i5')","closeAll();setTab('journal');setView('dates')","openDate('m2')","closeAll();setView('album')","openMoveSheet(['p38'],ALBUM)","closeAll();setView('map')","openJump()","closeAll();setTab('settings')","openIdeaForm('i5')"];
const looks=()=>{const p=c=>{const m=(c.match(/[\d.]+/g)||[]).map(Number);return m.length<4?[...m,1]:m},lum=c=>{const v=p(c).slice(0,3).map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 const solid=e=>{const s=getComputedStyle(e),t=s.backgroundImage.match(/radial-gradient\([^)]*?\)[^)]*?(rgb\(\d+, \d+, \d+\))/);return t?t[1]:p(s.backgroundColor)[3]>.95?s.backgroundColor:null};
 window.LOOKS={contrast:(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)},solid,behind:e=>{for(;e;e=e.parentElement){if(/linear-gradient/.test(getComputedStyle(e).backgroundImage))return null;const c=solid(e);if(c)return c}return'rgb(255, 255, 255)'},
  seen:e=>{const r=e.getClientRects();if(!r.length||getComputedStyle(e).visibility==='hidden')return false;for(let x=e;x;x=x.parentElement)if(+getComputedStyle(x).opacity<.5)return false;return true}}};
const faint=async(pg,sel)=>{await pg.evaluate(looks);return pg.evaluate(sel=>{const{contrast,behind,solid,seen}=LOOKS;return[...document.querySelectorAll(sel)].filter(e=>seen(e)&&!e.matches('.cell,.hero,.coll,.ph,input,.form select')&&!e.closest('.rt-p,li,.seg')&&!(e.matches('.li')&&e.querySelector('svg:last-child'))).concat(sel.startsWith('#app')?[...document.querySelectorAll('.seg,.hero em')].filter(seen):[]).filter(e=>{const b=behind(e.parentElement),s=getComputedStyle(e),f=solid(e);return!(f&&contrast(f,b)>=3)&&!(parseFloat(s.borderTopWidth)>=1.5&&contrast(s.borderTopColor,b)>=3)}).map(e=>e.textContent.trim().slice(0,30)||e.getAttribute('aria-label'))},sel)};
test('R17','everything you tap in a map popup looks like a button, as everywhere else',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>ideaPopup(mappedIdeas()[0].id));eq(await faint(pg,'.leaflet-popup-content :is(a,button)'),[]);eq(await pg.locator('.leaflet-popup-content :is(a,button)').count(),3)});
test('R18','the number on the gear is explained beside Trash in Settings',async pg=>{
 await pg.getByRole('button',{name:/^Settings/}).click();yes(await pg.getByRole('heading',{name:/^Trash 1 for you to decide$/}).isVisible(),'not there')},{fx:rich});
test('R19','what can be tapped looks like it: a button that stands out from what is behind it, or a row with an arrow',async pg=>{
 for(const js of SCREENS){await pg.evaluate(js+';0');await pg.waitForTimeout(80);eq(await faint(pg,'#app button,#app a,#app select,.sheet button,.sheet a,#bar .add'),[],js)}},{fx:years});
test('R36','a ticket is for going out on an idea: picking one, or having done it, and nothing else',async pg=>{
 const seen=new Set;for(const js of[...SCREENS,"closeAll();setTab('ideas');openIdea(S.ideas.find(i=>didOf(i).length).id)","closeAll();openIdea('i3')","closeAll();pickIdea()"]){await pg.evaluate(js+';0');await pg.waitForTimeout(80);
  for(const t of await pg.evaluate(()=>[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent&&/radial-gradient/.test(getComputedStyle(e).backgroundImage)).map(e=>e.textContent.trim())))seen.add(t)}
 eq([...seen].sort(),['Pick one for us','We did it again','We did this'])},{fx:years});
test('R37','every word is dark or light enough to read against what is behind it',async pg=>{
 await pg.evaluate(looks);
 for(const js of[...SCREENS,"closeAll();setTab('ideas');find('a')","closeAll();setTab('journal');find('a')","clearSearch();openJump()","closeAll();openDate('m2');toggleArrange()","closeAll();setView('album');selStart(ALBUM)","closeAll();setView('map')","openViewer('m2',0)","closeViewer();toast('Saved',9000)","ask('Delete this idea?','Delete',{text:'Gone for good'})"]){await pg.evaluate("window.find=t=>{$('q').value=t;search(t)};"+js+';0');await pg.waitForTimeout(250);
  eq(await pg.evaluate(()=>{const {seen,contrast,behind}=LOOKS,out=[],w=document.createTreeWalker(document.body,4);while(w.nextNode()){const e=w.currentNode.parentElement,t=w.currentNode.data.trim();if(!t||e.closest('script,style,option,.sr,.leaflet-tile-pane,:disabled')||!seen(e))continue;const b=behind(e);if(!b)continue;const s=getComputedStyle(e),big=parseFloat(s.fontSize)>=24||parseFloat(s.fontSize)>=18.6&&+s.fontWeight>=600,c=contrast(s.color,b);if(c<(big?3:4.5))out.push(`${t.slice(0,24)} ${c.toFixed(1)}`)}return[...new Set(out)]}),[],js)}},{fx:years});
test('R31','an arrow marks a row that opens something, and never decorates a button',async pg=>{
 const d=await pg.evaluate(()=>icon('right',18).match(/<path[^>]*>/)[0]),n=()=>pg.evaluate(d=>[...document.querySelectorAll('.txt,.btn,.hero em')].filter(e=>e.innerHTML.replace(/><\/path>/g,'/>').includes(d)).map(e=>e.textContent),d);
 eq(await n(),[],'Ideas');await go(pg);eq(await n(),[],'Dates');yes(await btn(pg,'See 2025').isVisible(),'no way to the year before')},{fx:years});
test('R32','photos and maps lie straight on the wall, never on a second sheet of paper',async pg=>{
 const paper=()=>pg.evaluate(()=>{const top=[...document.querySelectorAll('.sheet')].pop()||document.body,bg=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),c=document.createElement('i');c.style.background=bg;top.append(c);const p=getComputedStyle(c).backgroundColor;c.remove();
  const on=e=>{for(let x=e.parentElement;x&&x!==top;x=x.parentElement)if(getComputedStyle(x).backgroundColor===p)return true;return false};
  const l=[...top.querySelectorAll('.ph,.map')].filter(e=>e.getClientRects().length&&!e.closest('.month'));return[l.length>0,l.filter(on).length]});
 await go(pg,'Album');eq(await paper(),[true,0],'Album');await find(pg).fill('drawings');eq(await paper(),[true,0],'search');await btn(pg,'Clear search').click();
 await pg.evaluate("openDate('m1')");eq(await paper(),[true,0],'a date');await pg.evaluate("closeAll();openIdea(S.ideas.find(i=>i.loc).id)");eq(await paper(),[true,0],'an idea')},{fx:rich});
test('R33','Settings is one sheet, and only its parts have a line between them',async pg=>{
 await pg.evaluate("setTab('settings')");eq(await pg.locator('#app .card').count(),1,'sheets:');
 const line=l=>l.evaluateAll(e=>e.map(x=>parseFloat(getComputedStyle(x).borderTopWidth)+parseFloat(getComputedStyle(x).borderBottomWidth)>0));
 eq(await line(pg.locator('.set')),[false,true,true,true,true],'parts');eq(await line(pg.locator('.set .stop')),[false,false],'the two homes')},{fx:rich});
test('R34','in arrange mode the cover is named on the photo, and each photo keeps its own buttons',async pg=>{
 await pg.evaluate("openDate('m2');toggleArrange()");const c=dlg(pg).locator('.sq>div');
 const tagged=()=>c.evaluateAll(e=>e.map(x=>[/Cover/.test(x.textContent),!!x.querySelector('[aria-pressed=true]')]));eq((await tagged()).filter(x=>x[0]).length,1,'covers:');yes((await tagged()).every(x=>x[0]===x[1]),'the tag and the star disagree');
 const x=await dlg(pg).locator('.arr').evaluateAll(e=>e.slice(0,2).map(r=>[...r.children].map(b=>{const q=b.getBoundingClientRect();return[q.left,q.right]})));
 yes(x[1][0][0]-x[0][2][1]>2*(x[0][1][0]-x[0][0][1]),'a photo’s buttons are nearer the next photo’s than each other')});
test('R35','facts stand apart by a mark or a place, never by a dot',async pg=>{
 const dots=()=>pg.evaluate(()=>([...document.querySelectorAll('.sheet')].pop()||document.body).innerText.split('\n').filter(l=>l.includes(' · ')));
 await pg.evaluate("openIdea(S.ideas.find(i=>i.when&&i.when>'2026-12-24').id)");eq(await dots(),[],'an idea');eq(await dlg(pg).locator('.facts svg').count(),2,'marks:');
 await pg.evaluate("closeAll();openDateForm('')");await pg.evaluate(()=>{homePlaces()[0]&&0;document.getElementById('loc-q').value='a';locSuggest()});yes(await dlg(pg).getByText('been here').first().isVisible(),'no known places');eq(await dots(),[],'the places')},{fx:f=>{rich(f);f.dates.forEach(d=>(d.locs||[]).forEach(l=>l.addr='1 Sample St'));return f}});
test('R22','the hint in the search field fits on a small phone',async pg=>{
 await go(pg);const [need,room]=await find(pg).evaluate(e=>{const s=getComputedStyle(e),c=document.createElement('canvas').getContext('2d');c.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;return[c.measureText(e.placeholder).width,e.offsetWidth-['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((n,k)=>n+parseFloat(s[k]),0)]});yes(need<=room,`needs ${need}, has ${room}`)},{vp:{width:360,height:640}});
test('R23','the month button is never blank, even when the first date arrives under an open sheet',async pg=>{
 await go(pg);await pg.evaluate(()=>openCollForm());await hers(pg,"S.dates=[{id:'zz',title:'Our first',day:'2026-12-24',locs:[],refl:{A:'',B:''},created:9e12,trash:null}]");await btn(pg,'Cancel').click();
 yes(/Dec 2026/.test(await jump(pg).innerText()),'says '+await jump(pg).innerText())},{fx:f=>{f.dates=[];return f}});
test('R20','a search result opens, and the search is still there when you come back',async pg=>{
 await go(pg);await find(pg).fill('clay');await btn(pg,/Clay night at MudFire/).click();await btn(pg,'Back').click();eq(await find(pg).inputValue(),'clay');yes(await btn(pg,/Clay night at MudFire/).isVisible(),'results gone')});
test('R21','a date logged on the other phone shows in the results you are looking at',async pg=>{
 await go(pg);await find(pg).fill('brand');yes(await pg.getByText('Nothing matches “brand”').isVisible(),'not searching');await hers(pg,"S.dates.unshift({id:'zz',title:'Brand new',day:'2026-12-24',locs:[],refl:{A:'',B:''},created:9e12,trash:null})");
 yes(await btn(pg,/Brand new/).isVisible(),'results are stale');yes(await find(pg).evaluate(e=>e===document.activeElement&&e.value==='brand'),'typing interrupted')});
const more=(n,o)=>`for(let i=0;i<${n};i++)S.dates.unshift({id:'zz'+i,title:'New one '+i,day:'2026-12-24',locs:[],refl:{A:'',B:''},created:9e12+i,trash:null,...${JSON.stringify(o||{})}})`;
test('R24','the search field keeps its focus after photos have been ticked',async pg=>{
 await go(pg,'Album');await btn(pg,'Select').click();const c=pg.locator('#wall [role=checkbox]');await c.nth(0).click();await c.nth(1).click();await find(pg).fill('gar');await hers(pg,more(1));
 yes(await find(pg).evaluate(e=>e===document.activeElement&&e.value==='gar'),'typing interrupted')});
test('R25','results stay where they are when the other phone adds some',async pg=>{
 await pg.evaluate(()=>{for(let i=0;i<12;i++)S.ideas.push({id:'spare'+i,title:'A spare idea '+i,category:'Other',desc:'',when:null,loc:null,notes:{A:'',B:''},created:i})});
 for(const [tab,q,add]of[['Journal','day',more(6,{title:'Day trip'})],['Ideas','a',"S.ideas.unshift({id:'zi',title:'A new idea',category:'Adventure',desc:'',when:null,loc:null,notes:{A:'',B:''},created:9e12})"]]){
  await bar(pg).getByRole('button',{name:tab}).click();await find(pg).fill(q);yes(await pg.evaluate(()=>{scrollTo(0,500);return scrollY})>200,tab+': too short to scroll');
  const at=()=>pg.evaluate(id=>{const l=[...document.querySelectorAll('#hits .cell,#hits .li')],e=id?l.find(x=>x.getAttribute('onclick')===id):l.find(x=>x.getBoundingClientRect().top>80);return[e.getAttribute('onclick'),Math.round(e.getBoundingClientRect().top)]},was&&was[0]);
  let was=null;was=await at();await hers(pg,add);eq(await at(),was,tab)}},{fx:years});
test('R26','a year stays on screen while you read it, whatever the other phone does',async pg=>{
 const says=()=>pg.locator('#here').textContent(),y=()=>pg.evaluate(()=>scrollY);
 await go(pg);await pg.evaluate(()=>scrollTo(0,700));await pg.waitForTimeout(100);const was=[await says(),await y()];yes(was[1]>300,'too short to scroll');
 await hers(pg,more(1,{day:'2027-01-01'}));eq([await says(),await y()],was,'a new year took over:');
 await pg.getByRole('button',{name:'Ideas'}).first().click();await go(pg);eq(await says(),'Jan 2027','the new year is not there next time:')},{fx:years});
test('R27','when a year loses its only date, the one beside it takes its place and keeps it',async pg=>{
 await go(pg);await pg.evaluate(()=>setYear('2024'));eq((await mems(pg)).length,1);const t=v=>`S.dates.filter(d=>d.day.startsWith('2024')).forEach(d=>d.trash=${v})`;
 await hers(pg,t("{by:'B',at:1}"));yes(/2025/.test(await pg.locator('#here').textContent()),'went to '+await pg.locator('#here').textContent());await hers(pg,t('null'));yes(/2025/.test(await pg.locator('#here').textContent()),'moved again');
 await go(pg,'Map');await jump(pg).click();await dlg(pg).getByRole('button',{name:'2024'}).click();await hers(pg,t("{by:'B',at:1}"));eq(await pg.locator('#here').textContent(),'All years')},{fx:f=>{years(f);f.dates=f.dates.filter((d,i,l)=>!d.day.startsWith('2024')||l.findIndex(x=>x.day.startsWith('2024'))===i);return f}});
test('R28','the month button names the month on screen when you come back to Dates',async pg=>{
 for(const v of['Map','Album']){await go(pg,'Dates');await jump(pg).click();await dlg(pg).getByRole('button',{name:/^Jan/}).click();yes(/Jan/.test(await pg.locator('#here').textContent()),'did not go');await go(pg,v);await go(pg,'Dates');eq(await pg.locator('#here').textContent(),'Dec 2025',v)}},{fx:f=>{years(f);f.dates=f.dates.filter(d=>d.day.startsWith('2025'));return f}});
test('R29','picking a year on the map brings its places into view, and a kind with no pins left lets go',async pg=>{
 await go(pg,'Map');await pg.waitForTimeout(400);await pg.evaluate(()=>bigMap.setView([40,-100],8,{animate:false}));await jump(pg).click();await dlg(pg).getByRole('button',{name:'2025'}).click();await pg.waitForTimeout(400);yes(await pg.evaluate(()=>bigMap.getBounds().contains([33.95,-84.55])),'still elsewhere');
 const l=pg.getByRole('combobox',{name:'Ideas on the map'});await l.selectOption('Outdoors');await l.evaluate(e=>e.blur());await hers(pg,"S.ideas=S.ideas.filter(i=>i.category!=='Outdoors')");await pg.waitForTimeout(200);eq(await l.inputValue(),'all');yes(await pg.locator('#bigmap .pin-idea').count()>0,'no ideas')},{fx:years});
test('R30','the count of ticked photos drops one the other phone deleted',async pg=>{
 await go(pg,'Album');await btn(pg,'Select').click();const c=pg.locator('#wall [role=checkbox]');await c.nth(0).click();await c.nth(1).click();await hers(pg,"{const id=document.querySelector('#wall [aria-checked=true]').dataset.id;S.photos=S.photos.filter(p=>p.id!==id)}");yes(await pg.getByText('1 selected').isVisible(),'still counts it')});
test('S1','every screen at 390: targets 44px, contrast 4.5, everything named, nothing sideways',sweep(''),{fx:rich});
test('S2','the same on a small phone (360 wide)',sweep('-360'),{fx:rich,vp:{width:360,height:640}});
test('S3','the same held sideways',sweep('-land'),{fx:rich,vp:{width:844,height:390}});
test('S4','long names never overflow',async pg=>{for(const js of["setTab('ideas')","openIdea('i1')","closeAll();setTab('journal')","openDate('m1')","openJump()","closeAll();setView('album')","openColl('c1')","closeAll();setTab('ideas');S.ideaFilter='At home';pickIdea()"]){await pg.evaluate(js);await pg.waitForTimeout(200);const r=await pg.evaluate(()=>{const W=innerWidth;return[...document.querySelectorAll('h1,h2,h3,p,button')].filter(e=>!e.matches('.sr')&&e.offsetParent!==null&&!e.closest('.leaflet-container,.sr')&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||(!e.closest('.leaflet-container')&&e.getBoundingClientRect().right>W+1)).map(e=>e.tagName+':'+e.textContent.slice(0,30))});eq(r,[],js)}},
 {fx:f=>{const t='Supercalifragilisticexpialidocious Botanical Garden Lights, the extraordinarily long';f.ideas[0].title=t;f.ideas.find(i=>i.id==='i6').title=t;f.dates[0].title=t;f.colls[0].title=t;return f}});
test('S5','with reduced motion nothing slides or fades',async pg=>{await pg.evaluate(()=>openIdea('i3'));eq(await pg.evaluate(()=>[...document.querySelectorAll('.overlay,.sheet,header,nav,#toast')].filter(e=>{const s=getComputedStyle(e);return parseFloat(s.animationDuration)>.01||parseFloat(s.transitionDuration)>.01}).length),0)},{calm:true});
test('S6','the keyboard focus is visible and Escape closes the top sheet',async pg=>{await pg.keyboard.press('Tab');yes(await pg.evaluate(()=>parseFloat(getComputedStyle(document.activeElement).outlineWidth)>=2),'no ring');await pg.evaluate(()=>openIdea('i3'));eq(await pg.getByRole('dialog').count(),1);await pg.keyboard.press('Escape');eq(await pg.getByRole('dialog').count(),0)});
(async()=>{const only=process.env.ONLY&&process.env.ONLY.split(',');const run=T.filter(t=>!only||only.includes(t.id));const br=await chromium.launch();let bad=0,i=0;const lines={};
 await Promise.all([...Array(+process.env.J||3)].map(async()=>{while(i<run.length){const t=run[i++],t0=Date.now();let c;try{c=await boot({...t.opt,br});await c.pg.evaluate(()=>document.fonts.ready);c.pg.setDefaultTimeout(2500);await Promise.race([t.f(c.pg,c.errors),new Promise((_,n)=>setTimeout(()=>n(Error('gave up after '+(t.cap||20)+'s')),(t.cap||20)*1000).unref())]);if(c.errors.length)throw Error('script errors: '+c.errors.join('|'));lines[t.id]='ok   '+t.id+' '+t.name}catch(e){bad++;lines[t.id]='FAIL '+t.id+' '+t.name+'\n     '+e.message.split('\n').slice(0,60).join('\n').replace(/Call log[\s\S]*/,'').slice(0,+process.env.LEN||900)}console.log(lines[t.id]+` (${((Date.now()-t0)/1000).toFixed(1)}s)`);if(c)await Promise.race([c.ctx.close(),new Promise(r=>setTimeout(r,2000))])}}));
 console.log(`${run.length-bad}/${run.length} passed`);process.exit(bad?1:0)})();
