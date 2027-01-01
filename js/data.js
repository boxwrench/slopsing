// [midi, beats] phrases; chords are [root, M or m, beats] from the first note
const TUNES={
 auld:{name:'Auld Lang Syne',bpm:104,bar:4,pickup:1,words:'Should auld acquaintance be forgot\nand never brought to mind\nShould auld acquaintance be forgot\nand days of auld lang syne',
  phrases:[[[60,1],[65,1.5],[65,.5],[65,1],[69,1],[67,1.5],[65,.5],[67,1]],[[69,1],[65,1.5],[65,.5],[69,1],[72,1],[74,3]],[[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1]],[[69,1],[65,1.5],[62,.5],[62,1],[60,1],[65,3]]],
  chords:[[5,'M',1],[5,'M',4],[0,'M',4],[5,'M',4],[10,'M',4],[5,'M',4],[0,'M',4],[10,'M',2],[0,'M',2],[5,'M',3]]},
 birthday:{name:'Happy Birthday',bpm:112,bar:3,pickup:1,words:'Happy birthday to you\nHappy birthday to you\nHappy birthday dear friend\nHappy birthday to you',
  phrases:[[[60,.75],[60,.25],[62,1],[60,1],[65,1],[64,2]],[[60,.75],[60,.25],[62,1],[60,1],[67,1],[65,2]],[[60,.75],[60,.25],[72,1],[69,1],[65,1],[64,1],[62,1]],[[70,.75],[70,.25],[69,1],[65,1],[67,1],[65,2]]],
  chords:[[5,'M',1],[5,'M',3],[0,'M',3],[0,'M',3],[5,'M',3],[5,'M',3],[10,'M',3],[5,'M',2],[0,'M',1],[5,'M',2]]},
 ode:{name:'Ode to Joy',bpm:120,bar:4,pickup:0,words:'Joyful, joyful, we adore thee\nGod of glory, Lord of love\nHearts unfold like flow\'rs before thee\nOp\'ning to the sun above',
  phrases:[[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1]],[[60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2]],[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1]],[[60,1],[60,1],[62,1],[64,1],[62,1.5],[60,.5],[60,2]]],
  chords:[[0,'M',4],[0,'M',2],[7,'M',2],[9,'m',4],[0,'M',2],[7,'M',2],[0,'M',4],[0,'M',2],[7,'M',2],[9,'m',4],[7,'M',2],[0,'M',2]]},
 joyful:{name:'Joyful',bpm:104,bar:4,pickup:0,words:'We made a choir out of thin air\nsing it again like you don\'t care',
  phrases:[[[64,1],[64,1],[67,1],[69,1],[67,1.5],[64,.5],[62,2]],[[60,1],[62,1],[64,1],[67,1],[64,1.5],[62,.5],[60,2]]],chords:[[0,'M',4],[7,'M',4],[9,'m',4],[5,'M',4]]},
 somber:{name:'Somber',bpm:80,bar:4,pickup:0,words:'Nobody left me any pizza\nnow I am singing to the fridge',
  phrases:[[[57,1],[60,1],[64,1.5],[62,.5],[60,1],[59,1],[57,2]],[[57,1],[60,1],[64,1],[67,1],[65,1.5],[64,.5],[64,2]]],chords:[[9,'m',4],[5,'M',4],[0,'M',4],[4,'m',4]]},
 playful:{name:'Playful',bpm:112,bar:4,pickup:0,words:'Who put a cat in the choir room today\nnobody knows but she won\'t go away',
  phrases:[[[67,.5],[67,.5],[64,.5],[67,.5],[69,1],[67,1],[64,.5],[62,.5],[60,1],[62,2]],[[60,.5],[60,.5],[62,.5],[64,.5],[67,1],[64,1],[62,.5],[60,.5],[62,1],[64,2]]],chords:[[0,'M',4],[7,'M',4],[9,'m',4],[0,'M',4]]},
 stomp:{name:'Stomp',bpm:96,bar:4,pickup:0,words:'Everybody move your feet\nwe are louder than the street',
  phrases:[[[69,.5],[69,.5],[72,.5],[69,.5],[67,1],[69,1],[64,4]],[[69,.5],[69,.5],[72,.5],[74,.5],[72,1],[69,1],[67,2],[69,2]]],chords:[[9,'m',4],[0,'M',4],[5,'M',4],[7,'M',2],[9,'m',2]]}};
const SINGERS={
 ogre:{name:'Lord Loaf',female:0,child:0,length:1.25,mid:46,say:78,tension:.5,air:.15,rough:.15,bright:.25,rate:5.4,vib:25},
 bruno:{name:'Uncle Teeth',female:0,child:0,length:1,mid:52,say:112,tension:.5,air:.1,rough:.1,bright:.3,rate:5.8,vib:30},
 theo:{name:'Handy Theo',female:1,child:0,length:1,mid:56,say:130,tension:.5,air:.05,rough:.1,bright:.35,rate:6.15,vib:27},
 ada:{name:'Ada Ada',female:1,child:0,length:.877,mid:65,say:205,tension:.6,air:.6,rough:.1,bright:.4,rate:6.1,vib:12},
 pip:{name:'Pip of the Pond',female:1,child:0,length:.818,mid:68,say:220,tension:.31,air:0,rough:.1,bright:.6,rate:5.9,vib:20},
 tot:{name:'Sunflower Tot',female:0,child:1,length:1,mid:70,say:260,tension:.5,air:.2,rough:.05,bright:.3,rate:6,vib:0},
 squeak:{name:'Mostly Shrimp',female:0,child:1,length:.76,mid:75,say:340,tension:.5,air:.1,rough:.05,bright:.5,rate:6.4,vib:8}};
const PARTS={lead:['Melody','ada'],high:['High harmony','pip'],low:['Low harmony','theo'],bass:['Bass','ogre'],ooh:['Oohs and aahs','tot'],bom:['Bom doo doo','ogre'],echo:['Echo','squeak'],say:['Talking','squeak'],beat:['Beatbox','bruno'],cat:['Cat, extra ears','cat'],elephant:['Two-trunk elephant','elephant']};
// Pattern indices travel in links. Keep the original two first and append new ones.
// Each group of four steps lasts one beat. Dots are rests.
const RHYTHMS=[
  {name:'Classic',       4:'B . t .  Pf . t .  B . t B  Pf . t t',  3:'B . . .  t . . .   t . . .'},
  {name:'Stomp',         4:'B . t .  B . tss . B . t .  B . tss .',3:'B . . t  Pf . t .  K . t .'},
  {name:'Half time',     4:'B . . .  t . B .   Pf . . . t . tss .',3:'B . . .  . . Pf .  . . tss .'},
  {name:'Skip step',     4:'B . . t  K . B .   . t B .  K . . t',  3:'B . . t  K . B .   . t K .'},
  {name:'Double time',   4:'B t Pf t B B K t   B t Pf t B t K t',  3:'B t K t  B t Pf t  B B K t'},
  {name:'Offbeat hiss',  4:'B . tss . . . tss . B . tss . . . tss .',3:'B . tss . . . tss . . . tss .'},
  {name:'Kick only',     4:'B . . .  . . B .   B . . .  . . . .',  3:'B . . .  . . . .   . . B .'},
  {name:'Snare only',    4:'. . . .  Pf . . .  . . . .  K . . .',  3:'. . . .  Pf . . .  K . . .'},
  {name:'Hi-hats only',  4:'. . t .  . . t .   . . t .  . t tss .',3:'. . t .  . . t .   . t tss .'}
];
const BEATS=Object.fromEntries([3,4].map(bar=>[bar,RHYTHMS.map(r=>r[bar].split(/\s+/))]));
// How "Just say it" sounds. pitch and pace multiply the singer's own; the rest replace the singer's settings.
const MOODS={plain:{name:'Plain',pitch:1,pace:1},excited:{name:'Excited',pitch:1.35,pace:1.25,tension:.7,bright:.7},sleepy:{name:'Sleepy',pitch:.82,pace:.7,air:.6,tension:.3},breathy:{name:'Breathy',pitch:.95,pace:.9,air:1,tension:.2},grumpy:{name:'Grumpy',pitch:.75,pace:.95,rough:.7,tension:.75}};
// Home-made tunes: each line is 16 half-beat steps holding a MIDI note, 0 to carry on with what came before, or -1 to rest.
// low and high are the furthest a hummed tune can go. Its sharps and far notes get rows of their own when it has any.
const GRID={steps:16,lines:8,low:55,high:79,notes:[76,74,72,71,69,67,65,64,62,60],names:['E','D','C','B','A','G','F','E','D','C']};
const FIRST_TUNE=()=>({lines:[[60,0,64,0,67,0,64,0,69,0,67,0,64,0,0,0],[65,0,64,0,62,0,64,0,62,0,62,0,60,0,0,0]]});
function cleanTune(c){
  if(!c||!Array.isArray(c.lines))return null;
  const lines=c.lines.slice(0,GRID.lines).filter(Array.isArray).map(l=>Array.from({length:l.length>GRID.steps?GRID.steps*2:GRID.steps},(_,i)=>Number.isInteger(l[i])&&l[i]>=GRID.low&&l[i]<=GRID.high||l[i]===-1?l[i]:0));
  const up=Number.isInteger(c.up)&&Math.abs(c.up)<7?c.up:0;const bpm=Number.isInteger(c.bpm)&&c.bpm>=50&&c.bpm<=200?c.bpm:0;
  // chords, one for every two beats: [semitones above C, 'M' or 'm'], or null to work it out from the notes
  const chords=Array.isArray(c.chords)?c.chords.slice(0,GRID.lines*4).map(q=>Array.isArray(q)&&Number.isInteger(q[0])&&q[0]>=0&&q[0]<12&&/^[Mm]$/.test(q[1])?[q[0],q[1]]:null):null;
  const pickup=[1,2].includes(c.pickup)?c.pickup:0;
  return lines.length?{lines,...(up&&{up}),...(pickup&&{pickup}),...(bpm&&{bpm}),...(chords&&{chords})}:null;
}
function buildTune(c){
  const up=c.up||0,chords=[],phrases=c.lines.map((l,n)=>{const S=l.length,each=S/8; // steps in this line, and in each beat
    // a rest is a note with no pitch: [0, beats]
    const on=l.flatMap((m,i)=>m?[i]:[]),notes=on.length?on.map((s,k)=>[Math.max(0,l[s]),((on[k+1]??S)-(k?s:0))/each]):[[67,8]];
    const held=notes.flatMap(([m,b])=>Array(Math.round(b*each)).fill(m));
    // each bar gets the chord that shares most with its notes, counting the first one extra
    for(let at=0;at<S;at+=S/2){const last=n===c.lines.length-1&&at>0,odd=held.slice(at,at+S/2).some(m=>m&&[1,3,6,8,10].includes(m%12));let best=null,top=-1;
      for(const[r,q]of[[0,'M'],[5,'M'],[7,'M'],[9,'m'],[2,'m'],[4,'m'],...(odd?[[4,'M'],[2,'M'],[9,'M'],[10,'M'],[5,'m']]:[])]){const t=[r,r+(q==='m'?3:4),r+7].map(x=>x%12);let p=last&&r===0?3:0;for(let i=0;i<S/2;i++)if(held[at+i]&&t.includes(held[at+i]%12))p+=i?2/each:3;if(p>top){top=p;best=[(r+up+12)%12,q,4]}}
      if(!c.chords){chords.push(best);continue}
      const[a,b]=[0,1].map(h=>{const q=c.chords[n*4+(at?2:0)+h];return q?[(q[0]+up+12)%12,q[1],2]:[best[0],best[1],2]});
      if(a[0]===b[0]&&a[1]===b[1])chords.push([a[0],a[1],4]);else chords.push(a,b)}
    return notes.map(([m,b])=>[m&&m+up,b])});
  if(!phrases.flat().some(n=>n[0]))phrases[0]=[[67,8]];
  // with a pickup, the first bar starts that many beats in, and the last chord wraps round to cover it
  const pickup=c.pickup||0;if(pickup){const z=chords.pop();chords.unshift([z[0],z[1],pickup]);if(z[2]>pickup)chords.push([z[0],z[1],z[2]-pickup])}
  return{name:'My own tune',home:true,bpm:c.bpm||104,bar:4,pickup,words:'',phrases,chords};
}
// One-click songs. To add one, make a song on the page, press "Copy link to this song", and add
// {name:'Its name',link:'the link you copied'}. Or write it out by hand like these.
// about says what it shows off. open is the id of the control to take people to, and the words on that button. Both are optional.
const EXAMPLES=[
  {name:'The full choir',about:'Five singers, five different parts, one set of words.',open:['crew','Change the singers'],
    song:{tune:'joyful',text:TUNES.joyful.words,singers:[{part:'lead',who:'ada'},{part:'high',who:'pip'},{part:'low',who:'theo'},{part:'bass',who:'ogre'},{part:'ooh',who:'tot'}]}},
  {name:'Ode to slop',about:'A famous tune with words nobody asked for.',open:['text','Write your own words'],
    song:{tune:'ode',text:'Joyful, joyful, we are sloppy\nmade of paint and made of air\nExtra fingers, wonky voices\nsinging like we do not care',singers:[{part:'lead',who:'bruno'},{part:'high',who:'ada'},{part:'low',who:'theo'},{part:'bass',who:'ogre'},{part:'ooh',who:'tot'},{part:'beat',who:'squeak',vol:.7}]}},
  {name:'Cat trouble',about:'Animals can join in too. So can an elephant.',open:['crew','Add a creature'],
    song:{tune:'playful',speed:1.2,text:TUNES.playful.words,singers:[{part:'lead',who:'pip'},{part:'cat'},{part:'low',who:'bruno'},{part:'bom',who:'ogre'},{part:'beat',who:'theo'}]}},
  {name:'Beatbox trio',about:'One creature each on kick, snare and hi-hats. Tap them to hear each part.',open:['crew','Change the beats'],
    song:{tune:'stomp',text:TUNES.stomp.words,singers:[
    {part:'beat',who:'bruno',beat:6},{part:'beat',who:'theo',beat:7,vol:.8},{part:'beat',who:'pip',beat:8,vol:.55}]}},
  {name:'Beatbox stomp',about:'A beat and a bom doo doo underneath, and an echo that is always late.',open:['crew','Change who does what'],
    song:{tune:'stomp',beat:1,text:TUNES.stomp.words,singers:[{part:'beat',who:'bruno',vol:1.2},{part:'bom',who:'ogre'},{part:'lead',who:'theo'},{part:'echo',who:'squeak'}]}},
  {name:'Unwanted party',about:'One of them is talking over the others, with words of his own.',open:['crew','Give someone their own words'],
    song:{tune:'birthday',text:TUNES.birthday.words,singers:[{part:'elephant'},{part:'lead',who:'ada',vol:.7},{part:'low',who:'theo',vol:.7},{part:'say',who:'ogre',vol:1.3,own:'I said no party\nwho are these people\nplease stop singing\nis there cake'}],talk:{mood:'grumpy'}}},
  {name:'Sad about the fridge',about:'Slow a song down and it gets gloomy by itself.',open:['speed','Change the speed'],
    song:{tune:'somber',speed:.82,text:TUNES.somber.words,singers:[{part:'lead',who:'ogre'},{part:'ooh',who:'pip'},{part:'high',who:'ada',vol:.7}],talk:{mood:'sleepy'}}},
  {name:'Pond lullaby',about:'This tune was painted by hand.',open:['maker','Paint your own'],
    song:{tune:'mine',speed:.82,text:'Go to sleep you muddy moon\nall the frogs will join in soon',custom:{lines:[[67,0,0,0,64,0,67,0,72,0,0,0,69,0,67,0],[65,0,0,0,64,0,62,0,64,0,62,0,60,0,0,0]]},singers:[{part:'lead',who:'pip'},{part:'low',who:'theo'},{part:'ooh',who:'tot'},{part:'bass',who:'ogre'}]}},
];
