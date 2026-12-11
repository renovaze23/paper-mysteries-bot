# Builds timeline.json: each narration line placed on the clock with breathing room between them, the walks the figures
# make (shared by the picture, for their legs, and the sound, for their footsteps), and the story's events (the model's
# fronts opening and closing, doors, blows, lights), so that picture and sound read every instant from one place.
# Some pauses are not fixed but follow the action: after "a new maid arrived" the story waits for her to reach the door,
# go in and for the model to open; after "lured into the barn" it waits until the last of them has gone behind the hay.
import json, math, os
here = os.path.dirname(os.path.abspath(__file__))
W = {r['id']: r for r in json.load(open(os.path.join(here, 'voice/words.json')))}
START = 2.6
GAP = {'l1': 1.6, 'l2': 1.2, 'l3': .8, 'l4': 4.4, 'l5': 2.2, 'l6': 2.6, 'l9': 3.0, 'l10': 2.6, 'l11': 1.4, 'l12': 3.6, 'l13': 1.8, 'l14': 2.8}
STRIDE = .62   # one step, in model units
def walk(who, t0, pts, speed, prints=True):
    d = sum(math.dist(a, b) for a, b in zip(pts, pts[1:])); t1 = t0 + d / speed
    return {'who': who, 't0': round(t0, 3), 't1': round(t1, 3), 'pts': pts, 'speed': speed, 'stride': STRIDE, 'prints': prints,
            'steps': [round(t0 + k * STRIDE / speed, 3) for k in range(int(d / STRIDE) + 1)]}

t, lines, L, E, walks = START, [], {}, {}, []
def place(lid):
    global t
    r = W[lid]; s0, s1 = r['speech0'], r['speech1']; off = t - s0
    l = {'id': lid, 'text': r['text'], 'wav': f"voice/{lid}.wav", 'offset': round(off, 3), 't0': round(t, 3), 't1': round(t + s1 - s0, 3),
         'words': [{'w': w['w'], 't0': round(w['t0'] + off, 3), 't1': round(w['t1'] + off, 3)} for w in r['words']]}
    lines.append(l); L[lid] = l; t = l['t1'] + GAP.get(lid, 0); return l
word = lambda lid, w: next(x['t0'] for x in L[lid]['words'] if x['w'].lower().startswith(w))

for lid in ['l1', 'l2', 'l3', 'l4']: place(lid)
walks.append(walk('andreas', L['l3']['t0'] - 1.2, [[-1.6, 9.0], [-7.0, 11.0]], 1.0))
E['houseOpen1'] = [L['l4']['t1'] + 2.3, L['l4']['t1'] + 3.9]          # back at the house, its front folds down: the rooms inside
for lid in ['l5', 'l6']: place(lid)
E['atticSteps'] = [L['l6']['t1'] - .3, L['l6']['t1'] + 2.3]           # thumps overhead, a shadow crossing the attic window
E['houseClose1'] = [L['l6']['t1'] + .3, L['l6']['t1'] + 1.9]
place('l7')
maid = walk('maria', L['l7']['t0'] - 1.0, [[-3.4, 15.8], [-2.1, 9.9]], 1.1)
maid_in = walk('maria_in', maid['t1'] + .2, [[-2.1, 9.9], [-1.18, 7.04]], 1.0)
walks += [maid, maid_in]
E['maidDoor'] = [maid_in['t0'] - .5, maid_in['t1'] + .5]               # the front door opens for the maid and shuts behind her
E['nightOpen'] = [maid_in['t1'] + .6, maid_in['t1'] + 2.2]             # that night: house and barn fronts both fold down
t = E['nightOpen'][1] + .5; place('l8')
# the family, one at a time, from the living room through the door into the barn, past the cows, behind the hay
HAY = [12.0, 1.5]
lure = [walk('andreas_barn', L['l8']['t0'] + .5, [[2.6, 4.7], [4.0, 4.6], [7.2, 4.5], [10.6, 3.9], HAY], 1.6, False),
        walk('cazilia_barn', L['l8']['t0'] + 3.3, [[1.5, 4.2], [4.0, 4.6], [7.2, 4.5], [10.6, 3.9], [HAY[0] - .4, HAY[1]]], 1.6, False),
        walk('viktoria_barn', L['l8']['t0'] + 6.1, [[3.1, 5.3], [4.0, 4.6], [7.2, 4.5], [10.6, 3.9], [HAY[0] + .4, HAY[1]]], 1.6, False)]
walks += lure
E['blows'] = [[round(w['t1'] + .3, 3), round(w['t1'] + .85, 3)] for w in lure]   # behind the hay: two blows each, and the fall
E['lightsOut'] = E['blows'][-1][1] + .6                                 # the living-room lamp, then the house windows, go out
t = E['blows'][-1][1] + 1.6; place('l9')
place('l10')
E['maidKilled'] = word('l10', 'killed')                                # the maid's candle goes out; a blow in the dark
for lid in ['l11', 'l12']: place(lid)
E['strangerIn'] = L['l11']['t0'] + 1.0                                  # someone by the cows (placed while we look at the stove)
E['allClose'] = [L['l12']['t1'] + 1.4, L['l12']['t1'] + 3.0]            # the model shuts up for the morning
E['dawn'] = [L['l12']['t1'] + 1.8, L['l12']['t1'] + 4.4]               # night to the grey light of 4 April
place('l13')
E['barnDoor'] = word('l13', 'broke')                                   # the neighbours force the barn door
E['houseOpen2'] = [L['l13']['t1'] + .3, L['l13']['t1'] + 1.9]         # the house opens once more: their money, untouched
for lid in ['l14', 'l15']: place(lid)
dur = round(L['l15']['t1'] + 3.8, 2)
r3 = lambda v: round(v, 3) if isinstance(v, float) else [r3(x) for x in v] if isinstance(v, list) else v
E = {k: r3(v) for k, v in E.items()}
json.dump({'dur': dur, 'ev': E, 'lines': lines, 'walks': walks}, open(os.path.join(here, 'timeline.json'), 'w'), indent=1)
for l in lines: print(f"{l['id']:4} {l['t0']:6.2f} {l['t1']:6.2f}  {l['text'][:60]}")
for w in walks: print(f"{w['who']:14} {w['t0']:6.2f} {w['t1']:6.2f} {len(w['steps'])} steps")
for k, v in E.items(): print(f"{k:12} {v}")
print('dur', dur)
