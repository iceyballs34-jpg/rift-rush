import {knives} from '../shared/finishes.js?v=4f409344160e';
import {maps,sites,walls,flat,clamp,siteAt,crossesSmoke} from '../shared/arena.js?v=4f409344160e';
import {eye} from '../shared/movement.js?v=4f409344160e';
import {allowed,catalog,equipped,scatter} from '../shared/equipment.js?v=4f409344160e';

export const el=id=>document.getElementById(id);
const html=(id,v)=>{if (el(id).innerHTML!==v) el(id).innerHTML=v;};
const touch=document.documentElement.classList.contains('touch')||matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1025;
const practice=document.documentElement.dataset.local==='true';
const teamName=['ATTACK','DEFEND'];
const label=(s,i)=>s.duel?(i?'CYAN':'ORANGE'):teamName[i];
const colors=['#ff8652','#59dafa'];
const paths={
  hp:'M14 2h8v6h6v8h-6v6h-8v-6H8V8h6z',
  vest:'M9 3l9-2 9 2v8q0 8-9 12-9-4-9-12z',
  helm:'M6 15C6-2 30-2 30 15h-8v6h-6l-3-6z',
  kit:'M6 7h24v14H6z M13 2h10v4H13z',
  gun:'M1 6h9V4h10v2h9v2h6v3H21l3 7h-6l-3-7h-3l-2 8H5l2-9H1z',
  pip:'M6 5h24v6H18l-2 9H9l2-10H6z',
  lens:'M0 7h12V5H9V2h13v3h-6v2h9v2h11v2H15l-4 7H6l2-7H0z',
  knife:'M1 15h12V8h3v3l19-7-6 9-13 3v4h-3v-2H1z',
  core:'M8 3h20v18H8z M12 6v12h12V6z M16 9h4v6h-4z',
  util:'M14 2h8v4h-8z M13 7h10l3 5v6l-4 4h-8l-4-4v-6z',
  smoke:'M4 16a5 5 0 0 1 5-7q3-10 11-4 8-2 8 6 9 4 2 9H8z',
  flash:'M20 0l-1 9 11-4-7 8 9 5-12-1-3 7-2-8-12 1 10-6-6-8 9 5z',
  fire:'M18 1q13 10 6 18l-6 4-7-4q-4-4 0-12l3 5z'
};
function icon(id) {
  const key=paths[id]?id:({1:'gun',2:'pip',4:'util'}[catalog[id]?.slot]||'util');
  return '<svg class="icon" viewBox="0 0 36 24"><path fill-rule="evenodd" d="'+paths[key]+'"/></svg>';
}
function clock(ticks) {
  const sec=Math.ceil(ticks/60);
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function teamStrip(s,i) {
  const rows=s.board.filter(p=>p.team===i);
  const chips=rows.map(p=>'<i class="'+(p.alive?'':'out')+'">'+(p.alive?p.name[0].toUpperCase():'×')+'</i>').join('');
  return '<div class="strip t'+i+'">'+chips+'<small>'+rows.filter(p=>p.alive).length+' UP</small><b>'+s.score[i]+'</b></div>';
}
function radar(s,p,sounds,now) {
  const ctx=el('radar').getContext('2d');
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,420,420);
  ctx.translate(210,210);ctx.scale(5.75,5.75);
  function dot(x,z,r,color,outline=false) {
    ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);
    ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=.4;
    if (outline) ctx.stroke();else ctx.fill();
  }

  dot(0,0,36,'#0b1824e6');dot(0,0,35.55,'#9fb2b95e',true);
  ctx.fillStyle='#233340';if(s.duel) {ctx.scale(11/5.75,11/5.75);ctx.fillRect(-11,-14,22,28);}
  else ctx.fillRect(-24,-26,48,52);
  ctx.fillStyle='#57656b';
  for (const b of walls) ctx.fillRect(b.x0,b.z0,b.w,b.d);
  for (const a of sites) {
    dot(a.x,a.z,4.4,'#fed07344');
    ctx.fillStyle='#ffde8a';ctx.textAlign='center';ctx.font='bold 4.5px Arial';
    ctx.fillText(a.name,a.x,a.z+1.6);
  }
  for (const f of s.fields) dot(f.x,f.z,f.radius,f.kind==='smoke'?'#dbe3e782':'#ff82518a');
  for (const a of s.players) if (a.id!==p.id&&a.alive&&a.team===p.team) dot(a.x,a.z,1.15,colors[a.team]);
  for (const a of s.radar) dot(a.x,a.z,1.25,'#ff4657');
  for (const e of sounds) dot(e.at.x,e.at.z,1.2+(now-e.time)/170,'#ffce8b',true);
  const core=s.bomb||s.drops.find(d=>d.held.id==='core')||s.carrier;
  if (core) dot(core.x,core.z,1.95,'#ffce45',true);
  ctx.translate(p.x,p.z);ctx.rotate(p.yaw);
  ctx.beginPath();ctx.moveTo(0,-2.4);ctx.lineTo(1.6,1.65);ctx.lineTo(0,.82);ctx.lineTo(-1.6,1.65);
  ctx.fillStyle='white';ctx.fill();
}
export function shop(s) {
  const p=s.me;
  let body='<div class="heading">Buy phase <span>$'+p.money+'</span><button data-close="1">CLOSE &nbsp; B</button></div><div class="grid">';
  for (const category of ['Pistols','SMGs','Rifles','Scoped','Gear','Grenades']) {
    body+='<div><h4>'+category+'</h4>';
    for (const [id,v] of Object.entries(catalog)) {
      if (!allowed(p.team,id)||v.group!==category||(s.duel&&id==='kit')) continue;
      const owned=p.inv.some(h=>h?.id===id)||p.util.includes(id)||
        (id==='vest'&&p.armor===100)||(id==='helm'&&p.helmet&&p.armor===100)||(id==='kit'&&p.kit);
      const restricted=id==='kit'&&!p.team;
      const style=v.burst?'Burst':v.zoom?v.zoom+' zoom':v.auto?'Auto':'Single';
      const stats=v.mag?'<em>'+style+' · '+v.mag+' rounds</em>':'';
      const disabled=restricted||owned||p.money<v.price;
      body+='<button data-id="'+id+'" '+(disabled?'disabled':'')+'>'+icon(v.zoom?'lens':id)+'<b>'+v.name+'</b>'+stats+'<small>'+
        (restricted?'DEFENSE ONLY':owned?'EQUIPPED':'$'+v.price)+'</small></button>';
    }
    body+='</div>';
  }
  if (touch) body=body.replace('CLOSE &nbsp; B','CLOSE');
  html('shop',body+'</div><aside>Purchases replace the item in the same slot. Select the utility slot to cycle items.</aside>');
}
export function board(s) {
  let body='<div class="heading">'+maps[s.arena].name+(s.duel?' / DUEL':'')+' <small>ROUND '+s.number+' &nbsp; / 14 &nbsp; · HALF '+(s.number>7?2:1)+'</small></div>';
  for (const i of [0,1]) {
    body+='<table><thead><tr class="t'+i+'"><th>'+label(s,i)+' &nbsp; '+s.score[i]+'</th><th>K</th><th>D</th><th>A</th><th>★ MVP</th><th>CASH</th><th>PING</th></tr></thead><tbody>';
    for (const a of s.board.filter(a=>a.team===i).sort((a,b)=>b.kills-a.kills)) {
      body+='<tr class="'+(a.id===s.me.id?'mine ':'')+(a.alive?'':'out')+'"><td>'+a.name+(a.bot?' <small>BOT</small>':'')+'</td>'+
        [a.kills,a.deaths,a.assists,a.mvp,'$'+a.money,a.bot?'–':a.ping+' ms'].map(v=>'<td>'+v+'</td>').join('')+'</tr>';
    }
    body+='</tbody></table>';
  }
  html('scores',body);
}
export function update(s,p,fx,now) {
  const h=equipped(p);
  html('bank','$'+s.me.money+' <small class="t'+s.me.team+'">'+label(s,s.me.team)+'</small>');
  html('top',teamStrip(s,0)+'<strong class="'+(s.bomb?'armed':'')+'">'+clock(s.left)+'</strong>'+teamStrip(s,1));
  html('feed',s.feed.map(e=>'<div><b class="t'+e.team+'">'+e.from+'</b> '+icon(e.id)+
    (e.head?' ◎':'')+(e.through?' ▥':'')+(e.smoked?' '+icon('smoke'):'')+' '+e.to+'</div>').join(''));
  html('health',icon('hp')+p.hp+' '+icon(p.helmet?'helm':'vest')+p.armor+(p.kit?' '+icon('kit'):''));
  const slots=p.inv.slice(1).map((a,i)=>'<div data-control="slot" data-slot="'+(i+1)+'" class="'+(i+1===p.slot?'active':'')+'">'+
    (i===3?p.util.map(icon).join(''):a?(touch?'':(a.id==='knife'?(knives[p.blade]||knives[0])[0]:catalog[a.id].name)+' ')+icon(a.id):'–')+(touch?'':' <kbd>'+(i+1)+'</kbd>')+'</div>').join('');
  html('kit',slots+'<strong>'+(p.state==='reload'?'RELOADING':catalog[h.id].mag?h.ammo+
    ' <small>/ '+h.reserve+'</small>':h.id==='knife'?(knives[p.blade]||knives[0])[0]:catalog[h.id].name)+'</strong>');
  let msg='',hint='';
  if (s.phase==='over') {
    msg=s.winner===null?'<b>DRAW</b><br>Equal health':'<b class="t'+s.winner+'">'+label(s,s.winner)+' WINS '+('ROUND '+s.number)+'</b><br>'+
      s.reason+' &nbsp; · &nbsp; ★ '+s.star;
    if(s.number===7)msg+='<br>HALFTIME · SWITCHING SIDES';
    if(s.result)msg='';
  } else if (s.phase==='freeze') {
    msg=touch?'':('ROUND '+s.number+' &nbsp; · &nbsp; <kbd>B</kbd> BUY'+(practice&&!s.room?' &nbsp; <kbd>ENTER</kbd> READY':''));

    hint=s.number===8?'Sides switched · New loadout':s.duel?'1v1 · Elimination · 14 rounds':p.team?'Defend sites A and B':p.inv[5]?'Carry the core to A or B':'Protect the core carrier';
  } else if (s.bomb) msg='CORE ACTIVE &nbsp; / &nbsp; '+s.bomb.site;
  if (s.result)hint='';
  else if (!s.me.alive) hint=s.watch?'Spectating '+p.name:'Waiting for the next round';
  else if (p.task) hint=p.task+' in progress';
  else if (s.bomb&&p.team&&flat(p,s.bomb)<2.05) hint='Hold E to defuse';
  else if (p.inv[5]&&siteAt(p)) hint='Hold E to plant the core';
  else {
    const drop=s.drops.find(d=>flat(p,d)<1.6&&d.held.id!=='core'&&allowed(p.team,d.held.id));
    if (drop) hint='X  ·  Pick up '+catalog[drop.held.id].name;
    else if (h.reserve&&!h.ammo) hint='R  ·  Reload';
  }
  if (fx.noticeUntil>now) hint=fx.notice;
  if (touch) {
    el('prompt').dataset.control=hint.startsWith('X  ')?'pickup':'look';
    hint=hint.replace('Hold E','Hold Use').replace('R  ·  Reload','Reload').replace('X  ·  Pick up','Tap for');
  }
  html('message',msg);el('prompt').textContent=hint;
  el('progress').hidden=!p.work;
  el('progress').firstChild.style.width=(100*p.work/(p.required||1))+'%';
  el('reticle').style.setProperty('--gap',Math.round(fx.settings.gap+(fx.settings.dynamic?scatter(p)*145+fx.kick*5:0))+'px');
  el('scope').hidden=!p.zoom;el('reticle').hidden=!!p.zoom||!p.alive;
  el('whiteout').style.background=el('gentle').checked?'#8e949a':'#fff';
  el('whiteout').style.opacity=clamp(p.flash/55,0,1);
  el('mist').style.opacity=crossesSmoke(eye(p),eye(p),s.fields)?1:0;
  const marker=el('marker'),remain=fx.hit-now;
  marker.hidden=remain<=0;
  if(remain>0){
    const t=remain/fx.duration;
    marker.dataset.rank=fx.rank;
    marker.style.opacity=Math.min(1,t*2.5);
    marker.style.scale=1+(.33*t*t+.065*(fx.rank-1))*fx.settings.motion/100;
  }
  el('hurt').style.opacity=clamp((fx.hurt-now)/420,0,1);
  radar(s,p,fx.sounds,now);
}
