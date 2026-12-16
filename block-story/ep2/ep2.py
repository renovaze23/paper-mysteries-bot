"""Block Story Episode 2: "NEVER LOOK AT THE SKY AT NOON" (narrated, Thai).

Every shot is rendered either as one still (the assembly adds the camera move) or as a short
clip at 12 fps (limited animation; the assembly holds each frame for 2 video frames).

Run from block-story/:
  python3 ep2/ep2.py PCT SPP SHOT [SHOT ...]      e.g.  python3 ep2/ep2.py 70 32 S01 S02
  python3 ep2/ep2.py 25 4 all --preview            (quick layout check: first frame of every shot)
"""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); BS = os.path.dirname(HERE); sys.path.insert(0, BS)
import bpy, bmesh
from mathutils import Vector, Euler
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import scene3d as S
import scene_real as R
import face_rig as FR
from scene3d import box, cyl, plane, empty, attach, img_mat
from scene_real import pbr, concrete, knit

OUT = os.path.join(BS, "out", "ep2"); FACE = os.path.join(OUT, "face"); SHOTS_DIR = os.path.join(OUT, "shots")
for d in (OUT, FACE, SHOTS_DIR): os.makedirs(d, exist_ok=True)
TEX = R.TEX
THAI = os.path.join(BS, "fonts", "kanit-thai-800-normal.woff")
random.seed(5)

KID = (0.05, 10.35)          # where Ton stands at noon (middle of the road)
ROAD_Z = 0.05
PUD = (0.0, 9.55)            # puddle centre
SIREN = (-1.6, 6.2)
HOUSE_LIFT = (7.0, 19.5)

def ss(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def lerp(a, b, t): return a + (b - a) * t

# ------------------------------------------------------------------ textures
def sign_png(path, w=900, h=1100):
    im = Image.new("RGBA", (w, h), (238, 238, 232, 255)); d = ImageDraw.Draw(im)
    d.rectangle([30, 30, w - 30, h - 30], outline=(20, 20, 20), width=18)
    d.rectangle([70, 70, w - 70, 330], fill=(178, 28, 32))
    def ctext(t, y, size, c):
        f = ImageFont.truetype(THAI, size)
        d.text(((w - d.textlength(t, font=f)) / 2, y), t, font=f, fill=c)
    ctext("กฎของเมือง", 120, 120, (255, 255, 255))
    ctext("ห้ามมอง", 380, 175, (20, 20, 20))
    ctext("ท้องฟ้า", 580, 175, (178, 28, 32))
    ctext("ตอนเที่ยง", 790, 165, (178, 28, 32))
    im.filter(ImageFilter.GaussianBlur(0.6)).save(path)

def clock_png(path, hh, mm, sec, n=800):
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = n / 2
    d.ellipse([8, 8, n - 8, n - 8], fill=(20, 20, 22, 255))
    d.ellipse([40, 40, n - 40, n - 40], fill=(242, 238, 228, 255))
    f = ImageFont.truetype(S.FONT, 70)
    for k in range(60):
        a = math.radians(k * 6); r0 = c - 62 if k % 5 else c - 92
        d.line([(c + r0 * math.sin(a), c - r0 * math.cos(a)), (c + (c - 52) * math.sin(a), c - (c - 52) * math.cos(a))],
               fill=(30, 30, 30), width=12 if k % 5 == 0 else 4)
    for k in range(1, 13):
        a = math.radians(k * 30); r = c - 150; t = str(k)
        d.text((c + r * math.sin(a) - d.textlength(t, font=f) / 2, c - r * math.cos(a) - 42), t, font=f, fill=(25, 25, 25))
    def hand(angle, length, width, col):
        a = math.radians(angle)
        d.line([(c - 0.15 * length * math.sin(a), c + 0.15 * length * math.cos(a)),
                (c + length * math.sin(a), c - length * math.cos(a))], fill=col, width=width)
    hand((hh % 12) * 30 + mm * 0.5, c * 0.5, 26, (20, 20, 20))
    hand(mm * 6 + sec * 0.1, c * 0.78, 18, (20, 20, 20))
    hand(sec * 6, c * 0.82, 7, (200, 30, 30))
    d.ellipse([c - 22, c - 22, c + 22, c + 22], fill=(200, 30, 30))
    im.save(path)

# ------------------------------------------------------------------ helpers
def new_objs(fn, *a, **k):
    before = set(bpy.data.objects[:]); r = fn(*a, **k)
    return [o for o in bpy.data.objects if o not in before], r

GROUPS = {}
def group(name, objs):
    GROUPS.setdefault(name, []).extend(objs)

def show(name, v=True):
    for o in GROUPS.get(name, []):
        o.hide_render = not v

def obox(name, loc, dims, m, bevel=0.05, rot=(0, 0, 0), parent=None, grp=None):
    o = box(name, loc, dims, m, bevel, rot, parent)
    if grp: group(grp, [o])
    return o

def emis_mat(name, color, strength=1.0, rough=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Emission Color"].default_value = (*color, 1); b.inputs["Emission Strength"].default_value = strength
    return m

# ------------------------------------------------------------------ people
class Person:
    def __init__(self, name, hood=None, hair=None, iris=None, brow=None, freckles=True, skin=None):
        objs, root = new_objs(R.build_kid, {})
        self.objs = objs; self.root = root; root.name = name
        base = lambda o: o.name.split(".")[0]
        find = lambda n: [o for o in objs if base(o) == n][0]
        self.head = find("head")
        self.sh = {sx: find(f"shoulder{sx}") for sx in (-1, 1)}
        self.hp = {sx: find(f"hip{sx}") for sx in (-1, 1)}
        repl = {}
        if hood:
            repl["hoodie2"] = knit(name + "_hood", hood, tuple(min(1, c * 2.2) for c in hood))
            repl["rib"] = knit(name + "_rib", tuple(c * 0.7 for c in hood), tuple(min(1, c * 1.6) for c in hood), 900)
        if hair:
            repl["hair2"] = pbr(name + "_hair", hair, rough=0.42, noise=0.3, scale=60, bump=0.3, tint2=tuple(c * 0.55 for c in hair))
        if skin:
            repl["skin2"] = pbr(name + "_skin", skin, rough=0.48, noise=0.04, scale=40, bump=0.04, sss=0.25)
        for o in objs:
            for sl in getattr(o, "material_slots", []):
                if sl.material and sl.material.name.split(".")[0] in repl:
                    sl.material = repl[sl.material.name.split(".")[0]]
        fo = find("face")
        self.face_mat = fo.active_material.copy(); fo.active_material = self.face_mat
        self.node = [n for n in self.face_mat.node_tree.nodes if n.type == "TEX_IMAGE"][0]
        self.look = dict(iris=iris or (70, 110, 70), brow_c=brow or (150, 66, 30), freckles=freckles)
        group(name, objs)

    def pose(self, x=0.0, y=0.0, z=0.0, turn=0.0, lean=0.0, roll=0.0, nod=0.0, tilt=0.0, yaw=0.0,
             arm_l=0.0, arm_r=0.0, out_l=0.06, out_r=0.06, leg_l=0.0, leg_r=0.0):
        self.root.location = (x, y, z); self.root.rotation_euler = (lean, roll, turn)
        self.head.rotation_euler = (nod, tilt, yaw)
        self.sh[-1].rotation_euler = (arm_l, out_l, 0); self.sh[1].rotation_euler = (arm_r, -out_r, 0)
        self.hp[-1].rotation_euler = (leg_l, 0, 0); self.hp[1].rotation_euler = (leg_r, 0, 0)

    def face(self, key, name="neutral", **over):
        path = os.path.join(FACE, f"{self.root.name}_{key}.png")
        p = FR.expr(name, **over); p.update(self.look)
        FR.draw(p, path)
        img = bpy.data.images.load(path, check_existing=False); img.name = f"{self.root.name}_{key}"
        old = self.node.image; self.node.image = img
        if old and old.users == 0: bpy.data.images.remove(old)

def run_pose(t, start, end, speed=3.6, phase0=0.0):
    """Running from start to end (x, y). Returns pose kwargs."""
    sx, sy = start; ex, ey = end
    L = math.hypot(ex - sx, ey - sy); d = min(L, speed * t)
    u = d / L if L else 1
    x, y = sx + (ex - sx) * u, sy + (ey - sy) * u
    turn = math.atan2(ex - sx, -(ey - sy))         # character faces -Y at turn 0
    ph = math.pi * d / 0.75 + phase0
    a = 0.75 * (1 if d < L else 0)
    return dict(x=x, y=y, z=0.05 + 0.05 * abs(math.sin(ph)) * (a > 0), turn=-turn, lean=0.2 * (a > 0),
                leg_l=a * math.sin(ph), leg_r=-a * math.sin(ph), arm_l=-a * 1.1 * math.sin(ph), arm_r=a * 1.1 * math.sin(ph),
                nod=-0.08)

# ------------------------------------------------------------------ world
def house_group(x0, y0, name):
    objs, _ = new_objs(R.house, x0, y0)
    group(name, objs)
    return objs

def puddle():
    me = bpy.data.meshes.new("puddle"); bm = bmesh.new()
    vs = []
    for i in range(48):
        a = i / 48 * 2 * math.pi
        r = 0.78 * (1 + 0.16 * math.sin(3 * a + 1.0) + 0.09 * math.sin(5 * a + 2.0) + 0.05 * math.sin(9 * a))
        vs.append(bm.verts.new((r * math.cos(a) * 1.15, r * math.sin(a) * 0.85, 0)))
    bm.faces.new(vs); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("puddle", me); bpy.context.scene.collection.objects.link(o)
    o.location = (PUD[0], PUD[1], ROAD_Z + 0.003)
    m = bpy.data.materials.new("water"); m.use_nodes = True
    N = m.node_tree.nodes; L = m.node_tree.links; b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.5, 0.55, 0.6, 1); b.inputs["Metallic"].default_value = 0.9
    b.inputs["Roughness"].default_value = 0.015
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 6
    bn = N.new("ShaderNodeBump"); bn.inputs["Strength"].default_value = 0.015
    L.new(nz.outputs["Fac"], bn.inputs["Height"]); L.new(bn.outputs["Normal"], b.inputs["Normal"])
    me.materials.append(m)
    wet = o.copy(); wet.data = o.data.copy(); bpy.context.scene.collection.objects.link(wet)
    wet.scale = (1.18, 1.22, 1); wet.location.z -= 0.0015
    wet.data.materials[0] = S.mat("wetasph", (0.012, 0.012, 0.014), rough=0.25, noise=0.3, bump=0.3, scale=40)
    group("puddle", [o, wet])

def siren():
    x, y = SIREN
    steel = pbr("steel", (0.55, 0.56, 0.58), rough=0.35, metal=1.0, noise=0.1, scale=30, bump=0.05)
    yel = pbr("hornpaint", (0.42, 0.43, 0.44), rough=0.35, metal=0.7, noise=0.1, scale=20, bump=0.05)
    cyl("spole", (x, y, 2.8), 0.075, 5.6, steel)
    box("sarm", (x, y, 5.35), (1.35, 0.14, 0.14), steel, 0.02)
    for sx in (-1, 1):
        d = Vector((sx * 0.55, -0.83, 0.05)).normalized()
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.33, radius2=0.09, depth=0.62,
                                        location=(x + sx * 0.55, y - 0.15, 5.42))
        h = bpy.context.object; h.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
        h.data.materials.append(yel)
        cyl("hmouth", (x + sx * 0.55 + d.x * 0.3, y - 0.15 + d.y * 0.3, 5.42 + d.z * 0.3), 0.30, 0.01,
            S.mat("hornin", (0.01, 0.01, 0.01), 0.6), rot=d.to_track_quat("Z", "Y").to_euler())
        for p in h.data.polygons: p.use_smooth = True
    box("sbox", (x, y + 0.02, 4.75), (0.3, 0.2, 0.45), pbr("sboxm", (0.25, 0.27, 0.25), 0.5, noise=0.2), 0.02)
    # clock
    cyl("chouse", (x, y - 0.06, 3.45), 0.43, 0.14, pbr("clockcase", (0.03, 0.03, 0.035), 0.3, metal=0.6), rot=(math.pi / 2, 0, 0))
    for key, t in (("a", (11, 59, 50)), ("b", (12, 0, 0)), ("c", (11, 57, 10))):
        p = os.path.join(TEX, f"clock_{key}.png"); clock_png(p, *t)
        o = plane(f"clock_{key}", (x, y - 0.135, 3.45), 0.84, 0.84, img_mat(f"clockm_{key}", p, 0.3))
        group(f"clock_{key}", [o])

def rule_sign(x, y):
    steel = pbr("steel", (0.55, 0.56, 0.58), rough=0.35, metal=1.0, noise=0.1, scale=30, bump=0.05)
    cyl("pole", (x, y + 0.03, 1.25), 0.03, 2.5, steel)
    for z in (1.85, 2.3):
        box("bracket", (x, y + 0.015, z), (0.08, 0.02, 0.03), steel, 0.003)
    box("plate", (x, y, 2.07), (0.6, 0.012, 0.74), steel, 0.01)
    p = os.path.join(TEX, "sign_ep2.png"); sign_png(p)
    plane("signface", (x, y - 0.0065, 2.07), 0.58, 0.72, img_mat("signtex_ep2", p, 0.35))

def bird(loc, yaw, flap):
    root = empty("bird", loc)
    grey = pbr("birdgrey", (0.12, 0.12, 0.13), 0.6, noise=0.2, scale=30, bump=0.1)
    white = pbr("birdwhite", (0.7, 0.7, 0.68), 0.6, noise=0.1)
    beak = pbr("beak", (0.7, 0.4, 0.05), 0.5)
    ob = [box("bbody", loc, (0.12, 0.30, 0.12), grey, 0.025, parent=root),
          box("bbelly", (loc[0], loc[1] - 0.01, loc[2] - 0.035), (0.10, 0.22, 0.06), white, 0.02, parent=root),
          box("bhead", (loc[0], loc[1] - 0.18, loc[2] + 0.05), (0.10, 0.10, 0.10), grey, 0.02, parent=root),
          box("bbeak", (loc[0], loc[1] - 0.245, loc[2] + 0.045), (0.03, 0.05, 0.025), beak, 0.006, parent=root),
          box("btail", (loc[0], loc[1] + 0.2, loc[2] + 0.01), (0.09, 0.12, 0.02), grey, 0.008, parent=root)]
    for sx in (-1, 1):
        w = box("bwing", (loc[0] + sx * 0.21, loc[1] - 0.02, loc[2] + 0.04), (0.36, 0.16, 0.02), grey, 0.008,
                rot=(0, sx * -flap, 0), parent=root)
        ob.append(w)
    for e in (0.045, -0.045):
        ob.append(box("beye", (loc[0] + e, loc[1] - 0.23, loc[2] + 0.07), (0.012, 0.012, 0.012),
                      S.mat("birdeye", (0.01, 0.01, 0.01), 0.1), 0.0, parent=root))
    root.rotation_euler = (0.1, 0, yaw)
    group("birds", ob)
    return root

def frozen_leaves(n=60):
    m = bpy.data.materials.get("leafm1")
    for i in range(n):
        x = random.uniform(1.0, 6.0); y = random.uniform(2.5, 7.5); z = random.uniform(0.3, 4.0)
        o = plane("fleaf", (x, y, z), 0.07, 0.11, m, rot=(random.uniform(0, 3), random.uniform(0, 3), random.uniform(0, 3)))
        group("leaves", [o])

def cap():
    root = empty("cap", (0, 0, 0))
    red = pbr("capred", (0.45, 0.04, 0.03), 0.6, noise=0.15, scale=60, bump=0.15)
    box("capcrown", (0, 0, 0.06), (0.35, 0.34, 0.12), red, 0.04, parent=root)
    box("capbrim", (0, -0.24, 0.012), (0.32, 0.17, 0.024), red, 0.01, parent=root)
    box("capbtn", (0, 0, 0.125), (0.04, 0.04, 0.02), red, 0.008, parent=root)
    group("cap", [o for o in bpy.data.objects if o.parent == root])
    return root

def bucket():
    root = empty("bucket", (0, 0, 0))
    blue = pbr("bucketm", (0.05, 0.18, 0.5), 0.35, noise=0.05)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.12, radius2=0.155, depth=0.28, location=(0, 0, 0))
    b = bpy.context.object; b.data.materials.append(blue); attach(b, root)
    for p in b.data.polygons: p.use_smooth = True
    water = bpy.data.materials.new("waterstream"); water.use_nodes = True
    wb = water.node_tree.nodes["Principled BSDF"]
    wb.inputs["Base Color"].default_value = (0.8, 0.9, 1.0, 1); wb.inputs["Roughness"].default_value = 0.05
    wb.inputs["Transmission Weight"].default_value = 1.0
    st = cyl("stream", (0, 0, 0), 0.03, 1.0, water)
    group("bucket", [b]); group("stream", [st])
    return root, st

# ---- giant (beyond the "sky" glass)
G = Vector((0.0, 62.0, 205.0))
G_ROT = 1.25
def giant():
    gskin = bpy.data.materials.new("gskin"); gskin.use_nodes = True
    b = gskin.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.62, 0.43, 0.33, 1); b.inputs["Roughness"].default_value = 0.6
    b.inputs["Emission Color"].default_value = (0.62, 0.46, 0.38, 1); b.inputs["Emission Strength"].default_value = 0.35
    ghair = emis_mat("ghair", (0.05, 0.035, 0.03), 0.15)
    gsleeve = emis_mat("gsleeve", (0.05, 0.055, 0.06), 0.2, rough=0.9)
    head = empty("ghead", G)
    s = 360.0
    o = [box("gheadbox", G, (0.33 * s, 0.31 * s, 0.33 * s), gskin, 4.0, parent=head)]
    p = os.path.join(FACE, "giant_tex.png")
    face = plane("gface", G + Vector((0, -0.31 * s / 2 - 0.3, -0.005 * s)), 0.28 * s, 0.28 * s,
                 img_mat("gfacem", os.path.join(TEX, "face2.png"), 0.5), parent=head)
    fm = face.active_material; N = fm.node_tree.nodes; L = fm.node_tree.links
    tex = [n for n in N if n.type == "TEX_IMAGE"][0]; bsdf = N["Principled BSDF"]
    L.new(tex.outputs["Color"], bsdf.inputs["Emission Color"]); bsdf.inputs["Emission Strength"].default_value = 0.35
    o.append(face)
    HH = 0.33 * s; HD = 0.31 * s
    o.append(box("ghcap", G + Vector((0, 4, HH / 2 + 7)), (0.355 * s, 0.34 * s, 22), ghair, 3, parent=head))
    o.append(box("ghback", G + Vector((0, HD / 2 + 2, 18)), (0.355 * s, 14, HH * 0.75), ghair, 3, parent=head))
    for cx, h, rl in [(-36, 16, 0.3), (-14, 20, 0.2), (11, 22, 0.15), (34, 18, 0.08)]:
        o.append(box("gfringe", G + Vector((cx, -HD / 2 - 2, HH / 2 - 4)), (30, 12, h), ghair, 2, rot=(0.15, rl, 0), parent=head))
    for sx in (-1, 1):
        o.append(box("gear", G + Vector((sx * (0.33 * s / 2 + 2), 4, -2)), (6, 18, 25), gskin, 2, parent=head))
    o.append(box("gneck", G + Vector((0, 20, -HH / 2 - 20)), (45, 45, 50), gskin, 3, parent=head))
    o.append(box("gbody", G + Vector((0, 30, -HH / 2 - 120)), (150, 85, 160), gsleeve, 6, parent=head))
    head.rotation_euler = (G_ROT, 0, 0)
    group("giant", o + [head])
    for ob in o: ob.visible_shadow = False
    return head, face, gskin, gsleeve

def giant_hand(name, gskin, gsleeve, palm_up=False):
    """Block hand ~ 360x the kid's. Origin: palm-bottom centre (palm_up: palm-top centre)."""
    root = empty(name, (0, 0, 0)); o = []
    if not palm_up:
        o.append(box(name + "_palm", (0, 0, 11), (20, 15, 22), gskin, 2.0, parent=root))
        th = box(name + "_thumb", (-7.7, -1, -4), (5.2, 6.5, 12), gskin, 1.5, parent=root)
        ix = box(name + "_index", (7.7, -1, -4), (5.2, 6.5, 12), gskin, 1.5, parent=root)
        for k, fx in enumerate((-3.5, 1.5, 6.5)):
            o.append(box(name + "_curl", (fx - 1.5, 5.5, 1.5), (4.6, 6, 6), gskin, 1.2, rot=(0.6, 0, 0), parent=root))
        o += [th, ix]
        o.append(box(name + "_sleeve", (0, 2, 22 + 90), (23, 18, 180), gsleeve, 2.5, parent=root))
        group(name, o + [root])
        for ob in o: ob.visible_shadow = False if ob.name.endswith("sleeve") else True
        return root, th, ix
    o.append(box(name + "_palm", (0, 0, -4), (26, 30, 8), gskin, 2.0, parent=root))
    for k, fx in enumerate((-9, -3, 3, 9)):
        o.append(box(name + "_f", (fx, -18, 2), (5.4, 8, 14), gskin, 1.5, rot=(-0.5, 0, 0), parent=root))
    o.append(box(name + "_th", (16, 2, 1), (6, 10, 8), gskin, 1.5, rot=(0, 0.6, -0.3), parent=root))
    o.append(box(name + "_sleeve", (0, 80, 33.5), (28, 24, 150), gsleeve, 2.5, rot=(-1.05, 0, 0), parent=root))
    group(name, o + [root])
    for ob in o: ob.visible_shadow = False if ob.name.endswith("sleeve") else True
    return root, None, None

def glass_sky():
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 40, 118))
    g = bpy.context.object; g.name = "glass_sky"; g.scale = (900, 900, 1)
    m = bpy.data.materials.new("skyglass"); m.use_nodes = True
    N = m.node_tree.nodes; L = m.node_tree.links
    for n in list(N): N.remove(n)
    outp = N.new("ShaderNodeOutputMaterial")
    tr = N.new("ShaderNodeBsdfTransparent"); gl = N.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = 0.04
    em = N.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (0.85, 0.95, 1.0, 1); em.inputs["Strength"].default_value = 1.2
    m1 = N.new("ShaderNodeMixShader"); m1.inputs["Fac"].default_value = 0.10
    L.new(tr.outputs[0], m1.inputs[1]); L.new(gl.outputs[0], m1.inputs[2])
    tc = N.new("ShaderNodeTexCoord"); br = N.new("ShaderNodeTexBrick")
    br.inputs["Scale"].default_value = 22; br.inputs["Mortar Size"].default_value = 0.006
    br.inputs["Color1"].default_value = (0, 0, 0, 1); br.inputs["Color2"].default_value = (0, 0, 0, 1)
    br.inputs["Mortar"].default_value = (1, 1, 1, 1); br.offset = 0.0
    br.inputs["Row Height"].default_value = 0.5; br.inputs["Brick Width"].default_value = 0.5
    L.new(tc.outputs["Object"], br.inputs["Vector"])
    m2 = N.new("ShaderNodeMixShader")
    L.new(br.outputs["Color"], m2.inputs["Fac"]); L.new(m1.outputs[0], m2.inputs[1]); L.new(em.outputs[0], m2.inputs[2])
    L.new(m2.outputs[0], outp.inputs["Surface"])
    g.data.materials.append(m)
    g.visible_shadow = False
    group("glass", [g])

def build_world():
    far = S.mat("lawnfar", (0.05, 0.13, 0.02), rough=0.9, noise=0.4, bump=0.3, scale=0.8, tint2=(0.03, 0.07, 0.012))
    box("ground", (0, 20, -0.05), (400, 400, 0.1), far, 0)
    cc = concrete()
    y = -7.5
    while y < 6.8:
        box("slab", (0, y + 0.75, 0.04), (1.5, 1.48, 0.1), cc, 0.006); y += 1.5
    curb = concrete("curb", (0.42, 0.41, 0.39))
    asph = S.mat("asphalt", (0.035, 0.035, 0.038), rough=0.85, noise=0.35, bump=0.7, scale=40)
    box("road", (0, 10.5, 0.0), (120, 7.0, 0.1), asph, 0)
    for s in (-1, 1):
        box("curbs", (0, 10.5 + s * 3.6, 0.06), (120, 0.2, 0.16), curb, 0.02)
    paint = S.mat("paint", (0.6, 0.5, 0.15), 0.6, noise=0.2, bump=0.2, scale=8)
    for k in range(-20, 21):
        box("line", (k * 3.0 + 1.5, 10.5, 0.051), (1.6, 0.12, 0.002), paint, 0)
    for side in (-1, 1):
        R.grass_patch(f"lawn{side}", (side * 3.25, -0.4, 0.0), (5.0, 14.4), 115000)
    house_group(-5.5, 18.5, "houseL")
    lift = house_group(*HOUSE_LIFT, "houseLift")
    house_group(-19.0, 19.0, "houseFL")
    house_group(20.5, 18.8, "houseFR")
    house_group(-32.5, 19.5, "houseFFL")
    leaf = R.leaf_object()
    R.tree((3.4, 4.5), 6.2, 2.3, leaf)
    R.tree((-3.8, 8.2), 7.0, 2.6, leaf)
    R.tree((13.8, 15.0), 7.5, 2.8, leaf)
    R.tree((-12.2, 14.5), 7.5, 2.8, leaf)
    hedge = S.mat("hedge", (0.025, 0.08, 0.012), rough=0.8, noise=0.4, bump=1.2, scale=6, tint2=(0.01, 0.035, 0.006))
    box("hedge", (-3.5, 5.6, 0.45), (4.0, 0.7, 0.9), hedge, 0.12)
    mbm = pbr("mailbox", (0.02, 0.02, 0.022), rough=0.4, metal=0.6, noise=0.05)
    box("mbpost", (1.3, 5.6, 0.5), (0.09, 0.09, 1.0), pbr("postwood", (0.3, 0.22, 0.14), 0.8, noise=0.3, bump=0.4, scale=20), 0.01)
    box("mailbox", (1.3, 5.6, 1.08), (0.22, 0.48, 0.24), mbm, 0.05)
    rule_sign(0.32, 3.6)
    siren()
    puddle()
    # windows: let us see the curtains (part transparent; shadows pass)
    for m in bpy.data.materials:
        if m.name.startswith("glass2"):
            gb = m.node_tree.nodes["Principled BSDF"]
            gb.inputs["Alpha"].default_value = 0.12; gb.inputs["Coat Weight"].default_value = 0.15
    # the lifted house rides an empty
    hl = empty("house_lift", (HOUSE_LIFT[0], HOUSE_LIFT[1], 0))
    for o in lift:
        if o.parent is None: attach(o, hl)
    return hl

CURTAINS = []
def find_curtains():
    cs = sorted([o for o in bpy.data.objects if o.name.split(".")[0] == "curtain"],
                key=lambda o: (0 if o.name == "curtain" else int(o.name.split(".")[1])))
    for i in range(0, len(cs) - 1, 2):
        a, b = cs[i], cs[i + 1]; wc = (a.location.x + b.location.x) / 2
        for o in (a, b):
            CURTAINS.append((o, wc, 1 if o.location.x > wc else -1, o.location.x))

def curtains(c):
    for o, wc, side, x0 in CURTAINS:
        w = 0.35 * (1 + 0.62 * c)
        o.location.x = lerp(x0, wc + side * w / 2, c)
        o.scale.x = 1 + 0.62 * c

# ------------------------------------------------------------------ environments
ENV = {}
def build_env():
    sc = bpy.context.scene; w = sc.world; N = w.node_tree.nodes; L = w.node_tree.links
    sky = [n for n in N if n.type == "TEX_SKY"][0]; bg = N["Background"]
    out = N["World Output"]
    tc = N.new("ShaderNodeTexCoord"); vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 420
    L.new(tc.outputs["Generated"], vo.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0.0; mr.inputs["From Max"].default_value = 0.06
    mr.inputs["To Min"].default_value = 1.0; mr.inputs["To Max"].default_value = 0.0
    L.new(vo.outputs["Distance"], mr.inputs["Value"])
    pw = N.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 6
    L.new(mr.outputs["Result"], pw.inputs[0])
    st = N.new("ShaderNodeMath"); st.operation = "MULTIPLY_ADD"; st.inputs[1].default_value = 3.0; st.inputs[2].default_value = 0.0
    L.new(pw.outputs[0], st.inputs[0])
    nbg = N.new("ShaderNodeBackground"); nbg.inputs["Color"].default_value = (0.006, 0.010, 0.028, 1)
    nstar = N.new("ShaderNodeBackground"); nstar.inputs["Color"].default_value = (0.9, 0.92, 1.0, 1)
    L.new(st.outputs[0], nstar.inputs["Strength"])
    add = N.new("ShaderNodeAddShader"); L.new(nbg.outputs[0], add.inputs[0]); L.new(nstar.outputs[0], add.inputs[1])
    mix = N.new("ShaderNodeMixShader")
    L.new(bg.outputs[0], mix.inputs[1]); L.new(add.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs["Surface"])
    ENV.update(sky=sky, bg=bg, mix=mix, sun=bpy.data.objects["sun"], nbg=nbg)

def sun_dir(el, az):
    el, az = math.radians(el), math.radians(az)
    d = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
    return (-d).to_track_quat("-Z", "Y").to_euler()

def set_env(name):
    sky, bg, mix, sun = ENV["sky"], ENV["bg"], ENV["mix"], ENV["sun"]
    room = bpy.data.materials["room"].node_tree.nodes["Principled BSDF"]
    sc = bpy.context.scene
    for g in ("glass", "giant", "birds", "leaves", "handA", "handB"):
        show(g, False)
    if name == "night":
        mix.inputs["Fac"].default_value = 1.0
        sun.data.energy = 1.3; sun.data.color = (0.55, 0.68, 1.0); sun.rotation_euler = sun_dir(45, 170)
        room.inputs["Emission Color"].default_value = (1.0, 0.62, 0.3, 1); room.inputs["Emission Strength"].default_value = 4.0
        sc.view_settings.exposure = 1.0
        return
    mix.inputs["Fac"].default_value = 0.0
    room.inputs["Emission Strength"].default_value = 0.0
    sky.sun_elevation = math.radians(52); sky.sun_rotation = math.radians(200)
    sun.rotation_euler = sun_dir(52, 200); sun.data.color = (1.0, 0.9, 0.78)
    sun.data.energy = 6.0; bg.inputs["Strength"].default_value = 0.10
    sc.view_settings.exposure = -0.35
    if name in ("freeze", "reveal"):
        show("birds"); show("leaves")
    if name == "reveal":
        show("glass"); show("giant")
        sun.data.energy = 4.2; bg.inputs["Strength"].default_value = 0.075
        sc.view_settings.exposure = -0.15

# ------------------------------------------------------------------ camera
def make_cam():
    cam = bpy.data.cameras.new("cam"); cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
    cam.dof.use_dof = True; cam.clip_end = 3000
    co = bpy.data.objects.new("cam", cam); bpy.context.scene.collection.objects.link(co)
    bpy.context.scene.camera = co
    return co

def cam(loc, target, lens=40, fstop=2.8, focus=None):
    co = bpy.context.scene.camera
    co.location = loc; d = Vector(target) - Vector(loc)
    co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    co.data.lens = lens; co.data.dof.aperture_fstop = fstop
    co.data.dof.focus_distance = (Vector(focus) - Vector(loc)).length if focus else d.length

# ------------------------------------------------------------------ the shots
W = {}   # world handles
def kid_noon(nod=0.35, **k):
    a = dict(x=KID[0], y=KID[1], z=ROAD_Z, nod=nod, arm_l=0.02, arm_r=0.02, out_l=0.02, out_r=0.02)
    a.update(k); W["kid"].pose(**a)

def base(env, kid=True, bro=False, people=False, pud=True, curt=1.0, clock="a"):
    set_env(env)
    show("kid", kid); show("bro", bro); show("people", people); show("puddle", pud)
    show("cap", False); show("bucket", False); show("stream", False)
    for k in "abc": show(f"clock_{k}", k == clock)
    curtains(curt)
    W["house_lift"].location = (HOUSE_LIFT[0], HOUSE_LIFT[1], 0); W["house_lift"].rotation_euler = (0, 0, 0)

SCARED_SHUT = dict(open_l=0.0, open_r=0.0, brow_l=0.5, brow_r=0.5, worry_l=0.9, worry_r=0.9,
                   smile_l=-0.55, smile_r=-0.55, mouth_w=1.15, mouth_open=0.16, mouth_round=0.0)

def S01(i, n):
    base("day"); kid_noon(nod=0.32, arm_l=0.04, arm_r=0.04, out_l=-0.03, out_r=-0.03)
    W["kid"].face("S01", "scared", **SCARED_SHUT)
    cam((0.95, 7.15, 0.3), (0.05, 10.35, 2.7), 20, 4.0, focus=(0.05, 10.35, 1.4))

def S02(i, n):
    base("day"); kid_noon(nod=0.30, tilt=0.04)
    W["kid"].face("S02", "scared", **dict(SCARED_SHUT, brow_l=0.7, brow_r=0.7))
    cam((0.22, 9.25, 1.18), (0.05, 10.3, 1.62), 55, 2.0)

def S03(i, n):
    base("day", kid=False)
    x, y = SIREN
    cam((x + 0.25, y - 1.25, 3.35), (x, y - 0.13, 3.45), 55, 2.8)

def S04(i, n):
    base("day"); kid_noon(nod=0.35)
    W["kid"].face("S04", "scared", **SCARED_SHUT)
    cam((1.8, 8.0, 12.0), (0.05, 10.2, 0.0), 30, 8.0)

def S05(i, n):
    base("day", kid=False, pud=False, curt=0.0, clock="c")
    x, y = SIREN
    cam((x + 1.3, y - 3.4, 1.0), (x, y, 4.3), 24, 5.6)

PEOPLE_RUN = [((-1.8, 8.2), (-4.3, 14.6), 0.0), ((2.6, 7.6), (8.2, 15.6), 1.3), ((0.8, 9.6), (-4.0, 14.6), 2.4)]
def S06(i, n):
    base("day", kid=False, people=True, pud=False, curt=0.0, clock="c")
    t = i / 12.0
    for p, (st, en, ph) in zip(W["people"], PEOPLE_RUN):
        p.pose(**run_pose(t + 0.15, st, en, 3.4, ph))
    cam((-0.5, 3.4, 1.55), (0.6, 13.5, 1.5), 28, 5.6)

def S07(i, n):
    base("day", kid=False, pud=False, curt=ss(0, n - 3, i), clock="c")
    cam((-4.6, 11.2, 1.75), (-5.4, 15.0, 1.75), 30, 4.0)

def S08(i, n):
    base("day", pud=False, curt=0.0, clock="c")
    W["kid"].pose(x=0.0, y=1.4, z=0.09, nod=-0.55, yaw=0.1, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S08", "curious", look_y=0.9)
    cam((0.95, -0.9, 0.55), (0.0, 1.6, 2.1), 24, 2.8, focus=(0.0, 1.4, 1.6))

def S09(i, n):
    base("day", kid=False, pud=False, curt=0.0, clock="c")
    cam((0.62, 2.25, 1.95), (0.32, 3.6, 2.07), 45, 2.0)

def cap_on_bro():
    from mathutils import Matrix
    bpy.context.view_layer.update(); show("cap")
    W["cap"].matrix_world = W["bro"].head.matrix_world @ Matrix.Translation((0, -0.01, 0.335))

def S10(i, n):
    base("day", kid=False, bro=True, pud=False, curt=1.0, clock="b")
    W["bro"].pose(x=0.05, y=10.6, z=ROAD_Z, turn=math.pi, nod=-0.6, arm_l=0.05, arm_r=0.05); cap_on_bro()
    cam((0.7, 5.6, 0.9), (0.05, 10.8, 2.6), 26, 4.0, focus=(0.05, 10.6, 1.5))

def S11(i, n):
    base("day", kid=False, bro=True, pud=False, curt=1.0, clock="b")
    W["bro"].pose(x=0.05, y=10.6, z=ROAD_Z, turn=math.pi, nod=-0.55, arm_l=-0.15, arm_r=-0.1)
    W["bro"].face("S11", "scared", look_y=0.9, mouth_open=0.45, mouth_round=0.8, mouth_w=0.7, smile_l=-0.2, smile_r=-0.2); cap_on_bro()
    cam((-0.25, 12.15, 1.1), (0.05, 10.6, 1.8), 42, 2.2)

def S12(i, n):
    base("day", kid=False, pud=False, curt=1.0, clock="b")
    c = W["cap"]; show("cap"); c.location = (0.15, 10.5, ROAD_Z); c.rotation_euler = (0, 0, 0.7)
    cam((0.75, 9.15, 0.32), (0.15, 10.5, 0.08), 50, 2.0)

def kid_cap():
    W["kid"].pose(x=0.0, y=1.0, z=0.09, nod=0.28, arm_l=-0.72, arm_r=-0.72, out_l=-0.16, out_r=-0.16)
    c = W["cap"]; show("cap"); c.location = (0.0, 1.0 - 0.47, 0.09 + 0.86); c.rotation_euler = (math.pi / 2 - 0.25, 0, 0.0)

def S13(i, n):
    base("day", pud=False, curt=0.0, clock="c"); kid_cap()
    W["kid"].face("S13", "neutral", open_l=0.7, open_r=0.7, brow_l=0.3, brow_r=0.3, worry_l=0.9, worry_r=0.9,
                  smile_l=-0.45, smile_r=-0.45, look_y=-0.7)
    cam((0.35, -0.75, 1.3), (0.0, 1.0, 1.3), 42, 2.2, focus=(0, 0.8, 1.5))

def S14(i, n):
    base("day", pud=False, curt=0.0, clock="c"); kid_cap()
    W["kid"].pose(x=0.0, y=1.0, z=0.09, nod=0.02, yaw=0.12, arm_l=-0.72, arm_r=-0.72, out_l=-0.16, out_r=-0.16)
    W["kid"].face("S14", "determined", worry_l=0.25, worry_r=0.25, smile_l=-0.2, smile_r=-0.15, look_x=0.25)
    cam((0.25, -0.15, 1.6), (0.0, 1.0, 1.64), 55, 2.0)

def S15(i, n):
    base("night", pud=False, curt=0.0)
    W["kid"].pose(x=2.6, y=3.2, z=0.0, turn=0.5, nod=-0.65, arm_l=0.03, arm_r=0.03)
    W["kid"].face("S15", "curious", look_y=0.9, open_l=1.1, open_r=1.1)
    cam((4.4, -1.2, 0.55), (2.5, 3.4, 2.6), 24, 4.0, focus=(2.6, 3.2, 1.5))

def S16(i, n):
    base("night", pud=False, curt=0.0)
    W["kid"].pose(x=2.6, y=3.2, z=0.0, turn=0.5, nod=-0.5, tilt=0.12, arm_l=0.03, arm_r=0.03)
    W["kid"].face("S16", "scared", look_y=0.85, mouth_open=0.25, open_l=1.15, open_r=1.15, pupil=0.9)
    cam((3.35, 2.35, 1.25), (2.6, 3.2, 1.78), 50, 2.0)

def S17(i, n):
    base("day", pud=False, curt=0.0, clock="c")
    W["kid"].pose(x=0.0, y=1.0, z=0.09, nod=0.0, yaw=-0.25, tilt=-0.08)
    W["kid"].face("S17", "smirk", look_x=-0.6, look_y=-0.3)
    cam((0.45, -0.25, 1.55), (0.0, 1.0, 1.65), 50, 2.0)

def S18(i, n):
    base("day", curt=0.0, clock="c")
    kid_noon(nod=0.35, yaw=0.0, arm_l=0.03, arm_r=0.03)
    W["kid"].face("S18", "smirk", look_y=-0.8)
    cam((0.25, 7.75, 0.16), (0.05, 10.2, 0.75), 30, 4.0, focus=(0.0, 9.6, 0.1))

def S19(i, n):
    base("day", curt=0.0, clock="c")
    kid_noon(nod=0.45, arm_l=-1.05, arm_r=-1.05, out_l=-0.14, out_r=-0.14, lean=0.05)
    W["kid"].face("S19", "determined", look_y=-0.8)
    bk, st = W["bucket"]; show("bucket"); show("stream")
    bk.location = (KID[0], KID[1] - 0.62, 1.02); bk.rotation_euler = (-1.05, 0, 0)
    st.location = (KID[0], KID[1] - 0.80, 0.52); st.scale = (1, 1, 0.92)
    cam((2.0, 8.6, 1.0), (0.05, 9.95, 0.85), 30, 3.2, focus=(0.05, 9.9, 1.0))

def S20(i, n):
    base("day", curt=0.0, clock="c")
    kid_noon(nod=0.0, yaw=0.2, arm_l=0.03, arm_r=0.03)
    W["kid"].face("S20", "determined", look_x=0.5)
    cam((0.95, 6.8, 0.75), (0.0, 10.4, 1.6), 28, 4.0)

def S21(i, n):
    base("day", kid=False, curt=0.0, clock="a")
    x, y = SIREN
    cam((x + 0.9, y - 1.7, 4.6), (x, y, 5.35), 30, 4.0)

def S22(i, n):
    base("day", curt=ss(0, n - 3, i), clock="a")
    kid_noon(nod=0.1, yaw=-0.4, arm_l=0.03, arm_r=0.03)
    W["kid"].face("S22", "curious")
    cam((1.6, 7.9, 1.55), (-1.6, 16.5, 2.2), 24, 5.6, focus=(0.05, 10.35, 1.5))

def S23(i, n):
    base("day", kid=False, clock="b")
    x, y = SIREN
    cam((x + 0.12, y - 1.0, 3.42), (x, y - 0.13, 3.45), 60, 2.8)

def S24(i, n):
    base("freeze", kid=False)
    b = W["bird0"].location; yaw = W["bird0"].rotation_euler.z
    side = Vector((math.cos(yaw), math.sin(yaw), 0))
    cam(b - side * 1.25 + Vector((0, 0, -0.12)), b, 45, 2.0)

def S25(i, n):
    base("freeze"); kid_noon(nod=0.1, arm_l=0.03, arm_r=0.03)
    W["kid"].face("S25", "scared", **SCARED_SHUT)
    cam((4.7, 5.9, 1.1), (0.2, 10.4, 2.6), 24, 5.6, focus=(0.05, 10.35, 1.5))

def S26(i, n):
    base("freeze"); u = ss(0, n - 1, i)
    kid_noon(nod=lerp(0.0, 0.62, u), arm_l=0.03, arm_r=0.03, lean=0.04 * u)
    W["kid"].face(f"S26_{i}", "scared", **dict(SCARED_SHUT, open_l=lerp(0.0, 0.85, ss(0.4, 1, u)),
                                                open_r=lerp(0.0, 0.85, ss(0.45, 1, u)), look_y=-0.6))
    cam((0.55, 8.55, 0.85), (0.05, 10.35, 1.5), 40, 2.4)

def S27(i, n):
    base("reveal", kid=False)
    cam((0.0, 10.3, 1.55), (0.0, 9.25, ROAD_Z), 36, 5.6)

def S28(i, n):
    base("reveal"); kid_noon(nod=0.6, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S28", "scared", look_y=-0.7, mouth_open=0.5, mouth_round=0.7, mouth_w=0.8)
    cam((0.3, 9.35, 0.95), (0.05, 10.3, 1.5), 48, 2.0)

def giant_face(key, **k):
    a = dict(open_l=1.0, open_r=1.0, pupil=0.75, smile_l=0.0, smile_r=0.0); a.update(k)
    p = FR.expr("neutral", **a)
    p.update(dict(iris=(190, 140, 30), brow_c=(40, 28, 22), freckles=False))
    path = os.path.join(FACE, f"giant_{key}.png"); FR.draw(p, path)
    node = [n for n in W["gface"].active_material.node_tree.nodes if n.type == "TEX_IMAGE"][0]
    img = bpy.data.images.load(path, check_existing=False); old = node.image; node.image = img
    if old and old.users == 0: bpy.data.images.remove(old)

def S29(i, n):
    base("reveal"); kid_noon(nod=0.62, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S29", "shocked", look_y=-0.6)
    giant_face("S29", look_x=0.45, look_y=-0.2)
    cam((0.0, 8.95, 1.45), (0.0, 9.45, ROAD_Z), 32, 8.0)

def S30(i, n):
    base("reveal"); kid_noon(nod=-0.2, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S30", "shocked", look_y=0.9)
    giant_face("S30", look_x=0.45, look_y=-0.2)
    show("handB"); show("bro"); bro_on_palm()
    cam((1.5, 7.35, 0.2), (1.2, 12.0, 5.2), 16, 8.0, focus=(0.05, 10.35, 1.5))

HB = Vector((-9.0, 32.0, 58.0))
def bro_on_palm(**k):
    hb = W["handB"]; hb.location = HB; hb.rotation_euler = (0, 0, 0.25)
    a = dict(x=HB.x + 1.0, y=HB.y - 2.0, z=HB.z, turn=math.pi + 0.3, nod=-0.1)
    a.update(k); W["bro"].pose(**a)

def S31(i, n):
    base("reveal", curt=1.0)
    kid_noon(nod=-0.1, yaw=0.5, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S31", "scared", look_x=0.8, look_y=0.6)
    giant_face("S31", look_x=0.45, look_y=-0.2)
    show("handA")
    ha, th, ix = W["handA"]
    hx, hy = HOUSE_LIFT
    down = ss(0, 13, i); grip = ss(12, 17, i); up = ss(17, n - 1, i)
    top = 8.2
    z = lerp(70.0, top, down) + 34.0 * up ** 1.6
    ha.location = (hx, hy, z); ha.rotation_euler = (0.06 * up, -0.04 * up, 0)
    th.location.x = -7.7 + 0.9 * grip; ix.location.x = 7.7 - 0.9 * grip
    hl = W["house_lift"]; hl.location = (hx, hy, 34.0 * up ** 1.6); hl.rotation_euler = (0.06 * up, -0.04 * up, 0)
    cam((-7.5, 6.6, 1.5), (6.0, 19.5, 11.0), 20, 8.0)

def S32(i, n):
    base("reveal", kid=False, bro=True); show("handB"); bro_on_palm(nod=0.1, arm_l=0.05, arm_r=0.05)
    W["bro"].face("S32", "scared", look_y=-0.7, open_l=1.1, open_r=1.1)
    hb = HB
    cam((hb.x - 2.5, hb.y + 5.0, hb.z + 5.0), (hb.x + 1.5, hb.y - 4.0, hb.z - 1.5), 24, 5.6,
        focus=(hb.x + 1.0, hb.y - 2.0, hb.z + 1.2))

def S33(i, n):
    base("reveal", kid=False, bro=True); show("handB")
    shake = math.sin(i / n * 2 * math.pi * 1.5) * 0.35
    point = ss(5, 9, i)
    bro_on_palm(nod=0.15, yaw=shake * (1 - point) + 0.25 * point, arm_r=-1.35 * point, out_r=0.35 * point,
                arm_l=0.05)
    W["bro"].face(f"S33_{i}", "scared", look_y=-0.6, brow_l=0.6, brow_r=0.6, mouth_open=0.3 + 0.2 * point)
    hb = HB
    cam((hb.x - 0.2, hb.y + 1.2, hb.z + 2.3), (hb.x + 1.0, hb.y - 2.0, hb.z + 1.3), 32, 2.8)

def S34(i, n):
    base("reveal"); kid_noon(nod=0.62, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S34", "scared", look_y=-0.6)
    u = ss(0, n - 1, i)
    giant_face(f"S34_{i}", look_x=lerp(0.45, 0.0, u), look_y=lerp(-0.2, 0.0, u), pupil=lerp(0.75, 0.6, u))
    cam((0.0, 8.95, 1.45), (0.0, 9.45, ROAD_Z), 32, 8.0)

def S35(i, n):
    base("reveal"); kid_noon(nod=0.62, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S35", "scared", look_y=-0.6, pupil=0.55, open_l=1.35, open_r=1.35, mouth_open=0.6,
                  mouth_round=0.95, mouth_w=0.65, smile_l=-0.3, smile_r=-0.3)
    cam((0.3, 9.35, 0.95), (0.05, 10.3, 1.5), 55, 2.0)

def S36(i, n):
    base("reveal"); kid_noon(nod=0.62, arm_l=0.05, arm_r=0.05)
    W["kid"].face("S36", "scared", look_y=-0.6)
    giant_face("S36", look_x=0.0, look_y=0.0, pupil=0.5, open_l=1.15, open_r=1.15)
    cam((0.0, 9.15, 1.0), (0.0, 9.5, ROAD_Z), 55, 8.0)

# id: (function, frames, pct scale)  - frames > 1 are 12 fps clips
SHOTS = {
    "S01": (S01, 1), "S02": (S02, 1), "S03": (S03, 1), "S04": (S04, 1), "S05": (S05, 1), "S06": (S06, 28),
    "S07": (S07, 12), "S08": (S08, 1), "S09": (S09, 1), "S10": (S10, 1), "S11": (S11, 1), "S12": (S12, 1),
    "S13": (S13, 1), "S14": (S14, 1), "S15": (S15, 1), "S16": (S16, 1), "S17": (S17, 1), "S18": (S18, 1),
    "S19": (S19, 1), "S20": (S20, 1), "S21": (S21, 1), "S22": (S22, 12), "S23": (S23, 1), "S24": (S24, 1),
    "S25": (S25, 1), "S26": (S26, 14), "S27": (S27, 1), "S28": (S28, 1), "S29": (S29, 1), "S30": (S30, 1),
    "S31": (S31, 36), "S32": (S32, 1), "S33": (S33, 14), "S34": (S34, 20), "S35": (S35, 1), "S36": (S36, 1),
}

# ------------------------------------------------------------------ build
def build(pct, spp):
    S.reset(); S.MATS.clear()
    R.face_png(os.path.join(TEX, "face2.png"))
    W["house_lift"] = build_world()
    find_curtains()
    cm = bpy.data.materials["curtain"]; rp = [n for n in cm.node_tree.nodes if n.type == "VALTORGB"][0]
    rp.color_ramp.elements[0].color = (0.16, 0.025, 0.02, 1); rp.color_ramp.elements[1].color = (0.36, 0.06, 0.04, 1)
    W["kid"] = Person("kid")
    W["bro"] = Person("bro", hood=(0.32, 0.03, 0.025), hair=(0.06, 0.035, 0.025), iris=(85, 60, 40), brow=(45, 30, 22),
                      freckles=False)
    W["people"] = [Person("p1", hood=(0.05, 0.16, 0.06), hair=(0.02, 0.015, 0.012), iris=(60, 45, 35), brow=(30, 22, 18), freckles=False),
                   Person("p2", hood=(0.30, 0.25, 0.05), hair=(0.25, 0.2, 0.12), iris=(60, 80, 120), brow=(90, 70, 40), freckles=False,
                          skin=(0.85, 0.62, 0.5)),
                   Person("p3", hood=(0.12, 0.12, 0.13), hair=(0.4, 0.4, 0.4), iris=(70, 70, 70), brow=(120, 120, 120), freckles=False,
                          skin=(0.55, 0.36, 0.26))]
    for p in W["people"]: group("people", p.objs)
    W["cap"] = cap()
    W["bucket"] = bucket()
    birds = [((1.7, 6.1, 2.6), 0.6, 0.5), ((-1.2, 12.0, 4.2), -0.4, -0.3), ((4.0, 9.0, 5.5), 1.2, 0.6),
             ((-3.0, 7.5, 6.5), 2.4, 0.2), ((2.5, 14.0, 7.0), 0.3, -0.5)]
    for k, (l, y, f) in enumerate(birds):
        W[f"bird{k}"] = bird(l, y, f)
    frozen_leaves()
    glass_sky()
    head, gface, gskin, gsleeve = giant(); W["gface"] = gface
    W["handA"] = giant_hand("handA", gskin, gsleeve)
    W["handB"], _, _ = giant_hand("handB", gskin, gsleeve, palm_up=True)
    R.setup(pct, spp)
    build_env()
    make_cam()
    sc = bpy.context.scene
    sc.render.use_persistent_data = True
    sc.cycles.adaptive_threshold = 0.02
    sc.render.image_settings.file_format = "PNG"

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    pct, spp = int(args[0]), int(args[1])
    ids = list(SHOTS) if args[2:] == ["all"] else args[2:]
    preview = "--preview" in sys.argv
    build(pct, spp)
    sc = bpy.context.scene
    for sid in ids:
        fn, n = SHOTS[sid]
        frames = [n // 2 if n > 1 else 0] if preview else range(n)
        for i in frames:
            fn(i, n)
            name = f"{sid}.png" if n == 1 else f"{sid}_{i:03d}.png"
            sc.render.filepath = os.path.join(OUT, "preview" if preview else "shots", name)
            if not preview and "--redo" not in sys.argv and os.path.exists(sc.render.filepath):
                continue
            bpy.ops.render.render(write_still=True)
            print("RENDERED", sid, i, flush=True)
    print("done")
