# The clay kit for every menu: slabs and buttons (stretched as nine pieces by css/clay.css) and icons, modeled and rendered in Blender.
# Grown from make_hud.py (the map, menu and weather pieces of the village screen).
# python make_hud.py <out dir> [names...]     each piece is a see-through PNG, lit from the top left like the village
import bpy, sys, math, random
from mathutils import Vector, noise
OUT = sys.argv[1]; ONLY = sys.argv[2:]
C = dict(gold="#f0a92c", sun="#f7bd3a", moon="#f2e2b4", cloud="#f3efe4", grey="#aab2bb", dark="#7f8b98", rain="#4f8fc4", wind="#8fb6cc", clay="#c4663a", brown="#7b4a2a",
  cream="#f3e4c2", green="#8aa253", red="#c8472f", yellow="#edb53c", blue="#5f86c0", night="#3d4d86", stone="#cdc2ad", stone2="#c9b48c", wood="#935429", wood2="#7d4a26", rope="#cfa468", slab="#f1dfba", ink="#5a3820", terra="#c06a3e", dark2="#4e301b", btn="#f6e6c4", btngold="#f3b93c", glass="#9cc4cc", mist="#d9d3c4")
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
def B_btn(c): slab(4.2, 1.9, .62, .5, c, .3, .03, 3, .04, 16, .008, bump=.22, scale=2.4)
def B_round(c): slab(2, 2, .62, .99, c, .3, .03, 5, .035, 16, .01, bump=.2, scale=2.4)
def B_note():
    slab(5, 3.4, .4, .5, "dark2", .3, .02, 6, .04, 12, .006, bump=.25, scale=2.4); put("gold", roll(rr(4.84, 3.24, .46), .085, .06), .024, 4, .012)
W = {  # name: (piece, width, height of the picture in units, pixels wide)
  **{n: (globals()["I_" + n], 2.15, 2.15, 224) for n in "sun moon cloud cloudn gather rain wind after mist evening map menu menul close closel pausel task pause gear".split()},
  "stone": (lambda: P_stone(2, 2, 1), 2.3, 2.3, 256), "stone2": (lambda: P_stone(2, 1.94, 6), 2.3, 2.3, 256), "stonewide": (lambda: P_stone(5.6, 1.75, 3), 6, 2.05, 640), "stonecard": (lambda: P_stone(6.4, 4.2, 5, .8), 6.8, 4.6, 760), "stonetray": (lambda: P_stone(4.4, 4.6, 8, .7), 4.8, 5, 560),
  "wood": (lambda: P_plank(2, 1.72, 1, True, 1), 2.2, 2.5, 256), "woodwide": (lambda: P_plank(5.4, 1.5, 1, True, 4), 5.7, 2.3, 640), "woodcard": (lambda: P_plank(6.4, 4, 2, True, 2), 6.7, 4.9, 760), "woodtray": (lambda: P_plank(4.4, 4.5, 4, True, 5), 4.7, 5.4, 560),
  **{n: (globals()["I_" + n], 2.15, 2.15, 224) for n in "play playl book badge star basket find house coin back plus sound mute picture help pad flag reset lock check".split()},
  "slab": (lambda: slab(6, 6, .4, .52, "slab", .4, .025, 3, .05, 12, .007, bump=.3, scale=2.5), 6.24, 6.24, 720), "btn": (lambda: B_btn("btn"), 4.44, 2.2, 444), "btngold": (lambda: B_btn("btngold"), 4.44, 2.2, 444), "btnclay": (lambda: B_btn("terra"), 4.44, 2.2, 444),
  "round": (lambda: B_round("btn"), 2.2, 2.2, 224), "roundgold": (lambda: B_round("btngold"), 2.2, 2.2, 224), "note": (B_note, 5.24, 3.7, 560),
  "card": (lambda: P_card(6.4, 4.0, 2), 6.7, 4.3, 760), "cardtray": (lambda: P_card(4.4, 4.5, 4), 4.7, 4.8, 560) }
for name, (fn, w, h, px) in W.items():
    if ONLY and name not in ONLY: continue
    reset(); _m.clear(); fn(); sc = bpy.context.scene
    dz = {"wood": .39, "woodwide": .39, "woodcard": .42, "woodtray": .42}.get(name, 0)
    cd = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); cd.type = "ORTHO"; cd.ortho_scale = max(w, h); el = math.radians(9); cam.location = (0, -12 * math.cos(el), dz + 12 * math.sin(el)); cam.rotation_euler = (math.pi / 2 - el, 0, 0); sc.camera = cam
    def light(e, size, loc, col):
        L = bpy.data.lights.new("l", "AREA"); L.energy = e; L.size = size; L.color = col; o = bpy.data.objects.new("l", L); o.location = loc; o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
    light(620, 2.2, (-4, -5, 6), (1, .93, .8)); light(120, 6, (5, -6, 0), (.8, .88, 1))
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (1, .95, .88, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = .55
    sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x = px; sc.render.resolution_y = round(px * h / w); sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.filepath = f"{OUT}/{name}.png"; bpy.ops.render.render(write_still=True)
