// Accessories are modeled in helmet space, facing -Z. Stitched edges, trim,
// stones and fabric panels are geometry so they catch light during rotation.
const tau=2*Math.PI,black='#121927';
function band(m,r,h,y,c){
  m.tube(0,y,0,r,h,c,'y',32,6);
}
function hoop(m,r,y,t,c){
  for(let i=0;i<36;i++){
    const a=i*tau/36;
    m.local(0,y,0,a,0,0,()=>m.box(0,0,-r,r*.182,t,t,c,4));
  }
}
export function headpiece(m,{cut,dye,base:b,panel:p,trim:c,light:l}){
  const cap=(height=.226,r=.422)=>{
    m.loft(0,0,0,[[.078,r,.444],[.143,r-.016,.43],[height-.029,.313,.332],
      [height,.146,.174]],b,6,'y',.58);
    band(m,.221,.032,.106,p);
    band(m,.223,.007,.093,c);
  };
  const pair=fn=>{for(const s of [-1,1])fn(s);};
  const medallion=(x,y,z,r=.028)=>{
    m.tube(x,y,z,r,.013,c,'z',dye%3===0?4:12,5);
    m.tube(x,y,z-.009,r*.62,.009,l,'z',dye%2===0?6:3,3);
  };
  const ear=(s,h,long=false)=>{
    m.local(.135*s,.15,.012,0,-.08,-s*(long?.16:.26),()=>{
      const shape=[[0,.148,.13],[h*.4,long?.114:.13,.102],[h*.88,long?.084:.043,.047],[h,.022,.024]];
      m.loft(0,0,0,shape,b,6);
      m.loft(0,0,-.016,shape.map(([y,w,d])=>[y*.91,w*.59,d*.93]),c,5);
    });
  };
  const phones=()=>{
    pair(s=>m.local(.21*s,.006,0,-s*Math.PI/2,0,0,()=>{
      for(const [z,r,d,t] of [[0,.107,.081,black],[-.047,.101,.054,p],[-.076,.085,.017,c],
        [-.086,.072,.014,b],[-.094,.044,.01,l]])m.tube(0,0,z,r,d,t,'z',24,5);
      for(let i=-1;i<=1;i++)m.box(i*.019,0,-.101,.01,.052-Math.abs(i)*.021,.008,b,6);
    }));
    pair(s=>m.limb([.213*s,.044,0],[.14*s,.19,0],.046,.064,p,6));
    m.bevel(0,.192,0,.325,.044,.077,b,6);
  };
  switch(cut){
    case 0: // Fox
      cap(.211);pair(s=>ear(s,.226));medallion(0,.151,-.21);break;
    case 1: // Offset orbital rings
      cap(.206);
      m.local(0,.319,0,.15,.13,.17,()=>{hoop(m,.233,0,.022,c);hoop(m,.191,.029,.009,l);});
      pair(s=>m.limb([s*.165,.121,.045],[s*.274,.226,.021],.066,.012,p,5));
      medallion(0,.14,-.219);break;
    case 2: // Branches
      cap();
      pair(s=>{
        const pts=[[.118,.127,0],[.223,.217,.016],[.271,.304,.06],[.272,.413,.068]];
        const a=pts.map(([x,y,z])=>[x*s,y,z]);
        for(let i=0;i<3;i++)m.limb(a[i],a[i+1],.076-i*.018,.058-i*.021,i===2?c:p,5);
        m.limb(a[2],[.36*s,.369,.022],.039,.005,c,4);
        m.limb(a[1],[.182*s,.35,-.003],.043,.008,c,4);
        m.tube(...a[1],.037,.077,l,'z',6,4);
      });break;
    case 3:
      cap(.219);
      pair(s=>{for(let i=0;i<5;i++){
        m.local(.179*s,.069-i*.015,.04*i,0,0,-s*(.58+i*.2),()=>{
          m.loft(0,0,0,[[0,.082,.058],[.13,.075,.045],[.26-i*.018,.007,.009,0,-s*.037]],i%2?c:p,5);
        });
      }});
      medallion(0,.149,-.214,.034);break;
    case 4:
      cap(.208);pair(s=>ear(s,.295,true));break;
    case 5: // Trucker
      cap(.256);m.tube(0,.258,0,.034,.017,c,'y',12,5);
      m.bevel(0,.094,-.226,.394,.031,.274,p,6,.61);
      m.bevel(0,.082,-.229,.39,.012,.268,c,5,.6);
      m.bevel(0,.163,-.211,.141,.09,.029,p,6);
      medallion(0,.161,-.229);break;
    case 6:
      phones();
      m.limb([.265,-.052,-.044],[.2,-.127,-.205],.025,.014,c,5);
      m.limb([.2,-.127,-.205],[.09,-.13,-.24],.016,.014,b,6);
      m.bevel(.087,-.131,-.24,.071,.032,.04,l,5);
      break;
    case 7: // Explorer
      band(m,.321,.026,.112,p);band(m,.324,.007,.103,c);
      m.loft(0,0,0,[[.12,.429,.444],[.193,.379,.408],[.278,.319,.348],[.26,.171,.196]],b,6,'y',.63);
      band(m,.216,.034,.152,c);medallion(0,.152,-.218);break;
    case 8:
      cap(.207);
      pair(s=>m.loft(0,0,0,[[.082,.157,.147,0,.166*s],[.179,.111,.12,0,.244*s],[.265,.087,.09,-.012,.286*s],
        [.346,.043,.043,-.038,.269*s],[.414,.007,.009,-.078,.213*s]],c,5,'y',.56));
      for(let j=-1;j<=1;j++)medallion(j*.058,.147,-.21,.021);
      break;
    case 9:
      band(m,.221,.089,.146,b);band(m,.23,.016,.119,c);
      for(let j=0;j<10;j++)m.local(0,.172,0,j*tau/10,0,0,()=>{
        m.loft(0,0,-.202,[[0,.149,.049],[.048,.109,.048],[j%2?.114:.185,.015,.019,-.032]],j%2?p:c,5);
        medallion(0,.009,-.231,.024);
      });break;
    case 10: // Aviator
      cap(.239);band(m,.224,.055,.156,p);
      pair(s=>{
        m.local(s*.095,.163,-.204,-s*.23,0,0,()=>{
          for(const [z,r,t] of [[0,.082,black],[-.021,.074,c],[-.034,.059,p],[-.044,.046,l]])
            m.tube(0,0,z,r,.035,t,'z',20,5);
          m.box(.01,.02,-.064,.039,.008,.006,'#fefefe',3);
        });
      });break;
    case 11:phones();pair(s=>ear(s,.179));break;
    case 12:
      cap(.27,.458);
      pair(s=>{m.bevel(s*.209,.007,.017,.085,.26,.226,p,6,.44);
        m.limb([s*.211,-.079,.025],[s*.22,-.215,-.036],.035,.023,c,6);});
      m.bevel(0,.136,-.191,.37,.121,.101,c,6,.49);break;
    case 13: // Woven cone
      m.loft(0,0,0,[[.064,.736,.761],[.093,.722,.743],[.311,.109,.113]],b,6,'y',.59);
      band(m,.359,.012,.072,c);band(m,.081,.039,.293,p);
      for(let j=0;j<12;j++)m.local(0,0,0,tau*j/12,0,0,()=>m.limb([0,.303,-.066],[0,.084,-.36],.012,.017,c,5));
      break;
    case 14:
      band(m,.223,.057,.119,b);
      m.loft(0,0,0,[[.085,.38,.355,-.132],[.1,.397,.387,-.139],[.136,.316,.268,-.118]],p,5);
      m.bevel(0,.102,-.332,.246,.014,.018,l,4);
      pair(s=>m.bevel(.212*s,.083,0,.04,.102,.205,c,5));break;
    case 15:
      cap(.249);band(m,.231,.073,.121,p);band(m,.234,.012,.156,c);
      m.bevel(0,.074,-.233,.368,.024,.193,b,6,.64);
      medallion(0,.14,-.237,.04);break;
    case 16:
      cap(.292);band(m,.233,.084,.13,p);
      for(let j=0;j<32;j++)m.local(0,.13,0,tau*j/32,0,0,()=>m.bevel(0,0,-.231,.017,.081,.009,b,6));
      m.bevel(.063,.132,-.233,.098,.053,.017,c,6);break;
    case 17:
      band(m,.223,.052,.119,b);
      for(let i=0;i<12;i++)m.local(0,.096,0,i*tau/12,.17,0,()=>{
        m.loft(0,0,-.189,[[0,.04,.046],[.086,.128,.042,-.017],[i%2?.19:.226,.007,.006,-.09]],i%2?p:c,6);
        medallion(0,.072,-.224,.018);
      });break;
    case 18:
      band(m,.294,.029,.098,c);
      m.loft(0,0,0,[[.108,.414,.423],[.248,.365,.395],[.387,.412,.431]],b,6,'y',.609);
      band(m,.213,.049,.16,p);band(m,.213,.016,.384,c);medallion(0,.159,-.216);break;
    case 19:
      cap(.248);
      pair(s=>{m.tube(s*.172,.226,.016,.102,.09,b,'z',24,6);
        m.tube(s*.172,.226,-.035,.071,.029,p,'z',24,6);
        m.tube(s*.172,.226,-.052,.042,.008,c,'z',24,6);});
      medallion(0,.141,-.221);break;
  }
  // Distinct pin layouts are visible on both sides of the band.
  if(cut!==6&&cut!==11)pair(s=>{
    m.local(0,.116,0,s*1.05,0,0,()=>{
      for(let j=0;j<=dye%3;j++)m.box((j-dye%3/2)*.02,0,-.226,.011,.019+.006*j,.012,l,4);
    });
  });
}
