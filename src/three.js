/**
 * Three.js adapter: a ground plane that blends a dirty color and a
 * clean color through a DirtMask, with procedural noise so large
 * areas don't look flat. Peer dependency: three >= 0.160.
 */
import * as THREE from 'three';
import { DirtMask } from './index.js';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMask;
  uniform vec3 uDirtyColor;
  uniform vec3 uCleanColor;
  uniform float uNoiseScale;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    float dirt = texture2D(uMask, vUv).r;
    float n = noise(vUv * uNoiseScale) * 0.6 + noise(vUv * uNoiseScale * 4.0) * 0.4;
    vec3 dirty = uDirtyColor * (0.75 + 0.5 * n);
    vec3 clean = uCleanColor * (0.9 + 0.2 * n);
    gl_FragColor = vec4(mix(clean, dirty, smoothstep(0.02, 0.98, dirt)), 1.0);
  }
`;

export class DirtGround extends THREE.Mesh {
  /**
   * @param {object} [opts]
   * @param {number} [opts.size=20]        plane size in world units
   * @param {number} [opts.resolution=256] mask grid resolution
   * @param {number|string} [opts.dirtyColor=0x4a3421]
   * @param {number|string} [opts.cleanColor=0xc9a06a]
   * @param {DirtMask} [opts.mask]         bring your own (e.g. restored save)
   */
  constructor({ size = 20, resolution = 256, dirtyColor = 0x4a3421, cleanColor = 0xc9a06a, mask } = {}) {
    const dirtMask = mask ?? new DirtMask({ width: resolution, height: resolution });
    const texData = new Uint8Array(dirtMask.width * dirtMask.height);
    const texture = new THREE.DataTexture(texData, dirtMask.width, dirtMask.height, THREE.RedFormat);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: {
        uMask: { value: texture },
        uDirtyColor: { value: new THREE.Color(dirtyColor) },
        uCleanColor: { value: new THREE.Color(cleanColor) },
        uNoiseScale: { value: 24 },
      },
    });
    super(new THREE.PlaneGeometry(size, size), material);
    this.rotation.x = -Math.PI / 2;
    this.size = size;
    this.mask = dirtMask;
    this._texData = texData;
    this._texture = texture;
    this.syncTexture(true);
  }

  /** World position -> normalized UV on the plane (null if outside). */
  worldToUv(point) {
    const local = this.worldToLocal(point.clone());
    const u = local.x / this.size + 0.5;
    const v = local.y / this.size + 0.5;
    return (u < 0 || u > 1 || v < 0 || v > 1) ? null : { u, v };
  }

  /** Clean at a world position. Returns dirt removed. */
  cleanAt(point, brushOpts) {
    const uv = this.worldToUv(point);
    if (!uv) return 0;
    const removed = this.mask.brush(uv.u, uv.v, brushOpts);
    if (removed > 0) this.syncTexture();
    return removed;
  }

  /** Push mask changes into the GPU texture. */
  syncTexture(full = false) {
    const cells = this.mask.takeDirtyCells();
    if (full) {
      for (let i = 0; i < this.mask.data.length; i++) this._texData[i] = this.mask.data[i] * 255;
    } else {
      for (const i of cells) this._texData[i] = this.mask.data[i] * 255;
    }
    if (full || cells.length) this._texture.needsUpdate = true;
  }

  progress() { return this.mask.progress(); }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this._texture.dispose();
  }
}
