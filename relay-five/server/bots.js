import {walls,overlaps,flat,clear,sites,siteAt,angle,clamp,interval} from '../shared/arena.js?v=4f409344160e';
import {eye,speed} from '../shared/movement.js?v=4f409344160e';
import {equipped,catalog,lockers} from '../shared/equipment.js?v=4f409344160e';
import {neutral} from '../shared/input.js?v=4f409344160e';
import {purchase} from './rounds.js?v=4f409344160e';
import {difficulties} from '../shared/difficulty.js?v=4f409344160e';

// Reusable breadth-first distance fields over a one-metre navigation grid.
let gridWalls;
const cells=[], cache=new Map();
function refreshGrid() {
  if (gridWalls===walls) return;
  gridWalls=walls;
  cache.clear();
  cells.length=0;
  for (let z=-25;z<=25;z++) for (let x=-23;x<=23;x++) {
    const cell={x,z,y:0,index:cells.length};
    cell.free=!walls.some(w=>overlaps(cell,w,.39));
    cells.push(cell);
  }
  for (const c of cells) {
    c.neighbors=[c.index+1,c.index-1,c.index+47,c.index-47]
      .map(i=>cells[i]).filter(n=>n?.free&&flat(n,c)===1);
  }
}
function nearest(p) {
  const guess=cells[(Math.round(p.z)+25)*47+Math.round(p.x)+23];
  if (guess?.free&&flat(guess,p)<1) return guess;
  let best=null, dist=Infinity;
  for (const c of cells) {
    if (!c.free) continue;
    const d=flat(p,c);
    if (d<dist) {dist=d;best=c;}
  }
  return best;
}
export function waypoint(p,dest) {
  refreshGrid();
  const goal=nearest(dest), from=nearest(p);
  if (goal===from) return dest;
  let field=cache.get(goal.index);
  if (!field) {
    field=new Int16Array(cells.length).fill(32000);
    const queue=[goal];
    field[goal.index]=0;
    for (const cur of queue) {
      for (const n of cur.neighbors) {
        if (field[n.index]!==32000) continue;
        field[n.index]=field[cur.index]+1; queue.push(n);
      }
    }
    if (cache.size>=64) cache.clear();
    cache.set(goal.index,field);
  }
  const steps=from.neighbors.filter(n=>field[n.index]<field[from.index]);
  return steps.sort((a,b)=>flat(p,a)-flat(p,b))[0]||from;
}
// Stable variation per seat and decision. Replay tests get repeatable movement.
function vary(id,n) {
  const a=Math.sin((id+7)*97.4+n*47.23)*9573.231;
  return a-Math.floor(a);
}
function defuser(g) {
  if(!g.bomb) return;
  const rank=q=>q.task==='Defuse'?-1:flat(g.bomb,q)+(q.kit?0:2);
  return g.players.filter(q=>q.alive&&q.team===1).sort((a,b)=>rank(a)-rank(b))[0];
}
// Give each teammate a lane before they collapse onto the active objective.
// Two travel west, one covers mid and two travel east. Only one retrieves a core.
export function assignment(g,p) {
  refreshGrid();
  const seat=p.lane, b=p.brain;
  if(g.bomb) {
    if(p===defuser(g)) return g.bomb;
    const a=seat*1.257+p.team*.628;
    return nearest({x:g.bomb.x+Math.sin(a)*5.3,z:g.bomb.z+Math.cos(a)*5.3});
  }
  const dropped=g.drops.find(d=>d.held.id==='core');
  if(dropped&&!p.team) {
    const runner=g.players.filter(q=>q.alive&&!q.team&&q.bot)
      .sort((a,b)=>flat(a,dropped)-flat(b,dropped))[0];
    if(p===runner) return dropped;
  }
  const carrier=!!p.inv[5];
  const route=g.number%2?0:4;
  // The human covers their own lane. Rotate the other four through both flanks.
  const humanLead=!g.players.find(t=>t.team===p.team).bot;
  const lane=carrier?route:humanLead?[2,0,1,3,4][seat]:(!p.team&&seat===route?0:seat);
  const west=lane<2, side=west?0:1;
  const site=sites[side];

  // Use separate edge and interior waypoints even on the same half.
  if(!b.routed) {
    const guide=nearest({x:[-18,-5,g.number%2?1:-1,5,18][lane],z:p.team?-14:12});
    if(flat(p,guide)<1.5||p.travel>22) b.routed=true;
    else return guide;
  }
  if(carrier) return {...site,z:site.z+3};
  if(lane===2) return nearest({x:g.number%2?-3:3,z:p.team?-6:1});
  const edge=lane===0||lane===4;
  const sign=west?-1:1;
  return nearest({x:site.x+sign*(edge?3.6:-3.6),z:site.z+(p.team?-2:4)+(edge?-1.5:1.5)});
}
// A short swept path through an expanded obstacle field trims grid corners
// without cutting through cover. Recompute this path at most ten times a second.
function corridor(p,dest) {
  const o={x:p.x,y:.86,z:p.z},v={x:dest.x-p.x,y:0,z:dest.z-p.z};
  return !walls.some(w=>w.y1>0&&w.y0<1.82&&interval(o,v,{
    x0:w.x0-.35,x1:w.x1+.35,y0:0,y1:2,z0:w.z0-.35,z1:w.z1+.35
  },1));
}
function nextCorner(p,dest) {
  refreshGrid();
  const goal=nearest(dest);
  let cur=waypoint(p,goal);
  for(let i=0;i<5&&cur!==goal;i++) {
    const next=waypoint(cur,goal);
    if(cur===next||!corridor(p,next)) break;
    cur=next;
  }
  return cur;
}
function turn(p,b,c,yaw,pitch) {
  const delta=angle(yaw-p.yaw);
  // Ease into turns, brake before crossing the intended heading.
  const desired=clamp(delta*.19,-.078,.078);
  b.spin=(b.spin||0)+clamp(desired-(b.spin||0),-.013,.013);
  c.yaw=angle(p.yaw+b.spin);
  c.pitch=p.pitch+clamp((pitch-p.pitch)*.17,-.04,.04);
}
function walkTo(g,p,c,goal,watch,slow=false) {
  const b=p.brain;
  if(!b.corner||g.tick>=b.pathTime||flat(p,b.corner)<.45) {
    b.corner=nextCorner(p,goal);b.pathTime=g.tick+6;
  }
  const wp=b.corner,d=flat(wp,p);
  let dx=(wp.x-p.x)/(d||1),dz=(wp.z-p.z)/(d||1);
  const facing=watch??(d>.1?Math.atan2(dx,-dz):p.yaw);
  turn(p,b,c,facing+(watch==null?.047*Math.sin(g.tick*.033+p.id):0),-.023);
  if(d<.28||flat(p,goal)<.6) return;
  // Local avoidance is independent of gaze. Short sidesteps preserve formation.
  for(const q of g.players) {
    if(q===p||q.team!==p.team||!q.alive) continue;
    const space=flat(p,q);
    if(space>1.34) continue;
    const force=(1.34-space)*.85;
    dx+=force*(p.x-q.x)/Math.max(space,.05);
    dz+=force*(p.z-q.z)/Math.max(space,.05);
    if(space<.87) dx+=.33*(p.id>q.id?1:-1);
  }
  if((b.stalled=speed(p)<.37?(b.stalled||0)+1:0)>17){
    // Back off a corner and reacquire the route instead of running in place.
    b.recover=g.tick+16;b.corner=null;b.stalled=0;
  }
  if(b.recover>g.tick){c.right=p.id%2?1:-1;c.forward=-.45;return;}
  const sin=Math.sin(c.yaw),cos=Math.cos(c.yaw);
  c.forward=sin*dx-cos*dz;c.right=cos*dx+sin*dz;
  c.walk=slow||Math.abs(angle(facing-p.yaw))>1.05||d<1.1||
    (flat(goal,p)<6&&p.id%3!==0&&!p.inv[5]&&!g.bomb);
}
function see(g,p,b,level) {
  const o=eye(p);
  let best=null,r=35;
  for(const q of g.players) {
    if(!q.alive||q.team===p.team) continue;
    const d=flat(q,p);
    if(d>=r) continue;
    const a=Math.atan2(q.x-p.x,p.z-q.z);
    if(Math.abs(angle(a-p.yaw))>1.24&&d>2.6&&q!==b.enemy) continue;
    const top=eye(q);
    if(!clear(o,top,g.fields)&&!clear(o,{...top,y:top.y-.36},g.fields)) continue;
    best=q;r=d*(q===b.enemy?.78:1);
  }
  if(best) {
    if(best!==b.enemy) {
      b.react=g.tick+level.reaction+Math.floor(vary(p.id,g.tick)*level.variation);
      b.change=g.tick;b.cover=null;
    }
    b.seen={x:best.x,z:best.z,y:eye(best).y};
    b.memory=g.tick+level.memory;
  }
  b.enemy=best;
}
// Prefer a reachable lateral position out of sight during a reload.
function shelter(p,seen) {
  const a=Math.atan2(seen.x-p.x,p.z-seen.z);
  for(const dist of [1.5,3,4.5]) for(const k of [-1,1]){
    const spot={x:p.x+k*Math.cos(a)*dist,z:p.z+k*Math.sin(a)*dist,y:1.48};
    if(corridor(p,spot)&&!clear(seen,spot)) return spot;
  }
}
function buy(g,p) {
  if (!p.inv[1]) {
    const primary=lockers[p.team].filter(id=>catalog[id].slot===1);
    const picks=[primary[(p.id+g.number)%primary.length],...primary];
    for(const id of picks) if(purchase(p,id,g.phase)) break;
  }
  for(const id of ['helm','vest','kit']) purchase(p,id,g.phase);
  p.brain.shopped=true;
}
export function think(g,p) {
  const c=neutral(p),b=p.brain;
  if(!p.alive) return c;
  if (p.duel) return c;
  if(g.phase==='freeze') {
    if(g.left<=30&&!b.shopped) buy(g,p);
    return c;
  }
  if(p.flash>20){c.walk=true;c.forward=-1;return c;}
  if((p.inv[5]&&siteAt(p))||(g.bomb&&p.team&&flat(g.bomb,p)<1.7&&p===defuser(g))) {
    c.use=true;return c;
  }
  if(p.slot>2) c.slot=p.inv[1]?1:2;
  const held=equipped(p),spec=catalog[held.id];
  if(held.ammo===0&&spec.mag) {
    if(held.reserve) c.action='reload';
    else if(p.slot===1&&p.inv[2]) c.slot=2;
    else c.slot=3;
  }
  const level=difficulties[g.botLevel]??difficulties.mild;
  if(g.tick%level.scan===p.id%level.scan||b.enemy&&!b.enemy.alive) see(g,p,b,level);
  const o=eye(p),last=b.seen,now=g.tick;
  if(b.cover&&p.state==='reload'&&flat(p,b.cover)>.43) {
    walkTo(g,p,c,b.cover,Math.atan2(last.x-p.x,p.z-last.z));return c;
  }
  if(b.enemy?.alive&&last&&!(p.inv[5]&&flat(p,assignment(g,p))<8)){
    const range=flat(last,p),wobble=now*.067+p.id*11;
    const a=Math.atan2(last.x-p.x,p.z-last.z);
    if(c.action==='reload'&&!b.cover) b.cover=shelter(p,last);
    const body=clear(o,{...last,y:last.y-.36},g.fields);
    const pitch=Math.atan2(last.y-o.y-(body?.36:.03),range);
    turn(p,b,c,a+Math.sin(wobble)*level.drift,pitch+Math.cos(wobble*.73)*level.sway);
    if(spec.zoom&&!p.zoom&&!c.action) c.action='zoom';
    if(now>=b.change) {
      const k=vary(p.id,now);
      b.change=now+42+Math.round(k*46);
      b.strafeUntil=now+11+Math.round(k*18);
      b.side=vary(p.id+7,now)>.5?1:-1;
      const valid=k=>corridor(p,{x:p.x+Math.cos(a)*k*1.6,z:p.z+Math.sin(a)*k*1.6});
      if(!valid(b.side)) b.side=valid(-b.side)?-b.side:0;
      b.low=k<.34&&range>7;
    }
    if(now<b.strafeUntil) {c.right=b.side;c.walk=range>14;}
    else c.duck=b.low;
    if(held.id==='knife'&&range>1.6) c.forward=1;
    if(now>b.react&&Math.abs(angle(a-c.yaw))<.078&&Math.abs(pitch-c.pitch)<.09&&
       now>=(b.nextFire||0)&&p.state!=='reload'&&!p.delay&&speed(p)<3) {
      c.fire=true;
      b.nextFire=now+Math.max(spec.gap||8,level.pace+Math.round(vary(p.id,now)*level.pause));
    }
    return c;
  }
  if(p.zoom) c.action='zoom';
  const urgent=p.inv[5]||g.bomb||g.drops.some(d=>d.held.id==='core');
  const searching=last&&b.memory>now&&!urgent;
  const goal=searching?last:assignment(g,p);
  if(g.bomb&&p!==defuser(g)&&flat(p,goal)<1.2) {
    turn(p,b,c,Math.atan2(p.x-g.bomb.x,g.bomb.z-p.z)+.7*Math.sin(now*.019+p.id),-.03);
    return c;
  }
  if(!urgent&&!searching&&flat(p,goal)<1.2) {
    turn(p,b,c,(p.team?Math.PI:0)+.78*Math.sin(now*.023+p.id),-.02);
    return c;
  }
  // Audible motion can turn a guard's gaze, never authorizes a shot.
  const heard=g.players.find(q=>q.team!==p.team&&q.alive&&speed(q)>3.6&&flat(p,q)<8);
  const watch=heard?Math.atan2(heard.x-p.x,p.z-heard.z):undefined;
  walkTo(g,p,c,goal,watch,!!searching);
  return c;
}
