# Writes film.json for the Mothman sightings (Point Pleasant, West Virginia, 1966-67) and the Silver Bridge collapse:
# cast, set, shot list. Every shot is hand-directed: hand.js places the car, the people, the creature and the camera.
# Respect: forty-six real people died when the bridge fell. The collapse is seen from far off at dusk, the traffic only as
# lights; no one is shown hurt. The witnesses are shown as frightened young people, not as fools.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def who(name, kind, main, hair, hs, skin='#ecc9a6', trouser='#2a2e38', acc='#efe8d6', hat='none', hatCol=None, **face):
    d = {'name': name, 'kind': kind, 'main': main, 'accent': acc, 'trouser': trouser, 'hat': hat, 'skin': skin, 'hair': hair, 'hairStyle': hs,
         'shoe': '#2a1e16', 'face': face}
    if hatCol: d['hatCol'] = hatCol
    return d
cast = {
  # the two young couples in the car (November 1966): Roger and Linda Scarberry, Steve and Mary Mallette
  'roger': {**who('Roger', 'anorak', '#7a2a22', '#2a1c12', 'slick'), 'accent2': '#d8d0bc'},
  'linda': {**who('Linda', 'sweater', '#c88a3a', '#4a2a16', 'bob', '#efd2b4', lashes=True), 'accent2': '#8a2a22'},
  'steve': {**who('Steve', 'sweater', '#2a3a5a', '#3a2a1a', 'fringe'), 'accent2': '#c8c0a8'},
  'mary':  {**who('Mary', 'sweater', '#7a9ab8', '#c89a5a', 'bob', '#f0d4b8', lashes=True), 'accent2': '#efe8d6'},
  # the desk deputy at the station; townspeople who saw it later; the bridge investigators; a writer at night
  'deputy': {**who('A deputy', 'suit', '#3a4232', '#2a2018', 'slick', trouser='#2e3428', acc='#1a1a1a', hat='captain', hatCol='#2a3024'), 'accent2': '#c8a03a'},
  'man1':   {**who('A man', 'anorak', '#5a4a32', '#3a2a1a', 'slick', trouser='#3a3430')},
  'man2':   {**who('A man', 'suit', '#4a4a4e', '#6a6460', 'bald', trouser='#2e2e32', acc='#6a2a22', moustache=True)},
  'woman1': {**who('A woman', 'sweater', '#6a3a4a', '#2a1e14', 'bun', '#efd2b4', lashes=True), 'accent2': '#efe8d6'},
  'eng1':   {**who('An investigator', 'suit', '#3a3e48', '#2a2420', 'slick', trouser='#2a2e36', acc='#2a3a5a')},
  'eng2':   {**who('An investigator', 'shirt', '#e8e4da', '#5a4a3a', 'fringe', trouser='#3a3430', acc='#4a4a52')},
  'writer': {**who('A writer', 'suit', '#5a4632', '#2a2018', 'slick', trouser='#3a3026', acc='#7a2a22')},
}
S = []
def shot(line, frm, view, hand, **k):
    d = {'line': line, 'set': 'point_pleasant', 'view': view, 'cast': [], 'camera': {'move': 'static', 'handheld': 0}, 'hand': hand}
    if frm: d['from_word'] = frm
    d.update(k); S.append(d)
# l1 THE HOOK: frame 0 is the creature already flying over the speeding car, eyes lit, wings beating; then the eyes in the rear
# window behind the frightened couple in the back seat; the chase from the side; the speedometer needle going past 100
shot('l1', None, 'road_night', 'hook_chase')
shot('l1', 'glowing', 'road_night', 'rear_eyes')
shot('l1', 'chased', 'road_night', 'chase_side')
shot('l1', 'hundred', 'road_night', 'speedo')
# l2 where and when: the river town at night (the bridge's lights over the Ohio, the map); November 1966: the car coming round
shot('l2', None, 'bridge_dusk', 'river_night', overlay={'type': 'map', 'lat': 38.84, 'lon': -82.14, 'span': 6, 'label': 'Point Pleasant, West Virginia', 'from_word': 'Point'})
shot('l2', 'November', 'road_night', 'car_comes', overlay={'type': 'calendar', 'date': '1966-11-15', 'from_word': 'November'})
# l3 the drive past the old wartime plant: the fence, the power house and its chimney; "World War Two": the DANGER sign, the chimney
shot('l3', None, 'plant', 'drive_plant')
shot('l3', 'World', 'plant', 'plant_sign')
# l4 in the headlights, a figure: through the windscreen; closer, its eyes catch the light; "with huge wings": they open
shot('l4', None, 'road_night', 'windshield')
shot('l4', 'figure', 'road_night', 'figure_close')
shot('l4', 'with', 'road_night', 'wings_open')
# l5 they floor it; it takes off; it keeps pace with them all the way to town
shot('l5', None, 'road_night', 'floored')
shot('l5', 'It#2', 'road_night', 'takeoff')
shot('l5', 'and', 'road_night', 'pace_high')
# l6 the police station: the car slides in, the four run up the steps
shot('l6', None, 'town_night', 'police')
# l7 more people see it (pointing up at a shape crossing the moon over the rooftops); the papers call it Mothman
shot('l7', None, 'town_night', 'witnesses')
shot('l7', 'The', 'town_night', 'papers', overlay={'type': 'newspaper', 'masthead': 'THE EVENING NEWS', 'date': 'November 1966', 'headline': "'MOTHMAN' SEEN AGAIN", 'subhead': 'Couples say red-eyed creature chased car near TNT area', 'from_word': 'papers'})
# l8 a year of sightings: it sits on the plant's chimney against the moon
shot('l8', None, 'plant', 'chimney')
# l9 December 15, 1967 (calendar), the Silver Bridge at rush hour; along the deck under the chains; it falls
shot('l9', None, 'bridge_dusk', 'bridge_dusk', overlay={'type': 'calendar', 'date': '1967-12-15', 'from_word': 'December'})
shot('l9', 'the#2', 'bridge_dusk', 'bridge_deck')
shot('l9', 'collapsed', 'bridge_dusk', 'collapse')
# l10 forty-six people died: the river after dark, the gap between the shores, the searchers' lights on the water
shot('l10', None, 'bridge_dusk', 'aftermath')
# l11 one cracked eyebar in the hangar; close on the crack; a writer at night, red eyes in the window behind him
shot('l11', None, 'hangar', 'eyebar')
shot('l11', 'cracked', 'hangar', 'crack')
shot('l11', 'But', 'writer', 'writer')
# l12 the scientists' answer: a sandhill crane standing in the headlights, its red crown; the theory cards
shot('l12', None, 'road_night', 'crane', overlay={'type': 'cards', 'items': [{'label': 'Sandhill crane', 'icon': 'crane', 'word': 'crane'}, {'label': 'Barred owl', 'icon': 'owl', 'word': 'owl'}]})
# l13 the question: the dark woods by the road, two red eyes open; it rises over the car: loops to frame 0
shot('l13', None, 'road_night', 'loop_eyes')
shot('l13', 'dark', 'road_night', 'loop_rise')
film = {'title': 'A Creature Chased Their Car at 100 MPH 😨 #shorts', 'script': 'hand.js', 'voice': 'en-US-AndrewMultilingualNeural', 'look': 'real',
        'lead': 0, 'tail': .3, 'gaps': {'l2': .2, 'l6': .15, 'l8': .25, 'l9': .3, 'l10': .3, 'l11': .45, 'l12': .3, 'l13': .35}, 'luma_min': 34,
        'keywords': ['Mothman', 'red', 'hundred', 'Silver', 'Bridge', 'Forty-six', 'cracked', 'warning', 'crane', 'owl', 'dark'],
        'cast': cast, 'sets': {'point_pleasant': {}}, 'shots': S}
json.dump(film, open(os.path.join(HERE, 'film.json'), 'w'), indent=1, ensure_ascii=False)
print(len(S), 'shots')
