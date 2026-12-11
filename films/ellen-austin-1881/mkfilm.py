# Writes film.json for The Ellen Austin (1881): cast, sets, shot list. Hand-directed shots ("hand") are finished in hand.js.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
cast = {
  'captain':  {'name': 'The Captain', 'kind': 'reefer', 'main': '#1f3a6a', 'trouser': '#2a2a30', 'hat': 'captain', 'hatCol': '#1a2034',
               'skin': '#e8c4a0', 'hair': '#8a8a8a', 'hairStyle': 'slick', 'face': {'beard': True, 'moustache': True}},
  'sailor1':  {'name': 'A sailor', 'kind': 'jersey', 'main': '#8a1e22', 'trouser': '#3a3a40', 'hat': 'knit', 'hatCol': '#2a2a30',
               'skin': '#d8b090', 'hair': '#3a2a1a', 'hairStyle': 'tufts', 'face': {'moustache': True}},
  'sailor2':  {'name': 'A second sailor', 'kind': 'oilskin', 'main': '#d8a22a', 'trouser': '#3a3a2a', 'hat': 'souwester', 'hatCol': '#d8a22a',
               'skin': '#f0d0b0', 'hair': '#a86a3a', 'hairStyle': 'fringe', 'face': {}},
  'sailor3':  {'name': 'A third sailor', 'kind': 'shirt', 'main': '#e8e4d8', 'trouser': '#2a3a5a', 'hat': 'sailor', 'hatCol': '#f0ece0',
               'skin': '#c89070', 'hair': '#1a1410', 'hairStyle': 'slick', 'face': {'beard': True}},
}
S = []
def shot(line, frm, st, view, cast=(), **k):
    d = {'line': line, 'set': st, 'view': view, 'cast': [dict(c) for c in cast], 'camera': k.pop('camera', {'move': 'push_in', 'handheld': .8})}
    if frm: d['from_word'] = frm
    d.update(k); S.append(d)
C = lambda **k: {'who': 'captain', **k}
s1, s2, s3 = (lambda **k: {'who': 'sailor1', **k}), (lambda **k: {'who': 'sailor2', **k}), (lambda **k: {'who': 'sailor3', **k})
SEA = 'open_sea'
# l1 the hook: the captain at his spyglass; the empty ship in the glass; his men row across to her
shot('l1', None, SEA, 'other_deck', [C(spot='a', emo='curious', action='hold:binoculars')], hand='spyglass_captain', mood='day')
shot('l1', 'ship', SEA, 'ship_telephoto', [], hand='spyglass_view', mood='day')
shot('l1', 'and', SEA, 'boarding', [s1(spot='a', action='row', emo='curious'), s2(spot='b', action='row', emo='worried'), s3(spot='c', action='row', emo='calm')], hand='row_over', mood='day')
# l2 days later they were gone: the three on the derelict's deck, then puffs of nothing
shot('l2', None, SEA, 'deck', [s1(spot='a', emo='calm', action='stand', vanish_word='vanished'), s2(spot='b', emo='happy', action='wave', vanish_word='vanished'),
     s3(spot='c', emo='calm', action='stand', vanish_word='vanished')], hand='crew_vanish', mood='day', sfx=[{'type': 'shimmer', 'word': 'vanished'}])
# l3 the title of the legend; the Atlantic
shot('l3', None, SEA, 'two_ships', [], hand='ellen_wide', mood='day')
shot('l3', 'The#3', SEA, 'ship_aerial', [], mood='day', overlay={'type': 'map', 'lat': 46, 'lon': -38, 'span': 60, 'label': 'The Atlantic, 1881', 'sea': 'Atlantic Ocean'})
# l4 the perfect derelict
shot('l4', None, SEA, 'ship_wide', [], hand='derelict_perfect', mood='day')
shot('l4', 'Sails', SEA, 'deck', [], hand='sails_up', mood='day')
shot('l4', 'Cargo', SEA, 'deck', [], hand='cargo', mood='day')
shot('l4', 'Not', SEA, 'deck_aft', [], hand='empty_wheel', mood='day')
# l5 the prize crew; the two ships sail on together
shot('l5', None, SEA, 'other_deck', [C(spot='a', emo='proud', action='point')], hand='captain_orders', mood='day')
shot('l5', 'to', SEA, 'two_ships', [], hand='side_by_side', mood='day')
# l6 the storm parts them
shot('l6', None, SEA, 'ship_storm', [], hand='storm_hit', fx=['rain', 'lightning:storm'], sfx=[{'type': 'thunder', 'word': 'storm'}])
shot('l6', 'and', SEA, 'other_deck', [C(spot='a', emo='scared', action='stand')], hand='captain_storm', mood='storm', fx=['rain'])
# l7 the derelict comes back out of the fog
shot('l7', None, SEA, 'ghost_fog', [], hand='fog_return', mood='fog')
# l8 empty deck; his men gone
shot('l8', None, SEA, 'deck_aft', [], hand='deck_empty', mood='grey')
shot('l8', 'His', SEA, 'other_deck', [C(spot='a', emo='shock', action='stand')], frame={'type': 'closeup', 'on': 'captain'}, hand='captain_shock', mood='grey', sfx=[{'type': 'heartbeat', 'word': 'gone'}])
# l9 the second crew rows over; the sea is empty
shot('l9', None, SEA, 'boat_rowing', [s1(spot='a', action='row', emo='scared'), s3(spot='b', action='row', emo='worried')], hand='second_crew', mood='grey')
shot('l9', 'and', SEA, 'empty_sea', [], hand='never_seen', mood='grey', sfx=[{'type': 'shimmer', 'word': 'never'}])
# l10-l11 the twist: the register says she arrived safe; nobody missing
shot('l10', None, SEA, 'two_ships', [], hand='safe_arrival', mood='day',
     overlay={'type': 'document', 'title': "LLOYD'S REGISTER", 'text': 'Ellen Austin. Liverpool to New York. Arrived safe.', 'signature': 'Casualties: none', 'from_word': 'records'})
shot('l11', None, SEA, 'other_deck', [C(spot='a', emo='smug', action='stand')], hand='captain_fine', mood='day', overlay={'type': 'stamp', 'text': 'NOBODY MISSING', 'y': .6, 'from_word': 'missing'})
# l12 the tale in print, decades later
shot('l12', None, 'manor', 'study_desk', [], hand='tale_print', mood='candle',
     overlay={'type': 'newspaper', 'masthead': 'TALES OF THE SEA', 'date': 'Decades later', 'headline': 'THE SHIP THAT SWALLOWED ITS CREW', 'subhead': 'A sailor remembers the Ellen Austin'})
# l13 the question; back to the captain at his spyglass, which loops into the first frame
shot('l13', None, SEA, 'ship_wide', [], hand='made_up', mood='day', fx=['flashback'])
shot('l13', 'or', SEA, 'other_deck', [C(spot='a', emo='curious', action='hold:binoculars')], hand='spyglass_end', mood='day')
film = {'title': 'The Ship That Stole Its Rescue Crew 🌊 #shorts', 'script': 'hand.js', 'voice': 'en-US-AndrewMultilingualNeural',
        'lead': 0, 'tail': .3, 'gaps': {}, 'luma_min': 46, 'cast': cast,
        'sets': {SEA: {'ship_name': '', 'ghost': False, 'other_name': 'ELLEN AUSTIN'}, 'manor': {'wall': '#2a3a4a'}},
        'shots': S}
json.dump(film, open(os.path.join(HERE, 'film.json'), 'w'), indent=1, ensure_ascii=False)
print(len(S), 'shots')
