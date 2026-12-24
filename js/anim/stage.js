// Renderer, light, floor and an orbit camera. One stage per visible canvas.

import * as THREE from '../../vendor/three.module.min.js';

export const THEMES = {
  light: { bg: 0xeceef1, floor: 0xdfe2e7, hemiSky: 0xffffff, hemiGround: 0xb9bcc4, key: 2.4, hemi: 1.55 },
  dark: { bg: 0x17191d, floor: 0x1f2227, hemiSky: 0xcfd6e4, hemiGround: 0x34363c, key: 2.5, hemi: 1.15 },
};

export class Stage {
  constructor(canvas, { theme = 'light', alpha = false, shadows = true, pixelRatio } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, preserveDrawingBuffer: !!pixelRatio });
    this.renderer.setPixelRatio(pixelRatio || Math.min(2, globalThis.devicePixelRatio || 1));
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
    this.cam = { yaw: 35, pitch: 10, dist: 4.6, target: new THREE.Vector3(0, 0.9, 0) };
    this.alpha = alpha;

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5);
    this.key = new THREE.DirectionalLight(0xffffff, 2.4);
    this.key.castShadow = shadows;
    this.key.shadow.mapSize.set(1024, 1024);
    Object.assign(this.key.shadow.camera, { left: -1.7, right: 1.7, top: 1.9, bottom: -1.7, near: 0.5, far: 9 });
    this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 0.012; this.key.shadow.radius = 4;
    this.rim = new THREE.DirectionalLight(0xdfe8ff, 0.8);
    this.scene.add(this.hemi, this.key, this.key.target, this.rim, this.rim.target);

    // round floor that fades into the background
    this.floorMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { c: { value: new THREE.Color() } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; uniform vec3 c; void main(){ float d = length(u - .5) * 2.; gl_FragColor = vec4(c, (1. - smoothstep(.35, 1., d)) * .9);\n#include <colorspace_fragment>\n}',
    });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), this.floorMat);
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -0.002; this.floor.renderOrder = -2;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.ShadowMaterial({ opacity: 0.2, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = -0.001; this.shadow.receiveShadow = true; this.shadow.renderOrder = -1;
    this.scene.add(this.floor, this.shadow);
    this.setTheme(theme);
  }

  setTheme(theme) {
    const t = THEMES[theme]; this.theme = theme;
    if (!this.alpha) this.scene.background = new THREE.Color(t.bg);
    this.floorMat.uniforms.c.value.set(t.floor);
    this.hemi.color.set(t.hemiSky); this.hemi.groundColor.set(t.hemiGround); this.hemi.intensity = t.hemi;
    this.key.intensity = t.key;
    this.shadow.material.opacity = theme === 'dark' ? 0.45 : 0.2;
  }

  size(w, h) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** yaw 0 looks at the front of the figure, 90 at its left side, 180 at the back. */
  render() {
    const { yaw, pitch, dist, target } = this.cam;
    const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch);
    const d = dist * Math.max(1, 1.02 / this.camera.aspect);
    this.camera.position.set(target.x + d * Math.sin(y) * Math.cos(p), target.y + d * Math.sin(p), target.z + d * Math.cos(y) * Math.cos(p));
    this.camera.lookAt(target);
    // light follows the camera a bit, so the visible side is always modelled
    const l = y + 0.62;
    this.key.position.set(target.x + Math.sin(l) * 2.6, target.y + 3.3, target.z + Math.cos(l) * 2.6);
    this.key.target.position.copy(target);
    this.rim.position.set(target.x - Math.sin(y - 0.5) * 3, target.y + 1.6, target.z - Math.cos(y - 0.5) * 3);
    this.rim.target.position.copy(target);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() { this.renderer.dispose(); this.renderer.forceContextLoss?.(); }
}
