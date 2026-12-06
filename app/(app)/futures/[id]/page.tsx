"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pin, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { ComparePanel } from "@/components/ComparePanel";
import { DecisionTree } from "@/components/DecisionTree";
import { PathCard } from "@/components/PathCard";
import { PageHeader } from "@/components/PageHeader";
import {
  DEFAULT_RUNS,
  assumptionBounds,
  baselineFreeHours,
  metricsOf,
  projectPath,
} from "@/lib/engine";
import { formatDate } from "@/lib/format";
import { MODULES, type Path, type Profile } from "@/lib/types";

const HORIZONS = [6, 12, 24, 36, 60];
const PATH_LABELS = ["Path A", "Path B", "Path C"];

export default function DecisionDetailPage() {
  const { ready, profile } = useApp();
  const params = useParams<{ id: string }>();
  if (!ready || !profile) return null;
  const id = typeof params?.id === "string" ? params.id : "";
  return <DecisionDetail profile={profile} id={id} />;
}

function DecisionDetail({ profile, id }: { profile: Profile; id: string }) {
  const router = useRouter();
  const {
    decisions,
    paths,
    savedFutures,
    updateDecision,
    updatePath,
    deleteDecision,
    pinFuture,
    unpinFuture,
  } = useApp();

  const decision = decisions.find((item) => item.id === id);
  const decisionPaths = paths.filter((item) => item.decisionId === id);
  const pinned = savedFutures.filter((item) => item.decisionId === id);
  const bounds = assumptionBounds(profile);
  const baseline = baselineFreeHours(profile);

  if (!decision) {
    return (
      <div className="space-y-5">
        <Link
          href="/futures"
          className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft size={14} /> Futures
        </Link>
        <div className="glass flex flex-col items-center gap-2 px-6 py-10 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-ink/10 bg-ink/[0.03] text-ink-soft">
            <Pin size={16} />
          </span>
          <p className="text-[14px] text-ink/85">This scenario isn&apos;t on this device.</p>
          <p className="max-w-[32ch] text-[11.5px] leading-relaxed text-ink-soft">
            It may have been deleted, or it lives in another browser profile. Start a new one and
            it will be here.
          </p>
          <Link
            href="/futures/new"
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-olive/30 bg-olive/[0.08] px-4 py-2 text-[12px] font-medium text-rust transition hover:bg-olive/[0.14]"
          >
            <Plus size={13} /> New decision
          </Link>
        </div>
      </div>
    );
  }

  const scenario = decision;
  const module = MODULES.find((item) => item.key === scenario.module);

  function togglePin(path: Path) {
    const existing = savedFutures.find((item) => item.pathId === path.id);
    if (existing) {
      unpinFuture(existing.id);
      return;
    }
    pinFuture({
      decisionId: scenario.id,
      pathId: path.id,
      name: path.name,
      metrics: metricsOf(projectPath(path.assumptions, scenario.horizonMonths, baseline)),
      horizonMonths: scenario.horizonMonths,
    });
  }

  function removeDecision() {
    const confirmed = window.confirm(
      "Delete this scenario and its pinned futures? This can't be undone."
    );
    if (!confirmed) return;
    deleteDecision(scenario.id);
    router.replace("/futures");
  }

  return (
    <div className="space-y-6">
      <Link
        href="/futures"
        className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft transition hover:text-ink"
      >
        <ArrowLeft size={14} /> Futures
      </Link>

      <PageHeader
        eyebrow={module?.name ?? "Simulation"}
        title={decision.title}
        description={
          decision.question ? `“${decision.question}”` : "A decision with a few possible futures."
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="chip py-1 text-[10.5px]">{formatDate(decision.createdAt)}</span>
        <span className="chip py-1 text-[10.5px]">
          {decision.horizonMonths} months
        </span>
        <span className="chip py-1 text-[10.5px]">{decisionPaths.length} paths</span>
        <span className="chip py-1 text-[10.5px]">
          {DEFAULT_RUNS.toLocaleString("en-IN")} runs / path
        </span>
        <span className="chip py-1 text-[10.5px] border-brick/20 bg-brick/[0.06] text-brick/80">
          Illustrative
        </span>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">Change the horizon</p>
          <span className="text-[10px] text-ink/45">
            {pinned.length > 0 ? `${pinned.length} pinned` : "Nothing pinned"}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {HORIZONS.map((months) => (
            <button
              key={months}
              type="button"
              onClick={() => updateDecision(decision.id, { horizonMonths: months })}
              data-active={decision.horizonMonths === months}
              className="chip"
            >
              {months >= 12 ? `${months / 12} yr` : `${months} mo`}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-ink/45">
          Pinned futures keep the numbers they were saved with. Unpin and pin again after changing
          assumptions to refresh them.
        </p>
      </div>

      {decisionPaths.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ink/15 px-6 py-9 text-center">
          <p className="text-[13px] text-ink/75">No paths saved with this scenario</p>
          <p className="max-w-[32ch] text-[11.5px] leading-relaxed text-ink-soft">
            Build a fresh one — it takes one sentence and two sliders.
          </p>
          <Link
            href="/futures/new"
            className="mt-1 inline-flex items-center gap-2 text-[11.5px] text-rust/85"
          >
            <Plus size={12} /> New decision
          </Link>
        </div>
      ) : (
        <>
          <ComparePanel
            paths={decisionPaths.map((path) => ({
              key: path.id,
              name: path.name,
              color: path.color,
              assumptions: path.assumptions,
            }))}
            horizonMonths={decision.horizonMonths}
            baselineFreeHoursPerWeek={baseline}
          />

          <DecisionTree
            decision={decision}
            paths={decisionPaths}
            horizonMonths={decision.horizonMonths}
            baselineFreeHoursPerWeek={baseline}
          />

          <div className="space-y-3">
            {decisionPaths.map((path, index) => (
              <PathCard
                key={path.id}
                path={{
                  key: path.id,
                  name: path.name,
                  description: path.description,
                  color: path.color,
                  assumptions: path.assumptions,
                }}
                label={PATH_LABELS[index] ?? `Path ${index + 1}`}
                horizonMonths={decision.horizonMonths}
                baselineFreeHoursPerWeek={baseline}
                bounds={bounds}
                onChange={(patch) => updatePath(path.id, patch)}
                pinned={savedFutures.some((item) => item.pathId === path.id)}
                onTogglePin={() => togglePin(path)}
              />
            ))}
          </div>
        </>
      )}

      <div className="flex items-center justify-between border-t border-ink/8 pt-4">
        <button
          type="button"
          onClick={removeDecision}
          className="inline-flex items-center gap-1.5 text-[11px] text-brick/50 transition hover:text-brick"
        >
          <Trash2 size={12} /> Delete scenario
        </button>
        <Link href="/futures/new" className="text-[11px] text-rust/80 transition hover:text-rust">
          New decision
        </Link>
      </div>

      <p className="text-[10.5px] leading-relaxed text-ink/45">
        Illustrative scenarios, not actual predictions. Each path is run{" "}
        {DEFAULT_RUNS.toLocaleString("en-IN")} times with income, costs and returns drawn around
        the assumptions on screen; the risk slider sets how wide that spread is. Not financial
        advice.
      </p>
    </div>
  );
}
