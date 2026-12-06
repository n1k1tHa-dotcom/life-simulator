import { formatINRCompact } from "./format";
import { CASH_RATE, DEFAULT_RUNS, MAX_RUNS, MIN_RUNS, simulatePath } from "./mc";
import type { PathAssumptions, PathProjection, Profile, SavedFuture } from "./types";

export { CASH_RATE, DEFAULT_RUNS, MAX_RUNS, MIN_RUNS } from "./mc";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Slider drags re-ask for the same paths several times per frame; keep the last few. */
const CACHE_LIMIT = 80;
const projectionCache = new Map<string, PathProjection>();

function cacheKey(
  assumptions: PathAssumptions,
  months: number,
  baselineFreeHoursPerWeek: number,
  runs: number
): string {
  return [
    runs,
    months,
    Math.round(baselineFreeHoursPerWeek * 100),
    Math.round(assumptions.startCapital),
    Math.round(assumptions.monthlyIncome),
    Math.round(assumptions.monthlyExpenses),
    Math.round(assumptions.monthlyInvest),
    assumptions.annualReturn,
    assumptions.hoursPerWeek,
    assumptions.risk,
  ].join("|");
}

/**
 * Run one path through the Monte Carlo engine and derive its scores.
 *
 * `money` is the median (P50) outcome; `moneyLow` / `moneyHigh` are P10 / P90.
 * Skills and goal momentum stay deterministic — they come from committed hours
 * and the median money outcome, not from a random draw.
 */
export function projectPath(
  assumptions: PathAssumptions,
  horizonMonths: number,
  baselineFreeHoursPerWeek: number,
  runs: number = DEFAULT_RUNS
): PathProjection {
  const months = clamp(Math.round(horizonMonths), 1, 120);
  const key = cacheKey(assumptions, months, baselineFreeHoursPerWeek, runs);
  const cached = projectionCache.get(key);
  if (cached) return cached;

  const bands = simulatePath(assumptions, months, runs);

  const extraHours = assumptions.hoursPerWeek * months;
  const skills = clamp(Math.round(extraHours / 2), 0, 100);
  const effort = clamp(extraHours / 3, 0, 100);
  const annualExpenses = assumptions.monthlyExpenses * 12;
  const moneyScore =
    annualExpenses > 0
      ? clamp(bands.p50 / (annualExpenses * Math.max(1, months / 12)), 0, 1) * 100
      : bands.p50 > 0
        ? 100
        : 0;
  const goalProgress = clamp(Math.round(effort * 0.6 + moneyScore * 0.4), 0, 100);
  const runwayMonths =
    assumptions.monthlyExpenses > 0
      ? Math.max(0, bands.p50 / assumptions.monthlyExpenses)
      : bands.p50 > 0
        ? 99
        : 0;

  const projection: PathProjection = {
    ...bands,
    money: bands.p50,
    moneyLow: bands.p10,
    moneyHigh: bands.p90,
    runwayMonths,
    freeTime: baselineFreeHoursPerWeek - assumptions.hoursPerWeek,
    risk: clamp(assumptions.risk, 0, 100),
    skills,
    goalProgress,
  };

  projectionCache.set(key, projection);
  if (projectionCache.size > CACHE_LIMIT) {
    const oldest = projectionCache.keys().next().value;
    if (oldest !== undefined) projectionCache.delete(oldest);
  }

  return projection;
}

/** A pinned future stores the median outcome it was saved at. */
export function metricsOf(projection: PathProjection): SavedFuture["metrics"] {
  return {
    money: Math.round(projection.money),
    freeTime: Math.round(projection.freeTime * 10) / 10,
    risk: Math.round(projection.risk),
    skills: projection.skills,
    goalProgress: projection.goalProgress,
  };
}

function trim(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

function formatWeeklyHours(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded < 0) return `−${Math.abs(rounded)} hrs/wk`;
  return `${trim(rounded)} hrs/wk`;
}

export interface CompareRow {
  key: string;
  label: string;
  hint: string;
  extract: (projection: PathProjection) => number;
  format: (value: number) => string;
  higherIsBetter: boolean;
}

/** Display order and formatting for the comparison surface. */
export const COMPARE_ROWS: CompareRow[] = [
  {
    key: "money",
    label: "Money at horizon",
    hint: "median · higher",
    extract: (p) => p.money,
    format: formatINRCompact,
    higherIsBetter: true,
  },
  {
    key: "moneyLow",
    label: "Downside (P10)",
    hint: "1 in 10 runs below",
    extract: (p) => p.moneyLow,
    format: formatINRCompact,
    higherIsBetter: true,
  },
  {
    key: "moneyHigh",
    label: "Upside (P90)",
    hint: "1 in 10 runs above",
    extract: (p) => p.moneyHigh,
    format: formatINRCompact,
    higherIsBetter: true,
  },
  {
    key: "surplus",
    label: "Monthly surplus",
    hint: "higher",
    extract: (p) => p.monthlySurplus,
    format: formatINRCompact,
    higherIsBetter: true,
  },
  {
    key: "runway",
    label: "Runway",
    hint: "months of costs",
    extract: (p) => p.runwayMonths,
    format: (v) => (v >= 99 ? "covered" : `${trim(v)} mo`),
    higherIsBetter: true,
  },
  {
    key: "freeTime",
    label: "Free time",
    hint: "higher",
    extract: (p) => p.freeTime,
    format: formatWeeklyHours,
    higherIsBetter: true,
  },
  {
    key: "risk",
    label: "Downside risk",
    hint: "lower",
    extract: (p) => p.risk,
    format: (v) => `${Math.round(v)}/100`,
    higherIsBetter: false,
  },
  {
    key: "skills",
    label: "Skill built",
    hint: "higher",
    extract: (p) => p.skills,
    format: (v) => `${Math.round(v)}/100`,
    higherIsBetter: true,
  },
  {
    key: "goal",
    label: "Goal momentum",
    hint: "higher",
    extract: (p) => p.goalProgress,
    format: (v) => `${Math.round(v)}%`,
    higherIsBetter: true,
  },
];

export interface AssumptionBounds {
  startCapital: { min: number; max: number; step: number };
  monthlyIncome: { min: number; max: number; step: number };
  monthlyExpenses: { min: number; max: number; step: number };
  monthlyInvest: { min: number; max: number; step: number };
  annualReturn: { min: number; max: number; step: number };
  hoursPerWeek: { min: number; max: number; step: number };
  risk: { min: number; max: number; step: number };
}

/** Slider ranges grown from the person's own numbers, so defaults sit mid-track. */
export function assumptionBounds(profile: Profile): AssumptionBounds {
  return {
    startCapital: { min: 0, max: Math.max(profile.savings * 3, 100_000), step: 5_000 },
    monthlyIncome: { min: 0, max: Math.max(profile.monthlyIncome * 3, 60_000), step: 1_000 },
    monthlyExpenses: { min: 0, max: Math.max(profile.monthlyExpenses * 3, 40_000), step: 500 },
    monthlyInvest: { min: 0, max: Math.max(profile.monthlyIncome, 30_000), step: 500 },
    annualReturn: { min: 0, max: 20, step: 0.5 },
    hoursPerWeek: { min: 0, max: 60, step: 1 },
    risk: { min: 0, max: 100, step: 5 },
  };
}

/** Baseline free hours from the profile, per week. */
export function baselineFreeHours(profile: Profile): number {
  return profile.freeHoursPerDay * 7;
}
