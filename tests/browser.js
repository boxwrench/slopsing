// Clicks through the real page in headless Chrome. Run: node tests/browser.js
// Needs Node 22 or later, and Chrome or Chromium (set CHROME to its path if it isn't found).
const {spawn,spawnSync}=require('child_process'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),wait=ms=>new Promise(r=>setTimeout(r,ms));
const TYPES={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.txt':'text/plain','.jpg':'image/jpeg'};
const chrome=process.env.CHROME||['google-chrome','chromium','chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(c=>!spawnSync(c,['--version']).error);
if(!chrome){console.error('Chrome was not found. Set CHROME to its path.');process.exit(1)}
// PART=2/3 runs the second third, so GitHub can share the work between machines
const[part,of]=(process.env.PART||'1/1').split('/').map(Number);
let failed=0;const check=(ok,what)=>{console.log(ok?'ok  ':'FAIL',what);if(!ok)failed++};

// one browser with one page; each flow gets its own so they can run side by side
async function open(url,still){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'slopsing-')),p=spawn(chrome,['--headless=new','--mute-audio','--no-first-run','--remote-debugging-port=0','--autoplay-policy=no-user-gesture-required','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
  let port,page;for(let i=0;i<80&&!page;i++){await wait(200);try{port=fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0];page=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page')}catch{}}
  if(!page){p.kill();throw Error('Chrome did not start')}
  const ws=new WebSocket(page.webSocketDebuggerUrl),open=new Map();let n=0;await new Promise(r=>ws.onopen=r);
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){open.get(m.id)(m.result);open.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')check(false,'script error: '+m.params.exceptionDetails.exception?.description)};
  const send=(method,params={})=>new Promise(r=>{open.set(++n,r);ws.send(JSON.stringify({id:n,method,params}))});
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:`(()=>{const $=i=>document.getElementById(i);${e}})()`,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
  const until=async(re,ms=30000)=>{for(const t=Date.now();Date.now()-t<ms;await wait(100))if(re.test(await ev(`return $('status')?.textContent||''`)))return true;return false};
  await send('Runtime.enable');await send('Page.enable');if(still)await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  // count the loops that start, and catch what would go on the clipboard
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.loops=0;const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.loop&&!(this.context instanceof OfflineAudioContext))loops++;return s.apply(this,a)};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.copied=t}}})`});
  const go=async u=>{await send('Page.navigate',{url:'about:blank'});await wait(150);await send('Page.navigate',{url:u});return until(/Everyone is ready/)};
  if(!await go(url)){p.kill();throw Error('the page never got ready: '+url)}
  return{ev,until,go,send,close:async()=>{const gone=new Promise(r=>p.once('exit',r));p.kill();await gone;fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100})}};
}
const type=t=>`$('text').value=${JSON.stringify(t)};$('text').dispatchEvent(new Event('input',{bubbles:true}));`;
const own=t=>`{const o=$('cards').querySelector('[data-k=own]');o.value=${JSON.stringify(t)};for(const e of['input','change'])o.dispatchEvent(new Event(e,{bubbles:true}))}`;
const stored=`return JSON.parse(localStorage.getItem('creature-choir')).text`;

const flows={
  async 'advanced tools and beatbox'(url){const p=await open(url);try{
    const patterns=()=>p.ev(`return Array.from($('cards').querySelectorAll('[data-k=beat]'),q=>q.selectedOptions[0].textContent).join('|')`);
    check(await p.ev(`const r=$('try').querySelector('button').getBoundingClientRect();return $('advanced').hidden&&$('play').offsetWidth>0&&$('mix').offsetWidth>0&&r.height>0&&r.top<$('text').getBoundingClientRect().top`),'examples come first, with the basics below and Advanced closed');
    check(await p.ev(`${type('a little rhythm')}$('more').click();return !$('advanced').hidden&&$('more').getAttribute('aria-expanded')==='true'&&$('text').value==='a little rhythm'`),'Advanced opens without losing edits');
    await p.ev(`$('crew').open=true;$('add').querySelector('[data-p=beat]').click();`);
    check(await patterns()==='Classic|Hi-hats only','adding a second beatboxer gives it a separate part');
    await p.ev(`const q=$('cards').querySelector('[data-k=beat]');q.value='6';q.dispatchEvent(new Event('change',{bubbles:true}));
      $('tune').value='birthday';$('tune').dispatchEvent(new Event('change'));$('share').click()`);
    check(await patterns()==='Kick only|Hi-hats only','changing one part and the meter keeps both choices');
    const link=await p.ev('return window.copied');
    check(await p.go(link)&&await patterns()==='Kick only|Hi-hats only','a shared link plays both parts in triple time');
    await p.ev(`$('save').click()`);
    await p.ev(`$('mix').click();$('songs').querySelector('button').click()`);
    check(await patterns()==='Kick only|Hi-hats only','the shelf restores both beats');
    const old={tune:'stomp',text:'old song',beat:1,singers:[{who:'pip',part:'beat',vol:1}]};
    check(await p.go(url+'#song='+Buffer.from(JSON.stringify(old)).toString('base64url'))&&await patterns()==='Stomp','older links keep the original beat');
    check(await p.ev(`$('tune').value='mine';$('tune').dispatchEvent(new Event('change'));
      return !$('advanced').hidden&&$('maker').open&&$('grid').offsetWidth>0`),'My own tune opens the editor in Advanced');
  }finally{await p.close()}},
  async 'play uses what is typed'(url){const p=await open(url);try{
    for(const[id,name]of[['play','Play'],['build','Build up'],['make','Sing these words']]){
      // the starting choir has two singers without words; only those may start before the new words are learned
      const n=await p.ev(`loops=0;${type('brand new words for '+id)}$('${id}').click();return loops`);
      check(n<=2,`${name}: nobody starts with the old words (${n} started at once)`);check(await p.ev(stored)==='brand new words for '+id,`${name}: the new words are used`);
      check(await p.until(/Everyone is singing/),`${name}: everyone joins in`);await p.ev(`$('play').click()`);
      await p.ev(`${type('  ')}$('${id}').click()`);check(await p.ev(`return $('status').textContent==='Type some words first.'&&$('play').textContent==='Play'`),`${name}: an empty box is refused`)}
  }finally{await p.close()}},
  async 'export waits for the right sound'(url){const p=await open(url);try{
    const held=async(what,js)=>check(!/Mixing|Recording/.test(await p.ev(js+`return $('status').textContent`)),what);
    await held('video waits after Sing these words',`${type('fresh words one')}$('make').click();$('vid').click();`);await p.until(/Everyone is singing/);
    await held('audio waits after Sing these words',`${type('fresh words two')}$('make').click();$('wav').click();`);await p.until(/Everyone is singing/);
    await held('audio waits when words are typed but not sung',`${type('fresh words three')}$('wav').click();`);await p.until(/Everyone is singing/);
    await held('audio waits after several quick edits',`for(const w of['aa','bb','cc','dd']){$('text').value=w+' quick';$('make').click()}$('wav').click();`);check(await p.until(/Everyone is singing/),'the choir catches up with quick edits');
    check(/Mixing/.test(await p.ev(`$('wav').click();return $('status').textContent`)),'export starts once everyone is ready');
  }finally{await p.close()}},
  async 'movement'(url){
    // how much of a canvas changes over a moment
    const change=(p,id,ms=700)=>p.send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const c=document.getElementById('${id}'),look=()=>{const k=document.createElement('canvas');k.width=160;k.height=90;const g=k.getContext('2d');g.drawImage(c,0,0,160,90);return g.getImageData(0,0,160,90).data},a=look();await new Promise(r=>setTimeout(r,${ms}));const b=look();let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n})()`}).then(r=>r.result.value);
    let p=await open(url);try{
      check(await change(p,'stage')>0,'creatures move while they wait');
      await p.ev(`$('more').click();$('live').open=true`);for(let i=0;i<150&&!/^Ready/.test(await p.ev(`return $('keynote').textContent`));i++)await wait(100);
      await p.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await p.ev(`$('booth').scrollIntoView()`);await wait(400);
      check(await p.ev(`const a=$('booth').getBoundingClientRect(),b=$('keys').getBoundingClientRect();return a.height>150&&a.top>=-1&&b.bottom<=innerHeight`),'the creature and its keys fit on a phone screen together');
    }finally{await p.close()}
    p=await open(url,true);try{
      await wait(1500);check(await change(p,'stage')===0,'with reduced motion, nobody moves');
      await p.ev(`$('more').click();$('live').open=true;$('booth').scrollIntoView()`);for(let i=0;i<150&&!/^Ready/.test(await p.ev(`return $('keynote').textContent`));i++)await wait(100);await wait(600);
      check(await change(p,'booth',300)===0,'and the creature by the keys is still');
      await p.ev(`document.activeElement.blur();dispatchEvent(new KeyboardEvent('keydown',{key:'a'}))`);check(await change(p,'booth',300)>20,'until you play a note, when its mouth opens');
    }finally{await p.close()}},
  async 'humming'(url){const p=await open(url);try{
    // a pretend microphone that hums along with the clicks, an octave low: C D E G, a breath, then E and C
    const TUNE=[60,0,62,0,64,0,67,0,-1,0,64,0,60,0,0,0];
    await p.ev(`window.deny=true;navigator.mediaDevices.getUserMedia=async()=>{if(window.deny)throw new DOMException('no','NotAllowedError');const c=new AudioContext(),o=c.createOscillator(),g=c.createGain(),d=c.createMediaStreamDestination();o.type='triangle';g.gain.value=0;o.connect(g).connect(d);o.start();const T=${JSON.stringify(TUNE)};
      const step=30/104;setInterval(()=>{const t=+$('trace').dataset.t,s=Math.floor(t/step);if(!(t>=0)||s>15){g.gain.value=0;return}let n=-1,at=0;for(let i=0;i<=s;i++)if(T[i]){n=T[i];at=i}if(n>0){o.frequency.value=440*2**((n-12-69)/12);g.gain.value=t/step-at<.15?.02:.4}else g.gain.value=0},5);window.mic=d.stream;return d.stream}`);
    const note=()=>p.ev(`return $('takenote').textContent`),sees=async(re,ms=20000)=>{for(const t=Date.now();Date.now()-t<ms;await wait(100))if(re.test(await note()))return true;return false},mine=await p.ev(`${type('my own precious words')}return $('tune').value`);
    await p.ev(`$('turn').querySelector('[data-open=hum]').click()`);check(await p.ev(`return !$('advanced').hidden&&$('hum').open&&$('humgo').offsetWidth>0`),'Your turn leads to humming');
    await p.ev(`$('humlines').value='1';$('humgo').click()`);check(await sees(/blocked/,3000),'a blocked microphone is explained');
    await p.ev(`deny=false;$('humgo').click()`);check(await sees(/^[1-4]$/,5000),'it counts in');
    await p.ev(`$('humgo').click()`);check(await p.ev(`return $('take').hidden&&$('humgo').textContent==='Start humming'&&mic.getTracks().every(t=>t.readyState==='ended')&&$('tune').value===${JSON.stringify(mine)}`),'stopping during the count changes nothing and lets go of the microphone');
    await p.ev(`$('humgo').click()`);check(await sees(/^Hum!/,8000),'then listens');check(await sees(/^Caught 6 notes/),'six hummed notes are caught');
    const grid=()=>p.ev(`return Array.from({length:16},(_,s)=>{const b=$('grid').querySelector('.on[data-n="0"][data-s="'+s+'"]');return b?+b.dataset.m:0}).join()`);
    check(await grid()===TUNE.join(),'notes, timing and the breath land on the grid: '+await grid());check(await p.ev(`return mic.getTracks().every(t=>t.readyState==='ended')&&$('text').value==='my own precious words'`),'the microphone is off and the words are kept');
    check(await p.until(/Everyone is singing/),'the choir sings the hum');
    await p.ev(`$('share').click()`);await wait(200);const link=await p.ev('return window.copied');
    await p.ev(`$('try').querySelector('[data-x=back]').click()`);check(await p.ev(`return $('tune').value`)===mine,'Back to my song undoes it');
    check(await p.go(link)&&await grid()===TUNE.join(),'a hummed tune survives a link, breath and all');
    const sharp='#song='+Buffer.from(JSON.stringify({tune:'mine',text:'la la la',singers:[{part:'lead',who:'ada'}],custom:{up:3,lines:[[60,0,0,66,0,0,67,...Array(25).fill(0)]]}})).toString('base64url');
    check(await p.go(url+sharp)&&await p.ev(`return $('grid').querySelectorAll('[data-m="66"]').length===32&&$('grid').querySelector('.on[data-s="3"]').getAttribute('aria-label')==='F sharp, step 4'`),'a tune with sharps and quarter beats shows on the grid');
    // the live keys, played in time
    await p.ev(`$('turn').querySelector('[data-open=live]').click()`);for(let i=0;i<150&&!/^Ready/.test(await p.ev(`return $('keynote').textContent`));i++)await wait(100);
    await p.ev(`document.activeElement.blur();$('speed').value='1';$('livego').click();const K={0:'a',2:'d',4:'g',6:'g',8:'a'};let was=-1,down;const go=setInterval(()=>{const t=+$('trace').dataset.t,s=Math.floor(t/(30/104));if(!(t>=0))return;if(s!==was){was=s;if(down&&(K[s]||s===10)){dispatchEvent(new KeyboardEvent('keyup',{key:down}));down=null}if(K[s]){down=K[s];dispatchEvent(new KeyboardEvent('keydown',{key:down}))}}if(s>=12){clearInterval(go);$('livego').click()}},4)`);
    check(await sees(/^Caught 5 notes/,15000),'five played notes are recorded: '+await note());check((await grid()).startsWith('60,0,64,0,67,0,67,0,60,0,-1'),'and land where they were played: '+await grid());
  }finally{await p.close()}},
  async 'midi'(url){const p=await open(url);try{
    const song=require('./pretend-midi.js')().toString('base64'),drop=(b64,name)=>p.ev(`const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0))],'${name}'));dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))`);
    await drop(Buffer.from('this is not music, it is a letter to a frog').toString('base64'),'frog.mid');await wait(300);check(await p.ev(`return $('midi').open&&$('midibox').hidden&&/not a MIDI file/.test($('midinote').textContent)`),'a file that is not MIDI is turned away politely');
    await drop(song,'hit.mid');await wait(400);check(await p.ev(`return !$('midibox').hidden&&/^Lead Vocal <b> /.test($('midipart').selectedOptions[0].textContent)&&$('midimap').offsetWidth>200`),'a dropped MIDI file opens with the melody picked');
    await p.ev(`$('midilines').value='2';$('midilines').onchange()`);check(await p.ev(`return ['Bar 5','Bar 13'].includes($('midiwhere').textContent)`),'and the chorus found');
    await p.ev(`$('midihear').click()`);check(await p.ev(`return $('midihear').textContent==='Stop'`),'it can be heard first');
    await p.ev(`$('midigo').click()`);check(await p.ev(`return $('midihear').textContent==='Hear it first'&&/^moon muddy moon/.test($('text').value)&&$('tune').value==='mine'`),'the words come along');check(await p.until(/Everyone is singing/),'the choir sings it');
    await p.ev(`$('share').click()`);await wait(200);const link=await p.ev('return window.copied'),seen=`return $('text').value+[...$('grid').querySelectorAll('.on')].map(b=>b.dataset.m+'@'+b.dataset.s).join()`,was=await p.ev(seen);check(await p.go(link)&&await p.ev(seen)===was,'and it survives a link');
  }finally{await p.close()}},
  async 'undo'(url){const p=await open(url);try{
    const words=`return $('text').value+'|'+$('cards').querySelector('[data-k=own]').value`,label=()=>p.ev(`return $('original').textContent`);
    await p.ev(`${type('mine')}${own('first')}$('original').click();$('original').click()`);check(await p.ev(words)==='mine|first','an immediate undo brings back both kinds of words');
    await p.ev(`$('original').click();${own('newer')}`);check(await label()==='Original words'&&/\|newer$/.test(await p.ev(words)),'editing a singer\'s words ends the undo');
    await p.ev(`${type('mine again')}$('original').click()`);check(/^Undo/.test(await label()),'undo is offered again');
    await p.ev(`$('roll').click()`);check(await label()==='Original words','rolling a new tune ends the undo');
  }finally{await p.close()}},
  async 'examples'(url){const p=await open(url);try{
    const press=x=>p.ev(`[...$('try').querySelectorAll('button')].find(b=>b.textContent===${JSON.stringify(x)}).click()`),names=await p.ev(`return[...$('try').querySelectorAll('button')].map(b=>b.textContent)`);
    const state=()=>p.ev(`return[$('text').value,$('tune').value,...[...$('cards').querySelectorAll('select,input')].map(x=>x.value)].join('|')`);
    check(names.length>0&&!names.includes('Back to my song'),`${names.length} examples on offer`);
    await p.ev(`${type('my precious song')}${own('ribbit')}`);const mine=await state();
    for(const n of names){await press(n);check(await p.until(/Everyone is singing/),`"${n}" sings`);
      const went=await p.ev(`const b=$('about').querySelector('button');if(!b)return'nowhere';const at=$(b.dataset.open);if($('advanced').hidden===false)$('more').click();b.click();return at.contains(document.activeElement)&&at.offsetWidth>0&&(at.tagName!=='DETAILS'||at.open)`);check(went===true||went==='nowhere',`"${n}" leads to its tool`)}
    await press('Back to my song');check(await state()===mine,'back to my song, after trying them all');check(await p.until(/Everyone is singing/),'and it sings');
    check(!await p.ev(`return $('try').textContent.includes('Back to')`),'the way back is then put away');
  }finally{await p.close()}},
  async 'voice lists'(url){const p=await open(url);try{
    const keys=()=>p.ev(`return $('keynote').textContent`),ready=async()=>{for(let i=0;i<150&&!/^Ready/.test(await keys());i++)await wait(100);return /^Ready/.test(await keys())};
    await p.ev(`$('more').click();$('live').open=true`);check(await ready(),'the live keys get ready');
    check(await p.ev(`$('more').click();window.dispatchEvent(new KeyboardEvent('keydown',{key:'a'}));return !$('keys').querySelector('.on')`),'hidden live keys ignore typing');
    await p.ev(`$('more').click()`);
    const r=await p.ev(`const ids=[$('speaker').value,$('player').value];const w=$('cards').querySelector('[data-k=who]');w.value='ogre';w.dispatchEvent(new Event('change',{bubbles:true}));return['speaker','player'].map((i,k)=>$(i).selectedOptions[0].textContent+($(i).value===ids[k]))`);
    check(r.join()==='Lord Loaftrue,Lord Loaftrue','both lists follow a changed creature and keep the choice');
    check(/^Learning/.test(await keys())&&await ready(),'the live keys load the new voice');
  }finally{await p.close()}},
  async 'share from a folder'(url){let p=await open('file://'+path.join(root,'index.html'));let link;try{
    await p.ev(`${type('Zoë sings\n"loudly" 🎵')}${own('ribbit')}const w=$('cards').querySelector('[data-k=who]');w.value='pip';w.dispatchEvent(new Event('change',{bubbles:true}));const v=$('cards').querySelector('[data-k=vol]');v.value=.4;v.dispatchEvent(new Event('input',{bubbles:true}));$('tune').value='stomp';$('tune').dispatchEvent(new Event('change'));$('share').click()`);await wait(200);link=await p.ev('return window.copied');
  }finally{await p.close()}
    check(/^https:\/\/[^#]+#song=/.test(link||'')&&!link.includes(root),'the link is a web address with no folder in it');
    p=await open(url+'#song='+(link||'').split('#song=')[1]);try{
      check(await p.ev(`const c=$('cards'),q=k=>c.querySelector('[data-k='+k+']').value;return[$('text').value,$('tune').value,q('who'),q('own'),q('vol')].join('|')`)==='Zoë sings\n"loudly" 🎵|stomp|pip|ribbit|0.4','words, tune, voice and mix arrive in a fresh browser');
    }finally{await p.close()}},
};
const server=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});
server.listen(0,'127.0.0.1',async()=>{
  const url=`http://127.0.0.1:${server.address().port}/`,list=Object.entries(flows).filter((_,i)=>i%of===part-1);
  await Promise.all([0,1,2].slice(0,Math.max(1,os.cpus().length>>2)).map(async()=>{for(let f;f=list.shift();)try{await f[1](url)}catch(e){check(false,f[0]+': '+e.message)}}));
  console.log(failed?`${failed} problems.`:'All good.');process.exit(failed?1:0);
});
