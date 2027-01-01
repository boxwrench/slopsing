// The living sky. Every voice pours paint into one shared current.
// Pitch sets how high its paint climbs (bass parts run through the water instead), loudness how much there is.
// Where two voices meet, notes in harmony circle each other and trade colours; clashing notes scatter.
// Colours are never mixed on the palette, which makes mud. Pure dabs of each go side by side and the eye does the rest.
// The choir, the tune and the words set the currents, so every combination paints its own sky.
const Sky=(()=>{
  // each creature's hand: length and width of a dab, pace, how tightly it swirls, how far it wanders
  const HANDS={plain:[24,7,1,1,.3],ogre:[40,14,.6,.6,.2],bruno:[18,9,1.1,.8,.5],theo:[44,7,1,.9,.15],ada:[26,6,.9,1.8,.25],pip:[13,10,1.25,1.1,.8],tot:[24,10,.85,1.4,.4],squeak:[11,5,1.6,1.3,1],cat:[36,4,1.3,.7,.35],elephant:[34,13,.75,1.6,.2]};
  const MOST=420,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t;
  // how well two notes agree, by the semitones between them: 1 for the same note, 0 for the sourest
  const AGREE=[1,0,.3,.75,.8,.85,.05,1,.75,.8,.35,.1];
  const agree=(a,b)=>a&&b?AGREE[Math.abs(Math.round(12*Math.log2(a/b)))%12]:.5;
  const dice=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.codePointAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822519)+0x9e3779b9|0;return((h^h>>>13)>>>0)/4294967296}};
  const make=()=>({name:null,t:0,paint:[],voices:new Map(),waves:[]});
  function tune(s,name){if(s.name===name)return;s.name=name;const d=dice(name);s.lean=d()*6.3;s.waves=Array.from({length:4},()=>({x:(d()-.5)*9,y:(d()-.5)*9,t:(d()-.5)*.9,at:d()*6.3,by:.5+d()*.9}));s.spin=Array.from({length:8},()=>d()<.5?-1:1)}
  // where a voice's paint is heading
  function home(s,v,i,all,W,H,line){
    const deep=/^(bass|bom)$/.test(v.part),p=v.hz?clamp((12*Math.log2(v.hz/440)+69-38)/46,0,1):.45,mid=all.reduce((a,o)=>a+o.x*o.amp,0)/all.reduce((a,o)=>a+o.amp,1e-6);
    const x=mix(v.x,mid,.25)+W*.24*Math.sin(s.t*.22+i*2.4+s.lean);
    return{x:clamp(x,W*.06,W*.94),y:deep?mix(H*.96,line+(H-line)*.25,p):line*clamp(mix(.95,.08,p)+.1*Math.sin(s.t*.31+i*1.7),.05,.95)}}
  // move everything on by dt seconds; returns the dabs to paint
  function step(s,voices,W,H,line,dt,rand=Math.random){
    s.t+=dt;const u=clamp(W/1000,.5,1.3),R=W*.3,out=[],on=voices.filter(v=>v.amp>.06);
    on.forEach((v,i)=>{
      const was=s.voices.get(v.key),h=home(s,v,i,on,W,H,line),f=1-Math.exp(-dt*5);
      const q={...v,spin:s.spin[i%8],cx:was?mix(was.cx,h.x,f):h.x,cy:was?mix(was.cy,h.y,f):h.y,hit:v.amp-(was?.amp??0)>.16,due:(was?.due||0)+v.amp*20*dt};s.voices.set(v.key,q);
      const hand=HANDS[v.id]||HANDS.plain,drop=ring=>{if(s.paint.length>=MOST)return;const a=ring??-.5+(rand()-.5)*2.2,go=(ring===undefined?60+rand()*90:190)*u*hand[2],far=Math.sqrt(rand())*R*.95,to=rand()*6.3;
        s.paint.push({key:v.key,x:ring===undefined?v.x:q.cx,y:ring===undefined?v.y:q.cy,vx:Math.cos(a)*go,vy:Math.sin(a)*go,age:0,life:3+rand()*4,pal:v.pal,other:null,share:0,sour:0,dx:Math.cos(to)*far,dy:Math.sin(to)*far*.55,hand,size:.6+v.amp*.7+rand()*.3,gone:rand()*hand[0]*u,tx:q.cx,ty:q.cy})};
      // a beat lands as a ring; a voice flows
      if(v.part==='beat'&&q.hit){const from=rand()*6.3;for(let k=0;k<11;k++)drop(from+k*.571)}
      while(q.due>=1){q.due--;drop()}});
    for(const k of s.voices.keys())if(!on.some(v=>v.key===k))s.voices.delete(k);
    const live=[...s.voices.values()];
    s.paint=s.paint.filter(p=>{
      p.age+=dt;if(p.age>p.life||p.x<-60||p.x>W+60||p.y>H+40)return false;
      const own=s.voices.get(p.key),[len,wide,pace,curl,roam]=p.hand;if(own){p.tx=own.cx+p.dx;p.ty=own.cy+p.dy}
      let a=s.lean*.15;for(const w of s.waves)a+=Math.sin(p.x/W*w.x+p.y/H*w.y+s.t*w.t+w.at)*w.by;
      const go=95*u*pace;let wx=Math.cos(a)*go*1.3,wy=Math.sin(a)*go*.8;
      const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy)+1,near=Math.exp(-d*d/(R*R*.3));
      wx+=dx/d*go*(1-near)*1.1-dy/d*go*near*curl*(own?.spin||1);wy+=dy/d*go*(1-near)*1.5+dx/d*go*near*curl*(own?.spin||1);
      for(const o of live){if(o.key===p.key)continue;const ox=o.cx-p.x,oy=o.cy-p.y,e=Math.hypot(ox,oy)+1,n=o.amp*(1-e/(R*1.25));if(n<=0)continue;
        const g=own?agree(own.hz,o.hz):.5;
        if(g<.4){const k=(1-g)*n*go*9;wx+=(rand()-.5)*k-ox/e*go*n;wy+=(rand()-.5)*k-oy/e*go*n;p.sour=Math.min(.85,p.sour+n*dt*1.2)}
        else{wx+=(ox/e*.5-oy/e*o.spin)*go*n*g*1.5;wy+=(oy/e*.5+ox/e*o.spin)*go*n*g*1.5;if(p.other!==o.pal&&n*g>.25&&rand()<dt*2)p.other=o.pal;if(p.other)p.share=Math.min(.5,p.share+n*g*dt*.5)}}
      wx+=(rand()-.5)*go*roam;wy+=(rand()-.5)*go*roam;
      const wet=p.y>line;if(wet&&p.ty>line){wy*=.3;wx*=1.25}
      const f=1-Math.exp(-dt*3.2);p.vx+=(wx-p.vx)*f;p.vy+=(wy-p.vy)*f;if(p.y<12&&p.vy<0)p.vy*=.5;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.gone+=Math.hypot(p.vx,p.vy)*dt;const l=len*u*p.size;
      if(p.gone>l*1.15){p.gone=0;const j=(rand()-.5)*34,pal=rand()<p.share?p.other:p.pal,c=rand()<p.sour?pal.odd:[pal.light,pal.light,pal.base,pal.base,pal.base,pal.odd][rand()*6|0];out.push({x:p.x,y:p.y,a:Math.atan2(p.vy*(wet?.35:1),p.vx),l,w:wide*u*p.size*(wet?.8:1),c:c.map(q=>clamp(q+j,0,255)),al:.92*Math.min(1,(p.life-p.age)*1.6),key:p.key})}
      return true});
    return out}
  return{make,tune,step,home,agree,HANDS,MOST};
})();
