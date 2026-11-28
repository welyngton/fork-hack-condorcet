/**
 * @module core/geometry
 * Funções geométricas puras sobre pontos 2D.
 *
 * Um ponto é sempre um array `[x, y]`, onde:
 *   x = investimento na praça
 *   y = investimento em iluminação
 *
 * Nenhuma função deste módulo toca no DOM: todas podem ser testadas no Node.
 */

/** @typedef {[number, number]} Point */
/** @typedef {{xMin:number, xMax:number, yMin:number, yMax:number}} Box */

/**
 * Distância euclidiana entre dois pontos.
 * @param {Point} p
 * @param {Point} q
 * @returns {number}
 */
export function distance(p, q) {
  return Math.hypot(p[0] - q[0], p[1] - q[1]);
}

/**
 * Interpolação linear: devolve `p + t·(q − p)`.
 * Com t = ε, é o passo z' = z + ε(xᵢ − z) usado na seção de agenda:
 * a distância até q passa a ser (1 − ε) vezes a anterior.
 * @param {Point} p
 * @param {Point} q
 * @param {number} t
 * @returns {Point}
 */
export function lerp(p, q, t) {
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
}

/**
 * Limita um valor ao intervalo [min, max].
 * @param {number} v
 * @param {number} min
 * @param {number} max
 */
export function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

/**
 * Projeta um ponto para dentro de uma caixa (retângulo de limites).
 * @param {Point} p
 * @param {Box} box
 * @returns {Point}
 */
export function clampToBox(p, box) {
  return [clamp(p[0], box.xMin, box.xMax), clamp(p[1], box.yMin, box.yMax)];
}

/**
 * Indica se um ponto está dentro da caixa (bordas incluídas).
 * @param {Point} p
 * @param {Box} box
 */
export function inBox(p, box) {
  return p[0] >= box.xMin && p[0] <= box.xMax && p[1] >= box.yMin && p[1] <= box.yMax;
}

/**
 * Arredonda as coordenadas de um ponto (útil para exibição e para "encaixar" em grade).
 * @param {Point} p
 * @param {number} [decimals=2]
 * @returns {Point}
 */
export function roundPoint(p, decimals = 2) {
  const f = 10 ** decimals;
  return [Math.round(p[0] * f) / f, Math.round(p[1] * f) / f];
}
