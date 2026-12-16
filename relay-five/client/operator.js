import {apparel} from '../shared/apparel.js?v=4f409344160e';
import {hatArt,shirtArt,fabric} from './clothes.js?v=4f409344160e';
import {clothing} from '../shared/finishes.js?v=4f409344160e';
import {core} from './core.js?v=4f409344160e';
import {gesture} from './inspect.js?v=4f409344160e';
import {faceplate,harness} from './suits.js?v=4f409344160e';
import {knifeArt} from './knives.js?v=4f409344160e';
import {Mesh} from './mesh.js?v=4f409344160e';
import {speed} from '../shared/movement.js?v=4f409344160e';
import {clamp} from '../shared/arena.js?v=4f409344160e';
import {catalog,INSPECT_TICKS} from '../shared/equipment.js?v=4f409344160e';
import {emitter,glove,skins,bladeTints} from './gear-art.js?v=4f409344160e';

const dark='#121c29',cloth='#253244',plate='#485b73',edge='#728499',black='#080f19';
const trim=['#ff6125','#13c6e7'], glow=['#ffd780','#93ffff'];
const sections=new Map();
function asset(key,build) {
  if(!sections.has(key)) {
    const part=new Mesh();
    // Bound GPU staging memory even when paging through hundreds of outfits.
    if(sections.size>=72)sections.delete(sections.keys().next().value);
    build(part);sections.set(key,part);
  }
  return sections.get(key);
}
function helmet(m,side,detail) {
  const c=trim[side],light=glow[side];
  const shell=side?'#bbcbd8':'#57687b';
  // Fitted shell, visor gasket, mirrored wraparound faceplate, jaw and respirator.
  m.loft(0,0,0,[[-.159,.195,.238,-.031],[-.094,.289,.32,-.014],[.05,.325,.36],[.131,.26,.29,.01],[.167,.166,.19,.023]],dark,6,'y',.56);
  m.loft(0,0,.009,[[.03,.358,.40],[.104,.344,.4],[.164,.232,.282],[.18,.145,.18]],shell,5,'y',.51);
  m.loft(0,0,-.04,[[.049,.362,.346],[.076,.36,.35],[.092,.341,.315]],c,4);
  m.loft(0,0,-.117,[[-.062,.252,.122,-.014],[-.015,.325,.177],[.058,.342,.193]],black,5,'y',.43);
  m.loft(0,0,-.142,[[-.044,.248,.123],[.01,.32,.161],[.048,.309,.164]],side?'#118cc3':'#ed5915',7,'y',.53);
  if(detail){
    // Visor seal and the two thin reflected light strips in the curved glass.
    m.loft(0,0,-.139,[[.04,.305,.168],[.05,.317,.18],[.057,.312,.164]],edge,5,'y',.52);
    m.box(.025,.031,-.224,.102,.004,.004,side?'#b9f5ff':'#ffdaa7',3);
    m.box(-.058,.031,-.224,.038,.004,.004,light,3);
    for(const s of [-1,1])m.local(s*.118,.008,-.201,-s*.54,0,0,()=>{
      m.bevel(0,0,0,.039,.063,.018,black,5,.3);
      for(let j=0;j<3;j++)m.box(0,.013*(j-1),-.01,.024,.005,.003,c,3);
    });
  }
  m.loft(0,0,-.12,[[-.167,.14,.134],[-.12,.208,.165],[-.063,.157,.144],[-.032,.074,.161]],plate,5);
  m.bevel(0,-.109,-.204,.109,.073,.03,black,5,.58);
  for(let i=0;i<3;i++) m.box(0,-.126+.018*i,-.222,.071-.009*i,.006,.006,edge,5);
  for(const k of [-1,1]) {
    m.bevel(.167*k,-.008,.001,.058,.163,.121,dark,6,.45);
    m.bevel(.192*k,-.005,.005,.034,.107,.084,shell,5);
    m.box(.21*k,.013,.003,.004,.016,.055,light,3);
    m.limb([.139*k,-.057,-.079],[.083*k,-.122,-.157],.071,.049,cloth,5);
    if(detail){
      m.local(k*.091,.124,-.073,0,.44,0,()=>{
        m.bevel(0,0,0,.041,.038,.192,cloth,5);
        for(let j=0;j<4;j++) m.box(0,.019,-.047+j*.027,.035,.01,.012,edge,5);
      });
      m.box(k*.144,.014,-.178,.014,.011,.031,light,3);
      m.local(k*.137,-.092,-.119,k*.64,0,0,()=>{
        m.tube(0,0,0,.038,.057,black,'z',10,5);
        m.tube(0,0,-.025,.036,.012,c,'z',10,4);
        m.tube(0,0,-.033,.025,.014,'#35475e','z',10,5);
      });
    }
  }
  m.bevel(0,.12,-.176,.112,.079,.055,dark,5);
  m.box(0,.128,-.205,.077,.012,.006,light,3);
}
function torso(m,side,detail) {
  const c=trim[side];
  m.loft(0,0,0,[[.02,.394,.301],[.223,.415,.332],[.52,.535,.389],[.69,.509,.342],[.756,.273,.24]],cloth,6);
  m.loft(0,.706,0,[[-.019,.39,.341],[.077,.344,.317],[.109,.291,.307]],dark,6,'y',.52);
  m.loft(0,0,-.013,[[.22,.438,.36],[.34,.485,.422],[.59,.51,.439],[.688,.424,.35]],dark,5);
  m.loft(0,0,-.184,[[.35,.256,.16],[.422,.404,.152],[.592,.414,.129],[.662,.207,.085,.018]],plate,5);
  m.loft(0,0,-.20,[[.474,.249,.135],[.563,.351,.128],[.611,.309,.104,.004]],c,4);
  m.bevel(0,.512,.205,.391,.406,.165,plate,5);
  m.bevel(0,.538,.284,.324,.306,.057,c,4);
  m.bevel(0,.538,.316,.195,.194,.013,dark,5);
  m.box(0,.53,.324,.027,.133,.006,glow[side],3);
  m.bevel(0,.123,0,.489,.111,.407,black,6);
  m.bevel(0,.12,-.206,.154,.074,.035,edge,5);
  for(const k of [-1,1]){
    m.local(.18*k,.567,-.194,0,.15,-k*.19,()=>{
      m.bevel(0,0,0,.076,.324,.084,cloth,6);
      m.bevel(0,.014,-.042,.084,.068,.038,edge,5);
      m.box(0,.014,-.062,.061,.036,.014,dark);
    });
    m.bevel(k*.24,.137,0,.103,.159,.159,plate,6);
    if(detail) {
      m.box(k*.248,.149,-.082,.078,.033,.02,cloth,5);
      m.bevel(k*.236,.42,.051,.048,.173,.173,c,5);
      for(let j=0;j<3;j++) m.box(k*.249,.355+.054*j,.005,.039,.023,.254,dark,6);
    }
  }
  for(let j=-1;j<=1;j++){
    m.bevel(j*.132,.308,-.218,.12,.177,.089,cloth,6);
    m.box(j*.132,.349,-.26,.115,.054,.031,plate,6);
    if(detail) m.box(j*.132,.327,-.28,.033,.025,.012,edge,5);
  }
  if(detail){
    m.bevel(0,.544,-.273,.104,.091,.018,black,5,.45);
    for(let j=-1;j<=1;j++) m.box(j*.021,.545,-.285,.009,.046-.013*Math.abs(j),.006,glow[side],3);
    m.limb([.168,.599,.187],[.202,.985,.192],.025,.014,black);
  }
}
// Local -Z points forward. Project travelled distance onto the view basis so
// backward and lateral motion have different foot paths without time-based slide.
export function operator(m,p,t,show=false,detail=false) {
  const side=p.team,c=trim[side],run=clamp(speed(p)/5.9,0,1);
  const style=Number.isInteger(p.agent)&&p.agent>=0&&p.agent<12?p.agent:0;
  const {hat=0,shirt=0}=clothing(p),fitting=p.fitting===true;
  const look=apparel.shirt[shirt];
  const phase=(p.travel||0)*2.56+p.id*Math.PI/5;
  const crouch=clamp((1.82-p.height)/.64,0,1);
  const breath=.006*Math.sin(t*2.5+p.id);
  const bob=p.grounded?.033*Math.abs(Math.sin(phase))*run:0;
  const hip=.69-.321*crouch+bob;
  const bodyY=hip-.038;
  const chest=bodyY+.64-.25*crouch+breath;
  const cos=Math.cos(p.yaw),sin=Math.sin(p.yaw);
  const lateral=(p.vx*cos+p.vz*sin)/5.9,forward=(p.vx*sin-p.vz*cos)/5.9;
  const roll=-lateral*.09;
  m.pose(p.x,p.y,p.z,p.yaw);
  for(const k of [-1,1]){
    const step=k*Math.sin(phase);
    const lift=p.grounded?Math.max(0,k*Math.cos(phase))*.19*run:(k===1?.19:.07);
    const x=k*(.156+crouch*.055)+lateral*.203*step;
    const z=-k*.095-forward*.28*step+(p.grounded?0:k*.135);
    const knee=[k*(.145+crouch*.052)+step*lateral*.102,hip*.535+.055+lift*.56,z*.42-.067-.212*crouch-.077*run];
    const ankle=[x,lift+.119,z];
    m.limb([k*.124,hip+.063,0],knee,.237,.181,cloth,6);
    m.limb(knee,ankle,.188,.133,plate,6);
    if(detail){
      const thigh=[k*.124,hip+.063,0];
      const leg=t=>thigh.map((v,i)=>v+(knee[i]-v)*t);
      m.limb(leg(.44),leg(.54),.229,.224,black,6);
      const pocket=leg(.36);pocket[0]+=.092*k;
      m.bevel(...pocket,.088,.155,.184,dark,6,.39);
      m.bevel(pocket[0]+k*.036,pocket[1]+.035,pocket[2],.032,.05,.177,plate,5);
      for(const j of [.3,.64]){
        const at=t=>knee.map((v,i)=>v+(ankle[i]-v)*t);
        m.limb(at(j),at(j+.079),.186-j*.04,.183-j*.04,dark,6);
      }
    }
    m.bevel(knee[0],knee[1],knee[2]-.067,.165,.174,.112,dark,5,.48);
    m.box(knee[0],knee[1]+.031,knee[2]-.126,.081,.021,.012,c,4);
    m.local(x,lift+.085,z,-k*.11,-lift*1.4,0,()=>{
      m.bevel(0,0,-.043,.176,.144,.306,dark,6,.43);
      m.bevel(0,-.058,-.043,.184,.053,.31,black,5);
      m.bevel(0,.06,0,.165,.084,.16,cloth,6);
      if(detail){
        const lace=look?.trim||edge;
        m.bevel(0,-.03,-.044,.187,.012,.315,lace,5);
        m.bevel(0,.012,-.132,.18,.089,.149,plate,5,.44);
        for(let i=0;i<3;i++)m.box(0,.063+.009*i,-.103+.023*i,.121,.011,.012,lace,6);
        m.bevel(0,.075,.007,.181,.048,.186,dark,6);
      }
    });
  }
  // Anchor the flexible neck to the animated collar and helmet separately.
  let collar,jaw;
  m.local(0,bodyY+breath*.6,0,fitting?0:show?(shirt?-.28:.35):0,-.06-crouch*.21-run*.12,roll,()=>{
    const body=shirt?asset('tee'+side+':'+shirt,a=>shirtArt(a,shirt,side)):asset('suit'+side+style+detail,a=>{
      torso(a,side,detail);harness(a,style,c,glow[side],detail);
    });
    if(crouch<.001) m.stamp(body);
    else {
      // Shorten the torso during crouching and retain a full-size helmet.
      for(let i=3;i<6;i++)m.m[i]*=1-crouch*.31;
      m.stamp(body);
    }
    collar=m.transform(0,.68,0);
  });
  const headY=p.height-.17+breath+bob*.5;
  m.local(-roll*.59,headY,-.046-forward*.067,show&&!fitting?-.32+.075*Math.sin(t*.63):0,p.pitch*.79-(show?.18:.048),roll,()=>{
    jaw=m.transform(0,-.065,.006);
    m.stamp(asset('helmet'+side+':'+(hat?'hat'+hat:style)+detail,a=>{
      helmet(a,side,detail);
      if(hat)hatArt(a,hat);else faceplate(a,style,c,glow[side],detail);
    }),p.bubble?clamp(Number(p.bubble)||1,1,2.25):1);
  });
  const id=p.gun||'pip',spec=catalog[id]||catalog.pip;
  const reloading=p.state==='reload'?Math.sin(Math.PI*p.ticks/(spec.reload||112)):0;
  const inspect=p.state==='inspect'?Math.min(1,Math.max(0,1-p.ticks/INSPECT_TICKS)):0;
  const motion=gesture(id,inspect),lift=motion.lift;
  const cuff=id==='knife'?(bladeTints[p.blade]||bladeTints[0]):skins[p.skin]||c;
  const aim=show?-1.16:-.135+motion.yaw*.64,vertical=show?.23+breath*1.6:clamp(p.pitch,-.85,.85)+reloading*.54;
  const center=show?[.088,chest-(shirt?.39:.17),-.379]:[.116,chest-.04+vertical*.28,-.428+Math.abs(vertical)*.056];
  const wrists=[];
  if(fitting){
    for(const k of [-1,1]){
      wrists.push(m.transform(.355*k,chest-.58,-.139));
      m.local(.355*k,chest-.58,-.139,0,0,0,()=>glove(m,k,cuff,0));
    }
  }else m.local(...center,aim,vertical+.12*lift+.49*motion.pitch,show?-.12:motion.roll*.72,()=>{
    if(spec.mag) emitter(m,id,skins[p.skin]||skins[0],reloading,false,detail,.93,inspect);
    else if(id==='core')core(m,t);
    else if(id==='knife') knifeArt(m,p.blade,cuff,inspect,p.state==='draw'?p.ticks/21:0);
    else m.tube(0,0,0,.071,.157,c,'y',10,5);
    for(const k of [-1,1]){
      const hand=id==='knife'?(k===1?[.012,-.038,.009]:[-.165,-.116,.096]):k===1?[.008,-.101,.039]:spec.slot===1?[-.028,-.078,-.197]:[-.043,-.091,-.032];
      wrists.push(m.transform(...hand));
      m.local(...hand,0,0,0,()=>{
        if(detail) glove(m,k,cuff,lift*.46);
        else m.bevel(0,0,0,.13,.128,.138,dark,6);
      });
    }
  });
  const arms=[];
  for(const k of [-1,1]){
    const shoulder=[.256*k,chest,-.064];
    const elbow=[.328*k,chest-.278,-(k===1?.17:.242)];
    arms.push([m.transform(...shoulder),m.transform(...elbow)]);
    if(shirt){
      m.bevel(...shoulder,.208,.211,.257,fabric[shirt],6,.55);
      m.box(.352*k,chest-.032,-.057,.025,.04,.168,glow[side],3);
      continue;
    }
    m.bevel(...shoulder,.196,.201,.248,c,5,.55);
    m.bevel(shoulder[0]+.035*k,chest+.041,-.062,.177,.126,.213,plate,5,.46);
    m.box(.38*k,chest+.044,-.054,.012,.028,.097,glow[side],3);
  }
  m.reset();
  m.limb(collar,jaw,.249,.204,dark,6);
  const ring=u=>collar.map((v,i)=>v+(jaw[i]-v)*u);
  m.limb(ring(.24),ring(.34),.258,.247,cloth,5);
  arms.forEach(([a,b],i)=>{
    const wrist=wrists[i],mid=b.map((v,k)=>v*.39+wrist[k]*.61);
    m.limb(a,b,.18,.126,shirt?fabric[shirt]:cloth,6);
    m.limb(b,wrist,.148,.094,dark,6);
    m.limb(b,mid,.167,.142,look?.designer?look.panel:plate,look?.designer?6:5);
    if(detail){
      const arm=t=>a.map((v,j)=>v+(b[j]-v)*t);
      const fore=t=>b.map((v,j)=>v+(wrist[j]-v)*t);
      m.limb(arm(.27),arm(.52),.186,.173,look?.panel||dark,6);
      m.limb(arm(.34),arm(.39),.188,.185,look?.trim||c,6);
      m.limb(arm(.73),arm(.88),.158,.154,look?.panel||plate,6);
      m.limb(fore(.32),fore(.38),.168,.165,look?.trim||edge,5);
      m.limb(fore(.46),fore(.51),.159,.156,look?.base||dark,6);
    }
    m.limb(mid,mid.map((v,k)=>v*.8+wrist[k]*.2),.147,.144,cuff,4);
  });
}

const hero=new Mesh();
export function showcase(t,team,skin,aspect,agent=0,outfit={},turn=null,frame=null) {
  const fitting=turn!==null,portrait=fitting&&aspect<.96;
  const z=frame?.z??(portrait?-2.14:fitting?-1.87:-1.74);
  // Menu preview sits in camera space, separate from all gameplay geometry.
  operator(hero.clear(),{...clothing(outfit),fitting,x:frame?.x??(portrait?0:aspect*(fitting?.46:.395)),y:frame?.y??(portrait?-.90:-1.18),z,yaw:Math.PI+(turn??(.46+.076*Math.sin(t*.52))),pitch:0,id:0,team,skin,agent,
    vx:0,vz:0,height:1.82,grounded:true,gun:team?'ion':'arc'},t,true,true);
  hero.studio=!!frame?.offset;hero.shift=frame?.offset;
  return hero;
}
