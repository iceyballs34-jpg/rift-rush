// Add-ons use the local helmet and chest frames. The original team stripe,
// capsule, collision and movement are the same for all operators.
const black='#0b1022',ink='#1a2840',silver='#adb9ce',white='#edf5ff',gold='#f4af39';
export function faceplate(m,style,c,light,detail) {
  if(style>=4)crown(m,style-4,c,light);
  const trim=style===1?gold:style===2?'#7f8dff':style===3?white:silver;
  for(const side of [-1,1]){
    if(style===1){
      // Crescent crest and overlapping lacquered cheek plates.
      m.loft(0,0,0,[[.092,.054,.048,-.178,.035*side],[.126,.052,.038,-.205,.122*side],
        [.195,.029,.021,-.166,.181*side],[.242,.002,.002,-.128,.209*side]],gold,5);
      for(let i=0;i<3;i++)m.local(.154*side,-.054-i*.047,-.039,side*.26,0,.22*side,()=>{
        m.bevel(0,0,0,.096,.061,.243,black,5);
        m.box(0,-.023,0,.098,.007,.244,i===1?c:trim,4);
      });
      m.local(.076*side,-.092,-.209,0,0,.55*side,()=>m.bevel(0,0,0,.112,.025,.024,trim,4));
    }else if(style===2){
      m.loft(0,0,0,[[-.048,.066,.117,.052,.204*side],[.041,.078,.149,.047,.192*side],
        [.174,.04,.062,.105,.159*side],[.212,.012,.036,.159,.137*side]],ink,5);
      m.limb([.225*side,.049,.008],[.176*side,.162,.082],.019,.009,light,3);
      m.local(.082*side,-.07,-.216,0,0,.39*side,()=>m.bevel(0,0,0,.123,.023,.017,c,3));
    }else if(style===3){
      m.bevel(.165*side,.025,-.067,.114,.208,.223,white,5,.53);
      m.local(.222*side,.024,-.063,Math.PI/2,0,0,()=>{
        m.tube(0,0,0,.072,.028,ink,'z',10,6);
        m.tube(0,0,0,.054,.031,c,'z',10,3);
        m.tube(0,0,0,.031,.036,black,'z',10,5);
      });
      m.bevel(.094*side,-.116,-.178,.094,.102,.061,silver,5);
    }
    if(detail){
      m.local(.092*side,.019,-.219,0,0,side*.15,()=>{
        m.bevel(0,0,0,.112,.017,.018,black,6);
        m.box(0,.002,-.011,.082,.006,.004,light,3);
      });
    }
  }
  if(style===1) m.local(0,.114,-.216,0,0,.785,()=>m.bevel(0,0,0,.065,.065,.035,c,7));
  if(style===2){
    m.loft(0,0,0,[[-.162,.155,.073,-.18],[-.092,.206,.055,-.224],[-.042,.091,.044,-.232]],black,5);
    for(let j=-2;j<=2;j++)m.box(.024*j,-.104,-.254,.009,.078-.016*Math.abs(j),.01,trim,3);
  }
  if(style===3)m.bevel(0,.11,-.063,.262,.128,.315,white,5,.57);
}
export function harness(m,style,c,light,detail){
  if(style>=4)armor(m,style-4,c);
  const accent=style===1?gold:style===3?white:silver;
  for(const side of [-1,1]){
    if(style===1){
      for(let i=0;i<3;i++)m.local(.244*side,.69-.055*i,.017,0,0,-side*.21,()=>{
        m.bevel(0,0,0,.189,.071,.317,black,5);
        m.box(0,-.024,0,.19,.011,.31,i===1?gold:c,4);
      });
    }else if(style===2){
      m.loft(0,0,0,[[.28,.106,.102,.14,side*.217],[.61,.166,.137,.192,side*.227],
        [.87,.036,.041,.285,side*.321]],ink,5);
      m.limb([side*.286,.52,.216],[side*.323,.85,.283],.02,.011,c,3);
    }else if(style===3){
      m.bevel(side*.244,.65,0,.223,.192,.306,white,5,.56);
      m.bevel(side*.24,.66,-.158,.139,.076,.021,c,4);
    }
    if(detail){
      m.limb([.19*side,.683,-.163],[.132*side,.49,-.249],.027,.023,accent,5);
      for(let i=0;i<3;i++)m.box(side*.154,.396-i*.046,-.265,.023,.017,.021,light,3);
    }
  }
  if(style===2)m.loft(0,0,0,[[.645,.433,.382,-.055],[.69,.485,.409,-.05],[.781,.397,.382,-.041]],ink,6);
  if(detail){
    m.local(0,.129,-.256,0,0,.785,()=>{
      m.bevel(0,0,0,.071,.071,.018,black,5);m.box(0,0,-.01,.044,.044,.005,c,4);
    });
  }
}

// Eight additional face shells with matching shoulder assemblies. The bright
// team brow is always visible through the center of the silhouette.
const suits=['#f3a952','#fff5d4','#72cdfe','#b879ff','#ff674d','#51ffca','#ffe465','#b1cbd5'];
function crown(m,id,team,light){
  const tint=suits[id];
  for(const s of [-1,1]){
    m.local(s*.178,0,-.021,s*1.57,0,0,()=>{
      m.tube(0,0,0,.081,.071,black,'z',16,6);
      m.tube(0,0,-.04,.067,.029,tint,'z',16,5);
      m.tube(0,0,-.056,.046,.01,ink,'z',12,5);
      m.box(0,0,-.065,.066,.012,.014,light,3);
    });
    m.local(s*.083,-.101,-.203,0,.19,s*.43,()=>{
      m.bevel(0,0,0,.126,.061,.055,ink,5,.48);
      for(let i=-1;i<=1;i++)m.box(.026*i,0,-.029,.012,.034,.009,tint,3);
    });
    if(id===0||id===5){
      const bend=id===0?.052:.127;
      m.loft(0,0,0,[[.046,.144,.152,-.042,s*.12],[.124,.11,.137,-.012,s*.142],
        [.287,.008,.014,.035,s*(.14+bend)]],ink,5);
      m.limb([s*.148,.121,-.087],[s*(.14+bend),.27,.005],.044,.008,tint,3);
    }else if(id===1||id===6){
      for(let j=0;j<(id===1?3:5);j++){
        m.local(s*.181,.017+j*.027,.011,0,0,-s*(.84-j*.093),()=>{
          m.loft(0,0,0,[[0,.051,.14],[.128+.015*j,.008,.031,.12]],j%2?tint:silver,5);
        });
      }
    }else if(id===2||id===4){
      m.bevel(s*.142,.057,-.069,.134,.163,.286,id===2?silver:ink,5,.55);
      m.box(s*.15,.063,-.216,.084,.025,.021,tint,3);
      m.tube(s*.116,.166,0,.026,.121,ink,'y',12,5);
      m.tube(s*.116,.223,0,.027,.022,team,'y',12,3);
    }else{
      m.loft(0,0,0,[[-.158,.087,.154,.045,.153*s],[.067,.113,.304,.013,.163*s],
        [.151,.125,.196,.062,.125*s]],id===3?'#54376b':'#546177',6);
    }
  }
  if(id===1||id===6){
    m.tube(0,.238,0,.196,.016,tint,'y',32,3);
    m.tube(0,.238,0,.18,.019,ink,'y',32,5);
  }else if(id===3||id===7){
    m.loft(0,0,0,[[.071,.454,.458],[.166,.397,.4],[.214,.263,.291,.034]],ink,6,'y',.54);
    m.box(0,.078,-.221,.253,.015,.02,tint,3);
    if(id===7)m.tube(-.087,.007,-.235,.058,.044,tint,'z',18,7);
  }else{
    m.bevel(0,.13,-.016,.082,.075,.341,tint,5,.62);
  }
}
function armor(m,id,c){
  const tint=suits[id];
  for(const s of [-1,1]){
    for(let j=0;j<2+id%3;j++){
      m.local(.241*s,.657-j*.05,0,0,0,-.18*s,()=>{
        m.bevel(0,0,0,.202-j*.012,.087,.342-j*.02,ink,5,.55);
        m.box(0,-.021,0,.204-j*.012,.013,.345-j*.02,j===0?c:tint,4);
      });
    }
    m.limb([s*.201,.694,-.177],[0,.458,-.249],.037,.021,tint,5);
    m.limb([s*.166,.685,-.203],[0,.507,-.236],.012,.012,c,3);
  }
  m.tube(0,.492,-.251,.068,.031,black,'z',12,5);
  m.tube(0,.492,-.272,.052,.018,tint,'z',id+4,3);
  m.tube(0,.492,-.284,.032,.011,ink,'z',8,7);
}
