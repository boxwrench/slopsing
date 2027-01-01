// Turns humming (or playing the live keys) into a tune for the grid. Everything happens in the browser.
const Hum=(()=>{
  const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]},SCALE=[0,2,4,5,7,9,11],LOW=60,HIGH=76,DEEP=55,TALL=79,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  // The pitch in a short stretch of sound, in Hz, or 0 if it isn't a steady note. This is the YIN method: slide the sound
  // along itself and find the shortest shift at which it matches.
  function pitch(x,rate){
    const top=Math.min(Math.floor(rate/70),x.length>>1),n=Math.min(1024,x.length-top),d=new Float32Array(top+1);let mean=0,power=0;
    for(const v of x)mean+=v/x.length;for(const v of x)power+=(v-mean)**2/x.length;const level=Math.sqrt(power);if(level<.004)return{hz:0,level};
    let sum=0,best=0;
    for(let k=1;k<=top;k++){let t=0;for(let i=0;i<n;i++){const q=x[i]-x[i+k];t+=q*q}sum+=t;d[k]=sum?t*k/sum:1}
    for(let k=Math.floor(rate/1000);k<top;k++)if(d[k]<.18){while(k+1<top&&d[k+1]<d[k])k++;best=k;break}
    if(!best)return{hz:0,level};
    const a=d[best-1],b=d[best],c=d[best+1],off=a+c-2*b?(a-c)/(2*(a+c-2*b)):0;return{hz:rate/(best+off),level}}
  // how far to move notes {v, w (weight)} into the key of C, where the grid lives: the shift that leaves the fewest off the
  // scale, and sounds most like home
  const mod=x=>(x%12+12)%12;
  function home(notes){let shift=0,top=-1e9;const first=Math.round(notes[0].v),end=Math.round(notes.at(-1).v);
    for(let k=-72;k<=72;k++){let p=0;for(const n of notes){const q=Math.round(n.v)+k;p+=n.w*((SCALE.includes(mod(q))?1:-1.2)-(q<LOW||q>HIGH?.9:0)-Math.abs(q-67)*.004)}
      const last=mod(end+k);p+=(last===0?.9:last===9?.25:last===7||last===4?.3:0)+([0,4,7].includes(mod(first+k))?.4:0);if(p>top){top=p;shift=k}}
    return shift}
  // frames: {t, hz, level, hit} every 20 ms or so, t in seconds from the first beat. hit marks a note known to start there.
  // Gives {lines, up}. A line is 16 half beats, or 32 quarter beats if the tune needs them: a MIDI note, 0 to hold, -1 to rest.
  // Lines are written in the key of C, and up is how far to lift them to get back to the key that was hummed.
  // null if there was no tune in it.
  const wrap=x=>x-Math.round(x);
  function lines(frames,bpm,most){
    const step=15/bpm,total=most*32,f=frames.map(q=>({t:q.t,m:q.hz?12*Math.log2(q.hz/440)+69:null,level:q.level,hit:q.hit})),N=f.length;
    // smooth out single odd readings and jumps of an octave
    const m=f.map((q,i)=>{if(q.m===null)return null;const near=f.slice(Math.max(0,i-3),i+4).filter(z=>z.m!==null).map(z=>z.m);return near.length<3?null:median(near)});
    const sung=m.filter(v=>v!==null);if(sung.length<8)return null;
    const mid=median(sung),all=m.map(v=>v===null?null:v-mid>14?v-12:mid-v>14?v+12:v);
    // how far off the piano this person is, followed as they drift, and taken out before rounding
    let bend=null;const note=all.map((v,i)=>{let x=0,y=0;for(let k=Math.max(0,i-160);k<Math.min(N,i+161);k+=2)if(all[k]!==null){const w=1-Math.abs(k-i)/161;x+=w*Math.cos(all[k]*2*Math.PI);y+=w*Math.sin(all[k]*2*Math.PI)}
      if(x||y){const b=Math.atan2(y,x)/(2*Math.PI);bend=bend===null?b:bend+clamp(wrap(b-bend),-.02,.02)}return v===null?null:v-(bend||0)});
    // the likeliest run of notes: each moment wants to be near its note, and changing note costs something, so slides and
    // wobbles don't count as notes. The last state is silence.
    const low=Math.floor(Math.min(...note.filter(v=>v!==null)))-1,K=Math.ceil(Math.max(...note.filter(v=>v!==null)))-low+2,CHANGE=2;
    let cost=new Float64Array(K+1);const back=[];
    for(const v of note){let b=0;for(let k=1;k<=K;k++)if(cost[k]<cost[b])b=k;const next=new Float64Array(K+1),from=new Int16Array(K+1);
      for(let k=0;k<=K;k++){const stay=cost[k]<=cost[b]+CHANGE;from[k]=stay?k:b;next[k]=(stay?cost[k]:cost[b]+CHANGE)+(k===K?(v===null?0:.9):v===null?.5:Math.min(2,Math.abs(v-low-k)))}
      back.push(from);cost=next}
    const path=Array(N);let at=cost.indexOf(Math.min(...cost));for(let i=N-1;i>=0;i--){path[i]=at;at=back[i][at]}
    // the same note sung again: after a short silence or a dip in loudness
    const again=f.map((q,i)=>{if(q.hit)return true;if(i<2||i>N-4||note[i]===null)return false;if(note[i-1]===null&&note[i-2]===null)return true;
      const loud=Math.max(...f.slice(Math.max(0,i-8),i-1).map(z=>z.level)),soon=Math.max(...f.slice(i+1,i+7).map(z=>z.level));return q.level<.55*Math.min(loud,soon)&&q.level<=f[i-1].level&&q.level<=f[i+1].level});
    const runs=[];for(let i=0;i<N;i++){const p=runs.at(-1);if(path[i]===K){if(p&&!p.end)p.end=f[i].t;continue}
      if(!p||p.end||p.k!==path[i]||(again[i]&&f[i].t-p.t>.09)){if(p&&!p.end)p.end=f[i].t;runs.push({k:path[i],t:f[i].t,v:[],fresh:again[i]})}if(note[i]!==null)runs.at(-1).v.push(note[i])}
    if(runs.length&&!runs.at(-1).end)runs.at(-1).end=f[N-1].t;
    // sliding up to a note isn't a note: give its time to the one it leads to
    for(let i=runs.length-2;i>=0;i--){const q=runs[i],z=runs[i+1];if(q.end-q.t<.1&&z.t-q.end<.001&&!z.fresh){z.t=q.t;z.fresh=q.fresh;runs.splice(i,1)}}
    const notes=runs.filter(q=>q.v.length>2&&q.end-q.t>.05).map(q=>({...q,v:median(q.v.slice(q.v.length>>2))}));if(!notes.length)return null;
    // people come in a touch late, and so does sound through a microphone
    let late=0,least=1e9;for(let d=-.05;d<=.2;d+=.01){let off=Math.abs(d-.06)*.4*notes.length;for(const s of notes){const p=(s.t-d)/step;off+=Math.min(Math.abs(wrap(p/2))*2,Math.abs(wrap((p-1)/2))*2+.3)*step}if(off<least){least=off;late=d}}
    // half beats, unless a note clearly sits between two of them
    const snap=t=>{const p=(t-late)/step,q=Math.round(p);return q%2&&Math.abs(p-q)>.25?2*Math.round(p/2):q};
    const put=[];for(const q of notes){let s=Math.max(0,snap(q.t));const p=put.at(-1);if(p&&s<=p.s){if(q.end-q.t<step*.8)continue;if(p.end-p.t<step*.8&&p.s>=(put.at(-2)?.s??-1)+1)put.pop();else s=p.s+1}if(s<total)put.push({...q,s})}
    const shift=home(put.map(n=>({v:n.v,w:clamp((n.end-n.t)/step/2,.5,2)})));
    // sharps and flats stay when they are clearly meant, and go to the scale when they fall between two notes
    const fit=v=>{const x=v+shift;let q=Math.round(x);if(!SCALE.includes(mod(q))&&Math.abs(x-q)>.3)q+=x>q?1:-1;while(q<DEEP)q+=12;while(q>TALL)q-=12;return q};
    const out=Array(total).fill(0);let stop=0;
    put.forEach((n,i)=>{const next=put[i+1]?.s??total,rest=(put[i+1]?.t??1e9)-n.end>Math.max(.2,step*1.3),e=rest?clamp(Math.round((n.end-late)/step/2)*2,n.s+1,next):next;
      if(n.s>stop)out[stop]=-1;out[n.s]=fit(n.v);for(let s=Math.ceil((n.s+1)/32)*32;s<e;s+=32)out[s]=out[n.s];stop=e});
    if(stop<total)out[stop]=-1;
    const long=Math.ceil(stop/32)*32;for(let s=32;s<long;s+=32)if(!out[s])out[s]=-1;
    const fine=out.some((v,s)=>v&&s%2),cut=fine?out:out.filter((_,s)=>s%2===0),n=fine?32:16;
    return{lines:Array.from({length:long/32},(_,i)=>cut.slice(i*n,i*n+n)),up:mod(5-shift)-5}}
  return{pitch,lines,home};
})();
