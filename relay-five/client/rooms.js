import {validCode,cleanCode} from './codes.js?v=4f409344160e';
export {validCode};
import {backup,route} from './relay.js?v=4f409344160e';
import {Room,VERSION} from '../server/room.js?v=4f409344160e';
import {maps} from '../shared/arena.js?v=4f409344160e';
import {catalog} from '../shared/equipment.js?v=4f409344160e';

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const token=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>alphabet[v%32]).join('');
const prefix='relay5-v'+VERSION+'-';
export const inviteCode=()=>cleanCode(new URLSearchParams(location.hash.slice(1)).get('room'));
export const invitation=(code,duel=false,party=false,size=5)=>location.href.split('#')[0]+'#room='+code+(duel?'&mode=duel':'')+(party?'&party=1':'')+(!duel&&size!==5?'&size='+size:'');

// Browser hosts are untrusted. Keep markup, arbitrary keys and excessive payloads
// out of the HUD. Local and remote transports use the same data contract.
function safeTree(v,depth=0) {
  if (depth>9) return false;
  if(typeof v==='string') return v.length<=80&&!/[<>&"'\x00-\x1f]/.test(v);
  if(v===null||typeof v==='boolean') return true;
  if(typeof v==='number') return Number.isFinite(v)&&Math.abs(v)<1e10;
  if(typeof v!=='object') return false;
  if(Array.isArray(v)) return v.length<=160&&v.every(x=>safeTree(x,depth+1));
  return Object.keys(v).every(k=>/^[a-zA-Z][a-zA-Z0-9]*$/.test(k)&&
    k!=='constructor'&&k!=='prototype'&&safeTree(v[k],depth+1));
}
export function fromHost(m) {
  if (!m||typeof m!=='object'||!safeTree(m)) return false;
  if (Number.isSafeInteger(m.ping)||typeof m.notice==='string'||m.type==='full'||m.type==='end') return true;
  if (!Object.hasOwn(maps,m.arena)) return false;
  const named=p=>p&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=14&&
    (p.team===0||p.team===1)&&Number.isInteger(p.id)&&p.id>=0&&p.id<10;
  const size=m.size??(m.duel?1:5);
  if(![1,2,3,4,5].includes(size)||!!m.duel!==(size===1))return false;
  if(m.type==='roster') return Array.isArray(m.players)&&m.players.length<=(size*2)&&m.players.every(named);
  if(![0,1].includes(m.me?.squad)||!Number.isSafeInteger(m.series))return false;
  if(m.result){
    const {score,winner}=m.result;
    if(m.number!==14||m.phase!=='over'||!Array.isArray(score)||score.length!==2||
       !score.every(n=>Number.isInteger(n)&&n>=0)||score[0]+score[1]>14||
       winner!==(score[0]===score[1]?null:score[0]>score[1]?0:1))return false;
  }
  const pose=p=>p&&[p.x,p.y,p.z,p.yaw,p.pitch,p.height,p.travel].every(Number.isFinite);
  const valid=p=>named(p)&&pose(p)&&Array.isArray(p.inv)&&p.inv.length===6&&p.inv[p.slot]&&
    p.inv.every(a=>!a||Object.hasOwn(catalog,a.id))&&Array.isArray(p.util)&&
    p.util.every(id=>Object.hasOwn(catalog,id))&&typeof p.name==='string';
  return m.room===true&&Number.isSafeInteger(m.tick)&&valid(m.me)&&(!m.watch||valid(m.watch))
    &&['players','board','events','radar','fields','feed','projectiles','drops','score'].every(k=>Array.isArray(m[k]))
    &&m.board.length===(size*2)&&m.board.every(p=>named(p)&&typeof p.bot==='boolean')&&m.score.length===2
    &&m.players.length<=10&&m.players.every(p=>pose(p)&&Object.hasOwn(catalog,p.gun))
    &&m.drops.every(p=>p?.held&&Object.hasOwn(catalog,p.held.id))
    &&m.events.every(e=>e&&typeof e.type==='string')
    &&m.feed.every(e=>e&&typeof e.from==='string'&&typeof e.to==='string')
    &&m.radar.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z))
    &&m.fields.every(Boolean)&&m.projectiles.every(Boolean);
}

// Only the multiplayer screen loads the pinned MIT-licensed signaling client.
let loaded;
function library() {
  if (!loaded) loaded=new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.src=new URL('../vendor/peerjs.min.js?v=4f409344160e',import.meta.url).href;
    el.onload=()=>window.Peer?resolve(window.Peer):reject(Error('WebRTC unavailable'));
    el.onerror=()=>reject(Error('Peer library unavailable'));
    document.head.append(el);
  });
  return loaded;
}

function rtcPort(conn) {
  const port={
    send:m=>{
      // Never accumulate stale world frames behind a congested connection.
      if (conn.open&&(!m.room||conn.dataChannel?.bufferedAmount<192000)) conn.send(m);
    },
    close:()=>conn.close()
  };
  conn.on('data',m=>port.receive?.(m));
  conn.on('close',()=>port.closed?.());
  conn.on('error',()=>port.closed?.());
  return port;
}
// Same-browser tabs can play on an isolated local channel even without signaling.
function tabPort(code,id,host) {
  const bus=new BroadcastChannel(prefix+code+'-'+id);
  const port={send:data=>bus.postMessage({host,data}),close:()=>{
    bus.postMessage({host,bye:true});bus.close();
  }};
  bus.onmessage=({data:m})=>{
    if(!m||m.host===host) return;
    if(m.bye) port.closed?.();
    else port.receive?.(m.data);
  };
  return port;
}

export function connectRoom({host,code,profile,status,roster,match,fail,publicGame=false,party=false,settings={},botLevel}) {
  code=host?token(16):cleanCode(code);
  if(!validCode(code)) throw Error('Enter the 16-character room code.');
  const sim=host?new Room(profile.arena,profile.duel===true,publicGame,party,profile.size,botLevel):null;
  const peers=new Map();
  const local=!publicGame&&typeof BroadcastChannel==='function'?new BroadcastChannel(prefix+code):null;
  let peer,closed=false,upstream,clock,discovery,iceTimer,lastHost=performance.now();
  let online=false,linked=false,started=false,answered=false;
  let relay,relayTimer,relayOnline=false;
  const readyText='Online · send a friend your invite link';
  const roomName=prefix+code;
  const connectionError='Found the room, but neither connection worked. Rejoin or try another network.';
  const key=token(20);
  function close() {
    if (closed) return;
    closed=true;
    clearInterval(clock);clearInterval(heartbeat);clearTimeout(discovery);clearTimeout(iceTimer);
    local?.close();clearTimeout(relayTimer);
    for(const p of peers.values()) {p.send({type:'end'});p.close();}
    peers.clear();
    upstream?.close();
    peer?.destroy();relay?.close();
  }
  function stop(reason) {
    if (closed) return;
    close();fail(reason);
  }
  function deliver(m) {
    if (closed) return;
    if (m.type==='end') return stop('The host ended the match.');
    if (m.type==='full') return stop('Room full. All seats are occupied.');
    if (m.type==='roster') roster(m);
    else if (m.ping) send({type:'pong',nonce:m.ping});
    else {started=true;match(m);}
  }
  function send(m) {
    if (closed) return;
    if (host) sim.receive('host',m);
    else upstream?.send(m);
  }
  function attach(id,port) {
    if ((online||relayOnline)&&!closed) hostStatus();
    if (closed||!host||peers.has(id)||peers.size>=18) {port.close();return;}
    peers.set(id,port);
    let joined=false,quota=0,windowStart=performance.now();
    port.last=windowStart;
    port.closed=()=>{
      if(closed||peers.get(id)!==port) return;
      peers.delete(id);sim.remove(id);port.close();
      if(sim.ended) stop(publicGame?'A player disconnected. Queue again to start a new match.':'Your opponent left the duel. Host a new 1v1 to play again.');
    };
    port.receive=m=>{
      if(closed||peers.get(id)!==port||!m||typeof m!=='object') return;
      const now=performance.now();
      if(now-windowStart>=1000) {windowStart=now;quota=0;}
      if(++quota>180) return port.closed();
      port.last=now;
      if(m.type==='bye') return port.closed();
      if(!joined&&m.type==='join'&&m.version===VERSION&&typeof m.name==='string') {
        joined=sim.add(id,m,data=>port.send(data));
        if(!joined) {port.send({type:'full'});setTimeout(port.closed,400);}
      } else if(joined) sim.receive(id,m);
    };
  }
  function enter(port) {
    if (closed||upstream) {port.close();return;}
    clearTimeout(discovery);
    upstream=port;clearTimeout(relayTimer);
    if(port.via!=='relay') relay?.close();
    else peer?.destroy();
    status('Connected · joining the roster…',true);
    port.closed=()=>stop('Lost connection to the host.');
    port.receive=m=>{
      if (closed) return;
      lastHost=performance.now();
      if(m?.type==='alive') return;
      if(!fromHost(m)) return stop('Incompatible room data. Refresh both players.');
      linked=true;clearTimeout(iceTimer);
      deliver(m);
      if(m.type==='roster'&&port.via==='relay') status('Joined via encrypted relay · waiting for the host…',true);
    };
    port.send({...profile,type:'join',version:VERSION});
  }
  const heartbeat=setInterval(()=>{
    if(host) {
      for(const p of peers.values()) {
        if (performance.now()-p.last>18000) p.closed();
        else p.send({type:'alive'});
      }
    } else if (linked) {
      if (performance.now()-lastHost>18000) stop('The host stopped responding.');
      else send({type:'alive'});
    }
  },2500);
  function hostStatus() {
    if(closed) return;
    if(publicGame) status(relayOnline?'Match found · connecting players…':'Opening match…',relayOnline);
    else if(online) status(readyText,true);
    else if(relayOnline) status('Online via encrypted relay · share your invite link',true);
    else status('Same browser only · connecting to online services…',false);
  }
  function fallback() {
    if(closed||upstream||relay) return;
    if(!host) status('Trying an encrypted relay…',false);
    relay=backup({room:roomName,host,id:key,
      ready() {
        relayOnline=true;
        if(host) hostStatus();
        else if(!upstream) status('Relay connected · finding the host…',false);
      },
      accept(id,port) {
        if(host) attach(id,port);
        else enter(port);
      },
      unavailable(){
        relayOnline=false;
        if(closed) return;
        if(host) {
          hostStatus();
          relay=null;
          relayTimer=setTimeout(fallback,15000);
        } else if(!upstream) status('Relay unavailable · waiting for a direct connection…',false);
      }
    });
  }
  function offline() {
    if (closed||upstream) return;
    online=false;
    if(host) hostStatus();
    else fallback();
  }
  // Report signaling and peer connectivity separately. A successful connection
  // to the lobby service does not mean WebRTC has a usable network path yet.
  function watch(conn) {
    const rtc=conn.peerConnection;
    if(!rtc) return;
    function check() {
      if(closed||linked||conn.open) return;
      if(!host&&!upstream&&rtc.remoteDescription&&!answered) {
        answered=true;
        if(!relay) status('Host found · connecting directly…',false);
      }
      if(rtc.connectionState==='failed'||rtc.iceConnectionState==='failed') {
        if(!host) fallback();
        else hostStatus();
      }
    }
    rtc.addEventListener('signalingstatechange',check);
    rtc.addEventListener('connectionstatechange',check);
    check();
  }
  async function signal() {
    try {
      const [Peer,roomId]=await Promise.all([library(),route('signal',roomName)]);
      if(closed||upstream) return;
      peer=new Peer(prefix+(host?roomId:key),{secure:true,debug:0});
      peer.on('call',call=>call.close());
      peer.on('open',()=>{
        if(closed) return;
        online=true;
        if(host) status(readyText,true);
        else {
          if(upstream) return;
          status('Online · contacting the host…',false);
          const conn=peer.connect(prefix+roomId,{serialization:'json',reliable:true});
          watch(conn);
          conn.on('open',()=>enter(rtcPort(conn)));
          conn.on('error',()=>{if(!linked&&!upstream) fallback();});
        }
      });
      peer.on('connection',conn=>{
        if(!host||conn.serialization!=='json') return conn.close();
        watch(conn);
        if(online) status('Online · connecting a new player…',true);
        const reset=()=>{if(!closed&&online) status(readyText,true);};
        const expiry=setTimeout(()=>{if(!conn.open) {conn.close();reset();}},25000);
        conn.on('error',reset);
        const ready=()=>{clearTimeout(expiry);attach(conn.peer,rtcPort(conn));};
        if(conn.open) ready();
        else conn.on('open',ready);
      });
      peer.on('error',err=>{
        if(closed) return;
        if (err.type==='unavailable-id') return stop('Code unavailable. Create another room.');
        if(err.type==='peer-unavailable'&&!host&&!upstream)
          return fallback();
        if(!online||(!host&&!linked&&!upstream)) offline();
      });
      peer.on('disconnected',()=>{
        if(closed) return;
        online=false;
        if(host) {
          hostStatus();
          setTimeout(()=>{if(!closed&&peer.disconnected&&!peer.destroyed) peer.reconnect();},2400);
        }
      });
    } catch {offline();}
  }
  if(host) {
    sim.add('host',profile,deliver);
    if(party) sim.configure(settings);
    if(local) local.onmessage=({data})=>{
      if(data?.type!=='seek'||!/^[A-Z2-9]{20}$/.test(data.id)||peers.has(data.id)) return;
      attach(data.id,tabPort(code,data.id,true));
      local.postMessage({type:'here',id:data.id});
    };
    status('Opening online room…',false);
    iceTimer=setTimeout(()=>{if(!online&&!closed) offline();},12000);
    fallback();if(!publicGame) signal();
  } else {
    status('Finding the host…',false);
    if(local) {
      local.onmessage=({data})=>{
        if(data?.type==='here'&&data.id===key&&!upstream) enter(tabPort(code,key,false));
      };
      local.postMessage({type:'seek',id:key});
    }
    if(publicGame) fallback();
    else {
      discovery=setTimeout(signal,360);
      relayTimer=setTimeout(fallback,4500);
    }
    iceTimer=setTimeout(()=>stop(answered?connectionError:'Room unreachable. Check the code and keep the host tab open.'),22000);
  }
  function start() {
    if(!host||closed||started) return;
    sim.start();
    if(!sim.started) return;
    let last=performance.now(),acc=0;
    clock=setInterval(()=>{
      const now=performance.now();
      acc+=Math.min(140,now-last);last=now;
      while(acc>=1000/60) {sim.step();acc-=1000/60;}
    },6);
  }
  return {code,host,send,start,close,configure:options=>!closed&&host&&sim.configure(options)};
}
