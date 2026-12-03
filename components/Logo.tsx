import Link from "next/link";

export function Logo({
  withWordmark = true,
  href = "/home",
}: {
  withWordmark?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-[44px] items-center gap-2.5"
      aria-label="LIFE/OS home"
    >
      <span className="relative grid h-9 w-9 place-items-center rounded-[13px] border border-ink/10 bg-surface shadow-[0_1px_3px_rgba(43,29,23,0.12)]">
        <svg width="27" height="27" viewBox="0 0 32 32" aria-hidden>
          <path
            d="M16 3.4c-3.9 0-7 3.1-7 6.9 0 4.7 5.3 8.2 7 12.6 1.7-4.4 7-7.9 7-12.6 0-3.8-3.1-6.9-7-6.9Z"
            fill="#a3231f"
          />
          <circle cx="16" cy="10.3" r="2.8" fill="#fbf6ec" />
          <path
            d="M16 23v3.1M16 26.1c0 2.5-2.6 3.9-5.6 4.6M16 26.1c0 2.5 2.6 3.9 5.6 4.6"
            stroke="#6b7a2e"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </span>
      {withWordmark ? (
        <span className="font-display text-[15px] font-bold tracking-[0.12em] text-ink transition-colors group-hover:text-rust">
          LIFE<span className="text-rust">/</span>OS
        </span>
      ) : null}
    </Link>
  );
}
