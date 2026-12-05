import type { ModuleKey, PathAssumptions, Profile } from "./types";

export type TemplateKey = "startup" | "invest" | "study" | "freelance" | "move" | "career" | "blank";

/** Path A olive, path B rust, path C mustard — always paired with a letter. */
export const PATH_COLORS = ["#6b7a2e", "#b5532b", "#c9962b"];

export interface TemplatePathSeed {
  name: string;
  description: string;
  assumptions: PathAssumptions;
}

export interface DecisionTemplate {
  key: TemplateKey;
  label: string;
  title: string;
  question: string;
  module: ModuleKey;
  horizonMonths: number;
  blurb: string;
  paths: (profile: Profile) => TemplatePathSeed[];
}

function round(value: number, step = 500): number {
  return Math.max(0, Math.round(value / step) * step);
}

function surplusOf(profile: Profile): number {
  return Math.max(0, profile.monthlyIncome - profile.monthlyExpenses);
}

function base(profile: Profile, patch: Partial<PathAssumptions> = {}): PathAssumptions {
  return {
    startCapital: profile.savings,
    monthlyIncome: profile.monthlyIncome,
    monthlyExpenses: profile.monthlyExpenses,
    monthlyInvest: round(surplusOf(profile) * 0.6),
    annualReturn: 7,
    hoursPerWeek: 0,
    risk: 30,
    ...patch,
  };
}

export const TEMPLATES: DecisionTemplate[] = [
  {
    key: "startup",
    label: "Quit & build",
    title: "Leave the job and build",
    question: "What happens if I leave my job and work on my own idea full-time?",
    module: "alternate",
    horizonMonths: 12,
    blurb: "Salary out, upside in. See how long savings last while the thing gets built.",
    paths: (profile) => [
      {
        name: "Keep the job, build at night",
        description: "Salary stays, the idea gets evenings and weekends.",
        assumptions: base(profile, {
          monthlyInvest: round(surplusOf(profile) * 0.4),
          hoursPerWeek: 14,
          risk: 35,
        }),
      },
      {
        name: "Quit and build full-time",
        description: "No salary. Savings cover costs while you ship.",
        assumptions: base(profile, {
          monthlyIncome: 0,
          monthlyExpenses: round(profile.monthlyExpenses * 0.85),
          monthlyInvest: 0,
          hoursPerWeek: 45,
          risk: 82,
        }),
      },
      {
        name: "Half-time transition",
        description: "Part-time work, most of the week on the idea.",
        assumptions: base(profile, {
          monthlyIncome: round(profile.monthlyIncome * 0.5),
          monthlyExpenses: round(profile.monthlyExpenses * 0.95),
          monthlyInvest: round(surplusOf(profile) * 0.2),
          hoursPerWeek: 30,
          risk: 58,
        }),
      },
    ],
  },
  {
    key: "invest",
    label: "Save vs invest",
    title: "Save vs invest the surplus",
    question: "What happens if I invest my monthly surplus instead of leaving it in savings?",
    module: "financial",
    horizonMonths: 60,
    blurb: "Same money, different homes. Returns are expected, not promised.",
    paths: (profile) => [
      {
        name: "Savings account",
        description: "Everything stays liquid at the cash rate.",
        assumptions: base(profile, {
          monthlyInvest: 0,
          annualReturn: 4,
          hoursPerWeek: 0,
          risk: 15,
        }),
      },
      {
        name: "Index SIP",
        description: "A monthly SIP into a broad index fund.",
        assumptions: base(profile, {
          monthlyInvest: round(Math.max(surplusOf(profile) * 0.8, 5000)),
          annualReturn: 12,
          hoursPerWeek: 1,
          risk: 40,
        }),
      },
      {
        name: "Aggressive mix",
        description: "Higher expected return, wider swings.",
        assumptions: base(profile, {
          monthlyInvest: round(Math.max(surplusOf(profile) * 0.8, 5000)),
          annualReturn: 16,
          hoursPerWeek: 2,
          risk: 70,
        }),
      },
    ],
  },
  {
    key: "study",
    label: "Study / upskill",
    title: "Go back to studying",
    question: "What happens if I put a year into studying instead of earning?",
    module: "goals",
    horizonMonths: 24,
    blurb: "Tuition, lost income and the skill you walk out with.",
    paths: (profile) => [
      {
        name: "Self-study at night",
        description: "No fees, slower pace, salary intact.",
        assumptions: base(profile, {
          monthlyInvest: round(surplusOf(profile) * 0.5),
          hoursPerWeek: 12,
          risk: 35,
        }),
      },
      {
        name: "Part-time course",
        description: "Fees every month, evenings in class.",
        assumptions: base(profile, {
          monthlyExpenses: round(profile.monthlyExpenses * 1.15),
          monthlyInvest: round(surplusOf(profile) * 0.3),
          hoursPerWeek: 20,
          risk: 45,
        }),
      },
      {
        name: "Full-time master's",
        description: "No income, full fees, full attention.",
        assumptions: base(profile, {
          monthlyIncome: 0,
          monthlyExpenses: round(profile.monthlyExpenses * 1.3),
          monthlyInvest: 0,
          hoursPerWeek: 45,
          risk: 68,
        }),
      },
    ],
  },
  {
    key: "freelance",
    label: "Go freelance",
    title: "Leave the salary for clients",
    question: "What happens if I freelance full-time instead of staying employed?",
    module: "alternate",
    horizonMonths: 12,
    blurb: "Client income is lumpy. Test how much slack you need.",
    paths: (profile) => [
      {
        name: "Job plus side clients",
        description: "Salary plus one or two clients on the side.",
        assumptions: base(profile, {
          monthlyIncome: round(profile.monthlyIncome * 1.15),
          hoursPerWeek: 15,
          risk: 40,
        }),
      },
      {
        name: "Full-time freelance",
        description: "All income from clients, no safety net.",
        assumptions: base(profile, {
          monthlyIncome: round(profile.monthlyIncome * 0.7),
          monthlyExpenses: round(profile.monthlyExpenses * 0.95),
          monthlyInvest: round(surplusOf(profile) * 0.3),
          hoursPerWeek: 40,
          risk: 72,
        }),
      },
      {
        name: "Small agency",
        description: "Hire help, take on bigger contracts.",
        assumptions: base(profile, {
          monthlyIncome: round(profile.monthlyIncome * 0.9),
          monthlyExpenses: round(profile.monthlyExpenses * 1.2),
          hoursPerWeek: 50,
          risk: 78,
        }),
      },
    ],
  },
  {
    key: "move",
    label: "Move cities",
    title: "Move to another city",
    question: "What happens if I move to a bigger city for better work?",
    module: "butterfly",
    horizonMonths: 24,
    blurb: "Rent up, income up, everything unfamiliar.",
    paths: (profile) => [
      {
        name: "Stay where I am",
        description: "Same city, same costs, same network.",
        assumptions: base(profile, { hoursPerWeek: 0, risk: 30 }),
      },
      {
        name: "Move and rent",
        description: "Higher rent, higher pay, new network.",
        assumptions: base(profile, {
          monthlyIncome: round(profile.monthlyIncome * 1.15),
          monthlyExpenses: round(profile.monthlyExpenses * 1.35),
          monthlyInvest: round(surplusOf(profile) * 0.5),
          hoursPerWeek: 8,
          risk: 60,
        }),
      },
    ],
  },
  {
    key: "career",
    label: "Switch careers",
    title: "Switch to a different field",
    question: "What happens if I switch careers instead of staying on this track?",
    module: "career",
    horizonMonths: 36,
    blurb: "A pay cut now, a different ceiling later.",
    paths: (profile) => [
      {
        name: "Stay in the current role",
        description: "Same field, steady increments.",
        assumptions: base(profile, { risk: 30 }),
      },
      {
        name: "Adjacent role",
        description: "Same field, different job. Short ramp-up.",
        assumptions: base(profile, {
          monthlyIncome: round(profile.monthlyIncome * 1.2),
          hoursPerWeek: 12,
          risk: 45,
        }),
      },
      {
        name: "Full pivot",
        description: "New field from the bottom, retraining on the way.",
        assumptions: base(profile, {
          monthlyIncome: round(profile.monthlyIncome * 0.75),
          monthlyInvest: round(surplusOf(profile) * 0.3),
          hoursPerWeek: 30,
          risk: 72,
        }),
      },
    ],
  },
  {
    key: "blank",
    label: "From scratch",
    title: "Untitled decision",
    question: "",
    module: "alternate",
    horizonMonths: 12,
    blurb: "Two paths from your current numbers. Name them yourself.",
    paths: (profile) => [
      {
        name: "Stay the course",
        description: "What you're already doing.",
        assumptions: base(profile, { hoursPerWeek: 0, risk: 30 }),
      },
      {
        name: "Try something new",
        description: "Your alternative, with a few hours a week committed.",
        assumptions: base(profile, {
          monthlyInvest: round(surplusOf(profile) * 0.5),
          hoursPerWeek: 10,
          risk: 55,
        }),
      },
    ],
  },
];

export function findTemplate(key: TemplateKey): DecisionTemplate {
  return TEMPLATES.find((template) => template.key === key) ?? TEMPLATES[TEMPLATES.length - 1];
}

export function templateForModule(module: ModuleKey | null): TemplateKey {
  switch (module) {
    case "alternate":
      return "startup";
    case "financial":
      return "invest";
    case "career":
      return "career";
    case "goals":
      return "study";
    case "butterfly":
      return "move";
    default:
      return "blank";
  }
}
