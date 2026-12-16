import {DT,walls,duelMap,bounds,overlaps,clamp} from './arena.js?v=4f409344160e';

export const STAND=1.82, DUCK=1.18, RADIUS=.32;
export const eye = p => ({x:p.x,y:p.y+p.height-.15,z:p.z});
export const speed = p => Math.hypot(p.vx,p.vz);
export function spawn(id) {
  return {x:(id%5-2)*1.85, y:0, z:id<5?22:-22, vx:0,vy:0,vz:0,
    height:STAND, tucked:false, jumpQueue:0, edgeGrace:0, grounded:true, yaw:id<5?0:Math.PI, pitch:0, travel:0, stride:0};
}
export function hitboxes(p) {
  const h=p.height, lean=clamp(p.vx*.012,-.07,.07), forward=clamp(p.vz*.012,-.07,.07);
  return [
    {...bounds(p.x+lean,p.y+h-.35,p.z+forward,.37,.35,.37),zone:'head'},
    {...bounds(p.x+lean/2,p.y+h*.35,p.z+forward/2,.61,h*.65-.35,.49),zone:'body'},
    {...bounds(p.x,p.y,p.z,.49,h*.35,.44),zone:'legs'}
  ];
}
function resize(p,duck) {
  const next=duck?DUCK:STAND;
  if (next===p.height) return;
  // Pull the feet up in the air. Standing back up needs actual clearance.
  const feet=p.y+(duck&&!p.grounded&&!p.tucked?STAND-DUCK:0);
  if (walls.some(w=>overlaps(p,w,RADIUS)&&feet<w.y1&&feet+next>w.y0)) return;
  if (feet>p.y) p.tucked=true;
  p.height=next; p.y=feet;
}
function collide(p) {
  for (const axis of ['x','z']) {
    const v='v'+axis;
    p[axis]+=p[v]*DT;
    for (const w of walls) {
      if (!overlaps(p,w,RADIUS)||p.y>=w.y1||p.y+p.height<=w.y0) continue;
      if (p[v]>0) p[axis]=w[axis+'0']-RADIUS;
      if (p[v]<0) p[axis]=w[axis+'1']+RADIUS;
      p[v]=0;
    }
  }
  const before=p.y;
  p.y+=p.vy*DT; p.grounded=false;
  let floor=0;
  for (const w of walls) {
    if (!overlaps(p,w,RADIUS)) continue;
    if (before>=w.y1) floor=Math.max(floor,w.y1);
    if (before+p.height<=w.y0 && p.y+p.height>w.y0) {
      p.y=w.y0-p.height; p.vy=0;
    }
  }
  if (p.y<=floor) { p.y=floor; p.vy=0; p.grounded=true; p.tucked=false; }
}
// One fixed tick. Both endpoints replay exactly the same collision / input code.
export function move(p,c) {
  p.yaw=c.yaw; p.pitch=c.pitch;
  // Flight is a host-granted state. The input parser accepts no flight flag.
  // Keep the last clear position to avoid trapping a player on exit.
  if(p.flight){
    p.jumpQueue=p.edgeGrace=0;
    const axis=Math.hypot(c.forward,c.right)||1,rate=(c.walk?4:10)/axis;
    const sn=Math.sin(c.yaw),cs=Math.cos(c.yaw);
    p.safeSpot??={x:p.x,y:p.y,z:p.z};
    p.vx=(cs*c.right+sn*c.forward)*rate;
    p.vz=(sn*c.right-cs*c.forward)*rate;
    p.vy=8*(Number(c.jump)-Number(c.duck));
    const w=duelMap?10.6:23.55,d=duelMap?13.6:25.55;
    p.x=clamp(p.x+p.vx*DT,-w,w);p.z=clamp(p.z+p.vz*DT,-d,d);
    p.y=clamp(p.y+p.vy*DT,0,14);p.grounded=false;
    if(!walls.some(w=>overlaps(p,w,RADIUS)&&p.y<w.y1&&p.y+STAND>w.y0))
      p.safeSpot={x:p.x,y:p.y,z:p.z};
    return false;
  }
  if(p.safeSpot){Object.assign(p,p.safeSpot,{vx:0,vy:0,vz:0});delete p.safeSpot;}
  resize(p,c.duck);
  const norm=Math.hypot(c.right,c.forward)||1, sin=Math.sin(c.yaw), cos=Math.cos(c.yaw);
  const x=(cos*c.right+sin*c.forward)/norm, z=(sin*c.right-cos*c.forward)/norm;
  const cap=p.height===DUCK?2.25:c.walk?2.65:5.9;
  // Jump before friction. Both timers travel in authoritative snapshots so
  // a tap just before landing or just after stepping off is replayable.
  if(p.grounded)p.edgeGrace=5;
  if(c.jump)p.jumpQueue=6;
  if(p.jumpQueue>0&&p.edgeGrace>0){
    p.vy=6.3;p.grounded=false;p.jumpQueue=p.edgeGrace=0;
  }
  if(p.jumpQueue>0)p.jumpQueue--;
  if(p.edgeGrace>0)p.edgeGrace--;
  if (p.grounded) {
    const v=speed(p), reversing=p.vx*x+p.vz*z < -.1;
    // Ease off faster when a player releases all movement keys. Bots
    // steer with fractional route vectors and retain their own coast.
    const drag=reversing?13:!p.bot&&!c.right&&!c.forward?8.4:7;
    const scale=Math.max(0,v-Math.max(v,2.1)*drag*DT)/(v||1);
    p.vx*=scale; p.vz*=scale;
  }
  // Limit only the component along wish direction in air, allowing curved strafes.
  const projection=p.vx*x+p.vz*z;
  const add=clamp((p.grounded?cap:1.15)-projection,0,(p.grounded?11:5.8)*cap*DT);
  p.vx+=x*add; p.vz+=z*add;
  // Crossing zero at the end of a counter-strafe should plant both feet.
  if(!p.bot&&p.grounded&&projection<0&&speed(p)<.2)p.vx=p.vz=0;
  const limit=Math.max(1,speed(p)/11);
  p.vx/=limit; p.vz/=limit;
  p.vy-=20*DT;
  collide(p);
  p.travel+=p.grounded?speed(p)*DT:0;
  p.stride+=p.grounded?speed(p)*DT:0;
  if (p.stride>2.1) {
    p.stride=0;
    return !c.walk && p.height===STAND && speed(p)>2.8;
  }
  return false;
}
