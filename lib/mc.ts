import type { MonthBand, PathAssumptions, PathBands } from "./types";

/** Cash that isn't routed to investments grows at this annual rate. */
export const CASH_RATE = 0.035;

/** Runs per path. Inside the 1,000–5,000 band the brief asks for. */
export const DEFAULT_RUNS = 2000;
export const MIN_RUNS = 1000;
export const MAX_RUNS = 5000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Linear-interpolated percentile of an already-sorted array. */
function percentile(sorted: Float64Array, p: number): number {
  if (sorted.length === 0) return 0;
  const position = (sorted.length - 1) * p;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

/**
 * mulberry32: small, fast, seedable PRNG. Seeded so the same assumptions always
 * produce the same bands — sliders move the numbers, they don't reshuffle them.
 */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a over the rounded assumptions + horizon, so the seed is stable. */
function seedFor(assumptions: PathAssumptions, months: number, runs: number): number {
  const values = [
    assumptions.startCapital,
    assumptions.monthlyIncome,
    assumptions.monthlyExpenses,
    assumptions.monthlyInvest,
    assumptions.annualReturn,
    assumptions.hoursPerWeek,
    assumptions.risk,
    months,
    runs,
  ];
  let hash = 0x811c9dc5;
  for (const value of values) {
    hash ^= Math.round(value * 100) & 0xffffffff;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Run one path forward `runs` times, month by month.
 *
 * Each month draws three shocks around the assumptions:
 * - market return: expected monthly return + N(0, σ_market)
 * - income: multiplicative N(0, σ_income)
 * - expenses: multiplicative N(0, σ_expenses)
 *
 * The risk slider is the width dial: 0→100 maps to roughly 3%→18% a year of
 * market swing, 1.2%→4% a month of income swing, and a 5%→30% chance of a
 * setback run that cuts income 25–50% from a random month.
 *
 * Surplus not invested stays in cash at CASH_RATE; overspending goes negative
 * (borrowing), so the downside is visible instead of clamped away.
 */
export function simulatePath(
  assumptions: PathAssumptions,
  horizonMonths: number,
  runs: number = DEFAULT_RUNS
): PathBands {
  const months = Math.max(1, Math.min(120, Math.round(horizonMonths)));
  const count = Math.max(1, Math.min(MAX_RUNS, Math.round(runs)));

  const annualReturn = clamp(assumptions.annualReturn, -10, 60);
  const monthlyMean = Math.pow(1 + annualReturn / 100, 1 / 12) - 1;
  const risk = clamp(assumptions.risk, 0, 100);

  const marketAnnual = (3 + risk * 0.15) / 100;
  const marketMonthly = marketAnnual / Math.sqrt(12);
  const incomeMonthly = 0.012 + risk * 0.00028;
  const expenseMonthly = 0.008 + risk * 0.00012;
  const setbackChance = 0.05 + (risk / 100) * 0.25;

  const rng = mulberry32(seedFor(assumptions, months, count));
  /** Irwin–Hall: four uniforms, mean 0, variance 1, tails bounded at ±3σ. */
  const normal = () =>
    clamp((rng() + rng() + rng() + rng() - 2) * Math.sqrt(3), -3, 3);

  const start = Math.max(0, assumptions.startCapital);
  const baseIncome = Math.max(0, assumptions.monthlyIncome);
  const baseExpenses = Math.max(0, assumptions.monthlyExpenses);
  const targetInvest = Math.max(0, assumptions.monthlyInvest);

  const balances: Float64Array[] = [];
  for (let month = 0; month <= months; month += 1) {
    balances.push(new Float64Array(count));
  }

  for (let run = 0; run < count; run += 1) {
    const hasSetback = rng() < setbackChance;
    const setbackMonth = 1 + Math.floor(rng() * months);
    const setbackSize = 0.25 + rng() * 0.25;

    let cash = start;
    let invested = 0;
    balances[0][run] = cash;

    for (let month = 1; month <= months; month += 1) {
      invested = Math.max(0, invested * (1 + monthlyMean + normal() * marketMonthly));

      const incomeShock = Math.exp(
        normal() * incomeMonthly - (incomeMonthly * incomeMonthly) / 2
      );
      const costShock = Math.exp(
        normal() * expenseMonthly - (expenseMonthly * expenseMonthly) / 2
      );
      const setback = hasSetback && month >= setbackMonth ? 1 - setbackSize : 1;

      const surplus = baseIncome * incomeShock * setback - baseExpenses * costShock;
      const invest = Math.min(targetInvest, Math.max(surplus, 0));

      invested += invest;
      cash = cash * (1 + CASH_RATE / 12) + surplus - invest;
      balances[month][run] = cash + invested;
    }
  }

  const series: MonthBand[] = [];
  for (let month = 0; month <= months; month += 1) {
    const row = balances[month];
    row.sort();
    series.push({
      month,
      p10: percentile(row, 0.1),
      p50: percentile(row, 0.5),
      p90: percentile(row, 0.9),
    });
  }

  // No-shock run: what the path looks like if every draw lands on its mean.
  let cash = start;
  let invested = 0;
  let monthlySurplus = 0;
  for (let month = 1; month <= months; month += 1) {
    invested *= 1 + monthlyMean;
    const surplus = baseIncome - baseExpenses;
    monthlySurplus = surplus;
    const invest = Math.min(targetInvest, Math.max(surplus, 0));
    invested += invest;
    cash = cash * (1 + CASH_RATE / 12) + surplus - invest;
  }

  const last = series[series.length - 1];

  return {
    runs: count,
    horizonMonths: months,
    p10: last.p10,
    p50: last.p50,
    p90: last.p90,
    cash,
    invested,
    monthlySurplus,
    volatility: { marketAnnual, incomeMonthly, expenseMonthly, setbackChance },
    series,
  };
}
