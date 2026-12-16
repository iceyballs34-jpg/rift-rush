// Architecture is purely visual. All collision and navigation volumes live in
// shared/districts.js. Keep the large ornaments above the playable lanes.
export const frontierColors={
  caldera:['#645466','#774550','#311e34','#ff6d25'],
  lotus:['#739395','#c5cba6','#193d49','#80ffcd'],
  parallax:['#636389','#938ec0','#232049','#c58aff']
};
const tau=Math.PI*2,gold='#ffc65a',dark='#141a31',snow='#eeeaff';
function crown(m,x,y,z,r){
  for(let j=0;j<9;j++)m.local(x,y,z,j*tau/9,0,0,()=>{
    m.loft(0,0,0,[[0,.3*r,.16*r],[.56*r,.67*r,.24*r,.6*r],
      [1.1*r,.04*r,.04*r,1.02*r]],j%2?'#fe8fbc':'#ffd3ce',5);
  });
  m.tube(x,y+r*.63,z,r*.36,r*.4,gold,'y',12,3);
}
function orbit(m,x,y,z,r,tint,lean=0){
  m.local(x,y,z,0,0,lean,()=>{
    for(let j=0;j<32;j++)m.local(0,0,0,tau*j/32,0,0,()=>{
      m.box(0,0,r,r*.201,r*.038,r*.048,j%8?tint:snow,3);
    });
  });
}
export function structure(m,b,id,faces){
  const {x,z,w,h,d}=b,[,wall,edge,lit]=frontierColors[id];
  const forge=id==='caldera',garden=id==='lotus';
  m.box(x,h,z,w+.3,.24,d+.3,edge,5);
  m.box(x,h-.22,z,w+.17,.09,d+.17,lit,3);
  faces(m,b,span=>{
    const n=Math.max(1,Math.round(span/2.15)),pitch=(span-.22)/n;
    for(let j=0;j<n;j++){
      const u=(j-(n-1)*.5)*pitch;
      if(forge){
        m.box(u,h*.49,.02,pitch-.19,h*.79,.1,edge,2);
        for(let k=0;k<4;k++)m.box(u,h*(.29+.09*k),.09,pitch*.65,.085,.05,k===0?gold:lit,3);
        m.box(u,h*.79,.078,pitch*.82,h*.18,.09,wall,5);
      }else if(garden){
        m.box(u,h*.54,.04,pitch-.15,h*.61,.13,'#155d66',5);
        m.box(u,h*.54,.11,.064,h*.61,.05,gold,5);
        for(const s of [-1,1])m.box(u,h*(.54+s*.22),.118,pitch-.11,.055,.04,lit,3);
      }else{
        m.bevel(u,h*.47,.032,pitch-.09,h*.74,.12,j%2?wall:'#cacbef',5,.18);
        m.box(u,h*.68,.116,pitch-.23,.52,.09,dark,2);
        m.box(u,h*.68,.17,pitch*.6,.12,.06,lit,3);
        m.box(u,h*.23,.13,pitch*.63,.18,.04,edge,5);
      }
    }
  });
  const r=Math.min(w,d)*.33;
  if(forge){
    m.loft(x,h,z,[[0,w,d],[.74,w*.72,d*.72],[1.06,w*.63,d*.63]],edge,2);
    for(const s of [-1,1]){
      const a=x+s*w*.21;
      m.tube(a,h+1.57,z,.45,1.65,dark,'y',10,5);
      m.tube(a,h+2.24,z,.48,.19,lit,'y',10,3);
      m.tube(a,h+2.41,z,.37,.055,gold,'y',10,3);
    }
  }else if(garden){
    m.loft(x,h,z,[[0,w+.32,d+.32],[.46,w*.93,d*.93],[.75,w*.6,d*.6]],'#227966',5);
    crown(m,x,h+.64,z,r);
  }else{
    m.tube(x,h+.38,z,r,.7,edge,'y',16,5);
    m.tube(x,h+.75,z,r*.74,.16,lit,'y',16,3);
    orbit(m,x,h+1.23,z,r*1.22,lit,.24);
  }
}
export function horizon(m,r,id){
  const [,wall,edge,lit]=frontierColors[id];
  for(let j=0;j<24;j++){
    const a=j*tau/24,dist=r+6+4*Math.sin(j*6.79),h=8+3.1*Math.cos(3.6*j);
    const x=dist*Math.cos(a),z=dist*Math.sin(a);
    if(id==='caldera'){
      const tip=h*(j%4?1:1.8);
      m.loft(x,0,z,[[0,20,19],[tip*.57,10,9],[tip,4,3.7]],edge,2,'y',.47);
      m.tube(x,tip,z,1.95,.26,lit,'y',9,3);
      for(let k=0;k<4;k++)m.local(x,tip,z,k*tau/4+a,0,0,()=>{
        m.limb([0,0,1.85],[.33,-tip*.43,4.83],.12,.23,lit,3);
      });
    }else if(id==='lotus'){
      m.loft(x,h,z,[[-6,.8,.8],[-2,7,6],[0,9,9]],edge,2,'y',.48);
      m.tube(x,h,z,4.6,.63,'#379177','y',12,5);
      crown(m,x,h+.27,z,3);
      if(j%3===0)for(let k=0;k<4;k++)m.box(x+k*.39,4,z+3.7,.35,h+2,.52,k%2?lit:'#68d5de',3);
    }else{
      m.tube(x,h*.5,z,3,h,wall,'y',8,5);
      for(let k=0;k<4;k++)m.tube(x,h-k*.8,z,3.09,.29,k===0?lit:edge,'y',8,k===0?3:5);
      if(j%4===0)orbit(m,x,h+3,z,6,lit,.51);
    }
  }
}
export function drift(m,t,id,r){
  if(id==='parallax'){
    const a=t*.24,x=(r+6)*Math.sin(a),z=(r+6)*Math.cos(a);
    m.tube(x,10,z,1.34,2.23,snow,'y',8,7);
    orbit(m,x,10,z,2.8,'#94f7ff',Math.sin(a)*.8);
  }else for(let j=0;j<46;j++){
    const forge=id==='caldera',h=(t*(forge?1.6:.81)+j*5.73)%12,a=j*2.4+h*.036;
    const d=r+Math.sin(j*5.16)*6;
    m.pose(d*Math.cos(a),forge?3+h:15-h,d*Math.sin(a),a,h,a*3);
    m.box(0,0,0,.12,.044,forge?.09:.25,forge?gold:'#ffabcd',3);
  }
  m.reset();
}
