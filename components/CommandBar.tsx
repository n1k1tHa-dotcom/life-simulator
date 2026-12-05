"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";

const SUGGESTIONS = [
  "Start a business?",
  "Study abroad?",
  "Save vs invest?",
  "Change career?",
];

export function CommandBar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
      if (event.key === "Escape") setOpen(false);
    }
    function onCommand() {
      setOpen(true);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("lifeos:command", onCommand);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("lifeos:command", onCommand);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previous;
    };
  }, [open]);

  function run(text: string) {
    const question = text.trim();
    if (!question) return;
    setOpen(false);
    setValue("");
    router.push(`/futures/new?q=${encodeURIComponent(question)}`);
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 px-4 pt-[14vh] sm:pt-[18vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="command-title"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[580px] rounded-[28px] border border-ink/10 bg-surface p-4 shadow-[0_30px_80px_-30px_rgba(43,29,23,0.6)] sm:p-5"
          >
            <div className="flex items-center justify-between">
              <p id="command-title" className="eyebrow">
                Command bar
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close command bar"
                className="grid h-11 w-11 place-items-center rounded-full text-ink-soft transition hover:bg-sand hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                run(value);
              }}
              className="mt-3 flex items-center gap-3 rounded-[20px] border border-ink/14 bg-cream/70 px-3.5"
            >
              <Search size={18} className="shrink-0 text-ink-soft" />
              <input
                ref={inputRef}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="What if I…"
                aria-label="What if I…"
                className="min-h-[54px] flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink/35"
              />
              <button
                type="submit"
                aria-label="Open this decision"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-surface transition hover:bg-rust"
              >
                <ArrowRight size={17} />
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => run(suggestion)}
                  className="chip"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <p className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-ink-soft">
              <kbd className="rounded-md border border-ink/15 bg-cream px-1.5 py-0.5 font-sans text-[10px]">
                Enter
              </kbd>
              opens a new decision
              <span className="text-ink/25">·</span>
              <kbd className="rounded-md border border-ink/15 bg-cream px-1.5 py-0.5 font-sans text-[10px]">
                Esc
              </kbd>
              closes
            </p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
