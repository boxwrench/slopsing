{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,say=s=>$('status').textContent=s;
const BEAST={cat:{name:'Cat'},elephant:{name:'Elephant'}};
const LOUD={lead:1,high:.55,low:.6,bass:.8,ooh:.38,bom:.6,echo:.35,say:.75,beat:1,cat:.5,elephant:.5},MAX=8;
let uid=1;
const singer=(part,who)=>({id:uid++,part,who:who||PARTS[part][1],own:'',beat:part==='beat'?0:undefined,vol:1,mute:false,solo:false});
const starter=()=>({tune:'auld',custom:null,talk:{mood:'plain',pitch:1,pace:1},speed:1,text:TUNES.auld.words,singers:[singer('lead'),singer('low'),singer('high'),singer('bass'),singer('ooh'),singer('beat')]});
// anything loaded from storage or the shelf is checked field by field
function clean(s){
  const custom=cleanTune(s?.custom),t=k=>k==='mine'&&custom||Object.hasOwn(TUNES,k)?k:'auld',near1=x=>[.75,1,1.3].includes(+x)?+x:1;if(!s||!Array.isArray(s.singers))return null;
  const list=s.singers.slice(0,MAX).filter(v=>v&&Object.hasOwn(PARTS,v.part)).map(v=>{
    const q=singer(v.part,Object.hasOwn(SINGERS,v.who)?v.who:undefined);
    if(q.part==='beat'){
      // Older songs had one shared beat for the whole choir.
      const beat=v.beat??s.beat;
      q.beat=Number.isInteger(beat)&&RHYTHMS[beat]?beat:0;
    }
    q.own=String(v.own||'').slice(0,160);
    q.vol=clamp(+v.vol||0,0,1.5);
    q.mute=!!v.mute;
    return q;
  });
  return{tune:t(s.tune),custom,talk:{mood:Object.hasOwn(MOODS,s.talk?.mood)?s.talk.mood:'plain',pitch:near1(s.talk?.pitch),pace:near1(s.talk?.pace)},speed:[.82,1,1.2].includes(+s.speed)?+s.speed:1,text:String(s.text||'').slice(0,800),singers:list};
}
// a shared song travels inside the link itself, after #song=
const toLink=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const readLink=l=>{const m=l.match(/#song=([\w-]+)/);if(!m)return null;try{return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))))}catch{return null}};
const fromLink=()=>{const c=readLink(location.hash);if(location.hash.startsWith('#song='))history.replaceState(null,'',location.pathname+location.search);return c};
let song=fromLink();if(!song)try{song=clean(JSON.parse(localStorage.getItem('creature-choir')))}catch{}song||=starter();
const keep=()=>{try{localStorage.setItem('creature-choir',JSON.stringify(song))}catch{}};
const built=new WeakMap(),T=()=>{if(song.tune!=='mine')return TUNES[song.tune];let t=built.get(song.custom);if(!t)built.set(song.custom,t=buildTune(song.custom));return t};
const sigOf=()=>song.tune+'|'+song.speed+(song.tune==='mine'?JSON.stringify(song.custom):'');
const bpm=()=>Math.round(T().bpm*song.speed),loopLen=()=>T().chords.reduce((a,c)=>a+c[2],0)*60/bpm();

/* the render farm */
const workers=[],queue=[],cache=new Map();let booted=false,bootError='';
// browsers won't let a page opened from a folder read the files beside it, so those come packed in a script
const packed=()=>window.OFFLINE?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='js/offline.js';s.onload=res;s.onerror=()=>rej(Error('js/offline.js is missing'));document.head.append(s)});
async function grab(url,report){if(location.protocol==='file:'){await packed();const b=Uint8Array.from(atob(OFFLINE[url]),c=>c.charCodeAt(0));return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).blob()}
  const r=await fetch(url);if(!r.ok)throw Error(url);const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;report(n)}return new Blob(parts)}
async function boot(){
  let a=0,b=0;const show=()=>say(`Loading the voices: ${((a+b)/1e6).toFixed(1)} MB of 5.0 MB.`);
  const[w,d]=await Promise.all([grab(ENGINE,n=>{a=n;show()}),grab('words.txt',n=>{b=n;show()})]);
  const wasm=await WebAssembly.compile(await w.arrayBuffer()),words=await d.text();
  const url=URL.createObjectURL(new Blob([`const run=(${choirWorker})();onmessage=async e=>{try{postMessage({id:e.data.id,ok:await run(e.data)})}catch(x){postMessage({id:e.data.id,err:String(x.message||x)})}}`],{type:'text/javascript'}));
  const phone=matchMedia('(pointer:coarse)').matches,n=clamp((navigator.hardwareConcurrency||4)-1,1,phone?3:5);
  await Promise.all(Array.from({length:n},()=>new Promise((res,rej)=>{const k=new Worker(url);k.onerror=e=>rej(Error(e.message||'worker'));k.onmessage=e=>{if(e.data.err)return rej(Error(e.data.err));k.onmessage=done;k.onerror=null;k.free=true;workers.push(k);res()};k.postMessage({boot:1,wasm,words})})));
  booted=true;pump();
}
function done(e){const k=e.target,j=k.job;k.free=true;k.job=null;if(e.data.err)j.rej(Error(e.data.err));else j.res(e.data.ok);pump()}
function pump(){for(const k of workers)if(k.free&&queue.length){const j=queue.shift();k.free=false;k.job=j;k.postMessage({job:j.job})}}
const moody=v=>{const{name,pitch,pace,...m}=MOODS[song.talk.mood];return{...v,...m,say:v.say*pitch*song.talk.pitch}};
const WORDLESS=/^(ooh|bom|beat|cat|elephant)$/;
function jobOf(v){const own=v.own.trim(),words=WORDLESS.test(v.part)?'':own||song.text;
  return{part:v.part,tune:T(),bpm:bpm(),text:words,voice:v.part==='cat'||v.part==='elephant'?{}:v.part==='say'?moody(SINGERS[v.who]):SINGERS[v.who],seat:v.part==='ooh'?song.singers.filter(s=>s.part==='ooh').indexOf(v)%2:0,beat:v.part==='beat'?BEATS[T().bar][v.beat]:undefined}}
function render(job,first){const key=JSON.stringify(job);let p=cache.get(key);if(p){cache.delete(key);cache.set(key,p);return p}
  p=new Promise((res,rej)=>{const j={job,res,rej,key};first?queue.unshift(j):queue.push(j)});p.once=job.once;cache.set(key,p);p.then(r=>{p.fin=true;r.key=key},()=>cache.delete(key));while(cache.size>26)cache.delete(cache.keys().next().value);if(booted)pump();return p}

/* sound */
let ctx,bus,live=null,playing=false,building=0,T0=0;
function chain(c,out){const g=c.createGain(),cp=c.createDynamicsCompressor(),cv=c.createConvolver(),wet=c.createGain(),n=c.sampleRate*1.7|0,ir=c.createBuffer(2,n,c.sampleRate);
  for(let k=0;k<2;k++){const d=ir.getChannelData(k);let y=0;for(let i=0;i<n;i++){y+=(Math.random()*2-1-y)*.4;d[i]=y*(1-i/n)**3.4}}
  cv.buffer=ir;wet.gain.value=.2;g.gain.value=.8;cp.threshold.value=-14;cp.ratio.value=4;g.connect(cp);g.connect(cv).connect(wet).connect(cp);cp.connect(out);return g}
function audio(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();bus=chain(ctx,ctx.destination)}if(ctx.state!=='running')ctx.resume();return ctx}
const buf=(c,r)=>r.ab||=(()=>{const b=c.createBuffer(1,r.pcm.length,32000);b.copyToChannel(r.pcm,0);return b})();
const level=v=>{const solo=song.singers.some(s=>s.solo);return v.mute||(solo&&!v.solo)?0:v.vol*LOUD[v.part]};
const panOf=i=>song.singers.length<2?0:mix(-.65,.65,i/(song.singers.length-1));
function once(c,r,pcm,at,sign,to){if(!pcm.length)return;const b=c.createBuffer(1,pcm.length,32000),s=c.createBufferSource(),g=c.createGain();b.copyToChannel(pcm,0);s.buffer=b;g.gain.value=sign;s.connect(g).connect(to);const now=c.currentTime;at>=now?s.start(at):s.start(now,now-at)}
const voices=new Map();// singer id -> {src,gain,pan,res}
function drop(id,t=ctx.currentTime){const q=voices.get(id);if(!q)return;q.gain.gain.cancelScheduledValues(t);q.gain.gain.setTargetAtTime(0,t,.015);q.src.stop(t+.12);voices.delete(id)}
function put(v,i,r){const now=ctx.currentTime+.03,len=live.len;drop(v.id,now);
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();src.buffer=buf(ctx,r);src.loop=true;src.loopEnd=len;if(now<T0-.3&&r.lead.length)once(ctx,r,r.lead,T0-r.lead.length/32000,1,gain),once(ctx,r,r.tail,T0,-1,gain);gain.gain.value=0;pan.pan.value=panOf(i);src.connect(gain).connect(pan).connect(bus);
  if(now<T0)src.start(T0,0);else src.start(now,(now-T0)%len);voices.set(v.id,{src,gain,pan,res:r});gains()}
function gains(){if(!ctx)return;const t=ctx.currentTime;song.singers.forEach((v,i)=>{const q=voices.get(v.id);if(!q)return;const g=q.gain.gain,at=building&&i?T0+i*live.step-.12:0;g.cancelScheduledValues(t);if(at>t)g.setValueAtTime(0,t),g.setTargetAtTime(level(v),at,.03);else g.setTargetAtTime(level(v),t,.02);q.pan.pan.setTargetAtTime(panOf(i),t,.05)})}
function halt(){if(ctx)for(const id of[...voices.keys()])drop(id)}

/* bring what is playing in line with the song: each singer joins as soon as its loop is rendered */
let turn=0;const results=new Map();
// is this singer's sound made from the words, voice and tune on the page now?
const current=v=>results.get(v.id)?.key===JSON.stringify(jobOf(v));
// take in whatever is typed in the box; false if somebody needs words and there are none
function readWords(){const t=$('text').value.trim();if(!t&&song.singers.some(v=>!WORDLESS.test(v.part)&&!v.own.trim())){say('Type some words first.');return false}song.text=t;keep();return true}
async function sync(restart){
  const me=++turn,talk=queue.filter(j=>j.job.once);queue.length=0;queue.push(...talk);for(const p of cache.values())if(!p.fin&&!p.once)p.stale=true;
  const list=song.singers.slice(),sig=sigOf();let left=list.length,bad='';keep();
  if(!left){halt();say('The stage is empty. Add a singer.');return}
  const fresh=restart||live?.sig!==sig;let first=true;
  for(const id of[...voices.keys()])if(!list.some(v=>v.id===id))drop(id);
  list.forEach((v,i)=>{const job=jobOf(v),key=JSON.stringify(job);if(cache.get(key)?.stale&&!cache.get(key).fin&&!workers.some(k=>k.job?.key===key))cache.delete(key);
    const p=render(job);p.then(r=>{p.fin=true;if(me!==turn)return;results.set(v.id,r);left--;
      if(fresh&&first){first=false;halt();live={sig,len:r.len,step:r.len/T().phrases.length};if(playing)T0=ctx.currentTime+.6;if(playing&&building)building=1}
      if(!fresh&&!live)live={sig,len:r.len,step:r.len/T().phrases.length};
      if(playing&&song.singers.includes(v)&&voices.get(v.id)?.res!==r)put(v,song.singers.indexOf(v),r);tell()
    },e=>{if(me!==turn)return;left--;if(voices.has(v.id))drop(v.id);results.delete(v.id);bad=e.message;tell()})});
  const tell=()=>say(left>0?`${list.length-left} of ${list.length} singers ready.${playing?' The rest join as they learn it.':' Press Play.'}`:bad||(playing?'Everyone is singing.':'Everyone is ready. Press Play.'));
  if(booted)tell();
}
function start(build){take?.end(false);hush();if(!readWords())return;audio();playing=true;building=build?1:0;$('play').textContent='Stop';halt();
  const ready=song.singers.filter(current);T0=ctx.currentTime+.6;if(live&&live.sig===sigOf())ready.forEach(v=>put(v,song.singers.indexOf(v),results.get(v.id)));sync(!ready.length);if(build)say('Building up: one more singer on every line.')}
function stop(){playing=false;building=0;$('play').textContent='Play';halt();say('Stopped.')}
$('play').onclick=()=>playing?stop():start();$('build').onclick=()=>start(true);

/* Advanced stays out of the way until asked for */
function advanced(show){
  $('advanced').hidden=!show;
  $('more').setAttribute('aria-expanded',String(show));
  if(show)tuneKeys();else{[...held.keys()].forEach(lift);take?.end(false)}
}
$('more').onclick=()=>advanced($('advanced').hidden);
// take somebody to a tool, opening whatever it is inside
function reveal(id){
  const at=$(id),fold=at.tagName==='DETAILS';
  if(fold){advanced(true);at.open=true}
  (fold?at.querySelector('summary'):at).focus({preventScroll:true});
  at.scrollIntoView({block:fold?'start':'center',behavior:calm?'auto':'smooth'});
}

/* words and tune */
function form(){$('humspeed').value=String(song.speed);forget();$('about').textContent='';$('tune').value=song.tune;$('speed').value=String(song.speed);$('text').value=song.text;for(const k of['mood','pitch','pace'])$(k).value=String(song.talk[k]);grid()}
$('tune').innerHTML=Object.entries(TUNES).map(([k,t])=>`<option value="${k}">${t.name}</option>`).join('')+'<option value="mine">My own tune</option>';
$('tune').onchange=e=>{
  forget();
  const was=T().words;
  if(e.target.value==='mine'){
    song.custom||=FIRST_TUNE();
    grid();
    reveal('maker');
  }
  song.tune=e.target.value;
  if(T().words&&$('text').value.trim()===was)$('text').value=T().words;
  song.text=$('text').value;
  changed();
};
$('speed').onchange=e=>{song.speed=+e.target.value;changed()};
const changed=()=>{sync(false);cards()};
$('make').onclick=()=>{if(!readWords())return;audio();if(!playing){playing=true;$('play').textContent='Stop';T0=ctx.currentTime+.1;building=0;sync(true)}else sync(false)};
// back to the tune's own words, and once more to undo
let mineWords=null;const forget=()=>{mineWords=null;$('original').textContent='Original words'};
$('original').onclick=()=>{const back=mineWords;
  if(back){song.text=back.text;song.singers.forEach(v=>{if(back.own.has(v.id))v.own=back.own.get(v.id)});forget()}
  else{mineWords={text:$('text').value,own:new Map(song.singers.map(v=>[v.id,v.own]))};song.text=T().words||'la la la la la la la la';song.singers.forEach(v=>v.own='');$('original').textContent='Undo: bring my words back'}
  $('text').value=song.text;cards();sync(false)};
$('text').oninput=forget;
$('talk').onclick=async()=>{const text=$('text').value.trim();if(!text){say('Type some words first.');return}audio();const v=chosen('speaker'),who=SINGERS[v?.who]||SINGERS.ada;say(who.name+' is working out how to say it.');
  try{const r=await render({part:'say',once:1,tune:T(),bpm:100,text,voice:moody(who),pace:MOODS[song.talk.mood].pace*song.talk.pace},true);if(playing)stop();const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf(ctx,r);g.gain.value=1.1;s.connect(g).connect(bus);s.start();const mine=talking={v,r,t:ctx.currentTime};s.onended=()=>{if(talking===mine)talking=null};say(who.name+' is talking.')}catch(e){say(e.message)}};
let talking=null;
const pick=a=>a[Math.random()*a.length|0];
$('mix').onclick=()=>{const S=Object.keys(SINGERS),deep=['ogre','bruno','theo'],bits=['high','low','ooh','echo','say','cat','elephant','bom'].sort(()=>Math.random()-.5).slice(0,3+(Math.random()*2|0));
  const low=bits.includes('bom')?[]:['bass'];song.singers=['lead',...bits,...low,'beat'].map(p=>singer(p,p==='bass'||p==='bom'?pick(deep):SINGERS[PARTS[p][1]]?pick(S):undefined));song.singers.at(-1).beat=Math.random()*6|0;results.clear();cards();sync(false)};

/* singer cards */
const beast=v=>v.part==='cat'||v.part==='elephant',lookId=v=>beast(v)?v.part:v.who;
// Start extra beatboxers on complementary percussion parts.
function nextBeat(){
  const used=song.singers.filter(v=>v.part==='beat').map(v=>v.beat);
  return used.length?[8,7,6].find(i=>!used.includes(i))??0:0;
}
function cards(){
  $('cards').innerHTML=song.singers.map((v,i)=>{const o=(m,s,f)=>Object.entries(m).filter(f||(()=>1)).map(([k,x])=>`<option value="${k}"${k===s?' selected':''}>${x.name||x[0]}</option>`).join('');
    return`<div class="card${level(v)?'':' off'}" data-i="${i}"><div class="two">${beast(v)?`<p style="align-self:center">${BEAST[v.part].name}</p>`:`<select id="who${v.id}" data-k="who" aria-label="Creature">${o(SINGERS,v.who)}</select>`}<select id="part${v.id}" data-k="part" aria-label="Part">${o(PARTS,v.part)}</select></div>
    ${/^(lead|high|low|bass|echo|say)$/.test(v.part)?`<input id="own${v.id}" data-k="own" maxlength="160" value="${esc(v.own)}" placeholder="Own words (optional)" aria-label="Own words for this singer">`:v.part==='beat'?`<select data-k="beat" aria-label="Beatbox pattern for singer ${i+1}">${o(RHYTHMS,String(v.beat))}</select>`:''}
    <input id="vol${v.id}" type="range" data-k="vol" min="0" max="1.5" step="0.05" value="${v.vol}" aria-label="Volume"><div class="row"><button data-b="mute" class="${v.mute?'on':''}" aria-pressed="${v.mute}">Hush</button><button data-b="solo" class="${v.solo?'on':''}" aria-pressed="${v.solo}">Solo</button><button data-b="x">Remove</button></div></div>`}).join('');
  people();
  $('add').querySelectorAll('button').forEach(b=>b.disabled=song.singers.length>=MAX)}
function marks(){$('cards').querySelectorAll('.card').forEach((c,i)=>{const v=song.singers[i];c.classList.toggle('off',!level(v));for(const k of['mute','solo']){const b=c.querySelector(`[data-b=${k}]`);b.classList.toggle('on',v[k]);b.setAttribute('aria-pressed',v[k])}})}
$('cards').oninput=e=>{if(e.target.dataset.k==='own')forget();const v=song.singers[e.target.closest('.card')?.dataset.i];if(v&&e.target.dataset.k==='vol'){v.vol=+e.target.value;gains();keep()}};
$('cards').onchange=e=>{
  const v=song.singers[e.target.closest('.card')?.dataset.i],k=e.target.dataset.k;
  if(!v||k==='vol'||!k)return;
  if(k==='part')v.beat=e.target.value==='beat'?nextBeat():undefined;
  v[k]=k==='beat'?+e.target.value:e.target.value;
  if(k==='part'){
    if(beast(v))v.who=v.part;
    else if(!SINGERS[v.who])v.who=PARTS[v.part][1];
    cards();
  }else if(k==='who')people();
  sync(false);
};
$('cards').onclick=e=>{const b=e.target.dataset.b,i=e.target.closest('.card')?.dataset.i,v=song.singers[i];if(!b||!v)return;
  if(b==='x'){song.singers.splice(i,1);cards();sync(false);return}v[b]=!v[b];building=0;gains();marks();keep()};
$('add').insertAdjacentHTML('beforeend',Object.entries(PARTS).map(([k,p])=>`<button data-p="${k}">${p[0]}</button>`).join(''));
$('add').onclick=e=>{const p=e.target.dataset.p;if(!p||song.singers.length>=MAX)return;building=0;const used=song.singers.map(s=>s.who);let w=PARTS[p][1];if(used.includes(w)&&SINGERS[w])w=Object.keys(SINGERS).find(k=>!used.includes(k)&&(p!=='bass'&&p!=='bom'||SINGERS[k].mid<57))||w;const v=singer(p,w);if(p==='beat')v.beat=nextBeat();song.singers.push(v);cards();sync(false)};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;const v=song.singers[+e.key-1];if(v){v.mute=!v.mute;building=0;gains();marks();keep()}});

/* picture: one head in a 640 x 520 space; m = {c,th,lip,amp,shut} */
const S=31,diam=(u,m)=>{let d=u<.14?.65:u<.24?.65+(u-.14)*8.5:1.5;const w=clamp((u-.16)/.1,0,1)*clamp((.95-u)/.08,0,1);d-=w*1.3*m.th*Math.cos(Math.PI*2*(u-(.3+.45*m.c))*.72);if(u>.84)d+=(m.lip*1.9-d)*clamp((u-.84)/.08,0,1);return clamp(d,.001,2.15)};
function wall(u){if(u<.45)return[232,478-u/.45*208,1,0];if(u<.6){const a=Math.PI+(u-.45)/.15*Math.PI/2;return[302+70*Math.cos(a),270+70*Math.sin(a),-Math.cos(a),-Math.sin(a)]}const t=(u-.6)/.4;return[302+t*218,200+t*6-Math.sin(t*3.1)*9,0,1]}
const inner=(u,m)=>{const[x,y,a,b]=wall(u),d=diam(u,m)*S;return[x+a*d,y+b*d]},INK='#1f1a4d';
const tiles=new WeakMap(),tile=(g,c)=>{let m=tiles.get(g);if(!m)tiles.set(g,m=new Map);if(!m.has(c))m.set(c,g.createPattern(c,'repeat'));return m.get(c)};
function head(g,id,m,now,asleep){
  const L=LOOKS[id],seed=id.charCodeAt(0),boil=calm||asleep?0:Math.floor(now/190+seed)%3,tex=Painter.get(id,boil);if(!tex)return;
  const open=m.lip*1.9*S,ly=208+open;g.globalAlpha=asleep?.42:1;
  Painter.draw(g,tex.top);g.save();g.translate(320,300+open*.5);g.rotate(open*.0025);g.translate(-320,-300);Painter.draw(g,tex.jaw);g.restore();
  g.fillStyle=tile(g,Painter.tongue);g.beginPath();for(let u=.2;u<=.9;u+=.035){const q=inner(u,m);g.lineTo(q[0],q[1])}g.quadraticCurveTo(480,ly+40,420,ly+56);g.quadraticCurveTo(330,ly+92,312,430);g.closePath();g.fill();
  const N=30;g.fillStyle=tile(g,Painter.dark);g.beginPath();for(let i=0;i<=N;i++){const[x,y]=wall(i/N);g.lineTo(x,y)}for(let i=N;i>=0;i--){const q=inner(i/N,m);g.lineTo(q[0],q[1])}g.closePath();g.fill();g.strokeStyle='#1c1650';g.lineWidth=4;g.lineJoin='round';g.stroke();g.fillRect(232,478,20,190);
  // teeth, whose number is not settled
  const nt=L.teeth?L.teeth+(L.teeth>2?boil:0):0;g.fillStyle='#fffbe8';for(let row=0;row<(L.rows||1);row++)for(let i=0;i<nt;i++){const u=.985-(i+.5)/nt*(nt>9?.3:nt*.026),[x,y]=wall(u),w=nt>9?5.6:8,h=(nt>9?13:15)+((i*7+boil*3)%5);g.beginPath();g.ellipse(x+row*4,y+2+h*.4+row*11,w,h*.62,((i*5+boil)%3-1)*.12,0,7);g.fill()}
  if(nt>9)for(let i=0;i<9;i++){const q=inner(.99-i*.017,m);g.beginPath();g.ellipse(q[0],q[1]-4,5,8,0,0,7);g.fill()}
  // breath, in dabs of light
  if(m.amp>.02){g.lineCap='round';for(let i=0;i<22;i++){const u=((i/22+now/2600)%1)*.985,[x,y,a,b]=wall(u),[x2,y2]=wall(Math.min(.999,u+.02)),d=diam(u,m)*S*(.3+((i*13)%5)*.1);g.globalAlpha=clamp(m.amp*3,0,1)*(asleep?.4:1);g.strokeStyle=i%3?'#ffe26a':i%2?'#7fe3da':'#ff9fb5';g.lineWidth=6;g.beginPath();g.moveTo(x+a*d,y+b*d);g.lineTo(x2+a*d,y2+b*d);g.stroke()}g.globalAlpha=asleep?.42:1}
  if(L.trunks)for(let k=0;k<2;k++){const up=m.lip*190+k*64,c=L.pal;for(const[o,col,w]of[[0,c.shade,48],[-5,c.base,36],[-11,c.light,11]]){g.strokeStyle=Painter.css(col);g.lineWidth=w-k*8;g.lineCap='round';g.beginPath();g.moveTo(506,160+o);g.bezierCurveTo(590,164+o,596,256-up+o,640-k*26,240-up*.92+o);g.stroke()}}
  for(const[i,[ex,ey,r,iris]]of L.eyes.entries()){const shut=asleep||(now+seed*97+i*420)%4300<130;
    if(shut){g.strokeStyle='#1c1650';g.lineWidth=8;g.lineCap='round';g.beginPath();g.arc(ex,ey-4,r*.8,.35,2.8);g.stroke();continue}
    const wob=calm?0:Math.sin(now/900+i*2+seed),px=ex+r*clamp(.2+wob*.12+(m.look||0)*.34,-.34,.4),py=ey-r*.12*i;
    g.fillStyle='#39307a';g.beginPath();g.ellipse(ex-1,ey+2,r*1.14,r*1.1,0,0,7);g.fill();g.fillStyle='#fff8ea';g.beginPath();g.ellipse(ex,ey,r,r*.97,0,0,7);g.fill();
    g.strokeStyle='#c9d4ff';g.lineWidth=r*.2;g.beginPath();g.arc(ex,ey,r*.84,2,4);g.stroke();g.fillStyle=iris;g.beginPath();g.ellipse(px,py,r*.58,r*.58,0,0,7);g.fill();g.fillStyle='#120d38';g.beginPath();g.ellipse(px+r*.05,py,r*.32,r*.32,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(px+r*.2,py-r*.24,r*.17,r*.13,-.5,0,7);g.fill()}
  g.globalAlpha=1;
}
const cv=$('stage'),spots=[];
const view=canvas=>({canvas,face:new Map,key:'',air:Sky.make()}),stage=view(cv),booth=view($('booth'));
const faceOf=(vw,v)=>{let q=vw.face.get(v.id);if(!q)vw.face.set(v.id,q={c:.3,th:.5,lip:.06,amp:0,sing:0,sleep:0,look:0});return q};
// ease a face toward what its voice is doing "at" seconds into sound r, or toward rest
function follow(q,r,at,on,asleep){
  let to={c:.3,th:.5,lip:.07,amp:0};const f=r&&on?Math.min(r.anim.length/6-1,Math.floor(at/.02))*6:-1,a=r?.anim;
  if(f>=0)to={c:clamp((a[f+1]-1.5)/2.2,0,1),th:clamp((a[f+2]-5.6)/2.4,0,1),lip:clamp((a[f+3]*.35+a[f]*.28),0,1),amp:clamp(a[f+4]*6,0,1)};
  for(const z in to)q[z]+=(to[z]-q[z])*.45;q.hz=f>=0?a[f+5]:0;
  q.sing+=((on?1:0)-q.sing)*.08;q.sleep+=((asleep?1:0)-q.sleep)*.08}
// put the creature in its pose: part idling, part singing, and sinking when hushed
function pose(g,id,q,now,beat,still){
  if(still)return;const M=MOVES[id]||MOVES.plain,t=now/1000+id.charCodeAt(0)*1.7,i=M.idle(t),s=M.sing(t,q.amp,beat),z=q.sleep,w=q.sing;
  const[x,up,turn,wide,tall]=i.map((v,k)=>mix(mix(v,s[k],w),[0,-26+Math.sin(t*1.1)*4,.05,1,1][k],z));
  g.translate(320+x,600-up);g.rotate(turn);g.scale(wide,tall);g.translate(-320,-600)}
// film: {t, loops, view} while a video is being made; t is seconds from the first beat
let film=null;
const enters=i=>film?Math.min(i,T().phrases.length)*live.step:i*live.step,clock=()=>film?film.t:ctx?ctx.currentTime-T0:0,rolling=()=>!!live&&(film?film.t<live.len*film.loops:playing);
function paint(now){
  requestAnimationFrame(paint);Painter.step();
  const b=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),W=b.width,H=b.height;if(b.bottom>=0&&W){if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}draw(stage,W,H,d,calm?1000:now)}
  if(film?.view)draw(film.view,film.view.W,film.view.H,film.view.d,now);
  if(!$('advanced').hidden&&$('live').open)drawBooth(calm?1000:now);
}
// let the voices paint the air behind the creatures; see js/sky.js
function waft(vw,heard,W,H,line,now,still,name){
  const g=vw.sky.getContext('2d'),s=vw.air,dt=clamp((now-(vw.was??now))/1000,0,.05);vw.was=now;Sky.tune(s,name);g.lineCap='round';
  let dabs;
  // with reduced motion nothing drifts: a dab now and then, where the voice would have carried it
  if(still)dabs=heard.flatMap((v,i)=>{if(Math.random()>.08)return[];const h=Sky.home(s,v,i,W,H,line),[,l,w]=Sky.HANDS[v.id]||Sky.HANDS.plain;return[{x:h.x+(Math.random()-.5)*W*.3,y:h.y+(Math.random()-.5)*line*.3,a:Math.random()-.5,l,w,c:v.pal.base,al:.85}]});
  else{dabs=Sky.step(s,heard,W,H,line,dt);
    // old paint sinks slowly back into the scene while there is new paint to replace it
    if(heard.length&&(vw.old=(vw.old||0)+dt)>.33){vw.old=0;g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.016)';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}}
  for(const d of dabs){const x=Math.cos(d.a)*d.l/2,y=Math.sin(d.a)*d.l/2;g.strokeStyle=Painter.css(d.c,d.al);g.lineWidth=d.w;g.beginPath();g.moveTo(d.x-x,d.y-y);g.quadraticCurveTo(d.x-y*.25,d.y+x*.25,d.x+x,d.y+y);g.stroke()}
}
// the creature being played, close to the keys
function drawBooth(now){
  const c=booth.canvas,b=c.getBoundingClientRect(),W=b.width,H=b.height,d=Math.min(devicePixelRatio||1,2);if(!W||b.bottom<0||b.top>innerHeight)return;
  if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}
  const key=W+'x'+H;if(booth.key!==key){booth.key=key;booth.scene=paintScene(W,H,H*.7);booth.bank=paintBank(W);booth.sky=document.createElement('canvas');booth.sky.width=W;booth.sky.height=H}
  const v=chosen('player'),id=v?.who||'ada',q=faceOf(booth,v||{id:0}),on=!!talking&&talking.v===v,k=H/640,g=c.getContext('2d');
  follow(q,talking?.r,on?ctx.currentTime-talking.t:0,on,false);
  g.setTransform(d,0,0,d,0,0);g.drawImage(booth.scene,0,0,W,H);g.drawImage(booth.sky,0,0);g.save();g.translate(W/2-320*k,H-12-530*k);g.scale(k,k);pose(g,id,q,now,now/600,calm);head(g,id,q,now,false);g.restore();g.drawImage(booth.bank,0,H-44,W,64);
  waft(booth,on&&q.amp>.05?[{key:0,id,part:'note',x:W/2+215*k,y:H-12-315*k,amp:q.amp,hz:q.hz,pal:LOOKS[id].pal}]:[],W,H,H*.7,now,calm,id+$('sound').value);
}
function draw(vw,W,H,d,now){
  const movie=vw!==stage,tallish=H>W*1.3;
  const list=song.singers,n=list.length,rows=H>W*1.55&&n>2?Math.min(3,Math.ceil(n/2)):n>4?2:1,head0=movie?H*(tallish?.17:.15):W<640?84:64,room=H-head0,line=r=>head0+room*(r+1)/rows,g=vw.canvas.getContext('2d');
  const key=W+'x'+H+rows;if(key!==vw.key){vw.key=key;vw.scene=paintScene(W,H,rows>1?line(0)-14:H*.72);vw.bank=paintBank(W);vw.sky=document.createElement('canvas');vw.sky.width=W;vw.sky.height=H}
  const{scene,bank,sky,face}=vw,roll=rolling();g.setTransform(d,0,0,d,0,0);g.drawImage(scene,0,0,W,H);
  g.globalAlpha=.76;g.drawImage(sky,0,0);g.globalAlpha=1; // set back a little, so the creatures stand out

  const t=roll?(clock()%live.len+live.len)%live.len:0;if(!movie){$('bar').firstElementChild.style.transform=`scaleX(${roll?t/live.len:0})`;spots.length=0}
  const heard=[];let next=null;
  const one=(i,slot,count,base,hh)=>{const v=list[i],id=lookId(v),L=LOOKS[id],cw=Math.min(W/count,hh*1.25),x0=(W-cw*count)/2+slot*cw,tall=mix(.78,1,Math.sqrt(L.size)),k=Math.min(hh*tall/640,cw*mix(.96,1.1,L.size)*(tallish||W<640?1.26:1)/640);
    const me=talking?.v===v,r=me?talking.r:results.get(v.id),on=roll&&clock()>-.15&&(film||voices.has(v.id))&&level(v)>0&&(!(building||film)||clock()>enters(i)-.1),q=faceOf(vw,v),hushed=v.mute||!level(v);
    follow(q,r,me?ctx.currentTime-talking.t:t,on||me,hushed&&!me);
    const ox=x0+cw/2-320*k,oy=base-530*k,still=calm&&!movie,mid=x0+cw/2;
    // anybody not singing watches whoever is loudest
    if(q.amp>(next?.amp||.15))next={amp:q.amp,x:mid};const watch=vw.loud&&q.amp<.1&&!still?clamp((vw.loud.x-mid)/(W*.2),-1,1):0;q.look+=(watch-q.look)*.07;
    g.save();g.beginPath();g.rect(0,0,W,base);g.clip();g.translate(ox,oy);g.scale(k,k);pose(g,id,q,now,on?t*bpm()/60:now/600,still);head(g,id,q,now,hushed&&!me);g.restore();if(!movie)spots.push({i,x:x0,w:cw,y:base-hh,h:hh});
    if(q.amp>.05)heard.push({key:v.id,id,part:me?'say':v.part,x:ox+535*k,y:oy+215*k,amp:q.amp,hz:q.hz,pal:L.pal,at:me?undefined:t/live?.len})};
  let at=0;for(let r=0;r<rows;r++){const m=Math.floor((n-at)/(rows-r)),base=line(r)-(r===rows-1?12:0);for(let i=0;i<m;i++)one(at+i,i,m,base,room/rows*(rows>1?1.07:.96));at+=m;g.drawImage(bank,0,base-32,W,64)}
  vw.loud=next;
  waft(vw,heard,W,H,rows>1?line(0)-14:H*.72,now,calm&&!movie,[song.tune,song.text,...list.map(v=>lookId(v)+v.part),song.tune==='mine'?JSON.stringify(song.custom):''].join('|'));
  if(movie)titles(g,W,H,tallish);
  // a signature in no known alphabet
  g.strokeStyle='#fff3d0';g.lineWidth=2.4;g.lineCap='round';g.beginPath();for(let i=0;i<46;i++){const x=W-104+i*1.9,y=H-17+Math.sin(i*.9)*5+Math.sin(i*2.3)*4;i%11?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
  if(!n){g.fillStyle='#1f1a4d';g.font="24px Caprasimo,Georgia,serif";g.textAlign='center';g.fillText('Nobody here yet. Add a singer below.',W/2,H*.4)}
}
// the song's name and the line being sung, for videos
function titles(g,W,H,tall){
  const u=Math.min(W,H)/720,F="Caprasimo,Georgia,serif",P=T().phrases,ls=song.text.split(/[\n/]+/).map(s=>s.trim()).filter(Boolean);g.textBaseline='middle';g.textAlign=tall?'center':'left';g.fillStyle='#1f1a4d';g.font=`${(tall?64:44)*u}px ${F}`;g.fillText('Slopsing',tall?W/2:36*u,(tall?84:48)*u);
  if(!rolling()||film.t<-.1||ls.length>P.length)return;
  let b=Math.max(0,film.t)%live.len/(60/bpm()),i=0;while(i<P.length-1&&b>=P[i].reduce((a,n)=>a+n[1],0)-.05){b-=P[i].reduce((a,n)=>a+n[1],0);i++}
  const words=ls[i%ls.length],x=tall?W/2:W/2+110*u,y=(tall?166:50)*u;let z=(tall?42:44)*u;g.textAlign='center';g.font=`${z}px ${F}`;const w=g.measureText(words).width,room=tall?W-48*u:W-330*u;if(w>room){z*=room/w;g.font=`${z}px ${F}`}
  g.lineJoin='round';g.lineWidth=12*u;g.strokeStyle='#fff6d6';g.strokeText(words,x,y);g.fillText(words,x,y);
}
cv.onclick=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,s=[...spots].reverse().find(s=>x>s.x&&x<s.x+s.w&&y>s.y&&y<s.y+s.h);if(!s)return;const v=song.singers[s.i];v.mute=!v.mute;building=0;gains();marks();keep()};

/* shelf and download */
let db=null,shelf=[];
const pack=()=>({tune:song.tune,custom:song.custom,talk:song.talk,speed:song.speed,text:song.text,singers:song.singers.map(({part,who,own,vol,mute,beat})=>({part,who,own,vol,mute,beat}))});
function books(){const u=$('songs');u.replaceChildren(...shelf.map(s=>{const li=document.createElement('li'),d=document.createElement('div'),sm=document.createElement('small'),o=document.createElement('button'),x=document.createElement('button');d.textContent=String(s.title||'Untitled').slice(0,50);sm.textContent=`${s.by?'by '+String(s.by).slice(0,30)+', ':''}${Object.hasOwn(TUNES,s.song?.tune)?TUNES[s.song.tune].name:s.song?.tune==='mine'?'own tune':'song'}`;d.append(sm);o.textContent='Open';x.textContent='Delete';
  o.onclick=()=>{const c=clean(s.song);if(!c){say('That song could not be opened.');return}perform(c);scrollTo({top:0,behavior:calm?'auto':'smooth'})};
  x.onclick=async()=>{if(x.textContent==='Delete'){x.textContent='Sure?';setTimeout(()=>x.textContent='Delete',3000);return}try{await db.doc('songs/'+s.id).delete()}catch{$('shelfnote').textContent='You can play songs here, but only people with edit rights on this page can delete them.'}};li.append(d,o,x);return li}))}
$('save').onclick=async()=>{if(!db){$('shelfnote').textContent='The shelf is still opening. Try again in a moment.';return}
  const title=$('title').value.trim()||'Untitled',by=$('by').value.trim();song.text=$('text').value.trim()||song.text;$('save').disabled=true;try{await db.doc('songs/'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)).set({title,by,song:pack(),at:Date.now()});$('title').value='';$('shelfnote').textContent=`Saved "${title}".`;try{localStorage.setItem('choir-by',by)}catch{}}catch{$('shelfnote').textContent='That did not save. Ask the owner of this page to give you Contributor access.'}$('save').disabled=false};
try{$('by').value=localStorage.getItem('choir-by')||''}catch{}
// On claude.ai the shelf is shared (its db capability); anywhere else it lives in this browser.
function localShelf(){let cb;const read=()=>{try{return JSON.parse(localStorage.getItem('slopsing-shelf'))||{}}catch{return{}}},write=o=>{localStorage.setItem('slopsing-shelf',JSON.stringify(o));cb?.(shot())},shot=()=>({docs:Object.entries(read()).map(([id,v])=>({id,data:()=>v}))});
  $('shelfnote').textContent='Songs you save stay in this browser.';return{collection:()=>({onSnapshot(f){cb=f;f(shot())}}),doc:p=>({set:async v=>write({...read(),[p.split('/')[1]]:v}),delete:async()=>{const o=read();delete o[p.split('/')[1]];write(o)}})}}
const ask=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
const linkSave={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
ask('db').then(d=>{d||=localShelf();db=d;d.collection('songs').onSnapshot(s=>{shelf=s.docs.map(q=>({...q.data(),id:q.id})).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,60);books()},()=>{$('shelfnote').textContent='The shelf could not be loaded.'})});
ask('downloads').then(dl=>{if(!dl){if(window.claude)return;dl=linkSave}$('wav').hidden=$('png').hidden=false;$('png').onclick=()=>cv.toBlob(async b=>{try{await dl.save({filename:'slopsing-painting.png',data:b})}catch{say('The painting was not saved.')}},'image/png');$('vid').hidden=!(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream&&kind());$('shape').hidden=$('vid').hidden;
  $('wav').onclick=()=>busy('wav',async()=>{say('Mixing the song.');const mix=mixdown(2,false);await lame();await dl.save({filename:'slopsing.mp3',data:mp3(await mix)});say('Saved two rounds of the song.')});
  $('vid').onclick=()=>film?film.stop():busy('vid',async()=>{const b=await record();if(!b){say('Recording cancelled.');return}await dl.save({filename:'slopsing.'+(b.type.includes('mp4')?'mp4':'webm'),data:b});say('Your video is saved.')})});
const allReady=()=>live&&live.sig===sigOf()&&song.singers.length>0&&song.singers.every(v=>level(v)===0||current(v));
async function busy(id,f){const was=song.text;if(!readWords())return;if(song.text!==was)sync(false);if(!allReady()){say('The singers are still learning this version. Try again when everyone is ready.');return}$('wav').disabled=true;try{audio();await f()}catch(e){say(e?.code==='declined'?'Nothing was saved.':'That could not be saved here.');console.error(e)}$('wav').disabled=false}
// the whole song as one piece of audio: a short lead-in, the rounds, then the echo dying away
const LEAD=.7;
async function mixdown(rounds,enter){
  const rate=32000,len=live.len,o=new OfflineAudioContext(2,Math.ceil((LEAD+len*rounds+2.2)*rate),rate),b=chain(o,o.destination);
  song.singers.forEach((v,i)=>{const r=results.get(v.id),a=level(v);if(!r||!a)return;const g=o.createGain(),p=o.createStereoPanner(),s=o.createBufferSource(),q=o.createBuffer(1,r.pcm.length,rate),at=enter&&i?LEAD+Math.min(i,T().phrases.length)*live.step-.12:0;q.copyToChannel(r.pcm,0);s.buffer=q;s.loop=true;s.loopEnd=len;
    g.gain.value=at?0:a;if(at)g.gain.setTargetAtTime(a,at,.02);p.pan.value=panOf(i);s.connect(g).connect(p).connect(b);s.start(LEAD);s.stop(LEAD+len*rounds);
    const end=LEAD+len*rounds,pre=r.lead.length/rate;once(o,r,r.lead,LEAD-pre,1,g);once(o,r,r.tail,LEAD,-1,g);once(o,r,r.lead,end-pre,-1,g);once(o,r,r.tail,end,1,g)});
  const a=await o.startRendering();let pk=0;for(const c of[0,1])for(const x of a.getChannelData(c))pk=Math.max(pk,Math.abs(x));const k=.9/(pk||1);for(const c of[0,1]){const d=a.getChannelData(c);for(let i=0;i<d.length;i++)d[i]*=k}return a;
}
const lame=()=>window.lamejs?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js';s.onload=res;s.onerror=()=>rej(Error('mp3'));document.head.append(s)});
function mp3(a){const e=new lamejs.Mp3Encoder(2,a.sampleRate,160),q=c=>{const d=a.getChannelData(c),o=new Int16Array(d.length);for(let i=0;i<d.length;i++)o[i]=clamp(d[i],-1,1)*32767;return o},L=q(0),R=q(1),out=[];for(let i=0;i<L.length;i+=1152){const b=e.encodeBuffer(L.subarray(i,i+1152),R.subarray(i,i+1152));if(b.length)out.push(b)}out.push(e.flush());return new Blob(out,{type:'audio/mpeg'})}
// video: play the mix once, paint a second canvas beside it and record both
const kind=()=>['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
const rounds=()=>T().phrases.length>=4?2:3;
function movieView(tall){const c=document.createElement('canvas'),v=view(c);[v.W,v.H]=tall?[720,1280]:[1280,720];v.d=1;c.width=v.W;c.height=v.H;return v}
async function record(){
  if(playing)stop();say('Mixing the song.');const n=rounds(),mix=await mixdown(n,true);await document.fonts?.load('40px Caprasimo').catch(()=>{});
  const v=movieView($('shape').value==='tall'),out=ctx.createMediaStreamDestination(),s=ctx.createBufferSource();s.buffer=mix;s.connect(out);s.connect(ctx.destination);
  const m=new MediaRecorder(new MediaStream([...v.canvas.captureStream(30).getVideoTracks(),...out.stream.getAudioTracks()]),{mimeType:kind(),videoBitsPerSecond:8e6}),parts=[];m.ondataavailable=e=>e.data.size&&parts.push(e.data);
  let cancelled=false;film={t:-LEAD,loops:n,view:v,stop(){cancelled=true;s.stop()}};$('vid').textContent='Cancel recording';$('play').disabled=$('build').disabled=true;
  const done=new Promise(r=>m.onstop=r);draw(v,v.W,v.H,1,performance.now());m.start(1000);const at=ctx.currentTime+.05;s.start(at);
  const tick=setInterval(()=>{const t=ctx.currentTime-at;film.t=t-LEAD;say(`Recording. ${Math.max(0,Math.ceil(mix.duration-t))} seconds left. Keep this tab in front.`)},15);
  await new Promise(r=>s.onended=r);clearInterval(tick);m.stop();await done;film=null;$('vid').textContent='Record video';$('play').disabled=$('build').disabled=false;return cancelled?null:new Blob(parts,{type:m.mimeType});
}

// swap in a whole song and sing it
function perform(c){hush();song=c;results.clear();form();cards();audio();playing=true;building=0;$('play').textContent='Stop';T0=ctx.currentTime+.1;sync(true)}

/* example songs; the song that was there before can be brought back */
let kept=null,shown='';
const shows=EXAMPLES.map(x=>({name:x.name,about:x.about,open:x.open,song:x.link?readLink(x.link):clean({...x.song,singers:x.song.singers.map(v=>({vol:1,...v}))})})).filter(x=>x.song);
const tries=()=>$('try').innerHTML=(kept?'<button data-x="back" class="on">Back to my song</button>':'')+shows.map((x,i)=>`<button data-x="${i}">${esc(x.name)}</button>`).join('');
$('try').onclick=e=>{const x=e.target.dataset.x;if(x===undefined)return;
  if(x==='back'){const c=clean(kept);kept=null;shown='';tries();perform(c);return}
  song.text=$('text').value.trim();if(JSON.stringify(pack())!==shown)kept=pack();
  perform(clean(shows[x].song));shown=JSON.stringify(pack());tries();$('try').querySelector(`[data-x="${x}"]`).focus({preventScroll:true});
  const{about,open}=shows[x];if(about)$('about').innerHTML=`<span>${esc(about)}</span>`+(open?`<button data-open="${esc(open[0])}">${esc(open[1])}</button>`:'')};
$('about').onclick=$('turn').onclick=e=>{if(e.target.dataset.open)reveal(e.target.dataset.open)};
tries();

/* share */
$('share').onclick=async()=>{song.text=$('text').value.trim()||song.text;keep();const url=(location.protocol==='file:'?SITE:location.href.split('#')[0])+'#song='+toLink(pack());
  try{await navigator.clipboard.writeText(url);$('linkrow').hidden=true;say('Link copied. Anyone who opens it gets this song and can change their copy.')}catch{$('linkrow').hidden=false;$('link').value=url;$('link').select();say('Copy the link below to share this song.')}};
addEventListener('hashchange',()=>{const c=fromLink();if(!c)return;if(playing)stop();song=c;results.clear();form();cards();tuneKeys();sync(true)});

/* who talks and who plays live: anyone on stage with a human voice */
const human=()=>song.singers.filter(s=>SINGERS[s.who]&&!beast(s));
function chosen(id){const h=human();return h.find(s=>s.id===+$(id).value)||h.find(s=>s.part==='say')||h.find(s=>s.part!=='beat')||h[0]}
function people(){for(const id of['speaker','player']){const now=chosen(id)?.id;$(id).innerHTML=human().map(s=>`<option value="${s.id}"${s.id===now?' selected':''}>${SINGERS[s.who].name}</option>`).join('')||'<option value="">Ada Ada (off stage)</option>'}tuneKeys()}
for(const k of['mood','pitch','pace'])$(k).onchange=e=>{song.talk={...song.talk,[k]:k==='mood'?e.target.value:+e.target.value};keep();if(song.singers.some(s=>s.part==='say'))sync(false)};
$(`mood`).innerHTML=Object.entries(MOODS).map(([k,m])=>`<option value="${k}">${m.name}</option>`).join('');

/* tune maker */
const SEMI=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],called=m=>m<0?'Silence':SEMI[m%12].replace('♯',' sharp')+(m>71?' high':m<60?' low':'');
function grid(){const c=song.custom||FIRST_TUNE(),rows=[...new Set([...GRID.notes,...c.lines.flat().filter(m=>m>0)])].sort((a,b)=>b-a);
  $('grid').innerHTML=c.lines.map((l,n)=>`<p>Line ${n+1}</p><div class="scroll"><div class="steps${l.length>GRID.steps?' fine':''}" role="group" aria-label="Line ${n+1}">${[...rows,-1].map(m=>`<b>${m<0?'–':SEMI[m%12]}</b>`+l.map((q,s)=>`<button data-n="${n}" data-s="${s}" data-m="${m}" class="${q===m?'on':''}${s%(l.length/2)<l.length/4?' alt':''}" aria-pressed="${q===m}" aria-label="${called(m)}, step ${s+1}"></button>`).join('')).join('')}</div></div>`).join('');
  $('moreline').disabled=c.lines.length>=GRID.lines;$('lessline').disabled=c.lines.length<2}
let soon=0;
function setTune(lines,wait=0){if(song.tune!=='mine')forget();song.custom={...song.custom,lines};song.tune='mine';$('tune').value='mine';grid();keep();clearTimeout(soon);soon=setTimeout(()=>sync(false),wait)}
const linesNow=()=>(song.custom||FIRST_TUNE()).lines.map(l=>l.slice());
function blip(m){audio();const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='triangle';o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.36)}
$('grid').onclick=e=>{const{n,s,m}=e.target.dataset;if(m===undefined)return;const l=linesNow(),on=l[n][s]!==+m;l[n][s]=on?+m:0;if(on&&m>0)blip(+m+(song.custom?.up||0));setTune(l,700);$('grid').querySelector(`[data-n="${n}"][data-s="${s}"][data-m="${m}"]`)?.focus({preventScroll:true})};
$('moreline').onclick=()=>{const l=linesNow();l.push(l[l.length-1].slice());setTune(l)};
$('lessline').onclick=()=>setTune(linesNow().slice(0,-1));
// a wandering tune on the five notes that never clash, coming home to C
$('roll').onclick=()=>{if(song.custom)song.custom={lines:song.custom.lines};const five=[60,62,64,67,69,72,74],n=linesNow().length;let p=2;setTune(Array.from({length:n},(_,k)=>{const l=Array(16).fill(0);for(let s=0;s<13;s+=s%4===0&&Math.random()<.3?1:2){p=clamp(p+(Math.random()*5|0)-2,0,6);l[s]=five[p]}l[12]=k===n-1?(p>3?72:60):pick([62,64,67]);l[13]=l[14]=l[15]=0;return l}))};

/* live keyboard: every key is rendered ahead of time, so it answers at once */
const KEYS='awsedftgyhujk',BLACK=[1,3,6,8,10],NOTE=['C','C sharp','D','D sharp','E','F','F sharp','G','G sharp','A','A sharp','B','C'];
let keyset=null;const held=new Map(),sets=new Map();
$('keys').innerHTML=NOTE.map((n,i)=>`<button data-key="${i}" class="${BLACK.includes(i)?'black':''}" aria-label="${n}"><span>${KEYS[i].toUpperCase()}</span></button>`).join('');
function tuneKeys(){if($('advanced').hidden||!$('live').open)return;const v=chosen('player'),who=v?.who||'ada',text=$('sound').value,id=who+'|'+text,voice=SINGERS[who],shift=12*Math.round((voice.mid-66)/12);
  if(sets.has(id)){keyset=sets.get(id);ready();return}
  // notes still waiting for a singer nobody is playing any more can go
  for(let i=queue.length;i--;)if(queue[i].job.part==='note')queue.splice(i,1);for(const[k,s]of sets)if(s.some(r=>!r))sets.delete(k);
  const set=keyset=Array(13).fill(null);sets.set(id,set);if(sets.size>4)sets.delete(sets.keys().next().value);
  set.forEach((_,i)=>queue.push({job:{part:'note',once:1,tune:null,bpm:80,midi:60+i+shift,text,voice},key:id+i,res:r=>{set[i]=r;ready()},rej:e=>{sets.delete(id);$('keynote').textContent=e.message}}));ready();if(booted)pump()}
function ready(){const n=keyset.filter(Boolean).length;$('keys').querySelectorAll('button').forEach((b,i)=>b.disabled=!keyset[i]);$('keynote').textContent=n<13?`Learning the notes: ${n} of 13.`:'Ready. Tap the keys, or use the letters on your keyboard.'}
let presses=0;
function press(i){const r=keyset?.[i];if(!r||held.has(i))return;presses++;audio();const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf(ctx,r);g.gain.value=.9;s.connect(g).connect(bus);s.start(0,.05);const me={v:chosen('player'),r,t:ctx.currentTime-.05};talking=me;held.set(i,{s,g,me});$('keys').children[i].classList.add('on');s.onended=()=>{if(talking===me)talking=null}}
function lift(i){const h=held.get(i);if(!h)return;held.delete(i);h.g.gain.setTargetAtTime(0,ctx.currentTime,.06);h.s.stop(ctx.currentTime+.4);if(talking===h.me)talking=[...held.values()].pop()?.me||null;$('keys').children[i].classList.remove('on')}
const keyOf=e=>e.target.closest('[data-key]')?.dataset.key,touches=new Map();
$('keys').onpointerdown=e=>{const k=keyOf(e);if(k===undefined)return;touches.set(e.pointerId,+k);press(+k)};
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(touches.has(e.pointerId)){lift(touches.get(e.pointerId));touches.delete(e.pointerId)}});
$('keys').onclick=e=>{const k=keyOf(e);if(k!==undefined&&e.detail===0){press(+k);setTimeout(()=>lift(+k),600)}};
addEventListener('keydown',e=>{if(e.repeat||$('advanced').hidden||!$('live').open||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;const i=KEYS.indexOf(e.key.toLowerCase());if(i>=0)press(i)});
addEventListener('keyup',e=>{const i=KEYS.indexOf(e.key.toLowerCase());if(i>=0)lift(i)});addEventListener('blur',()=>[...held.keys()].forEach(lift));
/* hum a tune, or record the live keys: count in, listen along to the clicks, then hand the notes to the choir */
let take=null;
const tempo=()=>Math.round(buildTune(FIRST_TUNE()).bpm*song.speed);
function tick(at,strong){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=strong?2100:1700;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(strong?.16:.06,at+.002);g.gain.exponentialRampToValueAtTime(.0005,at+.04);o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+.05);return o}
function listen({button,lines,read,lag=0,close=()=>{},go}){
  if(playing)stop();const bpm=tempo(),beat=60/bpm,start=ctx.currentTime+.35+4*beat,frames=[],clicks=[],was=button.textContent,note=$('takenote'),c=$('trace');
  for(let i=-4;i<lines*8;i++)clicks.push(tick(start+i*beat,i<0||i%4===0));
  button.closest('details').append($('take'));$('take').hidden=false;button.textContent='Done';note.textContent='Get ready.';
  const d=Math.min(devicePixelRatio||1,2),b=c.getBoundingClientRect(),W=b.width,H=b.height,g=c.getContext('2d'),p=Painter.brush(g,3);c.width=W*d;c.height=H*d;g.scale(d,d);g.drawImage(paintScene(W,H,H*.66),0,0,W,H);g.lineCap='round';
  g.fillStyle='#ffffff66';for(let i=0;i<lines*8;i++)g.fillRect(i/(lines*8)*W,0,i%8?1:3,H);
  let base=null,drawn=-1;
  const end=keep=>{clearInterval(take.timer);take=null;for(const o of clicks)try{o.stop()}catch{}close();button.textContent=was;delete c.dataset.t;
    if(!keep){$('take').hidden=true;return}const got=Hum.lines(frames,bpm,lines);
    if(!got){note.textContent='No tune came through. Check the microphone is on, get a little closer, and try again.';return}
    adopt(got);const n=got.lines.flat().filter(q=>q>0).length;note.innerHTML=`<span>Caught ${n} ${n===1?'note':'notes'}. The choir is learning it.</span><button data-to="maker">Fix the notes</button><button data-to="stage">Watch them sing</button>`};
  take={end,timer:setInterval(()=>{const t=ctx.currentTime-start;c.dataset.t=t;
    const words=t<0?(t<-4*beat?'Get ready.':String(Math.ceil(-t/beat))):`${go} Line ${Math.min(lines,Math.floor(t/beat/8)+1)} of ${lines}.`;if(note.textContent!==words)note.textContent=words;
    if(t>-.15){const r=read();frames.push({...r,t:t-lag});
      if(r.hz&&t-drawn>.045){drawn=t;const m=12*Math.log2(r.hz/440)+69;base??=m;const x=t/(lines*8*beat)*W;p.dab(x,clamp(H*.5-(m-base)*H/26,8,H-8),-.1,15,9,[[255,226,106],[255,127,92],[244,120,159]][Math.floor(t/beat)%3])}}
    if(t>lines*8*beat+.25)end(true)},20),begun:()=>ctx.currentTime>start};
}
// one step back: what was there before stays behind "Back to my song"
let lent='';try{lent=localStorage.getItem('slopsing-lent')||''}catch{} // words that came with a MIDI file, so the next one may replace them
function adopt({lines,up,bpm,pickup,chords,words,sound='la'}){
  const was=T().words,typed=$('text').value.trim();song.text=typed;kept||=pack();
  if(!typed||typed===was||/^([ln]a\s*)+$/.test(typed)||typed===lent)song.text=words||lines.map(l=>`${sound} `.repeat(l.filter(q=>q>0).length).trim()).filter(Boolean).join('\n');
  lent=words?song.text:'';try{localStorage.setItem('slopsing-lent',lent)}catch{}song.custom={lines,up,bpm,pickup,chords};song.tune='mine';shown='';perform(clean(pack()));tries()}
$('takenote').onclick=e=>{const to=e.target.dataset.to;if(to==='maker')reveal('maker');else if(to)scrollTo({top:0,behavior:calm?'auto':'smooth'})};
const setSpeed=v=>{song.speed=v;$('speed').value=$('humspeed').value=String(v)};
$('humgo').onclick=async()=>{
  if(take){take.end(take.begun());return}audio();const note=$('takenote'),fail=t=>{$('hum').append($('take'));$('take').hidden=false;note.textContent=t};
  if(!navigator.mediaDevices?.getUserMedia){fail('This browser will not share a microphone with this page. Try it at the web address, in an up-to-date browser.');return}
  $('humgo').disabled=true;let mic;
  try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
  catch(e){fail(e.name==='NotAllowedError'?'The microphone is blocked. Allow it for this page in your browser, then try again.':'No microphone was found. Plug one in and try again.');return}
  finally{$('humgo').disabled=false}
  setSpeed(+$('humspeed').value);
  const from=ctx.createMediaStreamSource(mic),ear=ctx.createAnalyser();ear.fftSize=2048;from.connect(ear);const x=new Float32Array(2048);
  listen({button:$('humgo'),lines:+$('humlines').value,go:'Hum!',lag:1024/ctx.sampleRate+(ctx.outputLatency||0),read(){ear.getFloatTimeDomainData(x);return Hum.pitch(x,ctx.sampleRate)},close(){from.disconnect();for(const t of mic.getTracks())t.stop()}})};
$('livego').onclick=()=>{if(take){take.end(take.begun());return}if(!keyset?.every(Boolean)){$('keynote').textContent='One moment, still learning the notes.';return}audio();let seen=presses;
  listen({button:$('livego'),lines:4,go:'Play!',read(){const k=[...held.keys()].pop(),hit=presses!==seen;seen=presses;return{hz:k===undefined?0:440*2**((k-9)/12),level:k===undefined?0:1,hit}}})};
/* a MIDI file: find the tune and the chorus, let people change both, and hand that part to the choir */
let file=null,sample=null;
const hush=()=>{if(!sample)return;clearTimeout(sample.timer);for(const o of sample.notes)try{o.stop()}catch{}sample=null;$('midihear').textContent='Hear it first'};
async function openMidi(f){hush();const note=$('midinote');
  try{if(f.size>5e6)throw Error('This file is too big to be a MIDI file.');const s=Midi.read(await f.arrayBuffer()),ranked=Midi.rank(s);file={s,ranked};
    $('midipart').replaceChildren(...ranked.map(({part:p,tune},i)=>new Option(`${p.name||p.kind} (${tune.length} notes)${i?'':', best guess'}`,i)));
    $('midibox').hidden=false;guess();note.textContent=`${f.name}: `+(Midi.bar(s)===4?'here is my guess at the chorus. Move it if I got it wrong.':'this one is not in four-four time, so beats may drift against the tune.')}
  catch(e){file=null;$('midibox').hidden=true;note.textContent=e instanceof RangeError?'This MIDI file is damaged.':e.message}}
const tuneOf=()=>file.ranked[+$('midipart').value].tune,lengthOf=()=>+$('midilines').value,fromOf=()=>+$('midifrom').value*Midi.bar(file.s);
function guess(){const t=tuneOf(),each=Midi.bar(file.s);$('midifrom').max=Math.max(0,Math.ceil((t.at(-1).t+.1)/each)-1);$('midifrom').value=Midi.hook(t,each,lengthOf()*8);map()}
function map(){if(!file||!$('midi').open)return;const c=$('midimap'),b=c.getBoundingClientRect(),W=b.width,H=b.height,d=Math.min(devicePixelRatio||1,2),g=c.getContext('2d');if(!W)return;c.width=W*d;c.height=H*d;g.scale(d,d);
  const t=tuneOf(),each=Midi.bar(file.s),all=(+$('midifrom').max+1)*each,lo=Math.min(...t.map(n=>n.m)),hi=Math.max(...t.map(n=>n.m)),x=q=>q/all*W,a=x(fromOf()),z=Math.min(W,x(fromOf()+lengthOf()*8));
  g.drawImage(paintScene(W,H,H*.66),0,0,W,H);g.fillStyle='#1f1a4fb0';g.fillRect(0,0,a,H);g.fillRect(z,0,W-z,H);g.lineCap='round';g.lineWidth=5;
  for(const n of t){const y=H-16-(n.m-lo)/Math.max(1,hi-lo)*(H-32),inside=n.t>=fromOf()-.12&&n.t<fromOf()+lengthOf()*8;g.strokeStyle=inside?'#ffe26a':'#ffffff70';g.beginPath();g.moveTo(x(n.t),y);g.lineTo(Math.max(x(n.t)+.5,x(n.t+n.d)-3),y);g.stroke()}
  g.strokeStyle='#fff6c9';g.lineWidth=3;g.strokeRect(a+1.5,1.5,Math.max(4,z-a-3),H-3);
  const v=+$('midifrom').value+1;$('midifrom').setAttribute('aria-valuetext','Bar '+v);$('midiwhere').textContent='Bar '+v}
$('midifile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openMidi(f)};
$('midipart').onchange=$('midilines').onchange=()=>{hush();guess()};$('midifrom').oninput=()=>{hush();map()};
$('midimap').onclick=e=>{const b=e.currentTarget.getBoundingClientRect(),n=+$('midifrom').max+1;hush();$('midifrom').value=Math.round((e.clientX-b.left)/b.width*n-lengthOf()*4/Midi.bar(file.s));map()};
const piece=()=>{const q=Midi.cut(file.s,tuneOf(),fromOf(),lengthOf());if(!q)$('midinote').textContent='Nobody sings in this part. Move it along a little.';return q};
$('midihear').onclick=()=>{if(sample){hush();return}const q=piece();if(!q)return;if(playing)stop();audio();const notes=[],{phrases,bpm}=buildTune(q);let t=ctx.currentTime+.1;
  for(const[m,b]of phrases.flat()){const d=b*60/bpm;if(m){const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.01);g.gain.setValueAtTime(.18,t+d*.7);g.gain.linearRampToValueAtTime(0,t+d*.95);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d);notes.push(o)}t+=d}
  sample={notes,timer:setTimeout(hush,(t-ctx.currentTime)*1000)};$('midihear').textContent='Stop'};
$('midigo').onclick=()=>{const q=piece();if(!q)return;hush();setSpeed(1);adopt(q);$('midinote').textContent='The choir is learning it.';scrollTo({top:0,behavior:calm?'auto':'smooth'})};
$('midi').ontoggle=()=>{if($('midi').open)map();else hush()};addEventListener('resize',map);
// a file can be dropped anywhere on the page
addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files'))e.preventDefault()});
addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(!f)return;e.preventDefault();reveal('midi');openMidi(f)});
for(const id of['hum','live'])$(id).addEventListener('toggle',()=>{if(take&&!$(id).open&&$(id).contains($('take')))take.end(false)});
addEventListener('pagehide',()=>take?.end(false));
$('live').ontoggle=tuneKeys;$('player').onchange=$('sound').onchange=tuneKeys;

form();cards();requestAnimationFrame(paint);
boot().then(()=>sync(true)).catch(e=>{if(playing)stop();for(const id of['play','build','make','talk'])$(id).disabled=true;say('The voices could not load, so there is no sound. Try reloading the page, or a newer browser.');console.error(e)});
}
