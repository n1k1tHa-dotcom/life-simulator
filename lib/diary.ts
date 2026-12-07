import type { DiaryEntry, DiaryPhotoInput, MediaItem } from "./types";

export const MOODS = [
  { label: "Light", color: "#c9962b" },
  { label: "Grounded", color: "#6b7a2e" },
  { label: "Restless", color: "#9a4f2a" },
  { label: "Proud", color: "#a3231f" },
  { label: "Heavy", color: "#6b5a4e" },
  { label: "Curious", color: "#2b1d17" },
] as const;

export function moodColor(mood: string): string {
  return MOODS.find((item) => item.label === mood)?.color ?? "#6b5a4e";
}

export function todayISO(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function monthKey(dateISO: string): string {
  return dateISO.slice(0, 7);
}

export function monthName(month: string): string {
  const date = new Date(`${month}-01T12:00:00`);
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function shortMonthName(month: string): string {
  const date = new Date(`${month}-01T12:00:00`);
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function dayLabel(dateISO: string, withYear = false): string {
  const date = new Date(`${dateISO}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateISO;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export function photosForEntry(entry: DiaryEntry, media: MediaItem[]): MediaItem[] {
  const byId = new Map(media.map((item) => [item.id, item]));
  return entry.mediaIds
    .map((id) => byId.get(id))
    .filter((item): item is MediaItem => Boolean(item && item.kind === "photo"));
}

export function entriesForMonth(entries: DiaryEntry[], month: string): DiaryEntry[] {
  return entries
    .filter((entry) => entry.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.createdAt < b.createdAt ? 1 : -1));
}

export function entryTitle(entry: DiaryEntry): string {
  return entry.title.trim() || "A day worth keeping";
}

export function entryExcerpt(entry: DiaryEntry, limit = 160): string {
  const text = entry.body.replace(/\s+/g, " ").trim();
  if (text.length <= limit) return text;
  return `${text.slice(0, limit).trimEnd()}…`;
}

/**
 * Compress a phone photo before it goes into localStorage. Keeps the diary
 * usable without a storage backend, and keeps uploads quick when Supabase is
 * wired in later.
 */
export async function preparePhoto(file: File): Promise<DiaryPhotoInput> {
  if (!file.type.startsWith("image/")) {
    throw new Error("That file is not a photo.");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("That photo is too large. Pick one under 25 MB.");
  }

  const bitmap = await loadBitmap(file);
  const maxEdge = 1000;
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the photo.");
  context.drawImage(bitmap, 0, 0, width, height);
  if ("close" in bitmap) bitmap.close();
  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.66),
    width,
    height,
  };
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      // Fall through to the <img> decoder.
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      if (typeof createImageBitmap === "function") {
        createImageBitmap(image)
          .then(resolve)
          .catch(() => {
            image.width > 0 ? resolve(image as unknown as ImageBitmap) : reject(new Error("bad image"));
          });
      } else {
        resolve(image as unknown as ImageBitmap);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That photo could not be read. Try a JPG or PNG."));
    };
    image.src = url;
  });
}
