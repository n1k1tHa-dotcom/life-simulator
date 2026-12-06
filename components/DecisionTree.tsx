"use client";

import { useState } from "react";
import { GitBranch, Plus, X } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { projectPath } from "@/lib/engine";
import { formatINRCompact } from "@/lib/format";
import type { Decision, Path } from "@/lib/types";

/**
 * One decision, each path, and the next decision after it. Nodes are saved
 * with the scenario, so the trail survives a reload.
 */
export function DecisionTree({
  decision,
  paths,
  horizonMonths,
  baselineFreeHoursPerWeek,
}: {
  decision: Decision;
  paths: Path[];
  horizonMonths: number;
  baselineFreeHoursPerWeek: number;
}) {
  const { treeNodes, addTreeNode, removeTreeNode } = useApp();
  const nodes = treeNodes.filter((node) => node.decisionId === decision.id);

  return (
    <section className="glass p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="eyebrow">Decision tree</h2>
        <span className="text-[10px] text-ink/45">One fork at a time</span>
      </div>

      <div className="mx-auto mt-4 w-full max-w-[280px] rounded-[20px] border border-ink/10 bg-ink/[0.03] px-4 py-3 text-center">
        <p className="text-[9px] uppercase tracking-[0.16em] text-ink-soft">Now</p>
        <p className="mt-1 font-display text-[14px] font-semibold leading-snug text-ink">
          {decision.title}
        </p>
        <p className="mt-1 text-[10px] text-ink-soft">{horizonMonths} month horizon</p>
      </div>

      <div className="mx-auto h-6 w-px bg-ink/15" aria-hidden />

      <div
        className={`grid gap-3 ${paths.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}
      >
        {paths.map((path, index) => {
          const projection = projectPath(
            path.assumptions,
            horizonMonths,
            baselineFreeHoursPerWeek
          );
          const after = nodes.filter((node) => node.parentId === path.id);
          return (
            <div
              key={path.id}
              className="relative rounded-[20px] border border-ink/8 bg-surface/60 p-3.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold text-surface"
                  style={{ background: path.color }}
                >
                  {String.fromCharCode(65 + index)}
                </span>
                <p className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">
                  {path.name}
                </p>
              </div>
              <p className="mt-1.5 text-[10.5px] tabular-nums text-ink-soft">
                {formatINRCompact(projection.money)} at {horizonMonths} mo
              </p>

              {after.length > 0 ? (
                <ul className="mt-3 space-y-1.5 border-t border-ink/8 pt-3">
                  {after.map((node) => (
                    <li
                      key={node.id}
                      className="flex items-start gap-1.5 rounded-xl bg-ink/[0.03] px-2.5 py-1.5"
                    >
                      <GitBranch size={11} className="mt-0.5 shrink-0 text-ink-soft" />
                      <span className="min-w-0 flex-1 text-[11px] leading-snug text-ink/80">
                        {node.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeTreeNode(node.id)}
                        aria-label={`Remove ${node.label}`}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink/35 transition hover:bg-brick/10 hover:text-brick"
                      >
                        <X size={11} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 border-t border-ink/8 pt-3 text-[10.5px] leading-relaxed text-ink/45">
                  No next step yet.
                </p>
              )}

              <AddStep onAdd={(label) => addTreeNode({ decisionId: decision.id, parentId: path.id, label })} />
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[10.5px] leading-relaxed text-ink/45">
        A next step is a note on the trail, not a new simulation. Add it here, then open a new
        decision when you are ready to test it.
      </p>
    </section>
  );
}

function AddStep({ onAdd }: { onAdd: (label: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [error, setError] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-semibold text-rust transition hover:text-brick"
      >
        <Plus size={11} /> Next decision
      </button>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!label.trim()) return;
        if (!onAdd(label)) {
          setError(true);
          return;
        }
        setLabel("");
        setOpen(false);
      }}
      className="mt-2.5"
    >
      <input
        autoFocus
        value={label}
        onChange={(event) => {
          setLabel(event.target.value);
          setError(false);
        }}
        placeholder="e.g. Ask for the raise"
        aria-label="Next decision after this path"
        maxLength={70}
        className="min-h-[36px] w-full rounded-lg border border-ink/12 bg-surface px-2.5 text-[11px] text-ink outline-none placeholder:text-ink/35 focus:border-olive/60"
      />
      <div className="mt-1.5 flex items-center gap-2">
        <button
          type="submit"
          className="rounded-full bg-ink px-3 py-1 text-[10.5px] font-semibold text-surface"
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[10.5px] text-ink-soft"
        >
          Cancel
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-[10px] text-brick">
          Storage is full, so this step was not saved.
        </p>
      ) : null}
    </form>
  );
}
