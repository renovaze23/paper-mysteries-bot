# Builds timeline.json: each narration line placed on the clock with breathing room between them, the walks the figures
# make (shared by the picture, for their legs, and the sound, for their footsteps), and the story's events (the model's
# fronts opening and closing, doors, blows, lights), so that picture and sound read every instant from one place.
# Some pauses are not fixed but follow the action: after "a new maid arrived" the story waits for her to reach the door,
# go in and for the model to open; after "lured into the barn" it waits until the last of them has gone behind the hay.
import json, math, os
here = os.path.dirname(os.path.abspath(__file__))
W = {r['id']: r for r in json.load(open(os.path.join(here, 'voice/words.json')))}
START = 2.6
GAP = {'l1': .8, 'l2': .6, 'l3': .4, 'l11': .8, 'l12': 3.2, 'l13': 1.6, 'l14': 2.0}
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
E['trail'] = [L['l4']['t0'] - .2, L['l4']['t1'] + 3.4]                # the camera follows the prints from the trees all the way to the door
E['houseOpen1'] = [E['trail'][1] + .3, E['trail'][1] + 1.8]          # back at the house, its front folds down: the rooms inside
t = E['houseOpen1'][1] + .2; place('l5')
# the keys: she reaches for the hook, it is bare; she looks round; her daughter searches the kitchen table
walks.append(walk('viktoria_search', L['l5']['t0'] + .3, [[-3.0, 5.4], [-3.5, 4.75]], .9, False))
E['keySearch'] = [L['l5']['t0'] - .4, L['l5']['t1'] + 2.2]
t = E['keySearch'][1]; place('l6')
E['atticSteps'] = [L['l6']['t1'] + .1, L['l6']['t1'] + 4.6]           # we hold on the attic window: slow steps overhead, a shadow crossing
E['houseClose1'] = [L['l6']['t1'] + .3, L['l6']['t1'] + 1.9]
t = E['atticSteps'][1] + .6; place('l7')
maid = walk('maria', L['l7']['t0'] - .9, [[-3.4, 15.8], [-2.1, 9.9]], 1.3)
maid_in = walk('maria_in', maid['t1'] + .1, [[-2.1, 9.9], [-1.18, 7.04]], 1.2)
walks += [maid, maid_in]
E['maidDoor'] = [maid_in['t0'] - .5, maid_in['t1'] + .5]               # the front door opens for the maid and shuts behind her
E['nightOpen'] = [maid_in['t1'] + .6, maid_in['t1'] + 2.2]             # that night: house and barn fronts both fold down
t = E['nightOpen'][1] + .5; place('l8')
# the barn, one at a time (the police found them killed with a mattock, dragged together and covered with hay); each named
# as it comes. Andreas goes in with his lantern; the killer steps out of the dark, strikes, strikes again, drags him to the hay.
# Cazilia comes looking; he comes at her from the hay. Viktoria sees her mother on the floor, runs, is caught at the door.
# Her little girl, at the door from the house: he turns and goes to her, and the barn goes dark. (She is only a shadow.)
lw = lambda who, t0, pts, speed: walk(who, t0, pts, speed, False)
A = lw('andreas_barn', L['l8']['t0'] + 1.6, [[2.6, 4.7], [4.0, 4.6], [7.2, 4.5], [10.2, 4.3]], 1.9)
t = max(t, A['t1'] - .5); place('k1')
k1 = lw('killer_1', A['t1'] + .2, [[14.6, 3.0], [11.2, 4.1]], 1.5)              # out of the dark corner, behind him
h0 = max(k1['t1'] + .5, L['k1']['t1'] + .35)
hA = [round(h0, 3), round(h0 + 1.05, 3)]                                    # the blow, and a second one on the floor
k2 = lw('killer_2', hA[1] + .25, [[11.2, 4.1], [10.6, 4.3]], 1.2)            # to his feet
dA = lw('killer_dragA', k2['t1'] + .15, [[10.6, 4.3], [13.3, 2.4]], 1.4)    # drags him to the hay
C = lw('cazilia_barn', dA['t1'] - 1.7, [[1.5, 4.2], [4.0, 4.6], [7.2, 4.5], [9.2, 4.5]], 2.0)
t = max(t, C['t1'] - 1.4); place('k2')
k3 = lw('killer_3', dA['t1'] + .1, [[13.3, 2.4], [13.7, 3.0]], 1.0)          # waits by the hay
k4 = lw('killer_4', max(C['t1'] + .3, L['k2']['t1'] - 1.2), [[13.7, 3.0], [10.0, 4.4]], 2.5)          # comes at her
hC = round(max(k4['t1'] + .35, L['k2']['t1'] + .3), 3)
V = lw('viktoria_barn', hC - .6, [[3.1, 5.3], [4.0, 4.6], [6.4, 4.6]], 1.9)
t = max(t, V['t1'] - 1.2, hC + .8); place('k3')
Vf = lw('viktoria_flee', max(V['t1'] + .65, L['k3']['t1'] - .6), [[6.4, 4.6], [5.5, 4.6]], 1.25)     # she sees her mother, turns and runs
k5 = lw('killer_5', Vf['t0'] - .25, [[10.0, 4.4], [6.5, 4.6]], 3.2)            # he runs her down at the door
hV = round(max(k5['t1'], Vf['t1']) + .15, 3)
k6 = lw('killer_6', hV + .45, [[6.5, 4.6], [5.85, 4.6]], 1.2)
dV = lw('killer_dragV', k6['t1'] + .15, [[5.85, 4.6], [9.0, 4.0], [12.2, 3.2]], 2.1)
E['hayCover'] = [dV['t1'] + .1, dV['t1'] + 1.1]                             # hay heaped over them
t = max(t, E['hayCover'][1] - .3); place('k4')
E['girl'] = [L['k4']['t0'] - .4, 0]                                          # her shadow in the doorway from the house
kg = lw('killer_girl', L['k4']['t0'] + .6, [[12.2, 3.2], [8.0, 4.4], [5.4, 4.6]], 1.6)   # he turns, and walks to her
E['barnDark'] = round(max(kg['t1'] + .5, L['k4']['t1'] + .2), 3)            # the barn lantern goes out
E['girl'][1] = E['barnDark']
walks += [A, k1, k2, dA, C, k3, k4, V, Vf, k5, k6, dV, kg]
E['lightsOut'] = E['barnDark'] + .4                                         # the living-room lamp, then the house windows, go out
t = E['barnDark'] + 1.0; place('l9')
t += .9; place('l10')
# the house: up the stairs to the maid's room; then the next room, where the little boy sleeps
t += .2; place('m1')
ku = lw('killer_up', L['m1']['t0'] + 1.2, [[-.9, 1.7], [.3, 1.9], [1.3, 3.0]], 1.1)
hM = round(max(ku['t1'] + .55, L['m1']['t1'] + .3), 3)
E['maidKilled'] = hM
t = hM + 1.6; place('c1')
kc = lw('killer_cot', L['c1']['t0'] + 2.2, [[1.3, 3.0], [.2, 2.1], [-.6, 2.1], [-1.25, 2.75]], 1.1)
t = max(t, kc['t1'] - .4) ; place('c2')
E['cry'] = [kc['t1'] - .3, word('c2', 'silent') - .2]                    # he cries; it fades to nothing
kl = lw('killer_leave', word('c2', 'silent') + .4, [[-1.25, 2.75], [-.6, 2.1], [.3, 1.9]], 1.0)
walks += [ku, kc, kl]
E['hits'] = [hA[0], hA[1], hC, hV, hM]                                      # each impact
E['victims'] = {'andreas': hA[0], 'cazilia': hC, 'viktoria': hV, 'maria': hM}
E['drags'] = [[dA['t0'], dA['t1']], [dV['t0'], dV['t1']]]
E['blows'] = [[h, h] for h in E['hits']]
t = L['c2']['t1'] + 1.4
for lid in ['l11', 'l12']: place(lid)
E['strangerIn'] = L['l11']['t0'] + 1.0                                  # someone by the cows (placed while we look at the stove)
E['allClose'] = [L['l12']['t1'] + 1.4, L['l12']['t1'] + 3.0]            # the model shuts up for the morning
E['dawn'] = [L['l12']['t1'] + 1.8, L['l12']['t1'] + 4.4]               # night to the grey light of 4 April
place('l13')
E['barnDoor'] = word('l13', 'broke')                                   # the neighbours force the barn door
E['houseOpen2'] = [L['l13']['t1'] + .3, L['l13']['t1'] + 1.9]         # the house opens once more: their money, untouched
for lid in ['l14', 'l15']: place(lid)
E['houseClose2'] = [L['l15']['t1'] + .1, L['l15']['t1'] + 1.9]           # pulling away: the house front swings up shut again
dur = round(L['l15']['t1'] + 3.4, 2)
r3 = lambda v: round(v, 3) if isinstance(v, float) else [r3(x) for x in v] if isinstance(v, list) else v
E = {k: r3(v) for k, v in E.items()}
json.dump({'dur': dur, 'ev': E, 'lines': lines, 'walks': walks}, open(os.path.join(here, 'timeline.json'), 'w'), indent=1)
for l in lines: print(f"{l['id']:4} {l['t0']:6.2f} {l['t1']:6.2f}  {l['text'][:60]}")
for w in walks: print(f"{w['who']:14} {w['t0']:6.2f} {w['t1']:6.2f} {len(w['steps'])} steps")
for k, v in E.items(): print(f"{k:12} {v}")
print('dur', dur)
