# The beach's palms, cabana and sand, made in Blender

What makes `src/beach/`. Blender 5.3.1, run without its window; nothing here is needed to build or play the game.

    blender -b --factory-startup --python-exit-code 1 --python palm.py -- <pluto>/shots/beach

- `palm.py`: fronds, crowns, bark (loaded by `src/beachpalm.js`).

Then `pack.sh` (webp and gzip, into `src/beach/`).
