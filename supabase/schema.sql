-- ═══════════════════════════════════════════════════════════════════════════
-- LIFE/OS — Supabase schema
-- Run this in the Supabase SQL editor. Every table is owner-scoped with RLS:
-- a signed-in user can only ever read or write their own rows.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── profiles ───────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Explorer',
  email text,
  status text not null default 'student' check (status in ('student', 'employed')),
  savings numeric not null default 0,
  monthly_income numeric not null default 0,
  monthly_expenses numeric not null default 0,
  free_hours_per_day numeric not null default 0,
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  goal text not null default '',
  priorities text[] not null default '{money,growth,freedom,stability,health}',
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── decisions ──────────────────────────────────────────────────────────────
create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  module text not null check (
    module in ('alternate', 'financial', 'career', 'timeMachine', 'goals', 'butterfly')
  ),
  title text not null,
  question text not null,
  horizon_months integer not null default 12 check (horizon_months between 1 and 600),
  path_count integer not null default 2 check (path_count between 2 and 3),
  status text not null default 'draft' check (status in ('draft', 'running', 'complete')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists decisions_profile_idx on public.decisions (profile_id, created_at desc);

-- ── paths ──────────────────────────────────────────────────────────────────
create table if not exists public.paths (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid not null references public.decisions (id) on delete cascade,
  name text not null,
  description text not null default '',
  color text not null default '#5cf2bd',
  assumptions jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists paths_decision_idx on public.paths (decision_id);

-- ── tree_nodes (Butterfly Effect decision tree) ────────────────────────────
create table if not exists public.tree_nodes (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid not null references public.decisions (id) on delete cascade,
  parent_id uuid references public.tree_nodes (id) on delete cascade,
  label text not null,
  kind text not null default 'branch' check (kind in ('root', 'decision', 'branch', 'future')),
  assumptions jsonb not null default '{}'::jsonb,
  position_x numeric not null default 0,
  position_y numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists tree_nodes_decision_idx on public.tree_nodes (decision_id);

-- ── simulation_runs (Monte Carlo outputs only) ─────────────────────────────
create table if not exists public.simulation_runs (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid not null references public.decisions (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  runs integer not null check (runs between 1000 and 5000),
  horizon_months integer not null,
  p10 numeric not null,
  p50 numeric not null,
  p90 numeric not null,
  series jsonb not null default '[]'::jsonb,
  assumptions jsonb not null default '{}'::jsonb,
  engine text not null default 'typescript' check (engine in ('python', 'typescript')),
  created_at timestamptz not null default now()
);
create index if not exists simulation_runs_path_idx on public.simulation_runs (path_id);

-- ── goals + milestones ─────────────────────────────────────────────────────
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  target_date date,
  weekly_hours numeric not null default 0,
  budget numeric not null default 0,
  feasibility text not null default 'unknown'
    check (feasibility in ('realistic', 'stretch', 'unrealistic', 'unknown')),
  created_at timestamptz not null default now()
);
create index if not exists goals_profile_idx on public.goals (profile_id);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  title text not null,
  weeks numeric not null default 0,
  weekly_hours numeric not null default 0,
  budget numeric not null default 0,
  sort_order integer not null default 0,
  status text not null default 'planned' check (status in ('planned', 'active', 'done'))
);
create index if not exists milestones_goal_idx on public.milestones (goal_id);

-- ── saved_futures ──────────────────────────────────────────────────────────
create table if not exists public.saved_futures (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  decision_id uuid not null references public.decisions (id) on delete cascade,
  path_id uuid not null references public.paths (id) on delete cascade,
  name text not null,
  metrics jsonb not null default '{}'::jsonb,
  horizon_months integer not null default 12,
  created_at timestamptz not null default now()
);
create index if not exists saved_futures_profile_idx on public.saved_futures (profile_id);

-- ── diary ──────────────────────────────────────────────────────────────────
create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  date date not null default current_date,
  title text not null default '',
  body text not null default '',
  mood text not null default '',
  location text,
  created_at timestamptz not null default now()
);
create index if not exists diary_entries_profile_idx
  on public.diary_entries (profile_id, date desc);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.diary_entries (id) on delete cascade,
  kind text not null check (kind in ('photo', 'video')),
  storage_path text not null,
  width integer not null default 0,
  height integer not null default 0,
  duration_seconds numeric,
  caption text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists media_entry_idx on public.media (entry_id);

create table if not exists public.editions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  month text not null,                                  -- 'YYYY-MM'
  title text not null,
  theme text not null default 'noir' check (theme in ('noir', 'ivory', 'sage')),
  cover_entry_id uuid references public.diary_entries (id) on delete set null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (profile_id, month)
);
create index if not exists editions_profile_idx on public.editions (profile_id, month desc);

-- ═══════════════════════════════════════════════════════════════════════════
-- Row-level security
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.profiles enable row level security;
alter table public.decisions enable row level security;
alter table public.paths enable row level security;
alter table public.tree_nodes enable row level security;
alter table public.simulation_runs enable row level security;
alter table public.goals enable row level security;
alter table public.milestones enable row level security;
alter table public.saved_futures enable row level security;
alter table public.diary_entries enable row level security;
alter table public.media enable row level security;
alter table public.editions enable row level security;

-- profiles: self only
create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles: insert own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles: update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles: delete own" on public.profiles
  for delete using (auth.uid() = id);

-- decisions: owner
create policy "decisions: owner all" on public.decisions
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

-- paths: owner via decision
create policy "paths: owner all" on public.paths
  for all using (
    exists (
      select 1 from public.decisions d
      where d.id = paths.decision_id and d.profile_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.decisions d
      where d.id = paths.decision_id and d.profile_id = auth.uid()
    )
  );

-- tree_nodes: owner via decision
create policy "tree_nodes: owner all" on public.tree_nodes
  for all using (
    exists (
      select 1 from public.decisions d
      where d.id = tree_nodes.decision_id and d.profile_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.decisions d
      where d.id = tree_nodes.decision_id and d.profile_id = auth.uid()
    )
  );

-- simulation_runs: owner via decision
create policy "simulation_runs: owner all" on public.simulation_runs
  for all using (
    exists (
      select 1 from public.decisions d
      where d.id = simulation_runs.decision_id and d.profile_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.decisions d
      where d.id = simulation_runs.decision_id and d.profile_id = auth.uid()
    )
  );

-- goals: owner
create policy "goals: owner all" on public.goals
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

-- milestones: owner via goal
create policy "milestones: owner all" on public.milestones
  for all using (
    exists (
      select 1 from public.goals g
      where g.id = milestones.goal_id and g.profile_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.goals g
      where g.id = milestones.goal_id and g.profile_id = auth.uid()
    )
  );

-- saved_futures: owner
create policy "saved_futures: owner all" on public.saved_futures
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

-- diary_entries: owner
create policy "diary_entries: owner all" on public.diary_entries
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

-- media: owner via entry
create policy "media: owner all" on public.media
  for all using (
    exists (
      select 1 from public.diary_entries e
      where e.id = media.entry_id and e.profile_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.diary_entries e
      where e.id = media.entry_id and e.profile_id = auth.uid()
    )
  );

-- editions: owner
create policy "editions: owner all" on public.editions
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

-- ═══════════════════════════════════════════════════════════════════════════
-- Private media bucket. Objects live under <user-id>/<entry-id>/<file>.
-- ═══════════════════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public)
values ('diary-media', 'diary-media', false)
on conflict (id) do nothing;

create policy "diary media: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'diary-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "diary media: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'diary-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "diary media: update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'diary-media' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'diary-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "diary media: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'diary-media' and (storage.foldername(name))[1] = auth.uid()::text);
