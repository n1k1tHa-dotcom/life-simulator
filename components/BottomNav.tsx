"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, GitFork, House, Plus, User } from "lucide-react";

const TABS = [
  { href: "/home", label: "Home", icon: House },
  { href: "/futures", label: "Futures", icon: GitFork },
  { href: "/diary", label: "Diary", icon: BookOpen },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 safe-bottom lg:hidden" aria-label="Primary">
      <div className="mx-auto mb-3 w-[calc(100%-24px)] max-w-[520px]">
        <div className="relative flex items-stretch justify-between gap-0.5 rounded-[26px] border border-ink/10 bg-surface px-1.5 pb-1.5 pt-1.5 shadow-[0_10px_30px_-16px_rgba(43,29,23,0.5)]">
          {TABS.slice(0, 2).map((tab) => (
            <NavItem key={tab.href} {...tab} active={isActive(tab.href)} />
          ))}

          <Link
            href="/futures/new"
            aria-label="New decision"
            className="relative -mt-7 flex w-[64px] shrink-0 flex-col items-center"
          >
            <span className="grid h-[58px] w-[58px] place-items-center rounded-full bg-olive text-surface shadow-[0_6px_18px_-6px_rgba(43,29,23,0.55)] ring-[5px] ring-cream transition-transform duration-200 active:scale-95">
              <Plus size={26} strokeWidth={2.1} />
            </span>
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-soft">
              New
            </span>
          </Link>

          {TABS.slice(2).map((tab) => (
            <NavItem key={tab.href} {...tab} active={isActive(tab.href)} />
          ))}
        </div>
      </div>
    </nav>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof House;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 rounded-[18px] px-1 py-1.5 transition-colors hover:bg-sand/60"
    >
      <span
        className={`grid h-7 w-10 place-items-center rounded-full transition-colors ${
          active ? "bg-sand text-ink" : "text-ink-soft"
        }`}
      >
        <Icon size={20} strokeWidth={1.9} />
      </span>
      <span
        className={`text-[9.5px] font-medium tracking-wide ${
          active ? "text-ink" : "text-ink-soft"
        }`}
      >
        {label}
      </span>
    </Link>
  );
}
