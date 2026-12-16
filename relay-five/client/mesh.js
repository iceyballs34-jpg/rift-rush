// A small immediate-mode mesh builder. Static geometry is uploaded once.
// Vertex layout is position, normal, linear RGB tint and surface code.
const colors=new Map();
function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  if (!colors.has(hex)) {
    const n=parseInt(hex.slice(1),16);
    colors.set(hex,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]);
  }
  return colors.get(hex);
}
const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
const normals=[[0,0,-1],[0,0,1],[-1,0,0],[1,0,0],[0,1,0],[0,-1,0]];
const ident=[1,0,0,0,1,0,0,0,1];
export class Mesh {
  constructor() {
    this.buffer=new Float32Array(4096);this.count=0;this.reset();
  }
  reset() {this.m=ident;this.base=[0,0,0];}
  // Rotation order Z, X, then yaw. Local forward is negative Z.
  pose(x,y,z,yaw=0,pitch=0,roll=0) {
    const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
    const a=Math.cos(roll),b=Math.sin(roll);
    this.base=[x,y,z];
    this.m=[c*a-s*v*b,u*b,s*a+c*v*b,-c*b-s*v*a,u*a,-s*b+c*v*a,-s*u,-v,c*u];
  }
  transform(x,y,z,normal=false) {
    const m=this.m, t=normal?[0,0,0]:this.base;
    return [t[0]+x*m[0]+y*m[3]+z*m[6],t[1]+x*m[1]+y*m[4]+z*m[7],t[2]+x*m[2]+y*m[5]+z*m[8]];
  }
  // Reuse a CPU vertex buffer for dynamic actors. Each vertex uses ten floats.
  get data(){return this.buffer.subarray(0,this.count);}
  clear(){this.count=0;this.reset();return this;}
  reserve(n){
    if(this.count+n<=this.buffer.length) return;
    const out=new Float32Array(Math.max(this.buffer.length*2,this.count+n));
    out.set(this.buffer);this.buffer=out;
  }
  stamp(asset,scale=1) {
    const a=asset.data,r=this.m,[ox,oy,oz]=this.base;
    this.reserve(a.length);
    const dest=this.buffer;
    let j=this.count;
    for(let i=0;i<a.length;i+=10){
      const x=a[i]*scale,y=a[i+1]*scale,z=a[i+2]*scale;
      dest[j++]=ox+r[0]*x+r[3]*y+r[6]*z;
      dest[j++]=oy+r[1]*x+r[4]*y+r[7]*z;
      dest[j++]=oz+r[2]*x+r[5]*y+r[8]*z;
      const u=a[i+3],v=a[i+4],w=a[i+5];
      dest[j++]=r[0]*u+r[3]*v+r[6]*w;
      dest[j++]=r[1]*u+r[4]*v+r[7]*w;
      dest[j++]=r[2]*u+r[5]*v+r[8]*w;
      dest[j++]=a[i+6];dest[j++]=a[i+7];dest[j++]=a[i+8];dest[j++]=a[i+9];
    }
    this.count=j;
  }
  // A local coordinate frame for attachments and articulated parts.
  local(x,y,z,yaw,pitch,roll,build){
    const axes=this.m,origin=this.base,offset=this.transform(x,y,z);
    this.pose(...offset,yaw,pitch,roll);
    const rotation=this.m;
    this.m=axes;
    this.m=[0,3,6].flatMap(i=>this.transform(rotation[i],rotation[i+1],rotation[i+2],true));
    build(this);
    this.base=origin;this.m=axes;
  }
  face(vertices,n,color,surface=0) {
    const tint=rgb(color);
    this.reserve((vertices.length-2)*30);
    const data=this.buffer;
    let j=this.count;
    for(let i=1;i<vertices.length-1;i++){
      for(const p of [vertices[0],vertices[i],vertices[i+1]]) {
        data[j++]=p[0];data[j++]=p[1];data[j++]=p[2];
        data[j++]=n[0];data[j++]=n[1];data[j++]=n[2];
        data[j++]=tint[0];data[j++]=tint[1];data[j++]=tint[2];data[j++]=surface;
      }
    }
    this.count=j;
  }
  poly(pts,color,kind){
    const [o,a,b]=pts;
    const x=a[0]-o[0],y=a[1]-o[1],z=a[2]-o[2],u=b[0]-o[0],v=b[1]-o[1],w=b[2]-o[2];
    const n=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...n);
    if(len>1e-10) this.face(pts,n.map(k=>k/len),color,kind);
  }
  // Interpolate normals along the four short chamfers. Preserve flat cap
  // normals and broad plates so engraving and panel edges remain crisp.
  soften(begin,amount){
    if(this.count-begin!==480)return;
    const b=this.buffer;
    for(let side=1;side<8;side+=2){
      const start=begin+side*60;
      for(let v=0;v<6;v++){
        const i=start+v*10+3;
        const next=v===1||v===2||v===4;
        const j=begin+(side+(next?1:7))%8*60+3;
        for(let k=0;k<3;k++)b[i+k]+=(b[j+k]-b[i+k])*amount;
      }
    }
  }
  // Sweep a chamfered section along a profile. Each row is [distance, width,
  // height, vertical offset, horizontal offset]. A Y sweep uses depth for height.
  loft(x,y,z,rows,c,kind=0,axis='y',cut=.30) {
    let last;
    const shape=[[-1+cut,-1],[1-cut,-1],[1,-1+cut],[1,1-cut],[1-cut,1],[-1+cut,1],[-1,1-cut],[-1,-1+cut]];
    if(axis==='y') shape.reverse();
    for(const [s,w,h,dv=0,du=0] of rows){
      const ring=shape.map(([u,v])=>axis==='y'?this.transform(x+du+w*u/2,y+s,z+dv+h*v/2):
        this.transform(x+du+w*u/2,y+dv+h*v/2,z+s));
      if(!last) this.poly(ring.slice().reverse(),c,kind);
      else {
        const begin=this.count;
        for(let i=0;i<8;i++){
          const j=(i+1)%8;
          this.poly([last[i],last[j],ring[j],ring[i]],c,kind);
        }
        this.soften(begin,cut>.44?.87:.61);
      }
      last=ring;
    }
    this.poly(last,c,kind);
  }
  bevel(x,y,z,w,h,d,c,kind=0,r=.2){
    const k=Math.min(w,h,d)*r*.5;
    this.loft(x,y,z,[[-d/2,w-2*k,h-2*k],[-d/2+k,w,h],[d/2-k,w,h],[d/2,w-2*k,h-2*k]],c,kind,'z',r);
  }
  // A shaped, tapering segment whose ends follow two joints in the local frame.
  limb(a,b,r1,r2,c,kind=0) {
    const [x,y,z]=b.map((v,i)=>v-a[i]),l=Math.hypot(x,y,z);
    if(l<.0001) return;
    this.local(...a,Math.atan2(x,-z),Math.asin(y/l),0,m=>{
      m.loft(0,0,0,[[-l-.013,r2*.83,r2*.81],[-l*.83,r2,r2],[-l*.2,r1,r1], [.013,r1*.78,r1*.78]],c,kind,'z',.56);
    });
  }
  box(x,y,z,w,h,d,color,surface=0) {
    const pts=[];
    for (const k of [-1,1]) for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      pts.push(this.transform(x+a*w/2,y+b*h/2,z+k*d/2));
    for (let f=0;f<6;f++) this.face(faces[f].map(i=>pts[i]),this.transform(...normals[f],true),color,surface);
  }
  tube(x,y,z,r,h,color,axis='y',steps=12,surface=0) {
    const vec=(a,b,c)=>axis==='z'?[a,c,b]:[a,b,c];
    const normal=(a,b,c)=>this.transform(...vec(a,b,c),true);
    const rings=[[],[]];
    for (let i=0;i<steps;i++) {
      const t=i*2*Math.PI/steps;
      for (const k of [0,1]) {
        const [a,b,c]=vec(Math.cos(t)*r,(k-.5)*h,Math.sin(t)*r);
        rings[k].push(this.transform(x+a,y+b,z+c));
      }
    }
    for (const k of [0,1]) this.face(rings[k],normal(0,2*k-1,0),color,surface);
    for (let i=0;i<steps;i++) {
      const j=(i+1)%steps,t=(i+.5)*2*Math.PI/steps;
      this.face([rings[0][i],rings[0][j],rings[1][j],rings[1][i]],
        normal(Math.cos(t),0,Math.sin(t)),color,surface);
      if(steps>=8){
        const delta=Math.PI/steps;
        const a=normal(Math.cos(t-delta),0,Math.sin(t-delta));
        const b=normal(Math.cos(t+delta),0,Math.sin(t+delta));
        for(let v=0;v<6;v++)this.buffer.set(v===1||v===2||v===4?b:a,this.count-57+v*10);
      }
    }
  }
  line(a,b,r,color,surface=0) {
    const [dx,dy,dz]=b.map((n,i)=>n-a[i]),len=Math.hypot(dx,dy,dz);
    if (!len) return;
    const old=this.m,origin=this.base;
    this.pose((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Math.atan2(dx,-dz),Math.asin(dy/len));
    this.box(0,0,0,r,r,len,color,surface);
    this.m=old;this.base=origin;
  }
}
