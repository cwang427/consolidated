// Runs everything, split across a few browsers at once; about a minute. Exits 1 if anything fails.
const {spawn}=require('child_process');const fs=require('fs');
const ids=[...fs.readFileSync(__dirname+'/ui.test.js','utf8').matchAll(/^(?:test|stays)\('([A-Z]\d+)'/gm)].map(m=>m[1]);
const slow=ids.filter(i=>/^S/.test(i)),rest=ids.filter(i=>!/^S/.test(i)),n=4,size=Math.ceil(rest.length/n);
const jobs=[...Array.from({length:n},(_,i)=>['ui.test.js',rest.slice(i*size,(i+1)*size),1]),['ui.test.js',slow,2],['writes.test.js'],['bugs.test.js']];
Promise.all(jobs.map(([f,only,j])=>new Promise(done=>{
  const p=spawn(process.execPath,[f],{cwd:__dirname,env:{...process.env,...(only?{ONLY:only.join(),J:j}:{})}});let out='';
  p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);
  p.on('close',code=>{console.log((only?`${only[0]} to ${only[only.length-1]}: `:f+': ')+out.split('\n').filter(l=>code?l:/passed|same data/.test(l)).join('\n'));done(code)});
}))).then(c=>{const bad=c.filter(Boolean).length;console.log(bad?`${bad} of ${jobs.length} groups failed`:'Everything passed');process.exit(bad?1:0)});
