import type { Edge, Node } from "@xyflow/react";

/**
 * Pure deterministic topological DAG auto-layout (Left-to-Right or Top-to-Bottom).
 * Keeps annotations and group containers cleanly out of the structural ranking.
 */
export function autoLayoutGraph(
  nodes: Node[],
  edges: Edge[],
  direction: "LR" | "TB" = "LR"
): Node[] {
  const layoutable = nodes.filter(
    (n) => n.type !== "annotation" && n.type !== "group"
  );
  if (layoutable.length === 0) return nodes;

  const idSet = new Set(layoutable.map((n) => n.id));
  const adj = new Map<string, string[]>();
  const inDeg = new Map<string, number>();

  for (const n of layoutable) {
    adj.set(n.id, []);
    inDeg.set(n.id, 0);
  }

  for (const e of edges) {
    if (idSet.has(e.source) && idSet.has(e.target) && e.source !== e.target) {
      adj.get(e.source)!.push(e.target);
      inDeg.set(e.target, (inDeg.get(e.target) || 0) + 1);
    }
  }

  // Kahn's topological layering
  const rank = new Map<string, number>();
  const queue: string[] = [];

  for (const n of layoutable) {
    if ((inDeg.get(n.id) || 0) === 0) {
      rank.set(n.id, 0);
      queue.push(n.id);
    }
  }

  // Fallback if graph is purely cyclic
  if (queue.length === 0) {
    rank.set(layoutable[0].id, 0);
    queue.push(layoutable[0].id);
  }

  const visited = new Set<string>(queue);
  while (queue.length > 0) {
    const u = queue.shift()!;
    const r = rank.get(u) || 0;
    for (const v of adj.get(u) || []) {
      const nextR = Math.max(rank.get(v) || 0, r + 1);
      rank.set(v, nextR);
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
      }
    }
  }

  // Any unvisited disconnected components
  for (const n of layoutable) {
    if (!rank.has(n.id)) {
      rank.set(n.id, 0);
    }
  }

  // Group nodes by rank
  const layers = new Map<number, Node[]>();
  for (const n of layoutable) {
    const r = rank.get(n.id) || 0;
    if (!layers.has(r)) layers.set(r, []);
    layers.get(r)!.push(n);
  }

  const colGap = direction === "LR" ? 265 : 240;
  const rowGap = direction === "LR" ? 132 : 160;
  const startX = 64;
  const startY = 80;

  const newPos = new Map<string, { x: number; y: number }>();
  const sortedRanks = Array.from(layers.keys()).sort((a, b) => a - b);

  // Center shorter columns vertically (or rows horizontally) relative to tallest rank
  const maxPerRank = Math.max(...sortedRanks.map((r) => layers.get(r)!.length));

  for (const r of sortedRanks) {
    const group = layers.get(r)!;
    const offset = ((maxPerRank - group.length) * (direction === "LR" ? rowGap : colGap)) / 2;
    group.forEach((n, idx) => {
      if (direction === "LR") {
        newPos.set(n.id, {
          x: Math.round((startX + r * colGap) / 16) * 16,
          y: Math.round((startY + offset + idx * rowGap) / 16) * 16,
        });
      } else {
        newPos.set(n.id, {
          x: Math.round((startX + offset + idx * colGap) / 16) * 16,
          y: Math.round((startY + r * rowGap) / 16) * 16,
        });
      }
    });
  }

  return nodes.map((n) => {
    const p = newPos.get(n.id);
    return p ? { ...n, position: p } : n;
  });
}

export type AlignAxis = "left" | "center-x" | "right" | "top" | "center-y" | "bottom";

export function alignSelectedNodes(nodes: Node[], axis: AlignAxis): Node[] {
  const selected = nodes.filter((n) => n.selected);
  if (selected.length < 2) return nodes;

  const xs = selected.map((n) => n.position.x);
  const ys = selected.map((n) => n.position.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const avgX = Math.round((minX + maxX) / 2);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const avgY = Math.round((minY + maxY) / 2);

  return nodes.map((n) => {
    if (!n.selected) return n;
    switch (axis) {
      case "left":
        return { ...n, position: { ...n.position, x: minX } };
      case "center-x":
        return { ...n, position: { ...n.position, x: avgX } };
      case "right":
        return { ...n, position: { ...n.position, x: maxX } };
      case "top":
        return { ...n, position: { ...n.position, y: minY } };
      case "center-y":
        return { ...n, position: { ...n.position, y: avgY } };
      case "bottom":
        return { ...n, position: { ...n.position, y: maxY } };
    }
  });
}

export function distributeSelectedNodes(
  nodes: Node[],
  axis: "horizontal" | "vertical"
): Node[] {
  const selected = nodes.filter((n) => n.selected);
  if (selected.length < 3) return nodes;

  const sorted = [...selected].sort((a, b) =>
    axis === "horizontal"
      ? a.position.x - b.position.x
      : a.position.y - b.position.y
  );

  const first = sorted[0].position[axis === "horizontal" ? "x" : "y"];
  const last = sorted[sorted.length - 1].position[axis === "horizontal" ? "x" : "y"];
  const step = (last - first) / (sorted.length - 1);

  const posMap = new Map<string, number>();
  sorted.forEach((n, idx) => {
    posMap.set(n.id, Math.round(first + idx * step));
  });

  return nodes.map((n) => {
    const val = posMap.get(n.id);
    if (val === undefined) return n;
    return {
      ...n,
      position:
        axis === "horizontal"
          ? { ...n.position, x: val }
          : { ...n.position, y: val },
    };
  });
}
