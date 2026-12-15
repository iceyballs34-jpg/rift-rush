// Add-ons use the local helmet and chest frames. The original team stripe,
// capsule, collision and movement are the same for all four operators.
const black='#0b1022',ink='#1a2840',silver='#adb9ce',white='#edf5ff',gold='#f4af39';
export function faceplate(m,style,c,light,detail) {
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
