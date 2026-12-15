import {districts,buildDistrict} from './districts.js?v=6d35b87a03ed';
// Metres, +Y up. At zero yaw the camera faces north (-Z).
export const HZ = 60, DT = 1 / HZ;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
export const flat = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
export const point = ({x,y,z}) => ({x,y,z});
export const along = (p,d,t) => ({x:p.x+d.x*t, y:p.y+d.y*t, z:p.z+d.z*t});
export const direction = (yaw,pitch) => ({
  x:Math.sin(yaw)*Math.cos(pitch), y:Math.sin(pitch), z:-Math.cos(yaw)*Math.cos(pitch)
});
export const dot = (a,b) => a.x*b.x + a.y*b.y + a.z*b.z;
export const angle = a => Math.atan2(Math.sin(a),Math.cos(a));
// A browser tab or server process owns one active arena. Imports of walls and
// sites are live bindings, shared by collision, traces, radar and rendering.
export const maps = {
  switchyard:{name:'Switchyard',route:'Freight terminal',sites:[[-16,-9],[16,-9]],sky:0,
    view:[-11.75,3.48,1.21,-.94,.05]},
  solstice:{name:'Solstice',route:'Old city courtyards',sites:[[-15,-12],[14,-5]],sky:1,
    view:[-8.5,4,1,-.83,.045]},
  frostline:{name:'Frostline',route:'Polar research station',sites:[[-17,-5],[13,-13]],sky:2,
    view:[-10,4.1,5.3,-.85,-.04]},
  ...districts
};
export let mapId,sites,walls,duelMap;
export function useMap(id='switchyard',duel=false) {
  if (typeof id!=='string'||!Object.hasOwn(maps,id)) id='switchyard';
  if (id===mapId&&duel===duelMap) return;
  duelMap=duel;
  mapId=id;
  if(duel&&districts[id]) { sites=[];walls=[];return buildDistrict(id,true,block); }
  if(duel) return duelCourt(id);
  sites=maps[id].sites.map(([x,z],i)=>({x,z,y:0,name:i?'B':'A'}));
  walls=[];
  for (const s of [-1,1]) {
    block(24.5*s,0,1,54,4.2,'boundary');
    block(0,26.5*s,48,1,5,'boundary');
  }
  if(districts[id]) return buildDistrict(id,false,block);
  ({switchyard,solstice,frostline})[id]();
}

// Compact, rotationally symmetric duel variants. Geometry and line of sight
// are shared by the renderer, collision, and the radar. Each spawn faces cover.
function duelCourt(id) {
  sites=[];walls=[];
  const polar=id==='frostline',market=id==='solstice';
  for(const k of [-1,1]) {
    block(11.5*k,0,1,30,4.2,'boundary');
    block(0,14.5*k,22,1,4.4,'boundary');
    block(-6.6*k,8.5*k,3.5,3.2,4.2);
    block(5.2*k,7.6*k,3,2,1.2,'crate','ply');
    block(2.3*k,3.5*k,2.5,polar?4:2,market?3.3:2.5,market?'hall':'freight',market?'stone':'alloy');
    block(-7.6*k,1.7*k,market?4:2.5,2,polar?1.2:2,'crate','ply');
  }
  if(market) block(0,0,2,2,2.65);
  else if(polar) block(0,0,3,.8,2.05,'screen','ply');
  else block(0,0,3,2.8,2.45,'freight','alloy');
}

export const siteAt = p => sites.find(s=>flat(p,s)<=3.8 && p.y<0.45);

export function bounds(x,y,z,w,h,d) {
  return {x0:x-w/2, x1:x+w/2, y0:y, y1:y+h, z0:z-d/2, z1:z+d/2};
}
function block(x,z,w,d,h,kind='hall',material='stone',y=0) {
  walls.push({...bounds(x,y,z,w,h,d),x,y,z,w,d,h,kind,material});
}
function switchyard() {
  // Switchyard. Two service lanes, an interior transfer yard and a freight crossing.
  for (const s of [-1,1]) {
    block(10*s,15,8,6,5.2);
    block(20.8*s,9,5.5,3.4,3.1,'freight','alloy');
    block(12*s,4.5,4,6,4.7);
    block(5*s,7.4,2,4,2.9,'freight','alloy');
    block(8.2*s,-5.5,4.6,11.5,5.5);
    block(12*s,-17,5,4,3.3,'freight','alloy');
    block(20.9*s,-13.6,5.8,1.2,4.6,'marker');
    block(16*s,-8,2.4,2.4,1.65,'crate','ply');
    block(21*s,-3.2,2,3.5,1.15,'crate','ply');
    block(15.8*s,1,.34,4,2.25,'screen','ply');
    block(3.5*s,-14,3.5,3,2.8,'freight','alloy');
    block(4*s,17,2.3,2,1.15,'crate','ply');
  }
  block(0,1,5,4,3.2,'freight','alloy');
  block(-3,-2,1.6,1.6,1.15,'crate','ply');
  block(2,-8,.45,4,2.3,'screen','ply');
  block(0,-19,4,1.5,1.1,'crate','ply');
  // A low passage at the east warehouse. Its underside tests head clearance.
  block(17.1,5.6,6.2,1.6,1.2,'lintel','alloy',1.28);
}
// Sunken market with a long west arcade, eastern bazaar and paired courtyard gates.
function solstice() {
  block(-13,14,13,5,4.6);
  block(14,11,11,6,4.2);
  block(1,15,4,2,1.1,'crate','ply');
  block(-20,5,4,7,4);
  block(-8,6,5,5,5);
  block(-2,3,2,6,2.4,'screen','ply');
  block(5,4,5,9,4.9);
  block(16,4,4,2,1.15,'crate','ply');
  block(21,-5,3,8,4.8);
  block(10,-10,8,3.5,4.6);
  block(17,-14,3,5,3.6);
  block(-5,-12,3.5,11,5.2);
  block(-20,-16,6,1.4,5.3,'marker');
  block(12,-8.6,5.8,1,4.3,'marker');
  block(-15,-12,2,2,1.2,'crate','ply');
  block(16,-5,1.65,3,1.2,'crate','ply');
  block(-13,-3,3.8,.4,1.85,'screen','ply');
  block(-14,-20,6,2.8,3.7);
  block(2,-17,4,2,1.22,'crate','ply');
  block(1,-6,4,3.8,2.4);
  block(10,-1,.38,3,1.9,'screen','ply');
}
// Angled routes around a long middle laboratory and a short western research pad.
function frostline() {
  block(-15,12,6,9,5.2);
  block(10,16,8,4,3.4,'freight','alloy');
  block(18,10,4,7,5.5);
  block(1,10,6,3,3.1,'freight','alloy');
  block(-7,15,2,4,1.25,'crate','ply');
  block(-7,3,4,11,5.1);
  block(8,3,8,5,4.8);
  block(0,-4,4,12,5.8);
  block(-14,2,6,.5,2.05,'screen','ply');
  block(-21,-9,5.8,1.2,4.4,'marker');
  block(19,-17,5.8,1.2,4.4,'marker');
  block(19,-6,5,6,3.2,'freight','alloy');
  block(-10,-10,6,5,4.6);
  block(-15,-5,2,2,1.23,'crate','ply');
  block(13,-13,2,2,1.2,'crate','ply');
  block(-14,-18,8,2.6,3.2,'freight','alloy');
  block(8,-18,5,2.5,4.1);
  block(8,-7,4,4,3.2,'freight','alloy');
  block(14,-1,.4,4,1.8,'screen','ply');
  block(-3,-16,2.3,2.3,1.2,'crate','ply');
  block(0,18,3,1.4,1.15,'crate','ply');
}
useMap();
export const overlaps = (p,w,r) =>
  p.x>w.x0-r && p.x<w.x1+r && p.z>w.z0-r && p.z<w.z1+r;
export const contains = p => walls.some(w=>overlaps(p,w,0) && p.y>=w.y0 && p.y<w.y1);

// Slab intersection. Both distances are needed for surface traversal.
export function interval(o,d,b,max=100) {
  let lo=0, hi=max;
  for (const axis of ['x','y','z']) {
    const a=b[axis+'0']-o[axis], c=b[axis+'1']-o[axis];
    if (Math.abs(d[axis])<1e-8) {
      if (a>0 || c<0) return null;
    } else {
      const t=a/d[axis], u=c/d[axis];
      lo=Math.max(lo,Math.min(t,u));
      hi=Math.min(hi,Math.max(t,u));
      if (lo>hi) return null;
    }
  }
  return [lo,hi];
}
export function crossesSmoke(a,b,fields) {
  const v={x:b.x-a.x, y:b.y-a.y, z:b.z-a.z};
  return fields.some(f=>{
    if (f.kind!=='smoke') return false;
    const q={x:f.x-a.x, y:f.y-a.y+1.25, z:f.z-a.z};
    const t=clamp(dot(q,v)/(dot(v,v)||1),0,1);
    return Math.hypot(q.x-v.x*t,q.y-v.y*t,q.z-v.z*t)<f.radius;
  });
}
export function clear(a,b,fields=[]) {
  const d={x:b.x-a.x, y:b.y-a.y, z:b.z-a.z};
  return !walls.some(w=>interval(a,d,w,1)) && !crossesSmoke(a,b,fields);
}
