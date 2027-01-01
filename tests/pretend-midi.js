// a made-up pop song: verse, chorus, verse, chorus, with drums, chords, bass and words
// late starts it that many beats in, as files cut from longer recordings do
module.exports=(one=false,late=0)=>{const B=480,V=n=>{const o=[n&127];while(n>>=7)o.unshift(n&127|128);return o},T=s=>[...Buffer.from(s)],meta=(k,d)=>[255,k,...V(d.length),...d];
  const VERSE=[[0,57],[1,57],[2,60],[3,59],[4,57],[6,55],[8,57],[9,57],[10,60],[11,62],[12,60]],HOOK=[[0,69],[.75,69],[1.5,72],[2,71],[3,69],[4,67],[5,64],[6,66],[6.5,67],[8,69],[8.75,69],[9.5,72],[10,74],[11,72],[12,71],[14,69]];
  const song=[];[[VERSE,0],[HOOK,16],[VERSE,32],[HOOK,48]].forEach(([p,at])=>p.forEach(([t,m],i)=>song.push([at+t,m-2,Math.min((p[i+1]?.[0]??15.5)-t,2)*.9])));
  const ev=(ch,l)=>l.flatMap(([t,m,d])=>[[t,1,[144|ch,m,90]],[t+d,0,[144|ch,m,0]]]);
  const chords=[],bass=[],drums=[];for(let b=0;b<64;b+=4){const[r,q]=[[7,3],[3,4],[10,4],[5,4]][b/4%4];for(const x of[0,q,7])chords.push([b,48+r+x,3.9]);bass.push([b,36+r,3.5]);for(let k=0;k<4;k++)drums.push([b+k,k%2?38:36,.2])}
  const lyr=song.map(([t],i)=>[t,0,meta(5,T(i%3===2?'moon ':i%3?'dy ':'mud-'))]);
  const pack=(name,l,head=[])=>{let at=0,run=0;const o=[0,...meta(3,T(name)),...head];for(const[t,,d]of l.sort((a,z)=>a[0]-z[0]||a[1]-z[1])){const k=Math.round((t+late)*B);o.push(...V(k-at));at=k;if(d[0]===run&&d[0]<240)o.push(...d.slice(1));else o.push(...d);run=d[0]<240?d[0]:0}o.push(0,255,47,0);return[...T('MTrk'),...[24,16,8,0].map(s=>o.length>>s&255),...o]};
  const head=[0,...meta(0x51,[7,0xa1,0x20]),0,...meta(0x58,[4,2,24,8])],bits=[['Synth Strings',ev(0,chords)],['Bass',ev(1,bass)],['Lead Vocal <b>',[...ev(3,song),...lyr]],['Kit',ev(9,drums)]];
  const tracks=one?[pack('All in one',bits.flatMap(b=>b[1]),head)]:[pack('Tempo',[],head),...bits.map(b=>pack(...b))];
  return Buffer.from([...T('MThd'),0,0,0,6,0,one?0:1,0,tracks.length,B>>8,B&255,...tracks.flat()])};
