"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Loader2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Tile } from "@/components/ui/Tile";
import { YouAreHere } from "@/components/ui/YouAreHere";
import { createAccount, getSessionAccount, signInLocal } from "@/lib/accounts";
import { loadStore } from "@/lib/store";
import { go } from "@/lib/site";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  // Someone already signed in goes straight to their work.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "signup") {
      setMode("signup");
    }
    const account = getSessionAccount();
    if (!account) return;
    const hasProfile = Boolean(loadStore(account.id)?.profile);
    go(hasProfile ? "/home/" : "/onboarding/");
  }, []);

  function enter(accountId: string) {
    const hasProfile = Boolean(loadStore(accountId)?.profile);
    go(hasProfile ? "/home/" : "/onboarding/");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    setBusy(true);
    try {
      const account =
        mode === "signup"
          ? await createAccount({ name, email, password })
          : await signInLocal(email, password);
      enter(account.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That did not work. Try again.");
      setBusy(false);
    }
  }

  return (
    <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[520px] flex-col px-5 pb-10 pt-5">
      <div className="flex items-center justify-between">
        <Logo />
        <Link href="/" className="pill pill-ghost min-h-[40px] px-3.5 text-[12px]">
          <ArrowLeft size={14} /> Back
        </Link>
      </div>

      <div className="flex flex-1 flex-col justify-center py-10">
        <YouAreHere className="mb-4" />
        <h1 className="display text-[38px] leading-[1.02] text-ink">
          {mode === "signin" ? "Pick up where you left off." : "Keep every version of you."}
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">
          {mode === "signin"
            ? "Sign in to open your simulations, pinned futures and private diary."
            : "Create an account and your decisions and diary follow you to every device you sign in from."}
        </p>

        <Tile tone="surface" notch="tr" className="mt-7 p-5">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-ink/[0.05] p-1">
            {(["signin", "signup"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setMode(option);
                  setMessage("");
                }}
                aria-pressed={mode === option}
                className={`min-h-[38px] rounded-full text-[12px] font-semibold transition ${
                  mode === option ? "bg-surface text-ink shadow-[0_1px_3px_rgba(43,29,23,0.12)]" : "text-ink-soft"
                }`}
              >
                {option === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-3">
            {mode === "signup" ? (
              <label className="block">
                <span className="eyebrow">Name</span>
                <div className="relative mt-2">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    className="field pl-10"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
              </label>
            ) : null}

            <label className="block">
              <span className="eyebrow">Email</span>
              <div className="relative mt-2">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="field pl-10"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </label>

            <label className="block">
              <span className="eyebrow">Password</span>
              <div className="relative mt-2">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                <input
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                  className="field pl-10"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
            </label>

            <button type="submit" disabled={busy} className="pill pill-rust w-full disabled:opacity-60">
              {busy ? <Loader2 size={15} className="animate-spin" /> : null}
              {mode === "signin" ? "Sign in" : "Create my account"}
            </button>
          </form>

          {message ? (
            <p role="alert" className="mt-3 text-center text-[12px] font-medium text-brick">
              {message}
            </p>
          ) : null}

          <div className="my-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-soft">
            <span className="h-px flex-1 bg-ink/10" /> or <span className="h-px flex-1 bg-ink/10" />
          </div>

          <button
            type="button"
            onClick={() => {
              go(loadStore(null)?.profile ? "/home/" : "/onboarding/");
            }}
            className="pill pill-ghost w-full"
          >
            Continue without an account
            <ArrowRight size={15} />
          </button>

          <p className="mt-4 text-center text-[11.5px] leading-relaxed text-ink-soft">
            One account, every device. Sign in with the same email on your phone and your laptop.
          </p>
        </Tile>

        <div className="mt-5 flex items-start gap-2 text-[10.5px] leading-relaxed text-ink-soft">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-olive" />
          <p>The diary is private by default. Your password is stored only as a salted hash.</p>
        </div>
      </div>
    </main>
  );
}
