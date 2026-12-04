"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

export function ChipsField({
  label,
  hint,
  values,
  onChange,
  suggestions,
  placeholder,
  max = 8,
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (next: string[]) => void;
  suggestions: string[];
  placeholder: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  function add(value: string) {
    const trimmed = value.trim().replace(/,$/, "");
    if (!trimmed) return;
    if (values.length >= max) return;
    const exists = values.some((item) => item.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setDraft("");
      return;
    }
    onChange([...values, trimmed]);
    setDraft("");
  }

  function remove(value: string) {
    onChange(values.filter((item) => item !== value));
  }

  const available = suggestions.filter(
    (suggestion) => !values.some((value) => value.toLowerCase() === suggestion.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label className="text-[12px] font-medium text-ink/80" htmlFor={`chips-${label}`}>
          {label}
        </label>
        {hint ? <span className="text-[10.5px] text-ink-soft">{hint}</span> : null}
      </div>

      {values.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span key={value} className="chip" data-active="true">
              {value}
              <button
                type="button"
                onClick={() => remove(value)}
                aria-label={`Remove ${value}`}
                className="text-ink-soft transition hover:text-ink"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="relative mt-2">
        <input
          id={`chips-${label}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add(draft);
            }
          }}
          onBlur={() => add(draft)}
          placeholder={values.length >= max ? `Up to ${max}` : placeholder}
          disabled={values.length >= max}
          className="field pr-10"
        />
        <button
          type="button"
          onClick={() => add(draft)}
          aria-label={`Add ${label}`}
          className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg border border-ink/10 text-ink/70 transition hover:border-olive/40 hover:text-rust"
        >
          <Plus size={13} />
        </button>
      </div>

      {available.length > 0 && values.length < max ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {available.slice(0, 6).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => add(suggestion)}
              className="chip text-ink-soft hover:text-ink"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
