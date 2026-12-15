// Cosmetic energy blades. Each silhouette has its own animation around a
// local pivot, so inspections do not rotate the character's entire arm.
const dark='#1a2035',edge='#fcfbff',steel='#48587b',tau=2*Math.PI;
function ring(m,x,y,r,c){
  const point=a=>[x+r*Math.cos(a),y+r*Math.sin(a),0];
  for(let i=0;i<16;i++) m.line(point(i*tau/16),point((i+1)*tau/16),.015,c,4);
}
function talon(m){
  const violet='#8644e5',glow='#eca5ff';
  m.loft(0,0,0,[[-.14,.049,.046,0,-.01],[-.075,.072,.063,0,.009],[.065,.069,.065,0,-.01],[.113,.097,.055]],dark,6);
  ring(m,-.015,-.166,.039,glow);
  for(const sign of [-1,1]){
    for(let j=0;j<4;j++)
      m.local(.002,-.086+j*.036,sign*.032,0,0,-.27,()=>m.box(0,0,0,.048,.014,.006,j%2?glow:violet,4));
  }
  m.bevel(0,.104,0,.128,.036,.068,violet,5);
  // Swept crescent with a slim luminous edge on both sides.
  const rows=[[.112,.095,.043,0,0],[.169,.113,.038,0,.015],[.224,.095,.028,0,.057],
    [.258,.067,.019,0,.117],[.269,.043,.012,0,.16],[.27,.001,.003,0,.206]];
  m.loft(0,0,0,rows,violet,4);
  for(const s of [-1,1]){
    let last;
    for(const [y,w,d,,x] of rows) {
      const pt=[x+w*.29,y,s*d*.52];
      if(last)m.line(last,pt,.006,glow,3);
      last=pt;
    }
  }
}
function wings(m,flap){
  const jade='#11ffc4';
  for(const s of [-1,1]) m.local(s*.023,.093,0,0,0,s*(.04+flap),()=>{
    m.bevel(0,-.118,0,.042,.253,.05,steel,5);
    m.bevel(0,-.114,0,.026,.203,.054,s===1?jade:dark,4);
    for(let i=0;i<5;i++) m.box(0,-.047-i*.035,0,.019,.019,.059,s===1?dark:jade,4);
    m.tube(0,0,0,.019,.062,jade,'z',12,3);
  });
  m.local(0,.093,0,0,0,-flap*.37,()=>{
    m.loft(0,0,0,[[0,.068,.038],[.08,.082,.032],[.223,.052,.025],[.311,.001,.001,0,-.022]],'#86d4f4',5);
    m.loft(0,0,0,[[.01,.024,.042],[.072,.038,.036],[.215,.008,.026],[.253,.001,.002,0,-.008]],jade,3);
  });
}
export function knifeArt(m,id,c,progress=0,draw=0){
  const ease=progress*progress*(3-2*progress);
  const wave=Math.sin(Math.PI*progress);
  const spin=tau*(draw+ease);
  if(id===1) {
    m.local(-.015,-.16,0,0,wave*.36,2*spin,()=>m.local(.015,.16,0,0,0,0,()=>talon(m)));
  } else if(id===2){
    const flap=Math.sin(Math.PI*3*progress)**2*2.62+Math.sin(Math.PI*draw)**2*2.64;
    m.local(0,-.08,0,0,wave*.44,-spin,()=>m.local(0,.08,0,0,0,0,()=>wings(m,flap)));
  } else m.local(0,0,0,0,0,spin,()=>{
    m.bevel(0,0,0,.065,.24,.067,dark,6,.44);
    m.bevel(0,.117,0,.115,.026,.07,c,4);
    for(let i=0;i<5;i++)m.box(0,-.078+i*.035,0,.058,.013,.068,steel);
    m.loft(0,0,0,[[.126,.088,.034],[.33,.07,.027],[.414,.001,.001,0,.04]],c,4);
    m.line([-.04,.13,0],[-.03,.33,0],.007,edge,3);
    m.line([-.03,.33,0],[.04,.414,0],.007,edge,3);
  });
}
