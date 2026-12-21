"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Search,
} from "lucide-react";
import { useApp } from "@/lib/app-context";
import { Logo } from "@/components/Logo";
import { Avatar } from "@/components/Avatar";
import { MiniTrail } from "@/components/trail/MiniTrail";
import { Tile, type TileTone } from "@/components/ui/Tile";
import { Sticker, type StickerName } from "@/components/ui/Sticker";
import { PinMark, YouAreHere } from "@/components/ui/YouAreHere";
import {
  formatDate,
  formatHoursPerDay,
  formatINRCompact,
  formatMonthYear,
  timeGreeting,
} from "@/lib/format";
import { futureHref } from "@/lib/site";
import type { ModuleKey } from "@/lib/types";

const MODULE_TILES: Array<{
  key: ModuleKey;
  title: string;
  description: string;
  tone: TileTone;
  sticker: StickerName;
  accent: string;
  span: string;
  arrow: string;
  notch?: "tr" | "tl" | "br" | "bl";
}> = [
  {
    key: "alternate",
    title: "Alternate Futures",
    description: "Fork your life. Walk each version before you choose.",
    tone: "rust",
    sticker: "trail",
    accent: "#a3231f",
    span: "col-span-2 lg:col-span-5",
    arrow: "bg-surface/15 text-surface",
    notch: "tr",
  },
  {
    key: "financial",
    title: "Financial Future",
    description: "The space between your best and worst outcome, in rupees.",
    tone: "olive",
    sticker: "wallet",
    accent: "#c9962b",
    span: "col-span-1 lg:col-span-4",
    arrow: "bg-surface/15 text-surface",
  },
  {
    key: "career",
    title: "Career Paths",
    description: "Compare roles at one, three and five years.",
    tone: "mustard",
    sticker: "briefcase",
    accent: "#9a4f2a",
    span: "col-span-1 lg:col-span-3",
    arrow: "bg-ink/10 text-ink",
  },
  {
    key: "timeMachine",
    title: "Time Machine",
    description: "See where your hours actually land.",
    tone: "sand",
    sticker: "clock",
    accent: "#6b7a2e",
    span: "col-span-1 lg:col-span-3",
    arrow: "bg-ink/10 text-ink",
  },
  {
    key: "goals",
    title: "Goals",
    description: "Turn one ambition into milestones you can actually hit.",
    tone: "surface",
    sticker: "cap",
    accent: "#a3231f",
    span: "col-span-1 lg:col-span-4",
    arrow: "bg-ink/[0.06] text-ink",
  },
  {
    key: "butterfly",
    title: "Butterfly Effect",
    description: "One decision, rippling through money, time and skills.",
    tone: "brick",
    sticker: "butterfly",
    accent: "#c9962b",
    span: "col-span-2 lg:col-span-5",
    arrow: "bg-surface/15 text-surface",
    notch: "bl",
  },
];

const QUICK_STARTS = [
  { label: "Start a business?", q: "What if I start a business this year?" },
  { label: "Study abroad?", q: "What if I study abroad next year?" },
  { label: "Save vs invest?", q: "What if I save ₹8,000 a month instead of investing it?" },
  { label: "Change career?", q: "What if I change careers into design?" },
];

const BADGE_TONES = [
  "bg-olive text-surface",
  "bg-rust text-surface",
  "bg-mustard text-ink",
];

const RISE = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0 },
};

function horizonLabel(months: number): string {
  if (months % 12 === 0 && months >= 12) return `${months / 12}-year horizon`;
  return `${months}-month horizon`;
}

export default function HomePage() {
  const { profile, decisions, editions } = useApp();
  // Read the clock after mount so server and browser markup agree.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  if (!profile) return null;

  const firstName = profile.name.trim().split(/\s+/)[0] || "Explorer";
  const today = now
    ? now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })
    : "";
  const sorted = [...decisions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const latest = sorted[0];
  const recent = sorted.slice(0, 3);
  const latestEdition = editions[0];
  const surplus = Math.max(0, profile.monthlyIncome - profile.monthlyExpenses);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div className="lg:hidden">
          <Logo />
        </div>
        <p className="eyebrow hidden lg:block">Home</p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("lifeos:command"))}
            className="hidden min-h-[44px] items-center gap-2 rounded-full border border-ink/12 bg-surface px-3.5 text-[11.5px] font-medium text-ink-soft shadow-[0_2px_8px_rgba(43,29,23,0.06)] transition hover:border-ink/25 hover:text-ink sm:inline-flex"
          >
            <Search size={14} />
            Ask &ldquo;what if…&rdquo;
            <kbd className="ml-1 rounded-md border border-ink/12 bg-cream px-1.5 py-0.5 font-sans text-[9.5px] text-ink-soft">
              ⌘K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("lifeos:command"))}
            aria-label="Open command bar"
            className="grid h-11 w-11 place-items-center rounded-full border border-ink/12 bg-surface text-ink-soft sm:hidden"
          >
            <Search size={18} />
          </button>
          <Link href="/profile" aria-label="Open profile" className="min-h-[44px] min-w-[44px]">
            <Avatar name={profile.name} size={40} />
          </Link>
        </div>
      </header>

      <motion.section
        variants={RISE}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="pt-3 lg:pt-1"
      >
        <p className="text-[11.5px] font-medium text-ink-soft">
          {now ? `${timeGreeting(now)}, ${firstName}` : `Hello, ${firstName}`}
          {today ? ` · ${today}` : null}
        </p>
        <h1 className="display mt-2 max-w-[14ch] text-[42px] text-ink sm:text-[54px] lg:text-[62px]">
          Your future is{" "}
          <span className="display-em text-rust">unwritten.</span>
        </h1>
        <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-ink-soft">
          Every decision forks the trail. Walk a few versions of the next one before you choose.
        </p>
      </motion.section>

      {/* Continue + current reality */}
      <motion.section
        variants={RISE}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        className="grid gap-3 lg:grid-cols-12"
      >
        <Tile
          tone="sand"
          notch="bl"
          className="relative flex min-h-[320px] flex-col overflow-hidden p-5 sm:p-6 lg:col-span-8"
        >
          <div className="flex items-center justify-between">
            <p className="eyebrow">Continue where you left off</p>
            <YouAreHere label={false} size={19} />
          </div>

          {latest ? (
            <div className="mt-3 flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-surface/75 px-3 py-1 text-[10.5px] font-semibold text-ink-soft">
                    {horizonLabel(latest.horizonMonths)}
                  </span>
                  <span className="rounded-full bg-surface/75 px-3 py-1 text-[10.5px] font-semibold text-ink-soft">
                    {latest.pathCount} paths
                  </span>
                </div>
                <h2 className="display mt-3 max-w-[17ch] text-[28px] leading-[1.02] text-ink sm:text-[34px]">
                  {latest.title}
                </h2>
                <p className="mt-2 line-clamp-2 max-w-[38ch] text-[12px] leading-relaxed text-ink-soft">
                  &ldquo;{latest.question}&rdquo;
                </p>
                <Link href={futureHref(latest.id)} className="pill pill-primary mt-4">
                  Pick up the trail <ArrowRight size={15} />
                </Link>
              </div>
              <div className="h-[150px] w-full shrink-0 sm:h-[180px] sm:w-[44%]">
                <MiniTrail />
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center py-6">
              <h2 className="display max-w-[18ch] text-[28px] text-ink">
                Your trail map is empty.
              </h2>
              <p className="mt-2 max-w-[34ch] text-[12.5px] leading-relaxed text-ink-soft">
                What&apos;s the first decision on your mind? One sentence is enough to start.
              </p>
              <Link href="/futures/new" className="pill pill-rust mt-4 self-start">
                Start a decision <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </Tile>

        <Tile tone="olive" notch="tr" className="flex flex-col p-5 lg:col-span-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-surface/90">
                <PinMark size={11} /> Current reality
              </p>
              <p className="display mt-2 text-[23px] leading-tight text-surface">
                {profile.name}
              </p>
              <p className="mt-0.5 text-[11px] text-surface/90">
                {profile.status === "student" ? "Student" : "Employed"} · INR
              </p>
            </div>
            <Link
              href="/profile"
              aria-label="Edit your baseline"
              className="grid h-10 w-10 place-items-center rounded-full bg-surface/15 text-surface transition hover:bg-surface/25"
            >
              <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-1.5">
            <RealityStat label="Savings" value={formatINRCompact(profile.savings)} />
            <RealityStat label="Free time" value={formatHoursPerDay(profile.freeHoursPerDay)} />
            <RealityStat label="Surplus" value={formatINRCompact(surplus)} />
          </div>

          <p className="mt-auto line-clamp-2 border-t border-surface/20 pt-3 text-[11px] leading-relaxed text-surface/95">
            <span className="text-surface/80">Walking toward: </span>
            {profile.goal || "still figuring it out"}
          </p>
        </Tile>
      </motion.section>

      {/* Modules */}
      <motion.section
        variants={RISE}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="eyebrow">The trail map</h2>
          <span className="text-[10.5px] font-medium text-ink-soft">Six ways to look ahead</span>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-12">
          {MODULE_TILES.map((module) => (
            <Link
              key={module.key}
              href={`/futures/new?module=${module.key}`}
              className={`group relative flex min-h-[168px] flex-col overflow-hidden rounded-[30px] p-4 shadow-[0_2px_8px_rgba(43,29,23,0.10)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgba(43,29,23,0.5)] sm:p-5 ${module.span} ${
                module.tone === "rust"
                  ? "bg-rust text-surface"
                  : module.tone === "brick"
                    ? "bg-brick text-surface"
                    : module.tone === "olive"
                      ? "bg-olive text-surface"
                      : module.tone === "mustard"
                        ? "bg-mustard text-ink"
                        : module.tone === "sand"
                          ? "bg-sand text-ink"
                          : "border border-ink/8 bg-surface text-ink"
              }`}
            >
              {module.notch ? (
                <span
                  aria-hidden
                  className={`tile-notch ${
                    module.notch === "tr" ? "-right-3 -top-3" : "-bottom-3 -left-3"
                  }`}
                />
              ) : null}

              <div className="flex items-start justify-between">
                <Sticker name={module.sticker} size={46} accent={module.accent} />
                <span
                  className={`grid h-9 w-9 place-items-center rounded-full transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${module.arrow}`}
                >
                  <ArrowUpRight size={17} />
                </span>
              </div>

              <div className="mt-auto pt-6">
                <h3 className="font-display text-[18px] font-bold leading-tight sm:text-[19px]">
                  {module.title}
                </h3>
                <p className="mt-1 max-w-[30ch] text-[11px] leading-relaxed opacity-90">
                  {module.description}
                </p>
              </div>

              {module.key === "alternate" ? (
                <svg
                  viewBox="0 0 140 70"
                  className="pointer-events-none absolute -bottom-1 right-0 h-[74px] w-[132px] opacity-30"
                  aria-hidden
                >
                  <path
                    d="M4 66C34 58 44 36 68 30S108 18 126 4"
                    stroke="#fbf6ec"
                    strokeWidth="9"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M68 30C64 18 56 12 46 6M68 30c10-6 20-8 30-14"
                    stroke="#fbf6ec"
                    strokeWidth="5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              ) : null}
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Quick starts */}
      <motion.section
        variants={RISE}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="eyebrow">Quick start</h2>
          <span className="text-[10.5px] text-ink-soft">One tap to a fork</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap">
          {QUICK_STARTS.map((start) => (
            <Link
              key={start.label}
              href={`/futures/new?q=${encodeURIComponent(start.q)}`}
              className="chip shrink-0 bg-surface/80"
            >
              {start.label}
              <ArrowUpRight size={12} aria-hidden />
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Recent + diary */}
      <motion.section
        variants={RISE}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.5, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid gap-3 lg:grid-cols-5"
      >
        <Tile tone="surface" notch="tr" className="p-5 lg:col-span-3">
          <div className="flex items-baseline justify-between">
            <h2 className="eyebrow">Recent simulations</h2>
            <Link
              href="/futures"
              className="text-[11px] font-semibold text-ink-soft transition hover:text-ink"
            >
              View all
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="mt-4 rounded-[22px] border border-dashed border-ink/15 px-4 py-7 text-center">
              <p className="text-[13px] font-medium text-ink">Nothing walked yet</p>
              <p className="mx-auto mt-1 max-w-[32ch] text-[11.5px] leading-relaxed text-ink-soft">
                Your first comparison will appear here, with the numbers and the assumptions
                behind them.
              </p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-ink/8">
              {recent.map((decision, index) => (
                <li key={decision.id}>
                  <Link
                    href={futureHref(decision.id)}
                    className="flex min-h-[62px] items-center gap-3 py-3 transition-colors hover:text-rust"
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-[12px] font-display text-[13px] font-bold ${
                        BADGE_TONES[index % BADGE_TONES.length]
                      }`}
                    >
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-[14px] font-semibold text-ink">
                        {decision.title}
                      </span>
                      <span className="mt-0.5 block text-[10.5px] text-ink-soft">
                        {horizonLabel(decision.horizonMonths)} · {decision.pathCount} paths ·{" "}
                        {formatDate(decision.createdAt)}
                      </span>
                    </span>
                    <ChevronRight size={15} className="shrink-0 text-ink/30" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Tile>

        <Link
          href={latestEdition ? `/diary?edition=${latestEdition.id}` : "/diary"}
          className="group lg:col-span-2"
        >
          <Tile tone="cream" className="flex h-full items-stretch gap-4 p-4 transition-colors group-hover:bg-surface">
            <div
              className="paper relative w-[96px] shrink-0 rounded-[12px] px-3 pb-3 pt-3"
              style={{ transform: "rotate(-2.2deg)", aspectRatio: "3 / 4" }}
            >
              <p className="paper-serif text-[6.5px] uppercase tracking-[0.16em] text-[#6b5c47]">
                Life/OS
              </p>
              <p className="paper-serif mt-4 text-[24px] leading-[0.95] text-[#1d1710]">
                Vol.
                <br />
                01
              </p>
              <div className="mt-2 h-px w-full bg-[#1d1710]/20" />
              <p className="serif mt-2 text-[10px] italic leading-snug text-[#4a3b2b]">
                The month in moments.
              </p>
              <p className="mt-3 text-[6px] uppercase tracking-[0.14em] text-[#7a6a52]">
                {latestEdition
                  ? formatMonthYear(`${latestEdition.month}-01T12:00:00`)
                  : formatMonthYear(new Date().toISOString())}
              </p>
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
              <div>
                <p className="eyebrow">Diary</p>
                <h3 className="display mt-1.5 text-[19px] leading-tight text-ink">
                  A private magazine of what actually happens.
                </h3>
                <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-ink-soft">
                  {latestEdition
                    ? "Your latest edition is ready to read, one spread at a time."
                    : "Photos, small detours and the decisions behind them, assembled into a monthly edition."}
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-rust">
                {latestEdition ? "Read the edition" : "Open the diary"}
                <ArrowUpRight size={13} />
              </span>
            </div>
          </Tile>
        </Link>
      </motion.section>

      <footer className="border-t border-ink/8 pt-4 text-[10.5px] leading-relaxed text-ink-soft">
        Illustrative scenarios, not actual predictions. Built for thinking, not certainty.
      </footer>
    </div>
  );
}

function RealityStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[15px] bg-surface/12 px-2 py-2">
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-surface/85">
        {label}
      </p>
      <p className="mt-1 font-display text-[14px] font-bold leading-tight text-surface tnum">
        {value}
      </p>
    </div>
  );
}
