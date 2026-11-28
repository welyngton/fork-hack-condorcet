/**
 * @module data/scenario
 * Dados do exemplo: três vizinhos (V1, V2, V3) decidindo quanto investir
 * na praça (eixo x) e na iluminação (eixo y), numa escala fictícia.
 *
 * As posições foram escolhidas para produzir um ciclo de Condorcet:
 *   V1: A > B > C
 *   V2: B > C > A
 *   V3: C > A > B
 * Cada confronto termina 2 a 1, e cada plano vence um e perde para outro.
 *
 * Para mudar o exemplo, edite apenas este arquivo; as seções leem daqui.
 */

/** @type {import('../core/voting.js').Voter[]} */
export const VOTERS = [
  { id: 'V1', ideal: [1, 1] },
  { id: 'V2', ideal: [6, 3] },
  { id: 'V3', ideal: [1, 7] },
];

/** @type {import('../core/voting.js').Plan[]} */
export const PLANS = [
  { id: 'A', pos: [2, 3] },
  { id: 'B', pos: [5, 1.5] },
  { id: 'C', pos: [4, 6] },
];

/** Área desenhada do mapa (unidades da escala fictícia). */
export const MAP_BOUNDS = { xMin: 0, xMax: 7, yMin: 0, yMax: 8 };

/** Limites de investimento padrão para a otimização (seção 2). */
export const DEFAULT_LIMITS = { xMin: 0.5, xMax: 6.5, yMin: 0.5, yMax: 7.5 };

/** Rótulos dos eixos. */
export const AXES = { x: 'Praça', y: 'Iluminação' };

/** Índice do proponente padrão (V2) na seção de agenda. */
export const DEFAULT_SETTER = 1;

/**
 * Cópia profunda dos eleitores, para que as seções possam arrastar pontos
 * sem alterar o cenário original.
 * @returns {import('../core/voting.js').Voter[]}
 */
export function cloneVoters() {
  return VOTERS.map((v) => ({ id: v.id, ideal: [...v.ideal] }));
}

/** @returns {import('../core/voting.js').Plan[]} */
export function clonePlans() {
  return PLANS.map((p) => ({ id: p.id, pos: [...p.pos] }));
}
