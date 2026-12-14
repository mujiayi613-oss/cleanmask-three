# cleanmask-three

**Gradual dirt-cleaning for Three.js games.** Brush strokes fade pollution
continuously — no cell-by-cell popping — with progress tracking and
save/restore built in.

[中文说明](./README.zh-CN.md) · MIT License · Zero-dependency core

![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue) ![License](https://img.shields.io/badge/license-MIT-green)

## Why

Cleaning / restoration games (pressure-wash sims, beach cleanup, planet
cleanup…) all need the same hard part: a dirt layer that disappears
*smoothly* under a brush, remembers how clean each spot is, and can be
saved and restored. Hand-rolling that per project usually ends with
blocky grid popping or a full-canvas repaint every frame.

`cleanmask-three` extracts that piece into a small, tested library:

- **`DirtMask`** — a renderer-agnostic dirt grid (`Float32Array`, values
  0–1) with smooth-falloff brushes, continuous line strokes, progress
  percentage, dirty-cell tracking for partial texture uploads, and
  compact base64 serialization for saves. No dependencies; works with
  Canvas 2D or any renderer.
- **`DirtGround`** — a Three.js ground plane whose shader blends dirty
  and clean colors (with procedural noise so big areas don't look flat)
  through the mask. Clean it by world position; it handles UV mapping
  and texture sync.

## Quick start

```bash
npm install cleanmask-three three
```

```js
import { DirtGround } from 'cleanmask-three/three';

const ground = new DirtGround({
  size: 20,                 // world units
  resolution: 256,          // mask grid
  dirtyColor: 0x4a3421,
  cleanColor: 0xc9a06a,
});
scene.add(ground);

// Each frame / pointer move, raycast to the ground and clean there:
ground.cleanAt(hitPoint, { radius: 0.055, strength: 0.35 });
console.log(Math.round(ground.progress() * 100) + '% clean');

// Save & restore cleaning progress:
localStorage.setItem('save', JSON.stringify(ground.mask.serialize()));
```

Core only (no Three.js):

```js
import { DirtMask } from 'cleanmask-three';

const mask = new DirtMask({ width: 256, height: 256 });
mask.brushLine(0.1, 0.5, 0.9, 0.5, { radius: 0.05, strength: 0.4 });
mask.progress(); // 0..1
```

## Demo

```bash
npm run demo   # then open http://localhost:5173
```

Drag on the ground to clean it. Progress persists in `localStorage`;
the Reset button re-dirties everything. The demo is a single HTML file
using an import map — no build step.

## API

### `new DirtMask({ width, height, initial })`

| Method | Description |
|---|---|
| `brush(u, v, { radius, strength, falloff })` | One dab in normalized UV space. `falloff`: `'smooth'` (default), `'linear'`, `'hard'`. Returns dirt removed. |
| `brushLine(u0, v0, u1, v1, opts)` | Continuous stroke between two UV points — use between pointer samples. |
| `progress()` | Fraction cleaned, 0–1. |
| `get(x, y)` / `set(x, y, value)` | Direct cell access. |
| `takeDirtyCells()` | Cell indices changed since last call (for partial uploads). |
| `reset(value = 1)` | Refill the mask. |
| `serialize()` / `DirtMask.deserialize(obj)` | JSON-safe snapshot (quantized base64) and restore. |
| `on('brush' \| 'reset', fn)` | Events; brush events carry `{ removed, progress }`. |

### `new DirtGround({ size, resolution, dirtyColor, cleanColor, mask })`

A `THREE.Mesh` (plane, rotated flat). Extra methods: `cleanAt(point, opts)`,
`worldToUv(point)`, `syncTexture()`, `progress()`, `dispose()`.
Pass a restored `DirtMask` as `mask` to resume a saved game.
Peer dependency: `three >= 0.160`.

Full reference: [docs/API.md](./docs/API.md).

## Design notes

- **Continuous, not binary.** Each cell stores *how dirty* it is, and the
  brush removes a fraction with a smooth falloff — so a toothbrush feels
  slow and an industrial washer feels fast, just by tuning `strength`.
- **Cheap on phones.** Cleaning touches only cells inside the brush;
  texture sync uploads only changed cells' values into a single-channel
  `DataTexture`. A 256×256 mask is 64 KB.
- **Save-friendly.** Snapshots quantize to bytes and base64-encode:
  a 256×256 save is ~87 KB of JSON, and older saves stay loadable
  (versioned format).

## Roadmap

- [ ] Brush shapes (round / square / spray cone)
- [ ] Multi-layer dirt (dust over grime over stains)
- [ ] Example: third-person character + virtual joystick
- [ ] TypeScript declarations

## Contributing

Issues and PRs are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md).
Run the test suite with `npm test` (Node's built-in runner, no deps).

## License

[MIT](./LICENSE)
