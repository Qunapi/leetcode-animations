export const source = `var minCostConnectPoints = function(points) {
    const n = points.length
    const distances = new Array(n).fill(Infinity)
    let res = 0
    const visited = new Array(n).fill(false)
    distances[0] = 0

    for (let i = 0; i < n; i++) {
        let u = -1

        for (let j = 0; j < n; j++) {
            if (!visited[j] && (u === -1 || distances[j] < distances[u])) {
                u = j
            }
        }

        visited[u] = true
        res += distances[u]

        for (let j = 0; j < n; j++) {
            if (visited[j]) continue
            const distance = Math.abs(points[j][0] - points[u][0]) + Math.abs(points[j][1] - points[u][1])
            distances[j] = Math.min(distances[j], distance)
        }
    }

    return res
};`;
