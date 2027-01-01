// Runs in Web Workers. Each job renders one singer's whole loop with the CHIMERA engine.
function choirWorker(){
  const FS=32000,KEYS=["jaw","tbX","tbY","ttX","ttY","ttCurl","root","lipAp","lipProt","lipWidth","labiodental","velum","larynx","epilarynx","ventricular","lateral","dorsum","abduction","closure","breath","f0","vibrato","contact","creak","aspiration","fauces"];
  const KI=Object.fromEntries(KEYS.map((k,i)=>[k,i])),REC=304,LAB=272;
  let x;const enc=new TextEncoder,dec=new TextDecoder;
  const str=s=>{const b=enc.encode(s),p=x.chimera_alloc(b.length);new Uint8Array(x.memory.buffer,p,b.length).set(b);return[p,b.length]};
  const result=()=>JSON.parse(dec.decode(new Uint8Array(x.memory.buffer,x.chimera_result_ptr(),x.chimera_result_len())));
  function call(fn,a={}){const[p,n]=str(JSON.stringify({fn,...a})),s=x.chimera_call(p,n);x.chimera_free(p,n);const v=result();if(s)throw Error(fn+': '+v.error);return v}
  // gesture records: the layout of crates/chimera-wasm (version 3)
  function schedule(h,gs){
    for(let i=0;i<gs.length;i+=3000){const part=gs.slice(i,i+3000),at=x.engine_records(h),d=new DataView(x.memory.buffer,at,part.length*REC);
      part.forEach((g,j)=>{const o=j*REC;[g.t0,g.t1,g.rampIn,g.rampOut,g.strength,g.speed??NaN,g.releaseHold??NaN,g.tag??NaN].forEach((v,k)=>d.setFloat64(o+k*8,v,true));
        for(let k=0;k<26;k++)d.setFloat64(o+64+k*8,NaN,true);for(const k in g.targets)if(k in KI&&g.targets[k]!=null)d.setFloat64(o+64+KI[k]*8,g.targets[k],true);d.setUint8(o+LAB,255)});
      x.engine_schedule(h,part.length,0,0)}
  }
  const hz=m=>440*2**((m-69)/12);
  /* words onto a phrase's notes: after src/song/fit.ts in CHIMERA */
  // most is how many notes one syllable may carry before the tune is thinned out
  function fitLine(line,phrase,most=2){
    const n=line.length,notes=[];if(!n)return[];
    // rests travel with the notes: pre is silence before one, post is silence after the last
    let quiet=0;for(const[midi,beats]of phrase)if(midi){notes.push({midi,beats,pre:quiet,post:0});quiet=0}else quiet+=beats;notes.at(-1).post=quiet;
    while(notes.length<n){let k=0;notes.forEach((q,i)=>{if(q.beats>notes[k].beats)k=i});const q=notes[k];notes.splice(k,1,{...q,beats:q.beats/2,post:0},{...q,beats:q.beats/2,pre:0})}
    while(notes.length>most*n){let k=0;for(let i=1;i<Math.max(1,notes.length-2);i++)if(notes[i].beats+notes[i+1].beats<notes[k].beats+notes[k+1].beats)k=i;const a=notes[k],z=notes[k+1];notes.splice(k,2,{midi:a.midi,beats:a.beats+z.pre+z.beats,pre:a.pre,post:z.post})}
    const m=notes.length,at=j=>n-1-Math.floor((m-1-j)*n/m);
    return notes.map((q,j)=>{const s=line[at(j)],held=j>0&&at(j-1)===at(j)&&!q.pre;
      const syl=held?{text:'~',onset:[],nucleus:s.nucleus,coda:[],melisma:true,wordEnd:s.wordEnd,phraseEnd:false,...(s.offglideShare!==undefined?{offglideShare:s.offglideShare}:{})}:{...s,phraseEnd:false};
      if(j===m-1||notes[j+1].pre)syl.phraseEnd=true;return{...q,syl}});
  }
  const SAY={auld:'old',syne:'sign',"o'":'of',"op'ning":'ope ning'};
  const spoken=t=>t.replace(/[\w']+/g,w=>SAY[w.toLowerCase()]||w);
  function linesOf(text,P){
    const raw=text.split(/[\n/]+/).map(s=>s.trim()).filter(Boolean),syl=raw.map(l=>call('lyricsToSyllables',{text:spoken(l)})).filter(l=>l.length);
    if(!syl.length)return[];
    const size=P.reduce((a,p)=>a+p.length,0)/P.length;
    if(syl.length<=P.length&&syl.every(l=>l.length<=size*1.6))return P.map((_,i)=>syl[i%syl.length]);
    const all=syl.flat(),out=[];let at=0;                         // too much for one line each: share the words out
    for(let i=1;i<=P.length;i++){let cut=i===P.length?all.length:Math.round(all.length*i/P.length);while(cut<all.length&&cut>at&&!all[cut-1].wordEnd)cut++;out.push(all.slice(at,cut));at=cut}
    return out;
  }
  const chordAt=(ch,b)=>{let t=0;const L=ch.reduce((a,c)=>a+c[2],0);b=((b%L)+L)%L;for(const c of ch){t+=c[2];if(b<t-1e-6)return c}return ch[0]};
  const tones=c=>c[1]==='m'?[c[0],c[0]+3,c[0]+7]:[c[0],c[0]+4,c[0]+7];
  const near=(c,want,lo,hi)=>{let b=null;for(let m=lo;m<=hi;m++)if(tones(c).some(t=>(m-t)%12===0)&&(b===null||Math.abs(m-want)<Math.abs(b-want)))b=m;return b??want};
  const syl=(text)=>call('lyricsToSyllables',{text})[0];
  // the notes one part sings
  function partNotes(j){
    const P=j.tune.phrases,ch=j.tune.chords,bar=j.tune.bar,pick=j.tune.pickup,L=ch.reduce((a,c)=>a+c[2],0);
    if(j.part==='ooh'){const s=syl('ooh'),a=syl('ah'),out=[];let p=j.seat%2?72:67;ch.forEach((c,i)=>{p=near(c,p,60,77);out.push({midi:p,beats:c[2],syl:{...(i%4===3?a:s),phraseEnd:i%2===1||i===ch.length-1}})});return out}
    if(j.part==='bom'){const s=syl('bom'),d=syl('doo'),out=[];for(let b=0;b<L;b++){const c=chordAt(ch,b),k=((b-pick)%bar+bar)%bar,root=near([c[0],'M'],43,38,50)&&(36+(c[0]%12));out.push({midi:k===0?root:k===2?root+7:bar===3?root+(k===1?7:4):root,beats:1,syl:{...(k===0?s:d),phraseEnd:k===bar-1||b===L-1}})}return out}
    const sung=P.filter(p=>p.some(n=>n[0])),lines=linesOf(j.text,sung);if(!lines.length)return[];
    if(lines.some(l=>!l.length))throw Error('Not enough words for this tune.');
    const lead=[];let quiet=0,at=0;for(const p of P){if(!sung.includes(p)){quiet+=p.reduce((a,n)=>a+n[1],0);continue}const l=fitLine(lines[at++],p,j.tune.home?4:2);l[0].pre+=quiet;quiet=0;lead.push(...l)}lead.at(-1).post+=quiet;
    let b=j.part==='echo'?2:0;
    return lead.map(n=>{b+=n.pre;const c=chordAt(ch,b+.01),m=n.midi;b+=n.beats+n.post;
      const midi=j.part==='high'?near(c,m+4,m+3,m+10):j.part==='low'?near(c,m-4,m-10,m-3):j.part==='bass'?36+c[0]%12:j.part==='echo'?near(c,m,m-3,m+3):m;return{...n,midi}});
  }
  function octave(notes,mid){const w=notes.reduce((a,n)=>a+n.midi*n.beats,0)/notes.reduce((a,n)=>a+n.beats,0),s=12*Math.round((mid-w)/12);return notes.map(n=>({...n,midi:n.midi+s}))}
  function run(j){
    const h=x.engine_new(FS);
    try{
    const beat=60/j.bpm,len=j.once?0:j.tune.chords.reduce((a,c)=>a+c[2],0)*beat,N=Math.round(len*FS),v=j.voice;
    let pre=.5,end=pre+len+.5,events=[],wrap=true;
    if(j.part!=='cat'&&j.part!=='elephant')x.engine_set_body(h,v.female,v.child,v.length);
    const val=o=>{const a=new Float64Array(x.memory.buffer,x.engine_values(h),32).fill(NaN);o.forEach((q,i)=>{if(q!=null)a[i]=q});x.engine_set_source(h)};
    // f0, glide, pressure, breathiness, tension, fry, roughness, vibrato depth, vibrato rate, drift, voiced, brightness
    const tone=(f,p)=>val([f,null,p,v.air,v.tension,null,v.rough,null,v.rate,null,1,v.bright]);
    const body={female:v.female,child:v.child,length:v.length};
    if(j.part==='say'){
      const f0=v.say;tone(f0,7.2);let gs=[];
      const plan=(text,t0,room)=>{const o=r=>({body,t0,rate:r,f0});let p=call('californiaSpeech',{text:spoken(text),options:o(j.pace||1)})[1];const d=p.end-t0;if(room&&d>room)p=call('californiaSpeech',{text:spoken(text),options:o(Math.min(2,d/room))})[1];gs.push(...p.gestures);return p.end};
      if(j.once)end=plan(j.text.replace(/[\n/]+/g,'. '),.15)+.4;
      else{const ls=j.text.split(/[\n/]+/).map(s=>s.trim()).filter(Boolean),P=j.tune.phrases;let b=0;const one=ls.length===1&&ls[0].split(/\s+/).length>7;
        P.forEach((p,i)=>{const d=p.reduce((a,n)=>a+n[1],0);if(one?i===0:true)end=Math.max(end,plan(ls[i%ls.length],pre+b*beat,(one?len/beat-1:d-.25)*beat)+.4);b+=d})}
      schedule(h,gs);
    }else if(j.part==='note'){            // one key of the live keyboard
      const t0=.08;pre=0;tone(hz(j.midi),9);
      const p=call('planSong',{notes:[{midi:j.midi,beats:4,syl:{...syl(j.text),phraseEnd:true}}],options:{body,bpm:80,t0,vibrato:v.vib}});schedule(h,p.gestures);end=p.end+.2;
    }else if(j.part==='beat'){
      const steps=Math.round(len/beat*4),rot=j.tune.pickup*4,pat=j.beat,at=x.engine_records(h);
      const d=new DataView(x.memory.buffer,at,steps*48);
      for(let i=0;i<steps;i++){const id=pat[(((i-rot)%pat.length)+pat.length)%pat.length],o=i*48;if(id==='.'){d.setUint8(o,255);continue}const b=enc.encode(id);d.setUint8(o,b.length);b.forEach((q,k)=>d.setUint8(o+1+k,q));d.setFloat64(o+32,NaN,true);d.setFloat64(o+40,NaN,true)}
      tone(hz(40),9);pre=0.2;
      x.engine_set_beat(h,1,steps,j.bpm,0,1);wrap=false;end=pre+.5+len;
    }else if(j.part==='cat'||j.part==='elephant'){
      const[p,n]=str(JSON.stringify({id:j.part}));const s=x.engine_set_creature(h,p,n);x.chimera_free(p,n);const info=result();if(s)throw Error(info.error);
      const id=c=>info.calls.indexOf(c),bar=j.tune.bar;let b=j.tune.pickup,i=0;const L=len/beat;
      for(;b<L-.5;b+=bar,i++){const c=chordAt(j.tune.chords,b+.01)[0]%12;
        if(j.part==='cat'){events.push([pre+b*beat,id('meow'),hz(72+c+(c>6?-12:0)),.9]);if(i%2)events.push([pre+(b+bar-1)*beat,id('mew'),hz(84+c),.8])}
        else if(i%4===3)events.push([pre+(b+1)*beat,id('trumpet'),NaN,NaN]);else if(i%2===0)events.push([pre+b*beat,id('squeak'),NaN,.6])}
      end+=1.5;
    }else{
      let ns=partNotes(j);if(!ns.length)throw Error('Type some words first.');
      ns=octave(ns,v.mid+(j.part==='high'?4:j.part==='low'?-3:j.part==='bass'||j.part==='bom'?-7:0));
      const t0=pre+(j.part==='echo'?2*beat:0);tone(hz(ns[0].midi),9);
      // one plan for each stretch between rests
      const gs=[];let at=t0,from=t0,run=[];const sing=()=>{if(!run.length)return;const p=call('planSong',{notes:run,options:{body,bpm:j.bpm,t0:from,vibrato:v.vib}});gs.push(...p.gestures);end=Math.max(end,p.end+.5);run=[]};
      for(const{midi,beats,syl,pre=0,post=0}of ns){if(pre){sing();at+=pre*beat}if(!run.length)from=at;run.push({midi,beats,syl});at+=beats*beat;if(post){sing();at+=post*beat}}
      sing();schedule(h,gs);
    }
    // anim holds six numbers for every 20 ms: lip opening, three shapes of the mouth, loudness and pitch in Hz (0 for animals)
    // render, folding what comes before the first beat and after the last one back into the loop
    const total=Math.ceil(end*FS),out=new Float32Array(N||total),off=Math.round(pre*FS),fold=N&&wrap,lead=new Float32Array(fold?off:0),tail=new Float32Array(fold?Math.max(0,total-off-N+128):0),HOP=640,frames=Math.ceil((N||total)/HOP),anim=new Float32Array(frames*6);let e=0;
    for(let i=0;i<total;i+=128){
      while(events[e]&&i/FS>=events[e][0]){x.engine_play_call(h,events[e][1],events[e][2],events[e][3]);e++}
      const p=x.engine_render(h,128),b=new Float32Array(x.memory.buffer,p,128);
      for(let k=0;k<128;k++){const q=i+k;if(!N){if(q<total)out[q]=b[k]}else if(wrap){out[(((q-off)%N)+N)%N]+=b[k];if(q<off)lead[q]=b[k];else if(q>=off+N&&q-off-N<tail.length)tail[q-off-N]=b[k]}else if(q>=off+16000&&q<off+16000+N)out[(q-off)%N]=b[k]}
      if(i%HOP===0&&!events.length){const f=x.engine_telemetry(h),t=new Float64Array(x.memory.buffer,f,40),q=N?((i-off)%N+N)%N:i,a=Math.min(frames-1,Math.floor(q/HOP))*6;
        if(t[6]>=anim[a+4]||!anim[a+4]){anim[a]=t[16];anim[a+1]=t[17];anim[a+2]=t[18];anim[a+3]=t[23];anim[a+4]=t[6];anim[a+5]=t[3]}}
    }
    // even out loudness: measure only where it sounds
    let pk=0,s=0,c=0;for(let i=0;i<out.length;i+=320){let m=0;for(let k=i;k<Math.min(i+320,out.length);k++){m+=out[k]**2;pk=Math.max(pk,Math.abs(out[k]))}m/=320;if(m>1e-5){s+=m;c++}}
    const g=Math.min(.95/(pk||1),.12/Math.sqrt(s/(c||1)||1));for(const a of[out,lead,tail])for(let i=0;i<a.length;i++)a[i]*=g;
    if(events.length)for(let f=0;f<frames;f++){let m=0;for(let k=f*HOP;k<Math.min(f*HOP+HOP,out.length);k++)m=Math.max(m,Math.abs(out[k]));anim[f*6]=m*2;anim[f*6+1]=.5;anim[f*6+2]=7;anim[f*6+3]=m*1.6;anim[f*6+4]=m}
    return{pcm:out,lead,tail,anim,len:N?len:total/FS};
    }finally{x.engine_free(h)}
  }
  return async m=>{
    if(m.boot){x=(await WebAssembly.instantiate(m.wasm,{})).exports??0;call('g2pLoad',{text:m.words});return{ready:1}}
    return run(m.job)};
}
