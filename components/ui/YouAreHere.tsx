import Image from "next/image";
import { withBase } from "@/lib/site";

export function YouAreHere({
  label = true,
  size = 24,
  className = "",
}: {
  label?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 text-ink ${className}`}>
      <Image
        src={withBase("/stickers/pin.webp")}
        alt=""
        width={size}
        height={size}
        unoptimized
        draggable={false}
        className="shrink-0 object-contain drop-shadow-[0_1px_1px_rgba(43,29,23,0.18)]"
        style={{ width: size * 1.35, height: size * 1.35 }}
      />
      {label ? (
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">
          You are here
        </span>
      ) : null}
    </span>
  );
}

export function PinMark({
  size = 22,
  color = "#c9962b",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg width={size} height={size * 1.3} viewBox="0 0 24 32" aria-hidden>
      <path
        d="M12 1.5C6.2 1.5 1.7 6 1.7 11.6c0 7.2 8.4 13.1 10.3 18.9 1.9-5.8 10.3-11.7 10.3-18.9C22.3 6 17.8 1.5 12 1.5Z"
        fill={color}
      />
      <circle cx="12" cy="11.4" r="4.1" fill="#fbf6ec" />
    </svg>
  );
}
