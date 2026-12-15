import {skins} from './gear-art.js?v=ccdcf09ca76a';
import {knifeArt} from './knives.js?v=ccdcf09ca76a';
import {operator} from './operator.js?v=ccdcf09ca76a';
import {emitter,sleeve,glove,sizeOf} from './gear-art.js?v=ccdcf09ca76a';
import {maps,mapId} from '../shared/arena.js?v=ccdcf09ca76a';
import {Mesh} from './mesh.js?v=ccdcf09ca76a';
import {speed} from '../shared/movement.js?v=ccdcf09ca76a';
import {catalog,equipped} from '../shared/equipment.js?v=ccdcf09ca76a';


const dark='#15212f',metal='#344358',rubber='#0c141e',white='#e6e8e3',mint='#36ffd1';
const accent=skins;
const kinds={frag:'#ff963a',smoke:'#a0afbe',flash:'#ffec7c',fire:'#ff5033',core:'#fcac23'};
export function menuCam(t) {
  const [x,y,z,yaw,pitch]=maps[mapId].view;
  return {x,y,z,yaw:yaw+.015*Math.sin(t*.16),pitch,fov:1.17};
}
function capsule(m,id) {
  const c=kinds[id];
  if (id==='core') {
    m.bevel(0,0,0,.255,.2,.15,metal,5);
    for (const k of [-1,0,1]) m.box(.075*k,0,0,.04,.17,.16,c,3);
    m.box(0,.115,0,.18,.03,.12,dark);
    m.box(0,.135,0,.08,.018,.04,mint,3);
    return;
  }
  m.loft(0,0,0,[[-.101,.115,.115],[-.077,.151,.151],[.078,.151,.151],[.096,.121,.121]],metal,5,'y',.54);
  for(const k of [-1,1])m.tube(0,k*.06,0,.079,.021,dark,'y',16,6);
  m.tube(0,.005,0,.079,.09,c, 'y',12,3);
  m.tube(0,.095,0,.048,.045,rubber);
  m.box(.045,.098,0,.091,.023,.07,white);
}
const viewMesh=new Mesh(),actors=new Mesh();
export function hand(p,t,kick) {
  if (p.zoom) return null;
  const m=viewMesh.clear(), id=equipped(p).id, c=accent[p.skin]||accent[0];
  const swing=p.grounded?Math.min(speed(p)*.0017,.009):0;
  const draw=p.state==='draw'?p.ticks/(p.slot===3?21:17):0;
  const look=p.state==='inspect'?Math.sin(Math.PI*p.ticks/92):0;
  const reload=p.state==='reload'?Math.sin(Math.PI*p.ticks/catalog[id].reload):0;
  const swipe=p.slot===3&&p.state==='fire'?Math.sin(p.ticks*Math.PI/7):0;
  const x=(p.slot===1?.235:.194)+Math.sin(p.travel*2.56)*swing-.194*look-.3*swipe;
  const y=(catalog[id].zoom?-.288:p.slot===1?-.236:-.189)+Math.sin(p.travel*5.12)*swing+.058*look-.34*draw-.061*reload+.002*Math.cos(t*3);
  const z=(p.slot===1?-.622:-.48)+.05*kick-.16*look;
  const pitch=.045+kick*.145-.48*draw+reload*.81;
  const yaw=-.24-look*1.07, roll=-.04+look*.38-reload*.49;
  if (id==='knife') {
    // The blade pivots independently of the palm during a flourish.
    const inspect=p.state==='inspect'?1-p.ticks/92:0;
    m.pose(x+.034,y-.005,z-.14,-.34+look*1.03,pitch,-.58+look*.46-swipe*1.1);
    knifeArt(m,p.blade,c,inspect,draw);
  } else {
    m.pose(x,y,z,yaw,pitch,roll);
    if (p.slot>=4) capsule(m,id);
    else emitter(m,id,c,reload,kick>.65);
  }
  const palm=p.slot===3?[.015,-.051,.013]:[.018,-.108,.032];
  const grip=m.transform(...palm);
  m.local(...palm,0,.15,-.15,()=>glove(m,1,c));
  const support=p.slot===1?[.008-reload*.056,-.097-reload*.242,-sizeOf(id)*.57+reload*.198]:[-.054,-.112,-.014];
  const off=m.transform(...support);
  if(p.slot<3) m.local(...support,0,-.18,-.28,()=>glove(m,-1,c));
  m.reset();
  sleeve(m,grip,[.437,-.521,-.097],c);
  if(p.slot<3) sleeve(m,off,[-.285,-.48,-.298],c);
  return m;
}
export function scene(s,p,t,traces) {
  const m=actors.clear();
  for (const a of s.players) if (a.id!==p.id&&a.alive) {
    // The radar still receives all teammates, but skip mesh work behind the view.
    if((a.x-p.x)*Math.sin(p.yaw)-(a.z-p.z)*Math.cos(p.yaw)<-1.25&&Math.abs(p.pitch)<.4) continue;
    if(a.grounded) {
      m.tube(a.x,a.y+.014,a.z,.34,.004,'#485061','y',14,8);
    }
    operator(m,a,t,false,Math.hypot(a.x-p.x,a.z-p.z)<7);
  }
  for (const d of s.drops) {
    const id=d.held.id;
    m.pose(d.x,d.y+.17,d.z,t*.75);
    if (kinds[id]) capsule(m,id);
    else {
      emitter(m,id,accent[1],0,false,false,.8);
    }
  }
  for (const q of s.projectiles) {m.pose(q.x,q.y,q.z,t*6,t*4);capsule(m,q.id);}
  if (s.bomb) {m.pose(s.bomb.x,s.bomb.y+.14,s.bomb.z);capsule(m,'core');}
  m.reset();
  for (const f of s.fields) {
    if (f.kind==='smoke') {
      for (let i=0;i<19;i++) {
        const a=i*2.39+t*.22,r=i?1.89:0;
        m.tube(f.x+r*Math.sin(a),f.y+1.34+Math.sin(i+t)*.5,f.z+r*Math.cos(a),
          1.58+.15*Math.cos(a),3.7+Math.sin(i*31+t),i%2?'#84909a':'#90999f','y',9);
      }
    } else {
      for (let i=0;i<45;i++) {
        const a=i*2.4,r=Math.sqrt(i/45)*f.radius,h=.56+.42*Math.sin(t*9+i);
        m.box(f.x+r*Math.sin(a),f.y+h/2,f.z+r*Math.cos(a),.34,h,.34,i%2?'#ff5720':'#ffc534',3);
      }
    }
  }
  for (const {at,to,spark} of traces) {
    if(!spark) m.line([at.x,at.y-.08,at.z],[to.x,to.y,to.z],.013,'#ffdc8c',3);
    else {
      const pos=u=>[at.x+(to.x-at.x)*u+Math.sin(u*Math.PI),at.y-.2+(to.y-at.y+.2)*u+Math.sin(u*Math.PI)*1.25,at.z+(to.z-at.z)*u];
      for(let i=0;i<16;i++) m.line(pos(i/16),pos((i+1)/16),.04,i%2?'#b363ff':'#62faff',3);
    }
  }
  return m;
}

const preview=new Mesh();
export function displayItem(t,aspect,kind,i,weapon='arc',compact=false) {
  const m=preview.clear(),blade=kind==='blade',wave=Math.sin(t*.9);
  const lens=weapon==='lens'&&!blade;
  const distance=blade?.83:lens?1.32:1.07;
  const depth=distance*(compact?1.48:Math.max(1,1.36/aspect));
  const x=compact?0:Math.min(.68,aspect*.30)*depth;
  const y=compact?.618*Math.max(.67,.61/aspect)*depth:0;
  m.pose(x+(blade?-.085:.17),y+(blade?-.04:.04),-depth,blade?wave*.58:-1.29+wave*.43,.15,blade?-1.03:-.10);
  if(blade) knifeArt(m,i,skins[0],Math.min(1,t%4/1.7),0);
  else emitter(m,weapon,skins[i],0,false,true,weapon==='pip'?1.56:1.02);
  return m;
}
