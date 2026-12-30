# The clay kit for every menu: slabs and buttons (stretched as nine pieces by css/clay.css) and icons, modeled and rendered in Blender.
# Grown from make_hud.py (the map, menu and weather pieces of the village screen).
# python make_hud.py <out dir> [names...]     each piece is a see-through PNG, lit from the top left like the village
import bpy, sys, math, random
from mathutils import Vector, noise
OUT = sys.argv[1]; ONLY = sys.argv[2:]
C = dict(gold="#f0a92c", sun="#f7bd3a", moon="#f2e2b4", cloud="#f3efe4", grey="#aab2bb", dark="#7f8b98", rain="#4f8fc4", wind="#8fb6cc", clay="#c4663a", brown="#7b4a2a",
  cream="#f3e4c2", green="#8aa253", red="#c8472f", yellow="#edb53c", blue="#5f86c0", night="#3d4d86", stone="#cdc2ad", stone2="#c9b48c", wood="#935429", wood2="#7d4a26", rope="#cfa468", slab="#f1dfba", beta="#2c6f8f", ink="#5a3820", terra="#c06a3e", dark2="#4e301b", btn="#f6e6c4", btngold="#f3b93c", glass="#9cc4cc", mist="#d9d3c4")
def lin(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in v] + [1]
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
_m = {}
def mat(name, bump=.25, scale=5, grain=None):
    k = name + str(grain)
    if k in _m: return _m[k]
    m = bpy.data.materials.new(k); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value = .62; b.inputs["Coat Weight"].default_value = .12; b.inputs["Coat Roughness"].default_value = .45; b.inputs["Subsurface Weight"].default_value = .0
    co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); l.new(co.outputs["Object"], mp.inputs[0])
    if grain == "wood": mp.inputs["Scale"].default_value = (.35, 1, 2.6)
    a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = scale * (.8 if grain == "wood" else 1); a.inputs["Detail"].default_value = 5; l.new(mp.outputs[0], a.inputs["Vector"])
    r = n.new("ShaderNodeValToRGB"); c = lin(C[name]); k0 = .62 if grain else .84
    r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = [x * k0 for x in c[:3]] + [1]; r.color_ramp.elements[1].color = [min(1, x * 1.06) for x in c[:3]] + [1]
    l.new(a.outputs["Fac"] if "Fac" in a.outputs else a.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs["Base Color"])
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump * (1.6 if grain else 1); bp.inputs["Distance"].default_value = .06; l.new(a.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"]); _m[k] = m; return m
def finish(objs, name, vox=.035, sm=6, wob=.018, seed=0, **kw):
    # press the lumps into one piece of clay: fuse, soften, and leave it a little uneven, as if made by hand
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join() if len(objs) > 1 else 0
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = vox; s = o.modifiers.new("s", "SMOOTH"); s.iterations = sm; s.factor = .6
    bpy.ops.object.convert(target="MESH"); o = bpy.context.object
    for v in o.data.vertices: q = v.co * 1.7 + Vector((seed * 3.1, 0, 0)); v.co += v.normal * noise.noise(q) * wob * 1.6 + v.normal * noise.noise(q * 4) * wob * .5
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.clear(); o.data.materials.append(mat(name, **kw)); return o
def ball(x, z, r, y=0, sy=.7): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale = (1, sy, 1); return o
def roll(pts, r, y=0, taper=None):
    # a rolled string of clay through these points, round at both ends
    out = []; P = [Vector((p[0], y, p[1])) for p in pts]
    for i in range(len(P) - 1):
        n = max(1, int((P[i + 1] - P[i]).length / (r * .35)))
        for k in range(n + 1):
            f = (i + k / n) / (len(P) - 1); q = P[i].lerp(P[i + 1], k / n); rr = r * (taper(f) if taper else 1); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rr, location=q); out.append(bpy.context.object)
    return out
def arc(x, z, r, a0, a1, n=14): return [(x + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, z + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]
def slab(w, h, d, rad, name, y=0, wob=.03, seed=0, vox=.035, sm=8, rough=0, **kw):
    # a flat piece with round corners: w wide, h high
    v = []
    for cx, cz, a in ((w / 2 - rad, h / 2 - rad, 0), (-w / 2 + rad, h / 2 - rad, 90), (-w / 2 + rad, -h / 2 + rad, 180), (w / 2 - rad, -h / 2 + rad, 270)): v += arc(cx, cz, rad, a, a + 90, 8)
    if rough: v = [(x * (1 + rough * noise.noise(Vector((x * 1.3 + seed, z * 1.3, 3)))), z * (1 + rough * 1.2 * noise.noise(Vector((x * 1.3, z * 1.3 + seed, 7))))) for x, z in v]
    me = bpy.data.meshes.new("s"); n = len(v); me.from_pydata([(x, y - d / 2, z) for x, z in v] + [(x, y + d / 2, z) for x, z in v], [], [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)])
    o = bpy.data.objects.new("s", me); bpy.context.collection.objects.link(o); return finish([o], name, vox, sm, wob, seed, **kw)
# ---------------------------------------------------------------- the pieces
def sun(x=0, z=0, k=1, y=0, half=False):
    finish([ball(x, z, .5 * k, y, .62)], "sun", .03 * k); n = 9
    for i in range(n):
        a = i * 2 * math.pi / n + .2
        if half and math.sin(a) < .12: continue
        finish(roll([(x + math.cos(a) * .68 * k, z + math.sin(a) * .68 * k), (x + math.cos(a) * .87 * k, z + math.sin(a) * .87 * k)], .105 * k, y), "gold", .025 * k, 4, .012, i)
def moon(x=0, z=0, k=1, y=0):
    pts = arc(x + .14 * k, z + .05 * k, .58 * k, 62, 298, 22); finish(roll(pts, .3 * k, y, lambda f: .16 + .84 * math.sin(math.pi * f) ** .8), "moon", .03 * k, 6)
def star(x, z, k): finish([ball(x, z, k, -.1)], "moon", .02, 3, .005)
def cloud(x=0, z=0, k=1, y=0, name="cloud"):
    finish([ball(x + a * k, z + b * k, r * k, y, .75) for a, b, r in ((-.52, -.14, .34), (-.16, .16, .44), (.3, .06, .38), (.62, -.16, .29), (.05, -.2, .36), (-.3, -.22, .3), (.36, -.24, .3))], name, .03 * k, 7, .02, 2)
def I_sun(): sun()
def I_moon(): moon(); star(.5, .5, .085); star(.72, .1, .06); star(.36, .02, .05)
def I_cloud(): sun(.34, .3, .72, .35); cloud(-.12, -.22, .95, -.1)
def I_cloudn(): moon(.4, .34, .72, .35); cloud(-.12, -.22, .95, -.1)
def I_gather(): cloud(.24, .24, .8, .4, "grey"); cloud(-.12, -.18, .98, -.1)
def I_rain():
    cloud(0, .25, 1, 0, "grey")
    for i, (x, z) in enumerate(((-.5, -.42), (0, -.55), (.48, -.42))): finish(roll([(x + .06, z + .16), (x - .05, z - .16)], .13, 0, lambda f: .45 + .6 * f), "rain", .025, 4, .01, i)
def I_wind():
    finish(roll([(-.85, .28)] + [(.05, .28)] + arc(.12, .56, .28, -90, 170), .115), "wind", .028, 5); finish(roll([(-.6, -.06), (.42, -.06)] + arc(.5, -.36, .3, 90, -170), .115), "cloud", .028, 5, seed=2); finish(roll([(-.8, -.42), (-.1, -.42)], .1), "wind", .028, 5, seed=4)
def I_after():
    for r, c in ((.86, "red"), (.66, "yellow"), (.46, "green"), (.27, "blue")): finish(roll(arc(0, -.35, r, 0, 180, 18), .105), c, .028, 4)
    cloud(-.68, -.42, .42, -.25); cloud(.68, -.42, .42, -.25)
def I_mist():
    sun(0, .42, .62, .3)
    for i, (a, b, z) in enumerate(((-.8, .7, .1), (-.6, .85, -.25), (-.85, .5, -.6))): finish(roll([(a + (b - a) * t / 8, z + .05 * math.sin(t * 1.3 + i)) for t in range(9)], .12, -.1), "mist", .028, 5, seed=i)
def I_evening(): sun(0, -.12, .95, .3, True); finish([ball(-.45, -.95, .72, 0, .5), ball(.5, -1.02, .74, -.1, .5)] , "green", .035, 6); crop()
def crop():
    bpy.ops.mesh.primitive_cube_add(size=4, location=(0, 0, -2.72)); c = bpy.context.object; c.hide_render = True
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o is not c: m = o.modifiers.new("b", "BOOLEAN"); m.object = c; m.operation = "DIFFERENCE"
def I_map():
    # a folded map: three leaves, a trail of dots and a pin
    w, h = .58, 1.24
    for i in range(3):
        bpy.ops.mesh.primitive_cube_add(size=1, location=((i - 1) * w * .97, 0, (-.05, .05, -.05)[i])); o = bpy.context.object; o.scale = (w * 1.12, .13, h); o.rotation_euler = (0, 0, math.radians((26, -26, 26)[i])); finish([o], "cream" if i != 1 else "slab", .028, 5, .016, i)
    for p, r in (((-.62, -.42), .2), ((.64, .36), .22)): finish([ball(p[0], p[1], r, -.16, .35)], "green", .025, 4)
    for i, p in enumerate(((-.68, .12), (-.47, .26), (-.22, .2), (-.04, .0), (.02, -.24), (.2, -.4))): finish([ball(p[0], p[1], .062, -.2, .7)], "brown", .018, 3, .004)
    finish(roll([(.5, -.36), (.52, -.08)], .1, -.3, lambda f: .3 + .7 * f) + [ball(.52, .08, .2, -.3, .85)], "red", .022, 4, .008); finish([ball(.52, .09, .075, -.47, .6)], "cream", .016, 3, .003)
def I_menu(cs=("clay", "gold", "clay")):
    for i, c in enumerate(cs): finish(roll([(-.6, .48 - i * .48 + .02 * (i % 2)), (.6, .48 - i * .48 - .03 * (i - 1))], .17), c, .028, 6, .03, i + 3)
def I_close(c="clay"): finish(roll([(-.48, -.48), (.48, .48)], .17) + roll([(-.48, .48), (.48, -.48)], .17), c, .028, 6, .025)
def I_task():
    o = slab(1.1, 1.35, .12, .08, "cream", 0, .015, 1)
    for z in (.68, -.68): finish(roll([(-.68, z), (.68, z)], .14, -.04), "slab", .028, 5, .015, z)
    for i, z in enumerate((.3, 0, -.3)): finish(roll([(-.12, z), (.36 - .12 * (i == 2), z)], .055, -.1), "brown", .02, 3, .005); finish([ball(-.34, z, .085, -.1, .6)], "gold" if i < 2 else "stone2", .02, 3, .004)
def I_pause(c="clay"):
    for x in (-.3, .3): finish(roll([(x, -.5), (x, .5)], .2), c, .03, 6, .025, x)
def I_gear():
    p = roll(arc(0, 0, .42, 0, 360, 30), .2)
    for i in range(8): a = i * math.pi / 4; p += roll([(math.cos(a) * .55, math.sin(a) * .55), (math.cos(a) * .76, math.sin(a) * .76)], .15)
    finish(p, "stone2", .028, 5, .015)
def I_menul(): I_menu(("cream", "gold", "cream"))
def I_closel(): I_close("cream")
def I_pausel(): I_pause("gold")
def P_stone(w, h, seed=0, rad=None): slab(w, h, .8, rad or min(w, h) * .46, "stone", .4, .035, seed, .05, 34, .05, bump=.16, scale=2.2)
def P_plank(w, h, n=1, hang=True, seed=0):
    gap = h / n
    for i in range(n): slab(w * (1 - .015 * (i % 2)), gap * .985, .5, .2, "wood", .4, .045, seed + i * 3, .045, 16, .03, grain="wood", bump=.5, scale=4)
    if n == 1: pass
    for i, o in enumerate([o for o in bpy.data.objects if o.type == "MESH"]): o.location.z = h / 2 - gap * (i + .5)
    if hang:
        for x in (-w * .36, w * .36): finish(roll([(x, h / 2 - .14), (x + .01, h / 2 + .62)], .065, .2), "rope", .022, 3, .02, x); finish(roll(arc(x, h / 2 - .16, .09, 0, 360, 10), .05, .16), "rope", .02, 3, .01)
def P_card(w, h, seed=0): slab(w, h, .34, .32, "slab", .4, .025, seed, .045, 8, .01, bump=.3, scale=2.5)
def rr(w, h, rad): 
    v = []
    for cx, cz, a in ((w / 2 - rad, h / 2 - rad, 0), (-w / 2 + rad, h / 2 - rad, 90), (-w / 2 + rad, -h / 2 + rad, 180), (w / 2 - rad, -h / 2 + rad, 270)): v += arc(cx, cz, rad, a, a + 90, 6)
    return v + v[:1]
def put(name, objs, vox=.026, sm=5, wob=.014, seed=0): return finish(objs, name, vox, sm, wob, seed)
def I_play(): put("gold", [flat([(-.52, .72), (.74, 0), (-.52, -.72)], .3)], .026, 14)
def flat(pts, d, y=0):
    me = bpy.data.meshes.new("f"); n = len(pts); pts = pts if sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n)) > 0 else pts[::-1]
    me.from_pydata([(x, y - d / 2, z) for x, z in pts] + [(x, y + d / 2, z) for x, z in pts], [], [list(range(n)), list(range(n, 2 * n))[::-1]] + [[(i + 1) % n, i, n + i, n + (i + 1) % n] for i in range(n)])
    o = bpy.data.objects.new("f", me); bpy.context.collection.objects.link(o); return o
def I_playl(): put("cream", [flat([(-.52, .72), (.74, 0), (-.52, -.72)], .3)], .026, 14)
def I_book():
    put("brown", [flat([(-.92, .6), (.92, .6), (.92, -.62), (-.92, -.62)], .16, .16)], seed=1, sm=8)
    for s in (-1, 1): put("cream", [flat([(s * .03, .5), (s * .4, .62), (s * .8, .54), (s * .8, -.5), (s * .4, -.44), (s * .03, -.54)], .26, -.02)], seed=s + 2, sm=8)
    for s in (-1, 1):
        for z in (.26, .02, -.22): put("stone2", roll([(s * .22, z), (s * .62, z)], .045, -.17), .02, 3, .004)
    put("red", roll([(.0, .56), (.0, -.3), (.02, -.78)], .06, -.18), .02, 3, .01)
def I_badge():
    put("red", [flat([(-.5, .95), (-.12, .95), (.12, .1), (-.2, .1)], .16, .1), flat([(.5, .95), (.12, .95), (-.12, .1), (.2, .1)], .16, .1)], sm=5); put("gold", [ball(0, -.3, .62, 0, .32)], sm=4)
    st = [(math.cos(math.radians(90 + i * 36)) * (.38 if i % 2 == 0 else .18), -.3 + math.sin(math.radians(90 + i * 36)) * (.38 if i % 2 == 0 else .18)) for i in range(10)]; put("cream", [flat(st, .16, -.2)], .02, 4, .005)
def I_star():
    st = [(math.cos(math.radians(90 + i * 36)) * (.95 if i % 2 == 0 else .46), -.04 + math.sin(math.radians(90 + i * 36)) * (.95 if i % 2 == 0 else .46)) for i in range(10)]; put("gold", [flat(st, .36)], .026, 12)
def I_basket():
    put("wood2", roll(arc(0, -.05, .62, 0, 180, 16), .085, .05), sm=4)
    for i in range(4): w = .82 - i * .09; put("rope" if i % 2 == 0 else "stone2", roll([(-w, -.05 - i * .23), (w, -.05 - i * .23)], .145, -.05), sm=4, seed=i)
def I_find():
    put("wood", roll([(.28, -.3), (.78, -.82)], .15), sm=4); put("glass", [ball(-.18, .2, .5, .05, .2)], sm=4); put("gold", roll(arc(-.18, .2, .54, 0, 360, 26), .125, -.05), sm=4)
def I_house():   # flat roofed, as in Nazareth, with a low wall round the roof
    put("cream", [flat([(-.78, .45), (.78, .45), (.78, -.8), (-.78, -.8)], .5)], sm=6); put("clay", roll([(-.84, .52), (.84, .52)], .16, -.08), sm=4); put("wood2", [flat([(-.36, -.12), (.08, -.12), (.08, -.8), (-.36, -.8)], .16, -.28)], .022, 4); put("brown", [ball(.44, -.04, .14, -.26, .4)], .02, 3)
    put("rope", roll([(.52, .62), (.62, .95)], .06, .1) + roll([(.78, .62), (.88, .95)], .06, .1) + roll([(.58, .8), (.82, .8)], .05, .1), .02, 3)
def I_coin():   # a bronze prutah: a plain rim and a palm branch (no cross: the story is before Jesus)
    put("gold", [ball(0, 0, .8, 0, .26)], sm=4); put("sun", roll(arc(0, 0, .66, 0, 360, 30), .1, -.12), sm=4); o = roll([(0, .38), (0, -.4)], .05, -.26)
    for z in (.22, .02, -.18):
        for k in (-1, 1): o += roll([(0, z - .1), (k * .22, z + .08)], .05, -.26)
    put("brown", o, .02, 3, .004)
def I_back(): put("brown", roll([(.3, .62), (-.34, 0), (.3, -.62)], .19), sm=5)
def I_plus(): put("brown", roll([(-.55, 0), (.55, 0)], .19) + roll([(0, -.55), (0, .55)], .19), sm=5)
def I_sound():
    put("clay", [flat([(-.85, .26), (-.5, .26), (-.02, .68), (-.02, -.68), (-.5, -.26), (-.85, -.26)], .4)], sm=7)
    for r in (.34, .66): put("gold", roll(arc(.12, 0, r, -48, 48, 10), .1), sm=4)
def I_mute(): put("clay", [flat([(-.85, .26), (-.5, .26), (-.02, .68), (-.02, -.68), (-.5, -.26), (-.85, -.26)], .4)], sm=7); put("stone2", roll([(.28, .28), (.82, -.28)], .1) + roll([(.28, -.28), (.82, .28)], .1), sm=4)
def I_picture():
    put("wood", roll(rr(1.7, 1.36, .12), .13), sm=4); put("glass", [flat([(-.8, .62), (.8, .62), (.8, -.62), (-.8, -.62)], .1, .06)], sm=2); put("green", [flat([(-.8, -.6), (-.8, -.12), (-.5, .08), (-.15, -.08), (.1, -.26), (.45, -.08), (.8, -.24), (.8, -.6)], .14, -.02)], .022, 8); put("sun", [ball(.32, .24, .2, -.05, .4)], .02, 3)
    c = bpy.data.objects; crop2()
def crop2(): pass
def I_help(): put("clay", roll(arc(0, .36, .4, 165, -50, 16) + [(.04, -.12), (0, -.34)], .16), sm=4); put("clay", [ball(0, -.78, .19, 0, .8)], sm=3)
def I_pad():
    put("stone2", [ball(-.52, -.05, .5, 0, .5), ball(.52, -.05, .5, 0, .5), flat([(-.6, .4), (.6, .4), (.5, -.25), (-.5, -.25)], .42)], sm=8)
    put("brown", roll([(-.72, .06), (-.32, .06)], .07, -.26) + roll([(-.52, .26), (-.52, -.14)], .07, -.26), .02, 3, .004)
    for c, x, z in (("red", .7, .06), ("green", .52, -.12), ("blue", .34, .06), ("yellow", .52, .24)): put(c, [ball(x, z, .1, -.27, .7)], .018, 3, .003)
def I_flag(): put("wood", roll([(-.55, -.9), (-.55, .9)], .1), sm=4); put("red", [flat([(-.5, .82), (.78, .66), (.42, .32), (.78, -.02), (-.5, -.02)], .2, -.03)], sm=6)
def I_reset(): put("clay", roll(arc(0, -.02, .58, 60, 350, 24), .15), sm=4); put("clay", [flat([(.1, .92), (.78, .5), (.12, .12)], .3)], sm=6)
def I_lock(): put("stone2", roll([(-.36, .05)] + arc(0, .28, .36, 180, 0, 12) + [(.36, .05)], .12), sm=4); put("gold", [flat([(-.62, .12), (.62, .12), (.62, -.82), (-.62, -.82)], .42)], sm=9); put("brown", [ball(0, -.26, .13, -.22, .5)] + roll([(0, -.3), (0, -.54)], .06, -.22), .02, 3, .004)
def I_check(): put("green", roll([(-.62, 0), (-.18, -.46), (.66, .52)], .2), sm=5)
# ---- the forty pictures of a journey code (js/cloud.js), and three for cloud saves. Rendered to data/clay/code. ("code" on the command line makes them all)
C.update(leaf="#7f9a4c", leafd="#5f7d3a", olive="#5d6b2e", water="#5b9fce", water2="#8cc4e2", white="#f6efe0", flame="#f7a928", rock="#a89c8a", crust="#c98a45", purple="#6f4a86", pink="#dba4a4", fleece="#f4ead6", face="#4c3626", hill="#93a85a", fishc="#6fa3b5", dough="#e3b878")
def leaf(x, z, a, L=.5, w=.17, y=0):
    return roll([(x + math.cos(a) * L * t / 8, z + math.sin(a) * L * t / 8) for t in range(9)], w, y, lambda f: .25 + .75 * math.sin(math.pi * min(1, f * .9 + .08)))
def I_olive():
    put("wood", roll([(-.85, -.6), (-.4, -.2), (.1, .1), (.72, .56)], .075, .05), .02, 3)
    for i, (x, z, a) in enumerate(((-.5, -.28, 1.9), (-.12, -.02, 2.0), (.3, .25, 2.1), (.66, .5, 1.5), (.05, .08, -.35), (.4, .32, -.2))): put("leaf", leaf(x, z, a, .54, .16, -.03), .02, 4, .01, i)
    put("olive", [ball(-.38, -.62, .25, -.12, .9)], .022, 4); put("olive", [ball(.12, -.5, .25, -.16, .9)], .022, 4, seed=2)
def I_lamp():   # a household oil lamp: low bowl, spout and flame
    b = ball(-.2, -.42, .62, 0, .8); b.scale = (1.1, .8, .58)
    put("clay", [b, flat([(-.52, -.9), (.12, -.9), (.04, -.72), (-.44, -.72)], .6)] + roll([(.2, -.42), (.6, -.34), (.82, -.2)], .2, 0, lambda f: 1.15 - .25 * f) + roll(arc(-.8, -.4, .2, 50, 310, 12), .08), sm=6)
    d = ball(-.2, -.1, .24, -.12, .7); d.scale = (1.2, .7, .4); put("brown", [d], .02, 3)
    put("flame", roll([(.82, .12), (.83, .3), (.79, .55), (.84, .85)], .22, -.05, lambda f: 1 - .85 * f ** 1.3), .02, 5); put("cream", roll([(.82, .12), (.82, .36)], .11, -.25, lambda f: 1 - .6 * f), .016, 3)
def I_river():
    for i, (z, c) in enumerate(((.55, "water2"), (.18, "water"), (-.19, "water2"), (-.56, "water"))): put(c, roll([(-.8 + 1.6 * t / 16, z + .12 * math.sin(t * .8 + i * .5)) for t in range(17)], .19, i * -.03), .026, 5, .012, i)
def I_dove():
    put("white", [ball(-.02, -.2, .46, 0, .75), ball(.18, -.16, .4, 0, .7), ball(.5, .2, .27, 0, .8)] + roll([(-.3, -.24), (-.6, -.3), (-.86, -.22)], .19, 0, lambda f: 1 - .25 * f) + roll([(.3, -.05), (.48, .15)], .27), .026, 7)
    put("cream", roll([(.12, -.1), (-.1, .3), (-.42, .62), (-.72, .78)], .24, -.28, lambda f: 1 - .5 * f) + roll([(.02, -.12), (-.3, .14), (-.72, .36)], .2, -.28, lambda f: 1 - .5 * f), .024, 5)
    put("gold", roll([(.72, .2), (.93, .12)], .08, -.05, lambda f: 1 - .6 * f), .016, 3, .003); put("brown", [ball(.58, .28, .05, -.22, .7)], .012, 2, .001)
def I_rope():
    for i in range(4): put("rope" if i % 2 == 0 else "stone2", roll([(.76 * math.cos(t * math.pi / 14), -.5 + i * .25 + .2 * math.sin(t * math.pi / 14)) for t in range(29)], .13, 0), .022, 4, .01, i)
    put("rope", roll([(.68, -.45), (.82, -.7), (.88, -.86)], .12, -.2), .022, 4)
def I_rock(): put("rock", [ball(-.2, -.25, .62, 0, .8), ball(.38, -.4, .48, 0, .8), ball(.02, .12, .42, 0, .8)], .05, 2, .09, 4)
def I_key(): put("gold", roll(arc(-.45, .2, .34, 0, 360, 20), .14) + roll([(-.18, .02), (.8, -.6)], .12) + roll([(.48, -.4), (.34, -.64)], .1) + roll([(.74, -.56), (.6, -.8)], .1), .024, 4)
def I_bread():   # a round flat loaf, scored across
    put("crust", [ball(0, 0, .86, 0, .32)], .03, 6, .03); [put("dough", roll([(x - .14, -.36), (x + .14, .36)], .07, -.26), .02, 3, .006, i) for i, x in enumerate((-.36, 0, .36))]
def I_fish():
    b = ball(.08, 0, .56, 0, .5); b.scale = (1.22, .5, .72); put("fishc", [b] + [flat([(-.5, 0), (-.94, .42), (-.8, 0), (-.94, -.42)], .2)], .026, 6); put("water2", [flat([(-.1, .36), (.36, .34), (.0, .66)], .14, .02), flat([(-.02, -.34), (.3, -.34), (.02, -.6)], .14, .02)], .022, 4)
    put("white", [ball(.5, .1, .1, -.24, .6)], .016, 3, .002); put("brown", [ball(.52, .1, .05, -.31, .6)], .012, 2, .001); put("water2", roll(arc(.12, 0, .34, -48, 48, 8), .035, -.26), .016, 2, .003)
def I_boat():
    put("wood", [flat([(-.92, -.2), (.92, -.2), (.62, -.72), (-.62, -.72)], .6)], .03, 7); put("wood2", roll([(-.9, -.16), (.9, -.16)], .08, -.1), .022, 3); put("wood2", roll([(0, -.2), (0, .86)], .07, .05), .022, 3)
    put("cream", [flat([(.08, .8), (.08, -.02), (.74, .0), (.5, .46)], .14)], .024, 5); put("cream", [flat([(-.08, .66), (-.08, -.02), (-.6, .0)], .14)], .024, 5, seed=2)
def I_sheep():
    put("face", roll([(-.36, -.4), (-.36, -.78)], .11, .05) + roll([(.28, -.4), (.28, -.78)], .11, .05), .022, 3)
    put("fleece", [ball(x, z, r, 0, .8) for x, z, r in ((-.42, -.1, .38), (-.1, .1, .42), (.26, -.02, .38), (-.1, -.24, .42), (-.5, .12, .28), (.2, -.26, .32))], .03, 5, .02); h = ball(.6, .16, .25, -.12, .8); h.scale = (.9, .8, 1.15); put("face", [h] + leaf(.46, .3, 2.6, .3, .1, -.14), .02, 4); put("fleece", [ball(.52, .4, .19, -.06, .8)], .024, 4); put("white", [ball(.66, .22, .05, -.32, .6)], .012, 2, .001)
def I_tree(): put("wood", roll([(0, -.9), (.02, -.4), (-.02, 0)], .17), .026, 4); put("leafd", [ball(x, z, r, 0, .8) for x, z, r in ((-.4, .12, .38), (.4, .14, .38), (0, .46, .44), (0, .1, .42))], .03, 5, .04)
def I_palm():
    put("wood", roll([(-.1, -.9), (.0, -.4), (.06, .2)], .13, .05, lambda f: 1.15 - .35 * f), .024, 3, .02)
    for i, (a, b) in enumerate(((-.82, .02), (-.62, .56), (-.05, .72), (.6, .56), (.86, .06))): put("leaf" if i % 2 else "leafd", roll([(.06, .26), (.06 + (a - .06) * .55, .3 + (b - .2) * .8 + .1), (a, b)], .17, -.04 * i, lambda f: .5 + .9 * math.sin(math.pi * (f * .85 + .1)) if f < .95 else .35), .024, 4, .012, i)
def I_lily():
    put("leafd", roll([(0, -.92), (.02, -.1)], .07, .05) , .02, 3); put("leaf", leaf(.02, -.75, .75, .62, .13), .02, 4); put("leaf", leaf(.0, -.8, 2.4, .6, .13), .02, 4, seed=2)
    for i, a in enumerate((2.65, 2.1, 1.57, 1.04, .49)): put("white", leaf(0, -.05, a, .86, .2, (.08, -.02, .1, -.02, .08)[i]), .022, 4, .008, i)
    put("gold", roll([(0, .05), (0, .42)], .06, -.24) + [ball(0, .46, .09, -.24)], .018, 3, .003)
def I_grape():
    for i, (x, z) in enumerate(((-.42, .22), (0, .26), (.42, .22), (-.22, -.1), (.22, -.1), (0, -.42), (-.0, -.02), (0, -.74))): put("purple", [ball(x, z, .25, -.05 * (i % 3), .9)], .024, 3, .006, i)
    put("wood", roll([(0, .4), (.05, .9)], .06, .05), .02, 3); put("leaf", [ball(.36, .62, .24, -.05, .35), ball(.56, .5, .18, -.05, .35), ball(.3, .5, .18, -.05, .35)], .022, 4)
def I_fig():
    put("purple", [ball(0, -.3, .56, 0, .9)] + roll([(0, .0), (0, .55)], .34, 0, lambda f: 1 - .62 * f), .028, 7); put("leafd", roll([(0, .52), (.06, .84)], .09), .02, 3); put("pink", roll([(-.26, .1), (-.34, -.4)], .03, -.46) + roll([(.26, .1), (.34, -.4)], .03, -.46), .014, 2, .003)
def I_wheat():
    put("rope", roll([(-.1, -.92), (.0, 0), (.02, .3)], .055, .06), .018, 3)
    for i in range(4):
        for k in (-1, 1): put("gold", leaf(.0, -.12 + i * .22, math.pi / 2 - k * .62, .42, .13, -.02 * i), .02, 3, .006, i + k)
    put("sun", leaf(.01, .58, math.pi / 2, .36, .13, -.06), .02, 3)
def I_jar():
    put("clay", [ball(0, -.26, .58, 0, .85)] + roll([(0, .1), (0, .56)], .3, 0, lambda f: 1.1 - .3 * f) + roll(arc(-.4, .3, .24, 60, 260, 10), .075) + roll(arc(.4, .3, .24, 120, -80, 10), .075) + [flat([(-.34, -.92), (.34, -.92), (.28, -.7), (-.28, -.7)], .5)], .026, 5); put("rope", roll(arc(0, .62, .26, 0, 360, 16), .08, -.02), .02, 3); put("cream", roll([(-.5, -.18), (.5, -.18)], .045, -.5), .016, 2)
def I_cup():
    put("stone2", [flat([(-.58, .62), (.58, .62), (.4, -.12), (-.4, -.12)], .7)] + roll([(0, -.1), (0, -.62)], .12) + [flat([(-.42, -.62), (.42, -.62), (.42, -.8), (-.42, -.8)], .5)], .028, 9); d = ball(0, .62, .5, -.1, .7); d.scale = (1, .7, .22); put("purple", [d], .02, 3)
def I_well():
    for r in range(3):
        for i in range(4 if r % 2 else 3): n = 4 if r % 2 else 3; w = 1.5 / n; put("stone" if (i + r) % 2 else "stone2", [flat([(-.75 + i * w + .03, -.86 + r * .3), (-.75 + (i + 1) * w - .03, -.86 + r * .3), (-.75 + (i + 1) * w - .03, -.6 + r * .3), (-.75 + i * w + .03, -.6 + r * .3)], .5)], .024, 5, .012, i + r)
    put("wood", roll([(-.62, .0), (-.62, .8)], .09) + roll([(.62, .0), (.62, .8)], .09) + roll([(-.74, .8), (.74, .8)], .1), .022, 3); put("rope", roll([(0, .76), (0, .4)], .045, -.05), .016, 2); put("clay", [ball(0, .26, .2, -.05, .9)], .02, 3)
def I_hill(): put("hill", [ball(-.34, -.62, .62, .1, .5), ball(.36, -.56, .56, 0, .5)], .03, 5, .02); sun(.1, .42, .5, .3); crop()
def I_ring(): put("gold", roll(arc(0, -.18, .54, 0, 360, 28), .15), .024, 4); put("red", [ball(0, .56, .26, -.04, .8)], .022, 2, .006)
def I_net():
    for i in range(4): put("rope", roll([(-.72 + i * .02, .5 - i * .36), (.0, .4 - i * .36), (.72, .5 - i * .36)], .05), .018, 2, .004, i); put("stone2", roll([(-.6 + i * .4, .62), (-.55 + i * .37, -.68)], .05, -.05), .018, 2, .004, i)
    put("wood", roll([(-.86, .62), (.86, .62)], .1, -.05), .022, 3)
    for i in range(4): put("rock", [ball(-.55 + i * .37, -.76, .11, -.05)], .02, 3, .004)
def I_door():
    put("stone2", roll([(-.62, -.86), (-.62, .3)] + arc(0, .3, .62, 180, 0, 12) + [(.62, -.86)], .16), .026, 4); put("wood", [flat([(-.5, -.88), (.5, -.88), (.5, .3)] + arc(0, .3, .5, 0, 180, 10)[1:-1] + [(-.5, .3)], .2, .02)], .024, 3)
    for x in (-.17, .17): put("wood2", roll([(x, -.82), (x, .68)], .028, -.12), .014, 1, .002)
    put("gold", roll(arc(.32, -.2, .09, 0, 360, 10), .035, -.18), .012, 2, .001)
def I_tent():
    put("cream", [flat([(-.92, -.72), (.92, -.72), (.0, .72)], .4)], .028, 6); put("wood2", [flat([(-.28, -.74), (.28, -.74), (0, .16)], .2, -.16)], .022, 4); put("clay", roll([(-.92, -.72), (0, .74)], .07, -.2) + roll([(.92, -.72), (0, .74)], .07, -.2), .02, 3); put("wood", roll([(-.02, .66), (.12, .94)], .05) + roll([(.02, .66), (-.12, .94)], .05), .018, 2)
def I_scroll():
    put("cream", [flat([(-.56, .62), (.56, .62), (.56, -.62), (-.56, -.62)], .16)], .024, 4); put("slab", roll([(-.66, .66), (.66, .66)], .17, -.04) + [], .026, 3); put("slab", roll([(-.66, -.66), (.66, -.66)], .17, -.04), .026, 3, seed=2)
    for i, w in enumerate((.36, .3, .36)): put("brown", roll([(-w, .28 - i * .26), (w, .28 - i * .26)], .045, -.12), .016, 2, .003, i)
    put("wood", roll([(-.9, .66), (-.8, .66)], .09) + roll([(.9, .66), (.8, .66)], .09) + roll([(-.9, -.66), (-.8, -.66)], .09) + roll([(.9, -.66), (.8, -.66)], .09), .02, 2)
def I_crown():
    put("gold", [flat([(-.78, -.55), (.78, -.55), (.84, .42), (.42, -.02), (0, .62), (-.42, -.02), (-.84, .42)], .34)], .026, 5); put("sun", roll([(-.78, -.52), (.78, -.52)], .13, -.08), .022, 3)
    for x, c in ((-.42, "blue"), (0, "red"), (.42, "blue")): put(c, [ball(x, -.52, .1, -.22, .7)], .016, 2, .002)
def I_harp():
    put("wood", roll([(-.5, -.8), (-.62, .1), (-.56, .74)], .13) + roll([(-.56, .74), (.0, .5), (.62, .72)], .12) + roll([(.62, .72), (.4, -.1), (-.46, -.78)], .14), .024, 4)
    for i, (x, a, b) in enumerate(((-.32, .58, -.6), (-.1, .48, -.44), (.12, .46, -.28), (.32, .54, -.08))): put("cream", roll([(x, a), (x, b)], .028, -.02), .014, 1, .001)
def I_nest():
    for i, x in enumerate((-.34, .02, .38)): e = ball(x, .06, .24, -.02 * i, .9); e.scale = (.85, .8, 1.15); put("water2" if i != 1 else "white", [e], .02, 3, .003, i)
    for i in range(4): w = .84 - i * .1; put("wood" if i % 2 else "rope", roll([(-w, -.08 - i * .17 + .06), (0, -.14 - i * .17), (w, -.08 - i * .17 + .06)], .125, -.12), .024, 3, .03, i)
def I_honey():   # honeycomb, dripping
    for i, (x, z) in enumerate(((-.36, .5), (.36, .5), (0, -.02 + .0), (-.72, -.0), (.72, -.0), (-.36, -.52), (.36, -.52))): put("gold", roll([(x + math.cos(math.radians(30 + a * 60)) * .34, z + math.sin(math.radians(30 + a * 60)) * .34) for a in range(7)], .085, 0), .02, 3, .006, i)
    for x, z in ((-.36, .5), (0, -.02), (.72, 0), (-.36, -.52)): put("flame", [ball(x, z, .27, .02, .4)], .022, 3)
def I_feather():
    put("white", roll([(-.5, -.5), (-.1, .0), (.3, .42), (.62, .8)], .3, 0, lambda f: .45 + .75 * math.sin(math.pi * (f * .8 + .12))), .028, 6); put("stone2", roll([(-.86, -.9), (-.4, -.36), (.2, .3), (.46, .6)], .045, -.36), .018, 2, .004)
def I_fire():
    put("wood", roll([(-.62, -.8), (.5, -.52)], .13) + [], .022, 3); put("wood2", roll([(.62, -.8), (-.5, -.52)], .13, -.12), .022, 3)
    put("clay", roll([(0, -.4), (-.04, .1), (.08, .5), (.0, .88)], .46, .05, lambda f: 1 - .88 * f ** 1.2), .028, 5); put("flame", roll([(.0, -.4), (.05, 0), (-.03, .42)], .32, -.22, lambda f: 1 - .82 * f), .024, 4); put("cream", roll([(0, -.42), (0, -.06)], .17, -.42, lambda f: 1 - .7 * f), .018, 3)
def I_ladder():
    put("wood", roll([(-.44, -.9), (-.34, .9)], .1) + roll([(.44, -.9), (.34, .9)], .1), .022, 3)
    for i in range(5): put("rope", roll([(-.42, -.62 + i * .31), (.42, -.62 + i * .31)], .08, -.08), .02, 3, .006, i)
def I_saved(): cloud(0, .05, 1.08); put("green", roll([(-.36, .0), (-.1, -.28), (.42, .3)], .13, -.62), .022, 4)
def I_waiting(): cloud(0, .05, 1.08, 0, "grey"); [put("cream", [ball(x, .02, .11, -.6)], .02, 2) for x in (-.3, 0, .3)]
CODE = "olive lamp river dove rope rock key star moon sun cloud basket coin house bread fish boat sheep tree palm lily grape fig wheat jar cup well hill ring net door tent scroll crown harp nest honey feather fire ladder".split()
def B_btn(c): slab(4.2, 1.9, .62, .5, c, .3, .03, 3, .04, 16, .008, bump=.22, scale=2.4)
def B_round(c): slab(2, 2, .62, .99, c, .3, .03, 5, .035, 16, .01, bump=.2, scale=2.4)
def B_note():
    slab(5, 3.4, .4, .5, "dark2", .3, .02, 6, .04, 12, .006, bump=.25, scale=2.4); put("gold", roll(rr(4.84, 3.24, .46), .085, .06), .024, 4, .012)
def P_beta():
    # the BETA badge for the logos and title screens: a blue clay plaque with a rolled gold rim and pressed cream letters (font: Lilita One, BETA_FONT)
    import os
    slab(4.3, 1.9, .5, .55, "beta", 0, .035, 5, .035, 6, .02)
    w, h, r = 4.24 / 2, 1.84 / 2, .55; pts = []
    for cx, cz, a in ((w - r, h - r, 0), (-w + r, h - r, 90), (-w + r, -h + r, 180), (w - r, -h + r, 270)): pts += arc(cx, cz, r, a, a + 90, 8)
    finish(roll(pts + [pts[0]], .15, -.2), "gold", .03, 5, .02, 3)
    f = bpy.data.fonts.load(os.environ["BETA_FONT"]); x = -1.68
    for i, ch in enumerate("BETA"):
        cu = bpy.data.curves.new(ch, "FONT"); cu.body = ch; cu.font = f; cu.size = 1.56; cu.extrude = .16; cu.bevel_depth = .05; cu.bevel_resolution = 2
        o = bpy.data.objects.new(ch, cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); wd = o.dimensions.x; lo = min(c[0] for c in o.bound_box)
        o.location = (x - lo, -.4, -.56 + (.03 if i % 2 else -.02)); o.rotation_euler = (math.pi / 2, math.radians((-2, 1.5, -1, 2)[i]), 0); x += wd + .06
        finish([o], "cream", .028, 3, .012, i + 11)
W = { "beta": (P_beta, 4.9, 2.5, 980),  # name: (piece, width, height of the picture in units, pixels wide)
  **{n: (globals()["I_" + n], 2.15, 2.15, 224) for n in "sun moon cloud cloudn gather rain wind after mist evening map menu menul close closel pausel task pause gear".split()},
  "stone": (lambda: P_stone(2, 2, 1), 2.3, 2.3, 256), "stone2": (lambda: P_stone(2, 1.94, 6), 2.3, 2.3, 256), "stonewide": (lambda: P_stone(5.6, 1.75, 3), 6, 2.05, 640), "stonecard": (lambda: P_stone(6.4, 4.2, 5, .8), 6.8, 4.6, 760), "stonetray": (lambda: P_stone(4.4, 4.6, 8, .7), 4.8, 5, 560),
  "wood": (lambda: P_plank(2, 1.72, 1, True, 1), 2.2, 2.5, 256), "woodwide": (lambda: P_plank(5.4, 1.5, 1, True, 4), 5.7, 2.3, 640), "woodcard": (lambda: P_plank(6.4, 4, 2, True, 2), 6.7, 4.9, 760), "woodtray": (lambda: P_plank(4.4, 4.5, 4, True, 5), 4.7, 5.4, 560),
  **{n: (globals()["I_" + n], 2.15, 2.15, 224) for n in "play playl book badge star basket find house coin back plus sound mute picture help pad flag reset lock check".split()},
  **{"code/" + n: (globals()["I_" + n], 2.15, 2.15, 192) for n in CODE + ["saved", "waiting"]}, "code/cloud": (lambda: cloud(0, 0, 1.08), 2.15, 2.15, 192),
  "slab": (lambda: slab(6, 6, .4, .52, "slab", .4, .025, 3, .05, 12, .007, bump=.3, scale=2.5), 6.24, 6.24, 720), "btn": (lambda: B_btn("btn"), 4.44, 2.2, 444), "btngold": (lambda: B_btn("btngold"), 4.44, 2.2, 444), "btnclay": (lambda: B_btn("terra"), 4.44, 2.2, 444),
  "round": (lambda: B_round("btn"), 2.2, 2.2, 224), "roundgold": (lambda: B_round("btngold"), 2.2, 2.2, 224), "note": (B_note, 5.24, 3.7, 560),
  "card": (lambda: P_card(6.4, 4.0, 2), 6.7, 4.3, 760), "cardtray": (lambda: P_card(4.4, 4.5, 4), 4.7, 4.8, 560) }
for name, (fn, w, h, px) in W.items():
    if ONLY and name not in ONLY and not ("code" in ONLY and name.startswith("code/")): continue
    reset(); _m.clear(); fn(); sc = bpy.context.scene
    dz = {"wood": .39, "woodwide": .39, "woodcard": .42, "woodtray": .42}.get(name, 0)
    cd = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); cd.type = "ORTHO"; cd.ortho_scale = max(w, h); el = math.radians(9); cam.location = (0, -12 * math.cos(el), dz + 12 * math.sin(el)); cam.rotation_euler = (math.pi / 2 - el, 0, 0); sc.camera = cam
    def light(e, size, loc, col):
        L = bpy.data.lights.new("l", "AREA"); L.energy = e; L.size = size; L.color = col; o = bpy.data.objects.new("l", L); o.location = loc; o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
    light(620, 2.2, (-4, -5, 6), (1, .93, .8)); light(120, 6, (5, -6, 0), (.8, .88, 1))
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (1, .95, .88, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = .55
    sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x = px; sc.render.resolution_y = round(px * h / w); sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True)
