# Writes film.json for the Setagaya case (2000): cast, sets, shot list. Hand-directed shots ("hand") are finished in hand.js.
# Respect first: the family is never shown, only a framed photo of four paper silhouettes; no violence is shown or described
# beyond the narration's one plain line; the killer is a faceless black paper shadow.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
cast = {
  'grandma': {'name': 'The grandmother', 'kind': 'dress', 'main': '#7a6a8a', 'trouser': '#4a4050', 'hat': 'none',
              'skin': '#f0d4b4', 'hair': '#c8c8c8', 'hairStyle': 'bun', 'face': {}},
  'det1':    {'name': 'A detective', 'kind': 'suit', 'main': '#3a3e48', 'trouser': '#2a2e36', 'hat': 'none',
              'skin': '#e8c8a4', 'hair': '#1a1614', 'hairStyle': 'slick', 'face': {}},
  'det2':    {'name': 'A second detective', 'kind': 'suit', 'main': '#4a4a4e', 'trouser': '#2e2e32', 'hat': 'none',
              'skin': '#e0bc98', 'hair': '#2a2420', 'hairStyle': 'fringe', 'face': {}},
}
S = []
def shot(line, frm, view, cast=(), **k):
    d = {'line': line, 'set': 'tokyo_house', 'view': view, 'cast': [dict(c) for c in cast], 'camera': k.pop('camera', {'move': 'push_in', 'handheld': .5})}
    if frm: d['from_word'] = frm
    d.update(k); S.append(d)
G = lambda **k: {'who': 'grandma', **k}
D1, D2 = (lambda **k: {'who': 'det1', **k}), (lambda **k: {'who': 'det2', **k})
# l1 the hook: the house at night, the family photo, a shadow behind the lit curtain
shot('l1', None, 'house_night', hand='house_open', mood='night')
shot('l1', 'intruder', 'house_night', hand='shadow_lane', mood='night')
shot('l1', 'family', 'photo', hand='photo', mood='night')
shot('l1', 'then', 'window_up', hand='shadow_window', mood='night')
# l2 hours: the clock races
shot('l2', None, 'living_clock', hand='clock_hours', mood='night')
# l3 the freezer, the cups
shot('l3', None, 'freezer', hand='freezer_open', mood='night')
shot('l3', 'ate', 'cups', hand='cups', mood='night')
# l4 the computer at 1:18
shot('l4', None, 'living_pc', hand='pc_glow', mood='night')
shot('l4', 'family', 'screen', hand='screen', mood='night')
# l5 the title: the lane, then the map
shot('l5', None, 'lane_wide', hand='lane', mood='night')
shot('l5', 'Tokyo', 'lane_wide', hand='lane_map', mood='night',
     overlay={'type': 'map', 'lat': 35.66, 'lon': 139.62, 'span': 1.2, 'label': 'Setagaya, Tokyo · Dec. 2000', 'sea': 'Tokyo Bay'})
# l6 in through the bathroom window
shot('l6', None, 'park_side', hand='park_side', mood='night')
shot('l6', 'bathroom', 'bath_window', hand='bath_window', mood='night')
# l7 the first-aid box
shot('l7', None, 'first_aid', hand='first_aid', mood='night')
# l8 when he left: the open window at first light; then everything he left
shot('l8', None, 'bath_window', hand='bath_dawn', mood='night')
shot('l8', 'left#2', 'evidence', hand='evidence_wide', mood='room')
# l9 the list: prints, blood, then his things
shot('l9', None, 'evidence', hand='ev_print', mood='room')
shot('l9', 'His#2', 'evidence', hand='ev_blood', mood='room')
shot('l9', 'His#3', 'evidence', hand='ev_things', mood='room')
# l10 the next morning: the grandmother walks to the door (we never go in)
shot('l10', None, 'gate_morning', [G(spot='a', to='b', emo='calm', action='walk')], hand='grandma_walk', mood='day')
shot('l10', 'found', 'gate_morning', hand='door_morning', mood='day')
# l11 the police compare and compare
shot('l11', None, 'evidence', [D1(spot='a', emo='worried', action='think'), D2(spot='b', emo='puzzled', action='stand')], hand='detectives', mood='room')
shot('l11', 'again', 'evidence', hand='print_scan', mood='room')
# l12 not one match
shot('l12', None, 'evidence', hand='no_match', mood='room', overlay={'type': 'stamp', 'text': 'NO MATCH', 'y': .42})
# l13 the law: no time limit; the clock keeps running
shot('l13', None, 'evidence', hand='law', mood='room',
     overlay={'type': 'document', 'title': 'JAPAN, 2010', 'text': 'The time limit on murder is abolished.', 'signature': 'The case stays open.', 'from_word': 'scrapped'})
shot('l13', 'so', 'living_clock', hand='clock_forever', mood='night')
# l14 twenty-six years later: everything he left
shot('l14', None, 'lane_wide', hand='lane_years', mood='night', overlay={'type': 'counter', 'value': 26, 'unit': 'YEARS', 'label': 'still unsolved'})
shot('l14', 'police', 'evidence', hand='ev_pan', mood='room')
# l15 everything except his name
shot('l15', None, 'poster', hand='poster', mood='room')
# l16 the question over the house; the last frame leads back into the first
shot('l16', None, 'house_night', hand='house_end', mood='night')
film = {'title': 'He Stayed in Their House for Hours After 🏠 #shorts', 'script': 'hand.js', 'voice': 'en-US-AndrewMultilingualNeural',
        'lead': 0, 'tail': .3, 'gaps': {}, 'luma_min': 40, 'cast': cast, 'sets': {'tokyo_house': {}}, 'shots': S}
json.dump(film, open(os.path.join(HERE, 'film.json'), 'w'), indent=1, ensure_ascii=False)
print(len(S), 'shots')
