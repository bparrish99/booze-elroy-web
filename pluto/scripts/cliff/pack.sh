#!/bin/bash
# what Blender made (shots/cliff) into the game (src/cliff): pictures as webp, the shapes gzipped (beachcliff.js unpack())
set -e; cd "$(dirname "$0")/../.."; mkdir -p src/cliff; W=shots/cliff; O=src/cliff
for p in rock-c:88 rock-n:90 water:88; do n=${p%:*}; [ "$W/$n.png" -nt "$O/$n.webp" ] && ffmpeg -v error -y -i "$W/$n.png" -quality "${p#*:}" "$O/$n.webp"; done
cp $W/cliff.json $O/; for n in cliff.glb cove.glb far.glb cliff-shape.bin; do gzip -9 -n -c $W/$n > $O/$n.gz; done; ls -l $O | awk '{print $5, $9}'
