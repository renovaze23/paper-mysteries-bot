"""Short animation tester: walk toward camera, stop, look at camera, jump (breaks the rule).

Run:  python3 tester.py [percent] [samples] [first] [last]
Frames go to out/tester/, then ffmpeg makes tester.mp4.
"""
import math, os, sys
import bpy
import scene3d as S
import scene_real as R

FPS = 24
N = 112                                     # ~4.7 s
OUT = os.path.join(R.HERE, "out", "tester")

def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def pose_at(f):
    """Return root (x, y, z), body turn and joint angles for frame f."""
    WALK_END = 58
    p = dict(head_yaw=0.0, head_nod=0.04, head_tilt=0.0)
    # walk: y from 2.6 -> 0.35 with a stride cycle of 16 frames, easing out at the end
    w = smooth(0, WALK_END, f) * 0.85 + min(f, WALK_END) / WALK_END * 0.15
    y = 2.6 - 2.25 * w
    amp = 0.55 * (1 - smooth(WALK_END - 10, WALK_END + 4, f))
    ph = 2 * math.pi * f / 16
    p.update(leg_l=amp * math.sin(ph), leg_r=-amp * math.sin(ph),
             arm_l=-amp * 0.85 * math.sin(ph), arm_r=amp * 0.85 * math.sin(ph))
    z = 0.025 * abs(math.sin(ph)) * (amp / 0.55)
    turn = 0.12 * smooth(WALK_END - 6, WALK_END + 8, f)
    # look at the camera + little smirk tilt
    look = smooth(60, 70, f) * (1 - smooth(78, 84, f) * 0.6)
    p["head_yaw"] = 0.32 * look; p["head_tilt"] = -0.07 * look; p["head_nod"] = 0.04 - 0.05 * look
    # jump: anticipation dip, launch, airtime, land
    if f >= 80:
        dip = math.sin(math.pi * min(1, (f - 80) / 6)) if f < 86 else 0
        z -= 0.07 * dip
        arms_up = smooth(84, 88, f) * (1 - smooth(100, 106, f))
        p["arm_l"] += -0.35 * arms_up; p["arm_r"] += -0.35 * arms_up
        p["arm_l_out"] = 2.3 * arms_up; p["arm_r_out"] = 2.3 * arms_up
        if 86 <= f <= 102:
            t = (f - 86) / 16; z += 0.42 * 4 * t * (1 - t)
            p["leg_l"] += 0.25 * math.sin(math.pi * t); p["leg_r"] -= 0.2 * math.sin(math.pi * t)
        if 102 < f < 108:
            z -= 0.05 * math.sin(math.pi * (f - 102) / 6)
        p["head_nod"] -= 0.15 * arms_up
    return (0, y, z), turn, p

def animate():
    ob = bpy.data.objects
    root, head = ob["kid"], ob["head"]
    sh = {sx: ob[f"shoulder{sx}"] for sx in (-1, 1)}
    hp = {sx: ob[f"hip{sx}"] for sx in (-1, 1)}
    for f in range(1, N + 1):
        loc, turn, p = pose_at(f)
        root.location = loc; root.rotation_euler = (0, 0, turn)
        root.keyframe_insert("location", frame=f); root.keyframe_insert("rotation_euler", frame=f)
        head.rotation_euler = (p["head_nod"], p["head_tilt"], p["head_yaw"])
        head.keyframe_insert("rotation_euler", frame=f)
        for sx, key in ((-1, "arm_l"), (1, "arm_r")):
            sh[sx].rotation_euler = (p[key], (0.06 + p.get(key + "_out", 0)) * -sx, 0)
            sh[sx].keyframe_insert("rotation_euler", frame=f)
        for sx, key in ((-1, "leg_l"), (1, "leg_r")):
            hp[sx].rotation_euler = (p[key], 0, 0)
            hp[sx].keyframe_insert("rotation_euler", frame=f)

if __name__ == "__main__":
    pct = int(sys.argv[1]) if len(sys.argv) > 1 else 50
    spp = int(sys.argv[2]) if len(sys.argv) > 2 else 24
    first = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    last = int(sys.argv[4]) if len(sys.argv) > 4 else N
    S.reset(); S.MATS.clear()
    R.face_png(os.path.join(R.TEX, "face2.png")); R.sign_png(os.path.join(R.TEX, "sign2.png"))
    R.build_world(); R.build_kid(dict(R.POSE, yaw=0, turn=0, arm_l=0, arm_r=0, leg_l=0, leg_r=0))
    R.setup(pct, spp)
    cam = R.camera((0.62, -3.3, 1.42), (0.06, 0, 1.40), lens=36, fstop=2.4)
    cam.data.dof.focus_object = bpy.data.objects["head"]
    animate()
    sc = bpy.context.scene
    sc.render.fps = FPS; sc.frame_start = first; sc.frame_end = last
    sc.render.use_persistent_data = True
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
    sc.cycles.adaptive_threshold = 0.02
    os.makedirs(OUT, exist_ok=True)
    sc.render.filepath = os.path.join(OUT, "f####")
    sc.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(animation=True)
    print("done")
