// The inside of the model: the farmhouse rooms and the barn, furnished as the 1922 reports describe the place.
// House (x -5..4, z 1..7): ground floor kitchen (west), hall with the stairs, living room (east, with a door through to the
// barn); upper floor: Viktoria's bedroom with the little boy's cot (west), the maid's room (east). Barn (x 4..16): hay,
// stalls with cows, a lantern on the beam. build() returns the pieces the story moves: lights, fire, bread, blood, cows.
import * as THREE from 'three';
let iseed = 23; const irnd = () => ((iseed = (iseed * 16807) % 2147483647) - 1) / 2147483646;   // seeded: identical textures in every render chunk

export const FLOOR2 = 2.87;   // top of the upper floor

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// planks for floors and the barn, a little worn
const planks = (base, n = 6) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const y = i * h / n; g.fillStyle = `rgba(0,0,0,${.05 + (i % 3) * .03})`; g.fillRect(0, y, w, h / n);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y, w, 3); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(20,10,4,${.05 + irnd() * .08})`; g.fillRect(irnd() * w, y + irnd() * h / n, 40 + irnd() * 120, 1.5); } } });

// a dark, glossy, uneven stain; grown by scaling its mesh
const bloodTex = canvasTex(256, 256, (g, w, h) => { g.filter = 'blur(3px)';
  for (let i = 0; i < 26; i++) { const r = 18 + irnd() * 46, a = irnd() * Math.PI * 2, d = irnd() * 70;
    g.fillStyle = `rgba(${70 + irnd() * 30},${4 + irnd() * 6},${6 + irnd() * 6},1)`;
    g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, r * (.6 + irnd() * .4), a, 0, Math.PI * 2); g.fill(); } });
// the alpha of the stain comes from its red channel: build a proper mask once
const bloodMask = canvasTex(256, 256, (g) => { g.drawImage(bloodTex.image, 0, 0); const d = g.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i + 3]; d.data[i] = d.data[i + 1] = d.data[i + 2] = a; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });

// a cow, painted side-on as a cut-out card like the people
const cowTex = (hide, patch, seed) => canvasTex(512, 320, (g) => { const R = (a, b) => a + (b - a) * ((Math.sin(seed * 91.7 + a * 13.1) + 1) / 2);
  g.fillStyle = hide; g.strokeStyle = '#2a1d14'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(90, 120); g.bezierCurveTo(100, 70, 330, 64, 390, 96); g.bezierCurveTo(420, 110, 420, 190, 392, 206);
  g.lineTo(380, 290); g.lineTo(356, 290); g.lineTo(350, 214); g.lineTo(170, 214); g.lineTo(160, 292); g.lineTo(136, 292); g.lineTo(126, 206);
  g.bezierCurveTo(96, 196, 80, 160, 90, 120); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = patch; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(R(150, 340), R(110, 170), R(26, 48), R(18, 34), R(0, 3), 0, Math.PI * 2); g.fill(); }
  g.fillStyle = hide; g.beginPath(); g.moveTo(392, 110); g.bezierCurveTo(430, 96, 476, 120, 486, 160); g.bezierCurveTo(492, 186, 470, 200, 450, 196); g.bezierCurveTo(430, 190, 410, 170, 396, 150); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d9a08a'; g.beginPath(); g.ellipse(478, 180, 16, 13, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(446, 138, 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e8dfcc'; g.lineWidth = 7; g.beginPath(); g.moveTo(420, 108); g.quadraticCurveTo(428, 84, 446, 82); g.stroke();
  g.strokeStyle = hide; g.lineWidth = 9; g.beginPath(); g.moveTo(92, 124); g.quadraticCurveTo(62, 170, 70, 240); g.stroke(); });

export function build({ add, mat, farm, scene }) {
  const F = {}, wall = mat('#cdbfa4'), wallDark = mat('#b9a98c'), wood = mat('#6a4a30'), woodDark = mat('#3f2a1a'), iron = mat('#2b2a2a', { metalness: .6, roughness: .5 });
  const floorT = planks('#7a5638'); floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(3, 2);
  const floorM = new THREE.MeshStandardMaterial({ map: floorT, bumpMap: floorT, bumpScale: 1.2, roughness: .72 });
  const box = (w, h, d, m, x, y, z, p = farm) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);

  // ---- house shell (inside faces): floors, upper floor, partitions, the way through to the barn, the stairs
  box(8.6, .04, 5.6, floorM, -.5, .02, 4);                                  // ground floor
  box(8.6, .14, 5.6, floorM, -.5, 2.8, 4);                                  // upper floor
  for (const [x, y0, y1, dz] of [[-1.9, 0, 2.8, [2.4, 3.4]], [.2, 0, 2.8, [2.4, 3.4]], [-.5, 2.87, 5.6, [1.6, 2.6]]]) {   // partitions with a doorway each
    const h = y1 - y0; box(.12, h, dz[0] - 1.2, wallDark, x, y0 + h / 2, (1.2 + dz[0]) / 2); box(.12, h, 6.8 - dz[1], wallDark, x, y0 + h / 2, (dz[1] + 6.8) / 2);
    box(.12, h - 2.1, dz[1] - dz[0], wallDark, x, y0 + 2.1 + (h - 2.1) / 2, (dz[0] + dz[1]) / 2); }
  for (let i = 0; i < 9; i++) box(.22, .3 * (i + 1), .8, wood, -1.7 + i * .2, .15 * (i + 1), 1.65);   // stairs up the back of the hall
  // ---- kitchen: the iron range with its fire, a table, the bread, a shelf of pots
  box(1.3, .85, .7, iron, -4.15, .43, 1.65); box(1.36, .06, .76, mat('#1c1b1b', { metalness: .7, roughness: .35 }), -4.15, .88, 1.65);
  box(.18, 4.7, .18, iron, -4.6, 3.3, 1.45);                                 // stovepipe up through the house to the chimney
  F.fireM = new THREE.MeshStandardMaterial({ color: '#100604', emissive: '#ff6a1a', emissiveIntensity: .4 });
  add(new THREE.PlaneGeometry(.42, .24), F.fireM, -4.15, .42, 2.006, farm);
  F.fireL = new THREE.PointLight('#ff7a2a', 0, 5, 1.8); F.fireL.position.set(-4.15, .5, 2.4); farm.add(F.fireL);
  const table = (x, z, w, d) => { box(w, .07, d, wood, x, .78, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.07, .75, .07, woodDark, x + sx * (w / 2 - .08), .375, z + sz * (d / 2 - .08)); };
  table(-3.3, 4.3, 1.5, .9);
  box(.5, .05, .32, mat('#8a6440'), -3.2, .84, 4.25);                       // bread board
  F.loaf = new THREE.Group(); F.loaf.position.set(-3.25, .93, 4.25); farm.add(F.loaf);
  F.loafWhole = add(new THREE.CapsuleGeometry(.12, .2, 6, 12), mat('#a8692e'), 0, 0, 0, F.loaf); F.loafWhole.rotation.z = Math.PI / 2; F.loafWhole.scale.set(1, 1, .8);
  F.loafCut = new THREE.Group(); F.loaf.add(F.loafCut); F.loafCut.visible = false;    // what is left after someone has eaten from it
  const half = add(new THREE.CapsuleGeometry(.12, .04, 6, 12), mat('#a8692e'), .1, 0, 0, F.loafCut); half.rotation.z = Math.PI / 2; half.scale.set(1, 1, .8);
  add(new THREE.CylinderGeometry(.11, .11, .02, 14), mat('#e7d2a6'), -.01, 0, 0, F.loafCut).rotation.z = Math.PI / 2;
  for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(.012 + (i % 3) * .005, 5, 4), mat('#c9a06a'), -.2 + Math.sin(i * 7.1) * .15, -.08, Math.cos(i * 3.7) * .12, F.loafCut);
  const knife = add(new THREE.BoxGeometry(.24, .008, .03), mat('#b9b6ae', { metalness: .9, roughness: .3 }), -.18, -.07, .1, F.loafCut); knife.rotation.y = .5;
  add(new THREE.CylinderGeometry(.08, .06, .02, 16), mat('#e6e0d2'), -3.8, .83, 4.5);   // a plate, a cup
  add(new THREE.CylinderGeometry(.04, .035, .08, 12), mat('#3d5a7a'), -3.75, .87, 4.05);
  for (const sx of [-1, 1]) { box(.4, .05, .4, wood, -3.3 + sx * .95, .46, 4.3); for (const k of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(.04, .44, .04, woodDark, -3.3 + sx * .95 + k[0] * .16, .22, 4.3 + k[1] * .16); }
  box(1.6, .05, .32, wood, -3.3, 1.9, 1.32);                                 // shelf with pots
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(.1 + (i % 2) * .03, .09, .16 + (i % 3) * .04, 12), mat(['#7a4b2a', '#5e5f60', '#8c6b3d', '#4a4e57'][i]), -3.9 + i * .38, 2.02, 1.34);
  F.kitchenL = new THREE.PointLight('#ffb067', 0, 7, 1.6); F.kitchenL.position.set(-3.3, 2.3, 4.6); farm.add(F.kitchenL);
  // ---- hall: the key board on the wall by the front door, one hook bare
  { const t = canvasTex(512, 224, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6b4a30'); gr.addColorStop(1, '#4f3420'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,18,10,${.08 + .1 * irnd()})`; g.lineWidth = 1 + irnd() * 2; g.beginPath(); const y = irnd() * h; g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, w, y + 3); g.stroke(); }
      g.save(); g.translate(318, 52); g.fillStyle = 'rgba(160,120,80,.5)'; g.filter = 'blur(1.5px)';      // where the missing key used to hang
      g.beginPath(); g.arc(0, 26, 22, 0, Math.PI * 2); g.fill(); g.fillRect(-7, 40, 14, 108); g.fillRect(-7, 128, 30, 12); g.fillRect(-7, 108, 24, 10); g.restore();
      g.strokeStyle = '#2b1a10'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); });
    const KB = new THREE.Group(); KB.position.set(-1.83, 1.5, 5.9); KB.rotation.y = Math.PI / 2; farm.add(KB); F.keyBoard = KB;
    add(new THREE.BoxGeometry(.84, .37, .04), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), wood], 0, 0, .02, KB);
    const brass = new THREE.MeshStandardMaterial({ color: '#b8893e', metalness: .8, roughness: .35 }), ir = new THREE.MeshStandardMaterial({ color: '#3a3532', metalness: .7, roughness: .5 });
    [-.3, -.1, .1, .3].forEach((x, i) => { const hook = add(new THREE.CylinderGeometry(.012, .012, .07, 8), ir, x, .1, .075, KB); hook.rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(.016, 8, 6), ir, x, .1, .11, KB);
      if (i === 2) return;                                                    // the bare hook: the house key is gone
      const k = new THREE.Group(); k.position.set(x, .1, .09); k.rotation.z = (i - 1) * .05; KB.add(k);
      const m = i === 0 ? ir : brass, s = i === 3 ? .8 : 1;
      add(new THREE.TorusGeometry(.03 * s, .008, 6, 16), m, 0, -.035 * s, 0, k); add(new THREE.BoxGeometry(.012, .13 * s, .01), m, 0, -.13 * s, 0, k);
      add(new THREE.BoxGeometry(.03 * s, .014, .01), m, .014 * s, -.18 * s, 0, k); add(new THREE.BoxGeometry(.024 * s, .012, .01), m, .012 * s, -.155 * s, 0, k); }); }
  F.hallL = new THREE.PointLight('#ffb067', 0, 5, 1.6); F.hallL.position.set(-.9, 2.2, 5.6); farm.add(F.hallL);
  // ---- living room: a table and bench, the green tiled stove, the holy corner, the chest with the money box
  table(2.1, 3.0, 1.4, .9);
  box(1.6, .06, .36, wood, 2.1, .45, 2.1); box(.9, 1.6, .8, mat('#3f5a48'), 3.25, .8, 1.7); box(.96, .08, .86, mat('#2f4436'), 3.25, 1.64, 1.7);
  box(.04, .3, .03, mat('#3a2616'), 3.75, 2.25, 1.35); box(.18, .04, .03, mat('#3a2616'), 3.75, 2.32, 1.35);        // crucifix
  box(.9, .5, .5, mat('#5a3c26'), 2.9, .25, 6.2); box(.94, .06, .54, woodDark, 2.9, .52, 6.2);                       // the chest
  F.cash = new THREE.Group(); F.cash.position.set(2.9, .55, 6.15); farm.add(F.cash);
  box(.42, .16, .28, mat('#2e3a30', { metalness: .4, roughness: .5 }), 0, .08, 0, F.cash);
  const lid = box(.42, .02, .28, mat('#2e3a30', { metalness: .4, roughness: .5 }), 0, .16, -.14, F.cash); lid.geometry.translate(0, 0, -.14); lid.rotation.x = -1.2;
  for (let i = 0; i < 10; i++) add(new THREE.CylinderGeometry(.022, .022, .006, 12), mat('#c9a24a', { metalness: .9, roughness: .3 }), -.14 + (i % 5) * .06, .165 + Math.floor(i / 5) * .006, -.04 + Math.floor(i / 5) * .08, F.cash);
  for (let i = 0; i < 3; i++) { const n = add(new THREE.BoxGeometry(.2, .004, .1), mat('#8fa07a'), .06, .172 + i * .005, .05, F.cash); n.rotation.y = .2 * i; }
  F.stubeL = new THREE.PointLight('#ffb067', 0, 7, 1.6); F.stubeL.position.set(2.1, 2.3, 4.4); farm.add(F.stubeL);
  // ---- upstairs west: Viktoria's room, her bed and her little boy's cot
  const bed = (x, z, w, d, sheet, blanket) => { const g = new THREE.Group(); g.position.set(x, FLOOR2, z); farm.add(g);
    box(w, .3, d, woodDark, 0, .15, 0, g); box(w - .06, .14, d - .06, mat(sheet), 0, .37, 0, g); box(w - .1, .06, d * .62, mat(blanket), 0, .47, d * .17, g);
    box(w * .5, .1, .22, mat('#efe9dc'), 0, .48, -d / 2 + .2, g); box(w, .6, .06, woodDark, 0, .3, -d / 2 - .02, g); return g; };
  bed(-3.6, 2.4, 1.1, 1.9, '#e9e2d2', '#7b4d3a');
  { const g = new THREE.Group(); g.position.set(-2.2, FLOOR2, 2.2); farm.add(g); F.cot = g;          // the cot
    box(.62, .04, 1.0, woodDark, 0, .36, 0, g); box(.56, .08, .94, mat('#e9e2d2'), 0, .42, 0, g); box(.5, .04, .5, mat('#9fb3c8'), 0, .47, .18, g);
    for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) box(.025, .4, .025, woodDark, sx * .3, .56, -.45 + i * .13, g);
    for (const sx of [-1, 1]) box(.03, .03, 1.0, woodDark, sx * .3, .76, 0, g); for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(.05, .76, .05, woodDark, sx * .3, .38, sz * .48, g); }
  box(.9, 1.9, .5, wood, -4.4, FLOOR2 + .95, 5.4);                           // wardrobe
  F.upWL = new THREE.PointLight('#ffb067', 0, 6, 1.6); F.upWL.position.set(-2.8, FLOOR2 + 2.1, 4.6); farm.add(F.upWL);
  // ---- upstairs east: the maid's room, her narrow bed, the suitcase she has not unpacked, a candle
  F.maidBed = bed(2.3, 4.5, .9, 1.8, '#e6dfcd', '#5d6b52'); F.maidBed.rotation.y = Math.PI / 2;
  { const g = new THREE.Group(); g.position.set(1.2, FLOOR2, 5.3); g.rotation.y = .3; farm.add(g);
    box(.62, .44, .2, mat('#6b4a2e'), 0, .22, 0, g); box(.2, .04, .04, mat('#3a2616'), 0, .47, 0, g); for (const sx of [-1, 1]) box(.03, .46, .21, mat('#b08a4a', { metalness: .6 }), sx * .2, .22, 0, g); }
  box(.5, .6, .45, wood, 3.4, FLOOR2 + .3, 2.4);                             // a small table with the candle
  add(new THREE.CylinderGeometry(.03, .03, .14, 10), mat('#efe6cf'), 3.4, FLOOR2 + .67, 2.4);
  F.flameM = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc070', emissiveIntensity: 3 });
  F.flame = add(new THREE.SphereGeometry(.025, 8, 6), F.flameM, 3.4, FLOOR2 + .77, 2.4); F.flame.scale.y = 1.8;
  F.candleL = new THREE.PointLight('#ffb067', 0, 5, 1.6); F.candleL.position.set(3.3, FLOOR2 + .9, 2.7); farm.add(F.candleL);

  // ---- barn: straw on the floor, the hay heap the bodies were hidden under, stalls and cows, a lantern on the beam
  const strawT = planks('#8a7246', 10); strawT.wrapS = strawT.wrapT = THREE.RepeatWrapping; strawT.repeat.set(4, 2);
  box(11.6, .04, 5.6, new THREE.MeshStandardMaterial({ map: strawT, bumpMap: strawT, bumpScale: 1.5, roughness: 1 }), 10, .02, 4);
  const hayM = new THREE.MeshStandardMaterial({ color: '#c9a65c', roughness: 1, flatShading: true });
  F.hay = new THREE.Group(); F.hay.position.set(12.0, 0, 1.8); F.hay.scale.setScalar(.82); farm.add(F.hay);
  for (let i = 0; i < 7; i++) { const m = add(new THREE.IcosahedronGeometry(.9 + (i % 3) * .2, 1), hayM, -1.2 + i * .4, .35 + (i % 2) * .15, (i % 3 - 1) * .3 + .4, F.hay); m.scale.set(1, .62, .85); m.rotation.y = i; }
  for (let i = 0; i < 40; i++) { const s = add(new THREE.BoxGeometry(.5, .012, .012), mat('#d8b86a'), -1.8 + Math.sin(i * 3.3) * 1.9, .05, 1.1 + Math.cos(i * 1.7) * .5, F.hay); s.rotation.y = i * .7; }
  for (const x of [5.9, 7.4, 8.9]) box(.1, 1.4, 2.0, woodDark, x, .7, 2.1);       // stalls along the back, by the house
  F.cows = [];
  [['#6b4a33', '#f1ead8', 5.15], ['#e9e2d0', '#4a3528', 6.65], ['#7a5636', '#e9e2d0', 8.15]].forEach(([hide, patch, x], i) => {
    const t = cowTex(hide, patch, i + 1), m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .94), new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .9 }));
    m.position.set(x, .5, 2.2); m.castShadow = true; farm.add(m); F.cows.push(m); });
  box(4.4, .3, .4, woodDark, 6.6, .3, 3.4);                                  // the feed trough
  F.troughHay = box(4.2, .14, .32, hayM, 6.6, .48, 3.4); F.troughHay.visible = false;
  box(11.6, .2, .2, woodDark, 10, 4.4, 4.2);                                  // the beam, and the lantern hanging from it
  F.lantern = new THREE.Group(); F.lantern.position.set(10.0, 4.3, 4.2); farm.add(F.lantern);
  add(new THREE.CylinderGeometry(.006, .006, .5, 4), iron, 0, -.25, 0, F.lantern);
  F.lanternGlass = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45e', emissiveIntensity: 2 });
  add(new THREE.CylinderGeometry(.08, .08, .2, 10), F.lanternGlass, 0, -.6, 0, F.lantern); add(new THREE.ConeGeometry(.11, .1, 10), iron, 0, -.45, 0, F.lantern);
  F.barnL = new THREE.PointLight('#ffae5c', 0, 12, 1.5); F.barnL.position.set(10.0, 3.6, 4.4); farm.add(F.barnL);

  // ---- blood: in the barn, seeping out from under the hay; in the maid's room, on her bed and the floor
  const stain = (w, d, x, y, z, ry = 0) => { const m = new THREE.MeshStandardMaterial({ color: '#6e0709', alphaMap: bloodMask, transparent: true, roughness: .2, metalness: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const p = add(new THREE.PlaneGeometry(w, d), m, x, y, z); p.rotation.set(-Math.PI / 2, 0, ry); p.castShadow = false; p.scale.setScalar(.001); p.visible = false; return p; };
  F.blood = { barn: [stain(2.8, 1.7, 11.7, .05, 3.35, .2), stain(1.6, 1.0, 13.0, .05, 3.45, 1.1), stain(1.3, .9, 10.7, .05, 3.5, 2.2)],
    maid: [stain(1.4, .9, 3.55, FLOOR2 + .01, 3.75, .3), stain(.8, .28, 2.3, FLOOR2 + .515, 4.18, 0)] };
  for (const p of F.blood.barn.concat(F.blood.maid)) farm.add(p);
  F.stain = (w, d, x, y, z, ry) => { const p = stain(w, d, x, y, z, ry); farm.add(p); return p; };   // more, for the story to place
  return F;
}
