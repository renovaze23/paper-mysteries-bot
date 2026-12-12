# Sound for the teaser: the narration on the timeline over the effects and beds from sfx.py (ducked a little under the voice); normalised for YouTube (-14 LUFS).
#   python mix.py <video.mp4> <out.mp4>
import json, subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(here, 'timeline.json'))); D = TL['dur']
L = {l['id']: l for l in TL['lines']}
ins, f = [], []
for i, l in enumerate(TL['lines']):
    ins += ['-i', os.path.join(here, l['wav'])]; f.append(f"[{i}:a]adelay={int(max(0, l['offset']) * 1000)}:all=1,volume=1.0[v{i}]")
n = len(TL['lines'])
f.append(''.join(f'[v{i}]' for i in range(n)) + f"amix=inputs={n}:normalize=0,aecho=0.8:0.5:60:0.12,highpass=f=70,aformat=channel_layouts=stereo,apad=whole_dur={D}[voice]")
ins += ['-i', os.path.join(here, 'fx.wav')]; f.append(f"[{n}:a]volume=1.0[fx]")   # footsteps, attic, stove, music box (sfx.py)
f.append("[voice]asplit=2[vo][vk]")                                # the effects dip a little under the narration, so every word is clear
f.append("[fx][vk]sidechaincompress=threshold=0.03:ratio=3:attack=20:release=350:makeup=1[fxd]")
f.append(f"[vo][fxd]amix=inputs=2:normalize=0,atrim=0:{D},alimiter=limit=0.42:attack=2:release=60:level=false,loudnorm=I=-14:TP=-2.5:LRA=11[a]")
cmd = ['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-i', sys.argv[1], '-filter_complex', ';'.join(f), '-map', f'{n + 1}:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', sys.argv[2]]
subprocess.run(cmd, check=True); print('mixed', sys.argv[2])
