import {frames,envelope} from './inspect.js?v=433d46814059';

const tau=2*Math.PI,ink='#0e1525',titanium='#a7bad3',ice='#e7fcff',dark='#2a3650';
const sides=[-1,1];
// A cut crystal with a bright leading facet and a metallic trailing facet.
// The extra faces are built once in the cached model, including coated UVs.
function shard(m,a,b,w,h,c,edge){
  const tip=m.transform(...a),root=m.transform(...b);
  const [x,y,z]=a.map((n,i)=>n*.35+b[i]*.65);
  const band=[[x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z]].map(p=>m.transform(...p));
  for(let j=0;j<4;j++){
    const u=band[j],v=band[(j+1)%4];
    m.poly([u,v,tip],j===0?edge:c,j===0?3:5);
    m.poly([v,u,root],j%2?titanium:dark,5);
  }
}
export function dressFrame(m,id,c,length,w){
  const [family,,bank,rise,points,neon]=frames[id];
  const z=-length*.72,rear=length*.28;
  const small=family==='pistol',compact=family==='rapid',scope=family==='lens';
  const reach=small?.042:compact?.114:.174;
  for(const k of sides){
    const x=k*(w*.54+.009);
    // Swept external fins make the silhouette readable against the sky.
    if(scope){
      m.local(k*.056,.165,-.048,0,0,0,()=>{
        shard(m,[k*.041,.018,-.185],[0,0,.085],.021,.046,c,neon);
        m.box(.025*k,-.015,.013,.016,.019,.084,neon,3);
      });
    }else if(compact){
      for(let j=0;j<points-1;j++){
        const d=.048*j;
        shard(m,[x+k*.045,.112-d*.29,z+.128+d],[x,.018,z+d],.015,.029,c,neon);
      }
    }else if(small){
      shard(m,[x+k*.017,.057,z-.01],[x,.004,z+.09],.014,.033,c,neon);
      m.local(x,.018,rear-.037,0,-.27,0,()=>{
        m.box(0,0,0,.014,.078,.048,ink,6);
        for(let j=0;j<points;j++)m.box(.009*k,-.023+j*.05/(points-1),0,.005,.005,.029,neon,3);
      });
    }else{
      shard(m,[k*.093,.064,rear+.147],[k*.036,-.025,rear-.04],.021,.047,c,neon);
      shard(m,[k*.058,-.075,rear+.151],[k*.047,-.017,rear-.035],.011,.028,dark,titanium);
      m.box(k*.045,-.053,rear+.066,.016,.017,.117,neon,3);
    }
    if(!small){
      shard(m,[k*(.06+rise*.071),.055*bank,z-reach],[k*.043,.045,z+.097],.029,.038,c,neon);
      m.box(k*.046,-.021,z-.046,.013,.012,.111,neon,3);
      for(let j=0;j<points;j++){
        m.local(k*.059,.022,z+.011-j*reach/points*.64,0,-.32,0,()=>{
          m.box(0,0,0,.017,.064,.012,ink,6);
          m.box(k*.01,0,0,.004,.035,.006,j%2?neon:ice,3);
        });
      }
    }
    // Recessed bezel, enamel border, and short index marks.
    const mid=z+length*(small?.37:.51),s=small?.68:1;
    m.local(k*w*.576,.012,mid,k*tau/4,0,0,()=>{
      for(let j=0;j<points*2;j++)m.local(0,0,-.012,0,0,j*tau/(points*2),()=>{
        m.box(0,.048*s,0,.014*s,.006*s,.007,j%2?neon:titanium,j%2?3:5);
      });
    });
  }
  if(!small){
    for(let j=0;j<3;j++){
      const zz=z-reach*(.62+j*.18);
      m.tube(0,.005,zz,.044-j*.002,.013,ink,'z',12,6);
      m.tube(0,.005,zz-.008,.043-j*.002,.004,j===1?ice:neon,'z',12,3);
    }
  }
}
// A floating, segmented star map. The points and two inclined orbits are
// generated in object space, so they follow both the hand and studio turntable.
export function constellation(m,points,radius,phase,tint,strength){
  if(radius<.002||strength<.012)return;
  const r=radius,w=.036*r*strength;
  const at=(a,d,z=0)=>m.transform(Math.cos(a)*d,Math.sin(a)*d,z);
  for(let k=0;k<2;k++)m.local(0,0,0,k?.22:-.28,k?.57:-.32,(k?1:-1)*phase,()=>{
    for(let j=0;j<32;j++){
      if(j%8===7||k&&j%8<3)continue;
      const a=j*tau/32,b=(j+1)*tau/32,rad=r*(k?1.16:.98);
      m.line(at(a,rad),at(b,rad),w*(k?.54:1),k?ice:tint,3);
    }
  });
  for(let j=0;j<points;j++){
    const a=j*tau/points-phase*.63,b=a+Math.PI/points;
    m.line(at(a,r*.77),at(b,r*.34),w*1.21,ice,3);
    m.line(at(b,r*.34),at(a+tau/points,r*.77),w*1.17,tint,3);
    m.local(r*1.33*Math.cos(a),r*1.33*Math.sin(a),r*.15*Math.sin(phase+j),0,phase,a,()=>{
      m.box(0,0,0,.19*r*strength,.054*r,.058*r,j%2?ice:tint,3);
    });
  }
  m.local(0,0,0,phase*.6,phase,phase*.19,()=>{
    m.loft(0,0,0,[[-.32*r,.012*r,.012*r],[0,.41*r,.41*r],[.32*r,.012*r,.012*r]],tint,7);
    m.tube(0,0,0,.21*r,.05*r,ice,'y',8,3);
  });
}
// Moving parts are generated separately from each cached frame. The iris
// opens twice, with the larger projection timed to the broadside hold.
export function revealFrame(m,id,length,scale,u,style,energy){
  if(u<=0||u>=1)return;
  const [family,offset,bank,,points,neon]=frames[id];
  const t=u+offset*Math.sin(Math.PI*u),steady=style==='calm';
  const iris=envelope(t,.112,.254,.67,.826),pulse=envelope(t,.19,.32,.57,.74);
  if(iris<.001)return;
  const phase=t*tau*(steady?.38:style==='spin'?2.4:1.41)*Math.sign(bank);
  const small=family==='pistol',lens=family==='lens';
  const z=-length*(small?.35:.21)*scale;
  const s=(small?.69:1)*scale,fx=energy*(steady?.35:1);
  for(const k of sides){
    m.local(k*((small?.052:.065)*scale+.019*s+iris*.017*s),.012*scale,z,k*tau/4,0,phase,()=>{
      for(let j=0;j<points;j++)m.local(0,0,0,0,0,j*tau/points,()=>{
        const y=(.035+.028*iris)*s;
        m.local(0,y,0,iris*.76,.23,.69,()=>{
          m.box(0,0,0,.035*s,.015*iris*s,.013*iris*s,dark,6);
          m.box(0,0,-.008*s,.031*s,.01*s*iris,.005*s*iris,neon,3);
        });
      });
      m.tube(0,0,0,.018*s*iris,.009*s*iris,ice,'z',points*2,3);
    });
  }
  if(fx<.01||pulse<.01)return;
  const y=(lens?.249:.09)*scale;
  const raise=(lens?.09:.128)*s*pulse*fx;
  const r=(lens?.064:.087)*s*pulse*fx;
  const mount=lens?-.047*scale:z;
  for(const k of sides) m.line(m.transform(0,y,mount+k*.017*s),
    m.transform(0,y+raise*.79,mount+k*r*.75),.0025*fx*pulse,neon,3);
  m.local(0,y+raise,mount,tau/4,0,0,()=>{
    constellation(m,points,r,phase,neon,fx);
  });
}
