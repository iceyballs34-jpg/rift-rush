import {HZ,DT,distance,dot,clamp,clear,direction,point,along,contains,walls,overlaps} from '../shared/arena.js?v=4f409344160e';
import {eye} from '../shared/movement.js?v=4f409344160e';
import {newKit,ready,catalog} from '../shared/equipment.js?v=4f409344160e';
import {credit} from './rounds.js?v=4f409344160e';

export function damage(g,p,source,id,amount,info={}) {
  if (!p?.alive || (source.team===p.team&&source!==p)) return;
  const head=info.zone==='head';
  if (p.armor>0 && (head?p.helmet:info.zone!=='legs')) {
    const saved=Math.min(p.armor,Math.ceil(amount*.38));
    amount-=saved; p.armor-=saved;
  }
  p.hp=Math.max(0,p.hp-amount);
  p.damageBy[source.id]=(p.damageBy[source.id]||0)+amount;
  g.events.push({type:'hit',by:source.id,target:p.id,head,finish:p.hp===0});
  if (p.hp>0) return;
  p.deaths++; p.alive=false;p.work=0;p.task='';
  if (source!==p) {
    source.kills++;source.points++;
    credit(source,id==='knife'?900:catalog[id]?.group==='SMGs'?550:300);
  }
  for (const [key,n] of Object.entries(p.damageBy)) {
    const a=g.players[key];
    if (a!==source&&a!==p&&n>=20) a.assists++;
  }
  for (const slot of [5,1,2]) {
    if (p.inv[slot]) g.drops.push({...point(p),held:p.inv[slot]});
  }
  Object.assign(p,newKit());ready(p);
  g.feed.unshift({from:source.name,to:p.name,team:source.team,id,head,
    through:!!info.through,smoked:!!info.smoked,at:g.tick});
  g.feed.length=Math.min(5,g.feed.length);
}
export function launch(g,p,id) {
  const dir=direction(p.yaw,p.pitch);
  g.projectiles.push({...eye(p),vx:dir.x*14,vy:dir.y*14+3.5,vz:dir.z*14,
    owner:p.id,id,life:78});
}
function burst(g,q) {
  const source=g.players[q.owner];
  g.events.push({type:'burst',id:q.id,at:point(q)});
  if (q.id==='fire'||q.id==='smoke') {
    let y=0;
    for (const wall of walls) if (overlaps(q,wall,0)&&wall.y1<=q.y) y=Math.max(y,wall.y1);
    const field={...point(q),y,kind:q.id,owner:q.owner,radius:q.id==='fire'?3:3.45,
      life:(q.id==='fire'?7:15)*HZ};
    g.fields.push(field);
    return;
  }
  for (const p of g.players) {
    if (!p.alive) continue;
    const o=eye(p), range=distance(o,q);
    if (!clear(q,o,g.fields.filter(f=>q.id==='flash'))) continue;
    if (q.id==='frag' && range<7) damage(g,p,source,'frag',Math.ceil(104*(1-range/7)));
    if (q.id==='flash'&&range<17) {
      const aim=direction(p.yaw,p.pitch);
      const toward=dot(aim,{x:q.x-o.x,y:q.y-o.y,z:q.z-o.z})/(range||1);
      const exposure=clamp((toward+.75)/1.6,.08,1);
      p.flash=Math.max(p.flash,Math.round(180*(1-range/17)*exposure));
    }
  }
}
export function effects(g) {
  for (const q of g.projectiles) {
    q.vy-=17*DT;
    for (const axis of ['x','z','y']) {
      const v='v'+axis, before=q[axis];
      q[axis]+=q[v]*DT;
      if (q.y<.08||contains(q)) {
        q[axis]=before;q[v]*=-.43;
        if (axis==='y') {q.vx*=.77;q.vz*=.77;}
      }
    }
    if (--q.life===0) burst(g,q);
  }
  g.projectiles=g.projectiles.filter(q=>q.life>0);
  g.fields=g.fields.filter(f=>--f.life>0);
  for (const f of g.fields) {
    if (f.kind!=='fire') continue;
    if (g.fields.some(s=>s.kind==='smoke'&&distance(s,f)<s.radius)) {f.life=0;continue;}
    if (f.life%12!==0) continue;
    for (const p of g.players) {
      if (p.alive&&distance(f,p)<f.radius&&clear(along(f,{x:0,y:1,z:0},.1),eye(p)))
        damage(g,p,g.players[f.owner],'fire',9);
    }
  }
}
