// Stable identifiers are part of both saved outfits and online snapshots.
// The 15 original pieces retain their old IDs. Slot zero is always the base suit.
export const hatCuts=['Fox ears','Orbit halo','Glacier antlers','Raven wings','Rabbit ears',
  'Trucker','Arc headset','Desert ranger','Dragon horns','Regent crown',
  'Pilot goggles','Cat headphones','Mountaineer','Straw cone','Motion visor',
  'Sailor cap','Ribbed beanie','Lotus circlet','Top hat','Bear cub'];
export const topCuts=['Circuit bomber','Varsity jacket','Trail hoodie','Race suit','Courier vest',
  'Star jersey','Alpine puffer','Crossbody','Double breasted','Ocean knit',
  'Team jersey','Bandana','Long coat','Rugby polo','Signal parka',
  'Denim jacket','Crescent poncho','Tech fleece','Disco jacket','Diamond knit'];
// Base cloth, panel, piping and illuminated detail.
export const dyes=[
 ['Nightfall','#171a28','#434664','#eca4ff','#99ebff'],
 ['Firebird','#5c1124','#c92136','#ffbb61','#fff1c1'],
 ['Porcelain','#d9e6f5','#647295','#111732','#00e7ff'],
 ['Matcha','#174841','#4a9372','#fff6ce','#baff85'],
 ['Blueprint','#10245c','#1749c8','#ecfaff','#64ecff'],
 ['Cotton candy','#651b55','#dc5892','#fff0ef','#a8ffef'],
 ['Sunflower','#bc550b','#ffb02c','#291d37','#fff497'],
 ['Frostbite','#315a82','#79c7d9','#e7feff','#b1ffff'],
 ['Royal','#35185a','#7735c9','#ffd373','#fff6b8'],
 ['Carbon','#0d1117','#252d37','#d8d9e9','#f5ffff'],
 ['Venom','#161a14','#425e20','#c7fb39','#eaff88'],
 ['Mirage','#603b34','#bd8867','#fbdeac','#72f4df'],
 ['Cherry ice','#901646','#ed4650','#e6faff','#65efff'],
 ['Ultraviolet','#221448','#4c2d9d','#ff60aa','#ffb0f3'],
 ['Lagoon','#064459','#0d9e9a','#e6ffc8','#ffe14c'],
 ['Highway','#1b2033','#434c6d','#fb6229','#ffcf75']
];
const originals={
  hat:['Original','Cowboy','Midnight Stetson','Sunset cap','Frost beanie','Solar crown','Lilac bucket','Studio headphones'],
  shirt:['Original','Ben','Ben · Midnight','Varsity 05','Circuit','Checkerboard','Inferno','Pacific','Orbit']
};
function build(kind,cuts){
  const items=originals[kind].map((name,id)=>({kind,id,name,family:'Classics',cut:-1,price:0}));
  for(const [cut,family] of cuts.entries()){
    for(const [dye,[color,base,panel,trim,light]] of dyes.entries()){
      // Two free colorways per cut plus five bonus colors spread over both slots.
      const edition=(dye+16-((cut*5+2)%16))%16;
      const free=edition<2||(edition===2&&cut<(kind==='hat'?3:2));
      items.push({kind,id:items.length,name:color+' '+family,family,cut,dye,base,panel,trim,light,
        price:free?0:200});
    }
  }
  return items;
}
export const apparel={hat:build('hat',hatCuts),shirt:build('shirt',topCuts)};
export const hats=apparel.hat.map(item=>item.name);
export const shirts=apparel.shirt.map(item=>item.name);
