// Non-colliding cladding stays close to the playable surfaces. Overhead props
// and skyline details sit above the movement envelope.
import {landmarks} from './world-art.js?v=4c0c9f4e1a61';
import {walls,duelMap,mapId} from '../shared/arena.js?v=4c0c9f4e1a61';
const steel='#617482',navy='#243747',voidColor='#132331',gold='#faaa31',white='#eaf2eb';
const stone='#ffdc99',clay='#aa5134',tile='#117575',ice='#deefff',aqua='#74faff';
function arch(m,span,h) {
  const w=Math.min(2,span*.59),r=w*.5,y=h*.5;
  // Faceted voussoirs, a recessed fanlight and a paneled cedar entrance.
  m.box(0,y*.5,.042,w,y,.08,'#5f332e',2);
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/12;
    const d=Math.cos(a),v=Math.sin(a);
    const p=t=>m.transform(r*Math.cos(t),y+r*Math.sin(t),.055);
    m.face([m.transform(0,y,.055),p(i*Math.PI/12),p((i+1)*Math.PI/12)],m.transform(0,0,1,true),'#382436');
    m.local((r+.106)*d,y+(r+.106)*v,.07,0,0,a,()=>{
      m.box(0,0,0,.24,(r+.09)*.248,.152,i%2?stone:'#db9758');
      if(i%2===0) m.box(-.6*r-.11,0,.008,.79*r,.027,.038,clay);
    });
  }
  for(const k of [-1,1]){
    m.box(k*(r+.1),y/2,.075,.22,y,.16,stone);
    m.box(k*(r+.1),y-.039,.105,.34,.13,.21,clay);
    m.box(k*(r+.1),.18,.115,.325,.36,.21,clay);
    m.box(k*w*.247,y/2,.084,w*.463,y-.06,.071,tile);
    for(const j of [.24,.72]) {
      m.box(k*w*.247,y*j,.124,w*.37,y*.37,.031,'#1b5956');
      m.box(k*w*.247,y*j,.141,w*.301,y*.30,.018,'#357570');
    }
    m.tube(k*.105,y*.51,.166,.055,.05,gold,'z',9,5);
  }
  m.box(0,y,.091,w+.37,.09,.13,clay);
}
function market(m,w,h,index) {
  if(h<3.4||w<2.9) return;
  if(w>3.2) arch(m,w,h);
  if(index%3!==0){
    const count=9,width=Math.min(4,w-.35);
    m.local(0,h-.65,.47,0,.38,0,()=>{
      for(let i=0;i<count;i++){
        const tint=i%2?stone:index%3===1?'#c63928':'#177274';
        const x=width*((i+.5)/count-.5);
        m.box(x,0,0,width/count,.062,1.23,tint,6);
        m.box(x,-.11,.584,width/count-.009,.224,.051,tint,6);
      }
    });
  }
  for(const k of [-1,1]){
    const x=k*(w*.5-.29);
    m.box(x,h*.5,.046,.285,h,.122,'#d08c5a',2);
    for(const y of [.93,h-.59,h-.21]) m.box(x,y,.064,.37,.137,.169,stone);
    if(w>4) {
      m.box(k*1.52,2.12,.094,.211,.47,.207,clay);
      m.box(k*1.52,2.12,.122,.18,.342,.195,'#ffc265',3);
    }
  }
}
function door(m,h,w,polar,index){
  const width=Math.min(w-.58,polar?2.43:3.65);
  if(width<1.4||h<3) return;
  const hDoor=Math.min(h-.98,polar?2.7:2.97);
  const beam=polar?'#34548a':navy;
  m.box(0,hDoor/2,.055,width,hDoor,.1,voidColor);
  if(!polar) {
    const count=Math.ceil(hDoor/.176);
    for(let i=0;i<count;i++) m.box(0,(i+.5)*hDoor/count,.107,width-.14,hDoor/count-.013,.042,'#788691',5);
    for(let i=-2;i<=2;i++) {
      m.box(i*width*.167,hDoor*.72,.136,width*.13,.256,.032,navy);
      m.box(i*width*.167,hDoor*.72,.156,width*.107,.192,.018,'#1b4059',7);
    }
  }
  for(const k of [-1,1]){
    if(polar){
      m.bevel(k*width*.24,hDoor*.5,.126,width*.465,hDoor-.12,.088,'#526b94',5);
      m.box(k*width*.24,1.74,.187,width*.35,.379,.044,voidColor);
      m.box(k*width*.24,1.74,.208,width*.30,.29,.02,'#24729d',7);
      m.box(k*width*.24,1.46,.189,width*.35,.053,.038,aqua,3);
      m.box(k*width*.24,.34,.18,width*.41,.38,.029,beam);
    }
    m.box(k*width*.5,hDoor*.5,.113,.136,hDoor,.186,beam,5);
    m.box(k*width*.5,.548,.122,.147,1.09,.193,gold);
    for(let i=0;i<4;i++) m.box(k*width*.5,.159+i*.261,.127,.15,.095,.199,navy);
  }
  m.box(0,hDoor+.081,.126,width+.38,.21,.27,beam);
  m.box(0,hDoor+.032,.263,width*.69,.064,.035,polar?aqua:white,3);
  if(w>width+1.38){
    m.box(-width/2-.35,1.23,.08,.295,.502,.15,beam,5);
    m.box(-width/2-.35,1.31,.16,.189,.122,.027,index%2?gold:aqua,3);
  }
}
function lab(m,w,h,polar,index) {
  if(w>3.3&&index%2===0) door(m,h,w,polar,index);
  const frame=polar?'#3c659c':steel;
  for(const k of [-1,1]) {
    const x=k*(w/2-.22);
    m.box(x,h/2,.065,.26,h,.14,frame,5);
    m.box(x,.25,.077,.37,.5,.16,navy);
    if(!polar&&w>4) {
      m.tube(x-.28*k,h*.45,.103,.089,h*.9,'#a4acaa','y',8,5);
      for(let i=1;i<h-.5;i+=1.36) m.tube(x-.28*k,i,.103,.106,.087,navy,'y',8);
    }
    if(polar) m.box(x,h*.71,.149,.06,1.33,.06,aqua,3);
  }
  if(h>3.8&&index%2===1) {
    const n=Math.max(1,Math.floor((w-.8)/1.16)),step=(w-.75)/n;
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*step;
      m.box(x,h-1.67,.062,step-.034,1.08,.092,voidColor);
      m.box(x,h-1.66,.122,step-.16,.89,.044,polar?'#254470':'#2d5869',7);
      m.box(x,h-1.45,.154,step-.14,.046,.046,frame);
    }
    m.box(0,h-2.23,.097,w-.55,.088,.231,frame);
    m.box(0,h-1.08,.131,w-.42,.127,.42,frame);
  }
  if(polar) {
    m.box(0,h+.103,.009,w+.13,.16,.32,ice);
    for(let i=.22;i<w;i+=.36) {
      const len=.07+.13*(1+Math.sin(i*83+index));
      const at=(dx,y)=>m.transform(i-w/2+dx,h+.04+y,.156);
      m.face([at(-.047,0),at(.048,0),at(0,-len)],m.transform(0,0,1,true),'#acdbff');
    }
  }
}
function fence(m,w,h,bazaar,polar){
  const count=Math.floor(w/4.15),step=w/count;
  for(let i=0;i<count;i++) {
    const x=(i-(count-1)*.5)*step;
    m.box(x,h*.5,.063,.216,h+.12,.173,bazaar?clay:navy);
    if(bazaar) {
      for(let j=-1;j<=1;j++) m.box(x+j*.97,h+.226,0,.547,.42,.613,stone);
      if(i%3===1) m.local(x+step*.5,0,0,0,0,0,()=>arch(m,step,h));
    } else {
      m.box(x,h+.48,0,.086,1.06,.086,steel);
      m.box(x,h+.98,0,step+.028,.063,.094,navy);
      m.box(x,h+.58,0,step+.028,.05,.046,steel);
      if(i%2) {
        m.box(x,h-.91,.144,.38,.558,.264,navy);
        m.box(x,h-.94,.286,.249,.295,.047,polar?aqua:'#ffce72',3);
      }
    }
  }
}
function overhead(m,market,polar) {
  const width=duelMap?11.2:24;
  const zlist=duelMap?[-6,6]:[-18,-6,5,17];
  for(const z of zlist){
    const position=t=>[width*t,4.59+t*t*2.84,z+1.81*t+.37*Math.cos(t*3.1)];
    for(let i=0;i<32;i++){
      const a=position(i/16-1),b=position((i+1)/16-1);
      m.line(a,b,.034,navy);
      if(market){
        const mid=a.map((v,k)=>(v+b[k])*.5);
        mid[1]-=.51+.24*Math.sin(i*19);mid[2]+=.15;
        m.face([a,b,mid],[0,.4,.91],[tile,stone,clay,'#dbab39'][i%4],6);
      } else if(i%5===1){
        m.tube(a[0],a[1]-.12,a[2],.134,.258,navy,'y',8);
        m.tube(a[0],a[1]-.28,a[2],.096,.088,polar?aqua:white,'y',8,3);
      }
    }
    for(const k of [-1,1]) m.tube(width*k,4,z+1.81*k-.37,.124,7.32,navy,'y',8);
  }
}
export function architecture(m) {
  const bazaar=mapId==='solstice',polar=mapId==='frostline';
  walls.forEach(({kind,x,z,w,d,h},i)=>{
    if(kind==='hall'||kind==='boundary'){
      for(let f=0;f<4;f++){
        const span=f%2?d:w;
        if(kind==='boundary'&&(span<5||(f===0&&z>0)||(f===2&&z<0)||(f===1&&x<0)||(f===3&&x>0))) continue;
        const a=f*Math.PI/2;
        m.pose(x-Math.sin(a)*w*.5,0,z+Math.cos(a)*d*.5,a);
        if(kind==='boundary') fence(m,span,h,bazaar,polar);
        else if(bazaar) market(m,span,h,i+f);
        else if(polar||duelMap||f!==0||z!==15) lab(m,span,h,polar,f);
        m.reset();
      }
      if(kind==='hall'&&polar) {
        for(let j=-1;j<=1;j++) m.box(x,h+.64,z+d*.15*j,w*.61,.048,d*.085,navy,5);
        m.tube(x+w*.31,h+.786,z+d*.26,.058,1.58,steel);
        m.tube(x+w*.31,h+1.6,z+d*.26,.094,.16,'#ef5033','y',8,3);
      }
    }
    if(kind==='crate'||kind==='freight'){
      for(const k of [-1,1]){
        for(const a of [-1,1]) {
          const dx=x+(w*.5-.112)*a;
          m.box(dx,h*.5,z+(d*.5+.019)*k,.158,h,.107,navy);
          for(const y of [.141,h-.141]) {
            m.box(dx,y,z+(d*.5+.022)*k,.211,.231,.122,steel,5);
            m.tube(dx,y,z+(d*.5+.093)*k,.048,.024,voidColor,'z',6);
          }
        }
        if(kind==='freight'&&d>1.7){
          for(const a of [-1,1]) {
            const dz=z+d*a*.23;
            m.tube(x+w*k*.5+.077*k,h*.5,dz,.034,h-.21,white,'y',7,5);
            for(const y of [.29,h-.29]) m.box(x+w*k*.5+.059*k,y,dz,.125,.129,.13,steel);
          }
        }
      }
    }
  });
  overhead(m,bazaar,polar);
  landmarks(m);
  if(duelMap) {
    for(const k of [-1,1]){
      m.box(0,.009,k*9.83,6,.015,.113,k===1?'#ff6025':'#26dcff',3);
      for(let i=0;i<9;i++) m.box((i-4)*.63,.012,k*10.068,.15,.016,.25,white);
    }
  }
  return m;
}
