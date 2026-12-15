"""Block Story: realistic-lighting blocky world, built and path-traced with Blender (bpy, Cycles).

Run:  python3 scene3d.py [percent] [samples]
Coordinates: Blender Z-up, the kid stands at the origin facing -Y (toward the camera).
"""
import math, random, sys, os
import bpy
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "tex"); os.makedirs(TEX, exist_ok=True)
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
random.seed(7)

# ------------------------------------------------------------------ textures (PIL)
def face_png(path, n=1024):
    """Face decal for a plane covering the head front, x,z in [-0.5, 0.5]."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    P = lambda x, z: ((x + 0.5) * n, (0.5 - z) * n)
    bl = Image.new("RGBA", (n, n), (0, 0, 0, 0)); bd = ImageDraw.Draw(bl)
    for sx in (-1, 1):
        cx, cy = P(0.34 * sx, -0.07)
        bd.ellipse([cx - 95, cy - 50, cx + 95, cy + 50], fill=(255, 110, 110, 85))
    im.alpha_composite(bl.filter(ImageFilter.GaussianBlur(26)))
    d = ImageDraw.Draw(im)
    for sx in (-1, 1):
        cx, top = P(0.16 * sx, 0.19); _, bot = P(0, -0.02)
        d.ellipse([cx - 50, top, cx + 50, bot], fill=(24, 22, 30, 255))
        d.ellipse([cx - 22, top + 26, cx + 12, top + 76], fill=(255, 255, 255, 255))
        d.ellipse([cx + 12, bot - 58, cx + 28, bot - 36], fill=(255, 255, 255, 210))
        bx, by = P(0.16 * sx, 0.285)
        d.line([bx - 62, by + 10 * sx, bx + 62, by - 10 * sx], fill=(160, 70, 28, 255), width=26)
    x0, y0 = P(-0.13, -0.05); x1, y1 = P(0.13, -0.22)
    d.arc([x0, y0 - 60, x1, y1], 25, 155, fill=(130, 40, 45, 255), width=24)
    for fx, fz in ((-0.40, -0.03), (-0.35, -0.08), (-0.30, -0.02), (-0.27, -0.09),
                   (0.40, -0.03), (0.35, -0.08), (0.30, -0.02), (0.27, -0.09)):
        x, y = P(fx, fz); d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=(205, 120, 78, 255))
    im.save(path)

def sign_png(path, w=1280, h=700):
    im = Image.new("RGBA", (w, h), (246, 214, 112, 255)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([28, 28, w - 28, h - 28], 50, outline=(196, 52, 44), width=30)
    f = ImageFont.truetype(FONT, 210)
    for txt, y in (("NEVER", 110), ("JUMP!", 370)):
        tw = d.textlength(txt, font=f)
        d.text(((w - tw) / 2, y), txt, font=f, fill=(196, 44, 40))
    im.save(path)

# ------------------------------------------------------------------ scene helpers
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}
def mat(name, color, rough=0.45, noise=0.06, bump=0.0, scale=6.0, metal=0.0, coat=0.0, tint2=None, rand=0.0):
    """Principled material with subtle colour noise (+optional bump / per-object random tint)."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    bsdf = N["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if coat: bsdf.inputs["Coat Weight"].default_value = coat
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 6
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    c2 = tint2 or tuple(max(0, c * (1 - noise * 2)) for c in color)
    ramp.color_ramp.elements[0].color = (*c2, 1); ramp.color_ramp.elements[1].color = (*color, 1)
    L.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    col_out = ramp.outputs["Color"]
    if rand:
        oi = N.new("ShaderNodeObjectInfo"); mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = 1.0
        mr = N.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = 1 - rand
        L.new(oi.outputs["Random"], mr.inputs["Value"])
        cmb = N.new("ShaderNodeCombineColor")
        for k in ("Red", "Green", "Blue"): L.new(mr.outputs["Result"], cmb.inputs[k])
        L.new(col_out, mix.inputs[6]); L.new(cmb.outputs["Color"], mix.inputs[7]); col_out = mix.outputs[2]
    L.new(col_out, bsdf.inputs["Base Color"])
    if bump:
        bn = N.new("ShaderNodeBump"); bn.inputs["Strength"].default_value = bump
        nz2 = N.new("ShaderNodeTexNoise"); nz2.inputs["Scale"].default_value = scale * 8
        L.new(tc.outputs["Object"], nz2.inputs["Vector"])
        L.new(nz2.outputs["Fac"], bn.inputs["Height"]); L.new(bn.outputs["Normal"], bsdf.inputs["Normal"])
    MATS[name] = m
    return m

def img_mat(name, path, rough=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; bsdf = N["Principled BSDF"]
    t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(path); t.interpolation = "Cubic"
    L.new(t.outputs["Color"], bsdf.inputs["Base Color"]); L.new(t.outputs["Alpha"], bsdf.inputs["Alpha"])
    bsdf.inputs["Roughness"].default_value = rough
    return m

def brick_mat(name, c1, c2, mortar, scale, rough=0.7, bump=0.25, rows=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; bsdf = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); b = N.new("ShaderNodeTexBrick")
    b.inputs["Scale"].default_value = scale; b.inputs["Mortar Size"].default_value = 0.012
    b.inputs["Color1"].default_value = (*c1, 1); b.inputs["Color2"].default_value = (*c2, 1)
    b.inputs["Mortar"].default_value = (*mortar, 1)
    if rows: b.inputs["Row Height"].default_value = rows; b.inputs["Brick Width"].default_value = rows * 4
    L.new(tc.outputs["Object"], b.inputs["Vector"])
    L.new(b.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bn = N.new("ShaderNodeBump"); bn.inputs["Strength"].default_value = bump; bn.invert = True
    L.new(b.outputs["Fac"], bn.inputs["Height"]); L.new(bn.outputs["Normal"], bsdf.inputs["Normal"])
    return m

def box(name, loc, dims, m, bevel=0.05, rot=(0, 0, 0), parent=None, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.name = name
    o.data.transform(Matrix.Diagonal((*dims, 1)))
    o.rotation_euler = rot
    if bevel:
        bv = o.modifiers.new("bevel", "BEVEL"); bv.width = bevel; bv.segments = seg
        bv.harden_normals = True
        for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m)
    if parent: attach(o, parent)
    return o

def cyl(name, loc, r, depth, m, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=24)
    o = bpy.context.object; o.name = name; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    if parent: attach(o, parent)
    return o

def plane(name, loc, w, h, m, rot=(math.pi / 2, 0, 0), parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = (w, h, 1)
    o.data.materials.append(m)
    if parent: attach(o, parent)
    return o

def empty(name, loc):
    o = bpy.data.objects.new(name, None); o.location = loc
    bpy.context.scene.collection.objects.link(o)
    return o

def attach(o, parent):
    bpy.context.view_layer.update()
    o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()

# ------------------------------------------------------------------ the kid
SKIN = (0.98, 0.80, 0.64)
def build_kid(pose):
    skin = mat("skin", tuple(c ** 2.2 for c in SKIN), rough=0.42, noise=0.03, scale=3)
    hair = mat("hair", (0.74, 0.17, 0.025), rough=0.38, noise=0.12, bump=0.08, scale=5)
    hood = mat("hoodie", (0.06, 0.20, 0.72), rough=0.62, noise=0.08, bump=0.15, scale=14)
    trim = mat("trim", (0.035, 0.12, 0.48), rough=0.65, noise=0.06, bump=0.15, scale=14)
    jean = mat("jeans", (0.04, 0.06, 0.13), rough=0.7, noise=0.15, bump=0.25, scale=22)
    shoe = mat("shoe", (0.86, 0.86, 0.86), rough=0.35, noise=0.02)
    sole = mat("sole", (0.09, 0.09, 0.11), rough=0.6, noise=0.02)
    lace = mat("lace", (0.92, 0.92, 0.92), rough=0.5, noise=0.0)
    root = empty("kid", (0, 0, 0))

    # head group (rotates as one)
    head = empty("head", (0, 0, 2.36)); attach(head, root)
    H = Vector((0, 0, 2.36))
    box("headbox", H, (1.24, 1.16, 1.16), skin, 0.14, parent=head)
    face = img_mat("face", os.path.join(TEX, "face.png"), rough=0.42)
    plane("face", H + Vector((0, -0.5815, 0)), 1.0, 1.0, face, parent=head)
    box("hair_cap", H + Vector((0, 0.04, 0.61)), (1.34, 1.30, 0.30), hair, 0.09, parent=head)
    box("hair_back", H + Vector((0, 0.49, 0.20)), (1.34, 0.34, 0.86), hair, 0.08, parent=head)
    for sx in (-1, 1):
        box(f"hair_side{sx}", H + Vector((0.615 * sx, 0.14, 0.33)), (0.16, 0.92, 0.56), hair, 0.06, parent=head)
    for fx, fh, rl in ((-0.38, 0.24, -0.10), (0.0, 0.30, 0.07), (0.37, 0.22, 0.13)):
        box(f"fringe{fx}", H + Vector((fx, -0.55, 0.56)), (0.46, 0.18, fh), hair, 0.05,
            rot=(0, rl, 0), parent=head)
    head.rotation_euler = (pose.get("nod", 0), 0, pose.get("yaw", 0))

    box("neck", (0, 0, 1.84), (0.36, 0.36, 0.18), skin, 0.05, parent=root)
    box("torso", (0, 0, 1.32), (1.04, 0.64, 0.92), hood, 0.11, parent=root)
    box("hood", (0, 0.21, 1.80), (0.90, 0.34, 0.24), trim, 0.10, parent=root)
    box("hem", (0, 0, 0.90), (1.08, 0.68, 0.14), trim, 0.05, parent=root)
    box("pocket", (0, -0.33, 1.07), (0.72, 0.04, 0.30), trim, 0.03, parent=root)
    for sx in (-1, 1):
        cyl(f"string{sx}", (0.12 * sx, -0.335, 1.60), 0.018, 0.26, lace, parent=root)
        cyl(f"aglet{sx}", (0.12 * sx, -0.335, 1.455), 0.026, 0.05, mat("aglet", (0.6, 0.6, 0.6), 0.3), parent=root)

    for sx, key in ((-1, "arm_l"), (1, "arm_r")):
        piv = empty(f"shoulder{sx}", (0.72 * sx, 0, 1.70)); attach(piv, root)
        box(f"arm{sx}", (0.72 * sx, 0, 1.32), (0.40, 0.44, 0.80), hood, 0.09, parent=piv)
        box(f"cuff{sx}", (0.72 * sx, 0, 0.95), (0.42, 0.46, 0.12), trim, 0.04, parent=piv)
        box(f"hand{sx}", (0.72 * sx, 0, 0.79), (0.32, 0.34, 0.20), skin, 0.07, parent=piv)
        piv.rotation_euler = (pose.get(key, 0), pose.get(key + "_out", 0) * sx, 0)
    for sx, key in ((-1, "leg_l"), (1, "leg_r")):
        piv = empty(f"hip{sx}", (0.25 * sx, 0, 0.86)); attach(piv, root)
        box(f"leg{sx}", (0.25 * sx, 0, 0.50), (0.44, 0.48, 0.76), jean, 0.07, parent=piv)
        box(f"shoe{sx}", (0.25 * sx, -0.06, 0.16), (0.48, 0.64, 0.18), shoe, 0.07, parent=piv)
        box(f"sole{sx}", (0.25 * sx, -0.06, 0.045), (0.50, 0.66, 0.07), sole, 0.025, parent=piv)
        box(f"toe{sx}", (0.25 * sx, -0.30, 0.20), (0.40, 0.10, 0.10), sole, 0.03, parent=piv)
        piv.rotation_euler = (pose.get(key, 0), 0, 0)
    return root

# ------------------------------------------------------------------ the world
def build_world():
    grass = mat("grass", (0.10, 0.36, 0.05), rough=0.85, noise=0.25, bump=0.35, scale=1.2,
                tint2=(0.06, 0.24, 0.035))
    box("ground", (0, 10, -0.25), (80, 80, 0.5), grass, 0)

    # path: individual stone tiles with random tint
    stone = mat("stone", (0.42, 0.42, 0.44), rough=0.75, noise=0.2, bump=0.4, scale=3, rand=0.18)
    y = -9.0
    while y < 4.0:
        for x in (-0.47, 0.47):
            box("tile", (x + random.uniform(-0.02, 0.02), y, 0.02 + random.uniform(0, 0.025)),
                (0.88, 0.88, 0.12), stone, 0.04, rot=(0, 0, random.uniform(-0.03, 0.03)))
        y += 0.94

    # house
    hx, hy = -3.6, 4.6
    wall = brick_mat("siding", (0.80, 0.70, 0.55), (0.76, 0.66, 0.52), (0.55, 0.47, 0.37), 2.2, rows=0.08)
    roof = brick_mat("roof", (0.45, 0.06, 0.04), (0.38, 0.05, 0.035), (0.15, 0.02, 0.02), 3.0, rough=0.55, bump=0.6, rows=0.12)
    white = mat("whitewood", (0.85, 0.85, 0.83), rough=0.5, noise=0.03)
    door = mat("door", (0.32, 0.10, 0.04), rough=0.5, noise=0.15, bump=0.1, scale=10)
    glass = bpy.data.materials.new("glass"); glass.use_nodes = True
    gb = glass.node_tree.nodes["Principled BSDF"]
    gb.inputs["Base Color"].default_value = (0.06, 0.09, 0.12, 1); gb.inputs["Roughness"].default_value = 0.03
    gb.inputs["Coat Weight"].default_value = 1.0
    dark = mat("dark", (0.05, 0.04, 0.035), rough=0.8)
    box("walls", (hx, hy, 1.4), (3.4, 3.0, 2.8), wall, 0.04)
    box("gable", (hx, hy, 2.8), (2.4, 2.9, 2.4), wall, 0.03, rot=(0, math.pi / 4, 0))
    for s in (-1, 1):
        box(f"roof{s}", (hx + 0.92 * s, hy, 3.72), (2.85, 3.5, 0.16), roof, 0.03, rot=(0, s * math.pi / 4, 0))
    box("ridge", (hx, hy, 4.60), (0.24, 3.55, 0.18), roof, 0.05)
    box("chimney", (hx + 0.95, hy + 0.6, 4.2), (0.42, 0.42, 1.1), brick_mat("chim", (0.42, 0.16, 0.10), (0.36, 0.13, 0.08), (0.6, 0.55, 0.5), 6), 0.02)
    fy = hy - 1.51
    box("doorframe", (hx + 0.7, fy, 1.0), (0.94, 0.08, 2.0), white, 0.02)
    box("door", (hx + 0.7, fy - 0.03, 0.96), (0.76, 0.08, 1.84), door, 0.03)
    for k in range(2):
        box(f"panel{k}", (hx + 0.7, fy - 0.08, 0.55 + 0.85 * k), (0.52, 0.03, 0.62), door, 0.02)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, location=(hx + 1.0, fy - 0.11, 1.0))
    bpy.context.object.data.materials.append(mat("brass", (0.8, 0.6, 0.25), 0.25, metal=1.0))
    box("step", (hx + 0.7, fy - 0.3, 0.06), (1.1, 0.5, 0.12), stone, 0.03)
    box("winframe", (hx - 0.85, fy, 1.7), (1.0, 0.08, 0.9), white, 0.02)
    box("winglass", (hx - 0.85, fy - 0.03, 1.7), (0.84, 0.04, 0.74), glass, 0.0)
    box("winbarv", (hx - 0.85, fy - 0.06, 1.7), (0.05, 0.03, 0.74), white, 0.0)
    box("winbarh", (hx - 0.85, fy - 0.06, 1.7), (0.84, 0.03, 0.05), white, 0.0)
    box("sill", (hx - 0.85, fy - 0.08, 1.22), (1.1, 0.16, 0.07), white, 0.02)
    box("interior", (hx - 0.85, fy + 0.3, 1.7), (0.84, 0.5, 0.74), dark, 0.0)

    # trees + bushes
    bark = mat("bark", (0.16, 0.08, 0.035), rough=0.85, noise=0.3, bump=0.6, scale=8)
    leaf = mat("leaves", (0.07, 0.30, 0.03), rough=0.7, noise=0.3, bump=0.5, scale=2.5, rand=0.2,
               tint2=(0.04, 0.17, 0.02))
    def tree(x, y, s=1.0):
        box("trunk", (x, y, 0.85 * s), (0.42 * s, 0.42 * s, 1.7 * s), bark, 0.04)
        box("crown1", (x, y, 2.15 * s), (1.9 * s, 1.9 * s, 1.4 * s), leaf, 0.14,
            rot=(0, 0, random.uniform(-0.3, 0.3)))
        box("crown2", (x + 0.1, y - 0.05, 3.05 * s), (1.2 * s, 1.2 * s, 0.85 * s), leaf, 0.12,
            rot=(0, 0, random.uniform(-0.3, 0.3)))
    for x, y, s in ((3.2, 3.2, 1.0), (5.2, 7.5, 1.15), (-7.0, 9.0, 1.2), (-1.0, 12.5, 1.1),
                    (8.5, 13.0, 1.3), (-10.0, 5.0, 1.0), (11.0, 4.0, 1.1), (-4.5, 16, 1.3)):
        tree(x, y, s)
    for x, y in ((-1.9, 4.2), (-5.6, 2.8), (1.6, 5.8), (-2.4, 1.6)):
        box("bush", (x, y, 0.35), (0.9, 0.8, 0.7), leaf, 0.15, rot=(0, 0, random.uniform(0, 1)))
    # flowers: little stems + coloured heads
    stem = mat("stem", (0.05, 0.25, 0.03), 0.6)
    petals = [mat(f"petal{i}", c, 0.45, noise=0.05) for i, c in
              enumerate([(0.8, 0.05, 0.05), (0.9, 0.65, 0.02), (0.8, 0.3, 0.6), (0.9, 0.9, 0.9)])]
    for i in range(46):
        x = random.choice([-1, 1]) * random.uniform(1.15, 4.0); y = random.uniform(-5.5, 3.5)
        if -5.4 < x < -1.7 and 2.7 < y: continue
        box("stem", (x, y, 0.09), (0.03, 0.03, 0.18), stem, 0.0)
        box("bloom", (x, y, 0.2), (0.11, 0.11, 0.07), random.choice(petals), 0.025)
    # pebbles near the path
    for i in range(30):
        x = random.choice([-1, 1]) * random.uniform(1.0, 1.4); y = random.uniform(-7, 3)
        sz = random.uniform(0.06, 0.14)
        box("pebble", (x, y, sz * 0.35), (sz, sz * 0.9, sz * 0.7), stone, sz * 0.3,
            rot=(0, 0, random.uniform(0, 3)))

    # fence
    fw = mat("fence", (0.82, 0.82, 0.80), rough=0.55, noise=0.05, bump=0.08, scale=12)
    for i in range(9):
        box("post", (1.4 + 0.8 * i, 6.2, 0.5), (0.13, 0.13, 1.0), fw, 0.02)
        box("cap", (1.4 + 0.8 * i, 6.2, 1.03), (0.17, 0.17, 0.06), fw, 0.02)
    for z in (0.35, 0.75):
        box("rail", (1.4 + 3.2, 6.2, z), (6.6, 0.06, 0.1), fw, 0.015)

    # sign
    sx, sy = 1.95, 1.2
    box("signpost", (sx, sy + 0.08, 0.75), (0.14, 0.14, 1.5), bark, 0.02)
    board = mat("board", (0.55, 0.35, 0.14), rough=0.6, noise=0.2, bump=0.2, scale=10)
    box("signboard", (sx, sy, 1.62), (1.66, 0.1, 0.92), board, 0.03)
    plane("signface", (sx, sy - 0.052, 1.62), 1.56, 0.82, img_mat("signtex", os.path.join(TEX, "sign.png"), 0.55))

    # distant hills
    hill = mat("hill", (0.07, 0.26, 0.05), rough=0.9, noise=0.2, scale=0.3)
    for x, y, w, h in ((-22, 40, 30, 7), (8, 48, 36, 9), (30, 36, 24, 6)):
        box("hill", (x, y, h / 2 - 1), (w, 12, h), hill, 1.5)
    # clouds
    cl = bpy.data.materials.new("cloud"); cl.use_nodes = True
    cb = cl.node_tree.nodes["Principled BSDF"]
    cb.inputs["Base Color"].default_value = (1, 1, 1, 1); cb.inputs["Roughness"].default_value = 1
    cb.inputs["Subsurface Weight"].default_value = 0.6; cb.inputs["Subsurface Radius"].default_value = (1, 1, 1)
    for x, y, z, s in ((-12, 46, 15, 1.0), (10, 52, 19, 1.3), (2, 60, 23, 1.0), (16, 40, 12, 0.8)):
        box("cloud", (x, y, z), (6 * s, 3 * s, 1.6 * s), cl, 0.7)
        box("cloud", (x + 1.5 * s, y, z + 1.1 * s), (3.2 * s, 2.6 * s, 1.4 * s), cl, 0.6)
        box("cloud", (x - 1.8 * s, y, z + 0.6 * s), (2.4 * s, 2.2 * s, 1.2 * s), cl, 0.5)

# ------------------------------------------------------------------ lights, camera, render
def setup_render(percent=100, samples=128):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.resolution_percentage = percent
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy"
    sc.view_settings.exposure = 0.0
    # sky
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True
    N = w.node_tree.nodes; L = w.node_tree.links
    sky = N.new("ShaderNodeTexSky")
    sky.sun_elevation = math.radians(38); sky.sun_rotation = math.radians(205)
    sky.altitude = 200; sky.air_density = 1.0; pass
    bg = N["Background"]; bg.inputs["Strength"].default_value = 0.22
    L.new(sky.outputs["Color"], bg.inputs["Color"])
    sky.sun_disc = False
    # sun matching the sky
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 4.2; sun.angle = math.radians(3)
    sun.color = (1.0, 0.94, 0.85)
    so = bpy.data.objects.new("sun", sun); sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(90 - 38), 0, math.radians(205 + 180 - 90))

def camera(loc, target, lens=30, fstop=5.6):
    cam = bpy.data.cameras.new("cam"); cam.lens = lens; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
    cam.dof.use_dof = True; cam.dof.aperture_fstop = fstop
    co = bpy.data.objects.new("cam", cam); bpy.context.scene.collection.objects.link(co)
    co.location = loc
    d = Vector(target) - Vector(loc)
    co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.dof.focus_distance = d.length
    bpy.context.scene.camera = co
    return co

def build(pose=None):
    reset()
    face_png(os.path.join(TEX, "face.png")); sign_png(os.path.join(TEX, "sign.png"))
    build_world()
    build_kid(pose or dict(yaw=0.22, arm_l=0.28, arm_r=-0.28, leg_l=-0.2, leg_r=0.2))

if __name__ == "__main__":
    pct = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    spp = int(sys.argv[2]) if len(sys.argv) > 2 else 128
    build()
    setup_render(pct, spp)
    camera((1.7, -6.6, 1.9), (0.25, 0, 1.75), lens=27)
    out = os.path.join(HERE, f"style_real_{pct}.png")
    bpy.context.scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print("saved", out)
