import {partyRules} from '../shared/party.js?v=4c0c9f4e1a61';
import {finish} from '../shared/finishes.js?v=4c0c9f4e1a61';
// The same fixed-tick rules as the dedicated server, hosted by one browser.
// Only sanitized player commands enter the simulation. Joining never respawns a seat.
import {game,tick,snapshot} from './game.js?v=4c0c9f4e1a61';
import {names,purchase} from './rounds.js?v=4c0c9f4e1a61';
import {sanitize,neutral} from '../shared/input.js?v=4c0c9f4e1a61';

export const VERSION=8;
export class Room {
  seats=new Map();
  started=false;
  constructor(arena,duel=false,onlineOnly=false,party=false,size=5,difficulty) {
    this.party=party===true;
    this.onlineOnly=onlineOnly;
    this.g=game(arena,duel,size,onlineOnly||duel?undefined:difficulty);
    this.limit=this.g.players.length;
  }
  add(key,join,send) {
    if (this.seats.has(key)||this.ended||this.seats.size>=this.limit) return false;
    const bots=this.g.players.filter(p=>p.bot);
    const attackOpen=bots.filter(t=>!t.team).length;
    const balanced=attackOpen>=bots.length-attackOpen?0:1;
    const side=join.team===0||join.team===1?join.team:balanced;
    const p=bots.find(t=>t.team===side&&t.alive)||bots.find(t=>t.team===side)
      ||bots.find(t=>t.alive)||bots[0];
    const name=String(join.name||'').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,14)||'Pilot';
    const duplicate=this.g.players.some(t=>!t.bot&&t.name===name);
    Object.assign(p,{name:duplicate?name.slice(0,11)+'-'+(p.id+1):name,
      bot:false,tag:typeof join.tag==="string"&&/^[a-f0-9]{24}$/.test(join.tag)?join.tag:null,hat:0,shirt:0,...finish(join),brain:{},ping:0});
    this.seats.set(key,{p,send,ack:0,lastSeq:0,queue:[],silence:0});
    if(key==='host'&&this.party) this.configure({});
    else this.roster();
    if (this.started) this.publish(this.seats.get(key));
    return true;
  }
  // This method lives on the host object. The message handler never dispatches here.
  configure(settings) {
    const host=this.seats.get('host');
    if(!host||!this.party||this.ended) return false;
    if(this.g.practice) this.g.practice.configure(settings);
    else this.g.practice=partyRules(host.p,settings);
    this.roster();
    return true;
  }
  remove(key) {
    const seat=this.seats.get(key);
    if (!seat) return;
    if((this.g.duel||this.onlineOnly)&&this.started) {
      // Never replace a duelist with a bot or let a late join inherit the score.
      this.seats.delete(key);
      this.ended=true;
      return;
    }
    const p=seat.p;
    Object.assign(p,{name:names[p.id],bot:true,tag:null,ping:0,brain:{},use:false,work:0});
    this.seats.delete(key);
    this.roster();
  }
  roster() {
    if (this.started) return;
    const players=this.g.players.filter(p=>!p.bot).map(({id,name,team})=>({id,name,team}));
    for (const s of this.seats.values())
      s.send({type:'roster',arena:this.g.arena,duel:this.g.duel,size:this.g.size,players,
        ...(!this.onlineOnly&&!this.g.duel?{botLevel:this.g.botLevel}:{}),me:s.p.id,party:this.g.practice?.settings||null});
  }
  start() {
    if (this.ended||this.started||!this.seats.size||((this.g.duel||this.onlineOnly)&&this.seats.size!==this.limit)) return;
    this.started=true;
    for(const seat of this.seats.values()) this.publish(seat);
  }
  receive(key,m) {
    const s=this.seats.get(key);
    if (this.ended||!this.started||!s||!m||typeof m!=='object') return;
    if (m.type==='buy'&&typeof m.id==='string') {
      if (!purchase(s.p,m.id,this.g.phase)) s.send({notice:'Purchase unavailable'});
    } else if (m.type==='input') {
      const cmd=sanitize(m.cmd);
      if (!cmd||cmd.seq<=s.lastSeq||cmd.seq>s.lastSeq+256) return;
      s.lastSeq=cmd.seq;
      if(s.queue.length>=8) s.queue.shift();
      s.queue.push(cmd);
    } else if(m.type==='pong'&&s.pingToken&&m.nonce===s.pingToken) {
      s.p.ping=Math.min(999,Math.round(performance.now()-s.sentAt));
      s.pingToken=0;
    }
  }
  publish(s) {
    // Detach mutable inventory arrays even on the host's loopback connection.
    const state=snapshot(this.g,s.p.id,s.ack);
    state.room=true;
    s.send(structuredClone(this.g.practice?this.g.practice.decorate(state):state));
  }
  step() {
    if (!this.started||this.ended) return;
    const inputs=new Map();
    for (const s of this.seats.values()) {
      const cmd=s.queue.shift();
      if(cmd) {
        s.silence=0;s.recent=cmd;s.ack=cmd.seq;inputs.set(s.p.id,cmd);
      } else if (s.recent&&++s.silence<=3) {
        const {use,duck,walk}=s.recent;
        inputs.set(s.p.id,{...neutral(s.p),use,duck,walk,gap:true});
      }
    }
    tick(this.g,inputs);
    if (this.g.tick%3) return;
    for (const s of this.seats.values()) {
      if(this.g.tick%60===0) {
        s.pingToken=this.g.tick;s.sentAt=performance.now();
        s.send({ping:s.pingToken});
      }
      this.publish(s);
    }
    this.g.events=[];
  }
}
