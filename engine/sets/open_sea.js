// Set: the open ocean. A two-masted sailing ship (brigantine), a second ship, a steamer, a ship's boat with oars.
// From The Mary Celeste (1872). Ships float on the swell; deck views ride the ship (camera and cast in the ship's own frame).
import { THREE, v, lerp } from '../core.js';
import { SEA, seaH, seaSet, makeShip, makeSteamer, makeBoat, FLARE } from './sea_kit.js';
export const desc = 'The open ocean: a two-masted sailing ship (can be a ghost ship with torn sails and nobody aboard), a second ship, a smoking steamer, a small rowing boat. Views from the air, from the water, and on deck.';
export const opts = { ship_name: 'name painted on the main ship (e.g. MARY CELESTE)', ship_port: 'home port on her stern', ghost: 'true = torn sails, empty boat chocks', other_name: 'name of the second ship', steamer_name: 'name of the steamer' };
export function build(E) {
const G = new THREE.Group(); E.scene.add(G);
const O = E.opts || {};
const SHIP = makeShip({ name: String(O.ship_name || 'THE SHIP').toUpperCase(), port: String(O.ship_port || '').toUpperCase(), set: O.ghost ? 'ghost' : 'full' }); G.add(SHIP.G);
const OTHER = makeShip({ name: String(O.other_name || 'THE OTHER').toUpperCase(), port: '', set: 'full', hull: '#2a3a2a', seed: 11 }); G.add(OTHER.G);
const STEAM = makeSteamer({ name: String(O.steamer_name || '').toUpperCase(), ports: true }); G.add(STEAM.G);
const BOAT = makeBoat({ seed: 5 }); G.add(BOAT.G);
const sail = (s, t, x, z, yaw, o = {}) => { s.G.visible = true; s.G.position.set(x, 0, z); s.G.rotation.set(0, yaw, 0); s.float(t, o); };
const steam = (t, x, z, yaw) => { STEAM.G.visible = true; STEAM.G.position.set(x, 0, z); STEAM.G.rotation.set(0, yaw, 0); STEAM.float(t, {}); STEAM.fx(t, 1, -1); };
const dY = z => SHIP.deckY(z);
const deck = { obj: () => SHIP.body, ground: (x, z) => SHIP.deckY(z), ride: .8 };
const boatR = { obj: () => BOAT.body, ground: () => .35, ride: 0, camWorld: true };
const views = {
  ship_wide: { desc: 'Three-quarter view of the sailing ship on the swell, sails full (or torn if ghost). The classic establishing shot.', mood: 'day', sea: { amp: 1.0 },
    cam: u => [v(lerp(17, 15, u), 4 + seaH(16, 22) * .3, lerp(23, 21, u)), v(0, 7, 0), 46], frame(t) { sail(SHIP, t, 0, 0, -.15, { roll: 1.1 }); } },
  ship_aerial: { desc: 'High over a vast empty ocean, one tiny ship adrift. Good for "in the middle of the Atlantic".', mood: 'day', sea: { amp: 1.1 },
    cam: u => [v(lerp(-50, -44, u), lerp(70, 64, u), lerp(70, 62, u)), v(0, 2, 0), 40], frame(t) { sail(SHIP, t, 0, 0, -.9, { roll: 1.2 }); } },
  ship_telephoto: { desc: 'Long lens from far away: the ship yawing on the swell, as seen through a spyglass (pair with a spyglass overlay).', mood: 'day', sea: { amp: 1.1 }, handheld: 2,
    cam: u => [v(lerp(64, 60, u), 5 + seaH(64, 70) * .6, lerp(70, 66, u)), v(0, lerp(9, 9.5, u), 0), lerp(27, 24, u)], frame(t) { sail(SHIP, t, 0, 0, -1.25 + Math.sin(t * .4) * .1, { roll: 1.3 }); } },
  ghost_fog: { desc: 'The ship ploughs out of thick fog toward camera, the camera skimming the waves. Eerie opening.', mood: 'fog', sea: { amp: 1.0 }, handheld: 2.5,
    cam: u => { const x = lerp(19, 15, u), z = lerp(37, 30, u); return [v(x, lerp(2.2, 3.4, u) + seaH(x, z) * .35, z), v(lerp(-1.5, -1, u), lerp(11, 10.5, u), lerp(3, 4, u)), 54]; }, frame(t) { sail(SHIP, t, 0, t * .8, -.15, { roll: 1.3 }); } },
  ship_storm: { desc: 'The sailing ship heeling in a storm, big grey seas and rain.', mood: 'storm', rain: 1, wind: .8, sea: { amp: 2.4, foam: 1.4 }, bob: 1,
    cam: u => [v(lerp(22, 19, u), 3 + seaH(20, 26) * .5, lerp(28, 25, u)), v(0, 6, 0), 48], frame(t) { sail(SHIP, t, 0, 0, -.25, { roll: 2, pitch: 1.6 }); } },
  ship_night: { desc: 'The ship at night under the moon, dark sails against the sky.', mood: 'night', sea: { amp: .8 },
    cam: u => [v(lerp(20, 17, u), 3.5, lerp(26, 23, u)), v(0, 7, 0), 46], frame(t) { sail(SHIP, t, 0, 0, -.2, { roll: 1 }); } },
  deck: { desc: 'On the main deck amidships, looking aft toward the cabin and the wheel. People stand on deck.', mood: 'day', sea: { amp: .9 }, handheld: 1, ride: deck,
    cam: u => [v(lerp(2.6, 2.4, u), dY(-2) + 1.7, lerp(1.5, .9, u)), v(-.3, dY(-6) + 1.2, -6.4), 46], spots: { a: [.6, -5.2], b: [-1.0, -6.3], c: [1.4, -7.4], d: [-.4, -8.4], center: [0, -6], pair_l: [.5, -6.0], pair_r: [1.5, -5.5] }, frame(t) { sail(SHIP, t, 0, 0, 0, { roll: .8 }); } },
  deck_aft: { desc: 'High over the stern deck: the wheel spinning, the whole deck visible. Good for showing the crew all together, then empty.', mood: 'day', sea: { amp: .9 }, handheld: 1, ride: deck,
    cam: u => [v(lerp(7.4, 7.0, u), dY(-6.6) + lerp(3.3, 3.15, u), lerp(-6.5, -6.8, u)), v(-.4, dY(-6.6) + 1.15, -6.8), 50], spots: { a: [-1.1, -8.5], b: [-1.1, -7.7], c: [-1.1, -6.8], d: [-1.1, -6.0], e: [-1.1, -5.2], f: [.7, -5.1], g: [.7, -8.3], h: [.7, -7.4], i: [.7, -6.5], j: [.9, -5.8] }, frame(t) { sail(SHIP, t, 0, 0, 0, { roll: 1 }); SHIP.wheel.rotation.z = Math.sin(t * 1.3) * .9 + t * .4; } },
  wheel: { desc: 'At the ship\'s wheel: one person steering, the empty sea behind.', mood: 'day', sea: { amp: .9 }, handheld: 1, ride: deck,
    cam: u => [v(lerp(2.8, 2.5, u), dY(-12) + 1.6, lerp(-10.4, -10.8, u)), v(0, dY(-14) + 1.3, -14.3), 44], spots: { a: [0, -13.6] }, frame(t) { sail(SHIP, t, 0, 0, 0, { roll: .8 }); SHIP.wheel.rotation.z = Math.sin(t * .9) * .4; } },
  boarding: { desc: 'From the water: a rowing boat under the ship\'s black side, people in the boat looking up and calling out.', mood: 'day', sea: { amp: .9 },
    cam: u => [v(lerp(12.5, 12, u), 2.0 + seaH(12, 8) * .4, lerp(8.6, 8.1, u)), v(4.6, 3.0, 1.4), 46], ride: boatR, spots: { a: [0, -.9], b: [0, .4] },
    frame(t) { sail(SHIP, t, 0, 0, 0, { roll: .8 }); BOAT.G.visible = true; BOAT.float(t, 6.2, 2.0, .7); BOAT.G.rotation.y = .1; } },
  boat_rowing: { desc: 'Behind a small rowing boat on the open sea, people rowing away; the big ship far behind.', mood: 'grey', sea: { amp: 1.0 },
    cam: u => { const z = lerp(-30, -38, u); return [v(-1.0, 4.4, z - 19), v(0, 1.6, z), 46]; },
    frame(t, u) { const z = lerp(-30, -38, u); sail(SHIP, t, 6, 40, -.4, { roll: 1 }); BOAT.G.visible = true; BOAT.float(t, 0, z, 1); BOAT.G.rotation.y = Math.PI; BOAT.oars.forEach((o, i) => { o.rotation.x = Math.sin(t * 3) * .5; o.rotation.y = Math.cos(t * 3) * .3 * (i ? 1 : -1); }); },
    spots: { a: [0, -.6], b: [0, .5] } },
  two_ships: { desc: 'Two sailing ships on the same sea: the second ship spotting the first in the distance.', mood: 'day', sea: { amp: 1.1 },
    cam: u => [v(lerp(80, 76, u), 6, lerp(62, 58, u)), v(28, 6, 18), 34], frame(t) { sail(SHIP, t, 0, 0, -1.2, { roll: 1.2 }); sail(OTHER, t, 60, 40, .9, { roll: 1 }); } },
  other_deck: { desc: 'On the deck of the second ship: a sailor at the rail looking out (good with binoculars or a spyglass prop).', mood: 'day', sea: { amp: 1.1 }, handheld: 1.5, ride: { obj: () => OTHER.body, ground: (x, z) => OTHER.deckY(z), ride: .7 },
    cam: u => [v(-1.4, OTHER.deckY(9) + 1.75, lerp(12.6, 12.2, u)), v(1.6, OTHER.deckY(9) + 1.5, 8.6), 44], spots: { a: [1.6, 8.8], b: [-.4, 5.6] }, frame(t) { sail(OTHER, t, 60, 40, .9, { roll: 1 }); } },
  steamer: { desc: 'A steamship crossing the frame, smoke pouring from her funnel.', mood: 'grey', sea: { amp: 1.0 },
    cam: u => [v(lerp(50, 44, u), 5, 60), v(0, 5, 0), 40], frame(t, u) { steam(t, lerp(-14, 10, u), 0, Math.PI / 2); } },
  empty_sea: { desc: 'Nothing but the grey ocean to the horizon. Good for "never seen again".', mood: 'grey', sea: { amp: 1.2 },
    cam: u => [v(0, 3 + seaH(0, 0) * .4, lerp(0, -4, u)), v(0, 3, -100), 50] },
  flare_sea: { desc: 'A red flare rising from a ship at dusk.', mood: 'dusk', sea: { amp: 1.0 },
    cam: u => [v(30, 4, 40), v(0, lerp(8, 20, u), 0), 46], frame(t, u, sh) { sail(SHIP, t, 0, 0, -.6); FLARE.set((t - sh.t0) / 1.3, v(0, 4, 0), v(-4, 34, -6)); } },
};
// the rowing boat: the cast sits in the boat, the camera stays in the world frame
views.boat_rowing.ride = { obj: () => BOAT.body, ground: () => .35, ride: 0, camWorld: true };

return { group: G, views, seaY: 0, ground: () => 0, SHIP, OTHER, BOAT, STEAM, sail,
  reset(t, sh) { SEA.y = 0; for (const s of [SHIP, OTHER, BOAT]) s.G.visible = false; STEAM.hide(); FLARE.set(0); },
  lights() {},
  marks: { ship: v(0, 6, 0) } };
}
