"use client";

import { useState } from "react";

export function AssumptionSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  hint,
  money = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
  hint?: string;
  /** Show a rupee field with no upper limit. */
  money?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  // A typed amount can sit past the default track; widen the track to fit it.
  const trackMax = Math.max(max, Math.ceil((value * 1.5) / step) * step);
  const safe = Math.min(trackMax, Math.max(min, value));
  const fill = trackMax > min ? ((safe - min) / (trackMax - min)) * 100 : 0;

  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[11.5px] text-ink/70">{label}</span>
        {money ? (
          <span className="inline-flex items-center gap-1 rounded-lg border border-ink/12 bg-surface/70 px-2 py-1">
            <span aria-hidden className="text-[11px] text-ink-soft">
              ₹
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={draft ?? String(Math.round(value))}
              onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ""))}
              onBlur={() => {
                if (draft === null) return;
                const next = Number(draft);
                setDraft(null);
                if (Number.isFinite(next) && next >= 0) onChange(Math.round(next));
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              aria-label={`${label} amount`}
              className="w-[88px] bg-transparent text-right text-[11.5px] tabular-nums text-ink outline-none"
            />
          </span>
        ) : (
          <span className="text-[11.5px] tabular-nums text-ink/90">{display}</span>
        )}
      </span>
      <input
        type="range"
        min={min}
        max={trackMax}
        step={step}
        value={safe}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        className="range mt-2.5"
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
      />
      {hint ? <span className="mt-1 block text-[10px] text-ink/45">{hint}</span> : null}
    </label>
  );
}
