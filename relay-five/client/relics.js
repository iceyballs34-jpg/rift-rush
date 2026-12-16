// Decorative energy relics all share the existing game melee action.
const ink='#101c31',steel='#7991b4',ice='#efffff',tau=Math.PI*2;
const sides=[-1,1];
function jewel(m,x,y,z,w,h,c,a){
  m.local(x,y,z,a,0,0,()=>{
    m.loft(0,0,0,[[-h,.002,.002],[0,w,w*.84],[h,.002,.002]],c,7);
    m.tube(0,0,0,w*.49,.008,ice,'y',8,3);
  });
}
function curve(m,from,to,r,w,tint,axis,offset=0){
  const at=(t,k)=>{
    const a=from+(to-from)*t;
    const d=r+(k?1:-1)*(.002+w*Math.sin(t*Math.PI));
    return [Math.cos(a)*d,Math.sin(a)*d,.006*Math.sin(t*Math.PI+offset)];
  };
  for(let i=0;i<22;i++){
    const t=i/22,u=(i+1)/22;
    const x=at(t,1),y=at(u,1);
    for(const s of sides){
      const pt=(q,k)=>m.transform(...at(q,k).map((v,j)=>j===2?v+s*.009:v));
      m.poly([pt(t,0),pt(u,0),pt(u,1),pt(t,1)],tint,4);
    }
    m.line(m.transform(...x),m.transform(...y),.008,axis,3);
    m.poly([m.transform(x[0],x[1],-.01),m.transform(y[0],y[1],-.01),
      m.transform(y[0],y[1],.01),m.transform(x[0],x[1],.01)],steel,5);
  }
}
export function relic(m,j,c,base,a,reveal){
  const long=j>=8&&j<16;
  m.loft(0,0,0,[[-.157,.046,.043],[-.135,.084,.076],[-.096,.073,.068],
    [.07,.063,.068],[.095,.083,.076],[long?.299:.127,.047,.045]],ink,6,'y',.51);
  for(let i=0;i<5;i++)m.local(0,-.102+i*.041,0,0,0,.13,()=>{
    m.tube(0,0,0,.041,.017,i%2?base:steel,'y',12,4);
  });
  m.tube(0,-.139,0,.043,.014,c,'y',14,3);
  if(long){
    m.tube(0,.195,0,.033,.177,steel,'y',12,5);
    for(let i=0;i<3;i++)m.tube(0,.134+i*.034,0,.035,.011,c,'y',12,3);
  }
  if(j<8){
    // Eight distinct swept profiles, including wave, crescent and split forms.
    const pairs=[3,5,7].includes(j);
    for(const s of pairs?sides:[1])m.local(0,.103,0,0,0,s*(pairs?.09+reveal*.14:0),()=>{
      let last;
      const rows=[];
      for(let i=0;i<=18;i++){
        const t=i/18,u=Math.sin(t*Math.PI),y=.32*t;
        const edge=[.068*t*t,.029*Math.sin(t*4),.041*Math.sin(t*9),.107*t*t,
                    -.14*t*t,.064*u,.008*Math.sin(t*21),.081*t][j];
        const w=(.002+(.068+.009*(j%4))*(1-.39*t+.41*u)*Math.min(1,(1-t)*4))*(pairs?.62:1);
        const x=s*edge;
        rows.push([y,w,.037-.032*t,0,x]);
        const pt=m.transform(x+s*w*.39,y,.015*(1-t));
        if(last)m.line(last,pt,.006,i%6===0?ice:c,3);
        last=pt;
      }
      m.loft(0,0,0,rows,base,4,'y',.42);
      for(let i=2;i<14;i+=3){
        const [y,w,d,,x]=rows[i];
        m.local(x,y,0,0,0,.68*s,()=>m.box(0,0,0,.012,.026,d+.007,c,3));
      }
    });
    for(const s of sides)m.local(0,.093,0,0,0,s*(1.16+.29*reveal),()=>{
      m.loft(0,0,0,[[0,.052,.066],[.071,.036,.034],[.1+.008*j,.002,.002]],c,4);
    });
  }else if(j<10){
    m.local(0,.297,0,a*.33*reveal,0,0,()=>{
      m.bevel(0,0,0,.29,.135,.119,base,4,.62);
      for(const k of sides){
        const x=(.126+.034*reveal)*k;
        m.bevel(x,0,0,.092,.179,.167,steel,5,.55);
        m.box(x,0,0,.019,.18,.168,c,3);
        if(j===9)for(const sign of sides)jewel(m,x,.096*sign,0,.067,.066,c,a);
      }
      jewel(m,0,0,.067,.064,.079,c,a);
    });
  }else if(j<12){
    m.local(0,.285,0,0,0,reveal*.31,()=>{
      if(j===10)for(const s of sides)m.local(0,0,0,0,0,s>0?0:Math.PI,()=>{
        curve(m,-.97,.97,.128,.049,base,c);
        m.box(.068,0,0,.125,.057,.056,steel,5);
      });
      else{
        m.local(.102,-.054,0,0,0,.12,()=>curve(m,.046,3.051,.143,.029,base,c));
        m.limb([0,0,0],[.071,.072,0],.057,.022,c,4);
      }
      jewel(m,0,.008,.038,.067,.072,c,a);
    });
  }else if(j===12||j===13){
    m.local(0,.319,0,a,0,0,()=>{
      const n=j===12?3:6;
      for(let i=0;i<n;i++)m.local(0,0,0,tau*i/n,0,0,()=>{
        m.local(.06+.032*reveal,0,0,0,0,-.35,()=>{
          jewel(m,0,0,0,.046,.077+i*.002,c,a);
        });
      });
      jewel(m,0,.012,0,.105,.134,base,a);
    });
  }else if(j===14){
    for(const s of sides)m.local(0,.12,0,0,0,s*(.22+.2*reveal),()=>{
      m.tube(0,.139,0,.025,.265,c,'y',16,4);
      m.tube(0,.269,0,.028,.048,steel,'y',14,5);
      for(let j=0;j<7;j++)m.tube(0,.069+.027*j,0,.026,.007,ice,'y',12,3);
    });
  }else if(j===15){
    for(let i=-5;i<=5;i++)m.local(0,.137,i*.004,0,0,i*(.087+.137*reveal),()=>{
      m.loft(0,0,0,[[0,.013,.012],[.198,.041,.022],[.259,.057,.011]],i%2?base:c,4);
      m.box(0,.235,0,.051,.01,.02,ice,3);
      jewel(m,0,.276,0,.036,.034,c,a+i);
    });
  }else if(j===16){
    m.local(0,.24,0,.38*Math.sin(a),0,a,()=>{
      for(let i=0;i<5;i++)m.local(0,0,0,0,0,tau*i/5,()=>{
        curve(m,-.11,1.33,.146,.024,base,c);
        m.box(.083,0,0,.13,.012,.021,steel,5);
      });
      jewel(m,0,0,0,.098,.104,c,a);
    });
  }else if(j===17){
    for(const s of [-1,0,1])m.local(s*.052,.097,0,0,0,-s*(.12+.19*reveal),()=>{
      m.loft(0,0,0,[[0,.046,.04],[.176,.038,.03],[.275,.001,.004,0,.06]],base,4);
      m.limb([.014,0,.018],[.014,.162,.015],.009,.007,c,3);
    });
  }else if(j===18){
    for(const s of sides)m.local(0,.128,0,0,0,s*(.32+.27*reveal),()=>{
      m.loft(0,0,0,[[0,.064,.043],[.132,.082,.031,0,.04*s],[.267,.002,.002,0,.017*s]],base,5);
      jewel(m,s*.041,.129,.015,.021,.079,c,a);
    });
    jewel(m,0,.27,0,.046,.117,c,a);
  }else{
    m.bevel(0,.072,0,.221,.187,.139,base,5,.56);
    for(let i=-2;i<=2;i++)m.local(i*.044,.178,0,0,0,-.104*i*reveal,()=>{
      m.bevel(0,0,0,.042,.124,.103,steel,5,.54);
      m.box(0,.025,0,.036,.023,.106,c,3);
      jewel(m,0,.083+reveal*.026,0,.034,.061,c,a);
    });
  }
}
