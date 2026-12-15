// All tuning here is for fictional arena equipment, in game units and ticks.
import {clamp,direction,along,walls,interval,crossesSmoke} from './arena.js';
import {hitboxes,speed,DUCK} from './movement.js';

function emitter(name,group,price,slot,mag,damage,gap,spread,flux,auto=false) {
  return {name,group,price,slot,mag,damage,gap,spread,flux,auto,reload:slot===2?78:112};
}
export const catalog={
  pip:emitter('Pip','Pistols',200,2,14,29,10,.004,.4),
  nova:emitter('Nova','Pistols',700,2,8,49,16,.003,.75),
  zip:emitter('Zip','Mid-tier',1150,1,32,20,4,.009,.55,true),
  arc:emitter('Arc','Rifles',2700,1,30,36,6,.003,1.5,true),
  ion:emitter('Ion','Rifles',3050,1,28,31,5,.002,1.25,true),
  lens:emitter('Lens','Rifles',4500,1,6,106,74,.001,2),
  vest:{name:'Armor',group:'Gear',price:650},
  helm:{name:'Armor + helmet',group:'Gear',price:1000},
  kit:{name:'Defuse kit',group:'Gear',price:400},
  frag:{name:'Burst',group:'Grenades',price:300,slot:4},
  flash:{name:'Dazzle',group:'Grenades',price:200,slot:4},
  smoke:{name:'Mist',group:'Grenades',price:300,slot:4},
  fire:{name:'Ember',group:'Grenades',price:400,slot:4},
  knife:{name:'Prism',slot:3,gap:25,damage:55,flux:0},
  core:{name:'Relay core',slot:5}
};
export const item = id => ({id,ammo:catalog[id].mag||0,reserve:(catalog[id].mag||0)*3});
export const equipped = p => p.inv[p.slot];
export const newKit = () => ({inv:[null,null,item('pip'),item('knife'),null,null],
  util:[],armor:0,helmet:false,kit:false});
export function ready(p) {
  Object.assign(p,{slot:p.inv[1]?1:2,previous:3,zoom:0,state:'idle',ticks:0,
    delay:0,chain:0,since:100,pressed:false});
}
export function equip(p,n) {
  if (!p.inv[n]) return;
  if (p.slot===n) {
    if (n!==4 || p.util.length<2) return;
    p.util.push(p.util.shift());
    p.inv[4]=item(p.util[0]);
  } else {
    p.previous=p.slot;
    p.slot=n;
  }
  p.state='draw'; p.ticks=n===3?21:17;
  p.zoom=0; p.chain=0;
}
export function removeHeld(p) {
  const held=equipped(p);
  if (p.slot===3) return;
  if (p.slot===4) p.util.shift();
  p.inv[p.slot]=p.slot===4&&p.util.length?item(p.util[0]):null;
  equip(p,p.inv[p.previous]?p.previous:p.inv[1]?1:p.inv[2]?2:3);
  return held;
}
// X/Y angular offsets in milliradians. Arc rises into a broad horizontal sweep.
const arc=[[0,0],[1,6],[-1,14],[2,23],[1,33],[-1,45],[1,54],[0,63],
  [-6,66],[-14,68],[-23,66],[-30,68],[-37,66],[-39,64],[-32,66],
  [-23,69],[-12,68],[-2,66],[10,68],[19,65],[29,63],[36,66],[39,65],
  [35,69],[26,70],[14,68],[3,66],[-9,65],[-20,66],[-26,68]];
export function pattern(id,n) {
  const [x,y]=arc[Math.min(n,arc.length-1)];
  const k=id==='arc'?1:id==='ion'?.57:id==='zip'?.74:.17;
  return [x*k/1000,y*k/1000];
}
export function scatter(p) {
  const id=equipped(p).id, base=catalog[id].spread||0;
  const run=clamp((speed(p)-.55)/5.35,0,1);
  return base*(p.height===DUCK?.64:1)+run*run*.058+(!p.grounded?.11:0)
    +(id==='lens'&&!p.zoom?.047:0);
}
function noise(seed) {
  let n=Math.imul(seed^0x7dc195ab,0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
export function beam(p,id,n,seed) {
  const [dx,dy]=pattern(id,n), t=noise(seed)*Math.PI*2;
  const radius=id==='knife'?0:Math.sqrt(noise(seed+71))*scatter(p);
  return direction(p.yaw+dx+radius*Math.cos(t),p.pitch+dy+radius*Math.sin(t));
}
// Animation timers are gameplay state. Camera shake and model motion stay client-only.
export function act(p,c) {
  const edge=c.fire&&!p.pressed;
  if (!c.gap) p.pressed=c.fire;
  if (p.delay>0) p.delay--;
  if (++p.since>15) p.chain=0;
  if (p.ticks>0 && --p.ticks===0) {
    if (p.state==='reload') {
      const h=equipped(p), count=Math.min(h.reserve,catalog[h.id].mag-h.ammo);
      h.ammo+=count; h.reserve-=count;
    }
    p.state='idle';
  }
  if (c.slot) equip(p,c.slot);
  if (c.action==='swap') equip(p,p.previous);
  if (c.action==='drop') {
    const held=removeHeld(p);
    if (held) return {type:'drop',held};
  }
  if (p.state==='draw'||p.state==='reload') return;
  const h=equipped(p), id=h.id, spec=catalog[id];
  if (c.action==='inspect') {p.state='inspect';p.ticks=92;p.zoom=0;}
  if (c.action==='zoom'&&id==='lens') p.zoom=(p.zoom+1)%3;
  if (c.action==='reload' && h.reserve>0 && h.ammo<spec.mag) {
    p.state='reload'; p.ticks=spec.reload; p.zoom=0; return;
  }
  if (p.delay || !(edge||(spec.auto&&c.fire)) || p.slot===5) return;
  if (p.slot===4) {
    removeHeld(p); p.delay=24;
    return {type:'throw',id};
  }
  if (spec.mag && !h.ammo) return;
  if (spec.mag) h.ammo--;
  p.state='fire'; p.ticks=6; p.delay=spec.gap; p.since=0;
  return {type:'shot',id,index:p.chain++};
}

// Find the closest posture box first. Subtract costs only for surfaces in front.
export function trace(o,d,id,targets,fields=[]) {
  let end=id==='knife'?1.95:92, hit=null, zone=null, through=false;
  if (d.y<0) end=Math.min(end,-o.y/d.y);
  for (const target of targets) {
    for (const b of hitboxes(target)) {
      const span=interval(o,d,b,end);
      if (span && span[0]<end) {end=span[0];hit=target.id;zone=b.zone;}
    }
  }
  const spec=catalog[id];
  let budget=spec.flux, scale=1;
  const layers=walls.map(w=>({span:interval(o,d,w,end),material:w.material}))
    .filter(l=>l.span).sort((a,b)=>a.span[0]-b.span[0]);
  for (const {span:[a,b],material} of layers) {
    const cost=.15+(b-a)*({stone:1e6,alloy:2.4,ply:.48}[material]);
    if (cost>=budget) {hit=null;zone=null;end=a;break;}
    through=true; budget-=cost; scale*=1-.65*cost/spec.flux;
  }
  const to=along(o,d,end);
  const factor=zone==='head'?3.6:zone==='legs'?.74:1;
  return {hit,zone,to,through,smoked:crossesSmoke(o,to,fields),damage:Math.round(spec.damage*scale*factor)};
}
