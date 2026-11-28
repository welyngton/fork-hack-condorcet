/**
 * @module core/voting
 * Regras de votação espacial: cada eleitor tem um ponto ideal e prefere
 * a proposta mais próxima dele (distância euclidiana).
 *
 * Funções puras, sem DOM.
 */
import { distance } from './geometry.js';

/** @typedef {import('./geometry.js').Point} Point */
/** @typedef {{id:string, ideal:Point}} Voter */
/** @typedef {{id:string, pos:Point}} Plan */

/** Tolerância numérica para considerar duas distâncias iguais (indiferença). */
export const EPS = 1e-9;

/**
 * Preferência de um eleitor entre duas posições.
 * @param {Point} ideal ponto ideal do eleitor
 * @param {Point} p
 * @param {Point} q
 * @returns {1|0|-1} 1 se prefere p, -1 se prefere q, 0 se indiferente
 */
export function preference(ideal, p, q) {
  const diff = distance(ideal, q) - distance(ideal, p);
  if (diff > EPS) return 1;
  if (diff < -EPS) return -1;
  return 0;
}

/**
 * Votação par a par entre duas posições.
 * @param {Voter[]} voters
 * @param {Point} p
 * @param {Point} q
 * @returns {{forP:Voter[], forQ:Voter[], tied:Voter[]}}
 */
export function pairwiseVote(voters, p, q) {
  const result = { forP: [], forQ: [], tied: [] };
  for (const v of voters) {
    const pref = preference(v.ideal, p, q);
    if (pref > 0) result.forP.push(v);
    else if (pref < 0) result.forQ.push(v);
    else result.tied.push(v);
  }
  return result;
}

/**
 * Vencedor por maioria simples entre dois planos.
 * @param {Voter[]} voters
 * @param {Plan} a
 * @param {Plan} b
 * @returns {{winner:Plan|null, loser:Plan|null, votes:ReturnType<typeof pairwiseVote>}}
 *   winner/loser são null em caso de empate.
 */
export function majorityWinner(voters, a, b) {
  const votes = pairwiseVote(voters, a.pos, b.pos);
  if (votes.forP.length > votes.forQ.length) return { winner: a, loser: b, votes };
  if (votes.forQ.length > votes.forP.length) return { winner: b, loser: a, votes };
  return { winner: null, loser: null, votes };
}

/**
 * Ordena os planos do mais preferido ao menos preferido para um eleitor.
 * @param {Voter} voter
 * @param {Plan[]} plans
 * @returns {Plan[]}
 */
export function ranking(voter, plans) {
  return [...plans].sort((a, b) => distance(voter.ideal, a.pos) - distance(voter.ideal, b.pos));
}

/**
 * Procura um vencedor de Condorcet: o plano que vence todos os outros
 * em confronto direto.
 * @param {Voter[]} voters
 * @param {Plan[]} plans
 * @returns {Plan|null} null quando não existe (por exemplo, num ciclo)
 */
export function condorcetWinner(voters, plans) {
  return (
    plans.find((p) => plans.every((q) => q === p || majorityWinner(voters, p, q).winner === p)) ?? null
  );
}

/**
 * Verifica se três (ou mais) planos formam um ciclo de maioria:
 * cada plano vence exatamente um e perde para outro, na ordem dada.
 * Ex.: [A, B, C] é ciclo se A vence B, B vence C e C vence A.
 * @param {Voter[]} voters
 * @param {Plan[]} plans em ordem de "vence"
 */
export function isMajorityCycle(voters, plans) {
  return plans.every((p, i) => {
    const q = plans[(i + 1) % plans.length];
    return majorityWinner(voters, p, q).winner === p;
  });
}

/**
 * Resultado de uma agenda em duas etapas: primeiro `first[0]` contra `first[1]`,
 * depois o vencedor enfrenta `last`.
 * @param {Voter[]} voters
 * @param {[Plan, Plan]} first
 * @param {Plan} last
 * @returns {{semifinal:Plan|null, final:Plan|null}}
 */
export function twoStageAgenda(voters, first, last) {
  const semifinal = majorityWinner(voters, first[0], first[1]).winner;
  if (!semifinal) return { semifinal: null, final: null };
  return { semifinal, final: majorityWinner(voters, semifinal, last).winner };
}

/**
 * Indica se uma proposta substitui o plano atual: precisa que pelo menos
 * `quorum` eleitores a prefiram ESTRITAMENTE.
 * @param {Voter[]} voters
 * @param {Point} current plano atual
 * @param {Point} proposal nova proposta
 * @param {number} [quorum] padrão = maioria simples
 * @returns {boolean}
 */
export function proposalPasses(voters, current, proposal, quorum = Math.floor(voters.length / 2) + 1) {
  return pairwiseVote(voters, proposal, current).forP.length >= quorum;
}

/**
 * Variação da distância de cada eleitor ao trocar `from` por `to`.
 * Negativo = a proposta ficou mais perto (o eleitor ganhou);
 * positivo = ficou mais longe (o eleitor perdeu).
 * @param {Voter[]} voters
 * @param {Point} from
 * @param {Point} to
 * @returns {number[]}
 */
export function distanceDeltas(voters, from, to) {
  return voters.map((v) => distance(v.ideal, to) - distance(v.ideal, from));
}
