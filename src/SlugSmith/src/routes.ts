import type { Metro } from "./model";
type Edge = { to: string; ride: boolean };
type Item = { key: string; cost: number };
export type Route = {
  stops: number;
  changes: number;
  legs: [number, number, number][];
};
export function routes(map: Metro, from: number, to: number): Route[] {
  if (from < 0 || to < 0 || from === to) return [];
  // Each station has a hub. Boarding from it costs one transfer except at the origin.
  const graph = new Map<string, Edge[]>();
  function edge(a: string, b: string, ride = false) {
    if (!graph.has(a)) graph.set(a, []);
    graph.get(a)!.push({ to: b, ride });
  }
  map.lines.forEach(({ path }, l) =>
    path.forEach((s, i) => {
      const k = s + ":" + l;
      edge(k, String(s));
      edge(String(s), k);
      if (i) {
        const prev = path[i - 1] + ":" + l;
        edge(prev, k, true);
        edge(k, prev, true);
      }
    }),
  );
  const weight = graph.size + 1;
  function search(fewStops: boolean): Route | undefined {
    const start = String(from),
      end = String(to);
    const best = new Map([[start, 0]]),
      parent = new Map<string, string>();
    const heap: Item[] = [{ key: start, cost: 0 }];
    while (heap.length) {
      const { key, cost } = heap[0],
        last = heap.pop()!;
      if (heap.length) {
        let i = 0;
        while (i * 2 + 1 < heap.length) {
          let j = i * 2 + 1;
          if (heap[j + 1]?.cost < heap[j].cost) j++;
          if (heap[j].cost >= last.cost) break;
          heap[i] = heap[j];
          i = j;
        }
        heap[i] = last;
      }
      if (cost !== best.get(key)) continue;
      if (key === end) {
        const legs: Route["legs"] = [];
        let node = end;
        while (parent.has(node)) {
          const prev = parent.get(node)!;
          if (prev.includes(":") && node.includes(":")) {
            const [a, l] = prev.split(":").map(Number);
            legs.push([a, Number(node.split(":")[0]), l]);
          }
          node = prev;
        }
        legs.reverse();
        return {
          legs,
          stops: legs.length,
          changes: legs.filter((v, i) => i > 0 && v[2] !== legs[i - 1][2])
            .length,
        };
      }
      for (const e of graph.get(key) ?? []) {
        const next =
          cost +
          (e.ride
            ? fewStops
              ? weight
              : 1
            : e.to.includes(":") && key !== start
              ? fewStops
                ? 1
                : weight
              : 0);
        if (next >= (best.get(e.to) ?? Infinity)) continue;
        best.set(e.to, next);
        parent.set(e.to, key);
        let i = heap.length;
        while (i && heap[(i - 1) >> 1].cost > next) {
          heap[i] = heap[(i - 1) >> 1];
          i = (i - 1) >> 1;
        }
        heap[i] = { key: e.to, cost: next };
      }
    }
  }
  const a = search(true),
    b = search(false);
  return !a || !b ? [] : a.stops === b.stops ? [a] : [a, b];
}
