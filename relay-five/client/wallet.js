import {wraps,knives,price,reward,validIndex,agents,clothing} from '../shared/finishes.js?v=c438df4c29fa';
import {apparel} from '../shared/apparel.js?v=c438df4c29fa';
const key='relay-five.inventory.1';
const types={skin:wraps,blade:knives,...apparel};
const natural=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,999999999):0;

// Device-local cosmetics. Never accept a balance or an unlock list from a host.
// Re-read on transactions so switching tabs does not restore an old balance.
export function wallet(storage) {
  let data={},persistent=!!storage,last=null;
  function read(){
    if(!persistent) return;
    try {data=JSON.parse(storage.getItem(key))||{};}
    catch {data={};}
    if(typeof data!=='object'||Array.isArray(data)) data={};
  }
  function save(){
    if(persistent) try{storage.setItem(key,JSON.stringify(data));}catch{persistent=false;}
  }
  const starter={skin:[0,1,119],blade:[0,230]};
  const cost=(kind,i)=>apparel[kind]?.[i]?.price??price;
  const valid=(kind,i)=>Object.hasOwn(types,kind)&&Number.isInteger(i)&&i>=0&&i<types[kind].length;
  const has=(kind,i)=>valid(kind,i)&&(starter[kind]?.includes(i)||cost(kind,i)===0||
    (Array.isArray(data.owned)&&data.owned.includes(kind+i)));
  const selected=kind=>has(kind,data[kind])?data[kind]:(kind==='skin'?119:kind==='blade'?230:0);
  const loadout=()=>({...clothing({hat:selected('hat'),shirt:selected('shirt')}),skin:selected('skin'),blade:selected('blade'),agent:validIndex(agents,data.agent??1)});
  const favorite=(kind,i)=>valid(kind,i)&&Array.isArray(data.stars)&&data.stars.includes(kind+i);
  const preset=n=>Number.isInteger(n)&&n>=0&&n<3&&Array.isArray(data.outfits)?data.outfits[n]:null;
  function grant(n){
    read();
    data.coins=natural(natural(data.coins)+natural(n));save();
  }
  read();
  return {
    get coins(){return natural(data.coins);},get persistent(){return persistent;},
    has,selected,read,grant,
    loadout,favorite,
    get agent(){return loadout().agent;},
    dress(hat,shirt){
      read();
      if(!has('hat',hat)||!has('shirt',shirt))return false;
      Object.assign(data,{hat,shirt});save();return true;
    },
    operator(id){read();data.agent=validIndex(agents,id);save();},
    star(kind,i){
      read();
      if(!valid(kind,i))return;
      const stars=new Set(Array.isArray(data.stars)?data.stars:[]);
      if(stars.has(kind+i))stars.delete(kind+i);else stars.add(kind+i);
      data.stars=[...stars];save();
    },
    preset,
    store(n){
      read();
      if(!Number.isInteger(n)||n<0||n>2)return;
      if(!Array.isArray(data.outfits))data.outfits=[];
      data.outfits[n]=loadout();save();
    },
    wear(n){
      read();
      const kit=preset(n);
      if(!kit||!has('skin',kit.skin)||!has('blade',kit.blade)||!has('hat',kit.hat??0)||!has('shirt',kit.shirt??0))return false;
      Object.assign(data,{hat:0,shirt:0},clothing(kit));
      data.skin=kit.skin;data.blade=kit.blade;data.agent=validIndex(agents,kit.agent);
      save();return true;
    },
    use(kind,i){
      if(!Object.hasOwn(types,kind)||validIndex(types[kind],i)!==i) return false;
      read();
      if(!has(kind,i)){
        const amount=cost(kind,i);
        if(natural(data.coins)<amount) return false;
        data.coins-=amount;
        data.owned=[...(Array.isArray(data.owned)?data.owned:[]),kind+i];
      }
      data[kind]=i;save();return true;
    },
    unlock(){
      read();data.owned=Object.entries(types).flatMap(([k,v])=>v.map((_,i)=>k+i));save();
    },
    // Use the first snapshot as a baseline for late joins. Count deltas once,
    // even when a packet drops or a kill feed entry is shown across many ticks.
    score({tick,me,number},newSession=false){
      const kills=me.kills;
      if(!Number.isInteger(kills)||kills<0||kills>100) return 0;
      if(newSession||!last||(number<last.number&&tick>last.tick)){
        last={tick,number,kills};return 0;
      }
      if(tick<=last.tick||kills<last.kills) return 0;
      const amount=(kills-last.kills)*reward;
      last={tick,number,kills};
      if(amount) grant(amount);
      return amount;
    }
  };
}
