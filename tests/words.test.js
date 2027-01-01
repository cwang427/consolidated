// Every word the app itself says, screen by screen, must be in words.json, so a new one can't slip in.
// Names and labels are only listed. A line that explains also needs what a reader would lose without it:
// first try a clearer name, a better place, or a mark, and write a line only when none of them can say it.
// What the couple wrote is left out, and numbers and days are blanked. Not covered: toasts, questions, errors.
const {boot,fx}=require('./boot.js');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const FILE=path.join(__dirname,'words.json');
const sample=f=>{const m1=f.dates.find(d=>d.id==='m1');m1.refl={A:'',B:'marzipan'};m1.sealed={B:1};m1.blind=true;
 const open=f.dates.find(d=>d.id==='m2');open.refl={A:'Ours',B:'Theirs'};open.sealed={A:1,B:1};open.blind=true;
 f.dates.push({id:'np',title:'Bare day',day:'2026-11-28',locs:[],refl:{A:'',B:''},created:5,trash:null,blind:true},{id:'tr',title:'Binned day',day:'2026-12-18',locs:[],refl:{A:'',B:''},created:3,trash:{by:'B',at:1}},{id:'tr2',title:'Binned too',day:'2026-12-17',locs:[],refl:{A:'',B:''},created:3,trash:{by:'A',at:1}});
 f.ideas.push({id:'old',title:'Lantern parade',category:'Other',desc:'',when:'2026-10-03',until:null,loc:null,notes:{A:'',B:''},did:[],created:1});f.settings.homes.forEach(h=>h.addr='1 Sample St');return f};
const bare=f=>{f.goals=[];f.ideas=[];f.dates=[];f.photos=[];f.colls=[];return f};
const FULL={ideas:"setTab('ideas')",'a search with nothing found':"find('zzz')",'a pick':"clearSearch();pickIdea()",'an idea':"closeAll();openIdea('i3')",'an idea with a place':"closeAll();openIdea(S.ideas.find(i=>i.loc).id)",'an idea already done':"closeAll();openIdea('i13')",'an idea form':"closeAll();openIdeaForm('')",goals:"closeAll();openGoals(2026)",'a goal done':"openGoal('g1')",'a number goal':"closeAll();openGoal('g2')",'an every-month goal':"closeAll();openGoal('g3')",'a list goal':"closeAll();openGoal('g4')",'a goal form':"closeAll();openGoalForm('',2026)",'a goal form, number':"goalKind('number')",'a goal form, every month':"goalKind('monthly')",'a goal form, list':"goalKind('list')",'ten goals':"closeAll();for(let i=0;i<5;i++)S.goals.push({...S.goals[0],id:'x'+i});openGoals(2026)",
 dates:"closeAll();setTab('journal');setView('dates')",months:"openJump()",'a search':"closeAll();find('a')",'a date':"clearSearch();openDate('m1')",'a date both shared':"closeAll();openDate('m2')",'a date without photos':"closeAll();openDate('np')",arranging:"closeAll();openDate('m2');toggleArrange()",'a date form':"closeAll();openDateForm('')",
 album:"closeAll();setView('album')",selecting:"selStart(ALBUM)",'a collection':"closeAll();openColl('c1')",'a collection form':"closeAll();openCollForm('')",'adding from the Gallery':"closeAll();openColl('c1');openCollPick('c1')",map:"closeAll();setView('map')",
 settings:"setTab('settings');S.ver=BUILD;paintVer()",'your home':"pickHome(0)",'a photo':"closeAll();openViewer('m2',0)",'signing in':"closeViewer();document.getElementById('app').innerHTML=loginScreen()",'choosing who you are':"document.getElementById('app').innerHTML=whoAmI()"};
const EMPTY={'ideas, empty':"setTab('ideas')",'goals, empty':"openGoals(2026)",'dates, empty':"closeAll();setTab('journal');setView('dates')",'album, empty':"setView('album')"};
const read=()=>{
 const own=new Set();const add=v=>typeof v==='string'&&v.split('\n').forEach(t=>{t=t.replace(/^\s*[-*•]\s*/,'').trim();if(t)own.add(t)});
 for(const x of[...S.ideas,...S.dates,...S.colls,...S.photos,...S.goals]){add(x.title);(x.items||[]).forEach(add);add(x.desc);add(x.caption);for(const l of[x.loc,...(x.locs||[])])if(l){add(l.name);add(l.addr)}Object.values(x.notes||{}).forEach(add);Object.values(x.refl||{}).forEach(add)}
 (S.settings.homes||[]).forEach(h=>{if(h){add(h.label);add(h.addr)}});add(S.user.email);
 const mine=[...own].sort((a,b)=>b.length-a.length),blank=t=>{t=t.replace(/\s+/g,' ').trim();if(own.has(t))return'';for(const o of mine)if(o.length>4)t=t.split(o).join('…');
  return t.replace(/\b(Mon|Tues?|Wed(nes)?|Thu(rs)?|Fri|Sat(ur)?|Sun)(day)?\b/g,'(day)').replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\b/g,'(month)').replace(/\d+([.,]\d+)*/g,'#')};
 const top=document.querySelector('#viewer:not([hidden])')||[...document.querySelectorAll('.overlay')].pop()||document.body,out=new Map();
 const say=(t,line)=>{t=blank(t);if(/[a-z]{2}/i.test(t.replace(/\((day|month)\)/g,'')))out.set(t,line&&t.split(' ').length>2)};
 const w=document.createTreeWalker(top,NodeFilter.SHOW_TEXT),seen=new Set();
 while(w.nextNode()){const e=w.currentNode.parentElement;if(!w.currentNode.data.trim()||!e.getClientRects().length||e.closest('script,style,.leaflet-container,.sr,[aria-hidden=true]'))continue;
  const box=e.closest('button,a,h1,h2,h3,label,p,li')||e;if(seen.has(box))continue;seen.add(box);
  if(box.matches('button,a')&&box.children.length>1&&box.querySelector('strong,.t,b'))for(const x of box.querySelectorAll('strong,.t,small,b,em'))say(x.innerText,false);
  else say(box.innerText,!box.matches('button,a,h1,h2,h3,label'))}
 top.querySelectorAll('[placeholder]').forEach(e=>e.getClientRects().length&&say(e.placeholder,true));
 top.querySelectorAll('option').forEach(e=>e.closest('select').getClientRects().length&&say(e.textContent,false));
 return[...out]};
const walk=async(br,screens,make)=>{const{pg,ctx,errors}=await boot({br,fx:make}),got={};
 await pg.evaluate(()=>{window.find=t=>{$('q').value=t;search(t)};window.checkBuild=()=>{}});
 for(const[k,js]of Object.entries(screens)){await pg.evaluate(js+';0');await pg.waitForTimeout(k==='a photo'?400:160);got[k]=await pg.evaluate(read)}
 await ctx.close();if(errors.length)throw Error(errors.join('; '));return got};
(async()=>{
 const br=await chromium.launch();const got=Object.assign({},...await Promise.all([walk(br,FULL,sample),walk(br,EMPTY,bare)]));await br.close();
 const names=new Set(),lines={};for(const[k,l]of Object.entries(got))for(const[t,line]of l)if(line)(lines[t]=lines[t]||[]).push(k);else names.add(t);
 for(const t of names)delete lines[t];
 const old=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):{names:[],lines:{}};
 if(process.env.UPDATE){fs.writeFileSync(FILE,JSON.stringify({names:[...names].sort(),lines:Object.fromEntries(Object.entries(lines).sort().map(([t,on])=>[t,{on,lost:(old.lines[t]||{}).lost||''}]))},null,1)+'\n');return console.log('words.json written: say what a reader loses beside every new line')}
 const bad=[];
 for(const t of names)if(!old.names.includes(t))bad.push(`new words: “${t}”`);
 for(const[t,on]of Object.entries(lines)){const o=old.lines[t];if(!o)bad.push(`a new line on ${on.join(', ')}: “${t}”. Can a clearer name, a better place, or a mark say it instead?`);
  else{if(!o.lost)bad.push(`“${t}” has no reason to be there`);const more=on.filter(k=>!o.on.includes(k));if(more.length)bad.push(`“${t}” is now also on ${more.join(', ')}`)}}
 for(const t of old.names)if(!names.has(t))bad.push(`gone, so take it off the list: “${t}”`);for(const t of Object.keys(old.lines))if(!lines[t])bad.push(`gone, so take it off the list: “${t}”`);
 bad.forEach(b=>console.log('FAIL '+b));console.log(bad.length?`${bad.length} differences from words.json`:`${names.size} names and ${Object.keys(lines).length} lines, all passed`);process.exit(bad.length?1:0)})();
