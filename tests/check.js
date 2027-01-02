// Checks the data, then sings everything through the real engine. Run: node tests/check.js
const fs=require('fs'),path=require('path'),vm=require('vm'),os=require('os');
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const box=vm.createContext({console,TextEncoder,TextDecoder,WebAssembly});
vm.runInContext(read('js/data.js')+read('js/worker.js')+';globalThis.all={TUNES,SINGERS,PARTS,BEATS,RHYTHMS,MOODS,GRID,EXAMPLES,FIRST_TUNE,cleanTune,buildTune,choirWorker}',box);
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
  const M=vm.runInNewContext(read('js/moves.js')+';MOVES'),style=new Set();
  for(const k of[...Object.keys(A.SINGERS),'cat','elephant','plain']){
    want(M[k],`${k}: no moves in js/moves.js`);if(!M[k])continue;
    // small enough to stay in its place on stage, and never jumping between one frame and the next
    for(const[what,f]of[['idle',t=>M[k].idle(t)],['singing',t=>M[k].sing(t,.5+.5*Math.sin(t*3),t*1.9)]]){let was=f(0),ok=true,smooth=true;
      for(let t=0;t<30;t+=1/60){const p=f(t);ok&&=p.length===5&&p.every(Number.isFinite)&&Math.abs(p[0])<40&&Math.abs(p[1])<50&&Math.abs(p[2])<.15&&p[3]>.9&&p[3]<1.1&&p[4]>.9&&p[4]<1.1;smooth&&=Math.abs(p[0]-was[0])<6&&Math.abs(p[1]-was[1])<9&&Math.abs(p[2]-was[2])<.03;was=p}
      want(ok,`${k}: ${what} moves too far`);want(smooth,`${k}: ${what} jumps`)}
    style.add(String(M[k].idle)+M[k].sing)}
  want(style.size===Object.keys(A.SINGERS).length+3,'two creatures move exactly alike');
  // the sky: same dice every time, so only the voices differ
  const Sky=vm.runInNewContext(read('js/sky.js')+';Sky');
  // each voice moves to a new note every half second, all together
  const fly=(name,voices,secs=14)=>{const s=Sky.make();Sky.tune(s,name);let n=7,most=0,fine=true;const rand=()=>(n=n*16807%2147483647)/2147483647,all=[];
    for(let t=0;t<secs;t+=1/60){const up=[1,9/8,5/4,9/8][Math.floor(t*2)%4];for(const d of Sky.step(s,voices.map(v=>({...v,at:t/10%1,hz:v.hz*up,amp:.55+.35*Math.sin(t*4+v.key)})),1000,600,420,1/60,rand)){fine&&=[d.x,d.y,d.a,d.l,d.w,...d.c].every(Number.isFinite);all.push(d)}most=Math.max(most,s.forms.length/Sky.MOST.forms,s.drops.length/Sky.MOST.drops,s.wind.length/Sky.MOST.wind)}return{all,most,fine}};
  const voice=(key,id,part,x,hz,c)=>({key,id,part,x,y:380,hz,pal:{light:c,base:c,odd:[0,255,0]}}),RED=[255,0,0],BLUE=[0,0,255];
  const hands=Object.keys(A.SINGERS);for(const k of[...hands,'cat','elephant'])want(Sky.FORMS[Sky.HANDS[k]?.[0]],`${k}: no brush or form in js/sky.js`);
  for(const[k,form]of Object.entries(Sky.FORMS))for(const turn of[0,.5,1])for(let i=0;i<170;i++)if(!form(i,8,{turn,spin:-1,count:3}).every(Number.isFinite)){bad.push(`the ${k} form breaks at dab ${i}`);break}
  const full=fly('full',Array.from({length:8},(_,i)=>voice(i,hands[i%7],i===7?'beat':'lead',100+i*110,i===7?0:150+i*60,RED)),20);
  want(full.fine&&full.all.length>2000,'the sky paints nothing, or nonsense');want(full.most<=1,'the sky holds too much paint');
  const cells=new Set(full.all.map(d=>Math.floor(d.x/100)+','+Math.floor(d.y/100)));want(cells.size>=54,`the painting only reaches ${cells.size} of 60 parts of the picture`);
  const pair=(hz,name='pair')=>fly(name,[voice(1,'ada','lead',350,220,RED),voice(2,'theo','low',650,hz,BLUE)]).all,trail=d=>d.slice(0,300).map(q=>Math.round(q.x)+','+Math.round(q.y)).join();
  const tone=(d,c)=>{const m=d.filter(q=>q.key===1);return m.reduce((a,q)=>a+(q.c[c]>200),0)/m.length};
  want(tone(pair(330),2)>tone(pair(233),2)*1.5,'notes in harmony do not trade colours more than clashing ones');want(tone(pair(233),1)>tone(pair(330),1)*1.5,'clashing notes do not look different');
  want(trail(pair(330))!==trail(pair(330,'another song')),'two songs paint the same sky');want(trail(pair(330))===trail(pair(330)),'the same song grows a different picture');
  const high=hz=>{const d=fly('one',[voice(1,'ada','lead',500,hz,RED)]).all.filter(q=>q.key===1);return d.reduce((a,q)=>a+q.y,0)/d.length};want(high(700)<high(180)-60,'high notes do not climb');
  // humming: made-up voices, out of tune, late, low and wobbly, with a breath in the middle
  const Hum=vm.runInNewContext(read('js/hum.js')+';Hum'),SONG=[[67,0,-1,0,64,0,-1,67,72,0,0,0,-1,0,0,0],[65,0,64,0,62,0,62,0,60,0,0,0,0,0,-1,0]];
  const spread=(l,n=-1)=>l.flatMap(x=>x.flatMap(v=>{n=v||n;return x.length>16?[n]:[n,n]})).join();
  const hum=(bpm,shift,late,wobble,song=SONG)=>{const sr=48000,step=30/bpm/(song[0].length/16),cells=song.flat(),x=new Float32Array(Math.ceil((cells.length*step+.3)*sr));let ph=0,amp=0,f=200,now=-1;
    for(let i=0;i<x.length;i++){const s=(i/sr-late)/step,k=Math.floor(s);if(s>=0&&k<cells.length&&cells[k])now=cells[k];const end=cells[k+1]&&s-k>.86;amp+=((now>0&&s>=0&&s<cells.length?(end?.1:1):0)-amp)*.0012;if(now>0)f+=(440*2**((now+shift-69)/12)-f)*.0008;ph+=f*2**(wobble*Math.sin(i/sr*34)/12)/sr;for(let h=1;h<5;h++)x[i]+=Math.sin(2*Math.PI*ph*h)/h*.12*amp}
    const frames=[];for(let t=0;(t*sr|0)+2048<x.length;t+=.021){const at=t*sr|0;frames.push({...Hum.pitch(x.subarray(at,at+2048),sr),t:t+1024/sr})}return Hum.lines(frames,bpm,2)};
  for(const[name,...o]of[['a low voice',104,-19,.08,.2],['an off-key voice',85,-4.6,.05,.2],['a late, wobbly voice',125,3,.14,.5]]){const got=hum(...o);want(got&&spread(got.lines)===spread(SONG),`humming: ${name} was heard as ${JSON.stringify(got)}`)}
  want(Hum.lines(Array.from({length:300},(_,i)=>({t:i*.02,...Hum.pitch(new Float32Array(2048),48000)})),104,2)===null,'humming: hears a tune in silence');
  // sharps, quarter beats and the key it was hummed in all survive
  const FINE=[[60,0,0,0,64,0,0,67,0,0,66,0,67,0,0,0,69,0,0,0,68,0,0,0,69,0,0,0,67,0,0,0],[65,0,0,0,64,0,0,0,62,0,0,64,0,0,62,0,60,0,0,0,0,0,0,0,0,0,0,0,-1,0,0,0]],f=hum(85,-9,.07,.2,FINE);
  want(f&&spread(f.lines)===spread(FINE)&&f.up===3,`humming: sharps or quarter beats were lost: ${JSON.stringify(f)}`);
  const joy=[[64,0,64,0,65,0,67,0,67,0,65,0,64,0,62,0],[60,0,60,0,62,0,64,0,64,0,0,62,62,0,0,0]],heard=hum(104,-12,.08,.2,joy);want(heard&&spread(heard.lines)===spread(joy)&&!heard.up,`humming: Ode to Joy lost its home key: ${JSON.stringify(heard)}`);
  const kept=A.cleanTune({lines:FINE,up:3});want(JSON.stringify(kept)===JSON.stringify({lines:FINE,up:3})&&A.cleanTune({lines:SONG,up:99}).up===undefined,'cleanTune spoils a hummed tune');
  const real=A.buildTune(kept);want(real.phrases.every(p=>sum(p,n=>n[1])===8)&&real.phrases[0][0][0]===63&&real.chords.at(-1)[0]===3,'a hummed tune is not sung in its own key');
  // MIDI: nobody is named as the singer, guitars strum together, and the singer is split over two parts
  {const M=vm.runInNewContext(read('js/data.js')+read('js/hum.js')+read('js/midi.js')+';Midi',{TextDecoder}),P=(name,program,ch,notes)=>({name,program,ch,kind:'x',notes:notes.map(([t,m])=>({t,m,d:.45}))}),run=(from,to,f)=>Array.from({length:(to-from)*8},(_,i)=>[from*4+i/2,f(i)]).filter(n=>n[1]);
    const strum=k=>run(0,24,i=>k+[0,3,5,2][i>>4&3]),verse=[...run(0,8,i=>i%8<7&&i%8!==5&&59),...run(16,20,i=>i%8<7&&i%8!==5&&59)],chorus=[...run(8,16,i=>i%8<7&&71-i%2),...run(20,24,i=>i%8<7&&71-i%2)];
    const r=M.rank({meter:[4,4],bpm:[],words:[],parts:[P('Dist. Guitar',30,3,strum(59)),P('Gtr 2',27,0,strum(56)),P('Harpsichord',6,6,verse),P('Piano',3,7,chorus)]});
    want(r[0].part.name==='Piano + Harpsichord'&&r[0].tune.length===verse.length+chorus.length,'a singer split over two parts was not joined: '+r[0].part.name);want(r[1].part.name==='Piano','a strumming guitar was taken for the singer: '+r[1].part.name);want(M.hook(r[0].tune,4,32)===8,'the split song\'s chorus was not found');const q=M.cut({meter:[4,4],bpm:[],words:[],parts:[P('x',0,0,chorus)]},r[0].tune,32,4);want(q.pickup===0,'the end of a verse was taken for a lead-in');want(q.sound==='na','fast notes that barely move should be sung na')}
  // MIDI: a pretend pop song, as separate tracks and all in one
  const Midi=vm.runInNewContext(read('js/data.js')+read('js/hum.js')+read('js/midi.js')+';Midi',{TextDecoder}),pretend=require('./pretend-midi.js');let hit;
  for(const[k,one,late]of[['MIDI',false,0],['one-track MIDI',true,0],['a MIDI file that starts late and off the beat',false,10402.667]]){const s=Midi.read(Uint8Array.from(pretend(one,late)).buffer),[best]=Midi.rank(s);
    want(s.parts.length===3&&best.part.ch===3&&best.tune.length===54,`${k}: the melody was not found`);const at=Midi.hook(best.tune,Midi.bar(s),16);want(at===4||at===12,`${k}: the chorus was guessed at bar ${at+1}`);
    hit=Midi.cut(s,best.tune,16,2);want(hit.sound==='la','a flowing tune should be sung la');const own=A.buildTune(A.cleanTune(hit)),at2=[];let b=0;for(const[m,d]of own.phrases.flat()){if(m)at2.push(b+':'+m%12);b+=d}
    want(b===16&&at2.join()==='0:7,0.75:7,1.5:10,2:9,3:7,4:5,5:2,6:4,6.5:5,8:7,8.75:7,9.5:10,10:0,11:10,12:9,14:7',`${k}: the chorus came out as ${at2}`);
    want(own.bpm===120&&own.chords.map(c=>c[0]+c[1]).join()==='7m,3M,10M,5M',`${k}: wrong speed or chords: ${own.bpm} ${own.chords.map(c=>c[0]+c[1])}`);want(late||/^moon muddy moon/.test(hit.words)&&hit.words.split('\n').length===2,`${k}: wrong words: ${hit.words}`)}
  // a run of quick notes before the bar is a pickup, and the chords wait for it
  const up=A.buildTune(A.cleanTune({lines:[[60,62,64,0,...Array(12).fill(0)]],pickup:1,chords:[[0,'M'],[5,'M'],[7,'M'],[7,'M']]}));want(up.pickup===1&&up.chords.map(c=>c.join('')).join()==='7M1,0M2,5M2,7M3',`pickups upset the chords: ${up.chords.join('|')}`);
  const raw=pretend();for(let i=0;i<400;i++){const c=Uint8Array.from(raw.subarray(0,i%2?raw.length:30+i*7%raw.length));if(i%2)for(let k=0;k<6;k++)c[14+(i*7919+k*104729)%(c.length-14)]=(i*31+k*77)%256;
    try{const s=Midi.read(c.buffer);for(const r of Midi.rank(s).slice(0,1)){const q=Midi.cut(s,r.tune,Midi.hook(r.tune,Midi.bar(s),16)*Midi.bar(s),2);if(q)A.buildTune(A.cleanTune(q))}}catch(e){if(e.constructor.name!=='RangeError'&&!/MIDI|notes in this/.test(e.message)){bad.push('damaged MIDI file: '+e.stack.slice(0,200));break}}}
  const rests=A.buildTune({lines:SONG});want(rests.phrases[0].some(n=>n[0]===0)&&rests.phrases.every(p=>sum(p,n=>n[1])===8),'rests break the beat count');
  const jobs=[];
  const LATE={lines:[[-1,0,0,0,67,0,0,0,-1,0,0,0,64,0,-1,0],[-1,...Array(15).fill(0)],[60,0,0,0,62,0,0,0,64,0,0,0,-1,0,0,0]]};
  for(const[k,c]of Object.entries({rests:{lines:SONG},'a hummed tune':kept,'a MIDI tune':A.cleanTune(hit),'a silent line':LATE,'nothing but silence':{lines:[Array(16).fill(-1)]}}))for(const part of['lead','high','bass','echo','say','ooh'])for(const text of['la la la','these are quite a few more words than there are any notes for\nso they have to share']){const t=A.buildTune(A.cleanTune(c));jobs.push([`${k}, ${part}`,{part,tune:t,bpm:104,text,voice:A.SINGERS[A.PARTS[part][1]],seat:0}])}
  for(const bar of [3,4]){
    const tune=Object.values(tunes).find(t=>t.bar===bar);
    A.BEATS[bar].forEach((beat,i)=>{
      const name=A.RHYTHMS[i].name+' in '+bar;
      want(beat.length===4*bar&&beat.every(x=>['.','B','Pf','K','t','tss'].includes(x)),name+': invalid beat pattern');
      jobs.push([name,{part:'beat',voice:A.SINGERS.bruno,tune,bpm:tune.bpm,beat}]);
    });
  }
  for(const[k,t]of Object.entries(tunes))for(const p in A.PARTS)jobs.push([`${k}, ${p}`,{part:p,tune:t,bpm:t.bpm,text:t.words||'we made this tune ourselves\nand now it is stuck in your head',voice:A.SINGERS[A.PARTS[p][1]]||{},beat:(A.BEATS[t.bar]||[])[0],seat:0}]);
  for(const[k,v]of Object.entries(A.SINGERS)){
    for(const[m,{name,pitch,pace,...o}]of Object.entries(A.MOODS))jobs.push([`${k} says it, ${m}`,{part:'say',once:1,bpm:100,text:'hello there my friend',pace,voice:{...v,...o,say:v.say*pitch}}]);
    for(const text of['la','ah','ooh','doo','wow'])for(const i of[0,12])jobs.push([`${k} live, ${text} ${i}`,{part:'note',once:1,bpm:80,text,midi:60+i+12*Math.round((v.mid-66)/12),voice:v}])}
  for(const x of A.EXAMPLES){
    let s;try{s=x.link?JSON.parse(Buffer.from(x.link.split('#song=')[1],'base64url')):x.song}catch{}
    const t=s&&(s.tune==='mine'?A.cleanTune(s.custom)&&A.buildTune(s.custom):A.TUNES[s.tune]);
    if(!t||!s.singers?.length){bad.push(`example "${x.name}": the song could not be read`);continue}
    want(s.text.length<=260,`example "${x.name}": more than 260 letters`);want([undefined,.82,1,1.2].includes(s.speed),`example "${x.name}": speed must be 0.82, 1 or 1.2`);want(!s.talk?.mood||A.MOODS[s.talk.mood],`example "${x.name}": no such mood`);
    want(!x.open||read('index.html').includes(`id="${x.open[0]}"`),`example "${x.name}": nothing on the page is called ${x.open?.[0]}`);
    for(const v of s.singers){const wild=/^(cat|elephant)$/.test(v.part);if(!A.PARTS[v.part]||!wild&&!A.SINGERS[v.who]){bad.push(`example "${x.name}": unknown part or singer ${v.part} ${v.who}`);continue}
      want((v.own||'').length<=160,`example "${x.name}": a singer has more than 160 letters`);
      jobs.push([`example "${x.name}", ${v.part}`,{part:v.part,tune:t,bpm:Math.round(t.bpm*(s.speed||1)),text:v.own||s.text,voice:wild?{}:A.SINGERS[v.who],beat:A.BEATS[t.bar][v.beat??s.beat??0],seat:0}])}}
  // PART=2/3 runs the second third, so GitHub can share the work between machines
  const[part,of]=(process.env.PART||'1/1').split('/').map(Number);jobs.splice(0,jobs.length,...jobs.filter((_,i)=>i%of===part-1));
  const total=jobs.length,n=Math.max(1,Math.min(6,Math.floor(os.cpus().length*(process.env.CI?.5:.75/of))));let open=n;
  const wasm=new WebAssembly.Module(fs.readFileSync(path.join(root,'chimera.wasm')));
  for(let i=0;i<n;i++){const w=new Worker(__filename,{workerData:wasm}),next=()=>{const j=jobs.shift();j?w.postMessage(j):w.terminate()};
    w.on('message',m=>{if(m)bad.push(m);next()});w.on('error',e=>{bad.push(String(e));process.exitCode=1});
    w.on('exit',()=>{if(--open)return;if(jobs.length)bad.push(`${jobs.length} checks never ran`);console.log(bad.length?`${bad.length} problems:\n`+bad.join('\n'):`All good: ${total} performances sung.`);process.exitCode=bad.length?1:0})}
}else{
  const run=A.choirWorker(),up=run({boot:1,wasm:workerData,words:read('words.txt')});
  up.then(()=>parentPort.postMessage(''));
  parentPort.on('message',async([name,job])=>{let m='';try{const r=await run({job});let pk=0,nan=0;for(const v of r.pcm){if(!Number.isFinite(v))nan++;pk=Math.max(pk,Math.abs(v))}if(nan)m=`${name}: broken sound`;else if(pk<.05)m=`${name}: silent`}catch(e){m=`${name}: ${e.message}`}parentPort.postMessage(m)});
}
