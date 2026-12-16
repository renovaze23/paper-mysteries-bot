"""Shorten long pauses inside each English narration line (keeps <= MAXGAP s), writes vo_en/Lxx_t.wav + .json."""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); VO = os.path.join(HERE, "vo_en")
MAXGAP = 0.45
for f in sorted(x for x in os.listdir(VO) if x.endswith(".json") and not x.endswith("_t.json")):
    d = json.load(open(os.path.join(VO, f))); w = d["words"]; lid = d["id"]
    segs = [[w[0]]]
    for a, b in zip(w, w[1:]):
        if b["s"] - a["e"] > MAXGAP: segs.append([b])
        else: segs[-1].append(b)
    parts = []; words = []; t = 0.0
    for k, sg in enumerate(segs):
        s0 = max(0.0, sg[0]["s"] - (0.06 if k == 0 else MAXGAP / 2)); e0 = min(d["dur"], sg[-1]["e"] + (0.12 if k == len(segs) - 1 else MAXGAP / 2))
        parts.append((s0, e0))
        for x in sg: words.append(dict(w=x["w"], s=t + x["s"] - s0, e=t + x["e"] - s0))
        t += e0 - s0
    flt = ";".join(f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS[p{i}]" for i, (a, b) in enumerate(parts))
    flt += ";" + "".join(f"[p{i}]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1[o]"
    out = os.path.join(VO, lid + "_t.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(VO, lid + ".mp3"), "-filter_complex", flt, "-map", "[o]",
                    "-ar", "44100", out], check=True)
    json.dump(dict(id=lid, text=d["text"], words=words, dur=t), open(os.path.join(VO, lid + "_t.json"), "w"), indent=1)
    print(lid, f"{d['dur']:.2f} -> {t:.2f}")
