// Turns humming (or playing the live keys) into a tune for the grid. Everything happens in the browser.
const Hum=(()=>{
  const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]},SCALE=[0,2,4,5,7,9,11],LOW=60,HIGH=76;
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
  // frames: {t, hz, level, hit} every 20 ms or so, t in seconds from the first beat. hit marks a note known to start there.
  // Gives grid lines of 16 half beats: a MIDI note, 0 to hold, -1 to rest. null if there was no tune in it.
  function lines(frames,bpm,most){
    const step=30/bpm,f=frames.map(q=>({t:q.t,m:q.hz?12*Math.log2(q.hz/440)+69:null,level:q.level,hit:q.hit}));
    // smooth out single odd readings and jumps of an octave
    const m=f.map((q,i)=>{if(q.m===null)return null;const near=f.slice(Math.max(0,i-3),i+4).filter(z=>z.m!==null).map(z=>z.m);return near.length<3?null:median(near)});
    const sung=m.filter(v=>v!==null);if(sung.length<8)return null;
    const mid=median(sung),all=m.map(v=>v===null?null:v-mid>14?v-12:mid-v>14?v+12:v);
    // how far off the piano this person is, taken out before rounding
    let sx=0,sy=0;for(const v of all)if(v!==null){sx+=Math.cos(v*2*Math.PI);sy+=Math.sin(v*2*Math.PI)}
    const bend=Math.atan2(sy,sx)/(2*Math.PI),note=all.map(v=>v===null?null:v-bend);
    // where notes begin: after silence, at a jump in pitch, or after a dip in loudness
    const starts=[];let last=null,gap=9;
    for(let i=2;i<f.length-3;i++){const v=note[i];if(v===null){gap++;continue}
      const before=note[i-2],after=note[i+3],loud=Math.max(...f.slice(Math.max(0,i-8),i-2).map(q=>q.level),0),soon=Math.max(...f.slice(i+1,i+7).map(q=>q.level));
      const dip=f[i].level<.55*Math.min(loud,soon)&&f[i].level<=f[i-1].level&&f[i].level<=f[i+1].level,jump=before!==null&&after!==null&&Math.abs(after-before)>.7&&Math.abs(v-before)<=Math.abs(after-before)*.75;
      if((f[i].hit||gap>2||dip||jump)&&(last===null||f[i].t-last>.09)){starts.push({t:f[i].t,again:f[i].hit||dip||gap>2});last=f[i].t}gap=0}
    // people come in a touch late, and so does sound through a microphone
    let late=0,least=1e9;for(let d=-.05;d<=.2;d+=.01){let off=Math.abs(d-.06)*.4*starts.length;for(const s of starts)off+=Math.abs((s.t-d)/step-Math.round((s.t-d)/step))*step;if(off<least){least=off;late=d}}
    const total=most*16,cells=[];
    for(let s=0;s<total;s++){const a=s*step+late,inside=f.flatMap((q,i)=>q.t>=a+step*.12&&q.t<a+step*.95?[i]:[]),v=inside.map(i=>note[i]).filter(q=>q!==null);
      const again=starts.some(q=>q.again&&Math.round((q.t-late)/step)===s);
      cells.push(inside.length&&v.length>=inside.length*.45?{v:median(v.slice(v.length>4?1:0)),again}:null)}
    while(cells.length&&!cells.at(-1))cells.pop();if(!cells.some(Boolean))return null;
    // move it into the key of C, where the grid lives: the shift that leaves the fewest notes off the scale, and sounds most like home
    const on=cells.filter(Boolean).map(c=>Math.round(c.v)),end=on.at(-1);let shift=0,top=-1e9;
    for(let k=-60;k<=60;k++){let p=0;for(const v of on){const q=v+k;p+=(SCALE.includes((q%12+12)%12)?1:-1.2)-(q<LOW||q>HIGH?.9:0)-Math.abs(q-67)*.004}
      const home=((end+k)%12+12)%12,first=((on[0]+k)%12+12)%12;p+=(home===0?.9:home===7||home===4?.3:0)+([0,4,7].includes(first)?.4:0);if(p>top){top=p;shift=k}}
    const fit=v=>{let q=Math.round(v)+shift;while(q<LOW)q+=12;while(q>HIGH)q-=12;if(q<LOW)q+=12;if(!SCALE.includes(q%12))q+=v+shift>q&&SCALE.includes((q+1)%12)?1:-1;return q};
    const out=[];let now=null;
    cells.forEach((c,s)=>{const q=c?fit(c.v):-1;out.push(q===now&&!(c&&c.again)&&s%16?0:q);now=q});
    while(out.length%16)out.push(out.length&&now===-1?0:(now=-1));
    return Array.from({length:out.length/16},(_,i)=>out.slice(i*16,i*16+16))}
  return{pitch,lines};
})();
