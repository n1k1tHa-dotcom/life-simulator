"use client";

import Link from "next/link";
import { ChevronRight, GitBranch, Pin, PinOff, Plus, SlidersHorizontal } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { PageHeader } from "@/components/PageHeader";
import { moduleIcon } from "@/components/ModuleIcon";
import { horizonLabel } from "@/components/RecentSimulations";
import { formatDate, formatINRCompact } from "@/lib/format";
import { MODULES } from "@/lib/types";
import { futureHref } from "@/lib/site";

const BUILT_NOW = [
  {
    icon: GitBranch,
    title: "Decision tree",
    body: "Open a scenario and attach the next decision to any path. The steps save with that scenario.",
  },
  {
    icon: SlidersHorizontal,
    title: "Sentence interpreter",
    body: "One sentence sets the template, horizon, monthly amount and hours. You can change every number before it is used.",
  },
];

function weeklyHours(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded < 0 ? "−" : ""}${Math.abs(rounded)} hrs/wk`;
}

export default function FuturesPage() {
  const { decisions, savedFutures, unpinFuture } = useApp();
  const sorted = [...decisions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const pinnedFutures = [...savedFutures].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Futures"
        title={
          <>
            Every version of you
            <br />
            <span className="text-gradient">starts as a scenario.</span>
          </>
        }
        description="Build a decision, bend its assumptions, keep the futures worth remembering."
        action={
          <Link
            href="/futures/new"
            className="pill pill-rust shrink-0 px-4 text-[12px]"
          >
            <Plus size={13} /> New
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat value={String(sorted.length)} label="Simulations" />
        <Stat value={String(pinnedFutures.length)} label="Futures pinned" />
        <Stat value="2–3" label="Paths per decision" />
        <Stat value="7" label="Live assumptions" />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="eyebrow">Simulations</h2>
          <span className="text-[10.5px] text-ink/45">Tap to reopen</span>
        </div>

        <div className="space-y-2.5">
          {sorted.length === 0 ? (
            <div className="glass flex flex-col items-center gap-2 px-6 py-9 text-center">
              <p className="text-[13px] text-ink/75">Nothing tested yet</p>
              <p className="max-w-[32ch] text-[11.5px] leading-relaxed text-ink-soft">
                Describe a decision in one sentence and give it two possible paths.
              </p>
              <Link
                href="/futures/new"
                className="mt-1 inline-flex items-center gap-2 text-[11.5px] text-rust/85"
              >
                <Plus size={12} /> Build the first one
              </Link>
            </div>
          ) : null}

          {sorted.map((decision) => {
            const Icon = moduleIcon(decision.module);
            const module = MODULES.find((item) => item.key === decision.module);
            return (
              <Link
                key={decision.id}
                href={futureHref(decision.id)}
                className="glass glass-hover block p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-ink/10 bg-ink/[0.03] text-ink/80">
                    <Icon size={17} strokeWidth={1.7} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase tracking-[0.16em] text-ink-soft">
                        {module?.name ?? "Simulation"}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-ink/25" />
                      <span className="text-[10.5px] text-ink-soft">
                        {formatDate(decision.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-[14px] font-medium text-ink">
                      {decision.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-ink-soft">
                      “{decision.question}”
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="chip py-1 text-[10.5px]">
                        {horizonLabel(decision.horizonMonths)}
                      </span>
                      <span className="chip py-1 text-[10.5px]">{decision.pathCount} paths</span>
                      {decision.isDemo ? (
                        <span className="chip py-1 text-[10.5px]">Demo</span>
                      ) : null}
                    </div>
                  </div>
                  <ChevronRight size={15} className="mt-1 shrink-0 text-ink/45" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="eyebrow">Saved futures</h2>
          <span className="text-[10.5px] text-ink/45">{pinnedFutures.length}</span>
        </div>

        {pinnedFutures.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ink/15 px-6 py-9 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-full border border-ink/10 bg-ink/[0.03] text-ink-soft">
              <Pin size={16} />
            </span>
            <p className="text-[13px] text-ink/75">Nothing pinned yet</p>
            <p className="max-w-[30ch] text-[11.5px] leading-relaxed text-ink-soft">
              Pin two or three futures while comparing, and they stay here with the numbers they
              were saved with.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {pinnedFutures.map((future) => {
              const parent = decisions.find((item) => item.id === future.decisionId);
              return (
                <article key={future.id} className="glass p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft">
                        {parent?.title ?? "Pinned future"}
                      </p>
                      <h3 className="mt-1 truncate text-[14px] font-medium text-ink">
                        {future.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => unpinFuture(future.id)}
                      aria-label={`Unpin ${future.name}`}
                      className="inline-flex items-center gap-1 rounded-full border border-ink/10 px-2.5 py-1.5 text-[10px] text-ink-soft transition hover:border-brick/50 hover:text-brick"
                    >
                      <PinOff size={11} /> Unpin
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Metric label="Money" value={formatINRCompact(future.metrics.money)} />
                    <Metric label="Free time" value={weeklyHours(future.metrics.freeTime)} />
                    <Metric label="Risk" value={`${future.metrics.risk}/100`} />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-ink/8 pt-2.5">
                    <span className="text-[10.5px] text-ink-soft">
                      {future.horizonMonths} months · saved {formatDate(future.createdAt)}
                    </span>
                    <Link
                      href={futureHref(future.decisionId)}
                      className="text-[11px] text-rust/80 transition hover:text-rust"
                    >
                      Open comparison
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="glass p-5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-olive opacity-40" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-olive" />
          </span>
          <h2 className="eyebrow">In this build</h2>
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
          Every item below works now, on this device. Each path runs 2,000 seeded Monte Carlo
          simulations and keeps the P10/P50/P90 bands.
        </p>
        <ul className="mt-4 space-y-3.5">
          {BUILT_NOW.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-ink/10 bg-ink/[0.03] text-rust/70">
                  <Icon size={14} strokeWidth={1.7} />
                </span>
                <div>
                  <p className="text-[12.5px] font-medium text-ink/85">{item.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-soft">{item.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
        {sorted[0] ? (
          <Link
            href={futureHref(sorted[0].id)}
            className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-rust transition hover:text-brick"
          >
            Open {sorted[0].title} to branch it <ChevronRight size={13} />
          </Link>
        ) : null}
      </section>

      <p className="border-t border-ink/8 pt-5 text-[10.5px] leading-relaxed text-ink/45">
        Illustrative scenarios, not actual predictions. Every number shown is generated by a model
        from the assumptions on screen.
      </p>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="glass-soft px-3.5 py-3">
      <p className="font-serif text-[20px] leading-tight text-ink">{value}</p>
      <p className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-ink-soft">{label}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-ink/8 bg-ink/[0.03] px-2.5 py-2">
      <p className="text-[12px] tabular-nums text-ink/90">{value}</p>
      <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-ink-soft">{label}</p>
    </div>
  );
}
