"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, Reorder, useDragControls } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/lib/app-context";
import { Logo } from "@/components/Logo";
import { Avatar } from "@/components/Avatar";
import { Tile } from "@/components/ui/Tile";
import { Sticker } from "@/components/ui/Sticker";
import { YouAreHere } from "@/components/ui/YouAreHere";
import {
  formatHours,
  formatINR,
  formatINRCompact,
  parseMoneyInput,
} from "@/lib/format";
import {
  PRIORITY_KEYS,
  PRIORITY_LABELS,
  type OnboardingDraft,
  type PriorityKey,
  type Profile,
  type Status,
} from "@/lib/types";

const TOTAL = 6;

const PRIORITY_HINTS: Record<PriorityKey, string> = {
  money: "Runway and room to save",
  growth: "Learning and momentum",
  freedom: "Time that belongs to you",
  stability: "Fewer surprises",
  health: "Energy, sleep, people",
};

const PRIORITY_TONES: Record<PriorityKey, string> = {
  money: "bg-mustard text-ink",
  growth: "bg-olive text-surface",
  freedom: "bg-rust text-surface",
  stability: "bg-sand text-ink border border-ink/10",
  health: "bg-brick text-surface",
};

const GOAL_SUGGESTIONS = [
  "Build a business before graduation",
  "Land an AI/ML role",
  "Save ₹5,00,000",
  "Study abroad",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { completeOnboarding } = useApp();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<Status>("student");
  const [savings, setSavings] = useState("30000");
  const [income, setIncome] = useState("0");
  const [expenses, setExpenses] = useState("6000");
  const [hours, setHours] = useState(3);
  const [goal, setGoal] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [priorities, setPriorities] = useState<PriorityKey[]>([...PRIORITY_KEYS]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const parsedSavings = parseMoneyInput(savings);
  const parsedIncome = parseMoneyInput(income);
  const parsedExpenses = parseMoneyInput(expenses);
  const moneyValid =
    parsedSavings !== null && parsedIncome !== null && parsedExpenses !== null;

  const canContinue = step === 2 ? moneyValid : true;

  function loadExample() {
    setName("Aarav");
    setStatus("student");
    setSavings("30000");
    setIncome("12000");
    setExpenses("6500");
    setHours(3);
    setSkills(["Python", "Product design"]);
    setInterests(["AI", "Startups", "Writing"]);
    setGoal("Build a business before graduation");
    setPriorities(["growth", "freedom", "money", "stability", "health"]);
    setStep(6);
  }

  async function finish() {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    const draft: OnboardingDraft = {
      name,
      status,
      savings: parsedSavings ?? 0,
      monthlyIncome: parsedIncome ?? 0,
      monthlyExpenses: parsedExpenses ?? 0,
      freeHoursPerDay: hours,
      skills,
      interests,
      goal: goal.trim(),
      priorities,
    };
    try {
      await completeOnboarding(draft);
      router.replace("/home");
    } catch {
      setError("Something interrupted the save. Try again.");
      setSubmitting(false);
    }
  }

  function next() {
    if (step === 6) {
      void finish();
      return;
    }
    if (!canContinue) return;
    setStep((current) => Math.min(7, current + 1));
  }

  function back() {
    if (step <= 1) {
      setStep(0);
      return;
    }
    setStep((current) => Math.max(1, current - 1));
  }

  const previewProfile: Profile = {
    id: "preview",
    name: name.trim() || "Explorer",
    email: null,
    status,
    savings: parsedSavings ?? 0,
    monthlyIncome: parsedIncome ?? 0,
    monthlyExpenses: parsedExpenses ?? 0,
    freeHoursPerDay: hours,
    skills,
    interests,
    goal: goal.trim(),
    priorities,
    currency: "INR",
    isDemo: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return (
    <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[580px] flex-col px-5 pb-8 pt-5">
      <header className="flex items-center justify-between gap-3">
        {step === 0 ? (
          <Logo />
        ) : (
          <button
            type="button"
            onClick={back}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[12.5px] font-medium text-ink-soft transition hover:text-ink"
          >
            <ArrowLeft size={15} /> Back
          </button>
        )}

        {step === 0 ? (
          <Link href="/login" className="chip min-h-[40px]">
            Sign in
          </Link>
        ) : (
          <Logo withWordmark={false} />
        )}

        {step > 0 ? (
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-soft tnum">
            {String(step).padStart(2, "0")} / {String(TOTAL).padStart(2, "0")}
          </span>
        ) : null}
      </header>

      {step > 0 ? (
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {Array.from({ length: TOTAL }).map((_, index) => (
            <span
              key={index}
              className={`h-[5px] flex-1 rounded-full transition-colors duration-300 ${
                index < step ? "bg-olive" : "bg-ink/10"
              }`}
            />
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex-1">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
            {step === 0 ? (
              <div className="flex min-h-[calc(100dvh-120px)] flex-col justify-center py-8">
                <YouAreHere className="mb-5" />
                <h1 className="display max-w-[13ch] text-[44px] text-ink sm:text-[54px]">
                  Your life as a{" "}
                  <span className="display-em text-rust">trail</span> you can explore.
                </h1>
                <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-ink-soft">
                  Six small questions about where you are now. Then see where each choice
                  could lead — before you make it.
                </p>

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="group relative mt-8 flex w-full items-end justify-between overflow-hidden rounded-[36px] bg-rust p-6 text-left text-surface shadow-[0_14px_30px_-18px_rgba(154,79,42,0.8)] transition-transform duration-300 hover:-translate-y-0.5 active:translate-y-0"
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full border-[18px] border-surface/10"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -bottom-16 right-10 h-40 w-40 rounded-full bg-brick/40"
                  />
                  <span className="relative">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-surface/70">
                      Map your reality
                    </span>
                    <span className="display mt-1 block text-[68px] leading-[0.85]">GO</span>
                    <span className="mt-2 block max-w-[24ch] text-[12px] leading-relaxed text-surface/75">
                      About a minute. Private by default.
                    </span>
                  </span>
                  <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-surface text-rust transition-transform duration-300 group-hover:translate-x-1">
                    <ArrowRight size={23} />
                  </span>
                </button>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Tile tone="mustard" className="px-3 py-2.5">
                    <Sticker name="wallet" size={30} accent="#9a4f2a" />
                    <p className="mt-1 text-[10.5px] font-semibold">Money</p>
                  </Tile>
                  <Tile tone="sand" className="px-3 py-2.5">
                    <Sticker name="clock" size={30} accent="#6b7a2e" />
                    <p className="mt-1 text-[10.5px] font-semibold">Time</p>
                  </Tile>
                  <Tile tone="surface" className="px-3 py-2.5">
                    <Sticker name="target" size={30} accent="#a3231f" />
                    <p className="mt-1 text-[10.5px] font-semibold">Priorities</p>
                  </Tile>
                </div>

                <button
                  type="button"
                  onClick={loadExample}
                  className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-1.5 text-[12px] font-medium text-ink-soft transition hover:text-ink"
                >
                  <Sparkles size={13} /> Try an example trail
                </button>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="pt-6">
                <p className="eyebrow">About you</p>
                <h1 className="display mt-2 text-[36px] text-ink">Who&apos;s walking the trail?</h1>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                  A name for the cover of your diary, and where you are right now.
                </p>

                <label className="mt-7 block">
                  <span className="text-[12px] font-semibold text-ink">What should we call you?</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your first name"
                    autoComplete="given-name"
                    className="field mt-2 text-[17px]"
                  />
                </label>

                <p className="mb-2 mt-6 text-[12px] font-semibold text-ink">Right now you are</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { value: "student", label: "A student", hint: "Studying, building", sticker: "cap" },
                      { value: "employed", label: "Employed", hint: "Working, side projects", sticker: "briefcase" },
                    ] as const
                  ).map((option) => {
                    const active = status === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setStatus(option.value)}
                        aria-pressed={active}
                        className={`relative min-h-[132px] rounded-[26px] border p-4 text-left transition ${
                          active
                            ? "border-olive bg-olive/10 shadow-[0_2px_8px_rgba(43,29,23,0.10)]"
                            : "border-ink/10 bg-surface/60 hover:border-ink/20 hover:bg-surface"
                        }`}
                      >
                        <Sticker
                          name={option.sticker}
                          size={44}
                          accent={active ? "#6b7a2e" : "#9a4f2a"}
                        />
                        <span className="mt-3 block font-display text-[16px] font-bold text-ink">
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-ink-soft">{option.hint}</span>
                        {active ? (
                          <span className="absolute right-3.5 top-3.5 grid h-6 w-6 place-items-center rounded-full bg-olive text-surface">
                            <Check size={13} strokeWidth={2.6} />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="pt-6">
                <p className="eyebrow">Money</p>
                <h1 className="display mt-2 text-[36px] text-ink">What&apos;s in the tank?</h1>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                  Rough numbers are fine. 1.5L or 45k both work — nothing here is verified, and
                  you can change it later.
                </p>

                <div className="mt-6 space-y-2.5">
                  <Tile tone="mustard" notch="tr" className="p-5">
                    <div className="flex items-start justify-between">
                      <p className="eyebrow !text-ink/70">Savings today</p>
                      <Sticker name="wallet" size={42} accent="#9a4f2a" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="display text-[26px] text-ink/60">₹</span>
                      <input
                        value={savings}
                        onChange={(event) => setSavings(event.target.value)}
                        inputMode="decimal"
                        aria-label="Savings today"
                        className="display w-full min-w-0 bg-transparent text-[40px] text-ink outline-none tnum placeholder:text-ink/35"
                        placeholder="0"
                      />
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-ink/65">
                      {parsedSavings === null ? "Try a number like 30000 or 1.5L" : formatINR(parsedSavings)}
                    </p>
                  </Tile>

                  <div className="grid grid-cols-2 gap-2.5">
                    <MoneyTile
                      label="Comes in"
                      cadence="/ month"
                      value={income}
                      parsed={parsedIncome}
                      onChange={setIncome}
                    />
                    <MoneyTile
                      label="Goes out"
                      cadence="/ month"
                      value={expenses}
                      parsed={parsedExpenses}
                      onChange={setExpenses}
                    />
                  </div>
                </div>
                <p className="mt-4 text-[11.5px] leading-relaxed text-ink-soft">
                  Savings become the starting capital on every path. Income and expenses set the
                  monthly runway.
                </p>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="pt-6">
                <p className="eyebrow">Time</p>
                <h1 className="display mt-2 text-[36px] text-ink">How much of the day is yours?</h1>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                  Hours you can actually choose to spend — study, projects, rest. Be honest; the
                  simulation will be.
                </p>

                <Tile tone="sand" notch="br" className="mt-6 p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="eyebrow">Free time</p>
                      <p className="display mt-2 text-[68px] leading-none text-ink tnum">
                        {hours % 1 === 0 ? hours : hours.toFixed(1)}
                      </p>
                      <p className="mt-1 text-[12px] font-medium text-ink-soft">hours a day, just for you</p>
                    </div>
                    <Sticker name="clock" size={52} accent="#6b7a2e" />
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={hours}
                    onChange={(event) => setHours(Number(event.target.value))}
                    aria-label="Free hours per day"
                    aria-valuetext={`${hours} hours per day`}
                    className="range mt-7"
                    style={{ "--fill": `${(hours / 12) * 100}%` } as React.CSSProperties}
                  />
                  <div className="mt-1 flex justify-between text-[10.5px] font-medium text-ink-soft tnum">
                    <span>0</span>
                    <span>3</span>
                    <span>6</span>
                    <span>9</span>
                    <span>12</span>
                  </div>
                </Tile>

                <div
                  className="mt-3 grid gap-1"
                  style={{ gridTemplateColumns: "repeat(12, minmax(0, 1fr))" }}
                  aria-hidden
                >
                  {Array.from({ length: 12 }).map((_, index) => {
                    const fill = Math.max(0, Math.min(1, hours - index));
                    return (
                      <span
                        key={index}
                        className="relative h-8 overflow-hidden rounded-[7px] bg-ink/10"
                      >
                        <span
                          className="absolute inset-x-0 bottom-0 bg-olive"
                          style={{ height: `${fill * 100}%` }}
                        />
                      </span>
                    );
                  })}
                </div>
                <p className="mt-2 flex items-center justify-between text-[10.5px] text-ink-soft">
                  <span>One tile = one hour</span>
                  <span className="font-semibold text-ink">{formatHours(hours * 7)} a week</span>
                </p>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="pt-6">
                <p className="eyebrow">Goal</p>
                <h1 className="display mt-2 text-[36px] text-ink">What are you walking toward?</h1>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                  One goal is enough. It becomes the landmark at the end of your trail — and every
                  scenario is scored against it.
                </p>

                <Tile tone="surface" className="mt-6 p-4">
                  <label htmlFor="goal" className="eyebrow">
                    Next 12 months
                  </label>
                  <textarea
                    id="goal"
                    rows={3}
                    value={goal}
                    onChange={(event) => setGoal(event.target.value)}
                    placeholder="e.g. Build a business before graduation"
                    className="mt-2 w-full resize-none bg-transparent font-display text-[21px] font-semibold leading-snug text-ink outline-none placeholder:text-ink/30"
                  />
                  <p className="text-[10.5px] text-ink-soft">Optional — you can add it later.</p>
                </Tile>

                <div className="mt-3 flex flex-wrap gap-2">
                  {GOAL_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setGoal(suggestion)}
                      data-active={goal === suggestion}
                      className="chip text-left"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 5 ? (
              <div className="pt-6">
                <p className="eyebrow">What matters</p>
                <h1 className="display mt-2 text-[36px] text-ink">When two futures collide, what wins?</h1>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                  Drag the tiles to rank them. The top one breaks ties when a path is richer in one
                  thing and poorer in another.
                </p>

                <Reorder.Group
                  axis="y"
                  values={priorities}
                  onReorder={(next) => setPriorities(next as PriorityKey[])}
                  className="mt-6 space-y-2.5"
                  aria-label="Rank what matters most"
                >
                  {priorities.map((key, index) => (
                    <PriorityRow
                      key={key}
                      priority={key}
                      index={index}
                      total={priorities.length}
                      onMove={(direction) => {
                        const target = index + direction;
                        if (target < 0 || target >= priorities.length) return;
                        const next = [...priorities];
                        [next[index], next[target]] = [next[target], next[index]];
                        setPriorities(next);
                      }}
                    />
                  ))}
                </Reorder.Group>
                <p className="mt-3 text-[11px] text-ink-soft">
                  Drag the dotted handle to reorder, or use the arrows — they work with a
                  keyboard too.
                </p>
              </div>
            ) : null}

            {step === 6 ? (
              <div className="pt-6">
                <div className="flex items-center justify-between gap-3">
                  <YouAreHere />
                  <span className="chip min-h-[36px] py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em]">
                    Current reality
                  </span>
                </div>
                <h1 className="display mt-4 text-[36px] text-ink">This is where you stand.</h1>
                <p className="mt-2.5 max-w-[40ch] text-[13.5px] leading-relaxed text-ink-soft">
                  Your answers snap together into a baseline. Every future you test starts from
                  this card.
                </p>

                <Tile tone="cream" className="mt-5 p-3">
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Tile tone="surface" className="flex items-center gap-3 p-4">
                      <Avatar name={previewProfile.name} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-[16px] font-bold text-ink">
                          {previewProfile.name}
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          {status === "student" ? "University student" : "Employed"} · India · INR
                        </p>
                      </div>
                      <Sticker name="pin" size={34} accent="#a3231f" />
                    </Tile>

                    <motion.div
                      className="mt-2 grid grid-cols-2 gap-2"
                      initial="hidden"
                      animate="show"
                      variants={{
                        hidden: {},
                        show: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } },
                      }}
                    >
                      {[
                        {
                          label: "Savings",
                          value: formatINRCompact(previewProfile.savings),
                          tone: "mustard" as const,
                        },
                        {
                          label: "Free time",
                          value: `${hours} hrs/day`,
                          tone: "olive" as const,
                        },
                        {
                          label: "Monthly surplus",
                          value: formatINRCompact(
                            Math.max(0, previewProfile.monthlyIncome - previewProfile.monthlyExpenses)
                          ),
                          tone: "sand" as const,
                        },
                        {
                          label: "First priority",
                          value: PRIORITY_LABELS[priorities[0]],
                          tone: "brick" as const,
                        },
                      ].map((item) => (
                        <motion.div
                          key={item.label}
                          variants={{
                            hidden: { opacity: 0, y: 10 },
                            show: { opacity: 1, y: 0 },
                          }}
                          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <Tile tone={item.tone} className="p-4">
                            <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] opacity-90">
                              {item.label}
                            </p>
                            <p className="display mt-2 text-[23px] leading-tight tnum">
                              {item.value}
                            </p>
                          </Tile>
                        </motion.div>
                      ))}
                    </motion.div>

                    <Tile tone="surface" className="mt-2 p-4">
                      <p className="eyebrow">Goal</p>
                      <p className="serif mt-1.5 text-[21px] italic leading-snug text-ink">
                        {previewProfile.goal ? `“${previewProfile.goal}”` : "Still figuring it out."}
                      </p>
                    </Tile>
                  </motion.div>
                </Tile>

                <p className="mt-3 text-[11.5px] leading-relaxed text-ink-soft">
                  Nothing here is fixed. You can recalibrate from Profile whenever life changes.
                </p>
                {error ? <p className="mt-2 text-[12px] font-medium text-brick">{error}</p> : null}
              </div>
            ) : null}
        </motion.div>
      </div>

      {step > 0 ? (
        <div
          className="sticky bottom-0 mt-8 flex items-center gap-2.5 border-t border-ink/10 bg-cream/95 pt-4"
          style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}
        >
          <button type="button" onClick={back} className="pill pill-ghost shrink-0">
            Back
          </button>
          <button
            type="button"
            onClick={next}
            disabled={!canContinue || submitting}
            className="pill pill-rust min-w-0 flex-1 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
            {step === 6 ? "Enter LIFE/OS" : "Continue"}
            {!submitting ? <ArrowRight size={16} /> : null}
          </button>
        </div>
      ) : null}
    </main>
  );
}

function PriorityRow({
  priority,
  index,
  total,
  onMove,
}: {
  priority: PriorityKey;
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
}) {
  const controls = useDragControls();
  const label = PRIORITY_LABELS[priority];

  return (
    <Reorder.Item
      value={priority}
      dragListener={false}
      dragControls={controls}
      whileDrag={{
        scale: 1.02,
        zIndex: 10,
        boxShadow: "0 16px 32px -20px rgba(43,29,23,0.6)",
      }}
      transition={{ duration: 0.2 }}
      className={`flex min-h-[88px] items-center gap-1.5 rounded-[24px] px-2 shadow-[0_2px_8px_rgba(43,29,23,0.10)] ${PRIORITY_TONES[priority]}`}
    >
      <button
        type="button"
        onPointerDown={(event) => controls.start(event)}
        aria-label={`Drag to reorder ${label}`}
        className="grid h-11 w-11 shrink-0 cursor-grab touch-none place-items-center rounded-full opacity-80 transition hover:bg-surface/20 hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical size={18} aria-hidden />
      </button>

      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface/30 font-display text-[13px] font-bold tnum">
        {index + 1}
      </span>

      <span className="min-w-0 flex-1 pr-1">
        <span className="block font-display text-[16px] font-bold">{label}</span>
        <span className="mt-0.5 block text-[10.5px] opacity-90">{PRIORITY_HINTS[priority]}</span>
      </span>

      <span className="flex shrink-0 flex-col">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          aria-label={`Move ${label} up`}
          className="grid h-11 w-11 place-items-center rounded-xl opacity-85 transition hover:bg-surface/20 hover:opacity-100 disabled:opacity-20"
        >
          <ChevronUp size={16} />
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          aria-label={`Move ${label} down`}
          className="grid h-11 w-11 place-items-center rounded-xl opacity-85 transition hover:bg-surface/20 hover:opacity-100 disabled:opacity-20"
        >
          <ChevronDown size={16} />
        </button>
      </span>
    </Reorder.Item>
  );
}

function MoneyTile({
  label,
  cadence,
  value,
  parsed,
  onChange,
}: {
  label: string;
  cadence: string;
  value: string;
  parsed: number | null;
  onChange: (next: string) => void;
}) {
  return (
    <Tile tone="surface" className="p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
        {label}
      </p>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-[17px] font-semibold text-ink/55">₹</span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputMode="decimal"
          aria-label={`${label} per month`}
          className="w-full min-w-0 bg-transparent font-display text-[24px] font-bold text-ink outline-none tnum placeholder:text-ink/30"
          placeholder="0"
        />
      </div>
      <p className="mt-0.5 text-[10px] text-ink-soft">{cadence}</p>
      <p className="mt-1.5 h-4 text-[10.5px] font-medium text-ink/70 tnum">
        {parsed === null ? (
          <span className="text-brick">Try 30000 or 1.5L</span>
        ) : (
          formatINRCompact(parsed)
        )}
      </p>
    </Tile>
  );
}
