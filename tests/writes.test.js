// Every action that saves something must write exactly what writes.json says. That file was recorded
// from the app as it was before the 2026 redesign, so a difference means the stored data would change.
// If a change is meant: UPDATE=1 node writes.test.js, then read the diff.
const {boot,fx}=require('./boot.js');const path=require('path');
const flows=[
 ['add an idea (dates typed backwards)',async(g,say)=>{openIdeaForm('');g('f-title').value='Kayaking';g('f-cat').value='Adventure';g('f-when').value='2027-05-09';g('f-until').value='2027-05-07';g('f-desc').value='- boat\n- lunch';addLoc({name:'Lake',lat:33.9,lng:-84.1,addr:'1 Lake Rd'});saveIdea('')}],
 ['edit an idea',async g=>{openIdea('i5');openIdeaForm('i5');g('f-title').value='Cloudland again';saveIdea('i5')}],
 ['edit an idea and lose a ticked line',async g=>{openIdea('i3');openIdeaForm('i3');g('f-desc').value='- Knives Out\n- Coco';saveIdea('i3')}],
 ['write an idea note',async g=>{openIdea('i3');g('nb-idea-A').value='popcorn';saveNote('idea','i3','A')}],
 ['tick a list item',async()=>{openIdea('i3');tickItem('i3',document.querySelector('#idea-body li:not(.done)'))}],
 ['mark done',async()=>{openIdea('i4');markDid('i4')}],
 ['take one off the count',async(g,say)=>{openIdea('i13');say(()=>undoDid('i13'))}],
 ['delete an idea',async(g,say)=>{openIdea('i4');say(()=>delIdea('i4'))}],
 ['log a date with two stops',async g=>{openDateForm('');g('f-title').value='Long walk';g('f-day').value='2026-12-20';addLoc({name:'Start',lat:33.75,lng:-84.39,addr:'A St'});addLoc({name:'End',lat:33.76,lng:-84.38,addr:null});saveDate('')}],
 ['log a stop at home',async g=>{openDateForm('');g('f-title').value='Home night';addLoc({name:'whatever',lat:33.76,lng:-84.35,addr:'12 Home St'});saveDate('')}],
 ['edit a date',async g=>{openDate('m2');openDateForm('m2');mvLoc(0,1);rmLoc(2);g('f-title').value='Crawl';saveDate('m2')}],
 ['write on an old memory',async g=>{openDate('m2');g('nb-date-A').value='still full';saveNote('date','m2','A')}],
 ['share a reflection',async g=>{openDate('m1');g('nb-date-A').value='cold hands';shareRefl('m1','A')}],
 ['share on an old memory',async g=>{openDate('m3');g('nb-date-A').value='mud';shareRefl('m3','A')}],
 ['trash a memory',async(g,say)=>{openDate('m5');say(()=>delDate('m5'))}],
 ['restore a memory',async()=>{S.dates.find(d=>d.id==='m5').trash={by:'B',at:1};restoreDate('m5')}],
 ['delete a memory forever',async(g,say)=>{S.dates.find(d=>d.id==='m5').trash={by:'B',at:1};say(()=>hardDeleteDate('m5'))}],
 ['refuse to delete my own trash',async(g,say)=>{S.dates.find(d=>d.id==='m5').trash={by:'A',at:1};hardDeleteDate('m5')}],
 ['pick a cover, then clear it',async()=>{openDate('m2');const p=photosOf('m2')[2];setCover('m2',p.id);setCover('m2',p.id)}],
 ['reorder photos',async()=>{openDate('m2');movePhoto('m2',0,1)}],
 ['delete two photos of a memory',async(g,say)=>{openDate('m2');selStart('m2');photosOf('m2').slice(1,3).forEach(p=>SEL.ids.add(p.id));say(()=>selDelete())}],
 ['new collection',async g=>{openCollForm('');g('f-title').value='Set';g('f-desc').value='all of them';saveColl('')}],
 ['edit a collection',async g=>{openColl('c1');openCollForm('c1');g('f-title').value='Dream';saveColl('c1')}],
 ['delete a collection',async(g,say)=>{openColl('c1');say(()=>delColl('c1'))}],
 ['add loose photos to a collection',async()=>{openColl('c1');openCollPick('c1');photosOf(ALBUM).slice(0,2).forEach(p=>pickSel.add(p.id));collPickSave('c1')}],
 ['move a photo to a collection',async()=>{openMoveSheet([photosOf(ALBUM)[0].id],ALBUM);moveDo('c1')}],
 ['move a photo to a new collection',async(g,say)=>{openMoveSheet([photosOf(ALBUM)[0].id],ALBUM);say(()=>moveToNew(),'Fresh')}],
 ['caption a photo',async(g,say)=>{openViewer(ALBUM,0);say(()=>vCaption(),'Low tide')}],
 ['delete a photo in the viewer',async(g,say)=>{openViewer('m3',1);say(()=>vDelete())}],
 ['rename a stop',async(g,say)=>{openDate('m3');openDateForm('m3');say(()=>renameLoc(0),'Clay place');}],
 ['save a renamed stop',async g=>{openDate('m3');openDateForm('m3');F.locs[0].name='Clay place';saveDate('m3')}],
 ['set my home',async g=>{pickHome(0);g('f-hlabel').value='New HQ';addLoc({name:'x',lat:33.7,lng:-84.3,addr:'9 New St'});saveHome()}],
 ['refuse to set my partner’s home',async()=>{pickHome(1)}],
 ['import the starter list',async()=>{importSeed()}],
 ['add a goal you do once',async g=>{openGoalForm('',2026);g('f-title').value='Learn to salsa';saveGoal('')}],
 ['add an every-month goal',async g=>{openGoalForm('',2026);g('f-title').value='Cook something new';goalKind('monthly');saveGoal('')}],
 ['add a list goal',async g=>{openGoalForm('',2026);g('f-title').value='Films';goalKind('list');g('f-items').value='- Coco\nFlipped';saveGoal('')}],
 ['change a goal’s number',async g=>{openGoalForm('g2');g('f-target').value='15';saveGoal('g2')}],
 ['mark a goal done',async()=>{S.goals[0].ticks={};openGoal('g1');tickGoal('g1','done')}],
 ['untick a month',async()=>{openGoal('g3');tickGoal('g3','2')}],
 ['add to a goal',async(g,say)=>{openGoal('g5');say(()=>addToGoal('g5'),'250')}],
 ['undo the last add',async()=>{openGoal('g5');undoAdd('g5')}],
 ['back up',async()=>{await makeBackup();const b=JSON.parse(await backupFile.text());delete b.exported;delete b.build;b.photos=b.photos.map(p=>[p.id,p.dateId,p.order]);b.photoFulls=Object.keys(b.photoFulls);W.push(['backup',b])}],
];
const run=async app=>{const {br,pg,errors}=await boot({app});const out={};
 await pg.evaluate(()=>{window.__state=JSON.stringify([S.ideas,S.dates,S.photos,S.colls,S.settings,S.goals])});
 for(const[name,f]of flows){
  await pg.evaluate(async f=>{
    closeAll();if($('viewer'))closeViewer();[S.ideas,S.dates,S.photos,S.colls,S.settings,S.goals]=JSON.parse(__state);S.places={};S.tab='ideas';W.length=0;render();
    const say=(go,val)=>{window.confirm=()=>true;window.prompt=()=>val;go();
      const a=document.querySelector('.ask');if(a){const i=a.querySelector('input');if(i)i.value=val;a.querySelector('[data-yes]').click()}};
    await eval('('+f+')')($,say);await new Promise(r=>setTimeout(r,60));
    // a rename can ask twice
    const a=document.querySelector('.ask');if(a)a.querySelector('[data-yes]').click();await new Promise(r=>setTimeout(r,20));
  },f.toString()).catch(e=>errors.push(name+': '+e.message.slice(0,200)));
  out[name]=await pg.evaluate(()=>JSON.stringify(W,(k,v)=>typeof v==='number'&&v>1.7e12?'time':v));
 }
 await br.close();return{out,errors}};
(async()=>{const G=path.join(__dirname,'writes.json'),b=await run(process.env.APP);
 if(process.env.UPDATE){require('fs').writeFileSync(G,JSON.stringify(b.out,null,1)+'\n');console.log('writes.json updated: read its diff before you commit it');process.exit()}
 const a={out:require(G),errors:[]};
 let bad=0;for(const[n]of flows){const same=a.out[n]===b.out[n],empty=a.out[n]==='[]'&&!/refuse|rename a stop/.test(n);if(!same||empty){bad++;console.log('FAIL '+n+(empty?' (nothing expected: the test is empty)':`\n  expected ${a.out[n].slice(0,400)}\n  got      ${(b.out[n]||'').slice(0,400)}`))}}
 if(a.errors.length)console.log('old errors',a.errors);if(b.errors.length){bad++;console.log('new errors',b.errors)}
 console.log(`${flows.length-bad}/${flows.length} flows write the same data`);process.exit(bad?1:0)})();
