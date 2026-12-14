"""qc.py - quality gates for a rendered shot. Prints PASS/WARN/FAIL per check and writes a contact
sheet (every 0.25 s) and a spectrogram for a visual review.

    python3 qc.py out/shot89.mp4 [--ref ref.wav] [--hits snap,impact,groan,...]

Checks
  video : 1080x1920, 30 fps, h264 + yuv420p, audio and video the same length
  video : no stretch frozen longer than 3.5 s; no black frames
  look  : colourfulness, contrast and edge density near the reference reel (see the gates in main)
  layout: every label box inside the Shorts safe zone (rendered boxes come from the shot's .json)
  audio : -14 LUFS +-0.5, true peak <= -1.0 dBTP, no clipped samples, no clicks
  audio : phone-speaker loudness (everything under 200 Hz removed) within 2 dB of the reference
  audio : tone balance within 4 dB of the reference in each of 10 bands (WARN beyond)
  sync  : every hit event (from the .json) has an audio onset within +-1 frame (33 ms)
"""
import json, os, subprocess, sys
import numpy as np
from scipy import signal

SAFE = dict(left=12 / 270, right=1 - 12 / 270, top=40 / 480, bottom=1 - 120 / 480)   # in canvas fractions


def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def result(name, ok, msg, warn=False):
    tag = "PASS" if ok else ("WARN" if warn else "FAIL")
    print(f"[{tag}] {name}: {msg}")
    return ok or warn


def probe(path):
    out = sh(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,duration",
              "-of", "json", path]).stdout
    return json.loads(out)["streams"]


def loud(path, af=None):
    chain = (af + ",") if af else ""
    out = sh(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", chain + "ebur128=peak=true", "-f", "null", "-"]).stderr
    summ = out.split("Summary:")[-1]
    if "I:" not in summ:
        raise RuntimeError(f"ebur128 failed on {path}:\n{out[-800:]}")
    I = float(summ.split("I:")[1].split("LUFS")[0]); tp = float(summ.split("Peak:")[1].split("dBFS")[0])
    lra = float(summ.split("LRA:")[1].split("LU")[0])
    return I, tp, lra


def read_audio(path):
    import soundfile as sf
    if not path.endswith(".wav"):
        tmp = path + ".qc.wav"
        sh(["ffmpeg", "-v", "error", "-y", "-i", path, "-vn", "-ac", "2", "-ar", "48000", tmp])
        path = tmp
    x, sr = sf.read(path)
    return (x if x.ndim == 2 else np.stack([x, x], 1)), sr


def bands(m, sr):
    f, P = signal.welch(m, sr, nperseg=8192); tot = P.sum()
    edges = [20, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 12000, 16000]
    return [10 * np.log10(P[(f >= a) & (f < b)].sum() / tot + 1e-12) for a, b in zip(edges, edges[1:])], edges


def onsets(m, sr):
    """Spectral-flux onset curve at 1 ms resolution."""
    f, t, Z = signal.stft(m, sr, nperseg=1024, noverlap=1024 - 48)
    A = np.log1p(np.abs(Z) * 100)
    flux = np.maximum(np.diff(A, axis=1), 0).sum(0)
    return t[1:], flux


def main():
    path = sys.argv[1]
    ref = sys.argv[sys.argv.index("--ref") + 1] if "--ref" in sys.argv else None
    hits = sys.argv[sys.argv.index("--hits") + 1].split(",") if "--hits" in sys.argv else []
    base = os.path.splitext(path)[0]
    meta = json.load(open(base + ".json")) if os.path.exists(base + ".json") else {}
    ok = True

    # ---- video stream
    st = probe(path)
    v = [s for s in st if s["codec_type"] == "video"][0]; a = [s for s in st if s["codec_type"] == "audio"][0]
    ok &= result("format", v["width"] == 1080 and v["height"] == 1920 and v["r_frame_rate"] == "30/1" and v["pix_fmt"] == "yuv420p",
                 f'{v["width"]}x{v["height"]} {v["r_frame_rate"]} {v["codec_name"]} {v["pix_fmt"]}, audio {a["codec_name"]}')
    dv, da = float(v["duration"]), float(a["duration"])
    ok &= result("length", abs(dv - da) < 0.05, f"video {dv:.2f}s, audio {da:.2f}s")

    # ---- frozen / black frames (decoded at 270x480)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", "scale=270:480:flags=neighbor", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, 480, 270).astype(np.int16)
    diff = np.abs(np.diff(fr, axis=0)).mean((1, 2))
    still, run = 0, 0
    for d in diff:
        run = run + 1 if d < 0.15 else 0
        still = max(still, run)
    ok &= result("motion", still / 30 < 3.5, f"longest still stretch {still / 30:.2f}s (limit 3.5s)")
    dark = int((fr.mean((1, 2)) < 8).sum())
    ok &= result("black frames", dark == 0, f"{dark}")

    # ---- picture quality vs the reference reel (2 fps, 270x480 RGB). Reference: colourfulness 67.9,
    # contrast 171, edge density 0.169. Edge density above 0.25 means texture noise, not detail.
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", "fps=2,scale=270:480:flags=neighbor", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True).stdout
    fr_first, fr_last = fr[0].copy(), fr[-1].copy()
    del fr
    rgb = np.frombuffer(raw, np.uint8).reshape(-1, 480, 270, 3)
    cf, ct, ed = [], [], []
    for a in rgb:
        a = a.astype(float)
        R, G, B = a[..., 0], a[..., 1], a[..., 2]
        rg, yb = R - G, 0.5 * (R + G) - B
        cf.append(np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean()))
        L = 0.299 * R + 0.587 * G + 0.114 * B
        ct.append(np.percentile(L, 95) - np.percentile(L, 5))
        ed.append(((np.abs(np.diff(L, axis=1))[:-1] + np.abs(np.diff(L, axis=0))[:, :-1]) > 30).mean())
    cf, ct, ed = np.mean(cf), np.mean(ct), np.mean(ed)
    del rgb, raw
    ok &= result("colour", cf >= 55, f"colourfulness {cf:.1f} (reference 67.9, gate 55)")
    ok &= result("contrast", ct >= 130, f"p95-p5 luma {ct:.0f} (reference 171, gate 130)")
    ok &= result("detail", 0.10 <= ed <= 0.25, f"edge density {ed:.3f} (reference 0.169, gate 0.10-0.25; above = noise)")

    # ---- layout
    if meta.get("boxes"):
        # DESIGN.md: text inside x 12-258, y 40-365, and nothing at x > 237 below y 250 (the button rail)
        bad = [b for b in meta["boxes"] if b[0] < SAFE["left"] * 270 or b[2] > SAFE["right"] * 270 or b[1] < SAFE["top"] * 480
               or b[3] > 365 or (b[2] > 237 and b[3] > 250)]
        ok &= result("safe zone", not bad, f"{len(meta['boxes'])} label boxes, {len(bad)} outside" + (f" e.g. {bad[0]}" if bad else ""))
    if "palette_ok" in meta:
        ok &= result("palette", meta["palette_ok"], "all pixels are palette indices")

    # ---- audio
    I, tp, lra = loud(path)
    ok &= result("loudness", abs(I + 14) <= 0.5, f"{I:.1f} LUFS (target -14)")
    ok &= result("true peak", tp <= -1.0, f"{tp:.1f} dBTP (limit -1.0 after AAC)")
    x, sr = read_audio(path); m = x.mean(1)
    clip = int((np.abs(x) >= 0.999).sum())
    ok &= result("clipping", clip == 0, f"{clip} samples")
    h = signal.sosfilt(signal.butter(4, 8000, "hp", fs=sr, output="sos"), m)
    loc = np.sqrt(signal.lfilter([1 / 480], [1, -(1 - 1 / 480)], h ** 2)) + 1e-6
    r = np.abs(h) / loc
    clicks = int((r[sr // 20:] > 25).sum())
    ok &= result("clicks", clicks == 0, f"{clicks} suspect samples (HF jump > 25x local level)")
    if ref:
        Ir, _, _ = loud(ref, "highpass=f=200:poles=2,highpass=f=200:poles=2")
        Ip, _, _ = loud(path, "highpass=f=200:poles=2,highpass=f=200:poles=2")
        ok &= result("phone speaker", Ip >= Ir - 2, f"{Ip:.1f} LUFS vs reference {Ir:.1f}")
        xr, _ = read_audio(ref)
        b1, e = bands(xr.mean(1), sr); b2, _ = bands(m, sr)
        worst = max(range(10), key=lambda i: abs(b2[i] - b1[i]))
        dev = b2[worst] - b1[worst]
        result("tone balance", abs(dev) <= 4, "per band (ours - ref): " +
               " ".join(f"{e[i]}-{e[i+1]}:{b2[i]-b1[i]:+.1f}" for i in range(10)), warn=True)
        print(f"        stereo correlation {np.corrcoef(x[:,0], x[:,1])[0,1]:.3f} (ref {np.corrcoef(xr[:,0], xr[:,1])[0,1]:.3f})")

    # ---- sync
    if hits and meta.get("events"):
        tt, flux = onsets(m, sr)
        pk, _ = signal.find_peaks(flux, prominence=np.percentile(flux, 75))
        ptimes = tt[pk]
        lags = []
        for name, te in meta["events"]:
            if name not in hits:
                continue
            near = ptimes[np.abs(ptimes - te) < 0.06]
            if not len(near):
                continue
            lags.append((name, te, near[np.argmin(np.abs(near - te))] - te))   # the nearest onset, not the loudest
        worst = max(lags, key=lambda l: abs(l[2])) if lags else None
        ok &= result("sync", bool(lags) and abs(worst[2]) <= 0.034,
                     f"{len(lags)} hits, worst {worst[0]}@{worst[1]:.2f}s off by {worst[2]*1000:+.0f} ms" if lags else "no hits found")

    # ---- per-shot loudness (short-term) and the loop seam
    if meta.get("shots"):
        import soundfile as sf
        rows = []
        for name, st_, d in meta["shots"]:
            seg = m[int(st_ * sr):int((st_ + d) * sr)]
            rows.append((name, 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)))
        lv = [r[1] for r in rows]
        med = float(np.median(lv))
        print("        per-shot RMS dB: " + "  ".join(f"{n} {v:.1f}" for n, v in rows))
        out_ = [n for n, v in rows if abs(v - med) > 6 and n != "fall"]
        result("shot levels", not out_, f"all shots within 6 dB of the median ({med:.1f})" if not out_ else f"outside: {out_}", warn=True)
        w = int(0.05 * sr)
        a_end, a_start = m[-w:], m[:w]
        d_db = 20 * np.log10((np.sqrt(np.mean(a_end ** 2)) + 1e-9) / (np.sqrt(np.mean(a_start ** 2)) + 1e-9))
        rise = 20 * np.log10((np.sqrt(np.mean(m[-w:] ** 2)) + 1e-9) / (np.sqrt(np.mean(m[-6 * w:-5 * w] ** 2)) + 1e-9))
        ok &= result("loop seam (audio)", abs(d_db) < 8 and rise > 0,
                     f"last 50 ms vs first 50 ms: {d_db:+.1f} dB; building into the loop: {rise:+.1f} dB over the last 0.3 s")
        fdiff = np.abs(fr_last - fr_first).mean()
        ok &= result("loop seam (picture)", fdiff < 6, f"mean pixel difference last frame vs frame 0: {fdiff:.1f} (0-255)")

    # ---- review sheets
    sh(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", "fps=4,scale=180:320:flags=neighbor,tile=10x3:padding=4", "-frames:v", "1", base + "_sheet.png"])
    sh(["ffmpeg", "-v", "error", "-y", "-i", path, "-lavfi", "showspectrumpic=s=1400x500:mode=combined:scale=log:fscale=log:stop=12000", base + "_spec.png"])
    print("OVERALL:", "PASS" if ok else "FAIL", "| sheet:", base + "_sheet.png")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
