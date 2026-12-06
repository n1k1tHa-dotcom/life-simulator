"use client";

import { useState } from "react";
import { Check, Database, Loader2, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { ChipsField } from "@/components/ChipsField";
import { PrioritiesEditor } from "@/components/PrioritiesEditor";
import { formatINR, parseMoneyInput } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase";
import { PRIORITY_KEYS, type PriorityKey, type Profile, type Status } from "@/lib/types";

interface FormState {
  name: string;
  status: Status;
  goal: string;
  savings: string;
  income: string;
  expenses: string;
  hours: number;
  skills: string[];
  interests: string[];
  priorities: PriorityKey[];
}

function toForm(profile: Profile | null): FormState {
  return {
    name: profile?.name ?? "",
    status: profile?.status ?? "student",
    goal: profile?.goal ?? "",
    savings: String(profile?.savings ?? 0),
    income: String(profile?.monthlyIncome ?? 0),
    expenses: String(profile?.monthlyExpenses ?? 0),
    hours: profile?.freeHoursPerDay ?? 3,
    skills: profile?.skills ?? [],
    interests: profile?.interests ?? [],
    priorities: profile?.priorities?.length ? profile.priorities : [...PRIORITY_KEYS],
  };
}

export default function ProfilePage() {
  const { profile, updateProfile, resetAll, signOut } = useApp();
  const [form, setForm] = useState<FormState>(() => toForm(profile));
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState("");

  if (!profile) return null;

  const parsedSavings = parseMoneyInput(form.savings);
  const parsedIncome = parseMoneyInput(form.income);
  const parsedExpenses = parseMoneyInput(form.expenses);
  const valid =
    parsedSavings !== null && parsedIncome !== null && parsedExpenses !== null;

  function patch(next: Partial<FormState>) {
    setForm((current) => ({ ...current, ...next }));
    setSavedAt(null);
  }

  async function save() {
    if (!valid) {
      setError("Check the money fields — try 30000 or 1.5L.");
      return;
    }
    setError("");
    setSaving(true);
    await updateProfile({
      name: form.name.trim() || "Explorer",
      status: form.status,
      goal: form.goal.trim(),
      savings: parsedSavings ?? 0,
      monthlyIncome: parsedIncome ?? 0,
      monthlyExpenses: parsedExpenses ?? 0,
      freeHoursPerDay: form.hours,
      skills: form.skills,
      interests: form.interests,
      priorities: form.priorities,
    });
    setSaving(false);
    setSavedAt(Date.now());
  }

  async function handleReset() {
    const confirmed = window.confirm(
      "This clears your profile, simulations and diary from your account and every device. Continue?"
    );
    if (confirmed) await resetAll();
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Profile"
        title={
          <>
            Your starting point,
            <br />
            <span className="text-gradient">still editable.</span>
          </>
        }
        description="Every simulation is measured from here. Keep it honest."
      />

      <section className="glass flex items-center gap-3 p-4">
        <Avatar name={profile.name} size={46} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium text-ink">{profile.name}</p>
          <p className="truncate text-[11.5px] text-ink-soft">
            {profile.email ?? "Local profile"} · {profile.currency}
          </p>
        </div>
        <span className="rounded-full border border-ink/10 px-2.5 py-1 text-[9.5px] uppercase tracking-[0.14em] text-ink-soft">
          {profile.isDemo ? "Guest" : "Account"}
        </span>
      </section>

      <section className="glass space-y-5 p-5">
        <div className="flex items-center justify-between">
          <h2 className="eyebrow">Current reality</h2>
          <span className="text-[10px] text-ink/45">₹ · lakh / crore</span>
        </div>

        <div>
          <label htmlFor="profile-name" className="text-[12px] font-medium text-ink/80">
            Name
          </label>
          <input
            id="profile-name"
            value={form.name}
            onChange={(event) => patch({ name: event.target.value })}
            className="field mt-2"
          />
        </div>

        <div>
          <p className="text-[12px] font-medium text-ink/80">Status</p>
          <div className="mt-2 inline-flex rounded-xl border border-ink/10 bg-ink/[0.03] p-1">
            {(["student", "employed"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => patch({ status: option })}
                aria-pressed={form.status === option}
                className={`rounded-lg px-4 py-1.5 text-[12px] capitalize transition ${
                  form.status === option
                    ? "bg-olive/[0.12] text-rust"
                    : "text-ink-soft hover:text-ink/80"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <MoneyField
            label="Savings"
            value={form.savings}
            parsed={parsedSavings}
            onChange={(savings) => patch({ savings })}
          />
          <MoneyField
            label="Income / month"
            value={form.income}
            parsed={parsedIncome}
            onChange={(income) => patch({ income })}
          />
          <MoneyField
            label="Expenses / month"
            value={form.expenses}
            parsed={parsedExpenses}
            onChange={(expenses) => patch({ expenses })}
          />
          <label className="block">
            <span className="text-[12px] font-medium text-ink/80">Free hours / day</span>
            <div className="relative mt-2">
              <input
                value={form.hours}
                onChange={(event) => patch({ hours: Number(event.target.value) })}
                type="number"
                min={0}
                max={16}
                step={0.5}
                className="field tabular-nums"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-ink-soft">
                hrs
              </span>
            </div>
          </label>
        </div>

        <div>
          <label htmlFor="profile-goal" className="text-[12px] font-medium text-ink/80">
            Primary goal
          </label>
          <textarea
            id="profile-goal"
            rows={2}
            value={form.goal}
            onChange={(event) => patch({ goal: event.target.value })}
            placeholder="What are you aiming at this year?"
            className="field mt-2"
          />
        </div>

        <ChipsField
          label="Skills"
          values={form.skills}
          onChange={(skills) => patch({ skills })}
          suggestions={["Python", "Design", "Writing", "Marketing", "Excel", "Public speaking"]}
          placeholder="Add a skill"
        />
        <ChipsField
          label="Interests"
          values={form.interests}
          onChange={(interests) => patch({ interests })}
          suggestions={["AI", "Startups", "Finance", "Fitness", "Film", "Teaching"]}
          placeholder="Add an interest"
        />

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[12px] font-medium text-ink/80">Priorities</p>
            <span className="text-[10px] text-ink-soft">Most important first</span>
          </div>
          <PrioritiesEditor
            values={form.priorities}
            onChange={(priorities) => patch({ priorities })}
          />
        </div>

        {error ? <p className="text-[12px] text-brick">{error}</p> : null}

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rust px-4 py-3 text-[13.5px] font-semibold text-surface transition hover:brightness-105 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : savedAt ? (
            <Check size={15} />
          ) : null}
          {saving ? "Saving" : savedAt ? "Saved" : "Save reality"}
        </button>
        {savedAt ? (
          <p className="text-center text-[11px] text-rust/70">
            Baseline updated. Future comparisons will use these numbers.
          </p>
        ) : null}
      </section>

      <section className="glass p-5">
        <h2 className="eyebrow">Data & privacy</h2>
        <div className="mt-4 space-y-3">
          <div className="flex items-start gap-3">
            <Database size={14} className="mt-0.5 shrink-0 text-ink-soft" />
            <div>
              <p className="text-[12px] text-ink/80">
                {isSupabaseConfigured() ? "Supabase connected" : "Synced to your account"}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                {isSupabaseConfigured()
                  ? "Your profile mirrors to Supabase with row-level security. Diary media stays in a private bucket."
                  : profile.isDemo
                    ? "You are working as a guest. Create an account to keep this work separate from anyone else, and to open it on all your devices."
                    : "Your account keeps this profile, the futures and the diary on every device you sign in from."}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-ink-soft" />
            <div>
              <p className="text-[12px] text-ink/80">Private by default</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                Your diary and futures are never public, never shared and never used for advice.
                {formatINR(profile.savings)} saved is a scenario baseline, not a fact we verify.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={signOut}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-ink/10 px-4 py-2.5 text-[12px] text-ink/75 transition hover:border-ink/20 hover:text-ink"
          >
            <LogOut size={13} /> Sign out
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-brick/25 px-4 py-2.5 text-[12px] text-brick/80 transition hover:border-brick/50 hover:text-brick"
          >
            <RefreshCw size={13} /> Reset everything
          </button>
        </div>
      </section>

      <p className="border-t border-ink/8 pt-5 text-[10.5px] leading-relaxed text-ink/45">
        LIFE/OS is a thinking tool. Illustrative scenarios, not actual predictions, and not
        financial, career or medical advice.
      </p>
    </div>
  );
}

function MoneyField({
  label,
  value,
  parsed,
  onChange,
}: {
  label: string;
  value: string;
  parsed: number | null;
  onChange: (next: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-[12px] font-medium text-ink/80">{label}</span>
      <div className="relative mt-2">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-ink-soft">
          ₹
        </span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputMode="decimal"
          className="field pl-8 tabular-nums"
        />
      </div>
      <span className="mt-1.5 block h-4 text-[11px] tabular-nums text-ink-soft">
        {parsed === null ? (
          <span className="text-brick">Invalid amount</span>
        ) : (
          formatINR(parsed)
        )}
      </span>
    </label>
  );
}
