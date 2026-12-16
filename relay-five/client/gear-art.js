import {dressFrame,revealFrame} from './frames.js?v=4f409344160e';
import {wraps,knives} from '../shared/finishes.js?v=4f409344160e';
import {Mesh} from './mesh.js?v=4f409344160e';
import {catalog} from '../shared/equipment.js?v=4f409344160e';

// Art dimensions for the fictional equipment. The same mesh is used for the
// first person view, the opponent's hands, the lobby and dropped pickups.
const designs={
  mote:[.247,'#2bacc4',2],iris:[.318,'#a980d9',1],
  bolt:[.39,'#b38e39',3],kite:[.335,'#65e0df',1],lumen:[.422,'#fff48a',0],
  solar:[.477,'#fe804a',0],onyx:[.55,'#68688c',3],quartz:[.501,'#ffe3e4',2],flare:[.59,'#ed6255',1],
  prism:[.563,'#7687ba',1],novaX:[.625,'#dc92e6',2],ray:[.576,'#75f2d6',3],
  pip:  [.274,'#75859a',0],dash:[.235,'#40b7ad',1],pulse:[.30,'#9c7bd5',2],nova:[.33,'#ebdfc4',3],
  zip:  [.375,'#607896',0],wisp:[.364,'#c0ccdb',1],surge:[.416,'#97ab63',2],
  comet:[.48,'#36a3a1',2],arc:[.52,'#657a92',0],ion:[.50,'#d9e6ef',1],forge:[.56,'#bb6941',3],
  glint:[.544,'#b6d6ea',0],orbit:[.582,'#94599d',2],lens:[.63,'#dad7b8',3]
};
const dark='#182231',graphite='#344359',ink='#0b101c',steel='#a5b7c5',light='#6cfff5',ivory='#fff6d8';
const cache=new Map();
// A palette can be shared by 24 patterns. Carry its material ID separately
// from RGB so color equality never collapses two different finishes.
function paint(hex,id) {
  const tint=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  tint.coat=id;return tint;
}
export const skins=wraps.map((v,i)=>paint(v[1],i));
export const bladeTints=knives.map(v=>paint(v[1],v[6]??0));

export const sizeOf=id=>designs[id]?.[0]||.26;
function build(id,c,detail) {
  const m=new Mesh();
  const [length,shell,style]=designs[id];
  const small=catalog[id].slot===2,scoped=catalog[id].zoom,compact=catalog[id].group==='SMGs';
  const z=-length*.72,rear=length*.28,w=small?.09:.113;
  const panel=(...args)=>m.bevel(...args),block=(...args)=>m.box(...args);
  const band=(...args)=>m.loft(...args);
  // Faceted spine, inset flank, contrasting yoke and illuminated rear panel.
  band(0,0,0,[[z,w*.77,.089,.005],[z+.039,w,.134],[rear-.042,w,.139],[rear,w*.86,.108,.005]],dark,5,'z');
  band(0,.026,0,[[z-.002,w*.81,.052],[z+.042,w*1.09,.088],[rear-.038,w*1.09,.088],[rear+.009,w*.87,.062]],shell,5,'z',.42);
  band(0,-.019,0,[[z+.009,w*.92,.01],[z+.065,w*1.11,.024],[rear-.035,w*1.11,.021],[rear+.002,w*.88,.011]],c,4,'z');
  band(0,-.12,.021,[[-.09,.074,.088,.023],[-.075,.083,.097,.02],[.036,.068,.088],[.086,.082,.104,-.005]],graphite,6);
  panel(0,.025,rear+.01,w*.83,.063,.019,ink,5);
  panel(0,.025,rear+.021,w*.63,.031,.006,graphite,5);
  for(let i=-1;i<=1;i++) block(i*w*.17,.026,rear+.025,w*.109,.009,.003,i<1?light:c,3);
  panel(0,.069,rear-.067,w*.64,.018,.104,ink,5);
  if(!scoped){
    for(const k of [-1,1]) {
      panel(k*w*.34,.084,rear-.035,.021,.038,.041,graphite,5);
      block(k*w*.34,.09,rear-.013,.009,.009,.003,ivory,3);
    }
    panel(0,.085,z+.036,.018,.027,.023,ink,5);
    block(0,.088,z+.049,.008,.014,.003,c,3);
  }
  if(style===1) {
    panel(0,.071,z+length*.35,w*.83,.018,length*.46,graphite,5);
    panel(0,.081,z+length*.35,.019,.005,length*.43,c,4);
  }
  if(style===3) {
    panel(0,.003,z+.055,w+.027,.157,.114,shell,5,.42);
    panel(0,.005,z+.035,w+.03,.16,.024,c,4,.42);
  }
  if(!small) {
    // Stepped forward power shroud and floating shoulder brace.
    for(const [offset,r,l,tint] of [[.046,.034,.12,graphite],[.105,.042,.047,ink],[.134,.04,.012,c],[.154,.035,.03,steel],[.18,.037,.038,dark],[.201,.025,.005,light]]){
      if(compact&&offset>.14) continue;
      m.tube(0,.005,z-offset,r,l,tint,'z',12,tint===light?3:5);
    }
    band(0,-.054,rear,[[-.025,.088,.083],[.038,.087,.095,.005],[.125,.057,.078,-.005],[.145,.059,.11,-.015]],graphite,5,'z');
    panel(0,-.059,rear+.145,.068,.12,.025,ink,6);
    panel(0,.068,-.085,.059,.023,.3,ink,5);
    for(let j=0;j<12;j++) block(0,.082,.054-.024*j,.066,.012,.014,graphite,5);
    if(id==='surge') {
      m.tube(0,-.142,-.105,.104,.148,graphite,'z',16,5);
      m.tube(0,-.142,-.035,.092,.015,c,'z',16,4);
    }
    if(scoped){
      const reach=id==='glint'?.13:.176;
      for(const k of [-1,1]) panel(0,.112,-.048+k*.072,.072,.056,.052,graphite,5);
      m.tube(0,.162,-.048,.055,reach*2,dark,'z',16,5);
      for(const k of [-1,1]){
        m.tube(0,.162,-.048+k*reach*.83,.074,.076,shell,'z',20,5);
        m.tube(0,.162,-.048+k*(reach*.83+.028),.076,.016,c,'z',20,4);
        m.tube(0,.162,-.048+k*(reach*.83+.04),.068,.02,ink,'z',20,5);
        m.tube(0,.162,-.048+k*(reach*.83+.051),.054,.006,'#10517b','z',24,7);
      }
      m.tube(0,.226,-.047,.036,.042,graphite,'y',12,5);
      m.tube(0,.243,-.047,.037,.004,steel,'y',12,5);
    }
  }
  if(detail) {
    for(const k of [-1,1]){
      const side=w*.55*k;
      const lengthGrip=small?.071:.127;
      panel(side,.024,rear-.045-lengthGrip*.5,.009,.057,lengthGrip,dark,5);
      for(let i=0;i<(small?4:7);i++){
        m.local(side,.024,rear-.059-i*.016,0,-.36,0,()=>{
          block(.005*k,0,0,.006,.043,.007,style===2?c:graphite,style===2?3:5);
        });
      }
      for(let i=0;i<(small?3:6);i++) {
        const zz=z+(style===3?.122:.052)+i*.025;
        if(zz>rear-.052-lengthGrip) break;
        m.local(side,.024,zz,0,.39,0,()=>{
          block(0,0,0,.006,.043,.016,ink);
          block(.004*k,.003,0,.002,.029,.006,style===2?light:c,3);
        });
      }
      for(let i=0;i<2;i++){
        m.local(k*w*.502,-.042,rear-.047-.103*i,Math.PI/2,0,0,()=>{
          m.tube(0,0,0,.009,.01,steel,'z',8,5);
          m.tube(0,0,0,.004,.012,ink,'z',6);
        });
      }
    }
    for(let i=0;i<3;i++) {
      block(0,.071,z+.068+i*.017,.046,.004,.009,ink,5);
      block(0,.0735,z+.068+i*.017,.031,.002,.003,light,3);
    }
    for(let i=-1;i<=1;i++) block(i*.013,-.041,rear+.004,.008,.015,.003,c,4);
    if(!small){
      for(let j=0;j<4;j++) block(0,-.007,rear+.027+j*.021,.054,.009,.012,ink,6);
      for(const k of [-1,1]) {
        panel(k*.041,-.048,rear+.038,.011,.051,.062,ink,5);
        block(k*.048,-.047,rear+.03,.003,.013,.046,c,4);
      }
    }
  }
  // Signature cuts and illuminated power cells vary by frame. The bevels
  // cast their own highlights during a turntable or first-person inspection.
  for(const side of [-1,1]){
    const sx=side*w*.576,tiny=small?.65:1;
    const crestZ=z+length*(small?.37:.51);
    m.local(sx,.012,crestZ,side*Math.PI*.5,0,0,()=>{
      m.tube(0,0,0,.052*tiny,.016,ink,'z',8,6);
      m.tube(0,0,-.009,.041*tiny,.006,c,'z',12,3);
      m.tube(0,0,-.014,.034*tiny,.008,dark,'z',12,6);
      for(let i=0;i<3;i++)m.local(0,0,-.02,0,0,i*2.094,()=>{
        block(.012*tiny,.006*tiny,0,.016*tiny,.006*tiny,.004,ivory,3);
      });
    });
    if(!detail)continue;
    if(style===0){
      m.local(sx,.033,z+length*.23,0,-.22,0,()=>{
        panel(0,0,0,.018,.035,length*.31,ink,6);
        block(side*.011,0,0,.003,.012,length*.27,c,3);
        for(let i=-1;i<=1;i++)block(.012*side,0,i*.032,.005,.024,.007,dark,6);
      });
    }else if(style===1){
      for(let i=0;i<3;i++){
        m.local(sx,.043,z+length*(.13+i*.085),0,-.45,0,()=>{
          panel(0,0,0,.024,.088-.012*i,.027,shell,5);
          block(side*.014,.014,0,.004,.037,.006,light,3);
        });
      }
    }else if(style===2){
      m.tube(sx,.049,z+length*.19,.023,length*.29,c,'z',10,3);
      for(let i=0;i<=3;i++)m.tube(sx,.049,z+length*(.058+.087*i),.028,.012,ink,'z',10,6);
    }else{
      for(let i=0;i<2;i++)m.local(sx,.001,z+length*(.18+.066*i),0,.22,0,()=>{
        panel(0,0,0,.024,.107,.024,graphite,6);
        block(.013*side,.004,0,.004,.076,.009,c,3);
      });
    }
  }
  if(detail)dressFrame(m,id,c,length,w);
  // Retain object-space coordinates on coated panels so patterns move with
  // the model, even when it is inspected or carried by a remote player.
  const wrap=c.coat??0;
  if(wrap>=2){
    const a=m.data;
    for(let j=0;j<a.length;j+=10){
      if(a[j+9]!==5||a[j+1]<-.085||a[j+6]+a[j+7]+a[j+8]<.35) continue;
      a[j+6]=a[j+2]+a[j]*.37;
      a[j+7]=a[j+1]+a[j]*.71;
      a[j+8]=a[j];
      a[j+9]=8+wrap;
    }
  }
  return m;
}
export function emitter(m,id,c,reload=0,flash=false,detail=true,scale=1,u=0,style='cinematic',energy=.85,charge=null) {
  if(!Object.hasOwn(designs,id)) return;
  const key=id+':'+(c.coat??c)+':'+detail;
  // A bounded LRU prevents scrolling through the catalog from retaining
  // hundreds of buffers. Active players reuse their meshes every frame.
  let mesh=cache.get(key);
  if(mesh)cache.delete(key);
  else mesh=build(id,c,detail);
  if(cache.size>=24)cache.delete(cache.keys().next().value);
  cache.set(key,mesh);
  m.stamp(mesh,scale);
  // The rear display is live, while the expensive mesh stays cached.
  if(charge!==null){
    const end=.28*sizeOf(id),small=catalog[id].slot===2;
    const step=small?.009:.012;
    m.bevel(0,.026,end+.028,step*5.82,.026,.008,ink,5,.24);
    for(let i=0;i<5;i++)m.box(step*(i-2),.026,end+.033,step*.73,.012,.002,
      charge>i/5?(charge<=.2?'#ff7648':light):'#263749',charge>i/5?3:6);
  }
  if(detail&&u>0)revealFrame(m,id,sizeOf(id),scale,u,style,energy);
  if(catalog[id].slot===1&&id!=='surge') {
    m.local(0,(-.142-reload*.245)*scale,-.088*scale,0,-.16,0,()=>{
      m.bevel(0,0,0,.079*scale,.193*scale,.103*scale,graphite,5);
      m.bevel(0,-.078*scale,0,.086*scale,.023*scale,.107*scale,c,4);
      for(let j=-1;j<=1;j++) m.box(0,-.017*scale,j*.023*scale,.081*scale,.073*scale,.011*scale,dark,5);
    });
  }
  if(flash) {
    const z=-sizeOf(id)*.72-(catalog[id].slot===2?.055:catalog[id].group==='SMGs'?.18:.25);
    m.loft(0,0,z,[[-.103,.005,.005],[0,.089,.092],[.05,.03,.03]],'#fff4bb',3,'z');
    for(let i=0;i<3;i++) m.local(0,0,z,0,0,i*1.047,()=>m.box(0,0,0,.017,.21,.025,c,3));
  }
}

// Convert the accent panels back into the glove's local frame. The material
// shader can use the same pattern coordinates as the selected wrap without
// sliding over the knuckles while the hand turns.
function coatTrim(m,first,c){
  const index=c.coat??0;
  if(index<2) return;
  const v=m.data,[x,y,z]=m.base,r=m.m;
  for(let j=first;j<v.length;j+=10){
    if(v[j+9]!==4)continue;
    const a=v[j]-x,b=v[j+1]-y,d=v[j+2]-z;
    const u=a*r[0]+b*r[1]+d*r[2],w=a*r[3]+b*r[4]+d*r[5];
    v[j+6]=a*r[6]+b*r[7]+d*r[8]+u*.37;
    v[j+7]=w+u*.71;v[j+8]=u;v[j+9]=8+index;
  }
}
// Segmented knuckles, palm pads, flexible cuffs and tapered jacket sleeves.
export function glove(m,side,c,flex=0) {
  const first=m.count;
  m.bevel(0,0,0,.119,.103,.115,dark,6,.43);
  m.bevel(side*.044,-.004,.005,.045,.079,.092,graphite,5,.46);
  for(let i=0;i<4;i++){
    const z=.04-i*.026;
    const bend=flex*(i===0?.19:.36+.08*i);
    m.local(-side*.034,.007,z,0,0,side*bend,()=>{
      m.bevel(0,.008,0,.052,.081-i*.005,.027,i===0?graphite:dark,6,.54);
      m.bevel(-side*.024,.022,0,.014,.031,.022,c,4);
      m.box(0,-.009,0,.054,.005,.026,ink,6);
      m.local(.013*side,.041,0,0,0,-side*(.37+bend),()=>{
        m.bevel(0,0,0,.051,.022,.025,graphite,6);
        m.box(.019*side,.009,0,.016,.005,.02,c,4);
      });
    });
  }
  m.limb([side*.046,.018,.04],[side*.02,.066+flex*.012,-.037],.042,.035,dark,6);
  for(let i=0;i<3;i++)m.local(side*.067,.006,.024-i*.024,0,.36,0,()=>m.box(0,0,0,.005,.038,.01,c,4));
  coatTrim(m,first,c);
}
export function sleeve(m,a,b,c,look) {
  m.limb(a,b,.097,.168,look?.base||graphite,6);
  const at=t=>a.map((v,i)=>v+t*(b[i]-v));
  m.limb(at(.09),at(.35),.128,.147,ink,6);
  // Sample the same wrap on the wide bracer in wrist-relative coordinates.
  const [x,y,z]=b.map((v,i)=>v-a[i]),length=Math.hypot(x,y,z);
  m.local(...a,Math.atan2(x,-z),Math.asin(y/length),0,()=>{
    const first=m.count;
    m.limb([0,0,-.17*length],[0,0,-.29*length],.144,.15,c,4);
    coatTrim(m,first,c);
  });
  m.limb(at(.21),at(.25),.15,.152,graphite,5);
  m.limb(at(.34),at(.42),.154,.16,dark,5);
  m.limb(at(.47),at(.81),.165,.183,look?.panel||dark,6);
  m.limb(at(.57),at(.676),.177,.182,look?.trim||c,look?6:4);
  for(const t of [.51,.72])m.limb(at(t),at(t+.029),.169+.024*t,.17+.024*t,look?.base||graphite,6);
  if(look?.designer)m.limb(at(.835),at(.988),.185,.191,look.base,6);
}
