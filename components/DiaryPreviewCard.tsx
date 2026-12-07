"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { formatMonthYear } from "@/lib/format";
import type { Edition } from "@/lib/types";

export function DiaryPreviewCard({ editions }: { editions: Edition[] }) {
  const latest = editions[0];

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="eyebrow">Your diary</h2>
        <Link href="/diary" className="text-[11px] text-white/40 transition hover:text-white">
          Open
        </Link>
      </div>

      <Link href="/diary" className="glass glass-hover block overflow-hidden">
        <div className="flex items-stretch gap-4 p-4">
          <div
            className="paper relative w-[92px] shrink-0 overflow-hidden rounded-[10px] px-3 py-3"
            style={{ transform: "rotate(-1.6deg)" }}
          >
            <p className="paper-serif text-[7px] uppercase tracking-[0.22em] text-[#6b5c47]">
              Life/OS
            </p>
            <p className="paper-serif mt-3 text-[19px] leading-[1.05] text-[#1d1710]">
              Vol.
              <br />
              01
            </p>
            <p className="mt-2 text-[6.5px] uppercase tracking-[0.16em] text-[#7a6a52]">
              {latest ? formatMonthYear(latest.createdAt) : "First edition"}
            </p>
            <div className="mt-2 h-px w-full bg-[#1d1710]/20" />
            <p className="mt-1.5 text-[6px] leading-[1.5] text-[#6b5c47]">
              The month in moments
            </p>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-white/35">
                <BookOpen size={11} />
                {latest ? "Latest edition" : "Not yet printed"}
              </div>
              <h3 className="mt-2 font-serif text-[19px] leading-tight text-white">
                {latest ? latest.title : "The first edition is yours to write."}
              </h3>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/40">
                {latest
                  ? "Swipe through the month like a photo book."
                  : "Photos, small moments and the decisions behind them — assembled into a private magazine."}
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-[11px] text-mint/80">
              {latest ? "Read the edition" : "Preview the diary"}
              <ArrowUpRight size={12} />
            </span>
          </div>
        </div>
      </Link>
    </section>
  );
}
