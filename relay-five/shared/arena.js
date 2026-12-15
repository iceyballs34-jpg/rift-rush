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
export const sites = [{name:'A',x:-16,z:-9,y:0}, {name:'B',x:16,z:-9,y:0}];
export const siteAt = p => sites.find(s=>flat(p,s)<=3.8 && p.y<0.45);
export const walls = [];
export function bounds(x,y,z,w,h,d) {
  return {x0:x-w/2, x1:x+w/2, y0:y, y1:y+h, z0:z-d/2, z1:z+d/2};
}
function block(x,z,w,d,h,kind='hall',material='stone',y=0) {
  walls.push({...bounds(x,y,z,w,h,d),x,y,z,w,d,h,kind,material});
}
// Switchyard. Two service lanes, an interior transfer yard and a freight crossing.
for (const s of [-1,1]) {
  block(24.5*s,0,1,54,4.2,'boundary');
  block(0,26.5*s,48,1,5,'boundary');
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
