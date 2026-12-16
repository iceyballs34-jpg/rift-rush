import {maps,mapId,sites,walls,useMap} from '../shared/arena.js?v=4f409344160e';
import {difficulties,botLevel} from '../shared/difficulty.js?v=4f409344160e';
import {describe} from '../shared/party.js?v=4f409344160e';
import {onlineMenu} from './online.js?v=4f409344160e';
import {yard} from './yard.js?v=4f409344160e';
const el=id=>document.getElementById(id);

// Redraw the actual collision layout, including the two objective locations.
function drawPlan() {
  const ctx=el('plan').getContext('2d');
  ctx.clearRect(0,0,168,168);
  ctx.save();ctx.translate(84,84);ctx.scale(2.9,2.9);
  ctx.fillStyle='#263743';ctx.fillRect(-24,-26,48,52);
  ctx.fillStyle='#7f969f';
  for(const w of walls) ctx.fillRect(w.x0,w.z0,w.w,w.d);
  for(const site of sites) {
    ctx.fillStyle=site.name==='A'?'#ff7441':'#51deff';
    ctx.beginPath();ctx.arc(site.x,site.z,4.35,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#121e2d';ctx.font='bold 6px Arial';ctx.textAlign='center';
    ctx.fillText(site.name,site.x,site.z+2);
  }
  ctx.restore();
}
export function mapSelect(renderer) {
  let shown='switchyard';
  function select(id,duel=false) {
    if(!Object.hasOwn(maps,id)) return;
    useMap(id,duel);
    const variant=duel?id+'-duel':id;
    if(shown!==variant) renderer.loadMap(yard(),maps[id].sky);
    shown=variant;
    el('arenaName').textContent=maps[id].name;
    el('arenaLabel').textContent=maps[id].name.toUpperCase();
    el('route').textContent=maps[id].route;
    for(const a of el('choices').children) a.setAttribute('aria-pressed',String(a.dataset.map===id));
    drawPlan();
  }
  for(const [id,map] of Object.entries(maps)) {
    const button=document.createElement('button');
    button.dataset.map=id;button.textContent=map.name;
    button.onclick=()=>select(id);
    el('choices').append(button);
  }
  select(mapId);
  return select;
}

export function roomMenu({difficulty,profile,play,onStart,onLeave,admin,social,leave,playing}) {
  const modal=el('room');
  let size=5,room=null,session=0,entered=false;
  let preference=-1,duel=false,automatic=null,timeout,party=false;
  const status=onlineMenu(info=>connect(info.host,info.mode==='1v1',info),admin.enabled,social);
  const sides=[...document.querySelectorAll('[data-side]')];
  sides.forEach((btn,i)=>btn.onclick=()=>{
    preference=i-1;
    for (const other of sides) other.setAttribute('aria-pressed',String(other===btn));
  });
  const library=import('./rooms.js?v=4f409344160e');
  async function share(button) {
    if(!room||automatic) return;
    const link=(await library).invitation(room.code,duel,party,size);
    try {await navigator.clipboard.writeText(link);button.textContent='Copied';}
    catch {button.textContent='Share the code';}
    setTimeout(()=>button.textContent='Copy link',2200);
  }
  function clear() {
    session++;clearTimeout(timeout);
    party=false;automatic=null;status('idle');
    el('partyAdmin').hidden=true;el('ruleBanner').hidden=true;
    el('privacy').hidden=false;
    room?.close();room=null;
    el('roomDetails').hidden=true;
    if(location.hash.startsWith('#room=')) history.replaceState(null,'',location.pathname+location.search);
    if(entered) {entered=false;onLeave();}
    else if(duel) useMap(mapId);
  }
  function open(code='') {
    el('roomError').textContent='';
    el('roomCode').value=code;el('guestName').value=profile().name;
    duel=new URLSearchParams(location.hash.slice(1)).get('mode')==='duel';
    size=duel?1:Number(new URLSearchParams(location.hash.slice(1)).get('size'))||5;
    party=new URLSearchParams(location.hash.slice(1)).get('party')==='1';
    el('ruleBanner').hidden=!party;
    el('ruleBanner').textContent='Party room · The host can change flight, aim, jumps and visual effects.';
    el('guestSide').hidden=duel;
    el('roomTitle').textContent=duel?'Join 1v1':'Join room';
    el('findRoom').hidden=false;el('waiting').hidden=true;
    if(!modal.open) modal.showModal();
  }
  async function connect(host,one=false,info=null,n=5) {
    if (room) return;
    automatic=info;
    if(info) party=!!info.party;
    else if(host) party=admin.enabled()&&el('hostParty').checked;
    el('partyAdmin').hidden=!host||!party||!admin.enabled();
    if(host||info){duel=one;size=one?1:info?Number(info.mode[0]):n;}
    if(!info) status('game');
    const id=++session;
    const {connectRoom,validCode}=await library;
    if(id!==session) return;
    const code=info?.code||el('roomCode').value;
    if(!host&&!validCode(code)) {status('idle');el('roomError').textContent='Check the 16-character code.';return;}
    if(!modal.open) modal.showModal();
    el('roomError').textContent='';el('roomTitle').textContent=host?(duel?'Your duel':'Your room'):'Joining room';
    el('findRoom').hidden=true;el('waiting').hidden=false;
    el('roomMap').textContent='';el('people').replaceChildren();
    el('startRoom').hidden=!host||!!info;el('invite').hidden=!host||!!info;
    el('privacy').hidden=!!info;el('roomFriends').hidden=!!info;
    if(info) el('roomTitle').textContent='Online only · '+info.mode;
    el('duelInfo').hidden=!duel;
    el('startRoom').disabled=duel;
    const player={...profile(),duel,size};
    if(info) {player.name=info.name;player.team=-1;}
    else if(!host) {player.name=el('guestName').value;player.team=preference;}
    function fail(reason) {
      if(id!==session) return;
      clear();
      if(host||info) {modal.close();el('error').textContent=reason;}
      else {open(code);el('guestName').value=player.name;el('roomError').textContent=reason;}
    }
    try {
      if(info) timeout=setTimeout(()=>fail('Match could not fill. Please queue again.'),32000);
      room=connectRoom({host,code,profile:player,fail,publicGame:!!info,party,settings:admin.effects(),
        botLevel:host&&!duel&&!info?difficulty():undefined,
        status:message=>{el('roomStatus').textContent=message;},
        roster:r=>{
          if(info&&(!!r.duel)!==duel) return fail('Unexpected room mode.');
          if(info&&!!r.party!==!!info.party) return fail('Unexpected queue rules.');
          party=!!r.party;el('ruleBanner').hidden=!party;
          el('ruleBanner').textContent='Party room · '+describe(r.party)+' · The host can change effects.';
          duel=r.duel===true;size=r.size;
          if(info&&size!==Number(info.mode[0]))return fail('Unexpected room capacity.');
          el('roomTitle').textContent=(host?'Hosting ':'Joining ')+size+'v'+size;
          el('duelInfo').hidden=!duel;
          const bots=!duel&&!info&&r.botLevel&&r.players.length<size*2?
            ' · '+difficulties[botLevel(r.botLevel)].label+' bots':'';
          el('roomMap').textContent=maps[r.arena].name+' · '+r.players.length+' / '+(size*2)+' players'+bots;
          el('startRoom').disabled=duel&&r.players.length!==2;
          el('startRoom').textContent=duel?(r.players.length===2?'Start duel':'Waiting for opponent'):'Start match';
          if(info&&host&&r.players.length===size*2) {
            queueMicrotask(()=>{if(id===session) room?.start();});
          }
          if(!host) {
            el('roomTitle').textContent='Room joined';
            el('roomStatus').textContent='Waiting for the host to start…';
          }
          const rows=r.players.map(a=>{
            const li=document.createElement('li');
            const tag=document.createElement('b');
            tag.className=a.team?'t1':'t0';tag.textContent=duel?(a.team?'CYAN':'ORANGE'):(a.team?'DEFEND':'ATTACK');
            li.textContent=a.name+(a.id===r.me?' (you)':'');li.append(tag);
            return li;
          });
          el('people').replaceChildren(...rows);
        },
        match:state=>{
          if(id!==session) return;
          if(info&&state.room&&(state.board.some(p=>p.bot)||!!state.duel!==duel)) return fail('This queue requires a full human roster.');
          if(info&&state.room&&!!state.party!==!!info.party) return fail('Unexpected queue rules.');
          if(state.room){duel=state.duel===true;party=!!state.party;}
          if(!entered) {
            entered=true;clearTimeout(timeout);status('game');modal.close();
            onStart(room.send,host&&!info,host&&party);
            el('roomDetails').hidden=!!info;
            el('inGameCode').textContent='Room '+room.code;
          }
          play(state);
        }});
      if(info&&host) info.ready(room.code);
      el('codeText').textContent=info?'':room.code;
    } catch {fail('Room unavailable. Try again in a WebRTC-enabled browser.');}
  }
  function exit() {clear();modal.close();}
  modal.oncancel=e=>{e.preventDefault();exit();};
  el('exitRoom').onclick=exit;
  el('copyLink').onclick=()=>share(el('copyLink'));
  el('copyAgain').onclick=()=>share(el('copyAgain'));
  el('startRoom').onclick=()=>room?.start();
  el('duelRoom').onclick=()=>connect(true,true);
  el('hostRoom').onclick=()=>connect(true,false,null,+el('roomSize').value);
  const current=()=>room&&!automatic?{code:room.code,size,party}:null;
  function leaveFirst(){
    if(playing())leave();
    else if(room||modal.open)exit();
  }
  social?.bind({current,busy:()=>playing()||!!room,
    async host(n){leaveFirst();await connect(true,n===1,null,n);return current();},
    join(invite){
      leaveFirst();open(invite.code);
      size=invite.size;duel=size===1;party=invite.party;
      el('guestSide').hidden=duel;
      el('roomTitle').textContent='Join '+size+'v'+size;
      el('ruleBanner').hidden=!party;
    }
  });
  el('joinRoom').onclick=()=>open();
  el('findRoom').onsubmit=e=>{e.preventDefault();connect(false);};
  window.addEventListener('pagehide',()=>room?.close());
  library.then(({inviteCode,validCode})=>{
    const code=inviteCode();
    if (validCode(code)&&!modal.open) open(code);
  });
  el('partyAdmin').onclick=()=>admin.open(true,true);
  clear.configure=settings=>room?.configure(settings);
  clear.status=status;
  return clear;
}
