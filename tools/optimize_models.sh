#!/bin/sh
# Make the in-game versions of the clay figures: about a quarter of the triangles and 1024 px textures.
# Usage: tools/optimize_models.sh path/to/full_detail.glb data/models/name.glb
# Needs: npm i @gltf-transform/cli@4 (uses meshoptimizer and sharp)
set -e
npx gltf-transform simplify "$1" /tmp/_simpl.glb --ratio 0.25 --error 0.002
npx gltf-transform resize /tmp/_simpl.glb "$2" --width 1024 --height 1024
