/**
 * @module core/agenda
 * Manipulação de agenda (teorema do caos de McKelvey, versão didática).
 *
 * Quem organiza a votação (o "proponente") escolhe a sequência de propostas.
 * Cada proposta substitui o plano atual se a maioria a preferir. Partindo do
 * plano inicial p₀, o proponente consegue, passo a passo, chegar a um plano que
 * é PIOR que p₀ para os outros dois eleitores — a região-alvo T.
 *
 * Funções puras, sem DOM.
 */
import { distance, inBox } from './geometry.js';
import { pairwiseVote } from './voting.js';

/** @typedef {import('./geometry.js').Point} Point */
/** @typedef {import('./geometry.js').Box} Box */
/** @typedef {import('./voting.js').Voter} Voter */

/**
 * Região-alvo T: pontos mais distantes do que p₀ para TODOS os eleitores
 * que não são o proponente.
 * @param {Point} z ponto a testar
 * @param {Point} p0 plano inicial
 * @param {Voter[]} voters
 * @param {number} setterIndex índice do proponente em `voters`
 */
export function isInTarget(z, p0, voters, setterIndex) {
  return voters.every(
    (v, i) => i === setterIndex || distance(v.ideal, z) > distance(v.ideal, p0),
  );
}

/**
 * Sugere a próxima proposta do proponente: um ponto que ele e um aliado
 * preferem ao plano atual (logo, passa por 2 a 1) e que fica o mais longe
 * possível do eleitor excluído. Busca numa grade sobre a caixa.
 *
 * @param {Point} current plano atual
 * @param {Voter[]} voters
 * @param {number} setterIndex proponente
 * @param {number} allyIndex aliado desta rodada
 * @param {Box} box limites do mapa
 * @param {{resolution?: number, margin?: number, maxJump?: number}} [options]
 *   resolution = passo da grade; margin = folga mínima de preferência,
 *   para que a proposta não fique "em cima" da fronteira; maxJump = distância
 *   máxima entre o plano atual e a proposta (Infinity = sem limite). Passos
 *   curtos deixam o "zigue-zague" mais visível.
 * @returns {Point|null} null se não houver proposta viável
 */
export function suggestMove(current, voters, setterIndex, allyIndex, box, { resolution = 0.02, margin = 0.05, maxJump = Infinity } = {}) {
  const excluded = voters.findIndex((_, i) => i !== setterIndex && i !== allyIndex);
  const s = voters[setterIndex].ideal;
  const a = voters[allyIndex].ideal;
  const e = voters[excluded].ideal;
  const rs = distance(s, current) - margin;
  const ra = distance(a, current) - margin;
  if (rs <= 0 || ra <= 0) return null;

  let best = null;
  let bestScore = -Infinity;
  const nx = Math.round((box.xMax - box.xMin) / resolution);
  const ny = Math.round((box.yMax - box.yMin) / resolution);
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      // Índices inteiros evitam acúmulo de erro de ponto flutuante.
      const p = [box.xMin + i * resolution, box.yMin + j * resolution];
      if (distance(s, p) > rs || distance(a, p) > ra) continue;
      if (distance(current, p) > maxJump) continue;
      const score = distance(e, p);
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
  }
  return best;
}

/**
 * Planeja uma sequência de propostas em "zigue-zague": a cada rodada o
 * proponente troca de aliado, até cair na região-alvo.
 *
 * @param {Point} p0 plano inicial
 * @param {Voter[]} voters
 * @param {number} setterIndex
 * @param {Box} box
 * @param {{maxSteps?: number, maxJump?: number, stopAtTarget?: boolean}} [options]
 *   stopAtTarget = parar assim que entrar na região-alvo (padrão true). Com
 *   false, o zigue-zague continua por `maxSteps` rodadas, mostrando que o
 *   proponente pode ir tão longe quanto quiser.
 * @returns {Point[]} caminho completo, começando em p0
 */
export function planAgenda(p0, voters, setterIndex, box, { maxSteps = 12, maxJump = Infinity, stopAtTarget = true } = {}) {
  const others = voters.map((_, i) => i).filter((i) => i !== setterIndex);
  const path = [p0];
  let current = p0;
  for (let step = 0; step < maxSteps; step++) {
    if (stopAtTarget && isInTarget(current, p0, voters, setterIndex)) break;
    const ally = others[step % others.length];
    const next = suggestMove(current, voters, setterIndex, ally, box, { maxJump });
    if (!next) break;
    path.push(next);
    current = next;
  }
  return path;
}

/**
 * Descreve uma rodada para exibição em tabela.
 * @param {Point} from
 * @param {Point} to
 * @param {Voter[]} voters
 * @returns {{votesFor:number, deltas:number[], passes:boolean}}
 */
export function describeRound(from, to, voters) {
  const votes = pairwiseVote(voters, to, from);
  return {
    votesFor: votes.forP.length,
    deltas: voters.map((v) => distance(v.ideal, to) - distance(v.ideal, from)),
    passes: votes.forP.length > voters.length / 2,
  };
}

/**
 * Indica se um ponto está dentro dos limites do mapa (atalho reexportado
 * para as seções que validam cliques).
 */
export { inBox };
