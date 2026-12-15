// Decorative energy blades. All positions here are local to a moving palm.
import {knives,bladeModel} from '../shared/finishes.js?v=0e7a5606546f';
const dark='#1a2035',ice='#f1faff',steel='#48587b',tau=2*Math.PI;
export function ease(t,a,b){
  const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return x*x*(3-2*x);
}
function line(m,a,b,r,c,kind=3){
  m.line(m.transform(...a),m.transform(...b),r,c,kind);
}
function arc(m,x,y,r,c,from=0,to=tau,width=.013,z=0){
  const point=a=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
  let p=point(from);
  for(let i=1;i<=20;i++){
    const q=point(from+(to-from)*i/20);
    line(m,p,q,width,c); p=q;
  }
}
function talon(m,c,base,nova){
  m.loft(0,0,0,[[-.14,.049,.046,0,-.01],[-.075,.072,.063,0,.009],[.065,.069,.065,0,-.01],[.113,.097,.055]],dark,6);
  arc(m,-.015,-.166,.039,c);
  for(const s of [-1,1])for(let j=0;j<4;j++)
    m.local(.002,-.086+j*.036,s*.032,0,0,-.27,()=>m.box(0,0,0,.048,.014,.006,j%2?c:base,4));
  m.bevel(0,.104,0,.128,.036,.068,base,5);
  const rows=[[.112,.095,.043,0,0],[.169,.113,.038,0,.015],[.224,.095,.028,0,.057],
    [.258,.067,.019,0,.117],[.269,.043,.012,0,.16],[.27,.001,.003,0,.206]];
  m.loft(0,0,0,rows,base,4);
  for(const s of [-1,1]){
    let last;
    for(const [y,w,d,,x] of rows){
      const pt=[x+w*.29,y,s*d*.52];
      if(last)line(m,last,pt,.007,c);
      last=pt;
    }
    if(nova)for(let i=0;i<3;i++)m.local(-.02+i*.042,.176+i*.035,s*.013,0,0,.65-i*.24,()=>{
      m.loft(0,0,0,[[0,.054,.013],[.086-i*.011,.001,.001]],i===1?ice:c,4);
    });
  }
}
function wings(m,flap,c,over){
  // One handle stays fixed in the grip while the free wing fans outward.
  for(const s of [-1,1])m.local(s*.023,.093,0,0,0,s*.04+(s===1?flap:0),()=>{
    m.bevel(0,-.118,0,.042,.253,.05,steel,5);
    m.bevel(0,-.114,0,.026,.203,.054,s===1?c:dark,4);
    for(let i=0;i<5;i++)m.box(0,-.047-i*.035,0,.019,.019,.059,s===1?dark:c,4);
    m.tube(0,0,0,.019,.062,c,'z',12,3);
  });
  m.local(0,.093,0,0,0,-flap*.29,()=>{
    if(over) for(const s of [-1,1]){
      m.loft(0,0,0,[[0,.064,.031],[.09,.052,.029,0,s*.029],[.224,.031,.022,0,s*.038],[.32,.001,.002,0,s*.022]],'#bc194d',4);
      line(m,[.048*s,.086,0],[.026*s,.31,0],.008,c);
    }
    else m.loft(0,0,0,[[0,.068,.038],[.08,.082,.032],[.223,.052,.025],[.311,.001,.001,0,-.022]],'#86d4f4',5);
    m.loft(0,0,0,[[.01,.024,.042],[.072,.038,.036],[.215,.008,.026],[.253,.001,.002,0,-.008]],c,3);
  });
}
function prism(m,id,c,base,phase){
  m.bevel(0,0,0,.065,.24,.067,dark,6,.44);
  m.bevel(0,.117,0,.115,.026,.07,c,4);
  for(let i=0;i<5;i++)m.box(0,-.078+i*.035,0,.058,.013,.068,steel);
  if(id===3){
    arc(m,0,.256,.125,c,0,tau,.022);
    arc(m,0,.256,.098,base,phase,phase+4.88,.03);
    m.tube(0,.256,0,.066,.029,dark,'z',22,7);
    arc(m,0,.256,.068,ice,0,tau,.005);
    for(let j=0;j<6;j++)m.local(0,.256,0,0,0,j*tau/6+phase,()=>{
      m.loft(0,0,0,[[.119,.063,.027],[.159,.001,.003,0,.041]],c,4);
    });
  }else if(id===4||id===7){
    for(const s of [-1,1])m.local(0,.12,0,0,0,s*(.13+.056*Math.sin(phase)),()=>{
      m.loft(0,0,0,[[0,.052,.036],[.143,.071,.041],[.284,.002,.003,0,s*.028]],base,4);
      line(m,[0,.012,.023],[0,.247,.012],.008,c);
    });
    if(id===4)for(let i=0;i<4;i++)m.local(0,.165+i*.073,0,i+phase,0,0,()=>{
      m.loft(0,0,0,[[-.041,.003,.004],[0,.065,.082],[.04,.003,.004]],i%2?c:ice,7);
    });
    else for(let i=0;i<10;i++){
      const pt=k=>[.022*Math.sin(k*2.8+phase*3),.128+k*.024,.028];
      line(m,pt(i),pt(i+1),.009,i%2?ice:c);
    }
  }else{
    m.loft(0,0,0,[[.126,.088,.034],[.33,.07,.027],[.414,.001,.001,0,.04]],c,4);
    line(m,[-.04,.13,0],[-.03,.33,0],.007,ice);
    line(m,[-.03,.33,0],[.04,.414,0],.007,ice);
  }
}
// Four sculpted variants. Their moving subassemblies share the original
// grip origin, so third-person and first-person animations remain in sync.
function artifact(m,id,c,base,phase){
  const gold='#ffcb70';
  m.loft(0,0,0,[[-.128,.055,.058],[-.11,.08,.078],[.037,.058,.059],[.092,.087,.082]],dark,6);
  for(let i=0;i<4;i++)m.tube(0,-.09+i*.041,0,.042,.016,i===2?c:steel,'y',10,4);
  m.bevel(0,.088,0,.119,.037,.086,base,4);
  if(id===8){
    // Two twisted facets wrap around a luminous spine.
    m.tube(0,.235,0,.01,.29,c,'y',9,3);
    for(const s of [-1,1]){
      const rows=[];
      for(let i=0;i<=20;i++){
        const t=i/20,a=t*6.35+phase*s,rad=.054*Math.sin(Math.PI*t);
        rows.push([.092+t*.33,.004+.061*(1-t*t),.026-.021*t,s*rad*Math.sin(a),s*rad*Math.cos(a)]);
      }
      m.loft(0,0,0,rows,s>0?c:base,4);
      for(let i=1;i<rows.length;i++){
        const at=([y,w,d,z,x])=>[x+s*w*.46,y,z];
        line(m,at(rows[i-1]),at(rows[i]),.004,s>0?ice:c);
      }
    }
  }else if(id===9){
    // A folding fan opens one plate at a time during a flourish.
    for(let i=-3;i<=3;i++){
      const spread=.107+.152*Math.pow(Math.sin(phase*.5),2);
      m.local(0,.092,.006*i,0,0,i*spread,()=>{
        const length=.335-.026*Math.abs(i);
        m.loft(0,0,0,[[0,.025,.01],[length*.71,.074,.019],[length,.002,.005,0,.019]],i%2?base:c,4);
        line(m,[-.03,length*.72,.008],[.019,length,.003],.005,c);
        m.box(0,.088,.01,.009,.07,.006,i%2?gold:ice,3);
      });
    }
    m.tube(0,.091,0,.039,.105,dark,'z',16,5);
    m.tube(0,.091,0,.022,.108,c,'z',16,3);
  }else if(id===10){
    for(const k of [-1,1]) {
      const rows=[];
      for(let i=0;i<=14;i++){
        const u=i/14;
        rows.push([.091+u*.318,.006+.061*Math.sin(u*Math.PI),.029-.018*u,0,
          k*(.016+.104*Math.sin(u*Math.PI)-.014*u)]);
      }
      m.loft(0,0,0,rows,base,4);
      arc(m,0,.247,.068,c,k*1.57+phase,k*1.57+phase+2.83,.008);
    }
    m.local(0,.247,0,phase,0,phase,()=>{
      m.loft(0,0,0,[[-.056,.002,.002],[0,.062,.058],[.056,.002,.002]],c,7);
    });
  }else{
    for(let i=0;i<7;i++){
      const wave=Math.sin(i*.59+phase),spread=1.-Math.cos(phase);
      m.local(.017*spread*wave,.117+i*(.042+.004*spread),0,wave*.28,0,.044*spread*wave,()=>{
        const w=.134-i*.012;
        m.loft(0,0,0,[[-.017,w,.036,0,-.012],[.014,w,.028,0,.011],[i===6?.06:.019,i===6?.001:w*.62,.015,0,.012]],base,4);
        line(m,[-w*.46-.008,-.016,.013],[-w*.46+.009,.012,.012],.006,c);
        m.box(0,-.018,0,w*.58,.007,.023,i%2?ice:c,3);
      });
    }
  }
}

// Recover model-space coordinates once per vertex. This keeps the pattern
// attached when the blade rotates independently of the palm.
function glaze(m,first,coat){
  if(!coat)return;
  const v=m.data,r=m.m,[x,y,z]=m.base;
  for(let j=first;j<v.length;j+=10){
    if(v[j+9]!==4&&v[j+9]!==5&&v[j+9]!==7)continue;
    const a=v[j]-x,b=v[j+1]-y,d=v[j+2]-z;
    const u=a*r[0]+b*r[1]+d*r[2],w=a*r[3]+b*r[4]+d*r[5],h=a*r[6]+b*r[7]+d*r[8];
    v[j+6]=w*1.45+u*.21;v[j+7]=u*1.5+h*.84;v[j+8]=h;v[j+9]=8+coat;
  }
}
export function knifeArt(m,id,_color,progress=0,draw=0,style='cinematic',energy=.85){
  const entry=knives[id]||knives[0],[,c,base]=entry;
  id=bladeModel(id);
  const ring=id===1||id===6;
  const wing=id===2||id===5,calm=style==='calm',wild=style==='spin';
  const wave=Math.sin(Math.PI*progress),open=Math.sin(Math.PI*draw);
  const turn=ease(progress,.04,.32),returnTurn=ease(progress,.61,.94);
  const spin=calm?0:tau*(ease(draw,0,1)+turn+(ring||wild?-1:1)*returnTurn+(wild?ease(progress,.29,.64):0));
  const fan=calm?0:2.67*(Math.sin(Math.PI*(turn+returnTurn))**2+open**2);
  // Move the ring onto the index knuckle before the first turn. Both
  // rotations share this anchor, including when the animation reverses.
  const slide=ring&&!calm?.114*(ease(progress,0,.1)-ease(progress,.9,1)+open):0;
  const px=ring?-.015:wing?-.021:0,py=ring?-.166:0;
  const phase=tau*(progress+draw);
  m.local(px,py+slide,0,-.22*wave,wave*.28,wing?-spin:spin,()=>{
    m.local(-px,-py,0,0,0,0,()=>{
      const first=m.count;
      if(id>=8)artifact(m,id,c,base,phase);
      else if(ring)talon(m,c,base,id===6);
      else if(wing)wings(m,fan,c,id===5);
      else prism(m,id,c,base,phase);
      glaze(m,first,entry[6]);
    });
    const flare=Math.abs(Math.sin(Math.PI*(turn+returnTurn)))*energy;
    if(!calm&&flare>.03){
      const a=ring?1.11:1.54,r=ring?.48:.417;
      for(let i=0;i<2;i++) arc(m,0,0,r+.017*i,i?ice:c,a,a+flare*(wing?1:-1)*(1.67-.73*i),(.006-i*.003)*flare,.009);
    }
  });
}
