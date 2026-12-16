// Original runway silhouettes. All details live in local space so caps,
// patches and collars follow the same rigid animation as the wearer.
const glyphs={
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],G:[15,16,16,23,17,17,15],
  I:[31,4,4,4,4,4,31],L:[16,16,16,16,16,16,31],N:[17,25,25,21,19,19,17],
  O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4],' ':[0,0,0,0,0,0,0]
};
// A single embroidered face per contiguous run, no texture downloads.
function stitch(m,text,y,z,width,color){
  const step=width/(text.length*6-1),normal=m.transform(0,0,-1,true);
  [...text].forEach((ch,i)=>glyphs[ch].forEach((bits,row)=>{
    for(let j=0;j<5;j++){
      if(!(bits&(16>>j)))continue;
      const from=j;
      while(j<4&&(bits&(8>>j)))j++;
      const x=width/2-(6*i+from)*step,x2=x-(j-from+1)*step;
      const h=y+(3.5-row)*step;
      m.face([[x,h],[x2,h],[x2,h-step],[x,h-step]].map(([a,b])=>m.transform(a,b,z)),normal,color,6);
    }
  }));
}
const sides=[-1,1];
function edging(m,y,r,h,c){
  m.tube(0,y,0,r,h,c,'y',32,6);
}
export function designerHat(m,item){
  const {base:b,panel:p,trim:t,light:l,mark}=item;
  switch(mark){
    case 'G':
      m.loft(0,0,0,[[.074,.415,.453],[.142,.408,.443],[.213,.333,.351],[.257,.17,.191],[.262,.064,.08]],b,6,'y',.55);
      m.bevel(0,.076,-.234,.366,.024,.257,p,6,.58);
      m.bevel(0,.068,-.244,.356,.011,.252,t,6,.57);
      m.tube(0,.267,0,.022,.014,t,'y',12,5);
      for(const k of sides){
        m.limb([k*.124,.1,-.183],[k*.08,.211,-.149],.009,.009,p,6);
        m.limb([k*.08,.211,-.149],[0,.265,0],.009,.008,p,6);
        m.tube(k*.197,.135,0,.019,.019,t,'y',8,5);
      }
      edging(m,.103,.221,.038,p);edging(m,.103,.222,.014,t);
      break;
    case 'B':
      m.loft(0,0,0,[[.075,.409,.422],[.194,.403,.416],[.272,.288,.302],[.307,.16,.176],[.32,.036,.048]],b,6,'y',.6);
      edging(m,.142,.223,.106,p);
      for(let i=0;i<32;i++)m.local(0,.141,0,i*Math.PI/16,0,0,()=>{
        m.box(0,0,-.221,.018,.094,.012,b,6);
      });
      edging(m,.095,.228,.012,t);
      break;
    case 'P':
      m.loft(0,0,0,[[.069,.559,.582],[.078,.57,.595],[.135,.416,.447],[.249,.366,.389],[.262,.342,.371]],b,6,'y',.57);
      edging(m,.074,.295,.012,t);edging(m,.16,.217,.054,p);
      for(const k of sides)for(let i=0;i<2;i++){
        m.local(k*.196,.203,.045*i,k*1.57,0,0,()=>{
          m.tube(0,0,0,.012,.015,l,'z',10,5);
          m.tube(0,0,-.01,.006,.008,p,'z',10,6);
        });
      }
      break;
    case 'LV':
      edging(m,.108,.218,.048,p);edging(m,.091,.22,.012,t);
      m.local(-.029,.182,0,0,0,.17,()=>{
        m.loft(0,0,0,[[-.073,.397,.43],[-.038,.52,.49],[.012,.524,.502],[.055,.437,.421],[.082,.19,.22]],b,6,'y',.58);
        m.tube(0,.089,0,.014,.034,t,'y',10,5);
        for(let i=-2;i<=2;i++)m.local(i*.055,.023,-.243,0,0,.785,()=>m.box(0,0,0,.032,.032,.014,p,6));
      });break;
  }
  const z=mark==='LV'?-.26:-.231;
  m.bevel(0,.156,z,.142,.091,.029,t,5,.31);
  m.box(0,.156,z-.016,.124,.074,.006,b,6);
  stitch(m,mark,.156,z-.02,mark==='LV'?.084:.04,l);
}
export function designerTop(m,item,side){
  const {base:b,panel:p,trim:t,light:l,mark}=item;
  const padded=mark==='P',hood=mark==='B',long=mark==='LV';
  const w=hood?.532:long?.515:.488, hem=long?-.05:.062;
  m.loft(0,0,0,[[hem,w,.419],[.191,w+.009,.435],[.343,w,.426],[.569,.555,.444],[.657,.556,.415],[.737,.353,.302]],b,6,'y',.22);
  m.loft(0,0,0,[[hem-.002,w+.01,.424],[hem+.043,w+.014,.431]],p,6);
  m.loft(0,0,0,[[hem+.016,w+.018,.436],[hem+.024,w+.018,.436]],t,6);
  edging(m,.726,.172,hood?.072:.124,p);edging(m,.769,.174,.012,t);
  const seam=(x,y,w,h,c,z=-.229)=>m.box(x,y,z,w,h,.011,c,6);
  const snap=(x,y,z=-.246)=>m.tube(x,y,z,.012,.012,t,'z',10,5);
  if(hood){
    m.bevel(0,.693,.169,.449,.251,.262,p,6,.62);
    m.bevel(0,.771,.144,.373,.16,.238,b,6,.6);
    m.loft(0,0,-.223,[[.132,.392,.05],[.233,.377,.06],[.327,.216,.054]],p,6);
    for(const s of sides){
      m.limb([s*.191,.205,-.251],[s*.106,.32,-.247],.012,.012,t,6);
      m.limb([s*.088,.706,-.156],[s*.129,.567,-.248],.013,.015,l,6);
      snap(s*.129,.565,-.255);
    }
    stitch(m,'BALENCIAGA',.466,-.229,.415,l);
    seam(0,.415,.134,.007,t);
  }else if(padded){
    for(let j=0;j<5;j++){
      const width=.523+.012*j;
      m.bevel(0,.164+j*.113,0,width,.129,.487,j%2?p:b,6,.46);
    }
    seam(0,.414,.021,.621,t,-.249);
    m.bevel(0,.508,-.259,.281,.102,.035,b,6,.32);
    stitch(m,'PRADA',.509,-.278,.211,l);
    for(const s of sides)m.limb([.181*s,.298,-.229],[.088*s,.174,-.244],.026,.022,t,6);
    m.bevel(0,.664,-.257,.036,.063,.018,l,5);
  }else if(long){
    for(let j=0;j<6;j++)for(let i=-2;i<=2;i++){
      m.local(i*.083,.091+j*.087,-.222,0,0,.785,()=>{
        m.box(0,0,0,.058,.058,.008,p,6);
        if((i+j)%2===0)m.box(0,0,-.005,.019,.019,.008,t,5);
      });
    }
    for(const s of sides){
      m.local(.084*s,.542,-.23,0,0,-s*.46,()=>{
        m.bevel(0,0,0,.103,.364,.058,p,6,.25);
        seam(-s*.035,0,.01,.32,t,-.031);
      });
      for(let j=0;j<3;j++)snap(s*.057,.164+j*.088);
    }
    m.bevel(0,.12,-.239,.432,.069,.044,p,6);
    m.bevel(0,.12,-.267,.108,.078,.014,t,5);
    m.box(0,.12,-.276,.09,.065,.007,b,6);
    stitch(m,'LV',.12,-.281,.071,l);
  }else{
    seam(0,.394,.019,.586,p);
    for(const y of [.169,.313,.603])snap(0,y);
    seam(0,.473,.46,.145,p,-.236);
    seam(0,.473,.461,.054,t,-.243);
    m.bevel(0,.473,-.256,.292,.09,.029,b,6);
    stitch(m,'GUCCI',.473,-.273,.232,l);
    for(const s of sides){
      m.local(s*.141,.263,-.225,0,0,-s*.38,()=>{
        seam(0,0,.052,.171,p,0);seam(0,0,.018,.172,t,-.008);
      });
    }
  }
  for(const s of sides)seam(s*.195,.618,.068,.022,side?'#4aedff':'#ff702e',padded?-.248:-.214);
  // Reverse label stays visible on team-mates running ahead of the player.
  m.local(0,0,0,Math.PI,0,0,()=>{
    const z=padded?-.251:-.227;
    seam(0,.427,.342,.194,p,z);
    for(const s of sides)seam(0,.427+s*.086,.32,.009,t,z-.009);
    stitch(m,mark,.427,z-.011,mark.length===1?.08:.171,l);
  });
}
