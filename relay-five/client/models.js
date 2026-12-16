import {apparel} from '../shared/apparel.js?v=4f409344160e';
import {core} from './core.js?v=4f409344160e';
import {beacons} from './world-art.js?v=4f409344160e';
import {skins,bladeTints} from './gear-art.js?v=4f409344160e';
import {knifeArt} from './knives.js?v=4f409344160e';
import {bladeModel} from '../shared/finishes.js?v=4f409344160e';
import {constellation} from './frames.js?v=4f409344160e';
import {gesture,bladeGesture,envelope} from './inspect.js?v=4f409344160e';
import {operator} from './operator.js?v=4f409344160e';
import {emitter,sleeve,glove,sizeOf} from './gear-art.js?v=4f409344160e';
import {maps,mapId,HZ} from '../shared/arena.js?v=4f409344160e';
import {Mesh} from './mesh.js?v=4f409344160e';
import {speed} from '../shared/movement.js?v=4f409344160e';
import {catalog,equipped,INSPECT_TICKS} from '../shared/equipment.js?v=4f409344160e';


const dark='#15212f',metal='#344358',rubber='#0c141e',white='#e6e8e3',mint='#36ffd1';
const accent=skins;
const kinds={frag:'#ff963a',smoke:'#a0afbe',flash:'#ffec7c',fire:'#ff5033',core:'#fcac23'};
export function menuCam(t) {
  const [x,y,z,yaw,pitch]=maps[mapId].view;
  return {x,y,z,yaw:yaw+.015*Math.sin(t*.16),pitch,fov:1.17};
}
function capsule(m,id,u=0,energy=0,t=0) {
  const c=kinds[id];
  const pulse=energy*envelope(u,.16,.31,.54,.8);
  if(pulse>.015){
    const points={frag:5,flash:8,smoke:4,fire:3,core:6}[id];
    m.local(0,.136+.105*pulse,0,Math.PI/2,0,0,()=>{
      constellation(m,points,.078*pulse,u*8,c,pulse);
    });
  }
  if(id==='core')return core(m,t);
  m.loft(0,0,0,[[-.101,.115,.115],[-.077,.151,.151],[.078,.151,.151],[.096,.121,.121]],metal,5,'y',.54);
  for(const k of [-1,1])m.tube(0,k*.06,0,.079,.021,dark,'y',16,6);
  m.tube(0,.005,0,.079,.09,c, 'y',12,3);
  m.tube(0,.095,0,.048,.045,rubber);
  m.box(.045,.098,0,.091,.023,.07,white);
}
const viewMesh=new Mesh(),actors=new Mesh();
export const PREVIEW_LOOP=INSPECT_TICKS/HZ+.6;
// Work in camera space. Grips use the animated object's coordinate frame,
// then the sleeve endpoints are solved from those two world positions.
export function hand(p,t,kick,settings={},subtick=0,land=0) {
  if (p.zoom) return null;
  const m=viewMesh.clear(),id=equipped(p).id,spec=catalog[id];
  const look=apparel.shirt[p.shirt];
  const blade=p.slot===3,primary=p.slot===1,sidearm=p.slot===2;
  const c=blade?(bladeTints[p.blade]||bladeTints[0]):accent[p.skin]||accent[0];
  const trim=({ash:'#67758b',arctic:'#e0fbff',pulse:'#ff4db2'})[settings.gloves]||c;
  const motion=(settings.motion??100)/100,energy=(settings.intensity??85)/100;
  const style=settings.inspection||'cinematic';
  const swing=p.grounded?Math.min(speed(p)*.0017,.009)*motion:0;
  const ticks=Math.max(0,p.ticks-subtick);
  const draw=p.state==='draw'?Math.min(1,ticks/(blade?21:17)):0;
  const u=p.state==='inspect'?Math.min(1,1-ticks/INSPECT_TICKS):0;
  m.left=settings.hand==='left';m.progress=u;m.studio=false;
  const pose=blade?bladeGesture(bladeModel(p.blade),u,style,draw):gesture(id,u,style);
  const {lift}=pose;
  const reload=p.state==='reload'?Math.sin(Math.PI*ticks/(spec.reload||100)):0;
  const swipe=blade&&p.state==='fire'?Math.sin(ticks*Math.PI/7):0;
  // Ease the held model through lateral changes without moving the reticle.
  const lateral=((p.vx||0)*Math.cos(p.yaw||0)+(p.vz||0)*Math.sin(p.yaw||0))*motion*(1-lift);
  const stride=p.travel+(p.grounded?speed(p)*subtick/HZ:0);
  const x=(primary?.235:.194)+Math.sin(stride*2.56)*swing-.3*swipe-.0022*lateral;
  const y=(spec.zoom?-.288:primary?-.236:-.189)+Math.sin(stride*5.12)*swing-.035*land*motion-.34*draw-.061*reload+.002*Math.cos(t*3)*motion;
  const z=(primary?-.622:-.48)+.05*kick*motion;
  const pitch=.045+(kick*.145-land*.046)*motion-.48*draw+reload*.81;
  if (blade) {
    m.pose(x+.034-.196*lift+pose.x,y-.005+.108*lift+pose.y,z-.14-.285*lift+pose.z,
      -.34+.27*lift+pose.tilt,pitch+.17*pose.display+pose.bank*.33,
      -.58+lift*.72-pose.tilt*.86+pose.bank*.67-(pose.ring?.94:.64)*pose.flourish-swipe*1.1);
    knifeArt(m,p.blade,c,u,draw,style,energy);
  } else {
    // Correct translation after rotation so the main hand stays on the grip.
    const pivot=[.018,-.108,.032];
    m.pose(x-lift*(sidearm?.11:.065)+pose.x,y+lift*(spec.zoom?.287:primary?.235:.178)+pose.y,
      z-lift*(spec.zoom?.38:primary?.29:.18)+pose.z,-.24+pose.yaw,pitch+pose.pitch,
      -.04-reload*.49+pose.roll+.006*lateral);
    const drift=m.transform(...pivot,true);
    const wrist=m.base.map((v,i)=>v+((i===1?-.11:0)-drift[i])*lift);
    m.base=wrist;
    if (p.slot>=4) capsule(m,id,u,energy*(style==='calm'?.34:1),t);
    else emitter(m,id,c,reload,kick>.65,true,1,u,style,energy,
      Number.isFinite(equipped(p).ammo)?equipped(p).ammo/spec.mag:null);
  }
  const palm=blade?[.012,-.038,.009]:[.018,-.108,.032];
  const grip=m.transform(...palm);
  const finger=pose.flex;
  m.local(...palm,0,.15,-.15,()=>glove(m,1,trim,finger));
  const support=primary?[.008-reload*.056,-.097-reload*.242,-sizeOf(id)*.57+reload*.198]:[-.054,-.112,-.014];
  const off=m.transform(...support);
  // Release the foregrip during a freestyle roll and meet it again on the catch.
  const release=pose.release||0;
  if(release>0){
    const parked=[grip[0]-.24,grip[1]-.12,grip[2]+.035];
    for(let i=0;i<3;i++)off[i]+=(parked[i]-off[i])*release;
  }
  if(p.slot<3&&release===0)m.local(...support,0,-.18,-.28,()=>glove(m,-1,trim,finger*.55));
  m.reset();
  if(p.slot<3&&release>0)m.local(...off,-1.43,-.18,.46*release-.28,()=>glove(m,-1,trim,release));
  sleeve(m,grip,[.437-.123*lift+(blade?.181*pose.flourish:0),-.521,-.097],trim,look);
  if(p.slot<3) sleeve(m,off,[-.285-.12*lift,-.48,-.298],trim,look);
  return m;
}
// Use the actual hand rig when trying on a finish. Project it into the
// shop's free space without changing the weapon or inventory in the match.
export function tryOn(t,aspect,kind,i,weapon,compact,settings) {
  const id=kind==='blade'?'knife':weapon,slot=catalog[id].slot;
  const u=Math.min(1,(t%PREVIEW_LOOP)*HZ/INSPECT_TICKS);
  const m=hand({slot,inv:{[slot]:{id}},state:'inspect',ticks:INSPECT_TICKS*(1-u),
    skin:i,blade:i,grounded:true,vx:0,vz:0,travel:0},t,0,settings);
  const scale=compact?.54:Math.min(.8,aspect*.48);
  const offsetX=compact?0:aspect*.304*(m.left?-1:1);
  const offsetY=compact?.626*Math.max(.67,.61/aspect):.095;
  const a=m.data;
  for(let j=0;j<a.length;j+=10){
    a[j]=scale*a[j]-offsetX*a[j+2];a[j+1]=scale*a[j+1]-offsetY*a[j+2];
  }
  return m;
}
export function scene(s,p,t,traces) {
  const m=actors.clear();
  if(s.arena)beacons(m,t,s.bomb);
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
    if (kinds[id]) capsule(m,id,0,0,t);
    else {
      emitter(m,id,accent[1],0,false,false,.8);
    }
  }
  for (const q of s.projectiles) {m.pose(q.x,q.y,q.z,t*6,t*4);capsule(m,q.id);}
  if (s.bomb) {m.pose(s.bomb.x,s.bomb.y+.14,s.bomb.z);core(m,t,s.left);}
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
  for (const {at,to,spark,time} of traces) {
    // Sparks bloom at the server-confirmed endpoint, with a short ballistic arc.
    const age=t-time/1000;
    if(age>=0&&age<.23){
      for(let i=0;i<6;i++){
        const a=i*2.399+to.x,dist=.085+age*1.5;
        const x=to.x+dist*Math.sin(a),y=to.y+age*(1.75+i*.36)-age*age*12,z=to.z+dist*Math.cos(a);
        m.line([x,y,z],[x+.058*Math.sin(a),y+.049-age*.3,z+.058*Math.cos(a)],
          .014*(1-age/.23),spark?'#ae88ff':i%2?'#ffba5e':'#fffecd',3);
      }
    }
    if(!spark&&age>.08)continue;
    if(!spark) m.line([at.x,at.y-.08,at.z],[to.x,to.y,to.z],.013,'#ffdc8c',3);
    else {
      const pos=u=>[at.x+(to.x-at.x)*u+Math.sin(u*Math.PI),at.y-.2+(to.y-at.y+.2)*u+Math.sin(u*Math.PI)*1.25,at.z+(to.z-at.z)*u];
      for(let i=0;i<16;i++) m.line(pos(i/16),pos((i+1)/16),.04,i%2?'#b363ff':'#62faff',3);
    }
  }
  return m;
}

const preview=new Mesh();
export function displayItem(t,aspect,kind,i,weapon='arc',compact=false,settings={},view={}) {
  const m=preview.clear(),blade=kind==='blade',wave=Math.sin(t*.9);
  const lens=!!catalog[weapon].zoom&&!blade;
  const distance=blade?.83:lens?1.32:1.07;
  const depth=distance*(compact?1.87:Math.max(1.08,1.62/aspect));
  const yaw=(view.angle||0)+(blade?wave*.58:-1.29+wave*.43);
  m.pose(0,0,-depth,yaw,.15+(view.pitch||0),blade?-1.03:-.10);
  // Recenter on the model's mass so rotating the preview never orbits the grip.
  const center=m.transform(0,blade?.074:-.035,blade?0:catalog[weapon].slot===2?-.067:-.148,true);
  m.base=m.base.map((v,i)=>v-center[i]);
  m.progress=Math.min(1,t%PREVIEW_LOOP*HZ/INSPECT_TICKS);
  if(blade) knifeArt(m,i,skins[0],m.progress,0,settings.inspection,(settings.intensity??85)/100);
  else emitter(m,weapon,skins[i],0,false,true,catalog[weapon].slot===2?1.48:1.02,m.progress,settings.inspection,(settings.intensity??85)/100);
  // Project into the free region of the shop, with margin for the top and
  // bottom controls. Apply manual zoom after fitting the default framing.
  const tan=Math.max(Math.tan(.59),.61/aspect);
  const cx=compact?0:.43,cy=compact?.59:.15;
  const limitX=(compact?.9:.485)*aspect*tan,limitY=(compact?.213:.547)*tan;
  const a=m.data;
  let extent=1;
  for(let j=0;j<a.length;j+=10){
    const invZ=-1/a[j+2];
    extent=Math.max(extent,Math.abs(a[j])*invZ/limitX,Math.abs(a[j+1])*invZ/limitY);
  }
  const scale=(view.zoom||1)/extent;
  for(let j=0;j<a.length;j+=10){
    a[j]=a[j]*scale-a[j+2]*cx*aspect*tan;
    a[j+1]=a[j+1]*scale-a[j+2]*cy*tan;
  }
  return m;
}
