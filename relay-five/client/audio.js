import {distance,clamp} from '../shared/arena.js?v=4f409344160e';
let context,bus,level=.38;
export function enableAudio() {
  if (!window.AudioContext) return;
  if (!context) {
    context=new AudioContext();bus=context.createGain();
    bus.connect(context.destination);
  }
  context.resume().catch(()=>{});
  volume();
}
export function volume(percent) {
  if(Number.isFinite(percent))level=percent*.005;
  if (bus) bus.gain.value=document.getElementById('mute').checked?0:level;
}
function tone(start,end,life,gain,pan=0,type='sine') {
  if (!context||gain<=0) return;
  const o=context.createOscillator(), env=context.createGain(), stereo=context.createStereoPanner();
  const time=context.currentTime;
  o.type=type;o.frequency.setValueAtTime(start,time);
  o.frequency.exponentialRampToValueAtTime(end,time+life);
  env.gain.setValueAtTime(.0001,time);
  env.gain.linearRampToValueAtTime(gain,time+.005);
  env.gain.exponentialRampToValueAtTime(.0001,time+life);
  stereo.pan.value=pan;
  o.connect(env).connect(stereo).connect(bus);
  o.start();o.stop(time+life);
}
export function play(e,p) {
  let gain=.34, pan=0;
  if (e.at) {
    const d=distance(e.at,p);
    gain/=1+.16*d;
    pan=clamp(((e.at.x-p.x)*Math.cos(p.yaw)+(e.at.z-p.z)*Math.sin(p.yaw))/(d||1),-1,1);
  }
  if(e.type==='inspect'){
    const f=e.slot===3?587:e.slot===1?330:440;
    if(e.stage===0)tone(f*.28,f,.19,.061,-.15,'triangle');
    else if(e.stage===1){
      tone(f,f,.25,.062,.06);tone(f*1.5,f*1.5,.38,.024,-.09);
    }else tone(f*.82,f*.21,.14,.054,.14,'triangle');
  }
  if (e.type==='shot') {
    const f=({arc:215,ion:310,lens:125,pip:385,nova:240,zip:412,knife:685,dash:530,pulse:620,wisp:455,surge:165,comet:358,forge:172,glint:291,orbit:255})[e.id]||240;
    tone(f,58,.17,gain,pan,'triangle');tone(f*2,82,.068,gain*.26,pan,'sawtooth');
  }
  if (e.type==='step') tone(119,36,.1,gain*.64,pan,'triangle');
  if (e.type==='burst') tone(134,28,.54,gain,pan,'sawtooth');
  if (e.type==='ring'&&!document.getElementById('gentle').checked) tone(1470,1220,1.35,.038);
  if(e.type==='medal'){
    const root=[440,523.25,659.25,783.99,880][Math.min(4,e.count-1)];
    tone(root,root,.28,.081);tone(root*1.5,root*1.5,.42,.047);
  }
  if(e.type==='hit'){
    tone(700,e.head?1490:920,.09,.12);
    if(e.finish){tone(880,1320,.19,.075);tone(440,660,.22,.055,0,'triangle');}
    else if(e.head)tone(1190,1580,.12,.052);
  }
  if (e.type==='beep'||e.type==='plant') tone(820,850,.15,.18);
  if (e.type==='switch') tone(260,385,.087,.09,0,'triangle');
}
