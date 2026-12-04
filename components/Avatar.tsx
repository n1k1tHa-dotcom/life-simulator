import { initialsOf } from "@/lib/format";

export function Avatar({
  name,
  size = 38,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`grid place-items-center rounded-full border border-ink/10 bg-sand text-[11px] font-semibold tracking-wide text-ink ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {initialsOf(name)}
    </span>
  );
}
