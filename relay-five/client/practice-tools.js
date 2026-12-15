import {partyRules} from '../shared/party.js?v=d3b44fc11456';
export const soloRules=(p,options)=>partyRules(p,options,false);

// Local UI lock only. No credentials or verifier cross the game transport.
export async function verify(text) {
  const bytes=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',bytes.encode(text),'PBKDF2',false,['deriveBits']);
  const raw=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:650000,
    salt:bytes.encode('4934bf1512b962475fa97fa4cb222f6324b60027')},key,256);
  return [...new Uint8Array(raw)].map(n=>n.toString(16).padStart(2,'0')).join('')===
    '4f40aa8c65f40569af8b2921b0373c64a73df103f8bcd1de4218864fced55d9d';
}
