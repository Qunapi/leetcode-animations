export function validateArrays(textA, textB) {
  const arrays = [textA, textB].map(text => {
    let values;
    try { values = JSON.parse(text); } catch { throw new Error('Use JSON arrays such as [1, 3].'); }
    if (!Array.isArray(values) || values.length > 12 ||
        values.some((value, i) => !Number.isInteger(value) || Math.abs(value) > 1000000 ||
          (i > 0 && value < values[i - 1]))) {
      throw new Error('Each array must contain 0–12 sorted integers from −1,000,000 to 1,000,000.');
    }
    return values;
  });
  if (!arrays[0].length && !arrays[1].length) throw new Error('At least one array must contain a value.');
  return arrays;
}

export function* medianPartitionSteps(nums1, nums2) {
  let a = [...nums1], b = [...nums2], swapped = false;
  let low = 0, high = a.length, partA = null, partB = null, bounds = null;
  const snapshot = (type, line, message, median = null) => ({
    type, line, message, a, b, swapped, low, high, partA, partB,
    bounds: bounds && { ...bounds }, median,
  });
  yield snapshot('start', 2, 'Search the shorter array. Partitions are counts of values on the left.');
  if (a.length > b.length) {
    [a,b] = [b,a]; swapped = true; high = a.length;
    yield snapshot('swap', 3, 'Swap the array references so A is the shorter input.');
  }
  yield snapshot('range', 8, `Search partition A in [0, ${high}].`);
  while (true) {
    partA = Math.floor((low + high) / 2);
    partB = Math.floor((a.length + b.length + 1) / 2) - partA;
    bounds = null;
    yield snapshot('partition', 11, `partA = ${partA}. Left half needs ${partA + partB} values.`);
    yield snapshot('partition', 12, `partB = ${partB}, so the left half has ${partA + partB} values.`);
    bounds = {
      leftA: partA === 0 ? -Infinity : a[partA - 1],
      rightA: partA === a.length ? Infinity : a[partA],
      leftB: partB === 0 ? -Infinity : b[partB - 1],
      rightB: partB === b.length ? Infinity : b[partB],
    };
    yield snapshot('boundaries', 17, 'Read the four boundary values. Missing left/right values use MIN/MAX sentinels.');
    const {leftA,rightA,leftB,rightB} = bounds;
    yield snapshot('check', 19, `leftA ≤ rightB is ${leftA <= rightB}; leftB ≤ rightA is ${leftB <= rightA}.`);
    if (leftA <= rightB && leftB <= rightA) {
      const even = (a.length + b.length) % 2 === 0;
      const median = even ? (Math.max(leftA,leftB) + Math.min(rightA,rightB)) / 2 : Math.max(leftA,leftB);
      yield snapshot('done', even ? 21 : 22, even
        ? `Valid partition. Average the largest left and smallest right values: median = ${median}.`
        : `Valid partition. The largest left value is the median: ${median}.`, median);
      return;
    }
    if (leftA > rightB) {
      high = partA - 1;
      yield snapshot('move', 26, `leftA > rightB. Move A's partition left: maxPartA = ${high}.`);
    } else {
      low = partA + 1;
      yield snapshot('move', 28, `leftB > rightA. Move A's partition right: minPartA = ${low}.`);
    }
  }
}

export function combinedPartition(a, b, partA, partB, withSources = false) {
  const valueOf = entry => withSources ? entry.value : entry;
  if (withSources) {
    a = a.map(value => ({ value, source: 'a' }));
    b = b.map(value => ({ value, source: 'b' }));
  }
  function arrange(values, largest) {
    const ranked = values.map((value, index) => ({ value, index }))
      .sort((x, y) => largest ? valueOf(y.value) - valueOf(x.value) : valueOf(x.value) - valueOf(y.value));
    const selected = new Set(ranked.slice(0, 2).map(entry => entry.index));
    const rest = values.filter((_, index) => !selected.has(index));
    const boundary = ranked.slice(0, 2).map(entry => entry.value).sort((x, y) => valueOf(x) - valueOf(y));
    return { rest, boundary };
  }
  return {
    left: arrange([...a.slice(0, partA), ...b.slice(0, partB)], true),
    right: arrange([...a.slice(partA), ...b.slice(partB)], false),
  };
}
