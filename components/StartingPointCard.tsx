"use client";

import Link from "next/link";
import { PencilLine } from "lucide-react";
import { formatHoursPerDay, formatINRCompact } from "@/lib/format";
import type { Profile } from "@/lib/types";

export function StartingPointCard({ profile }: { profile: Profile }) {
  const statusLabel = profile.status === "student" ? "University student" : "Employed";

  return (
    <section className="glass relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-16 -top-24 h-48 w-48 rounded-full bg-mint/[0.14] blur-[60px]" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-40 w-40 rounded-full bg-violet/[0.12] blur-[60px]" />

      <div className="relative flex items-center justify-between">
        <p className="eyebrow">Current reality</p>
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-[11px] text-white/40 transition hover:text-white"
        >
          <PencilLine size={11} /> Edit
        </Link>
      </div>

      <div className="relative mt-4 grid grid-cols-3 gap-2.5">
        <Metric label="Savings" value={formatINRCompact(profile.savings)} />
        <Metric label="Free time" value={formatHoursPerDay(profile.freeHoursPerDay)} />
        <Metric label="Status" value={profile.status === "student" ? "Student" : "Employed"} />
      </div>

      <div className="relative mt-4 flex items-start gap-2 border-t border-white/[0.07] pt-3.5">
        <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-mint shadow-[0_0_8px_rgba(92,242,189,0.9)]" />
        <p className="text-[12.5px] leading-relaxed text-white/55">
          <span className="text-white/75">{statusLabel}</span>
          <span className="text-white/25"> · Goal: </span>
          <span className="text-white/80">{profile.goal || "not set yet"}</span>
        </p>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3 py-3">
      <p className="font-serif text-[17px] leading-tight tracking-tight text-white">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-white/35">{label}</p>
    </div>
  );
}
