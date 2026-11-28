import { test } from 'node:test';
import assert from 'node:assert/strict';
import { primSteps, validatePoints } from './solver.js';
import { source } from './code.js';

test('matches the supplied solution and preserves independent playback states', () => {
  const solve = Function('return (' + source.slice(0,-1).replace('var minCostConnectPoints = ', '') + ')')();
  for (const points of [[[0,0]], [[0,0],[2,2],[3,10],[5,2],[7,0]], [[3,12],[-2,5],[-4,1]], [[0,0],[2,0],[2,2],[0,2]]]) {
    const steps = [...primSteps(points)], done = steps.at(-1);
    assert.equal(done.res, solve(points));
    assert.equal(done.edges.length, points.length - 1);
    assert.ok(done.visited.every(Boolean));
    assert.equal(steps[0].visited.filter(Boolean).length, 0);
    for (const step of steps) {
      assert.ok(source.split('\n')[step.line]);
      for (const [a,b] of step.edges) assert.ok(step.visited[a] && step.visited[b]);
    }
  }
  const tie = [...primSteps([[0,0],[2,0],[2,2],[0,2]])];
  assert.deepEqual(tie.filter(step => step.type === 'visit').map(step => step.u), [0,1,2,3]);
  assert.equal([...primSteps([[0,0],[2,2],[3,10],[5,2],[7,0]])].at(-1).res,20);
});

test('validates bounded coordinate input', () => {
  assert.deepEqual(validatePoints('[[0,0],[-1,2]]'), [[0,0],[-1,2]]);
  for (const input of ['[]','null','x','[[0,0],[0,0]]','[[1]]','[[101,0]]','[[0.5,0]]']) {
    assert.throws(() => validatePoints(input));
  }
});
