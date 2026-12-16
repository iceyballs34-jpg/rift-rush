// Keep the local career record available offline and its lifetime totals
// separate from currency so spending or granting points cannot change rank.
import {reward} from '../shared/finishes.js?v=4c0c9f4e1a61';
export const validTag=t=>typeof t==='string'&&/^[0-9a-f]{24}$/.test(t);
const fields=['kills','deaths','assists','wins','played','streak','best'];
export function stats(source={}){
  const out={};
  for(const k of fields)out[k]=Number.isSafeInteger(source?.[k])&&source[k]>=0?Math.min(source[k],99999999):0;
  out.points=out.kills*reward;
  return out;
}
export const columns=['points','wins','kills'];
export function rank(rows,field){
  return [...rows].sort((a,b)=>b[field]-a[field]||b.wins-a.wins||b.assists-a.assists||a.name.localeCompare(b.name));
}
export function career(store){
  const read=(key,fallback)=>{try{return JSON.parse(store.getItem('r5.'+key))??fallback;}catch{return fallback;}};
  const write=(key,data)=>{try{store.setItem('r5.'+key,JSON.stringify(data));}catch{}};
  let tag=read('tag',null);
  if(!validTag(tag)){
    tag=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
    write('tag',tag);
  }
  const identity=name=>({tag,name,...stats(read('career'))});
  let total=identity('You'),last;
  const contacts=new Set([].concat(read('contacts',[])).filter(validTag));
  const seen=new Map();
  for(const row of [].concat(read('seen',[])))if(validTag(row?.tag)&&row.tag!==tag)
    seen.set(row.tag,{tag:row.tag,name:String(row.name).slice(0,22),...stats(row)});
  const save=()=>write('seen',[...seen.values()].slice(-500));
  function observe(p){
    if(!validTag(p.tag)||p.tag===tag)return;
    const other={tag:p.tag,name:p.name,...stats(p)};
    if(JSON.stringify(seen.get(p.tag))===JSON.stringify(other))return;
    seen.delete(p.tag);seen.set(p.tag,other);
    if(seen.size>500)seen.delete(seen.keys().next().value);
    save();
  }
  function friend(id,add){
    if(!validTag(id)||id===tag)return;
    if(add)contacts.add(id);else contacts.delete(id);
    write('contacts',[...contacts]);
  }
  function track(s,fresh=false){
    const begin=fresh||!last||last.series!==s.series;
    if(begin)last={...stats(s.me),series:s.series,tick:-1,done:!!s.result};
    if(s.tick<=last.tick||last.done)return false;
    last.tick=s.tick;
    let changed=false;
    if(s.result||['kills','deaths','assists'].some(k=>s.me[k]>last[k])){
      const recent=identity('You');
      if(recent.played>=total.played&&recent.kills>=total.kills&&recent.assists>=total.assists&&recent.deaths>=total.deaths)total=recent;
    }
    for(const key of ['kills','assists','deaths']){
      const n=s.me[key];
      if(Number.isSafeInteger(n)&&n>last[key]&&n<=150){
        total[key]+=n-last[key];last[key]=n;changed=true;
      }
    }
    if(s.result){
      last.done=true;total.played++;
      if(s.result.winner===s.me.squad){
        total.wins++;total.best=Math.max(total.best,++total.streak);
      }else total.streak=0;
      changed=true;
    }
    if(changed){total={...total,...stats(total)};write('career',total);}
    return changed;
  }
  return {tag,track,observe,friend,contacts,seen,get me(){return {...total};}};
}
