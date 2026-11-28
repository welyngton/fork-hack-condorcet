import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distance, lerp, clampToBox, inBox, roundPoint } from '../js/core/geometry.js';

test('distance é euclidiana', () => {
  assert.equal(distance([0, 0], [3, 4]), 5);
  assert.ok(Math.abs(distance([2, 3], [1, 1]) - Math.sqrt(5)) < 1e-12);
});

test('lerp com ε reduz a distância por (1 − ε)', () => {
  const z = [2, 3];
  const x = [6, 3];
  const z2 = lerp(z, x, 0.25);
  assert.ok(Math.abs(distance(z2, x) - 0.75 * distance(z, x)) < 1e-12);
});

test('clampToBox e inBox', () => {
  const box = { xMin: 0.5, xMax: 6.5, yMin: 0.5, yMax: 7.5 };
  assert.deepEqual(clampToBox([0, 9], box), [0.5, 7.5]);
  assert.ok(inBox([1, 1], box));
  assert.ok(!inBox([0, 1], box));
});

test('roundPoint', () => {
  assert.deepEqual(roundPoint([1.23456, 2.98765]), [1.23, 2.99]);
});
