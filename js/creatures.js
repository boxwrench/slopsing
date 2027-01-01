// The painted creatures. Each is a stack of brush dabs, painted three times over with small
// disagreements (a tooth more, a finger fewer), then flicked through like a bad video model.
const LOOKS=(()=>{
  const el=(x,y,rx,ry,r=0)=>{const p=new Path2D;p.ellipse(x,y,rx,ry,r,0,7);return p},P=s=>new Path2D(s);
  const pal=(shade,base,light,odd)=>({shade,base,light,odd});
  const SKIN=pal([150,70,120],[244,160,130],[255,226,190],[120,170,220]),WHITE=pal([150,150,210],[240,232,226],[255,255,246],[255,200,170]),LEAF=pal([24,70,110],[62,150,92],[190,222,110],[240,140,160]),GOLD=pal([170,70,60],[250,182,40],[255,240,130],[240,110,60]),PINK=pal([150,50,130],[244,120,160],[255,214,214],[255,240,150]),DARK=pal([20,16,60],[58,40,92],[120,96,150],[190,80,80]);
  // petals, fingers and the like: n shapes fanned about a point
  const fan=(p,n,x,y,r0,r1,w,a0,a1,c,d=26)=>{for(let i=0;i<n;i++){const a=a0+(a1-a0)*(n<2?0:i/(n-1)),m=(r0+r1)/2;p.shape(el(x+Math.cos(a)*m,y+Math.sin(a)*m,(r1-r0)/2,w,a),c,d)}};
  return{
  ogre:{size:1,pal:pal([112,44,104],[214,118,50],[255,216,124],[96,110,190]),eyes:[[352,112,17,'#3b6ea8'],[412,98,21,'#3b6ea8'],[458,124,12,'#a8503b']],teeth:5,
    back(p){for(const[x,f]of[[120,-1],[330,1]]){p.shape(P(`M${x} 70 C${x+70*f} 40 ${x+96*f} -40 ${x+44*f} -96 C${x+60*f} -30 ${x+6*f} -6 ${x-44*f} 44Z`),GOLD,90);for(let i=0;i<4;i++)p.line([[x+(6+i*16)*f,34-i*26],[x+(52+i*10)*f,26-i*30]],[150,70,40],7)}},
    front(p,b){p.shape(P('M84 210 C40 20 180 -16 290 4 C420 0 470 60 440 104 C330 70 180 80 130 200Z'),pal([150,60,70],[226,134,54],[255,226,150],[255,250,220]),330);for(let i=0;i<4;i++)p.line([[140+i*72,116-i*18],[190+i*66,22+i*6+b*4]],[255,240,196],17)}},
  bruno:{size:.74,pal:pal([92,40,128],[234,96,84],[255,200,154],[70,150,180]),eyes:[[398,108,22,'#2f7f6b']],teeth:15,rows:2,
    back(p){p.shape(el(118,214,52,70,.1),SKIN,130);p.shape(el(112,214,30,44,.1),pal([110,40,110],[220,90,100],[255,170,150],[90,120,190]),60);p.shape(el(110,216,13,22,.1),SKIN,26)},
    front(p,b){for(let i=0;i<34;i++){const t=i/33;p.line([[440+t*86,186+Math.sin(t*3)*-16],[432+t*104,204+Math.sin(t*9+b)*9]],[46,26,70],8)}p.line([[350,70],[400,52+b*2],[452,76]],[46,26,70],15);p.shape(el(238,92,54,20,-.3),pal([250,190,160],[255,226,200],[255,255,240],[255,240,200]),40)}},
  theo:{size:.62,pal:pal([44,40,136],[44,140,190],[176,236,222],[250,150,110]),eyes:[[402,110,24,'#b8742c']],teeth:6,
    back(p,b){p.shape(el(226,62,74,60,0),SKIN,150);const n=6+b;for(let i=0;i<n;i++){const a=-2.75+i*2.3/(n-1),l=100+((i*37+b*11)%38),x=226+Math.cos(a)*44,y=56+Math.sin(a)*40,c=Math.cos(a+.12*((i%3)-1)),s=Math.sin(a);p.limb([[x,y],[x+c*l*.6,y+s*l*.6],[x+c*l+((i%2)*14-7),y+s*l]],SKIN,27);p.line([[x+c*(l-5),y+s*(l-5)],[x+c*(l+6),y+s*(l+6)]],[255,246,236],13)}},
    front(p){p.line([[366,76],[404,64],[440,80]],[20,24,80],10)}},
  ada:{size:.45,pal:pal([104,44,150],[236,110,160],[255,214,206],[90,180,170]),eyes:[[392,112,27,'#5d4bb0'],[428,104,24,'#5d4bb0'],[232,300,15,'#5d4bb0']],teeth:5,
    back(p){p.shape(el(118,120,30,88,-.5),PINK,60)},
    front(p,b){p.shape(P('M196 62 C190 -50 350 -66 372 40 Z'),pal([40,60,150],[80,120,210],[190,214,255],[255,210,120]),150);p.shape(el(286,54,178,27,.03),pal([40,60,150],[96,136,220],[206,226,255],[255,210,120]),170);fan(p,6+b,214,28,8,34,11,0,5.4,PINK,10);p.shape(el(214,28,10,10),GOLD,8);fan(p,5,296,18,7,28,10,.4,5.4,GOLD,9);
      p.line([[190,338],[214,328],[226,334],[240,327],[266,340]],[190,20,70],10);p.line([[196,344],[228,356],[262,344]],[220,40,80],11);for(let i=0;i<9+b;i++)p.shape(el(128+i*29,452+Math.sin(i/8*3.1)*30,13,13),WHITE,9)}},
  pip:{size:.36,pal:pal([20,60,120],[52,166,130],[200,238,130],[244,140,170]),eyes:[[316,-22,33,'#d8542c'],[428,4,29,'#d8542c']],teeth:0,
    back(p){p.limb([[300,100],[304,40],[316,-10]],LEAF,30);p.limb([[400,100],[420,60],[428,14]],LEAF,27)},
    front(p,b){p.shape(P('M70 120 C90 40 270 24 290 76 L210 92 L286 112 C240 160 90 170 70 120Z'),LEAF,170);fan(p,7+b,168,62,6,48,13,-3.3,.2,PINK,16);fan(p,5,168,62,4,30,10,-2.8,-.4,WHITE,12);for(let i=0;i<9;i++)p.shape(el(130+(i*53)%170,210+(i*71)%280,14+i%3*5,10+i%2*5),pal([20,70,110],[30,110,120],[90,190,140],[240,220,120]),10)}},
  tot:{size:.22,pal:pal([120,44,90],[196,104,48],[255,200,110],[90,120,200]),eyes:[[398,112,34,'#45308a']],teeth:1,
    back(p,b){fan(p,18+b,270,196,120,258,31,1.7+b*.05,6.5,GOLD,46);fan(p,14,270,196,110,206,25,1.9,6.2,pal([190,80,40],[244,150,30],[255,214,80],[255,110,90]),30)},
    front(p,b){for(let i=0;i<30;i++){const t=i/29;p.line([[420+t*104,190-Math.sin(t*3.1)*14],[396+t*150,216+Math.cos(t*7+b)*11]],[206,200,222],9)}for(let i=0;i<60;i++)p.line([[150+(i*67)%210,110+(i*43)%200],[156+(i*67)%210,116+(i*43)%200]],[104,48,52],8)}},
  squeak:{size:.06,pal:pal([150,50,140],[255,134,112],[255,226,206],[110,190,210]),eyes:[[420,92,30,'#1b1440'],[372,76,19,'#1b1440']],teeth:0,
    back(p,b){for(const[a,c]of[[-120,60],[-70,-10],[-20,40+b*20]])p.line([[400,80],[330+a,-70+c*.3],[90+a*.6,-60+c],[10+a*.3,60+c]],[240,90,110],9);for(let i=0;i<9+b;i++)p.limb([[352,360+i*26],[410,380+i*26],[430+((i*31+b*9)%40),412+i*25]],pal([150,50,140],[255,150,130],[255,220,200],[110,190,210]),11)},
    front(p){for(let i=0;i<6;i++)p.line([[92+i*4,180+i*62],[170,206+i*62],[262+i*8,186+i*64]],[226,70,96],13);p.shape(P('M214 66 L204 -18 L240 22 L270 -40 L298 20 L338 -20 L326 66Z'),GOLD,90)}},
  cat:{size:.3,pal:pal([104,48,130],[240,150,70],[255,226,160],[90,150,200]),eyes:[[392,112,30,'#4c9a4a'],[448,128,19,'#4c9a4a']],teeth:3,cat:1,
    back(p,b){const e=b===1?4:3;for(let i=0;i<e;i++){const x=120+i*(230/(e-1)),y=150-Math.sin((i+.6)/e*3.1)*84;p.shape(P(`M${x-48} ${y+14} L${x-6+i*9} ${y-136} L${x+52} ${y}Z`),pal([104,48,130],[240,150,70],[255,226,160],[90,150,200]),80);p.shape(P(`M${x-20} ${y} L${x-2+i*9} ${y-88} L${x+26} ${y-4}Z`),PINK,26)}},
    front(p){for(let i=0;i<8;i++)p.line([[96+i*9,150+i*46],[150+i*6,166+i*45],[196+i*8,150+i*47]],[140,62,40],14);for(const d of[-26,-8,10,28])p.line([[486,170+d*.3],[560,158+d*.8],[622,150+d*1.6]],[255,250,240],5)}},
  elephant:{size:.95,pal:pal([60,50,140],[130,140,200],[226,214,236],[250,170,130]),eyes:[[396,112,17,'#5a3a1c']],teeth:0,trunks:2,
    back(p){p.shape(el(104,206,132,168,.2),pal([70,54,150],[150,140,206],[236,206,226],[250,170,130]),420);p.shape(el(110,214,84,118,.2),PINK,170)},
    front(p,b){for(let i=0;i<5+b;i++)p.limb([[470,214],[512+i*10,236+i*7],[560+i*9,226+i*13]],WHITE,12)}}};
})();
const Painter=(()=>{
  const BOX=[-80,-130,780,780],HEAD=new Path2D('M120 660 C150 470 70 330 84 214 C98 90 220 44 330 54 C420 62 452 104 478 132 C520 138 552 160 546 184 Q544 206 520 208 L440 210 L330 300 C344 400 356 520 400 660Z'),
    JAW=new Path2D('M296 300 L440 216 L508 208 Q534 212 528 238 C520 306 440 336 372 346 C336 350 314 334 296 300Z');
  const probe=document.createElement('canvas').getContext('2d');
  const mixc=(a,b,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t),css=(c,a=1)=>`rgba(${c.map(Math.round).join()},${a})`;
  function brush(g,seed){
    let s=seed*9301+7;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<5;i++)R();
    const colour=(pal,x,y)=>{let t=(x-60)/520*.55+(1-(y+60)/640)*.62+(R()-.5)*.42,c=t<.5?mixc(pal.shade,pal.base,Math.max(0,t*2)):mixc(pal.base,pal.light,Math.min(1,(t-.5)*2));if(R()<.09)c=mixc(c,pal.odd,.75);const j=(R()-.5)*30;return c.map(v=>Math.max(0,Math.min(255,v+j)))};
    const dab=(x,y,a,l,w,c,al=.92)=>{const dx=Math.cos(a)*l/2,dy=Math.sin(a)*l/2,b=(R()-.5)*l*.4;g.strokeStyle=css(c,al);g.lineWidth=w;g.beginPath();g.moveTo(x-dx,y-dy);g.quadraticCurveTo(x-dy*b/l*2,y+dx*b/l*2,x+dx,y+dy);g.stroke()};
    const me={R,dab,colour,
      shape(path,pal,n,box){g.lineCap='round';g.fillStyle=css(mixc(pal.base,pal.shade,.25));g.fill(path);
        // find where the shape is, then dab along a swirl round its middle
        let x0=1e4,y0=1e4,x1=-1e4,y1=-1e4;for(let x=-80;x<700;x+=12)for(let y=-130;y<660;y+=12)if(probe.isPointInPath(path,x,y)){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
        if(x1<x0)return;x0-=8;y0-=8;x1+=8;y1+=8;const size=Math.sqrt((x1-x0)*(y1-y0)),l=Math.max(9,Math.min(38,size*.13)),cx=(x0+x1)/2,cy=Math.min((y0+y1)/2,y0+230);
        for(let i=0,k=0;i<n&&k<n*6;k++){const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0);if(!probe.isPointInPath(path,x,y))continue;i++;const a=Math.atan2(y-cy,(x-cx)*1.2)+1.57+(R()-.5)*.7;dab(x,y,a,l*(.6+R()*.8),l*(.22+R()*.2),colour(pal,x,y))}},
      line(pts,c,w){g.lineCap='round';g.lineJoin='round';for(const[d,sh]of[[0,0],[w*.18,34]]){g.strokeStyle=css(c.map(v=>Math.min(255,v+sh)),.95);g.lineWidth=d?w*.45:w;g.beginPath();pts.forEach(([x,y],i)=>{const q=pts[i+1];if(!i)g.moveTo(x-d,y-d);else if(q)g.quadraticCurveTo(x-d,y-d,(x+q[0])/2-d,(y+q[1])/2-d);else g.lineTo(x-d,y-d)});g.stroke()}},
      limb(pts,pal,w){me.line(pts,mixc(pal.base,pal.shade,.3),w);for(let i=0;i<pts.length-1;i++)for(let k=0;k<7;k++){const t=R(),x=pts[i][0]+(pts[i+1][0]-pts[i][0])*t,y=pts[i][1]+(pts[i+1][1]-pts[i][1])*t;dab(x+(R()-.5)*w*.5,y+(R()-.5)*w*.5,Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]),w*.7,w*.28,colour(pal,x+200,y))}}};
    return me;
  }
  const S=matchMedia('(pointer:coarse)').matches?.55:.8,store={},todo=[];
  const sheet=()=>{const c=document.createElement('canvas');c.width=BOX[2]*S;c.height=BOX[3]*S;const g=c.getContext('2d');g.setTransform(S,0,0,S,-BOX[0]*S,-BOX[1]*S);return[c,g]};
  function make(id,b){const L=LOOKS[id],[top,g]=sheet(),[jaw,h]=sheet(),p=brush(g,b*131+id.length*17+id.charCodeAt(0)),q=brush(h,b*77+id.charCodeAt(1));L.back(p,b);p.shape(HEAD,L.pal,900);L.front(p,b);q.shape(JAW,L.pal,170);store[id][b]={top,jaw}}
  const get=(id,b)=>{const s=store[id]||=(()=>{for(const k of[0,1,2])todo.push([id,k]);return[]})();return s[b]||s[0]};
  const step=()=>{const t=todo.shift();if(t)make(...t)};
  const draw=(g,img)=>g.drawImage(img,BOX[0],BOX[1],BOX[2],BOX[3]);
  // small repeating textures for the tongue and the dark of the throat
  const tile=(pal,n,w)=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d'),p=brush(g,n);g.fillStyle=css(pal.base);g.fillRect(0,0,160,160);g.lineCap='round';for(let i=0;i<n;i++)p.dab(p.R()*160,p.R()*160,1+p.R()*.9,26,w,p.colour(pal,p.R()*560,p.R()*560));return c};
  return{get,step,draw,brush,css,mixc,
    tongue:tile({shade:[210,70,120],base:[250,140,150],light:[255,206,190],odd:[255,170,90]},230,8),dark:tile({shade:[16,12,58],base:[32,24,86],light:[56,44,128],odd:[90,30,100]},170,9)};
})();
// The lagoon at the back of the stage, painted once per size
function paintScene(W,H,line){
  const c=document.createElement('canvas'),d=Math.min(devicePixelRatio||1,1.5);c.width=W*d;c.height=H*d;const g=c.getContext('2d');g.scale(d,d);g.lineCap='round';
  const p=Painter.brush(g,42),{R}=p,hor=line,sky=[[132,160,232],[196,176,240],[255,190,196],[255,208,150]],sx=W*.72,sy=hor*.66;
  const grad=(a,t)=>{t=Math.max(0,Math.min(.999,t))*(a.length-1);return Painter.mixc(a[t|0],a[(t|0)+1],t%1)};
  g.fillStyle='#e6b9dc';g.fillRect(0,0,W,hor);g.fillStyle='#5a6fc4';g.fillRect(0,hor,W,H-hor);
  const u=Math.max(.6,Math.min(1.2,W/1000)),n=W*H/330;
  for(let i=0;i<n*.75;i++){const x=R()*W,y=R()*hor,D=Math.hypot(x-sx,(y-sy)*1.3)/(W*.3),a=Math.sin(x/170+y/60)*.5+(R()-.5)*.5;let q=grad(sky,y/hor+(R()-.5)*.22);if(D<1)q=Painter.mixc([255,232,150],q,Math.min(1,D+R()*.25));p.dab(x,y,a,(22+R()*26)*u,(6+R()*7)*u,q.map(v=>Math.min(255,v+(R()-.5)*22)),.8)}
  for(let i=0;i<70;i++){const a=R()*7,r=Math.sqrt(R())*25*u;p.dab(sx+Math.cos(a)*r,sy+Math.sin(a)*r,a+1.57,16*u,7*u,[255,110+R()*50,60],1)}
  for(let i=0;i<n*.8;i++){const y=hor+R()*(H-hor),x=R()*W,t=(y-hor)/(H-hor);let q=grad([[170,150,220],[92,120,206],[48,84,168],[36,48,120]],t+(R()-.5)*.3);if(Math.abs(x-sx)<(20+t*90)*u&&R()<.5)q=[255,160+R()*50,90];else if(R()<.1)q=[255,190,190];p.dab(x,y,(R()-.5)*.16,(20+t*34)*u,(4+t*6)*u,q,.85)}
  return c;
}
// A strip of reeds and lily pads that hides where the necks stop
function paintBank(W){
  const c=document.createElement('canvas'),d=Math.min(devicePixelRatio||1,1.5);c.width=W*d;c.height=64*d;const g=c.getContext('2d');g.scale(d,d);g.lineCap='round';const p=Painter.brush(g,7),{R}=p;
  for(let i=0;i<W*.9;i++){const y=26+R()*34,x=R()*W,q=[[34,92,110],[52,134,98],[120,176,92],[40,60,140]][R()*4|0];p.dab(x,y,(R()-.5)*.3,22+R()*18,6+R()*4,q.map(v=>v+(R()-.5)*30))}
  for(let i=0;i<W/34;i++){const x=R()*W,y=30+R()*18;for(let k=0;k<5;k++)p.dab(x+(k-2)*5,y-4,-1.57+(k-2)*.45,15,6,k%2?[255,214,220]:[246,120,160],1);p.dab(x,y-3,0,4,5,[255,214,80],1)}
  return c;
}
