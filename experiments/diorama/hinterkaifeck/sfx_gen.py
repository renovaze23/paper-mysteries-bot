# Recorded-sounding effects and beds for the teaser, made once with ElevenLabs sound generation and kept in sfx/ (wav, 48 kHz).
# sfx.py places them on the timeline. Run from anywhere: python sfx_gen.py [names...]   (existing files are kept unless named)
# The API key is never in this file: the network proxy adds it to requests for api.elevenlabs.io.
import json, os, subprocess, sys, urllib.request
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, 'sfx'); os.makedirs(OUT, exist_ok=True)
S = {   # name: (prompt, seconds, loop)
  'wind':        ("Cold winter night wind over snowy open farmland, soft gusts whistling through old wooden farm buildings, lonely, no music", 30, True),
  'forest':      ("Quiet snowy pine forest at dusk in winter, a few distant crows cawing, light breeze in the trees, no music", 15, True),
  'snow_steps':  ("Slow footsteps of one person crunching through deep fresh snow, close up, steady walking pace", 8, False),
  'attic_steps': ("Heavy slow footsteps on old creaking wooden attic floorboards heard from the room below, muffled through the ceiling: a few steps, a pause, steps going back, boards groaning under the weight", 6, False),
  'search':      ("Rummaging through wooden drawers and cupboards in an old farmhouse kitchen, drawers pulled open, objects pushed aside, a worried hurried search", 5, False),
  'clock':       ("An old pendulum wall clock ticking slowly in a silent room", 10, True),
  'barn':        ("Inside an old wooden barn at night: cows shifting and breathing, straw rustling, wooden beams creaking, no music", 20, True),
  'drone':       ("Dark ominous low cinematic drone, deep rumble, unsettling and slowly building tension, horror atmosphere, no melody", 22, False),
  'heartbeat':   ("Slow heavy deep heartbeat, tense, close", 8, True),
  'barn_door':   ("An old heavy wooden barn door creaking slowly open on rusty hinges", 3, False),
  'stairs':      ("Slow heavy footsteps climbing creaky old wooden stairs in a farmhouse at night", 4, False),
  'child_cry':   ("A small toddler crying alone in a dark bedroom, heard from the next room", 6, False),
  'body_fall':   ("A heavy body falling onto straw and a wooden barn floor, dull thump", 1.5, False),
  'thud':        ("One heavy dull muffled thud of a blunt wooden tool striking, single impact", 1, False),
  'lantern':     ("A metal oil lantern dropped onto a wooden floor, clatter and glass rattle", 2, False),
  'dog':         ("A farm dog barking far away at night, distant and echoing over snow", 4, False),
  'owl':         ("An owl hooting in the distance on a still winter night", 4, False),
  'stinger':     ("Deep cinematic horror impact boom with a long dark reverb tail", 4, False),
  'riser':       ("Eerie reverse whoosh riser building into a hit, horror trailer", 3, False),
  'house_creak': ("An old wooden farmhouse settling and creaking quietly at night", 6, False),
  'cow':         ("A cow mooing anxiously inside a barn", 3, False),
  'maid_gasp':   ("A woman's short frightened gasp in a quiet room", 1.5, False),
}
def gen(name):
    prompt, secs, loop = S[name]; body = {'text': prompt, 'duration_seconds': secs, 'prompt_influence': .45, 'model_id': 'eleven_text_to_sound_v2'}
    if loop: body['loop'] = True
    r = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', data=json.dumps(body).encode(),
                               headers={'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'})
    mp3 = os.path.join(OUT, name + '.mp3'); open(mp3, 'wb').write(urllib.request.urlopen(r, timeout=300).read())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '48000', '-ac', '2', os.path.join(OUT, name + '.wav')], check=True); os.remove(mp3)
    print('made', name)
names = sys.argv[1:] or [n for n in S if not os.path.exists(os.path.join(OUT, n + '.wav'))]
for n in names:
    try: gen(n)
    except Exception as e: print('FAILED', n, e)
