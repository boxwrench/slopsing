// Checks the data, then sings everything through the real engine. Run: node tests/check.js
const fs=require('fs'),path=require('path'),vm=require('vm'),os=require('os');
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const box=vm.createContext({console,TextEncoder,TextDecoder,WebAssembly});
vm.runInContext(read('js/data.js')+read('js/worker.js')+';globalThis.all={TUNES,SINGERS,PARTS,BEATS,MOODS,GRID,FIRST_TUNE,cleanTune,buildTune,choirWorker}',box);
const A=box.all,sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);

if(isMainThread){
  const bad=[],want=(ok,msg)=>{if(!ok)bad.push(msg)},looks=read('js/creatures.js');
  const home={lines:[[0,0,0,67,0,0,0,0,69,0,0,0,0,0,0,72],Array(16).fill(0),...A.FIRST_TUNE().lines]};
  const tunes={...A.TUNES,'home-made':A.buildTune(A.FIRST_TUNE()),'home-made, odd':A.buildTune(A.cleanTune(home))};
  for(const[k,t]of Object.entries(tunes)){
    const n=sum(t.phrases,p=>sum(p,q=>q[1])),c=sum(t.chords,q=>q[2]);
    want(Math.abs(n-c)<1e-6,`${k}: notes last ${n} beats but chords last ${c}`);want(A.BEATS[t.bar],`${k}: no beat pattern for ${t.bar} beats in a bar`)}
  for(const k in A.SINGERS)want(new RegExp(`^\\s*${k}:\\{size:`,'m').test(looks),`${k}: no painting in js/creatures.js`);
  want(A.cleanTune({lines:'x'})===null&&A.cleanTune(null)===null,'cleanTune lets junk through');
  want(A.cleanTune({lines:[['<b>',999,60]]}).lines[0].join()===[0,0,60,...Array(13).fill(0)].join(),'cleanTune lets bad notes through');
  const box2={window:{}};vm.runInNewContext(read('js/offline.js'),box2);
  for(const f of['chimera.wasm','words.txt'])want(require('zlib').gunzipSync(Buffer.from(box2.window.OFFLINE[f],'base64')).equals(fs.readFileSync(path.join(root,f))),`js/offline.js has an old ${f}: run node tests/pack-offline.js`);
  const jobs=[];
  for(const[k,t]of Object.entries(tunes))for(const p in A.PARTS)jobs.push([`${k}, ${p}`,{part:p,tune:t,bpm:t.bpm,text:t.words||'we made this tune ourselves\nand now it is stuck in your head',voice:A.SINGERS[A.PARTS[p][1]]||{},beat:(A.BEATS[t.bar]||[])[0],seat:0}]);
  for(const[k,v]of Object.entries(A.SINGERS)){
    for(const[m,{name,pitch,pace,...o}]of Object.entries(A.MOODS))jobs.push([`${k} says it, ${m}`,{part:'say',once:1,bpm:100,text:'hello there my friend',pace,voice:{...v,...o,say:v.say*pitch}}]);
    for(const text of['la','ah','ooh','doo','wow'])for(const i of[0,12])jobs.push([`${k} live, ${text} ${i}`,{part:'note',once:1,bpm:80,text,midi:60+i+12*Math.round((v.mid-66)/12),voice:v}])}
  const total=jobs.length,n=Math.max(1,Math.min(6,os.cpus().length>>1));let open=n;
  const wasm=new WebAssembly.Module(fs.readFileSync(path.join(root,'chimera.wasm')));
  for(let i=0;i<n;i++){const w=new Worker(__filename,{workerData:wasm}),next=()=>{const j=jobs.shift();j?w.postMessage(j):w.terminate()};
    w.on('message',m=>{if(m)bad.push(m);next()});w.on('error',e=>{bad.push(String(e));process.exitCode=1});
    w.on('exit',()=>{if(--open)return;if(jobs.length)bad.push(`${jobs.length} checks never ran`);console.log(bad.length?`${bad.length} problems:\n`+bad.join('\n'):`All good: ${total} performances sung.`);process.exitCode=bad.length?1:0})}
}else{
  const run=A.choirWorker(),up=run({boot:1,wasm:workerData,words:read('words.txt')});
  up.then(()=>parentPort.postMessage(''));
  parentPort.on('message',async([name,job])=>{let m='';try{const r=await run({job});let pk=0,nan=0;for(const v of r.pcm){if(!Number.isFinite(v))nan++;pk=Math.max(pk,Math.abs(v))}if(nan)m=`${name}: broken sound`;else if(pk<.05)m=`${name}: silent`}catch(e){m=`${name}: ${e.message}`}parentPort.postMessage(m)});
}
