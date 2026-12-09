# Paper Mystery Cartoon 纸片悬疑卡通 — Style Prompt

Made from a blank page; techniques from Paper Pop-up Book (paper-popup) in Lemo-Opuscar, borrowing from Comic History Cartoon (comic-history).
Default size: 1080×1920 (vertical Shorts).

> Original cut-paper cartoon people, round-headed and big-eyed, act out history's unsolved mysteries inside a full-size, really lit 3D world: dusk, fog, lantern light, real shadows thrown by paper. One warm storyteller tells it like a campfire story and voices the characters too.
> References (grammar only): cut-out TV cartoons (flat construction-paper characters, stepped poses, a round head that carries the acting); narrated "history in 60 seconds" Shorts (a hook in the first line, 2–3-word pop captions, one punch word); horror-lite lighting from children's adventure films (one practical light against a cold night). Never copy any show's characters, designs, logos, music or type, and never name them in a film.

## 1. Essence, and what it is not

- **Flat paper people in a real world.** Every character is a stack of separate flat cards (body, head, hat, arms, legs) a few millimetres apart; the world around them is modelled, life-size (metres), lit and shadowed. Paper casts cut-out-shaped shadows on real ground.
- **The face carries the story.** A big round head with a full expression system (eyes, iris, lids, brows, mouth, blush, sweat). Every beat of the narration has a matching expression; the face is never neutral when the story is not.
- **One practical light against the dark.** Dusk or night, a low warm key, cool sky fill, and a light someone carries (lantern, torch, candle) that is a real shadow-casting light.
- **Detail at three distances.** Silhouette from far, construction (seams, hoops, frames, buckles) in a medium shot, surface (grain, felt, twill, wear, pebbles) in a close-up. A frame never holds a plain flat object larger than a fifth of the screen.
- **A campfire storyteller.** One narrator, conversational and warm, hushing for the mystery word; the story is told, not dramatised by a cast.

Not Paper Pop-up Book (no book, no desk, no macro scale: the paper people stand in a life-size world). Not Comic History Cartoon (no map, no panels, no split pins: characters act in 3D space). Not a 3D cartoon (nothing on a character is modelled round). Not a copy of any TV cartoon's characters.

## 2. Materials & rendering

- **Character cards**: Canvas2D drawings at 600 px per metre, held at **2× resolution** (1200 px/m) so a head filling the frame stays crisp. Each card: flat construction-paper fill, a faint light rim inside the scissor edge, one warm near-black ink line (4–5 px), a shared fibre grain on top (`source-atop`). Shapes are cut as short straight facets with jitter, never perfect curves.
- **Shading on paper is printed, not lit**: one hard crescent of shade on the side away from the key (head, sleeves, hat crown, hand), plus the real light on top. Keep the crescent on the same side on every part.
- **Detail pass (rule)**: every part a close-up can see gets construction and surface. Faces: iris with a lighter lower half and two catch-lights, a soft shadow from the upper lid on the eyeball, hair strands, brow hair, stubble, freckles, a shade under the nose. Clothes: twill on wool, seams as dashed stitches, buttons with a highlight and buttonholes, rubbed-light hems with loose fibres, patches with cross-stitches, shadows under flaps and collars. Hands: the back of a loose fist, knuckle line and highlights, finger splits, thumb on the body side, a linen cuff. Shoes: tongue, strap, bevelled brass buckle, sole, welt stitching, a polish glint. Hats: felt speckle, crown dent, band stitches, worn brim edge.
- **Cards in 3D**: planes with `alphaTest` and `alphaToCoverage` (MSAA smooths the scissor edges), `MeshDepthMaterial`/`MeshDistanceMaterial` with the same map so shadows are the cut-out silhouette, layers 3–20 mm apart so light throws small shadows between them.
- **A carried light source** is a real PointLight with shadows (2048 map, bias about −0.006, normal bias 0.04) inside an **unlit** card (MeshBasicMaterial): the light never blows its own card out. When the flame dies, the light, the glow sprite and the glass colour go down together.
- **World**: modelled props with real construction (barrel staves bulging on a lathe profile, iron hoops, lids; wheels with hub and spokes; houses with corner posts, sill beam, frames, mullions, shutters, barge boards). Wood and thatch use their colour texture as a bump map. Ground: a 60 m map plus a 1 m detail texture tiled at two scales (crumbs, pebbles, cracks) and real 3D pebbles (0.8–3.6 cm, warm grey, smooth) and twigs only where the light falls.
- **Render**: three.js, Neutral tone mapping, supersampling 2× (pixel ratio 2 and post `ssaa: 2`), **no screen-space AO** (see §9), key shadow map 4096, physical depth of field, light bloom, vignette and warmth. Grain in the final encode (ffmpeg `noise=alls=4:allf=t`).

## 3. Colour logic

- **Dusk is the home key**: a burnt-orange horizon, violet shadows and fog, warm lantern pools. Day is allowed for "before" beats; full night for the darkest beat.
- Characters wear earthy period colours (wool greens, browns, linen white) so they sit in the world; skin warm; one saturated scarf or sash per character as their marker.
- **Gold is the accent**: brass buckles, the lantern flame and the key word in a caption. Nothing else is gold.
- Ink is one warm near-black; never pure black. Shadow areas go violet, not grey.

## 4. Type & subtitles

- Captions: a chunky rounded display face (e.g. Lilita One, OFL), cream fill, thick dark outline plus a drop line, 2–3 words at a time, auto-fit to 86 % of the width, at 72 % of the frame height (lower, about 84 %, when a reveal sits behind them).
- Each word pops when it is spoken (0.55 → 1.12 → 1.0 in about 0.2 s, a small tilt that settles), timed from the narrator's word boundaries. The one punch word of a line is gold.
- In-world text is carved, painted or written on a real prop (letters cut into a post with a bump map), in the period's hand; it must read on screen at its smallest size.
- Hold rule: ≥ max(1.8 s, speech + 0.6 s).

## 5. Motion quality

- 24 fps. **Poses on twos** (12 poses a second, the cut-out feel); **positions, camera, light and physics on ones** (stepped positions jitter).
- Walks: legs swing in the card plane, the body drops so a foot stays on the ground; arm swing opposite. Runs lean forward with a bigger swing.
- Acting follows the narration word by word: the beat change lands on the word that causes it.
- Shock grammar: a 2-frame head pop, hat jumps off and lands back, arms fly up, a small hop with a landing squash, things in the hands fly (physics, a bounce, they come to rest).
- Faces redraw only when the expression changes (cache the key).
- Never moves: the world (houses, posts), except wind in grass and drifting fog.

## 6. Camera grammar

One virtual camera keyed per shot; a cut is a new key list, with a 2-frame dip to dark on the cut.

| Move | What it expresses | Can serve |
|---|---|---|
| Tracking beside a walk, subject centred | going somewhere with them | an arrival; a journey; a routine |
| Low 3/4 push-in | unease building | a first doubt; a sound; a feeling of being watched |
| Insert on the clue, then a pull-back reveal | the clue is the event | a word, a mark, an object left behind |
| Frontal reaction, slight handheld breath | the character's mind | fear; realisation; a lie found out |
| From behind the dropped object toward the fleeing figure | the place keeps the secret | an escape; a disappearance; an ending |
| Wide from fog, figure small | scale and loneliness | aftermath; time passing |

Focus always on the subject's face (or the clue in an insert). The subject never touches the frame edge unless the move is an exit. Continuity: a figure's position at the end of one shot is where it starts in the next. Allowed transitions: hard cuts on a sound, dip to dark; never dissolves.

## 7. Sound palette

- **Narrator**: one storyteller voice (neural TTS, e.g. a warm US male), each line with its own pace and pitch: brisk for setup, slower and lower for the mystery, a hushed beat alone on the key word. The narrator also voices the character's lines in the same voice.
- **Score** made from the event list: pizzicato on footsteps, a low drone plus a tremolo cluster rising under the clue and stopping dead on the shock, a short brassy stab, a comic descending pizzicato run, a slow low pulse for unease.
- **Foley**: dirt footsteps, paper rustle when a card moves fast, lantern creaks, metal and glass clank, a whoosh on a jump, a thump on landing, a flame guttering out.
- **Ambience**: wind, distant sea, crickets for dusk; silence plus wind for the last beat.
- **Mix**: narrator warmed (a little chest, less fizz, light room), compressed; music and bed ducked to about 0.4 under speech; −14 LUFS integrated, true peak −1.5 dB.

## 8. Native moves

- **The clue reveal.** An insert on the carved, written or left-behind thing; the camera pulls back until the whole clue reads, the narrator hushes on it. *Fits content like:* a name on a wall; a diary's last page; a ship's empty logbook.
- **The dropped light.** The character drops the light in shock; it falls with physics, bounces and lies on its side lighting the ground while the figure runs into the dark; the flame dies on the last word. *Fits content like:* a vanished colony; a lighthouse keeper missing; a mine that went quiet.
- **The face turns.** One held close-up where the expression changes from calm to fear in a few poses: brows go up at the inner ends, pupils shrink, a sweat drop slides. *Fits content like:* a letter read aloud; a noise behind; a count that comes up short.
- **The empty village.** Lit windows with no one in them, fog moving through, one figure walking a lane. *Fits content like:* a ghost town; an abandoned ship's deck; a castle the night before a disappearance.

## 9. Pitfalls of the medium

- **Brows drawn backwards read angry.** Worry = inner ends up; check each expression on a sheet.
- **Lid lines across the eye look like glasses.** Clip lids to the eye shape.
- **Soft close-ups.** Cards at 1:1 resolution blur when a head fills the frame → draw at 2×; supersample the render.
- **Jagged cut-outs.** `alphaTest` alone stair-steps → `alphaToCoverage` on an MSAA target, plus supersampling.
- **A mitten line reads as a frowning mouth.** Any curve on a round shape reads as a face; draw hands as hands.
- **A light inside a lit card blows it out** → the card is unlit; a held light is placed just behind the fist so the fingers close over its ring.
- **A floating prop.** A held object (lantern, torch, letter) is never moved by script on its own to make an insert look good: it stays in the hand, and the insert is framed so the hand or arm that holds it is in shot. Only a thrown or dropped object leaves the hand, with physics. Review every shot for "who is holding this?".
- **Ghost rectangles round paper parts.** GTAO (and any pass drawn with an override material) ignores `alphaTest`, so every card shows as its full rectangle: faint boxes round lanterns and hands. Keep AO off; contact shade comes from the shadow maps.
- **Hard cuts across the face from a carried light.** Lowering a held light's shadow near plane makes the character's own arm and body cards throw hard diagonal shadows over the face and coat. Keep the default near (0.5 m) so the holder's own cards don't shadow themselves; accept a warm fist.
- **Point-light shadow acne on thin cards** → negative bias and a normal bias; turn off shadow casting for the lantern's own card.
- **Flat-shaded pebbles glint blue under a cool fill** → smooth, warm-grey, small.
- **Characters walk through props.** Check every frame: the root's XZ position against each prop's footprint (radius 0.3 m) before rendering; route paths through gaps.
- **Stepped positions jitter.** Only poses on twos; positions continuous.
- **A night face goes black** → a cool fill light from the camera side.
- **Trees or houses block the camera** → keep a clearing round the action; check the camera path, not only the subject.
- **Text stretched on a narrow face** (a post) → letters upright, stacked, scaled to the face's aspect.
- **Captions overflow** → auto-fit; move them below a reveal.

## 10. Engine

In `demo/` (three.js r170 + Canvas2D): `paper.js` (cut shapes `cutEllipse`/`cutPoly`, `card`, `grain`, `twill`, `buckle`, `stitch`; character drawings `drawHead(x, {emo, look, blink, k, drip})` with presets proud/happy/worried/scared/shock/whistle/curious/squint, `drawBody`, `drawLeg`, `drawArm(x, seed, side)`, `drawHat`, `drawLantern`; `RES`, `cvHi`), `main.js` (renderer and post set-up, card meshes, the settler rig with `face()`, `lantern()`, `sync()`, `rest()`; world: ground detail shader, pebbles, houses with trim, barrels, wheel, carved post, sky, mist; `setMood(false|true|'dusk')`; `caption()`), `move.js` (an acted, narrated scene: word-timed beats, gait, escape route, dropped-lantern physics, shots, captions, events, collision `CHECK`), `narrate.py` (edge-tts lines with rate/pitch and word timings), `mix_move.py` (score, foley and mix from the event list), `check.mjs` (collision check). A new scene is a new file shaped like `move.js`, loaded by a `?m=` mode in `main.js`.

## 11. Variation space

You decide the mystery, the place and period, the cast (one to three characters, new designs each film: change hats, hair, clothes, colours), the beats, the shots and the palette within the colour logic.

- Structures: **the countdown** (each beat is one thing that went missing, the last is the person); **two times** (the same place busy, then empty, cut on the same framing); **the witness** (a character tells what they saw, we see it, then the twist).
- Openings: **the clue first** (an insert on the mark, then who found it); **mid-run** (someone fleeing, then rewind); **the ordinary day** (a sunny wide, everything fine).
- Endings: **the light dies** (black on the last word); **the camera rises** (the place small in fog, one window still lit); **the question to camera** (the narrator asks what you think, a beat of silence, cut).

---

How the demo was made (story, shots, score, build): [DEMO.md](DEMO.md). Read it after your treatment exists.
