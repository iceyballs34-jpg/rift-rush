import {maps,mapId} from '../shared/arena.js';
import {Mesh} from './mesh.js';
import {hitboxes,speed} from '../shared/movement.js';
import {catalog,equipped} from '../shared/equipment.js';


const dark='#15212f',metal='#344358',rubber='#0c141e',white='#e6e8e3',mint='#36ffd1';
const accent=['#ff632f','#42dbf1'], team=['#ff712c','#2cceee'];
const kinds={frag:'#ff963a',smoke:'#a0afbe',flash:'#ffec7c',fire:'#ff5033',core:'#fcac23'};
const tau=2*Math.PI;
export function menuCam(t) {
  const [x,y,z,yaw,pitch]=maps[mapId].view;
  return {x,y,z,yaw:yaw+.015*Math.sin(t*.16),pitch,fov:1.17};
}
function avatar(m,p) {
  const [head,body,legs]=hitboxes(p);
  const color=team[p.team], yaw=p.yaw;
  const x=(head.x0+head.x1)/2,z=(head.z0+head.z1)/2;
  const h=body.y1-body.y0;
  m.pose(x,head.y0,z,yaw);
  m.box(0,.17,0,.37,.35,.37,dark);
  m.box(0,.197,-.02,.385,.132,.39,color,3);
  m.box(0,.24,-.214,.26,.025,.012,white,3);
  m.box(0,.346,.01,.29,.035,.28,metal);
  m.pose((body.x0+body.x1)/2,body.y0,(body.z0+body.z1)/2,yaw);
  m.box(0,h/2,0,.52,h,.39,metal);
  m.box(0,h*.58,-.17,.48,h*.66,.14,color);
  m.box(0,h*.53,.215,.41,h*.78,.11,color);
  m.box(0,h*.18,0,.56,.115,.46,dark);
  for (const k of [-1,1]) {
    m.box(.287*k,h*.78,0,.127,.17,.31,color);
    m.box(.27*k,h*.51,-.12,.124,.19,.34,dark);
    m.box(.21*k,h*.56,-.32,.14,.145,.16,metal);
  }
  m.box(.14,h*.68,-.43,.135,.15,p.gun==='pip'?.32:.63,dark);
  m.box(.14,h*.69,-.45,.138,.04,.37,white);
  const stride=p.grounded?Math.sin((p.x+p.z)*3.1)*Math.min(.5,speed(p)*.081):.38;
  const length=legs.y1-legs.y0;
  for (const k of [-1,1]) {
    m.pose(p.x,p.y+length,p.z,yaw,k*stride);
    m.box(.135*k,-length*.46,0,.208,length,.245,metal);
    m.box(.135*k,-length+.09,-.045,.216,.18,.34,dark);
  }
  m.reset();
}
function capsule(m,id) {
  const c=kinds[id];
  if (id==='core') {
    m.box(0,0,0,.255,.2,.15,metal);
    for (const k of [-1,0,1]) m.box(.075*k,0,0,.04,.17,.16,c,3);
    m.box(0,.115,0,.18,.03,.12,dark);
    m.box(0,.135,0,.08,.018,.04,mint,3);
    return;
  }
  m.tube(0,0,0,.075,.17,metal);
  m.tube(0,.005,0,.079,.09,c, 'y',12,3);
  m.tube(0,.095,0,.048,.045,rubber);
  m.box(.045,.098,0,.091,.023,.07,white);
}
function blade(m,c) {
  m.box(0,0,0,.055,.24,.055,dark);
  m.box(0,.117,0,.115,.026,.07,c,4);
  for (let i=0;i<5;i++) m.box(0,-.078+i*.035,0,.058,.013,.058,metal);
  const vertex=(x,y,z)=>m.transform(x,y,z);
  for (const s of [-1,1]) {
    const tip=vertex(.04,.48,0),center=vertex(.008,.127,.02*s);
    for (const k of [-1,1]) {
      m.face([center,vertex(.045*k,.127,0),vertex(.04*k,.35,0),tip],
        m.transform(.5*k,0,.85*s,true),k===1?white:c,4);
    }
  }
}
// Fictional sports emitters, with a contrasting inlaid finish and luminous charge rail.
function emitter(m,id,c,reload,flash) {
  const small=catalog[id].slot===2, long=!!catalog[id].zoom;
  const length=({pip:.265,dash:.226,pulse:.303,nova:.326,zip:.39,wisp:.36,
    surge:.424,comet:.485,arc:.51,ion:.49,forge:.57,glint:.56,orbit:.58,lens:.64})[id];
  const nose=-length*.71, back=length*.29, shell=({ion:white,nova:white,dash:'#547884',pulse:'#493f76',
    surge:'#596754',wisp:'#697a94',comet:'#34777b',forge:'#8a4d36',glint:'#a7cfe8',orbit:'#524781'})[id]||metal;
  const b=(...a)=>m.box(...a);
  b(0,0,-length*.21,.115,.123,length,dark);
  b(0,.03,-length*.21,.119,.071,length+.005,shell);
  b(0,-.006,-length*.21,.123,.025,length*.98,c,4);
  b(0,-.1,.032,.076,.17,.095,rubber);
  b(0,.017,back,.112,.092,.012,metal);
  b(0,.018,back+.009,.063,.029,.01,dark);
  b(0,.018,back+.016,.043,.009,.01,mint,3);
  for (const k of [-1,1]) {
    b(.044*k,.079,back-.056,.019,.032,.031,rubber);
    b(.044*k,.081,back-.038,.009,.014,.006,c,3);
    for (let i=0;i<6;i++) b(.061*k,.032,nose+.045+i*.023,.006,.032,.01,dark);
  }
  b(0,.074,nose+.032,.013,.021,.02,c,3);
  if (['pulse','comet','orbit'].includes(id)) {
    for(let i=0;i<3;i++) b(-.061,.031,back-.043-i*.026,.008,.035,.012,mint,3);
  }
  if (id==='dash'||id==='wisp') {
    b(0,.074,-.067,.088,.015,.104,shell);
    b(0,.082,-.067,.026,.005,.09,c,4);
  }
  if (id==='nova'||id==='forge') {
    b(0,.006,nose+.056,.133,.145,.108,shell);
    b(0,.01,nose+.04,.136,.035,.088,c,4);
  }
  if (id==='surge') m.tube(0,-.133,-.104,.105,.15,metal,'z',12);
  if (!small) {
    b(0,.067,-.082,.068,.022,.28,rubber);
    for (let i=0;i<13;i++) b(0,.082,.04-i*.02,.075,.009,.012,metal);
    b(0,-.135-reload*.245,-.081,.085,.205,.11,metal);
    b(0,-.176-reload*.245,-.081,.09,.031,.113,c,4);
    b(0,-.04,back+.055,.09,.124,.104,rubber);
    b(0,-.03,back+.098,.072,.096,.058,metal);
    m.tube(0,0,nose-.081,.032,.19,metal,'z');
    m.tube(0,0,nose-.131,.041,.064,dark,'z');
    m.tube(0,0,nose-.151,.043,.016,c,'z',12,4);
    if (long) {
      m.tube(0,.156,-.04,.08,id==='glint'?.27:.34,dark,'z');
      m.tube(0,.156,.084,.085,.021,shell,'z');
      m.tube(0,.156,.134,.063,.012,'#117b8a','z',16,4);
      m.tube(0,.156,.142,.046,.012,'#0b263b','z',16);
    }
    b(-.039,-.104,nose+.094,.146,.145,.141,dark);
    for (let i=0;i<4;i++) b(-.077,-.061,nose+.04+.033*i,.043,.082,.028,metal);
    b(-.155,-.205,nose+.144,.196,.132,.19,metal);
    b(-.179,-.208,nose+.165,.049,.143,.2,c,4);
  }
  if (flash) {
    const z=nose-(small?.061:.22);
    m.tube(0,0,z,.05,.11,'#fff5af','z',7,3);
    b(0,0,z,.018,.21,.026,c,3);b(0,0,z,.21,.018,.026,c,3);
  }
}
export function hand(p,t,kick) {
  if (p.zoom) return null;
  const m=new Mesh(), id=equipped(p).id, c=accent[p.skin];
  const swing=p.grounded?Math.min(speed(p)*.0017,.009):0;
  const draw=p.state==='draw'?p.ticks/(p.slot===3?21:17):0;
  const look=p.state==='inspect'?Math.sin(Math.PI*p.ticks/92):0;
  const reload=p.state==='reload'?Math.sin(Math.PI*p.ticks/catalog[id].reload):0;
  const swipe=p.slot===3&&p.state==='fire'?Math.sin(p.ticks*Math.PI/7):0;
  const x=.214+Math.sin(t*9)*swing-.194*look-.3*swipe;
  const y=-.201+Math.sin(t*18)*swing+.058*look-.34*draw-.061*reload+.002*Math.cos(t*3);
  const z=-.47+.05*kick-.16*look;
  const pitch=.045+kick*.145-.48*draw+reload*.81;
  const yaw=-.135-look*1.14, roll=-.04+look*.38-reload*.49;
  if (id==='knife') {
    m.pose(x,y,z,-.55+look*1.2,pitch,-.44+draw*tau+look*tau-swipe*1.1);
    blade(m,c);
  } else {
    m.pose(x,y,z,yaw,pitch,roll);
    if (p.slot>=4) capsule(m,id);
    else emitter(m,id,c,reload,kick>.65);
  }
  m.box(.01,-.107,.015,.137,.115,.15,dark);
  m.box(.072,-.16,.1,.148,.154,.193,metal);
  m.box(.073,-.156,.069,.15,.158,.029,c,4);
  return m;
}
export function scene(s,p,t,traces) {
  const m=new Mesh();
  for (const a of s.players) if (a.id!==p.id&&a.alive) avatar(m,a);
  for (const d of s.drops) {
    const id=d.held.id;
    m.pose(d.x,d.y+.17,d.z,t*.75);
    if (kinds[id]) capsule(m,id);
    else {
      m.box(0,0,0,.14,.15,.62,dark);m.box(0,.021,0,.15,.045,.56,mint,3);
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
  for (const {at,to} of traces) m.line([at.x,at.y-.08,at.z],[to.x,to.y,to.z],.013,'#ffdc8c',3);
  return m;
}
