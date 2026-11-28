export function validatePoints(text) {
  let points;
  try { points = JSON.parse(text); } catch { throw new Error('Enter points as JSON, for example [[0,0],[2,2]].'); }
  if (!Array.isArray(points) || points.length < 1 || points.length > 10 ||
      points.some(point => !Array.isArray(point) || point.length !== 2 ||
        point.some(value => !Number.isInteger(value) || Math.abs(value) > 100))) {
    throw new Error('Use 1–10 coordinate pairs with integers from −100 to 100.');
  }
  if (new Set(points.map(point => point.join(','))).size !== points.length) {
    throw new Error('Each point must have distinct coordinates.');
  }
  return points;
}

export function* primSteps(points) {
  const distances = new Array(points.length).fill(Infinity);
  const visited = new Array(points.length).fill(false);
  const parents = new Array(points.length).fill(-1);
  const edges = [];
  let res = 0, u = -1, i = 0;
  const snapshot = (type, line, message, j = -1, distance = null) => ({
    type, line, message, i, u, j, distance, res,
    distances: [...distances], visited: [...visited], parents: [...parents],
    edges: edges.map(edge => [...edge]),
  });
  distances[0] = 0;
  yield snapshot('start', 5, 'Start at point 0. Every other connection cost is ∞.');
  for (i = 0; i < points.length; i++) {
    u = -1;
    yield snapshot('choose', 8, `Round ${i + 1}. Scan for the unvisited point with the smallest distance.`);
    for (let j = 0; j < points.length; j++) {
      const choose = !visited[j] && (u === -1 || distances[j] < distances[u]);
      yield snapshot('scan', 11, visited[j] ? `Point ${j} is already visited.`
        : choose ? `Point ${j} is the new minimum candidate.` : `Point ${j} does not beat candidate ${u}. Ties keep the earlier index.`, j);
      if (choose) {
        u = j;
        yield snapshot('candidate', 12, `u = ${u}, tentative connection cost ${distances[u]}.`, j);
      }
    }
    visited[u] = true;
    if (parents[u] !== -1) edges.push([parents[u], u]);
    yield snapshot('visit', 16, `Visit point ${u}${parents[u] === -1 ? ' as the root' : ` via point ${parents[u]}`}.`);
    res += distances[u];
    yield snapshot('cost', 17, `Add ${distances[u]} to the total. res = ${res}.`);
    for (let j = 0; j < points.length; j++) {
      if (visited[j]) {
        yield snapshot('skip', 20, `Point ${j} is visited. Skip its distance update.`, j);
        continue;
      }
      const distance = Math.abs(points[j][0] - points[u][0]) + Math.abs(points[j][1] - points[u][1]);
      yield snapshot('measure', 21, `Distance ${u} → ${j}: |Δx| + |Δy| = ${distance}.`, j, distance);
      const old = distances[j];
      if (distance < old) parents[j] = u;
      distances[j] = Math.min(old, distance);
      yield snapshot('update', 22, distance < old
        ? `Improve point ${j}: ${old === Infinity ? '∞' : old} → ${distance}. Remember parent ${u}.`
        : `Keep point ${j}'s cost ${old}. New edge costs ${distance}.`, j, distance);
    }
  }
  yield snapshot('done', 26, `Minimum spanning tree complete. Total Manhattan cost = ${res}.`);
}
