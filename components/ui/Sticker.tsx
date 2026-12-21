import Image from "next/image";
import type { ReactNode } from "react";
import { withBase } from "@/lib/site";

export type StickerName =
  | "trail"
  | "wallet"
  | "clock"
  | "briefcase"
  | "cap"
  | "target"
  | "butterfly"
  | "book"
  | "compass"
  | "pin";

/**
 * The supplied clay sticker set. Butterfly, book and compass use the vector
 * glyphs so their proportions stay true at every size.
 */
const IMAGE_STICKERS: Partial<Record<StickerName, string>> = {
  trail: "/stickers/signpost.webp",
  wallet: "/stickers/coin.webp",
  clock: "/stickers/clock.webp",
  briefcase: "/stickers/briefcase.webp",
  cap: "/stickers/cap.webp",
  target: "/stickers/target.webp",
  pin: "/stickers/pin.webp",
};

const GLYPHS: Record<StickerName, (accent: string) => ReactNode> = {
  trail: (accent) => (
    <>
      <path d="M12 20.5v-4.6c0-2.3 1.8-3.6 4.1-3.6H20" />
      <path d="M12 15.9c0-2.3-1.8-3.6-4.1-3.6H4" />
      <circle cx="12" cy="20.4" r="1.5" fill={accent} stroke="none" />
    </>
  ),
  wallet: (accent) => (
    <>
      <rect x="3" y="6.6" width="18" height="13" rx="4.2" />
      <path d="M3 10.4h18" />
      <circle cx="17.2" cy="15.2" r="1.35" fill={accent} stroke="none" />
      <path d="M6.6 6.6V6a3 3 0 0 1 3-3h6.8" />
    </>
  ),
  clock: (accent) => (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.1 2" />
      <circle cx="12" cy="12" r="1.2" fill={accent} stroke="none" />
    </>
  ),
  briefcase: (accent) => (
    <>
      <rect x="3" y="7.4" width="18" height="12.6" rx="4" />
      <path d="M9 7.4V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.4" />
      <path d="M3 12.4h18" />
      <rect x="10.4" y="11" width="3.2" height="2.8" rx="1.2" fill={accent} stroke="none" />
    </>
  ),
  cap: (accent) => (
    <>
      <path d="M3.2 9.6 12 5.2l8.8 4.4L12 14Z" fill={accent} fillOpacity="0.22" />
      <path d="M7.2 11.8v4.1c0 1.4 2.1 2.5 4.8 2.5s4.8-1.1 4.8-2.5v-4.1" />
      <path d="M20 10.2v5.4" />
    </>
  ),
  target: (accent) => (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <circle cx="12" cy="12" r="4.6" />
      <circle cx="12" cy="12" r="1.5" fill={accent} stroke="none" />
    </>
  ),
  butterfly: (accent) => (
    <>
      <path
        d="M12 10.9C10.6 7.3 7.8 5.2 5.9 6.1 3.9 7 4.4 10.4 6.2 11.8c1.4 1 3.4 1 5.8-.2Z"
        fill={accent}
        fillOpacity="0.26"
      />
      <path
        d="M12 10.9c1.4-3.6 4.2-5.7 6.1-4.8 2 .9 1.5 4.3-.3 5.7-1.4 1-3.4 1-5.8-.2Z"
        fill={accent}
        fillOpacity="0.26"
      />
      <path
        d="M12 12.6c-1.4 1-2.2 2.8-2.1 4.5.1 1.2.9 1.9 2.1 2.2"
        fill={accent}
        fillOpacity="0.16"
      />
      <path
        d="M12 12.6c1.4 1 2.2 2.8 2.1 4.5-.1 1.2-.9 1.9-2.1 2.2"
        fill={accent}
        fillOpacity="0.16"
      />
      <path d="M12 10.4v7.6" />
      <path d="M12 10.4 10.2 8M12 10.4 13.8 8" />
    </>
  ),
  book: (accent) => (
    <>
      <path d="M12 7.1c-2-1.6-5-2.1-8-1.7v11.2c3-.4 6 .1 8 1.7 2-1.6 5-2.1 8-1.7V5.4c-3-.4-6 .1-8 1.7Z" />
      <path d="M12 7.1v11.2" />
      <path d="M4 9.4c2 .1 4 .6 5.6 1.5" stroke={accent} />
    </>
  ),
  compass: (accent) => (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path
        d="m15.1 8.9-1.7 4.5-4.5 1.7 1.7-4.5Z"
        fill={accent}
        stroke="none"
      />
      <circle cx="12" cy="12" r="0.9" fill="#fbf6ec" stroke="none" />
    </>
  ),
  pin: (accent) => (
    <>
      <path
        d="M12 2.6c-4.4 0-7.9 3.4-7.9 7.7 0 5.4 6.6 10.2 7.9 14.1 1.3-3.9 7.9-8.7 7.9-14.1 0-4.3-3.5-7.7-7.9-7.7Z"
        fill={accent}
        stroke="none"
      />
      <circle cx="12" cy="10.2" r="2.7" fill="#fbf6ec" stroke="none" />
    </>
  ),
};

/**
 * Die-cut paper sticker: a cream blob with a hand-drawn pictogram. Stands in
 * for the illustrated sticker set until the artwork arrives.
 */
export function Sticker({
  name,
  size = 46,
  accent = "#a3231f",
  className = "",
}: {
  name: StickerName;
  size?: number;
  accent?: string;
  className?: string;
}) {
  const source = IMAGE_STICKERS[name];

  if (source) {
    return (
      <span
        className={`relative inline-grid shrink-0 place-items-center ${className}`}
        style={{ width: size, height: size }}
        aria-hidden
      >
        <span
          className="absolute inset-0 rounded-[46%_54%_44%_56%/54%_44%_56%_46%] bg-surface shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_2px_6px_rgba(43,29,23,0.18)] ring-1 ring-ink/5"
          style={{ transform: "rotate(-4deg)" }}
        />
        <Image
          src={withBase(source)}
          alt=""
          width={size}
          height={size}
          unoptimized
          draggable={false}
          className="relative h-[88%] w-[88%] object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <span
        className="absolute inset-0 rounded-[46%_54%_44%_56%/54%_44%_56%_46%] bg-surface shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_2px_6px_rgba(43,29,23,0.18)] ring-1 ring-ink/5"
        style={{ transform: "rotate(-4deg)" }}
      />
      <svg
        viewBox="0 0 24 24"
        width={size * 0.74}
        height={size * 0.74}
        fill="none"
        stroke="#2b1d17"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="relative"
      >
        {GLYPHS[name](accent)}
      </svg>
    </span>
  );
}
