"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { CalendarDays, Camera, ImagePlus, Loader2, MapPin, Trash2, X } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { MOODS, preparePhoto, todayISO } from "@/lib/diary";
import type { DiaryEntry, DiaryPhotoInput, MediaItem } from "@/lib/types";

interface DraftPhoto {
  key: string;
  existingId?: string;
  dataUrl: string;
  width: number;
  height: number;
}

function toDraft(photo: MediaItem): DraftPhoto {
  return {
    key: photo.id,
    existingId: photo.id,
    dataUrl: photo.storagePath,
    width: photo.width,
    height: photo.height,
  };
}

function toInput(photo: DraftPhoto): DiaryPhotoInput {
  return { dataUrl: photo.dataUrl, width: photo.width, height: photo.height };
}

export function DiaryComposer({
  entry,
  photos,
  onClose,
}: {
  entry: DiaryEntry | null;
  photos: MediaItem[];
  onClose: () => void;
}) {
  const {
    createDiaryEntry,
    updateDiaryEntry,
    deleteDiaryEntry,
    addDiaryPhotos,
    removeDiaryMedia,
  } = useApp();
  const [date, setDate] = useState(entry?.date ?? todayISO());
  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.body ?? "");
  const [mood, setMood] = useState(entry?.mood || "Grounded");
  const [location, setLocation] = useState(entry?.location ?? "");
  const [draftPhotos, setDraftPhotos] = useState<DraftPhoto[]>(() => photos.map(toDraft));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => titleRef.current?.focus(), 120);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const canSave = Boolean(title.trim() || body.trim() || draftPhotos.length > 0) && !busy;

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const room = Math.max(0, 4 - draftPhotos.length);
    if (room === 0) {
      setError("Four photos is the limit for one page.");
      return;
    }
    setBusy(true);
    try {
      const prepared: DraftPhoto[] = [];
      for (const file of Array.from(files).slice(0, room)) {
        const photo = await preparePhoto(file);
        prepared.push({
          key: `new_${Date.now()}_${prepared.length}`,
          dataUrl: photo.dataUrl,
          width: photo.width,
          height: photo.height,
        });
      }
      setDraftPhotos((current) => [...current, ...prepared]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That photo could not be added.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function save() {
    if (!canSave) return;
    const fields = {
      date,
      title: title.trim() || "A day worth keeping",
      body: body.trim(),
      mood,
      location: location.trim() || null,
    };
    const added = draftPhotos.filter((photo) => !photo.existingId);
    const keptIds = new Set(
      draftPhotos.flatMap((photo) => (photo.existingId ? [photo.existingId] : []))
    );

    let saved = true;
    if (entry) {
      saved = updateDiaryEntry(entry.id, fields);
      if (saved) {
        for (const photo of photos) {
          if (!keptIds.has(photo.id)) removeDiaryMedia(photo.id);
        }
        if (added.length > 0) saved = addDiaryPhotos(entry.id, added.map(toInput));
      }
    } else {
      saved = Boolean(createDiaryEntry({ ...fields, photos: added.map(toInput) }));
    }

    if (!saved) {
      setError(
        "This browser is out of space, so nothing was saved. Delete an old photo or entry, then try again."
      );
      return;
    }
    onClose();
  }

  function removeEntry() {
    if (!entry) return;
    if (!window.confirm("Delete this page? The photos on it will be removed too.")) return;
    deleteDiaryEntry(entry.id);
    onClose();
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] overflow-y-auto bg-ink/45 backdrop-blur-sm sm:py-8"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="diary-composer-title"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto min-h-dvh w-full bg-cream pb-8 shadow-[0_30px_90px_-30px_rgba(43,29,23,0.6)] sm:min-h-0 sm:max-w-[720px] sm:rounded-[34px]"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-t-[inherit] border-b border-ink/8 bg-cream/95 px-4 py-3 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diary editor"
            className="grid h-11 w-11 place-items-center rounded-full text-ink-soft transition hover:bg-sand hover:text-ink"
          >
            <X size={18} />
          </button>
          <div className="min-w-0 text-center">
            <p id="diary-composer-title" className="eyebrow">
              {entry ? "Edit page" : "New page"}
            </p>
            <p className="mt-0.5 truncate font-serif text-[15px] italic text-ink-soft">
              {entry ? "Keep it honest." : "What actually happened?"}
            </p>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={!canSave}
            className="pill pill-primary !min-h-[40px] !px-4 text-[12px] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save
          </button>
        </header>

        <div className="space-y-6 px-4 pt-6 sm:px-8 sm:pt-8">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
            <input
              ref={titleRef}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Give the day a title"
              aria-label="Entry title"
              maxLength={90}
              className="field !min-h-[58px] font-display text-[22px] font-semibold tracking-[-0.02em]"
            />
            <label className="relative flex items-center gap-2 rounded-[18px] border border-ink/14 bg-surface/80 px-4">
              <CalendarDays size={16} className="shrink-0 text-ink-soft" />
              <span className="sr-only">Date</span>
              <input
                type="date"
                value={date}
                max={todayISO()}
                onChange={(event) => setDate(event.target.value)}
                className="min-h-[54px] w-full bg-transparent text-[13px] text-ink outline-none"
              />
            </label>
          </div>

          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="What happened? What did you notice? What do you want to remember?"
            aria-label="Entry text"
            rows={7}
            className="field min-h-[180px] leading-relaxed"
          />

          <div>
            <p className="eyebrow mb-2.5">How did it feel?</p>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  data-active={mood === item.label}
                  onClick={() => setMood(item.label)}
                  className="chip"
                >
                  <span
                    aria-hidden
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <label className="relative flex items-center gap-2.5 rounded-[18px] border border-ink/14 bg-surface/80 px-4">
            <MapPin size={16} className="shrink-0 text-ink-soft" />
            <span className="sr-only">Place</span>
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Where were you? (optional)"
              maxLength={80}
              className="min-h-[52px] w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-ink/35"
            />
          </label>

          <div>
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <p className="eyebrow">Photographs</p>
              <span className="text-[10.5px] text-ink-soft">{draftPhotos.length} / 4</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {draftPhotos.map((photo) => (
                <div
                  key={photo.key}
                  className="group relative aspect-square overflow-hidden rounded-[18px] border border-ink/10 bg-sand"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.dataUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftPhotos((current) => current.filter((item) => item.key !== photo.key))
                    }
                    aria-label="Remove photo"
                    className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-ink/70 text-surface backdrop-blur transition hover:bg-brick"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}

              {draftPhotos.length < 4 ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={busy}
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-ink/25 bg-surface/50 text-ink-soft transition hover:border-olive hover:bg-olive/[0.06] hover:text-ink disabled:opacity-60"
                >
                  {busy ? <Loader2 size={20} className="animate-spin" /> : <ImagePlus size={20} />}
                  <span className="text-[11px] font-medium">
                    {busy ? "Preparing…" : "Add photo"}
                  </span>
                </button>
              ) : null}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => void addFiles(event.target.files)}
            />
            <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] leading-relaxed text-ink-soft">
              <Camera size={12} />
              Photos are compressed and saved with your entries.
            </p>
            {error ? (
              <p role="alert" className="mt-2 text-[11.5px] font-medium text-brick">
                {error}
              </p>
            ) : null}
          </div>

          <div className="border-t border-ink/8 pt-5">
            <button
              type="button"
              onClick={save}
              disabled={!canSave}
              className="pill pill-primary w-full disabled:cursor-not-allowed disabled:opacity-40"
            >
              {entry ? "Save changes" : "Add to the diary"}
            </button>
            {entry ? (
              <button
                type="button"
                onClick={removeEntry}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-[12px] font-medium text-brick transition hover:bg-brick/[0.06]"
              >
                <Trash2 size={14} />
                Delete this page
              </button>
            ) : null}
          </div>
        </div>
      </motion.section>
    </div>,
    document.body
  );
}
