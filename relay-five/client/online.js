import {alias,directory,required} from './directory.js?v=ccdcf09ca76a';
const el=id=>document.getElementById(id);
const label={idle:'Lobby',link:'Joining',game:'Playing','1v1':'1v1 queue','5v5':'5v5 queue'};

// A count reflects active browser sessions, never simulated players.
export function onlineMenu(match) {
  const modal=el('onlinePanel'),list=el('presence'),buttons=[...modal.querySelectorAll('[data-queue]')];
  let last='',queued=false,latest;
  function draw(state) {
    latest=state;
    const {connected,mode,players,id,since}=state;
    const n=players.length;
    const badge=connected?n+' ONLINE':'– ONLINE';
    if(el('count').textContent!==badge) el('count').textContent=badge;
    el('count').classList.toggle('live',connected);
    if(!modal.open) return;
    const waiting=mode==='1v1'||mode==='5v5';
    const count=m=>players.filter(p=>p.mode===m).length;
    for(const b of buttons){
      const m=b.dataset.queue;
      b.disabled=!connected||waiting;
      b.classList.toggle('selected',m===mode);
      b.querySelector('small').textContent=count(m)+' / '+required(m)+' waiting';
    }
    el('cancelQueue').hidden=!waiting;
    const seconds=Math.max(0,Math.floor((Date.now()-since)/1000));
    el('queueState').textContent=!connected?'Connecting to the lobby…':waiting?
      'Searching for '+mode+' · '+count(mode)+' / '+required(mode)+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):
      'Select a queue to play with real people.';
    el('population').textContent=connected?'Online now · '+n:'Reconnecting';
    const fingerprint=players.map(p=>p.id+p.mode).join('');
    if(fingerprint===last) return;
    last=fingerprint;
    list.replaceChildren(...players.map(p=>{
      const row=document.createElement('li'),status=document.createElement('span');
      row.textContent=alias(p.id)+(p.id===id?' (you)':'');
      status.textContent=label[p.mode];row.append(status);return row;
    }));
  }
  const dir=directory({draw,channel:location.hostname.endsWith('.github.io')?'v5':'test-v5',
    match:info=>{
      if(!queued||!modal.open) {dir.state('idle');return;}
      queued=false;modal.close();match(info);
    }});
  function open(){el('error').textContent='';modal.showModal();draw(latest);}
  el('count').onclick=el('onlineOnly').onclick=open;
  el('leaveOnline').onclick=()=>modal.close();
  function cancel(){if(queued){queued=false;dir.state('idle');}}
  modal.onclose=cancel;
  el('cancelQueue').onclick=cancel;
  for(const b of buttons) b.onclick=()=>{queued=true;dir.state(b.dataset.queue);};
  window.addEventListener('pagehide',()=>dir.close());
  window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
  return mode=>dir.state(mode);
}
