"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import { useApp } from "@/lib/app-context";
import {
  dayLabel,
  entryTitle,
  monthName,
  moodColor,
  photosForEntry,
  shortMonthName,
} from "@/lib/diary";
import { formatINRCompact } from "@/lib/format";
import type { DiaryEntry, Edition, MediaItem, SavedFuture } from "@/lib/types";

type ReaderPage =
  | { kind: "cover" }
  | { kind: "contents" }
  | { kind: "entry"; entry: DiaryEntry }
  | { kind: "decisions" }
  | { kind: "back" };

const THEMES = {
  ivory: {
    label: "Ivory",
    page: "paper",
    muted: "text-[#6c5b44]",
    subtle: "text-[#8a7860]",
    line: "border-[#1b150e]/15",
    accent: "text-[#a3231f]",
    chip: "border-[#1b150e]/20 text-[#5e4c3b]",
  },
  noir: {
    label: "Noir",
    page: "bg-[#1c1511] text-[#f7efe1]",
    muted: "text-[#d9c9b2]",
    subtle: "text-[#b9a68d]",
    line: "border-white/15",
    accent: "text-[#e0b04a]",
    chip: "border-white/25 text-[#f7efe1]",
  },
  sage: {
    label: "Sage",
    page: "bg-[#52602a] text-[#fbf5e7]",
    muted: "text-[#e8dfc9]",
    subtle: "text-[#cfc5a8]",
    line: "border-white/20",
    accent: "text-[#f4cf76]",
    chip: "border-white/30 text-[#fbf5e7]",
  },
} as const;

function weeklyHours(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded < 0 ? "−" : ""}${Math.abs(rounded)} hrs/wk`;
}

export function EditionReader({
  edition,
  entries,
  media,
  savedFutures,
  onClose,
}: {
  edition: Edition;
  entries: DiaryEntry[];
  media: MediaItem[];
  savedFutures: SavedFuture[];
  onClose: () => void;
}) {
  const { updateEdition } = useApp();
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const monthFutures = useMemo(
    () => savedFutures.filter((future) => future.createdAt.slice(0, 7) === edition.month),
    [savedFutures, edition.month]
  );

  const pages = useMemo<ReaderPage[]>(() => {
    const result: ReaderPage[] = [{ kind: "cover" }, { kind: "contents" }];
    entries.forEach((entry) => result.push({ kind: "entry", entry }));
    if (monthFutures.length > 0) result.push({ kind: "decisions" });
    result.push({ kind: "back" });
    return result;
  }, [entries, monthFutures.length]);

  const go = useCallback(
    (delta: number) => {
      setDirection(delta > 0 ? 1 : -1);
      setIndex((current) => Math.min(pages.length - 1, Math.max(0, current + delta)));
    },
    [pages.length]
  );

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose]);

  const theme = THEMES[edition.theme];
  const coverEntry =
    entries.find((entry) => entry.id === edition.coverEntryId) ?? entries[0] ?? null;
  const coverPhoto = coverEntry ? photosForEntry(coverEntry, media)[0] : null;
  const page = pages[index];
  const isFirst = index === 0;
  const isLast = index === pages.length - 1;

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${edition.title} reader`}
      className="fixed inset-0 z-[90] overflow-y-auto bg-ink/75 backdrop-blur-md"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[820px] flex-col px-3 py-3 sm:px-6 sm:py-5">
        <header className="flex items-center justify-between gap-3 text-surface">
          <div className="min-w-0">
            <p className="truncate text-[10px] uppercase tracking-[0.2em] text-surface/60">
              LIFE/OS · {shortMonthName(edition.month)}
            </p>
            <p className="mt-0.5 truncate font-serif text-[15px] italic text-surface/90">
              {edition.title}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {(Object.keys(THEMES) as Array<keyof typeof THEMES>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => updateEdition(edition.id, { theme: key })}
                aria-label={`Use the ${THEMES[key].label} theme`}
                aria-pressed={edition.theme === key}
                title={THEMES[key].label}
                className={`grid h-10 w-10 place-items-center rounded-full border transition sm:h-11 sm:w-11 ${
                  edition.theme === key
                    ? "border-surface/70 bg-surface/15"
                    : "border-transparent text-surface/45 hover:bg-surface/10 hover:text-surface"
                }`}
              >
                <span
                  aria-hidden
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: key === "ivory" ? "#fbf3e4" : key === "noir" ? "#1c1511" : "#52602a" }}
                />
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close edition"
              className="ml-1 grid h-11 w-11 place-items-center rounded-full border border-surface/20 text-surface transition hover:bg-surface/10"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div
          className="flex flex-1 items-center justify-center py-4"
          style={{ perspective: 1800 }}
        >
          <div className="relative w-full max-w-[450px]">
            <motion.article
              key={index}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      rotateY: direction > 0 ? -16 : 16,
                      x: direction > 0 ? 26 : -26,
                    }
              }
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.07}
              onDragEnd={(_, info) => {
                if (info.offset.x < -55) go(1);
                else if (info.offset.x > 55) go(-1);
              }}
              style={{
                transformStyle: "preserve-3d",
                transformOrigin: direction > 0 ? "left center" : "right center",
              }}
              className={`relative aspect-[3/4] w-full overflow-hidden rounded-[16px] shadow-[0_30px_90px_-25px_rgba(0,0,0,0.75)] ${theme.page}`}
            >
                <div className="no-scrollbar h-full overflow-y-auto px-6 pb-14 pt-6 sm:px-8 sm:pt-8">
                  {page.kind === "cover" ? (
                    <CoverPage
                      edition={edition}
                      entries={entries}
                      coverEntry={coverEntry}
                      coverPhoto={coverPhoto}
                      theme={theme}
                    />
                  ) : null}
                  {page.kind === "contents" ? (
                    <ContentsPage
                      edition={edition}
                      entries={entries}
                      theme={theme}
                    />
                  ) : null}
                  {page.kind === "entry" ? (
                    <EntryPage entry={page.entry} media={media} theme={theme} />
                  ) : null}
                  {page.kind === "decisions" ? (
                    <DecisionsPage
                      futures={monthFutures}
                      theme={theme}
                      month={edition.month}
                    />
                  ) : null}
                  {page.kind === "back" ? (
                    <BackPage edition={edition} entries={entries} theme={theme} />
                  ) : null}
                </div>
                <div
                  className={`absolute inset-x-0 bottom-0 flex items-center justify-between border-t px-6 py-3 text-[8px] uppercase tracking-[0.2em] ${theme.line} ${theme.subtle}`}
                >
                  <span>LIFE/OS</span>
                  <span className="tabular-nums">
                    {String(index + 1).padStart(2, "0")} /{" "}
                    {String(pages.length).padStart(2, "0")}
                  </span>
                </div>
            </motion.article>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 text-surface">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={isFirst}
            aria-label="Previous page"
            className="grid h-11 w-11 place-items-center rounded-full border border-surface/20 transition hover:bg-surface/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeft size={18} />
          </button>
          <p className="text-center text-[10px] uppercase tracking-[0.18em] text-surface/55">
            Swipe or use ← → · Esc closes
          </p>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={isLast}
            aria-label="Next page"
            className="grid h-11 w-11 place-items-center rounded-full border border-surface/20 transition hover:bg-surface/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </footer>
        <p aria-live="polite" className="sr-only">
          Page {index + 1} of {pages.length}
        </p>
      </div>
    </div>,
    document.body
  );
}

type Theme = (typeof THEMES)[keyof typeof THEMES];

function CoverPage({
  edition,
  entries,
  coverEntry,
  coverPhoto,
  theme,
}: {
  edition: Edition;
  entries: DiaryEntry[];
  coverEntry: DiaryEntry | null;
  coverPhoto: MediaItem | null;
  theme: Theme;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className={`flex items-start justify-between ${theme.subtle}`}>
        <p className="font-serif text-[9px] uppercase tracking-[0.28em]">LIFE/OS</p>
        <p className="text-[8px] uppercase tracking-[0.2em]">Vol. 01</p>
      </div>

      {coverPhoto ? (
        <div className="mt-5 overflow-hidden rounded-[4px] border border-black/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverPhoto.storagePath}
            alt=""
            className="h-[176px] w-full object-cover sm:h-[210px]"
            draggable={false}
          />
        </div>
      ) : (
        <div className={`mt-5 grid h-[150px] place-items-center rounded-[4px] border ${theme.line}`}>
          <span className={`font-serif text-[64px] italic leading-none ${theme.accent}`}>
            {entries.length.toString().padStart(2, "0")}
          </span>
        </div>
      )}

      <p className={`mt-5 text-[9px] uppercase tracking-[0.24em] ${theme.subtle}`}>
        {monthName(edition.month)}
      </p>
      <h1 className="paper-serif mt-2 text-[40px] leading-[0.92] sm:text-[46px]">
        The month
        <br />
        in moments.
      </h1>
      <p className={`mt-3 max-w-[30ch] text-[10px] leading-[1.7] ${theme.muted}`}>
        {coverEntry
          ? `Cover: ${entryTitle(coverEntry)}`
          : "A private edition of photographs, small detours and the decisions behind them."}
      </p>
      <div className={`mt-auto flex items-end justify-between border-t pt-3 ${theme.line}`}>
        <span className={`text-[8px] uppercase tracking-[0.2em] ${theme.subtle}`}>
          {entries.length} {entries.length === 1 ? "entry" : "entries"} · A private edition
        </span>
        <span className={`font-serif text-[12px] italic ${theme.muted}`}>L/OS</span>
      </div>
    </div>
  );
}

function ContentsPage({
  edition,
  entries,
  theme,
}: {
  edition: Edition;
  entries: DiaryEntry[];
  theme: Theme;
}) {
  return (
    <div className="flex h-full flex-col">
      <p className={`text-[9px] uppercase tracking-[0.24em] ${theme.subtle}`}>Contents</p>
      <h2 className="paper-serif mt-2 text-[34px] leading-[0.98]">Inside this edition.</h2>
      <p className={`mt-2 text-[10.5px] leading-relaxed ${theme.muted}`}>
        {edition.title}. {entries.length} {entries.length === 1 ? "page" : "pages"} from real life.
      </p>
      <ol className={`mt-6 space-y-3 border-t pt-4 ${theme.line}`}>
        {entries.length === 0 ? (
          <li className={`text-[12px] ${theme.muted}`}>This edition has no entries yet.</li>
        ) : null}
        {entries.map((entry, entryIndex) => (
          <li key={entry.id} className={`flex items-baseline gap-3 border-b pb-3 ${theme.line}`}>
            <span className={`w-5 shrink-0 text-[9px] tabular-nums ${theme.subtle}`}>
              {String(entryIndex + 3).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-serif text-[15px] leading-tight">
                {entryTitle(entry)}
              </span>
              <span className={`mt-0.5 block text-[9px] ${theme.subtle}`}>
                {dayLabel(entry.date)} · {entry.mood}
              </span>
            </span>
            <span
              aria-hidden
              className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: moodColor(entry.mood) }}
            />
          </li>
        ))}
      </ol>
      <p className={`mt-auto text-[8px] uppercase tracking-[0.2em] ${theme.subtle}`}>
        Turn the page →
      </p>
    </div>
  );
}

function EntryPage({
  entry,
  media,
  theme,
}: {
  entry: DiaryEntry;
  media: MediaItem[];
  theme: Theme;
}) {
  const photos = photosForEntry(entry, media);
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex items-center justify-between gap-3">
        <p className={`text-[9px] uppercase tracking-[0.2em] ${theme.subtle}`}>
          {dayLabel(entry.date, true)}
        </p>
        <span
          className={`inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.14em] ${theme.muted}`}
        >
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: moodColor(entry.mood) }}
          />
          {entry.mood}
        </span>
      </div>

      <h2 className="paper-serif mt-3 text-[30px] leading-[0.98] sm:text-[34px]">
        {entryTitle(entry)}
      </h2>

      {photos.length > 0 ? (
        <div
          className={`mt-4 grid gap-1.5 ${
            photos.length === 1 ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {photos.slice(0, 3).map((photo, photoIndex) => (
            <div
              key={photo.id}
              className={`overflow-hidden rounded-[3px] border border-black/10 ${
                photos.length > 1 && photoIndex === 0 ? "col-span-2" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.storagePath}
                alt=""
                className={`w-full object-cover ${
                  photos.length === 1
                    ? "max-h-[210px]"
                    : photoIndex === 0
                      ? "h-[130px]"
                      : "h-[92px]"
                }`}
                draggable={false}
              />
            </div>
          ))}
        </div>
      ) : null}

      {entry.body ? (
        <p className={`mt-4 whitespace-pre-line text-[12px] leading-[1.75] ${theme.muted}`}>
          {entry.body}
        </p>
      ) : (
        <p className={`mt-4 text-[12px] italic leading-relaxed ${theme.subtle}`}>
          No words for this one. The photo says enough.
        </p>
      )}

      <div className={`mt-auto flex items-center gap-2 border-t pt-3 text-[9px] ${theme.line} ${theme.subtle}`}>
        {entry.location ? (
          <>
            <MapPin size={11} />
            <span className="truncate">{entry.location}</span>
          </>
        ) : (
          <span>LIFE/OS · A private edition</span>
        )}
        {photos.length > 3 ? <span>· +{photos.length - 3} more</span> : null}
      </div>
    </div>
  );
}

function DecisionsPage({
  futures,
  theme,
  month,
}: {
  futures: SavedFuture[];
  theme: Theme;
  month: string;
}) {
  return (
    <div className="flex h-full flex-col">
      <p className={`text-[9px] uppercase tracking-[0.24em] ${theme.subtle}`}>
        What you tried
      </p>
      <h2 className="paper-serif mt-2 text-[34px] leading-[0.98]">
        Decisions this month.
      </h2>
      <p className={`mt-2 text-[10.5px] leading-relaxed ${theme.muted}`}>
        The futures you pinned in {monthName(month)} — and the assumptions behind them.
      </p>

      <ul className={`mt-5 space-y-3 border-t pt-4 ${theme.line}`}>
        {futures.map((future) => (
          <li key={future.id} className={`border-b pb-3 ${theme.line}`}>
            <p className="font-serif text-[17px] leading-tight">{future.name}</p>
            <p className={`mt-0.5 text-[9px] ${theme.subtle}`}>
              {future.horizonMonths}-month horizon
            </p>
            <div className={`mt-2 grid grid-cols-3 gap-1.5 text-[9px] ${theme.muted}`}>
              <span>
                <span className={`block text-[8px] uppercase tracking-[0.12em] ${theme.subtle}`}>
                  Money
                </span>
                <span className="tabular-nums">{formatINRCompact(future.metrics.money)}</span>
              </span>
              <span>
                <span className={`block text-[8px] uppercase tracking-[0.12em] ${theme.subtle}`}>
                  Free time
                </span>
                <span className="tabular-nums">{weeklyHours(future.metrics.freeTime)}</span>
              </span>
              <span>
                <span className={`block text-[8px] uppercase tracking-[0.12em] ${theme.subtle}`}>
                  Risk
                </span>
                <span className="tabular-nums">{future.metrics.risk}/100</span>
              </span>
            </div>
          </li>
        ))}
      </ul>

      <p className={`mt-auto text-[8px] uppercase tracking-[0.2em] ${theme.subtle}`}>
        Illustrative scenarios, not predictions
      </p>
    </div>
  );
}

function BackPage({
  edition,
  entries,
  theme,
}: {
  edition: Edition;
  entries: DiaryEntry[];
  theme: Theme;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <p className={`font-serif text-[12px] uppercase tracking-[0.28em] ${theme.subtle}`}>
        LIFE/OS
      </p>
      <p className="paper-serif mt-6 text-[48px] italic leading-none">Keep going.</p>
      <p className={`mt-5 max-w-[26ch] text-[10.5px] leading-[1.7] ${theme.muted}`}>
        {entries.length} {entries.length === 1 ? "page" : "pages"} from {monthName(edition.month)}.
        Private by default, always yours.
      </p>
      <div className={`mt-8 w-16 border-t ${theme.line}`} />
      <p className={`mt-5 text-[8px] uppercase tracking-[0.2em] ${theme.subtle}`}>
        Made with LIFE/OS · Vol. 01
      </p>
    </div>
  );
}
