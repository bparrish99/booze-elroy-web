# The beach's palms, cabana, lifeguard station and sand, made in Blender

What makes `src/beach/`. Blender 5.3.1, run without its window; nothing here is needed to build or play the game.

    blender -b --factory-startup --python-exit-code 1 --python palm.py -- <pluto>/shots/beach

- `palm.py`: fronds, crowns, bark (loaded by `src/beachpalm.js`).
- `cabana.py`: the cabana, the loungers, the teak's and the cloth's pictures (`src/beachcabana2.js`).
- `tower.py`: the lifeguard station, in the same teak and cloth (`src/beachtower.js`). FOOT is the sand's height at the stairs' bottom: if the sand or the station moves, measure it again.
- `sand.py`: ripples, churned sand, grains (`src/beachsand.js`).
- `isle.py`: the little lava island's rock (THE SUN PANEL), basalt columns (`src/beachsun.js`). It stops by itself if any rock would stand higher than the first one did.
- `water.py`: the breakers' foam: lace, whitewater, the light on the bottom (`src/beachfoam.js` loadWater, `src/beachbreak.js`).
- `green.py`: the museum island's trees, shrubs, flowers, grasses, rocks and turf (`src/beachgreen.js`). The turf's two pictures go in at 1024 px, webp quality 78 (pack.sh's 88 is twice the size for nothing you can see).
- `tile.py`: what the sand and the water are both made with: pictures that join themselves on every side.
- `kit.py`: what the cabana and the station are both made with: boards with worn edges, turned pieces, ropes, cushions and blankets by Blender's cloth, the shade, the packing.

Then `pack.sh` (webp and gzip, into `src/beach/`).
