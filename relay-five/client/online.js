import {alias,directory,required,isQueued} from './directory.js?v=4c0c9f4e1a61';
const el=id=>document.getElementById(id);
const label={idle:'Lobby',link:'Joining',game:'Playing'};
for(let i=1;i<=5;i++){
  const mode=i+'v'+i;
  label[mode]=mode+' queue';label['p'+mode]='Party '+mode;
}

// A count reflects active browser sessions, never simulated players.
export function onlineMenu(match,canLead,social) {
  const modal=el('onlinePanel'),list=el('presence'),buttons=[...modal.querySelectorAll('[data-queue]')];
  let last='',queued=false,latest,party=false;
  const tabs=[...modal.querySelectorAll('[data-rules]')];
  for(const b of tabs) b.onclick=()=>{party=b.dataset.rules==='party';draw(latest);};
  function draw(state) {
    latest=state;
    const {connected,mode,players,id,since}=state;
    social?.refresh(players,id);
    const n=players.length;
    const badge=connected?n+' ONLINE':'– ONLINE';
    if(el('count').textContent!==badge) el('count').textContent=badge;
    el('count').classList.toggle('live',connected);
    if(!modal.open) return;
    const waiting=isQueued(mode);
    for(const b of tabs){
      b.disabled=waiting;
      b.setAttribute('aria-pressed',String((b.dataset.rules==='party')===party));
    }
    el('partyNote').hidden=!party;
    const count=m=>players.filter(p=>p.mode===m).length;
    for(const b of buttons){
      const m=(party?'p':'')+b.dataset.queue;
      b.disabled=!connected||waiting;
      b.classList.toggle('selected',m===mode);
      b.querySelector('small').textContent=count(m)+' / '+required(m)+' waiting';
    }
    el('cancelQueue').hidden=!waiting;
    const seconds=Math.max(0,Math.floor((Date.now()-since)/1000));
    el('queueState').textContent=!connected?'Connecting to the lobby…':waiting?
      'Searching for '+(label[mode]||mode)+' · '+count(mode)+' / '+required(mode)+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):
      'Select a queue to play with real people.';
    el('population').textContent=connected?'Online now · '+n:'Reconnecting';
    const fingerprint=players.map(p=>p.id+p.mode).join('');
    if(fingerprint===last) return;
    last=fingerprint;
    list.replaceChildren(...players.map(p=>{
      const row=document.createElement('li'),status=document.createElement('span');
      row.textContent=alias((p.id===id?social?.profile().tag:p.card?.tag)||p.id)+(p.id===id?' (you)':'');
      status.textContent=label[p.mode]||p.mode+' queue';row.append(status);
      return row;
    }));
  }
  const dir=directory({draw,social,channel:location.hostname.endsWith('.github.io')?'v8':'test-v8',
    match:info=>{
      if(!queued||!modal.open) {dir.state('idle');return;}
      queued=false;modal.close();match(info);
    }});
  social?.bind({direct:dir.direct,announce:()=>dir.announce()});
  function open(){el('error').textContent='';modal.showModal();draw(latest);}
  el('count').onclick=el('onlineOnly').onclick=open;
  el('leaveOnline').onclick=()=>modal.close();
  function cancel(){if(queued){queued=false;dir.state('idle');}}
  modal.onclose=cancel;
  el('cancelQueue').onclick=cancel;
  for(const b of buttons) b.onclick=()=>{queued=true;dir.state((party?'p':'')+b.dataset.queue,party&&canLead());};
  window.addEventListener('offline',dir.suspend);
  window.addEventListener('online',dir.resume);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine!==false)dir.resume();});
  window.addEventListener('pagehide',()=>dir.close());
  window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
  return mode=>dir.state(mode);
}
