"use client";

import { useState } from "react";
import { ChevronDown, Pin, PinOff, Trash2 } from "lucide-react";
import { AssumptionSlider } from "@/components/AssumptionSlider";
import { projectPath, type AssumptionBounds } from "@/lib/engine";
import { formatINRCompact } from "@/lib/format";
import type { MonthBand, PathAssumptions } from "@/lib/types";

export interface PathLike {
  key: string;
  name: string;
  description: string;
  color: string;
  assumptions: PathAssumptions;
}

export function PathCard({
  path,
  label,
  horizonMonths,
  baselineFreeHoursPerWeek,
  bounds,
  onChange,
  onRemove,
  pinned,
  onTogglePin,
  defaultOpen = false,
}: {
  path: PathLike;
  label: string;
  horizonMonths: number;
  baselineFreeHoursPerWeek: number;
  bounds: AssumptionBounds;
  onChange?: (patch: { name?: string; assumptions?: PathAssumptions }) => void;
  onRemove?: () => void;
  pinned?: boolean;
  onTogglePin?: () => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const editable = Boolean(onChange);
  const projection = projectPath(path.assumptions, horizonMonths, baselineFreeHoursPerWeek);
  const a = path.assumptions;

  function set(patch: Partial<PathAssumptions>) {
    if (!onChange) return;
    onChange({ assumptions: { ...a, ...patch } });
  }

  const freeTime = Math.round(projection.freeTime * 10) / 10;

  return (
    <article className="glass overflow-hidden">
      <div className="h-[3px] w-full" style={{ background: path.color }} />

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: path.color }}
              />
              <span className="text-[9.5px] uppercase tracking-[0.18em] text-ink-soft">
                {label}
              </span>
            </div>

            {editable ? (
              <input
                value={path.name}
                onChange={(event) => onChange?.({ name: event.target.value })}
                aria-label={`${label} name`}
                className="mt-1.5 w-full bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-ink/35 focus:text-ink"
                placeholder="Name this path"
              />
            ) : (
              <h3 className="mt-1.5 text-[15px] font-medium text-ink">{path.name}</h3>
            )}

            <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-ink-soft">
              {path.description}
            </p>
          </div>

          <div className="text-right">
            <p className="font-serif text-[20px] leading-tight tabular-nums text-ink">
              {formatINRCompact(projection.money)}
            </p>
            <p className="text-[9.5px] uppercase tracking-[0.14em] text-ink-soft">
              median · {horizonMonths} mo
            </p>
          </div>
        </div>

        <Sparkline series={projection.series} color={path.color} />

        <div className="mt-1 flex items-baseline justify-between gap-2 text-[9.5px] tabular-nums text-ink-soft">
          <span>P10 {formatINRCompact(projection.moneyLow)}</span>
          <span className="text-ink-soft">P50 {formatINRCompact(projection.money)}</span>
          <span>P90 {formatINRCompact(projection.moneyHigh)}</span>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="chip py-1 text-[10.5px]">
            {formatINRCompact(projection.monthlySurplus)}/mo surplus
          </span>
          <span className="chip py-1 text-[10.5px]">
            {freeTime < 0 ? `${Math.abs(freeTime)} hrs over/wk` : `${freeTime} hrs free/wk`}
          </span>
          <span className="chip py-1 text-[10.5px]">{Math.round(projection.risk)}/100 risk</span>
          <span className="chip py-1 text-[10.5px]">
            {projection.runs.toLocaleString("en-IN")} runs
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/8 pt-2.5">
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            className="inline-flex items-center gap-1.5 text-[11px] text-ink-soft transition hover:text-ink"
          >
            <ChevronDown
              size={13}
              className={`transition-transform ${open ? "rotate-180" : ""}`}
            />
            Assumptions
          </button>

          <div className="flex items-center gap-1.5">
            {onTogglePin ? (
              <button
                type="button"
                onClick={onTogglePin}
                aria-pressed={pinned}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10.5px] transition ${
                  pinned
                    ? "border-olive/40 bg-olive/[0.1] text-rust"
                    : "border-ink/10 text-ink-soft hover:border-ink/25 hover:text-ink"
                }`}
              >
                {pinned ? <PinOff size={11} /> : <Pin size={11} />}
                {pinned ? "Unpin" : "Pin future"}
              </button>
            ) : null}
            {onRemove ? (
              <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove ${path.name}`}
                className="grid h-7 w-7 place-items-center rounded-full border border-ink/10 text-ink-soft transition hover:border-brick/50 hover:text-brick"
              >
                <Trash2 size={12} />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {open ? (
        <div className="space-y-4 border-t border-ink/8 bg-black/15 px-4 py-4">
          <div>
            <p className="mb-3 text-[9.5px] uppercase tracking-[0.18em] text-ink-soft">
              Money
            </p>
            <div className="space-y-3.5">
              <AssumptionSlider
                label="Starting savings"
                value={a.startCapital}
                min={bounds.startCapital.min}
                max={bounds.startCapital.max}
                step={bounds.startCapital.step}
                display={formatINRCompact(a.startCapital)}
                money
                onChange={(value) => set({ startCapital: value })}
              />
              <AssumptionSlider
                label="Income / month"
                value={a.monthlyIncome}
                min={bounds.monthlyIncome.min}
                max={bounds.monthlyIncome.max}
                step={bounds.monthlyIncome.step}
                display={formatINRCompact(a.monthlyIncome)}
                money
                onChange={(value) => set({ monthlyIncome: value })}
              />
              <AssumptionSlider
                label="Expenses / month"
                value={a.monthlyExpenses}
                min={bounds.monthlyExpenses.min}
                max={bounds.monthlyExpenses.max}
                step={bounds.monthlyExpenses.step}
                display={formatINRCompact(a.monthlyExpenses)}
                money
                onChange={(value) => set({ monthlyExpenses: value })}
              />
              <AssumptionSlider
                label="Invested / month"
                value={a.monthlyInvest}
                min={bounds.monthlyInvest.min}
                max={bounds.monthlyInvest.max}
                step={bounds.monthlyInvest.step}
                display={formatINRCompact(a.monthlyInvest)}
                money
                onChange={(value) => set({ monthlyInvest: value })}
                hint="Capped at the month's actual surplus."
              />
              <AssumptionSlider
                label="Expected return / year"
                value={a.annualReturn}
                min={bounds.annualReturn.min}
                max={bounds.annualReturn.max}
                step={bounds.annualReturn.step}
                display={`${a.annualReturn}%`}
                onChange={(value) => set({ annualReturn: value })}
                hint={`Uninvested money grows at ${(3.5).toFixed(1)}% a year.`}
              />
            </div>
          </div>

          <div className="border-t border-ink/8 pt-3.5">
            <p className="mb-3 text-[9.5px] uppercase tracking-[0.18em] text-ink-soft">
              Time & strain
            </p>
            <div className="space-y-3.5">
              <AssumptionSlider
                label="Extra hours / week"
                value={a.hoursPerWeek}
                min={bounds.hoursPerWeek.min}
                max={bounds.hoursPerWeek.max}
                step={bounds.hoursPerWeek.step}
                display={`${a.hoursPerWeek} hrs`}
                onChange={(value) => set({ hoursPerWeek: value })}
                hint="Beyond your baseline, taken out of free time."
              />
              <AssumptionSlider
                label="Downside risk"
                value={a.risk}
                min={bounds.risk.min}
                max={bounds.risk.max}
                step={bounds.risk.step}
                display={`${a.risk}/100`}
                onChange={(value) => set({ risk: value })}
                hint={`Your read on the downside. Also sets the band width: σ ≈ ${(
                  3 +
                  a.risk * 0.15
                ).toFixed(0)}%/yr on returns.`}
              />
            </div>
          </div>

          <p className="text-[10.5px] leading-relaxed text-ink/45">
            {projection.runs.toLocaleString("en-IN")} seeded runs. Income swings σ{" "}
            {(projection.volatility.incomeMonthly * 100).toFixed(1)}%/mo, costs σ{" "}
            {(projection.volatility.expenseMonthly * 100).toFixed(1)}%/mo, returns σ{" "}
            {(projection.volatility.marketAnnual * 100).toFixed(0)}%/yr, with a{" "}
            {(projection.volatility.setbackChance * 100).toFixed(0)}% chance of an income setback
            per run. Illustrative scenarios, not predictions.
          </p>
        </div>
      ) : null}
    </article>
  );
}

function Sparkline({ series, color }: { series: MonthBand[]; color: string }) {
  if (series.length < 2) return null;
  const width = 100;
  const height = 30;
  const values = series.flatMap((point) => [point.p10, point.p90]);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const span = max - min || 1;
  const xAt = (index: number) => (index / (series.length - 1)) * width;
  const yAt = (value: number) => height - ((value - min) / span) * height;
  const upper = series.map(
    (point, index) => `${xAt(index).toFixed(2)},${yAt(point.p90).toFixed(2)}`
  );
  const lower = series
    .map((point, index) => `${xAt(index).toFixed(2)},${yAt(point.p10).toFixed(2)}`)
    .reverse();
  const median = series
    .map((point, index) => `${xAt(index).toFixed(2)},${yAt(point.p50).toFixed(2)}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="mt-3 h-9 w-full"
      aria-hidden
    >
      <polygon points={[...upper, ...lower].join(" ")} fill={color} opacity={0.14} />
      <polyline
        points={median}
        fill="none"
        stroke={color}
        strokeWidth={1.4}
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
      />
    </svg>
  );
}
