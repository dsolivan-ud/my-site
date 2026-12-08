import type { CapstoneProbe, DagNode } from "@/lib/capstone-helpers";

function shortName(n: DagNode): string {
  const shop = n.id.match(/shop-(\d+)/)?.[1];
  if (shop && n.id.startsWith("avg-")) {
    return `Shop ${shop}'s average, ${n.id.endsWith("without") ? "without" : "with Patrick"}`;
  }
  if (shop && n.id.startsWith("cars-")) {
    return `Shop ${shop}'s day, ${n.id.endsWith("without") ? "without" : "with Patrick"}`;
  }
  if (shop && n.id.startsWith("total-")) {
    return `Total if Shop ${shop}`;
  }
  const first = n.plain.split(/[.]/)[0]?.trim() ?? n.id;
  return first.length > 42 ? `${first.slice(0, 40)}…` : first;
}

function wrap(text: string, max = 24): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length > max && cur) {
      lines.push(cur);
      cur = word;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

/**
 * Boxes in run order: uncertain averages, then each day or week, then results.
 * Daily nodes that feed the same result sit next to each other, so the arrows
 * into that result do not cross.
 */
function orderedLayers(probe: CapstoneProbe): DagNode[][] {
  const nodes = probe.dag.nodes;
  const edges = probe.dag.edges;
  const once = nodes.filter((n) => n.repeat === "once");
  const middleKind = nodes.filter((n) => n.repeat === "daily" || n.repeat === "weekly");
  const results = nodes.filter((n) => n.repeat === "result");
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const incoming = (id: string) => edges.filter((e) => e[1] === id).map((e) => e[0]);

  const middle: DagNode[] = [];
  const seenMid = new Set<string>();
  for (const result of results) {
    const parents = incoming(result.id)
      .map((srcId) => byId.get(srcId))
      .filter((src): src is DagNode => !!src && (src.repeat === "daily" || src.repeat === "weekly"))
      .sort((a, b) => a.id.localeCompare(b.id));
    for (const src of parents) {
      if (seenMid.has(src.id)) continue;
      seenMid.add(src.id);
      middle.push(src);
    }
  }
  for (const n of middleKind) {
    if (!seenMid.has(n.id)) middle.push(n);
  }

  const top: DagNode[] = [];
  const seenTop = new Set<string>();
  for (const day of middle) {
    for (const srcId of incoming(day.id)) {
      const src = byId.get(srcId);
      if (!src || src.repeat !== "once" || seenTop.has(src.id)) continue;
      seenTop.add(src.id);
      top.push(src);
    }
  }
  for (const n of once) {
    if (!seenTop.has(n.id)) top.push(n);
  }

  return [top, middle, results];
}

/** Recipe as a layered DAG: one box per node, one arrow per edge. */
export function RecipeDag({ probe }: { probe: CapstoneProbe }) {
  const layers = orderedLayers(probe);
  const [top, middle, results] = layers;
  const numbered = [...top, ...middle, ...results];
  const numberOf = new Map(numbered.map((n, i) => [n.id, i + 1]));
  const edges = probe.dag.edges;

  const cols = Math.max(top.length, middle.length, 1);
  const boxW = 156;
  const boxH = 58;
  const margin = 16;
  const colGap = 14;
  const rowGap = 40;
  const W = margin * 2 + cols * boxW + (cols - 1) * colGap;
  const H = margin + 3 * boxH + 2 * rowGap + margin;

  const colX = (i: number) => margin + i * (boxW + colGap);
  const rowY = (li: number) => margin + li * (boxH + rowGap);

  const midIndex = new Map(middle.map((n, i) => [n.id, i]));
  const topIndex = new Map(top.map((n, i) => [n.id, i]));

  const pos = new Map<string, { x: number; y: number }>();
  top.forEach((n, i) => pos.set(n.id, { x: colX(i), y: rowY(0) }));
  middle.forEach((n, i) => pos.set(n.id, { x: colX(i), y: rowY(1) }));

  const parentCenters = (id: string) =>
    edges
      .filter((e) => e[1] === id)
      .map((e) => midIndex.get(e[0]) ?? topIndex.get(e[0]))
      .filter((i): i is number => i !== undefined)
      .map((i) => colX(i) + boxW / 2);

  const desired = results.map((n) => {
    const centers = parentCenters(n.id);
    const mid = centers.length
      ? centers.reduce((a, b) => a + b, 0) / centers.length
      : W / 2;
    return { id: n.id, x: mid - boxW / 2 };
  });
  for (let i = 1; i < desired.length; i++) {
    const minX = desired[i - 1].x + boxW + 12;
    if (desired[i].x < minX) desired[i].x = minX;
  }
  const overflow = desired.length ? desired[desired.length - 1].x + boxW + margin - W : 0;
  if (overflow > 0) {
    for (const d of desired) d.x -= overflow;
  }
  results.forEach((n, i) => pos.set(n.id, { x: desired[i].x, y: rowY(2) }));

  return (
    <figure
      data-capstone="dag"
      data-nodes={probe.dag.nodes.length}
      className="mt-4 rounded-lg border border-line bg-surface p-3"
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="h-auto w-full" role="img">
        <defs>
          <marker
            id="capstone-dag-arrow"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L7,3 L0,6 Z" fill="var(--ink)" />
          </marker>
        </defs>
        <title>Recipe: averages, then each day, then the two quarter totals</title>
        {edges.map(([from, to]) => {
          const a = pos.get(from);
          const b = pos.get(to);
          if (!a || !b) return null;
          return (
            <line
              key={`${from}-${to}`}
              x1={a.x + boxW / 2}
              y1={a.y + boxH}
              x2={b.x + boxW / 2}
              y2={b.y - 2}
              stroke="var(--muted)"
              strokeWidth={1.5}
              markerEnd="url(#capstone-dag-arrow)"
            />
          );
        })}
        {numbered.map((n) => {
          const p = pos.get(n.id);
          if (!p) return null;
          const isResult = n.repeat === "result";
          const lines = wrap(`${numberOf.get(n.id)}. ${shortName(n)}`, 22);
          const fill = isResult ? "var(--accent)" : "var(--paper)";
          const color = isResult ? "var(--accent-ink)" : "var(--ink)";
          const textTop = p.y + (boxH - lines.length * 13) / 2 + 11;
          return (
            <g key={n.id}>
              <rect
                x={p.x}
                y={p.y}
                width={boxW}
                height={boxH}
                rx={6}
                fill={fill}
                stroke="var(--muted)"
                strokeWidth={1}
              />
              {lines.map((line, li) => (
                <text key={`${n.id}-${li}`} x={p.x + 8} y={textTop + li * 13} fill={color} fontSize={11}>
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
        {numbered.map((n) => (
          <li key={n.id}>
            <span className="text-ink">{n.plain}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
