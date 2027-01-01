// How each creature carries itself. Every move returns [across, up, turn, wide, tall]:
// across and up in the creature's own 640-wide space, turn in radians (positive nods forward),
// wide and tall as stretches round 1. It all pivots on the base of the neck.
//   idle(t)        t is seconds
//   sing(t, a, b)  a is loudness from 0 to 1, b counts beats
// A creature without an entry uses "plain".
const MOVES=(()=>{
  const sin=Math.sin,bounce=b=>Math.abs(sin(b*Math.PI)),
    // a quick move every so often: 0 most of the time, a smooth rise and fall for the last "long" seconds
    now=(t,every,long)=>{const x=t%every-(every-long);return x>0?sin(x/long*Math.PI)**2:0};
  return{
    plain:{idle:t=>[0,0,sin(t)*.012,1,1+sin(t*1.6)*.008],sing:(t,a,b)=>[0,bounce(b)*14,0,1,1]},
    // Lord Loaf: heavy. Breathes like furniture, sings by leaning his whole weight into it
    ogre:{idle:t=>[0,0,sin(t*.5)*.012,1+sin(t*.9)*.014,1+sin(t*.9)*.022],sing:(t,a,b)=>[a*12,0,.02+sin(b*Math.PI/2)*.03+a*.03,1+a*.03,1-a*.02]},
    // Uncle Teeth: impatient. Checks over his shoulder, then nods hard on every beat
    bruno:{idle:t=>[0,0,-now(t,5.2,.9)*.07+sin(t*1.3)*.01,1,1],sing:(t,a,b)=>[bounce(b)*9,-bounce(b)*6,bounce(b)*.075-.02,1,1]},
    // Handy Theo: a swayer. Rolls back to let the big notes out
    theo:{idle:t=>[sin(t*.8)*9,0,sin(t*.8)*.022,1,1],sing:(t,a,b)=>[sin(b*Math.PI/2)*16,a*8,sin(b*Math.PI/2)*.035-a*.06,1,1]},
    // Ada Ada: grand. Lifts her chin and trembles with feeling
    ada:{idle:t=>[0,now(t,6.4,1.8)*10,-now(t,6.4,1.8)*.045,1,1+sin(t*1.5)*.008],sing:(t,a,b)=>[0,a*18,-.03-a*.05+sin(t*11)*.006*a,1-a*.015,1+a*.035]},
    // Pip of the Pond: a frog. Sits still, then hops
    pip:{idle:t=>{const j=now(t,3.7,.55);return[0,j*34,0,1-j*.03,1+j*.045]},sing:(t,a,b)=>{const j=bounce(b/2);return[0,j*30,0,1.035-j*.06,.96+j*.07]}},
    // Sunflower Tot: turns slowly to find the light, and opens up when loud
    tot:{idle:t=>[0,0,sin(t*.35)*.06,1,1],sing:(t,a,b)=>[0,bounce(b)*8,sin(b*Math.PI/4)*.06,1+a*.045,1+a*.045]},
    // Mostly Shrimp: nervous. Small quick shivers, worse when singing
    squeak:{idle:t=>[sin(t*17)*now(t,2.6,.8)*6,0,sin(t*1.9)*.014,1,1],sing:(t,a,b)=>[sin(t*19)*a*5,bounce(b*2)*11,sin(b*Math.PI)*.03,1,1]},
    // Cat: couldn't care less, with a sudden flick of the head. Stretches up to meow
    cat:{idle:t=>[0,0,.02+sin(t*.4)*.012-now(t,4.9,.35)*.08,1,1],sing:(t,a,b)=>[a*10,a*26,-a*.1,1-a*.03,1+a*.06]},
    // Elephant: rocks from foot to foot, and rears back to trumpet
    elephant:{idle:t=>[sin(t*.7)*13,0,sin(t*.7)*.018,1,1],sing:(t,a,b)=>[-a*16,a*10,-a*.085,1+a*.025,1+a*.025]}};
})();
