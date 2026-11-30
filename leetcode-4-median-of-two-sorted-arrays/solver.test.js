import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateArrays, medianPartitionSteps, combinedPartition } from './solver.js';

test('partition search matches a sorted oracle across empty, odd, even, swapped and tied inputs', () => {
  const arrays = [[],[-2],[0],[1,1],[-3,0,4],[1,2,3,4],[8,9]];
  for (const a of arrays) for (const b of arrays) {
    if (!a.length && !b.length) continue;
    const sorted = [...a,...b].sort((x,y)=>x-y);
    const expected = (sorted[Math.floor((sorted.length-1)/2)] + sorted[Math.floor(sorted.length/2)]) / 2;
    const steps = [...medianPartitionSteps(a,b)];
    assert.equal(steps.at(-1).median,expected);
    assert.ok(steps.length < 30);
    for (const step of steps) if (step.partA !== null) {
      assert.equal(step.partA+step.partB,Math.floor((sorted.length+1)/2));
      assert.ok(step.partA>=0 && step.partA<=step.a.length);
      assert.ok(step.partB>=0 && step.partB<=step.b.length);
    }
    assert.equal(steps[0].partA,null);
    assert.equal(steps[0].bounds,null);
  }
  assert.ok([...medianPartitionSteps([8,9],[1,2,3,4])].some(step=>step.high===0));
});

test('rejects unsorted, oversized, empty combined and malformed inputs', () => {
  assert.deepEqual(validateArrays('[]','[1,2]'),[[],[1,2]]);
  for (const [a,b] of [['[]','[]'],['[2,1]','[0]'],['null','[1]'],['x','[]'],['[1.5]','[]'],['[1000001]','[]']]) assert.throws(()=>validateArrays(a,b));
});

test('combined partition orders only the two values nearest each boundary', () => {
  assert.deepEqual(combinedPartition([1,4,7,10],[2,3,6,8],2,2), {
    left: { rest: [1,2], boundary: [3,4] },
    right: { rest: [10,8], boundary: [6,7] },
  });
  assert.deepEqual(combinedPartition([], [1], 0, 1), {
    left: { rest: [], boundary: [1] }, right: { rest: [], boundary: [] },
  });
  const tied = combinedPartition([0,0], [0,0], 1, 1);
  assert.equal(tied.left.boundary.length + tied.right.boundary.length, 4);
});

test('combined partition preserves array provenance for equal values', () => {
  const result = combinedPartition([1,3], [1,4], 1, 1, true);
  assert.deepEqual(result.left.boundary, [{value:1,source:'a'}, {value:1,source:'b'}]);
  assert.deepEqual(result.right.boundary, [{value:3,source:'a'}, {value:4,source:'b'}]);
});
