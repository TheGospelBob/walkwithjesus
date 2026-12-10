# Character models

- mary.glb, joseph.glb, jesus.glb, villager_elder.glb, gabriel.glb, village_boy.glb, village_girl.glb, shepherd_boy.glb (with shepherd_staff.glb, a prop held in his right hand), sheep.glb (Walk, Idle, Graze): made by the game's creator with Tripo3D, cleaned up, rigged and animated (Walk, Idle) in Blender for this game (2026-12-10). The elder is a recolour of Joseph. Gabriel has his own clips (a hovering Idle with wing beats, a legs-only Walk) and extra halo, staff and wing bones.
- Loaded with three.js r160 GLTFLoader and SkeletonUtils (MIT, three.js authors), converted to classic scripts in js/vendor/.
- In the game they are reduced to about 7k triangles and 1024 px textures (tools/optimize_models.sh, glTF Transform simplify + resize). The full-detail originals stay in the Blender project files.
