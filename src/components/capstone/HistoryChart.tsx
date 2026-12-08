import type { CapstoneProbe } from "@/lib/capstone-helpers";

type Point = { shop: number; patrick: number; cars: number };

function asPoints(history: CapstoneProbe["history"]): Point[] {
  return history.map((row) => ({
    shop: Number(row.shop),
    patrick: Number(row.patrick),
    cars: Number(row.cars),
  }));
}

/** Past days as cars-fixed dots, grouped by shop and whether Patrick was there. */
export function HistoryChart({ probe }: { probe: CapstoneProbe }) {
  const points = asPoints(probe.history).filter((p) => Number.isFinite(p.cars));
  const groups = [
    { key: "1-1", shop: 1, patrick: 1, label: "Shop 1 · with Patrick" },
    { key: "1-0", shop: 1, patrick: 0, label: "Shop 1 · without Patrick" },
    { key: "2-1", shop: 2, patrick: 1, label: "Shop 2 · with Patrick" },
    { key: "2-0", shop: 2, patrick: 0, label: "Shop 2 · without Patrick" },
  ] as const;

  const cars = points.map((p) => p.cars);
  const minCars = Math.min(...cars, 0);
  const maxCars = Math.max(...cars, 1);
  const pad = Math.max(2, (maxCars - minCars) * 0.08);
  const yMin = Math.max(0, minCars - pad);
  const yMax = maxCars + pad;

  const W = 640;
  const H = 280;
  const left = 44;
  const right = 16;
  const top = 28;
  const bottom = 56;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const bandW = plotW / groups.length;
  const yScale = (v: number) => top + plotH * (1 - (v - yMin) / (yMax - yMin || 1));

  return (
    <figure
      data-capstone="all-data-chart"
      data-points={probe.history.length}
      className="mt-4 rounded-lg border border-line bg-surface p-3"
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="h-auto w-full" role="img">
        <title>Past days: cars fixed by shop and whether Patrick was there</title>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const v = yMin + (yMax - yMin) * t;
          const y = yScale(v);
          return (
            <g key={t}>
              <line x1={left} x2={W - right} y1={y} y2={y} stroke="var(--line)" strokeWidth={1} />
              <text x={left - 8} y={y + 4} textAnchor="end" fill="var(--muted)" fontSize={11}>
                {Math.round(v)}
              </text>
            </g>
          );
        })}
        {groups.map((g, gi) => {
          const inGroup = points.filter((p) => p.shop === g.shop && p.patrick === g.patrick);
          const x0 = left + gi * bandW;
          return (
            <g key={g.key}>
              <line
                x1={x0 + bandW}
                x2={x0 + bandW}
                y1={top}
                y2={top + plotH}
                stroke="var(--line)"
                strokeWidth={1}
                opacity={gi === groups.length - 1 ? 0 : 1}
              />
              {inGroup.map((p, i) => {
                const jitter = ((i * 37) % 17) / 17;
                const x = x0 + bandW * (0.18 + jitter * 0.64);
                return (
                  <circle
                    key={`${g.key}-${i}`}
                    cx={x}
                    cy={yScale(p.cars)}
                    r={3.2}
                    fill={g.patrick === 1 ? "var(--accent)" : "var(--muted)"}
                    opacity={0.85}
                  />
                );
              })}
              <text
                x={x0 + bandW / 2}
                y={H - 28}
                textAnchor="middle"
                fill="var(--ink)"
                fontSize={11}
              >
                {g.shop === 1 ? "Shop 1" : "Shop 2"}
              </text>
              <text
                x={x0 + bandW / 2}
                y={H - 12}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize={10}
              >
                {g.patrick === 1 ? "with Patrick" : "without"}
              </text>
            </g>
          );
        })}
        <text x={left} y={14} fill="var(--muted)" fontSize={11}>
          {String(probe.scenario.params.unit)}
        </text>
      </svg>
      <figcaption className="mt-2 text-sm text-muted">
        Each dot is one past day. Accent dots: Patrick was there. Muted dots: he was not.
      </figcaption>
    </figure>
  );
}
