// Media is fragmented at MP4 box boundaries so the first segment can play
// without waiting for the complete song. Each track has one sound source.
export const tracks=[
  ['LUCKI','More Than Ever',11],['J. Cole','Wet Dreamz',16],
  ['Destroy Lonely','NOSTYLIST',11],['Aaron May','Let Go',12],
  ['ojivolta · earlonthebeat · Kanye West','2024',16],['BabyChiefDoit','The Viper',18],
  ['Malcolm Todd','Nemo',13],['Malcolm Todd','Florence',16]
];
export function shuffle(last,random=Math.random){
  const a=tracks.map((_,i)=>i);
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  if(a[0]===last){
    const j=1+Math.floor(random()*(a.length-1));
    [a[0],a[j]]=[a[j],a[0]];
  }
  return a;
}
const format='video/mp4; codecs="avc1.4d401f, mp4a.40.2"';
const el=id=>document.getElementById(id);
function once(target,event,signal){
  return new Promise((resolve,reject)=>{
    const clean=()=>{
      signal.removeEventListener('abort',bad);
      target.removeEventListener(event,ok);
      target.removeEventListener('error',bad);
    };
    const ok=()=>{clean();resolve();};
    const bad=()=>{clean();reject(Error('Playback interrupted'));};
    if(signal.aborted)return bad();
    target.addEventListener(event,ok);
    target.addEventListener('error',bad);
    signal.addEventListener('abort',bad);
  });
}
async function segment(id,n,signal){
  const url=new URL('../music/'+(id+1)+'/'+n+'.m4s',import.meta.url);
  for(let attempt=0;attempt<2;attempt++){
    try{
      const res=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(24000)])});
      if(!res.ok)throw Error('Track unavailable');
      return await res.arrayBuffer();
    }catch(err){if(signal.aborted||attempt)throw err;}
  }
}
export function radio(){
  const v=el('film'),bar=el('radio'),pause=el('pauseTrack'),sound=el('soundTrack'),volume=el('mixLevel');
  const lobby=el('lobby'),backdrop=el('videoMode'),label=el('nowPlaying');
  let pref={};
  try{pref=JSON.parse(localStorage.getItem('r5.mix'))||{};}catch{}
  const order=shuffle(pref.last);
  let index=0,controller,url,ready=false,failed=false,muted=!!pref.muted,
    visible=true,wantsPlay=true,unlocked=false,streaming=false,retrying=false;
  volume.value=Number.isFinite(pref.volume)?pref.volume:32;
  v.muted=true;v.volume=+volume.value/100;
  function save(){
    try{localStorage.setItem('r5.mix',JSON.stringify({last:order[index],muted,volume:+volume.value}));}catch{}
  }
  function update(){
    const [artist,title]=tracks[order[index]];
    for(const [i,button] of choices.entries())button.setAttribute('aria-pressed',String(i===index));
    label.textContent=failed?'Track unavailable':title;
    el('artist').textContent=failed?'Skip or retry':artist;
    pause.textContent=failed?'↻':wantsPlay?'Ⅱ':'▶';
    pause.setAttribute('aria-label',failed?'Retry video':wantsPlay?'Pause video':'Play video');
    sound.textContent=v.muted?'Sound off':'Sound on';
    sound.setAttribute('aria-label',v.muted?'Enable music':'Mute music');
    backdrop.textContent=visible?'Map':'Video';
    backdrop.title=visible?'Show operator and choose map':'Return to music video';
    backdrop.setAttribute('aria-expanded',String(!visible));
    lobby.classList.toggle('cinema',visible);
    el('mapPicker').hidden=visible;
    el('pilotChoice').hidden=visible;
    v.classList.toggle('showFilm',ready&&visible&&!lobby.hidden);
    bar.classList.toggle('spinning',ready&&wantsPlay);
  }
  const active=()=>!lobby.hidden&&!document.hidden;
  function resume(){
    if(!active()||!wantsPlay||failed||!url){v.pause();update();return;}
    const id=url;
    v.muted=!unlocked||muted||+volume.value===0;
    v.play().catch(e=>{
      if(id!==url||e.name==='AbortError')return;
      if(e.name==='NotAllowedError'&&!v.muted){
        unlocked=false;v.muted=true;v.play().catch(()=>{wantsPlay=false;update();});
      }else if(e.name==='NotAllowedError')wantsPlay=false;
      update();
    });
    update();
  }
  function attach(source){
    url=URL.createObjectURL(source);v.src=url;resume();
  }
  function fail(){
    if(failed||retrying)return;
    if(streaming){
      retrying=true;
      queueMicrotask(()=>{retrying=false;load(true);});
      return;
    }
    failed=true;ready=false;controller.abort();v.pause();update();
  }
  function clear(){
    controller?.abort();
    if(url){v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url);url=null;}
  }
  async function load(whole=false){
    clear();
    controller=new AbortController();
    const {signal}=controller,id=order[index],count=tracks[id][2];
    ready=failed=false;
    streaming=!whole&&!!window.MediaSource?.isTypeSupported?.(format);
    save();update();
    try{
      if(streaming){
        const stream=new MediaSource();
        const opened=once(stream,'sourceopen',signal);
        attach(stream);await opened;
        const buffer=stream.addSourceBuffer(format);
        for(let n=0;n<count;n++){
          // Cap lookahead while paused, in a match or in a background tab.
          while(n>0&&(!active()||!wantsPlay||
            (buffer.buffered.length&&buffer.buffered.end(buffer.buffered.length-1)-v.currentTime>28))){
            await once(v,'timeupdate',signal);
          }
          const bytes=await segment(id,n,signal);
          if(signal.aborted)return;
          buffer.appendBuffer(bytes);
          await once(buffer,'updateend',signal);
        }
        if(stream.readyState==='open')stream.endOfStream();
      }else{
        const parts=[];
        for(let n=0;n<count;n+=3){
          const group=Array.from({length:Math.min(3,count-n)},(_,j)=>segment(id,n+j,signal));
          parts.push(...await Promise.all(group));
        }
        if(!signal.aborted)attach(new Blob(parts,{type:'video/mp4'}));
      }
    }catch{if(!signal.aborted)fail();}
  }
  function step(delta){
    index=(index+delta+order.length)%order.length;
    wantsPlay=true;load();
  }
  const playlist=el('playlist');
  const choices=order.map((id,i)=>{
    const button=document.createElement('button');
    const [artist,title]=tracks[id];
    const number=document.createElement('span'),credit=document.createElement('small');
    number.textContent=String(i+1).padStart(2,'0');
    credit.textContent=artist;
    button.append(number,title,credit);
    button.onclick=()=>{
      playlist.close();
      if(i!==index||failed)step(i-index);
      else {wantsPlay=true;resume();}
    };
    el('trackList').append(button);
    return button;
  });
  el('pickTrack').onclick=()=>{playlist.showModal();choices[index].focus();};
  v.onloadeddata=()=>{if(url&&!failed){ready=true;update();}};
  v.onended=()=>step(1);
  v.onerror=()=>{if(url&&v.error)fail();};
  el('nextTrack').onclick=()=>step(1);
  el('prevTrack').onclick=()=>step(-1);
  pause.onclick=()=>{
    if(failed){wantsPlay=true;load();return;}
    wantsPlay=!wantsPlay;resume();
  };
  sound.onclick=()=>{
    muted=!v.muted;unlocked=true;
    if(!muted&&+volume.value===0)volume.value=32;
    v.volume=+volume.value/100;v.muted=muted;save();resume();
  };
  volume.oninput=()=>{
    muted=+volume.value===0;unlocked=true;v.muted=muted;v.volume=+volume.value/100;save();resume();
  };
  backdrop.onclick=()=>{visible=!visible;update();};
  function gesture(e){
    if(unlocked||e.target.closest?.('#soundTrack')||!active())return;
    unlocked=true;resume();
  }
  document.addEventListener('click',gesture,true);
  document.addEventListener('keydown',gesture,true);
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('pagehide',()=>v.pause());
  window.addEventListener('pageshow',resume);
  new MutationObserver(resume).observe(lobby,{attributes:true,attributeFilter:['hidden']});
  // The map switch alone changes the lobby layout, even during buffering.
  // A separate fitting room can display an outfit without changing this setting.
  load();
  return ()=>visible;
}
