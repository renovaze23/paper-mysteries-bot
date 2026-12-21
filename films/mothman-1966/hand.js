// The Mothman (Point Pleasant, West Virginia, 1966-67) and the Silver Bridge: the hand-directed shots. Each function places the
// car, the people, the creature and the camera for its shot, every frame. World (sets/point_pleasant.js), in metres:
//   road zone at the origin: the road along x (the car drives toward +x in the lane at z = +1.6); the plant on the left (-z):
//   the gate at x -20 (its mercury lamp), the DANGER sign at (-12.5, -8.9), the power house at (-46, -32), the chimney at
//   (-24, -42), 46 m tall. Town zone: +1400 in z (Main Street along x, the police station's doors at local z -11).
//   Bridge zone: -2400 in z (the river along x, the bridge along z, towers at local z +-107, deck at 31 m). Rooms: +1600 in x.
// The creature always turns its face to the camera (it is a paper cut-out, like the people).
const PUNCH = { hook_chase: null, figure_close: 'figure', wings_open: 'huge', floored: 'floored', collapse: 'collapsed', crack: 'cracked', writer: 'warning', loop_rise: 'night' };
export function moves(s) { const p = PUNCH[s.hand]; return p ? [s.atW(p) - .04, s.atW(p) + .12] : []; }
export function setup(X) {
  const { THREE, camera, RIG, v, lerp, clamp, twos, walk, run } = X, E0 = X.E0;
  const U = X.SETS.point_pleasant, CAR = U.CAR, COP = U.COP, PL = U.PLANT, TW = U.TOWN, BR = U.BR, LAB = U.LAB, WR = U.WR;
  const ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const V = (a, b, u) => a.clone().lerp(b, u);
  const T = (x, y, z) => v(x, y, z + 1400), B = (x, y, z) => v(x, y, z - 2400), L = (x, y, z) => v(x + 1600, y, z);
  const cam = (pos, tgt, fov) => { camera.fov = fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  const faceCam = r => { const p = r.root.position; r.root.rotation.set(0, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), 0); };
  // a smooth hand-held rumble (4-7 Hz, a few frames per swing at 24 fps): the 13 Hz shake aliases into single-frame jumps in close shots
  const shakeS = (t, k) => { camera.position.x += (Math.sin(t * 27) * .6 + Math.sin(t * 41 + 1) * .4) * .012 * k; camera.position.y += (Math.cos(t * 31) * .6 + Math.sin(t * 44 + 2) * .4) * .012 * k; camera.updateMatrixWorld(); };
  const shake = (t, k) => { camera.position.x += Math.sin(t * 83) * .03 * k; camera.position.y += Math.cos(t * 71) * .03 * k; camera.updateMatrixWorld(); };
  // light: a key for faces (warm, from beside the lens), a cold rim from behind, a red light for the creature's eyes on things
  const keyL = new THREE.PointLight('#ffd2a0', 0, 9, 1.5), rimL = new THREE.PointLight('#a8c4ff', 0, 14, 1.4), redL = new THREE.PointLight('#ff2a14', 0, 8, 1.8); X.scene.add(keyL, rimL, redL);
  function key(p, k = 3, col = '#ffd2a0', side = -.8, up = .6, back = 1.6) { const d = camera.getWorldDirection(v(0, 0, 0)), sd = v(-d.z, 0, d.x).normalize(); keyL.distance = 9; keyL.color.set(col); keyL.position.copy(p).addScaledVector(d, -back).addScaledVector(sd, side).add(v(0, up, 0)); keyL.intensity = k; }
  function rim(p, k = 3, col = '#a8c4ff', dist = 2.4) { const d = camera.getWorldDirection(v(0, 0, 0)); rimL.distance = 14; rimL.color.set(col); rimL.position.copy(p).addScaledVector(d, dist).add(v(.8, 1.6, 0)); rimL.intensity = k; }
  function red(p, k) { redL.position.copy(p); redL.intensity = k; }
  // the moon: far off along a direction from the camera, a little up
  function moonAt(dir, s = 16) { const d = dir.clone().normalize(); U.moon(true, camera.position.clone().addScaledVector(d, 620), s, camera.position); }
  // the car on the road: x along the road, its speed (m/s) for the wheels; the four inside
  const LANE = 1.6;
  function drive(x, z = LANE, a = 0, sp = 1, on = 1, brake = 0) { CAR.g.visible = true; CAR.set(v(x, 0, z), a, x, sp); CAR.lights(on, 1, brake); CAR.g.updateMatrixWorld(true); }
  const SEATS = { roger: 'fl', linda: 'fr', steve: 'rl', mary: 'rr' };
  function seat(id, emo = 'scared', look = [0, 0], t = 0, k = .93) { const r = RIG[id]; if (!r) return; r.root.visible = true; const p = CAR.g.localToWorld(CAR.seats[SEATS[id]].clone().add(v(0, -.03, 0)));
    r.root.position.copy(p); r.root.scale.setScalar(k); r.rest(); faceCam(r); r.face({ emo, look, k: twos(t) }); }
  function stand(id, p, o = {}) { const r = RIG[id]; if (!r) return r; r.root.visible = true; r.root.position.copy(p); r.root.scale.setScalar(o.k || 1); r.rest(); faceCam(r); if (o.yaw) r.root.rotation.y += o.yaw; r.face({ emo: o.emo || 'calm', look: o.look || [0, 0], k: twos(o.t || 0) }); return r; }
  // the creature: m(o) with p (feet), the camera as what it faces
  let MO = null; const moth = o => { MO = o; };
  const xc = t => -40 + 27 * t;   // the chase: the car's x along the road at film time t (hook and loop)
  const H = {
    _frame({ t }) { MO = null; U.MOTH.body.visible = true; U.MOTH.wings.forEach(w => w.visible = true); keyL.intensity = rimL.intensity = redL.intensity = 0; for (const r of Object.values(RIG)) if (r.root) r.root.scale.setScalar(1); },

    // ---------------- l1 THE HOOK ----------------
    // frame 0: night, the car coming at us flat out, headlights blazing; over it and just behind, the creature with its wings
    // spread and beating, red eyes lit. The camera runs backwards ahead of the car, low.
    hook_chase({ t }) { return chase(t, 1); },
    // the eyes in the rear window: from the front seat, Steve and Mary in the back, terrified; behind them, through the glass,
    // the red eyes and the wings filling the window, closing in
    rear_eyes({ t, s }) {
      const a = t - s.t0, x = xc(t); drive(x, LANE, 0, 1);
      // low over the trunk, looking back: the creature right behind the car, swooping in, its eyes burning; the tail lamps' red on the road
      const c0 = CAR.g.localToWorld(v(-2.6, 1.2, .1)), mp = CAR.g.localToWorld(v(lerp(-8.2, -6.8, ss(0, 1.4, a)), .75 + Math.sin(t * 9) * .12, .15));
      cam(c0, mp.clone().add(v(0, 1.45, 0)), 50); shake(t, .25);
      moth({ p: mp, spread: 1, flap: t * 9, beat: .85, eyes: 2.6, k: 1, lean: -.1 });
      red(mp.clone().add(v(0, 1.85, 1.2)), 1.4); rim(mp.clone().add(v(0, 1.6, 0)), 6, '#a8c4ff', 2.5); key(mp.clone().add(v(0, 1.2, 0)), 1.2, '#ffd8b0', 0, -1, 1.2);
      moonAt(v(-.3, .5, -1), 15);
      return { focus: mp.clone().add(v(0, 1.8, 0)), aper: 3, mood: ['night', 'night', 0] };
    },
    // from the side, tracking with the car: trees and poles whipping past, the creature pacing it above and behind
    chase_side({ t, s }) {
      const a = t - s.t0, x = xc(t); drive(x, LANE, 0, 1);
      for (const k of ['roger', 'linda']) seat(k, 'scared', [.3, 0], t, .9);
      cam(v(x + 7.5 - a * 1.5, 1.25, 4.1), v(x - 1.8, 2.2, LANE - .3), 54); shake(t, .25);
      const mp = v(x - 4.2 + Math.sin(t * 1.3) * .4, 2.9 + Math.sin(t * 9 + 1) * .25, LANE - .3); moth({ p: mp, spread: 1, flap: t * 9, beat: 1, eyes: 1.6, lean: .1 });
      rim(mp.clone().add(v(0, 1.5, 0)), 4, '#a8c4ff', 3); red(mp.clone().add(v(1.5, 1.6, 1)), 2);
      moonAt(v(-.35, .42, -1));
      return { focus: v(x - 1.5, 2, LANE), aper: 5, mood: ['night', 'night', 0] };
    },
    // the speedometer: the needle swinging past 90 to 100, the dash lit; the road rushing in the windscreen above it
    speedo({ t, s }) {
      const a = t - s.t0, x = xc(t); drive(x, LANE, 0, 1.5); const mph = lerp(78, 101, ss(0, s.atW('hour') - s.t0 + .2, a)) + Math.sin(t * 40) * .6; CAR.speed(mph);
      const d = CAR.speedo, c = d.localToWorld(v(-.03, .07, .3)), tg = d.localToWorld(v(0, -.01, 0)); cam(c, tg, 38); shakeS(t, .12);
      red(CAR.g.localToWorld(v(0, 1.6, 0)), 1.0 + .6 * Math.sin(t * 7));
      return { focus: d.localToWorld(v(0, 0, 0)), aper: 9, maxCoc: 8, mood: ['night', 'night', 0] };
    },

    // ---------------- l2 where and when ----------------
    // the river town at night: the Silver Bridge's lamps and the traffic's lights strung over the black Ohio, the map over it
    river_night({ t, s }) {
      const a = t - s.t0; U.zone('bridge'); U.bridge(-1, a * .4);
      cam(B(-260 + a * 6, 6, 128), B(-60, 78, -40), 44);
      moonAt(v(.5, .3, -1), 18);
      return { focus: B(0, 30, 0), aper: 2, mood: ['night', 'dusk', .18], after() { X.scene.fog.density = .0011; } };
    },
    // November: the car comes round toward us on the dark road, its beams sweeping the trees
    car_comes({ t, s }) {
      const a = t - s.t0, x = -70 + 22 * a; drive(x, LANE, 0, 1); for (const k of ['roger', 'linda']) seat(k, 'happy', [0, 0], t, .9);
      cam(v(-18 + a * .3, .85, 4.2), v(-40, 1.6, 0), 40);
      moonAt(v(-.6, .35, -1), 15);
      return { focus: v(x + 2, 1, LANE), aper: 3, mood: ['night', 'night', 0] };
    },

    // ---------------- l3 past the old plant ----------------
    // the car passes the fence; behind it, the brick power house, the bunkers, the water tower and the tall chimney under the moon
    drive_plant({ t, s }) {
      const a = t - s.t0, x = -58 + 17 * a; drive(x, LANE, 0, 1);
      cam(v(-21 + a * .5, 2.3, 4.3), v(-44, 9, -24), 46);
      PL.lamp.intensity = 120; moonAt(v(.15, .33, -1), 15); rim(v(x, 1.5, LANE), 2);
      return { focus: v(-40, 5, -20), aper: 2.5, mood: ['night', 'night', 0] };
    },
    // the DANGER sign on the fence as the beams sweep over it; the camera tilts up the fence to the chimney
    plant_sign({ t, s }) {
      const a = t - s.t0, x = -58 + 17 * (t - X.P.l3); drive(x, LANE, 0, 1);
      // the look DIRECTION is interpolated, not the look point: a point lerped from 2 m to 40 m away whips the angle in a few frames
      const u = ss(.35, 2.0, a), c = V(v(-11.9, 1.45, -6.9), v(-9.5, 1.2, -3.2), u);
      const d0 = v(-12.5, 1.4, -8.9).sub(c).normalize(), d1 = v(-22, 34, -40).sub(c).normalize();
      cam(c, c.clone().add(d0.lerp(d1, u).normalize().multiplyScalar(10)), lerp(36, 46, u));
      const sweep = clamp((x + 26) / 18); key(v(-12.5, 1.4, -8.9), 9 * Math.sin(sweep * Math.PI), '#fff0d8', lerp(-3, 3, sweep), .2, 2.2);
      PL.lamp.intensity = 120; moonAt(v(-.05, .5, -1), 15);
      return { focus: V(v(-12.5, 1.4, -8.9), v(-22, 30, -40), u), aper: 4, mood: ['night', 'night', 0] };
    },

    // ---------------- l4 the figure ----------------
    // through the windscreen from the driver's seat: the hood, the beams on the road, and far ahead by the gate lamp, a figure
    windshield({ t, s }) {
      const a = t - s.t0, x = -66 + 9 * a - 1.2 * a * a; drive(x, LANE, 0, .6);
      const c = CAR.g.localToWorld(v(-.1, 1.3, -.02)), tg = CAR.g.localToWorld(v(10, 1.2, -1.1)); cam(c, tg, 46);
      moth({ p: v(-21, 0, -4.6), spread: 0, eyes: 1.6 + Math.sin(t * 2) * .2, k: 1.02 }); PL.lamp.intensity = 120; CAR.speed(30 - a * 6);
      return { focus: v(-21, 1.8, -4.6), aper: 3, mood: ['night', 'night', 0] };
    },
    // closer, low: the grey figure in the headlights, taller than a man, its eyes flaring red when the light hits them
    figure_close({ t, s }) {
      const a = t - s.t0; drive(-50 + 2 * a, LANE, 0, .2);
      const mp = v(-21, 0, -4.6); moth({ p: mp, spread: 0, eyes: lerp(1.6, 3.2, ss(0, .5, a)), k: 1.02, roll: Math.sin(t * 1.2) * .015 });
      cam(V(v(-25.6, .55, -1.4), v(-24.9, .62, -2.0), ss(0, 1.6, a)), v(-21, 1.75, -4.6), 34);
      rim(mp.clone().add(v(0, 1.5, 0)), 5, '#cfdcff', 2.5); PL.lamp.intensity = 140; red(mp.clone().add(v(.3, 1.9, .9)), 1.6);
      return { focus: mp.clone().add(v(0, 1.7, 0)), aper: 5, mood: ['night', 'night', 0] };
    },
    // the wings open, huge, in the beams; its shadow thrown long on the fence and the road behind; the car's hood in the corner
    wings_open({ t, s }) {
      const a = t - s.t0, tw = s.atW('huge') - s.t0; drive(-49, LANE, 0, 0);
      const sp = ss(tw - .25, tw + .35, a), ov = Math.sin(clamp((a - tw - .2) / .5) * Math.PI) * .08;
      const mp = v(-21, 0, -4.6); moth({ p: mp, spread: Math.min(1.08, sp + ov), flap: a * 4, beat: .12 * sp, eyes: 3, k: 1.02 });
      cam(v(-29.5, 1.1, -1.0), v(-21.3, 2.2, -4.4), 40);
      rim(mp.clone().add(v(0, 1.8, 0)), 5, '#cfdcff', 3); PL.lamp.intensity = 140; red(mp.clone().add(v(0, 2, 1.2)), 1.5);
      return { focus: mp.clone().add(v(0, 1.8, 0)), aper: 4, mood: ['night', 'night', 0] };
    },

    // ---------------- l5 the chase ----------------
    // they floor it: from the hood, through the windscreen, Roger at the wheel and Linda beside him, white-faced; the car lurches
    floored({ t, s }) {
      const a = t - s.t0, x = -49 + 4 * a * a; drive(x, LANE, 0, 1);
      seat('roger', 'shock', [0, 0], t, .92); seat('linda', 'scared', [-.4, .1], t, .92);
      cam(CAR.g.localToWorld(v(3.7, 1.5, -.15)), CAR.g.localToWorld(v(0, 1.2, 0)), 30); shakeS(t, .6 + .6 * ss(0, .3, a));
      key(CAR.g.localToWorld(v(.4, 1.2, 0)), 2.2, '#cfe8d8', 0, -.3, -1.2); red(CAR.g.localToWorld(v(.5, 1.5, -2)), 1.4);
      return { focus: CAR.g.localToWorld(v(.1, 1.2, 0)), aper: 6, mood: ['night', 'night', 0] };
    },
    // it takes off: ahead of the car, looking back: the car racing at us, and behind it the creature springing up into the air
    takeoff({ t, s }) {
      const a = t - s.t0, x = -38 + 9 * a + 6 * a * a; drive(x, LANE, 0, 1);
      const jy = 1.9 * ss(0, .8, a) + .2 * Math.sin(a * 9), mp = v(-21 + 4 * a, jy, -4.2 + 3 * a); moth({ p: mp, spread: 1, flap: a * 11, beat: 1, eyes: 2.2, lean: .15 });
      cam(v(-13 + a * 3, .8, -2.2), v(-26, 2.4, -2.4), 50); shake(t, .3);
      rim(mp.clone().add(v(0, 1.6, 0)), 4); red(mp.clone().add(v(0, 1.9, 1)), 1.5); PL.lamp.intensity = 140;
      return { focus: v(x + 2, 1, LANE), aper: 3, mood: ['night', 'night', 0] };
    },
    // and kept pace: high up, the car's beams cutting through the bare woods, the creature gliding over it; the town's glow ahead
    pace_high({ t, s }) {
      const a = t - s.t0, x = 40 + 30 * a; drive(x, LANE, 0, 1);
      const mp = v(x - 3 + Math.sin(t) * .5, 4.6 + Math.sin(t * 8) * .3, LANE - .4); moth({ p: mp, spread: 1, flap: t * 8, beat: .9, eyes: 1.8, lean: .05 });
      cam(v(x + 16 + a * 2, 9.5 - a, 11), v(x - 1, 2.4, 0), 46);
      rim(mp.clone().add(v(0, 1.6, 0)), 5, '#a8c4ff', 3); red(mp.clone().add(v(0, 1.8, 1)), 1.5); moonAt(v(.6, .22, -1), 14);
      return { focus: v(x, 2, LANE), aper: 2, mood: ['night', 'night', 0] };
    },

    // ---------------- l6 the police station ----------------
    // the car slides in to the kerb under the lit POLICE sign; the four pile out and run up the steps
    police({ t, s }) {
      U.zone('town'); const a = t - s.t0, stop = .75, u = clamp(a / stop), x = lerp(-26, 1.5, 1 - (1 - u) * (1 - u));
      CAR.g.visible = true; CAR.set(T(x, 0, -3.1), 0, x, 1 - u); CAR.lights(1, .3, u < 1 ? 1 : .6); CAR.g.updateMatrixWorld(true);
      COP.g.visible = true; COP.set(T(15.5, 0, -4.4), Math.PI); COP.lights(0); COP.g.updateMatrixWorld(true);
      cam(v(-9 + a * 1.2, 1.9, 1405.5), T(1.5, 2.6, -9), 46);
      const runners = [['roger', -1.0, 0, 'scared'], ['linda', .2, .1, 'shock'], ['steve', 1.3, .2, 'scared'], ['mary', 2.4, .28, 'scared']];
      runners.forEach(([id, dx, d, emo], i) => { const b = a - stop - d; if (b < 0) return; const p = T(x + dx - b * .4, 0, lerp(-5.2, -10.6, clamp(b / .9))); p.y = b > .5 ? lerp(0, .7, clamp((b - .5) / .4)) : 0;
        const r = stand(id, p, { emo, t, look: [0, .2] }); run(r, b * 12 + i, 1); r.face({ emo, look: [0, .2], k: twos(t) }); });
      TW.lights.forEach(l => l.intensity = 60); TW.doorL.intensity = 40; TW.signM.emissiveIntensity = 2.2; TW.stationM.emissiveIntensity = 1;
      return { focus: T(1.5, 1.5, -7), aper: 3, mood: ['night', 'night', 0] };
    },

    // ---------------- l7 others see it; the papers name it ----------------
    // on the sidewalk, three townspeople look up and point; over the rooftops a winged shape crosses the moon
    witnesses({ t, s }) {
      U.zone('town'); const a = t - s.t0;
      cam(T(-35 + a * .5, 1.0, 4.5), T(-33.5, 7.2, -7.5), 62);
      const ppl = [['man1', T(-34.6, .16, -7.4), 'shock', 1], ['woman1', T(-33.4, .16, -7.9), 'scared', 0], ['man2', T(-31.8, .16, -7.2), 'shock', 1]];
      ppl.forEach(([id, p, emo, pt], i) => { const r = stand(id, p, { emo, t, look: [.5, .6] }); if (pt) { r.shR.rotation.z = 2.5 + Math.sin(t * 3 + i) * .05; r.shL.rotation.z = -.15; } else { r.shL.rotation.z = -1.2; r.shR.rotation.z = 1.2; } });
      const mp = T(lerp(-44, -22, a / 2.6), 13.5 + Math.sin(a * 2) * .5, -6); moth({ p: mp, spread: 1, flap: t * 7, beat: .9, eyes: 1.6, k: 1.1 });
      U.moon(true, T(-29, 120, -100), 9, camera.position);
      TW.lights.forEach(l => l.intensity = 60); TW.signM.emissiveIntensity = 2.2; TW.stationM.emissiveIntensity = 1; key(T(-33, 1.4, -7.4), 4, '#ffd8a8', -1, .8, 1.8);
      return { focus: T(-33, 1.5, -7.5), aper: 4, mood: ['night', 'night', 0] };
    },
    // the papers: the street again, wider, the three still staring up; the front page slaps down over it
    papers({ t, s }) {
      U.zone('town'); const a = t - s.t0;
      cam(T(-44 + a * .5, 1.6, 4.5), T(-33, 1.4, -7.5), 38);
      const ppl = [['man1', T(-34.6, .16, -7.4), 'shock'], ['woman1', T(-33.4, .16, -7.9), 'scared'], ['man2', T(-31.8, .16, -7.2), 'idea']];
      ppl.forEach(([id, p, emo], i) => { const r = stand(id, p, { emo, t, look: [.4, .5] }); if (i === 0) r.shR.rotation.z = 2.4; });
      TW.lights.forEach(l => l.intensity = 60); TW.signM.emissiveIntensity = 2.2; TW.stationM.emissiveIntensity = 1; key(T(-33, 1.4, -7.4), 4, '#ffd8a8', -1, .8, 1.8);
      return { focus: T(-33, 1.5, -7.5), aper: 4, mood: ['night', 'night', 0] };
    },

    // ---------------- l8 a year of sightings ----------------
    // it sits on top of the plant's chimney, wings half folded, eyes red, against the moon
    chimney({ t, s }) {
      const a = t - s.t0, top = v(-24, PL.chimneyTop + .2 + U.ground(-24, -42), -42);
      cam(V(v(-84, 25, 2), v(-82, 25.5, 0), a / 2), top.clone().add(v(0, 1.1, 0)), 9);
      moth({ p: top, spread: .3 + .05 * Math.sin(t * 2), flap: t * 3, beat: .1, eyes: 2.0 });
      { const d = top.clone().add(v(0, 1.4, 0)).sub(camera.position).normalize(); U.moon(true, camera.position.clone().addScaledVector(d, 620).add(v(-14, 22, 0)), 16, camera.position); }
      rimL.distance = 30; rimL.color.set('#b8ccff'); rimL.position.copy(top).add(v(4, 4, -6)); rimL.intensity = 260; keyL.distance = 30; keyL.color.set('#ff9a70'); keyL.position.copy(top).add(v(-3, -1, 6)); keyL.intensity = 40; PL.lamp.intensity = 80;
      return { focus: top.clone().add(v(0, 1.4, 0)), aper: 1.2, mood: ['night', 'night', 0], after() { X.scene.fog.density = .004; } };
    },

    // ---------------- l9 the bridge ----------------
    // December 15, 1967, near five o'clock: the Silver Bridge at dusk, rush-hour traffic crawling across it, lights on
    bridge_dusk({ t, s }) {
      const a = t - s.t0; U.zone('bridge'); U.bridge(-1, a * .5);
      cam(B(-240 + a * 4, 14, 128 - a * 2), B(10, 44, -40), 36);
      return { focus: B(0, 35, 0), aper: 1, mood: ['dusk', 'dusk', 0], after() { X.scene.fog.density = .0012; } };
    },
    // on the deck under the chains: cars nose to tail, tail lamps red, the eyebars overhead running up to the Ohio tower
    bridge_deck({ t, s }) {
      const a = t - s.t0; U.zone('bridge'); U.bridge(-1, 1.6 + a * .5);
      cam(B(8.5, 33.5 + a * .1, 38 - a * .8), B(2, 46, -60), 50); shake(t, .08 * ss(.6, 1, a));
      return { focus: B(0, 33, 0), aper: 2, mood: ['dusk', 'dusk', 0], after() { X.scene.fog.density = .0015; } };
    },
    // it falls: the chain lets go on the Ohio side; the main span twists and drops into the river, the towers come down
    collapse({ t, s }) {
      const a = t - s.t0, tb = s.atW('collapsed') - s.t0 - .25; U.zone('bridge'); U.bridge(a < tb ? -1 : (a - tb) * 1.15, 2.3);
      cam(B(-200 + a * 2, 12, 126), B(0, 32, -30), 40); if (a > tb) shake(t, .35 * Math.exp(-(a - tb) * 1.5));
      return { focus: B(0, 30, 0), aper: 1, mood: ['dusk', 'dusk', 0], after() { X.scene.fog.density = .0012; } };
    },
    // forty-six people died: after dark, the river where the bridge was; the stumps of the towers, searchers' lights on the water
    aftermath({ t, s }) {
      const a = t - s.t0; U.zone('bridge'); U.bridge(30, 2.3);
      cam(B(-150 + a * 2, 7, 125), B(0, 16, -20), 40);
      keyL.position.copy(B(-60, 6, 120)); keyL.color.set('#ff3020'); keyL.intensity = 400 * (Math.sin(t * 9) > 0 ? 1 : .15); keyL.distance = 90;
      rimL.position.copy(B(40, 5, -100)); rimL.color.set('#cfe0ff'); rimL.intensity = 300; rimL.distance = 120;
      return { focus: B(0, 10, 0), aper: 1, mood: ['night', 'night', 0], after() { X.scene.fog.density = .0016; } };
    },

    // ---------------- l11 the cause, and the legend ----------------
    // the hangar: the investigators over the broken eyebar under the work lamp
    eyebar({ t, s }) {
      const a = t - s.t0; U.zone('rooms'); LAB.lamp.intensity = 260; LAB.lamp2.intensity = 30;
      cam(V(L(2.7, .9, 2.2), L(2.3, .85, 1.8), a / 1.5), L(.3, .75, -.4), 42);
      stand('eng1', L(-.9, 0, -1.6), { emo: 'calm', t, look: [.3, .4] }); const r2 = stand('eng2', L(1.5, 0, -1.9), { emo: 'idea', t, look: [-.4, .5] }); if (r2) r2.shR.rotation.z = .9;
      key(L(.4, .8, -1.5), 3, '#ffe2b8', -.5, .8, 1.5);
      return { focus: L(.6, .45, -.2), aper: 6, mood: ['room', 'room', 0] };
    },
    // close on the eye: the crack running out from the pin hole, the chalk ring, the tag
    crack({ t, s }) {
      const a = t - s.t0; U.zone('rooms'); LAB.lamp.intensity = 260; LAB.lamp2.intensity = 30;
      cam(V(L(.95, .95, .35), L(.85, .78, .18), ss(0, 1.6, a)), L(.63, .44, -.16), 36);
      return { focus: L(.66, .45, -.2), aper: 14, maxCoc: 8, mood: ['room', 'room', 0] };
    },
    // a writer at night, typing by his lamp; behind him in the black window, two red eyes open
    writer({ t, s }) {
      const a = t - s.t0; U.zone('rooms'); WR.lamp.intensity = 6; WR.moonL.intensity = 8;
      const w = stand('writer', L(40.15, -.3, -1.25), { emo: 'calm', t, look: [0, -.4] });
      if (w) { w.shL.rotation.z = -.5 + Math.sin(t * 22) * .05; w.shR.rotation.z = .5 + Math.sin(t * 19 + 1) * .05; }
      const te = s.atW('Mothman') - s.t0, e = ss(te - .1, te + .4, a);
      moth({ p: L(40.9, 0, -5.2), spread: 0, eyes: 2.6 * e, k: 1, on: e > .01 });
      U.MOTH.body.visible = e > .5; U.MOTH.wings.forEach(w2 => w2.visible = e > .5);
      cam(V(L(40.45, 1.3, 2.1), L(40.45, 1.32, 1.8), a / 3), L(40.75, 1.5, -1.4), 40);
      key(L(40.2, 1.3, -1.1), 2.5, '#ffd8a0', .9, .1, -.6);
      return { focus: L(40, 1.25, -1.2), aper: 5, mood: ['candle', 'candle', 0], };
    },

    // ---------------- l12 the scientists ----------------
    // a sandhill crane standing on the road in the headlights: tall, grey, the red patch on its head catching the light
    crane({ t, s }) {
      const a = t - s.t0; drive(-30, LANE, 0, 0); CAR.speed(0);
      U.CRANE.visible = true; U.CRANE.position.set(-19, .03, 1.2); U.CRANE.rotation.y = Math.atan2(camera.position.x + 19, camera.position.z - 1.2);
      cam(V(v(-25.5, .55, 2.9), v(-24.6, .5, 2.6), a / 3.4), v(-19, .75, 1.2), 34);
      U.CRANE.rotation.y = Math.atan2(camera.position.x + 19, camera.position.z - 1.2); U.CRANE.position.y = .03 + Math.max(0, Math.sin(a * 2.2)) * 0;
      rim(v(-19, .8, 1.2), 2, '#a8c4ff', 2);
      return { focus: v(-19, .8, 1.2), aper: 4, mood: ['night', 'night', 0] };
    },

    // ---------------- l13 the question, and the loop ----------------
    // among the dark trees by the road: the car's lights go by; close by in the black, two red eyes open
    loop_eyes({ t, s }) {
      const a = t - s.t0, x = -30 + 24 * a; drive(x, LANE, 0, 1);
      const mp = v(-12.2, U.ground(-12.2, -10.5), -10.5); moth({ p: mp, spread: 0, eyes: ss(.35, .75, a) * 2.4, k: 1, on: true });
      U.MOTH.body.visible = U.MOTH.wings[0].visible = U.MOTH.wings[1].visible = a > 1.25;
      cam(v(-10.6, 1.75, -14.6), v(-14, 1.6, -3), 36);
      return { focus: mp.clone().add(v(0, 1.85, 0)), aper: 4, mood: ['night', 'night', 0], };
    },
    // it rises over the car, which comes at us again: the last frame is the first frame
    loop_rise({ t, s }) { return chase(t - X.DUR, 1); },
  };
  // the chase shot, at "film time" tt (0 = frame 0): the hook, and the loop's end coming back into it
  function chase(tt, k) {
    const x = xc(tt); drive(x, LANE, 0, 1); CAR.speed(70);
    for (const id of ['roger', 'linda']) seat(id, 'scared', [0, 0], tt, .9);
    cam(v(x + 12.5 + tt * 1.2, 1.05 + tt * .08, LANE - 1.6), v(x - .5, 2.05, LANE - .4), 40); shake(tt, .18);
    const mp = v(x - 2.6 + Math.sin(tt * 1.1) * .3, 2.3 + Math.sin(tt * 9) * .2 + tt * .1, LANE - .2); moth({ p: mp, spread: 1, flap: tt * 9 + 1.2, beat: 1, eyes: 1.8, lean: .18 });
    rim(mp.clone().add(v(0, 1.6, 0)), 6, '#a8c4ff', 3); red(mp.clone().add(v(0, 1.8, 1.2)), 2.4); key(mp.clone().add(v(0, 1.3, 0)), 2, '#ffd8b0', .6, -1.4, 1.2);
    moonAt(v(-.25, .55, -1), 15);
    return { focus: v(x, 1.8, LANE), aper: 3, mood: ['night', 'night', 0] };
  }
  function moonOff() { U.moon(false); }
  // the sky dome travels with the camera (the places are far apart)
  for (const [k, f] of Object.entries(H)) if (!k.startsWith('_')) H[k] = o => { const r = f(o); E0.sky.position.copy(camera.position); if (MO) U.moth({ face: camera.position, ...MO }); for (const rg of Object.values(RIG)) if (rg.root && rg.root.visible && !rg.animal) { const y0 = rg.root.rotation.y, yy = rg._yaw || 0; faceCam(rg); } return r; };
  return H;
}
