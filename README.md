# Rift Rush

[Play Rift Rush](https://iceyballs34-jpg.github.io/rift-rush/)

A third-person browser shooter set on a floating temple. Win three rounds against Echo in **1v1 Duel**, practice in **Free Build**, or hit as many drones as possible in 60 seconds in **Aim Rush**. Duels are single-player against a bot with three difficulty settings.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and jump | WASD and Space |
| Aim and fire | Mouse and left click, or arrow keys and Z |
| Zoom and reload | Right click and R |
| Equip Pulse or Nova | 1 or 2 |
| Select wall, ramp or floor | Q, E or F |
| Place a piece | Left click |
| Open or close a window in your wall, or remove your ramp or floor | G |
| Return to the last blaster | X |
| Pause | P or Escape |

On touchscreens, use the left stick to move and drag on the right to look around. Tap a slot to equip it and press the crosshair button to fire or place. For more room, rotate the screen to landscape.

## Local development

Serve the repository root with any local HTTP server. For example, run `python -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000/). No build step is needed. The game uses WebGL 2 when available and a software renderer otherwise. Player preferences and stats stay in local browser storage.

The repository includes [Three.js](three-LICENSE.txt) and [Barlow and Barlow Condensed](barlow-LICENSE.txt) with their licenses.
