// Runs everything, split across a few browsers at once; about a minute. Exits 1 if anything fails.
const {spawn}=require('child_process');const fs=require('fs');
const ids=[...fs.readFileSync(__dirname+'/ui.test.js','utf8').matchAll(/^(?:test|stays)\('([A-Z]\d+)'/gm)].map(m=>m[1]);
const slow=ids.filter(i=>/^S/.test(i)),rest=ids.filter(i=>!/^S/.test(i)),n=4,size=Math.ceil(rest.length/n);
const jobs=[...Array.from({length:n},(_,i)=>['ui.test.js',rest.slice(i*size,(i+1)*size),1]),['ui.test.js',slow,2],['writes.test.js'],['words.test.js'],['bugs.test.js'],...['^saving offline','^saving (?!offline)','^(loading|keyboard|viewer)'].map(o=>['offline.test.js',[o],1])];
const one=([f,only,j])=>new Promise(done=>{
  const p=spawn(process.execPath,[f],{cwd:__dirname,env:{...process.env,...(only?{ONLY:only.join(),J:j}:{})}});let out='';
  p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);
  p.on('close',code=>{console.log((only?`${only[0]}${only[1]?' to '+only[only.length-1]:''}: `:f+': ')+out.split('\n').filter(l=>code?l:/passed|same data/.test(l)).join('\n'));done(code)});
});
// seven at a time: more than that and the machine is slow enough to fail tests that wait on a fade
let at=0,bad=0;const next=async()=>{while(at<jobs.length)if(await one(jobs[at++]))bad++};
Promise.all(Array.from({length:7},next)).then(()=>{console.log(bad?`${bad} of ${jobs.length} groups failed`:'Everything passed');process.exit(bad?1:0)});
