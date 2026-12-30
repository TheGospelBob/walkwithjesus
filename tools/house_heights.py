# Clean the Blender height grid of Bobby's Tripo house for the game (model units, y=0 courtyard floor).
# Beam ends that stick out of the walls overhead are dropped (people walk under them), and the stairs,
# block rect and parapet line are written beside the grid for vg-world's modelHouse().
#   python3 tools/house_heights.py IN.json OUT.json
import json, sys
d = json.load(open(sys.argv[1])); H = d["heights"]; c = d["cell"]
X = lambda i: d["x0"] + (i + .5) * c; Z = lambda j: d["z0"] + (j + .5) * c
block = {"x0": -7.26, "x1": 2.5, "z0": -5.63, "z1": -0.13}
inb = lambda x, z: block["x0"] <= x <= block["x1"] and block["z0"] <= z <= block["z1"]
n = 0
for j in range(d["ny"]):
    for i in range(d["nx"]):
        v = H[j][i]
        if not inb(X(i), Z(j)) and v > 2.3: H[j][i] = 0.0; n += 1
        elif v < 0.15: H[j][i] = 0.0
        else: H[j][i] = round(v, 2)
# low courtyard props from the 2026-12-11 remodel (water jars by the door, the hand mill and its grain basket):
# raised to wall height so people walk around them instead of stepping up onto them. (x, z, radius) in model units.
PROPS = [(-2.85, 0.55, 0.55), (-2.25, 0.8, 0.45), (-5.55, 3.6, 0.85), (-4.1, 3.9, 0.6)]
for j in range(d["ny"]):
    for i in range(d["nx"]):
        if any((X(i) - px) ** 2 + (Z(j) - pz) ** 2 <= pr * pr for px, pz, pr in PROPS): H[j][i] = max(H[j][i], 1.5)
d["heights"] = H
d["block"] = block
# the stairs run up the block's right side from the courtyard (front) to a landing at the back, then onto the roof
d["stairs"] = {"x0": 0.55, "x1": 1.95, "zBot": 0.25, "zTop": -4.55, "hBot": 0.1, "hTop": 4.3, "landing": {"x0": 0.05, "x1": 1.95, "z0": -5.0, "z1": -3.2, "h": 4.3}}
d["parapet"] = 4.95
d["door"] = {"x": -4.15, "z": -0.13, "w": 1.44, "h": 3.0}
d["gate"] = {"x0": 1.5, "x1": 3.25, "z": 5.25}
d["note"] = d.get("note", "") + " Cleaned by tools/house_heights.py: overhead beam ends outside the block removed."
json.dump(d, open(sys.argv[2], "w"), separators=(",", ":"))
print("dropped", n, "beam cells")
