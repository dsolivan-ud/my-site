import type { CapstoneAnswer, CapstoneProbe } from "@/lib/capstone-helpers";

function histogram(values: number[], binCount: number, lo: number, hi: number): number[] {
  const counts = Array.from({ length: binCount }, () => 0);
  const width = (hi - lo) / binCount || 1;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    let i = Math.floor((v - lo) / width);
    if (i < 0) i = 0;
    if (i >= binCount) i = binCount - 1;
    counts[i] += 1;
  }
  return counts;
}

/** Two histograms, one option above the other, on one shared scale. */
export function OutcomeChart({
  probe,
  answer,
  results,
}: {
  probe: CapstoneProbe;
  answer: CapstoneAnswer;
  results: Record<string, number[]>;
}) {
  const unit = String(probe.scenario.params.unit);
  const series = probe.candidates.map((c) => ({
    id: c.id,
    label: c.label,
    values: results[c.id] ?? [],
    typical: answer.outcomes[c.id]?.typical ?? 0,
    chanceShort: answer.outcomes[c.id]?.chanceShort ?? 0,
  }));
  const all = series.flatMap((s) => s.values);
  const dataMin = Math.min(...all, probe.limit.atLeast);
  const dataMax = Math.max(...all, probe.limit.atLeast);
  const pad = (dataMax - dataMin) * 0.06 || 50;
  const lo = dataMin - pad;
  const hi = dataMax + pad;
  const bins = 36;
  const counts = series.map((s) => histogram(s.values, bins, lo, hi));
  const peak = Math.max(1, ...counts.flat());

  const W = 680;
  const labelW = 108;
  const right = 16;
  const top = 28;
  const bottom = 32;
  const rowH = 108;
  const gap = 20;
  const H = top + series.length * rowH + (series.length - 1) * gap + bottom;
  const plotW = W - labelW - right;
  const plotH = rowH - 28;
  const barW = plotW / bins;
  const xOf = (v: number) => labelW + ((v - lo) / (hi - lo || 1)) * plotW;
  const limitX = xOf(probe.limit.atLeast);
  const limitLabel = `${probe.limit.atLeast.toLocaleString("en-US")} ${unit}`;
  const labelOnRight = limitX < labelW + plotW * 0.62;

  return (
    <figure
      data-capstone="outcome-chart"
      className="mt-4 rounded-lg border border-line bg-surface p-3"
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="h-auto w-full" role="img">
        <title>Both options, each run as one bar on the same scale</title>
        {series.map((s, ri) => {
          const y0 = top + ri * (rowH + gap);
          const base = y0 + 8 + plotH;
          return (
            <g key={s.id}>
              <text x={8} y={y0 + 18} fill="var(--ink)" fontSize={13}>
                {s.label}
              </text>
              <text x={8} y={y0 + 36} fill="var(--muted)" fontSize={11}>
                middle {Math.round(s.typical).toLocaleString("en-US")}
              </text>
              <text x={8} y={y0 + 52} fill="var(--muted)" fontSize={11}>
                {Math.round(s.chanceShort * 100)} in 100 short
              </text>
              <line
                x1={labelW}
                x2={W - right}
                y1={base}
                y2={base}
                stroke="var(--muted)"
                strokeWidth={1}
              />
              {counts[ri].map((count, i) => {
                const h = (count / peak) * plotH;
                if (h <= 0) return null;
                return (
                  <rect
                    key={i}
                    x={labelW + i * barW + 0.6}
                    y={base - h}
                    width={Math.max(barW - 1.2, 0.5)}
                    height={h}
                    fill={ri === 0 ? "var(--accent)" : "var(--muted)"}
                    opacity={0.9}
                  />
                );
              })}
            </g>
          );
        })}
        <line
          x1={limitX}
          x2={limitX}
          y1={8}
          y2={H - bottom}
          stroke="var(--ink)"
          strokeWidth={1.75}
          strokeDasharray="5 4"
        />
        <text
          x={labelOnRight ? limitX + 6 : limitX - 6}
          y={16}
          textAnchor={labelOnRight ? "start" : "end"}
          fill="var(--ink)"
          fontSize={12}
        >
          {limitLabel}
        </text>
        <text x={labelW} y={H - 10} fill="var(--muted)" fontSize={11}>
          {Math.round(lo).toLocaleString("en-US")}
        </text>
        <text x={W - right} y={H - 10} textAnchor="end" fill="var(--muted)" fontSize={11}>
          {Math.round(hi).toLocaleString("en-US")}
        </text>
      </svg>
      <figcaption className="mt-2 text-sm text-muted">
        Each row is one option&apos;s {series[0]?.values.length.toLocaleString("en-US") ?? "10,000"}{" "}
        results, on the same scale. The dashed line is {limitLabel}.
      </figcaption>
    </figure>
  );
}
