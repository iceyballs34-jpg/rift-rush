// Procedural set dressing. Playable volumes come exclusively from shared/arena.
// Background structures are placed outside the bounds of both court sizes.
import {walls,sites,mapId,duelMap} from '../shared/arena.js?v=4c0c9f4e1a61';
import {frontierColors,structure,horizon,drift} from './frontiers.js?v=4c0c9f4e1a61';
import {Mesh} from './mesh.js?v=4c0c9f4e1a61';

const midnight='#172039',brass='#ffc470',red='#ca3635',ink='#0c1427',pink='#ff4bac',
  ice='#64faff',white='#ebffff',sea='#247588',pearl='#a1d4d8',tau=2*Math.PI;
const sides=[-1,1];
const palette={
  ...frontierColors,
  lantern:['#847080','#995251','#39273d','#ff923d'],
  undertow:['#54788d','#45718c','#172e4b',ice],
  highrise:['#524969','#64577e','#25233f',pink]
};
function faces(m,{x,z,w,d},callback){
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    m.pose(x-Math.sin(a)*w/2,0,z+Math.cos(a)*d/2,a);
    callback(i%2?d:w,i);
  }
  m.reset();
}
function lamp(m,x,y,z){
  m.loft(x,y,z,[[-.43,.3,.3],[-.26,.56,.56],[.26,.56,.56],[.43,.3,.3]],'#ff783c',3);
  for(const k of sides){
    m.box(x,y+k*.403,z,.34,.077,.34,ink);
    m.box(x,y+k*.25,z,.53,.028,.54,brass,3);
  }
  m.box(x,y-.57,z,.044,.26,.044,brass,3);
}
function eaves(m,x,y,z,w,d){
  m.loft(x,y,z,[[0,w+.32,d+.32],[.11,w+.52,d+.52],[.26,w-.13,d-.13],[.91,w*.67,d*.67]],midnight,2,'y',.065);
  m.box(x,y-.043,z,w+.21,.08,d+.21,brass,5);
  for(const s of sides)for(const k of sides){
    m.local(x+s*w*.45,y+.21,z+k*d*.49,0,0,s*.26,()=>{
      m.box(0,0,0,w*.16,.19,.34,midnight);
      m.box(0,.095,0,w*.16,.04,.25,brass);
    });
  }
}
function shrine(m,b){
  const {x,z,w,h,d}=b;
  eaves(m,x,h,z,w,d);
  faces(m,b,span=>{
    m.box(0,h*.56,.016,span-.36,h*.56,.035,'#542033');
    m.box(0,h*.59,.041,span-.73,h*.42,.02,'#ffb562',3);
    for(const s of sides){
      m.box(s*(span/2-.16),h/2,.055,.27,h,.14,red,2);
      m.box(0,h*(.59+.093*s),.06,span-.6,.058,.045,ink);
    }
    const n=Math.ceil(span*1.5);
    for(let j=0;j<=n;j++)m.box((span-.72)*(j/n-.5),h*.59,.074,.09,h*.46,.071,'#421d2c');
    m.box(0,h-.45,.09,span,.21,.11,red);
    if(span>=5)lamp(m,span*.34,h-.84,.28);
  });
}
function observatory(m,b){
  const {x,z,w,h,d}=b;
  m.bevel(x,h-.03,z,w+.25,.4,d+.25,pearl,5);
  m.box(x,h+.18,z,w-.29,.09,d-.29,sea,2);
  m.tube(x,h+.23,z,1.1,.094,midnight,'y',12);
  m.tube(x,h+.29,z,1,.06,ice,'y',12,3);
  m.tube(x,h+.34,z,.92,.083,sea,'y',12,5);
  m.box(x,h-.34,z,w+.07,.08,d+.07,ice,3);
  faces(m,b,span=>{
    m.box(0,h*.59,.024,span-.3,h*.49,.08,midnight);
    m.box(0,h*.59,.08,span-.69,h*.37,.044,'#05577c',9);
    for(const s of sides){
      m.box(s*(span*.5-.18),h*.5,.06,.28,h,.11,pearl,5);
      m.box(0,h*(.59+s*.193),.107,span-.63,.06,.04,ice,3);
      m.local(s*(span*.5-.74),h*.59,.125,0,0,s*.35,()=>{
        m.box(0,0,0,.17,h*.47,.12,sea,5);
      });
    }
    if(span>4){
      m.tube(0,h*.59,.12,.79,.11,pearl,'z',12,5);
      m.tube(0,h*.59,.18,.693,.06,ink,'z',12);
      m.tube(0,h*.59,.22,.606,.03,'#0da8c9','z',12,9);
      for(const k of [-1,0,1])m.box(k*.21,h*.59,.25,.084,k?.35:.64,.018,white,3);
    }
  });
}
function tower(m,b){
  const {x,z,w,h,d}=b;
  const accent=(x+z)>0?ice:pink;
  m.box(x,h-.1,z,w+.18,.36,d+.18,ink);
  m.box(x,h+.06,z,w+.13,.088,d+.13,accent,3);
  m.box(x,h+.12,z,w-.18,.11,d-.18,midnight,2);
  m.box(x,h+.18,z,w*.64,.025,d*.65,'#464367',5);
  for(let j=-2;j<=2;j++)m.box(x+w*.109*j,h+.2,z,w*.07,.029,d*.59,ink);
  faces(m,b,(span,i)=>{
    m.box(0,h*.57,.03,span-.21,h*.63,.061,midnight);
    for(let j=1;j<=4;j++)m.box(0,h*(.24+.13*j),.072,span-.33,.044,.035,'#68769b',5);
    for(const k of sides)m.box(k*(span/2-.29),h*.5,.083,.16,h,.084,ink);
    const side=i%2?1:-1;
    if(span>3.5){
      m.box(0,h*.58,.113,span*.74,1.89,.075,'#372252',9);
      for(let j=0;j<3;j++)m.local((j-1)*.64,h*.58,.166,0,0,-.52*side,()=>{
        m.box(0,0,0,.31,1.34,.022,j===1?white:accent,3);
      });
      m.box(0,h*.58-.84,.164,span*.64,.04,.027,accent,3);
    }else m.box(0,h*.57,.13,.13,h*.48,.082,accent,3);
  });
}
function templeHills(m,r){
  for(let i=0;i<6;i++){
    const a=i*tau/6-.59,x=Math.sin(a)*(r+9),z=Math.cos(a)*(r+9);
    const floors=i%2?3:5;
    for(let j=0;j<floors;j++){
      const w=9-j*1.23,y=5+j*3.28;
      m.box(x,y,z,w,3.3,w,red,2);
      m.box(x,y+.16,z,w+.04,.86,w+.04,'#ff9547',3);
      eaves(m,x,y+1.51,z,w+2,w+2);
    }
    m.tube(x,6+3.28*floors,z,.11,6,brass,'y',7,5);
  }
  for(let i=0;i<19;i++){
    const a=tau*i/19,x=Math.sin(a)*r,z=Math.cos(a)*r,y=5.5+2*Math.sin(3*i);
    m.pose(x,0,z,a);
    m.box(0,y*.5,0,.62,y,.62,'#432338');
    for(let j=0;j<5;j++){
      const v=j*2.4;
      m.local(2.7*Math.sin(v),y+1.3*Math.cos(v*2)+1,2.7*Math.cos(v),v,.17,.09,()=>{
        m.loft(0,0,0,[[-1.7,2.5,2],[-.27,5.5,5],[.56,4.9,4],[1.35,2,2]],
          ['#ff90b1','#dd527c','#b24067','#ff7294','#f781a5'][j],2,'y',.55);
      });
    }
  }
  m.reset();
  for(const k of sides){
    const z=k*(duelMap?15:28);
    for(const s of sides){
      m.tube(5*s,5,z,.41,10,red,'y',10,2);
      m.box(s*5,9.2,z,1.3,.54,1.4,brass,5);
      lamp(m,s*6,8.4,z);
    }
    m.box(0,7.56,z,13,.46,.48,red);
    m.box(0,9.78,z,15,.65,.88,red);
    m.box(0,10.22,z,16,.34,1.15,ink);
    m.box(0,8.63,z,1.32,1.9,.84,brass,5);
  }
}
function reef(m,r){
  for(let i=0;i<29;i++){
    const a=tau*i/29,h=5+4*Math.sin(i*9);
    m.pose(r*Math.sin(a),0,r*Math.cos(a),a);
    m.loft(0,0,0,[[0,10,9],[h*.71,6,6],[h,4,5]],'#103258',2);
    for(let j=0;j<5;j++){
      const c=['#ff6282','#137a87','#dd659c','#0da29a','#379df5'][j];
      const top=h+1+Math.abs(3*Math.sin(i*2+j));
      m.loft(j-2,0,0,[[h-.6,.52,.63],[top-1,.31,.67,0,.43],[top,.078,.52,0,-.35]],c,2);
    }
  }
  m.reset();
  // Ribbed glass dome. Its supports start beyond the play boundary.
  for(let i=0;i<4;i++)m.local(0,0,0,i*tau/8,0,0,()=>{
    const at=a=>m.transform(Math.cos(a)*(r+5),Math.sin(a)*21,0);
    for(let j=0;j<18;j++)m.line(at(j*Math.PI/18),at((j+1)*Math.PI/18),.24,sea);
  });
  for(let i=0;i<20;i++)m.local(0,20.73,0,i*tau/20,0,0,()=>m.box(0,0,5,1.59,.1,.25,ice,3));
}
function skyline(m,r){
  for(let i=0;i<46;i++){
    const a=tau*i/46,dist=r+7+Math.sin(i*3)*6;
    const h=10+22*(.5+.5*Math.sin(i*17)),c=i%3?ice:pink,w=4+i%4;
    m.pose(Math.sin(a)*dist,0,Math.cos(a)*dist,Math.PI-a);
    m.box(0,h/2,0,w,h,w,midnight,2);
    m.box(0,h-.52,0,w+.1,.24,w+.1,c,3);
    for(let j=0;j<10;j++)m.box(0,h-1.25-j*.81,w*.5+.02,w-.55,.28,.06,(i+j)%4?'#36618b':c,3);
    m.box(-w*.38,h*.5,w*.5+.06,.21,h,.08,c,3);
    if(i%4===0)m.tube(0,h+1.28,0,.06,4.6,pink,'y',6,3);
  }
  m.reset();
  for(const k of sides){
    m.box(0,9,-6+.84*k,87,.28,.35,ink);
    m.box(0,8.87,-6+.84*k,87,.06,.37,ice,3);
    m.box(k*(duelMap?13:26),4.5,-6,.79,9,2.3,midnight);
  }
}
export function districtYard(sign){
  const m=new Mesh(),[floor,wall,edge,lit]=palette[mapId];
  m.box(0,-.12,0,100,.24,100,floor,1);
  const hall={lantern:shrine,undertow:observatory,highrise:tower}[mapId]||((m,b)=>structure(m,b,mapId,faces));
  // A different center stripe for each route, with light strips leading
  // toward both spawns. Leave the middle clear in the smaller courts.
  const lane=duelMap?8.85:21.95,depth=duelMap?13:25;
  for(const k of sides){
    m.box(k*lane,.004,0,.56,.006,2*depth,edge,2);
    m.box(k*lane,.009,0,.06,.005,2*depth,lit,3);
    for(let j=-depth;j<depth;j+=3){
      m.box(k*lane,.012,j,.41,.005,.047,lit,3);
    }
  }
  for(const b of walls){
    const {x,z,w,d,h,kind}=b;
    const boundary=kind==='boundary';
    m.box(x,h*.5,z,w,h,d,boundary?edge:kind==='hall'?wall:edge,2);
    m.box(x,.21,z,w+.1,.42,d+.1,ink,2);
    if(kind==='hall')hall(m,b);
    else {
      m.box(x,h-.16,z,w+.05,.21,d+.05,lit,3);
      m.box(x,h,z,w+.08,.13,d+.08,boundary?ink:wall,2);
      faces(m,b,(span,i)=>{
        if(boundary){
          if(span<3)return;
          const n=Math.ceil(span/4);
          for(let j=0;j<n;j++){
            const x=span*((j+.5)/n-.5);
            m.box(x,h*.55,.031,span/n-.26,h*.63,.074,wall,2);
            m.box(x,h*.64,.083,span/n-.47,.12,.044,lit,3);
          }
        }else{
          for(const k of sides)m.box(k*(span/2-.17),h*.5,.047,.17,h-.2,.117,wall,5);
          m.box(0,h*.53,.046,span-.64,h*.36,.1,wall,2);
          m.box(0,h*.53,.105,span*.32,.078,.038,lit,3);
        }
      });
    }
  }
  const radius=duelMap?20:37;
  if(frontierColors[mapId])horizon(m,radius,mapId);
  else ({lantern:templeHills,undertow:reef,highrise:skyline})[mapId](m,radius);
  for(const site of sites){
    const color=site.name==='A'?'#ff7346':'#46eaff';
    for(let j=0;j<40;j++)m.local(site.x,.02,site.z,j*tau/40,0,0,()=>{
      m.box(0,0,3.72,.53,.015,j%5?.069:.26,color,3);
    });
    m.local(site.x,.024,site.z,0,-Math.PI/2,0,()=>sign(m,site.name,0,0,0,.41));
  }
  return m;
}

// These inexpensive moving silhouettes never enter the collision scene.
export function ambience(m,t){
  const radius=duelMap?11:24;
  if(frontierColors[mapId])return drift(m,t,mapId,radius);
  if(mapId==='highrise'){
    const x=(t*8)%106-53;
    for(let j=-1;j<=1;j++){
      m.pose(x+j*7.4,10.39,-6);
      m.bevel(0,0,0,7.25,2.47,2.54,'#a697bf',5,.42);
      m.box(0,0,0,6.35,.86,2.56,ink);
      for(let w=-2;w<=2;w++)m.box(w*1.16,0,0,.96,.63,2.59,ice,3);
      m.box(0,-.6,0,6.74,.119,2.56,pink,3);
    }
  }else if(mapId==='undertow'){
    for(let j=0;j<2;j++){
      const a=t*.085+j*Math.PI;
      m.pose(12*Math.cos(a),11+j*3+Math.sin(a*4),12*Math.sin(a),a,0,.18);
      m.loft(0,0,0,[[-3,.05,.07],[-.6,2.07,.76],[1.2,2.7,.83],[1.77,1.28,.31]],'#113458',2,'z');
      for(const k of sides){
        const tip=m.transform(k*4.84,1.54*Math.sin(t*1.28+j),-.66);
        m.poly([m.transform(0,0,1.65),tip,m.transform(0,0,-2.76)],'#21618a',2);
        m.line(m.transform(k*.88,0,1.12),tip,.055,ice,3);
        m.box(k*.7,-.218,1.385,.13,.14,.25,ice,3);
      }
      m.limb([0,0,-2],[Math.sin(t),-.35,-6],.18,.035,midnight);
    }
    for(let j=0;j<25;j++){
      const a=t*.19+j*.071;
      m.pose(18*Math.cos(a),7.7+1.53*Math.sin(a+j*3),16*Math.sin(a)+Math.sin(4*j)*3,a);
      m.loft(0,0,0,[[-.46,.06,.26],[-.19,.22,.46],[.34,.04,.06]],j%2?ice:brass,3,'z');
    }
  }else if(mapId==='lantern'){
    for(let i=0;i<57;i++){
      const a=i*13.79+t*.68;
      const y=1+((i*7.53+t*.81)%10);
      m.pose(radius*Math.sin(i*31)+1.3*Math.sin(a),12-y,radius*Math.cos(i*43)+Math.cos(a),a,a*2,a*.4);
      m.box(0,0,0,.126,.054,.016,i%2?'#ff9bba':'#ff769b',3);
    }
  }
  m.reset();
}
