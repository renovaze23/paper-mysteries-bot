"""BLOCK TOWN HAS ONE RULE - Episode 1: NEVER JUMP.

Story (24 fps, global frames 1..564):
  A   1-108  walks down the sidewalk, relaxed, glancing around
  B 109-168  stops; over-the-shoulder push-in on the sign TOWN RULE: NEVER JUMP
  C 169-252  close-up: reads it, confused head tilt, then a mischievous smirk
  D 253-312  checks left and right (nobody watching), sneaky grin
  E 313-384  low angle: crouch, JUMP (gleeful), lands at 366
  F 385-444  the ground wobbles like a trampoline, ripples spread, rumble, shock
  G 445-516  the ground rebounds: the kid, houses, trees, everything is launched
  H 517-564  everyone airborne (this is also the HOOK used as the opening)

Run:  python3 episode1.py [percent] [samples] [first] [last] [--still]
"""
import math, os, sys, random
import numpy as np
import bpy, bmesh
from mathutils import Vector, Euler
import scene3d as S
import scene_real as R
import face_rig as FR

FPS = 24
N = 564
HERE = R.HERE
OUT = os.path.join(HERE, "out", "ep1")
FACE_DIR = os.path.join(OUT, "face")
KID_Y = 0.35
TL = 366            # landing frame
TR = 446            # rebound / launch frame
G2 = 1.6            # floaty slow-motion gravity for the airborne part (m/s^2)
random.seed(21)

# ------------------------------------------------------------------ curves
def ss(a, b, x):
    if b == a: return 1.0 if x >= b else 0.0
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def track(keys, f):
    """keys: [(frame, value), ...] eased (smoothstep) between neighbours."""
    if f <= keys[0][0]: return keys[0][1]
    for (f0, v0), (f1, v1) in zip(keys, keys[1:]):
        if f <= f1:
            return v0 + (v1 - v0) * ss(f0, f1, f)
    return keys[-1][1]

def noise1(x, seed=0):
    return (math.sin(x * 1.7 + seed) * 0.5 + math.sin(x * 3.1 + seed * 2.3) * 0.3 + math.sin(x * 5.3 + seed * 0.7) * 0.2)

# ------------------------------------------------------------------ ground motion
def wz(x, y, f):
    """Height of the ground at (x, y) on (fractional) frame f."""
    t = f / FPS; r = math.hypot(x, y - KID_Y)
    z = 0.0
    tau = t - TL / FPS
    if tau > 0:
        if tau < 0.5:                                           # trampoline dip under the kid
            z -= 0.20 * math.exp(-(r / 1.8) ** 2) * math.sin(math.pi * tau / 0.5)
        front = 1 / (1 + math.exp((r - 5.0 * tau) * 2.5))
        z += 0.17 * math.exp(-tau / 1.8) * math.exp(-r / 16) * math.sin(2 * math.pi * (r - 5.0 * tau) / 2.4) * front
    # rumble before the rebound
    if TR - 30 < f < TR + 6:
        amp = 0.035 * ss(TR - 30, TR - 4, f) * (1 - ss(TR, TR + 6, f))
        z += amp * math.sin(t * 61 + x * 1.3) * math.sin(t * 47 + y * 1.1)
    tau2 = t - TR / FPS
    if tau2 > 0:                                                # the big rebound wave
        z += 1.5 * math.exp(-((r - 22 * tau2) / 2.6) ** 2) * math.exp(-tau2 / 0.9)
        z += 0.9 * math.exp(-(r / 4.0) ** 2) * math.sin(min(math.pi, math.pi * tau2 / 0.35)) * math.exp(-tau2 / 0.5)
    return z

def wz_np(x, y, f):
    t = f / FPS; r = np.hypot(x, y - KID_Y)
    z = np.zeros_like(x)
    tau = t - TL / FPS
    if tau > 0:
        if tau < 0.5:
            z -= 0.20 * np.exp(-(r / 1.8) ** 2) * math.sin(math.pi * tau / 0.5)
        front = 1 / (1 + np.exp(np.clip((r - 5.0 * tau) * 2.5, -50, 50)))
        z += 0.17 * math.exp(-tau / 1.8) * np.exp(-r / 16) * np.sin(2 * np.pi * (r - 5.0 * tau) / 2.4) * front
    if TR - 30 < f < TR + 6:
        amp = 0.035 * ss(TR - 30, TR - 4, f) * (1 - ss(TR, TR + 6, f))
        z += amp * np.sin(t * 61 + x * 1.3) * np.sin(t * 47 + y * 1.1)
    tau2 = t - TR / FPS
    if tau2 > 0:
        z += 1.5 * np.exp(-((r - 22 * tau2) / 2.6) ** 2) * math.exp(-tau2 / 0.9)
        z += 0.9 * np.exp(-(r / 4.0) ** 2) * math.sin(min(math.pi, math.pi * tau2 / 0.35)) * math.exp(-tau2 / 0.5)
    return z

def slope(x, y, f, e=0.3):
    return ((wz(x + e, y, f) - wz(x - e, y, f)) / (2 * e), (wz(x, y + e, f) - wz(x, y - e, f)) / (2 * e))

# ------------------------------------------------------------------ world
def grab(fn, *a, **k):
    before = set(bpy.data.objects)
    fn(*a, **k)
    return [o for o in bpy.data.objects if o not in before]

GROUPS = []          # dicts: empty, base (x, y, z), mode ("launch" | "ride"), params

def group(objs, name, mode="launch", centre=None, **kw):
    objs = [o for o in objs if o.parent is None]
    if centre is None:
        xs = [o.matrix_world.translation for o in objs]
        centre = Vector((sum(v.x for v in xs) / len(xs), sum(v.y for v in xs) / len(xs), 0))
    e = S.empty(name, centre)
    for o in objs: S.attach(o, e)
    GROUPS.append(dict(obj=e, base=Vector(centre), mode=mode, **kw))
    return e

def deform_mesh(o):
    """Give a flat mesh a shape key that the frame handler writes the ground wave into."""
    o.shape_key_add(name="basis"); k = o.shape_key_add(name="wave"); k.value = 1.0
    co = np.zeros(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get("co", co)
    mw = o.matrix_world
    DEFORM.append(dict(obj=o, co=co.reshape(-1, 3).copy(), loc=np.array(mw.translation), key=k))

DEFORM = []

def grid_plane(name, loc, sx, sy, nx, ny, m):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=nx, y_segments=ny, size=0.5)
    bmesh.ops.scale(bm, vec=(sx, sy, 1), verts=bm.verts)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; me.materials.append(m)
    return o

def lawn(name, loc, size, count):
    g = R.grass_patch(name, loc, size, count)
    me = g.data; bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=44, use_grid_fill=True)
    bm.to_mesh(me); bm.free()
    deform_mesh(g)
    return g

def street_sign_rot(x, y, yaw):
    objs = grab(R.street_sign, 0.0, 0.0)
    back = S.plane("signback", (0, 0.0065, 2.07), 0.58, 0.72, bpy.data.materials["signtex2"],
                   rot=(math.pi / 2, 0, math.pi))
    objs.append(back)
    e = S.empty("sign_rig", (0, 0, 0))
    for o in objs: S.attach(o, e)
    e.location = (x, y, 0); e.rotation_euler = (0, 0, yaw)
    return e

def build_world():
    far = S.mat("lawnfar", (0.05, 0.13, 0.02), rough=0.9, noise=0.4, bump=0.3, scale=0.8, tint2=(0.03, 0.07, 0.012))
    deform_mesh(grid_plane("ground", (0, 20, -0.006), 160, 160, 160, 160, far))
    cc = R.concrete()
    y = -6.0; k = 0
    while y < 6.0:
        s = S.box(f"slab{k}", (0, y + 0.75, 0.04), (1.5, 1.48, 0.1), cc, 0.006)
        group([s], f"g_slab{k}", spin=2.0, v=3.2)
        y += 1.5; k += 1
    curb = R.concrete("curb", (0.42, 0.41, 0.39))
    asph = S.mat("asphalt", (0.035, 0.035, 0.038), rough=0.85, noise=0.35, bump=0.7, scale=40)
    deform_mesh(grid_plane("road", (0, 10.5, 0.004), 60, 7, 120, 14, asph))
    paint = S.mat("paint", (0.6, 0.5, 0.15), 0.6, noise=0.2, bump=0.2, scale=8)
    for s in (-1, 1):
        for i in range(-15, 15):
            c = S.box("curb", (i * 2 + 1, 10.5 + s * 3.6, 0.06), (1.98, 0.2, 0.16), curb, 0.02)
            group([c], "g_curb", mode="ride")
    for i in range(-10, 11):
        ln = S.box("line", (i * 3.0, 10.5, 0.012), (1.6, 0.12, 0.004), paint, 0)
        group([ln], "g_line", mode="ride")
    for side in (-1, 1):
        lawn(f"lawn{side}", (side * 3.25, 2.3, 0.0), (5.0, 13.4), 110000)
    group(grab(R.house, -5.5, 18.5), "g_house1", centre=Vector((-5.5, 18.5, 0)), spin=0.25, v=8.5)
    group(grab(R.house, 7.0, 19.5), "g_house2", centre=Vector((7.0, 19.5, 0)), spin=0.3, v=8.0)
    leaf = R.leaf_object()
    for i, (x, y, h, r) in enumerate([(3.4, 4.5, 6.2, 2.3), (-3.8, 8.2, 7.0, 2.6), (10.5, 14.0, 7.5, 2.8), (-12.0, 13.0, 7.5, 2.8)]):
        group(grab(R.tree, (x, y), h, r, leaf), f"g_tree{i}", centre=Vector((x, y, 0)), spin=0.5)
    hedge = S.mat("hedge", (0.025, 0.08, 0.012), rough=0.8, noise=0.4, bump=1.2, scale=6, tint2=(0.01, 0.035, 0.006))
    group([S.box("hedge", (-3.5, 6.0, 0.45), (4.0, 0.7, 0.9), hedge, 0.12)], "g_hedge", spin=0.8)
    mbm = R.pbr("mailbox", (0.02, 0.02, 0.022), rough=0.4, metal=0.6, noise=0.05)
    post = S.box("mbpost", (1.3, 5.6, 0.5), (0.09, 0.09, 1.0), R.pbr("postwood", (0.3, 0.22, 0.14), 0.8, noise=0.3, bump=0.4, scale=20), 0.01)
    mb = S.box("mailbox", (1.3, 5.6, 1.08), (0.22, 0.48, 0.24), mbm, 0.05)
    group([post, mb], "g_mailbox", spin=3.0, v=10.0)
    sign = street_sign_rot(1.0, -0.6, -2.5)
    GROUPS.append(dict(obj=sign, base=Vector((1.0, -0.6, 0)), mode="launch", spin=2.2, v=7.5, rot0=sign.rotation_euler.copy()))

# ------------------------------------------------------------------ the kid's performance
W_END = 96   # walk ends

def kid_pose(f):
    p = dict(head_yaw=0.0, head_nod=0.04, head_tilt=0.0, arm_l=0.0, arm_r=0.0, arm_l_out=0.0, arm_r_out=0.0,
             leg_l=0.0, leg_r=0.0, lean=0.0, roll=0.0, turn=0.0, z=0.0, x=0.0)
    t = f / FPS
    # --- A: walk. Step phase is driven by distance travelled so the feet plant (no sliding).
    prog = track([(1, 0.0), (W_END, 1.0)], f) * 0.75 + min(f, W_END) / W_END * 0.25
    dist = (4.2 - KID_Y) * prog
    y = 4.2 - dist
    STEP = 0.52                                   # metres per step
    ph = math.pi * dist / STEP
    v = abs((4.2 - KID_Y) * (track([(1, 0.0), (W_END, 1.0)], f + 0.5) * 0.75 + min(f + 0.5, W_END) / W_END * 0.25)
            - dist) * FPS                        # current speed (m/s)
    amp = min(1.0, v / 1.0) * 0.30 * (1 - ss(W_END - 6, W_END + 2, f))
    k = amp / 0.30
    p["leg_l"] = amp * math.sin(ph); p["leg_r"] = -amp * math.sin(ph)
    p["arm_l"] = -amp * 1.15 * math.sin(ph - 0.35); p["arm_r"] = amp * 1.15 * math.sin(ph - 0.35)
    p["z"] = -0.018 * k * (1 - abs(math.cos(ph)))  # body lowest mid-stride, highest over the planted foot
    p["z"] += 0.012 * k * abs(math.cos(ph)) ** 6
    p["x"] = 0.018 * k * math.sin(ph)              # weight shifts over the standing foot
    p["roll"] = -0.022 * k * math.sin(ph)
    p["turn"] = 0.035 * k * math.sin(ph)           # hips/shoulders twist with the stride
    p["lean"] = 0.045 * k
    p["head_twist"] = -0.03 * k * math.sin(ph)     # head stays steady while the body twists
    # the stop: one small settle forward then back
    settle = math.exp(-max(0, f - W_END) / 6) * math.sin(max(0, f - W_END) / 7 * math.pi) * (f >= W_END)
    p["lean"] += 0.05 * settle
    # breathing + idle sway (always on, small)
    p["z"] += 0.004 * math.sin(2 * math.pi * t / 3.6)
    p["roll"] += 0.012 * noise1(t * 0.7, 1) * (1 - amp / 0.5)
    for k in ("arm_l", "arm_r"):
        p[k] += 0.03 * math.sin(2 * math.pi * t / 3.6 + (0.4 if k == "arm_l" else 0.9))
    p["arm_l_out"] = p["arm_r_out"] = 0.06
    # glances while walking, then the sign
    p["head_yaw"] = track([(1, 0), (30, 0), (38, -0.35), (52, -0.35), (60, 0.0), (80, 0.1), (100, 0.55), (112, 0.62),
                           (165, 0.62), (180, 0.42), (250, 0.42), (262, -0.62), (272, -0.62), (284, 0.62),
                           (294, 0.62), (304, 0.0), (330, 0.0)], f)
    p["head_nod"] = track([(1, 0.03), (100, 0.0), (112, -0.10), (150, -0.10), (175, -0.05), (205, 0.02),
                           (215, 0.06), (250, 0.06), (262, 0.02), (300, 0.0), (318, 0.04), (330, 0.12),
                           (345, -0.08)], f)
    p["head_tilt"] = track([(1, 0), (190, 0), (202, 0.16), (222, 0.16), (232, -0.05), (250, -0.05), (262, 0),
                            (300, 0)], f)
    p["turn"] += track([(1, 0), (96, 0), (118, 0.22), (250, 0.22), (275, 0.05), (310, 0.0)], f)
    p["head_yaw"] += p.pop("head_twist", 0.0)
    # small head shake "nah" at 236-250
    p["head_yaw"] += 0.07 * math.sin((f - 236) / 14 * 2 * math.pi * 1.5) * ss(236, 240, f) * (1 - ss(246, 252, f))
    # --- E: anticipation + jump
    back = ss(326, 340, f) * (1 - ss(344, 348, f))
    p["arm_l"] += 0.95 * back; p["arm_r"] += 0.95 * back
    p["lean"] += 0.18 * back; p["z"] -= 0.06 * back
    air = 0.0
    if 346 <= f <= TL:
        u = (f - 346) / (TL - 346); air = 0.55 * 4 * u * (1 - u)
        p["leg_l"] += 0.25 * math.sin(math.pi * u); p["leg_r"] -= 0.15 * math.sin(math.pi * u)
    up = ss(344, 350, f) * (1 - ss(TL - 4, TL + 4, f))
    p["arm_l"] += -0.35 * up; p["arm_r"] += -0.35 * up
    p["arm_l_out"] += 2.3 * up; p["arm_r_out"] += 2.3 * up
    p["head_nod"] -= 0.18 * up
    p["z"] += air
    land = f - TL
    if 0 <= land < 14:                                  # squash on landing, then recover
        p["z"] -= 0.07 * math.sin(math.pi * min(1, land / 8)) * math.exp(-land / 10)
        p["lean"] += 0.10 * math.sin(math.pi * min(1, land / 8))
    # --- F: balance on the wobbling ground
    bal = ss(TL, TL + 6, f) * (1 - ss(TR, TR + 4, f))
    wob = math.sin(t * 9.0)
    p["arm_l_out"] += (0.9 + 0.35 * wob) * bal; p["arm_r_out"] += (0.9 - 0.35 * wob) * bal
    p["roll"] += 0.07 * math.sin(t * 6.3) * bal * (1 - ss(400, 430, f) * 0.5)
    p["lean"] += -0.05 * bal
    p["head_nod"] += track([(TL, 0), (378, 0.30), (402, 0.30), (412, -0.05)], f) * (1 - ss(TR, TR + 6, f))
    p["head_yaw"] += track([(TL, 0), (384, 0.25), (396, -0.25), (406, 0.0)], f)
    # --- G/H: launched
    if f > TR:
        tau = (f - TR) / FPS
        p["z"] += 6.5 * tau - 0.5 * G2 * tau * tau
        p["lean"] += -0.12 * tau
        p["roll"] += 0.12 * math.sin(tau * 2.1)
        fl = ss(TR, TR + 6, f)
        p["arm_l_out"] = 0.06 + fl * (2.4 + 0.45 * math.sin(t * 14)); p["arm_r_out"] = 0.06 + fl * (2.4 + 0.45 * math.sin(t * 14 + 1.7))
        p["arm_l"] = -0.2 + 0.4 * math.sin(t * 11) * fl; p["arm_r"] = -0.2 + 0.4 * math.sin(t * 11 + 2.1) * fl
        p["leg_l"] = 0.5 * math.sin(t * 9) * fl; p["leg_r"] = -0.5 * math.sin(t * 9 + 0.5) * fl
        p["head_nod"] = -0.15 * fl; p["head_yaw"] = 0.0; p["head_tilt"] = 0.05 * math.sin(t * 3)
    p["y"] = y
    return p

def face_at(f):
    """Facial performance: expression keys + blinks + eye darts."""
    keys = [(1, "relaxed"), (40, "relaxed"), (104, "curious"), (122, "reading"), (190, "curious"),
            (204, "confused"), (228, "smirk"), (256, "sneaky"), (310, "smirk"), (322, "determined"),
            (348, "gleeful"), (TL + 10, "gleeful"), (382, "puzzled"), (412, "puzzled"), (424, "shocked"),
            (TR + 4, "scared")]
    prev = FR.expr(keys[0][1]); cur = prev
    for (fk, name) in keys:
        e = FR.expr(name)
        if f >= fk: prev = e; cur = e
        elif f >= fk - 8:
            cur = FR.blend(prev, e, ss(fk - 8, fk, f)); break
        else:
            break
    p = dict(cur)
    # eye darts
    p["look_x"] += track([(1, 0), (30, 0), (36, -0.5), (54, -0.5), (60, 0), (98, 0.45), (108, 0.7), (165, 0.7),
                          (176, 0.35), (200, 0.35), (210, 0.0), (256, -0.7), (264, -0.9), (276, -0.2),
                          (280, 0.9), (292, 0.9), (300, 0.2), (310, 0.0)], f)
    p["look_y"] += track([(1, 0), (110, 0.0), (120, 0.35), (160, 0.35), (175, 0.15), (200, 0.0)], f)
    # reading scan
    if 124 < f < 166:
        p["look_x"] += 0.18 * math.sin((f - 124) / 42 * 2 * math.pi * 1.5)
    # blinks
    blinks = [20, 70, 99, 150, 198, 235, 270, 301, 323, 372, 395, 416]
    for b in blinks:
        d = abs(f - b)
        if d < 3.5:
            k = 1 - (1 - d / 3.5) ** 1.5
            p["open_l"] *= k; p["open_r"] *= k
    # "huh?" at 206 - small mouth pop; "uh-oh" at 420
    p["mouth_open"] += 0.25 * math.exp(-((f - 208) / 4) ** 2)
    p["mouth_open"] += 0.4 * math.exp(-((f - 420) / 5) ** 2)
    return p

# ------------------------------------------------------------------ animation
SPRING = {"head_yaw": (3.2, 0.5), "head_nod": (3.6, 0.55), "head_tilt": (3.0, 0.5),
          "arm_l": (4.5, 0.45), "arm_r": (4.5, 0.45), "arm_l_out": (4.0, 0.5), "arm_r_out": (4.0, 0.5),
          "lean": (3.0, 0.6), "roll": (3.5, 0.6)}

def springed_poses():
    """Raw poses -> second-order spring per channel: natural lag, overshoot and settle."""
    raw = {f: kid_pose(f) for f in range(1, N + 1)}
    out = {f: dict(raw[f]) for f in raw}
    dt = 1 / FPS
    for ch, (hz, zeta) in SPRING.items():
        w = 2 * math.pi * hz; x = raw[1][ch]; v = 0.0
        for f in range(1, N + 1):
            tgt = raw[f][ch]
            for _ in range(4):                                   # substeps for stability
                a = w * w * (tgt - x) - 2 * zeta * w * v
                v += a * dt / 4; x += v * dt / 4
            out[f][ch] = x
    return out

def animate():
    ob = bpy.data.objects
    POSES = springed_poses()
    root, head = ob["kid"], ob["head"]
    sh = {sx: ob[f"shoulder{sx}"] for sx in (-1, 1)}
    hp = {sx: ob[f"hip{sx}"] for sx in (-1, 1)}
    os.makedirs(FACE_DIR, exist_ok=True)
    for f in range(1, N + 1):
        p = POSES[f]
        gz = wz(0.0, KID_Y if f > W_END else p["y"], f) if f <= TR else wz(0, KID_Y, TR)
        root.location = (p["x"], p["y"], p["z"] + gz)
        root.rotation_euler = (p["lean"], p["roll"], p["turn"])
        root.keyframe_insert("location", frame=f); root.keyframe_insert("rotation_euler", frame=f)
        head.rotation_euler = (p["head_nod"], p["head_tilt"], p["head_yaw"])
        head.keyframe_insert("rotation_euler", frame=f)
        for sx, key in ((-1, "arm_l"), (1, "arm_r")):
            sh[sx].rotation_euler = (p[key], p[key + "_out"] * -sx, 0)
            sh[sx].keyframe_insert("rotation_euler", frame=f)
        for sx, key in ((-1, "leg_l"), (1, "leg_r")):
            hp[sx].rotation_euler = (p[key], 0, 0)
            hp[sx].keyframe_insert("rotation_euler", frame=f)
        FR.draw(face_at(f), os.path.join(FACE_DIR, f"f{f:04d}.png"))
        # world groups
        for g in GROUPS:
            e = g["obj"]; b = g["base"]; rot0 = g.get("rot0", Euler((0, 0, 0)))
            r = math.hypot(b.x, b.y - KID_Y)
            launch = TR + r / 22.0 * FPS + 2
            if g["mode"] == "ride" or f < launch:
                z = wz(b.x, b.y, f); sx_, sy_ = slope(b.x, b.y, f)
                e.location = (b.x, b.y, b.z + z)
                e.rotation_euler = (rot0.x + math.atan(sy_) * 0.8, rot0.y - math.atan(sx_) * 0.8, rot0.z)
            else:
                rng = random.Random(hash(e.name) & 0xffff)
                v = g.get("v", 7.0) * (0.85 + 0.3 * rng.random()) * (0.6 + 0.4 * math.exp(-r / 40))
                tau = (f - launch) / FPS
                out = Vector((b.x, b.y - KID_Y, 0)); out = out.normalized() if out.length > 0.1 else Vector((0, 1, 0))
                z = v * tau - 0.5 * G2 * tau * tau
                e.location = (b.x + out.x * 0.8 * tau, b.y + out.y * 0.8 * tau, b.z + max(z, -0.2))
                sp = g.get("spin", 0.5)
                ax = (rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.5, 0.5))
                e.rotation_euler = (rot0.x + ax[0] * sp * tau, rot0.y + ax[1] * sp * tau, rot0.z + ax[2] * sp * tau)
            e.keyframe_insert("location", frame=f); e.keyframe_insert("rotation_euler", frame=f)

_LAST = {"flat": None}

def ground_handler(scene, depsgraph=None):
    f = scene.frame_current + scene.frame_subframe
    flat = f < TL - 1                     # nothing moves before the landing: write once, then skip
    if flat and _LAST["flat"]:
        return
    _LAST["flat"] = flat
    for d in DEFORM:
        co = d["co"]; wx = co[:, 0] + d["loc"][0]; wy = co[:, 1] + d["loc"][1]
        new = co.copy(); new[:, 2] = co[:, 2] + wz_np(wx, wy, f)
        d["key"].data.foreach_set("co", new.astype(np.float32).ravel())
        d["obj"].data.update()

# ------------------------------------------------------------------ cameras
def make_cam(name, lens, fstop=2.8):
    cam = bpy.data.cameras.new(name); cam.lens = lens; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
    cam.dof.use_dof = True; cam.dof.aperture_fstop = fstop
    co = bpy.data.objects.new(name, cam); bpy.context.scene.collection.objects.link(co)
    return co

def aim(co, loc, target):
    co.location = loc
    co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

def shake(f):
    s = 0.0
    s += 0.05 * math.exp(-max(0, f - TL) / 5) * (f >= TL)
    s += 0.03 * ss(TR - 30, TR - 2, f) * (1 - ss(TR + 10, TR + 30, f))
    s += 0.07 * math.exp(-max(0, f - TR) / 8) * (f >= TR)
    return s

def cameras():
    sc = bpy.context.scene
    head = bpy.data.objects["head"]
    def hpos(f):
        return Vector((0, kid_pose(f)["y"], 1.66 + kid_pose(f)["z"]))
    shots = [
        ("camA", 1, 108, 36, 2.4), ("camB", 109, 168, 45, 2.0), ("camC", 169, 252, 50, 2.0),
        ("camD", 253, 312, 42, 2.2), ("camE", 313, 384, 26, 4.0), ("camF", 385, 444, 28, 4.0),
        ("camG", 445, 516, 24, 8.0), ("camH", 517, N, 26, 4.0)]
    cams = {}
    for name, f0, f1, lens, fs in shots:
        co = make_cam(name, lens, fs); cams[name] = co
        m = sc.timeline_markers.new(name, frame=f0); m.camera = co
        if name in ("camA", "camC", "camD", "camF"):
            co.data.dof.focus_object = head
        for f in range(f0 - 1, f1 + 2):
            u = (f - f0) / max(1, f1 - f0)
            sk = shake(f); jx, jy, jz = (sk * noise1(f * 0.9, 1), sk * noise1(f * 0.9, 4), sk * noise1(f * 0.9, 7))
            if name == "camA":
                loc = Vector((0.62 - 0.1 * u, -3.4 + 0.35 * u, 1.45)); tgt = Vector((0.05, 0.5, 1.42))
            elif name == "camB":
                loc = Vector((0.25 + 0.1 * u, 1.45 - 0.3 * u, 2.05)); tgt = Vector((1.0, -0.6, 2.0))
            elif name == "camC":
                loc = Vector((0.80 - 0.08 * u, -0.78 + 0.12 * u, 1.68)); tgt = Vector((0.03, KID_Y, 1.70))
            elif name == "camD":
                loc = Vector((0.15, -1.95 + 0.15 * u, 1.55)); tgt = Vector((0.0, KID_Y, 1.55))
            elif name == "camE":
                loc = Vector((1.5, -3.7, 0.42)); tgt = Vector((0.1, KID_Y, 1.25 + 0.25 * ss(346, 360, f)))
            elif name == "camF":
                loc = Vector((-1.0 + 0.15 * u, -3.2 + 0.3 * u, 1.05)); tgt = Vector((0.15, 1.2, 0.85))
            elif name == "camG":
                kz = kid_pose(f)["z"]
                loc = Vector((2.6, -7.0, 0.9 + 0.35 * kz)); tgt = Vector((0.1, 1.5, 1.6 + 0.85 * kz))
            else:
                kz = kid_pose(f)["z"]
                loc = Vector((1.3 + 0.2 * u, -3.0 - 0.3 * u, kz + 0.5)); tgt = Vector((0.0, KID_Y + 1.5, kz + 1.6))
            aim(co, loc + Vector((jx, jy, jz)), tgt + Vector((jx, jy, jz)) * 0.5)
            co.keyframe_insert("location", frame=f); co.keyframe_insert("rotation_euler", frame=f)
            if name == "camB":
                co.data.dof.focus_distance = (Vector(loc) - Vector((1.0, -0.6, 2.05))).length
            if name in ("camE", "camG", "camH"):
                loc = Vector(loc)
                co.data.dof.focus_distance = (Vector(loc) - Vector((0, KID_Y, 1.4 + kid_pose(f)["z"]))).length
                co.data.dof.keyframe_insert("focus_distance", frame=f)
    sc.camera = cams["camA"]

# ------------------------------------------------------------------ face texture as an image sequence
def face_sequence():
    m = bpy.data.materials["face2"]
    node = [n for n in m.node_tree.nodes if n.type == "TEX_IMAGE"][0]
    img = bpy.data.images.load(os.path.join(FACE_DIR, "f0001.png"))
    img.source = "SEQUENCE"; node.image = img
    node.image_user.frame_duration = N; node.image_user.frame_start = 1; node.image_user.frame_offset = 0
    node.image_user.use_auto_refresh = True

# ------------------------------------------------------------------ main
def build(pct, spp):
    S.reset(); S.MATS.clear()
    R.face_png(os.path.join(R.TEX, "face2.png")); R.sign_png(os.path.join(R.TEX, "sign2.png"))
    build_world()
    R.build_kid(dict(yaw=0, turn=0))
    R.setup(pct, spp)
    animate(); face_sequence(); cameras()
    bpy.app.handlers.frame_change_pre.append(ground_handler)
    sc = bpy.context.scene
    sc.render.fps = FPS
    sc.render.use_persistent_data = True
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
    sc.cycles.adaptive_threshold = 0.02
    sc.render.image_settings.file_format = "PNG"

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    pct = int(args[0]) if len(args) > 0 else 50
    spp = int(args[1]) if len(args) > 1 else 16
    first = int(args[2]) if len(args) > 2 else 1
    last = int(args[3]) if len(args) > 3 else N
    build(pct, spp)
    sc = bpy.context.scene
    os.makedirs(OUT, exist_ok=True)
    if "--still" in sys.argv:
        for f in range(first, last + 1, max(1, int(args[4]) if len(args) > 4 else 1)):
            sc.frame_set(f)
            ms = [m for m in sc.timeline_markers if m.frame <= f]
            sc.camera = max(ms, key=lambda m: m.frame).camera
            sc.render.filepath = os.path.join(OUT, "stills", f"s{f:04d}.png")
            bpy.ops.render.render(write_still=True)
    else:
        sc.frame_start = first; sc.frame_end = last
        sc.render.filepath = os.path.join(OUT, "frames", "f####")
        bpy.ops.render.render(animation=True)
    print("done")
