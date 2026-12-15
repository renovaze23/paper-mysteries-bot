"""Block Story, realistic pass: teen blocky avatar (real proportions, 1.78 m) in a
photo-real suburban street. Blender Cycles. Units are metres, Z up, kid faces -Y.

Run:  python3 scene_real.py [percent] [samples]
"""
import math, random, sys, os
import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import scene3d as S
from scene3d import box, cyl, plane, empty, attach, img_mat

HERE = S.HERE; TEX = S.TEX; FONT = S.FONT
random.seed(11)

# ------------------------------------------------------------------ textures
def face_png(path, n=1024):
    """Teen face for a plane covering the head front, coords in [-0.5, 0.5]."""
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    P = lambda x, z: ((x + 0.5) * n, (0.5 - z) * n)
    soft = Image.new("RGBA", (n, n), (0, 0, 0, 0)); sd = ImageDraw.Draw(soft)
    # nose shadow + under-lip shadow (soft)
    x, y = P(0.035, -0.06); sd.ellipse([x - 28, y - 70, x + 18, y + 22], fill=(150, 80, 60, 30))
    x, y = P(0.0, -0.31); sd.ellipse([x - 70, y - 14, x + 70, y + 14], fill=(150, 80, 60, 55))
    im.alpha_composite(soft.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(im)
    for sx in (-1, 1):
        cx, cy = P(0.205 * sx, 0.04)
        k = 1.45                                                                           # feature scale
        w, h = 74 * k, 34 * k
        d.chord([cx - w, cy - h, cx + w, cy + h], 180, 360, fill=(246, 240, 234, 255))   # sclera
        d.chord([cx - w, cy - h * 0.5, cx + w, cy + h * 0.6], 0, 180, fill=(246, 240, 234, 255))
        d.ellipse([cx - 30 * k, cy - 32 * k, cx + 30 * k, cy + 28 * k], fill=(70, 110, 70, 255))   # green iris
        d.ellipse([cx - 22 * k, cy - 24 * k, cx + 22 * k, cy + 20 * k], outline=(50, 85, 50, 255), width=6)
        d.ellipse([cx - 15 * k, cy - 17 * k, cx + 15 * k, cy + 13 * k], fill=(18, 18, 20, 255))
        d.ellipse([cx + 4 * k, cy - 20 * k, cx + 16 * k, cy - 8 * k], fill=(255, 255, 255, 235))
        d.arc([cx - w - 6, cy - h - 8, cx + w + 6, cy + h + 6], 195, 345, fill=(45, 28, 22, 255), width=17)
        d.arc([cx - w, cy - h * 0.5, cx + w, cy + h * 0.7], 30, 150, fill=(170, 110, 90, 180), width=7)
        bx, by = P(0.205 * sx, 0.215)                                                      # brows
        d.polygon([(bx - 112 * sx, by + 8), (bx + 100 * sx, by - 20), (bx + 96 * sx, by + 12),
                   (bx - 110 * sx, by + 34)], fill=(150, 66, 30, 255))
    nx, ny = P(0.0, -0.10)                                                                  # nose hint
    d.arc([nx - 40, ny - 30, nx + 40, ny + 22], 20, 160, fill=(170, 100, 80, 160), width=8)
    x0, y0 = P(-0.16, -0.25); x1, _ = P(0.17, -0.25)                                       # mouth
    d.line([(x0, y0 + 4), ((x0 + x1) / 2, y0 + 12), (x1, y0 - 10)], fill=(120, 55, 50, 255), width=16, joint="curve")
    lx, ly = P(0.0, -0.31)
    d.arc([lx - 70, ly - 20, lx + 70, ly + 14], 20, 160, fill=(190, 120, 100, 120), width=8)
    random.seed(3)
    for _ in range(18):                                                                    # faint freckles
        fx = random.uniform(-0.16, 0.16); fz = random.uniform(-0.08, 0.0)
        x, y = P(fx, fz); r = random.uniform(4, 7)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(185, 110, 75, 110))
    im.save(path)

def sign_png(path, w=900, h=1100):
    im = Image.new("RGBA", (w, h), (238, 238, 232, 255)); d = ImageDraw.Draw(im)
    d.rectangle([30, 30, w - 30, h - 30], outline=(20, 20, 20), width=18)
    d.rectangle([70, 70, w - 70, 330], fill=(178, 28, 32))
    f1 = ImageFont.truetype(FONT, 120); f2 = ImageFont.truetype(FONT, 190); f3 = ImageFont.truetype(FONT, 64)
    def ctext(t, y, f, c):
        d.text(((w - d.textlength(t, font=f)) / 2, y), t, font=f, fill=c)
    ctext("TOWN", 125, f1, (255, 255, 255))
    ctext("RULE", 400, f2, (20, 20, 20))
    ctext("NEVER", 610, f2, (178, 28, 32)); ctext("JUMP", 800, f2, (178, 28, 32))
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    im.save(path)

# ------------------------------------------------------------------ materials
def pbr(name, color, rough=0.5, noise=0.1, scale=10, bump=0.1, bscale=None, sss=0.0, rand=0.0,
        tint2=None, metal=0.0, aniso=0.0):
    m = S.mat(name, color, rough=rough, noise=noise, bump=bump, scale=scale, metal=metal, tint2=tint2, rand=rand)
    b = m.node_tree.nodes["Principled BSDF"]
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
        b.inputs["Subsurface Scale"].default_value = 0.02
    return m

def denim():
    m = bpy.data.materials.new("denim"); m.use_nodes = True
    N = m.node_tree.nodes; L = m.node_tree.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord")
    wv = N.new("ShaderNodeTexWave"); wv.wave_type = "BANDS"; wv.bands_direction = "DIAGONAL"
    wv.inputs["Scale"].default_value = 260; wv.inputs["Distortion"].default_value = 2
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 30
    L.new(tc.outputs["Object"], wv.inputs["Vector"]); L.new(tc.outputs["Object"], nz.inputs["Vector"])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs[6].default_value = (0.008, 0.014, 0.035, 1); mix.inputs[7].default_value = (0.025, 0.04, 0.085, 1)
    mf = N.new("ShaderNodeMath"); mf.operation = "MULTIPLY"
    L.new(wv.outputs["Fac"], mf.inputs[0]); L.new(nz.outputs["Fac"], mf.inputs[1])
    L.new(mf.outputs[0], mix.inputs["Factor"]); L.new(mix.outputs[2], b.inputs["Base Color"])
    bn = N.new("ShaderNodeBump"); bn.inputs["Strength"].default_value = 0.25
    L.new(wv.outputs["Fac"], bn.inputs["Height"]); L.new(bn.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.85
    return m

def knit(name, c1, c2, scale=420):
    m = bpy.data.materials.new(name); m.use_nodes = True
    N = m.node_tree.nodes; L = m.node_tree.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 2
    big = N.new("ShaderNodeTexNoise"); big.inputs["Scale"].default_value = 8
    L.new(tc.outputs["Object"], nz.inputs["Vector"]); L.new(tc.outputs["Object"], big.inputs["Vector"])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs[6].default_value = (*c1, 1); mix.inputs[7].default_value = (*c2, 1)
    add = N.new("ShaderNodeMath"); add.operation = "MULTIPLY_ADD"
    L.new(nz.outputs["Fac"], add.inputs[0]); add.inputs[1].default_value = 0.6
    L.new(big.outputs["Fac"], add.inputs[2])
    L.new(add.outputs[0], mix.inputs["Factor"]); L.new(mix.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.9
    b.inputs["Sheen Weight"].default_value = 0.5
    bn = N.new("ShaderNodeBump"); bn.inputs["Strength"].default_value = 0.2
    L.new(nz.outputs["Fac"], bn.inputs["Height"]); L.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m

def concrete(name="concrete", c=(0.36, 0.35, 0.33)):
    m = bpy.data.materials.new(name); m.use_nodes = True
    N = m.node_tree.nodes; L = m.node_tree.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord")
    n1 = N.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 3; n1.inputs["Detail"].default_value = 10
    n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 180
    vo = N.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 0.9
    for t in (n1, n2, vo): L.new(tc.outputs["Object"], t.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (c[0] * 0.75, c[1] * 0.75, c[2] * 0.75, 1)
    ramp.color_ramp.elements[1].color = (c[0] * 1.15, c[1] * 1.15, c[2] * 1.15, 1)
    L.new(n1.outputs["Fac"], ramp.inputs["Fac"])
    crack = N.new("ShaderNodeMapRange"); crack.inputs["From Max"].default_value = 0.012
    L.new(vo.outputs["Distance"], crack.inputs["Value"])
    mul = N.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"
    mul.inputs["Factor"].default_value = 0.12
    L.new(ramp.outputs["Color"], mul.inputs[6])
    gray = N.new("ShaderNodeCombineColor")
    for k in ("Red", "Green", "Blue"): L.new(crack.outputs["Result"], gray.inputs[k])
    L.new(gray.outputs["Color"], mul.inputs[7])
    L.new(mul.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.88
    bn = N.new("ShaderNodeBump"); bn.inputs["Strength"].default_value = 0.35
    L.new(n2.outputs["Fac"], bn.inputs["Height"]); L.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m

# ------------------------------------------------------------------ teen avatar
def build_kid(pose):
    skin = pbr("skin2", (0.80, 0.55, 0.42), rough=0.48, noise=0.04, scale=40, bump=0.04, sss=0.25)
    hair = pbr("hair2", (0.33, 0.07, 0.012), rough=0.42, noise=0.3, scale=60, bump=0.3, tint2=(0.18, 0.035, 0.008))
    hood = knit("hoodie2", (0.035, 0.040, 0.045), (0.11, 0.115, 0.12))
    rib = knit("rib", (0.025, 0.028, 0.032), (0.07, 0.075, 0.08), 900)
    jean = denim()
    leather = pbr("leather", (0.80, 0.80, 0.78), rough=0.45, noise=0.04, scale=80, bump=0.06)
    rubber = pbr("rubber", (0.55, 0.55, 0.55), rough=0.7, noise=0.05, scale=40, bump=0.1)
    accent = pbr("accent", (0.6, 0.12, 0.05), rough=0.5, noise=0.02)
    lace = pbr("lace2", (0.85, 0.85, 0.85), rough=0.7, noise=0.0)
    belt = pbr("belt", (0.03, 0.025, 0.02), rough=0.4, noise=0.1, scale=30)
    metal = pbr("metal2", (0.7, 0.7, 0.72), rough=0.25, metal=1.0, noise=0.0)
    root = empty("kid", (0, 0, 0))

    HZ = 1.655; HW, HD, HH = 0.33, 0.31, 0.33
    head = empty("head", (0, 0, HZ - 0.15)); attach(head, root)          # pivot at neck
    Hc = Vector((0, 0, HZ))
    box("headbox", Hc, (HW, HD, HH), skin, 0.035, parent=head)
    plane("face", Hc + Vector((0, -HD / 2 - 0.0008, -0.005)), HW - 0.05, HH - 0.05,
          img_mat("face2", os.path.join(TEX, "face2.png"), 0.45), parent=head)
    # hair: cap + layered swept chunks
    box("hcap", Hc + Vector((0, 0.012, HH / 2 + 0.02)), (HW + 0.025, HD + 0.03, 0.06), hair, 0.022, parent=head)
    box("hback", Hc + Vector((0, HD / 2 + 0.006, 0.05)), (HW + 0.024, 0.04, HH * 0.75), hair, 0.016, parent=head)
    for sx in (-1, 1):
        box(f"hside{sx}", Hc + Vector((sx * (HW / 2 + 0.008), 0.03, 0.08)), (0.03, HD * 0.8, HH * 0.5), hair, 0.012, parent=head)
    chunks = [(-0.10, 0.045, 0.30), (-0.04, 0.055, 0.22), (0.03, 0.06, 0.16), (0.095, 0.05, 0.08)]
    for cx, h, rl in chunks:
        box("fringe", Hc + Vector((cx, -HD / 2 - 0.006, HH / 2 - 0.01)), (0.085, 0.035, h), hair, 0.012,
            rot=(0.15, rl, 0), parent=head)
    for i in range(7):                                                   # texture chunks on top
        box("tuft", Hc + Vector((random.uniform(-0.1, 0.1), random.uniform(-0.09, 0.1), HH / 2 + 0.05)),
            (random.uniform(0.06, 0.1), random.uniform(0.06, 0.1), 0.035), hair, 0.012,
            rot=(random.uniform(-0.2, 0.2), random.uniform(-0.25, 0.25), random.uniform(-0.5, 0.5)), parent=head)
    for sx in (-1, 1):                                                   # ears
        box(f"ear{sx}", Hc + Vector((sx * (HW / 2 + 0.006), 0.01, -0.005)), (0.016, 0.05, 0.07), skin, 0.007, parent=head)
    head.rotation_euler = (pose.get("nod", 0), pose.get("tilt", 0), pose.get("yaw", 0))

    box("neck", (0, 0, 1.475), (0.12, 0.12, 0.07), skin, 0.02, parent=root)
    box("chest", (0, 0, 1.25), (0.42, 0.23, 0.42), hood, 0.045, parent=root)
    box("belly", (0, 0, 1.01), (0.39, 0.22, 0.12), hood, 0.035, parent=root)
    box("hem", (0, 0, 0.94), (0.40, 0.225, 0.05), rib, 0.015, parent=root)
    box("hood_back", (0, 0.07, 1.455), (0.34, 0.14, 0.09), hood, 0.04, parent=root)
    box("hood_l", (-0.12, -0.03, 1.445), (0.08, 0.2, 0.07), hood, 0.03, rot=(0, 0, 0.2), parent=root)
    box("hood_r", (0.12, -0.03, 1.445), (0.08, 0.2, 0.07), hood, 0.03, rot=(0, 0, -0.2), parent=root)
    box("pouch", (0, -0.118, 1.06), (0.26, 0.012, 0.13), hood, 0.006, parent=root)
    for sx in (-1, 1):
        cyl(f"cord{sx}", (0.045 * sx, -0.121, 1.33), 0.0045, 0.17, lace, parent=root)
        cyl(f"tip{sx}", (0.045 * sx, -0.121, 1.24), 0.006, 0.02, metal, parent=root)
    box("waist", (0, 0, 0.895), (0.37, 0.205, 0.06), jean, 0.015, parent=root)
    box("belt", (0, -0.002, 0.905), (0.375, 0.208, 0.03), belt, 0.006, parent=root)

    for sx, key in ((-1, "arm_l"), (1, "arm_r")):
        sh = empty(f"shoulder{sx}", (0.262 * sx, 0, 1.40)); attach(sh, root)
        box(f"sleeve{sx}", (0.262 * sx, 0, 1.135), (0.125, 0.135, 0.54), hood, 0.03, parent=sh)
        el = empty(f"elbow{sx}", (0.262 * sx, 0, 1.11)); attach(el, sh)
        box(f"cuff{sx}", (0.262 * sx, 0, 0.865), (0.13, 0.14, 0.04), rib, 0.012, parent=el)
        box(f"hand{sx}", (0.262 * sx, 0, 0.79), (0.085, 0.10, 0.11), skin, 0.022, parent=el)
        sh.rotation_euler = (pose.get(key, 0), pose.get(key + "_out", 0) * -sx, 0)
        el.rotation_euler = (pose.get(key + "_elbow", 0), 0, 0)
    for sx, key in ((-1, "leg_l"), (1, "leg_r")):
        hp = empty(f"hip{sx}", (0.095 * sx, 0, 0.88)); attach(hp, root)
        box(f"jleg{sx}", (0.095 * sx, 0, 0.50), (0.165, 0.185, 0.78), jean, 0.025, parent=hp)
        kn = empty(f"knee{sx}", (0.095 * sx, 0, 0.50)); attach(kn, hp)
        box(f"shoe{sx}", (0.095 * sx, -0.035, 0.065), (0.13, 0.29, 0.085), leather, 0.03, parent=kn)
        box(f"sole{sx}", (0.095 * sx, -0.035, 0.016), (0.136, 0.30, 0.032), rubber, 0.012, parent=kn)
        box(f"stripe{sx}", (0.095 * sx + 0.066 * sx, -0.02, 0.07), (0.004, 0.14, 0.03), accent, 0.0, parent=kn)
        box(f"tongue{sx}", (0.095 * sx, -0.10, 0.10), (0.07, 0.09, 0.015), lace, 0.005, rot=(0.35, 0, 0), parent=kn)
        hp.rotation_euler = (pose.get(key, 0), 0, 0)
        kn.rotation_euler = (pose.get(key + "_knee", 0), 0, 0)
    root.rotation_euler = (0, 0, pose.get("turn", 0))
    return root

# ------------------------------------------------------------------ world
def grass_patch(name, loc, size, count, length=0.075):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    g = bpy.context.object; g.name = name; g.scale = (*size, 1)
    bpy.ops.object.transform_apply(scale=True)
    soil = S.mat("soil", (0.05, 0.04, 0.025), rough=0.95, noise=0.3, bump=0.4, scale=8)
    g.data.materials.append(soil)
    bl = bpy.data.materials.get("blade")
    if not bl:
        bl = bpy.data.materials.new("blade"); bl.use_nodes = True
        N = bl.node_tree.nodes; L = bl.node_tree.links; b = N["Principled BSDF"]
        hi = N.new("ShaderNodeHairInfo"); ramp = N.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = (0.012, 0.04, 0.006, 1)
        ramp.color_ramp.elements[1].color = (0.12, 0.26, 0.03, 1)
        L.new(hi.outputs["Intercept"], ramp.inputs["Fac"])
        rnd = N.new("ShaderNodeMix"); rnd.data_type = "RGBA"; rnd.blend_type = "MULTIPLY"
        mr = N.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = 0.6; mr.inputs["To Max"].default_value = 1.25
        L.new(hi.outputs["Random"], mr.inputs["Value"])
        cmb = N.new("ShaderNodeCombineColor"); L.new(mr.outputs["Result"], cmb.inputs["Red"])
        L.new(mr.outputs["Result"], cmb.inputs["Green"]); cmb.inputs["Blue"].default_value = 0.8
        rnd.inputs["Factor"].default_value = 1
        L.new(ramp.outputs["Color"], rnd.inputs[6]); L.new(cmb.outputs["Color"], rnd.inputs[7])
        L.new(rnd.outputs[2], b.inputs["Base Color"])
        b.inputs["Roughness"].default_value = 0.55
        b.inputs["Transmission Weight"].default_value = 0.15
    g.data.materials.append(bl)
    mod = g.modifiers.new("grass", "PARTICLE_SYSTEM")
    st = g.particle_systems[0].settings
    st.type = "HAIR"; st.count = count; st.hair_length = length
    st.material = 2; st.use_advanced_hair = False
    pass
    st.child_type = "INTERPOLATED"; st.child_percent = 2; st.rendered_child_count = 9
    st.child_length = 1.0; st.child_length_threshold = 0.4
    st.roughness_1 = 0.02; st.roughness_endpoint = 0.04; st.roughness_2 = 0.01
    st.root_radius = 0.0016; st.tip_radius = 0.0001; st.radius_scale = 1.0
    st.display_step = 3; st.render_step = 3
    return g

def tree(loc, h=6.0, r=2.4, leaf_obj=None):
    x, y = loc
    bark = S.mat("bark2", (0.09, 0.06, 0.04), rough=0.9, noise=0.4, bump=1.0, scale=14,
                 tint2=(0.03, 0.025, 0.02))
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.22, radius2=0.12, depth=h * 0.65,
                                    location=(x, y, h * 0.325))
    t = bpy.context.object; t.data.materials.append(bark)
    for p in t.data.polygons: p.use_smooth = True
    for i in range(4):                                     # a few branches
        a = i * 1.6 + random.uniform(0, 0.5)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.06, depth=1.4,
            location=(x + 0.45 * math.cos(a), y + 0.45 * math.sin(a), h * 0.6 + i * 0.25),
            rotation=(0.8 * math.sin(a), -0.8 * math.cos(a), 0))
        bpy.context.object.data.materials.append(bark)
    return leaf_crown((x, y, h * 0.62 + r * 0.5), r)

def leaf_crown(c, r, n=9000):
    """Real leaf geometry: n small quads (several shades) scattered in a lumpy ellipsoid."""
    import bmesh
    mats = []
    for k, col in enumerate([(0.020, 0.075, 0.010), (0.045, 0.12, 0.014), (0.08, 0.17, 0.02), (0.03, 0.10, 0.02)]):
        m = bpy.data.materials.get(f"leafm{k}")
        if not m:
            m = bpy.data.materials.new(f"leafm{k}"); m.use_nodes = True
            b = m.node_tree.nodes["Principled BSDF"]
            b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = 0.55
            b.inputs["Transmission Weight"].default_value = 0.2
        mats.append(m)
    me = bpy.data.meshes.new("crown"); bm = bmesh.new()
    blobs = [(Vector((random.uniform(-0.5, 0.5) * r, random.uniform(-0.5, 0.5) * r, random.uniform(-0.3, 0.4) * r)),
              r * random.uniform(0.5, 0.75)) for _ in range(7)]
    for i in range(n):
        bc, br = random.choice(blobs)
        while True:
            v = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))
            if v.length <= 1: break
        v = bc + v.normalized() * (v.length ** 0.35) * br         # bias toward the blob surface
        a = random.uniform(0, 6.28); b2 = random.uniform(-1.2, 1.2)
        u = Vector((math.cos(a), math.sin(a), 0)); w = Vector((0, 0, 1)).cross(u)
        w = (w * math.cos(b2) + Vector((0, 0, 1)) * math.sin(b2)).normalized()
        sz = random.uniform(0.07, 0.12)
        q = [bm.verts.new(v + u * sz * 0.6 * sx + w * sz * sy) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        f = bm.faces.new(q); f.material_index = random.randrange(4)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("crown", me); bpy.context.scene.collection.objects.link(o)
    o.location = c
    for m in mats: me.materials.append(m)
    # dark inner volume so the crown is not see-through
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r * 0.55, location=c)
    bpy.context.object.data.materials.append(S.mat("leafvol", (0.012, 0.035, 0.006), rough=0.9))
    return o

def leaf_object():
    bpy.ops.mesh.primitive_plane_add(size=0.16, location=(0, 0, -50))
    lf = bpy.context.object; lf.name = "leaf"; lf.scale = (0.6, 1.0, 1)
    m = bpy.data.materials.new("leaf"); m.use_nodes = True
    N = m.node_tree.nodes; L = m.node_tree.links; b = N["Principled BSDF"]
    oi = N.new("ShaderNodeObjectInfo"); ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.025, 0.09, 0.012, 1)
    ramp.color_ramp.elements[1].color = (0.10, 0.22, 0.02, 1)
    L.new(oi.outputs["Random"], ramp.inputs["Fac"]); L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Transmission Weight"].default_value = 0.25
    lf.data.materials.append(m)
    return lf

def house(x0, y0):
    siding = S.brick_mat("siding2", (0.55, 0.57, 0.56), (0.52, 0.54, 0.53), (0.30, 0.31, 0.31), 1.0, rough=0.6, bump=0.5, rows=0.06)
    shingle = S.brick_mat("shingle", (0.07, 0.065, 0.065), (0.05, 0.048, 0.05), (0.02, 0.02, 0.02), 1.2, rough=0.85, bump=0.9, rows=0.09)
    trim = pbr("trim2", (0.78, 0.78, 0.76), rough=0.45, noise=0.03, scale=20, bump=0.03)
    door = pbr("door2", (0.06, 0.12, 0.10), rough=0.35, noise=0.03)
    glass = bpy.data.materials.new("glass2"); glass.use_nodes = True
    gb = glass.node_tree.nodes["Principled BSDF"]
    gb.inputs["Base Color"].default_value = (0.02, 0.025, 0.03, 1); gb.inputs["Roughness"].default_value = 0.02
    gb.inputs["Coat Weight"].default_value = 1
    curtain = pbr("curtain", (0.6, 0.55, 0.45), rough=0.9, noise=0.2, scale=6, bump=0.2)
    W, D, H = 9.0, 7.0, 3.0
    box("walls", (x0, y0, H / 2), (W, D, H), siding, 0.01)
    box("found", (x0, y0, 0.15), (W + 0.1, D + 0.1, 0.3), concrete("found", (0.3, 0.3, 0.29)), 0.01)
    box("gable", (x0, y0, H), (W - 0.02, D / 1.414, D / 1.414), siding, 0.0, rot=(math.pi / 4, 0, 0))
    L = D / 2 / math.cos(math.radians(45)) + 0.6
    for s in (-1, 1):
        box("roof", (x0, y0 + s * D / 4 + s * 0.05, H + D / 4 + 0.08), (W + 0.6, L, 0.12), shingle, 0.01,
            rot=(-s * math.pi / 4, 0, 0))
    box("chimney", (x0 + 2.5, y0 + 1.0, H + 2.6), (0.7, 0.7, 2.2), S.brick_mat("brick2", (0.30, 0.10, 0.06), (0.24, 0.08, 0.05), (0.4, 0.38, 0.35), 4.0, bump=0.6), 0.01)
    fy = y0 - D / 2
    box("porch", (x0 + 1.2, fy - 0.9, 0.12), (2.6, 1.8, 0.24), concrete("porchc", (0.38, 0.37, 0.35)), 0.02)
    box("doorframe", (x0 + 1.2, fy - 0.03, 1.1), (1.2, 0.08, 2.2), trim, 0.01)
    box("door", (x0 + 1.2, fy - 0.07, 1.06), (0.95, 0.06, 2.06), door, 0.01)
    for k in range(3):
        box("dpanel", (x0 + 1.2, fy - 0.105, 0.45 + 0.62 * k), (0.7, 0.02, 0.48), door, 0.01)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=(x0 + 1.55, fy - 0.12, 1.0))
    bpy.context.object.data.materials.append(pbr("brass2", (0.75, 0.55, 0.25), 0.25, metal=1.0, noise=0.0))
    for wx in (-2.6, -0.4, 3.3):
        box("wframe", (x0 + wx, fy - 0.03, 1.65), (1.3, 0.1, 1.4), trim, 0.01)
        box("wglass", (x0 + wx, fy - 0.06, 1.65), (1.12, 0.03, 1.22), glass, 0.0)
        box("wbar", (x0 + wx, fy - 0.08, 1.65), (0.04, 0.03, 1.22), trim, 0.0)
        box("wbarh", (x0 + wx, fy - 0.08, 1.65), (1.12, 0.03, 0.04), trim, 0.0)
        box("wsill", (x0 + wx, fy - 0.1, 0.93), (1.45, 0.2, 0.06), trim, 0.01)
        box("curtain", (x0 + wx - 0.35, fy + 0.15, 1.65), (0.35, 0.05, 1.2), curtain, 0.02)
        box("curtain", (x0 + wx + 0.35, fy + 0.15, 1.65), (0.35, 0.05, 1.2), curtain, 0.02)
        box("room", (x0 + wx, fy + 0.6, 1.65), (1.2, 0.8, 1.3), pbr("room", (0.08, 0.07, 0.06), 0.9), 0.0)
    box("gutter", (x0, fy - 0.38, H + 0.02), (W + 0.6, 0.12, 0.1), trim, 0.01)
    box("downpipe", (x0 - W / 2 - 0.2, fy - 0.38, H / 2), (0.08, 0.08, H), trim, 0.01)
    box("lamp", (x0 + 0.4, fy - 0.12, 1.9), (0.12, 0.12, 0.22), pbr("lampm", (0.02, 0.02, 0.02), 0.3, metal=0.8), 0.01)

def street_sign(x, y):
    steel = pbr("steel", (0.55, 0.56, 0.58), rough=0.35, metal=1.0, noise=0.1, scale=30, bump=0.05)
    cyl("pole", (x, y + 0.03, 1.25), 0.03, 2.5, steel)
    for z in (1.85, 2.3):
        box("bracket", (x, y + 0.015, z), (0.08, 0.02, 0.03), steel, 0.003)
    box("plate", (x, y, 2.07), (0.6, 0.012, 0.74), steel, 0.01)
    plane("signface", (x, y - 0.0065, 2.07), 0.58, 0.72, img_mat("signtex2", os.path.join(TEX, "sign2.png"), 0.35))

def build_world():
    # ground: grass lawns (real blades) either side of a concrete sidewalk, a road behind
    far = S.mat("lawnfar", (0.05, 0.13, 0.02), rough=0.9, noise=0.4, bump=0.3, scale=0.8, tint2=(0.03, 0.07, 0.012))
    box("ground", (0, 20, -0.05), (120, 120, 0.1), far, 0)
    cc = concrete()
    y = -6.0
    while y < 6.0:
        box("slab", (0, y + 0.75, 0.04), (1.5, 1.48, 0.1), cc, 0.006)
        y += 1.5
    curb = concrete("curb", (0.42, 0.41, 0.39))
    asph = S.mat("asphalt", (0.035, 0.035, 0.038), rough=0.85, noise=0.35, bump=0.7, scale=40)
    box("road", (0, 10.5, 0.0), (60, 7.0, 0.1), asph, 0)
    for s in (-1, 1):
        box("curbs", (0, 10.5 + s * 3.6, 0.06), (60, 0.2, 0.16), curb, 0.02)
    for k in range(-10, 11):
        box("line", (k * 3.0, 10.5, 0.051), (1.6, 0.12, 0.002), S.mat("paint", (0.6, 0.5, 0.15), 0.6, noise=0.2, bump=0.2, scale=8), 0)
    for side in (-1, 1):
        grass_patch(f"lawn{side}", (side * 3.25, 2.3, 0.0), (5.0, 13.4), 110000)
    house(-5.5, 18.5)
    house(7.0, 19.5)
    leaf = leaf_object()
    tree((3.4, 4.5), 6.2, 2.3, leaf)
    tree((-3.8, 8.2), 7.0, 2.6, leaf)
    tree((10.5, 14.0), 7.5, 2.8, leaf)
    tree((-12.0, 13.0), 7.5, 2.8, leaf)
    # hedge
    hedge = S.mat("hedge", (0.025, 0.08, 0.012), rough=0.8, noise=0.4, bump=1.2, scale=6, tint2=(0.01, 0.035, 0.006))
    box("hedge", (-3.5, 6.0, 0.45), (4.0, 0.7, 0.9), hedge, 0.12)
    # mailbox
    mbm = pbr("mailbox", (0.02, 0.02, 0.022), rough=0.4, metal=0.6, noise=0.05)
    box("mbpost", (1.3, 5.6, 0.5), (0.09, 0.09, 1.0), pbr("postwood", (0.3, 0.22, 0.14), 0.8, noise=0.3, bump=0.4, scale=20), 0.01)
    box("mailbox", (1.3, 5.6, 1.08), (0.22, 0.48, 0.24), mbm, 0.05)
    street_sign(0.32, 3.6)

# ------------------------------------------------------------------ render setup
def setup(percent, samples, sun_elev=20, sun_rot=245):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"
    sc.cycles.samples = samples; sc.cycles.use_adaptive_sampling = True; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.resolution_percentage = percent
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -0.2
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True
    N = w.node_tree.nodes; L = w.node_tree.links
    sky = N.new("ShaderNodeTexSky"); sky.sun_disc = False
    sky.sun_elevation = math.radians(sun_elev); sky.sun_rotation = math.radians(sun_rot)
    bg = N["Background"]; bg.inputs["Strength"].default_value = 0.11
    L.new(sky.outputs["Color"], bg.inputs["Color"])
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 6.5; sun.angle = math.radians(1.2)
    sun.color = (1.0, 0.86, 0.70)
    so = bpy.data.objects.new("sun", sun); sc.collection.objects.link(so)
    # direction consistent with the sky's sun
    el, az = math.radians(sun_elev), math.radians(sun_rot)
    d = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
    so.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()

def camera(loc, target, lens=40, fstop=2.8):
    cam = bpy.data.cameras.new("cam"); cam.lens = lens; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
    cam.dof.use_dof = True; cam.dof.aperture_fstop = fstop
    co = bpy.data.objects.new("cam", cam); bpy.context.scene.collection.objects.link(co)
    co.location = loc; d = Vector(target) - Vector(loc)
    co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.dof.focus_distance = d.length
    bpy.context.scene.camera = co
    return co

POSE = dict(yaw=0.18, nod=0.04, arm_l=0.12, arm_r=-0.10, arm_l_out=0.06, arm_r_out=0.06,
            leg_l=-0.08, leg_r=0.10, turn=0.12)

if __name__ == "__main__":
    pct = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    spp = int(sys.argv[2]) if len(sys.argv) > 2 else 128
    S.reset(); S.MATS.clear()
    face_png(os.path.join(TEX, "face2.png")); sign_png(os.path.join(TEX, "sign2.png"))
    build_world(); build_kid(POSE)
    setup(pct, spp)
    camera((0.55, -2.35, 1.42), (0.08, 0, 1.30), lens=42, fstop=2.2)
    out = os.path.join(HERE, f"real_{pct}.png")
    bpy.context.scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print("saved", out)
