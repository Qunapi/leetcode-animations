import { createPlayback, mountCode } from '/explorer-ui.js';
import { validateArrays, medianPartitionSteps, combinedPartition } from './solver.js';
import { source } from './code.js';

const $ = id => document.getElementById(id);
const examples = {
  odd: [[1,2,3,4,5],[6,7,8,9,10,11]], even: [[7,8,9,10,11,12],[1,2,3,4,5,6]], left: [[8,9],[1,2,3,4]],
  swap: [[1,2,3,4],[5,6]], empty: [[],[1]], duplicates: [[-2,0,0],[0,0,4]],
};
let inputs = examples.odd;
const highlight = mountCode(source);
const display = value => value === -Infinity ? 'MIN' : value === Infinity ? 'MAX' : value;
function fields() {
  inputs.forEach((values,i) => { $('nums'+(i+1)).value = JSON.stringify(values); });
}
const playback = createPlayback(() => medianPartitionSteps(...inputs), state => {
  $('status').textContent = state.message;
  $('answer').textContent = `Median ${state.median ?? '—'}`;
  $('range').textContent = `minPartA = ${state.low} · maxPartA = ${state.high} · partA = ${state.partA ?? '—'} · partB = ${state.partB ?? '—'}`;
  for (const [name,values,cut,input] of [['a',state.a,state.partA,state.swapped?2:1],['b',state.b,state.partB,state.swapped?1:2]]) {
    $(name+'-title').textContent = `${name.toUpperCase()} · nums${input}`;
    const cells = [];
    for (let i = 0; i <= values.length; i++) {
      if (i === cut) {
        const divider = document.createElement('span');
        divider.className = 'divider';
        divider.textContent = '|';
        divider.setAttribute('aria-label', `partition ${cut}`);
        cells.push(divider);
      }
      if (i === values.length) continue;
      const cell = document.createElement('span');
      cell.className = `cell source-${name} ${cut !== null && i < cut ? 'left' : ''} ${i === cut - 1 || i === cut ? 'boundary' : ''}`;
      const index = document.createElement('small');
      index.textContent = `[${i}]`;
      cell.append(index,String(values[i]));
      cells.push(cell);
    }
    if (!values.length) {
      const empty = document.createElement('span'); empty.textContent = 'Empty'; cells.push(empty);
    }
    $(name).replaceChildren(...cells);
  }
  $('cuts').replaceChildren(...Array.from({length:state.a.length+1},(_,index) => {
    const cell = document.createElement('span');
    cell.className = `cut ${index < state.low || index > state.high ? 'excluded' : ''} ${index === state.partA ? 'current' : ''}`;
    cell.textContent = index;
    return cell;
  }));
  $('boundaries').replaceChildren();
  if (state.bounds) {
    const {leftA,rightA,leftB,rightB} = state.bounds;
    for (const [left,right,leftName,rightName] of [[leftA,rightB,'leftA','rightB'],[leftB,rightA,'leftB','rightA']]) {
      const row = document.createElement('p');
      row.className = left <= right ? 'pass' : 'fail';
      row.textContent = `${leftName} (${display(left)}) ≤ ${rightName} (${display(right)})  ${left <= right ? '✓' : '✗'}`;
      $('boundaries').append(row);
    }
  } else $('boundaries').textContent = 'Choose a partition to inspect its boundaries.';
  $('combined').replaceChildren();
  {
    const previewA = state.a.length <= state.b.length ? state.a : state.b;
    const previewB = state.a.length <= state.b.length ? state.b : state.a;
    const partA = state.partA ?? Math.floor(previewA.length / 2);
    const partB = state.partB ?? Math.floor((previewA.length + previewB.length + 1) / 2) - partA;
    const halves = combinedPartition(
      state.partA === null ? previewA : state.a,
      state.partA === null ? previewB : state.b,
      partA, partB, true,
    );
    for (const side of ['left', 'right']) {
      if (side === 'right') {
        const divider = document.createElement('span');
        divider.className = 'divider';
        divider.textContent = '|';
        $('combined').append(divider);
      }
      const half = document.createElement('div');
      half.className = 'combined-half';
      const groups = side === 'left' ? ['rest', 'boundary'] : ['boundary', 'rest'];
      for (const group of groups) {
        for (const [index, entry] of halves[side][group].entries()) {
          const cell = document.createElement('span');
          const isMedian = state.type === 'done' && group === 'boundary' && (side === 'left'
            ? index === halves.left.boundary.length - 1
            : (state.a.length + state.b.length) % 2 === 0 && index === 0);
          cell.className = `cell source-${entry.source} ${side === 'left' ? 'left' : ''} ${group === 'boundary' ? 'boundary' : ''} ${isMedian ? 'median-value' : ''}`;
          const label = document.createElement('small');
          label.textContent = group === 'rest' ? '' : side === 'left'
            ? index === halves.left.boundary.length - 1 ? 'highest on left' : '2nd highest on left'
            : index === 0 ? 'lowest on right' : '2nd lowest on right';
          if (group === 'boundary') cell.append(label);
          cell.append(String(entry.value));
          cell.setAttribute('aria-label', `${entry.source.toUpperCase()}: ${entry.value}`);
          half.append(cell);
        }
      }
      $('combined').append(half);
    }
  }
  highlight(state.line);
});
$('config').onsubmit = event => {
  event.preventDefault();
  try { inputs = validateArrays($('nums1').value,$('nums2').value); }
  catch (error) { $('error').textContent = error.message; return; }
  $('error').textContent = '';
  $('example').value = Object.keys(examples).find(key => JSON.stringify(examples[key]) === JSON.stringify(inputs)) ?? '';
  playback.reset();
};
$('example').onchange = () => { inputs = examples[$('example').value]; fields(); $('error').textContent = ''; playback.reset(); };
fields();
playback.reset();
