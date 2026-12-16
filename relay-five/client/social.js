import {standings,boardURL} from './standings.js?v=433d46814059';
import {career,stats,validTag,rank,columns} from './career.js?v=433d46814059';
import {validCode} from './codes.js?v=433d46814059';
import {alias} from './directory.js?v=433d46814059';
const el=id=>document.getElementById(id);
const title={points:'Points',wins:'Wins',kills:'Kills'};
function node(tag,text,cls=''){
  const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
}
function action(text,click,cls=''){
  const n=node('button',text,cls);n.onclick=click;return n;
}
function podium(rows,global){
  const panel=node('div','','leaders');
  for(const field of columns){
    const lead=global?global[field][0]:rank(rows,field)[0];
    const cell=node('div','');
    cell.append(node('small',title[field]),node('b',lead?.name||'—'),node('strong',lead?.[field]??0));
    panel.append(cell);
  }
  return panel;
}
let storage;
try{storage=globalThis.localStorage;}catch{}
export const record=career(storage);
export function social(){
  const pane=el('social'),body=el('socialList'),note=el('socialHint');
  const live=new Map(),requests=new Set(),sent=new Set(),offers=new Map();
  const history=new Set(),ignored=new Set();
  let api={},view='online',focus='',field='points',match=null,signature='',final=false;
  const profile=()=>({tag:record.tag,...stats(record.me)});
  const world=standings(profile,storage,()=>{
    if(pane.open&&view==='rank')render();
    if(final)drawResult(match);
  });
  function reconnect(){
    world.sync();
    if(pane.open||final)world.refresh();
  }
  window.addEventListener('online',reconnect);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconnect();});
  setInterval(()=>{if(!document.hidden)reconnect();},30000);
  world.sync();
  const badge=()=>{
    const count=requests.size+offers.size;
    for(const b of document.querySelectorAll('[data-friends]')){
      b.dataset.count=count||'';b.classList.toggle('waiting',!!count);
    }
    el('incoming').hidden=!count;
    el('incoming').textContent=count+' new · Friends in match menu';
  };
  function refresh(players,me){
    const fingerprint=players.map(p=>p.id+p.mode+JSON.stringify(p.card)).join();
    if(fingerprint===signature)return;
    signature=fingerprint;live.clear();
    for(const p of players){
      if(p.id===me||!validTag(p.card?.tag)||record.tag===p.card.tag)continue;
      const card={...stats(p.card),tag:p.card.tag,name:alias(p.card.tag)};
      live.set(card.tag,{...card,id:p.id,mode:p.mode});
      record.observe(card);
    }
    if(pane.open)render();
    if(final)drawResult(match);
  }
  async function send(tag,kind,extra={}){
    const peer=live.get(tag);
    if(!peer||!await api.direct?.(peer.id,{kind,time:Date.now(),...extra})){
      note.textContent='Player offline. Try again when they return.';return false;
    }
    return true;
  }
  function message(p,msg){
    const tag=p.card?.tag;
    if(!validTag(tag)||!msg||ignored.has(tag)||!Number.isSafeInteger(msg.time)||
      Math.abs(Date.now()-msg.time)>120000)return;
    const key=tag+msg.kind+msg.time;
    if(history.has(key))return;
    history.add(key);if(history.size>500)history.delete(history.values().next().value);
    if(msg.kind==='add'&&!record.contacts.has(tag)){
      if(sent.delete(tag)){record.friend(tag,true);send(tag,'accept');}
      else requests.add(tag);
    }else if(msg.kind==='accept'&&sent.delete(tag))record.friend(tag,true);
    else if(msg.kind==='remove'){
      record.friend(tag,false);requests.delete(tag);sent.delete(tag);offers.delete(tag);
    }else if(msg.kind==='invite'&&typeof msg.code==='string'&&validCode(msg.code)&&[1,2,3,4,5].includes(msg.size)){
      offers.set(tag,{code:msg.code,size:msg.size,party:msg.party===true});
    }
    badge();if(pane.open)render();
  }
  function choose(id){view='profile';focus=id;note.textContent='';render();}
  function line(person,text){
    const b=action(person.name,()=>choose(person.tag),'person');
    b.append(node('small',text));return b;
  }
  function toolbar(){
    const group=node('div','','tabs');
    for(const key of columns){
      const b=action(title[key],()=>{field=key;render();});
      b.setAttribute('aria-pressed',String(field===key));group.append(b);
    }
    return group;
  }
  function render(){
    badge();body.replaceChildren();
    for(const b of pane.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view));
    const me=record.me,all=[me,...record.seen.values()];
    if(view==='rank'){
      const ranks=world.board;
      const state=ranks?'Global top 100':world.status?'Local results':'Loading global standings…';
      const info=node('p',state+(world.status?' · '+world.status+'  ': '  '),'fine');
      const link=node('a','Open global board');
      link.href=boardURL;link.target='_blank';link.rel='noopener noreferrer';
      info.append(link);
      if(ranks||world.status)body.append(podium(all,ranks));
      body.append(toolbar(),info);
      const list=ranks?ranks[field]:world.status?rank(all,field):[];
      if(ranks&&!list.length)body.append(node('p','Play a round to post the first score.'));
      for(const [i,p] of list.entries()){
        const name=(i+1)+'   '+p.name+(p.tag===me.tag&&ranks?' (you)':'');
        body.append(line({...p,name},p[field]+' '+title[field]));
      }
    }else if(view==='profile'){
      const person=focus===me.tag?me:world.find(focus)||record.seen.get(focus);
      if(!person){body.append(node('p','No profile available yet.'));return;}
      body.append(node('h2',person.name));
      const statsGrid=node('div','','numbers');
      for(const [name,value] of Object.entries({'K / D / A':[person.kills,person.deaths,person.assists].join(' / '),
        KDA:((person.kills+person.assists)/Math.max(1,person.deaths)).toFixed(2),
        Wins:person.wins,'Best streak':person.best,'Win streak':person.streak,'Total points':person.points,Matches:person.played})){
        const cell=node('div','');cell.append(node('small',name),node('b',value));statsGrid.append(cell);
      }
      body.append(statsGrid);
      if(focus===me.tag){body.append(node('p','Your public alias is '+alias(me.tag)+'.','fine'));return;}
      controls(person);
    }else{
      const pending=new Set([...offers.keys(),...requests]);
      for(const tag of pending){
        const p=record.seen.get(tag);if(!p)continue;
        body.append(node('b',p.name),controls(p,true));
      }
      const candidates=view==='friends'?[...record.seen.values()].filter(p=>record.contacts.has(p.tag)): [...live.values()];
      if(match&&view==='online'){
        for(const row of match.board.filter(r=>!r.bot&&r.id!==match.me.id&&validTag(r.tag)&&r.tag!==me.tag)){
          const card=record.seen.get(row.tag);
          if(card)body.append(line({...card,name:row.name},'In match · '+card.name));
        }
      }
      for(const p of candidates){
        const status=live.get(p.tag)?.mode;
        body.append(line(p,!status?'Offline':status==='idle'?'In lobby':status==='game'?'Playing':'Online'));
      }
      if(!body.childElementCount)body.append(node('p',view==='friends'?'Select an online player to send a friend request.':'You’re the only player here right now.','fine'));
    }
  }
  function controls(person,compact=false){
    const tag=person.tag,box=node('div','','friendActions');
    if(requests.has(tag)){
      box.append(action('Accept friend',async()=>{
        if(await send(tag,'accept')){requests.delete(tag);record.friend(tag,true);render();}
      }),action('Decline',()=>{requests.delete(tag);send(tag,'remove');render();}));
    }else if(!compact){
      if(record.contacts.has(tag))box.append(action('Remove friend',()=>{
        record.friend(tag,false);send(tag,'remove');render();
      }));
      else if(sent.has(tag))box.append(action('Cancel request',()=>{sent.delete(tag);send(tag,'remove');render();}));
      else if(live.has(tag))box.append(action('Add friend',async()=>{
        if(await send(tag,'add')){sent.add(tag);render();note.textContent='Friend request sent.';}
      }));
    }
    const offer=offers.get(tag);
    if(offer){
      const text=offer.size+'v'+offer.size+(offer.party?' · Party effects':'');
      box.append(action((api.busy?.()?'Leave & join ':'Join ')+text,()=>{
        offers.delete(tag);badge();pane.close();api.join(offer);
      }),action('Dismiss',()=>{offers.delete(tag);render();}));
    }
    if(!compact&&live.has(tag)){
      const current=api.current?.();
      if(current)box.append(action('Invite to this '+current.size+'v'+current.size,async()=>{
        if(await send(tag,'invite',current))note.textContent='Room invite sent.';
      }));
      const size=node('select','');size.setAttribute('aria-label','New match size');
      for(const n of [2,3,4,5,1])size.add(new Option(n+'v'+n,n));
      box.append(size,action(api.busy?.()?'Leave, host & invite':'Host & invite',async()=>{
        pane.close();
        const invite=await api.host(+size.value);
        if(invite)el('roomStatus').textContent=await send(tag,'invite',invite)?'Invite sent to '+person.name:'Friend went offline. Copy the link instead.';
      }));
      box.append(action('Mute requests',()=>{ignored.add(tag);requests.delete(tag);offers.delete(tag);view='friends';render();}));
    }
    if(!compact)body.append(box);
    return box;
  }
  function open(tab='online'){
    view=tab;focus=record.tag;note.textContent='';
    if(!pane.open)pane.showModal();render();
    if(tab==='rank')world.refresh();
  }
  for(const b of document.querySelectorAll('[data-friends]'))b.onclick=()=>open();
  for(const b of pane.querySelectorAll('[data-view]'))b.onclick=()=>open(b.dataset.view);
  el('socialClose').onclick=()=>pane.close();
  function update(s,fresh){
    match=s;
    if(record.track(s,fresh)){api.announce?.();world.sync();}
    if(final===!!s.result)return;
    final=!!s.result;
    const end=el('results');
    end.hidden=!final;
    if(final){drawResult(s);world.refresh();}
  }
  function drawResult(s){
    const end=el('results');
    const win=s.result.winner,score=s.result.score;
    const heading=win===null?'DRAW':win===s.me.squad?'VICTORY':'DEFEAT';
    const members=s.board.filter(p=>p.squad===win).map(p=>p.name);
    end.replaceChildren(node('small','FINAL · 14 ROUNDS'),node('h2',heading+'   '+score[s.me.squad]+' – '+score[1-s.me.squad]),
      node('p',members.join('  ·  ')||'Even match','fine'),podium([record.me,...record.seen.values()],world.board),
      node('p',world.board?'Global leaders · Friends for full rankings':'Local leaders · Waiting for global rankings','fine'));
  }
  return {profile,refresh,message,update,open,bind:props=>Object.assign(api,props),
    clear(){match=null;final=false;el('results').hidden=true;}};
}
