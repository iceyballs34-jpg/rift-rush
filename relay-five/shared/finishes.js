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
  ['Rift Edge','#ff80f3','#531c96']
];
export const price=200, reward=20;
export const validIndex=(list,i)=>Number.isInteger(i)&&i>=0&&i<list.length?i:0;
export const finish=p=>({skin:validIndex(wraps,p.skin),blade:validIndex(knives,p.blade)});
