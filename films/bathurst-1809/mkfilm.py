# Writes film.json for Benjamin Bathurst (1809): the cast, the sets and the shot list. Hand-directed shots ("hand") are
# finished frame by frame in hand.js. Run: python3 mkfilm.py
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
cast = {
  'bathurst': {'name': 'Benjamin Bathurst', 'kind': 'reefer', 'main': '#5a3e2a', 'trouser': '#d8cdb4', 'hat': 'tophat', 'hatCol': '#141214',
               'skin': '#f2cca8', 'hair': '#6a4022', 'hairStyle': 'slick', 'face': {'beard': False, 'moustache': False}},
  'krause':   {'name': 'Krause, his courier', 'kind': 'suit', 'main': '#2e4a3a', 'trouser': '#3a3a30', 'hat': 'none',
               'skin': '#e8c09a', 'hair': '#9a7a4a', 'hairStyle': 'tufts', 'face': {'moustache': True}},
  'soldier1': {'name': 'Prussian soldier', 'kind': 'reefer', 'main': '#1f2c55', 'trouser': '#e6e0d0', 'hat': 'captain', 'hatCol': '#111',
               'skin': '#ecc4a0', 'hair': '#3a2a1a', 'hairStyle': 'tufts', 'face': {'moustache': True}},
  'soldier2': {'name': 'Prussian soldier', 'kind': 'reefer', 'main': '#1f2c55', 'trouser': '#e6e0d0', 'hat': 'captain', 'hatCol': '#111',
               'skin': '#d8ae88', 'hair': '#6a4a2a', 'hairStyle': 'tufts', 'face': {}},
  'frau':     {'name': 'The innkeeper woman', 'kind': 'dress', 'main': '#7a3a2a', 'hat': 'coif', 'hatCol': '#efe6d0', 'skin': '#e8bf98',
               'hair': '#5a4030', 'hairStyle': 'bun', 'face': {}},
  'son':      {'name': 'Her son, the stable lad', 'kind': 'shirt', 'main': '#b8892a', 'trouser': '#4a3a2a', 'hat': 'knit', 'hatCol': '#5a2a1a',
               'skin': '#f0c8a0', 'hair': '#c08a4a', 'hairStyle': 'tufts', 'face': {}},
  'woman1':   {'name': 'An old woman gathering wood', 'kind': 'dress', 'main': '#4a4a3e', 'hat': 'hood', 'hatCol': '#6a5a48', 'skin': '#e0b890',
               'hair': '#cfcfc8', 'hairStyle': 'bun', 'face': {}},
  'woman2':   {'name': 'A second old woman', 'kind': 'dress', 'main': '#5a3a3a', 'hat': 'coif', 'hatCol': '#ddd4c0', 'skin': '#d8a880',
               'hair': '#bdbdb4', 'hairStyle': 'bun', 'face': {}},
  'phillida': {'name': 'Phillida Bathurst', 'kind': 'gown', 'main': '#151318', 'hat': 'none', 'skin': '#f4d2b2', 'hair': '#3a2216',
               'hairStyle': 'bun', 'face': {}},
  'napoleon': {'name': 'Napoleon', 'kind': 'reefer', 'main': '#8a8c90', 'trouser': '#efe8d8', 'hat': 'bicorne', 'hatCol': '#111',
               'skin': '#efcfae', 'hair': '#2a1e16', 'hairStyle': 'slick', 'face': {'beard': False, 'moustache': False}},
  'workman1': {'name': 'A workman', 'kind': 'shirt', 'main': '#6a7a8a', 'trouser': '#3a3226', 'hat': 'flatcap', 'hatCol': '#3a3a34',
               'skin': '#e0b088', 'hair': '#4a3020', 'hairStyle': 'tufts', 'face': {'beard': True}},
  'workman2': {'name': 'A second workman', 'kind': 'shirt', 'main': '#8a5a3a', 'trouser': '#2e2a26', 'hat': 'knit', 'hatCol': '#2a4a5a',
               'skin': '#f0c8a0', 'hair': '#2a1a10', 'hairStyle': 'tufts', 'face': {'moustache': True}},
  'sister':   {'name': 'His sister', 'kind': 'gown', 'main': '#2a2030', 'hat': 'cloche', 'hatCol': '#1a1620', 'skin': '#f0cfae',
               'hair': '#6a4a36', 'hairStyle': 'bun', 'face': {}},
  'servant':  {'name': 'Christian Mertens, serving man', 'kind': 'shirt', 'main': '#e8e0cc', 'trouser': '#2a2a2a', 'hat': 'none',
               'skin': '#e6bc94', 'hair': '#2a2018', 'hairStyle': 'slick', 'face': {'moustache': True}},
}
# shots: line, from word, set, view, cast, camera, overlay, hand. Cast entries: who, spot, emo, action, look
S = []
def shot(line, frm, st, view, cast=(), **k):
    d = {'line': line, 'set': st, 'view': view, 'cast': [dict(c) for c in cast], 'camera': k.pop('camera', {'move': 'push_in', 'handheld': .8})}
    if frm: d['from_word'] = frm
    d.update(k); S.append(d)
B = lambda **k: {'who': 'bathurst', **k}
# l1 the hook: he walks to his carriage, goes round the horses, and does not come out the other side
shot('l1', None, 'inn_yard', 'yard_front', [B(spot='a', emo='worried', action='walk')], hand='hook_walk', mood='night')
shot('l1', 'walked', 'inn_yard', 'yard_front', [B(spot='a', emo='calm', action='walk')], hand='round_horses', mood='night')
shot('l1', 'and', 'inn_yard', 'far_side', [], hand='other_side', mood='night', sfx=[{'type': 'shimmer', 'word': 'never'}])
# l2 who he was
shot('l2', None, 'town', 'rooftops', [], overlay={'type': 'map', 'lat': 53.07, 'lon': 11.86, 'span': 9, 'label': 'Perleberg, Prussia, 1809'})
shot('l2', 'Benjamin', 'town', 'street_night', [B(spot='a', emo='worried', look=[1, 0], action='stand')], frame={'type': 'medium', 'on': 'bathurst'},
     overlay={'type': 'cards', 'items': [{'who': 'bathurst', 'label': 'Benjamin Bathurst', 'word': 'Benjamin'}]})
shot('l2', 'under', 'town', 'street_night', [B(spot='a', emo='worried', look=[-1, 0], action='stand')], frame={'type': 'closeup', 'on': 'bathurst'},
     overlay={'type': 'document', 'title': 'TRAVEL PASS', 'text': 'Herr Koch, merchant. Bound for Hamburg.', 'signature': 'Vienna, 1809', 'from_word': 'false'})
# l3 the guards he sent away
shot('l3', None, 'manor', 'study_desk', [B(spot='a', emo='scared', look=[1, 0], action='stand')], hand='inn_room', mood='candle')
shot('l3', 'he', 'inn_yard', 'inn_door', [{'who': 'soldier1', 'spot': 'a', 'emo': 'deadpan', 'action': 'stand'}, {'who': 'soldier2', 'spot': 'b', 'emo': 'calm', 'action': 'stand'}],
     hand='guards', mood='night')
shot('l3', 'then', 'inn_yard', 'inn_door', [B(spot='a', emo='worried', action='stand'), {'who': 'soldier1', 'spot': 'b', 'emo': 'shock', 'action': 'walk'}],
     hand='send_away', mood='night')
# l4 nine o'clock: he steps out first
shot('l4', None, 'interiors', 'kitchen_clock', [], hand='clock_nine')
shot('l4', 'he', 'inn_yard', 'inn_door', [B(spot='a', emo='worried', action='walk')], hand='steps_out', mood='night')
# l5 the courier, the empty yard
shot('l5', None, 'inn_yard', 'inn_door', [{'who': 'krause', 'spot': 'a', 'emo': 'calm', 'action': 'hold:lantern'}], hand='krause_out', mood='night')
shot('l5', 'The', 'inn_yard', 'yard_wide', [{'who': 'krause', 'spot': 'a', 'emo': 'shock', 'action': 'hold:lantern'}], hand='empty_yard', mood='night',
     sfx=[{'type': 'heartbeat', 'word': 'empty'}])
# l6 the fur coat, hidden by the inn family
shot('l6', None, 'farm', 'outhouse', [], hand='coat_found', mood='night',
     overlay={'type': 'cards', 'items': [{'icon': 'coat', 'label': 'His fur coat', 'word': 'coat'}]})
shot('l6', 'hidden', 'interiors', 'kitchen_wide', [{'who': 'frau', 'spot': 'a', 'emo': 'worried', 'look': [1, 0], 'action': 'stand'},
     {'who': 'son', 'spot': 'b', 'emo': 'scared', 'look': [-1, 0], 'action': 'stand'}], hand='inn_family', mood='candle')
# l7 the trousers in the wood: two bullet holes, no blood
shot('l7', None, 'town', 'forest_path', [{'who': 'woman1', 'spot': 'a', 'emo': 'shock', 'action': 'point'}, {'who': 'woman2', 'spot': 'b', 'emo': 'scared', 'action': 'stand'}],
     hand='wood_women', mood='dawn')
shot('l7', '2', 'town', 'forest_path', [], hand='trousers', mood='dawn', sfx=[{'type': 'gunshot', 'word': '2'}, {'type': 'gunshot', 'word': 'bullet'}])
shot('l7', 'and', 'town', 'forest_path', [], hand='trousers_push', mood='dawn', overlay={'type': 'stamp', 'text': 'NO BLOOD', 'from_word': 'blood'})
# l8 his wife and Napoleon
shot('l8', None, 'manor', 'hall', [{'who': 'phillida', 'spot': 'a', 'emo': 'worried', 'action': 'walk'}], hand='wife_walk', mood='candle')
shot('l8', 'Napoleon', 'manor', 'study', [{'who': 'napoleon', 'spot': 'a', 'emo': 'deadpan', 'action': 'stand'}, {'who': 'phillida', 'spot': 'b', 'emo': 'sad', 'action': 'stand'}],
     hand='napoleon', mood='candle')
shot('l8', 'He', 'manor', 'study', [{'who': 'napoleon', 'spot': 'a', 'emo': 'calm', 'action': 'stand'}], frame={'type': 'medium', 'on': 'napoleon'}, hand='swear', mood='candle')
# l9 forty-three years later, under a stable
shot('l9', None, 'town', 'street_day', [], overlay={'type': 'counter', 'value': 43, 'unit': 'years later', 'label': '1809 to 1852'})
shot('l9', 'a', 'farm', 'stable', [{'who': 'workman1', 'spot': 'dig', 'emo': 'calm', 'look': [0, -1], 'action': 'dig'}, {'who': 'workman2', 'spot': 'a', 'emo': 'shock', 'action': 'point'}],
     hand='dig', mood='day', sfx=[{'type': 'thud', 'word': 'skeleton'}])
shot('l9', 'under', 'farm', 'stable_floor', [], hand='pit', mood='day')
# l10 the smashed skull; the servant's house
shot('l10', None, 'farm', 'stable_floor', [], hand='skull', mood='day', overlay={'type': 'cards', 'items': [{'icon': 'skull', 'label': 'Skull smashed', 'word': 'smashed'}]})
shot('l10', 'And', 'inn_yard', 'inn_door', [{'who': 'servant', 'spot': 'a', 'emo': 'deadpan', 'look': [1, 0], 'action': 'stand'}], hand='servant', mood='night', fx=['flashback'])
shot('l10', 'from', 'inn_yard', 'sign', [], hand='sign', mood='night')
# l11 the sister
shot('l11', None, 'farm', 'stable', [{'who': 'sister', 'spot': 'a', 'emo': 'sad', 'look': [0, -1], 'action': 'stand'}], hand='sister', mood='day')
# l12 the question, back in the yard
shot('l12', None, 'inn_yard', 'yard_wide', [], hand='end_yard', mood='night')
shot('l12', 'ever', 'inn_yard', 'yard_front', [B(spot='a', emo='worried', action='walk')], hand='end_loop', mood='night')
film = {'title': 'He Walked Out to His Carriage and Was Never Seen Again 🎩 #shorts', 'script': 'hand.js', 'voice': 'en-US-AndrewMultilingualNeural',
        'lead': 0, 'tail': .3, 'gaps': {}, 'luma_min': 40, 'cast': cast,
        'sets': {'inn_yard': {'sign': 'White Swan'}, 'town': {'era': 'medieval'}, 'interiors': {'clock': [9, 0]}, 'manor': {'wall': 'deep green'}},
        'shots': S}
json.dump(film, open(os.path.join(HERE, 'film.json'), 'w'), indent=1, ensure_ascii=False)
print(len(S), 'shots')
