// Independent pointer IDs let one thumb move while another aims or holds Fire.
export function bindTouch(root,controls) {
  const pointers=new Map();
  const stick=root.querySelector('#stick');
  const thumb=stick.querySelector('i');
  const held={jump:'Space',duck:'KeyC',use:'KeyE'};
  function walk(dx,dz) {
    const length=Math.hypot(dx,dz), radius=stick.offsetWidth*.34;
    const amount=Math.min(1,radius/(length||1));
    thumb.style.transform='translate('+dx*amount+'px,'+dz*amount+'px)';
    const threshold=Math.max(7,length*.36);
    for (const [key,v] of [['KeyW',-dz],['KeyS',dz],['KeyA',-dx],['KeyD',dx]])
      controls.key(key,v>threshold);
    controls.key('ShiftLeft',length>0&&length<radius*.63);
  }
  function apply(e,p) {
    if (p.mode==='stick') walk(e.clientX-p.x,e.clientY-p.y);
    if (p.mode==='look'||p.mode==='fire') {
      controls.look(e.clientX-p.x,e.clientY-p.y);
      p.x=e.clientX;p.y=e.clientY;
    }
  }
  function end(id) {
    const p=pointers.get(id);
    if (!p) return;
    pointers.delete(id);
    p.target?.classList.remove('held');
    if (p.mode==='stick') walk(0,0);
    if (p.mode==='fire') controls.fire(false);
    if (p.mode==='scores') controls.score(false);
    if (held[p.mode]) controls.key(held[p.mode],false);
  }
  root.addEventListener('pointerdown',e=>{
    if (e.pointerType==='mouse'||!controls.active()||
        e.target.closest('#shop,#unlock,#phaseActions,#scores')) return;
    e.preventDefault();
    const target=e.target.closest('[data-control]');
    const mode=target?.dataset.control||'look';
    root.setPointerCapture(e.pointerId);
    const p={mode,target,x:e.clientX,y:e.clientY};
    pointers.set(e.pointerId,p);
    target?.classList.add('held');
    if (mode==='stick') {
      const b=stick.getBoundingClientRect();
      p.x=b.x+b.width/2;p.y=b.y+b.height/2;
      apply(e,p);
    } else if (held[mode]) controls.key(held[mode],true);
    else if (mode==='fire') controls.fire(true);
    else if (mode==='reload'||mode==='scope') controls.action(mode==='scope'?'zoom':'reload');
    else if (mode==='menu') controls.pause();
    else if (mode==='scores') controls.score(true);
    else if (mode==='slot') controls.slot(Number(target.dataset.slot));
    else if (mode==='pickup'||mode==='inspect') controls.action(mode);
  });
  root.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if (p&&controls.active()) apply(e,p);
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture'])
    root.addEventListener(name,e=>end(e.pointerId));
  return ()=>{for (const id of pointers.keys()) end(id);};
}
