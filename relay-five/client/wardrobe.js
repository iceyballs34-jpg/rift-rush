import {apparel} from '../shared/apparel.js?v=4f409344160e';
import {showcase} from './operator.js?v=4f409344160e';
import {picture} from './cloth-card.js?v=4f409344160e';

const items=Object.values(apparel).flat().filter(o=>o.id);
const free=items.filter(o=>!o.price).length;
const byDept={};
for(const [kind,rows] of Object.entries(apparel)){
  // A mix of silhouettes on page one, then the originals and other colors.
  const first=new Set(rows.filter(o=>o.designer&&!o.price));
  for(let cut=0;cut<20;cut++){
    const family=rows.filter(o=>o.cut===cut);
    first.add(cut%2?family[(cut*7+6)%family.length]:family.find(o=>!o.price));
  }
  byDept[kind]=[...first,...rows.slice(1).filter(o=>!first.has(o))];
}
export function findClothes(kind,bag,text='',family='',scope='all'){
  const words=text.toLowerCase().trim().split(/\s+/);
  return byDept[kind].filter(o=>{
    if(family&&o.family!==family)return false;
    if(scope==='designer'&&!o.designer)return false;
    if(scope==='free'&&o.price)return false;
    if(scope==='star'&&!bag.favorite(kind,o.id))return false;
    if(scope==='owned'&&!bag.has(kind,o.id))return false;
    if(scope==='locked'&&bag.has(kind,o.id))return false;
    return words.every(word=>o.name.toLowerCase().includes(word));
  });
}
const el=id=>document.getElementById(id);
const size=()=>innerWidth<=760&&innerWidth<innerHeight||innerHeight<640?4:6;
export function wardrobe(bag,update){
  const panel=el('wardrobe'),grid=el('railItems'),query=el('findClothes');
  const family=el('cutFilter'),scope=el('closetFilter'),turn=el('turnPilot'),zoom=el('fitZoom');
  const buy=el('clothBuy'),star=el('clothStar'),note=el('clothNote');
  const tabs=panel.querySelectorAll('[data-dept]'),area=el('dragLook');
  let kind='hat',selected=null,rows=[],page=0,drag=null,close=false;
  el('clothTotals').textContent=free+' free  /  '+(items.length-free)+' for points';
  function info(o){
    if(bag.selected(kind)===o.id)return 'Equipped';
    if(!o.price)return 'Free';
    return bag.has(kind,o.id)?'Owned':o.price+' PT';
  }
  function card(o){
    const button=document.createElement('button'),title=document.createElement('b'),state=document.createElement('small');
    title.textContent=(bag.favorite(kind,o.id)?'★ ':'')+o.name;
    state.textContent=info(o);
    button.setAttribute('aria-pressed',String(selected===o));
    button.style.setProperty('--ink',o.trim||'#ffe2cf');
    button.style.setProperty('--cloth',o.panel||'#47506b');
    button.title=o.name;
    button.append(picture(o),title,state);
    button.onclick=()=>{
      selected=o;refresh();
      for(const b of grid.children)b.setAttribute('aria-pressed',String(b===button));
    };
    return button;
  }
  function refresh(message=''){
    update();
    el('clothBalance').textContent=bag.coins+' PT';
    star.hidden=buy.hidden=!selected;
    el('clothName').textContent=selected?.name||'No matches';
    if(!selected){note.textContent='Try another filter or clear your search.';return;}
    const {id,price}=selected,owned=bag.has(kind,id),active=bag.selected(kind)===id;
    const favorite=bag.favorite(kind,id);
    star.setAttribute('aria-pressed',String(favorite));star.textContent=favorite?'★':'☆';
    buy.disabled=active||(!owned&&bag.coins<price);
    buy.textContent=active?'Equipped':owned?'Equip':bag.coins>=price?'Buy & equip · '+price+' PT':'Need '+(price-bag.coins)+' more PT';
    note.textContent=message||(!bag.persistent?'Temporary session · storage unavailable':
      owned&&selected.designer?'Fan design · Saved in this browser':owned?'Saved in this browser':'Preview only · Earn 20 PT per kill');
  }
  function draw(message=''){
    const start=page*size(),last=Math.min(rows.length,start+size());
    grid.replaceChildren(...rows.slice(start,last).map(card));
    if(!rows.length){
      const clear=document.createElement('button');
      clear.textContent='Clear filters';clear.onclick=()=>department(kind);grid.append(clear);
    }
    el('clothPage').textContent=rows.length?(start+1)+'–'+last+' / '+rows.length:'0 results';
    el('nextClothes').disabled=last>=rows.length;
    el('prevClothes').disabled=!page;
    refresh(message);
  }
  function filter(keep=false,message=''){
    const pos=keep?rows.indexOf(selected):0;
    rows=findClothes(kind,bag,query.value,family.value,scope.value);
    if(!keep||!rows.includes(selected))selected=rows[Math.max(0,Math.min(pos,rows.length-1))];
    page=Math.floor(Math.max(0,rows.indexOf(selected))/size());draw(message);
  }
  function department(dept,showWorn=false){
    kind=dept;query.value='';if(showWorn||scope.value!=='designer')scope.value='all';
    family.replaceChildren(new Option('All models',''));
    for(const name of new Set(apparel[kind].slice(1).map(o=>o.family)))family.add(new Option(name,name));
    for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.dept===kind));
    selected=showWorn?apparel[kind][bag.selected(kind)]:null;
    if(!selected?.id)selected=null;
    rows=[];filter(!!selected);
  }
  function step(delta){
    const index=(page+delta)*size();
    if(index<0||index>=rows.length)return;
    page+=delta;selected=rows[index];draw();
  }
  el('prevClothes').onclick=()=>step(-1);
  el('nextClothes').onclick=()=>step(1);
  for(const b of tabs)b.onclick=()=>department(b.dataset.dept);
  query.oninput=family.onchange=scope.onchange=()=>filter();
  star.onclick=()=>{if(selected){bag.star(kind,selected.id);filter(true);}};
  buy.onclick=()=>{
    if(!selected)return;
    const chosen=selected;
    const ok=bag.use(kind,chosen.id);
    filter(true,ok?'Equipped '+chosen.name:'Balance changed · Try again');
  };
  function dress(hat,shirt){
    if(!bag.dress(hat,shirt))return;
    department(kind,true);
    if(!hat&&!shirt){selected=null;draw();el('clothName').textContent='Original outfit';note.textContent='Choose any item to preview it.';}
    turn.value=0;
  }
  el('randomDress').onclick=()=>{
    const choose=k=>{
      const choices=apparel[k].filter(o=>o.id&&bag.has(k,o.id));
      return choices[Math.floor(Math.random()*choices.length)].id;
    };
    dress(choose('hat'),choose('shirt'));
  };
  el('resetDress').onclick=()=>dress(0,0);
  function open(){
    bag.read();turn.value=0;close=false;zoom.setAttribute('aria-pressed','false');zoom.textContent='Close up';
    el('lobby').classList.add('viewing');
    panel.showModal();department('hat',true);
  }
  el('openWardrobe').onclick=open;
  el('shopClothing').onclick=()=>{el('closet').close();open();};
  el('backShop').onclick=()=>{panel.close();el('openCloset').click();};
  el('dressDone').onclick=()=>panel.close();
  panel.onclose=()=>{if(!el('closet').open)el('lobby').classList.remove('viewing');};
  area.onpointerdown=e=>{area.setPointerCapture(e.pointerId);drag={x:e.clientX,a:+turn.value};};
  area.onpointermove=e=>{
    if(!drag)return;
    const degrees=drag.a+(e.clientX-drag.x)*.65;
    turn.value=((degrees+180)%360+360)%360-180;
  };
  area.onlostpointercapture=()=>drag=null;
  zoom.onclick=()=>{close=!close;zoom.setAttribute('aria-pressed',String(close));zoom.textContent=close?'Outfit':'Close up';};
  window.addEventListener('resize',()=>{if(panel.open)filter(true);});
  window.addEventListener('storage',()=>{if(panel.open){bag.read();filter(true);}});
  return (t,team)=>{
    if(!panel.open)return null;
    const look=bag.loadout();
    if(selected)look[kind]=selected.id;
    const frame=fittingFrame(innerWidth,innerHeight,area.getBoundingClientRect(),close?kind:'');
    const model=showcase(t,team,look.skin,innerWidth/innerHeight,look.agent,look,+turn.value*Math.PI/180,frame);
    return model;
  };
}

// Frame the model inside the unoccluded portion of the viewport. The camera
// is shared with the hand pass, whose horizontal field has a minimum width.
export function fittingFrame(w,h,rect,focus){
  const focal=Math.min(h/Math.tan(.59),w/.61)/2;
  const wide=focus==='hat'?.98:1.18,tall=focus==='hat'?.85:focus==='shirt'?1.10:1.86;
  const depth=.28+focal*Math.max(wide/Math.max(1,rect.width),tall/Math.max(1,rect.height));
  const px=rect.left+rect.width/2,py=rect.top+rect.height/2;
  return {offset:[2*px/w-1,1-2*py/h],x:0,y:-(focus==='hat'?1.72:focus==='shirt'?1.09:1.26),z:-depth};
}
