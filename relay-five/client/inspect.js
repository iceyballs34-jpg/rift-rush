// Normalized tracks keep all choreography on the authoritative action clock.
// Each frame gets its own timing, banking direction, reach and crest geometry.
// Columns: family, beat advance, wrist bank, rise, crest points, light.
export const frames={
  mote:  ['pistol',-.011,-.63, .18,7,'#47ffcc'],
  iris:  ['pistol', .037, .78,-.23,5,'#f073fe'],
  bolt:  ['rapid', -.054, .88, .2,5,'#ffb342'],
  kite:  ['rapid', -.028,-.92,-.15,7,'#c9fffd'],
  lumen: ['rapid', .051, .71, .23,6,'#faff71'],
  solar: ['long',  -.022,-.83, .28,8,'#ff8647'],
  onyx:  ['long',   .056, .76, .21,7,'#969aff'],
  quartz:['long',   .012,-.71,-.13,4,'#ff9feb'],
  flare: ['long',  -.043, .87, .1,5,'#fc4855'],
  prism: ['lens',   .014,-.67,-.17,7,'#b1aaff'],
  novaX: ['lens',  -.036, .59, .12,8,'#e572ff'],
  ray:   ['lens',   .046, .84,-.18,6,'#46ffee'],
  pip:   ['pistol', .024, .68, .14,4,'#61fcff'],
  dash:  ['pistol', .056,-.95, .27,3,'#93ff81'],
  pulse: ['pistol',-.025, .94,-.14,6,'#de8dff'],
  nova:  ['pistol',-.049,-.7,  .21,5,'#ffb65a'],
  zip:   ['rapid',  .045,-.72, .19,4,'#69c8ff'],
  wisp:  ['rapid',  .007, .91, .31,6,'#91fff9'],
  surge: ['rapid', -.028, .66,-.16,3,'#e8fc69'],
  comet: ['long',   .019, .64, .21,5,'#55ffb6'],
  arc:   ['long',  -.005, .86, .12,3,'#6be5ff'],
  ion:   ['long',   .042,-.8,  .26,6,'#dd8dff'],
  forge: ['long',  -.053,-.69,-.14,4,'#ff9144'],
  glint: ['lens',   .032, .64,-.12,4,'#80fffa'],
  orbit: ['lens',  -.019,-.75, .13,5,'#fa87cf'],
  lens:  ['lens',  -.047, .71, .16,6,'#ffc577']
};
const utility={
  frag:['capsule',.04,.85,.14],flash:['capsule',-.012,-.88,.22],
  smoke:['capsule',-.035,.62,-.16],fire:['capsule',.025,-.69,-.13],
  core:['capsule',-.057,.47,.08]
};
const pi=Math.PI,tau=2*pi;
export function ramp(t,a,b){
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}
export const envelope=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d);
export function gesture(id,u,style='cinematic'){
  const [family,offset,bank,rise]=frames[id]||utility[id]||['capsule',0,.68,.19];
  const steady=style==='calm',spin=style==='spin';
  const t=u+offset*Math.sin(pi*u);
  const pistol=family==='pistol',long=family==='long',rapid=family==='rapid',lens=family==='lens';
  const strength=steady?.23:1;
  const lift=envelope(t,0,lens?.26:.21,.795,1);
  const wind=envelope(t,0,.065,.066,.16)*strength;
  const show=envelope(t,.12,.28,.39,.57);
  const reverse=envelope(t,.34,.56,.65,.81);
  const catchBeat=envelope(t,.65,.775,.81,.94);
  const flip=spin?tau*ramp(t,.29,.685):0;
  const pulse=Math.sin(tau*t)*lift;
  // A diagonal draw, two contrasting reads, then a short catch before lowering.
  let yaw=-1.23*lift,pitch=0,roll=bank*(.52*show-.87*reverse+.29*catchBeat);
  let x=0,y=0,z=0;
  if(pistol){
    yaw+=-.34*show+.45*reverse;
    pitch=.46*show-.39*reverse+.1*catchBeat;
    roll+=bank*.44*catchBeat;
    x=-.083*pulse; y=.048*reverse; z=.092*show;
  }else if(rapid){
    yaw+=-.35*show+.49*reverse-.27*catchBeat;
    pitch=-.14*show+.41*reverse-.24*catchBeat;
    x=.056*pulse; y=.061*show; z=.081*reverse;
  }else if(long){
    yaw+=-.24*show+.32*reverse-.2*catchBeat;
    pitch=.22*show-.25*reverse+.12*catchBeat;
    x=-.049*pulse; y=.043*reverse; z=.085*show;
  }else if(lens){
    yaw+=.39*show-.18*reverse;
    pitch=-.21*show+.25*reverse;
    x=.039*pulse; y=-.033*show; z=.063*reverse;
  }else{
    yaw+=.42*reverse;pitch=.48*show-.36*reverse;roll+=.52*reverse;
    y=.07*show;x=-.03*pulse;
  }
  const sweep=spin?envelope(t,.24,.41,.57,.75):0;
  return {
    lift, x:x*strength+.034*wind, y:y*strength-.046*wind+.046*sweep,z:z*strength-.137*sweep,
    yaw:-1.23*lift+(yaw+1.23*lift)*strength+.19*wind,
    pitch:strength*(pitch+rise*pulse)-.21*wind,
    roll:strength*roll+flip-.33*wind,
    flex:strength*(.72*reverse+.28*show+.33*catchBeat),
    release:sweep
  };
}
// Independent pivots and timing for every blade silhouette. Ring models pivot
// at the knuckle, split wings keep one handle indexed to the gripping hand.
// Columns: first catch, second launch, direction, return, twist, reach.
const bladeTracks=[
  [.31,.59, 1,-1,.46,.12],[.27,.58,-1, 1,.36,.17],
  [.33,.62,-1,-1,.28,.18],[.29,.56, 1, 1,.54,.12],
  [.38,.67,-1, 1,.61,.15],[.26,.54, 1,-1,.33,.18],
  [.35,.64, 1,-1,.5,.2], [.24,.61,-1,-1,.56,.1],
  [.39,.52, 1, 1,.4,.13], [.29,.67,-1, 1,.33,.17],
  [.35,.59,-1,-1,.58,.16],[.26,.57, 1,-1,.42,.19]
];
// Four gestures for each of the five close-range collections.
for(let i=0;i<20;i++)bladeTracks.push([.24+.026*(i%6),.54+.031*(i%5),i%3?1:-1,i%2?-1:1,.28+.019*i,.125+.012*(i%7)]);
export function bladeGesture(id,u,style='cinematic',draw=0){
  const [catchAt,launch,dir,back,twist,reach]=bladeTracks[id]||bladeTracks[0];
  const calm=style==='calm',wild=style==='spin';
  const ring=id===1||id===6,wing=id===2||id===5;
  const lift=envelope(u,0,.21,.79,1),first=ramp(u,.035,catchAt);
  const second=ramp(u,launch,.942),extra=wild?ramp(u,catchAt,launch):0;
  const arc1=Math.sin(pi*first),arc2=Math.sin(pi*second),arc3=Math.sin(pi*extra);
  const flourish=calm?0:arc1+arc2+arc3;
  const display=envelope(u,catchAt-.08,catchAt+.055,launch-.04,launch+.103);
  const rebound=envelope(u,.76,.89,.9,1);
  const open=Math.sin(pi*draw);
  // Pass the sleeve quickly and hold the inverted silhouette for a beat.
  // The derivative remains positive throughout the turn.
  const flick=v=>v+(ring?.139:wing?.103:.06)*Math.sin(tau*v);
  const spin=calm?0:tau*(dir*(flick(first)+flick(extra)+draw)+back*flick(second));
  const turn=calm?.11:twist;
  return {
    lift,ring,wing,display,spin:!wild&&id>=20&&!calm?
      dir*(id<24?1.28:1.82)*(arc1-.83*arc2)+tau*dir*draw:spin,flourish,
    flex:calm?0:Math.min(1,flourish*.9+.24*display),
    fan:calm?.27*display:2.81*(arc1**2+arc2**2+.67*arc3**2+open**2)+.38*display,
    slide:ring&&!calm?.118*(envelope(u,0,.086,.91,1)+open):0,
    tilt:turn*(display-.84*rebound),bank:turn*dir*(arc1-arc2),
    x:dir*(reach*.49*(arc2-arc1)-.048*display)*(calm?.28:1),
    y:flourish*(ring?.153:.109)-.026*rebound,
    z:-flourish*reach+.051*display,
    phase:tau*(u+draw+(calm?0:dir*.105*Math.sin(tau*u))),
    tail:second>0?back:dir
  };
}
