import test from 'node:test';
import assert from 'node:assert/strict';
import {ALGORITHMS,EXAMPLES,LIMIT,rateLimiterSteps,validateTimes} from './solver.js';

const finish=(kind,times)=>[...rateLimiterSteps(kind,times)];
const verdicts=steps=>steps.filter(step=>step.type==='verdict').map(step=>step.decision.passes);

test('the four algorithms make different, reversible decisions at a window boundary',()=>{
  const times=EXAMPLES.boundary;
  const allowed=Object.fromEntries(ALGORITHMS.map(kind=>[kind,verdicts(finish(kind,times)).filter(Boolean).length]));
  assert.equal(allowed.fixed,8);
  assert.ok(allowed.log<allowed.fixed);
  assert.ok(allowed.counter<allowed.fixed);
  assert.ok(allowed.token<allowed.fixed);
  for(const kind of ALGORITHMS){const steps=finish(kind,times),firstVerdict=steps.find(step=>step.type==='verdict');firstVerdict.records.push({index:99,passes:false});assert.equal(steps.at(-1).records.length,times.length);assert.equal(steps.at(-1).records.some(record=>record.index===99),false);}
});

test('sliding log expires only requests outside the exact trailing window',()=>{
  const steps=finish('log',[0,1,2,3,10]);
  const arrival=steps.filter(step=>step.type==='verdict');
  assert.equal(arrival[3].decision.passes,true);
  assert.equal(arrival[4].decision.passes,true);
  assert.deepEqual(arrival[4].data.timestamps,[1,2,3,10]);
});

test('token bucket refills over idle time and does not spend on rejection',()=>{
  const steps=finish('token',[0,0,0,0,0,0,2]);
  const verdictsList=steps.filter(step=>step.type==='verdict');
  assert.equal(verdictsList[4].decision.passes,false);
  assert.equal(verdictsList[4].data.tokens,0);
  assert.equal(verdictsList[6].decision.passes,true);
});

test('request input is bounded and ordered',()=>{
  assert.deepEqual(validateTimes([0,1,1.5]),[0,1,1.5]);
  assert.throws(()=>validateTimes([1,0]),/ascending/);
  assert.throws(()=>validateTimes(Array(25).fill(1)),/24/);
  assert.throws(()=>finish('mystery',[]),/Choose/);
  assert.equal(LIMIT,4);
});
