import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DirtMask } from '../src/index.js';

test('starts fully dirty, progress 0', () => {
  const m = new DirtMask({ width: 16, height: 16 });
  assert.equal(m.progress(), 0);
  assert.equal(m.get(0, 0), 1);
});

test('brush removes dirt gradually, center more than edge', () => {
  const m = new DirtMask({ width: 64, height: 64 });
  const removed = m.brush(0.5, 0.5, { radius: 0.1, strength: 0.5 });
  assert.ok(removed > 0);
  assert.ok(m.get(32, 32) < 0.6, 'center cleaned most');
  assert.ok(m.get(32, 32) < m.get(37, 32), 'falloff: edge dirtier than center');
  assert.equal(m.get(0, 0), 1, 'far cells untouched');
  assert.ok(m.progress() > 0 && m.progress() < 1);
});

test('repeated brushing reaches clean and never goes negative', () => {
  const m = new DirtMask({ width: 32, height: 32 });
  for (let i = 0; i < 50; i++) m.brush(0.5, 0.5, { radius: 0.2, strength: 0.4 });
  assert.equal(m.get(16, 16), 0);
  for (const v of m.data) assert.ok(v >= 0 && v <= 1);
});

test('brushLine cleans a continuous stroke', () => {
  const m = new DirtMask({ width: 64, height: 64 });
  m.brushLine(0.1, 0.5, 0.9, 0.5, { radius: 0.05, strength: 0.8 });
  assert.ok(m.get(32, 32) < 0.5, 'middle of stroke cleaned');
  assert.equal(m.get(32, 4), 1, 'off-stroke untouched');
});

test('serialize / deserialize round-trips', () => {
  const m = new DirtMask({ width: 24, height: 18 });
  m.brush(0.3, 0.7, { radius: 0.15, strength: 0.6 });
  const restored = DirtMask.deserialize(JSON.parse(JSON.stringify(m.serialize())));
  assert.equal(restored.width, 24);
  assert.ok(Math.abs(restored.progress() - m.progress()) < 0.01);
});

test('deserialize rejects malformed snapshots', () => {
  assert.throws(() => DirtMask.deserialize(null), TypeError);
  assert.throws(() => DirtMask.deserialize({ v: 1, width: 4, height: 4, data: 'AA==' }), TypeError);
});

test('dirty-cell tracking and reset', () => {
  const m = new DirtMask({ width: 16, height: 16 });
  m.brush(0.5, 0.5, { radius: 0.1, strength: 0.5 });
  assert.ok(m.takeDirtyCells().length > 0);
  assert.equal(m.takeDirtyCells().length, 0, 'cleared after take');
  m.reset();
  assert.equal(m.progress(), 0);
});

test('brush event fires with progress', () => {
  const m = new DirtMask({ width: 16, height: 16 });
  let seen = null;
  m.on('brush', (e) => { seen = e; });
  m.brush(0.5, 0.5, { radius: 0.2, strength: 0.5 });
  assert.ok(seen && seen.removed > 0 && seen.progress > 0);
});
