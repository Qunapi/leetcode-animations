import { createPlayback, mountCode } from '/explorer-ui.js';
import { primSteps, validatePoints } from './solver.js';
import { source } from './code.js';

const $ = id => document.getElementById(id);
const examples = {
  classic: [[0,0],[2,2],[3,10],[5,2],[7,0]],
  negative: [[3,12],[-2,5],[-4,1]],
  ties: [[0,0],[2,0],[2,2],[0,2]],
  single: [[0,0]],
};
let points = examples.classic;
$('points').value = JSON.stringify(points);
const highlight = mountCode(source);
const canvas = $('network');
const ctx = canvas.getContext('2d');
let state;

function drawNetwork() {
  if (!state) return;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  canvas.width = width * devicePixelRatio;
  canvas.height = height * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const rangeX = Math.max(...xs) - minX, rangeY = Math.max(...ys) - minY;
  const scale = Math.min((width - 110) / Math.max(1, rangeX), (height - 100) / Math.max(1, rangeY));
  const positions = points.map(([x,y]) => [
    width / 2 + (x - minX - rangeX / 2) * scale,
    height / 2 - (y - minY - rangeY / 2) * scale,
  ]);
  function edge(a, b, color, dashed = false, elbow = false) {
    ctx.strokeStyle = color; ctx.lineWidth = dashed ? 2 : 3;
    ctx.setLineDash(dashed ? [6,5] : []);
    ctx.beginPath(); ctx.moveTo(...positions[a]);
    if (elbow) ctx.lineTo(positions[b][0], positions[a][1]);
    ctx.lineTo(...positions[b]); ctx.stroke(); ctx.setLineDash([]);
    const cost = Math.abs(points[a][0] - points[b][0]) + Math.abs(points[a][1] - points[b][1]);
    const x = (positions[a][0] + positions[b][0]) / 2;
    const y = elbow ? positions[a][1] : (positions[a][1] + positions[b][1]) / 2;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const labelWidth = ctx.measureText(String(cost)).width + 12;
    ctx.fillStyle = '#14232c';
    ctx.fillRect(x - labelWidth / 2, y - 10, labelWidth, 20);
    ctx.fillStyle = color;
    ctx.fillText(cost, x, y);
  }
  state.parents.forEach((parent, j) => {
    if (parent >= 0 && !state.visited[j]) edge(parent, j, '#9270bd', true);
  });
  state.edges.forEach(([a,b]) => edge(a,b,'#50ef86'));
  if (['measure','update'].includes(state.type)) edge(state.u, state.j, '#ffbe48', true, true);
  positions.forEach(([x,y], index) => {
    const color = index === state.j ? '#ffbe48' : index === state.u ? '#39dcff'
      : state.visited[index] ? '#50ef86' : '#8c9bb4';
    ctx.fillStyle = '#192230'; ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x,y,19,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f0f5fa'; ctx.fillText(index,x,y);
    ctx.font = '12px monospace'; ctx.fillStyle = color;
    ctx.fillText(`(${points[index].join(', ')})`,x,y+34);
  });
  canvas.setAttribute('aria-label', `Point network. Tree edges ${state.edges.map(edge => edge.join(' to ')).join(', ') || 'none'}. ${state.message}`);
}

const playback = createPlayback(() => primSteps(points), next => {
  state = next;
  $('status').textContent = state.message;
  $('total').textContent = `Total cost: ${state.res}`;
  $('vars').textContent = `i = ${state.i} · u = ${state.u} · j = ${state.j}`;
  $('distances').replaceChildren(...state.distances.map((distance, index) => {
    const entry = document.createElement('li');
    const label = document.createElement('small');
    label.textContent = `[${index}]`;
    const value = document.createElement('strong');
    value.textContent = distance === Infinity ? '∞' : distance;
    entry.className = index === state.j ? 'inspected' : index === state.u ? 'selected' : state.visited[index] ? 'connected' : '';
    entry.setAttribute('aria-label', `Point ${index}: ${value.textContent}${state.visited[index] ? ', visited' : ''}`);
    entry.append(label, value);
    return entry;
  }));
  $('state').replaceChildren(...points.map((point,index) => {
    const row = document.createElement('tr');
    row.className = index === state.j ? 'inspected' : index === state.u ? 'selected' : state.visited[index] ? 'connected' : '';
    for (const text of [index, `(${point.join(', ')})`, state.visited[index], state.distances[index] === Infinity ? '∞' : state.distances[index], state.parents[index] < 0 ? '—' : state.parents[index]]) {
      const cell = document.createElement('td'); cell.textContent = text; row.append(cell);
    }
    return row;
  }));
  highlight(state.line);
  drawNetwork();
});
new ResizeObserver(drawNetwork).observe(canvas);
$('config').onsubmit = event => {
  event.preventDefault();
  try { points = validatePoints($('points').value); }
  catch (error) { $('error').textContent = error.message; return; }
  $('error').textContent = '';
  $('example').value = Object.keys(examples).find(key => JSON.stringify(examples[key]) === JSON.stringify(points)) ?? '';
  playback.reset();
};
$('example').onchange = () => {
  $('points').value = JSON.stringify(examples[$('example').value]);
  $('config').requestSubmit();
};
playback.reset();
