"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { PRIORITY_LABELS, type PriorityKey } from "@/lib/types";

export function PrioritiesEditor({
  values,
  onChange,
}: {
  values: PriorityKey[];
  onChange: (next: PriorityKey[]) => void;
}) {
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= values.length) return;
    const next = [...values];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <ol className="space-y-1.5">
      {values.map((key, index) => (
        <li
          key={key}
          className="flex items-center gap-3 rounded-xl border border-ink/8 bg-ink/[0.03] px-3 py-2.5"
        >
          <span className="grid h-6 w-6 place-items-center rounded-full border border-olive/25 bg-olive/[0.08] text-[10.5px] font-semibold text-rust">
            {index + 1}
          </span>
          <span className="flex-1 text-[13px] text-ink/90">{PRIORITY_LABELS[key]}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => move(index, -1)}
              disabled={index === 0}
              aria-label={`Move ${PRIORITY_LABELS[key]} up`}
              className="grid h-7 w-7 place-items-center rounded-lg text-ink-soft transition hover:bg-ink/10 hover:text-ink disabled:opacity-25"
            >
              <ArrowUp size={13} />
            </button>
            <button
              type="button"
              onClick={() => move(index, 1)}
              disabled={index === values.length - 1}
              aria-label={`Move ${PRIORITY_LABELS[key]} down`}
              className="grid h-7 w-7 place-items-center rounded-lg text-ink-soft transition hover:bg-ink/10 hover:text-ink disabled:opacity-25"
            >
              <ArrowDown size={13} />
            </button>
          </div>
        </li>
      ))}
    </ol>
  );
}
