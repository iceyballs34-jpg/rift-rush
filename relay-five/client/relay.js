// Private invitation rooms. The game sends ciphertext only to the public router.
// Different derivations keep routing names separate from encryption material.
const encoder=new TextEncoder(), decoder=new TextDecoder();
const bytes=s=>encoder.encode(s);
const hash=s=>crypto.subtle.digest('SHA-256',bytes(s));
export async function route(label,room) {
  const digest=await hash('r5/'+label+'/'+room);
  return Array.from(new Uint8Array(digest,0,16),v=>v.toString(16).padStart(2,'0')).join('');
}
const url=id=>'wss://router.metapage.io/relay-five-'+id;
async function openLink(room,handlers,Socket=WebSocket) {
  const path=await route('relay',room);
  const ws=new Socket(url(path));
  let ending=false;
  ws.binaryType='arraybuffer';
  ws.onopen=()=>handlers.open();
  ws.onmessage=({data})=>{if(!ending&&data instanceof ArrayBuffer&&data.byteLength<=1024) handlers.packet(data);};
  ws.onclose=e=>{if(!ending) handlers.end(e.code);};
  return {send:data=>{if(!ending&&ws.readyState===1) ws.send(data);},close(){ending=true;ws.close();}};
}

const curve={name:'ECDH',namedCurve:'P-256'};
const aes=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
const key64=raw=>btoa(String.fromCharCode(...new Uint8Array(raw)));
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function seal(key,plain) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain);
  const out=new Uint8Array(12+cipher.byteLength);
  out.set(iv);out.set(new Uint8Array(cipher),12);
  return out;
}
async function unseal(key,buffer) {
  const iv=buffer.slice(0,12);
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,buffer.slice(12)));
}
async function identity() {
  const pair=await crypto.subtle.generateKey(curve,false,['deriveBits']);
  const pub=key64(await crypto.subtle.exportKey('raw',pair.publicKey));
  return {pub,privateKey:pair.privateKey};
}
async function transform(data,stream) {
  const reader=new Blob([data]).stream().pipeThrough(stream).getReader();
  const chunks=[];
  let size=0;
  while(true) {
    const {done,value}=await reader.read();
    if(done) break;
    if((size+=value.length)>64000) {await reader.cancel();throw Error('Frame overflow');}
    chunks.push(value);
  }
  const out=new Uint8Array(size);
  let offset=0;
  for(const chunk of chunks) {out.set(chunk,offset);offset+=chunk.length;}
  return out;
}

// Each guest's world view travels on a distinct channel. Ordered promise queues
// prevent asynchronous crypto and compression from reordering player inputs.
async function stream(room,host,own,remote,Socket,ready,ended) {
  const publicKey=await crypto.subtle.importKey('raw',un64(remote),curve,false,[]);
  const secret=key64(await crypto.subtle.deriveBits({name:'ECDH',public:publicKey},own.privateKey,256));
  const material=room+'/'+secret;
  const [path,world,inputs]=await Promise.all([route('stream',material),
    hash('world/'+material).then(aes),hash('inputs/'+material).then(aes)]);
  const ws=new Socket(url(path));
  ws.binaryType='arraybuffer';
  let closed=false,seq=0,last=0,writing=Promise.resolve(),reading=Promise.resolve();
  let outbound=0,inbound=0;
  function finish() {
    if(closed) return;
    closed=true;
    ws.close();
    ended();
    port.closed?.();
  }
  const port={via:'relay',close(){
    if(!host&&!closed) port.send({type:'bye'});
    writing.finally(finish);
  },send(m) {
    if (closed||ws.readyState!==1) return;
    if(m.room&&m.tick>0&&(ws.bufferedAmount>96000||outbound>4)) return;
    if(++outbound>64) return finish();
    const data=bytes(JSON.stringify([++seq,m]));
    writing=writing.then(async()=>{
      if(closed) return;
      const compress=data.length>1600&&typeof CompressionStream==='function';
      const payload=compress?await transform(data,new CompressionStream('deflate')):data;
      const packet=new Uint8Array(payload.length+1);
      packet[0]=compress?1:0;packet.set(payload,1);
      const encrypted=await seal(host?world:inputs,packet);
      if(!closed&&ws.readyState===1) ws.send(encrypted);
      outbound--;
    }).catch(finish);
  }};
  ws.onopen=()=>ready(port);
  ws.onclose=finish;
  ws.onmessage=({data})=>{
    if(closed||!(data instanceof ArrayBuffer)||data.byteLength>(host?2048:65000)) return;
    if(++inbound>128) return finish();
    reading=reading.then(async()=>{
      if(closed) return;
      const packet=await unseal(host?inputs:world,data);
      if(host&&packet[0]!==0) throw Error('Invalid input encoding');
      const plain=packet[0]?await transform(packet.subarray(1),new DecompressionStream('deflate')):packet.subarray(1);
      const [n,m]=JSON.parse(decoder.decode(plain));
      if(!closed&&Number.isSafeInteger(n)&&n>last) {last=n;port.receive?.(m);}
    }).catch(()=>{}).finally(()=>inbound--);
  };
  return port;
}

// Discovery envelopes contain ephemeral public keys and a connection nonce.
// Open the host side before answering so the guest's first join cannot be lost.
export function backup({room,host,id,ready,accept,unavailable},Socket=WebSocket) {
  let stopped=false,link,retry,opening=false,secret,guest;
  const pending=new Map(),streams=new Set();
  function close(){
    if(stopped) return;
    stopped=true;clearInterval(retry);link?.close();
    for(const p of streams) p.close();
    streams.clear();pending.clear();
  }
  function fail(){
    if(stopped) return;
    close();unavailable();
  }
  async function announce(data) {
    const packet=await seal(secret,bytes(JSON.stringify(data)));
    if(!stopped) link.send(packet);
  }
  function listen() {
    if(stopped) return;
    if(host) retry=setInterval(()=>link.send('ping'),25000);
    ready();
    if(!host) {
      const seek=()=>{if(!opening) announce({id,pub:guest.pub}).catch(fail);};
      retry=setInterval(seek,1800);seek();
    }
  }
  async function packet(data) {
    if(stopped||opening) return;
    const msg=JSON.parse(decoder.decode(await unseal(secret,data)));
    if(stopped||!msg||typeof msg.pub!=='string'||msg.pub.length!==88||
      typeof msg.id!=='string'||!/^[A-Z2-9]{20}$/.test(msg.id)) return;
    if(host) {
      if(msg.answer) return;
      if(pending.has(msg.id)){
        const existing=pending.get(msg.id);
        if(existing?.for===msg.pub) await announce(existing);
        return;
      }
      if(pending.size>=14) return;
      pending.set(msg.id,null);
      let port;
      try{
        const me=await identity();
        port=await stream(room,true,me,msg.pub,Socket,p=>{
          if(stopped) return p.close();
          const response={id:msg.id,answer:true,pub:me.pub,for:msg.pub};
          pending.set(msg.id,response);
          accept('relay-'+msg.id,p);
          announce(response).catch(()=>p.close());
        },()=>{pending.delete(msg.id);streams.delete(port);});
        if(stopped) port.close();
        else streams.add(port);
      } catch {pending.delete(msg.id);}
    } else if(!opening&&msg.answer===true&&msg.id===id&&msg.for===guest.pub) {
      opening=true;
      clearInterval(retry);
      link.close();
      const port=await stream(room,false,guest,msg.pub,Socket,p=>{
        if(stopped) return p.close();
        accept('host',p);
      },fail).catch(fail);
      if(port) {if(stopped) port.close();else streams.add(port);}
    }
  }
  (async()=>{
    secret=await aes(await hash('discovery/'+room));
    if(!host) guest=await identity();
    if(stopped) return;
    link=await openLink(room,{open:listen,packet:data=>packet(data).catch(()=>{}),end:fail},Socket);
    if(stopped) link.close();
  })().catch(fail);
  return {close};
}

// Public discovery uses ephemeral aliases. Only the intended queue members
// can read the random room code sent over the shared presence channel.
export async function passbook() {
  const own=await identity();
  async function pair(remote) {
    const pub=await crypto.subtle.importKey('raw',un64(remote),curve,false,[]);
    const bits=await crypto.subtle.deriveBits({name:'ECDH',public:pub},own.privateKey,256);
    return aes(await hash('r5/offer/'+key64(bits)));
  }
  return {
    id:own.pub,
    wrap:async (id,value)=>key64(await seal(await pair(id),bytes(JSON.stringify(value)))),
    read:async (id,cipher)=>JSON.parse(decoder.decode(await unseal(await pair(id),un64(cipher).buffer)))
  };
}
export const publicEndpoint=channel=>url('online-'+channel);
