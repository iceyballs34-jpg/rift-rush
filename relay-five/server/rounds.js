import {HZ,flat,point,siteAt,clear} from '../shared/arena.js?v=5c571f528e30';
import {spawn,eye,speed} from '../shared/movement.js?v=5c571f528e30';
import {catalog,item,newKit,ready,equip,lockers,allowed} from '../shared/equipment.js?v=5c571f528e30';

export const HALF=7,ROUNDS=HALF*2;
export const FREEZE=15*HZ, LIVE=115*HZ, ARMED=40*HZ, INTERMISSION=5*HZ;
export const names=['Kite','Volt','Fable','Patch','Mars','Pixel','Echo','Finch','Lark','Glitch'];
export const credit = (p,n) => {p.money=Math.min(16000,p.money+n);};
export function player(id) {
  return {id,team:id<5?0:1,name:names[id],bot:true,agent:(id*5+4)%12,skin:16+(id*113)%1056,blade:12+(id*83)%788,ping:0,
    kills:0,deaths:0,assists:0,mvp:0,money:800,...spawn(id),...newKit()};
}
export function purchase(p,id,phase) {
  if (phase!=='freeze'||!p.alive||!Object.hasOwn(catalog,id)) return false;
  const spec=catalog[id];
  if (!allowed(p.team,id)||!spec.price || p.money<spec.price) return false;
  if (id==='kit') {
    if (p.duel||p.team!==1||p.kit) return false;
    p.kit=true;
  } else if (id==='vest'||id==='helm') {
    if (p.armor===100&&(id==='vest'||p.helmet)) return false;
    p.armor=100;
    if (id==='helm') p.helmet=true;
  } else if (spec.slot===4) {
    if (p.util.includes(id)||p.util.length===4) return false;
    p.util.push(id); p.inv[4]??=item(id);
  } else {
    if (p.inv[spec.slot]?.id===id) return false;
    p.inv[spec.slot]=item(id); equip(p,spec.slot);
  }
  p.money-=spec.price;
  return true;
}
export function startRound(g) {
  g.number++;
  const swap=g.number===HALF+1;
  if(swap)g.streak=[0,0];
  g.phase='freeze'; g.left=FREEZE;
  g.reason=''; g.star=''; g.winner=null; g.bomb=null;
  g.drops=[]; g.fields=[]; g.projectiles=[]; g.feed=[]; g.history=[];
  g.events=[];
  for (const p of g.players) {
    p.team=p.squad ^ Number(g.number>HALF);
    if(swap)p.money=800;
    if (!p.alive||g.duel||swap) Object.assign(p,newKit(p.team));
    if (!p.inv[2]) p.inv[2]=item(lockers[p.team][0]);
    p.inv[5]=null;
    for (const h of p.inv) if (h) Object.assign(h,item(h.id));
    Object.assign(p,spawn(5*p.team+p.lane),{alive:true,hp:100,flash:0,work:0,task:'',
      flight:false,safeSpot:null,damageBy:{},points:0,brain:{},use:false});
    if(!g.duel)p.x=(p.lane-(g.size-1)/2)*1.85;
    if(g.duel) Object.assign(p,{duel:true,money:8000,x:0,z:p.team?-11:11,yaw:p.team?Math.PI:0});
    ready(p);
  }
  if(g.duel) return;
  const carrier=g.players.find(p=>!p.team&&!p.bot)||g.players.find(p=>!p.team);
  carrier.inv[5]=item('core');
}
export function resetMatch(g) {
  g.series=(g.series||0)+1;g.result=null;
  g.score=[0,0];g.streak=[0,0];g.number=0;
  for (const p of g.players) {
    Object.assign(p,{kills:0,deaths:0,assists:0,mvp:0,money:800,alive:false});
  }
  startRound(g);
}
export function finish(g,team,reason) {
  if (g.phase==='over') return;
  g.phase='over';g.reason=reason;g.winner=team;g.score[team ^ Number(g.number>HALF)]++;
  conclude(g);
  g.streak[team]=0; g.streak[1-team]++;
  const best=g.players.filter(p=>p.team===team).sort((a,b)=>b.points-a.points)[0];
  best.mvp++; g.star=best.name;
  for (const p of g.players) {
    credit(p,p.team===team?3250:Math.min(3400,1400+500*(g.streak[p.team]-1)));
    p.work=0;p.task='';
  }
}
// Score belongs to the permanent squad, even when its color changes.
function conclude(g){
  g.left=g.number===HALF?7*HZ:INTERMISSION;
  if(g.number!==ROUNDS)return;
  const [a,b]=g.score;
  g.result={winner:a===b?null:a>b?0:1,score:[a,b]};
  g.left=16*HZ;
}
function interact(g,p) {
  const can=p.alive&&p.use&&p.grounded&&speed(p)<.6;
  const site=siteAt(p);
  const plant=can&&g.phase==='live'&&site&&p.inv[5];
  const defuse=can&&p.team===1&&g.bomb&&flat(p,g.bomb)<2.05
    &&clear(eye(p),{...g.bomb,y:g.bomb.y+.15});
  const task=plant?'Plant':defuse?'Defuse':'';
  if (task!==p.task||!task) p.work=0;
  p.task=task;
  if (!task) return;
  p.required=HZ*(plant?3:p.kit?5:10);
  if (++p.work<p.required) return;
  p.work=0;p.task='';credit(p,300);p.points+=3;
  if (plant) {
    g.bomb={...point(p),site:site.name};
    g.phase='armed';g.left=ARMED;
    p.inv[5]=null;
    if (p.slot===5) equip(p,p.inv[1]?1:p.inv[2]?2:3);
    g.events.push({type:'plant',at:point(p)});
  } else finish(g,1,'Core defused');
}
// Resolve elapsed time before a newly completed interaction. No extra grace tick.
export function advanceRound(g) {
  g.left--;
  if (g.phase==='freeze') {
    if (g.left<=0) {g.phase='live';g.left=g.duel?60*HZ:LIVE;}
    return;
  }
  if (g.phase==='over') {
    if (g.left<=0) {
      if (g.result) resetMatch(g);
      else startRound(g);
    }
    return;
  }
  if(g.duel) {
    const [a,b]=g.players;
    if(a.alive&&b.alive&&g.left>0) return;
    if(a.hp===b.hp) {
      Object.assign(g,{phase:'over',winner:null,reason:'Draw'});
      conclude(g);
      return;
    }
    return finish(g,a.hp>b.hp?a.team:b.team,a.alive&&b.alive?'More health at time':'Duel won');
  }
  if (g.left<=0) return g.bomb?finish(g,0,'Core discharged'):finish(g,1,'Time expired');
  if (!g.players.some(p=>p.alive&&p.team===1)) return finish(g,0,'Sector secured');
  if (!g.bomb&&!g.players.some(p=>p.alive&&p.team===0)) return finish(g,1,'Sector held');
  for (const p of g.players) {
    interact(g,p);
    if (g.phase==='over') break;
  }
}
