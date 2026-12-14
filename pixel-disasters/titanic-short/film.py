"""film.py - the Titanic Short: 59.4 s, 1080x1920, 30 fps (drawn on twos), one mastered soundtrack.

Shots (seconds), on a 100 BPM grid (one beat = 0.6 s):

  0.0   hook       the bow going under, lifeboats on a black sea: APR 15, 1912 / BIGGEST SHIP AFLOAT
  2.4   rewind     VHS rewind: << 1911
  3.0   blueprint  16 watertight compartments; floats with 4 flooded; but the walls stop at E deck
  9.0   night      a moonless, flat-calm night; no waves to show the ice
  13.2  strike     11:40 PM: a side-swipe below the waterline, slits opening as the berg slides by
  16.8  rivets     a leading theory: iron rivets full of slag; heads snap, the seam opens
  21.0  myth       MYTH: A GIANT GASH -> 6 THIN SLITS, about 12 sq ft in all
  25.2  flood      cut-away: 6 open, built for 4; water spills over the walls one by one (an ice cube tray)
  33.6  lifeboats  20 boats, 1,178 seats, about 2,200 aboard; the law asked for 16
  38.4  break      2:15 AM: the hull breaks in two; 2:20 AM gone; over 1,500 died
  45.0  deep       found in 1985, 12,500 ft down, in 2 pieces 2,000 ft apart
  49.2  fix        1914: lifeboats for everyone, a radio watch day and night, an ice patrol
  54.6  today      rusticles: rust and bacteria, a new species, eating the wreck; dissolves into frame 0

    python3 film.py          # out/titanic_short.mp4, out/titanic_short.json, out/cover.png
"""
import json, math, os, random, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT); sys.path.insert(0, HERE)
from px import Canvas, RGB, BAYER, C, text_width  # noqa: E402
import sound as S  # noqa: E402
import shots as X  # noqa: E402

W, H = 270, 480
OUT = os.path.join(HERE, "out")
FPS, DRAW_FPS = 30, 15
BEAT = 0.6
_ORDER = [("hook", 2.4), ("rewind", 0.6), ("blueprint", 6.0), ("night", 4.2), ("strike", 3.6), ("rivets", 4.2),
          ("myth", 4.2), ("flood", 8.4), ("lifeboats", 4.8), ("break", 6.6), ("deep", 4.2), ("fix", 5.4), ("today", 4.8)]
SHOTS, _t = [], 0.0
for _n, _d in _ORDER:
    SHOTS.append((_n, round(_t, 4), _d)); _t += _d
DUR = round(_t, 4)
START = {n: s for n, s, d in SHOTS}
SHOT_DUR = {n: d for n, s, d in SHOTS}
LETTER = BEAT / 12
LOOP_FRAMES = 10


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def dissolve(a, b, u):
    if u <= 0:
        return a
    if u >= 1:
        return b
    th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    return np.where(th < u * 16, b, a)


# ------------------------------------------------------------------ labels and the time tag (the channel's look)
def time_tag(cv, s):
    x, y = 16, 62
    if not s:
        return
    def tri(x0, d):
        cv.poly([(x0, y), (x0 + 5 * d, y + 3.5), (x0, y + 7)], "white")
    if s.startswith(">>"):
        cv.rect(x - 2, y - 2, x + 15 + text_width(s[2:].strip()), y + 9, "sky0")
        tri(x, 1); tri(x + 5, 1)
        cv.text(x + 14, y, s[2:].strip(), "white")
    elif s.startswith("<<"):
        cv.rect(x - 2, y - 2, x + 15 + text_width(s[2:].strip()), y + 9, "sky0")
        tri(x + 5, -1); tri(x + 10, -1)
        cv.text(x + 14, y, s[2:].strip(), "spark")
    else:
        cv.rect(x - 2, y - 2, x + 2 + text_width(s), y + 9, "sky0")
        cv.text(x, y, s, "white")


def label(cv, x, y, s, tx, ty, typed=None):
    s_vis = s if typed is None else s[:typed]
    w = text_width(s)
    cv.rect(x - 2, y - 2, x + w + 2, y + 9, "sky0")
    cv.text(x, y, s_vis, "white")
    if typed is not None and typed < len(s):
        cv.rect(x + text_width(s_vis) + 1, y, x + text_width(s_vis) + 5, y + 7, "white")
    ax = min(max(tx, x), x + w)
    ay = y + 9 if ty > y else y - 2
    cv.line(ax + 1, ay + 1, tx + 1, ty + 1, "sky0")
    cv.line(ax, ay, tx, ty, "white")
    cv.rect(tx - 1, ty - 1, tx + 2, ty + 2, "white")


def right(s):
    return W - 16 - text_width(s)


LABELS = [  # shot, start, end, text, align, y, target key
    ("hook", -1, 9, "BIGGEST SHIP AFLOAT", "R", 100, "funnel"),
    ("blueprint", 0.4, 9, "16 WATERTIGHT COMPARTMENTS", "L", 92, "comp"),
    ("blueprint", 2.2, 9, "FLOATS WITH 4 FLOODED", "L", 112, "front"),
    ("blueprint", 3.3, 9, "BUT THE WALLS STOP AT E DECK", "L", 132, "top"),
    ("night", 0.3, 9, "MOONLESS, FLAT CALM", "R", 92, "sea"),
    ("night", 1.6, 9, "NO WAVES TO SHOW THE ICE", "R", 120, "base"),
    ("strike", 0.4, 9, "A SIDE-SWIPE, NOT HEAD-ON", "L", 92, "hit"),
    ("strike", 1.7, 9, "BELOW THE WATERLINE", "L", 120, "slit"),
    ("rivets", 0.9, 9, "HEADS SNAP, SEAM OPENS", "R", 80, "seam"),
    ("rivets", 1.85, 9, "IRON RIVETS FULL OF SLAG", "L", 350, "inset"),
    ("flood", 0.3, 9, "6 COMPARTMENTS OPEN", "L", 92, "comp"),
    ("flood", 1.4, 9, "BUILT TO SURVIVE 4", "L", 112, "four"),
    ("flood", 3.4, 9, "WATER SPILLS OVER THE TOP", "L", 330, "spill"),
    ("flood", 4.8, 9, "ONE BY ONE, LIKE AN ICE CUBE TRAY", "L", 350, "tray"),
    ("lifeboats", 0.3, 9, "20 LIFEBOATS: 1,178 SEATS", "L", 92, "boats"),
    ("lifeboats", 1.3, 9, "ABOUT 2,200 ON BOARD", "L", 112, "people"),
    ("lifeboats", 2.5, 9, "THE LAW ONLY ASKED FOR 16", "L", 132, "boats"),
    ("break", 2.2, 9, "THE HULL BROKE IN TWO", "R", 92, "break"),
    ("break", 3.4, 9, "SANK 2 H 40 MIN AFTER THE HIT", "R", 112, "sea"),
    ("break", 4.3, 9, "OVER 1,500 PEOPLE DIED", "R", 132, "sea"),
    ("deep", 1.2, 9, "12,500 FT DOWN", "R", 92, "bow"),
    ("deep", 1.9, 9, "2 PIECES, 2,000 FT APART", "L", 120, "stern"),
    ("fix", 3.3, 9, "SOLAS IS STILL IN FORCE", "L", 268, "paper"),
    ("today", 0.3, 9, "RUSTICLES: RUST AND BACTERIA", "R", 92, "rust"),
    ("today", 1.2, 9, "A NEW SPECIES: H. TITANICAE", "L", 120, "bact"),
    ("today", 2.45, 9, "IT'S EATING THE WRECK", "L", 140, "hull"),
]
TAGS = {"hook": [(0, "APR 15, 1912")], "rewind": [(0, "<< 1911")], "blueprint": [(0, "1911")],
        "night": [(0, "APR 14, 1912")], "strike": [(0, "11:40 PM")], "rivets": [(0, "A LEADING THEORY")],
        "flood": [(0.15, ">> MINUTES"), (6.0, ">> 2 HOURS")], "lifeboats": [(0, "AFTER MIDNIGHT")],
        "break": [(0, "2:15 AM"), (4.0, "2:20 AM")], "deep": [(1.0, "FOUND 1985")], "fix": [(0, "1914")],
        "today": [(0, "TODAY")]}


def tag_for(shot, t):
    s = ""
    for t0, v in TAGS.get(shot, []):
        if t >= t0:
            s = v
    return s


def draw_labels(cv, shot, t, boxes, pts):
    for sh, t0, t1, s, al, y, key in LABELS:
        if sh != shot or t < t0:
            continue
        x = 16 if al == "L" else right(s)
        tx, ty = pts[key]
        n = len(s) if t0 < 0 else (min(len(s), int((t - t0 - 0.06) / LETTER) + 1) if t - t0 >= 0.06 else 0)
        label(cv, x, y, s, int(tx), int(ty), typed=n if n < len(s) else None)
        boxes.append((x - 2, y - 2, x + text_width(s) + 2, y + 9))


def letters(t0, s):
    return [(t0 + 0.06 + i * LETTER, i) for i, ch in enumerate(s) if ch != " "]


# ------------------------------------------------------------------ shots
DRAW = {"hook": X.hook, "blueprint": X.blueprint, "night": X.night_scene, "strike": X.strike, "rivets": X.rivets,
        "myth": X.myth, "flood": X.flood, "lifeboats": X.lifeboats, "break": X.break_scene, "deep": X.deep,
        "fix": X.fix, "today": X.today}


def shot_frame(name, t, boxes):
    if name == "rewind":
        return f_rewind(t)
    cv, pts = DRAW[name](t)
    time_tag(cv, tag_for(name, t))
    draw_labels(cv, name, t, boxes, pts)
    if name == "myth":
        boxes.append((28, 102, 30 + text_width("6 THIN SLITS", 2) + 24, 228))
    if name == "fix":
        boxes.append((20, 98, 251, 248))
    return cv.a


def f_rewind(t):
    """The hook running backwards at 4x with VHS wobble, a rolling noise bar and the << 1911 tag."""
    src = max(0.0, 2.4 - t * 4.0)
    a = shot_frame("hook", src, []).copy()
    rnd = random.Random(int(t * DRAW_FPS))
    for y in range(0, H, 4):
        a[y] = np.roll(a[y], 3 if (y // 4 + int(t * 30)) % 2 else -2)
    band = int((t * 900) % (H + 40)) - 20
    for y in range(max(0, band), min(H, band + 10)):
        a[y][[rnd.randrange(W) for _ in range(90)]] = C["white"]
    cv = Canvas(W, H); cv.a = a
    cv.rect(14, 60, 18 + text_width("APR 15, 1912") + 3, 71, "sky0")
    time_tag(cv, "<< 1911")
    return cv.a


TRANS = {"blueprint": 0.2, "night": 0.3, "deep": 0.0, "fix": 0.4, "today": 0.4, "lifeboats": 0.25}


def film_frame(T, boxes):
    for i, (name, s, d) in enumerate(SHOTS):
        if s <= T < s + d or i == len(SHOTS) - 1:
            t = min(T - s, d - 1e-6)
            a = shot_frame(name, t, boxes)
            td = TRANS.get(name, 0)
            if td and t < td and i > 0:
                pn, ps, pd = SHOTS[i - 1]
                a = dissolve(shot_frame(pn, pd - 1 / DRAW_FPS, []), a, ease(t / td))
            if name == SHOTS[-1][0]:
                end = d - LOOP_FRAMES / FPS
                if t >= end:
                    a = dissolve(a, shot_frame("hook", 0.0, []), (t - end) / (LOOP_FRAMES / FPS))
            return a, name


# ------------------------------------------------------------------ sound
def scratch(dur=0.1, seed=0):
    n = S.secs(dur)
    x = S.bp(S.noise(n, seed), 2500, 7500)
    e = np.sin(np.linspace(0, np.pi, n)) ** 0.7
    y = (x * e)[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * 0.5


def buzzer(dur=0.36):
    n = S.secs(dur)
    x = S.saw(98, n) + S.saw(103.5, n)
    x = S.sat(S.lp(x, 1800), 2.0) * S.env_adsr(n, 0.005, 0.05, 0.85, 0.06)
    y = x[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * 0.7


def ping(dur=1.4, f=1180):
    """Sonar: a pure tone, a fast attack and a long ringing decay."""
    n = S.secs(dur)
    tt = np.arange(n) / S.SR
    x = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 4.5) * np.minimum(1, tt / 0.004)
    x += 0.3 * np.sin(2 * np.pi * f * 2.01 * tt) * np.exp(-tt * 9)
    y = x[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * 0.6


def grind(dur=2.6, seed=400):
    """Ice on steel: band-passed noise with a rough amplitude flutter and a low scrape under it."""
    n = S.secs(dur)
    tt = np.arange(n) / S.SR
    x = S.bp(S.noise(n, seed), 300, 2600)
    flut = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 13 * tt + 3 * np.sin(2 * np.pi * 1.7 * tt)))
    x = x * flut + 0.6 * S.lp(S.saw(52 + 6 * np.sin(tt * 3), n) if False else S.saw(52, n), 400)
    env = np.minimum(1, tt / 0.05) * np.minimum(1, (dur - tt) / 0.6)
    y = S.sat(x * env, 1.5)[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * 0.7


def pour(dur, seed=410):
    """Water pouring: low-passed noise with a gurgle."""
    n = S.secs(dur)
    tt = np.arange(n) / S.SR
    x = S.lp(S.noise(n, seed), 1400) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * tt))
    env = np.minimum(1, tt / 0.15) * np.minimum(1, (dur - tt) / 0.3)
    y = (x * env)[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * 0.5


def note_seq(mix, t0, seq, fn, **kw):
    t = t0
    for m, l in seq:
        if m:
            mix.add("music", t, fn(m, l * BEAT / 2 * 0.92), **kw)
        t += l * BEAT / 2


def bar_groove(mix, T0, chords, kick_every=2, hats=False, arp_oct=24, gain=0, bright=3200, ex=1):
    q8, q16 = BEAT / 2, BEAT / 4
    for b, ch in enumerate(chords):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.9, 0.85), gain_db=-8 + gain)
        if kick_every and b % kick_every == 0:
            mix.add("music", tb, S.kick(), gain_db=-10 + gain)
        for s_ in range(4 if ex else 2):
            st = q16 if ex else q8
            mix.add("music", tb + s_ * st, S.arp(ch[s_ % 3] + arp_oct + 12 * (s_ == 3), st * 0.85, 0.25, bright),
                    gain_db=-12 + gain, pan=0.3 - 0.6 * (s_ % 2), verb=0.3)
        if hats:
            mix.add("music", tb + q8, S.hat(seed=b), gain_db=-14 + gain, pan=0.2)


Em, Cm_, G, D, Am, B, F_, E = [52, 55, 59], [48, 52, 55], [43, 47, 50], [50, 54, 57], [45, 48, 52], [47, 51, 54], [41, 45, 48], [52, 56, 59]


def score(mix):
    q8, q16 = BEAT / 2, BEAT / 4
    # hook: the dark pulse in E minor and the motif
    for b in range(4):
        tb = b * BEAT
        for e in range(2):
            mix.add("music", tb + e * q8, S.bass(28 + 12 * (e == 1 and b % 2), q8), gain_db=-7)
        if b % 2 == 0:
            mix.add("music", tb, S.kick(), gain_db=-9)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.arp(Em[s_ % 3] + 24 + 12 * (s_ == 3), q16 * 0.9, 0.25, 4000), gain_db=-12,
                    pan=0.3 - 0.6 * (s_ % 2), verb=0.25)
    mix.add("music", 0, S.pad([m + 12 for m in Em], 2.4), gain_db=-12, verb=0.3)
    note_seq(mix, 0, [(76, 2), (79, 1), (78, 1), (76, 2), (71, 2)], S.lead, gain_db=-10, verb=0.3)
    # blueprint: a drafting groove, G - C - Em - D, brightening
    T0 = START["blueprint"]
    bar_groove(mix, T0, [G, G, Cm_, Cm_, Em, Em, D, D, G, G], kick_every=2, hats=True, gain=-2, bright=3000)
    mix.add("music", T0, S.pad([m + 12 for m in G], 3.0, bright=1200), gain_db=-15, verb=0.3)
    mix.add("music", T0 + 3.0, S.pad([m + 12 for m in Em], 3.0, bright=1200), gain_db=-15, verb=0.3)
    note_seq(mix, T0 + 1.2, [(74, 2), (79, 2), (83, 3), (81, 1), (79, 4), (0, 2), (76, 2), (74, 2), (71, 4)], S.lead, gain_db=-13, verb=0.4)
    # night: hushed. A low held E, a pad, a slow music-box arp.
    T0 = START["night"]
    mix.add("music", T0, S.pad([52, 59, 64, 67], 4.2, bright=900), gain_db=-12, verb=0.5)
    mix.add("music", T0, S.bass(28, 4.0, 1.0), gain_db=-12)
    for k, m in enumerate([88, 83, 79, 76, 79, 83, 88, 91, 86, 83, 79, 74, 71, 74]):
        mix.add("music", T0 + k * q8, S.arp(m, q8 * 0.6, 0.5, 2400), gain_db=-17, pan=0.4 - 0.8 * (k % 2), verb=0.6)
    mix.add("music", START["strike"] - 0.6, S.riser(0.6, seed=401), gain_db=-12)
    # strike + rivets: driving 16ths in A minor, the bass climbing
    T0 = START["strike"]
    bar_groove(mix, T0 + 0.6, [Am, Am, F_, F_, Am], kick_every=1, gain=-1, bright=2600)
    T0 = START["rivets"]
    bar_groove(mix, T0, [Am, Am, F_, F_, D, D, E], kick_every=1, hats=True, gain=0, bright=3400)
    mix.add("music", T0, S.pad([m + 12 for m in Am], 4.2, bright=1000), gain_db=-15, verb=0.3)
    # myth: tick, stop, then the build
    T0 = START["myth"]
    for b in (0, 1):
        tb = T0 + b * BEAT
        for e in range(2):
            mix.add("music", tb + e * q8, S.bass(40, q8 * 0.7, 0.7), gain_db=-9)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.hat(seed=60 + b * 4 + s_), gain_db=-15 - 3 * (s_ % 2))
    bar_groove(mix, T0 + 3 * BEAT, [Em, Em, Cm_, D], kick_every=1, gain=0, bright=3000)
    # flood: the long build. E minor ostinato, rising every two bars, the drums filling in.
    T0 = START["flood"]
    prog = [Em, Em, Cm_, Cm_, Am, Am, B, B, Em, Em, Cm_, Cm_, Am, Am]
    for b, ch in enumerate(prog):
        tb = T0 + b * BEAT
        g = -12 + min(6, b * 0.5)
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.9, 0.85), gain_db=-8)
        mix.add("music", tb, S.kick(), gain_db=-11 + min(3, b * 0.25))
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.arp(ch[s_ % 3] + 24 + 12 * (b >= 8 and s_ == 3), q16 * 0.85, 0.25, 2600 + 120 * b),
                    gain_db=g, pan=0.3 - 0.6 * (s_ % 2), verb=0.3)
        if b >= 4:
            mix.add("music", tb + q8, S.snare() if b % 2 else S.hat(seed=b), gain_db=-15)
    for i in range(0, 14, 4):
        mix.add("music", T0 + i * BEAT, S.pad([m + 12 for m in prog[i]], 4 * BEAT + 0.2), gain_db=-14, verb=0.4)
    note_seq(mix, T0 + 4.8, [(76, 2), (79, 2), (83, 4), (81, 2), (79, 2)], S.lead, gain_db=-12, verb=0.35)
    # lifeboats: sad and plain. Am - F - C - G, one note per beat.
    T0 = START["lifeboats"]
    for b, ch in enumerate([Am, Am, F_, F_, Cm_, Cm_, G, G]):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.95, 0.9), gain_db=-9)
        for e in range(2):
            mix.add("music", tb + e * q8, S.arp(ch[(b + e) % 3] + 24, q8 * 0.7, 0.5, 2200), gain_db=-14, pan=0.25 - 0.5 * e, verb=0.4)
    mix.add("music", T0, S.pad([57, 60, 64], 2.4, bright=900), gain_db=-13, verb=0.5)
    mix.add("music", T0 + 2.4, S.pad([55, 60, 64], 2.4, bright=900), gain_db=-13, verb=0.5)
    note_seq(mix, T0 + 0.6, [(76, 3), (74, 1), (72, 4), (71, 2), (72, 2), (74, 4)], S.lead, gain_db=-12, verb=0.45)
    # break: drums out, a pounding low pulse to the crack, then nothing but one high note
    T0 = START["break"]
    for b in range(int(X.BR_T / BEAT)):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.kick(), gain_db=-8)
        mix.add("music", tb, S.bass(28, BEAT * 0.9, 0.9), gain_db=-7)
    mix.add("music", T0, S.pad([40, 47, 52, 55], 2.0, bright=700), gain_db=-12, verb=0.4)
    mix.add("music", T0 + X.BR_T + 0.8, S.pad([52, 55, 59, 64], 3.6, bright=700), gain_db=-15, verb=0.6)
    mix.add("music", T0 + 4.8, S.lead(88, 1.6, 0.5, 2400), gain_db=-17, verb=0.8)
    # deep: a dark held drone, sonar pings carry it
    T0 = START["deep"]
    mix.add("music", T0, S.pad([40, 47, 52], 4.2, bright=600), gain_db=-11, verb=0.6)
    mix.add("music", T0, S.bass(28, 4.0, 1.0), gain_db=-12)
    # fix: the turn to E major - bright arps and the motif answered upward
    T0 = START["fix"]
    bar_groove(mix, T0, [E, E, [45, 49, 52], [45, 49, 52], B, B, E, E, [45, 49, 52]], kick_every=2, hats=True, gain=0, bright=5000)
    mix.add("music", T0, S.pad([64, 68, 71], 5.4), gain_db=-11, verb=0.4)
    note_seq(mix, T0 + 0.6, [(76, 1), (80, 1), (83, 2), (81, 1), (80, 1), (83, 3), (80, 1), (78, 2), (76, 4)], S.lead, gain_db=-9, verb=0.35)
    # today: under water - soft, low-passed, then the riser into the loop
    T0 = START["today"]
    mix.add("music", T0, S.pad([52, 56, 59, 64], 4.6, bright=800), gain_db=-11, verb=0.6)
    mix.add("music", T0, S.bass(28, 4.2, 1.0), gain_db=-11)
    for b in range(7):
        for e in range(2):
            m = [64, 68, 71, 76][(b * 2 + e) % 4]
            mix.add("music", T0 + b * BEAT + e * q8, S.arp(m + 12, q8 * 0.8, 0.5, 1400), gain_db=-14, pan=0.3 - 0.6 * e, verb=0.6)
    mix.add("music", DUR - 0.75, S.riser(0.75, seed=37), gain_db=-6)
    mix.add("sfx", DUR - 0.5, S.zoom_whoosh(0.5, True, 238), gain_db=-8)


def sfx(mix, ev):
    def hit(name, t, x, **kw):
        ev.append((name, t)); mix.add("sfx", t, x, **kw)
    # hook: the hull groaning on the beats
    for k in range(4):
        hit("groan", k * BEAT * 1.0 + 0.02, S.groan(0.55, 31 + k % 2, -1.0, 0.8, seed=500 + k), gain_db=-7, verb=0.3, duck=0.5)
    hit("rewind", START["rewind"], S.rewind_fx(0.6), gain_db=-8)
    # blueprint: a pencil stroke per bulkhead, the hatch fill, a warning blip on the E-deck line
    T0 = START["blueprint"]
    for k in range(15):
        mix.add("sfx", T0 + 0.4 + k * 0.1, scratch(0.08, seed=510 + k), gain_db=-16, pan=0.4 - 0.8 * (k % 2))
    hit("fill", T0 + 2.1, pour(0.6, 515), gain_db=-16)
    for k in range(3):
        mix.add("sfx", T0 + 3.3 + k * 0.2, S.pop(81, 69, 0.1), gain_db=-12)
    ev.append(("warn", T0 + 3.3))
    # night: still water lapping
    for k in range(5):
        mix.add("sfx", START["night"] + 0.4 + k * 0.8, S.splash(0.15, 0.6, seed=520 + k), gain_db=-24, pan=0.3 - 0.15 * k)
    # strike: the bump, the long grind, creaks
    T0 = START["strike"]
    hit("impact", T0 + 0.35, S.thump(0.5, 100, 36), gain_db=-3, duck=1.0)
    mix.add("sfx", T0 + 0.35, S.kick(0.35, 120, 40), gain_db=-6)
    hit("grind", T0 + 0.35, grind(2.6), gain_db=-9, duck=0.6)
    for k in range(3):
        mix.add("sfx", T0 + 0.9 + k * 0.6, S.creak(0.5, 40 + k * 2, seed=530 + k), gain_db=-13, verb=0.2)
    # rivets: one snap per head, the seam opening, water rushing in
    T0 = START["rivets"]
    mix.add("sfx", T0, grind(1.6, seed=540), gain_db=-14)
    for i, tp in enumerate(X.POP_T):
        hit("snap" if i == 0 else "snap_n", T0 + tp, S.snap(i % 3, seed=550 + i), gain_db=-8 + (i == 0) * 2, verb=0.15, duck=0.3)
        mix.add("sfx", T0 + tp, S.clank(i % 3, seed=560 + i), gain_db=-17, pan=0.3)
    mix.add("sfx", T0 + X.POP_T[2], pour(3.0, 570), gain_db=-11)
    hit("pop", T0 + 1.6, S.pop(64, 88), gain_db=-11, verb=0.2)
    # myth: header, claim, buzzer, the answer
    T0 = START["myth"]
    hit("pop", T0 + 0.1, S.pop(64, 83), gain_db=-10, verb=0.2)
    for i, ch in enumerate("A GIANT GASH"):
        if ch != " ":
            mix.add("sfx", T0 + 0.2 + i * 0.06, S.blip([64, 67, 71][i % 3] + 24), gain_db=-15, verb=0.1)
    hit("buzzer", T0 + 1.2, buzzer(), gain_db=-8, duck=1.0)
    hit("answer", T0 + 1.8, S.thump(0.35, 120, 45), gain_db=-6, duck=0.8)
    mix.add("sfx", T0 + 1.8, S.pop(71, 95, 0.12), gain_db=-9, verb=0.3)
    for k in range(6):
        mix.add("sfx", T0 + 1.8 + 0.1 * k, S.blip(88 + k), gain_db=-17)
    for i, ch in enumerate("ABOUT 12 SQ FT IN ALL"):
        if ch != " ":
            mix.add("sfx", T0 + 2.2 + i * 0.05, S.blip([64, 67, 71][i % 3] + 24), gain_db=-16, verb=0.1)
    # flood: water rushing, a pour each time a wall is overtopped, the hull complaining
    T0 = START["flood"]
    mix.add("sfx", T0, pour(2.4, 580), gain_db=-12)
    f = X._flood_sim()
    for i in range(X.FL_OPEN, 16):
        nz = np.nonzero(f[:, i] > 0)[0]
        if len(nz):
            ts = nz[0] / 30
            hit("spill", T0 + ts, S.splash(0.3, 0.8, seed=590 + i), gain_db=-11, verb=0.3)
            mix.add("sfx", T0 + ts, pour(1.2, 600 + i), gain_db=-14)
    for k in range(5):
        mix.add("sfx", T0 + 1.0 + k * 1.5, S.groan(0.7, 30 + k % 3, -1.2, 0.5 + 0.1 * k, seed=610 + k), gain_db=-14 + k, verb=0.3)
    # lifeboats: davit creaks, a tick per row of people, the red reveal
    T0 = START["lifeboats"]
    for k in range(4):
        mix.add("sfx", T0 + 0.4 + k * 0.7, S.creak(0.45, 46 + k % 2 * 3, seed=620 + k), gain_db=-16, verb=0.2)
    for r in range(X.ROWS):
        mix.add("sfx", T0 + 0.6 + r * 0.06, S.blip(76 + r), gain_db=-19)
    hit("seats", T0 + 1.8, S.pop(72, 84), gain_db=-12)
    hit("red", T0 + 2.4, S.thump(0.4, 80, 40), gain_db=-8, duck=0.6)
    # break: groans building, the crack, the plunge, then the sea
    T0 = START["break"]
    for k in range(3):
        mix.add("sfx", T0 + k * BEAT, S.groan(0.6, 30 + k, -1.5, 0.6 + 0.2 * k, seed=630 + k), gain_db=-10 + 2 * k, verb=0.3)
    hit("crack", T0 + X.BR_T, S.boom(1.0, 2.2), gain_db=-3, duck=1.0)
    mix.add("sfx", T0 + X.BR_T, S.tear(1.6, seed=640), gain_db=-7)
    mix.add("sfx", T0 + X.BR_T + 1.4, S.rumble(2.0, seed=641), gain_db=-10)
    hit("plunge", T0 + 3.9, S.splash(0.9, 1.8, seed=642), gain_db=-8, verb=0.4)
    mix.add("sfx", T0 + 4.2, S.bubbles(2.0, seed=643), gain_db=-14)
    # deep: the dive, sonar pings
    T0 = START["deep"]
    mix.add("sfx", T0, S.whoosh(1.0, 1200, 300, seed=650), gain_db=-12)
    for k in range(3):
        hit("ping", T0 + 1.0 + k * 1.2, ping(), gain_db=-11, verb=0.6)
    mix.add("sfx", T0 + 0.2, S.bubbles(1.2, seed=651), gain_db=-16)
    # fix: the paper slides in, a tick for each rule
    T0 = START["fix"]
    mix.add("sfx", T0 + 0.1, S.whoosh(0.35, 900, 3000, seed=660), gain_db=-13)
    for k, t0 in enumerate(X.RULE_T):
        mix.add("sfx", T0 + t0, S.pop(76, 88), gain_db=-13)
        for tt, i in [(T0 + t0 + i * 0.04, i) for i, ch in enumerate(X.RULES[k]) if ch != " "]:
            mix.add("sfx", tt, S.blip([64, 68, 71][i % 3] + 24), gain_db=-18)
        hit("tick", T0 + t0 + 0.5, S.pop(83, 95, 0.08), gain_db=-9, verb=0.2)
    # today: bubbles
    for k in range(3):
        mix.add("sfx", START["today"] + 0.3 + k * 1.3, S.bubbles(1.0, seed=670 + k), gain_db=-16, pan=0.4 - 0.4 * k)
    # cuts: a soft whoosh into the close-ups, a tick on each time tag
    for name in ("strike", "rivets", "flood", "deep"):
        mix.add("sfx", START[name] - 0.08, S.zoom_whoosh(0.4, True, 680 + len(name)), gain_db=-14)
    for name, s, d in SHOTS:
        if name not in ("hook", "rewind", "myth"):
            mix.add("sfx", s, S.tick_tag(), gain_db=-15)
    # pointer labels: a pop, then letter blips in the key of the moment
    key = {"blueprint": [67, 71, 74], "night": [64, 67, 71], "strike": [69, 72, 76], "rivets": [69, 72, 76], "flood": [64, 67, 71],
           "lifeboats": [69, 72, 76], "break": [64, 67, 71], "deep": [64, 67, 71], "fix": [64, 68, 71], "today": [64, 68, 71]}
    for sh, t0, t1, s, al, y, k_ in LABELS:
        if t0 < 0:
            continue
        ch = key[sh]
        T = START[sh] + t0
        hit("label", T, S.pop(ch[0] + 12, ch[0] + 31), gain_db=-10, verb=0.2)
        for tt, i in letters(T, s):
            mix.add("sfx", tt, S.blip(ch[i % 3] + 24), gain_db=-14 - (i % 2) * 2, verb=0.1)


def sea_curve():
    keys = [(0, 0.6), (2.4, 0.6), (2.6, 0.05), (START["night"] - 0.1, 0.05), (START["night"], 0.3), (START["rivets"], 0.3),
            (START["rivets"] + 0.1, 0.1), (START["flood"], 0.1), (START["flood"] + 0.2, 0.35), (START["break"] + 4.0, 0.4),
            (START["break"] + 4.6, 0.22), (START["deep"], 0.05), (DUR - 0.55, 0.05), (DUR, 0.6)]
    t = np.arange(S.secs(DUR)) / S.SR
    return np.interp(t, [k[0] for k in keys], [k[1] for k in keys])


def soundtrack(path):
    ev = []
    mix = S.Mix(DUR)
    mix.add("amb", 0, S.wind_bed(DUR, sea_curve(), seed=23), gain_db=-6)
    score(mix)
    sfx(mix, ev)
    n = S.secs(DUR)
    x = mix.render(duck_db=4.0)[:n]
    x = S.shelf(x, 3500, 2.0, high=True)
    x = S.peak_eq(x, 1600, 2.0, 0.7)
    x = S.peak_eq(x, 200, 3.0, 0.8)                     # body: the low-mids sat 4 dB under the reference
    F = S.secs(0.03)
    x[:F] *= np.linspace(0, 1, F)[:, None]
    I, tp, lra = S.master(x, path, ceiling=-2.2)
    return ev, (I, tp, lra)


# ------------------------------------------------------------------ render
def render():
    from PIL import Image
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, "titanic_short.wav")
    ev, (I, tp, lra) = soundtrack(wav)
    print(f"soundtrack: {I:.1f} LUFS, TP {tp:.1f} dBTP, LRA {lra:.1f}")
    mp4 = os.path.join(OUT, "titanic_short.mp4")
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W*4}x{H*4}", "-r", str(FPS),
                           "-i", "-", "-i", wav, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    boxes, last, img = [], None, None
    n = int(round(DUR * FPS))
    for f in range(n):
        T = f / FPS
        Td = math.floor(T * DRAW_FPS) / DRAW_FPS
        if T >= DUR - LOOP_FRAMES / FPS:
            Td = T
        if Td != last:
            a, name = film_frame(Td, boxes)
            assert a.max() < len(RGB)
            img = RGB[a].repeat(4, 0).repeat(4, 1)
            last = Td
        ff.stdin.write(img.tobytes())
        if f == 0:
            Image.fromarray(img).save(os.path.join(OUT, "frame0.png"))
    ff.stdin.close(); ff.wait()
    Image.fromarray(RGB[shot_frame("hook", 1.2, [])].repeat(4, 0).repeat(4, 1)).save(os.path.join(OUT, "cover.png"))
    json.dump({"fps": FPS, "dur": DUR, "boxes": boxes, "events": ev, "palette_ok": True,
               "shots": [(n_, s, d) for n_, s, d in SHOTS]}, open(os.path.join(OUT, "titanic_short.json"), "w"))
    print("wrote", mp4)


def contact(path, times):
    from PIL import Image
    ims = []
    for T in times:
        a, _ = film_frame(T, [])
        ims.append(RGB[a])
    rows = [np.hstack(ims[i:i + 6]) for i in range(0, len(ims), 6)]
    w = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows]
    Image.fromarray(np.vstack(rows)).save(path)


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "sheet":
        contact(sys.argv[2], [s + d - 0.35 for n, s, d in SHOTS] + [START["flood"] + 4.5, START["break"] + 3.0, START["strike"] + 1.5, START["blueprint"] + 4.8, START["rivets"] + 1.0])
    else:
        render()
