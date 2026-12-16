import {knives,wraps,price,agents,baseKnives,baseWraps,modelSkin,modelCount,palettes,families} from '../shared/finishes.js?v=4f409344160e';
import {catalog,INSPECT_TICKS} from '../shared/equipment.js?v=4f409344160e';
import {HZ} from '../shared/arena.js?v=4f409344160e';
import {displayItem,tryOn,PREVIEW_LOOP} from './models.js?v=4f409344160e';

const lists={skin:wraps,blade:knives};
const el=id=>document.getElementById(id);
const group=(kind,row)=>row[3]||(kind==='skin'?'Originals':row[0]);
const titles={skin:'Gun wraps',blade:'Melee'};

// Introduce one example from each pattern or silhouette before the rest of
// the catalog. Stable numeric IDs remain independent of display order.
export function order(kind){
  const start=kind==='skin'?baseWraps:baseKnives;
  const picks=kind==='skin'?[599,845,975,1046,1071,119,39,8]:[534,581,629,777,326,759,230,2];
  const priority=new Set(picks);
  if(kind==='blade')for(let j=0;j<modelCount;j++)priority.add(modelSkin(j));
  else for(let i=0;i<lists[kind].length-start;i+=palettes.length){
    priority.add(start+i+((i/palettes.length)*11+3)%palettes.length);
  }
  for(const i of lists[kind].keys())priority.add(i);
  return [...priority];
}
const ids={skin:order('skin'),blade:order('blade')};
export function results(kind,bag,text='',line='',scope='all'){
  const terms=text.trim().toLowerCase().split(/\s+/);
  return ids[kind].filter(i=>{
    const row=lists[kind][i];
    if(line&&group(kind,row)!==line)return false;
    if(scope==='star'&&!bag.favorite(kind,i))return false;
    if(scope==='owned'&&!bag.has(kind,i)||scope==='locked'&&bag.has(kind,i))return false;
    const name=(row[0]+' '+group(kind,row)+' '+String(i+1).padStart(3,'0')).toLowerCase();
    return terms.every(term=>name.includes(term));
  });
}
export function studio(bag,update){
  const panel=el('closet'),query=el('findSkin'),line=el('skinLine'),scope=el('scopeList');
  const picker=el('wrapPreview'),grid=el('swatches'),outfit=el('outfit'),zone=el('turnZone');
  const buttons=panel.querySelectorAll('[data-kind]');
  let kind='skin',index=bag.selected(kind),weapon='arc',inHand=false,previewStart=0;
  let matches=[],page=0,drag=null,angle=0,pitch=0,zoom=1;
  const compact=()=>innerWidth<=730&&innerHeight>=innerWidth;
  const pageSize=()=>compact()?4:innerHeight<560?4:innerHeight<740?6:8;
  // Only the preview clock is adjustable. Scrubbing never sends an input or
  // modifies the clock used in a live match.
  const timeline=el('motionTime'),toggle=el('motionToggle'),rate=el('motionRate');
  let paused=false,speed=1,position=0;
  timeline.max=String(INSPECT_TICKS);
  function pause(value){
    paused=value;
    toggle.textContent=value?'▶':'Ⅱ';
    toggle.setAttribute('aria-label',value?'Play inspection':'Pause inspection');
    previewStart=performance.now()/1000;
  }
  function restart(){
    position=0;timeline.value='0';pause(false);
  }
  toggle.onclick=()=>pause(!paused);
  rate.onclick=()=>{
    speed=speed===1?.5:speed===.5?.25:1;
    rate.textContent=speed+'×';
  };
  timeline.oninput=()=>{
    position=timeline.valueAsNumber/HZ;
    pause(true);
  };
  el('motionStyle').onchange=restart;
  for(const [i,name] of agents.entries()) el('agent').add(new Option(name,String(i)));
  el('agent').onchange=e=>bag.operator(Number(e.target.value));
  for(const [id,item] of Object.entries(catalog))if(item.mag)picker.add(new Option(item.name,id));
  picker.value=weapon;
  picker.onchange=()=>{weapon=picker.value;restart();};
  function toggleView(){
    inHand=!inHand;restart();
    el('tryOn').setAttribute('aria-pressed',String(inHand));
    el('tryOn').textContent=inHand?'Turntable · F':'Inspect · F';
    el('lensControl').hidden=el('rotateReset').hidden=inHand;
    zone.hidden=inHand;
    el('playback').hidden=!inHand;
    el('studioText').textContent=(inHand?'In-hand preview':'Drag to rotate')+' · 20 PT per kill · 200 PT per unlock';
  }
  el('tryOn').onclick=toggleView;
  panel.onkeydown=e=>{
    if(e.repeat||e.target.type==='search'||e.target.type==='text')return;
    if(e.code!=='KeyF'&&['INPUT','SELECT'].includes(e.target.tagName))return;
    if(e.code==='KeyF'){e.preventDefault();toggleView();}
    if(e.code==='ArrowRight')move(1);
    if(e.code==='ArrowLeft')move(-1);
  };
  zone.onpointerdown=e=>{
    zone.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,angle,pitch};
  };
  zone.onpointermove=e=>{
    if(!drag)return;
    angle=drag.angle+(e.clientX-drag.x)*.012;
    pitch=Math.max(-1.2,Math.min(1.2,drag.pitch+(e.clientY-drag.y)*.009));
  };
  zone.onlostpointercapture=()=>drag=null;
  el('zoomItem').oninput=e=>zoom=e.target.valueAsNumber/100;
  el('rotateReset').onclick=()=>{angle=pitch=0;zoom=1;el('zoomItem').value='100';};
  function presets(){
    const saved=+outfit.value||0;
    outfit.replaceChildren();
    for(let i=0;i<3;i++){
      const entry=bag.preset(i);
      const name=entry&&agents[entry.agent]?agents[entry.agent]:'Empty';
      const option=new Option('Set '+(i+1)+' · '+name,String(i));
      if(entry)option.title=[wraps[entry.skin]?.[0],knives[entry.blade]?.[0]].join(' / ');
      outfit.add(option);
    }
    outfit.value=String(saved);
    el('wearKit').disabled=!bag.preset(saved);
  }
  outfit.onchange=()=>{el('wearKit').disabled=!bag.preset(+outfit.value);};
  el('saveKit').onclick=()=>{
    bag.store(+outfit.value);presets();
    const load=bag.loadout();
    el('localSave').textContent='Saved '+agents[load.agent]+' · '+wraps[load.skin][0]+' · '+knives[load.blade][0];
  };
  el('wearKit').onclick=()=>{
    if(!bag.wear(+outfit.value))return;
    category(kind);el('localSave').textContent='Equipped outfit '+(+outfit.value+1);
  };
  function card(i){
    const row=lists[kind][i],[name,a,b]=row,button=document.createElement('button');
    const icon=document.createElement('i'),label=document.createElement('span'),tag=document.createElement('small');
    icon.style.setProperty('--a',a);icon.style.setProperty('--b',b);icon.style.setProperty('--m',row[4]||b);
    const family=kind==='skin'?row[3]:wraps[row[6]]?.[3];
    const design=families.indexOf(family);
    icon.className=kind==='skin'&&i===8?'spectrum':(kind==='skin'&&i===13)||design===4?'stars':'design'+((design>=0?design:i)%6);
    icon.style.setProperty('--tilt',((design*37+90)%180)+'deg');
    label.textContent=(bag.favorite(kind,i)?'★ ':'')+name;
    tag.textContent=bag.selected(kind)===i?'Equipped':bag.has(kind,i)?'Owned':price+' PT';
    button.append(icon,label,tag);
    button.title=name;button.setAttribute('aria-pressed',String(i===index));
    button.onclick=()=>{index=i;draw();};
    return button;
  }
  function draw(){
    update();restart();presets();
    const size=pageSize(),start=page*size,end=Math.min(start+size,matches.length);
    grid.replaceChildren(...matches.slice(start,end).map(card));
    if(!matches.length){
      const no=document.createElement('button');
      no.textContent='No matches · Clear filters';no.onclick=()=>category(kind);grid.append(no);
    }
    el('pageInfo').textContent=matches.length?(start+1)+'–'+end+' / '+matches.length:'0 results';
    el('prevSkins').disabled=page===0;el('nextSkins').disabled=end>=matches.length;
    el('surprise').disabled=matches.length<2;
    el('studio').hidden=!matches.length;
    if(index===undefined)return;
    const row=lists[kind][index],active=index===bag.selected(kind),owned=bag.has(kind,index);
    el('modelLabel').textContent=row[0];picker.hidden=kind!=='skin';
    const family=kind==='skin'?row[3]:wraps[row[6]]?.[3];
    el('artTag').textContent=(kind==='skin'?'WRAP':'BLADE')+'  /  '+String(index+1).padStart(3,'0')+'   ·   '+(family||'Originals');
    el('dock').style.setProperty('--finish',row[1]);
    const favorite=el('favorite'),star=bag.favorite(kind,index);
    favorite.setAttribute('aria-pressed',String(star));favorite.textContent=star?'★':'☆';
    const buy=el('purchase');
    buy.disabled=active||(!owned&&bag.coins<price);
    buy.textContent=active?'Equipped':owned?'Equip '+row[0]:bag.coins>=price?'Buy & equip · '+price+' PT':
      'Need '+(price-bag.coins)+' more PT';
  }
  function refilter(keep=false){
    matches=results(kind,bag,query.value,line.value,scope.value);
    const position=keep?Math.max(0,matches.indexOf(index)):0;
    index=matches[position];page=Math.floor(position/pageSize());draw();
  }
  function category(next){
    kind=next;index=bag.selected(kind);query.value='';scope.value='all';
    line.replaceChildren(new Option(kind==='skin'?'Patterns':'Models',''));
    for(const title of new Set(lists[kind].map(row=>group(kind,row))))line.add(new Option(title,title));
    for(const b of buttons){
      b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
      b.textContent=titles[b.dataset.kind]+' · '+lists[b.dataset.kind].length;
    }
    refilter(true);
  }
  function move(dir){
    const next=(page+dir)*pageSize();
    if(next<0||next>=matches.length)return;
    page+=dir;index=matches[next];draw();
  }
  el('prevSkins').onclick=()=>move(-1);el('nextSkins').onclick=()=>move(1);
  el('surprise').onclick=()=>{
    const n=matches.length;
    if(n<2)return;
    const pos=(matches.indexOf(index)+1+Math.floor(Math.random()*(n-1)))%n;
    page=Math.floor(pos/pageSize());index=matches[pos];draw();
  };
  el('favorite').onclick=()=>{bag.star(kind,index);refilter(true);};
  el('purchase').onclick=()=>{bag.use(kind,index);refilter(true);};
  for(const b of buttons)b.onclick=()=>category(b.dataset.kind);
  query.oninput=line.onchange=scope.onchange=()=>refilter();
  window.addEventListener('storage',()=>{bag.read();if(panel.open)refilter(true);else update();});
  window.addEventListener('resize',()=>{if(panel.open)refilter(true);});
  function open(){
    bag.read();category(kind);
    el('lobby').classList.add('viewing');panel.showModal();
  }
  el('openCloset').onclick=open;
  panel.onclose=()=>{if(!el('wardrobe').open)el('lobby').classList.remove('viewing');};
  el('closeCloset').onclick=()=>panel.close();
  function preview(t,prefs){
    if(!panel.open||index===undefined)return null;
    const build=inHand?tryOn:displayItem;
    const dt=Math.max(0,t-previewStart);
    if(inHand){
      if(!paused)position=(position+dt*speed)%PREVIEW_LOOP;
      previewStart=t;
      timeline.value=String(Math.min(INSPECT_TICKS,Math.round(position*HZ)));
      const style=el('motionStyle').value;
      if(style)prefs={...prefs,inspection:style};
    }
    const model=build(inHand?position:dt,innerWidth/innerHeight,kind,index,weapon,compact(),prefs,{angle,pitch,zoom});
    model.studio=true;return model;
  }
  return {open,preview};
}
