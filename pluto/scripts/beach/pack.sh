#!/bin/bash
# what Blender made (shots/beach) into the game (src/beach): pictures as webp, shapes gzipped (beachcliff.js unpack())
set -e; cd "$(dirname "$0")/../.."; mkdir -p src/beach; W=shots/beach; O=src/beach
for p in "$W"/*.png; do n=$(basename "$p" .png); [ "$p" -nt "$O/$n.webp" ] && ffmpeg -v error -y -i "$p" -quality 88 "$O/$n.webp"; done
for b in "$W"/*.bin; do n=$(basename "$b"); [ "$b" -nt "$O/$n.gz" ] && gzip -9 -n -c "$b" > "$O/$n.gz"; done; ls -l $O | awk '{print $5, $9}'
