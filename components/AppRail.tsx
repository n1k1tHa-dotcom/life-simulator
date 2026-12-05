"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, GitFork, House, Plus, Search, User } from "lucide-react";
import { Logo } from "@/components/Logo";

const ITEMS = [
  { href: "/home", label: "Home", icon: House },
  { href: "/futures", label: "Futures", icon: GitFork },
  { href: "/diary", label: "Diary", icon: BookOpen },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function AppRail() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside
      className="fixed left-0 top-0 z-40 hidden h-dvh w-[88px] flex-col items-center border-r border-ink/8 bg-cream/70 py-6 lg:flex"
      aria-label="Primary"
    >
      <Logo withWordmark={false} />

      <nav className="mt-9 flex w-full flex-col gap-1.5 px-3">
        {ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group flex min-h-[58px] flex-col items-center justify-center gap-1.5 rounded-[18px] transition-colors ${
                active ? "bg-surface text-ink shadow-[0_2px_8px_rgba(43,29,23,0.08)]" : "text-ink-soft hover:bg-surface/60 hover:text-ink"
              }`}
            >
              <Icon size={21} strokeWidth={1.9} />
              <span className="text-[9px] font-semibold tracking-[0.06em]">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-3">
        <Link
          href="/futures/new"
          aria-label="New decision"
          className="grid h-12 w-12 place-items-center rounded-full bg-olive text-surface shadow-[0_6px_16px_-8px_rgba(43,29,23,0.6)] transition-transform hover:scale-105 active:scale-95"
        >
          <Plus size={22} strokeWidth={2.1} />
        </Link>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("lifeos:command"))}
          aria-label="Open command bar"
          className="grid h-11 w-11 place-items-center rounded-full text-ink-soft transition-colors hover:bg-surface hover:text-ink"
        >
          <Search size={19} strokeWidth={1.9} />
        </button>
        <span className="pb-1 text-[8.5px] font-semibold uppercase tracking-[0.16em] text-ink-soft/70">
          ⌘K
        </span>
      </div>
    </aside>
  );
}
