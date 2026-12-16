// Each cut has a profiled body with a shaped collar, hem, reverse design,
// and its own front attachments. Coordinates follow the animated torso.
export function garment(m,item,side){
  const {cut:k,base:b,panel:p,trim:c,light:l,dye}=item;
  const long=k===12||k===14,wide=[2,6,16].includes(k);
  const neck=[2,6,11,14,17].includes(k),tail=long?-.082:.068;
  const width=wide?.531:.47;
  const box=(x,y,w,h,t,z=-.228,d=.014)=>m.box(x,y,z,w,h,d,t,6);
  const pad=(x,y,w,h,t,z=-.224,d=.04)=>m.bevel(x,y,z,w,h,d,t,6,.29);
  const stripe=(x,y,a,w,h,t,z=-.236)=>m.local(x,y,z,0,0,a,()=>box(0,0,w,h,t,0));
  const pair=fn=>{for(const s of [-1,1])fn(s);};
  const buttons=(x,n,start=.263)=>{for(let j=0;j<n;j++)m.tube(x,start+j*.078,-.241,.012,.013,c,'z',10,5);};
  const pocket=(x,y,w,h)=>{
    pad(x,y,w,h,p,-.225,.066);
    pad(x,y+.32*h,w+.002,h*.31,c,-.257,.024);
    m.tube(x,y+.27*h,-.275,.009,.01,b,'z',8,5);
  };
  const zip=(x=0)=>{
    box(x,.409,.015,.551,c,-.221,.017);
    pad(x,.568,.031,.064,l,-.24,.019);
  };
  const star=(x,y,r,t,z=-.237)=>{
    for(let j=0;j<5;j++)m.local(x,y,z,0,0,j*Math.PI*.4,()=>{
      m.loft(0,0,0,[[-.08*r,.79*r,.013],[r,.006,.01]],t,5);
    });
  };
  const lapel=()=>pair(s=>{
    stripe(s*.064,.558,s*-.46,.073,.254,p);
    stripe(s*.046,.558,s*-.46,.012,.238,c,-.246);
  });
  m.loft(0,0,0,[[tail,width+.01,.405],[.169,width,.39],[.356,width,.433],
    [.567,.543,.433],[.664,.54,.401],[.737,.354,.291]],b,6,'y',.211);
  m.loft(0,0,0,[[tail,.486,.413],[tail+.034,width+.02,.413]],p,6);
  m.tube(0,.727,0,.17,neck?.106:.038,c,'y',22,6);
  if(neck)m.tube(0,.753,0,.173,.045,p,'y',24,6);
  // Patch at the back and team trim at both shoulders.
  m.local(0,0,0,Math.PI,0,0,()=>{
    pad(0,.48,.298,.265,p,-.22,.022);
    if(k%3===0)star(0,.48,.108,c);
    else if(k%3===1)for(let j=-1;j<2;j++)stripe(j*.058,.48,.24,.027,.169,c);
    else for(let j=0;j<4;j++)box(0,.406+j*.049,.21-.035*j,.022,c,-.246);
    for(let j=0;j<=dye%4;j++)box((j-dye%4/2)*.045,.278,.033,.015,l,-.219);
  });
  pair(s=>{stripe(s*.19,.612,-s*.42,.106,.036,side?'#4aedff':'#ff702e',-.213);});
  switch(k){
    case 0:zip();pair(s=>stripe(.154*s,.28,.35*s,.036,.154,p));star(-.126,.504,.062,c);break;
    case 1:
      box(0,.413,.041,.568,p);buttons(0,6,.207);star(.126,.501,.088,c);
      pair(s=>{for(let i=0;i<2;i++)box(s*.109,.147+i*.026,.18,.016,c,-.209,.028);});break;
    case 2:
      m.bevel(0,.665,.192,.413,.232,.21,p,6,.5);
      pair(s=>m.limb([s*.088,.69,-.181],[s*.056,.414,-.241],.019,.021,c,6));
      m.loft(0,0,-.226,[[.158,.368,.04],[.249,.355,.05],[.35,.198,.047]],p,6);
      box(0,.196,.139,.03,c,-.258);break;
    case 3:
      for(let i=-1;i<=1;i++)stripe(.068*i,.441,-.52,.046,.534,i===0?l:p);
      pad(.121,.566,.094,.047,c,-.246,.016);break;
    case 4:
      pair(s=>{box(s*.138,.478,.067,.37,p);pocket(.102*s,.286,.174,.204);});
      box(0,.467,.409,.053,c,-.239);pad(0,.467,.086,.076,b,-.26);break;
    case 5:
      star(0,.457,.177,c);star(0,.457,.099,p,-.253);
      for(let j=-2;j<=2;j++)star(.071*j,.196,.028,l,-.216);break;
    case 6:
      for(let j=0;j<5;j++)m.bevel(0,.155+j*.111,0,.553,.122,.471,j%2?p:b,6,.52);
      box(0,.416,.023,.597,c,-.239);pad(-.129,.558,.099,.055,l,-.25,.016);break;
    case 7:
      stripe(0,.425,-.73,.092,.659,p);stripe(0,.425,-.73,.029,.658,c,-.247);
      pad(-.048,.345,.32,.179,b,-.281,.121);box(-.048,.378,.271,.017,l,-.348);
      pad(-.131,.325,.045,.035,c,-.345,.014);break;
    case 8:
      lapel();pair(s=>buttons(s*.079,4,.18));box(0,.34,.012,.41,p);break;
    case 9:
      for(let j=0;j<6;j++)for(let i=-3;i<4;i++)
        stripe(i*.054,.223+j*.072+Math.sin(i*1.4+j)*.02,.45*Math.cos(i*1.4+j),.058,.02,j%2?p:c);
      break;
    case 10:
      box(0,.466,.421,.276,p);pair(s=>{box(.128*s,.463,.055,.216,c,-.242);box(.128*s,.463,.021,.161,b,-.256);});
      star(0,.47,.089,c,-.252);break;
    case 11:
      m.loft(0,0,-.215,[[.339,.041,.04],[.606,.48,.053],[.708,.4,.088]],p,6);
      for(let j=0;j<3;j++)stripe(0,.47+.062*j,.78,.038,.038,c,-.252);break;
    case 12:
      lapel();box(0,.182,.026,.505,p,-.211,.043);pair(s=>pocket(s*.145,.196,.116,.173));
      m.bevel(0,.307,0,.528,.065,.471,p,6);pad(0,.307,.094,.068,c,-.251);break;
    case 13:
      for(let i=0;i<4;i++)box(0,.194+i*.124,.408,.063,i%2?p:c);
      buttons(0,2,.545);pair(s=>stripe(s*.06,.661,-s*.445,.083,.101,p));break;
    case 14:
      zip();pair(s=>{pocket(s*.121,.478,.174,.145);pocket(s*.119,.151,.175,.202);});break;
    case 15:
      box(0,.394,.036,.532,p);buttons(0,6,.179);pair(s=>{pocket(s*.117,.499,.16,.148);
        box(s*.155,.283,.011,.233,c);});break;
    case 16:
      m.loft(0,0,0,[[.384,.639,.513],[.634,.598,.485],[.734,.377,.341]],p,6);
      m.tube(0,.523,-.259,.11,.021,c,'z',26,5);
      m.tube(-.037,.553,-.275,.089,.017,p,'z',26,6);star(-.056,.544,.036,l,-.287);break;
    case 17:
      zip(.118);pocket(-.074,.505,.225,.146);
      for(let i=0;i<3;i++)stripe(-.093,.224+.033*i,-.24,.19,.014,i===2?c:p);
      break;
    case 18:
      for(let i=-3;i<=3;i++)for(let j=0;j<8;j++)
        box(.053*i,.205+j*.054,.05,.05,[c,p,l,b][(i*i+j+dye+j*i+64)%4]);
      zip();break;
    case 19:
      for(let i=-1;i<=1;i++)for(let j=0;j<4;j++)
        stripe(.128*i,.229+j*.113,.785,.076,.076,(i+j)%2?p:c);
      break;
  }
}
