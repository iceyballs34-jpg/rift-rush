// One validated preference record. A private browser may deny storage, so the
// same controls also work in memory. No setting changes game simulation rules.
import {skies,skyOptions} from './skies.js?v=5c571f528e30';
export const defaults={
  skyLook:0,
  sensitivity:100, scoped:100, invert:false, fov:75, motion:100,
  hand:'right', gloves:'match', intensity:85, inspection:'cinematic',
  color:'#91ffbd',size:7,gap:4,dynamic:true, dot:false,
  volume:75, mute:false, gentle:true, nightSky:true, fps:false, medals:true, quality:100
};
const bounds={skyLook:[0,100],sensitivity:[20,250],scoped:[20,200],fov:[60,105],motion:[0,100],
  intensity:[0,100],size:[2,15],gap:[2,14],volume:[0,100],quality:[50,100]};
const choices={hand:['left','right'],gloves:['match','ash','arctic','pulse'],
  inspection:['cinematic','spin','calm']};
const key='relay-five.settings.2';
export function clean(value){
  const result={...defaults};
  for(const [k,base] of Object.entries(defaults)){
    const v=value?.[k];
    if(typeof v!==typeof base)continue;
    if(k==='color'&&!/^#[0-9a-f]{6}$/i.test(v))continue;
    if(choices[k]&&!choices[k].includes(v))continue;
    if(bounds[k]){
      if(!Number.isFinite(v))continue;
      result[k]=Math.min(bounds[k][1],Math.max(bounds[k][0],Math.round(v)));
    }else result[k]=v;
  }
  return result;
}
export function preferences(change){
  const el=id=>document.getElementById(id),dialog=el('prefs');
  let cfg={...defaults};
  try{cfg=clean(JSON.parse(localStorage.getItem(key)));}catch{}
  const picker=el('skyChoice');
  skyOptions(picker);skyOptions(el('skyOptions'));
  const choose=value=>{cfg.skyLook=value;refresh(true);};
  picker.onchange=()=>choose(Number(picker.value));
  el('prevSky').onclick=()=>choose((cfg.skyLook+skies.length-1)%skies.length);
  el('nextSky').onclick=()=>choose((cfg.skyLook+1)%skies.length);
  el('randomSky').onclick=()=>choose((cfg.skyLook+Math.floor(Math.random()*99))%100+1);
  const controls=[...dialog.querySelectorAll('[data-pref]'),el('nightSky'),el('mute'),el('gentle')];
  const name=c=>c.dataset.pref||c.id;
  function refresh(save=false){
    for(const c of controls){
      const id=name(c),v=cfg[id];
      if(c.type==='checkbox') c.checked=v;
      else c.value=String(v);
      if(c.type==='range') c.nextElementSibling.textContent=v+(c.dataset.unit??'%');
    }
    picker.value=String(cfg.skyLook);
    const css=document.documentElement.style;
    css.setProperty('--aim-color',cfg.color);
    css.setProperty('--aim-size',cfg.size+'px');
    css.setProperty('--aim-gap',cfg.gap+'px');
    el('reticle').classList.toggle('dotOnly',cfg.dot);
    el('sampleAim').classList.toggle('dotOnly',cfg.dot);
    el('fps').hidden=!cfg.fps;
    if(save)try{localStorage.setItem(key,JSON.stringify(cfg));}catch{}
    change(cfg);
  }
  for(const node of controls)node.addEventListener('input',()=>{
    const v=node.type==='checkbox'?node.checked:node.type==='range'?node.valueAsNumber:node.id==='skyOptions'?Number(node.value):node.value;
    Object.assign(cfg,clean({...cfg,[name(node)]:v}));refresh(true);
  });
  el('restorePrefs').onclick=()=>{Object.assign(cfg,defaults);refresh(true);};
  el('closePrefs').onclick=()=>dialog.close();
  el('settingsButton').onclick=el('matchSettings').onclick=()=>dialog.showModal();
  for(const tab of dialog.querySelectorAll('[data-tab]')) tab.onclick=()=>{
    for(const b of dialog.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed',String(tab===b));
    for(const p of dialog.querySelectorAll('[data-page]')) p.hidden=tab.dataset.tab!==p.dataset.page;
  };
  refresh();return cfg;
}
