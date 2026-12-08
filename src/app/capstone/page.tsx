import { ComingSoon } from "@/components/ComingSoon";
import { HistoryChart } from "@/components/capstone/HistoryChart";
import { OutcomeChart } from "@/components/capstone/OutcomeChart";
import { RecipeDag } from "@/components/capstone/RecipeDag";
import { loadLatest } from "@/lib/capstone-store";
import { simulateAll } from "@/lib/capstone-simulate";

export const metadata = { title: "Capstone" };

// Freshness contract: without this, Next.js may serve a cached copy and the
// grader would see stale numbers after /api/capstone/decide answered.
export const dynamic = "force-dynamic";

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function fmtChance(p: number): string {
  return `${Math.round(p * 100)} in 100`;
}

export default async function CapstonePage() {
  const latest = await loadLatest();

  if (!latest) {
    return (
      <ComingSoon
        lane={5}
        title="Capstone: Live Decision Service"
        description="A full advocacy report on a decision domain I choose (staffing, inventory, pricing, or channels). Built after Lane 5."
      />
    );
  }

  const { probe, answer } = latest;
  const results = simulateAll(probe);
  const chosen = probe.candidates.find((c) => c.id === answer.action) ?? probe.candidates[0];
  const other = probe.candidates.find((c) => c.id !== answer.action) ?? probe.candidates[1];
  const chosenOut = answer.outcomes[answer.action];
  const params = probe.scenario.params;
  const unit = String(params.unit);
  const periodName = String(params.periodName);
  const reader = String(params.reader);

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
        Lane 5 · capstone report
      </p>
      <h1 className="mt-3 text-4xl font-bold">A report for {reader}</h1>
      {/* TODO(yours): one sentence addressing the reader and naming the decision. */}
      <p className="mt-4 max-w-prose text-muted">
        [PLACEHOLDER — write one sentence to {reader} that states the decision this report answers.]
      </p>

      {/* ── 1. The situation ─────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">The situation</h2>
        {/* TODO(yours): retell the situation in your own words; do not paste the narrative. */}
        <p className="mt-3 max-w-prose text-muted">
          [PLACEHOLDER — describe the situation in your own words for {reader}.]
        </p>
        <ul className="mt-4 space-y-1 text-sm text-muted">
          <li>
            Period: {Number(params.periodLength)} {String(params.periodUnit)} (
            {periodName})
          </li>
          <li>Unit: {unit}</li>
          <li>Simulated {periodName}s: {Number(params.runs).toLocaleString("en-US")}</li>
          <li>{probe.limit.plain}</li>
        </ul>
      </section>

      {/* ── 2. History ───────────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">What the past days show</h2>
        {/* TODO(yours): one sentence on what to notice in the history. */}
        <p className="mt-3 max-w-prose text-muted">
          [PLACEHOLDER — one sentence on what stands out in the history chart.]
        </p>
        <HistoryChart probe={probe} />
      </section>

      {/* ── 3. Recipe / DAG ──────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">How each {periodName} is worked out</h2>
        {/* TODO(yours): one sentence connecting the recipe to the decision. */}
        <p className="mt-3 max-w-prose text-muted">
          [PLACEHOLDER — one sentence on how the recipe turns uncertainty into a {periodName}{" "}
          total.]
        </p>
        <RecipeDag probe={probe} />
      </section>

      {/* ── 4. Outcome chart ─────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">
          Both options across {Number(params.runs).toLocaleString("en-US")} possible{" "}
          {periodName}s
        </h2>
        {/* TODO(yours): one sentence on what the overlapping charts show. */}
        <p className="mt-3 max-w-prose text-muted">
          [PLACEHOLDER — one sentence comparing the two options&apos; spreads.]
        </p>
        {results ? (
          <OutcomeChart probe={probe} answer={answer} results={results} />
        ) : (
          <p className="mt-3 text-muted">Simulation is not ready yet.</p>
        )}
      </section>

      {/* ── 5. Side-by-side numbers ──────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">The numbers side by side</h2>
        {/* TODO(yours): one sentence framing the comparison table. */}
        <p className="mt-3 max-w-prose text-muted">
          [PLACEHOLDER — one sentence introducing the comparison.]
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {probe.candidates.map((c) => {
            const o = answer.outcomes[c.id];
            const isChosen = c.id === answer.action;
            return (
              <div
                key={c.id}
                className={`rounded-lg border p-4 ${
                  isChosen ? "border-accent bg-surface" : "border-line bg-surface"
                }`}
              >
                <p className={`text-lg font-bold ${isChosen ? "text-accent" : ""}`}>
                  {c.label}
                  {isChosen ? " · recommended" : ""}
                </p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Typical result</dt>
                    <dd className="tabular-nums font-medium">{fmtInt(o.typical)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Likely range</dt>
                    <dd className="tabular-nums font-medium">
                      {fmtInt(o.low)} – {fmtInt(o.high)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Chance of falling short</dt>
                    <dd className="tabular-nums font-medium">{fmtChance(o.chanceShort)}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 6. Recommendation ────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">The recommendation</h2>
        <ul className="mt-3 space-y-2 text-lg">
          <li>
            Chosen option:{" "}
            <strong data-capstone="action" className="text-accent">
              {answer.action}
            </strong>
            <span className="text-base text-muted"> ({chosen.label})</span>
          </li>
          <li>
            Typical result:{" "}
            <strong data-capstone="typical-result" className="text-accent">
              {fmtInt(chosenOut.typical)}
            </strong>
            <span className="text-base text-muted"> {unit}</span>
          </li>
          <li>
            Chance of falling short:{" "}
            <strong data-capstone="chance-short" className="text-accent">
              {fmtChance(chosenOut.chanceShort)}
            </strong>
            <span className="text-base text-muted">
              {" "}
              (floor {fmtInt(probe.limit.atLeast)}; allow up to{" "}
              {fmtChance(probe.limit.maxChance)})
            </span>
          </li>
        </ul>
        {/* TODO(yours): write the recommendation as a real sentence for the reader. */}
        <p data-capstone="recommendation" className="mt-4 max-w-prose text-muted">
          [PLACEHOLDER — write your recommendation sentence for {reader} here, naming{" "}
          {chosen.label}.]
        </p>
      </section>

      {/* ── 7. How sure ──────────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">How sure to be</h2>
        <p className="mt-3 text-sm text-muted">
          In the same simulated {periodName}, {chosen.label} comes out ahead of {other.label} in{" "}
          <span className="font-medium text-ink tabular-nums">
            {fmtChance(answer.chanceActionBeatsOther)}
          </span>{" "}
          of runs. Likely range for {chosen.label}: {fmtInt(chosenOut.low)} –{" "}
          {fmtInt(chosenOut.high)} {unit}.
        </p>
        {/* TODO(yours): say how sure the reader can be, in plain words, including a number. */}
        <p data-capstone="uncertainty" className="mt-3 max-w-prose text-muted">
          [PLACEHOLDER — write how sure {reader} can be, in plain words; keep the{" "}
          {fmtChance(answer.chanceActionBeatsOther)} figure in this sentence.]
        </p>
      </section>
    </main>
  );
}
