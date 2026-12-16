import {clamp,angle,HZ,distance} from '../shared/arena.js?v=4f409344160e';
import {move} from '../shared/movement.js?v=4f409344160e';
import {act} from '../shared/equipment.js?v=4f409344160e';

export function simulate(p,c,phase) {
  if (!p.alive||phase==='over') return;
  p.yaw=c.yaw;p.pitch=c.pitch;
  if (phase==='freeze') return act(p,{...c,fire:false,blockFire:true,action:c.action==='drop'?'':c.action});
  move(p,c);
  return act(p,c.use?{...c,fire:false}:c);
}
export class Prediction {
  pending=[];
  seq=0;
  frames=[];
  stale(next){
    const last=this.state;
    return !!last&&(next.series<last.series||
      (next.series===last.series&&(next.tick<last.tick||next.number<last.number||next.ack<last.ack)));
  }
  accept(state,arrival=performance.now()) {
    if(this.stale(state))return false;
    const fresh=!this.state||state.number!==this.state.number||state.series!==this.state.series;
    const delta=fresh?0:state.tick-this.state.tick;
    if(fresh||delta>12){
      this.frames=[];this.jitter=0;this.cursor=state.tick;this.lastSample=null;this.intent=null;
    }else if(delta===0){
      this.frames.pop(); // A same-tick buy refresh is not a new animation frame.
    }else{
      const variance=Math.abs((arrival-this.arrival)*HZ/1000-delta);
      this.jitter+=.15*(Math.min(4,variance)-this.jitter);
    }
    this.arrival=arrival;
    this.frames.push(state);
    if(this.frames.length>7)this.frames.shift();
    this.before=fresh?state:this.state;
    this.state=state;
    // Reject stale input at a round boundary. Never replay cosmetic effects.
    this.pending=fresh?[]:this.pending.filter(c=>c.seq>state.ack);
    this.local=structuredClone(state.me);
    for (const cmd of this.pending) simulate(this.local,cmd,state.phase);
    return fresh;
  }
  push(cmd) {
    cmd.seq=++this.seq;this.intent=cmd;
    this.pending.push(cmd);
    if (this.pending.length>90) this.pending.shift();
    return simulate(this.local,cmd,this.state.phase);
  }
  // Predict only the fractional part of this render frame. Never feed the
  // visual probe back to simulation or synthesize a new action.
  cameraPlayer(fraction){
    const p=this.local;
    if(!this.intent||!p.alive||p.flight||!['live','armed'].includes(this.state.phase))return p;
    const probe={...p};
    move(probe,{...this.intent,jump:false,duck:p.height<1.5});
    if(distance(probe,p)>.3)return p;
    const out={...p},f=clamp(fraction,0,1);
    for(const k of ['x','y','z'])out[k]+=(probe[k]-p[k])*f;
    return out;
  }
  sample(ms) {
    const b=this.state,frames=this.frames;
    const time=this.arrival+ms;
    // A 20 Hz stream normally plays one snapshot behind. Uneven arrivals
    // buy up to two ticks of additional room, within the rewind allowance.
    const desired=Math.min(b.tick,b.tick-3-Math.min(2,this.jitter*1.5)+ms*HZ/1000);
    if(this.lastSample===null||time-this.lastSample>220)this.cursor=Math.max(this.cursor,desired);
    else {
      const dt=Math.max(0,time-this.lastSample)*HZ/1000;
      const error=desired-(this.cursor+dt);
      this.cursor+=dt*clamp(1+error*.2,.78,1.22);
    }
    this.lastSample=time;
    this.cursor=clamp(this.cursor,Math.max(frames[0].tick,b.tick-6),b.tick);
    const hi=frames.findIndex(s=>s.tick>=this.cursor);
    let a=frames[Math.max(0,hi-1)],next=frames[hi];
    let f=next.tick===a.tick?1:(this.cursor-a.tick)/(next.tick-a.tick);
    if(this.before!==b&&this.before.tick===b.tick&&frames.length===1){
      a=this.before;next=b;f=clamp(ms/50,0,1);
    }
    // Always use current visibility. Never restore a pose after occlusion,
    // a death, a seat change or a discontinuous jump across the map.
    const players=b.players.map(p=>{
      if(!p.alive)return p;
      const old=a.players.find(q=>q.id===p.id),to=next.players.find(q=>q.id===p.id);
      if(!old?.alive||!to?.alive||distance(old,to)>2||distance(to,p)>2)return p;
      for(let i=hi;i<frames.length;i++){
        const frame=frames[i];
        if(!frame.players.some(q=>q.id===p.id&&q.alive))return p;
        const row=frame.board?.[p.id],latest=b.board?.[p.id];
        if(row?.tag!==latest?.tag||row?.name!==latest?.name)return p;
      }
      const out={...p};
      for(const k of ['x','y','z','pitch','travel','height','vx','vy','vz'])
        out[k]=old[k]+(to[k]-old[k])*f;
      if(p.state==='inspect'&&old.state===p.state&&to.state===p.state&&
          old.gun===p.gun&&to.gun===p.gun&&old.ticks>=to.ticks&&to.ticks>=p.ticks)
        out.ticks=old.ticks+(to.ticks-old.ticks)*f;
      out.yaw=old.yaw+angle(to.yaw-old.yaw)*f;
      return out;
    });
    return {...b,players,view:Math.round(this.cursor)};
  }
}
