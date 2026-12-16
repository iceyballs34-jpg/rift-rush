import {skyEffects} from './skies.js?v=4f409344160e';
import {coating} from './patterns.js?v=4f409344160e';
import {walls} from '../shared/arena.js?v=4f409344160e';
// One directional depth map, simple procedural materials, atmospheric sky and fog.
const textureNoise=`
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p) {
  vec2 a=floor(p),b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
             mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}`;
const projection=`
vec3 sunSpace(vec3 p) {
  return vec3((p.xz-p.y*vec2(.64,.42))/38., .80-p.y/24.);
}`;
const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float kind;
uniform mat3 camera;
uniform vec3 eye;
uniform vec2 scale,modelShift;
uniform highp int pass;
out vec3 p,smoothNormal,tint;
flat out float material;
${projection}
void main(){
  p=position;smoothNormal=normal;tint=color;material=kind;
  if(pass==0){gl_Position=vec4(sunSpace(position),1);return;}
  vec3 v=pass==2?position:camera*(position-eye);
  float d=-v.z;
  gl_Position=vec4(v.xy*scale,1.0004*d-.05001,d);
  if(pass==2)gl_Position.xy+=modelShift*d;
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 p,smoothNormal,tint;
flat in float material;
uniform vec3 eye;
uniform highp int pass;
uniform float theme,daylight;
uniform highp sampler2DShadow shadows;
uniform float clock,flourish,energy;
out vec4 col;
${projection}
${textureNoise}
${coating}
uniform highp sampler2D floorLight;
float shade(vec3 n){
  vec3 uv=sunSpace(p+n*.022)*.5+.5;
  if(any(lessThan(uv,vec3(0.)))||any(greaterThan(uv,vec3(1.))))return 1.;
  float a=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
    a+=texture(shadows,uv+vec3(float(i)/2048.,float(j)/2048.,-.00042));
  return a/9.;
}
void main(){
  if(pass==0){col=vec4(1.);return;}
  vec3 n=normalize(smoothNormal);
  vec3 light=normalize(vec3(.64,1.,.42));
  vec3 dir=normalize((pass==2?vec3(0.):eye)-p);
  float exposure=pass==2?1.:shade(n);
  float key=max(0.,dot(light,n))*exposure;
  float rim=1.-clamp(abs(dot(n,dir)),0.,1.);
  vec3 base=tint;
  if(material>=24.) base=coat(tint.xy,material,rim,clock);
  else if(material>=10. && material<=23.) {
    vec2 uv=tint.xy*18.;
    float wave=sin(1.8*uv.x+1.3*uv.y+1.4*sin(2.4*uv.y));
    float marble=noise2(uv*.8)+.33*noise2(uv*3.3);
    float vein=1.-smoothstep(.04,.17,abs(wave-.45));
    if(material==10.) {
      base=mix(vec3(.09,.025,.32),vec3(.68,.15,1.),smoothstep(.35,.9,marble));
      base+=vein*vec3(.22,.54,.95)+step(.989,hash(floor(uv*12.)));
    } else if(material==11.) {
      base=mix(vec3(.58,.024,.054),vec3(1.,.61,.09),.48+wave*.51);
      base+=vein*vec3(.91,.77,.04);
    } else if(material==12.) {
      float path=abs(fract(uv.x+floor(uv.y*2.)*.32)-.5);
      base=mix(vec3(.012,.21,.24),vec3(.1,1.,.76),step(path,.115));
      base+=.22*step(.72,marble);
    } else if(material==13.) {
      base=mix(vec3(.4,.017,.47),vec3(1.,.24,.71),step(.42,fract(uv.x+uv.y)));
      base+=vec3(.37,.54,.65)*step(.91,fract(uv.x+uv.y));
    } else if(material==14.) {
      base=mix(vec3(.14,.32,.63),vec3(.87,1.,1.),step(.36,hash(floor(uv*1.4))));
    } else if(material==15.) {
      base=mix(vec3(.67,.25,.02),vec3(1.,.84,.32),.5+wave*.48);
      base+=vec3(.36,.26,.13)*step(.83,marble);
    } else if(material==16.) {
      float a=uv.x*.85+wave+3.8*rim+clock*.51;
      base=.52+.48*cos(a+vec3(.2,2.35,4.3));
      base+=vec3(.34)*smoothstep(.78,.93,sin(uv.y*15.+uv.x*4.));
    } else if(material==17.) {
      vec2 q=uv*vec2(4.,6.);
      float scan=hash(floor(q+vec2(floor(clock*2.1)*.04,0.)));
      base=mix(vec3(.051,.105,.069),vec3(.61,1.,.14),step(.76,scan));
      base*=.67+.33*step(.12,fract(q.y));
      base+=.26*vec3(.4,.92,.08)*step(.92,fract(q.x*.32-clock*.24));
    } else if(material==18.) {
      vec2 q=fract(uv*.38)-.5;
      float moon=1.-smoothstep(.24,.25,length(q));
      float shade=step(.205,length(q-vec2(.091,.05)));
      base=mix(vec3(.11,.012,.054),vec3(.82,.012,.12),marble*.82);
      base+=vec3(.86,.36,.26)*moon*shade;
      base+=vec3(.42,.02,.07)*smoothstep(.88,1.,wave);
    } else if(material==19.) {
      float crack=abs(fract(uv.x*.72+marble+uv.y)-.5);
      base=mix(vec3(.008,.028,.084),vec3(.068,.31,.49),marble);
      base+=(1.-smoothstep(.01,.038,crack))*vec3(.39,.81,1.);
      base+=pow(rim,3.)*vec3(.13,.45,.52);
    } else if(material==20.) {
      float bolt=abs(fract(uv.y*.73+.34*uv.x+marble*.95)-.5);
      base=mix(vec3(.17,.013,.41),vec3(.57,.17,.91),marble);
      base+=vec3(.61,.66,1.)*exp(-21.*bolt)*(.91+.27*sin(clock*3.+uv.x));
    } else if(material==21.) {
      vec2 q=uv*1.78;
      q.x+=.5*mod(floor(q.y),2.);
      q=fract(q)-.5;
      float star=pow(abs(q.x),.57)+pow(abs(q.y),.57);
      base=mix(vec3(.046,.036,.076),vec3(1.,.97,.84),1.-smoothstep(.47,.52,star));
      base+=vec3(.19,.1,.2)*marble*marble;
    } else if(material==22.) {
      vec2 r=vec2(1.,1.732);
      vec2 q=uv*1.7;
      vec2 a=mod(q,r)-r*.5,b=mod(q+r*.5,r)-r*.5;
      vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
      float border=max(h.x,dot(h,vec2(.5,.866)));
      base=mix(vec3(.22,.05,.01),vec3(1.,.62,.006),marble);
      base*=1.-.89*smoothstep(.405,.45,border);
    } else {
      float ripple=.5+.5*sin(uv.y*5.+wave*3.+clock*.95+uv.x);
      base=mix(vec3(.021,.14,.78),vec3(.015,1.,.76),ripple);
      base+=vec3(.42,.91,.85)*pow(ripple,13.);
    }
  }
  vec2 tile=abs(n.y)>.5?p.xz:vec2(dot(p.xz,vec2(1.)),p.y);
  float gloss=max(0.,dot(n,normalize(dir+light)));
  float occlusion=1.;
  if(material==1.||material==2.){
    bool floorFace=material==1.;
    bool bazaar=theme==1.||theme==3.;
    vec2 cell=bazaar?(floorFace?vec2(1.25,.86):vec2(1.6,.65)):vec2(3.,2.4);
    vec2 t=tile/cell;
    if(bazaar) t.x+=.5*mod(floor(t.y),2.);
    float aa=max(.001,length(fwidth(t)));
    vec2 grid=abs(fract(t)-.5);
    float seam=1.-smoothstep(.002,.006+aa,.5-max(grid.x,grid.y));
    float grain=noise2(tile*1.8)*.62+noise2(tile*8.1)*.23+noise2(tile*26.)*.15;
    float fleck=hash(floor(tile*120.));
    base*=.90+.16*grain+.073*(fleck-.5)-.067*hash(floor(t))-.2*seam*min(1.,.009/aa);
    if(floorFace) {
      occlusion=texture(floorLight,p.xz/60.+.5).r;
      float wear=noise2(tile*.37+grain*.47);
      base*=.85+.19*wear;
      if(theme==2.) base+=vec3(.1,.11,.14)*smoothstep(.54,.79,wear);
      if(theme==0.) {
        float track=abs(abs(p.x)-1.52-.29*sin(.37*p.y+.24*p.z));
        base*=1.-.12*(1.-smoothstep(.09,.24,track))*(.3+.7*grain);
      }
    } else {
      float stain=noise2(vec2(tile.x*6.,p.y*.66));
      base*=.60+.40*smoothstep(-.35,1.3,p.y-.4*stain);
      base*=1.-.15*stain*stain;
    }
  }
  vec3 ambient=mix(vec3(.39,.47,.59),vec3(.63,.72,.82),n.y*.5+.5);
  vec3 lit=base*(ambient+key*vec3(.67,.57,.44))*occlusion;
  if(material==1.) lit+=vec3(.11,.12,.14)*pow(rim,4.)*exposure;
  if(pass==2){
    // Broad camera-relative softbox, warm upper key and cool edge fill.
    float mainLight=max(0.,dot(n,normalize(vec3(-.46,.85,.56))));
    lit=base*(vec3(.46,.55,.73)+vec3(.76,.73,.65)*mainLight+.10*n.y);
    lit+=vec3(.21,.24,.31)*pow(rim,3.)+vec3(.16,.11,.065)*max(0.,-n.z)*max(0.,n.x);
  }
  if(material==4.||material==5.||material>=10.){
    vec3 reflected=reflect(-dir,n);
    float band=smoothstep(.4,.57,reflected.y)-smoothstep(.63,.8,reflected.y);
    float spec=pow(gloss,28.)*.31+pow(gloss,112.)*.35;
    lit+=vec3(.8,.91,1.)*(spec+.115*band+.13*pow(rim,3.))*(pass==2?1.:exposure*.78+.22);
    if(material==4.){
      float stripe=smoothstep(.69,.76,fract((tile.x+tile.y*.72)*23.));
      lit*=1.-.16*stripe;
      lit+=.09*base+.10*pow(rim,2.);
    }
  }
  if(material==6.){
    // Soft woven highlights on cloth instead of a noisy glitter at distance.
    vec2 thread=tile*224.;
    float fade=1.-smoothstep(.5,2.,length(fwidth(thread)));
    float weave=sin(3.14159*thread.x)*sin(3.14159*thread.y);
    lit*=.968+fade*(.034*weave+.032*(hash(floor(thread))-.5));
    lit+=vec3(.09,.102,.135)*pow(rim,3.5)*(.38+.62*exposure);
  }
  if(material==7.) {
    vec3 refl=reflect(-dir,n);
    float haze=smoothstep(-.19,.58,refl.y);
    float horizon=smoothstep(.02,.065,refl.y)-smoothstep(.07,.12,refl.y);
    float glint=smoothstep(.74,.78,abs(refl.x+.13*refl.y));
    float softbox=pow(max(0.,dot(refl,normalize(vec3(-.36,.42,.79)))),16.);
    float skyline=sin(floor(refl.x*24.)*4.25)*.055;
    float window=smoothstep(.04+skyline,.06+skyline,refl.y);
    lit=base*(.17+.27*window+.92*haze)+vec3(.42,.57,.74)*softbox+vec3(.23,.39,.57)*pow(rim,2.)+
        vec3(.72,.89,1.)*(.4*horizon+glint*.31+.63*pow(gloss,17.)+.18*haze);
  }
  if(material==3.)lit=tint*1.21;
  // A moving highlight sweeps across coated plates during an inspection.
  if(pass==2&&flourish>0.&&energy>0.&&(material>=10.||material==4.||material==5.)){
    float sweep=exp(-34.*abs(p.x+p.y*.44-.91*sin(flourish*8.2-1.2)));
    float fade=smoothstep(0.,.16,flourish)*(1.-smoothstep(.81,1.,flourish));
    vec3 rainbow=.63+.37*cos(vec3(0.,2.2,4.2)+clock*2.+p.y*16.);
    lit+=vec3(.19,.21,.29)*fade*energy*pow(rim,2.5);
    lit+=energy*fade*(sweep*rainbow*.79+rainbow*pow(rim,3.)*.33);
  }
  if(pass!=2){
    float fog=1.-exp(-.000195*dot(eye-p,eye-p));
    if(theme==1.) lit*=vec3(1.07,.98,.88);
    if(theme==2.) lit*=vec3(.84,.92,1.08);
    if(theme==3.){
      lit*=vec3(1.13,.92,.87);
      if(material==1.)lit+=vec3(.28,.09,.032)*pow(rim,2.)*noise2(p.xz*vec2(2.,.29));
    }
    if(theme==5.){
      if(material==9.) lit+=vec3(.28,.058,.45)*(.6+.4*cos(p.y*40.+clock*4.));
      if(material==1.)lit+=mix(vec3(.48,.025,.37),vec3(.01,.42,.54),smoothstep(-2.,2.,p.x+p.z))*
        (.15+pow(rim,2.5))*(.5+noise2(p.xz*vec2(2.1,.28)));
    }
    if(theme==4.){
      vec2 q=p.xz+p.y*.35;
      float ripple=sin(q.x*1.27+clock)+cos(q.y*1.23-clock*.63)+sin(q.y*2.2+q.x+clock*.39);
      if(material==9.)lit=tint*(.97+.34*sin(p.y*4.+clock))+vec3(.015,.34,.44)*pow(rim,2.);
      else if(material==1.||material==2.)lit+=vec3(.08,.34,.43)*exp(-5.*abs(ripple))*(.59+.41*n.y);
      lit=mix(lit*vec3(.77,1.,1.09),vec3(.034,.39,.54),min(1.,fog*1.52));
    }else if(daylight<.5){
      if(material!=3.) lit*=mix(vec3(.74,.76,.97),vec3(.86,.78,1.08),key);
      lit=mix(lit,vec3(.23,.20,.42),fog);
    } else lit=mix(lit,theme==1.?vec3(1.,.72,.46):theme==2.?vec3(.5,.72,.91):vec3(.77,.851,.86),fog);
  }
  col=vec4(max(vec3(0.),(lit-.41)*1.057+.41),1.);
}`;
const skyVertex=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(uv,.99999,1.);
}`;
const skyFragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform float theme,daylight,clock,studio;
uniform mat3 camera;
uniform vec2 scale;
out vec4 col;
${textureNoise}
// An all-sky stereographic projection keeps the star field fixed in the
// world. Multi-frequency dust clouds follow a slanted galactic plane.
float stars(vec2 p,float density){
  vec2 cell=floor(p);
  float b=hash(cell);
  vec2 offset=vec2(hash(cell+3.1),hash(cell-4.72))*.7+.15;
  vec2 r=fract(p)-offset;
  float radius=.025+.055*hash(cell+3.7);
  float disc=exp(-dot(r,r)/(radius*radius));
  return step(1.-density,b)*(disc+.11*exp(-dot(r,r)*23.));
}
// Project a lit sphere and a tilted annulus onto the celestial dome.
vec3 orbit(vec3 sky,vec3 ray){
  vec3 center=normalize(vec3(-.39,.412,-.87));
  float front=dot(center,ray);
  if(front<.9)return sky;
  vec3 right=normalize(cross(center,vec3(0.,1.,0.))),up=cross(right,center);
  vec2 p=vec2(dot(right,ray),dot(up,ray))/.132;
  p=mat2(.941,-.338,.338,.941)*p;
  float r=length(p),ring=length(vec2(p.x,p.y*4.3));
  vec3 tint=theme==2.?vec3(.18,.91,.95):theme==1.?vec3(1.,.49,.27):vec3(.61,.47,1.);
  vec3 halo=vec3(.44,.71,1.);
  sky+=tint*.31*exp(-3.7*abs(r-1.));
  if(r<1.){
    float z=sqrt(max(0.,1.-r*r));
    vec3 normal=vec3(p,z);
    float f=noise2(p*vec2(2.,10.)+.07*clock);
    float belt=.5+.5*sin(29.*p.y+4.*f+.9*z);
    float day=smoothstep(-.19,.79,dot(normal,normalize(vec3(-.8,.43,.09))));
    vec3 planet=vec3(.064,.052,.174)+tint*day*(.36+.43*f+.19*belt);
    planet+=mix(halo,vec3(.96,.89,1.),day)*pow(1.-z,2.48);
    sky=mix(sky,planet,1.-smoothstep(.978,1.,r));
  }
  if((p.y<.0||r>1.)&&ring>1.15&&ring<2.14){
    float bands=.35+.23*sin(ring*66.)+.13*sin(ring*143.);
    float opacity=(.37+bands)*(1.-smoothstep(1.8,2.14,ring))*smoothstep(1.15,1.34,ring);
    opacity*=smoothstep(.021,.046,abs(ring-1.66));
    sky=mix(sky,tint*.79+halo*.44,opacity);
  }
  return sky;
}
vec3 galaxy(vec3 d) {
  vec2 p=d.xz/(1.05+max(-.1,d.y));
  vec3 sky=mix(vec3(.24,.135,.365),vec3(.014,.021,.097),smoothstep(.0,.57,d.y));
  vec2 uv=vec2(p.x-p.y*.74,p.y+p.x*.74)*5.7;
  float n=noise2(uv)*.5+noise2(uv*2.08)*.27+noise2(uv*4.4)*.14+
          noise2(uv*9.6)*.06+noise2(uv*24.)*.03;
  float plane=dot(d,normalize(vec3(.18,.87,.46)))+.13*(n-.5);
  float band=exp(-abs(plane)*6.2);
  float core=pow(max(0.,dot(d,normalize(vec3(-.32,.52,-.91)))),7.);
  float lane=abs(plane+(noise2(uv*2.6)-.5)*.09);
  float dust=.34+.66*smoothstep(.003,.048,lane);
  float wisps=smoothstep(.14,.93,n+.15*noise2(uv*54.));
  vec3 nebula=mix(vec3(.11,.37,.85),vec3(.66,.21,.83),smoothstep(.34,.75,n));
  sky+=nebula*(band*wisps*1.3+smoothstep(.44,.74,n)*.2);
  sky+=vec3(1.,.72,.52)*band*core*wisps*dust*1.78;
  sky*=mix(1.,dust,.58*band);
  float sparks=stars(p*107.,.19)*.91+stars(p*263.,.33)*.66+stars(p*52.,.055)*1.45;
  vec3 light=mix(vec3(.57,.78,1.),vec3(1.,.88,.72),noise2(uv*6.));
  sky+=light*(sparks+band*dust*wisps*pow(hash(floor(p*910.)),11.)*1.5);
  // A faint meteor crosses the sky in world space, well above the arena.
  float progress=fract(clock/11.);
  vec2 pos=p-vec2(-.47+progress*3.6,-.51-progress*1.25);
  float streak=exp(-abs(pos.y+.347*pos.x)*1150.)*exp(-abs(pos.x)*19.)*step(pos.x,0.);
  sky+=vec3(.64,.91,1.)*streak*smoothstep(.23,.4,d.y);
  return orbit(sky+vec3(.11,.085,.13)*exp(-7.*abs(d.y)),d);
}
${skyEffects}
void main(){
  vec3 d=normalize(transpose(camera)*vec3(uv/scale,-1.));
  if(studio>.5){
    vec2 q=uv-vec2(studio>1.5?0.:.45,studio>1.5?.64:.18);
    float glow=exp(-dot(q*vec2(1.91,1.62),q*vec2(1.91,1.62)));
    vec3 field=vec3(.029,.047,.113)+glow*vec3(.148,.18,.276);
    field+=.28*stars(uv*vec2(47.,33.),.094);
    float line=abs(length(q*vec2(1.65,1.))-.49);
    field+=vec3(.062,.078,.12)*exp(-220.*line);
    col=vec4(field,1.);return;
  }
  if(lookId>.5){
    col=vec4(customSky(d,int(lookId)-1),1.);return;
  }
  if(theme==4.){
    vec2 q=d.xz/(.31+max(.03,d.y));
    float beam=noise2(q*vec2(4.,.81)+clock*.13);
    vec3 water=mix(vec3(.012,.106,.26),vec3(.046,.72,.86),smoothstep(-.11,.89,d.y));
    water+=vec3(.34,.74,.84)*(.31+.49*d.y)*pow(beam,3.);
    water+=vec3(.27,.62,.61)*pow(max(d.y,0.),4.)*noise2(q*22.+clock*.46);
    col=vec4(water*(.84+daylight*.19),1.);return;
  }
  if(daylight<.5){
    vec3 night=galaxy(d);
    if(theme==3.)night+=vec3(.48,.105,.086)*exp(-2.9*abs(d.y));
    if(theme==5.)night+=vec3(.48,.018,.37)*exp(-2.3*abs(d.y));
    col=vec4(night,1.);return;
  }
  vec3 c=mix(vec3(.91,.89,.79),vec3(.22,.59,.82),smoothstep(-.06,.68,d.y));
  if(theme==1.) c=mix(vec3(1.,.8,.51),vec3(.64,.24,.35),smoothstep(-.1,.62,d.y));
  if(theme==2.) {
    c=mix(vec3(.68,.82,.97),vec3(.07,.12,.31),smoothstep(-.1,.57,d.y));
    c+=vec3(.03,.42,.28)*exp(-10.*abs(d.y-.44-.08*sin(9.*d.x+6.*d.z)));
  }
  vec2 cloudUV=d.xz/max(.13,d.y+.13)*vec2(1.72,2.89);
  float f=noise2(cloudUV)*.57+noise2(cloudUV*2.35)*.26+noise2(cloudUV*4.89)*.13+noise2(cloudUV*11.)*.04;
  float clouds=smoothstep(.41,.75,f)*smoothstep(.025,.26,d.y);
  if(theme==2.){
    float stars=step(.9985,hash(floor(d.xz*510.)))*smoothstep(.21,.55,d.y);
    c+=stars*.74;
    c+=vec3(.04,.23,.19)*(.4+noise2(vec2(d.x*61.+d.z*31.,d.y*3.)))*
      exp(-23.*abs(d.y-.48-.08*sin(9.*d.x+6.*d.z)));
  } else {
    c=mix(c,theme==1.?vec3(1.,.73,.54):vec3(.96,.96,.98),clouds*.61);
  }
  float sun=max(0.,dot(d,normalize(vec3(-.63,.44,-1.))));
  if(theme!=2.)c+=vec3(1.,.75,.45)*(.32*pow(sun,11.)+.52*pow(sun,180.)+smoothstep(.9982,.9987,sun));
  col=vec4(c,1.);
}`;
export function graphics(canvas,staticMesh) {
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if (!gl) throw Error('WebGL 2 is unavailable. Enable hardware acceleration in your browser.');
  function program(v,f) {
    const pr=gl.createProgram();
    for (const [source,kind] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]) {
      const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(pr,s);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
    return pr;
  }
  const world=program(vertex,fragment),sky=program(skyVertex,skyFragment);
  const depth=program(vertex,`#version 300 es
precision highp float;
out vec4 col;
void main(){col=vec4(1.);}`);
  const fixed=gl.createBuffer(), dynamic=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,fixed);
  gl.bufferData(gl.ARRAY_BUFFER,staticMesh.data,gl.STATIC_DRAW);
  let fixedCount=staticMesh.data.length/10;
  staticMesh=null;
  function draw(pass,mesh) {
    gl.uniform1i(gl.getUniformLocation(pass===0?depth:world,'pass'),pass);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh?dynamic:fixed);
    if (mesh) gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STREAM_DRAW);
    for (let i=0;i<4;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);
    }
    gl.drawArrays(gl.TRIANGLES,0,mesh?mesh.data.length/10:fixedCount);
  }
  // Cache ambient occlusion on the floor when a map loads. The expensive
  // distance queries never run per pixel or during normal frame updates.
  const floorLight=gl.createTexture();
  function bakeOcclusion() {
    const size=256,ao=new Uint8Array(size*size).fill(255);
    for(const b of walls) {
      if(b.y0>.1) continue;
      const lo=v=>Math.max(0,Math.floor((v+28)*size/60));
      const hi=v=>Math.min(size,Math.ceil((v+32)*size/60));
      for(let z=lo(b.z0);z<hi(b.z1);z++) for(let x=lo(b.x0);x<hi(b.x1);x++){
        const dx=Math.max(0,Math.abs((x+.5)*60/size-30-b.x)-b.w/2);
        const dz=Math.max(0,Math.abs((z+.5)*60/size-30-b.z)-b.d/2);
        const shade=1-.52*Math.exp(-2.4*Math.hypot(dx,dz));
        ao[z*size+x]=Math.round(ao[z*size+x]*shade);
      }
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,floorLight);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,size,size,0,gl.RED,gl.UNSIGNED_BYTE,ao);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(world);
    gl.uniform1i(gl.getUniformLocation(world,'floorLight'),1);
  }
  const shadow=gl.createTexture(), fb=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,shadow);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
  for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],
    [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  let defaultSky=0;
  function loadMap(mesh,theme) {
    defaultSky=({6:59,7:68,8:93})[theme]||0;
    bakeOcclusion();
    if (mesh) {
      gl.bindBuffer(gl.ARRAY_BUFFER,fixed);
      gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
      fixedCount=mesh.data.length/10;
    }
    for (const p of [sky,world]) {
      gl.useProgram(p);
      gl.uniform1f(gl.getUniformLocation(p,'theme'),theme);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,2048,2048);
    gl.useProgram(depth);gl.clear(gl.DEPTH_BUFFER_BIT);draw(0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,shadow);
  }
  loadMap(null,0);
  // Reduce pixel load on sustained slow frames. HUD and touch targets stay native.
  let quality=1,last=0,slow=0,fast=0,menuScale=1,menuLast=0;
  function render(cam,scene,model,settings={}) {
    const now=performance.now(), ms=now-last;
    if (scene&&last) {
      slow=ms>40?slow+1:0;
      fast=ms<19?fast+1:0;
      if (slow>=4) {quality=Math.max(.4,quality*.73);slow=0;}
      if (fast>=150) {quality=Math.min(1,quality+.1);fast=0;}
    }
    last=scene?now:0;
    // Reduce idle GPU load on phones and software WebGL without blurring text.
    if(!scene){
      const delay=now-menuLast;
      if(menuLast&&delay>160&&delay<4000) menuScale=Math.max(.63,menuScale*.9);
      else if(delay<85) menuScale=Math.min(1,menuScale+.005);
      menuLast=now;
    } else menuLast=0;
    const ratio=((settings.quality??100)/100)*(scene?quality:menuScale)*Math.min(devicePixelRatio,1.5,1920/innerWidth,1200/innerHeight);
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
    if (canvas.width!==w||canvas.height!==h) {canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),u=Math.cos(cam.pitch),v=Math.sin(cam.pitch);
    const matrix=[c,-s*v,-s*u, 0,u,-v, s,c*v,c*u];
    function view(pr,fov,modelPass=false) {
      gl.useProgram(pr);
      const factor=1/Math.tan(fov/2);
      const mirror=modelPass&&model?.left;
      gl.uniform2f(gl.getUniformLocation(pr,'scale'),(mirror?-1:1)*factor*h/w,factor);
      gl.uniformMatrix3fv(gl.getUniformLocation(pr,'camera'),false,matrix);
    }

    gl.enable(gl.DEPTH_TEST); view(world,cam.fov);
    gl.uniform3f(gl.getUniformLocation(world,'eye'),cam.x,cam.y,cam.z);
    gl.uniform1f(gl.getUniformLocation(world,'clock'),(now/1000)%3600);
    gl.uniform2f(gl.getUniformLocation(world,'modelShift'),...(model?.shift||[0,0]));
    gl.uniform1f(gl.getUniformLocation(world,'flourish'),model?.progress||0);
    gl.uniform1f(gl.getUniformLocation(world,'energy'),(settings.intensity??85)/100);
    {
      if(!model?.studio)draw(1);
      if (scene) draw(1,scene);
      view(sky,cam.fov);
      gl.uniform1f(gl.getUniformLocation(sky,'clock'),(now/1000)%3600);
      gl.uniform1f(gl.getUniformLocation(sky,'lookId'),settings.skyLook||defaultSky);
      gl.uniform1f(gl.getUniformLocation(sky,'studio'),model?.studio?(w<h?2:1):0);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    if (model) {
      gl.clear(gl.DEPTH_BUFFER_BIT);view(world,Math.max(1.18,2*Math.atan(.61*h/w)),true);draw(2,model);
    }
  };
  render.daylight=day=>{
    for(const p of [sky,world]){
      gl.useProgram(p);gl.uniform1f(gl.getUniformLocation(p,'daylight'),day?1:0);
    }
  };
  render.loadMap=loadMap;
  return render;
}
