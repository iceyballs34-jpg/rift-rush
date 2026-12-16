import {hats,shirts} from '../shared/finishes.js?v=5c571f528e30';
const black='#131525',tan='#ae5827',gold='#ffbf58',white='#f6faff',tau=2*Math.PI;
export const fabric=[null,'#f4efe4','#171126','#872544','#253964','#151819','#37212e','#1c898d','#3c267b'];
const thread=[null,'#db2a45','#ff85bc',white,'#69fff4','#efebdf','#ff7932','#ffffcd','#acafff'];
// Head-local accessories replace projecting crests. No collision is attached.
export function hatArt(m,id){
  const base=[null,tan,black,'#f65736','#d2eeff','#ffbc40','#ba9bff','#3b295d'][id];
  const accent=id===2?'#aa7aff':gold;
  if(id<=2){
    // Rolled brim rises at the sides and dips above the visor.
    const p=(j,r,h=0)=>{
      const a=tau*j/48;
      return [.336*r*Math.sin(a),.125+h+(.094*Math.sin(a)**4-.029*Math.cos(a))*r*r,-.345*r*Math.cos(a)];
    };
    for(let j=0;j<48;j++){
      for(const y of [0,-.018]){
        const face=[p(j,.38,y),p(j+1,.38,y),p(j+1,1,y),p(j,1,y)];
        m.poly(y?face.reverse():face,base,6);
      }
      m.poly([p(j,1),p(j+1,1),p(j+1,1,-.018),p(j,1,-.018)],accent,5);
    }
    m.loft(0,0,0,[[.104,.378,.418],[.21,.352,.392],[.295,.331,.347],
      [.315,.30,.31],[.299,.217,.222]],base,6,'y',.62);
    m.loft(0,0,0,[[.137,.39,.426],[.181,.381,.418]],id===1?'#532a23':'#573498',6,'y',.62);
    m.tube(0,.157,-.217,.031,.014,accent,'z',6,5);
    m.tube(0,.157,-.226,.015,.009,'#52d9d2','z',6,3);
  }else if(id===3){
    m.loft(0,0,0,[[.074,.4,.431],[.151,.374,.41],[.211,.235,.26],[.23,.063,.065]],base,6,'y',.6);
    m.bevel(0,.087,-.222,.341,.025,.257,base,6,.67);
    m.box(0,.143,-.215,.087,.044,.012,white,6);
  }else if(id===4){
    m.loft(0,0,0,[[.109,.396,.429],[.205,.328,.353],[.261,.126,.151]],base,6,'y',.59);
    m.tube(0,.124,0,.226,.073,'#4773ac','y',20,6);
    m.bevel(0,.286,0,.119,.106,.126,white,6,.74);
    for(let i=0;i<20;i++)m.local(0,.126,0,i*tau/20,0,0,()=>m.box(0,0,-.225,.012,.062,.009,'#80dcff',5));
  }else if(id===5){
    m.tube(0,.134,0,.222,.067,gold,'y',16,5);
    for(let i=0;i<8;i++)m.local(0,.15,0,i*tau/8,0,0,()=>{
      m.loft(0,0,-.19,[[0,.147,.056],[.143,.022,.02,-.037]],gold,5);
      m.tube(0,.001,-.223,.026,.012,i%2?'#3cfff6':'#ff3060','z',5,3);
    });
  }else if(id===6){
    m.loft(0,0,0,[[.078,.552,.596],[.142,.398,.465],[.248,.327,.373]],base,6,'y',.63);
    m.tube(0,.16,0,.226,.032,'#6b3fa4','y',24,5);
    m.box(0,.19,-.222,.097,.047,.018,white,6);
  }else if(id===7){
    for(const s of [-1,1]){
      m.local(0,0,0,0,0,-Math.PI/2,()=>{
        m.tube(0,s*.221,0,.109,.08,base,'y',18,5);
        m.tube(0,s*.268,0,.083,.018,'#cd87ff','y',18,3);
        m.tube(0,s*.281,0,.059,.02,black,'y',16,5);
      });
      m.limb([s*.217,.05,0],[s*.142,.194,0],.048,.047,base,5);
    }
    m.bevel(0,.198,0,.332,.047,.094,base,6);
  }
}
const letters={B:[30,17,17,30,17,17,30],e:[0,0,14,17,31,16,15],n:[0,0,22,25,17,17,17],
  0:[14,17,19,21,25,17,14],5:[31,16,16,30,1,1,30]};
function print(m,word,c,unit){
  [...word].forEach((key,i)=>letters[key].forEach((row,y)=>{
    for(let x=0;x<5;x++)if(row&(16>>x)){
      m.box((word.length*3-1-6*i-x)*unit,(3-y)*unit,0,unit*1.05,unit*1.05,.007,c,6);
    }
  }));
}
export function shirtArt(m,id,side){
  const base=fabric[id],c=thread[id];
  m.loft(0,0,0,[[.067,.48,.368],[.226,.459,.381],[.47,.55,.427],[.66,.538,.423],[.731,.355,.275]],base,6,'y',.22);
  m.tube(0,.718,0,.172,.043,c,'y',18,6);
  m.box(0,.093,0,.475,.021,.375,c,6);
  for(const s of [-1,1]){
    m.local(0,.518,0,s===1?0:Math.PI,0,0,()=>{
      m.local(0,0,-.218,0,0,0,()=>{
        if(id<=3)print(m,id===3?'05':'Ben',c,id===3?.027:.021);
        else if(id===4)for(let i=-2;i<=2;i++){
          m.box(i*.067,0,0,.015,.16-.038*Math.abs(i),.005,c,3);
          m.tube(i*.067,.09-.019*Math.abs(i),-.002,.021,.008,c,'z',6,3);
        }else if(id===5){
          for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++)if((i+j)%2)m.box(i*.043,j*.043,0,.043,.043,.006,c,6);
        }else if(id===6){
          for(let i=-3;i<=3;i++)m.loft(i*.044,-.091,0,[[0,.05,.006],[.084,.042,.006],[.185+.057*Math.cos(i*3),.002,.006,0,.022]],c,4);
        }else if(id===7){
          for(let j=-2;j<3;j++)m.box(0,.04*j,0,.395,.026,.005,j%2?c:'#65ddff',6);
        }else{
          m.tube(0,0,0,.093,.008,c,'z',20,4);
          m.local(0,0,-.012,0,0,.32,()=>m.box(0,0,0,.315,.017,.006,white,3));
        }
        m.box(0,-.141,.001,.284,.012,.009,side?'#41edff':'#ff632d',3);
      });
    });
  }
}
export function wardrobe(bag){
  const el=id=>document.getElementById(id),panel=el('wardrobe');
  const hat=el('hatList'),tee=el('teeList'),turn=el('turnPilot');
  hats.forEach((name,i)=>hat.add(new Option(name,i)));
  shirts.forEach((name,i)=>tee.add(new Option(name,i)));
  function equip(h,s){hat.value=h;tee.value=s;bag.dress(h,s);}
  hat.onchange=tee.onchange=()=>equip(+hat.value,+tee.value);
  el('randomDress').onclick=()=>equip(1+Math.floor(Math.random()*(hats.length-1)),1+Math.floor(Math.random()*(shirts.length-1)));
  el('resetDress').onclick=()=>{equip(0,0);turn.value=0;};
  el('openWardrobe').onclick=()=>{
    const v=bag.loadout();hat.value=v.hat||0;tee.value=v.shirt||0;turn.value=0;
    el('lobby').classList.add('viewing');panel.showModal();
  };
  el('dressDone').onclick=()=>panel.close();
  panel.onclose=()=>el('lobby').classList.remove('viewing');
  return ()=>panel.open?Number(turn.value)*Math.PI/180:null;
}
