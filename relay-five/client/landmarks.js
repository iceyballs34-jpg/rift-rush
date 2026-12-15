// Map art is generated around the same boxes used by the server and the radar.
import {walls,sites,mapId} from '../shared/arena.js?v=ccdcf09ca76a';
import {Mesh} from './mesh.js?v=ccdcf09ca76a';

const sand='#efba85', cream='#ffdfa3', brick='#ae5840', jade='#157f80';
const ice='#d9f1ff', slate='#334b75', blue='#518fcc', cyan='#6efbff';
function palm(m,x,y,z,h) {
  m.line([x,y,z],[x+.4,y+h,z],.24,'#724532');
  for(let i=0;i<11;i++) {
    const a=i*2.4, k=i%2?.92:.12;
    const v=(r,h,w)=>[x+.4+Math.cos(a)*r-Math.sin(a)*w,h+y,z+Math.sin(a)*r+Math.cos(a)*w];
    const nodes=[v(0,h,0),v(1.5,h+.64+k,-.48),v(3.5,h-.8+k*1.9,0),v(1.45,h+.62+k,.49)];
    m.face(nodes,[0,1,0],i%2?'#286251':'#438452');
    m.line(nodes[0],v(1.45,h+.66+k,0),.07,'#538558');
  }
}
function dome(m,x,y,z,r,c) {
  for(let i=0;i<7;i++) {
    const a=i/7;
    m.tube(x,y+r*(a+.065),z,r*Math.sqrt(1-a*a),r*.155,c,'y',16);
  }
}
function palace(m,x,z,h) {
  m.box(x,h/2,z,6,h,6,sand,2);
  m.box(x,h,z,6.4,.6,6.4,brick);
  m.box(x,h-.7,z,6.26,.32,6.25,cream);
  dome(m,x,h+.3,z,2.8,jade);
  m.tube(x,h+3.55,z,.1,1.5,'#ffb54c');
  for(let k=-1;k<=1;k++) m.box(x+1.55*k,h-2.8,z+3,.65,2,.08,brick);
}
function mast(m,x,z,h) {
  for(const a of [-1,1]) for(const b of [-1,1])
    m.line([x+a*1.8,0,z+b*1.8],[x+a*.25,h,z+b*.25],.26,slate);
  for(let i=0;i<6;i++) {
    const r=1.7-i*.24;
    m.box(x,h*i/6,z,2*r,.27,2*r,blue);
    for(const k of [-1,1]) m.line([x+k*r,h*i/6,z+r],[x-k*(r-.24),h*(i+1)/6,z+r-.24],.12,slate);
  }
  m.tube(x,h,z,1.15,.7,slate);
  m.tube(x,h+2,z,.1,4,ice);
  m.tube(x,h+4,z,.21,.5,'#ff663a','y',8,3);
}
function frostBase(m,x,z) {
  m.tube(x,4.5,z,5.2,9,slate,'y',12);
  m.tube(x,8,z,5.34,1.2,blue,'y',12);
  m.tube(x,9,z,5.4,.17,cyan,'y',12,3);
  dome(m,x,9.1,z,5.1,ice);
  m.tube(x,14.7,z,.21,2,blue);
}
function mountains(m,polar) {
  for(let i=0;i<45;i++) {
    const a=i*Math.PI*2/45,r=41+(i*29%11),h=8+(i*17%13);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if (!polar) {
      m.box(x,h/2,z,10,h,9,i%2?brick:sand);
      m.box(x,h,z,10.2,.8,9.2,cream);
      continue;
    }
    const point=[x,h,z];
    for (let k=0;k<6;k++) {
      const v=k=>[x+10*Math.cos(k*1.047),0,z+10*Math.sin(k*1.047)];
      const rim=k=>v(k).map((t,n)=>t*.4+point[n]*.6);
      const normal=[Math.cos(k*1.047+.52)*.8,.5,Math.sin(k*1.047+.52)*.8];
      m.face([v(k),v(k+1),point],normal,k%2?blue:slate);
      m.face([rim(k),rim(k+1),[x,h+.22,z]],normal,ice);
    }
  }
}
export function landscape(structure,sign) {
  const m=new Mesh(),polar=mapId==='frostline';
  const trim=polar?slate:brick;
  m.box(0,-.12,0,112,.24,112,polar?'#c5d9f5':'#e4b378',1);
  for (const w of walls) {
    const {x,z,h,d,kind}=w, width=w.w;
    if (['crate','screen','freight'].includes(kind)) {structure(m,w);continue;}
    const band=polar?blue:jade;
    m.box(x,h/2,z,width,h,d,kind==='marker'?(x<0?'#da5426':band):polar?ice:sand,2);
    m.box(x,.45,z,width+.05,.9,d+.05,trim);
    m.box(x,h-.34,z,width+.09,.24,d+.09,band);
    m.box(x,h,z,width+.24,.18,d+.24,polar?slate:cream);
    if (kind==='marker') {
      sign(m,x<0?'A':'B',x,h*.54,z+d/2+.03,.38);
      m.box(x,h+.16,z,4,.09,.27,polar?cyan:cream,3);
    } else if (kind==='hall') {
      for(const k of [-1,1]) {
        m.box(x+k*(width/2-.2),h/2,z,.23,h,d+.12,trim);
        if (polar) {
          m.box(x,h*.63,z+k*d/2,width*.75,.83,.05,slate);
          m.box(x,h*.6,z+k*(d/2+.04),width*.67,.06,.04,cyan,3);
          m.box(x+k*width/2,h*.63,z,.07,.83,d*.68,slate);
        } else {
          for(let j=0;j<Math.floor(width/1.6);j++) {
            const a=x-width/2+1+j*1.6;
            m.box(a,h*.57,z+k*d/2,.72,h*.36,.04,'#984630');
            m.box(a,h*.59,z+k*(d/2+.04),.48,h*.27,.05,jade);
          }
        }
      }
      if(polar) m.box(x,h+.34,z,width*.68,.6,d*.6,blue);
      else if (width>5) dome(m,x,h+.12,z,1.5,jade);
    }
  }
  for (const site of sites) {
    const tint=site.x<0?'#ff6a32':polar?'#144aff':'#166359';
    for(let i=0;i<36;i++) {
      const a=i*Math.PI/18;
      const at=t=>[site.x+Math.cos(t)*3.8,.022,site.z+Math.sin(t)*3.8];
      m.line(at(a),at(a+.137),.105,tint);
    }
    m.box(site.x,.01,site.z+3,.22,.02,1.05,tint);
  }
  mountains(m,polar);
  for(const s of [-1,1]) {
    for (let i=0;i<5;i++) {
      const x=-21+i*10,z=29*s;
      if(polar) {
        if (i%2) mast(m,x,z,13+i); else frostBase(m,x,z+3*s);
      } else if(i%2===0) palace(m,x,z,8+i);
      else palm(m,x,0,z,11);
    }
    if(polar) {
      mast(m,s*26,-12,18);
      frostBase(m,s*31,4);
      for (let i=0;i<17;i++) m.box(s*6,.014,24-i*3,.11,.02,2,blue);
    } else {
      palace(m,28*s,2,10);
      for(let i=0;i<6;i++) palm(m,26*s,0,i*8-19,8+i%4);
      palm(m,20*s,0,-18,9.4);
      for (const k of [-1,1]) m.box(s*4.5+k*.19,.012,0,.15,.02,49,jade);
    }
  }
  return m;
}
