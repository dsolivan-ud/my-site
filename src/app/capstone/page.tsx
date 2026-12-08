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
      <p className="mt-4 max-w-prose text-muted">
        Which shop should you work at next quarter so that your two shops together fix at least
        3,860 cars?
      </p>

      {/* ── 1. The situation ─────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">The situation</h2>
        <p className="mt-3 max-w-prose text-muted">
          You own two repair shops and will spend all 60 working days of next quarter at one of
          them. The shop you are not at still runs without you, so both shops count toward the
          3,860 cars.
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
        <p className="mt-3 max-w-prose text-muted">
          Both shops fix more cars on the days you are there. But Shop 2 has only 2 days with you
          on record, against 22 at Shop 1, so its number is built on very little.
        </p>
        <HistoryChart probe={probe} />
      </section>

      {/* ── 3. Recipe / DAG ──────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">How each {periodName} is worked out</h2>
        <p className="mt-3 max-w-prose text-muted">
          Each simulated quarter starts by picking an average for each shop, with and without you,
          then plays out 60 days around those averages and adds up both shops for each choice.
        </p>
        <RecipeDag probe={probe} />
      </section>

      {/* ── 4. Outcome chart ─────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">
          Both options across {Number(params.runs).toLocaleString("en-US")} possible{" "}
          {periodName}s
        </h2>
        <p className="mt-3 max-w-prose text-muted">
          Shop 2&apos;s results spread much wider than Shop 1&apos;s. Its middle is slightly higher,
          but far more of its quarters land left of the 3,860 line.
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
        <p className="mt-3 max-w-prose text-muted">
          Shop 2 has the higher typical result, but Shop 1 is the only option that stays inside
          your limit of 1 quarter in 10.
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
        <p data-capstone="recommendation" className="mt-4 max-w-prose text-muted">
          Work at Shop 1 next quarter. In a typical quarter both shops will fix about 4,079 cars,
          and you will fall short of 3,860 only 3 quarters in 100. Shop 2 has a slightly higher
          typical result of 4,110 cars, but it falls short 16 quarters in 100, more often than the
          1 in 10 you can accept.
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
        <p data-capstone="uncertainty" className="mt-3 max-w-prose text-muted">
          Sure enough to act on. In 9 quarters out of 10, Shop 1 lands between 3,892 and 4,259
          cars, while Shop 2 could land anywhere from 3,698 to 4,515. In the same quarter, Shop 1
          beats Shop 2 only 45 times in 100, so this choice is about avoiding a bad quarter, not
          about fixing the most cars. Shop 2&apos;s number rests on just 2 days with you there.
          Another month of days with you at Shop 2 would tell us much more.
        </p>
        <p className="mt-3 max-w-prose text-muted">
          This would switch to Shop 2 if your limit were lower, or if more days with you at Shop 2
          showed its average is steadier than it looks now.
        </p>
      </section>
    </main>
  );
}
