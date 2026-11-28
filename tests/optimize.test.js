import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minimize, sumOfDistances, maxDistance } from '../js/core/optimize.js';
import { VOTERS, PLANS, DEFAULT_LIMITS } from '../js/data/scenario.js';

const ideals = VOTERS.map((v) => v.ideal);

test('o ótimo da soma não é pior que nenhum plano', () => {
  const { value } = minimize(ideals, DEFAULT_LIMITS);
  for (const p of PLANS) assert.ok(value <= sumOfDistances(p.pos, ideals) + 1e-9);
});

test('ponto de Fermat–Weber: as forças unitárias se anulam', () => {
  const { point } = minimize(ideals, DEFAULT_LIMITS, { tolerance: 1e-9 });
  // Gradiente da soma de distâncias = Σ (x − aᵢ)/‖x − aᵢ‖ ≈ 0 no interior.
  const g = ideals.reduce((acc, a) => {
    const d = Math.hypot(point[0] - a[0], point[1] - a[1]);
    return [acc[0] + (point[0] - a[0]) / d, acc[1] + (point[1] - a[1]) / d];
  }, [0, 0]);
  assert.ok(Math.hypot(...g) < 1e-3);
});

test('limites ativos: o ótimo fica na borda da caixa', () => {
  const box = { xMin: 4, xMax: 6.5, yMin: 0.5, yMax: 7.5 };
  const { point } = minimize(ideals, box);
  assert.ok(Math.abs(point[0] - 4) < 1e-6);
});

test('critério minimax: centro do menor círculo que cobre os ideais', () => {
  const { point, value } = minimize(ideals, { xMin: 0, xMax: 7, yMin: 0, yMax: 8 }, { objective: 'max', tolerance: 1e-9 });
  // Para este triângulo, o maior lado é V2–V3 e o círculo mínimo é o circuncírculo.
  const dists = ideals.map((a) => Math.hypot(point[0] - a[0], point[1] - a[1]));
  assert.ok(Math.abs(value - maxDistance(point, ideals)) < 1e-12);
  assert.ok(Math.max(...dists) - Math.min(...dists) < 1e-3);
});
