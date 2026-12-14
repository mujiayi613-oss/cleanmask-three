# API Reference

## DirtMask (`cleanmask-three`)

```js
import { DirtMask } from 'cleanmask-three';
```

### `new DirtMask({ width = 128, height = 128, initial = 1 })`
Creates a dirt grid. Values are 0 (clean) to 1 (fully dirty).

### `brush(u, v, { radius = 0.05, strength = 0.25, falloff = 'smooth' })`
One brush dab at normalized UV `(u, v)`. `radius` is in normalized units
(of width); `strength` is dirt removed at the center per dab.
`falloff`: `'smooth'` (quartic, default), `'linear'`, or `'hard'`.
Returns total dirt removed.

### `brushLine(u0, v0, u1, v1, opts)`
Continuous stroke between two UV points, sampling dabs along the segment
so fast pointer movement doesn't leave gaps. Same options as `brush`.

### `progress()`
Fraction cleaned, 0–1.

### `get(x, y)` / `set(x, y, value)`
Direct cell access in grid coordinates. Out-of-bounds reads return 0;
writes are ignored. Values clamp to 0–1.

### `takeDirtyCells()`
Indices of cells changed since the last call; clears the set. Use it to
update only part of a texture.

### `reset(value = 1)`
Fill all cells with `value`; emits `reset`.

### `serialize()` / `DirtMask.deserialize(obj)`
Versioned, JSON-safe snapshot: `{ v: 1, width, height, data }` where
`data` is base64 of one byte per cell. `deserialize` throws `TypeError`
on malformed input.

### `on(event, fn)`
Events: `'brush'` with `{ u, v, removed, progress }`, `'reset'` with
`{ progress }`. Returns an unsubscribe function.

## DirtGround (`cleanmask-three/three`)

```js
import { DirtGround } from 'cleanmask-three/three';
```

Peer dependency: `three >= 0.160`.

### `new DirtGround({ size = 20, resolution = 256, dirtyColor, cleanColor, mask })`
A flat `THREE.Mesh` plane. Pass a restored `DirtMask` as `mask` to resume
saved progress; otherwise a fresh fully-dirty mask is created.

### `cleanAt(point, brushOpts)`
Clean at a world-space `THREE.Vector3` (e.g. a raycast hit point).
Returns dirt removed; 0 if the point is outside the plane.

### `worldToUv(point)`
World position to normalized UV, or `null` outside the plane.

### `syncTexture(full = false)`
Push mask changes into the GPU texture. Called automatically by
`cleanAt`; call manually after brushing `ground.mask` directly.

### `progress()` / `dispose()`
Cleaning progress 0–1; release GPU resources.
