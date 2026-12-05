/**
 * LIFE/OS domain model.
 * Mirrors supabase/schema.sql. Numbers in the simulator are always model
 * outputs — never values invented by a language model.
 */

export type Status = "student" | "employed";
export type PriorityKey = "money" | "growth" | "freedom" | "stability" | "health";
export type Currency = "INR";

export const PRIORITY_KEYS: PriorityKey[] = ["money", "growth", "freedom", "stability", "health"];

export const PRIORITY_LABELS: Record<PriorityKey, string> = {
  money: "Money",
  growth: "Growth",
  freedom: "Freedom",
  stability: "Stability",
  health: "Health",
};

export interface Profile {
  id: string;
  name: string;
  email: string | null;
  status: Status;
  savings: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  freeHoursPerDay: number;
  skills: string[];
  interests: string[];
  goal: string;
  /** Ordered, most important first. */
  priorities: PriorityKey[];
  currency: Currency;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ModuleKey =
  | "alternate"
  | "financial"
  | "career"
  | "timeMachine"
  | "goals"
  | "butterfly";

export interface ModuleMeta {
  key: ModuleKey;
  name: string;
  short: string;
  description: string;
  accent: "mint" | "violet";
}

export const MODULES: ModuleMeta[] = [
  {
    key: "alternate",
    name: "Alternate Futures",
    short: "Alternate Futures",
    description: "Test any decision against two or three possible paths.",
    accent: "mint",
  },
  {
    key: "financial",
    name: "Financial Future",
    short: "Financial Future",
    description: "Savings, spending and investing under best, expected and worst bands.",
    accent: "mint",
  },
  {
    key: "career",
    name: "Career Paths",
    short: "Career Paths",
    description: "Compare roles at 1, 3 and 5 years, with the skills each one needs.",
    accent: "violet",
  },
  {
    key: "timeMachine",
    name: "Time Machine",
    short: "Time Machine",
    description: "See where your hours land across study, projects and feed scrolling.",
    accent: "violet",
  },
  {
    key: "goals",
    name: "Goals",
    short: "Goals",
    description: "Break a goal into milestones and test whether the deadline is real.",
    accent: "mint",
  },
  {
    key: "butterfly",
    name: "Butterfly Effect",
    short: "Butterfly Effect",
    description: "Trace one decision's ripple across money, time, skills and risk.",
    accent: "violet",
  },
];

export type DecisionStatus = "draft" | "running" | "complete";

export interface Decision {
  id: string;
  profileId: string;
  module: ModuleKey;
  title: string;
  question: string;
  horizonMonths: number;
  pathCount: number;
  status: DecisionStatus;
  isDemo: boolean;
  createdAt: string;
}

/**
 * The handful of numbers a path is made of. Every result on screen is a
 * projection of these — nothing else feeds the comparison.
 */
export interface PathAssumptions {
  /** Money available at month zero, in ₹. */
  startCapital: number;
  /** Take-home income each month on this path. */
  monthlyIncome: number;
  /** Fixed costs each month on this path. */
  monthlyExpenses: number;
  /** Part of the monthly surplus routed to investments. */
  monthlyInvest: number;
  /** Expected nominal annual return on the invested part, in %. */
  annualReturn: number;
  /** Extra hours per week this path demands beyond your baseline. */
  hoursPerWeek: number;
  /** Subjective downside exposure, 0–100. */
  risk: number;
}

export interface Path {
  id: string;
  decisionId: string;
  name: string;
  description: string;
  color: string;
  assumptions: PathAssumptions;
  isDemo: boolean;
  createdAt: string;
}

/** One month of a simulated band, in ₹. */
export interface MonthBand {
  month: number;
  p10: number;
  p50: number;
  p90: number;
}

/** How widely a path's runs are allowed to swing, derived from its risk. */
export interface VolatilityProfile {
  /** Std dev of the annual market return, as a fraction (0.12 = 12%). */
  marketAnnual: number;
  /** Std dev of monthly income, as a fraction. */
  incomeMonthly: number;
  /** Std dev of monthly expenses, as a fraction. */
  expenseMonthly: number;
  /** Chance a run hits an income setback at some point. */
  setbackChance: number;
}

/** Raw Monte Carlo output for one path before its derived metrics are layered on. */
export interface PathBands {
  runs: number;
  horizonMonths: number;
  /** Terminal balance, ₹. */
  p10: number;
  p50: number;
  p90: number;
  /** Cash and investments at the horizon on the no-shock run. */
  cash: number;
  invested: number;
  monthlySurplus: number;
  volatility: VolatilityProfile;
  series: MonthBand[];
}

/** Monte Carlo outcome for one path: `runs` seeded simulations, with P10/P50/P90. */
export interface PathProjection extends PathBands {
  /** Median balance at the horizon (P50). */
  money: number;
  /** P10 balance at the horizon. */
  moneyLow: number;
  /** P90 balance at the horizon. */
  moneyHigh: number;
  runwayMonths: number;
  /** Hours a week left over after this path's extra hours. */
  freeTime: number;
  risk: number;
  skills: number;
  goalProgress: number;
}

export interface TreeNode {
  id: string;
  decisionId: string;
  parentId: string | null;
  label: string;
  kind: "root" | "decision" | "branch" | "future";
  assumptions: Record<string, number>;
  position: { x: number; y: number };
}

export interface SimulationRun {
  id: string;
  pathId: string;
  decisionId: string;
  runs: number;
  horizonMonths: number;
  p10: number;
  p50: number;
  p90: number;
  series: Array<{ month: number; p10: number; p50: number; p90: number }>;
  assumptions: Record<string, number>;
  engine: "python" | "typescript";
  createdAt: string;
}

export interface Goal {
  id: string;
  profileId: string;
  title: string;
  targetDate: string;
  weeklyHours: number;
  budget: number;
  feasibility: "realistic" | "stretch" | "unrealistic" | "unknown";
  createdAt: string;
}

export interface Milestone {
  id: string;
  goalId: string;
  title: string;
  weeks: number;
  weeklyHours: number;
  budget: number;
  order: number;
  status: "planned" | "active" | "done";
}

export interface SavedFuture {
  id: string;
  profileId: string;
  decisionId: string;
  pathId: string;
  name: string;
  metrics: {
    money: number;
    freeTime: number;
    risk: number;
    skills: number;
    goalProgress: number;
  };
  horizonMonths: number;
  createdAt: string;
}

/** What the composer hands to the store. */
export interface NewPathInput {
  name: string;
  description: string;
  color: string;
  assumptions: PathAssumptions;
}

export interface NewDecisionInput {
  module: ModuleKey;
  title: string;
  question: string;
  horizonMonths: number;
  paths: NewPathInput[];
}

export interface DiaryEntry {
  id: string;
  profileId: string;
  date: string;
  title: string;
  body: string;
  mood: string;
  location: string | null;
  mediaIds: string[];
  createdAt: string;
}

export interface DiaryPhotoInput {
  dataUrl: string;
  width: number;
  height: number;
}

export interface NewDiaryEntryInput {
  date: string;
  title: string;
  body: string;
  mood: string;
  location: string | null;
  photos: DiaryPhotoInput[];
}

export interface MediaItem {
  id: string;
  entryId: string;
  kind: "photo" | "video";
  /** Local demo mode stores a compressed data URL; Supabase mode stores an object path. */
  storagePath: string;
  width: number;
  height: number;
  durationSeconds: number | null;
  caption: string;
}

export interface Edition {
  id: string;
  profileId: string;
  month: string;
  title: string;
  theme: "noir" | "ivory" | "sage";
  coverEntryId: string | null;
  published: boolean;
  createdAt: string;
}

/** localStorage snapshot shape (local-first store). */
export interface StoreShape {
  version: 1;
  profile: Profile | null;
  decisions: Decision[];
  paths: Path[];
  savedFutures: SavedFuture[];
  diaryEntries: DiaryEntry[];
  media: MediaItem[];
  editions: Edition[];
  /** Next steps attached to a path on the decision tree. */
  treeNodes: TreeNode[];
}

/** Raw onboarding form captured before a profile exists. */
export interface OnboardingDraft {
  name: string;
  status: Status;
  savings: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  freeHoursPerDay: number;
  skills: string[];
  interests: string[];
  goal: string;
  priorities: PriorityKey[];
}
