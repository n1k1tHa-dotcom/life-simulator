import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "./types";

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
    );
  }
  return client;
}

/**
 * Best-effort remote mirror of the local profile. The app stays local-first:
 * if Supabase is not configured or the user is signed out, this is a no-op.
 */
export async function syncProfile(profile: Profile): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getUser();
    if (!data.user || data.user.id !== profile.id) return;
    await supabase.from("profiles").upsert({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      status: profile.status,
      savings: profile.savings,
      monthly_income: profile.monthlyIncome,
      monthly_expenses: profile.monthlyExpenses,
      free_hours_per_day: profile.freeHoursPerDay,
      skills: profile.skills,
      interests: profile.interests,
      goal: profile.goal,
      priorities: profile.priorities,
      currency: profile.currency,
      updated_at: profile.updatedAt,
    });
  } catch (error) {
    console.warn("[lifeos] profile sync skipped", error);
  }
}
