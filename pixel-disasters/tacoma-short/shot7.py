"""Shot 7 - the cross-section, animated, with its sound.

The animation is driven by one clock and writes an event list; the audio is rendered from the same
events, so every groan, whoosh and letter blip lands on the frame that causes it.

Musical grid: 100 BPM, one beat = 0.6 s, the shot is 14 beats = 8.4 s.
  * the deck swings with a 1.2 s period, so each extreme of the swing is ON a beat (a steel groan);
  * it passes level on the off-beats, where a vortex peels off the trailing edge (a whoosh);
  * labels type at one letter per 32nd note, and each letter is pitched to the current chord.

    python3 shot7.py            # out/shot7.mp4 (1080x1920, 30 fps, -14 LUFS) + stills
"""
import math, os, random, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE)); sys.path.insert(0, HERE)
from px import Canvas, RGB, text_width  # noqa: E402
import section3 as S3  # noqa: E402
from storyboard import angle_arc, label, time_tag, W, H, OUT  # noqa: E402
import sound as S  # noqa: E402

BPM = 100
BEAT = 60 / BPM
DUR = 14 * BEAT                 # 8.4 s
FPS, DRAW_FPS = 30, 15          # drawings on twos
CX, CY, HW = 116, 280, 90
A0, A1 = 3.0, 18.0              # swing amplitude grows from 3 to 18 degrees ("each swing grows")
CHORDS = [("D", [50, 53, 57]), ("Bb", [46, 50, 53]), ("G", [43, 46, 50]), ("A", [45, 49, 52])]  # Dm Bb Gm A


def amp(t):
    return A0 * (A1 / A0) ** (t / DUR)


def theta(t):
    """Deck angle (radians). Extremes on the beats, level on the off-beats."""
    return math.radians(amp(t)) * math.sin(2 * math.pi * (t - BEAT / 2) / (2 * BEAT))


def chord_at(t):
    beat = int(t / BEAT)
    return CHORDS[min(beat // 4, 3)][1]


# ------------------------------------------------------------------ the event list
LABELS = [  # (start beat, end beat, text, row, align)
    (1, 7, "SOLID 8 FT GIRDER", 0, "L"),
    (4, 10, "WIND CAN'T PASS", 1, "R"),
    (7, 14, "VORTEX", 0, "R"),
    (10, 14, "EACH SWING GROWS", 1, "L"),
]
LETTER = BEAT / 8               # a 32nd note
MELODY = [(74, 2), (69, 1), (74, 1), (77, 2), (76, 1), (74, 1),       # Dm   (note, length in 8ths)
          (77, 2), (74, 1), (77, 1), (82, 2), (81, 1), (77, 1),       # Bb
          (79, 2), (74, 1), (79, 1), (82, 2), (81, 1), (79, 1),       # Gm
          (81, 2), (85, 1), (88, 1)]                                   # A: leans into the next shot


def events():
    ev = []
    for k in range(1, 15):                                   # extremes: on the beats
        t = k * BEAT
        if t < DUR:
            ev.append(("groan", t, {"amt": amp(t) / A1, "side": 1 if k % 2 else -1, "k": k}))
    for k in range(14):                                      # level crossings: off-beats -> shed a vortex
        ev.append(("shed", k * BEAT + BEAT / 2, {"top": k % 2 == 1, "k": k}))
    for b0, b1, s, row, al in LABELS:
        t0 = b0 * BEAT
        ev.append(("pop", t0, {"s": s}))
        for i, ch in enumerate(s):
            if ch != " ":
                ev.append(("letter", t0 + 0.06 + i * LETTER, {"i": i}))
    ev.append(("tag", 10 * BEAT, {"s": ">> 1 HOUR"}))
    return sorted(ev, key=lambda e: e[1])


EV = events()


# ------------------------------------------------------------------ picture
def obstacle_box(ang):
    hw, gd = HW, S3.GD
    pts = [(CX - hw - 8, CY - gd * 0.35), (CX + hw + 8, CY - gd * 0.35), (CX + hw + 8, CY + gd * 0.65), (CX - hw - 8, CY + gd * 0.65)]
    ca, sa = math.cos(ang), math.sin(ang)
    r = [(CX + (x - CX) * ca - (y - CY) * sa, CY + (x - CX) * sa + (y - CY) * ca) for x, y in pts]
    xs, ys = [p[0] for p in r], [p[1] for p in r]
    return min(xs), max(xs), min(ys), max(ys), r


def flow_y(x, lane, box):
    """Stream function: lanes squeeze over/under the section and wobble in the wake."""
    x0, x1, y0, y1, _ = box
    yc, hh = (y0 + y1) / 2, (y1 - y0) * 0.25 + 4
    off = lane - yc
    g_in = 1 / (1 + math.exp(-(x - (x0 - 18)) / 6))
    g_out = 1 / (1 + math.exp((x - (x1 + 60)) / 14))
    g = g_in * g_out
    new_off = math.copysign(math.sqrt(off * off + hh * hh), off if off else 1)
    y = yc + off + (new_off - off) * g
    return y, off, hh


class Particles:
    def __init__(self, n=150, seed=3):
        rnd = random.Random(seed)
        lanes = list(range(200, 356, 9))
        self.p = [[rnd.uniform(-20, W), rnd.choice(lanes) + rnd.choice((0, 0, 1)), rnd.uniform(95, 140), rnd.choice((4, 6, 7, 9))] for _ in range(n)]
        self.lanes = lanes

    def guides(self, cv, box):
        for lane in self.lanes:
            for x in range(0, W, 2):
                y, off, hh = flow_y(x, lane, box)
                if x > box[1] + 4 and abs(off) < hh + 10:
                    continue
                if x % 4 < 2:
                    cv.px(x, y, "sk4")

    def draw(self, cv, t, box):
        x0, x1 = box[0], box[1]
        for lane0, lane, v, L in self.p:
            # position along x at time t (wrapping), slowed as it piles up against the girder
            x = (lane0 + v * t) % (W + 40) - 20
            y, off, hh = flow_y(x, lane, box)
            if abs(off) < hh + 4 and x0 - 26 < x < x0:                  # pile-up in front of the plate
                x = x0 - 26 + (x - (x0 - 26)) * 0.45
                y, off, hh = flow_y(x, lane, box)
            if x > x1 + 4 and abs(off) < hh + 10:                       # swallowed by the wake
                if (int(lane * 7 + x) % 5) < 3:
                    continue
            col = "air2" if v > 128 else "air1" if v > 108 else "air0"
            for k in range(L):
                yy, _, _ = flow_y(x - k, lane, box)
                c = ("white" if col == "air2" else col) if k == 0 else col if k < 3 else "air0"
                cv.px(x - k, yy, c); cv.px(x - k, yy + 1, "air0" if k else col)


def draw_vortex(cv, vx, vy, r, rot, cw, fade):
    sgn = 1 if cw else -1
    steps = int(80 + r * 10)
    hot = ("vx0", "vx1", "vx2") if fade < 0.6 else ("vx0", "vx0", "vx1") if fade < 0.85 else ("vx0", "vx0", "vx0")
    for i in range(steps):
        t = i / steps
        if fade > 0.85 and i % 2:
            continue
        a = sgn * t * 2 * math.pi * 2.2 + rot
        rr = r * (1 - 0.85 * t)
        col = hot[0] if t < 0.35 else hot[1] if t < 0.7 else hot[2]
        cv.rect(vx + rr * math.cos(a), vy + rr * math.sin(a) * 0.85, vx + rr * math.cos(a) + 2, vy + rr * math.sin(a) * 0.85 + 2, col)
    if fade < 0.6:
        cv.rect(vx - 1, vy - 1, vx + 2, vy + 2, "spark")


def vortices_at(t):
    out = []
    for name, te, d in EV:
        if name != "shed" or te > t:
            continue
        age = t - te
        life = 2.6
        if age > life:
            continue
        x0, x1, y0, y1, r = obstacle_box(theta(te))
        tip = r[1] if d["top"] else r[2]                         # trailing edge, top or bottom corner
        vx = tip[0] + 12 + 17 * age
        vy = tip[1] + (-1 if d["top"] else 1) * (10 + 7 * age)
        rad = 5 + 10 * min(1, age / 0.8)
        out.append((vx, vy, rad, age * 7, d["top"], age / life, d["k"]))
    return out


def frame(t, parts):
    cv = Canvas(W, H)
    S3.section_bg(cv, t)
    ang = theta(t)
    box = obstacle_box(ang)
    parts.draw(cv, t, box)
    vs = vortices_at(t)
    for v in vs:
        S3.vortex(cv, *v[:6])
    S3.solid_section(cv, CX, CY, ang, HW)
    for name, te, d in EV:                                   # the pull each shed vortex puts on the trailing edge
        if name == "shed" and 0 <= t - te < 0.5:
            tip = box[4][1] if d["top"] else box[4][2]
            S3.force_arrow(cv, tip[0] - 14, tip[1] + (-3 if d["top"] else 3), d["top"], 0.8 + 0.4 * (1 - (t - te) / 0.5))
    angle_arc(cv, CX, CY, ang)
    tag = ">> MINUTES"
    for name, te, d in EV:
        if name == "tag" and t >= te:
            tag = d["s"] if t - te > 2 / DRAW_FPS else ""      # a 2-drawing flicker on change
    if tag:
        time_tag(cv, tag)
    for b0, b1, s, row, al in LABELS:
        t0, t1 = b0 * BEAT, b1 * BEAT
        if not (t0 <= t < t1):
            continue
        typed = min(len(s), int((t - t0 - 0.06) / LETTER) + 1) if t - t0 >= 0.06 else 0
        y = 92 if row == 0 else 120
        x = 16 if al == "L" else W - 16 - text_width(s)
        if s.startswith("SOLID"):
            p = box[4][0]; tx, ty = p[0] + 3, p[1] + 4                     # the windward girder
        elif s.startswith("WIND"):
            tx, ty = box[0] - 14, int((box[2] + box[3]) / 2)                 # the pile-up in front of it
        elif s == "VORTEX":
            vv = sorted([v for v in vs if 0.25 < v[5] * 2.6 < 1.6], key=lambda v: v[5]) or vs
            tx, ty = (vv[0][0], vv[0][1] - vv[0][2] * 0.85) if vv else (220, 260)
        else:
            p = box[4][1]; tx, ty = p[0] - 2, p[1]                           # the trailing edge
        if t1 - t < 3 / DRAW_FPS and int(t * DRAW_FPS) % 2:                  # dither out: blink off
            continue
        label(cv, x, y, s, int(tx), int(ty), typed=typed if typed < len(s) else None)
    return cv


# ------------------------------------------------------------------ sound
def score(mix, t_off=0.0, intensity=1.0):
    """The music for the shot: Dm - Bb - Gm - A at 100 BPM, building as the swings grow."""
    q = BEAT / 4                                              # a 16th
    for b in range(14):
        tb = t_off + b * BEAT
        ch = chord_at(b * BEAT)
        root = ch[0]
        bar = b // 4
        # bass: 8ths, root with an octave jump on the off-8th
        for e in range(2):
            m = root - 12 + (12 if e == 1 and b % 2 else 0)
            mix.add("music", tb + e * BEAT / 2, S.bass(m, BEAT / 2), gain_db=-7)
        # arp: 16ths up the chord, brightening as the swing grows
        bright = 3500 + 3500 * (b / 13)
        for s_ in range(4):
            m = ch[s_ % 3] + 24 + (12 if s_ == 3 else 0)
            mix.add("music", tb + s_ * q, S.arp(m, q * 0.9, 0.25 if bar < 2 else 0.125, bright),
                    gain_db=-10 + 3 * (b / 13), pan=-0.3 if s_ % 2 else 0.3, verb=0.25)
        # drums: kick on 1 and 3, hats on the off-8ths from bar 2, snare on 2 and 4 from bar 3
        if b % 2 == 0:
            mix.add("music", tb, S.kick(), gain_db=-9)
        if bar >= 1:
            mix.add("music", tb + BEAT / 2, S.hat(seed=b), gain_db=-11, pan=0.25)
        if bar >= 2 and b % 2 == 1:
            mix.add("music", tb, S.snare(seed=b), gain_db=-9, verb=0.2)
    # lead: a simple motif in the D5 register (the band where the reference keeps its main tone)
    t = t_off
    for m, l in MELODY:
        if m:
            mix.add("music", t, S.lead(m, l * BEAT / 2 * 0.92), gain_db=-9, verb=0.3)
        t += l * BEAT / 2
    # pad: one chord per bar (the last bar is 2 beats)
    for i, (name, ch) in enumerate(CHORDS):
        L = 4 * BEAT if i < 3 else 2 * BEAT
        mix.add("music", t_off + i * 4 * BEAT, S.pad([m + 12 for m in ch], L + 0.3), gain_db=-12, verb=0.3)


def sfx(mix, t_off=0.0):
    for name, t, d in EV:
        T = t_off + t
        if name == "groan":
            a = d["amt"]
            # the steel note climbs a semitone every two swings ("groan rises in pitch")
            m = 33 + d["k"] // 2
            mix.add("sfx", T - 0.08, S.groan(0.62, m, -1.0 * d["side"], a, seed=d["k"]),
                    gain_db=-9 + 6 * a, pan=0.1 * d["side"], verb=0.15, duck=0.6 * a)
            if a > 0.55:
                mix.add("sfx", T, S.thump(0.25, 100, 42), gain_db=-14 + 8 * a, duck=1.0)
        elif name == "shed":
            k = d["k"]; a = amp(t) / A1
            mix.add("sfx", T - 0.05, S.whoosh(0.5, 400 if d["top"] else 300, 2600 if d["top"] else 1800, seed=30 + k),
                    gain_db=-12 + 6 * a, pan=0.35, verb=0.3)
        elif name == "pop":
            ch = chord_at(t)
            mix.add("sfx", T, S.pop(ch[0] + 24, ch[0] + 43), gain_db=-9, verb=0.2)
        elif name == "letter":
            ch = chord_at(t)
            m = ch[d["i"] % 3] + 48
            mix.add("sfx", T, S.blip(m), gain_db=-13 - (d["i"] % 2) * 2, verb=0.1)
        elif name == "tag":
            mix.add("sfx", T, S.tick_tag(), gain_db=-13)


def stem(wind=True, tail=0.0):
    """The shot's pre-master mix (n x 2). wind=False when the film supplies one continuous wind."""
    mix = S.Mix(DUR + tail)
    n = S.secs(DUR + tail)
    if wind:
        mix.add("amb", 0, S.wind_bed(DUR, np.linspace(0.7, 0.9, S.secs(DUR))), gain_db=-4)
    score(mix)
    sfx(mix)
    x = mix.render(duck_db=4.0)[: n]
    return S.shelf(x, 3500, 2.5, high=True)                               # phone-speaker presence


def audio(path):
    n = S.secs(DUR)
    x = stem()[:n]
    F = S.secs(0.02)
    x[:F] *= np.linspace(0, 1, F)[:, None]; x[-F:] *= np.linspace(1, 0, F)[:, None]
    return S.master(x, path)


# ------------------------------------------------------------------ render
def render():
    import subprocess
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, "shot7.wav")
    I, tp, lra = audio(wav)
    print(f"audio: {I:.1f} LUFS, TP {tp:.1f} dBFS, LRA {lra:.1f}")
    parts = Particles()
    mp4 = os.path.join(OUT, "shot7.mp4")
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W*4}x{H*4}", "-r", str(FPS),
                           "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    n = int(round(DUR * FPS))
    cache = {}
    for f in range(n):
        td = math.floor(f / FPS * DRAW_FPS) / DRAW_FPS          # on twos
        if td not in cache:
            cache.clear()
            cv = frame(td, parts)
            img = RGB[cv.a].repeat(4, 0).repeat(4, 1)
            cache[td] = img
            if f % 30 == 0:
                from PIL import Image
                Image.fromarray(img).save(os.path.join(OUT, f"shot7_{f // 30}.png"))
        ff.stdin.write(cache[td].tobytes())
    ff.stdin.close(); ff.wait()
    print("wrote", mp4)


if __name__ == "__main__":
    render()
