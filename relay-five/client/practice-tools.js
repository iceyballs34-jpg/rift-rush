import {eye} from '../shared/movement.js?v=ccdcf09ca76a';
import {angle,clear,flat,point} from '../shared/arena.js?v=ccdcf09ca76a';
import {neutral} from '../shared/input.js?v=ccdcf09ca76a';

// This is a local UI lock, not server authorization. Nothing here conveys
// privileges to a peer. Only a solo simulation can attach these callbacks.
export async function verify(text){
  const bytes=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',bytes.encode(text.replaceAll("'",'’')),'PBKDF2',false,['deriveBits']);
  const raw=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:650000,
    salt:bytes.encode('8e31bb449e1d2176e0ddab03b2ffd3ba')},key,256);
  return [...new Uint8Array(raw)].map(n=>n.toString(16).padStart(2,'0')).join('')===
    'a6c738daa355e64adfa98ab1105f062ab82e87c37ea60bbb5cdbfe0fddf057a9';
}

export function soloRules(p,options){
  function pick(g,through=false){
    const from=eye(p);
    let best,rank=Infinity;
    for(const bot of g.players){
      if(!bot.bot||!bot.alive||bot.team===p.team) continue;
      const to={...eye(bot),y:eye(bot).y-.42};
      const yaw=Math.atan2(to.x-p.x,p.z-to.z);
      const pitch=Math.atan2(to.y-from.y,flat(from,to));
      const offset=Math.hypot(angle(yaw-p.yaw),pitch-p.pitch);
      if(!through&&(offset>.72||!clear(from,to,g.fields))) continue;
      const cost=offset+.009*flat(from,to);
      if(cost<rank) {rank=cost;best={bot,to,yaw,pitch};}
    }
    return best;
  }
  return {
    control(g,actor,c) {
      if(actor.bot) {
        if(options.freeze) return neutral(actor);
        if(options.spin) return {...neutral(actor),yaw:angle(actor.yaw+.119),jump:actor.grounded};
        return c;
      }
      if(actor!==p||options.aim!=='auto'||p.slot>2) return c;
      const lock=pick(g);
      return lock?{...c,yaw:lock.yaw,pitch:lock.pitch}:c;
    },
    bonus(g,actor,event){
      if(actor!==p||p.slot>2||!['silent','magic'].includes(options.aim)) return;
      const target=pick(g,options.aim==='magic');
      if(!target) return;
      return {hit:target.bot.id,to:point(target.to),zone:'body',spark:options.aim==='magic'};
    },
    decorate(s){
      if(options.bubble) for(const a of s.players) if(a.id!==p.id) a.bubble=true;
      s.autoView=options.aim==='auto'&&p.alive&&p.slot<=2;
      return s;
    }
  };
}
