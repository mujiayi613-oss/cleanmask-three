/**
 * cleanmask-three — core dirt mask (zero dependencies).
 *
 * A grid of dirt values in [0, 1] (1 = fully dirty, 0 = clean).
 * Brush strokes reduce dirt continuously with a smooth falloff, so
 * cleaning looks gradual instead of popping cell by cell.
 * The mask is renderer-agnostic: use it with Three.js (see
 * `cleanmask-three/three`), Canvas 2D, or your own renderer.
 */
export class DirtMask {
  /**
   * @param {object} [opts]
   * @param {number} [opts.width=128]   grid columns
   * @param {number} [opts.height=128]  grid rows
   * @param {number} [opts.initial=1]   starting dirt per cell (0..1)
   */
  constructor({ width = 128, height = 128, initial = 1 } = {}) {
    if (!Number.isInteger(width) || width < 1) throw new RangeError('width must be a positive integer');
    if (!Number.isInteger(height) || height < 1) throw new RangeError('height must be a positive integer');
    this.width = width;
    this.height = height;
    this.data = new Float32Array(width * height).fill(clamp01(initial));
    this._listeners = new Map();
    this._dirtyCells = new Set();
  }

  /** Dirt value at cell (x, y); out-of-bounds reads return 0. */
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0;
    return this.data[y * this.width + x];
  }

  /** Set one cell directly (clamped to 0..1). */
  set(x, y, value) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = y * this.width + x;
    const v = clamp01(value);
    if (this.data[i] !== v) { this.data[i] = v; this._dirtyCells.add(i); }
  }

  /**
   * Apply one brush dab in normalized UV space (0..1, 0..1).
   * @param {number} u @param {number} v  center, normalized
   * @param {object} [opts]
   * @param {number} [opts.radius=0.05]   radius in normalized units (of width)
   * @param {number} [opts.strength=0.25] dirt removed at the center per dab
   * @param {'smooth'|'linear'|'hard'} [opts.falloff='smooth']
   * @returns {number} total dirt removed by this dab
   */
  brush(u, v, { radius = 0.05, strength = 0.25, falloff = 'smooth' } = {}) {
    const cx = u * this.width, cy = v * this.height;
    const r = Math.max(0.5, radius * this.width);
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(this.width - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(this.height - 1, Math.ceil(cy + r));
    let removed = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
        if (d >= 1) continue;
        const f = falloff === 'hard' ? 1 : falloff === 'linear' ? 1 - d : (1 - d * d) * (1 - d * d);
        const i = y * this.width + x;
        const before = this.data[i];
        if (before <= 0) continue;
        const after = Math.max(0, before - strength * f);
        this.data[i] = after;
        removed += before - after;
        this._dirtyCells.add(i);
      }
    }
    if (removed > 0) this._emit('brush', { u, v, removed, progress: this.progress() });
    return removed;
  }

  /** Brush along a line segment — use between pointer samples for continuous strokes. */
  brushLine(u0, v0, u1, v1, opts = {}) {
    const dist = Math.hypot(u1 - u0, v1 - v0);
    const step = Math.max(0.002, (opts.radius ?? 0.05) * 0.4);
    const n = Math.max(1, Math.ceil(dist / step));
    let removed = 0;
    for (let i = 1; i <= n; i++) removed += this.brush(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n, opts);
    return removed;
  }

  /** Fraction cleaned, 0..1 (1 = spotless). */
  progress() {
    let sum = 0;
    for (let i = 0; i < this.data.length; i++) sum += this.data[i];
    return 1 - sum / this.data.length;
  }

  /** Indices changed since last call; clears the set. For partial texture uploads. */
  takeDirtyCells() {
    const cells = [...this._dirtyCells];
    this._dirtyCells.clear();
    return cells;
  }

  /** Fill every cell with `value` (default: fully dirty again). */
  reset(value = 1) {
    this.data.fill(clamp01(value));
    for (let i = 0; i < this.data.length; i++) this._dirtyCells.add(i);
    this._emit('reset', { progress: this.progress() });
  }

  /** Serialize to a compact JSON-safe object (base64 of quantized bytes). */
  serialize() {
    const bytes = new Uint8Array(this.data.length);
    for (let i = 0; i < this.data.length; i++) bytes[i] = Math.round(this.data[i] * 255);
    return { v: 1, width: this.width, height: this.height, data: bytesToBase64(bytes) };
  }

  /** Restore from serialize() output. Throws on malformed input. */
  static deserialize(obj) {
    if (!obj || obj.v !== 1 || typeof obj.data !== 'string') throw new TypeError('invalid DirtMask snapshot');
    const bytes = base64ToBytes(obj.data);
    if (bytes.length !== obj.width * obj.height) throw new TypeError('snapshot size mismatch');
    const mask = new DirtMask({ width: obj.width, height: obj.height, initial: 0 });
    for (let i = 0; i < bytes.length; i++) mask.data[i] = bytes[i] / 255;
    for (let i = 0; i < bytes.length; i++) mask._dirtyCells.add(i);
    return mask;
  }

  on(event, fn) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(fn);
    return () => this._listeners.get(event)?.delete(fn);
  }

  _emit(event, payload) {
    for (const fn of this._listeners.get(event) ?? []) fn(payload);
  }
}

const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function base64ToBytes(b64) {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const s = atob(b64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}
