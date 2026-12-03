"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { Logo } from "@/components/Logo";
import { TrailScene } from "@/components/trail/TrailScene";
import { Tile } from "@/components/ui/Tile";
import { Sticker } from "@/components/ui/Sticker";
import { YouAreHere } from "@/components/ui/YouAreHere";

export default function WelcomePage() {
  const { ready, profile } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (ready && profile) router.replace("/home");
  }, [ready, profile, router]);

  return (
    <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[1180px] flex-col px-5 pb-10 pt-5 lg:px-10">
      <header className="flex items-center justify-between gap-3">
        <Logo href="/" />
        <div className="flex items-center gap-2">
          <Link href="/login" className="pill pill-ghost hidden sm:inline-flex">
            Sign in
          </Link>
          <Link href="/onboarding" className="pill pill-primary">
            Start <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      <section className="mt-10 grid flex-1 items-center gap-8 lg:mt-14 lg:grid-cols-[1.02fr_1fr] lg:gap-12">
        <div>
          <YouAreHere className="mb-5" />
          <h1 className="display max-w-[13ch] text-[52px] text-ink sm:text-[64px] lg:text-[74px]">
            Your life as a{" "}
            <span className="display-em text-rust">trail</span> you can explore.
          </h1>
          <p className="mt-5 max-w-[42ch] text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
            Some decisions change everything. Walk the possible versions first — money, time,
            skills and risk — then choose with your eyes open.
          </p>
          <p className="mt-4 text-[12.5px] font-medium text-ink">
            Your life. Multiple possibilities. One decision at a time.
          </p>

          <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link
              href="/onboarding"
              className="group relative flex min-h-[124px] w-full max-w-[318px] items-end justify-between overflow-hidden rounded-[32px] bg-rust p-5 text-surface shadow-[0_14px_30px_-18px_rgba(154,79,42,0.85)] transition-transform duration-300 hover:-translate-y-0.5"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full border-[16px] border-surface/10"
              />
              <span className="relative">
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-surface/70">
                  Map your reality
                </span>
                <span className="display mt-1 block text-[56px] leading-[0.85]">GO</span>
              </span>
              <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface text-rust transition-transform duration-300 group-hover:translate-x-1">
                <ArrowRight size={21} />
              </span>
            </Link>

            <ul className="space-y-2 text-[12px] text-ink-soft">
              <li className="flex items-center gap-2">
                <Check size={14} className="text-olive" /> Six questions, one minute
              </li>
              <li className="flex items-center gap-2">
                <Check size={14} className="text-olive" /> No account needed to explore
              </li>
              <li className="flex items-center gap-2">
                <Check size={14} className="text-olive" /> Your diary stays private
              </li>
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {["2,000 futures per path", "Worst / median / best bands", "Assumptions always visible"].map(
              (label) => (
                <span
                  key={label}
                  className="rounded-full border border-ink/10 bg-surface/60 px-3 py-1.5 text-[10.5px] font-medium text-ink-soft"
                >
                  {label}
                </span>
              )
            )}
          </div>
        </div>

        <Tile tone="cream" className="relative overflow-hidden p-2 sm:p-3">
          <div className="relative overflow-hidden rounded-[26px] bg-[#efe6d6]">
            <div className="aspect-[10/9] w-full sm:aspect-[4/3.5]">
              <TrailScene />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
              A trail map, not a promise
            </p>
            <span className="rounded-full bg-surface px-2.5 py-1 text-[9.5px] font-semibold text-ink-soft">
              LIFE/OS
            </span>
          </div>
        </Tile>
      </section>

      <section className="mt-10 grid gap-3 sm:grid-cols-3">
        <Tile tone="mustard" className="flex items-start gap-3 p-4" notch="br">
          <Sticker name="wallet" size={42} accent="#9a4f2a" />
          <div>
            <p className="font-display text-[14px] font-bold text-ink">Watch the money</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink/70">
              Best, expected and worst outcomes, with the starting assumptions in plain sight.
            </p>
          </div>
        </Tile>
        <Tile tone="sand" className="flex items-start gap-3 p-4">
          <Sticker name="clock" size={42} accent="#6b7a2e" />
          <div>
            <p className="font-display text-[14px] font-bold text-ink">Watch the hours</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
              Time is the one budget you cannot earn back. See where a path spends it.
            </p>
          </div>
        </Tile>
        <Tile tone="surface" className="flex items-start gap-3 p-4">
          <Sticker name="book" size={42} accent="#a3231f" />
          <div>
            <p className="font-display text-[14px] font-bold text-ink">Keep the real month</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
              A private magazine of photos, moments and the choices that actually happened.
            </p>
          </div>
        </Tile>
      </section>

      <footer className="mt-10 flex items-start gap-2 border-t border-ink/10 pt-5 text-[10.5px] leading-relaxed text-ink-soft">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-olive" />
        <p>
          Illustrative scenarios, not actual predictions. LIFE/OS is not financial, career or
          medical advice. Your diary is private by default.
        </p>
      </footer>
    </main>
  );
}
