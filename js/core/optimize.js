/**
 * @module core/optimize
 * Busca do "melhor plano coletivo" dentro de uma caixa de limites.
 *
 * Problema (programação não linear com restrições de caixa):
 *
 *   min Z(x) = Σᵢ ‖x − aᵢ‖          (critério "soma", ponto de Fermat–Weber)
 *   ou
 *   min Z(x) = maxᵢ ‖x − aᵢ‖        (critério "pior caso", minimax)
 *
 *   sujeito a  xMin ≤ x₁ ≤ xMax,  yMin ≤ x₂ ≤ yMax
 *
 * As duas funções objetivo são convexas, então qualquer mínimo local
 * dentro da caixa (que é convexa) é global. Usamos uma busca em grade
 * grossa seguida de busca por padrões (pattern search), que é simples,
 * robusta e não exige derivadas — a soma de distâncias não é
 * diferenciável nos pontos ideais.
 */
import { distance, clampToBox } from './geometry.js';

/** @typedef {import('./geometry.js').Point} Point */
/** @typedef {import('./geometry.js').Box} Box */

/**
 * Soma das distâncias de um ponto a todos os ideais.
 * @param {Point} x
 * @param {Point[]} ideals
 */
export function sumOfDistances(x, ideals) {
  return ideals.reduce((acc, a) => acc + distance(x, a), 0);
}

/**
 * Maior distância de um ponto a qualquer ideal.
 * @param {Point} x
 * @param {Point[]} ideals
 */
export function maxDistance(x, ideals) {
  return Math.max(...ideals.map((a) => distance(x, a)));
}

/** Critérios disponíveis, indexados por nome. */
export const OBJECTIVES = {
  sum: sumOfDistances,
  max: maxDistance,
};

/**
 * Minimiza o objetivo escolhido dentro da caixa.
 * @param {Point[]} ideals pontos ideais dos eleitores
 * @param {Box} box limites de investimento
 * @param {{objective?: keyof typeof OBJECTIVES, gridSteps?: number, tolerance?: number}} [options]
 * @returns {{point: Point, value: number}}
 */
export function minimize(ideals, box, { objective = 'sum', gridSteps = 40, tolerance = 1e-6 } = {}) {
  const f = (p) => OBJECTIVES[objective](p, ideals);

  // 1) Busca em grade grossa para achar um bom ponto de partida.
  let best = [box.xMin, box.yMin];
  let bestVal = f(best);
  for (let i = 0; i <= gridSteps; i++) {
    for (let j = 0; j <= gridSteps; j++) {
      const p = [
        box.xMin + ((box.xMax - box.xMin) * i) / gridSteps,
        box.yMin + ((box.yMax - box.yMin) * j) / gridSteps,
      ];
      const v = f(p);
      if (v < bestVal) {
        best = p;
        bestVal = v;
      }
    }
  }

  // 2) Busca por padrões: testa vizinhos em 8 direções e reduz o passo
  //    quando nenhum vizinho melhora o valor.
  let step = Math.max(box.xMax - box.xMin, box.yMax - box.yMin) / gridSteps;
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  while (step > tolerance) {
    let improved = false;
    for (const [dx, dy] of dirs) {
      const p = clampToBox([best[0] + dx * step, best[1] + dy * step], box);
      const v = f(p);
      if (v < bestVal - 1e-12) {
        best = p;
        bestVal = v;
        improved = true;
      }
    }
    if (!improved) step /= 2;
  }
  return { point: best, value: bestVal };
}
