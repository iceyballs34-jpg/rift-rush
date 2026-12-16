import {finish} from '../shared/finishes.js?v=4c0c9f4e1a61';
// For static web hosting. Use the same authoritative game rules, in this tab.
// Advance once per fixed client input tick, so backgrounding cannot burn a round.
import {game,tick,snapshot} from '../server/game.js?v=4c0c9f4e1a61';
import {purchase} from '../server/rounds.js?v=4c0c9f4e1a61';
import {sanitize} from '../shared/input.js?v=4c0c9f4e1a61';

export function practice(join,deliver,solo=null) {
  const g=game(join.arena,false,5,join.botLevel), id=join.team===1?5:0, p=g.players[id];
  p.bot=false;
  p.name=String(join.name).replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,14)||'Pilot';
  Object.assign(p,finish(join));
  if(solo) g.practice=solo(p);
  let ack=0;
  function publish() {
    const s=structuredClone(snapshot(g,id,ack));
    deliver(g.practice?g.practice.decorate(s):s);
    g.events=[];
  }
  publish();
  return function dispatch(msg) {
    if(msg.type==='partySettings') {g.practice?.configure(msg.settings);return;}
    if (msg.type==='buy') {
      if (!purchase(p,msg.id,g.phase)) deliver({notice:'Purchase unavailable'});
      else publish();
    } else if (msg.type==='ready'&&g.phase==='freeze') {
      g.left=Math.min(g.left,20);
    } else if (msg.type==='input') {
      const cmd=sanitize(msg.cmd);
      if (!cmd||cmd.seq<=ack) return;
      ack=cmd.seq;
      tick(g,new Map([[id,cmd]]));
      if (g.tick%3===0) publish();
    }
  };
}
