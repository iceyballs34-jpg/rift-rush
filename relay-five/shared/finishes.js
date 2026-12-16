// Cosmetic IDs travel with the player. They do not affect the simulation.
export const wraps=[
  ['Solar','#ff6025','#e9451d'],['Glacier','#12cbff','#1268bc'],
  ['Event Horizon','#ae69ff','#212055'],['Solar Flare','#ffb748','#ba1d30'],
  ['Jade Circuit','#50ffcc','#075765'],['Candy Comet','#ff76cb','#7c187c'],
  ['Polar Drift','#f4feff','#426ca2'],['Gold Rush','#ffe279','#8f550c'],
  ['Spectrum','#82fcff','#fa45ea'],['Ghost Signal','#aeff48','#202c1e'],
  ['Blood Moon','#fe335f','#420817'],['Black Ice','#6de8ff','#142137'],
  ['Supercell','#bd84ff','#40166b'],['Starfall','#fff4db','#181624'],
  ['Honeycomb','#ff9a10','#341730'],['Tidal Glass','#29ffbb','#254dcd']
];
export const knives=[
  ['Prism','#c6d6e5','#6f879c'],['Karambit','#c785ff','#692de0'],['Butterfly','#51ffe2','#0f7997'],
  ['Eclipse','#ffc44a','#68310f'],['Starshard','#7aa7ff','#613bde'],
  ['Overdrive','#ff537a','#89184d'],['Nova Talon','#7affdf','#2067c4'],
  ['Rift Edge','#ff80f3','#531c96'],['Helix','#88fff7','#7149ff'],
  ['Kestrel','#f5cbff','#ae3365'],['Solstice','#fdd46b','#fe5424'],['Phase','#adff70','#158882']
];

// Append only. Existing save entries store the numeric position in each list.
// Names and colors are shared by search, card art, the renderer and the host.
export const families=['Topography','Afterburn','Koi','Gridline','Meteor','Peacock',
  'Marble','Turbine','Tapestry','Halftone','Faultline','Monsoon','Vector','Vortex',
  'Pixel','Tiger','Opal','Circuit','Dune','Nebula','Prism','Scales','Echo','Blossom',
  'Starlace','Magma Flow','Snowglass','Heartbeat','Supernova','Strata','Moon Garden','Halos',
  'Houndstooth','Lattice','Turbo','Pulsewave','Eclipse','Solar Winds','Toothwave','Rayburst',
  'Constellations','Liquid Chrome','Thunder','Pinwheel'];
// Display name, glint, shadow, midtone
export const palettes=[
  ['Sakura','#fff2ea','#2c102b','#ff498d'],['Magma','#ffdc50','#200a19','#ff3012'],
  ['Ion','#52ffeb','#071536','#1964ef'],['Onyx','#ffffff','#050508','#626172'],
  ['Royal','#ffde6c','#210d46','#9228ff'],['Viper','#e0ff67','#061e1b','#12c673'],
  ['Rosegold','#ffe9bd','#42191e','#e97a5b'],['Glitch','#5cecff','#1c073e','#ff21dd'],
  ['Phantom','#cbfeff','#0c1026','#6753d5'],['Cardinal','#ffabb3','#18040a','#ed103d'],
  ['Arctic','#ffffff','#0f2846','#3fc6fb'],['Solar','#fff782','#542102','#fb7d14'],
  ['Venom','#ff63bb','#240838','#96ed08'],['Lagoon','#b7ff90','#0a2541','#00cac8'],
  ['Orchid','#fecfff','#2e164d','#b563ee'],['Cobalt','#ff762c','#0a1236','#2464ff'],
  ['Bonsai','#fff5d5','#0c2722','#57913b'],['Candy','#ffcdfe','#52114e','#fd45a5'],
  ['Carbon','#fcfb40','#111321','#4c556b'],['Delta','#ff7928','#162921','#6e9156'],
  ['Dusk','#ffa58b','#281354','#c13dc8'],['Ceramic','#fafff9','#071743','#325cd2'],
  ['Mint','#eefff2','#134449','#5df0b1'],['Infrared','#fff6ce','#1b0918','#ff004d']
];
export const agents=['Vanguard','Ronin','Specter','Aegis','Jackal','Halo','Rook','Wraith','Atlas','Siren','Quasar','Corsair'];
export const baseKnives=knives.length,baseWraps=wraps.length;
export const coatId=(pattern,palette)=>baseWraps+pattern*palettes.length+palette;
for(const family of families)for(const [name,a,b,mid] of palettes){
  wraps.push([name+' '+family,a,b,family,mid]);
}
for(let model=0;model<baseKnives;model++)for(const [i,[name,a,b,mid]] of palettes.entries()){
  const pattern=(model*5+i*7)%24;
  knives.push([name+' '+knives[model][0],a,b,knives[model][0],mid,model,coatId(pattern,i)]);
}
// The original 300 IDs stay in their original order. Each new silhouette
// has one base finish and 24 variations, appended after that catalog.
export const relicNames=['Sun Saber','Lotus Edge','Serpent','Razorwing','Lunar Fang','Twin Star',
  'Frostbite','Split Comet','Sun Hammer','Void Maul','Orbit Axe','Moon Scythe','Storm Staff',
  'Prism Wand','Flux Baton','Vesper Fan','Solar Disc','Aether Claw','Gale Glaive','Arc Gauntlet'];
export const modelCount=baseKnives+relicNames.length;
export const modelSkin=i=>i<baseKnives?i:300+(i-baseKnives)*25;
for(const [j,model] of relicNames.entries()){
  const [,glow,shadow]=palettes[(j*5+1)%palettes.length];
  knives.push([model,glow,shadow,model,null,j+baseKnives,0]);
  for(const [i,[name,a,b,mid]] of palettes.entries()){
    knives.push([name+' '+model,a,b,model,mid,j+baseKnives,coatId(24+(j*3+i*7)%20,i)]);
  }
}
export const bladeModel=id=>knives[id]?.[5]??id;
export const price=200, reward=20;
export const validIndex=(list,i)=>Number.isInteger(i)&&i>=0&&i<list.length?i:0;
export const hats=['Original','Cowboy','Midnight Stetson','Sunset cap','Frost beanie','Solar crown','Lilac bucket','Studio headphones'];
export const shirts=['Original','Ben','Ben · Midnight','Varsity 05','Circuit','Checkerboard','Inferno','Pacific','Orbit'];
export function clothing(p){
  const hat=validIndex(hats,p.hat),shirt=validIndex(shirts,p.shirt);
  return {...(hat?{hat}:{}),...(shirt?{shirt}:{})};
}
export const finish=p=>({...clothing(p),skin:validIndex(wraps,p.skin),blade:validIndex(knives,p.blade),agent:validIndex(agents,p.agent)});
