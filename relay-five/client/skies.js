// Ten spatial compositions × ten palettes. Every variant also changes
// celestial positions, cloud turbulence, and the angle of the light source.
const families=['Aurora','Binary suns','Spiral galaxy','Thunderhead','Meteor rain',
  'Eclipse','Sky islands','Sunset','Polar ice','Planet rings'];
const palettes=['Opal','Sakura','Violet','Glacier','Solar','Rose','Arctic','Jade','Ember','Ultraviolet'];
export const skies=['Map sky',...families.flatMap(scene=>palettes.map(color=>color+' '+scene))];
export function skyOptions(select){
  select.add(new Option(skies[0],'0'));
  for(const [i,name] of families.entries()){
    const group=document.createElement('optgroup');group.label=name;
    for(let j=1;j<=10;j++)group.append(new Option(skies[i*10+j],String(i*10+j)));
    select.append(group);
  }
}
export const skyEffects=`
uniform float lookId;
vec3 customSky(vec3 ray,int number){
  int kind=number/10;
  int palette=number%10;
  const vec3 colors[10]=vec3[](
    vec3(.26,.98,.99),vec3(1.,.44,.74),vec3(.71,.32,1.),vec3(.21,.61,1.),vec3(1.,.68,.12),
    vec3(1.,.16,.39),vec3(.8,.91,1.),vec3(.15,1.,.48),vec3(1.,.32,.09),vec3(.39,.23,1.));
  vec3 a=colors[palette],b=colors[(palette+3)%10];
  float seed=float(palette),time=clock*.084;
  float rot=.83*sin(seed*6.96+.11);
  vec2 r=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*ray.xz;
  vec2 p=r/(1.1+max(ray.y,-.08));
  vec2 q=(p+seed*.71)*vec2(4.7,7.4)+vec2(time*.19,0.);
  float noise=noise2(q)*.52+noise2(q*2.18)*.28+noise2(q*4.87)*.14+noise2(q*11.3)*.06;
  float h=clamp(ray.y,0.,1.);
  vec3 base=mix(a*.46+b*.15,vec3(.014,.018,.064)+b*.065,smoothstep(-.15,.6,h));
  base+=stars(p*119.,.22)*(.64+.47*h)+stars(p*316.,.25)*.57;
  vec3 sun=normalize(vec3(.12+.18*cos(seed),.38+.016*seed,-.92));
  float rad=length(vec3(r.x,ray.y,r.y)-sun);
  if(kind==0){
    float z=ray.y-.43-.13*sin(r.x*7.+time*2.)-.15*cos(r.y*11.+time)-noise*.1;
    float rayLight=.42+.58*noise2(vec2(r.x*130.+r.y*84.,time*.3));
    base+=mix(a,b,smoothstep(-.01,.4,z))*exp(-abs(z)*(z<0.?40.:4.))*rayLight*1.54;
  }else if(kind==1){
    float other=length(vec3(r.x,ray.y,r.y)-normalize(vec3(-.44,.42,-.76)));
    base+=a*(exp(-rad*5.)+1.-smoothstep(.19,.192,rad));
    base+=b*(exp(-other*5.)+1.-smoothstep(.087,.09,other));
    base=mix(base,a*.76+b*.24,.64*smoothstep(.43,.73,noise));
  }else if(kind==2){
    vec2 d=p-vec2(.13,-.46);
    d.y*=1.6;
    float radius=length(d),phi=atan(d.y,d.x+.0001);
    float arm=cos(phi*4.+17.*radius-time+noise*4.);
    base+=mix(b,a,noise)*pow(max(.0,.5+.5*arm),2.)*exp(-2.8*radius)*1.58;
    base+=vec3(1.,.83,.68)*exp(-radius*18.)*1.6;
  }else if(kind==3){
    float cloud=smoothstep(.27,.88,noise);
    float arc=abs(fract(1.81*r.x+.87*r.y+noise*.43)-.5);
    base=base*.35+mix(.05*b,.63*a,cloud);
    base+=mix(a,vec3(1.),.45)*exp(-arc*167.)*(.45+.34*cos(time*3.+noise))*cloud;
  }else if(kind==4){
    base+=mix(a,b,noise)*pow(noise,3.)*.62;
    for(int j=0;j<7;j++){
      float i=float(j);
      float offset=fract(time*(.64+.04*i)+.141*i);
      vec2 d=p-vec2(-1.2+offset*2.6,-.75+.22*mod(i,4.)+.2*offset);
      base+=mix(a,b,mod(i,2.))*exp(-abs(d.y-.38*d.x)*690.-abs(d.x)*9.)*step(d.x,0.);
    }
  }else if(kind==5){
    base+=a*exp(-abs(rad-.221)*8.)*(.66+noise*.54);
    base=mix(vec3(.026,.018,.061),base,smoothstep(.21,.222,rad));
    base+=vec3(.96,.92,1.)*exp(-abs(rad-.219)*282.);
  }else if(kind==6){
    base=mix(base,b*.86+a*.16,.78*smoothstep(.33,.85,noise));
    vec2 uv=p*vec2(6.,5.);
    float id=hash(floor(uv));vec2 rock=fract(uv)-.5;
    float width=.26*(1.+min(0.,rock.y*3.))*(.6+id*.61);
    if(id>.56&&rock.y<.014&&rock.y>-.31&&abs(rock.x)<width){
      base=rock.y>-.033?a:b*.12+a*.3*noise;
    }
    base+=b*.37*exp(-abs(rock.x)*109.)*step(.68,id)*step(rock.y,0.);
  }else if(kind==7){
    base=mix(vec3(.98,.59,.32),b*.48+a*.19,smoothstep(.0,.79,h));
    base+=a*exp(-rad*4.)+.81*(1.-smoothstep(.16,.163,rad));
    base=mix(base,a*.87+vec3(.16,.13,.11),smoothstep(.47,.68,noise)*.77);
  }else if(kind==8){
    base+=mix(a,b,h)*(.18+noise*.4);
    vec2 cell=fract(p*23.+vec2(.0,-time))-.5;
    float frost=abs(length(cell)-.119-.054*cos(atan(cell.y,cell.x+.001)*6.));
    base+=a*exp(-78.*frost)*smoothstep(.71,.84,noise);
    base+=b*exp(-abs(h-.37-.049*sin(r.x*10.+time))*20.);
  }else{
    base+=mix(a,b,noise)*smoothstep(.41,.84,noise)*.49;
    base=orbit(base,vec3(r.x,ray.y,r.y));
    float ring=fract(12.*h+.9*r.y);
    base+=a*.39*exp(-abs(ring-.35)*40.)*smoothstep(.41,.78,h);
  }
  return base;
}`;
