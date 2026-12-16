import {studio} from './studio.js?v=c438df4c29fa';
import {wallet} from './wallet.js?v=c438df4c29fa';
import {verify,soloRules} from './practice-tools.js?v=c438df4c29fa';

const el=id=>document.getElementById(id);
export function collection({apply=()=>{},state=()=>({})}={}){
  let storage;
  try {storage=window.localStorage;} catch {}
  const bag=wallet(storage),admin=el('owner');
  let unlocked=false,attempts=0;
  const {open,preview}=studio(bag,update);
  const settings=()=>Object.fromEntries([...admin.querySelectorAll('[data-effect]')].map(b=>[b.dataset.effect,b.checked]));
  function update(){
    el('balance').textContent=bag.coins+' PT';
    el('stash').textContent=bag.coins+' PT';
    el('ownerBalance').textContent=bag.coins+' PT';
    el('localSave').textContent=bag.persistent?'Saved in this browser':'Temporary session · storage unavailable';
    el('agent').value=String(bag.agent);
  }
  function effects(){
    if(!unlocked) return {};
    return {...settings(),target:el('focusZone').value,smoothX:+el('smoothX').value,smoothY:+el('smoothY').value,aim:el('aimMode').value,assist:+el('assist').value,
      radius:+el('radius').value,helmets:+el('helmets').value};
  }
  let live=false,editable=false;
  function refresh(){
    const mode=el('aimMode').value;
    el('zoneLine').hidden=mode==='off';
    el('autoExtras').hidden=el('assistLine').hidden=mode!=='auto';
    el('radiusLine').hidden=!['auto','silent'].includes(mode);
    el('helmetLine').hidden=!settings().bubble;
    for(const id of ['assist','radius','helmets','smoothX','smoothY']) {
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
    bag.unlock();update();el('grantStatus').textContent='All cosmetics unlocked. Equip them in the shop.';
  };
  el('goStore').onclick=()=>{admin.close();open();};
  update();
  return {
    bag,update,enabled:()=>unlocked,open:openAdmin,effects,
    preview,
    practice:()=>unlocked?p=>soloRules(p,effects()):null
  };
}
