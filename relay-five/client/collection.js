import {knives,wraps,price} from '../shared/finishes.js?v=d3b44fc11456';
import {wallet} from './wallet.js?v=d3b44fc11456';
import {verify,soloRules} from './practice-tools.js?v=d3b44fc11456';
import {catalog} from '../shared/equipment.js?v=d3b44fc11456';
import {displayItem,tryOn} from './models.js?v=d3b44fc11456';

const el=id=>document.getElementById(id);
export function collection({apply=()=>{},state=()=>({})}={}){
  let storage;
  try {storage=window.localStorage;} catch {}
  const bag=wallet(storage),panel=el('closet'),admin=el('owner');
  let unlocked=false,kind='skin',index=bag.selected('skin'),weapon='arc',attempts=0,previewStart=0;
  let inHand=false;
  const selectWeapon=el('wrapPreview');
  for(const [id,item] of Object.entries(catalog)){
    if(item.mag) selectWeapon.add(new Option(item.name,id));
  }
  selectWeapon.value=weapon;
  function toggleView(){
    inHand=!inHand;
    previewStart=performance.now()/1000;
    el('tryOn').setAttribute('aria-pressed',String(inHand));
    el('tryOn').textContent=inHand?'Turntable · F':'Inspect · F';
  }
  el('tryOn').onclick=toggleView;
  panel.onkeydown=e=>{
    if(e.code==='KeyF'&&!e.repeat&&e.target!==selectWeapon){e.preventDefault();toggleView();}
  };
  const settings=()=>Object.fromEntries([...admin.querySelectorAll('[data-effect]')].map(b=>[b.dataset.effect,b.checked]));
  const types={skin:wraps,blade:knives};
  function update(){
    el('balance').textContent=bag.coins+' PT';
    el('stash').textContent=bag.coins+' PT';
    el('ownerBalance').textContent=bag.coins+' PT';
    el('localSave').textContent=bag.persistent?'Saved in this browser':'Temporary session · storage unavailable';
    document.querySelectorAll('.paint').forEach(b=>b.classList.toggle('on',Number(b.dataset.skin)===bag.selected('skin')));
  }
  function select(){
    update();previewStart=performance.now()/1000;
    const entry=types[kind][index],owned=bag.has(kind,index),active=bag.selected(kind)===index;
    el('wrapPreview').hidden=kind!=='skin';
    for(const b of panel.querySelectorAll('[data-kind]')) b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
    const scroll=el('swatches').scrollTop;
    el('swatches').replaceChildren(...types[kind].map(([name,a,b],i)=>{
      const button=document.createElement('button'),icon=document.createElement('i'),tag=document.createElement('small');
      icon.style.setProperty('--a',a);icon.style.setProperty('--b',b);
      tag.textContent=bag.selected(kind)===i?'Equipped':bag.has(kind,i)?'Owned':price+' PT';
      if(kind==='skin'&&i===8) icon.classList.add('spectrum');
      if(kind==='skin'&&i===13) icon.classList.add('stars');
      button.append(icon,name,tag);
      button.setAttribute('aria-pressed',String(i===index));
      button.onclick=()=>{index=i;select();};return button;
    }));
    el('swatches').scrollTop=scroll;
    el('modelLabel').textContent=entry[0];
    const buy=el('purchase');
    buy.disabled=active||(!owned&&bag.coins<price);
    buy.textContent=active?'Equipped':owned?'Equip '+entry[0]:bag.coins>=price?'Buy & equip · '+price+' PT':
      'Need '+(price-bag.coins)+' more PT';
  }
  function open(){
    bag.read();index=bag.selected(kind);
    select();el('lobby').classList.add('viewing');panel.showModal();
    panel.querySelector('#swatches [aria-pressed=true]').scrollIntoView({block:'nearest'});
  }
  el('openCloset').onclick=open;
  panel.onclose=()=>el('lobby').classList.remove('viewing');
  el('closeCloset').onclick=()=>panel.close();
  el('purchase').onclick=()=>{bag.use(kind,index);select();};
  for(const b of panel.querySelectorAll('[data-kind]')) b.onclick=()=>{
    kind=b.dataset.kind;index=bag.selected(kind);el('swatches').scrollTop=0;select();
  };
  selectWeapon.onchange=e=>{weapon=e.target.value;previewStart=performance.now()/1000;};
  document.querySelectorAll('.paint').forEach(b=>b.onclick=()=>{bag.use('skin',Number(b.dataset.skin));update();});
  window.addEventListener('storage',()=>{bag.read();if(panel.open) select();else update();});

  function effects(){
    if(!unlocked) return {};
    return {...settings(),aim:el('aimMode').value,assist:+el('assist').value,
      radius:+el('radius').value,helmets:+el('helmets').value};
  }
  let live=false,editable=false;
  function refresh(){
    const mode=el('aimMode').value;
    el('assistLine').hidden=mode!=='auto';
    el('radiusLine').hidden=!['auto','silent'].includes(mode);
    el('helmetLine').hidden=!settings().bubble;
    for(const id of ['assist','radius','helmets']) {
      const node=el(id);node.nextElementSibling.textContent=node.value+(id==='radius'?'°':'%');
    }
    el('partyChoice').hidden=live||!document.documentElement.dataset.local;
    el('effectControls').hidden=live&&!editable;
    el('effectStatus').textContent=live?(editable?'Changes apply immediately to this session.':
      'Only the host of a Party room controls effects. Points and unlocks still apply to your collection.'):
      'Applies in solo and Party rooms you host. Select Party under Online only to use these effects in a queue.';
    el('goStore').hidden=live;
  }
  function display(){
    el('lockForm').hidden=unlocked;el('ownerTools').hidden=!unlocked;
    el('lockError').textContent='';el('lockInput').value='';
    el('grantStatus').textContent='';refresh();
    update();
  }
  function openAdmin(inGame=false,canEdit=false){
    live=inGame;editable=canEdit;
    display();admin.showModal();
    if(!unlocked) el('lockInput').focus();
  }
  el('keyE').onclick=()=>openAdmin();
  el('matchAdmin').onclick=()=>openAdmin(true,state().editable);
  function sync(){
    refresh();
    if(unlocked&&live&&editable) apply(effects());
  }
  el('effectControls').oninput=sync;
  el('clearEffects').onclick=()=>{
    el('aimMode').value='off';
    for(const b of admin.querySelectorAll('[data-effect]')) b.checked=false;
    sync();
  };
  el('closeOwner').onclick=()=>admin.close();
  admin.onclose=()=>{el('lockInput').value='';};
  el('lockForm').onsubmit=async e=>{
    e.preventDefault();
    const submit=el('checkKey'),field=el('lockInput');
    if(submit.disabled) return;
    submit.disabled=true;
    const input=field.value;field.value='';
    try {
      if(await verify(input)) {unlocked=true;attempts=0;display();}
      else {attempts++;el('lockError').textContent='Incorrect password.';field.focus();}
    } catch {el('lockError').textContent='Open the HTTPS version to unlock.';}
    setTimeout(()=>submit.disabled=false,Math.min(attempts*500,6000));
  };
  el('lockAgain').onclick=()=>{
    unlocked=false;
    if(live&&editable)apply({});
    el('matchAdmin').hidden=true;el('partyAdmin').hidden=true;
    display();admin.close();
  };
  el('grant').onclick=()=>{
    if(!unlocked) return;
    const n=el('quantity').valueAsNumber;
    if(!Number.isInteger(n)||n<1||n>1000000){el('grantStatus').textContent='Choose 1 to 1,000,000 points.';return;}
    bag.grant(n);update();el('grantStatus').textContent='Added '+n+' PT.';
  };
  el('allItems').onclick=()=>{
    if(!unlocked) return;
    bag.unlock();update();el('grantStatus').textContent='All wraps and knives unlocked. Equip them in Skins.';
  };
  el('goStore').onclick=()=>{admin.close();open();};
  update();
  return {
    bag,enabled:()=>unlocked,open:openAdmin,effects,
    preview(t,prefs){
      if(!panel.open) return null;
      const draw=inHand?tryOn:displayItem;
      return draw(Math.max(0,t-previewStart),innerWidth/innerHeight,kind,index,weapon,
        innerWidth<=730&&innerHeight>=innerWidth,prefs);
    },
    practice:()=>unlocked?p=>soloRules(p,effects()):null
  };
}
