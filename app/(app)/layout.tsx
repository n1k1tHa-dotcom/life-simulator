"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/app-context";
import { BottomNav } from "@/components/BottomNav";
import { AppRail } from "@/components/AppRail";
import { CommandBar } from "@/components/CommandBar";
import { Logo } from "@/components/Logo";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, profile, storageError } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (ready && !profile) router.replace("/onboarding");
  }, [ready, profile, router]);

  if (!ready) {
    return (
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[560px] flex-col items-center justify-center gap-4 px-6">
        <Logo href="/home" />
        <div className="flex items-center gap-2" aria-hidden>
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className="h-2.5 w-2.5 rounded-full bg-olive"
              style={{
                animation: `stone-pulse 1.1s ease-in-out ${index * 0.16}s infinite`,
              }}
            />
          ))}
        </div>
        <p className="text-[12px] text-ink-soft">Finding your trail…</p>
      </div>
    );
  }

  if (!profile) return <div className="min-h-dvh" />;

  return (
    <>
      <AppRail />
      <div className="relative z-10 min-h-dvh lg:pl-[88px]">
        <div
          className="mx-auto w-full max-w-[1180px] px-5 pb-32 lg:px-10 lg:pb-16"
          style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}
        >
          {storageError ? (
            <div
              role="alert"
              className="mb-5 rounded-[20px] border border-brick/25 bg-brick/[0.07] px-4 py-3 text-[12px] leading-relaxed text-brick"
            >
              <strong className="font-semibold">Not saved. </strong>
              {storageError}
            </div>
          ) : null}
          {children}
        </div>
      </div>
      <BottomNav />
      <CommandBar />
    </>
  );
}
