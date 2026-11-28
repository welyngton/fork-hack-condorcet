import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  preference, majorityWinner, condorcetWinner, isMajorityCycle,
  twoStageAgenda, proposalPasses, ranking, distanceDeltas,
} from '../js/core/voting.js';
import { VOTERS, PLANS } from '../js/data/scenario.js';

const [A, B, C] = PLANS;

test('preference: mais perto é preferido; equidistante é indiferente', () => {
  assert.equal(preference([0, 0], [1, 0], [2, 0]), 1);
  assert.equal(preference([0, 0], [2, 0], [1, 0]), -1);
  assert.equal(preference([0, 0], [1, 0], [0, 1]), 0);
});

test('o cenário forma um ciclo A > B > C > A, sempre 2 a 1', () => {
  assert.ok(isMajorityCycle(VOTERS, [A, B, C]));
  for (const [p, q] of [[A, B], [B, C], [C, A]]) {
    const r = majorityWinner(VOTERS, p, q);
    assert.equal(r.winner, p);
    assert.equal(r.votes.forP.length, 2);
    assert.equal(r.votes.forQ.length, 1);
  }
  assert.equal(condorcetWinner(VOTERS, PLANS), null);
});

test('rankings individuais', () => {
  assert.deepEqual(ranking(VOTERS[0], PLANS).map((p) => p.id), ['A', 'B', 'C']);
  assert.deepEqual(ranking(VOTERS[1], PLANS).map((p) => p.id), ['B', 'C', 'A']);
  assert.deepEqual(ranking(VOTERS[2], PLANS).map((p) => p.id), ['C', 'A', 'B']);
});

test('a ordem da agenda decide o resultado', () => {
  assert.equal(twoStageAgenda(VOTERS, [A, B], C).final, C);
  assert.equal(twoStageAgenda(VOTERS, [B, C], A).final, A);
  assert.equal(twoStageAgenda(VOTERS, [C, A], B).final, B);
});

test('existe vencedor de Condorcet quando um plano está no ideal mediano', () => {
  const voters = [{ id: 'a', ideal: [1, 0] }, { id: 'b', ideal: [4, 0] }, { id: 'c', ideal: [9, 0] }];
  const plans = [{ id: 'x', pos: [2, 0] }, { id: 'm', pos: [4, 0] }, { id: 'y', pos: [7, 0] }];
  assert.equal(condorcetWinner(voters, plans).id, 'm');
});

test('proposalPasses exige maioria estrita', () => {
  assert.ok(proposalPasses(VOTERS, A.pos, C.pos)); // V2 e V3 preferem C
  assert.ok(!proposalPasses(VOTERS, A.pos, B.pos)); // só V2 prefere B
});

test('exemplo numérico: trocar A por C (0,39 / 0,96 / 3,59)', () => {
  const d = distanceDeltas(VOTERS, A.pos, C.pos);
  assert.ok(Math.abs(d[0] - 3.59) < 0.005);
  assert.ok(Math.abs(d[1] + 0.39) < 0.006);
  assert.ok(Math.abs(d[2] + 0.96) < 0.005);
});
