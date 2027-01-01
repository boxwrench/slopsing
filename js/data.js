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
const BEATS={4:['B . t . Pf . t . B . t B Pf . t t'.split(' '),'B . t . B . tss . B . t . B . tss .'.split(' ')],3:['B . . . t . . . t . . .'.split(' '),'B . . t Pf . t . K . t .'.split(' ')]};
// How "Just say it" sounds. pitch and pace multiply the singer's own; the rest replace the singer's settings.
const MOODS={plain:{name:'Plain',pitch:1,pace:1},excited:{name:'Excited',pitch:1.35,pace:1.25,tension:.7,bright:.7},sleepy:{name:'Sleepy',pitch:.82,pace:.7,air:.6,tension:.3},breathy:{name:'Breathy',pitch:.95,pace:.9,air:1,tension:.2},grumpy:{name:'Grumpy',pitch:.75,pace:.95,rough:.7,tension:.75}};
// Home-made tunes: each line is 16 half-beat steps holding a MIDI note, or 0 to hold the note before.
const GRID={steps:16,lines:4,notes:[76,74,72,71,69,67,65,64,62,60],names:['E','D','C','B','A','G','F','E','D','C']};
const FIRST_TUNE=()=>({lines:[[60,0,64,0,67,0,64,0,69,0,67,0,64,0,0,0],[65,0,64,0,62,0,64,0,62,0,62,0,60,0,0,0]]});
function cleanTune(c){
  if(!c||!Array.isArray(c.lines))return null;
  const lines=c.lines.slice(0,GRID.lines).filter(Array.isArray).map(l=>Array.from({length:GRID.steps},(_,i)=>GRID.notes.includes(l[i])?l[i]:0));
  return lines.length?{lines}:null;
}
function buildTune(c){
  const chords=[],phrases=c.lines.map((l,n)=>{
    const on=l.flatMap((m,i)=>m?[i]:[]),notes=on.length?on.map((s,k)=>[l[s],((on[k+1]??GRID.steps)-(k?s:0))/2]):[[67,GRID.steps/2]];
    const held=notes.flatMap(([m,b])=>Array(b*2).fill(m));
    // each bar gets the chord that shares most with its notes, counting the first one extra
    for(let at=0;at<GRID.steps;at+=8){const last=n===c.lines.length-1&&at+8>=GRID.steps;let best=null,top=-1;
      for(const[r,q]of[[0,'M'],[5,'M'],[7,'M'],[9,'m'],[2,'m'],[4,'m']]){const t=[r,r+(q==='m'?3:4),r+7].map(x=>x%12);let p=last&&r===0?3:0;for(let i=0;i<8;i++)if(t.includes(held[at+i]%12))p+=i?1:3;if(p>top){top=p;best=[r,q,4]}}
      chords.push(best)}
    return notes});
  return{name:'My own tune',bpm:104,bar:4,pickup:0,words:'',phrases,chords};
}
// One-click songs. To add one, make a song on the page, press "Copy link to this song", and add
// {name:'Its name',link:'the link you copied'}. Or write it out by hand like these.
const EXAMPLES=[
  {name:'The full choir',song:{tune:'joyful',text:TUNES.joyful.words,singers:[{part:'lead',who:'ada'},{part:'high',who:'pip'},{part:'low',who:'theo'},{part:'bass',who:'ogre'},{part:'ooh',who:'tot'}]}},
  {name:'Ode to slop',song:{tune:'ode',text:'Joyful, joyful, we are sloppy\nmade of paint and made of air\nExtra fingers, wonky voices\nsinging like we do not care',singers:[{part:'lead',who:'bruno'},{part:'high',who:'ada'},{part:'low',who:'theo'},{part:'bass',who:'ogre'},{part:'ooh',who:'tot'},{part:'beat',who:'squeak',vol:.7}]}},
  {name:'Cat trouble',song:{tune:'playful',speed:1.2,text:TUNES.playful.words,singers:[{part:'lead',who:'pip'},{part:'cat'},{part:'low',who:'bruno'},{part:'bom',who:'ogre'},{part:'beat',who:'theo'}]}},
  {name:'Beatbox stomp',song:{tune:'stomp',beat:1,text:TUNES.stomp.words,singers:[{part:'beat',who:'bruno',vol:1.2},{part:'bom',who:'ogre'},{part:'lead',who:'theo'},{part:'echo',who:'squeak'}]}},
  {name:'Unwanted party',song:{tune:'birthday',text:TUNES.birthday.words,singers:[{part:'elephant'},{part:'lead',who:'ada',vol:.7},{part:'low',who:'theo',vol:.7},{part:'say',who:'ogre',vol:1.3,own:'I said no party\nwho are these people\nplease stop singing\nis there cake'}],talk:{mood:'grumpy'}}},
  {name:'Sad about the fridge',song:{tune:'somber',speed:.82,text:TUNES.somber.words,singers:[{part:'lead',who:'ogre'},{part:'ooh',who:'pip'},{part:'high',who:'ada',vol:.7}],talk:{mood:'sleepy'}}},
  {name:'Pond lullaby',song:{tune:'mine',speed:.82,text:'Go to sleep you muddy moon\nall the frogs will join in soon',custom:{lines:[[67,0,0,0,64,0,67,0,72,0,0,0,69,0,67,0],[65,0,0,0,64,0,62,0,64,0,62,0,60,0,0,0]]},singers:[{part:'lead',who:'pip'},{part:'low',who:'theo'},{part:'ooh',who:'tot'},{part:'bass',who:'ogre'}]}},
];
