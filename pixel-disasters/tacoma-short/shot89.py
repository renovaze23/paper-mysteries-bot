"""Shots 8 + 9 - the hangers snap, then a 600 ft section of the deck falls (slow motion).

Facts on screen (see DESIGN.md section 8):
  * collapse at about 11 a.m. (11:02) on 7 Nov 1940 - WSDOT, APS;
  * suspender cables (hangers) snapped "with a sound like gun shots" - WSDOT;
  * a section about 600 ft long, in the eastern half of the centre span, fell first - WSDOT / Irvine.
    The 2,800 ft span is 300 units here, so 600 ft is 64 units: z 165..229, off-centre, as it was.

One clock drives picture and sound. Beat grid continues shot 7: 100 BPM, 16th = 0.15 s.
  0.00-0.50  pull back from the deck to the wide 3/4 view while it twists at full amplitude
  0.30-1.35  eight hanger pairs snap, one per 16th, marching along the section
  1.50-1.80  silence: the section sags and tears (the picture keeps moving)
  1.80-      >> SLOW: four slabs fall; each hits the water with a boom and a splash
"""
import json, math, os, random, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE)); sys.path.insert(0, HERE)
from px import RGB, text_width  # noqa: E402
from storyboard import label, time_tag, W, H, OUT, CAM  # noqa: E402
import bridge as BR  # noqa: E402
import sound as S  # noqa: E402

BPM = 100
BEAT = 60 / BPM
SIXT = BEAT / 4
DUR = 5.0
FPS, DRAW_FPS = 30, 15
G0, G1 = 165.0, 229.0
T_SIL, T_FALL = 1.5, 1.8
GRAV = 34.0                                  # units/s^2 on screen (slow motion: real g is ~3.5x this)
SLABS = [  # z0, z1, delay, roll rate (rad/s), pitch (units of drop per unit z per s), splash size
    (G0, G0 + 16, 0.10, 0.55, 0.020, 0.9),
    (G0 + 16, G0 + 32, 0.00, -0.75, -0.012, 1.15),
    (G0 + 32, G0 + 48, 0.05, 0.85, 0.016, 1.0),
    (G0 + 48, G1, 0.22, -0.45, -0.022, 0.85),
]
SNAPS = [(0.30 + k * SIXT, z) for k, z in enumerate((200, 208, 192, 216, 184, 224, 176, 168))]
CAM_CLOSE = ((-26.0, 6.0, 150.0), (0.0, -2.0, 200.0), 230.0)


def ease(u):
    u = min(1.0, max(0.0, u))
    return u * u * (3 - 2 * u)


def lerp3(a, b, u):
    return tuple(a[i] + (b[i] - a[i]) * u for i in range(3))


CAM_FALL = ((-75.0, 20.0, 110.0), (0.0, -22.0, 197.0), 250.0)


def cam_at(t):
    """Pull back from the deck to a 3/4 view framed on the section, then a slow push-in in slow motion."""
    u = ease(t / 0.5)
    c = (lerp3(CAM_CLOSE[0], CAM_FALL[0], u), lerp3(CAM_CLOSE[1], CAM_FALL[1], u), CAM_CLOSE[2] + (CAM_FALL[2] - CAM_CLOSE[2]) * u)
    if t > T_SIL:
        c = (c[0], c[1], c[2] * (1 + 0.12 * ease((t - T_SIL) / 3.0)))
    return c


def slab_of(z):
    for i, s in enumerate(SLABS):
        if s[0] <= z <= s[1]:
            return i
    return None


def slab_drop(i, z, t):
    """(drop, roll) of slab i at world z and time t; the section sags during the silence first."""
    z0, z1, dl, rr, pitch, _ = SLABS[i]
    sag = 2.5 * ease((t - T_SIL) / (T_FALL - T_SIL))
    tt = max(0.0, t - T_FALL - dl)
    zc = (z0 + z1) / 2
    drop = sag + 0.5 * GRAV * tt * tt + pitch * (z - zc) * tt * 40
    return drop, rr * tt


def impact_time(i):
    """First time the slab's lowest corner reaches the water (found numerically)."""
    z0, z1 = SLABS[i][0], SLABS[i][1]
    t = T_FALL
    while t < 10:
        lo = max(slab_drop(i, z, t)[0] + BR.B * abs(math.sin(slab_drop(i, z, t)[1])) for z in (z0, z1))
        if lo >= -BR.WATER - 1:
            return t
        t += 1 / 120
    return 99


_base = [impact_time(i) - SLABS[i][2] for i in range(len(SLABS))]
_order = [1, 2, 0, 3]
_t0 = min(_base) + 0.05
for k, i in enumerate(_order):
    z0, z1, _, rr, pitch, size = SLABS[i]
    SLABS[i] = (z0, z1, _t0 + 0.25 * k - _base[i], rr, pitch, size)
IMPACTS = sorted((impact_time(i), i) for i in range(len(SLABS)))


def piece_fn(t):
    if t < T_SIL:
        return None

    def f(z):
        i = slab_of(z)
        if i is None:
            return None
        d, r = slab_drop(i, z, t)
        gone = t > IMPACTS[i][0] + 0.35
        return d, r, gone, i
    return f


def hanger_fn(t):
    def f(z, side):
        for k, (ts, zs) in enumerate(SNAPS):
            if abs(z - zs) < 1 and t >= ts + (0.0 if side > 0 else SIXT / 2):
                return t - ts
        tz = T_FALL - 0.05 + ((int(z) * 7 + (side > 0)) % 6) * 0.07      # the rest go with the deck, staggered
        if t >= tz and G0 <= z <= G1:
            return t - tz
        return None
    return f


rnd = random.Random(11)
DEBRIS = [(rnd.uniform(T_SIL, T_FALL + 0.6), rnd.uniform(G0 - 2, G1 + 2), rnd.uniform(-BR.B, BR.B),
           rnd.uniform(-6, 6), rnd.choice(("st2", "rd1", "gr2", "st1", "rd2"))) for _ in range(140)]


def debris_at(t):
    out = []
    for ts, z, x, vx, c in DEBRIS:
        if t < ts:
            continue
        tt = t - ts
        y = -0.5 * GRAV * 1.1 * tt * tt - 1
        if y < BR.WATER:
            continue
        out.append((x + vx * tt, y, z, c))
    return out


def state(t):
    st = BR.State(t=t, cam=cam_at(t))
    if t < T_SIL:
        st.twist_deg = 40.0
        st.twist_phase = 2 * math.pi * t / (2 * BEAT) + math.pi
    else:
        # slow motion: the rest of the bridge keeps twisting, half speed, dying down
        ph0 = 2 * math.pi * T_SIL / (2 * BEAT) + math.pi
        st.twist_deg = 40.0 - 22.0 * ease((t - T_SIL) / 2.5)
        st.twist_phase = ph0 + 2 * math.pi * (t - T_SIL) / (4 * BEAT)
    st.gap = (G0, G1)
    st.piece = piece_fn(t)
    st.hanger = hanger_fn(t)
    st.tear = ease((t - T_SIL) / 0.3)
    st.cable_rise = 0.0 if t < T_FALL else 6.0 * (1 - math.exp(-(t - T_FALL) * 2.5) * math.cos((t - T_FALL) * 7))
    st.debris = debris_at(t)
    st.splashes = [((SLABS[i][0] + SLABS[i][1]) / 2, t - ti, SLABS[i][5]) for ti, i in IMPACTS if t >= ti]
    return st


# ------------------------------------------------------------------ events (sound + labels)
LABELS = [(0.45, T_SIL, "HANGERS SNAP", "R"), (T_FALL + 0.15, DUR + 1, "600 FT FALLS", "R")]
LETTER = BEAT / 8


def events():
    ev = [("snap", ts, {"k": k, "second": False}) for k, (ts, z) in enumerate(SNAPS)]
    ev += [("snap", ts + SIXT / 2, {"k": k, "second": True}) for k, (ts, z) in enumerate(SNAPS)]   # the far-side hanger
    ev += [("silence", T_SIL, {}), ("tear", T_FALL, {})]
    ev += [("release", T_FALL + s[2], {"i": i}) for i, s in enumerate(SLABS)]
    ev += [("impact", ti, {"i": i, "size": SLABS[i][5]}) for ti, i in IMPACTS]
    for t0, t1, s, al in LABELS:
        ev.append(("pop", t0, {"s": s}))
        ev += [("letter", t0 + 0.06 + j * LETTER, {"i": j, "slow": t0 > T_SIL}) for j, ch in enumerate(s) if ch != " "]
    ev += [("tag", 0.0, {"s": "11 AM"}), ("tag", T_SIL, {"s": ">> SLOW"})]
    return sorted(ev, key=lambda e: e[1])


EV = events()


def frame(t):
    st = state(t)
    cv, P = BR.draw(st)
    tag = None
    for name, te, d in EV:
        if name == "tag" and t >= te:
            tag = d["s"] if (t - te > 2 / DRAW_FPS or te == 0) else ""
    if tag:
        time_tag(cv, tag)
    boxes = []
    for t0, t1, s, al in LABELS:
        if not (t0 <= t < t1):
            continue
        typed = min(len(s), int((t - t0 - 0.06) / LETTER) + 1) if t - t0 >= 0.06 else 0
        x = 16 if al == "L" else W - 16 - text_width(s)
        y = 100
        if s.startswith("HANGERS"):
            ex, ey, _ = BR.edge(st, 200, 1)
            tx, ty = P(BR.B, (BR.cable_y(st, 200) + ey) / 2, 200)
        else:
            ex, ey, _ = BR.edge(st, (G0 + G1) / 2, 1)
            tx, ty = P(ex, ey, (G0 + G1) / 2)
            if t > IMPACTS[1][0]:
                tx, ty = P(0, BR.WATER, (G0 + G1) / 2)
        label(cv, x, y, s, int(tx), int(ty), typed=typed if typed < len(s) else None)
        boxes.append((x - 2, y - 2, x + text_width(s) + 2, y + 9))
    return cv, boxes


# ------------------------------------------------------------------ sound
def score(mix):
    A = [45, 49, 52]                                           # A major: the dominant from shot 7
    # 0 - 1.5: drive. Bass in 16ths, arp, kick on beats, a snare build, a riser into the silence.
    n16 = int(T_SIL / SIXT)
    for k in range(n16):
        t = k * SIXT
        mix.add("music", t, S.bass(A[0] - 12 + (12 if k % 4 == 2 else 0), SIXT, 0.8), gain_db=-7)
        m = A[k % 3] + 24 + (12 if k % 4 == 3 else 0)
        mix.add("music", t, S.arp(m, SIXT * 0.9, 0.125, 6500), gain_db=-8, pan=-0.3 if k % 2 else 0.3, verb=0.25)
        if k % 4 == 0:
            mix.add("music", t, S.kick(), gain_db=-8)
        if k >= n16 - 4:
            mix.add("music", t, S.snare(seed=k), gain_db=-12 + 2 * (k - n16 + 4), verb=0.2)
        elif k % 4 == 2:
            mix.add("music", t, S.hat(seed=k), gain_db=-11, pan=0.25)
    mix.add("music", 0.0, S.pad([m + 12 for m in A], T_SIL), gain_db=-12, verb=0.3)
    mix.add("music", 0.0, S.lead(81, 0.6), gain_db=-9, verb=0.3)
    mix.add("music", 0.6, S.lead(85, 0.3), gain_db=-9, verb=0.3)
    mix.add("music", 0.9, S.lead(88, 0.6), gain_db=-8, verb=0.3)
    mix.add("music", 0.5, S.riser(1.0), gain_db=-12)
    # 1.8 - : slow motion. A low D minor drone and a slow falling chip lament (A4 F4 D4), lots of space.
    L = DUR - T_FALL + 0.5
    mix.add("music", T_FALL, S.pad([38, 45, 50, 53], L, bright=700), gain_db=-8, verb=0.5)
    mix.add("music", T_FALL, S.bass(26, L, 1.0), gain_db=-10)
    for t, m, l in ((T_FALL + 0.3, 69, 0.9), (T_FALL + 1.25, 65, 0.9), (T_FALL + 2.2, 62, 1.2)):
        mix.add("music", t, S.lead(m, l, 0.5, 2500), gain_db=-12, verb=0.6)


def sfx(mix):
    for name, t, d in EV:
        if name == "snap":
            k = d["k"]
            if d["second"]:
                mix.add("sfx", t, S.snap(k + 1), gain_db=-14 + 0.4 * k, pan=0.4, verb=0.3, duck=0.5)
            else:
                mix.add("sfx", t, S.snap(k), gain_db=-6 + 0.4 * k, pan=0.25 if k % 2 else -0.05, verb=0.25, duck=1.0)
        elif name == "tear":
            mix.add("sfx", t, S.tear(1.6), gain_db=-4, verb=0.35, duck=1.0)
            mix.add("sfx", t, S.boom(0.8, 1.4), gain_db=-4, duck=1.0)
        elif name == "release":
            mix.add("sfx", t + 0.1, S.whoosh(1.6, 1600, 260, seed=50 + d["i"], q=0.6), gain_db=-12, pan=0.2 * d["i"] - 0.3, verb=0.3)
        elif name == "impact":
            sz = d["size"]
            mix.add("sfx", t, S.boom(sz, 2.0), gain_db=-2 + 2 * (sz - 1), duck=1.5)
            mix.add("sfx", t + 0.02, S.splash(sz, 1.8, seed=70 + d["i"]), gain_db=-6, pan=0.15, verb=0.3)
            mix.add("sfx", t + 0.5, S.bubbles(1.5, seed=80 + d["i"]), gain_db=-18, pan=0.2, verb=0.4)
        elif name == "pop":
            mix.add("sfx", t, S.pop(69, 88), gain_db=-9, verb=0.2)
        elif name == "letter":
            m = (69, 73, 76)[d["i"] % 3] + 12 if not d["slow"] else (62, 65, 69)[d["i"] % 3] + 12
            mix.add("sfx", t, S.blip(m), gain_db=-13 - (d["i"] % 2) * 2, verb=0.1)
        elif name == "tag" and t > 0:
            mix.add("sfx", t + 0.3, S.tick_tag(), gain_db=-13)
    mix.add("sfx", T_FALL + 0.6, S.rumble(DUR - T_FALL), gain_db=-8)


def stem(wind=True, tail=0.0):
    mix = S.Mix(DUR + tail)
    n = S.secs(DUR + tail)
    if wind:
        nn = S.secs(DUR)
        s = np.concatenate([np.linspace(0.9, 1.0, S.secs(T_SIL)), np.full(nn - S.secs(T_SIL), 0.45)])
        mix.add("amb", 0, S.wind_bed(DUR, s, seed=23), gain_db=-4)
    score(mix)
    sfx(mix)
    mix.mute(T_SIL, T_FALL)                                    # the held breath before the fall
    x = mix.render(duck_db=5.0)[: n]
    x = S.peak_eq(x, 450, 4.0, 0.6)                                       # body: the debris and booms are noise-heavy
    x = S.peak_eq(x, 170, 3.5, 0.9)                                       # punch of the impacts, phone-audible
    x = S.shelf(x, 45, -2.5, high=False)                                  # less rumble the phone can't play anyway
    x = S.shelf(x, 3500, 0.5, high=True)
    return x


def audio(path):
    n = S.secs(DUR)
    x = stem()[:n]
    F = S.secs(0.01)
    x[:F] *= np.linspace(0, 1, F)[:, None]; x[-S.secs(0.03):] *= np.linspace(1, 0, S.secs(0.03))[:, None]
    return S.master(x, path)


# ------------------------------------------------------------------ render
def render(name="shot89"):
    import subprocess
    from PIL import Image
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, name + ".wav")
    I, tp, lra = audio(wav)
    print(f"audio: {I:.1f} LUFS, TP {tp:.1f} dBFS, LRA {lra:.1f}")
    mp4 = os.path.join(OUT, name + ".mp4")
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W*4}x{H*4}", "-r", str(FPS),
                           "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    n = int(round(DUR * FPS))
    meta = {"fps": FPS, "dur": DUR, "boxes": [], "events": [(e[0], e[1]) for e in EV], "palette_ok": True}
    last_t, img = None, None
    for f in range(n):
        td = math.floor(f / FPS * DRAW_FPS) / DRAW_FPS
        if td != last_t:
            cv, boxes = frame(td)
            meta["boxes"] += boxes
            if cv.a.max() >= len(RGB):
                meta["palette_ok"] = False
            img = RGB[cv.a].repeat(4, 0).repeat(4, 1)
            last_t = td
        ff.stdin.write(img.tobytes())
    ff.stdin.close(); ff.wait()
    json.dump(meta, open(os.path.join(OUT, name + ".json"), "w"))
    print("wrote", mp4)


if __name__ == "__main__":
    render()
