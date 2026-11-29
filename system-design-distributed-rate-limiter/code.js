export const snippets={
  fixed:`window = floor(now / windowSize)\nif window != storedWindow:\n    count = 0\n    storedWindow = window\nif count < limit:\n    count += 1\n    allow()\nelse:\n    reject(429)`,
  log:`while oldest <= now - windowSize:\n    timestamps.removeOldest()\nif timestamps.length < limit:\n    timestamps.append(now)\n    allow()\nelse:\n    reject(429)`,
  counter:`window = floor(now / windowSize)\nif window != currentWindow:\n    previousCount = currentWindow == window - 1 ? currentCount : 0\n    currentCount = 0\n    currentWindow = window\nelapsed = now - window × windowSize\nweight = 1 - elapsed / windowSize\nestimate = previousCount × weight + currentCount\nif estimate < limit:\n    currentCount += 1\n    allow()\nelse:\n    reject(429)`,
  token:`elapsed = now - lastRefill\ntokens = min(capacity, tokens + elapsed × rate)\nlastRefill = now\nif tokens >= 1:\n    tokens -= 1\n    allow()\nelse:\n    reject(429)`,
};

export const architectureCode=`key = identify(request)\nrules = matchRules(key, request.path)\nshard = redisCluster.route(key)\nresult = atomicCheck(shard, key, rules)\nif result.allowed:\n    forwardToBackend(request)\nelse:\n    return429(result.headers)`;
