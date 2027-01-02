// Reads a MIDI file and turns part of it into a tune for the grid. The file never leaves the browser.
const Midi=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=x=>(x%12+12)%12,KINDS=['Piano','Bells','Organ','Guitar','Bass','Strings','Choir or strings','Brass','Reeds','Pipes','Synth lead','Synth pad','Effects','World','Percussion','Effects'];
  const words=b=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('latin1').decode(b)}};
  // Gives {parts, bpm, meter, words}. Times are in beats (quarter notes). A part is {name, program, notes:[{t,d,m}]}, drums left out.
  function read(buffer){
    const b=new Uint8Array(buffer),v=new DataView(b.buffer,b.byteOffset,b.length),tag=i=>String.fromCharCode(...b.subarray(i,i+4));
    let at=0;while(at<Math.min(b.length-14,4096)&&tag(at)!=='MThd')at++;if(b.length<22||tag(at)!=='MThd')throw Error('That is not a MIDI file.');
    const beat=v.getUint16(at+12);if(!beat||beat&0x8000)throw Error('This MIDI file counts film frames, not beats, so it cannot be used.');
    at+=8+v.getUint32(at+4);const parts=new Map(),bpm=[],lyric=[],text=[];let meter=null,track=0,count=0;
    for(;at+8<=b.length;track++){const end=Math.min(b.length,at+8+v.getUint32(at+4)),isTrack=tag(at)==='MTrk';let i=at+8;at=end;if(!isTrack)continue;
      let t=0,run=0,name='';const on=new Map(),program=Array(16).fill(0),mine=[];
      const size=()=>{let n=0,c;do{c=b[i++];n=n*128+(c&127)}while(c&128&&i<end);return n};
      const part=ch=>{const k=track*16+ch;if(!parts.has(k)){const p={ch,name:'',program:program[ch],notes:[]};parts.set(k,p);mine.push(p)}return parts.get(k)};
      const off=(ch,m)=>{const k=ch*128+m,s=on.get(k);if(s===undefined)return;on.delete(k);if(ch!==9&&t>s)part(ch).notes.push({t:s/beat,d:(t-s)/beat,m})};
      while(i<end){t+=size();let s=b[i];if(s&128)i++;else s=run;if(s<128||i>end)break;
        if(s===255){const kind=b[i++],n=size(),d=b.subarray(i,Math.min(end,i+n));i+=n;
          if(kind===3&&!name)name=words(d).replace(/[\0-\x1f]/g,'').trim().slice(0,40);else if(kind===5)lyric.push({t:t/beat,text:words(d)});else if(kind===1)text.push({t:t/beat,text:words(d)});
          else if(kind===0x51&&n===3)bpm.push({t:t/beat,bpm:6e7/((d[0]<<16|d[1]<<8|d[2])||5e5)});else if(kind===0x58&&n>=2&&!meter)meter=[d[0],2**d[1]];else if(kind===0x2f)break;continue}
        if(s>=240){i+=size();continue}
        run=s;const ch=s&15,x=b[i++]&127,kind=s>>4;if(kind===12){program[ch]=x;const p=parts.get(track*16+ch);if(p&&!p.notes.length)p.program=x;continue}if(kind===13)continue;
        const y=b[i++]&127;if(kind===9&&y){off(ch,x);on.set(ch*128+x,t);if(++count>2e5)throw Error('This MIDI file is too big.')}else if(kind===8||kind===9)off(ch,x)}
      for(const k of[...on.keys()])off(k>>7,k&127);for(const p of mine)p.name=name}
    const list=[...parts.values()].filter(p=>p.notes.length);if(!list.length)throw Error('There are no notes in this file.');
    // files made by playing along, or cut from longer ones, can start late and sit off the beat: find where the bars really are
    const size=bar({meter:meter||[4,4]}),every=list.flatMap(p=>p.notes),first=every.reduce((a,n)=>Math.min(a,n.t),1e99),some=every.filter((_,i)=>i%Math.ceil(every.length/2000)===0);
    const off=ph=>some.reduce((a,n)=>{const x=(n.t-ph)*2;return a+Math.abs(x-Math.round(x))},0)/some.length;let from=0,least=off(0)-.06;
    for(let k=1;k<48;k++){const e=off(k/48);if(e<least){least=e;from=k/48}}
    if(from){let most=-1,down=from;for(let k=0;k<size;k+=.5){const s=some.reduce((a,n)=>{const x=(n.t-from-k)/size;return a+(Math.abs(x-Math.round(x))*size<.1?Math.min(n.d,4)*(n.m<50?3:1):0)},0);if(s>most*1.02){most=s;down=from+k}}from=down}
    from+=Math.floor((first-from+.1)/size)*size;
    for(const p of list)p.notes=p.notes.filter(n=>n.t<first+4000);for(const q of[...every,...bpm,...lyric,...text])q.t-=from;
    for(const p of list){p.notes.sort((a,z)=>a.t-z.t||z.m-a.m);p.kind=KINDS[p.program>>3]}
    return{parts:list.filter(p=>p.notes.length),bpm:bpm.sort((a,z)=>a.t-z.t),meter:meter||[4,4],words:lyric.length>9?lyric:text.filter(w=>!/^@/.test(w.text)).length>20?text.filter(w=>!/^@/.test(w.text)):[]}}
  // one note at a time: where several sound together, the top one is the tune
  function top(notes){const out=[];for(const n of notes){const p=out.at(-1);if(p){if(n.t-p.t<.06){if(n.m>p.m){p.m=n.m;p.d=n.d}continue}if(p.t+p.d>n.t+.06){if(n.m<p.m&&p.t+p.d>=n.t+n.d-.06)continue;p.d=n.t-p.t}}out.push({...n})}return out}
  // how much each part looks like the one a singer would take, best first
  function rank(song){
    const last=Math.max(...song.parts.flatMap(p=>p.notes.slice(-1).map(n=>n.t)))+1,each=bar(song),mean=t=>t.reduce((a,q)=>a+q.m,0)/t.length;
    const bars=t=>{const m=new Map();for(const q of t){const k=Math.floor(q.t/each+.02);m.has(k)?m.get(k).push(q):m.set(k,[q])}return m};
    const all=song.parts.map(p=>{const tune=top(p.notes);return{part:p,tune,bars:bars(tune)}}),beat=(l,k)=>l.map(q=>Math.round((q.t-k*each)*4)).join(),key=l=>l.map(q=>mod(q.m)).join();
    // a band strums together: bars where another part has the same rhythm on other notes. A part doubling the tune has the same notes.
    const strum=a=>{let n=0;for(const[k,l]of a.bars)if(l.length>2&&all.some(o=>{const z=o!==a&&o.bars.get(k);return z&&z.length===l.length&&beat(z,k)===beat(l,k)&&key(z)!==key(l)}))n++;return n/a.bars.size};
    const list=all.map(a=>{const{part:p,tune:t}=a,n=t.length,mid=mean(t),beats=t.reduce((x,q)=>x+q.d,0),rate=n/Math.max(4,new Set(t.map(q=>Math.floor(q.t))).size),named=/vo(c|x|ice)|lead|melod|sing|lyric|karaoke/i.test(p.name);let s=0;
      if(named)s+=3;if(/back|harm|choir|bass|drum|pad|\bchord|string|rhythm/i.test(p.name))s-=2;
      s+=2*(n/p.notes.length)-1;s+=mid>=55&&mid<=81?1.5:-1.5;s+=rate>.5&&rate<3.5?1:-.5;s+=Math.min(1,beats/last*2);s+=Math.min(1,new Set(t.map(q=>q.m)).size/7);if(p.program>=32&&p.program<40)s-=3;if(p.ch===3)s+=.5;if(n<12)s-=2;
      if(!named&&/guitar|gtr/i.test(p.name))s-=1;const together=strum(a);s-=2*together;if(t.filter((q,i)=>i&&q.m!==t[i-1].m).length<n*.25)s-=1;
      const sung=song.words.length?song.words.filter(w=>t.some(q=>Math.abs(q.t-w.t)<.07)).length/song.words.length:0;
      return{...a,named,together,sung,score:s+5*sung}}).sort((a,z)=>z.score-a.score);
    // one singer is sometimes split over two parts, verse in one and chorus in the other: join parts that take turns
    const a=list[0],b=!a.named&&a.sung<.5&&list.slice(1).find(b=>{const both=[...b.bars.keys()].filter(k=>a.bars.has(k)).length;
      return b.score>0&&b.tune.length>11&&b.together<.5&&!/bass|drum|pad|\bchord|string|guitar|gtr/i.test(b.part.name)&&Math.abs(mean(a.tune)-mean(b.tune))<13&&both<=b.bars.size*.15&&b.bars.size-both>=a.bars.size*.25});
    if(b){const tune=top([...a.tune,...b.tune].sort((x,z)=>x.t-z.t||z.m-x.m)),name=p=>p.name||p.kind;list.unshift({part:{...a.part,name:`${name(a.part)} + ${name(b.part)}`,notes:tune},tune,score:a.score})}
    return list.map(({part,tune,score})=>({part,tune,score}))}
  const bar=song=>clamp(song.meter[0]*4/song.meter[1],1,12);
  // a guess at the chorus: the stretch that comes back most often, higher and busier than the rest
  function hook(tune,each,beats){
    const first=Math.floor(tune[0].t/each+.02),end=Math.ceil((tune.at(-1).t+.1)/each),marks=[];
    for(let k=first;k<end;k++){const n=tune.filter(q=>q.t>=k*each-.1&&q.t<(k+1)*each-.1);marks.push({key:n.map(q=>Math.round((q.t-k*each)*2)+':'+q.m).join(),n:n.length,high:n.reduce((a,q)=>a+q.m,0)/(n.length||1)})}
    const seen={};for(const m of marks)if(m.n>1)seen[m.key]=(seen[m.key]||0)+1;
    const wide=Math.max(1,Math.round(beats/each)),mean=marks.reduce((a,m)=>a+m.high*m.n,0)/marks.reduce((a,m)=>a+m.n,0);let best=first,most=-1e9;
    for(let k=0;k<=Math.max(0,marks.length-wide);k++){let s=k%4===0?1.5:k%2===0?.5:0;if(marks[k].n)s+=1;for(const m of marks.slice(k,k+wide))s+=(m.n?Math.min(4,(seen[m.key]||1)-1)*.5+(m.high-mean)*.12+Math.min(m.n,6)*.08:-1)*4/wide;if(s>most+1e-9){most=s;best=first+k}}
    return best}
  // the chord in every two beats, from everything but the drums
  function chordsAt(song,from,lines){return Array.from({length:lines*4},(_,i)=>{const a=from+i*2,z=a+2,w=Array(12).fill(0);let low=null;
    for(const p of song.parts)for(const n of p.notes){if(n.t>=z)break;const d=Math.min(z,n.t+n.d)-Math.max(a,n.t);if(d>.05){w[mod(n.m)]+=Math.min(d,4);if(n.t<a+.3&&(low===null||n.m<low))low=n.m}}
    const all=w.reduce((x,y)=>x+y,0);if(!all)return null;let best=null,most=0;
    for(let r=0;r<12;r++)for(const q of['M','m']){const s=w[r]*1.2+w[(r+(q==='M'?4:3))%12]+w[(r+7)%12]+(low!==null&&mod(low)===r?all*.35:0);if(s>most){most=s;best=[r,q]}}return best})}
  // the words sung in each line, if the file has any
  function wordsAt(song,from,lines){if(!song.words.length)return null;const spaced=song.words.filter(w=>/\s/.test(w.text)).length>song.words.length*.15;
    return Array.from({length:lines},(_,i)=>song.words.filter(w=>w.t>=from+i*8-.1&&w.t<from+i*8+7.9).map(w=>/-\s*$/.test(w.text)?w.text.replace(/-\s*$/,'').replace(/^[\\/]/,' '):spaced?w.text.replace(/^[\\/]/,' '):w.text.trim()+' ').join('').replace(/[^\p{L}\p{N}' ,.!?]+/gu,' ').replace(/\s+/g,' ').trim())}
  // how many beats early the singer comes in, as in "never gonna" before "give": a quick run of notes after a longer one, with no gap before the beat
  function early(tune,from){let best=0,most=1.6;tune.forEach((n,i)=>{const z=tune[i+1];if(n.t<from-2.1||n.t>from-.2||!z||z.t>from+1)return;let gap=0;for(let k=i;k+1<tune.length&&tune[k].t<from-.1;k++)gap=Math.max(gap,tune[k+1].t-tune[k].t);const s=(i?n.t-tune[i-1].t:9)/gap;if(s>=most){most=s;best=Math.ceil(from-n.t-.1)}});return best}
  // what to sing when there are no words: la flows, but na keeps fast notes that barely move apart
  function filler(lines){const l=lines.map(l=>l.filter(q=>q>0)).filter(l=>l.length),all=l.flat();return all.length>=l.length*10&&all.filter((m,i)=>i&&Math.abs(m-all[i-1])<2).length>=(all.length-1)*.7?'na':'la'}
  // lines of 8 beats starting at the given beat, ready for the grid, or null if nobody sings there
  function cut(song,tune,start,lines){
    const pickup=early(tune,start),from=start-pickup;
    const total=lines*32,put=[];
    for(const n of tune){const s=Math.round((n.t-from)*4);if(n.t<from-.12||s>=total)continue;const at=Math.max(0,s),p=put.at(-1);if(p&&p.s>=at){if(n.d<p.d)continue;put.pop()}put.push({s:at,e:Math.max(at+1,Math.round((n.t+n.d-from)*4)),m:n.m,d:n.d})}
    if(!put.length)return null;const shift=Hum.home(put.map(n=>({v:n.m,w:clamp(n.d*2,.5,2)}))),out=Array(total).fill(0);let stop=0;
    put.forEach((n,i)=>{const next=Math.min(total,put[i+1]?.s??total),e=next-n.e>=2?n.e:next;let q=n.m+shift;while(q<GRID.low)q+=12;while(q>GRID.high)q-=12;
      if(n.s>stop)out[stop]=-1;out[n.s]=q;for(let s=Math.ceil((n.s+1)/32)*32;s<e;s+=32)out[s]=q;stop=e});
    if(stop<total)out[stop]=-1;for(let s=0;s<total;s+=32)if(!out[s])out[s]=-1;
    const fine=out.some((v,s)=>v&&s%2),used=fine?out:out.filter((_,s)=>s%2===0),n=fine?32:16,up=mod(5-shift)-5,w=wordsAt(song,from,lines);
    const speed=song.bpm.filter(q=>q.t<=from+1).at(-1)?.bpm||120,grid=Array.from({length:lines},(_,i)=>used.slice(i*n,i*n+n)),sound=filler(grid);
    return{lines:grid,up,sound,bpm:clamp(Math.round(speed),50,200),pickup,chords:chordsAt(song,start,lines).map(c=>c&&[mod(c[0]-up),c[1]]),
      words:w&&w.some(Boolean)?grid.flatMap((l,i)=>l.some(m=>m>0)?[w[i]||sound]:[]).join('\n'):null}}
  return{read,rank,hook,bar,cut};
})();
