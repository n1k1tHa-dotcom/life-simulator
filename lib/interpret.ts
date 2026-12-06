import { formatINRCompact, parseMoneyInput } from "./format";
import { TEMPLATES, type TemplateKey } from "./templates";
import type { Profile } from "./types";

export interface InterpretationOverrides {
  monthlyInvest?: number;
  hoursPerWeek?: number;
  annualReturn?: number;
}

export interface Interpretation {
  templateKey: TemplateKey;
  horizonMonths: number;
  overrides: InterpretationOverrides;
  /** Short human-readable notes about what was read. */
  notes: string[];
  matched: boolean;
}

const KEYWORDS: Record<TemplateKey, RegExp> = {
  startup: /\b(startups?|business|founder|venture|my own (idea|company|thing)|quit my job|entrepreneur)\b/i,
  invest: /\b(invest|investing|investment|sip|mutual fund|stocks?|equity|nifty|index fund|fixed deposit|fd)\b/i,
  study: /\b(study|studying|masters?|mba|course|college|university|degree|exam|upsc|gate|upskill|retrain)\b/i,
  freelance: /\b(freelanc\w*|clients?|agency|consult\w*|side (project|projects|hustle|income))\b/i,
  move: /\b(move|moving|relocat\w*|shift to|another city|new city|abroad)\b/i,
  career: /\b(job|career|switch|switching|role|promotion|salary|resign|employer)\b/i,
  blank: /(?!)/,
};

function pickTemplate(text: string): { key: TemplateKey; matched: boolean } {
  let best: { key: TemplateKey; score: number } | null = null;
  for (const template of TEMPLATES) {
    if (template.key === "blank") continue;
    const matches = text.match(new RegExp(KEYWORDS[template.key].source, "gi"));
    const score = matches?.length ?? 0;
    if (score > 0 && (!best || score > best.score)) {
      best = { key: template.key, score };
    }
  }
  return best ? { key: best.key, matched: true } : { key: "blank", matched: false };
}

function readHorizon(text: string): number | null {
  const months = text.match(/(\d{1,3})\s*(?:months?|mos?)\b/i);
  if (months) return Number(months[1]);
  const years = text.match(/(\d{1,2})\s*(?:years?|yrs?)\b/i);
  if (years) return Number(years[1]) * 12;
  if (/\bnext year\b/i.test(text)) return 12;
  return null;
}

function readMonthlyAmount(text: string): number | null {
  const patterns = [
    /(?:₹|rs\.?|inr)?\s*([\d][\d,.]*)\s*(k|l|lakh|lakhs|cr|crore)?\s*(?:rupees?)?\s*(?:a|per|\/|every|each)\s*month/i,
    /([\d][\d,.]*)\s*(k|l|lakh|lakhs|cr|crore)?\s*(?:rupees?)?\s*(?:a|per|\/)?\s*(?:month|monthly)\b.*?(?:save|invest|spend|put)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const parsed = parseMoneyInput(`${match[1]}${match[2] ?? ""}`);
      if (parsed !== null && parsed > 0) return parsed;
    }
  }
  return null;
}

function readWeeklyHours(text: string): number | null {
  const hours = text.match(/(\d{1,2}(?:\.\d)?)\s*(?:hours?|hrs?)\s*(?:a|per|\/|every|each)?\s*(day|week|wk)\b/i);
  if (!hours) return null;
  const value = Number(hours[1]);
  if (!Number.isFinite(value)) return null;
  const per = hours[2].toLowerCase();
  const weekly = per === "day" ? value * 7 : value;
  return Math.max(0, Math.min(60, Math.round(weekly * 10) / 10));
}

function titleFromText(text: string): string {
  const words = text.trim().split(/\s+/).slice(0, 6).join(" ");
  return words.length > 0 ? words.replace(/[?.!]$/, "") : "Untitled decision";
}

/**
 * Turn one sentence into structured inputs. This is the local stand-in for the
 * phase 5 language model: rules, no external calls, and every guess is shown
 * back to the person before it is used.
 */
export function interpretDecision(text: string, profile: Profile): Interpretation {
  const clean = text.trim();
  const notes: string[] = [];
  const overrides: InterpretationOverrides = {};

  if (!clean) {
    return {
      templateKey: "blank",
      horizonMonths: 12,
      overrides,
      notes: ["No sentence yet — starting from your baseline."],
      matched: false,
    };
  }

  const { key, matched } = pickTemplate(clean);
  const template = TEMPLATES.find((item) => item.key === key);

  if (matched && template) {
    notes.push(`Matched the “${template.label}” template`);
  } else {
    notes.push("No template matched — starting from your baseline numbers");
  }

  let horizonMonths = readHorizon(clean) ?? template?.horizonMonths ?? 12;
  horizonMonths = Math.max(3, Math.min(60, Math.round(horizonMonths)));
  if (readHorizon(clean)) notes.push(`Horizon read as ${horizonMonths} months`);

  const amount = readMonthlyAmount(clean);
  if (amount !== null) {
    overrides.monthlyInvest = amount;
    notes.push(`${formatINRCompact(amount)} a month goes into every path`);
  }

  const hours = readWeeklyHours(clean);
  if (hours !== null) {
    overrides.hoursPerWeek = hours;
    notes.push(`${hours} hours a week added to the new paths`);
  }

  // Weekly free time in the profile is the honest ceiling for any path.
  const ceiling = Math.max(1, profile.freeHoursPerDay * 7);
  if (overrides.hoursPerWeek !== undefined) {
    overrides.hoursPerWeek = Math.min(overrides.hoursPerWeek, Math.max(ceiling, 10));
  }

  return { templateKey: key, horizonMonths, overrides, notes, matched };
}

export function defaultTitleFor(interpretation: Interpretation, text: string): string {
  const template = TEMPLATES.find((item) => item.key === interpretation.templateKey);
  if (interpretation.matched && template) return template.title;
  return titleFromText(text);
}

