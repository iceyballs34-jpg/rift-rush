import {stats,validTag} from './career.js?v=433d46814059';
import {alias} from './directory.js?v=433d46814059';
export const boardURL='https://relay-five-standings.husheddock2.chatgpt.site';
const api=boardURL+'/api/board';
export function readBoard(data){
  function convert(list){
    if(!Array.isArray(list)||list.length>100||list.some(row=>!validTag(row?.tag)))throw Error('Invalid standings');
    return list.map(row=>({tag:row.tag,name:alias(row.tag),...stats(row)}));
  }
  const kills=convert(data.kills),wins=convert(data.wins);
  return {kills,points:kills,wins};
}
export function standings(profile,store,changed,request=fetch){
  let key;
  try{key=store?.getItem('r5.write');}catch{}
  if(!/^[a-f0-9]{64}$/.test(key||'')){
    key=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
    try{store?.setItem('r5.write',key);}catch{}
  }
  let board,reading,writing=false,pending=false,last='',error='',syncError='';
  const fetchBoard=async()=>{
    try{
      const r=await request(api,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!r.ok)throw Error();
      board=readBoard(await r.json());error='';
    }catch{error=board?'Showing last global update':'Global rankings unavailable';}
    finally{reading=null;changed();}
  };
  function refresh(){return reading??=fetchBoard();}
  async function sync(){
    if(writing){pending=true;return;}
    const {tag,...values}=profile();
    const p=stats(values);
    // Don't fill a public board with idle lobby visitors.
    if(!(p.kills||p.assists||p.deaths||p.played))return;
    const body=JSON.stringify({tag,...p,key});
    if(body===last)return;
    writing=true;
    try{
      const r=await request(api,{method:'POST',body,credentials:'omit',keepalive:true,signal:AbortSignal.timeout(12000)});
      if(!r.ok)throw Error();
      last=body;syncError='';
    }catch{syncError='Your stats are saved locally. Sync will retry.';}
    finally{
      writing=false;
      if(pending){pending=false;await sync();}
      else if(!syncError){if(reading)await reading;await refresh();}
      else changed();
    }
  }
  return {refresh,sync,get board(){return board;},get status(){return error||syncError;},
    find:tag=>board?.kills.find(p=>p.tag===tag)||board?.wins.find(p=>p.tag===tag)};
}
