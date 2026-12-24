// The mannequin: one skinned body plus rigid hands, coloured per muscle.

import * as THREE from '../../vendor/three.module.min.js';
import { Rig, REST, BONES } from './rig.js';

let geo = null;
/** Loads the shared geometry once. */
export function loadBody(url = new URL('../../img/body.bin', import.meta.url)) {
  geo ||= fetch(url).then((r) => { if (!r.ok) throw new Error('body.bin ' + r.status); return r.arrayBuffer(); }).then(parse)
    .catch((e) => { geo = null; throw e; });
  return geo;
}

function parse(buf) {
  const len = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  const base = 4 + len;
  const make = (d) => {
    const g = new THREE.BufferGeometry();
    const raw = new Int16Array(buf, base + d.pos, d.n * 3), pos = new Float32Array(d.n * 3);
    for (let i = 0; i < raw.length; i++) pos[i] = raw[i] / 32767 * d.scale.s + (i % 3 === 1 ? d.scale.oy : 0);
    const nr = new Int8Array(buf, base + d.nor, d.n * 4), nor = new Int8Array(d.n * 3), ao = new Float32Array(d.n);
    for (let i = 0; i < d.n; i++) { nor[i * 3] = nr[i * 4]; nor[i * 3 + 1] = nr[i * 4 + 1]; nor[i * 3 + 2] = nr[i * 4 + 2]; ao[i] = nr[i * 4 + 3] / 127; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, base + d.idx, d.tris), 1));
    if (d.si !== undefined) {
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, base + d.si, d.n * 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, base + d.sw, d.n * 4), 4, true));
      g.userData.mu = new Uint8Array(buf, base + d.mu, d.n * 4);
    }
    g.userData.ao = ao;
    return g;
  };
  return { muscles: head.muscles, body: make(head.body), fist: make(head.fist), open: make(head.open) };
}

export const SKIN = {
  light: { skin: 0xc9c4bd, none: 0xbdb7af, head: 0xc4beb6, shoe: 0x2b2f36, first: 0xe5432d, second: 0xf2a65a },
  dark: { skin: 0xa9a59f, none: 0x9d9891, head: 0xa5a099, shoe: 0x20242b, first: 0xff5a3c, second: 0xf0a04e },
};

/** Muscle groups of the exercise data mapped to the painted regions of the mesh. */
export const REGIONS = {
  chest: ['chest', 'chestU'], chestUpper: ['chestU'], chestLower: ['chest'],
  shouldersFront: ['deltF'], shouldersSide: ['deltS'], shouldersRear: ['deltR'],
  biceps: ['biceps'], triceps: ['triceps'], forearms: ['forearms'],
  traps: ['traps'], midback: ['midback'], lats: ['lats'], lowerback: ['lowerback'], rotator: ['rotator'],
  abs: ['abs'], obliques: ['obliques'], serratus: ['serratus'], hipflexors: ['hipflexors'],
  glutes: ['glutes'], abductors: ['abductors'], adductors: ['adductors'],
  quads: ['quads'], hamstrings: ['hamstrings'], calves: ['calves'], tibialis: ['tibialis'], neck: ['neck'],
};

export class Figure {
  constructor(data, theme = 'light') {
    this.data = data;
    this.rig = new Rig();
    this.group = new THREE.Group();
    this.levels = {};
    this.theme = theme;

    const bind = new Rig().solve(REST);
    const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
    this.bones = BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; });
    const inv = BONES.map((n) => m.clone().compose(bind.b[n].p, bind.b[n].q, one).invert());
    this.skeleton = new THREE.Skeleton(this.bones, inv);

    const g = data.body.clone();
    g.userData = data.body.userData;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.0 });
    this.mesh = new THREE.SkinnedMesh(g, this.mat);
    this.mesh.bind(this.skeleton, new THREE.Matrix4());
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    this.hands = {};
    for (const side of ['L', 'R']) {
      const holder = new THREE.Group();
      holder.matrixAutoUpdate = false;
      for (const kind of ['fist', 'open']) {
        const hg = data[kind].clone();
        hg.userData = data[kind].userData;
        hg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(hg.attributes.position.count * 3), 3));
        const h = new THREE.Mesh(hg, this.mat);
        h.scale.x = side === 'L' ? 1 : -1;
        h.castShadow = h.receiveShadow = true;
        h.visible = kind === 'fist';
        h.name = kind;
        holder.add(h);
      }
      this.hands[side] = holder;
      this.group.add(holder);
    }
    this.paint({});
  }

  setTheme(theme) { this.theme = theme; this.paint(this.levels); }

  /** levels: { region: 0..1 }. 1 = primary colour, about 0.45 = secondary. Pass a custom ramp for heat maps. */
  paint(levels, ramp) {
    this.levels = levels;
    const T = SKIN[this.theme];
    const skin = new THREE.Color(T.skin), first = new THREE.Color(T.first), second = new THREE.Color(T.second);
    const per = this.data.muscles.map((name) => new THREE.Color(name === 'none' ? T.none : name === 'head' ? T.head : name === 'shoe' ? T.shoe : T.skin));
    const lvl = {};
    for (const [region, x] of Object.entries(levels)) for (const part of REGIONS[region] || []) lvl[part] = Math.max(lvl[part] || 0, x);
    for (const [part, x] of Object.entries(lvl)) {
      const i = this.data.muscles.indexOf(part);
      if (ramp) per[i].copy(ramp(x, skin));
      else if (x > 0.75) per[i].copy(first);
      else if (x > 0) per[i].copy(skin).lerp(second, Math.min(1, x * 1.7));
    }
    const g = this.mesh.geometry, mu = g.userData.mu, ao = g.userData.ao, col = g.attributes.color.array;
    const c = new THREE.Color();
    for (let i = 0; i < ao.length; i++) {
      c.copy(per[mu[i * 4]]);
      if (mu[i * 4 + 2]) c.lerp(per[mu[i * 4 + 1]], mu[i * 4 + 2] / 255);
      const a = 0.4 + 0.6 * ao[i];
      col[i * 3] = c.r * a; col[i * 3 + 1] = c.g * a; col[i * 3 + 2] = c.b * a;
    }
    g.attributes.color.needsUpdate = true;
    const hc = new THREE.Color(T.none);
    for (const h of Object.values(this.hands)) for (const mesh of h.children) {
      const ha = mesh.geometry.userData.ao, arr = mesh.geometry.attributes.color.array;
      for (let i = 0; i < ha.length; i++) { const a = 0.4 + 0.6 * ha[i]; arr[i * 3] = hc.r * a; arr[i * 3 + 1] = hc.g * a; arr[i * 3 + 2] = hc.b * a; }
      mesh.geometry.attributes.color.needsUpdate = true;
    }
  }

  /** Applies a pose. pose.hands / handL / handR: 'fist' (default) or 'open'. */
  pose(pose) {
    const r = this.rig.solve(pose);
    const one = new THREE.Vector3(1, 1, 1);
    BONES.forEach((n, i) => this.bones[i].matrixWorld.compose(r.b[n].p, r.b[n].q, one));
    this.skeleton.update();
    for (const side of ['L', 'R']) {
      const b = r.b['hand' + side], h = this.hands[side];
      h.matrix.compose(b.p, b.q, one);
      h.matrixWorldNeedsUpdate = true;
      const kind = pose['hand' + side] || pose.hands || 'fist';
      for (const c of h.children) c.visible = c.name === kind;
    }
    return r;
  }

  dispose() {
    this.mesh.geometry.dispose(); this.mat.dispose(); this.skeleton.dispose();
    for (const h of Object.values(this.hands)) for (const c of h.children) c.geometry.dispose();
  }
}
