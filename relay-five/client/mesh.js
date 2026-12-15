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
    this.data=[];this.reset();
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
  face(vertices,n,color,surface=0) {
    const tint=rgb(color);
    for (let i=1;i<vertices.length-1;i++) {
      for (const p of [vertices[0],vertices[i],vertices[i+1]]) this.data.push(...p,...n,...tint,surface);
    }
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
