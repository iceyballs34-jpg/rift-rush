import {walls,overlaps,flat,clear,sites,siteAt,angle,clamp} from '../shared/arena.js';
import {eye} from '../shared/movement.js';
import {equipped} from '../shared/equipment.js';
import {neutral} from '../shared/input.js';
import {purchase} from './rounds.js';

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
function target(g,p) {
  if (g.bomb) return g.bomb;
  const dropped=g.drops.find(d=>d.held.id==='core');
  if (dropped&&!p.team) return dropped;
  const side=p.team?p.id%2:(g.number-1)%2;
  const s=sites[side], i=p.id%5;
  if (!p.team && p.inv[5]) return {...s,z:s.z+3};
  return {...s,x:s.x+(i-2)*1.9,z:s.z+(p.team?-2.5:4.5)};
}
export function think(g,p) {
  const c=neutral(p), b=p.brain;
  if (!p.alive) return c;
  if (g.phase==='freeze') {
    if (g.left<=30&&!b.shopped) {
      if (!p.inv[1]) {
        const primary=['arc','ion','comet','forge','glint','orbit','lens'];
        const picks=[primary[(p.id+g.number)%primary.length],['zip','wisp','surge'][p.id%3],'zip'];
        for (const id of picks) if (purchase(p,id,g.phase)) break;
      }
      for (const id of ['helm','vest','kit']) purchase(p,id,g.phase);
      b.shopped=true;
    }
    return c;
  }
  if (p.flash>20) return c;
  const o=eye(p);
  if (g.tick%6===p.id%6||!b.foe?.alive) {
    const foe=g.players.filter(t=>t.team!==p.team&&t.alive&&flat(t,p)<32&&clear(o,eye(t),g.fields))
      .sort((a,b)=>flat(a,p)-flat(b,p))[0];
    if (foe!==b.foe) b.react=g.tick+21+p.id%4*4;
    b.foe=foe;
  }
  if ((p.inv[5]&&siteAt(p))||(g.bomb&&p.team&&flat(g.bomb,p)<1.7)) {
    c.use=true;return c;
  }
  if (p.slot>2) c.slot=p.inv[1]?1:2;
  if (equipped(p).ammo===0) c.action='reload';
  if (b.foe?.alive) {
    if (['glint','orbit','lens'].includes(equipped(p).id)&&!p.zoom&&!c.action) c.action='zoom';
    const t=b.foe, range=flat(t,p), wobble=g.tick*.083+p.id*11;
    const a=Math.atan2(t.x-p.x,p.z-t.z)+Math.sin(wobble)*.052;
    c.yaw=p.yaw+clamp(angle(a-p.yaw),-.13,.13);
    const open=clear(o,{...eye(t),y:eye(t).y-.42});
    c.pitch=Math.atan2(eye(t).y-o.y-(open?.42:.03),range)+Math.cos(wobble*.67)*.036;
    if ((g.tick+p.id*19)%180<24) c.right=p.id%2?1:-1;
    c.fire=g.tick>b.react&&Math.abs(angle(a-p.yaw))<.08&&g.tick%17===p.id;
    return c;
  }
  const dest=target(g,p);
  if (flat(dest,p)<1.1) return c;
  const wp=waypoint(p,dest);
  c.yaw=Math.atan2(wp.x-p.x,p.z-wp.z);
  c.pitch=0;c.forward=1;
  return c;
}
