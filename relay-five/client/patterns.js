// WebGL 2. Palette data is compiled with the shader. All players and items can
// share one draw call even if every visible surface wears a different finish.
import {palettes,families,baseWraps} from '../shared/finishes.js?v=c438df4c29fa';
const table=column=>palettes.map(p=>{
  const channels=p[column].slice(1).match(/../g).map(n=>(parseInt(n,16)/255).toFixed(4));
  return 'vec3('+channels.join(',')+')';
}).join(',\n');
const count=palettes.length;
export const coating=`
const vec3 accent[${count}]=vec3[](${table(1)});
const vec3 shadowInk[${count}]=vec3[](${table(2)});
const vec3 pigment[${count}]=vec3[](${table(3)});

float seam(float x,float r){return 1.-smoothstep(r*.53,r,abs(x));}
vec3 coat(vec2 uv,float materialId,float rim,float time){
  int index=clamp(int(materialId)-${8+baseWraps},0,${count*families.length-1});
  int family=index/${count}, swatch=index%${count};
  vec3 a=accent[swatch],b=shadowInk[swatch],c=pigment[swatch];
  float angle=.09*float(swatch);
  vec2 p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*uv*14.;
  float t=time*.51;
  float f=noise2(p*.62),g=noise2(p*1.64);
  float x=p.x,y=p.y,r=length(p),arc=atan(y,x+.0001);
  vec2 tile=fract(p)-.5;
  float shade=.0,shine=.0;
  if(family==0){ // contour lines
    float path=fract(f*6.+g*.48-t*.28);
    shade=.18+.63*f;shine=seam(path-.51,.09)+.34*seam(path-.24,.052);
  }else if(family==1){ // swept plasma
    float hot=sin(4.*y+f*6.-t*3.+x)+.68*g;
    shade=smoothstep(-.8,.4,hot);shine=smoothstep(.84,1.57,hot);
  }else if(family==2){ // koi islands
    shade=smoothstep(.44,.51,f+.25*g);
    shine=smoothstep(.69,.79,g+.28*noise2(p*3.))+.26*seam(f-.56,.03);
  }else if(family==3){ // perspective grid and moving light
    vec2 cell=abs(fract(p*vec2(.86,1.7))-.5);
    shade=.23+.64*step(.46,max(cell.x,cell.y));
    shine=seam(fract(x*.24+y*.15-t)-.5,.06)+.42*step(.48,max(cell.x,cell.y));
  }else if(family==4){ // five-pointed stars
    float theta=atan(tile.y,tile.x+.0001);
    float size=.22+.12*hash(floor(p));
    shade=.4*f;shine=1.-smoothstep(size-.04,size,length(tile)*(1.+.39*cos(theta*5.+t)));
  }else if(family==5){ // overlapping feathers
    vec2 q=vec2(fract(x+.5*floor(y))-.5,fract(y)-.32);
    float d=length(q*vec2(1.1,.81));
    shade=.5+.48*cos(d*16.);shine=seam(d-.28,.064)+seam(d-.08,.047);
  }else if(family==6){ // geode veins
    float v=sin(x*1.2+y*3.+5.2*f+2.*g);
    shade=.45+.49*v;shine=seam(v-.52,.24)+.41*seam(v-.84,.07);
  }else if(family==7){ // rotation about an inset hub
    float v=arc*8.+r*4.-3.*t;
    shade=.55+.45*cos(v);shine=smoothstep(.73,.99,sin(v+r*4.));
  }else if(family==8){ // woven diamonds
    float d=abs(tile.x)+abs(tile.y);
    shade=step(.46,d);shine=seam(d-.27,.06)+seam(d-.68,.03);
  }else if(family==9){ // comic print
    shade=smoothstep(.32,.79,f);
    shine=step(length(fract(p*2.4)-.5),.12+f*.32);
  }else if(family==10){ // fractured crystal
    float d=1.,second=1.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 cell=vec2(float(i),float(j)),key=cell+floor(p);
      float q=length(cell+vec2(hash(key),hash(key+11.))-.5-tile);
      second=min(second,max(q,d));d=min(d,q);
    }
    shade=.14+.78*d;shine=seam(second-d,.052);
  }else if(family==11){ // rain
    float speed=hash(vec2(floor(x*4.),1.));
    float tail=fract(.46*y+t*(1.+speed)+speed*17.);
    shine=pow(tail,6.)*seam(fract(x*4.)-.5,.31);
    shade=.23+.77*tail*speed;
  }else if(family==12){ // nested chevrons
    float v=fract(abs(y)*.92-x*.85+t*.45);
    shade=step(.44,v);shine=seam(v-.23,.105);
  }else if(family==13){ // concentric ripples
    float v=fract(1.53*r+g*.29-t);
    shade=v;shine=seam(v-.52,.095);
  }else if(family==14){ // micro mosaic
    float cell=hash(floor(p*3.6));
    shade=step(.41,cell);shine=step(.81,cell);
  }else if(family==15){ // tapered stripes
    float v=sin(x*6.+y+4.*f);
    shade=smoothstep(.05,.2,v+g*.73);shine=seam(v+g*.73-.21,.18);
  }else if(family==16){ // iridescent facets
    float split=step(tile.x,tile.y);
    float facet=hash(floor(p)+split*6.);
    shade=facet;shine=.45+.42*sin(6.*facet+rim*4.+t);
  }else if(family==17){ // traces and terminals
    float d=abs(tile.x)+.5*abs(tile.y);
    shade=.21+.74*step(d,.41);
    shine=seam(d-.39,.035)+step(length(tile),.12)+seam(tile.x,.017)*step(.0,tile.y);
  }else if(family==18){ // sand ridges
    float v=fract(y*1.63+.65*sin(x+f*3.));
    shade=.11+.83*v;shine=seam(v-.93,.06);
  }else if(family==19){ // stellar dust
    shade=smoothstep(.2,.91,f+g*.42);
    shine=step(.965,hash(floor(p*10.)))+.41*seam(g-.8,.16);
  }else if(family==20){ // dispersion
    float v=fract(x*.45+y*.73+t*.3);
    shade=.5+.48*sin(6.28*v);shine=seam(v-.24,.17)+.47*seam(v-.58,.08);
  }else if(family==21){ // layered fish scales
    float d=length(vec2(fract(x+floor(y)*.5)-.5,fract(y)*.74));
    shade=.5+.5*sin(12.*d);shine=seam(d-.46,.049);
  }else if(family==22){ // twin signal waves
    float signal=sin(x*4.+t*2.)*.28;
    shade=step(signal,tile.y);shine=seam(tile.y-signal,.06)+.44*seam(tile.y+signal,.04);
  }else if(family==23){ // six-petal flowers
    float h=cos(6.*atan(tile.y,tile.x+.0001)+t);
    shade=step(length(tile),.31+.119*h);
    shine=step(length(tile),.12)+.54*seam(length(tile)-.31-.119*h,.035);
  }else if(family==24){
    float u=length(tile)+.17*sin(8.*atan(tile.y,tile.x+.001)+t);
    shade=.22+.7*f;shine=seam(u-.28,.04)+.3*seam(u-.17,.02);
  }else if(family==25){
    float u=noise2(p+vec2(t*.41,g))+.42*f;
    shade=smoothstep(.26,.82,u);shine=seam(u-.62,.115);
  }else if(family==26){
    vec2 q=abs(fract(p*1.4)-.5);float d=max(q.y,abs(dot(q,vec2(.866,.5))));
    shade=.34+.52*cos(floor(d*16.)+floor(x));shine=seam(d-.35,.042);
  }else if(family==27){
    float beat=sin(tile.x*32.)*exp(-14.*abs(tile.x))*.8;
    shade=.15+.42*step(tile.y,beat);shine=seam(tile.y-beat,.061)*(.65+.35*cos(x*3.-t*6.));
  }else if(family==28){
    float rays=pow(abs(cos(arc*7.+t)),6.);
    shade=.18+.55*rays;shine=seam(r-.49-rays*.77,.11)+.7*exp(-3.*r);
  }else if(family==29){
    float s=sin(x*2.+t)+f*4.+y*4.;
    shade=.15+.23*mod(floor(s),4.);shine=seam(fract(s)-.5,.064);
  }else if(family==30){
    vec2 q=tile+.04;float d=length(q);
    shade=.22+.4*g;shine=(1.-smoothstep(.29,.31,d))*smoothstep(.25,.28,length(q-vec2(.123,.075)));
    shine+=seam(length(q-.16)-.052,.031);
  }else if(family==31){
    float d=length(tile);shade=.38+.31*sin(d*22.+t);shine=seam(d-.32,.038)+.5*seam(d-.16,.044);
  }else if(family==32){
    float check=mod(floor(x)+floor(y),2.);
    shade=abs(check-step(.19,tile.x+tile.y));shine=seam(abs(tile.y-tile.x)-.15,.055);
  }else if(family==33){
    float bars=min(abs(fract(x+y)-.5),abs(fract(x-y)-.5));
    shade=.36+.48*cos(x*6.+y*6.);shine=seam(bars,.064);
  }else if(family==34){
    float v=fract(x*1.87+abs(tile.y)*.92+t);
    shade=step(v,.59);shine=seam(v-.74,.081);
  }else if(family==35){
    float q=y-sin(x*3.+t)*.48;
    shade=.28+.29*cos(4.*q);shine=seam(fract(q*1.5)-.6,.074);
  }else if(family==36){
    float d=length(p*.68);shade=.9*step(.73,d);shine=seam(d-.74,.061)+.48*seam(d-.91,.028);
  }else if(family==37){
    float v=sin(y*8.+5.*f-t+x);shade=.5+.45*v;shine=seam(v-.87,.096);
  }else if(family==38){
    float v=fract(y+abs(tile.x)*.96);
    shade=step(.39,v);shine=seam(v-.31,.073);
  }else if(family==39){
    float v=fract(arc*3.82+t*.34);
    shade=.45+.39*cos(6.28*v);shine=seam(v-.69,.087);
  }else if(family==40){
    float d=length(tile);
    shade=.15+.67*hash(floor(p));shine=seam(d,.089)+.67*seam(tile.x-tile.y,.014);
  }else if(family==41){
    float h=sin(g*7.+t+x)+cos(f*7.-t);
    shade=smoothstep(-1.,.9,h);shine=.93*seam(h-.36,.44);
  }else if(family==42){
    float v=abs(tile.y+sin(f*7.+x*2.)*.23);
    shade=.22+.54*f;shine=seam(v,.05)+.38*exp(-6.*v);
  }else{
    float twist=atan(tile.y,tile.x+.001)*6.+length(tile)*12.-t;
    shade=step(0.,sin(twist));shine=seam(cos(twist)-.4,.18);
  }
  return mix(mix(b,c,clamp(shade,0.,1.)),a,clamp(shine,0.,1.))+.15*rim*a;
}
`;
