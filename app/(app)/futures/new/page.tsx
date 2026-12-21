"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Sparkles } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { ComparePanel } from "@/components/ComparePanel";
import { PathCard } from "@/components/PathCard";
import {
  DEFAULT_RUNS,
  assumptionBounds,
  baselineFreeHours,
  metricsOf,
  projectPath,
} from "@/lib/engine";
import { formatINRCompact } from "@/lib/format";
import { futureHref } from "@/lib/site";
import { defaultTitleFor, interpretDecision, type Interpretation } from "@/lib/interpret";
import {
  PATH_COLORS,
  TEMPLATES,
  findTemplate,
  templateForModule,
  type DecisionTemplate,
  type TemplateKey,
} from "@/lib/templates";
import type { ModuleKey, PathAssumptions, Profile } from "@/lib/types";

const HORIZONS = [6, 12, 24, 36, 60];
const PATH_LABELS = ["Path A", "Path B", "Path C"];
const STEP_TITLES = ["Decision", "Paths", "Compare"];

interface DraftPath {
  key: string;
  name: string;
  description: string;
  color: string;
  assumptions: PathAssumptions;
}

function draftPaths(
  template: DecisionTemplate,
  profile: Profile,
  overrides: { monthlyInvest?: number; hoursPerWeek?: number; annualReturn?: number } = {}
): DraftPath[] {
  return template.paths(profile).map((seed, index) => {
    const assumptions: PathAssumptions = { ...seed.assumptions };
    if (overrides.monthlyInvest !== undefined) assumptions.monthlyInvest = overrides.monthlyInvest;
    if (overrides.annualReturn !== undefined) assumptions.annualReturn = overrides.annualReturn;
    if (index > 0 && overrides.hoursPerWeek !== undefined) {
      assumptions.hoursPerWeek = overrides.hoursPerWeek;
    }
    return {
      key: `p${index + 1}`,
      name: seed.name,
      description: seed.description,
      color: PATH_COLORS[index] ?? PATH_COLORS[0],
      assumptions,
    };
  });
}

export default function NewDecisionPage() {
  const { ready, profile } = useApp();
  if (!ready || !profile) return null;
  return (
    <Suspense fallback={null}>
      <Composer profile={profile} />
    </Suspense>
  );
}

function Composer({ profile }: { profile: Profile }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { createDecision, pinFuture } = useApp();

  const moduleParam = searchParams.get("module") as ModuleKey | null;
  const questionParam = searchParams.get("q");
  const initialKey = templateForModule(moduleParam);
  const initialTemplate = findTemplate(initialKey);
  const bounds = useMemo(() => assumptionBounds(profile), [profile]);
  const baseline = baselineFreeHours(profile);

  const [step, setStep] = useState(0);
  const [templateKey, setTemplateKey] = useState<TemplateKey>(initialKey);
  const [pickedTemplate, setPickedTemplate] = useState(!questionParam && initialKey !== "blank");
  const [text, setText] = useState(questionParam ?? initialTemplate.question);
  const [title, setTitle] = useState(questionParam ? "" : initialTemplate.title);
  const [horizonMonths, setHorizonMonths] = useState(initialTemplate.horizonMonths);
  const [paths, setPaths] = useState<DraftPath[]>(() => draftPaths(initialTemplate, profile));
  const [pins, setPins] = useState<string[]>(["p2"]);
  const [saving, setSaving] = useState(false);

  const interpretation: Interpretation | null = useMemo(
    () => (text.trim().length >= 3 ? interpretDecision(text, profile) : null),
    [text, profile]
  );

  const template = findTemplate(templateKey);
  const canContinue = text.trim().length > 0 || templateKey !== "blank";

  function selectTemplate(key: TemplateKey) {
    const next = findTemplate(key);
    setTemplateKey(key);
    setPickedTemplate(true);
    setText(next.question);
    setTitle(next.title);
    setHorizonMonths(next.horizonMonths);
    setPaths(draftPaths(next, profile));
    setPins(["p2"]);
  }

  function startPaths() {
    const key: TemplateKey = pickedTemplate
      ? templateKey
      : (interpretation?.templateKey ?? templateKey);
    const nextTemplate = findTemplate(key);

    if (key !== templateKey || paths.length === 0) {
      setTemplateKey(key);
      setPaths(draftPaths(nextTemplate, profile, interpretation?.overrides ?? {}));
      if (!title.trim() || title === "Untitled decision") {
        setTitle(
          interpretation ? defaultTitleFor(interpretation, text) : nextTemplate.title
        );
      }
      setPins(["p2"]);
    }

    if (interpretation) setHorizonMonths(interpretation.horizonMonths);
    setStep(1);
  }

  function updateDraft(key: string, patch: { name?: string; assumptions?: PathAssumptions }) {
    setPaths((current) =>
      current.map((path) => (path.key === key ? { ...path, ...patch } : path))
    );
  }

  function removeDraft(key: string) {
    setPaths((current) => (current.length > 2 ? current.filter((path) => path.key !== key) : current));
    setPins((current) => current.filter((item) => item !== key));
  }

  function addDraft() {
    if (paths.length >= 3) return;
    const last = paths[paths.length - 1];
    const key = `p${Date.now().toString(36)}`;
    setPaths((current) => [
      ...current,
      {
        key,
        name: "Another version",
        description: "A third way this could go.",
        color: PATH_COLORS[current.length] ?? PATH_COLORS[2],
        assumptions: {
          ...last.assumptions,
          monthlyIncome: Math.round(last.assumptions.monthlyIncome * 0.85),
          hoursPerWeek: Math.min(60, last.assumptions.hoursPerWeek + 8),
          risk: Math.min(100, last.assumptions.risk + 12),
        },
      },
    ]);
  }

  function togglePin(key: string) {
    setPins((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    );
  }

  function save() {
    if (saving) return;
    setSaving(true);

    const created = createDecision({
      module: template.module,
      title: title.trim() || template.title,
      question: text.trim() || template.question,
      horizonMonths,
      paths: paths.map((path) => ({
        name: path.name,
        description: path.description,
        color: path.color,
        assumptions: path.assumptions,
      })),
    });

    paths.forEach((path, index) => {
      if (!pins.includes(path.key)) return;
      const createdPath = created.paths[index];
      if (!createdPath) return;
      pinFuture({
        decisionId: created.decision.id,
        pathId: createdPath.id,
        name: createdPath.name,
        metrics: metricsOf(projectPath(createdPath.assumptions, horizonMonths, baseline)),
        horizonMonths,
      });
    });

    router.replace(futureHref(created.decision.id));
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => (step === 0 ? router.push("/futures") : setStep(step - 1))}
          className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft size={14} /> {step === 0 ? "Futures" : "Back"}
        </button>
        <span className="text-[10.5px] tabular-nums tracking-[0.14em] text-ink-soft">
          {String(step + 1).padStart(2, "0")} / {String(STEP_TITLES.length).padStart(2, "0")}
        </span>
      </header>

      <div className="flex gap-1" aria-hidden>
        {STEP_TITLES.map((label, index) => (
          <span
            key={label}
            className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${
              index <= step ? "bg-olive" : "bg-ink/10"
            }`}
          />
        ))}
      </div>

      <motion.div
        key={step}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        className="space-y-5"
      >
          {step === 0 ? (
            <>
              <div>
                <p className="eyebrow">Decision</p>
                <h1 className="mt-2 display text-[32px] text-ink">
                  What are you deciding?
                </h1>
                <p className="mt-2 max-w-[38ch] text-[13px] leading-relaxed text-ink-soft">
                  One sentence is enough. Pick a template if the blank page isn&apos;t helping.
                </p>
              </div>

              <div>
                <textarea
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value);
                    setPickedTemplate(false);
                  }}
                  rows={4}
                  placeholder="What if I quit my job and work on my own idea for a year?"
                  aria-label="Your decision in one sentence"
                  className="field"
                />
                <p className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-ink/45">
                  <Sparkles size={10} /> Read locally on this device — nothing leaves the browser.
                </p>
              </div>

              <div>
                <p className="eyebrow">Templates</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {TEMPLATES.filter((item) => item.key !== "blank").map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => selectTemplate(item.key)}
                      data-active={templateKey === item.key && pickedTemplate}
                      className="chip"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {interpretation ? (
                <div className="glass-soft p-3.5">
                  <p className="text-[9.5px] uppercase tracking-[0.18em] text-ink-soft">
                    Read from your sentence
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {interpretation.notes.map((note) => (
                      <li key={note} className="flex items-start gap-2 text-[11.5px] text-ink/75">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-olive" />
                        {note}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2.5 text-[10.5px] text-ink/45">
                    Adjust every number on the next step.
                  </p>
                </div>
              ) : null}

              <button
                type="button"
                onClick={startPaths}
                disabled={!canContinue}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rust px-4 py-3 text-[13.5px] font-semibold text-surface transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Build the paths <ArrowRight size={15} />
              </button>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <div>
                <p className="eyebrow">Paths</p>
                <h1 className="mt-2 display text-[32px] text-ink">
                  Two or three versions of you
                </h1>
                <p className="mt-2 max-w-[38ch] text-[13px] leading-relaxed text-ink-soft">
                  Change only what actually differs. Every number recalculates as you move it.
                </p>
              </div>

              <div>
                <label htmlFor="scenario-title" className="text-[12px] font-medium text-ink/80">
                  Scenario name
                </label>
                <input
                  id="scenario-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Name this decision"
                  className="field mt-2"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <p className="eyebrow">Horizon</p>
                  <span className="text-[10px] text-ink/45">
                    {horizonMonths >= 12 && horizonMonths % 12 === 0
                      ? `${horizonMonths / 12} years`
                      : `${horizonMonths} months`}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {HORIZONS.map((months) => (
                    <button
                      key={months}
                      type="button"
                      onClick={() => setHorizonMonths(months)}
                      data-active={horizonMonths === months}
                      className="chip"
                    >
                      {months >= 12 ? `${months / 12} yr` : `${months} mo`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {paths.map((path, index) => (
                  <PathCard
                    key={path.key}
                    path={path}
                    label={PATH_LABELS[index] ?? `Path ${index + 1}`}
                    horizonMonths={horizonMonths}
                    baselineFreeHoursPerWeek={baseline}
                    bounds={bounds}
                    onChange={(patch) => updateDraft(path.key, patch)}
                    onRemove={paths.length > 2 ? () => removeDraft(path.key) : undefined}
                    defaultOpen={index === 0}
                  />
                ))}
              </div>

              {paths.length < 3 ? (
                <button
                  type="button"
                  onClick={addDraft}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-ink/15 px-4 py-3 text-[12px] text-ink/70 transition hover:border-olive/35 hover:text-ink"
                >
                  <Plus size={14} /> Add a third path
                </button>
              ) : null}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="rounded-xl border border-ink/10 px-4 py-3 text-[12.5px] text-ink/70 transition hover:border-ink/25 hover:text-ink"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rust px-4 py-3 text-[13.5px] font-semibold text-surface transition hover:brightness-105"
                >
                  Compare <ArrowRight size={15} />
                </button>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div>
                <p className="eyebrow">Compare</p>
                <h1 className="mt-2 display text-[32px] text-ink">
                  Three fates, side by side
                </h1>
                <p className="mt-2 max-w-[38ch] text-[13px] leading-relaxed text-ink-soft">
                  Pin the futures worth keeping. You can reopen and re-tune this scenario any
                  time.
                </p>
              </div>

              <ComparePanel
                paths={paths.map((path) => ({
                  key: path.key,
                  name: path.name,
                  color: path.color,
                  assumptions: path.assumptions,
                }))}
                horizonMonths={horizonMonths}
                baselineFreeHoursPerWeek={baseline}
              />

              <div className="glass p-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="eyebrow">Pin futures</h2>
                  <span className="text-[10px] text-ink/45">{pins.length} selected</span>
                </div>
                <div className="mt-3 space-y-1.5">
                  {paths.map((path) => {
                    const projection = projectPath(path.assumptions, horizonMonths, baseline);
                    const pinned = pins.includes(path.key);
                    return (
                      <button
                        key={path.key}
                        type="button"
                        onClick={() => togglePin(path.key)}
                        aria-pressed={pinned}
                        className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                          pinned
                            ? "border-olive/35 bg-olive/[0.07]"
                            : "border-ink/10 bg-ink/[0.02] hover:border-ink/20"
                        }`}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ background: path.color }}
                        />
                        <span className="min-w-0 flex-1 truncate text-[12px] text-ink">
                          {path.name}
                        </span>
                        <span className="text-[11.5px] tabular-nums text-ink/70">
                          {formatINRCompact(projection.money)}
                        </span>
                        <span
                          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                            pinned
                              ? "border-olive/50 bg-olive/20 text-rust"
                              : "border-ink/15 text-transparent"
                          }`}
                        >
                          <Check size={11} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rust px-4 py-3 text-[13.5px] font-semibold text-surface transition hover:brightness-105 disabled:opacity-60"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                {saving ? "Saving" : "Save this decision"}
              </button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-center text-[11.5px] text-ink-soft transition hover:text-ink/80"
              >
                Adjust the assumptions
              </button>

              <p className="text-center text-[10px] leading-relaxed text-ink/45">
                Illustrative scenarios, not actual predictions. {DEFAULT_RUNS.toLocaleString("en-IN")}{" "}
                seeded runs per path — the bands come from the model, never a language model.
              </p>
            </>
          ) : null}
      </motion.div>

      <Link
        href="/futures"
        className="block border-t border-ink/8 pt-4 text-[10.5px] text-ink/45 transition hover:text-ink/70"
      >
        Back to the futures library
      </Link>
    </div>
  );
}
