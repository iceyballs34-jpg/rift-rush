// One directional depth map, simple procedural materials, atmospheric sky and fog.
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
uniform vec2 scale;
uniform highp int pass;
out vec3 p,n,tint;
flat out float material;
${projection}
void main(){
  p=position;n=normal;tint=color;material=kind;
  if(pass==0){gl_Position=vec4(sunSpace(position),1);return;}
  vec3 v=pass==2?position:camera*(position-eye);
  float d=-v.z;
  gl_Position=vec4(v.xy*scale,1.0004*d-.05001,d);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 p,n,tint;
flat in float material;
uniform vec3 eye;
uniform highp int pass;
uniform float theme;
uniform highp sampler2DShadow shadows;
out vec4 col;
${projection}
float hash(vec2 v){return fract(sin(dot(v,vec2(45.721,97.13)))*37451.33);}
float shade(){
  vec3 uv=sunSpace(p+n*.022)*.5+.5;
  if(any(lessThan(uv,vec3(0.)))||any(greaterThan(uv,vec3(1.))))return 1.;
  float a=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
    a+=texture(shadows,uv+vec3(float(i)/2048.,float(j)/2048.,-.00042));
  return a/9.;
}
void main(){
  if(pass==0){col=vec4(1.);return;}
  vec3 light=normalize(vec3(.64,1.,.42));
  vec3 dir=normalize((pass==2?vec3(0.):eye)-p);
  float exposure=pass==2?1.:shade();
  float key=max(0.,dot(light,n))*exposure;
  vec3 base=tint;
  vec2 tile=abs(n.y)>.5?p.xz:vec2(dot(p.xz,vec2(1.)),p.y);
  if(material==1.||material==2.){
    vec2 grid=abs(fract(tile/(material==1.?3.:2.4))-.5);
    float seam=smoothstep(.492,.499,max(grid.x,grid.y));
    base*=1.-.17*seam-.035*hash(floor(tile*18.))-.045*hash(floor(tile/3.));
    if(material==2.) base*=.72+.28*smoothstep(0.,1.,p.y);
  }
  if(material==4.){
    float a=sin(tile.x*44.+tile.y*55.)*.5+.5;
    base=mix(base,base*vec3(.6,.8,1.25),a*.64);
    base+=pow(1.-abs(dot(n,dir)),3.)*vec3(.14,.3,.34);
  }
  vec3 lit=base*(vec3(.56,.65,.78)+.09*n.y+key*vec3(.60,.53,.40));
  if(pass==2)lit=base*(.72+.29*n.y+.21*n.x+.12*n.z)+vec3(.13)*pow(max(0.,dot(n,normalize(dir+light))),14.);
  if(material==3.)lit=tint*1.15;
  if(pass!=2){
    float fog=1.-exp(-.00023*dot(eye-p,eye-p));
    if(theme==1.) lit*=vec3(1.07,.98,.88);
    if(theme==2.) lit*=vec3(.84,.92,1.08);
    lit=mix(lit,theme==1.?vec3(1.,.72,.46):theme==2.?vec3(.5,.72,.91):vec3(.77,.851,.86),fog);
  }
  col=vec4(lit,1.);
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
uniform float theme;
uniform mat3 camera;
uniform vec2 scale;
out vec4 col;
void main(){
  vec3 d=normalize(transpose(camera)*vec3(uv/scale,-1.));
  vec3 c=mix(vec3(.91,.89,.79),vec3(.22,.59,.82),smoothstep(-.06,.68,d.y));
  if(theme==1.) c=mix(vec3(1.,.8,.51),vec3(.64,.24,.35),smoothstep(-.1,.62,d.y));
  if(theme==2.) {
    c=mix(vec3(.68,.82,.97),vec3(.07,.12,.31),smoothstep(-.1,.57,d.y));
    c+=vec3(.03,.42,.28)*exp(-10.*abs(d.y-.44-.08*sin(9.*d.x+6.*d.z)));
  }
  float sun=max(0.,dot(d,normalize(vec3(-.63,.44,-1.))));
  if(theme!=2.)c+=vec3(1.,.75,.45)*(.32*pow(sun,11.)+.52*pow(sun,180.)+smoothstep(.9982,.9987,sun));
  col=vec4(c,1.);
}`;
export function graphics(canvas,staticMesh) {
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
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
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(staticMesh.data),gl.STATIC_DRAW);
  let fixedCount=staticMesh.data.length/10;
  staticMesh.data=[];
  function draw(pass,mesh) {
    gl.uniform1i(gl.getUniformLocation(pass===0?depth:world,'pass'),pass);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh?dynamic:fixed);
    if (mesh) gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STREAM_DRAW);
    for (let i=0;i<4;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);
    }
    gl.drawArrays(gl.TRIANGLES,0,mesh?mesh.data.length/10:fixedCount);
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
  function loadMap(mesh,theme) {
    if (mesh) {
      gl.bindBuffer(gl.ARRAY_BUFFER,fixed);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STATIC_DRAW);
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
  let quality=1,last=0,slow=0,fast=0;
  function render(cam,scene,model) {
    const now=performance.now(), ms=now-last;
    if (scene&&last) {
      slow=ms>40?slow+1:0;
      fast=ms<19?fast+1:0;
      if (slow>=4) {quality=Math.max(.4,quality*.73);slow=0;}
      if (fast>=150) {quality=Math.min(1,quality+.1);fast=0;}
    }
    last=scene?now:0;
    const ratio=quality*Math.min(devicePixelRatio,1.5,1920/innerWidth,1200/innerHeight);
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
    if (canvas.width!==w||canvas.height!==h) {canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),u=Math.cos(cam.pitch),v=Math.sin(cam.pitch);
    const matrix=[c,-s*v,-s*u, 0,u,-v, s,c*v,c*u];
    function view(pr,fov) {
      gl.useProgram(pr);
      const factor=1/Math.tan(fov/2);
      gl.uniform2f(gl.getUniformLocation(pr,'scale'),factor*h/w,factor);
      gl.uniformMatrix3fv(gl.getUniformLocation(pr,'camera'),false,matrix);
    }
    view(sky,cam.fov);gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST); view(world,cam.fov);
    gl.uniform3f(gl.getUniformLocation(world,'eye'),cam.x,cam.y,cam.z);
    draw(1);
    if (scene) draw(1,scene);
    if (model) {
      gl.clear(gl.DEPTH_BUFFER_BIT);view(world,Math.max(1.18,2*Math.atan(.61*h/w)));draw(2,model);
    }
  };
  render.loadMap=loadMap;
  return render;
}
