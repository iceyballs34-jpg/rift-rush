// Suspended relay crystal. Its rings accelerate and its charge gauge depletes
// over the 40-second activation. Same artwork for held, dropped and active.
const tau=Math.PI*2,ink='#0a1729',shell='#7894b2',copper='#ffa53f',ice='#84fff6';
export function core(m,t=0,remaining=null){
  const live=remaining!==null,f=live?Math.max(0,Math.min(1,remaining/2400)):1;
  const glow=live?(f<.25?'#ff3962':'#ffc460'):ice;
  const orbit=t*(live?2.25:1.27)+(live?(1-f)**3*23:0);
  m.bevel(0,-.072,0,.273,.061,.178,ink,5,.5);
  m.bevel(0,-.045,0,.237,.019,.149,copper,5,.48);
  for(const k of [-1,1]){
    m.local(k*.112,.021,0,0,0,k*.13,()=>{
      m.bevel(0,0,0,.053,.185,.127,shell,5,.54);
      m.bevel(0,.003,0,.043,.135,.134,ink,6);
      for(let j=-2;j<=2;j++)m.box(0,j*.021,0,.027,.01,.14,glow,3);
      m.bevel(0,.081,0,.056,.028,.115,copper,5,.49);
    });
  }
  m.local(0,.039+.009*Math.sin(t*3),0,orbit,.24,orbit*.46,()=>{
    m.loft(0,0,0,[[-.071,.003,.003],[-.009,.089,.084],[.01,.084,.084],[.067,.002,.002]],glow,7);
    for(let k=0;k<2;k++)m.local(0,0,0,0,k*1.57,0,()=>{
      for(let j=0;j<18;j++)m.local(0,0,0,tau*j/18,0,0,()=>{
        m.box(0,0,.073,.021,.006,.007,k?glow:copper,3);
      });
    });
  });
  m.bevel(0,-.069,.084,.196,.039,.024,ink,5);
  for(let j=0;j<12;j++)m.box((j-5.5)*.014,-.069,.097,.009,.017,.003,j<12*f?glow:shell,j<12*f?3:5);
  if(live)for(let i=0;i<28;i++)m.local(0,0,0,i*tau/28,0,0,()=>{
    m.box(0,-.139,.218,.037,.007,i%7?.012:.04,glow,3);
  });
}
