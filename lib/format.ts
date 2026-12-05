const inrFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

function trimNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/0+$/, "").replace(/\.$/, "");
}

/** Full Indian-grouped rupee amount: ₹30,000 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? "−" : "";
  return `${sign}₹${inrFormatter.format(Math.abs(Math.round(safe)))}`;
}

/** Compact Indian rupee amount: ₹30,000 · ₹1.5L · ₹2.4Cr */
export function formatINRCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? "−" : "";
  if (abs >= 1e7) return `${sign}₹${trimNumber(abs / 1e7)}Cr`;
  if (abs >= 1e5) return `${sign}₹${trimNumber(abs / 1e5)}L`;
  return `${sign}₹${inrFormatter.format(Math.round(abs))}`;
}

/** For sliders and inputs: 1.2L / 45k style short labels. */
export function formatINRShort(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1e7) return `₹${trimNumber(amount / 1e7)}Cr`;
  if (abs >= 1e5) return `₹${trimNumber(amount / 1e5)}L`;
  if (abs >= 1e3) return `₹${trimNumber(amount / 1e3)}k`;
  return `₹${Math.round(amount)}`;
}

export function formatHours(hours: number): string {
  const safe = Math.max(0, hours);
  if (Number.isInteger(safe)) return `${safe} hr${safe === 1 ? "" : "s"}`;
  return `${trimNumber(safe)} hrs`;
}

export function formatHoursPerDay(hours: number): string {
  return `${trimNumber(hours)} ${hours === 1 ? "hr" : "hrs"}/day`;
}

/** Parse "1.5L", "30,000", "₹2.4Cr", "45k" into a number. */
export function parseMoneyInput(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, "").toLowerCase();
  if (!cleaned) return 0;
  const match = cleaned.match(/^(\d*\.?\d+)(l|cr|k|m)?$/);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return null;
  const unit = match[2];
  const multiplier =
    unit === "l" ? 1e5 : unit === "cr" ? 1e7 : unit === "k" ? 1e3 : unit === "m" ? 1e6 : 1;
  return Math.round(value * multiplier);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatMonthYear(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "L/";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function timeGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return "Still awake";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

export function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
