# Writes film.json for The Beast of Gévaudan (1764-1767): cast, sets, shot list. Hand-directed shots ("hand") are finished in hand.js.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
cast = {
  'jeanne':  {'name': 'A shepherd girl', 'kind': 'dress', 'main': '#7a2a24', 'trouser': '#3a2a20', 'hat': 'coif', 'hatCol': '#ece4d0',
              'skin': '#f0d0b0', 'hair': '#6a3a1a', 'hairStyle': 'long', 'face': {}},
  'marie':   {'name': 'Marie-Jeanne Vallet', 'kind': 'dress', 'main': '#3a5a7a', 'trouser': '#2a2a30', 'hat': 'coif', 'hatCol': '#f0ead8',
              'skin': '#e8c4a0', 'hair': '#2a1a10', 'hairStyle': 'bun', 'face': {}},
  'king':    {'name': 'Louis XV', 'kind': 'robe', 'main': '#22346e', 'trouser': '#e8e0c8', 
              'skin': '#f0d4b8', 'hair': '#e8e4dc', 'hairStyle': 'long', 'face': {}},
  'antoine': {'name': 'François Antoine', 'kind': 'reefer', 'main': '#2a4a2a', 'trouser': '#d8ccb0', 'hat': 'bicorne', 'hatCol': '#1a1a1a',
              'skin': '#e0b898', 'hair': '#d8d4cc', 'hairStyle': 'slick', 'face': {'moustache': False}},
  'soldier1': {'name': 'A dragoon', 'kind': 'reefer', 'main': '#7a1a1a', 'trouser': '#e8e0c8', 'hat': 'bicorne', 'hatCol': '#141414',
              'skin': '#e8c0a0', 'hair': '#3a2a1a', 'hairStyle': 'slick', 'face': {'moustache': True}},
  'soldier2': {'name': 'A second dragoon', 'kind': 'reefer', 'main': '#7a1a1a', 'trouser': '#e8e0c8', 'hat': 'bicorne', 'hatCol': '#141414',
              'skin': '#c89070', 'hair': '#1a1410', 'hairStyle': 'slick', 'face': {'beard': True}},
  'chastel': {'name': 'Jean Chastel', 'kind': 'jerkin', 'main': '#5a3a22', 'trouser': '#3a3a30', 'hat': 'feather', 'hatCol': '#2a2018',
              'skin': '#d8a880', 'hair': '#4a4a48', 'hairStyle': 'tufts', 'face': {'beard': True}},
  'beast':   {'name': 'The Beast', 'kind': 'beast', 'main': '#8a4424', 'hair': '#1e120a'},
  'wolf':    {'name': 'A grey wolf', 'kind': 'wolf', 'main': '#7c7a74', 'hair': '#3a3a38'},
}
S = []
def shot(line, frm, st, view, cast=(), **k):
    d = {'line': line, 'set': st, 'view': view, 'cast': [dict(c) for c in cast], 'camera': k.pop('camera', {'move': 'push_in', 'handheld': .8})}
    if frm: d['from_word'] = frm
    d.update(k); S.append(d)
W = lambda who, **k: {'who': who, **k}
T = 'town'
# l1 THE HOOK: frame 0 is the beast already in the air, out of the dusk grass at a shepherd girl who turns and screams
shot('l1', None, T, 'road_out', [W('jeanne', spot='a', emo='shock', action='run'), W('beast', spot='b', emo='angry')], hand='hook_lunge', mood='dusk', camera={'move': 'static'})
# ...and the king's best hunters: dragoons fire into the wood at night, the musket smoke drifts, the eyes are still there
shot('l1', 'and', T, 'forest_edge', [W('soldier1', spot='a', emo='angry'), W('soldier2', spot='b', emo='worried')], hand='hunters_fire')
# couldn't stop it: the eyes blink in the trees behind them
shot('l1', "couldn't", T, 'forest_edge', [], hand='eyes_trees')
# l2 the place and the year: the map
shot('l2', None, T, 'rooftops', [], hand='rooftops', overlay={'type': 'map', 'lat': 44.7, 'lon': 3.4, 'span': 9, 'label': 'Gévaudan, France, 1764', 'from_word': 'Gévaudan'})
# l3 alone in the pastures: the girl small in the wide field at dusk, the wood dark behind her; something moves at the edge
shot('l3', None, T, 'road_out', [W('jeanne', spot='a', emo='calm')], hand='pasture_wide')
shot('l3', 'alone', T, 'road_out', [W('jeanne', spot='a', emo='worried')], hand='pasture_watch')
# l4 what the survivors saw: the beast stepping out of the trees; its red fur; the dark stripe down its back
shot('l4', None, T, 'forest_edge', [W('beast', spot='c')], hand='beast_reveal')
shot('l4', 'Reddish', T, 'forest_edge', [W('beast', spot='c')], hand='beast_fur')
shot('l4', 'dark', T, 'forest_edge', [W('beast', spot='c')], hand='beast_stripe')
# l5 Marie-Jeanne Vallet and her spear
shot('l5', None, T, 'road_out', [W('marie', spot='a', emo='angry')], hand='marie_stand', overlay={'type': 'portraits', 'who': ['marie'], 'words': ['Marie-Jeanne']})
shot('l5', 'drove', T, 'road_out', [W('marie', spot='a', emo='angry'), W('beast', spot='b')], hand='marie_spear')
shot('l5', 'and', T, 'road_out', [W('beast', spot='b')], hand='beast_flees')
# l6 the king sends soldiers, then wolf hunters
shot('l6', None, 'manor', 'study', [W('king', spot='a', emo='angry')], hand='king_orders')
shot('l6', 'soldiers', T, 'road_out', [W('soldier1', spot='a', emo='angry'), W('soldier2', spot='b', emo='angry')], hand='dragoons_ride')
shot('l6', 'Then', T, 'forest_edge', [W('antoine', spot='a', emo='proud')], hand='hunters_arrive')
# l7 1765: the gun-bearer fires; the grey wolf falls
shot('l7', None, T, 'forest_path', [W('antoine', spot='a', emo='angry')], hand='antoine_aim', overlay={'type': 'calendar', 'date': '1765-09-20', 'from_word': '1765'})
shot('l7', 'shot', T, 'forest_path', [W('wolf', spot='b')], hand='wolf_falls')
# l8 stuffed and sent to Versailles: the wolf on show; the hero
shot('l8', None, 'manor', 'hall', [W('king', spot='a', emo='happy'), W('wolf', spot='b')], hand='wolf_stuffed')
shot('l8', 'He', 'manor', 'hall', [W('antoine', spot='a', emo='proud'), W('king', spot='b', emo='happy')], hand='antoine_hero', overlay={'type': 'stamp', 'text': 'BEAST SLAIN', 'y': .56, 'from_word': 'hero'})
# l9 ten weeks later: the snow, and the eyes come back
shot('l9', None, T, 'forest_edge', [], hand='winter_calm', fx=['snow'], overlay={'type': 'calendar', 'from': '1765-09-21', 'days': 72, 'from_word': 'Ten'})
shot('l9', 'the', T, 'forest_edge', [W('beast', spot='c')], hand='beast_returns', fx=['snow'])
# l10 1767: Jean Chastel; the shot
shot('l10', None, T, 'forest_path', [W('chastel', spot='a', emo='calm')], hand='chastel_walk', overlay={'type': 'calendar', 'date': '1767-06-19', 'from_word': '1767'})
shot('l10', 'named', T, 'forest_path', [W('chastel', spot='a', emo='angry')], hand='chastel_fire', overlay={'type': 'portraits', 'who': ['chastel'], 'words': ['Jean'], 'to_word': 'shot'})
shot('l10', 'another', T, 'forest_path', [W('beast', spot='b')], hand='beast_falls')
# l11 the killing stopped: the pasture in the morning sun, the girl safe
shot('l11', None, T, 'road_out', [W('jeanne', spot='a', emo='happy')], hand='pasture_peace')
# l12 its remains: never found; the theories
shot('l12', None, 'manor', 'hall', [], hand='empty_grave')
shot('l12', 'No', T, 'forest_edge', [], hand='theories', overlay={'type': 'cards', 'items': [{'label': 'Giant wolf', 'icon': 'animal', 'word': 'prove'}, {'label': 'Wolf-dog', 'icon': 'animal', 'word': 'what'}, {'label': 'Hyena?', 'icon': 'question', 'word': 'was'}]})
# l13 the question: the eyes in the trees again, pushing in: it loops into frame 0
shot('l13', None, T, 'forest_edge', [], hand='eyes_end')
film = {'title': 'The Beast the King Couldn\'t Kill 🐺 #shorts', 'script': 'hand.js', 'voice': 'en-US-AndrewMultilingualNeural',
        'lead': 0, 'tail': .3, 'gaps': {'l2': .2, 'l9': .4, 'l11': .3, 'l13': .35}, 'luma_min': 40, 'cast': cast,
        'sets': {T: {'era': 'medieval'}, 'manor': {'wall': '#2a3a5a', 'portrait': 'LOUIS XV'}},
        'shots': S}
json.dump(film, open(os.path.join(HERE, 'film.json'), 'w'), indent=1, ensure_ascii=False)
print(len(S), 'shots')
