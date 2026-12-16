import {clamp,angle} from '../shared/arena.js?v=433d46814059';
import {move} from '../shared/movement.js?v=433d46814059';
import {act} from '../shared/equipment.js?v=433d46814059';

export function simulate(p,c,phase) {
  if (!p.alive||phase==='over') return;
  p.yaw=c.yaw;p.pitch=c.pitch;
  if (phase==='freeze') return act(p,{...c,fire:false,action:c.action==='drop'?'':c.action});
  move(p,c);
  return act(p,c.use?{...c,fire:false}:c);
}
export class Prediction {
  pending=[];
  seq=0;
  accept(state) {
    const fresh=!this.state||state.number!==this.state.number;
    this.before=fresh?state:this.state;
    this.state=state;
    // Reject stale input at a round boundary. Never replay cosmetic effects.
    this.pending=fresh?[]:this.pending.filter(c=>c.seq>state.ack);
    this.local=structuredClone(state.me);
    for (const cmd of this.pending) simulate(this.local,cmd,state.phase);
    return fresh;
  }
  push(cmd) {
    cmd.seq=++this.seq;
    this.pending.push(cmd);
    if (this.pending.length>90) this.pending.shift();
    return simulate(this.local,cmd,this.state.phase);
  }
  sample(ms) {
    const a=this.before,b=this.state;
    const f=clamp(ms/50,0,1);
    const players=b.players.map(p=>{
      const older=a.players.find(q=>q.id===p.id);
      if (!older||!older.alive) return p;
      const out={...p};
      for (const k of ['x','y','z','pitch','travel','height','vx','vz']) out[k]=older[k]+(p[k]-older[k])*f;
      if(p.state==='inspect'&&older.state===p.state&&older.gun===p.gun&&older.ticks>=p.ticks)
        out.ticks=older.ticks+(p.ticks-older.ticks)*f;
      out.yaw=older.yaw+angle(p.yaw-older.yaw)*f;
      return out;
    });
    return {...b,players,view:Math.round(a.tick+(b.tick-a.tick)*f)};
  }
}
