import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planAgenda, isInTarget, suggestMove, describeRound } from '../js/core/agenda.js';
import { proposalPasses } from '../js/core/voting.js';
import { VOTERS, PLANS, POLICY_BOUNDS } from '../js/data/scenario.js';

const p0 = PLANS[0].pos;

for (const setter of [0, 1, 2]) {
  test(`V${setter + 1} como proponente chega ao alvo só com votações majoritárias`, () => {
    const path = planAgenda(p0, VOTERS, setter, POLICY_BOUNDS, { maxJump: 1.2 });
    assert.ok(path.length > 1);
    for (let i = 1; i < path.length; i++) {
      assert.ok(proposalPasses(VOTERS, path[i - 1], path[i]), `rodada ${i} deveria passar`);
      assert.equal(describeRound(path[i - 1], path[i], VOTERS).votesFor, 2);
    }
    assert.ok(isInTarget(path[path.length - 1], p0, VOTERS, setter));
  });
}

test('o plano inicial não está no alvo', () => {
  assert.ok(!isInTarget(p0, p0, VOTERS, 1));
});

test('suggestMove respeita maxJump', () => {
  const next = suggestMove(p0, VOTERS, 1, 0, POLICY_BOUNDS, { maxJump: 0.5 });
  assert.ok(Math.hypot(next[0] - p0[0], next[1] - p0[1]) <= 0.5 + 1e-9);
});

test('zigue-zague continuado segue aprovando cada passo', () => {
  const path = planAgenda(p0, VOTERS, 1, POLICY_BOUNDS, { maxJump: 1.2, stopAtTarget: false, maxSteps: 8 });
  // Pode parar antes se o plano chegar ao ideal do proponente (nada mais a ganhar).
  assert.ok(path.length > 3 && path.length <= 9);
  for (let i = 1; i < path.length; i++) assert.ok(proposalPasses(VOTERS, path[i - 1], path[i]));
});
