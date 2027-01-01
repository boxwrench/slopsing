// The living sky: a painting the music grows while it plays.
// Every note plants a form that spreads for as long as it is held. Pitch sets how high it sits (bass parts grow in the
// water) and the place in the song sets how far across, so a tune writes itself over the picture. Notes in one breath are
// joined by a stem. Voices in harmony hang garlands between their forms and lend each other colours; clashing ones shatter.
// Around all that, wind carries the colours of the sky in swirls about whatever has just grown.
// The creatures, tune and words throw the dice, so every combination grows its own picture, and each time round adds to it.
// Colours are never mixed on the palette, which makes mud. Pure dabs go side by side and the eye does the rest.
const Sky=(()=>{
  const TAU=Math.PI*2,{sin,cos,sqrt,floor,hypot,atan2}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t;
  // Forms. k counts dabs from the middle outwards, c is the spacing, q holds this one's dice: turn (0 to 1), spin (1 or -1)
  // and count (0 to 5). Each gives [x, y, angle, length, colour]; colour is 0 light, 1 main, 2 odd.
  const FORMS={
    rose:(k,c,q)=>{const a=k*(.4+q.turn*.22)*q.spin,r=c*sqrt(k)*1.05;return[r*cos(a),r*sin(a),a+1.57*q.spin,1,k<5?2:k%5<2?0:1]},
    sunflower:(k,c,q)=>{const a=k*2.39996*q.spin,r=c*sqrt(k)*1.1;return[r*cos(a),r*sin(a),a,k<16?.6:1.25,k<16?2:k%3?1:0]},
    ripples:(k,c,q)=>{const j=floor(sqrt(k/3)),a=(k-3*j*j)/(6*j+3)*TAU+q.turn*6,r=c*1.8*j;return[r*cos(a),r*sin(a)*.5,atan2(cos(a)*.5,-sin(a)),1,j%3===2?2:j%2]},
    river:(k,c,q)=>{const x=floor(k/5)*c*1.25,w=c*(7+q.count),y=sin(x/w+q.turn*6)*c*3.4+(k%5-2)*c*.85;return[x*q.spin,y,atan2(cos(x/w+q.turn*6)*c*3.4/w,1)*q.spin,1,k%5===2?0:k%5===4?2:1]},
    clouds:(k,c,q)=>{const s=sqrt(k),a=-(k*.77%Math.PI),l=(k%4-1.5)*c*s*.75,r=c*s*(.5+.12*(k%4%3));return[l+r*cos(a),r*sin(a)*.9,a+1.57,1,a<-.9&&a>-2.2?0:k%9?1:2]},
    burst:(k,c,q)=>{const m=9+q.count*2,a=(k%m)/m*TAU+q.turn*6,r=c*(1.2+floor(k/m)*1.75);return[r*cos(a),r*sin(a),a,1.1,floor(k/m)%3===1?2:k%2]},
    shoal:(k,c,q)=>{const a=k*2.4,r=c*sqrt(k)*1.2,t=q.turn*6,x=r*cos(a)*1.7,y=r*sin(a)*.6+sin(x/c*.25)*c*2;return[x*cos(t)-y*sin(t),x*sin(t)*.6+y*cos(t),t+sin(k*.3)*.5,1,k%4?k%2:2]},
    moon:(k,c,q)=>{const j=floor(sqrt(k/5)),a=q.turn*6+((k*.618)%1-.5)*(3.9-j*.25),r=c*(4.5+j*.95);return[r*cos(a),r*sin(a),a+1.57,1.15,j%3===0?0:k%6?1:2]},
    twins:(k,c,q)=>{const s=sqrt(k),a=s*1.25*q.spin+(k%2)*Math.PI+q.turn*6;return[c*s*1.2*cos(a),c*s*1.2*sin(a),a+1.25*q.spin,1.1,k%2?0:k%7?1:2]}};
  // each creature's hand: what it grows, length and width of a dab, spacing, dabs a second
  const HANDS={plain:['rose',22,7,8,70],ogre:['clouds',34,14,13,60],bruno:['burst',22,9,10,85],theo:['river',36,7,8,95],ada:['rose',24,8,8.5,85],pip:['ripples',18,7,8,90],tot:['sunflower',22,9,8.5,90],squeak:['shoal',13,6,7.5,100],cat:['moon',26,5,6.5,90],elephant:['twins',32,11,11,75]};
  const MOST={forms:40,drops:120,wind:170};
  // how well two notes agree, by the semitones between them: 1 for the same note, 0 for the sourest
  const AGREE=[1,0,.3,.75,.8,.85,.05,1,.75,.8,.35,.1],step12=hz=>12*Math.log2(hz/440)+69;
  const agree=(a,b)=>a&&b?AGREE[Math.abs(Math.round(12*Math.log2(a/b)))%12]:.5;
  const dice=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.codePointAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822519)+0x9e3779b9|0;return((h^h>>>13)>>>0)/4294967296}};
  const make=()=>({name:null,t:0,forms:[],drops:[],wind:[],eyes:[],voices:new Map()});
  function tune(s,name){if(s.name===name)return;s.name=name;const d=s.dice=dice(name);s.lean=d()*TAU;s.waves=Array.from({length:4},()=>({x:(d()-.5)*9,y:(d()-.5)*9,t:(d()-.5)*.7,at:d()*TAU,by:.5+d()*.9}));s.seats=Array.from({length:8},()=>d())}
  const deep=v=>/^(bass|bom)$/.test(v.part);
  // where a voice's next form goes
  function home(s,v,i,W,H,line){
    const p=v.hz?clamp((step12(v.hz)-38)/46,0,1):.3+.5*s.seats[(i+3)%8],along=((v.at??s.t*.06)+(v.part==='lead'?0:s.seats[i%8]))%1;
    return{x:W*mix(.05,.95,along),y:deep(v)?mix(H*.97,line+(H-line)*.2,p):line*mix(.9,.1,p)}}
  // move everything on by dt seconds; returns the dabs to paint, oldest first
  function step(s,voices,W,H,line,dt,rand=Math.random){
    s.t+=dt;const u=clamp(W/1000,.45,1.3),room=clamp(W/900,.4,1),out=[],on=voices.filter(v=>v.amp>.06),d=s.dice,wet=y=>y>line;
    const lay=(key,x,y,a,l,w,pal,tone,al=.93)=>{const j=(rand()-.5)*30,c=[pal.light,pal.base,pal.odd][tone];out.push({key,x,y,a,l,w,c:c.map(q=>clamp(q+j,0,255)),al})};
    const plant=f=>{if(f.kind!=='bloom'&&d()>room+.15)return;if(s.forms.length>=MOST.forms)s.forms.shift();s.forms.push({k:0,due:0,turn:d(),spin:d()<.5?-1:1,count:floor(d()*6),...f})};
    /* wind: the sky's own colours, circling what has grown */
    const loud=on.reduce((a,v)=>a+v.amp,0);
    if(loud>0&&s.wind.length<Math.min(MOST.wind,50+loud*45)*clamp(W*H/5e5,.4,1))s.wind.push({x:rand()*W,y:rand()*H,vx:0,vy:0,age:0,life:2+rand()*4,gone:rand()*20});
    const SKY=[[132,160,232],[196,176,240],[255,190,196],[255,208,150]],SEA=[[170,150,220],[92,120,206],[48,84,168],[36,48,120]];
    s.eyes=s.eyes.filter(e=>(e.age+=dt)<9);
    s.wind=s.wind.filter(p=>{
      p.age+=dt;if(p.age>p.life||p.x<-40||p.x>W+40||p.y<-30||p.y>H+20)return false;
      let a=s.lean*.15;for(const w of s.waves)a+=sin(p.x/W*w.x+p.y/H*w.y+s.t*w.t+w.at)*w.by;
      const go=70*u;let wx=cos(a)*go,wy=sin(a)*go*.7,pal=null,best=.25;
      for(const e of s.eyes){const ex=e.x-p.x,ey=e.y-p.y,r=hypot(ex,ey)+1,n=Math.exp(-r*r/(e.r*e.r*2.2))*(1-e.age/9);wx+=(-ey/r*e.spin+ex/r*.1)*go*2.6*n;wy+=(ex/r*e.spin+ey/r*.1)*go*2.6*n;if(n>best){best=n;pal=e.pal}}
      if(wet(p.y))wy*=.25;const f=1-Math.exp(-dt*4);p.vx+=(wx-p.vx)*f;p.vy+=(wy-p.vy)*f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.gone+=hypot(p.vx,p.vy)*dt;
      if(p.gone>24*u){p.gone=0;const sea=wet(p.y),ramp=sea?SEA:SKY,h=clamp(sea?(p.y-line)/(H-line):p.y/line,0,.999)*3,c=ramp[clamp(floor(h+rand()),0,3)],tint=pal&&rand()<best*.6;
        lay('wind',p.x,p.y,atan2(p.vy,p.vx),26*u,7*u,tint?pal:{light:c,base:c,odd:c},tint?rand()*2|0:0,.6)}
      return true});
    /* voices: listen for new notes */
    on.forEach((v,i)=>{
      const was=s.voices.get(v.key),q={...v,pal:v.pal,note:was?.note??null,turn:was?.turn||0,form:was?.form,last:was?.last,since:(was?.since??9)+dt,due:(was?.due||0)+v.amp*9*dt};s.voices.set(v.key,q);
      const hit=v.amp-(was?.amp??0)>.14,hand=HANDS[v.id]||HANDS.plain;let fresh=!was;
      // vibrato and slides are not new notes: the pitch has to settle somewhere else first
      if(v.hz){const m=step12(v.hz);if(q.note===null||Math.abs(m-q.note)>.7){q.turn+=dt;if(q.turn>.05||fresh){fresh=true;q.note=m;q.turn=0}}else q.turn=0}else fresh=hit&&q.since>.12;
      if(fresh||(hit&&q.since>.3)){
        const h=home(s,v,i,W,H,line),beat=v.part==='beat',x=h.x+(d()-.5)*W*.06,y=h.y+(d()-.5)*line*.12;
        const pals=on.filter(o=>o.key!==v.key).map(o=>({o,g:agree(v.hz,o.hz)})).sort((a,b)=>b.g-a.g),friend=pals.find(z=>z.g>.6)?.o,foe=pals.some(z=>z.g<.32);
        // a stem from the last note of the same breath
        if(q.last&&q.since<1.6&&!beat&&v.hz&&Math.abs(q.last.x-x)<W*.4)plant({key:v.key,kind:'stem',from:q.last,to:{x,y},n:Math.round(hypot(x-q.last.x,y-q.last.y)/(9*u)),rate:110,pal:v.pal,hand,u});
        q.form={key:v.key,kind:'bloom',x,y,n:Math.round((beat?26:170)*room),rate:hand[4]*(beat?5:1),pal:v.pal,friend:friend?.pal,sour:foe&&!friend?.7:foe?.25:0,hand,u:u*(beat?.8:.8+v.amp*.5),held:!beat,flat:wet(y)?.4:1,still:0};plant(q.form);q.form=s.forms.at(-1);
        // voices that land together
        for(const{o,g}of pals){const b=s.voices.get(o.key);if(!b?.last||b.since>.3||(g>=.32&&g<=.7))continue;plant({key:v.key,kind:g>.7?'garland':'crack',from:{x,y},to:b.last,n:Math.min(60,Math.round(hypot(x-b.last.x,y-b.last.y)/(11*u))),rate:90,pal:v.pal,friend:o.pal,hand,u})}
        q.last={x,y};q.since=0;s.eyes.push({x,y,r:(beat?60:110)*u,spin:s.forms.at(-1).spin,age:0,pal:v.pal});if(s.eyes.length>14)s.eyes.shift()}
      // a little paint travels from the mouth to feed what is growing
      while(q.due>=1){q.due--;if(q.last&&s.drops.length<MOST.drops)s.drops.push({key:v.key,x:v.x,y:v.y,to:q.last,bend:(rand()-.5)*.9,at:0,pal:v.pal,hand,gone:0,from:{x:v.x,y:v.y}})}});
    for(const[k]of s.voices)if(!on.some(v=>v.key===k))s.voices.delete(k);
    s.drops=s.drops.filter(p=>{p.at+=dt*.75;if(p.at>=1)return false;const e=p.at*p.at*(3-2*p.at),dx=p.to.x-p.from.x,dy=p.to.y-p.from.y,b=sin(e*Math.PI)*p.bend,x=p.from.x+dx*e-dy*b,y=p.from.y+dy*e+dx*b,go=hypot(x-p.x,y-p.y);p.gone+=go;
      if(p.gone>20*u){p.gone=0;lay(p.key,x,y,atan2(y-p.y,x-p.x),p.hand[1]*u*.55,p.hand[2]*u*.6,p.pal,rand()*2|0,.8)}p.x=x;p.y=y;return true});
    /* growth */
    s.forms=s.forms.filter(f=>{
      const v=s.voices.get(f.key);if(f.held&&(!v||v.form!==f)){f.still+=dt;if(f.still>.12)return false}
      f.due+=f.rate*dt;const[kind,len,wide,gap]=f.hand;
      for(;f.due>=1&&f.k<f.n;f.due--,f.k++){const k=f.k,z=f.u,lend=f.friend&&rand()<.3;
        if(f.kind==='bloom'){
          let[x,y,a,l,tone]=FORMS[kind](k,gap*z,f);if(f.sour&&rand()<f.sour){x+=(rand()-.5)*gap*z*7;y+=(rand()-.5)*gap*z*7;a+=(rand()-.5)*2.4;tone=2}
          if(f.flat<1){y*=f.flat;a=atan2(sin(a)*f.flat,cos(a))}
          lay(f.key,f.x+x,f.y+y,a+(rand()-.5)*.2,len*z*l,wide*z,lend?f.friend:f.pal,tone);continue}
        const e=(k+1)/f.n,dx=f.to.x-f.from.x,dy=f.to.y-f.from.y,at=f.kind==='garland'?sin(e*Math.PI)*.22:f.kind==='stem'?sin(e*Math.PI)*.16*f.spin:((k%4)-1.5)*.05;
        // garlands hang down, stems curl, cracks zigzag
        const x=f.from.x+dx*e-(f.kind==='garland'?0:dy*at),y=f.from.y+dy*e+(f.kind==='garland'?hypot(dx,dy)*at:dx*at),a=atan2(dy,dx)+(f.kind==='crack'?(k%2?1:-1):cos(e*Math.PI)*.5*(f.kind==='stem'?f.spin:1));
        if(f.kind==='garland'){lay(f.key,x,y,a,15*z,6*z,k%2?f.friend:f.pal,1);if(k%5===2)lay(f.key,x,y+7*z,1.57,11*z,8*z,k%2?f.pal:f.friend,0)}
        else if(f.kind==='crack')lay(f.key,x+(rand()-.5)*14*z,y+(rand()-.5)*14*z,a,17*z,4*z,k%2?f.friend:f.pal,2);
        else{lay(f.key,x,y,a,17*z,5*z,f.pal,1);if(k%4===1){const q=a+(k%8<4?1:-1)*.9;lay(f.key,x+cos(q)*9*z,y+sin(q)*9*z,q,15*z,6*z,f.pal,0)}}}
      return f.k<f.n});
    return out}
  return{make,tune,step,home,agree,HANDS,FORMS,MOST};
})();
