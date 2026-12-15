import {ambience} from './districts.js?v=6d35b87a03ed';
import {districts} from '../shared/districts.js?v=6d35b87a03ed';
// Decorative geometry above the play space or flush with the floor. These
// meshes have no collision, hitboxes, audio or radar presence.
import {sites,duelMap,mapId} from '../shared/arena.js?v=6d35b87a03ed';
const ink='#172436',alloy='#708295',ivory='#ffeed0',ice='#89f8ff';
const tau=Math.PI*2;
function dish(m,x,z,angle){
  m.pose(x,0,z,angle);
  m.tube(0,4.6,0,.34,9.2,alloy,'y',10,5);
  for(let j=0;j<4;j++)m.tube(0,5.8+.61*j,0,.39,.18,j===3?ice:ink,'y',12,j===3?3:5);
  m.local(0,9,0,0,-.67,0,()=>{
    m.loft(0,0,0,[[-.73,.84,.84],[-.5,1.9,1.9],[.06,4.27,4.27],[.19,4.29,4.29]],'#daedff',5,'z',.58);
    m.tube(0,0,.21,1.91,.086,ink,'z',24,5);
    m.tube(0,0,.26,1.72,.056,alloy,'z',24,5);
    for(let k=0;k<3;k++)m.local(0,0,0,0,0,k*tau/3,()=>{
      m.limb([0,1.87,.23],[0,0,1.63],.074,.06,ivory,5);
    });
    m.tube(0,0,1.66,.226,.64,ink,'z',10,5);
    m.tube(0,0,1.95,.22,.22,ice,'z',10,3);
  });
  m.reset();
}
function lanterns(m,z,width){
  let prev;
  for(let i=0;i<=12;i++){
    const t=i/12,x=(2*t-1)*width,y=9-2.3*Math.sin(t*Math.PI);
    if(prev)m.line(prev,[x,y,z],.037,ink);
    prev=[x,y,z];
    if(i%2===0)continue;
    m.tube(x,y-.21,z,.018,.42,ink);
    m.loft(x,y-.48,z,[[-.43,.23,.23],[-.28,.49,.49],[.08,.49,.49],[.18,.19,.19]],i%4===1?'#ffa031':'#ff587a',3);
    for(const k of [-.74,-.41])m.tube(x,y+k,z,.254,.052,ink,'y',8,5);
    m.tube(x,y-.99,z,.04,.26,ivory,'y',7,3);
  }
}
function terminal(m,x,z){
  m.pose(x,0,z);
  for(let j=0;j<3;j++){
    const h=12+2.3*j;
    m.box(4.3*j,h*.5,0,3.6,h,3.6,ink,2);
    for(let row=0;row<7;row++){
      m.box(j*4.3,h-1.42*row,0,3.87,.19,3.87,(row+j)%3?ice:'#ff8242',3);
    }
    m.tube(j*4.3,h+1.4,0,.063,2.8,alloy);
    m.tube(j*4.3,h+2.8,0,.09,.22,'#ff5137','y',6,3);
  }
  m.reset();
}
export function landmarks(m){
  const depth=duelMap?17:29,width=duelMap?11:24;
  m.reset();
  for(const sign of [-1,1]){
    if(mapId==='frostline') dish(m,sign*width*.53,-sign*depth,sign>0?.63:3.76);
    else if(mapId==='solstice') lanterns(m,sign*depth*.46,width);
    else terminal(m,-sign*width*.67-5,sign*(depth+5));
  }
  for(const site of sites){
    const color=site.name==='A'?'#ff7339':'#5de4fa';
    for(let i=0;i<48;i++) m.local(site.x,.027,site.z,i*tau/48,0,0,()=>{
      m.box(0,0,3.52,i%4?.048:.14,.01,i%4?.135:.271,color,3);
      if(i%4===0)m.box(0,.003,3.29,.125,.009,.058,ivory,3);
    });
  }
}
// Orbiting site beacons and map-specific flying props run on the render
// clock. Keep the visible ring centered at the authoritative objective.
export function beacons(m,t,bomb){
  for(const site of sites){
    const active=bomb?.site===site.name;
    const color=active?'#ff3441':site.name==='A'?'#ff8049':'#42ffff';
    m.pose(site.x,4.62+.09*Math.sin(t*1.3),site.z,t*(active?2:.33));
    for(let j=0;j<12;j++) m.local(0,0,0,j*tau/12,0,0,()=>{
      m.box(0,0,.75,.312,.034,.035,color,3);
      if(j%3===0)m.box(0,-.095,.75,.076,.127,.045,ivory,3);
    });
    m.local(0,0,0,0,0,Math.PI*.25,()=>{
      m.bevel(0,0,0,.47,.47,.47,ink,5,.59);
      m.box(0,0,0,.481,.112,.481,color,3);
      m.box(0,0,0,.112,.481,.481,color,3);
    });
    m.reset();
  }
  if(districts[mapId])return ambience(m,t);
  if(mapId==='solstice')return;
  const a=t*.074;
  m.pose(17*Math.sin(a),12.5+.53*Math.sin(t),19*Math.cos(a),a+1.57,.08,.09);
  m.bevel(0,0,0,1.6,.56,2.76,ink,5,.59);
  m.bevel(0,.24,-.48,1.36,.51,1.34,'#337fbe',7,.52);
  for(const k of [-1,1]){
    m.box(k*1.24,0,0,1.51,.126,1.09,alloy,5);
    m.tube(k*1.69,0,0,.32,2.19,ink,'z',10,5);
    m.tube(k*1.69,0,1.11,.239,.33,ice,'z',10,3);
    m.box(k*1.69,-.32,0,.16,.021,1.47,ice,3);
  }
  m.reset();
}
