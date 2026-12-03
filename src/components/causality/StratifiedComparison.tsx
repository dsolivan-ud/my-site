import type { CausalitySummary } from "@/lib/causality-store";

/**
 * The overall gap and the within-level gaps (Chapter 17's two comparisons,
 * drawn). Top row: all the data, the naive comparison. Lower rows: each
 * level of the third variable, the like-with-like comparisons. Open circle
 * is the X = 0 average, filled circle the X = 1 average, and the bar
 * between them is the gap. All rows share one axis.
 */
export function StratifiedComparison({
  summary,
  x0,
  x1,
  yLabel,
}: {
  summary: CausalitySummary;
  x0: string;
  x1: string;
  yLabel: string;
}) {
  const groups = summary.groups ?? [];
  const values = groups.flatMap((g) => [g.mean0, g.mean1]).filter(Number.isFinite);
  if (values.length === 0) return null;

  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const pad = Math.max((hi - lo) * 0.12, 0.5);
  lo -= pad;
  hi += pad;
  const pct = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const fmt = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : "–");
  const signed = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`;

  const Row = ({ g }: { g: CausalitySummary["groups"][number] }) => {
    const gap = g.mean1 - g.mean0;
    const left = Math.min(g.mean0, g.mean1);
    const right = Math.max(g.mean0, g.mean1);
    return (
      <div className="py-3">
        <div className="flex items-baseline justify-between gap-4 text-sm">
          <span className="font-semibold">{g.label}</span>
          <span className="tabular-nums text-muted">
            gap <strong className="text-accent">{signed(gap)}</strong> ({g.n0 + g.n1} rows)
          </span>
        </div>
        <div className="relative mt-2 h-6">
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line" />
          <div
            className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded bg-accent/40"
            style={{ left: pct(left), width: `calc(${pct(right)} - ${pct(left)})` }}
          />
          <span
            title={`${x0}: ${g.n0} rows, average ${fmt(g.mean0)}`}
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-white"
            style={{ left: pct(g.mean0) }}
          />
          <span
            title={`${x1}: ${g.n1} rows, average ${fmt(g.mean1)}`}
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-accent"
            style={{ left: pct(g.mean1) }}
          />
        </div>
        <div className="mt-1 flex justify-between gap-4 text-xs tabular-nums text-muted">
          <span>
            {x0}: {g.n0} rows, average {fmt(g.mean0)}
          </span>
          <span>
            {x1}: {g.n1} rows, average {fmt(g.mean1)}
          </span>
        </div>
      </div>
    );
  };

  const [all, ...levels] = groups;
  return (
    <figure className="mt-4 rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-accent bg-white" />
          {x0} (x = 0)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-accent bg-accent" />
          {x1} (x = 1)
        </span>
      </div>
      {all && <Row g={all} />}
      {levels.length > 0 && (
        <>
          <p className="mt-2 border-t border-line pt-3 text-xs font-semibold uppercase tracking-wider text-muted">
            Within each level of the third variable
          </p>
          {levels.map((g) => (
            <Row key={g.label} g={g} />
          ))}
        </>
      )}
      <div className="mt-1 flex justify-between text-xs tabular-nums text-muted">
        <span>{fmt(lo)}</span>
        <span>average {yLabel}</span>
        <span>{fmt(hi)}</span>
      </div>
      <figcaption className="mt-3 text-sm text-muted">
        Average {yLabel} for each group. Top row: the naive effect,{" "}
        {fmt(summary.naive)}. Lower rows, weighted by their row counts: the stratified effect,{" "}
        {fmt(summary.stratified)}.
      </figcaption>
    </figure>
  );
}
