// For static web hosting. Use the same authoritative game rules, in this tab.
// Advance once per fixed client input tick, so backgrounding cannot burn a round.
import {game,tick,snapshot} from '../server/game.js?v=cf631f0238fa';
import {purchase} from '../server/rounds.js?v=cf631f0238fa';
import {sanitize} from '../shared/input.js?v=cf631f0238fa';

export function practice(join,deliver) {
  const g=game(join.arena), id=join.team===1?5:0, p=g.players[id];
  p.bot=false;
  p.name=String(join.name).replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,14)||'Pilot';
  p.skin=join.skin===1?1:0;
  let ack=0;
  function publish() {
    deliver(structuredClone(snapshot(g,id,ack)));
    g.events=[];
  }
  publish();
  return function dispatch(msg) {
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
