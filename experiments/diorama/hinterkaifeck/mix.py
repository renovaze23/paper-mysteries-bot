# Sound for the teaser: the narration on the timeline, a winter wind, a low drone, two low hits, the effects from sfx.py; normalised for YouTube (-14 LUFS).
#   python mix.py <video.mp4> <out.mp4>
import json, subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(here, 'timeline.json'))); D = TL['dur']
L = {l['id']: l for l in TL['lines']}
hit1 = L['l9']['t0'] - .1; hit2 = L['l12']['t0'] - .1   # 'None of them came back', 'The killer was still living there'
ins, f = [], []
for i, l in enumerate(TL['lines']):
    ins += ['-i', os.path.join(here, l['wav'])]; f.append(f"[{i}:a]adelay={int(max(0, l['offset']) * 1000)}:all=1,volume=1.0[v{i}]")
n = len(TL['lines'])
f.append(''.join(f'[v{i}]' for i in range(n)) + f"amix=inputs={n}:normalize=0,aecho=0.8:0.5:60:0.12,highpass=f=70,aformat=channel_layouts=stereo[voice]")
f.append(f"anoisesrc=color=brown:amplitude=0.6:duration={D}:seed=3,lowpass=f=520,highpass=f=50,volume='0.10+0.06*sin(2*PI*t/6.5)':eval=frame,afade=t=in:d=1.5,afade=t=out:st={D-2.5}:d=2.5[wind]")
f.append(f"sine=f=55:duration={D},volume=0.05[s1];sine=f=82.4:duration={D},volume=0.03[s2];[s1][s2]amix=inputs=2:normalize=0,tremolo=f=0.15:d=0.4,afade=t=in:d=4,afade=t=out:st={D-3}:d=3[drone]")
for k, t in enumerate([hit1, hit2]):
    f.append(f"sine=f=42:duration=2.2,volume='0.5*exp(-2.2*t)':eval=frame,adelay={int(t*1000)}:all=1,apad=whole_dur={D}[h{k}]")
ins += ['-i', os.path.join(here, 'fx.wav')]; f.append(f"[{n}:a]volume=1.0[fx]")   # footsteps, attic, stove, music box (sfx.py)
f.append(f"[voice][wind][drone][h0][h1][fx]amix=inputs=6:normalize=0,atrim=0:{D},alimiter=limit=0.42:attack=2:release=60:level=false,loudnorm=I=-14:TP=-2.5:LRA=11[a]")
cmd = ['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-i', sys.argv[1], '-filter_complex', ';'.join(f), '-map', f'{n + 1}:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', sys.argv[2]]
subprocess.run(cmd, check=True); print('mixed', sys.argv[2], 'hits at', round(hit1, 2), round(hit2, 2))
