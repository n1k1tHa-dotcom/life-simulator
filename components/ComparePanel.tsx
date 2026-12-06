"use client";

import { COMPARE_ROWS, projectPath } from "@/lib/engine";
import { formatINRCompact } from "@/lib/format";
import type { PathAssumptions } from "@/lib/types";

export interface ComparePath {
  key: string;
  name: string;
  color: string;
  assumptions: PathAssumptions;
}

interface AssumptionRow {
  label: string;
  format: (a: PathAssumptions) => string;
}

/** Exactly what the engine reads for every run. */
const ASSUMPTION_ROWS: AssumptionRow[] = [
  { label: "Starting savings", format: (a) => formatINRCompact(a.startCapital) },
  { label: "Income / mo", format: (a) => formatINRCompact(a.monthlyIncome) },
  { label: "Expenses / mo", format: (a) => formatINRCompact(a.monthlyExpenses) },
  { label: "Invested / mo", format: (a) => formatINRCompact(a.monthlyInvest) },
  { label: "Expected return", format: (a) => `${a.annualReturn}%/yr` },
  { label: "Extra hours", format: (a) => `${a.hoursPerWeek} hrs/wk` },
  { label: "Downside risk", format: (a) => `${a.risk}/100` },
];

export function ComparePanel({
  paths,
  horizonMonths,
  baselineFreeHoursPerWeek,
}: {
  paths: ComparePath[];
  horizonMonths: number;
  baselineFreeHoursPerWeek: number;
}) {
  const projections = paths.map((path) => ({
    path,
    projection: projectPath(path.assumptions, horizonMonths, baselineFreeHoursPerWeek),
  }));

  const runs = projections[0]?.projection.runs ?? 0;
  const bandMin = Math.min(0, ...projections.map(({ projection }) => projection.moneyLow));
  const bandMax = Math.max(1, ...projections.map(({ projection }) => projection.moneyHigh));
  const bandSpan = bandMax - bandMin || 1;
  const position = (value: number) => ((value - bandMin) / bandSpan) * 100;

  return (
    <section className="glass p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="eyebrow">Side by side</h2>
        <span className="text-[10px] tabular-nums text-ink/45">
          {runs.toLocaleString("en-IN")} runs · {horizonMonths} mo
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between">
          <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft">
            Where the money lands
          </p>
          <span className="text-[9.5px] text-ink/45">P10–P90 · dot is median</span>
        </div>

        <div className="mt-3 space-y-3.5">
          {projections.map(({ path, projection }) => {
            const left = position(projection.moneyLow);
            const right = position(projection.moneyHigh);
            const width = Math.max(2, Math.min(100 - left, right - left));
            const median = Math.min(100, Math.max(0, position(projection.money)));

            return (
              <div key={path.key}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink/75">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: path.color }}
                    />
                    <span className="truncate">{path.name}</span>
                  </span>
                  <span className="shrink-0 text-[11.5px] tabular-nums text-ink/90">
                    {formatINRCompact(projection.money)}
                  </span>
                </div>

                <div className="relative mt-1.5 h-2 rounded-full bg-ink/[0.06]">
                  <span
                    className="absolute inset-y-0 rounded-full"
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      background: path.color,
                      opacity: 0.32,
                    }}
                  />
                  <span
                    className="absolute top-1/2 h-3 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{ left: `${median}%`, background: path.color }}
                  />
                </div>

                <div className="mt-1 flex items-baseline justify-between text-[9.5px] tabular-nums text-ink/45">
                  <span>P10 {formatINRCompact(projection.moneyLow)}</span>
                  <span>P90 {formatINRCompact(projection.moneyHigh)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 space-y-5 border-t border-ink/8 pt-4">
        {COMPARE_ROWS.map((row) => {
          const values = projections.map(({ path, projection }) => ({
            path,
            value: row.extract(projection),
          }));
          const scale = Math.max(1, ...values.map((item) => Math.abs(item.value)));
          const extreme = row.higherIsBetter
            ? Math.max(...values.map((item) => item.value))
            : Math.min(...values.map((item) => item.value));

          return (
            <div key={row.key}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft">
                  {row.label}
                </p>
                <span className="text-[9.5px] text-ink/45">{row.hint}</span>
              </div>

              <div className="mt-2 space-y-1.5">
                {values.map(({ path, value }) => (
                  <div key={path.key} className="flex items-center gap-2">
                    <span className="w-[78px] shrink-0 truncate text-[11px] text-ink/70">
                      {path.name}
                    </span>
                    <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                      <span
                        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300"
                        style={{
                          width: `${Math.max(3, (Math.abs(value) / scale) * 100)}%`,
                          background: path.color,
                          opacity: Math.abs(value) === Math.abs(extreme) ? 0.95 : 0.55,
                        }}
                      />
                    </span>
                    <span
                      className={`w-[70px] shrink-0 text-right text-[11px] tabular-nums ${
                        value === extreme ? "text-ink" : "text-ink-soft"
                      }`}
                    >
                      {row.format(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 border-t border-ink/8 pt-3.5">
        <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft">
          What each band is built from
        </p>

        <div
          className="mt-2.5 grid gap-x-2 gap-y-1.5 text-[10.5px]"
          style={{
            gridTemplateColumns: `minmax(70px, 1.3fr) repeat(${paths.length}, minmax(0, 1fr))`,
          }}
        >
          <span />
          {paths.map((path) => (
            <span
              key={path.key}
              className="truncate text-right text-[9.5px] uppercase tracking-[0.1em]"
              style={{ color: path.color }}
            >
              {path.name}
            </span>
          ))}

          {ASSUMPTION_ROWS.map((row) => (
            <AssumptionGridRow
              key={row.label}
              label={row.label}
              values={paths.map((path) => row.format(path.assumptions))}
            />
          ))}
        </div>

        <p className="mt-3 text-[10px] leading-relaxed text-ink/45">
          {runs.toLocaleString("en-IN")} seeded runs per path. Each month draws income, costs and
          market return around these numbers; the risk slider sets how wide the swing is. P10 is
          the cautious end, P50 the middle, P90 the lucky end. Illustrative scenarios, not actual
          predictions.
        </p>
      </div>
    </section>
  );
}

function AssumptionGridRow({ label, values }: { label: string; values: string[] }) {
  return (
    <>
      <span className="truncate text-ink-soft">{label}</span>
      {values.map((value, index) => (
        <span key={index} className="truncate text-right tabular-nums text-ink/80">
          {value}
        </span>
      ))}
    </>
  );
}
