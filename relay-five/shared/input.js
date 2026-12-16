import {clamp,angle} from './arena.js?v=4f409344160e';
export const neutral=p=>({yaw:p.yaw,pitch:p.pitch,forward:0,right:0,walk:false,duck:false,jump:false,
  fire:false,use:false,slot:0,action:''});
const actions=new Set(['swap','inspect','zoom','reload','drop','pickup']);
// Only intents cross the trust boundary. No client delta time, position or hit claim.
export function sanitize(raw) {
  if (!raw || !Number.isSafeInteger(raw.seq) || raw.seq<1 ||
      !Number.isFinite(raw.yaw) || !Number.isFinite(raw.pitch)) return null;
  const c=neutral(raw);
  c.seq=raw.seq; c.yaw=angle(raw.yaw); c.pitch=clamp(raw.pitch,-1.48,1.48);
  c.view=Number.isSafeInteger(raw.view)?raw.view:0;
  for (const key of ['forward','right']) c[key]=[1,-1].includes(raw[key])?raw[key]:0;
  for (const key of ['walk','duck','jump','fire','use']) c[key]=raw[key]===true;
  if (Number.isInteger(raw.slot)) c.slot=clamp(raw.slot,0,5);
  if (actions.has(raw.action)) c.action=raw.action;
  return c;
}

// After a packet burst retire redundant holds first. Preserve short taps,
// releases and inventory actions whenever the eight-command hard limit allows.
export function enqueue(queue,cmd){
  queue.push(cmd);
  while(queue.length>4){
    const index=queue.findIndex((a,i)=>{
      if(!i||i===queue.length-1||a.slot||a.action)return false;
      const b=queue[i-1],c=queue[i+1];
      return ['forward','right','duck','walk','jump','use','fire'].every(k=>a[k]===b[k]&&a[k]===c[k]);
    });
    if(index<0){if(queue.length>8)queue.shift();return;}
    queue.splice(index,1);
  }
}
