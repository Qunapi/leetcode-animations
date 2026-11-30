import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateArrays, medianPartitionSteps } from './solver.js';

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
