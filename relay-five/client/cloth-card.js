import {Mesh} from './mesh.js?v=4c0c9f4e1a61';
import {hatArt,shirtArt,fabric as colors} from './clothes.js?v=4c0c9f4e1a61';

// The small shop pictures use exactly the same geometry as remote players.
// A compact depth buffer avoids creating many WebGL contexts on phones.
const icons=new Map();
export function thumbnail(item,w=156,h=116){
  const m=new Mesh(),hat=item.kind==='hat';
  m.pose(0,0,0,Math.PI+.33,hat?-.19:-.08);
  if(hat)hatArt(m,item.id);
  else{
    shirtArt(m,item.id,0);
    const fabric=colors[item.id];
    for(const s of [-1,1])m.limb([s*.217,.623,0],[s*.342,.382,0],.188,.161,fabric,6);
  }
  const a=m.data,out=new Uint8ClampedArray(w*h*4);
  const zBuf=new Float32Array(w*h).fill(-Infinity);
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  for(let i=0;i<a.length;i+=10){
    left=Math.min(left,a[i]);right=Math.max(right,a[i]);
    bottom=Math.min(bottom,a[i+1]);top=Math.max(top,a[i+1]);
  }
  const scale=.92*Math.min(w/(right-left),h/(top-bottom));
  for(let i=0;i<a.length;i+=10){
    a[i]=(a[i]-(left+right)*.5)*scale+w*.5;
    a[i+1]=h*.5-(a[i+1]-(top+bottom)*.5)*scale;
  }
  for(let i=0;i<a.length;i+=30){
    const x=a[i],y=a[i+1],j=i+10,k=i+20;
    const dx=a[j]-x,dy=a[j+1]-y,ex=a[k]-x,ey=a[k+1]-y;
    const cross=dx*ey-dy*ex;
    if(Math.abs(cross)<.001)continue;
    const minX=Math.max(0,Math.floor(Math.min(x,a[j],a[k])));
    const maxX=Math.min(w-1,Math.ceil(Math.max(x,a[j],a[k])));
    const minY=Math.max(0,Math.floor(Math.min(y,a[j+1],a[k+1])));
    const maxY=Math.min(h-1,Math.ceil(Math.max(y,a[j+1],a[k+1])));
    const light=.58+.62*Math.max(0,-.32*a[i+3]+.72*a[i+4]+.61*a[i+5]);
    for(let row=minY;row<=maxY;row++)for(let col=minX;col<=maxX;col++){
      const px=col+.5-x,py=row+.5-y;
      const u=(px*ey-py*ex)/cross,v=(py*dx-px*dy)/cross;
      if(u<0||v<0||u+v>1)continue;
      const z=a[i+2]*(1-u-v)+a[j+2]*u+a[k+2]*v;
      const pos=row*w+col;
      if(z<=zBuf[pos])continue;
      zBuf[pos]=z;
      for(let channel=0;channel<3;channel++)out[pos*4+channel]=a[i+6+channel]*255*light+7;
      out[pos*4+3]=255;
    }
  }
  return out;
}
export function picture(item){
  const key=item.kind+item.id;
  if(!icons.has(key)){
    if(icons.size>=48)icons.delete(icons.keys().next().value);
    const canvas=document.createElement('canvas');
    canvas.width=156;canvas.height=116;canvas.setAttribute('aria-hidden','true');
    canvas.getContext('2d').putImageData(new ImageData(thumbnail(item),156,116),0,0);
    icons.set(key,canvas);
  }
  return icons.get(key);
}
