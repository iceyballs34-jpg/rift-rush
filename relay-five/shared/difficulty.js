// Presets are chosen once per simulation. Durations use the game's 60 Hz clock.
// These tune only AI decisions, never the movement rules or player stats.
export const difficulties=Object.freeze({
  easy:   {label:'Easy',   scan:8, reaction:36, variation:22, memory:60,  drift:.093, sway:.072, pace:18, pause:15},
  mild:   {label:'Mild',   scan:5, reaction:20, variation:18, memory:92,  drift:.054, sway:.041, pace:11, pause:13},
  hard:   {label:'Hard',   scan:4, reaction:13, variation:12, memory:120, drift:.035, sway:.026, pace:9,  pause:8},
  expert: {label:'Expert', scan:3, reaction:9,  variation:8,  memory:150, drift:.021, sway:.016, pace:7,  pause:5}
});
export const botLevel=value=>typeof value==='string'&&Object.hasOwn(difficulties,value)?value:'mild';

