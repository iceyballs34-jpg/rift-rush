import {districtYard} from './districts.js?v=4f409344160e';
import {districts} from '../shared/districts.js?v=4f409344160e';
import {architecture} from './architecture.js?v=4f409344160e';
import {landscape} from './landmarks.js?v=4f409344160e';
import {Mesh} from './mesh.js?v=4f409344160e';
import {walls,sites,mapId,duelMap} from '../shared/arena.js?v=4f409344160e';

const white='#fff4d7', ink='#233444', rail='#273c4a', zinc='#778b8e';
const gold='#ffc449', red='#f15323', sea='#077e86';
const glyphs={
  A:['01110','11011','11011','11111','11011','11011','11011'],
  B:['11110','11011','11011','11110','11011','11011','11110'],
  0:['01110','11011','11011','11011','11011','11011','01110'],
  5:['11111','11000','11000','11110','00011','11011','01110']
};
function sign(m,char,x,y,z,k) {
  glyphs[char].forEach((line,row)=>{
    for (let i=0;i<5;i++) if (line[i]==='1')
      m.box(x+(i-2)*k,y+(3-row)*k,z,k*1.01,k*1.01,.025,white);
  });
}
function crane(m,x,z,y,s) {
  const beam='#eb7024', shadow='#924529';
  for (let j=0;j<2;j++) {
    const depth=z+j*3;
    for (const k of [-1,1]) {
      m.line([x+k*3,0,depth],[x+k*.85,y,depth],.46,beam);
      m.line([x+k*2.6,2,depth],[x-k*.98,y-1,depth],.16,shadow);
    }
    for (const h of [y,y+1.35]) m.box(x+4*s,h,depth,23,.29,.32,beam);
    for (let i=0;i<15;i++) {
      const a=x+4*s-11.25+i*1.5;
      m.line([a,y+i%2*1.35,depth],[a+1.5,y+(1-i%2)*1.35,depth],.145,beam);
    }
    m.line([x-4*s,y+1.35,depth],[x,y+6,depth],.26,beam);
    m.line([x,y+6,depth],[x+4*s,y+1.35,depth],.26,beam);
    for (const n of [-7,10,15]) m.line([x+n*s,y+1.35,depth],[x,y+6,depth],.07,ink);
    m.box(x+11*s,y-2.8,depth,.055,5.6,.055,ink);
  }
  m.box(x+11*s,y-5.55,z+1.5,2.5,.45,3.3,gold);
  m.box(x-5*s,y-.5,z+1.5,4,2.4,3.8,rail);
  m.box(x+2*s,y-.9,z+1.5,2.2,2.3,3.8,white);
  m.box(x+2*s,y-.55,z+1.5,2.27,1.05,3.89,ink);
  m.box(x,y+5.99,z+1.5,.43,.43,3.4,beam);
}
function structure(m,b) {
  const {x,y,z,w,d,h,kind}=b,top=y+h;
  const color=x<0?red:sea;
  const face=z+d/2;
  const box=(...args)=>m.box(...args);
  if (kind==='freight'||kind==='lintel') {
    box(x,y+h/2,z,w,h,d,x>0?sea:'#b74424');
    for (const side of [-1,1]) {
      for (let i=.24;i<w;i+=.36)
        box(x-w/2+i,y+h/2,z+side*d/2,.125,h-.22,.073,x>0?'#208e96':'#d3542f');
      for (let i=.24;i<d;i+=.36)
        box(x+w/2*side,y+h/2,z-d/2+i,.07,h-.22,.12,x>0?'#208e96':'#d3542f');
    }
    for (const a of [.06,h-.06]) box(x,y+a,z,w+.1,.132,d+.1,rail);
    box(x-w*.25,top-.48,face+.042,.63,.33,.035,white);
    box(x-w*.25,top-.41,face+.069,.52,.07,.035,ink);
    return;
  }
  if (kind==='crate'||kind==='screen') {
    box(x,y+h/2,z,w,h,d,'#ba8c5c',2);
    for (const a of [.08,h-.08]) box(x,y+a,z,w+.032,.16,d+.032,'#614b3b');
    for (const s of [-1,1]) {
      box(x+w*.38*s,y+h/2,z,.09,h+.018,d+.05,rail);
      box(x,y+h/2,z+d*.38*s,w+.05,h+.012,.09,rail);
      if (kind==='crate')
        m.line([x-w*.34,.19,z+s*(d/2+.015)],[x+w*.34,h-.19,z+s*(d/2+.015)],.11,'#deb27d');
    }
    box(x,y+h*.65,face+.028,Math.min(.47,w*.5),.25,.02,white);
    return;
  }
  const marker=kind==='marker',hall=kind==='hall';
  box(x,h/2,z,w,h,d,marker?color:hall?'#d6d5c6':'#a6b5b5',2);
  box(x,.4,z,w+.02,.8,d+.02,marker?ink:'#4e626b');
  box(x,h-.15,z,w+.15,.3,d+.15,ink);
  if (marker) {
    sign(m,x<0?'A':'B',x,2.5,face+.02,.39);
    for (const s of [-1,1]) box(x+2.45*s,2.5,face+.04,.08,2.7,.05,white);
    box(x,h+.08,z,3,.15,.19,gold,3);
  } else if (hall) {
    box(x,h-.85,z,w+.04,.9,d+.04,color);
    for (const s of [-1,1]) {
      box(x+w*.43*s,h/2,z,.12,h,d+.14,rail);
      for (let j=0;j<3;j++)
        box(x,h-1.65-j*.21,z+d/2*s,w*.6,.145,.1,ink);
      box(x+w/2*s,h-1.9,z,.08,.62,d*.59,ink);
    }
    box(x,h+.4,z,w*.62,.82,d*.51,zinc);
    for (let i=0;i<4;i++) box(x,h+.12+i*.16,z+d*.26,w*.51,.08,.045,ink);
    box(x+.35,h+1.4,z,.06,2.6,.06,rail);
    box(x+.35,h+2.75,z,.1,.16,.1,red,3);
  } else {
    box(x,h-1.06,z,w+.03,.22,d+.03,rail);
    const count=Math.floor(Math.max(w,d)/3);
    for (let i=0;i<count;i++) {
      const t=(i-(count-1)/2)*3;
      box(x+(w>d?t:0),h/2,z+(w>d?0:t),w>d?.14:w+.13,h,w>d?d+.13:.14,zinc);
    }
  }
}
export function yard() {
  if(districts[mapId])return districtYard(sign);
  if (mapId!=='switchyard') return architecture(landscape(structure,sign));
  const m=new Mesh();
  m.box(0,-.12,0,112,.24,112,'#acb2af',1);
  for (const b of walls) structure(m,b);
  for (const s of sites) {
    const c=s.x<0?red:sea;
    for (let j=0;j<40;j++) {
      const a=j*Math.PI/20,b=a+.14;
      m.line([s.x+3.8*Math.cos(a),.008,s.z+3.8*Math.sin(a)],
        [s.x+3.8*Math.cos(b),.008,s.z+3.8*Math.sin(b)],.055,c);
    }
    for (const k of [-1,1]) {
      m.box(s.x+k*3.4,.012,s.z,.12,.02,7,gold);
      m.box(s.x,.012,s.z+k*3.4,6.8,.02,.12,gold);
    }
  }
  for (const k of [-1,1]) {
    for (const x of [2.55,17.2,18.05]) {
      m.box(x*k,.006,11,.09,.01,27,x>3?gold:white);
      for (let i=0;i<14;i++) m.box(x*k+.2,.007,23-i*1.9,.21,.012,.76,white);
    }
    for (let i=0;i<4;i++) {
      const x=k*(26+i*2.9), z=-17+(i%2)*9,h=9+i*1.6;
      m.tube(x,h/2,z,2.62,h,'#e4e2cd','y',24);
      for (const a of [.1,.56,.92]) m.tube(x,h*a,z,2.67,.43,k<0?red:sea,'y',24);
      m.tube(x,h+.2,z,2.69,.4,zinc,'y',24);
      m.tube(x,h+.7,z,.8,.6,rail);
    }
    for (const z of [-22,7,21]) {
      const x=k*23.65;
      m.box(x,4,z,.17,8,.17,rail);
      m.box(x,8,z,.32,1,2.9,ink);
      for (let i=0;i<3;i++) m.box(x-k*.17,8,z+i-.99,.04,.8,.75,white,3);
    }
  }
  crane(m,-21,-29,12,1);crane(m,20,32,14,-1);
  crane(m,16,-34,10,-1);
  for (let i=0;i<80;i++) {
    const a=i*Math.PI/40, r=45+Math.sin(i*34)*5, h=4+(Math.sin(i*19.7)+1)*6;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    m.box(x,h/2,z,4,h,5,i%2?zinc:rail);
    m.box(x,h+.5,z,2,1,2,zinc);
    if (i%5===0) m.box(x,h+2,z,.15,4,.15,rail);
  }
  if(duelMap) return architecture(m);
  // Team route markers at the loading gates.
  for (const s of [-1,1]) {
    m.box(s*10,2.3,18.09,3.25,3,.085,s<0?red:sea);
    sign(m,s<0?'A':'B',s*10,2.3,18.15,.325);
    for (const side of [-1,1]) {
      m.line([s*12.25,2.3,18.09],[s*11.6,2.3+side*.55,18.09],.15,ink);
    }
  }
  return architecture(m);
}
