import { MinHeap } from './heap.js';

/**
 * Dijkstra genérico y puro. Registra cada paso para poder mostrarlo en la UI.
 * @param {{nodes:string[], adj:Record<string,[string,number][]>}} g  (aristas con peso >= 0)
 */
export function dijkstra(g, src) {
  const dist = {}, pred = {}, ord = {}, done = new Set(), steps = [];
  g.nodes.forEach((n, i) => { dist[n] = Infinity; ord[n] = i; });
  dist[src] = 0;
  const h = new MinHeap((x, y) => x[0] - y[0] || ord[x[1]] - ord[y[1]]);
  h.push([0, src]);
  while (h.size) {
    const [du, u] = h.pop();
    if (done.has(u) || du > dist[u]) continue; // eliminación perezosa
    done.add(u);
    const ups = [];
    for (const [v, w] of g.adj[u] || []) {
      const nd = du + w, old = dist[v];
      if (!done.has(v) && nd < old) { dist[v] = nd; pred[v] = u; h.push([nd, v]); ups.push({ v, old, nd, w, ok: true }); }
      else ups.push({ v, old, nd, w, ok: false, cerrado: done.has(v) });
    }
    const cola = g.nodes.filter((n) => !done.has(n) && dist[n] < Infinity)
      .sort((a, b) => dist[a] - dist[b] || ord[a] - ord[b]).map((n) => [n, dist[n]]);
    steps.push({ u, du, ups, cola, dist: { ...dist }, pred: { ...pred }, done: [...done] });
  }
  return { dist, pred, steps };
}

export function caminoHasta(dj, destino) {
  const path = [];
  if (dj.dist[destino] < Infinity) { let x = destino; while (x) { path.unshift(x); x = dj.pred[x]; } }
  return path;
}
