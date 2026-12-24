// Gym equipment built from primitives. A Kit collects everything one exercise needs and keeps
// held objects, cables and weight stacks in sync with the figure after every pose.

import * as THREE from '../../vendor/three.module.min.js';

const V = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
const UP = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1);
const rad = THREE.MathUtils.degToRad;

const LOOK = {
  light: { frame: 0x4b525d, dark: 0x2b3038, steel: 0xb9bfc8, pad: 0x323945, rubber: 0x23272e, accent: 0xa6d600, wood: 0xc9a679, mat: 0x6f7f95, cable: 0x3a3f47, band: 0xa6d600 },
  dark: { frame: 0x7b8492, dark: 0x4a515d, steel: 0xc3c9d2, pad: 0x4a5464, rubber: 0x3a4049, accent: 0xc8f542, wood: 0xb18e62, mat: 0x55657d, cable: 0xaab1bd, band: 0xc8f542 },
};

export class Kit {
  constructor(theme = 'light') {
    this.group = new THREE.Group();
    this.after = [];  // callbacks (rig, pose) run after every solve
    this.mats = {};
    for (const [n, c] of Object.entries(LOOK[theme])) {
      this.mats[n] = new THREE.MeshStandardMaterial({ color: c, roughness: n === 'steel' ? 0.35 : n === 'rubber' || n === 'pad' ? 0.8 : 0.55, metalness: n === 'steel' ? 0.55 : 0.05 });
    }
  }
  setTheme(theme) { for (const [n, c] of Object.entries(LOOK[theme])) this.mats[n].color.set(c); }
  mat(m) { return this.mats[m] || this.mats.frame; }
  onAfter(f) { this.after.push(f); return this; }
  update(rig, pose) { for (const f of this.after) f(rig, pose); }
  add(o, parent) { (parent || this.group).add(o); return o; }
  mesh(g, m, parent) {
    const o = new THREE.Mesh(g, this.mat(m));
    o.castShadow = o.receiveShadow = true;
    return this.add(o, parent);
  }

  // ---------- primitives. All take world positions unless a parent group is given ----------

  /** Box centred at `at`, optional rotation in degrees [x, y, z]. */
  box(w, h, d, at = [0, 0, 0], { rot, m = 'frame', parent } = {}) {
    const o = this.mesh(new THREE.BoxGeometry(w, h, d), m, parent);
    o.position.copy(V(at)); if (rot) o.rotation.set(...rot.map(rad), 'YXZ');
    return o;
  }
  /** Upholstered pad: rounded box centred at `at`; w = X, h = thickness Y, d = Z before rotation. */
  pad(w, h, d, at = [0, 0, 0], { rot, m = 'pad', parent, r = 0.028 } = {}) {
    const s = new THREE.Shape(), x = w / 2 - r, z = d / 2 - r;
    s.absarc(x, z, r, 0, Math.PI / 2); s.absarc(-x, z, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5); s.absarc(x, -z, r, Math.PI * 1.5, Math.PI * 2);
    const b = Math.min(0.012, h / 3);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: 3, curveSegments: 5 });
    g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
    const o = this.mesh(g, m, parent);
    o.position.copy(V(at)); if (rot) o.rotation.set(...rot.map(rad), 'YXZ');
    return o;
  }
  /** Cylinder between two points. */
  rod(a, b, r = 0.014, m = 'steel', parent) {
    const o = this.mesh(new THREE.CylinderGeometry(r, r, 1, 14), m, parent);
    o.userData.setEnds = (p, q) => this.span(o, V(p), V(q));
    o.userData.setEnds(a, b);
    return o;
  }
  /** Square steel tube between two points. */
  beam(a, b, w = 0.055, m = 'frame', parent) {
    const o = this.mesh(new THREE.BoxGeometry(w, 1, w), m, parent);
    o.userData.setEnds = (p, q) => this.span(o, V(p), V(q));
    o.userData.setEnds(a, b);
    return o;
  }
  /** Several beams through a list of points. */
  beams(points, w, m, parent) { return points.slice(1).map((p, i) => this.beam(points[i], p, w, m, parent)); }
  /** Smooth bent tube through points. */
  tube(points, r = 0.014, m = 'steel', parent) {
    const c = new THREE.CatmullRomCurve3(points.map(V), false, 'catmullrom', 0.15);
    return this.mesh(new THREE.TubeGeometry(c, points.length * 10, r, 10), m, parent);
  }
  /** Cylindrical roller pad (leg curl, leg extension), axis along X. */
  roller(at, len = 0.36, r = 0.055, parent, m = 'pad') {
    const o = this.mesh(new THREE.CylinderGeometry(r, r, len, 22), m, parent);
    o.rotation.z = Math.PI / 2; o.position.copy(V(at)); return o;
  }
  disc(at, r, w, axis = [1, 0, 0], m = 'rubber', parent) {
    const o = this.mesh(new THREE.CylinderGeometry(r, r, w, 34), m, parent);
    o.position.copy(V(at)); o.quaternion.setFromUnitVectors(UP, V(axis).normalize()); return o;
  }
  span(o, a, b) {
    const d = b.clone().sub(a), l = d.length() || 1e-4;
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(UP, d.divideScalar(l));
    o.scale.y = l;
  }
  groupAt(at = [0, 0, 0], rot, parent) {
    const g = new THREE.Group(); g.position.copy(V(at)); if (rot) g.rotation.set(...rot.map(rad), 'YXZ');
    return this.add(g, parent);
  }

  // ---------- free weights. Local Z of a dumbbell is the handle axis ----------

  weightPlate(r, w, m, parent, z) {
    const o = this.mesh(new THREE.CylinderGeometry(r, r, w, 34), m, parent); o.rotation.x = Math.PI / 2; o.position.z = z;
    const ring = this.mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w * 1.06, 30), 'dark', parent); ring.rotation.x = Math.PI / 2; ring.position.z = z;
    return o;
  }
  dumbbellMesh({ r = 0.062, w = 0.07, handle = 0.13 } = {}) {
    const g = new THREE.Group();
    const h = this.mesh(new THREE.CylinderGeometry(0.0145, 0.0145, handle + w, 14), 'steel', g); h.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      const c = this.mesh(new THREE.CylinderGeometry(r, r, w, 8), 'rubber', g); c.rotation.x = Math.PI / 2; c.position.z = s * (handle / 2 + w / 2);
      const e = this.mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.006, 20), 'accent', g); e.rotation.x = Math.PI / 2; e.position.z = s * (handle / 2 + w + 0.002);
    }
    return g;
  }
  /** One dumbbell per hand (sides: 'LR', 'L' or 'R'), following the grip. */
  dumbbells({ sides = 'LR', ...o } = {}) {
    const out = {};
    for (const s of sides) {
      const g = this.add(this.dumbbellMesh(o)); out[s] = g;
      this.onAfter((rig) => { g.position.copy(rig.grip(s)); g.quaternion.setFromUnitVectors(ZA, rig.thumb(s)); });
    }
    return out;
  }
  /** One dumbbell held by both hands. axis: world direction of the handle or a function (rig) => Vector3. */
  sharedDumbbell({ axis = [0, 1, 0], offset = [0, 0, 0], ...o } = {}) {
    const g = this.add(this.dumbbellMesh({ r: 0.075, w: 0.085, ...o }));
    this.onAfter((rig) => {
      const a = typeof axis === 'function' ? axis(rig) : V(axis);
      const off = typeof offset === 'function' ? offset(rig) : V(offset);
      g.position.copy(rig.gripMid()).add(off); g.quaternion.setFromUnitVectors(ZA, a.normalize());
    });
    return g;
  }
  /** Mesh of a bar with its axis along X. kind: 'straight' | 'ez' | 'trap'. plates: list of radii per side. */
  barMesh({ kind = 'straight', plates = [0.225, 0.19], len = 2.1, inner = 1.31 } = {}) {
    const g = new THREE.Group();
    if (kind === 'ez') {
      const p = [[-0.62, 0, 0], [-0.24, 0, 0], [-0.16, 0, 0.035], [-0.06, 0, -0.008], [0, 0, 0], [0.06, 0, -0.008], [0.16, 0, 0.035], [0.24, 0, 0], [0.62, 0, 0]];
      this.tube(p, 0.0135, 'steel', g); inner = 0.8; len = 1.24;
    } else this.rod([-len / 2, 0, 0], [len / 2, 0, 0], 0.0142, 'steel', g);
    for (const s of [-1, 1]) {
      this.rod([s * inner / 2, 0, 0], [s * (len / 2), 0, 0], 0.024, 'steel', g);
      this.rod([s * (inner / 2 - 0.012), 0, 0], [s * (inner / 2 + 0.012), 0, 0], 0.036, 'steel', g);
      let x = inner / 2 + 0.02;
      for (const r of plates) {
        const w = r > 0.2 ? 0.045 : 0.032;
        this.disc([s * (x + w / 2), 0, 0], r, w, [1, 0, 0], 'rubber', g);
        this.disc([s * (x + w / 2), 0, 0], r * 0.45, w * 1.12, [1, 0, 0], 'dark', g);
        this.disc([s * (x + w / 2), 0, 0], r * 0.36, w * 1.18, [1, 0, 0], 'accent', g);
        x += w + 0.004;
      }
    }
    return g;
  }
  /** Bar held in both hands. */
  barbell(o = {}) {
    const g = this.add(this.barMesh(o));
    const x = new THREE.Vector3(1, 0, 0);
    this.onAfter((rig) => {
      const L = rig.grip('L'), R = rig.grip('R');
      g.position.copy(L).add(R).multiplyScalar(0.5);
      g.quaternion.setFromUnitVectors(x, L.sub(R).normalize());
    });
    return g;
  }
  /** Bar at a fixed or computed place: at = point or (rig, pose) => Vector3. */
  looseBar(at, o = {}) {
    const g = this.add(this.barMesh(o));
    if (typeof at === 'function') this.onAfter((rig, pose) => g.position.copy(at(rig, pose))); else g.position.copy(V(at));
    return g;
  }
  kettlebellMesh(r = 0.09) {
    const g = new THREE.Group(); // origin = handle, bell hangs along -Y
    const b = this.mesh(new THREE.SphereGeometry(r, 26, 18), 'rubber', g); b.position.y = -r - 0.06; b.scale.y = 0.95;
    this.tube([[0, -0.085, -0.05], [0, -0.03, -0.056], [0, 0, -0.036], [0, 0, 0.036], [0, -0.03, 0.056], [0, -0.085, 0.05]], 0.014, 'steel', g);
    const a = this.mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.006, 24), 'accent', g); a.rotation.z = Math.PI / 2; a.position.set(r * 0.98, -r - 0.06, 0);
    return g;
  }
  /** hands: 'L', 'R' or 'both'. The bell points along the fingers of the hand, or along `hang` if given. */
  kettlebell({ hands = 'both', r, hang } = {}) {
    const g = this.add(this.kettlebellMesh(r));
    this.onAfter((rig) => {
      const side = hands === 'R' ? 'R' : 'L';
      g.position.copy(hands === 'both' ? rig.gripMid() : rig.grip(side));
      const down = hang ? (typeof hang === 'function' ? hang(rig) : V(hang)) : rig.dir('hand' + side, [0, -1, 0]);
      const z = hands === 'both' ? rig.grip('L').sub(rig.grip('R')).normalize() : rig.thumb(side);
      const y = down.negate().normalize(); const x = new THREE.Vector3().crossVectors(y, z).normalize(); const zz = new THREE.Vector3().crossVectors(x, y);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, zz));
    });
    return g;
  }
  /** A single weight plate held or placed; axis = normal direction. */
  plate(at, { r = 0.2, w = 0.04, axis = [0, 0, 1] } = {}) {
    const g = this.groupAt();
    this.weightPlate(r, w, 'rubber', g, 0);
    const c = this.mesh(new THREE.CylinderGeometry(0.03, 0.03, w * 1.2, 18), 'accent', g); c.rotation.x = Math.PI / 2;
    const place = (rig, pose) => { g.position.copy(typeof at === 'function' ? at(rig, pose) : V(at)); g.quaternion.setFromUnitVectors(ZA, (typeof axis === 'function' ? axis(rig, pose) : V(axis)).normalize()); };
    if (typeof at === 'function' || typeof axis === 'function') this.onAfter(place); else place();
    return g;
  }

  // ---------- benches and stations ----------

  /** Bench. The hinge between seat and backrest sits at [0, y, z]. back: backrest angle from horizontal, towards -Z. seat: seat tilt. */
  bench({ y = 0.45, z = 0, back = 0, seat = 0, seatLen = 0.36, backLen = 0.84, w = 0.28, x = 0 } = {}) {
    const g = this.groupAt([x, 0, z]);
    const t = 0.07;
    const b = this.groupAt([0, y, 0], [back, 0, 0], g); // rotating about X lifts -Z upwards
    this.pad(w, t, backLen, [0, -t / 2, -backLen / 2 - 0.005], { parent: b });
    this.box(0.06, 0.04, backLen * 0.8, [0, -t - 0.02, -backLen / 2], { parent: b });
    const s = this.groupAt([0, y, 0], [-seat, 0, 0], g);
    this.pad(w, t, seatLen, [0, -t / 2, seatLen / 2 + 0.005], { parent: s });
    const zb = -backLen * 0.72, zf = seatLen * 0.7;
    this.box(0.07, 0.06, zf - zb, [0, 0.2, (zf + zb) / 2], { parent: g });
    this.beam([0, 0.03, zb], [0, 0.2, zb], 0.06, 'frame', g); this.beam([0, 0.03, zf], [0, y - t, zf * 0.9], 0.06, 'frame', g);
    this.box(0.44, 0.05, 0.06, [0, 0.026, zb], { parent: g }); this.box(0.4, 0.05, 0.06, [0, 0.026, zf], { parent: g });
    const a = rad(back), k = backLen * 0.55;
    this.beam([0, 0.2, zb * 0.55], [0, y - t + Math.sin(a) * k - 0.02, -Math.cos(a) * k], 0.045, 'frame', g);
    return g;
  }
  /** Box to sit or step on, top surface at height h. */
  plyo({ w = 0.5, h = 0.45, d = 0.4, at = [0, 0, 0] } = {}) { return this.box(w, h, d, [at[0], h / 2, at[2]], { m: 'wood' }); }
  floorMat({ w = 0.7, d = 1.9, at = [0, 0, 0] } = {}) { return this.pad(w, 0.018, d, [at[0], 0.009, at[2]], { m: 'mat', r: 0.03 }); }
  ball({ r = 0.32, at = [0, 0.32, 0] } = {}) { const o = this.mesh(new THREE.SphereGeometry(r, 36, 26), 'mat'); o.position.copy(V(at)); return o; }
  foamRoller(at, len = 0.45, r = 0.07) { return this.roller(at, len, r, null, 'mat'); }

  /** Upright rack behind or in front of the figure. */
  rack({ z = -0.35, w = 1.2, h = 2.2, hooks } = {}) {
    for (const s of [-1, 1]) {
      this.beam([s * w / 2, 0, z], [s * w / 2, h, z], 0.06);
      this.beam([s * w / 2, 0.03, z - 0.45], [s * w / 2, 0.03, z + 0.45], 0.06);
      if (hooks) this.box(0.04, 0.05, 0.12, [s * w / 2, hooks, z + 0.07], { m: 'accent' });
    }
    this.beam([-w / 2, h, z], [w / 2, h, z], 0.06);
  }
  /** Smith machine: two guide rods and a bar that follows the hands (or `at`). */
  smith({ z = 0, w = 1.24, h = 2.15, at, plates = [0.2] } = {}) {
    for (const s of [-1, 1]) {
      this.rod([s * w / 2, 0.05, z], [s * w / 2, h, z], 0.016);
      this.beam([s * (w / 2 + 0.07), 0, z - 0.12], [s * (w / 2 + 0.07), h, z - 0.12], 0.06);
      this.beam([s * (w / 2 + 0.05), 0.03, z - 0.5], [s * (w / 2 + 0.05), 0.03, z + 0.55], 0.06);
      this.beam([s * w / 2, h, z], [s * (w / 2 + 0.07), h, z - 0.12], 0.05);
    }
    this.beam([-w / 2 - 0.07, h, z - 0.12], [w / 2 + 0.07, h, z - 0.12], 0.06);
    const g = this.add(this.barMesh({ inner: w + 0.06, len: w + 0.36, plates }));
    this.onAfter((rig, pose) => { const p = at ? at(rig, pose) : rig.gripMid(); g.position.set(0, p.y, z); });
    return g;
  }
  /** Pull-up bar at height h above the origin plane z. */
  pullupBar({ h = 2.25, z = 0, w = 1.3 } = {}) {
    this.rod([-w / 2, h, z], [w / 2, h, z], 0.016);
    for (const s of [-1, 1]) { this.beam([s * w / 2, 0, z - 0.45], [s * w / 2, h, z - 0.45], 0.06); this.beam([s * w / 2, h, z - 0.45], [s * w / 2, h, z + 0.02], 0.05); this.beam([s * w / 2, 0.03, z - 0.75], [s * w / 2, 0.03, z + 0.3], 0.06); }
    this.beam([-w / 2, h, z - 0.45], [w / 2, h, z - 0.45], 0.06);
  }
  /** Parallel dip bars, top at height h. */
  dipBars({ h = 1.25, w = 0.56, z = 0, len = 0.5 } = {}) {
    for (const s of [-1, 1]) {
      this.rod([s * w / 2, h, z - len / 2], [s * w / 2, h, z + len / 2], 0.018);
      this.beam([s * w / 2, h - 0.03, z - len / 2], [s * w / 2, 0.03, z - len / 2 - 0.12], 0.055);
      this.beam([s * w / 2, 0.03, z - len / 2 - 0.35], [s * w / 2, 0.03, z + len / 2 + 0.2], 0.055);
    }
    this.beam([-w / 2, 0.03, z - len / 2 - 0.12], [w / 2, 0.03, z - len / 2 - 0.12], 0.055);
  }

  // ---------- cables and machines ----------

  /** Weight stack housing. lift(m) raises the upper plates. yaw turns the front (default facing +Z). */
  stack({ at = [0, 0, 0], yaw = 0, h = 1.9, plates = 10, used = 5 } = {}) {
    const g = this.groupAt(at, [0, yaw, 0]);
    for (const s of [-1, 1]) this.beam([s * 0.17, 0, 0], [s * 0.17, h, 0], 0.05, 'frame', g);
    this.box(0.42, 0.05, 0.3, [0, 0.025, 0], { parent: g }); this.box(0.39, 0.06, 0.1, [0, h, 0], { parent: g });
    for (const s of [-1, 1]) this.rod([s * 0.07, 0.05, 0], [s * 0.07, h, 0], 0.007, 'steel', g);
    const ph = 0.045, top = this.groupAt([0, 0, 0], null, g);
    for (let i = 0; i < plates; i++) {
      const o = this.box(0.27, ph - 0.006, 0.13, [0, 0.08 + i * ph, 0], { m: i >= plates - used ? 'dark' : 'rubber', parent: i >= plates - used ? top : g });
      if (i === plates - used) this.box(0.05, 0.014, 0.02, [0.05, 0.08 + i * ph, 0.072], { m: 'accent', parent: top }); o.castShadow = false;
    }
    const cab = this.rod([0, 0.08 + plates * ph, 0], [0, h, 0], 0.004, 'cable', g);
    return { group: g, lift: (d) => { const y = Math.max(0, Math.min(h - 0.2 - plates * ph, d)); top.position.y = y; cab.userData.setEnds([0, 0.06 + plates * ph + y, 0], [0, h, 0]); } };
  }
  /** Cable tower with a pulley at world height `pulley`. at = foot of the tower, yaw turns the front towards the user. Returns { point, stack }. */
  tower({ at = [0, 0, -0.9], yaw = 0, pulley = 2.05, h = 2.15, reach = 0.2, used = 5 } = {}) {
    const st = this.stack({ at, yaw, h, used });
    const y = rad(yaw), f = new THREE.Vector3(Math.sin(y), 0, Math.cos(y));
    const p = V(at).addScaledVector(f, reach); p.y = pulley;
    const back = V(at).addScaledVector(f, 0.07); back.y = pulley;
    this.beam(back, p.clone().addScaledVector(f, -0.02), 0.05, 'dark');
    const side = new THREE.Vector3(Math.cos(y), 0, -Math.sin(y));
    this.disc(p, 0.045, 0.022, side.toArray(), 'dark');
    return { point: p, stack: st };
  }
  /** Rope or steel cable from a tower (or fixed point) to a moving point. to: (rig, pose) => Vector3. Lifts the stack automatically. */
  cable(from, to, { r = 0.0045, m = 'cable', ratio = 1 } = {}) {
    const p = from.point || V(from);
    const o = this.rod(p, p.clone().add(UP), r, m); o.castShadow = false;
    let base = null;
    this.onAfter((rig, pose) => {
      const q = to(rig, pose); o.userData.setEnds(p, q);
      const l = p.distanceTo(q); if (base === null || l < base) base = l;
      from.stack?.lift((l - base) * ratio);
    });
    return o;
  }
  /** Resistance band between two moving or fixed points, gets thinner when stretched. */
  band(a, b, { r = 0.009, m = 'band' } = {}) {
    const f = (x, rig, pose) => (typeof x === 'function' ? x(rig, pose) : V(x));
    const o = this.rod([0, 0, 0], [0, 1, 0], r, m); let base = null;
    this.onAfter((rig, pose) => {
      const p = f(a, rig, pose), q = f(b, rig, pose); o.userData.setEnds(p, q);
      const l = p.distanceTo(q); if (base === null) base = l; const s = Math.max(0.55, Math.min(1.3, Math.sqrt(base / l))); o.scale.x = o.scale.z = s;
    });
    return o;
  }
  /** Cable attachment between both hands. kind: 'bar' (short straight), 'lat' (long, bent ends), 'v' (close neutral), 'rope', 'row' (wide neutral). Returns (rig) => hook point for the cable. */
  attachment(kind = 'bar', { towards = [0, 1, 0], w } = {}) {
    const g = this.groupAt();
    const T = () => (typeof towards === 'function' ? towards() : V(towards)).normalize();
    if (kind === 'rope') {
      const ropes = ['L', 'R'].map(() => this.rod([0, 0, 0], [0, 1, 0], 0.013, 'rubber'));
      const ends = ['L', 'R'].map(() => { const e = this.mesh(new THREE.SphereGeometry(0.024, 14, 10), 'dark'); return e; });
      const hook = (rig) => { const m = rig.gripMid(); const half = rig.grip('L').distanceTo(rig.grip('R')) / 2; return m.addScaledVector(T(), Math.max(0.05, Math.sqrt(Math.max(0.0025, 0.2 * 0.2 - half * half)))); };
      this.onAfter((rig) => { const h = hook(rig); ['L', 'R'].forEach((s, i) => { const q = rig.grip(s), d = q.clone().sub(h).normalize(); const e = q.clone().addScaledVector(d, 0.06); ropes[i].userData.setEnds(h, e); ends[i].position.copy(e); }); });
      return hook;
    }
    const d = 0.09;
    if (kind === 'lat') { const W = w || 0.62; this.tube([[-W - 0.06, -0.1, 0], [-W + 0.08, -0.02, 0], [-W + 0.2, 0, 0], [0, 0, 0], [W - 0.2, 0, 0], [W - 0.08, -0.02, 0], [W + 0.06, -0.1, 0]].map(([x, y, z]) => [x, y, z]), 0.014, 'steel', g); }
    else if (kind === 'v') { for (const s of [-1, 1]) this.rod([s * 0.07, 0, -0.07], [s * 0.07, 0, 0.07], 0.015, 'steel', g); this.tube([[-0.07, 0, 0], [0, d * 0.9, 0], [0.07, 0, 0]], 0.009, 'steel', g); }
    else if (kind === 'row') { const W = w || 0.24; for (const s of [-1, 1]) this.rod([s * W, 0, -0.07], [s * W, 0, 0.07], 0.015, 'steel', g); this.tube([[-W, 0, 0], [-W * 0.7, d * 0.7, 0], [0, d, 0], [W * 0.7, d * 0.7, 0], [W, 0, 0]], 0.011, 'steel', g); }
    else { const W = (w || 0.5) / 2; this.rod([-W, 0, 0], [W, 0, 0], 0.0145, 'steel', g); for (const s of [-1, 1]) this.rod([s * W, 0, 0], [s * (W + 0.012), 0, 0], 0.021, 'dark', g); }
    this.rod([0, 0, 0], [0, d, 0], 0.008, 'steel', g);
    this.onAfter((rig) => {
      const L = rig.grip('L'), R = rig.grip('R'), x = L.clone().sub(R).normalize();
      let y = T(); y.addScaledVector(x, -y.dot(x)).normalize(); const z = new THREE.Vector3().crossVectors(x, y);
      g.position.copy(L).add(R).multiplyScalar(0.5); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    });
    return (rig) => { const x = rig.grip('L').sub(rig.grip('R')).normalize(); const y = T(); y.addScaledVector(x, -y.dot(x)).normalize(); return rig.gripMid().addScaledVector(y, d); };
  }
  /** Single D-handle in one hand. Returns (rig) => hook point. towards: point the cable comes from. */
  handle(side, towards) {
    const g = this.groupAt();
    this.rod([0, 0, -0.055], [0, 0, 0.055], 0.0145, 'steel', g);
    this.tube([[0, 0, -0.055], [0, 0.07, -0.03], [0, 0.085, 0], [0, 0.07, 0.03], [0, 0, 0.055]], 0.005, 'dark', g);
    const to = (rig, pose) => (typeof towards === 'function' ? towards(rig, pose) : V(towards.point || towards));
    const dir = (rig, pose) => { const z = rig.thumb(side); const y = to(rig, pose).sub(rig.grip(side)); y.addScaledVector(z, -y.dot(z)).normalize(); return [y, z]; };
    this.onAfter((rig, pose) => { const [y, z] = dir(rig, pose); const x = new THREE.Vector3().crossVectors(y, z); g.position.copy(rig.grip(side)); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); });
    return (rig, pose) => rig.grip(side).addScaledVector(dir(rig, pose)[0], 0.085);
  }
  /** Ankle cuff on a leg. Returns (rig) => hook point. */
  cuff(side) {
    const o = this.mesh(new THREE.CylinderGeometry(0.047, 0.043, 0.07, 22), 'dark');
    this.onAfter((rig) => { o.position.copy(rig.at('shin' + side, [0, -0.36, 0])); o.quaternion.copy(rig.b['shin' + side].q); });
    return (rig) => rig.at('shin' + side, [0, -0.36, 0]);
  }

  /** Rotating machine arm. Children are added in local coordinates relative to the pivot (pass lever.group as parent).
   *  lever.set(deg) rotates about `axis`; lever.world(local) gives the current world point, e.g. for hands or feet. */
  lever(pivot, axis = [1, 0, 0]) {
    const g = this.groupAt(pivot); const a = V(axis).normalize();
    return {
      group: g, angle: 0,
      set(d) { this.angle = d; g.quaternion.setFromAxisAngle(a, rad(d)); g.updateMatrixWorld(true); },
      world: (p) => V(p).applyQuaternion(g.quaternion).add(g.position),
      dir: (p) => V(p).applyQuaternion(g.quaternion),
    };
  }
  /** Carriage that slides along a direction (leg press, hack squat). slide.set(metres), slide.world(local). */
  slide(origin, dir) {
    const g = this.groupAt(origin); const o = V(origin), d = V(dir).normalize();
    return { group: g, set: (m) => { g.position.copy(o).addScaledVector(d, m); }, world: (p) => V(p).add(g.position) };
  }

  dispose() {
    this.group.traverse((o) => o.geometry?.dispose());
    for (const m of Object.values(this.mats)) m.dispose();
  }
}
