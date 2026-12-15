// Each district has a full arena and a purpose-built, rotationally symmetric
// duel. The same block descriptors feed physics, navigation and the minimap.
export const districts={
  lantern:{name:'Lantern',route:'Moonlit shrine',sky:3,sites:[[-16,-10],[15,-6]],
    view:[6,6.6,13,-.48,-.16]},
  undertow:{name:'Undertow',route:'Abyssal observatory',sky:4,sites:[[-14,-5],[17,-12]],
    view:[-6,5.8,14,.32,.09]},
  highrise:{name:'Highrise',route:'Neon skyway',sky:5,sites:[[-17,-14],[14,-9]],
    view:[11,6.5,16,-.41,-.072]}
};
// Rows contain center X/Z, width, depth and height. Tall structures frame
// long lanes. Short service pods break sight lines at intersections.
const plans={
  lantern:{
    halls:[[-14,15,11,4,4.6],[11,15,7,6,4.3],[-21,5,4,7,5.3],
      [-10,6,7,5,3.9],[0,7,5,5,4.6],[16,6,10,3,5],
      [-7,-5,4,12,5.2],[7,-4,5,9,4.6],[21,-4,3,9,4.3],
      [-14,-17,12,3,4.1],[14,-14,8,5,5.5],[0,-14,5,5,5]],
    pods:[[4,17,2,2,1.18],[-17,10,2,2,1.2],[-15,0,4,2,2.2],
      [6,7,2,3,1.2],[1,-2,3,4,2.4],[-20,-10,2,4,2.2],[-13,-11,2,2,1.2],
      [15,0,3,2,2.5],[12,-7,2,2,1.1],[9,-19,2,2,1.2],[-4,-12,2,2,1.2]],
    court:[[0,0,4,4,3.5],[-6,7,4,3,3.9],[5,7,3,2,1.2],[7,0,2,5,2.2],[-2,5,2,1.5,1.2]]
  },
  undertow:{
    halls:[[-17,13,6,9,5.2],[-7,15,5,3,3.7],[14,14,13,5,5.1],
      [-6,3,5,12,4.7],[2,6,9,4,4.2],[17,4,5,6,5.6],
      [-21,-3,4,10,4.7],[-10,-9,8,3,4.2],[1,-5,5,7,5.5],
      [10,-7,4,14,5.2],[-14,-17,7,4,5],[4,-17,11,3,4.1],[20,-18,7,3,3.9]],
    pods:[[0,16,4,2,2.2],[-14,4,3,2,1.2],[-11,-4,2,2,2.2],[-19,-12,4,2,2.5],
      [10,6,3,2,1.25],[0,1,2,2,1.2],[17,-4,5,2,2.1],[20,-11,2,2,1.18],
      [4,-12,3,2,1.2],[-5,-16,2,3,2.2]],
    court:[[0,0,2,7,3.1],[-5,5,3,7,4],[5,8,4,2,2.3],[8,2,3,2,1.16],[2,3,2,2,1.25]]
  },
  highrise:{
    halls:[[-15,16,12,4,4.8],[12,16,10,4,4.4],[-9,6,4,10,5.7],
      [3,9,8,4,3.8],[20,6,6,6,4.1],[-17,-4,7,5,4.6],
      [0,-1,6,7,5.4],[10,0,4,11,5.1],[-9,-13,4,10,4.8],
      [3,-12,9,4,4.4],[16,-16,9,4,5.4]],
    pods:[[-3,15,3,2,1.2],[-15,6,4,2,2.3],[-21,2,2,4,1.18],
      [12,10,2,3,2.2],[16,-2,3,2,2.4],[20,-9,3,6,2.4],[11,-10,2,2,1.2],
      [-20,-15,2,4,2.4],[-14,-13,2,2,1.2],[-3,-7,3,2,2.4],[4,-17,3,2,1.2]],
    court:[[0,0,7,1.5,2.7],[-7,4,3,4,3.6],[2.5,7,6,2,2.6],[-1,3,2,2,1.23],[8,8,2,2,1.14]]
  }
};
export function buildDistrict(id,duel,block){
  const {halls,pods,court}=plans[id];
  function pod(x,z,w,d,h){
    if(h>=3)block(x,z,w,d,h);
    else block(x,z,w,d,h,h<1.5?'crate':'freight',h<1.5?'ply':'alloy');
  }
  if(!duel){
    for(const row of halls)block(...row);
    for(const row of pods)pod(...row);
    return;
  }
  pod(...court[0]);
  for(const k of [-1,1]){
    block(11.5*k,0,1,30,4.2,'boundary');
    block(0,14.5*k,22,1,4.4,'boundary');
    for(const [x,z,w,d,h] of court.slice(1))pod(k*x,k*z,w,d,h);
  }
}
