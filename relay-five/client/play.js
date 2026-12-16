import {difficulties,botLevel} from '../shared/difficulty.js?v=4f409344160e';
import {radio} from './radio.js?v=4f409344160e';
import {wardrobe} from './wardrobe.js?v=4f409344160e';
import {social,record} from './social.js?v=4f409344160e';
import {reward} from '../shared/finishes.js?v=4f409344160e';
import {preferences} from './preferences.js?v=4f409344160e';
import {describe} from '../shared/party.js?v=4f409344160e';
import {collection} from './collection.js?v=4f409344160e';
import {showcase} from './operator.js?v=4f409344160e';
import {mapId,angle,clamp,DT} from '../shared/arena.js?v=4f409344160e';
import {eye} from '../shared/movement.js?v=4f409344160e';
import {neutral} from '../shared/input.js?v=4f409344160e';
import {graphics} from './gl.js?v=4f409344160e';
import {yard} from './yard.js?v=4f409344160e';
import {menuCam,scene,hand} from './models.js?v=4f409344160e';
import {Prediction} from './prediction.js?v=4f409344160e';
import {el,shop,board,update} from './hud.js?v=4f409344160e';
import {enableAudio,play,volume} from './audio.js?v=4f409344160e';

import {roomMenu,mapSelect} from './lobby.js?v=4f409344160e';
import {bindTouch} from './touch.js?v=4f409344160e';

const community=social();
const browserMode=document.documentElement.dataset.local==='true';
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1025;
document.documentElement.classList.toggle('touch',touch);
el('pad').hidden=!touch;
const practiceModule=browserMode?import('./local.js?v=4f409344160e'):null;
// A local preference is read only when creating a solo or hosted simulation.
let selectedLevel='mild';
if(browserMode){
  try{selectedLevel=botLevel(localStorage.getItem('r5.botLevel'));}catch{}
  for(const [id,option] of Object.entries(difficulties)){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='radio';input.name='botLevel';input.value=id;input.checked=id===selectedLevel;
    input.onchange=()=>{
      if(!input.checked)return;
      selectedLevel=id;
      try{localStorage.setItem('r5.botLevel',id);}catch{}
    };
    label.append(input,option.label);el('botOptions').append(label);
  }
}
let selectMap,closeRoom,online=false;
let localSend=null,team=0,paused=false,dragLook=false;
document.querySelectorAll('[data-team]').forEach(button=>button.onclick=()=>{
  team=Number(button.dataset.team);
  for (const other of document.querySelectorAll('[data-team]'))
    other.setAttribute('aria-pressed',String(button===other));
});
const keys=new Set(), canvas=el('world');
const actionKeys={KeyF:'inspect',KeyQ:'swap',KeyG:'drop',KeyR:'reload',KeyX:'pickup'};
const tips=[
  ['Move / steer','WASD + mouse'],['Jump / queue another hop','Space'],['Crouch / silent walk','Ctrl or C / Shift'],
  ['Fire or throw / zoom scoped','Left / right click'],['Primary · sidearm · knife · utility · core','1 – 5'],
  ['Cycle utility','4'],['Quick switch / inspect','Q / F'],['Reload / drop / pick up','R / G / X'],
  ['Plant or defuse while still','Hold E'],['Buy during freeze time','B'],['Scoreboard','Hold Tab'],['Release mouse','Esc']
];
if (touch) {
  el('guide').querySelector('p').textContent='In 1v1, win by elimination or higher health at timeout. In team matches, carry the core to A or B. Hold Use while standing still to plant. Defenders hold Use near the active core to defuse it. Landscape gives you more room.';
  tips.splice(0,tips.length,['Move / walk slowly','Left stick'],['Look around','Drag the view'],
    ['Fire and aim','Drag Fire'],['Select / cycle utility','Tap an item'],['Plant / defuse','Hold Use'],
    ['Pick up nearby gear','Tap the prompt'],['See the scoreboard','Hold Stats']);
} else if (browserMode) tips.push(['End buy phase early','Enter']);
el('keys').innerHTML=tips.map(([name,key])=>'<span>'+name+'</span><kbd>'+key+'</kbd>').join('');
el('help').onclick=el('options').onclick=()=>el('guide').showModal();
el('back').onclick=()=>el('guide').close();

let partyHost=false;
const inventory=collection({
  state:()=>({editable:partyHost||(browserMode&&!online)}),
  apply:settings=>{
    if(partyHost||!connected()) closeRoom?.configure(settings);
    else if(browserMode&&!online) localSend?.({type:'partySettings',settings});
  }
}),bag=inventory.bag;
const inCinema=radio(),styleView=wardrobe(bag,inventory.update);
let earnedTimer,roundKills=0;
let socket,net,render,shot=false,fireTap=false,jumpTap=false,slot=0,action='',yaw=0,pitch=0;
let arrived=0,last=0,step=0,view=0,uiTime=0,menuTime=0,shopCash=-1;
const fx={kick:0,hit:0,hurt:0,traces:[],sounds:[],notice:'',noticeUntil:0};
const settings=preferences(cfg=>{
  volume(cfg.volume);
  render?.daylight(!cfg.nightSky);
  fx.settings=cfg;
});
let frames=0,measuredAt=0;
const connected=()=>!!net?.state;
const locked=()=>!paused&&(touch||dragLook||document.pointerLockElement===canvas);
const active=()=>connected()&&locked()&&el('shop').hidden;
const send=msg=>{
  if (localSend) localSend(msg);
  else if (socket?.readyState===1) socket.send(JSON.stringify(msg));
};
function pause() {
  paused=true;clearInput();el('unlock').hidden=false;
  if (document.pointerLockElement) document.exitPointerLock();
}
function look(dx,dy,scale=1) {
  if (!active()||!net.local.alive) return;
  const k=[.00205,.00094,.00045][net.local.zoom]*scale*settings.sensitivity/100*(net.local.zoom?settings.scoped/100:1);
  yaw=angle(yaw+dx*k);
  pitch=clamp(pitch-dy*k*(settings.invert?-1:1),-1.48,1.48);
}
const resetPad=bindTouch(el('hud'),{
  active, pause, look:(x,y)=>look(x,y,2.7),
  key:(name,down)=>{
    if(name==='Space'&&down&&!keys.has(name))jumpTap=true;
    if(down)keys.add(name);else keys.delete(name);
  },
  fire:down=>{shot=down;if(down)fireTap=true;},
  score:down=>{if(down)board(net.state);el('scores').hidden=!down;},
  slot:n=>{slot=n;}, action:a=>{action=a;}
});
function clearInput() {
  resetPad();keys.clear();shot=false;fireTap=jumpTap=false;slot=0;action='';el('scores').hidden=true;
}
function notice(text) {fx.notice=text;fx.noticeUntil=performance.now()+1600;}
function capture() {
  paused=false;
  if (touch||dragLook) {el('unlock').hidden=true;return;}
  const fallback=()=>{
    dragLook=true;el('unlock').hidden=true;
    notice('Drag to look · Esc for menu');
  };
  if (!canvas.requestPointerLock) return fallback();
  try {canvas.requestPointerLock()?.catch(fallback);} catch {fallback();}

}
function toggleShop() {
  const s=net.state;
  if (el('shop').hidden) {
    if (s.phase!=='freeze'||!s.me.alive) {notice('Buy phase only');return;}
    el('shop').hidden=false;shop(s);shopCash=s.me.money;clearInput();
    if (document.pointerLockElement) document.exitPointerLock();
  } else {
    el('shop').hidden=true;capture();
  }
}
el('shop').onclick=e=>{
  const b=e.target.closest('button');
  if (b?.dataset.close) toggleShop();
  else if (b?.dataset.id) send({type:'buy',id:b.dataset.id});
};
el('openShop').onclick=toggleShop;
el('ready').onclick=()=>send({type:'ready'});
el('resume').onclick=()=>{try {enableAudio();} catch {} el('resume').textContent='RESUME';capture();};
el('leave').onclick=()=>{
  community.clear();
  if (online) {closeRoom();return;}
  if(browserMode) {
    closeRoom.status('idle');net=null;localSend=null;paused=false;clearInput();
    document.exitPointerLock?.();
    el('shop').hidden=true;el('hud').hidden=true;el('lobby').hidden=false;
    el('deploy').disabled=false;
    return;
  }
  socket?.close();location.reload();
};
document.addEventListener('pointerlockchange',()=>{
  clearInput();
  el('unlock').hidden=locked()||!connected()||!el('shop').hidden;
});
window.addEventListener('blur',clearInput);
window.addEventListener('keydown',e=>{
  const code=e.code;
  if (!connected()) {
    if (document.querySelector('dialog[open]')) return;
    if (code==='KeyH'&&document.activeElement!==el('name')&&!el('guide').open) el('guide').showModal();
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (code==='Enter'&&browserMode&&!online&&active()) {send({type:'ready'});return;}
  if (code==='Escape'&&el('shop').hidden) {pause();return;}
  if (code==='KeyB'&&!e.repeat&&(active()||!el('shop').hidden)) {toggleShop();return;}
  if (code==='Escape'&&!el('shop').hidden) {toggleShop();return;}
  if (!active()) return;
  if (code!=='Escape') e.preventDefault();
  if(code==='Space'&&!e.repeat)jumpTap=true;
  keys.add(code);
  if (e.repeat) return;
  if (code==='Tab') {board(net.state);el('scores').hidden=false;}
  if (actionKeys[code]) action=actionKeys[code];
  if (/^Digit[1-5]$/.test(code)) slot=Number(code.slice(-1));
});
window.addEventListener('keyup',e=>{
  keys.delete(e.code);
  if (e.code==='Tab') el('scores').hidden=true;
});
window.addEventListener('contextmenu',e=>{if (connected()) e.preventDefault();});
window.addEventListener('mousedown',e=>{
  if (!active()||touch||e.target.closest('#phaseActions')) return;
  if (e.button===0) shot=fireTap=true;
  if (e.button===2) action='zoom';
});
window.addEventListener('mouseup',e=>{if (!e.button) shot=false;});
window.addEventListener('mousemove',e=>{
  if (!touch&&(!dragLook||e.buttons)) look(e.movementX,e.movementY,dragLook?2:1);
});
function receive(msg) {
  if (msg.ping) {send({type:'pong',nonce:msg.ping});return;}
  if (msg.error) {el('error').textContent=msg.error;return;}
  if (msg.notice) {notice(msg.notice);return;}
  if(net.stale(msg))return;
  if (!net.state||msg.arena!==mapId) selectMap(msg.arena,!!msg.duel);
  el('ready').hidden=!!msg.room;
  el('phaseActions').hidden=msg.phase!=='freeze'||!(touch||dragLook);
  const prev=net.state;
  if(!prev||prev.botLevel!==msg.botLevel){
    const line=el('matchBots');
    line.hidden=!msg.botLevel;
    line.textContent=msg.botLevel?'Bots · '+difficulties[botLevel(msg.botLevel)].label:'';
  }
  community.update(msg,!prev);
  const gained=bag.score(msg,!prev);
  if(!prev||prev.number!==msg.number){
    roundKills=0;el('medal').hidden=true;el('earned').hidden=true;
  }
  if(gained) {
    roundKills+=gained/reward;
    if(settings.medals){
      const streak=['','ELIMINATION','DOUBLE','TRIPLE','QUAD','ACE'];
      const medal=el('medal');
      el('medalCount').textContent=roundKills;
      el('medalText').textContent=streak[Math.min(5,roundKills)];
      medal.hidden=false;
      if(settings.motion>0)medal.animate?.([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:180});
      play({type:'medal',count:roundKills},msg.me);
    }
    el('earned').textContent='+'+gained+' PT  ·  '+bag.coins+' PT';
    el('balance').textContent=bag.coins+' PT';
    el('earned').hidden=false;
    clearTimeout(earnedTimer);earnedTimer=setTimeout(()=>{el('earned').hidden=true;el('medal').hidden=true;},1950);
  }
  el('matchAdmin').hidden=!inventory.enabled();
  el('partyHUD').hidden=!msg.party;
  if(msg.party) {
    const caption='PARTY  /  '+describe(msg.party);
    if(el('partyHUD').textContent!==caption) el('partyHUD').textContent=caption;
  }
  if(msg.autoView&&browserMode&&(!online||partyHost)) {yaw=msg.me.yaw;pitch=msg.me.pitch;}
  arrived=performance.now();
  if (net.accept(msg,arrived)) {
    clearInput();yaw=msg.me.yaw;pitch=msg.me.pitch;view=msg.tick;
    fx.traces=[];fx.sounds=[];fx.kick=0;fx.hit=0;fx.hurt=0;fx.land=0;
    el('lobby').hidden=true;el('hud').hidden=false;el('unlock').hidden=locked();
  }
  if (!el('shop').hidden) {
    if (msg.phase!=='freeze') {
      el('shop').hidden=true;el('unlock').hidden=locked();
    } else if (msg.me.money!==shopCash) {
      shop(msg);shopCash=msg.me.money;play({type:'switch'},msg.me);
    }
  }
  if (!el('scores').hidden) board(msg);
  const pov=msg.watch||msg.me;
  if (msg.me.flash>(prev?.me.flash||0)+10) play({type:'ring'},pov);
  if (msg.phase==='armed'&&Math.ceil(msg.left/60)!==Math.ceil((prev?.left||0)/60))
    play({type:'beep'},pov);
  for (const e of msg.events) {
    if (e.type==='hit') {
      if(e.by===msg.me.id&&e.target!==msg.me.id){
        const rank=e.finish?3:e.head?2:1;
        if(arrived>=fx.hit||rank>=fx.rank){
          fx.rank=rank;fx.duration=e.finish?260:155;fx.hit=arrived+fx.duration;
          play(e,pov);
        }
      }
      if (e.target===msg.me.id) fx.hurt=arrived+420;
    } else {
      if (e.type==='shot') fx.traces.push({...e,time:arrived});
      if (e.by!==msg.me.id&&(e.type==='step'||e.type==='shot')) fx.sounds.push({...e,time:arrived});
      if (e.type!=='shot'||e.by!==msg.me.id) play(e,pov);
    }
  }
}
el('join').onsubmit=async e=>{
  e.preventDefault();
  if (!render||socket?.readyState===0||connected()) return;
  el('name').blur();el('deploy').disabled=true;el('error').textContent='';
  try {enableAudio();} catch {el('mute').checked=true;}
  capture();
  net=new Prediction();
  if (browserMode) {
    try {
      const {practice}=await practiceModule;
      closeRoom.status('game');
      localSend=practice({name:el('name').value,...bag.loadout(),team,arena:mapId,botLevel:selectedLevel},receive,inventory.practice());
    } catch (error) {
      el('error').textContent='Could not start a local match. Reload to retry.';
      el('deploy').disabled=false;
      document.exitPointerLock?.();
      console.error(error);
    }
    return;
  }
  socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play');
  socket.onopen=()=>send({type:'join',name:el('name').value,...bag.loadout(),arena:mapId});
  socket.onmessage=e=>receive(JSON.parse(e.data));
  socket.onclose=()=>{
    net=null;clearInput();document.exitPointerLock?.();
    el('hud').hidden=true;el('shop').hidden=true;el('lobby').hidden=false;
    el('deploy').disabled=false;
    if (!el('error').textContent) el('error').textContent='Disconnected. Check the server and rejoin.';
  };
};
function input() {
  const key=name=>Number(keys.has(name));
  const c=neutral({yaw,pitch});c.view=view;
  if (active()) Object.assign(c,{
    right:key('KeyD')-key('KeyA'),forward:key('KeyW')-key('KeyS'),
    duck:!!(key('ControlLeft')||key('KeyC')),walk:!!(key('ShiftLeft')||key('ShiftRight')),
    jump:jumpTap||!!key('Space'),fire:shot||fireTap,use:!!key('KeyE'),slot,action
  });
  slot=0;action='';fireTap=jumpTap=false;
  const before=net.local.ticks;
  const falling=net.local.vy;
  const event=net.push(c);
  if(falling< -2&&net.local.grounded)fx.land=Math.min(1,-falling/7);
  // Fire once from real input, never on replay of unacknowledged commands.
  if(net.local.state==='inspect'&&net.local.alive&&!paused){
    const tick=net.local.ticks;
    if(c.action==='inspect'||(before>115&&tick===115)||(before>43&&tick===43))
      play({type:'inspect',stage:c.action==='inspect'?0:tick===115?1:2,slot:net.local.slot},net.local);
  }
  send({type:'input',cmd:c});
  if (event?.type==='shot') {fx.kick=1;play(event,net.local);}
  if (c.slot||c.action==='swap'||c.action==='reload') play({type:'switch'},net.local);
}
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed=Math.min(.1,(now-last)/1000);last=now;
  if (!connected()) {
    // Behind modal lists the 3D scene can rest while lobby heartbeats continue.
    const covered=el('social').open||el('onlinePanel').open||el('room').open||el('owner').open||el('guide').open||el('prefs').open;
    if ((!covered&&now-menuTime>50)||!menuTime) {
      const t=now/1000;
      const preview=inventory.preview(t,settings);
      const fitting=styleView(t,team);
      const cinema=inCinema();
      // Let the browser composite the movie at native speed. No repeated draw
      // of the lobby hero or arena while the player watches video.
      if(cinema&&!preview&&!fitting){menuTime=now;return;}
      let model=preview||fitting;
      if(!model&&!cinema){
        const aspect=innerWidth/innerHeight;
        const frame=innerWidth<=730?{x:0,y:-.4,z:-2.86}:null;
        model=showcase(t,team,bag.selected('skin'),aspect,bag.agent,bag.loadout(),null,frame);
      }
      render(menuCam(t),null,model,settings);
      menuTime=now;
    }
    return;
  }
  if (browserMode&&!online&&((!locked()&&el('shop').hidden)||document.hidden)) return;
  frames++;
  if(now-measuredAt>=500){
    if(settings.fps) el('fps').textContent=Math.round(frames*1000/(now-measuredAt))+' FPS';
    frames=0;measuredAt=now;
  }
  step+=elapsed;
  while (step>=DT) {input();step-=DT;}
  const s=net.sample(Math.max(0,now-arrived));view=s.view;
  const p=s.watch||net.local;
  fx.kick*=Math.exp(-elapsed*15);
  fx.land*=Math.exp(-elapsed*16);
  fx.sounds=fx.sounds.filter(e=>now-e.time<650);
  fx.traces=fx.traces.filter(e=>now-e.time<(e.spark?320:230));
  const cam={...eye(s.watch||net.cameraPlayer(step/DT)),yaw:s.watch?p.yaw:yaw,pitch:(s.watch?p.pitch:pitch)+fx.kick*.019*settings.motion/100,
    fov:[settings.fov*Math.PI/180,.58,.255][p.zoom]};
  render(cam,scene(s,p,now/1000,fx.traces),p.alive?hand(p,now/1000,fx.kick,settings,step/DT,s.watch?0:fx.land):null,settings);
  if (now-uiTime>30) {update(s,p,fx,now);uiTime=now;}
}
try {
  render=graphics(canvas,yard());
  selectMap=mapSelect(render);
  render.daylight(!settings.nightSky);
  if(browserMode) closeRoom=roomMenu({
    difficulty:()=>selectedLevel,
    social:community,leave:()=>el('leave').click(),playing:connected,
    profile:()=>({tag:record.tag,name:el('name').value,team,...bag.loadout(),arena:mapId}),
    play:receive,admin:inventory,
    onStart(sendRoom,host,manage) {
      partyHost=manage;
      online=true;net=new Prediction();localSend=sendRoom;step=0;
      el('error').textContent='';
      if(host) {
        try {enableAudio();} catch {}
        capture();
      } else {
        paused=true;
        el('resume').textContent='ENTER MATCH';
      }
    },
    onLeave() {
      community.clear();partyHost=false;
      for(const id of ['owner','prefs','guide']) el(id)?.close();
      selectMap(mapId,false);
      net=null;localSend=null;online=false;paused=false;
      clearInput();document.exitPointerLock?.();
      el('shop').hidden=true;el('hud').hidden=true;el('lobby').hidden=false;
      el('resume').textContent='RESUME';el('deploy').disabled=false;
    }
  });
  requestAnimationFrame(frame);
} catch (error) {
  el('deploy').disabled=true;el('error').textContent=error.message;
}
