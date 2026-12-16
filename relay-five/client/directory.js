import {passbook,publicEndpoint} from './relay.js?v=c438df4c29fa';
import {validTag,stats} from './career.js?v=c438df4c29fa';
import {validCode} from './codes.js?v=c438df4c29fa';

// Presence contains a session public key, queue state and a pseudonymous
// profile. Room codes are exchanged separately in encrypted packets.
const tags=['Altair','Nova','Vega','Comet','Lyra','Rift','Sol','Orbit','Echo','Iris','Zen','Luna'];
export function alias(id) {
  let seed=0;
  for(const c of id) seed=(seed*31+c.charCodeAt(0))>>>0;
  return tags[seed%tags.length]+'-'+(100+Math.floor(seed/17)%900);
}
const modes=[1,2,3,4,5].flatMap(n=>[n+'v'+n,'p'+n+'v'+n]);
export const isQueued=mode=>modes.includes(mode);
export const required=mode=>isQueued(mode)?Number(mode.at(-1))*2:10;
const validId=id=>typeof id==='string'&&/^B[\w+/]{86}=$/.test(id);
const byTicket=(a,b)=>a.joined-b.joined||(a.id<b.id?-1:a.id>b.id?1:0);
export function nextGroup(players,mode) {
  if(!modes.includes(mode)) return [];
  const batch=players.filter(p=>p.mode===mode).sort(byTicket).slice(0,required(mode));
  if(batch.length!==required(mode))return [];
  // Party queues favor a participant who opened the game panel. Take the
  // earliest eligible group first, then choose its host deterministically.
  if(mode.startsWith('p')) batch.sort((a,b)=>Number(!!b.lead)-Number(!!a.lead)||byTicket(a,b));
  return batch;
}
export function directory({draw,match,social,channel='v8',Socket=WebSocket,now=Date.now}) {
  const others=new Map();
  let book,me,ws,connected=false,stopped=false,retry,timer,lastSent=0;
  let opening=0,generation=0,offline=false;
  let forming,signature='',stable=0,attempt=0,reading=false,lastReply=0,pendingHello=false;
  const roster=()=>[me,...others.values()];
  function render(){
    draw({connected,mode:me?.mode,players:connected?roster():[],id:me?.id,since:me?.joined});
  }
  function send(packet){
    if(connected&&ws.readyState===1&&ws.bufferedAmount<16384)
      ws.send(new TextEncoder().encode(JSON.stringify(packet)));
  }
  function announce(hello=false) {
    if(!connected) return;
    lastSent=now();pendingHello=false;
    send({...me,hello,card:social?.profile()});
  }
  function state(mode,lead=false) {
    if(!me||stopped) return;
    forming=null;signature='';attempt++;
    me.mode=mode;
    me.lead=mode.startsWith('p')&&lead===true;
    me.joined=modes.includes(mode)?now():0;
    announce();render();
  }
  function begin(mode,code,group) {
    const host=!!group;
    const stamp=me.joined;
    state('link');
    const tag=attempt;
    if(host) forming={packets:[],at:0};
    match({host,mode:mode.replace(/^p/,''),party:mode.startsWith('p'),code,name:alias(social?.profile().tag||me.id),ready:async invite=>{
      if(tag!==attempt||!host||!forming) return;
      try {
        const packets=await Promise.all(group.slice(1).map(async p=>({
          id:me.id,to:p.id,payload:await book.wrap(p.id,{code:invite,mode,stamp:p.joined,leader:stamp})
        })));
        if(tag!==attempt||!forming) return;
        forming.packets=packets;
        for(const packet of packets) send(packet);
        forming.at=now();
      } catch { /* A stale or invalid member expires with the connection timer. */ }
    }});
  }
  async function receive(data) {
    if(stopped||!connected||!(data instanceof ArrayBuffer)||data.byteLength>820) return;
    let p;
    try {p=JSON.parse(new TextDecoder().decode(data));} catch {return;}
    if(!validId(p?.id)||p.id===me.id) return;
    if(p.direct===true){
      if(p.to!==me.id||typeof p.payload!=='string'||p.payload.length>540)return;
      const sender=others.get(p.id);
      if(!sender||!social)return;
      try{social.message(sender,await book.read(p.id,p.payload));}catch{}
      return;
    }
    if(p.to) {
      if(p.to!==me.id||reading||!modes.includes(me.mode)||!others.has(p.id)||
         typeof p.payload!=='string'||p.payload.length>400) return;
      const tag=attempt;
      reading=true;
      try {
        const ticket=await book.read(p.id,p.payload);
        if(connected&&tag===attempt&&ticket.mode===me.mode&&ticket.stamp===me.joined&&
            typeof ticket.code==='string'&&validCode(ticket.code)) begin(me.mode,ticket.code);
      } catch { /* Ignore packets that are not decryptable by this guest. */ }
      finally {reading=false;}
      return;
    }
    if(p.mode==='bye'){others.delete(p.id);render();return;}
    if(![...modes,'link','game','idle'].includes(p.mode)||!Number.isSafeInteger(p.joined)||
        p.joined<0||(!others.has(p.id)&&others.size>=499)) return;
    const card=validTag(p.card?.tag)?{tag:p.card.tag,...stats(p.card)}:null;
    others.set(p.id,{id:p.id,card,mode:p.mode,lead:p.lead===true,joined:p.joined,seen:now()});
    if(p.card)render();
    // Coalesce bursts of arrivals, but remember the final one. A new tab
    // cannot see the response that was broadcast before it connected.
    if(p.hello===true){
      pendingHello=true;
      if(now()-lastReply>=700){lastReply=now();announce();}
    }
  }
  function step() {
    if(!connected){
      if(opening&&now()-opening>12000)resume();
      return;
    }
    const time=now(),waiting=modes.includes(me.mode);
    for(const [id,p] of others) if(time-p.seen>(modes.includes(p.mode)?12000:25000)) others.delete(id);
    if(pendingHello&&time-lastReply>=700){lastReply=time;announce();}
    else if(time-lastSent>=(waiting?2500:8000)) announce();
    if(forming&&time-forming.at>=2300) {
      for(const p of forming.packets) if(others.get(p.to)?.mode!=='link') send(p);
      forming.at=time;
    }
    if(waiting) {
      const group=nextGroup(roster(),me.mode);
      const key=group.map(p=>p.id+p.joined).join('.');
      if(signature!==key) {signature=key;stable=time;}
      // A stable shared order elects one browser. No bots or auto-fill on timeout.
      if(group[0]===me&&time-stable>=1700) begin(me.mode,null,group);
    }
    render();
  }
  function open(){
    if(stopped||offline) return;
    const epoch=++generation;
    opening=now();clearTimeout(retry);
    const reconnect=()=>{
      if(epoch!==generation||stopped)return;
      opening=0;connected=false;others.clear();signature='';render();
      if(!stopped) retry=setTimeout(open,5000);
    };
    try {ws=new Socket(publicEndpoint(channel));} catch {reconnect();return;}
    const socket=ws;
    socket.binaryType='arraybuffer';
    socket.onopen=()=>{
      if(epoch!==generation||stopped)return socket.close();
      opening=0;connected=true;announce(true);render();
    };
    socket.onmessage=e=>{if(epoch===generation)receive(e.data);};
    socket.onclose=reconnect;
    socket.onerror=()=>socket.close();
  }
  function suspend(){
    if(stopped)return;
    // A sleeping Wi-Fi socket can still report OPEN. Invalidate its callbacks
    // before closing so they cannot overwrite the replacement connection.
    generation++;offline=true;clearTimeout(retry);
    connected=false;opening=0;others.clear();signature='';
    ws?.close();render();
  }
  // Preserve the queue ticket and session key when a device comes back online.
  function resume(){
    offline=false;
    if(stopped||!me)return;
    if(connected&&ws?.readyState===1&&ws.bufferedAmount<16384){
      step();announce(true);return;
    }
    generation++;ws?.close();connected=false;
    open();
  }
  passbook().then(b=>{
    if(stopped) return;
    book=b;me={id:b.id,mode:'idle',joined:0};
    open();timer=setInterval(step,600);
  }).catch(()=>render());
  render();
  async function direct(to,value){
    if(!connected||!others.has(to))return false;
    try{
      const payload=await book.wrap(to,value);
      if(!connected||ws.bufferedAmount>=16384)return false;
      send({id:me.id,to,payload,direct:true});return true;
    }catch{return false;}
  }
  return {state,step,direct,announce,resume,suspend,close(){
    stopped=true;attempt++;
    if(connected) send({id:me.id,mode:'bye'});
    clearTimeout(retry);clearInterval(timer);ws?.close();connected=false;
  }};
}
