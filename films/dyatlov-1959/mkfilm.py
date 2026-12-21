# Writes film.json for the Dyatlov Pass incident (1959): cast, sets, shot list. Hand-directed shots ("hand") are finished in hand.js.
# Respect: nine real young people died. No body and no injury is shown. The night is told through the tent, the prints, the fire
# under the pine and the figures alive in the storm; the inquest through papers on a desk.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
SK = '#e6cfb2'
def hiker(name, main, acc, hat, hatCol, hair, hs, kind='anorak', skin=SK, **face):
    return {'name': name, 'kind': kind, 'main': main, 'accent': acc, 'trouser': '#2a2e38', 'hat': hat, 'hatCol': hatCol, 'leg': 'ski', 'shoe': '#4a2e1e',
            'sock': '#d8cdb6', 'skin': skin, 'hair': hair, 'hairStyle': hs, 'glove': '#5a3a2a', 'face': face}
cast = {
  'igor':    {**hiker('Igor Dyatlov', '#2e4a6a', '#d8d0bc', 'ushanka', '#4a3626', '#3a2a1a', 'slick'), 'hatCloth': '#22262e'},
  'zina':    {**hiker('Zina Kolmogorova', '#8a2a2a', '#efe8d6', 'knit', '#c8a03a', '#4a2a16', 'bob', 'sweater', '#ecd2b4', lashes=True), 'accent2': '#2a3a6a'},
  'lyuda':   {**hiker('Lyuda Dubinina', '#3a5a3a', '#efe8d6', 'knit', '#8a2a3a', '#6a4426', 'bob', 'anorak', '#ecd2b4', lashes=True)},
  'yudin':   {**hiker('Yuri Yudin', '#5a4a3a', '#d8d0bc', 'ushanka', '#6a5440', '#2a1e14', 'fringe')},
  'georgy':  {**hiker('Georgy', '#4a4a52', '#d8d0bc', 'knit', '#2a4a7a', '#1e1610', 'slick')},
  'rustem':  {**hiker('Rustem', '#6a5a2a', '#d8d0bc', 'ushanka', '#3a2a1e', '#2a1a10', 'slick', 'anorak', moustache=False)},
  'nikolai': {**hiker('Nikolai', '#2a3a4a', '#efe8d6', 'knit', '#7a1a1a', '#5a3a1e', 'fringe', 'sweater'), 'accent2': '#7a1a1a'},
  'semyon':  {**hiker('Semyon', '#3a3a2a', '#d8d0bc', 'ushanka', '#2a2a2a', '#2a2420', 'slick', 'anorak', moustache=True)},
  'sasha':   {**hiker('Alexander', '#4a2a3a', '#efe8d6', 'knit', '#3a5a3a', '#3a2814', 'fringe', 'sweater'), 'accent2': '#3a5a3a'},
  'yurid':   {**hiker('Yuri D.', '#2a4a4a', '#d8d0bc', 'knit', '#6a4a1a', '#1a1410', 'slick')},
  'searcher': {**hiker('Mikhail Sharavin', '#1e2a3a', '#d8d0bc', 'ushanka', '#2a2018', '#3a2a1a', 'slick')},
  'searcher2': {**hiker('A searcher', '#3a3226', '#d8d0bc', 'ushanka', '#5a4632', '#2a2018', 'slick', 'anorak', moustache=True)},
}
# the same nine in their sweaters and socks, for the night (legs in socks, no boots)
for k in ('igor', 'georgy', 'zina', 'nikolai', 'sasha', 'yurid'):
    n = dict(cast[k]); n['kind'] = 'sweater'; n['leg'] = 'sock'; n['main'] = {'igor': '#3a4a5a', 'georgy': '#5a5a60', 'zina': '#8a2a2a', 'nikolai': '#2a3a4a', 'sasha': '#4a2a3a', 'yurid': '#4a3a2a'}[k]
    n['accent'] = '#efe8d6'; n['accent2'] = n.get('accent2', '#7a1a1a'); n['hat'] = None; n['name'] = cast[k]['name']; cast[k + '_n'] = n
# the two found under the pine wore only their long underwear: pale wool tops and long johns, no pattern
for k in ('georgy_n', 'yurid_n'):
    cast[k].update({'main': '#cfc6b0', 'accent': '#c6bca4', 'accent2': '#c6bca4', 'trouser': '#c2b89e'})
S = []
def shot(line, frm, st, view, cast=(), **k):
    d = {'line': line, 'set': st, 'view': view, 'cast': [dict(c) for c in cast], 'camera': k.pop('camera', {'move': 'static'})}
    if frm: d['from_word'] = frm
    d.update(k); S.append(d)
W = lambda who, **k: {'who': who, **k}
U = 'ural_pass'
# l1 THE HOOK: frame 0 is the knife already halfway down the lit canvas from inside; on "and ran" they burst out; "socks": the feet
shot('l1', None, U, 'tent_night', [], hand='hook_slash', fx=['snow'])
shot('l1', 'and', U, 'tent_night', [W('igor_n'), W('zina_n'), W('georgy_n')], hand='burst_out', fx=['snow'])
shot('l1', 'socks', U, 'tent_night', [W('nikolai_n')], hand='sock_feet', fx=['snow'])
# l2 where and when: the bare range at dusk; the map
shot('l2', None, U, 'slope_night', [], hand='range_dusk', overlay={'type': 'map', 'lat': 61.75, 'lon': 59.46, 'span': 40, 'label': 'Northern Urals, USSR, 1959', 'from_word': 'Ural'})
# l3 the trek: ten skiers through the snowy forest by day; "One fell sick": Yudin turns back, waving
shot('l3', None, U, 'ravine', [W(k) for k in ('igor', 'zina', 'georgy', 'lyuda', 'yudin', 'rustem', 'nikolai', 'semyon', 'sasha', 'yurid')], hand='ski_trek')
shot('l3', 'One', U, 'ravine', [W('yudin', emo='sad'), W('igor', emo='happy')], hand='yudin_back', overlay={'type': 'portraits', 'who': ['yudin'], 'words': ['One'], 'to_word': 'back'})
# l4 the camp on the bare slope at dusk; "Dead Mountain": the bald summit, the tent a speck of light
shot('l4', None, U, 'tent_found', [W('igor', emo='happy'), W('rustem'), W('zina', emo='happy')], hand='camp_pitch')
shot('l4', 'Dead', U, 'slope_night', [], hand='dead_mountain', fx=['snow'])
# l5 weeks later: the searchers find it; "slashed": close on the cuts
shot('l5', None, U, 'tent_found', [W('searcher', emo='shock'), W('searcher2', emo='scared')], hand='search_find', overlay={'type': 'calendar', 'date': '1959-02-26', 'from_word': 'Weeks'})
shot('l5', 'slashed', U, 'tent_found', [W('searcher', emo='shock')], hand='slits_close')
# l6 the prints: down the slope; "Socks... one shoe... bare feet": the camera passes three prints side by side
shot('l6', None, U, 'prints', [], hand='prints_down')
shot('l6', 'Socks', U, 'prints', [], hand='prints_three')
# l7 the pine: broken branches, the burnt-out fire; "two": the two of them alive at the fire that night, in the storm
shot('l7', None, U, 'pine', [], hand='pine_day')
shot('l7', 'two', U, 'forest_edge', [W('georgy_n', emo='scared'), W('yurid_n', emo='sad')], hand='fire_night', fx=['snow'])
# l8 three more, struggling back up toward the tent in the wind
shot('l8', None, U, 'slope_night', [W('igor_n'), W('zina_n'), W('rustem')], hand='climb_back', fx=['snow'])
# l9 May: the ravine; "crushed chests": the inquest papers
shot('l9', None, U, 'ravine', [W('searcher'), W('searcher2')], hand='ravine_may', overlay={'type': 'calendar', 'date': '1959-05-04', 'from_word': 'May'})
shot('l9', 'with', U, 'office', [], hand='autopsy')
# l10 radiation: the Geiger counter over a sweater on the desk
shot('l10', None, U, 'office', [], hand='geiger')
# l11 the verdict; "In 2020 ... an avalanche": the slab breaks above the tent
shot('l11', None, U, 'office', [], hand='verdict', overlay={'type': 'stamp', 'text': 'CASE CLOSED', 'y': .3, 'from_word': 'force'})
shot('l11', 'In', U, 'slope_night', [], hand='avalanche', mood='grey')
# l12 not believed: the theories over the slope
shot('l12', None, U, 'slope_wide', [], hand='theories', overlay={'type': 'cards', 'items': [{'label': 'Avalanche?', 'icon': 'avalanche', 'word': 'many'}, {'label': 'Freak wind', 'icon': 'storm', 'word': "don't"}, {'label': 'Infrasound', 'icon': 'wave', 'word': 'believe'}]})
# l13 the question: back at the lit tent at night; on "cut" the blade breaks through again: it loops into frame 0
shot('l13', None, U, 'tent_night', [], hand='loop_tent', fx=['snow'])
film = {'title': 'Nine Hikers Cut Their Tent Open From Inside 😨 #shorts', 'script': 'hand.js', 'voice': 'en-US-AndrewMultilingualNeural',
        'lead': 0, 'tail': .3, 'gaps': {'l2': .2, 'l5': .3, 'l9': .3, 'l12': .3, 'l13': .35}, 'luma_min': 36, 'cast': cast, 'sets': {U: {}}, 'shots': S}
json.dump(film, open(os.path.join(HERE, 'film.json'), 'w'), indent=1, ensure_ascii=False)
print(len(S), 'shots')
