"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { moduleIcon } from "@/components/ModuleIcon";
import { formatDate } from "@/lib/format";
import type { Decision } from "@/lib/types";
import { futureHref } from "@/lib/site";

export function horizonLabel(months: number): string {
  if (months % 12 === 0 && months >= 12) {
    const years = months / 12;
    return `${years}-year comparison`;
  }
  return `${months}-month comparison`;
}

export function RecentSimulations({ decisions }: { decisions: Decision[] }) {
  const recent = [...decisions]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="eyebrow">Recent simulations</h2>
        <Link href="/futures" className="text-[11px] text-white/40 transition hover:text-white">
          View all
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="glass-soft px-4 py-5 text-[12.5px] text-white/40">
          No simulations yet. Your first comparison will appear here.
        </div>
      ) : (
        <div className="glass divide-y divide-white/[0.06] overflow-hidden">
          {recent.map((decision) => {
            const Icon = moduleIcon(decision.module);
            return (
              <Link
                key={decision.id}
                href={futureHref(decision.id)}
                className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-white/[0.03]"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-white/65">
                  <Icon size={15} strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-white/90">
                    {decision.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-white/38">
                    {horizonLabel(decision.horizonMonths)} · {decision.pathCount} paths ·{" "}
                    {formatDate(decision.createdAt)}
                  </span>
                </span>
                <ChevronRight size={15} className="shrink-0 text-white/25" />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
