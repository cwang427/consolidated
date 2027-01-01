// Opens the real index.html in a phone-sized browser on sample data, with a stand-in database that
// records every write in W. Nothing here signs in or reaches the real one.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const fx=require('./fixture.js');const APP=process.env.APP||path.join(__dirname,'../index.html');
const CACHE=path.join(__dirname,'.cache');fs.mkdirSync(CACHE,{recursive:true});   // fonts and map tiles, fetched once
async function boot(opt={}){const vp=opt.vp||{width:390,height:844};const FX=opt.fx?opt.fx(JSON.parse(JSON.stringify({...fx,b64:0}))):fx;
 const br=opt.br||await chromium.launch();
 const ctx=await br.newContext({viewport:vp,reducedMotion:opt.calm?'reduce':'no-preference',deviceScaleFactor:2,isMobile:true,hasTouch:true,timezoneId:'America/New_York'});
 const pg=await ctx.newPage();
 await pg.clock.install({time:new Date('2026-12-24T10:00:00-05:00')});
 const errors=[];pg.on('pageerror',e=>errors.push(e.message));
 const nm=path.join(__dirname,'node_modules');
 await ctx.route('**/*',async r=>{const u=r.request().url();
  if(u.startsWith('file:')||u.startsWith('data:')||u.startsWith('blob:'))return r.continue();
  if(u.includes('leaflet.min.css'))return r.fulfill({contentType:'text/css',body:fs.readFileSync(nm+'/leaflet/dist/leaflet.css')});
  if(u.includes('leaflet.min.js'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(nm+'/leaflet/dist/leaflet.js')});
  const m=u.match(/firebase-(app|firestore|auth)-compat\.js/);if(m)return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(`${nm}/firebase/firebase-${m[1]}-compat.js`)});
  if(u.includes('fonts.googleapis.com')||u.includes('fonts.gstatic.com')){
    const f=path.join(CACHE,require('crypto').createHash('md5').update(u).digest('hex'));
    if(!fs.existsSync(f))require('child_process').execFileSync('curl',['-sS','-A','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36','-o',f,u]);
    return r.fulfill({contentType:u.includes('googleapis')?'text/css':'font/woff2',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(f)});}
  if(u.includes('tile.openstreetmap.org')){const f=path.join(CACHE,u.split('.org/')[1].replace(/\//g,'_'));
    if(!fs.existsSync(f))await new Promise(k=>require('child_process').execFile('curl',['-sSf','-A','consolidated-tests/1.0','-o',f,u],k));
    return fs.existsSync(f)?r.fulfill({contentType:'image/png',body:fs.readFileSync(f)}):r.abort();}
  return r.abort();});
 await pg.goto('file://'+(opt.app||APP));await pg.waitForTimeout(80);
 await pg.evaluate(()=>{render()});
 const ph=FX.photos.map(p=>({...p,data:fx.b64(p.f)}));
 await pg.evaluate(async({fx,ph})=>{
   // the samples are small, so a full-size copy is the same picture enlarged
   const big=async d=>{const i=new Image();i.src=d;await i.decode();const c=document.createElement('canvas');c.width=i.width*2.5;c.height=i.height*2.5;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.6)};
   S.photos=[];for(const p of ph){const{data,f,...r}=p;S.photos.push({...r,thumb:data});p.data=await big(data);cacheFull(p.fullId,p.data)}
   Object.assign(S,{authKnown:true,user:{email:'you@example.com'},ready:true,me:'A',settings:fx.settings,ideas:fx.ideas,dates:fx.dates,colls:fx.colls,goals:fx.goals});
   window.subscribe=()=>{};
   // stand-in database: records every write, serves full-size photos from the sample set
   window.W=[];let n=0;const F=Object.fromEntries(ph.map(p=>[p.fullId,p.data]));window.FULLS=F;
   const ser=v=>v&&v._delegate&&v._delegate._methodName?'<'+v._delegate._methodName+'>':Array.isArray(v)?v.map(ser):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,ser(x)])):v;
   const ref=(c,id)=>({c,id,set:async(d,o)=>{W.push(['set',c,id,ser(d),o||null])},update:async d=>{W.push(['update',c,id,ser(d)])},delete:async()=>{W.push(['delete',c,id])},
     get:async()=>({exists:true,data:()=>c==='photoFulls'&&F[id]?{data:F[id]}:c==='dates'&&S.dates.find(x=>x.id===id)||{}})});
   db={collection:c=>({doc:id=>ref(c,id||'auto'+(++n)),add:async d=>{const id='new'+(++n);W.push(['add',c,ser(d)]);return ref(c,id)}}),
     batch:()=>{const q=[];return{set:(r,d,o)=>q.push(['set',r.c,r.id,ser(d),o||null]),delete:r=>q.push(['delete',r.c,r.id]),commit:async()=>{W.push(...q)}}}};
   render();if(typeof initCalMonth==='function')initCalMonth();render();
 },{fx:{settings:FX.settings,ideas:FX.ideas,dates:FX.dates,colls:FX.colls,goals:FX.goals},ph});
 await pg.evaluate(()=>document.fonts.ready);await pg.waitForTimeout(150);
 return {br,ctx,pg,errors};
}
module.exports={boot,fx};
