# Builds timeline.json: each narration line placed on the clock with breathing room between them, and the walks the
# figures make (shared by the picture, for their legs, and the sound, for their footsteps).
import json, math, os
here = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(here, 'voice/words.json')))
START = 2.6
GAP = {'l1': 1.6, 'l2': 1.2, 'l3': .8, 'l4': 3.2, 'l5': 2.2, 'l6': 3.0, 'l7': 6.6, 'l8': 2.6, 'l9': 3.0, 'l10': 3.2}
t, lines = START, []
for r in W:
    s0, s1 = r['speech0'], r['speech1']; off = t - s0
    lines.append({'id': r['id'], 'text': r['text'], 'wav': f"voice/{r['id']}.wav", 'offset': round(off, 3), 't0': round(t, 3), 't1': round(t + s1 - s0, 3),
                  'words': [{'w': w['w'], 't0': round(w['t0'] + off, 3), 't1': round(w['t1'] + off, 3)} for w in r['words']]})
    t += (s1 - s0) + GAP.get(r['id'], 0)
L = {l['id']: l for l in lines}
dur = round(lines[-1]['t1'] + 3.6, 2)
STRIDE = .62   # one step, in model units
def walk(who, t0, a, b, speed):
    d = math.dist(a, b); t1 = t0 + d / speed
    return {'who': who, 't0': round(t0, 3), 't1': round(t1, 3), 'from': a, 'to': b, 'speed': speed, 'stride': STRIDE,
            'steps': [round(t0 + k * STRIDE / speed, 3) for k in range(int(d / STRIDE) + 1)]}
NIGHT = round(L['l7']['t1'] + 1.0, 3)
walks = [walk('andreas', L['l3']['t0'] - 1.2, [-1.6, 9.0], [-7.0, 11.0], 1.0),
         walk('maria', L['l7']['t0'] - 1.0, [-3.4, 15.8], [-2.1, 9.9], 1.1),
         # that night they go in, one after another, into the dark hallway (NIGHT: the door starts to open)
         walk('viktoria_in', NIGHT + .5, [1.0, 8.6], [-.82, 7.04], 1.0),
         walk('cazilia_in', NIGHT + .9, [-.2, 9.3], [-1.0, 7.04], 1.0),
         walk('maria_in', NIGHT + 1.3, [-2.1, 9.9], [-1.18, 7.04], 1.0),
         # days later: fresh prints from the house door to the barn, made by no one we can see
         walk('unseen', L['l9']['t0'] + .6, [-.2, 8.4], [9.6, 8.3], 1.5)]
json.dump({'dur': dur, 'night': NIGHT, 'lines': lines, 'walks': walks}, open(os.path.join(here, 'timeline.json'), 'w'), indent=1)
for l in lines: print(f"{l['id']:4} {l['t0']:6.2f} {l['t1']:6.2f}  {l['text'][:50]}")
for w in walks: print(w['who'], w['t0'], w['t1'], len(w['steps']), 'steps')
print('dur', dur)
