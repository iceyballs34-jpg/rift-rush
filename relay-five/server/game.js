import {useMap,mapId,clear,flat,clamp,direction,point,dot,distance} from '../shared/arena.js?v=4f409344160e';
import {move,eye} from '../shared/movement.js?v=4f409344160e';
import {act,beam,trace,equip,equipped,catalog,allowed} from '../shared/equipment.js?v=4f409344160e';
import {neutral} from '../shared/input.js?v=4f409344160e';
import {advanceRound,player,resetMatch} from './rounds.js?v=4f409344160e';
import {think} from './bots.js?v=4f409344160e';
import {botLevel} from '../shared/difficulty.js?v=4f409344160e';
import {effects,launch,damage} from './effects.js?v=4f409344160e';

export function game(arena,duel=false,size=5,difficulty) {
  size=duel?1:[2,3,4,5].includes(size)?size:5;
  useMap(arena,duel);
  const players=Array.from({length:size*2},(_,id)=>({
    ...player(id),squad:Number(id>=size),team:Number(id>=size),lane:id%size
  }));
  const g={arena:mapId,duel,size,tick:0,players,botLevel:botLevel(difficulty)};
  resetMatch(g);
  return g;
}
function pose(p) {
  const {id,x,y,z,vx,vy,vz,height,yaw,pitch,grounded,alive}=p;
  return {id,x,y,z,vx,vy,vz,height,yaw,pitch,grounded,alive};
}
function pickup(g,p,manual) {
  const i=g.drops.findIndex(d=>{
    if (d.by===p.id&&d.until>g.tick) return false;
    if (flat(p,d)>1.6||Math.abs(p.y-d.y)>1.5||!clear(eye(p),{...d,y:d.y+.12})) return false;
    return d.held.id==='core'?!p.team:manual&&allowed(p.team,d.held.id);
  });
  if (i<0) return;
  const {held}=g.drops.splice(i,1)[0];
  if (held.id==='core') {p.inv[5]=held;return;}
  if (catalog[held.id].slot===4) {
    if (!p.util.includes(held.id)) {
      p.util.push(held.id);p.inv[4]??=held;
    } else g.drops.splice(i,0,{...point(p),held});
    return;
  }
  const slot=catalog[held.id].slot;
  if (p.inv[slot]) g.drops.push({...point(p),held:p.inv[slot]});
  p.inv[slot]=held; p.slot=3;equip(p,slot);
}
// Clamp the view tick by measured RTT, interpolation delay and a hard 200ms ceiling.
// Never move live players during rewind. Only immutable pose copies enter trace().
export function rewind(g,p,c) {
  const limit=p.bot?0:clamp(Math.ceil(p.ping*.06)+5,5,12);
  const ago=clamp(g.tick-(c.view||g.tick),0,limit);
  return g.history.at(-1-ago)||g.history[0];
}
function shoot(g,p,c,a) {
  const frame=rewind(g,p,c);
  const targets=frame.filter(t=>t.alive&&t.id!==p.id&&g.players[t.id].alive);
  const o=eye(p), dir=beam(p,a.id,a.index,g.tick*31+p.id);
  // Rules are installed by the solo simulation or the host of a Party room.
  const bonus=g.practice?.bonus(g,p,a);
  const result=bonus?{...bonus,damage:catalog[a.id].damage}:trace(o,dir,a.id,targets,g.fields);
  g.events.push({type:'shot',by:p.id,id:a.id,at:o,to:result.to,spark:!!result.spark});
  if (result.hit!==null) damage(g,g.players[result.hit],p,a.id,result.damage,result);
}
export function tick(g,inputs=new Map()) {
  g.tick++;
  const playing=g.phase==='live'||g.phase==='armed', shots=[];
  for (const p of g.players) {
    if (!p.alive||g.phase==='over') continue;
    if (p.flash>0) p.flash--;
    const raw=p.bot?think(g,p):inputs.get(p.id)||neutral(p);
    const c=g.practice&&playing?g.practice.control(g,p,raw):raw;
    p.yaw=c.yaw; p.pitch=c.pitch;
    if (!playing) {
      act(p,{...c,fire:false,blockFire:true,action:c.action==='drop'?'':c.action});
      continue;
    }
    if (move(p,c)) g.events.push({type:'step',at:point(p),by:p.id});
    p.use=c.use;
    pickup(g,p,c.action==='pickup');
    const event=act(p,c.use?{...c,fire:false}:c);
    if (event?.type==='drop') g.drops.push({...point(p),held:event.held,by:p.id,until:g.tick+60});
    if (event?.type==='throw') launch(g,p,event.id);
    if (event?.type==='shot') shots.push([p,c,event]);
  }
  if (playing) {
    g.history.push(g.players.map(pose));
    if (g.history.length>13) g.history.shift();
    for (const [p,c,a] of shots) if (p.alive) shoot(g,p,c,a);
    effects(g);
  }
  advanceRound(g);
}
function spotted(a,b,fields) {
  if (!a.alive||a.flash>30||!b.alive) return false;
  const o=eye(a), t=eye(b), facing=direction(a.yaw,a.pitch);
  if (dot(facing,{x:t.x-o.x,y:t.y-o.y,z:t.z-o.z})<distance(o,t)*.48) return false;
  return clear(o,t,fields)||clear(o,{...t,y:t.y-.39},fields);
}
function row(p) {
  const {id,team,name,bot,alive,kills,deaths,assists,mvp,money,ping}=p;
  return {id,team,squad:p.squad,tag:p.tag||null,name,bot,alive,kills,deaths,assists,mvp,money,ping};
}
function privateState(p) {
  const {brain,damageBy,points,...state}=p;
  return state;
}
export function snapshot(g,id,ack) {
  const me=g.players[id], team=g.players.filter(t=>t.team===me.team);
  const pov=me.alive?me:team.find(t=>t.alive)||me;
  const visible=g.players.filter(p=>p.team===me.team || (p.alive&&
    (clear(eye(pov),eye(p),g.fields)||clear(eye(pov),{...eye(p),y:eye(p).y-.45},g.fields))));
  const radar=g.players.filter(p=>p.alive&&p.team!==me.team&&team.some(t=>spotted(t,p,g.fields)))
    .map(({id,x,z})=>({id,x,z}));
  const events=g.events.filter(e=>{
    if (e.type==='hit') return e.by===id||e.target===id;
    return e.type==='plant'||distance(pov,e.at)<(e.type==='step'?13:38);
  });
  const carrier=!me.team&&team.find(t=>t.alive&&t.inv[5]);
  const {tick,phase,left,number,score,bomb,fields,projectiles,winner,reason,star}=g;
  return {arena:g.arena,duel:g.duel,size:g.size,
    ...(g.players.some(p=>p.bot)?{botLevel:g.botLevel}:{}),series:g.series,result:g.result,tick,phase,left,number,
    score:number>7?[score[1],score[0]]:score,bomb,fields,projectiles,winner,reason,star,
    carrier:carrier?point(carrier):null,ack,me:privateState(me),watch:pov===me?null:privateState(pov),events,radar,
    players:visible.map(p=>({...pose(p),team:p.team,hat:p.hat||0,shirt:p.shirt||0,agent:p.agent??0,skin:p.skin,blade:p.blade??0,travel:p.travel,state:p.state,ticks:p.ticks,gun:equipped(p).id})),
    board:g.players.map(row),feed:g.feed.filter(e=>tick-e.at<330),
    drops:g.drops.filter(d=>(d.held.id==='core'&&!me.team)||clear(eye(pov),{...d,y:d.y+.15}))};
}
