"""Block Story Episode 1 (remake): NEVER JUMP - narrated mystery. A real town: Main Street with houses on both
sides, a store, parked cars, street lamps, power lines, townspeople, a dog. Max jumps... and never comes down.

Shots are stills (the assembly adds the camera move) or short 12 fps clips.
Run from block-story/:
  python3 ep1b/ep1b.py PCT SPP SHOT [SHOT ...] [--preview] [--redo]
  python3 ep1b/ep1b.py 25 4 all --preview
"""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); BS = os.path.dirname(HERE)
sys.path.insert(0, BS); sys.path.insert(0, os.path.join(BS, "ep2"))
import bpy
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import scene3d as S
import scene_real as R
import face_rig as FR
import ep2 as E                      # shared helpers: Person, groups, camera, environment
from scene3d import box, cyl, plane, empty, attach, img_mat
from scene_real import pbr, concrete, knit

OUT = os.path.join(BS, "out", "ep1b"); SHOTS_DIR = os.path.join(OUT, "shots")
os.makedirs(SHOTS_DIR, exist_ok=True)
E.FACE = os.path.join(OUT, "face"); os.makedirs(E.FACE, exist_ok=True)
TEX = R.TEX
random.seed(7)
W = E.W; show = E.show; group = E.group
ss, lerp = E.ss, E.lerp
ROAD_Z = 0.05; WALK_Z = 0.09
MAXP = (0.0, 10.5)               # Max's jump spot, middle of Main Street

# ------------------------------------------------------------------ textures
def text_png(path, lines, w, h, bg, fg, sizes, border=None):
    im = Image.new("RGBA", (w, h), bg); d = ImageDraw.Draw(im)
    if border: d.rectangle([10, 10, w - 10, h - 10], outline=border, width=14)
    y = sum([0]) ; total = sum(int(s * 1.1) for s in sizes); y = (h - total) / 2
    for t, s, c in zip(lines, sizes, fg):
        f = ImageFont.truetype(S.FONT, s); d.text(((w - d.textlength(t, font=f)) / 2, y), t, font=f, fill=c); y += s * 1.1
    im.save(path)

def hopscotch_png(path, w=600, h=1200):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(S.FONT, 90); col = (235, 235, 225, 230)
    cells = [(1, [(150, 1000, 450, 1180)]), (2, [(150, 820, 450, 1000)]), (3, [(0, 640, 300, 820), (300, 640, 600, 820)]),
             (4, [(150, 460, 450, 640)]), (5, [(0, 280, 300, 460), (300, 280, 600, 460)]), (6, [(150, 100, 450, 280)])]
    n = 1
    for _, rects in cells:
        for r in rects:
            d.rectangle(r, outline=col, width=12)
            t = str(n); d.text(((r[0] + r[2]) / 2 - d.textlength(t, font=f) / 2, (r[1] + r[3]) / 2 - 55), t, font=f, fill=col); n += 1
    d.arc([150, 0, 450, 200], 180, 360, fill=col, width=12)
    im.filter(ImageFilter.GaussianBlur(1.2)).save(path)

def stripes_png(path):
    im = Image.new("RGB", (512, 512), (240, 240, 235)); d = ImageDraw.Draw(im)
    for k in range(0, 512, 128): d.rectangle([k, 0, k + 63, 512], fill=(170, 30, 35))
    im.save(path)

# ------------------------------------------------------------------ props
def rot_basis(x, z):
    x = x.normalized(); z = (z - x * z.dot(x)).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed().to_euler()

def chain(p0, p1, grp, link=0.055, thick=0.009):
    steel = pbr("chainm", (0.30, 0.30, 0.31), rough=0.35, metal=1.0, noise=0.1)
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length; d.normalize()
    a = d.orthogonal().normalized(); b = d.cross(a)
    n = int(L / (link * 1.4))
    for k in range(n):
        c = p0 + d * (k + 0.5) * L / n
        bpy.ops.mesh.primitive_torus_add(major_radius=link * 0.5, minor_radius=thick, major_segments=12, minor_segments=6,
                                         location=c)
        o = bpy.context.object; o.scale = (1.5, 1.0, 1.0)
        o.rotation_euler = rot_basis(d, a if k % 2 == 0 else b)
        o.data.materials.append(steel); group(grp, [o])

def car(x, y, color, flip=False):
    root = empty("car", (x, y, 0))
    paint = pbr(f"carpaint{color}", color, rough=0.25, noise=0.02, scale=10)
    paint.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 1.0
    glass = S.mat("carglass", (0.02, 0.025, 0.03), rough=0.05, coat=1.0)
    tyre = S.mat("tyre", (0.02, 0.02, 0.02), rough=0.8)
    rim = pbr("rim", (0.6, 0.6, 0.62), rough=0.3, metal=1.0, noise=0.0)
    box("cbody", (x, y, 0.62), (4.2, 1.8, 0.7), paint, 0.12, parent=root)
    box("ccab", (x - 0.25, y, 1.22), (2.3, 1.62, 0.6), glass, 0.1, parent=root)
    box("croof", (x - 0.25, y, 1.53), (2.0, 1.6, 0.06), paint, 0.03, parent=root)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl("wheel", (x + sx * 1.35, y + sy * 0.86, 0.34), 0.34, 0.24, tyre, rot=(math.pi / 2, 0, 0), parent=root)
            cyl("hub", (x + sx * 1.35, y + sy * 0.99, 0.34), 0.2, 0.02, rim, rot=(math.pi / 2, 0, 0), parent=root)
    for sy in (-1, 1):
        box("hlight", (x + 2.1, y + sy * 0.62, 0.72), (0.04, 0.32, 0.14), E.emis_mat("hl", (1, 0.95, 0.85), 0.5), 0.01, parent=root)
        box("tlight", (x - 2.1, y + sy * 0.62, 0.72), (0.04, 0.3, 0.12), E.emis_mat("tl", (0.6, 0.02, 0.02), 0.3), 0.01, parent=root)
    root.rotation_euler = (0, 0, math.pi if flip else 0)

def street_lamp(x, y, face):
    m = pbr("lampsteel", (0.08, 0.09, 0.09), rough=0.4, metal=0.8, noise=0.1)
    cyl("lpole", (x, y, 2.4), 0.06, 4.8, m)
    box("larm", (x, y + face * 0.6, 4.75), (0.08, 1.2, 0.08), m, 0.02)
    box("lhead", (x, y + face * 1.15, 4.68), (0.32, 0.5, 0.14), m, 0.03)
    box("lbulb", (x, y + face * 1.15, 4.6), (0.26, 0.42, 0.02), E.emis_mat("bulb", (1, 0.9, 0.7), 0.2), 0.0)

def power_line(x0, x1, y):
    wood = pbr("polewood", (0.22, 0.16, 0.10), rough=0.85, noise=0.3, bump=0.4, scale=20)
    wire = S.mat("wire", (0.02, 0.02, 0.02), rough=0.5)
    for x in (x0, x1):
        cyl("upole", (x, y, 3.6), 0.13, 7.2, wood)
        box("ucross", (x, y, 6.7), (0.12, 1.6, 0.12), wood, 0.02)
    for dy in (-0.6, 0.0, 0.6):
        L = abs(x1 - x0)
        o = cyl("uwire", ((x0 + x1) / 2, y + dy, 6.82 - 0.25), 0.012, L, wire, rot=(0, math.pi / 2, 0))
        # sag: bend with a simple deform
        mod = o.modifiers.new("sag", "SIMPLE_DEFORM"); mod.deform_method = "BEND"; mod.angle = 0.12; mod.deform_axis = "Y"

def perched_bird(loc, yaw, grp="pbirds"):
    root = empty("pbird", loc)
    grey = pbr("pbgrey", (0.10, 0.10, 0.11), 0.6, noise=0.2, scale=30, bump=0.1)
    white = pbr("pbwhite", (0.6, 0.6, 0.58), 0.6, noise=0.1)
    beak = pbr("pbbeak", (0.7, 0.4, 0.05), 0.5)
    x, y, z = loc
    ob = [box("pb", (x, y, z + 0.09), (0.12, 0.24, 0.14), grey, 0.03, parent=root),
          box("pbb", (x, y - 0.03, z + 0.06), (0.10, 0.15, 0.08), white, 0.02, parent=root),
          box("pbh", (x, y - 0.1, z + 0.2), (0.10, 0.10, 0.10), grey, 0.025, parent=root),
          box("pbk", (x, y - 0.165, z + 0.195), (0.03, 0.05, 0.025), beak, 0.006, parent=root),
          box("pbt", (x, y + 0.16, z + 0.05), (0.07, 0.14, 0.02), grey, 0.008, rot=(-0.4, 0, 0), parent=root)]
    for e in (0.045, -0.045):
        ob.append(box("pbe", (x + e, y - 0.13, z + 0.225), (0.014, 0.014, 0.014), S.mat("pbeye", (0.005, 0.005, 0.005), 0.1), 0.0, parent=root))
    root.rotation_euler = (0, 0, yaw); group(grp, ob)
    return root

def dog(x, y, yaw):
    root = empty("dog", (x, y, 0))
    fur = pbr("dogfur", (0.55, 0.36, 0.18), 0.8, noise=0.25, scale=40, bump=0.2)
    dark = pbr("dogdark", (0.18, 0.11, 0.06), 0.8, noise=0.2)
    blk = S.mat("dognose", (0.01, 0.01, 0.01), 0.3)
    z = WALK_Z
    ob = [box("dbody", (x, y + 0.05, z + 0.36), (0.30, 0.34, 0.40), fur, 0.06, rot=(0.5, 0, 0), parent=root),
          box("dhead", (x, y - 0.12, z + 0.66), (0.26, 0.24, 0.24), fur, 0.05, parent=root),
          box("dsnout", (x, y - 0.27, z + 0.62), (0.13, 0.12, 0.10), fur, 0.03, parent=root),
          box("dnose", (x, y - 0.335, z + 0.65), (0.05, 0.02, 0.035), blk, 0.008, parent=root),
          box("dtail", (x, y + 0.32, z + 0.12), (0.05, 0.25, 0.05), fur, 0.015, rot=(0.3, 0, 0.5), parent=root)]
    for sx in (-1, 1):
        ob.append(box("dear", (x + sx * 0.12, y - 0.1, z + 0.74), (0.05, 0.09, 0.16), dark, 0.02, rot=(0, sx * 0.25, 0), parent=root))
        ob.append(box("deye", (x + sx * 0.06, y - 0.242, z + 0.70), (0.035, 0.01, 0.035), blk, 0.004, parent=root))
        ob.append(box("dleg", (x + sx * 0.09, y - 0.08, z + 0.15), (0.08, 0.08, 0.30), fur, 0.02, parent=root))
        ob.append(box("dhaunch", (x + sx * 0.13, y + 0.16, z + 0.1), (0.1, 0.24, 0.18), fur, 0.03, parent=root))
    root.rotation_euler = (0, 0, yaw); group("dog", ob)
    return root

def hoop(x, y):
    steel = pbr("hoopsteel", (0.12, 0.13, 0.14), rough=0.4, metal=0.8, noise=0.1)
    cyl("hpole", (x, y, 1.6), 0.07, 3.2, steel)
    box("hboard", (x, y - 0.25, 3.35), (1.8, 0.05, 1.05), pbr("board", (0.85, 0.85, 0.83), 0.3, noise=0.03), 0.02)
    box("hsq", (x, y - 0.28, 3.2), (0.6, 0.01, 0.45), S.mat("hsqm", (0.7, 0.1, 0.05), 0.4), 0.0)
    box("hsqi", (x, y - 0.285, 3.2), (0.5, 0.01, 0.37), pbr("board", (0.85, 0.85, 0.83), 0.3, noise=0.03), 0.0)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.23, minor_radius=0.012, location=(x, y - 0.55, 3.05))
    bpy.context.object.data.materials.append(S.mat("rimm", (0.8, 0.25, 0.03), 0.4))
    c = Vector((x, y - 0.55, 3.05))
    chain(c + Vector((-0.23, 0, 0.0)), c + Vector((0.23, 0, 0.0)), "props")
    chain(c + Vector((0, -0.23, 0.0)), c + Vector((0, 0.23, 0.0)), "props")
    chain(c + Vector((-0.2, -0.1, 0)), c + Vector((-0.05, 0.25, -0.5)), "props")
    box("padlock", (x - 0.02, y - 0.55, 2.98), (0.07, 0.03, 0.08), pbr("brass3", (0.7, 0.5, 0.2), 0.3, metal=1.0, noise=0.0), 0.01)
    p = os.path.join(TEX, "nojump.png")
    text_png(p, ["NO", "JUMPING"], 600, 400, (250, 250, 245, 255), [(190, 20, 25), (190, 20, 25)], [140, 120], border=(190, 20, 25))
    plane("nojump", (x, y - 0.08, 1.7), 0.5, 0.33, img_mat("nojumpm", p, 0.4))

def trampoline(x, y):
    blk = pbr("trampframe", (0.03, 0.03, 0.035), rough=0.4, metal=0.5, noise=0.05)
    mat_ = S.mat("trampmat", (0.015, 0.015, 0.02), rough=0.7, noise=0.2, bump=0.2, scale=40)
    pad = pbr("tramppad", (0.05, 0.18, 0.45), rough=0.5, noise=0.05)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.55, minor_radius=0.1, location=(x, y, 0.75))
    bpy.context.object.data.materials.append(pad)
    cyl("tmat", (x, y, 0.72), 1.45, 0.02, mat_)
    for k in range(6):
        a = k / 6 * 2 * math.pi
        cyl("tleg", (x + 1.5 * math.cos(a), y + 1.5 * math.sin(a), 0.37), 0.035, 0.74, blk)
    for a in (0.6, 0.6 + math.pi / 2):
        p0 = (x + 1.75 * math.cos(a), y + 1.75 * math.sin(a), 0.80)
        p1 = (x - 1.75 * math.cos(a), y - 1.75 * math.sin(a), 0.80)
        chain(p0, p1, "props", link=0.09, thick=0.014)
        chain(p0, (p0[0], p0[1], 0.05), "props", link=0.09, thick=0.014)
        chain(p1, (p1[0], p1[1], 0.05), "props", link=0.09, thick=0.014)
    box("tlock", (x, y, 0.86), (0.12, 0.05, 0.14), pbr("brass3", (0.7, 0.5, 0.2), 0.3, metal=1.0, noise=0.0), 0.01)

def store(x, y):
    wall = S.brick_mat("storebrick", (0.42, 0.16, 0.10), (0.36, 0.13, 0.08), (0.5, 0.48, 0.45), 3.0, bump=0.5)
    trim = pbr("trim2", (0.78, 0.78, 0.76), rough=0.45, noise=0.03, scale=20, bump=0.03)
    box("swall", (x, y, 2.6), (12, 8, 5.2), wall, 0.02)
    box("sparapet", (x, y - 3.9, 5.45), (12.2, 0.3, 0.5), trim, 0.02)
    win = S.mat("storeglass", (0.05, 0.06, 0.07), rough=0.03, coat=1.0)
    for wx in (-3.2, 3.2):
        box("swin", (x + wx, y - 4.02, 1.5), (4.0, 0.06, 2.0), win, 0.0)
        box("swinf", (x + wx, y - 4.0, 1.5), (4.2, 0.08, 2.2), trim, 0.01)
        box("sinside", (x + wx, y - 3.2, 1.4), (3.8, 1.2, 1.6), E.emis_mat("shelves", (0.5, 0.42, 0.3), 0.6), 0.0)
    box("sdoor", (x, y - 4.03, 1.1), (1.3, 0.06, 2.2), win, 0.0)
    p = os.path.join(TEX, "awning.png"); stripes_png(p)
    box("awning", (x, y - 4.6, 2.85), (11.5, 1.4, 0.06), img_mat("awningm", p, 0.7), 0.0, rot=(-0.35, 0, 0))
    sp = os.path.join(TEX, "storesign.png")
    text_png(sp, ["MAIN ST. GROCERY"], 1600, 300, (25, 45, 40, 255), [(240, 225, 170)], [170])
    plane("storesign", (x, y - 4.08, 3.9), 8.0, 1.5, img_mat("storesignm", sp, 0.4))

def south_house(x0, y0, name):
    objs, _ = E.new_objs(R.house, x0, y0)
    e = empty(name, (x0, y0, 0))
    for o in objs:
        if o.parent is None: attach(o, e)
    e.rotation_euler = (0, 0, math.pi)
    group(name, objs)

def fence(x0, x1, y):
    white = pbr("fencew", (0.85, 0.85, 0.82), rough=0.5, noise=0.05, scale=20, bump=0.05)
    n = int((x1 - x0) / 0.16)
    for k in range(n):
        box("picket", (x0 + k * 0.16, y, 0.5), (0.09, 0.03, 0.9), white, 0.01)
    for z in (0.3, 0.75):
        box("rail", ((x0 + x1) / 2, y + 0.03, z), (x1 - x0, 0.03, 0.07), white, 0.005)

def groceries():
    root = empty("groceries", (0, 0, 0))
    paper = pbr("paperbag", (0.55, 0.42, 0.26), rough=0.85, noise=0.2, scale=20, bump=0.2)
    box("bag", (0, 0, 0), (0.30, 0.20, 0.36), paper, 0.02, parent=root)
    oranges = []
    for k in range(5):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(0, 0, 0))
        o = bpy.context.object; o.data.materials.append(pbr("orange", (0.8, 0.3, 0.02), 0.5, noise=0.1, bump=0.3, scale=200))
        for pg in o.data.polygons: pg.use_smooth = True
        oranges.append(o)
    group("groceries", [o for o in bpy.data.objects if o.parent == root] + oranges)
    return root, oranges

def shoe():
    root = empty("shoe", (0, 0, 0))
    leather = pbr("leather", (0.80, 0.80, 0.78), rough=0.45, noise=0.04, scale=80, bump=0.06)
    rubber = pbr("rubber", (0.55, 0.55, 0.55), rough=0.7, noise=0.05, scale=40, bump=0.1)
    accent = pbr("accent", (0.6, 0.12, 0.05), rough=0.5, noise=0.02)
    box("sh_up", (0, 0, 0.065), (0.13, 0.29, 0.085), leather, 0.03, parent=root)
    box("sh_sole", (0, 0, 0.016), (0.136, 0.30, 0.032), rubber, 0.012, parent=root)
    box("sh_str", (0.066, 0.015, 0.07), (0.004, 0.14, 0.03), accent, 0.0, parent=root)
    group("shoe", [o for o in bpy.data.objects if o.parent == root])
    return root

def held_box():
    root = empty("mbox", (0, 0, 0))
    card = pbr("cardboard", (0.5, 0.36, 0.2), rough=0.85, noise=0.15, scale=20, bump=0.1)
    box("mbox_b", (0, 0, 0), (0.5, 0.4, 0.36), card, 0.01, parent=root)
    box("mbox_t", (0, 0, 0.181), (0.5, 0.06, 0.003), S.mat("tape", (0.6, 0.5, 0.3), 0.3), 0.0, parent=root)
    group("mbox", [o for o in bpy.data.objects if o.parent == root])
    return root

def shadow_caster():
    bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=0.5, location=(0, 0, 35), vertices=48)
    o = bpy.context.object; o.name = "bigshadow"; o.scale = (16, 7, 1)
    o.visible_camera = False; o.visible_glossy = False; o.visible_diffuse = False; o.visible_transmission = False
    o.data.materials.append(S.mat("shadowm", (0, 0, 0), 1.0)); group("bigshadow", [o])
    return o

# ------------------------------------------------------------------ town
def build_town():
    far = S.mat("lawnfar", (0.05, 0.13, 0.02), rough=0.9, noise=0.4, bump=0.3, scale=0.8, tint2=(0.03, 0.07, 0.012))
    box("ground", (0, 20, -0.05), (400, 400, 0.1), far, 0)
    cc = concrete()
    y = -7.5
    while y < 5.2:
        box("slab", (0, y + 0.75, 0.04), (1.5, 1.48, 0.1), cc, 0.006); y += 1.5
    for sy in (6.05, 14.95):                                         # sidewalks along Main Street
        x = -60.0
        while x < 60:
            box("swalk", (x + 0.75, sy, 0.04), (1.48, 1.5, 0.1), cc, 0.006); x += 1.5
    curb = concrete("curb", (0.42, 0.41, 0.39))
    asph = S.mat("asphalt", (0.035, 0.035, 0.038), rough=0.85, noise=0.35, bump=0.7, scale=40)
    box("road", (0, 10.5, 0.0), (120, 7.0, 0.1), asph, 0)
    for s in (-1, 1):
        box("curbs", (0, 10.5 + s * 3.6, 0.06), (120, 0.2, 0.16), curb, 0.02)
    paint = S.mat("paint", (0.6, 0.5, 0.15), 0.6, noise=0.2, bump=0.2, scale=8)
    for k in range(-20, 21):
        box("line", (k * 3.0 + 1.5, 10.5, 0.051), (1.6, 0.12, 0.002), paint, 0)
    for side in (-1, 1):
        R.grass_patch(f"lawn{side}", (side * 3.25, -1.2, 0.0), (5.0, 12.8), 105000)
    R.grass_patch("lawnN", (2.0, 17.1, 0.0), (22.0, 2.6), 90000, length=0.06)
    # houses: north side (face the street), south side (turned around)
    for x in (-33.0, -19.5, -6.0, 7.5, 21.0):
        E.house_group(x, 22.0, f"hN{x}")
    for x in (-27.0, -14.0, 14.0, 27.0):
        south_house(x, -0.5, f"hS{x}")
    store(35.0, 22.0)
    leaf = R.leaf_object()
    for (tx, ty, h, r) in [(3.4, 2.5, 6.2, 2.3), (-3.8, 3.2, 7.0, 2.6), (-12.8, 17.0, 7.5, 2.8), (14.2, 17.2, 7.0, 2.6),
                           (-21.0, 4.5, 7.5, 2.8), (21.0, 4.2, 6.8, 2.5), (28.0, 17.0, 7.2, 2.6)]:
        R.tree((tx, ty), h, r, leaf)
    hedge = S.mat("hedge", (0.025, 0.08, 0.012), rough=0.8, noise=0.4, bump=1.2, scale=6, tint2=(0.01, 0.035, 0.006))
    box("hedge", (-3.5, 4.6, 0.45), (4.0, 0.7, 0.9), hedge, 0.12)
    for x, y, flip, col in [(-14.0, 13.3, True, (0.5, 0.04, 0.03)), (16.5, 13.3, True, (0.75, 0.75, 0.72)),
                            (-22.0, 7.7, False, (0.04, 0.12, 0.35)), (9.0, 7.7, False, (0.7, 0.5, 0.05))]:
        car(x, y, col, flip)
    for x in range(-36, 37, 12):
        street_lamp(x, 14.3, -1); street_lamp(x + 6, 6.7, 1)
    power_line(-11.0, 11.0, 5.9)
    W["wbirds"] = [perched_bird((x, 5.9 + dy, 6.82 - 0.25 - 0.06 * (1 - ((x / 11.0) ** 2))), random.uniform(-0.3, 0.3))
                   for x, dy in [(-4.0, 0.6), (-3.55, 0.6), (-3.1, 0.6), (1.5, 0.0), (2.0, 0.0), (5.0, -0.6), (5.5, -0.6)]]
    mbm = pbr("mailbox", (0.02, 0.02, 0.022), rough=0.4, metal=0.6, noise=0.05)
    for x in (-7.5, 6.0, 19.5):
        box("mbpost", (x, 16.0, 0.5), (0.09, 0.09, 1.0), pbr("postwood", (0.3, 0.22, 0.14), 0.8, noise=0.3, bump=0.4, scale=20), 0.01)
        box("mailbox", (x, 16.0, 1.08), (0.22, 0.48, 0.24), mbm, 0.05)
    bin_ = pbr("bin", (0.05, 0.22, 0.08), rough=0.5, noise=0.05)
    for x in (-9.0, 4.5, 23.0):
        box("bin", (x, 16.0, 0.55), (0.6, 0.7, 1.0), bin_, 0.04)
    cyl("hydrant", (-1.6, 6.75, 0.4), 0.1, 0.7, pbr("hydr", (0.6, 0.04, 0.03), 0.4, noise=0.05))
    hoop(9.0, 18.4)
    trampoline(-14.0, -6.2)
    p = os.path.join(TEX, "hopscotch.png"); hopscotch_png(p)
    plane("hopscotch", (0.0, -3.0, 0.092), 1.4, 2.8, img_mat("hopm", p, 0.9), rot=(0, 0, 0))
    fence(9.2, 18.8, 5.05)
    R.sign_png(os.path.join(TEX, "sign2.png"))          # TOWN RULE / NEVER JUMP
    R.street_sign(0.32, 3.6)
    sg_objs, _ = E.new_objs(R.street_sign, 30.5, 15.9)

# ------------------------------------------------------------------ people
CAST = {
    # name: (hood, hair, iris, brow, skin, scale, long_hair)
    "oldman": ((0.30, 0.20, 0.12), (0.55, 0.55, 0.55), (80, 80, 90), (200, 200, 200), (0.78, 0.55, 0.45), 0.97, False),
    "mom": ((0.06, 0.25, 0.12), (0.10, 0.05, 0.03), (60, 45, 35), (40, 25, 20), (0.85, 0.62, 0.50), 0.95, True),
    "dad": ((0.04, 0.09, 0.30), (0.12, 0.08, 0.05), (60, 80, 120), (45, 30, 22), (0.85, 0.62, 0.50), 1.02, False),
    "girl": ((0.55, 0.15, 0.30), (0.30, 0.15, 0.06), (70, 110, 70), (120, 60, 30), (0.80, 0.55, 0.42), 0.74, True),
    "boy": ((0.60, 0.50, 0.05), (0.03, 0.02, 0.015), (60, 45, 35), (30, 22, 18), (0.55, 0.36, 0.26), 0.72, False),
    "shopper": ((0.30, 0.10, 0.40), (0.35, 0.20, 0.10), (60, 80, 120), (90, 50, 30), (0.70, 0.48, 0.36), 0.96, True),
    "teen": ((0.02, 0.02, 0.025), (0.02, 0.015, 0.012), (60, 45, 35), (30, 22, 18), (0.55, 0.36, 0.26), 1.0, False),
    "granny": ((0.45, 0.35, 0.50), (0.75, 0.75, 0.75), (80, 80, 90), (200, 200, 200), (0.85, 0.65, 0.55), 0.92, True),
    "jogger": ((0.75, 0.30, 0.05), (0.22, 0.12, 0.05), (70, 110, 70), (100, 55, 25), (0.80, 0.55, 0.42), 1.0, False),
}

def build_cast():
    W["max"] = E.Person("max")
    for name, (hood, hair, iris, brow, skin, sc, longh) in CAST.items():
        p = E.Person(name, hood=hood, hair=hair, iris=iris, brow=brow, freckles=False, skin=skin)
        hm = [sl.material for o in p.objs for sl in getattr(o, "material_slots", []) if sl.material and sl.material.name.startswith(name + "_hair")]
        if longh and hm:
            o = box(name + "_long", (0, 0.11, 1.55), (0.36, 0.13, 0.44), hm[0], 0.03, parent=p.head); p.objs.append(o)
            group(name, [o])
        if name == "oldman":
            o = box("mustache", (0, -0.168, 1.60), (0.17, 0.03, 0.045), hm[0], 0.012, parent=p.head); p.objs.append(o)
            group(name, [o])
        p.scale = sc
        W[name] = p
    group("people", [o for n in CAST for o in W[n].objs])

def put(name, x, y, turn=0.0, z=WALK_Z, **k):
    p = W[name]; show(name)
    p.pose(x=x, y=y, z=z, turn=turn, **k)
    p.root.scale = (getattr(p, "scale", 1.0),) * 3

def walk_pose(t, start, end, speed=1.25, phase0=0.0):
    sx, sy = start; ex, ey = end
    L = math.hypot(ex - sx, ey - sy); d = min(L, speed * t); u = d / L if L else 1
    x, y = sx + (ex - sx) * u, sy + (ey - sy) * u
    turn = math.atan2(ex - sx, -(ey - sy))
    ph = math.pi * d / 0.52 + phase0; a = 0.32 if d < L else 0.0
    return dict(x=x, y=y, turn=turn, leg_l=a * math.sin(ph), leg_r=-a * math.sin(ph),
                arm_l=-a * 1.1 * math.sin(ph), arm_r=a * 1.1 * math.sin(ph), z=WALK_Z + 0.012 * abs(math.cos(ph)))

# crowd on Saturday: name -> (x, y, turn)   turn 0 faces -Y (south), pi faces +Y (north)
CROWD = {"oldman": (3.6, 6.0, math.pi - 0.3), "mom": (-3.2, 6.1, math.pi + 0.35), "girl": (-2.6, 5.7, math.pi + 0.3),
         "dad": (-4.3, 15.0, 0.4), "boy": (-3.5, 14.7, 0.35), "shopper": (4.6, 15.0, -0.4), "teen": (6.2, 6.1, math.pi - 0.6),
         "granny": (2.5, 15.2, -0.25), "jogger": (-6.5, 6.2, math.pi + 0.6)}

def crowd(expr="scared", keyp="sat", **face):
    for n, (x, y, t) in CROWD.items():
        put(n, x, y, t, nod=-0.05, arm_l=0.03, arm_r=0.03)
        if expr: W[n].face(f"{keyp}", expr, **face)

# ------------------------------------------------------------------ shots
def base(env="day", people=False):
    E.set_env(env)
    for g in ("max", "people", "mbox", "shoe", "groceries", "dog", "bigshadow"):
        show(g, False)
    if people: show("people")
    W["shadow"].location = (-200, 0, 35)

def max_pose(**k):
    a = dict(x=MAXP[0], y=MAXP[1], z=ROAD_Z, arm_l=0.03, arm_r=0.03); a.update(k)
    show("max"); W["max"].pose(**a)

def S01(i, n):    # hook: Max in mid-air above Main Street, the whole street staring
    base(people=True); crowd("scared", "hook", look_y=0.7)
    max_pose(z=ROAD_Z + 1.9, nod=-0.2, arm_l=-0.4, arm_r=-0.4, out_l=2.3, out_r=2.3, leg_l=0.3, leg_r=-0.2)
    W["max"].face("S01", "gleeful", look_y=0.6)
    E.cam((1.6, 6.3, 1.2), (0.0, 10.8, 2.7), 24, 5.6, focus=(0, 10.5, 2.6))

def S02(i, n):    # the dog, staring up
    base(people=True); crowd(None)
    show("dog"); W["dog"].location = (1.6, 5.9, 0); W["dog"].rotation_euler = (0, 0, math.pi + 0.3)
    E.cam((2.35, 7.35, 0.5), (1.6, 5.85, 0.65), 40, 2.4)

def S03(i, n):    # faces on the north sidewalk
    base(people=True); crowd("scared", "hook", look_y=0.7, pupil=0.7)
    E.cam((-2.0, 12.4, 1.45), (-3.9, 15.0, 1.45), 32, 2.4, focus=(-3.9, 14.9, 1.45))

def S04(i, n):    # Max moving in, carrying a box down the sidewalk
    base(people=True)
    for nm, (x, y) in [("jogger", (-14.0, 15.0)), ("granny", (-9.0, 15.1))]:
        put(nm, x, y, 0.0)
    t = i / 12.0
    wp = walk_pose(t, (-7.0, 6.05), (-3.0, 6.05), 1.15)
    wp.update(arm_l=-0.85, arm_r=-0.85, out_l=-0.12, out_r=-0.12)
    show("max"); W["max"].pose(**wp, nod=0.05, yaw=-0.3)
    W["max"].face("S04", "curious", look_x=-0.5)
    b = W["mbox"]; show("mbox")
    fwd = Vector((math.sin(wp["turn"]), -math.cos(wp["turn"]), 0))
    b.location = Vector((wp["x"], wp["y"], 0)) + fwd * 0.42 + Vector((0, 0, wp["z"] + 1.0)); b.rotation_euler = (0, 0, wp["turn"])
    E.cam((-2.0, 9.6, 1.35), (-5.0, 6.0, 1.2), 30, 4.0, focus=(-5.0, 6.05, 1.3))

def S05(i, n):    # Main Street establishing shot: people going about their day
    base()
    for nm, (x, y, t) in {"mom": (-8.0, 15.0, -math.pi / 2), "girl": (-7.3, 14.9, -math.pi / 2), "dad": (-20.0, 6.1, math.pi / 2),
                          "shopper": (31.0, 15.0, math.pi / 2), "teen": (12.0, 6.1, -math.pi / 2), "jogger": (-2.0, 15.0, math.pi / 2),
                          "granny": (19.0, 6.2, math.pi)}.items():
        put(nm, x, y, t, leg_l=0.25, leg_r=-0.25, arm_l=-0.25, arm_r=0.25)
    E.cam((16.0, 10.0, 3.0), (-14.0, 11.0, 1.2), 28, 8.0)

def S06(i, n):    # chained basketball hoop
    base()
    E.cam((10.2, 15.6, 2.1), (9.0, 17.85, 2.95), 32, 2.8)

def S07(i, n):    # chained trampoline
    base()
    E.cam((-10.6, -9.6, 2.4), (-14.0, -6.2, 0.7), 30, 4.0)

def S08(i, n):    # kids "playing" hopscotch by walking
    base()
    t = i / 12.0
    for nm, st, en, ph in (("girl", (0.0, -1.2), (0.0, -4.3), 0.0), ("boy", (0.2, 0.6), (0.2, -2.6), 1.6)):
        wp = walk_pose(t, st, en, 0.55, ph); wp.update(nod=0.35)
        show(nm); W[nm].pose(**wp); W[nm].root.scale = (W[nm].scale,) * 3
        W[nm].face("S08", "reading", look_y=-0.8)
    E.cam((0.9, -6.6, 1.1), (0.0, -2.6, 0.5), 30, 4.0, focus=(0, -3.4, 0.6))

def S09(i, n):    # NEVER JUMP sign
    base()
    E.cam((0.62, 2.25, 1.95), (0.32, 3.6, 2.07), 45, 2.0)

def S10(i, n):    # second sign near the store, people walking past
    base()
    put("shopper", 29.6, 15.1, math.pi / 2, leg_l=0.25, leg_r=-0.25, arm_l=-0.25, arm_r=0.25)
    put("dad", 32.5, 14.8, -math.pi / 2, leg_l=-0.25, leg_r=0.25, arm_l=0.25, arm_r=-0.25)
    E.cam((27.4, 11.4, 1.6), (31.0, 16.4, 2.2), 30, 4.0, focus=(30.5, 15.9, 2.0))

FENCE_Y = 5.05
def talk(max_face, old_face, keym, keyo, old_lean=0.0, old_nod=0.0):
    max_pose(x=12.6, y=6.0, z=WALK_Z, turn=0.25, nod=0.05)
    put("oldman", 12.9, 4.35, math.pi + 0.2, lean=old_lean, nod=old_nod, arm_l=-0.35, arm_r=-0.35, out_l=-0.1, out_r=-0.1)
    W["max"].face(keym, *max_face[:1], **max_face[1]); W["oldman"].face(keyo, *old_face[:1], **old_face[1])

def S11(i, n):
    base(); talk(("curious", dict(look_x=0.3)), ("relaxed", dict()), "S11", "S11")
    E.cam((13.4, 7.3, 1.8), (12.75, 4.35, 1.5), 35, 2.8, focus=(12.9, 4.4, 1.55))

def S12(i, n):
    base(); talk(("curious", dict()), ("neutral", dict(smile_l=-0.1, smile_r=-0.1, open_l=0.7, open_r=0.7, brow_l=-0.4, brow_r=-0.4)),
                 "S12", "S12", old_lean=0.12)
    E.cam((12.5, 6.4, 1.55), (12.9, 4.35, 1.55), 45, 2.0)

def S13(i, n):
    base(); talk(("curious", dict()), ("reading", dict(open_l=0.55, open_r=0.55, look_y=0.0, pupil=0.75)), "S13", "S13", old_lean=0.18)
    show("max", False)
    E.cam((12.75, 6.45, 1.62), (12.9, 4.35, 1.58), 50, 2.0)

def S14(i, n):
    base(); talk(("confused", dict(look_x=0.2)), ("reading", dict()), "S14", "S13x")
    E.cam((12.2, 4.75, 1.55), (12.6, 6.0, 1.6), 50, 2.0)

def S15(i, n):    # "a dumb small-town superstition"
    base()
    max_pose(x=1.0, y=6.05, z=WALK_Z, turn=0.3, yaw=-0.2, tilt=0.08)
    W["max"].face("S15", "smirk", look_x=-0.5)
    E.cam((1.5, 4.9, 1.55), (1.0, 6.05, 1.68), 45, 2.0)

def S16(i, n):    # everyone walks carefully
    base()
    for nm, (x, y, t) in {"granny": (-1.0, 6.1, -math.pi / 2), "boy": (-2.2, 6.0, -math.pi / 2), "jogger": (1.5, 15.0, math.pi / 2),
                          "mom": (-4.0, 15.0, -math.pi / 2)}.items():
        put(nm, x, y, t, leg_l=0.15, leg_r=-0.12, arm_l=-0.1, arm_r=0.1, nod=0.3)
        W[nm].face("S16", "reading", look_y=-0.8)
    E.cam((-6.5, 9.0, 1.2), (1.0, 7.5, 1.0), 32, 4.0)

def S17(i, n):    # Saturday: Max in the middle of Main Street, half the town watching
    base(people=True); crowd("puzzled", "sat", look_y=0.0)
    max_pose(nod=0.0, yaw=0.2); W["max"].face("S17", "determined", look_x=0.3)
    E.cam((-8.5, 9.6, 1.3), (0.0, 10.6, 1.4), 32, 5.6, focus=(0, 10.5, 1.4))

def S18(i, n):    # worried faces
    base(people=True); crowd("scared", "sat2", mouth_open=0.2, look_x=0.3)
    E.cam((4.6, 8.3, 1.5), (3.4, 6.0, 1.55), 40, 2.4, focus=(3.6, 6.0, 1.55))

def S19(i, n):    # bends his knees
    base(people=True); crowd(None)
    max_pose(z=ROAD_Z - 0.07, lean=0.22, nod=-0.25, arm_l=0.95, arm_r=0.95)
    W["max"].face("S19", "determined")
    E.cam((1.6, 7.2, 0.6), (0.0, 10.5, 1.1), 30, 2.8)

def jump_z(i):
    u = min(1.0, i / 11.0); return 2.0 * (1 - (1 - u) ** 2.2)

def S20(i, n):    # and he jumped
    base(people=True); crowd(None)
    z = jump_z(i); up = ss(0, 5, i)
    max_pose(z=ROAD_Z + z, lean=0.22 * (1 - up), nod=-0.2 * up, arm_l=0.95 * (1 - up) - 0.4 * up, arm_r=0.95 * (1 - up) - 0.4 * up,
             out_l=2.3 * up, out_r=2.3 * up, leg_l=0.25 * up, leg_r=-0.15 * up)
    W["max"].face("S20", "gleeful")
    E.cam((1.6, 6.3, 1.2), (0.0, 10.8, 2.7), 24, 5.6, focus=(0, 10.5, 2.6))

def S21(i, n):    # up there, grinning
    base(people=True); crowd(None)
    max_pose(z=ROAD_Z + 2.0, nod=-0.1, arm_l=-0.4, arm_r=-0.4, out_l=2.3, out_r=2.3, leg_l=0.25, leg_r=-0.15)
    W["max"].face("S21", "gleeful", look_y=0.2)
    E.cam((0.8, 7.4, 1.8), (0.0, 10.5, 4.2), 33, 2.8)

def S22(i, n):    # the birds go silent
    base()
    E.cam((1.4, 7.6, 4.6), (1.75, 5.9, 6.55), 55, 2.0)

def S23(i, n):    # faces go white
    base(people=True); crowd("shocked", "sat3", look_y=0.8, pupil=0.6)
    E.cam((-1.2, 12.2, 1.5), (-3.8, 15.0, 1.5), 32, 2.4, focus=(-3.8, 14.9, 1.5))

def S24(i, n):    # dropped groceries
    base(people=True); crowd("shocked", "sat3", look_y=0.8, pupil=0.6)
    g, oranges = W["groceries"]; show("groceries")
    g.location = (4.4, 14.7, 0.55); g.rotation_euler = (0.6, 0.3, 0.2)
    for k, o in enumerate(oranges):
        o.location = (4.4 + 0.12 * math.cos(k * 1.3), 14.5 - 0.1 * k, 0.75 + 0.12 * k)
    E.cam((5.6, 12.9, 0.7), (4.5, 14.8, 0.8), 35, 2.4)

def S25(i, n):    # never came down: a huge shadow sweeps over, and he is gone
    base(people=True); crowd("shocked", "sat3", look_y=0.8, pupil=0.6)
    sh = W["shadow"]; show("bigshadow")
    sh.location = (lerp(-70.0, 40.0, ss(0, 13, i)), -15.0, 35.0)
    gone = i >= 9
    max_pose(z=ROAD_Z + 2.0 + 0.04 * i, nod=-0.1, arm_l=-0.4, arm_r=-0.4, out_l=2.3, out_r=2.3, leg_l=0.25, leg_r=-0.15)
    W["max"].face("S25", "scared" if i >= 6 else "gleeful", look_y=0.9)
    show("max", not gone)
    s = W["shoe"]; show("shoe", gone)
    if gone:
        u = (i - 9) / 12.0
        s.location = (0.1, 10.5, ROAD_Z + max(0.0, 2.0 - 4.9 * u * u)); s.rotation_euler = (u * 7, u * 3, 0)
    E.cam((1.6, 6.3, 1.2), (0.0, 10.8, 2.7), 24, 5.6, focus=(0, 10.5, 2.6))

def S26(i, n):    # empty sky over Main Street
    base(people=True); crowd(None)
    E.cam((0.3, 8.6, 1.2), (0.0, 12.0, 6.5), 28, 5.6)

def S27(i, n):    # the shoe lands
    base(people=True); crowd(None)
    s = W["shoe"]; show("shoe")
    u = i / 12.0; z = max(0.0, 1.0 - 4.9 * (u + 0.25) ** 2 + 0.3)
    if i >= n - 3: z = 0.0
    s.location = (0.1, 10.5, ROAD_Z + z); s.rotation_euler = (0 if z == 0 else 0.8 + u * 5, 0, 0.6)
    E.cam((0.8, 9.6, 0.18), (0.1, 10.5, 0.15), 45, 2.0)

def S28(i, n):    # nobody screamed
    base(people=True); crowd("neutral", "calm", open_l=0.7, open_r=0.7, smile_l=0.0, smile_r=0.0)
    s = W["shoe"]; show("shoe"); s.location = (0.1, 10.5, ROAD_Z); s.rotation_euler = (0, 0, 0.6)
    E.cam((0.6, 7.0, 0.9), (0.0, 16.0, 1.4), 20, 5.6, focus=(0.0, 15.0, 1.4))

def S29(i, n):    # everyone just goes back inside
    base()
    t = i / 12.0
    walkers = {"dad": ((-4.3, 15.0), (-5.0, 18.6)), "boy": ((-3.5, 14.7), (-4.6, 18.5)), "granny": ((2.5, 15.2), (2.5, 18.6)),
               "shopper": ((4.6, 15.0), (8.6, 18.6)), "mom": ((-3.2, 6.1), (-3.2, 2.5)), "girl": ((-2.6, 5.7), (-2.8, 2.4))}
    for nm, (st, en) in walkers.items():
        wp = walk_pose(t, st, en, 1.0, hash(nm) % 3); wp.update(nod=0.25)
        show(nm); W[nm].pose(**wp); W[nm].root.scale = (W[nm].scale,) * 3
        W[nm].face("S29", "neutral", open_l=0.6, open_r=0.6, smile_l=0.0, smile_r=0.0, look_y=-0.6)
    put("oldman", 3.6, 6.0, math.pi - 0.3); W["oldman"].face("S29", "neutral", open_l=0.7, open_r=0.7)
    s = W["shoe"]; show("shoe"); s.location = (0.1, 10.5, ROAD_Z); s.rotation_euler = (0, 0, 0.6)
    E.cam((0.6, 7.0, 1.6), (0.0, 16.0, 1.6), 18, 8.0)

def oldman_shoe(nod):
    put("oldman", 0.3, 10.1, 0.15, z=ROAD_Z, nod=nod, arm_l=-0.8, arm_r=-0.05, out_l=-0.15)
    bpy.context.view_layer.update()
    s = W["shoe"]; show("shoe")
    sh = W["oldman"].sh[-1].matrix_world
    s.matrix_world = sh @ Matrix.Translation((0.0, -0.05, -0.66)) @ Matrix.Rotation(1.2, 4, "X")

def S30(i, n):    # the old man picks up the shoe and looks up
    base(); oldman_shoe(-0.55)
    W["oldman"].face("S30", "reading", look_y=0.9, open_l=0.7, open_r=0.7)
    E.cam((1.0, 8.4, 0.75), (0.3, 10.1, 1.75), 32, 2.8)

def S31(i, n):    # "It's hungry again."
    base(); oldman_shoe(-0.5)
    W["oldman"].face("S31", "neutral", look_y=0.95, open_l=0.62, open_r=0.62, brow_l=-0.3, brow_r=-0.3, smile_l=-0.2, smile_r=-0.2,
                     mouth_open=0.12)
    E.cam((0.6, 8.6, 1.2), (0.3, 10.1, 1.72), 45, 2.0)

SHOTS = {f"S{k:02d}": (globals()[f"S{k:02d}"], 1) for k in range(1, 32)}
SHOTS.update({"S04": (S04, 24), "S08": (S08, 20), "S20": (S20, 12), "S25": (S25, 20), "S27": (S27, 12), "S29": (S29, 24)})

def build(pct, spp):
    S.reset(); S.MATS.clear(); E.GROUPS.clear(); E.CURTAINS.clear()
    R.face_png(os.path.join(TEX, "face2.png"))
    build_town()
    E.find_curtains()
    build_cast()
    W["groceries"] = groceries(); W["shoe"] = shoe(); W["mbox"] = held_box()
    W["dog"] = dog(0, 0, 0); W["shadow"] = shadow_caster()
    R.setup(pct, spp)
    E.build_env(); E.make_cam()
    sc = bpy.context.scene
    sc.render.use_persistent_data = True; sc.cycles.adaptive_threshold = 0.02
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
        for i in ([n // 2 if n > 1 else 0] if preview else range(n)):
            name = f"{sid}.png" if n == 1 else f"{sid}_{i:03d}.png"
            sc.render.filepath = os.path.join(OUT, "preview" if preview else "shots", name)
            if not preview and "--redo" not in sys.argv and os.path.exists(sc.render.filepath):
                continue
            fn(i, n)
            bpy.ops.render.render(write_still=True)
            print("RENDERED", sid, i, flush=True)
    print("done")
