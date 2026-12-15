import {wraps,knives,price,reward,validIndex} from '../shared/finishes.js?v=d3b44fc11456';
const key='relay-five.inventory.1';
const types={skin:wraps,blade:knives};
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
  const has=(kind,i)=>i===0||(kind==='skin'&&i===1)||
    (Array.isArray(data.owned)&&data.owned.includes(kind+i));
  const selected=kind=>has(kind,data[kind])?validIndex(types[kind],data[kind]):0;
  function grant(n){
    read();
    data.coins=natural(natural(data.coins)+natural(n));save();
  }
  read();
  return {
    get coins(){return natural(data.coins);},get persistent(){return persistent;},
    has,selected,read,grant,
    loadout(){return {skin:selected('skin'),blade:selected('blade')};},
    use(kind,i){
      if(!Object.hasOwn(types,kind)||validIndex(types[kind],i)!==i) return false;
      read();
      if(!has(kind,i)){
        if(natural(data.coins)<price) return false;
        data.coins-=price;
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
