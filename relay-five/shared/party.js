// Arcade rules run inside this game's simulation. Only the browser hosting
// an advertised party can supply this configuration. Never parse it as input.
import {eye} from './movement.js?v=4c0c9f4e1a61';
import {angle,clear,flat,point,clamp} from './arena.js?v=4c0c9f4e1a61';
import {neutral} from './input.js?v=4c0c9f4e1a61';

export function rules(input={}) {
  const value=(n,min,max,def)=>Number.isFinite(n)?clamp(n,min,max):def;
  return {
    aim:['auto','silent','magic'].includes(input.aim)?input.aim:'off',
    silent:input.silent===true,noclip:input.noclip===true,
    target:['head','neck','chest','center','legs'].includes(input.target)?input.target:'chest',
    smoothX:value(input.smoothX,0,99,0),smoothY:value(input.smoothY,0,99,0),
    assist:value(input.assist,10,100,100),
    radius:value(input.radius,10,90,42),
    spin:!!input.spin,bubble:!!input.bubble,freeze:!!input.freeze,
    bounce:!!input.bounce,helmets:value(input.helmets,125,225,175)
  };
}
export function describe(settings) {
  if(!settings) return '';
  const opts=rules(settings);
  const aim={auto:'Aim bot',silent:'Silent aim',magic:'Magic bullet'};
  return [aim[opts.aim],opts.silent&&opts.aim==='auto'&&'Silent',opts.noclip&&'Flight',opts.bubble&&'Big heads',opts.spin&&'Dance',
    opts.freeze&&'Frozen bots',opts.bounce&&'Bounce'].filter(Boolean).join(' · ')||'Host controls ready';
}

export function partyRules(owner,options,online=true) {
  let opt=rules(options);
  function pick(g,through=false) {
    const from=eye(owner);
    let best,rank=Infinity;
    for (const target of g.players) {
      if ((!online&&!target.bot)||!target.alive||target.team===owner.team) continue;
      const h=target.height;
      const height={head:h-.17,neck:h-.36,chest:h-.51,center:h*.49,legs:h*.24}[opt.target];
      const to={x:target.x,y:target.y+height,z:target.z};
      const yaw=Math.atan2(to.x-owner.x,owner.z-to.z);
      const pitch=Math.atan2(to.y-from.y,flat(from,to));
      const offset=Math.hypot(angle(yaw-owner.yaw),pitch-owner.pitch);
      if(!through&&(offset>opt.radius*Math.PI/180||!clear(from,to,g.fields))) continue;
      const score=offset+.009*flat(from,to);
      if(score<rank) {rank=score;best={target,to,yaw,pitch};}
    }
    return best;
  }
  return {
    configure(input){opt=rules(input);},
    get settings(){return {...opt};},
    control(g,actor,c) {
      if(actor===owner)owner.flight=opt.noclip;
      if(actor.bot&&opt.freeze) return neutral(actor);
      if(actor.bot&&opt.spin) return {...neutral(actor),yaw:angle(actor.yaw+.119),jump:actor.grounded};
      if(opt.bounce&&actor.grounded&&!c.use) c={...c,jump:true};
      if(actor!==owner||opt.aim!=='auto'||owner.slot>2) return c;
      const lock=pick(g);
      if(!lock) return c;
      const weight=opt.assist/100;
      const x=weight*(1-opt.smoothX/100),y=weight*(1-opt.smoothY/100);
      return {...c,yaw:angle(c.yaw+angle(lock.yaw-c.yaw)*x),pitch:c.pitch+(lock.pitch-c.pitch)*y};
    },
    bonus(g,actor) {
      if(actor!==owner||owner.slot>2||(!['silent','magic'].includes(opt.aim)&&!(opt.aim==='auto'&&opt.silent))) return;
      const target=pick(g,opt.aim==='magic');
      if(!target) return;
      return {hit:target.target.id,to:point(target.to),zone:opt.target==='head'?'head':opt.target==='legs'?'legs':'body',spark:opt.aim==='magic'};
    },
    decorate(s){
      // Only pose copies change for the costume and dance effects.
      for(const a of s.players) {
        if(opt.bubble) a.bubble=opt.helmets/100;
        if(opt.spin&&a.id!==s.me.id) a.yaw=angle(a.yaw+s.tick*.099);
      }
      s.autoView=s.me.id===owner.id&&opt.aim==='auto'&&owner.alive&&owner.slot<=2;
      if(online) s.party={host:owner.id,...opt};
      return s;
    }
  };
}
