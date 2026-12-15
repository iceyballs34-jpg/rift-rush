import {knives,wraps,price} from '../shared/finishes.js?v=ccdcf09ca76a';
import {wallet} from './wallet.js?v=ccdcf09ca76a';
import {verify,soloRules} from './practice-tools.js?v=ccdcf09ca76a';
import {displayItem} from './models.js?v=ccdcf09ca76a';

const el=id=>document.getElementById(id);
export function collection(){
  let storage;
  try {storage=window.localStorage;} catch {}
  const bag=wallet(storage),panel=el('closet'),admin=el('owner');
  let unlocked=false,kind='skin',index=bag.selected('skin'),weapon='arc',attempts=0,previewStart=0;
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
    el('swatches').replaceChildren(...types[kind].map(([name,a,b],i)=>{
      const button=document.createElement('button'),icon=document.createElement('i'),tag=document.createElement('small');
      icon.style.setProperty('--a',a);icon.style.setProperty('--b',b);
      tag.textContent=bag.selected(kind)===i?'Equipped':bag.has(kind,i)?'Owned':price+' PT';
      button.append(icon,name,tag);
      button.setAttribute('aria-pressed',String(i===index));
      button.onclick=()=>{index=i;select();};return button;
    }));
    el('modelLabel').textContent=entry[0];
    const buy=el('purchase');
    buy.disabled=active||(!owned&&bag.coins<price);
    buy.textContent=active?'Equipped':owned?'Equip '+entry[0]:bag.coins>=price?'Buy & equip · '+price+' PT':
      'Need '+(price-bag.coins)+' more PT';
  }
  function open(){
    bag.read();index=bag.selected(kind);
    select();el('lobby').classList.add('viewing');panel.showModal();
  }
  el('openCloset').onclick=open;
  panel.onclose=()=>el('lobby').classList.remove('viewing');
  el('closeCloset').onclick=()=>panel.close();
  el('purchase').onclick=()=>{bag.use(kind,index);select();};
  for(const b of panel.querySelectorAll('[data-kind]')) b.onclick=()=>{
    kind=b.dataset.kind;index=bag.selected(kind);select();
  };
  el('wrapPreview').onchange=e=>weapon=e.target.value;
  document.querySelectorAll('.paint').forEach(b=>b.onclick=()=>{bag.use('skin',Number(b.dataset.skin));update();});
  window.addEventListener('storage',()=>{bag.read();if(panel.open) select();else update();});

  function display(){
    el('lockForm').hidden=unlocked;el('ownerTools').hidden=!unlocked;
    el('lockError').textContent='';el('lockInput').value='';
    el('grantStatus').textContent='';
    update();
  }
  el('keyE').onclick=()=>{display();admin.showModal();if(!unlocked)el('lockInput').focus();};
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
  el('lockAgain').onclick=()=>{unlocked=false;display();admin.close();};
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
    bag,
    preview:t=>panel.open?displayItem(Math.max(0,t-previewStart),innerWidth/innerHeight,kind,index,weapon,innerWidth<=730&&innerHeight>=innerWidth):null,
    practice:()=>unlocked?p=>soloRules(p,{...settings(),aim:el('aimMode').value}):null
  };
}
