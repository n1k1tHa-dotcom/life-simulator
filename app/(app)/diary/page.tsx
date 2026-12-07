"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Camera,
  ChevronRight,
  Lock,
  MapPin,
  PenLine,
  Plus,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DiaryComposer } from "@/components/diary/DiaryComposer";
import { EditionReader } from "@/components/diary/EditionReader";
import { useApp } from "@/lib/app-context";
import {
  dayLabel,
  entriesForMonth,
  entryExcerpt,
  entryTitle,
  monthKey,
  monthName,
  moodColor,
  photosForEntry,
  shortMonthName,
  todayISO,
} from "@/lib/diary";
import type { DiaryEntry, MediaItem } from "@/lib/types";

export default function DiaryPage() {
  const {
    ready,
    profile,
    diaryEntries,
    media,
    editions,
    savedFutures,
    createEdition,
  } = useApp();
  const [composer, setComposer] = useState<{ entry: DiaryEntry | null } | null>(null);
  const [readerId, setReaderId] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edition");
    if (id && editions.some((edition) => edition.id === id)) setReaderId(id);
  }, [editions]);

  const groups = useMemo(() => {
    const months = Array.from(new Set(diaryEntries.map((entry) => monthKey(entry.date))))
      .sort()
      .reverse();
    return months.map((month) => ({
      month,
      entries: entriesForMonth(diaryEntries, month),
    }));
  }, [diaryEntries]);

  const latestEdition = editions[0] ?? null;
  const readerEdition = editions.find((edition) => edition.id === readerId) ?? null;
  const heroMonth = latestEdition?.month ?? groups[0]?.month ?? monthKey(todayISO());
  const heroEntries = useMemo(
    () => entriesForMonth(diaryEntries, heroMonth),
    [diaryEntries, heroMonth]
  );
  const heroEdition = editions.find((edition) => edition.month === heroMonth) ?? null;
  const heroCoverEntry =
    heroEntries.find((entry) => entry.id === heroEdition?.coverEntryId) ??
    heroEntries.find((entry) => entry.mediaIds.length > 0) ??
    heroEntries[0] ??
    null;
  const heroPhoto = heroCoverEntry ? photosForEntry(heroCoverEntry, media)[0] ?? null : null;
  const heroPhotoCount = heroEntries.reduce((sum, entry) => sum + entry.mediaIds.length, 0);

  function openMonth(month: string) {
    const existing = editions.find((edition) => edition.month === month);
    if (existing) {
      setReaderId(existing.id);
      return;
    }
    const created = createEdition(month);
    if (created) setReaderId(created.id);
  }

  function closeReader() {
    setReaderId(null);
    if (window.location.search.includes("edition=")) {
      window.history.replaceState(null, "", "/diary");
    }
  }

  if (!ready || !profile) return null;

  return (
    <div className="space-y-10 pb-4">
      <PageHeader
        eyebrow="Diary"
        title={
          <>
            A private magazine
            <br />
            <span className="text-gradient">of your real life.</span>
          </>
        }
        description="Alongside the futures you test, keep what actually happens — then print the month."
        action={
          <div className="flex flex-col items-end gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 px-3 py-1.5 text-[10.5px] text-ink-soft">
              <Lock size={11} /> Private
            </span>
            <button
              type="button"
              onClick={() => setComposer({ entry: null })}
              className="pill pill-primary !min-h-[42px] !px-4 text-[12.5px]"
            >
              <PenLine size={14} />
              New entry
            </button>
          </div>
        }
      />

      <section className="grid gap-6 lg:grid-cols-[286px_minmax(0,1fr)] lg:items-center lg:gap-10">
        <div className="mx-auto w-full max-w-[286px]">
          <DiaryCover
            month={heroMonth}
            photo={heroPhoto}
            entriesCount={heroEntries.length}
          />
        </div>

        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brick/25 bg-brick/[0.07] px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-brick/85">
            {heroEdition ? "Latest edition" : heroEntries.length > 0 ? "Ready to print" : "First edition"}
          </span>
          <h2 className="mt-3 font-serif text-[29px] leading-[1.03] text-ink sm:text-[34px]">
            {heroEdition
              ? heroEdition.title
              : heroEntries.length > 0
                ? `Your ${shortMonthName(heroMonth)} issue is ready.`
                : "Nothing printed yet."}
          </h2>
          <p className="mt-2 max-w-[46ch] text-[13px] leading-relaxed text-ink-soft">
            {heroEdition
              ? `${heroEntries.length} ${heroEntries.length === 1 ? "page" : "pages"} from the month, ready to read one spread at a time. New pages join automatically.`
              : heroEntries.length > 0
                ? "Assemble the pages you have kept into a private edition. You can keep writing afterwards — the issue grows with you."
                : "Your first edition assembles from everything you keep. One photo or one honest paragraph is enough to start."}
          </p>

          {heroEntries.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] uppercase tracking-[0.14em] text-ink-soft">
              <span>
                {heroEntries.length} {heroEntries.length === 1 ? "entry" : "entries"}
              </span>
              <span className="text-ink/25">·</span>
              <span>
                {heroPhotoCount} {heroPhotoCount === 1 ? "photo" : "photos"}
              </span>
              <span className="text-ink/25">·</span>
              <span>{monthName(heroMonth)}</span>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2.5">
            {heroEdition ? (
              <button
                type="button"
                onClick={() => setReaderId(heroEdition.id)}
                className="pill pill-primary"
              >
                <BookOpen size={15} />
                Read the edition
              </button>
            ) : heroEntries.length > 0 ? (
              <button
                type="button"
                onClick={() => openMonth(heroMonth)}
                className="pill pill-primary"
              >
                <Sparkles size={15} />
                Make the {shortMonthName(heroMonth)} edition
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setComposer({ entry: null })}
                className="pill pill-primary"
              >
                <PenLine size={15} />
                Write the first page
              </button>
            )}
            {heroEntries.length > 0 ? (
              <button
                type="button"
                onClick={() => setComposer({ entry: null })}
                className="pill pill-ghost"
              >
                <Plus size={15} />
                Add a page
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {editions.length > 0 ? (
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="eyebrow">Editions</h2>
            <span className="text-[10.5px] text-ink-soft">
              {editions.length} {editions.length === 1 ? "issue" : "issues"}
            </span>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
            {editions.map((edition) => {
              const editionEntries = entriesForMonth(diaryEntries, edition.month);
              const coverEntry =
                editionEntries.find((entry) => entry.id === edition.coverEntryId) ??
                editionEntries.find((entry) => entry.mediaIds.length > 0) ??
                editionEntries[0] ??
                null;
              const photo = coverEntry ? photosForEntry(coverEntry, media)[0] ?? null : null;
              return (
                <button
                  key={edition.id}
                  type="button"
                  onClick={() => setReaderId(edition.id)}
                  className="group w-[134px] shrink-0 text-left"
                >
                  <DiaryCover
                    month={edition.month}
                    photo={photo}
                    entriesCount={editionEntries.length}
                    compact
                  />
                  <p className="mt-2 truncate text-[11.5px] font-semibold text-ink">
                    {shortMonthName(edition.month)}
                  </p>
                  <p className="text-[10px] text-ink-soft">
                    {editionEntries.length} {editionEntries.length === 1 ? "page" : "pages"}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {groups.length === 0 ? (
        <EmptyDiary onWrite={() => setComposer({ entry: null })} />
      ) : (
        <div className="space-y-9">
          {groups.map((group) => {
            const edition = editions.find((item) => item.month === group.month) ?? null;
            return (
              <section key={group.month}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="eyebrow">{monthName(group.month)}</h2>
                    <p className="mt-1 text-[10.5px] text-ink-soft">
                      {group.entries.length} {group.entries.length === 1 ? "page" : "pages"}
                      {edition ? " · printed" : ""}
                    </p>
                  </div>
                  {edition ? (
                    <button
                      type="button"
                      onClick={() => setReaderId(edition.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-rust transition hover:bg-rust/[0.06]"
                    >
                      Read the issue <ChevronRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openMonth(group.month)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-rust transition hover:bg-rust/[0.06]"
                    >
                      Make the edition <Sparkles size={13} />
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {group.entries.map((entry) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      media={media}
                      onOpen={() => setComposer({ entry })}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setComposer({ entry: null })}
                    className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-[26px] border border-dashed border-ink/20 bg-surface/35 p-5 text-ink-soft transition hover:border-olive hover:bg-olive/[0.05] hover:text-ink"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-full border border-ink/10 bg-surface">
                      <Plus size={18} />
                    </span>
                    <span className="text-[12px] font-semibold">Add another page</span>
                    <span className="max-w-[22ch] text-center text-[10.5px] leading-relaxed">
                      One photo. One line. What do you want to remember?
                    </span>
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <p className="border-t border-ink/8 pt-5 text-[10.5px] leading-relaxed text-ink/45">
        Private by default. Entries and photos are saved to your account and open on every device
        you sign in from. Nothing is shared without you.
      </p>

      {readerEdition ? (
        <EditionReader
          key={readerEdition.id}
          edition={readerEdition}
          entries={[...entriesForMonth(diaryEntries, readerEdition.month)].reverse()}
          media={media}
          savedFutures={savedFutures}
          onClose={closeReader}
        />
      ) : null}

      {composer ? (
        <DiaryComposer
          key={composer.entry?.id ?? "new"}
          entry={composer.entry}
          photos={composer.entry ? photosForEntry(composer.entry, media) : []}
          onClose={() => setComposer(null)}
        />
      ) : null}
    </div>
  );
}

function DiaryCover({
  month,
  photo,
  entriesCount,
  compact = false,
}: {
  month: string;
  photo: MediaItem | null;
  entriesCount: number;
  compact?: boolean;
}) {
  return (
    <div
      className={`paper relative flex flex-col overflow-hidden rounded-[14px] ${
        compact ? "px-3.5 pb-3.5 pt-3.5" : "px-6 pb-6 pt-7"
      }`}
      style={{ aspectRatio: "3 / 4" }}
    >
      <div className="flex items-center justify-between">
        <p
          className={`paper-serif uppercase tracking-[0.28em] text-[#6c5b44] ${
            compact ? "text-[6.5px]" : "text-[9px]"
          }`}
        >
          Life/OS
        </p>
        <p className={`uppercase tracking-[0.2em] text-[#8a7860] ${compact ? "text-[6px]" : "text-[8px]"}`}>
          Vol. 01
        </p>
      </div>

      {photo ? (
        <div className={`overflow-hidden rounded-[3px] border border-black/10 ${compact ? "mt-3" : "mt-5"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.storagePath}
            alt=""
            className={`w-full object-cover ${compact ? "h-[74px]" : "h-[138px]"}`}
            draggable={false}
          />
        </div>
      ) : (
        <div
          className={`grid place-items-center border border-[#1b150e]/15 ${
            compact ? "mt-3 h-[74px]" : "mt-5 h-[138px]"
          }`}
        >
          <span
            className={`paper-serif italic leading-none text-[#a3231f] ${
              compact ? "text-[32px]" : "text-[58px]"
            }`}
          >
            {entriesCount.toString().padStart(2, "0")}
          </span>
        </div>
      )}

      <p
        className={`uppercase tracking-[0.24em] text-[#8a7860] ${compact ? "mt-3 text-[6px]" : "mt-5 text-[8px]"}`}
      >
        {monthName(month)}
      </p>
      <h3
        className={`paper-serif mt-1.5 leading-[0.96] text-[#1b150e] ${
          compact ? "text-[15px]" : "text-[31px]"
        }`}
      >
        The month
        <br />
        in moments.
      </h3>

      <div className="mt-auto">
        <div className="h-px w-10 bg-[#1b150e]/25" />
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <span
            className={`uppercase tracking-[0.18em] text-[#8a7860] ${
              compact ? "text-[5.5px]" : "text-[7.5px]"
            }`}
          >
            {entriesCount} {entriesCount === 1 ? "entry" : "entries"} · private
          </span>
          <Sparkles size={compact ? 9 : 12} className="text-[#8a7860]" />
        </div>
      </div>
    </div>
  );
}

function EntryCard({
  entry,
  media,
  onOpen,
}: {
  entry: DiaryEntry;
  media: MediaItem[];
  onOpen: () => void;
}) {
  const photos = photosForEntry(entry, media);
  const cover = photos[0];
  const excerpt = entryExcerpt(entry);
  const day = dayLabel(entry.date);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group overflow-hidden rounded-[26px] border border-ink/8 bg-surface text-left shadow-[0_2px_8px_rgba(43,29,23,0.10)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-20px_rgba(43,29,23,0.4)]"
    >
      {cover ? (
        <div className="aspect-[16/9] overflow-hidden bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cover.storagePath}
            alt=""
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
            draggable={false}
          />
        </div>
      ) : (
        <div className="flex h-[92px] items-center justify-center bg-sand/60">
          <span
            className="font-serif text-[44px] italic leading-none"
            style={{ color: moodColor(entry.mood) }}
          >
            {day.split(" ")[0].padStart(2, "0")}
          </span>
        </div>
      )}

      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft">{day}</p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/[0.04] px-2 py-1 text-[9.5px] font-medium text-ink-soft">
            <span
              aria-hidden
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: moodColor(entry.mood) }}
            />
            {entry.mood}
          </span>
        </div>
        <h3 className="mt-2 font-serif text-[21px] leading-tight text-ink">
          {entryTitle(entry)}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-ink-soft">
          {excerpt || "No words for this one. The photo says enough."}
        </p>
        <div className="mt-3 flex items-center gap-3 text-[10px] text-ink-soft">
          {photos.length > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Camera size={11} /> {photos.length}
            </span>
          ) : null}
          {entry.location ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin size={11} />
              <span className="truncate">{entry.location}</span>
            </span>
          ) : null}
          <span className="ml-auto inline-flex items-center gap-1 font-semibold text-rust opacity-0 transition group-hover:opacity-100">
            <PenLine size={11} /> Edit
          </span>
        </div>
      </div>
    </button>
  );
}

function EmptyDiary({ onWrite }: { onWrite: () => void }) {
  const prompts = [
    "What did you notice today that you don’t want to forget?",
    "A small detour that changed the shape of the week.",
    "One photo from the day, and why you kept it.",
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-3">
      {prompts.map((prompt, index) => (
        <button
          key={prompt}
          type="button"
          onClick={onWrite}
          className="group rounded-[26px] border border-ink/8 bg-surface/65 p-5 text-left transition hover:border-ink/15 hover:bg-surface"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-cream font-serif text-[15px] italic text-rust">
            {index + 1}
          </span>
          <p className="mt-4 font-serif text-[18px] leading-snug text-ink">{prompt}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-semibold text-rust">
            Start here <ChevronRight size={12} />
          </span>
        </button>
      ))}
    </section>
  );
}
