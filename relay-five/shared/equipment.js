// All tuning here is for fictional arena equipment, in game units and ticks.
import {clamp,direction,along,walls,interval,crossesSmoke} from './arena.js?v=4f409344160e';
import {hitboxes,speed,DUCK} from './movement.js?v=4f409344160e';

function emitter(name,group,price,slot,mag,damage,gap,spread,flux,auto=false) {
  return {name,group,price,slot,mag,damage,gap,spread,flux,auto,reload:slot===2?78:112};
}
export const INSPECT_TICKS=156;
export const catalog={
  pip:emitter('Pip','Pistols',200,2,14,29,10,.004,.4),
  dash:emitter('Dash','Pistols',350,2,22,22,7,.006,.3),
  pulse:{...emitter('Pulse','Pistols',500,2,18,17,4,.008,.27,true),reload:66},
  nova:emitter('Nova','Pistols',700,2,8,49,16,.003,.75),
  zip:emitter('Zip','SMGs',1150,1,32,20,4,.009,.55,true),
  wisp:{...emitter('Wisp','SMGs',1450,1,24,24,5,.005,.62,true),reload:72},
  surge:{...emitter('Surge','SMGs',1800,1,48,19,4,.011,.46,true),reload:134},
  comet:{...emitter('Comet','Rifles',2050,1,24,27,4,.003,.95),burst:3},
  arc:emitter('Arc','Rifles',2700,1,30,36,6,.003,1.5,true),
  ion:emitter('Ion','Rifles',3050,1,28,31,5,.002,1.25,true),
  forge:emitter('Forge','Rifles',3250,1,20,42,8,.0035,1.72,true),
  glint:{...emitter('Glint','Scoped',1900,1,12,59,33,.002,.98),zoom:1},
  orbit:{...emitter('Orbit','Scoped',3600,1,16,45,19,.002,1.33),zoom:2},
  lens:{...emitter('Lens','Scoped',4500,1,6,106,74,.001,2),zoom:2},
  mote:emitter('Mote','Pistols',200,2,15,27,9,.004,.4),
  iris:emitter('Iris','Pistols',650,2,10,43,14,.003,.68),
  bolt:{...emitter('Bolt','SMGs',1250,1,36,19,4,.008,.5,true),reload:85},
  kite:emitter('Kite','SMGs',1600,1,29,23,5,.006,.6,true),
  lumen:emitter('Lumen','SMGs',1750,1,40,21,4,.01,.43,true),
  solar:{...emitter('Solar','Rifles',2150,1,27,26,4,.004,.93),burst:3},
  onyx:emitter('Onyx','Rifles',2980,1,32,32,5,.003,1.24,true),
  quartz:emitter('Quartz','Rifles',2800,1,25,34,6,.0028,1.4,true),
  flare:emitter('Flare','Rifles',3350,1,22,39,7,.0031,1.62,true),
  prism:{...emitter('Prism VX','Scoped',2150,1,11,64,36,.002,1),zoom:1},
  novaX:{...emitter('Nova X','Scoped',4300,1,7,102,71,.001,1.96),zoom:2},
  ray:{...emitter('Ray','Scoped',3450,1,14,47,20,.002,1.27),zoom:2},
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
// Catalog ownership never changes. Squads switch roles and draw the other
// locker at halftime. Purchased equipment cannot cross the side boundary.
export const lockers=[
  ['pip','pulse','nova','zip','surge','kite','comet','arc','forge','onyx','glint','lens','ray'],
  ['mote','dash','iris','bolt','wisp','lumen','solar','ion','quartz','flare','prism','novaX','orbit']
];
export const allowed=(side,id)=>!!catalog[id]&&(!catalog[id].mag||lockers[side]?.includes(id));
export const item = id => ({id,ammo:catalog[id].mag||0,reserve:(catalog[id].mag||0)*3});
export const equipped = p => p.inv[p.slot];
export const newKit = (side=0) => ({inv:[null,null,item(lockers[side][0]),item('knife'),null,null],
  util:[],armor:0,helmet:false,kit:false});
export function ready(p) {
  Object.assign(p,{slot:p.inv[1]?1:2,previous:3,zoom:0,state:'idle',ticks:0,
    delay:0,tapQueue:0,chain:0,burstLeft:0,since:100,pressed:false});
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
  p.state='draw'; p.tapQueue=0; p.ticks=n===3?21:17;
  p.zoom=0; p.chain=0; p.burstLeft=0;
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
  const k=({arc:1,ion:.57,zip:.74,comet:.47,forge:1.18,wisp:.52,surge:.91,pulse:.84,dash:.28,bolt:.86,kite:.52,lumen:.83,solar:.45,onyx:.6,quartz:.93,flare:1.04})[id]??.17;
  return [x*k/1000,y*k/1000];
}
export function scatter(p) {
  const id=equipped(p).id, base=catalog[id].spread||0;
  const run=clamp((speed(p)-.55)/5.35,0,1);
  return base*(p.height===DUCK?.64:1)+run*run*.058+(!p.grounded?.11:0)
    +(catalog[id].zoom&&!p.zoom?.047:0);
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
  if(c.action||c.use||c.slot||c.gap||c.blockFire)p.tapQueue=0;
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
  if (c.action==='inspect') {p.state='inspect';p.ticks=INSPECT_TICKS;p.zoom=0;}
  if (c.action==='zoom'&&spec.zoom) p.zoom=(p.zoom+1)%(spec.zoom+1);
  if (c.action==='reload' && h.reserve>0 && h.ammo<spec.mag) {
    p.state='reload'; p.ticks=spec.reload; p.zoom=0; p.burstLeft=0; return;
  }
  if (c.use) p.burstLeft=0;
  // Save one early press for up to 50 ms. It can never advance the clock,
  // survive a switch or turn a held button into repeated semi-auto shots.
  if(!p.bot&&edge&&spec.mag&&!spec.auto&&!spec.burst&&h.ammo&&p.delay>0&&p.delay<=3&&!c.use&&!c.action)
    p.tapQueue=p.delay+1;
  const buffered=p.tapQueue>0;
  if(buffered)p.tapQueue--;
  if (p.delay || !(edge||buffered||(spec.auto&&c.fire)||p.burstLeft) || p.slot===5) return;
  p.tapQueue=0;
  if (p.slot===4) {
    removeHeld(p); p.delay=24;
    return {type:'throw',id};
  }
  if (spec.mag && !h.ammo) return;
  if (spec.burst&&!p.burstLeft) p.burstLeft=Math.min(h.ammo,spec.burst);
  if (spec.mag) h.ammo--;
  p.state='fire'; p.ticks=6; p.delay=spec.gap; p.since=0;
  if (p.burstLeft>0&&--p.burstLeft===0) p.delay=15;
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
