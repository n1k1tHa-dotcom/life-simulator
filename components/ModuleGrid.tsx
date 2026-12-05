"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MODULES } from "@/lib/types";
import { moduleIcon } from "@/components/ModuleIcon";

export function ModuleGrid() {
  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 lg:gap-4">
      {MODULES.map((module) => {
        const Icon = moduleIcon(module.key);
        const mint = module.accent === "mint";
        return (
          <Link
            key={module.key}
            href={`/futures/new?module=${module.key}`}
            className={`glass group flex flex-col justify-between gap-4 rounded-[20px] p-4 hover:translate-y-[-1px] ${
              mint ? "glass-hover" : "glass-hover-violet"
            }`}
          >
            <div className="flex items-start justify-between">
              <span
                className={`grid h-9 w-9 place-items-center rounded-xl border ${
                  mint
                    ? "border-mint/25 bg-mint/[0.09] text-mint"
                    : "border-violet/25 bg-violet/[0.09] text-violet"
                }`}
              >
                <Icon size={16} strokeWidth={1.8} />
              </span>
              <ArrowUpRight
                size={14}
                className="text-white/25 transition-colors group-hover:text-white/60"
              />
            </div>
            <div>
              <h3 className="text-[12.5px] font-semibold leading-snug text-white/90">
                {module.name}
              </h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-white/40">
                {module.description}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
