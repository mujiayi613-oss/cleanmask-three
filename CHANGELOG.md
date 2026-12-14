# Changelog

## Unreleased

## 0.1.0 — 2026-12-14

- `DirtMask`: gradual dirt grid with smooth/linear/hard brush falloff,
  continuous line strokes, progress, dirty-cell tracking, events,
  and versioned base64 save/restore.
- `DirtGround`: Three.js ground plane blending dirty/clean colors
  through the mask with procedural noise; clean by world position.
- Interactive demo (drag to clean, localStorage persistence).
- Test suite on Node's built-in runner; CI on GitHub Actions.
