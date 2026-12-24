const {boot}=require('./boot.js');
let bad=0;const ok=(n,c,d='')=>{console.log((c?'ok   ':'FAIL ')+n+(c?'':'  '+d));if(!c)bad++};
(async()=>{const {br,pg,errors}=await boot();
 const pins=root=>pg.evaluate(root=>[...document.querySelectorAll(root+' .pin-home')].map(e=>{const b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),m=e.parentElement.getBoundingClientRect();
   return{name:e.textContent,fits:t.left>=b.left&&t.right<=b.right,off:Math.abs((b.left+b.right)/2-m.left)}}),root);
 await pg.evaluate(()=>{setTab('journal');openDate('m2')});await pg.waitForSelector('#datemap .pin-home',{timeout:5000});
 let p=await pins('#datemap');ok('home label box surrounds its name on a memory map (2 homes)',p.length===2&&p.every(x=>x.fits),JSON.stringify(p));
 ok('home label stays centred on its spot',p.every(x=>x.off<1),JSON.stringify(p));
 await pg.evaluate(()=>{closeAll();setTab('journal');setView('map')});await pg.waitForSelector('#app .pin-home',{timeout:5000});
 await pg.evaluate(()=>bigMap.setView(bigMap.getCenter(),12,{animate:false}));   // close enough for both names to show
 ok('both home names show once there is room',await pg.evaluate(()=>[...document.querySelectorAll('#app .pin-home b')].every(e=>e.offsetWidth>30)));
 p=await pins('#app');ok('home label box surrounds its name on the Map tab (2 homes)',p.length===2&&p.every(x=>x.fits),JSON.stringify(p));
 await pg.evaluate(()=>{setTab('ideas');openViewer('m2',0)});await pg.waitForFunction(()=>{const i=document.querySelector('#viewer img');return i&&i.complete&&i.naturalWidth>400},null,{timeout:5000});
 let a,prev;for(let n=0;n<40;n++){prev=a;a=await pg.screenshot();if(prev&&a.equals(prev))break;if(n===39)throw Error('viewer never settled on its full photo')}
 await pg.evaluate(()=>{document.querySelector('#app').style.visibility='hidden'});const b=await pg.screenshot();
 ok('nothing behind the photo viewer shows through',a.equals(b),'screenshot changes when the page behind is hidden');
 ok('no script errors',!errors.length,errors.join('|'));
 await br.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0)})();
