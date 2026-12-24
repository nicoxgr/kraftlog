// Turns a movement definition (see moves/) into a playable clip: poses, gear, timing and camera.

import * as THREE from '../../vendor/three.module.min.js';
import { Rig, lerpPose } from './rig.js';
import { Kit } from './gear.js';

const ease = (t) => t * t * (3 - 2 * t);

export class Clip {
  constructor(def, theme = 'light') {
    this.def = def;
    this.kit = new Kit(theme);
    this.def.gear?.(this.kit);
    this.first = this.def.start || Object.keys(this.def.poses)[0];
    let t = 0, prev = this.first;
    this.segs = this.def.seq.map(([to, s, label]) => { const g = { from: prev, to, t0: t, t1: t + s, label }; prev = to; t += s; return g; });
    this.duration = t;
    this.probe();
  }

  /** Pose at time t (seconds, wraps around). */
  poseAt(t) {
    t = ((t % this.duration) + this.duration) % this.duration;
    const g = this.segs.find((s) => t < s.t1) || this.segs.at(-1);
    this.label = g.label;
    const P = this.def.poses, u = ease((t - g.t0) / (g.t1 - g.t0));
    const pose = g.from === g.to ? structuredClone(P[g.to]) : lerpPose(P[g.from], P[g.to], u);
    this.def.drive?.(pose, this.kit);
    return pose;
  }

  /** Runs the cycle once without drawing: cable lengths, camera framing and IK errors. */
  probe() {
    const rig = new Rig(), pts = [], N = 24;
    this.miss = 0; this.low = 0;
    for (let i = 0; i < N; i++) {
      const pose = this.poseAt(this.duration * i / N);
      rig.solve(pose); this.kit.update(rig, pose);
      this.miss = Math.max(this.miss, rig.miss);
      for (const n of ['pelvis', 'chest', 'head', 'handL', 'handR', 'footL', 'footR', 'toeL', 'toeR', 'farmL', 'farmR', 'shinL', 'shinR', 'uarmL', 'uarmR']) {
        const p = rig.b[n].p.clone(); if (n === 'head') p.copy(rig.at('head', [0, 0.17, 0.02])); pts.push(p); this.low = Math.min(this.low, p.y - 0.02);
      }
      pts.push(rig.sole('L', 0.15), rig.sole('R', 0.15), rig.grip('L'), rig.grip('R'));
    }
    this.points = pts;
  }

  /** Camera that frames the whole movement. aspect = width / height. */
  camera(aspect = 1, { spin = false } = {}) {
    const v = { yaw: 40, pitch: 9, pad: 0.13, ...this.def.view };
    const c = new THREE.Vector3(), pts = [...this.points, ...(v.include || []).map((p) => new THREE.Vector3(...p))];
    new THREE.Box3().setFromPoints(pts).getCenter(c);
    if (v.at) c.set(...v.at);
    const tan = Math.tan(THREE.MathUtils.degToRad(14));
    let dist = 0;
    for (const yaw of spin ? [v.yaw, v.yaw + 45, v.yaw + 90, v.yaw + 135] : [v.yaw]) {
      const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(v.pitch);
      const f = new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
      const r = new THREE.Vector3(Math.cos(y), 0, -Math.sin(y)), u = new THREE.Vector3().crossVectors(f, r);
      for (const q of pts) {
        const d = q.clone().sub(c), z = d.dot(f);
        dist = Math.max(dist, z + (Math.abs(d.dot(u)) + v.pad) / tan, z + (Math.abs(d.dot(r)) + v.pad) / (tan * aspect));
      }
    }
    return { yaw: v.yaw, pitch: v.pitch, dist: dist * (v.zoom || 1), target: c };
  }

  dispose() { this.kit.dispose(); }
}
