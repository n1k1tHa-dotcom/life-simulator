import type { HTMLAttributes } from "react";

const TONES = {
  surface: "bg-surface text-ink border border-ink/8",
  cream: "bg-cream text-ink border border-ink/10",
  sand: "bg-sand text-ink border border-ink/8",
  rust: "bg-rust text-surface",
  brick: "bg-brick text-surface",
  olive: "bg-olive text-surface",
  mustard: "bg-mustard text-ink",
  ink: "bg-ink text-surface",
} as const;

export type TileTone = keyof typeof TONES;

const NOTCHES = {
  tr: "-right-3 -top-3",
  tl: "-left-3 -top-3",
  br: "-right-3 -bottom-3",
  bl: "-left-3 -bottom-3",
} as const;

/**
 * A bento tile: chunky radius, soft paper shadow, optional concave notch where
 * two tiles meet. Colours are flat — no gradients or glow anywhere.
 */
export function Tile({
  tone = "surface",
  notch,
  className = "",
  children,
  ...rest
}: {
  tone?: TileTone;
  notch?: keyof typeof NOTCHES;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`relative rounded-[30px] shadow-[0_2px_8px_rgba(43,29,23,0.10)] ${TONES[tone]} ${className}`}
      {...rest}
    >
      {notch ? (
        <span aria-hidden className={`tile-notch ${NOTCHES[notch]}`} />
      ) : null}
      {children}
    </div>
  );
}
