// WebGL 2. Palette data is compiled with the shader. All players and items can
// share one draw call even if every visible surface wears a different finish.
import {palettes,families,baseWraps} from '../shared/finishes.js?v=0e7a5606546f';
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
  }else{ // six-petal flowers
    float h=cos(6.*atan(tile.y,tile.x+.0001)+t);
    shade=step(length(tile),.31+.119*h);
    shine=step(length(tile),.12)+.54*seam(length(tile)-.31-.119*h,.035);
  }
  return mix(mix(b,c,clamp(shade,0.,1.)),a,clamp(shine,0.,1.))+.15*rim*a;
}
`;
