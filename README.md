# LIFE/OS — Life Simulator

> Your life. Multiple possibilities. One decision at a time.

**Live app:** <https://n1k1tha-dotcom.github.io/life-simulator/>

LIFE/OS is a mobile-first decision simulator and private visual diary. Describe a decision,
compare two or three possible futures under adjustable assumptions, then keep a magazine-style
record of what actually happened.

The central question: **“What happens if you make a particular decision?”**

Everything numeric is an **illustrative scenario**, produced by a Monte Carlo engine from the
assumptions on screen — never a prediction, never advice.

---

## Build status

This repository is being built in the phases from the product brief. Phases 1–3 are complete and
running, and the core diary is now built locally:

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Design system, local accounts, onboarding (“Current Reality”), home, profile, PWA shell | ✅ Complete |
| 2 | Decision creation, path comparison, saved futures | ✅ Complete |
| 3 | Monte Carlo engine: 1,000–5,000 runs per path, P10/P50/P90 bands | ✅ Complete |
| UI | “Your life as a trail” bento redesign: design system, onboarding, Home | 🚧 In progress |
| 4 | Decision tree: a next step on every path, saved with the scenario | ✅ Local build (draggable map later) |
| 5 | LLM interpretation with strict JSON output | Planned — local rule interpreter ships now |
| 6 | Diary capture, editions, page-turn reader | ✅ Core local build (photos, editions, reader); video + Supabase media sync planned |

Phase 1 ships email and password accounts (salted PBKDF2 hashes, stored in the site's D1 database
and synced to every device) with onboarding, the Home control centre with all six modules, the seeded
example simulations, the Futures library, the diary, an editable profile, the PWA manifest/service
worker, and the full Postgres schema with RLS for every planned table.

The UI/UX pass replaces the original dark theme screen by screen. The cream bento design system,
the six-question onboarding flow (trailhead → Current Reality) and the bento Home dashboard are
rebuilt; the remaining screens still use the earlier layouts with the new palette.

Phase 2 ships the decision composer: one sentence (or a template) becomes two or three editable
paths. A local rule-based interpreter reads the sentence — template, horizon, monthly amount and
weekly hours — and shows every guess before using it. Seven assumptions per path (starting
savings, income, expenses, monthly investment, expected return, extra hours, downside risk) feed
the Monte Carlo engine and recalculate on every slider move. Paths compare
side by side on money, surplus, runway, free time, risk, skills and goal momentum; any path can be
pinned as a saved future, and a saved scenario reopens at `/futures/view/?id=<decision id>` for re-tuning.

Phase 3 ships the simulation engine: 2,000 seeded runs per path, shown as P10 / P50 / P90 bands
with the assumptions each band was built from.

The diary ships as a local-first build: entries with a date, mood, place, text and up to four
compressed photos; a month-grouped timeline with editing and deletion; monthly editions assembled
from the pages, with a cover, contents, entry spreads, a “decisions this month” page and three
themes (ivory, noir, sage); and a keyboard/swipe page-turn reader. Entries and photos are stored in
`localStorage` first and then synced to the account on the server, so the same diary opens on any
device. A refused write (storage full) keeps the last saved state and shows
an error, so an entry or photo never disappears silently. Video capture is
not wired up yet.

---

## Run it

Requires Node 20+ (or Bun). Next.js 16 + React 19 + Tailwind 4.

```bash
bun install
bun run dev          # http://127.0.0.1:3000
```

Production check:

```bash
bun run build
bun run start
```

Accounts, sessions and the full store live in the site's D1 database (`lib/sync-server.ts`), so the
same account opens the same decisions and diary on every device. Each device also keeps a
`localStorage` copy for fast, offline work. The welcome screen → “Map your current reality” takes you
through onboarding.

Money assumptions can be typed as any amount — the slider track grows to fit, and there is no upper
limit.

## Environment

Copy `.env.example` to `.env.local` and fill what you need:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional. Supabase project URL (not needed for account sync) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional. Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only, later phases (never exposed) |
| `SIMULATOR_API_URL` | Optional FastAPI Monte Carlo service (the in-app TypeScript engine runs without it) |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | Phase 5 interpreter, server-side only |

### Supabase setup

1. Create a project at <https://supabase.com>.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates all eleven
   tables (`profiles`, `decisions`, `paths`, `tree_nodes`, `simulation_runs`, `goals`,
   `milestones`, `saved_futures`, `diary_entries`, `media`, `editions`), enables row-level
   security on each, and creates the private `diary-media` bucket with owner-only policies.
3. Add the URL and anon key to `.env.local` only if you want the optional profile mirror.
4. Account sync does not need Supabase. It uses the site's own D1 database, created by `sites_setup
   add_storage` and managed in `lib/sync-server.ts`.

Storage objects are laid out as `<user-id>/<entry-id>/<file>`, which is what the bucket policies
check. Nothing is public.

## Architecture

```
app/
  page.tsx                 Welcome / entry screen
  login/                   Sign in / create a local account
  onboarding/              “Current Reality” — 7 steps, review card
  (app)/                   Guarded product shell with bottom tabs
    home/                  Control centre, six modules, recent sims, diary
    futures/               Simulation library + pinned futures
      new/                 Decision composer (sentence → paths → compare)
      [id]/                One scenario: live compare, editable paths, pins
    diary/                 Private diary, monthly editions, page-turn reader
    profile/               Editable baseline, priorities, privacy
components/                Glass UI, starfield, nav, onboarding inputs
lib/
  types.ts                 Domain model (mirrors the SQL schema)
  store.ts                 Local-first persistence
  app-context.tsx          Profile + seed data provider
  supabase.ts              Optional browser client, best-effort profile mirror
  sync.ts                  Browser sync: push a change, pull on load and on focus
  sync-server.ts           D1 tables, password hashing, sessions, store read/write
  format.ts                ₹ lakh/crore formatting, dates
  engine.ts                Path assumptions → projected metrics, compare rows
  mc.ts                    Seeded Monte Carlo engine (P10/P50/P90 bands)
  interpret.ts             Local rule-based reading of a decision sentence
  templates.ts             Seven decision templates and their starter paths
  seed.ts                  The two example simulations from the brief
  supabase/schema.sql        Tables, indexes, RLS, private storage policies
app/api/account/route.ts   Sign up, sign in, adopt an old local account, sign out
app/api/store/route.ts     Private store read and write, scoped to the session token
```

**Design direction — “Your life as a trail”.** Warm cream `#f1e8d8` paper with a faint grain,
espresso ink `#2b1d17`, and flat bento tiles in rust `#9a4f2a`, deep red `#a3231f`, olive `#6b7a2e`,
mustard `#c9962b` and warm grey `#e4ded4`. Tiles use 28–36px radii and soft paper shadows; some
have a concave notch where two tiles meet. Buttons and chips are full pills with 44px tap targets.
Path colours are always paired with an A/B/C badge. Bricolage Grotesque sets display type, Inter
the UI and all tabular numbers, and Instrument Serif italic carries emphasis and diary headlines.
There are no neon accents, glows or gradient washes; the trail map is original paper-cut SVG,
and the clay module stickers are the supplied artwork, keyed onto transparent WebP in
`public/stickers`. The mustard map pin is the “You are here” marker throughout. Motion is Framer
Motion and is disabled under `prefers-reduced-motion`.

**Currency.** ₹ with Indian grouping; compact values use lakh/crore (`₹30,000`, `₹1.5L`, `₹2.4Cr`).
Inputs accept `30000`, `45k`, `1.5L`, `2.4Cr`.

### The Monte Carlo engine

Every path is run **2,000 times** (inside the brief's 1,000–5,000 band) by `lib/mc.ts`. Each month,
every run draws three shocks around the assumptions on screen:

- **Market return** — the expected monthly return plus a normal draw whose σ comes from the path's
  risk slider (≈3%–18% a year).
- **Income** — a multiplicative draw, σ ≈1.2%–4% a month.
- **Expenses** — a multiplicative draw, σ ≈0.8%–2% a month.

Each run also has a 5%–30% chance (again set by risk) of an income setback that cuts pay 25–50%
from a random month onward. Surplus that isn't invested sits in cash at 3.5% a year; overspending
is allowed to go negative so the downside is visible rather than clamped away.

The engine returns **P10 / P50 / P90** monthly bands and terminal balances: P10 is the cautious
end, P50 the median, P90 the lucky end. The comparison surface shows each band, its three terminal
values and the seven assumptions every band was built from. Runs are **seeded from the
assumptions**, so dragging a slider moves the bands smoothly instead of reshuffling them, and a
pinned future keeps the median it was saved at.

Skills and goal momentum stay deterministic — they come from committed hours and the median money
outcome. `lib/mc.ts` is the TypeScript reference implementation; `SIMULATOR_API_URL` is reserved
for a FastAPI/NumPy service with the same contract, and results never depend on it being deployed.
The language model (phase 5) only turns sentences into parameters and explains the output — it
never invents a number.

### Data model

`profiles` → `decisions` → `paths` → `simulation_runs`; `tree_nodes` hang off a decision;
pinned `saved_futures` store the metrics they were saved with;
`goals` → `milestones`; `saved_futures` pin a path with its metrics; diary is
`diary_entries` → `media`, assembled into monthly `editions`. The TypeScript interfaces in
`lib/types.ts` and the SQL columns align.

## Honesty rules

- Every result surface is labelled “Illustrative scenarios, not actual predictions”.
- Assumptions used for a result are always visible.
- No guarantees, and no financial, career or medical advice claims.
- The diary is private by default; media is only reachable by its owner.

## Hosted app

The full app is published at **<https://life-os-3mtfaa.freebuff.site>** (preview build:
<https://life-os-3mtfaa-preview.freebuff.site>). Open it on a phone, then use “Add to Home
Screen” to install it. Sign in with the same email on your phone and your laptop: the account's
decisions, diary and photos are served from the site's database, so they appear on both.

### GitHub Pages (static)

**<https://n1k1tha-dotcom.github.io/life-simulator/>**

A static copy is hosted on GitHub Pages. The workflow `.github/workflows/pages.yml` builds it
on every push to `main` and deploys it. GitHub Pages serves files only, so this copy has no
account server of its own. Sign up, sign in and sync use the account server on the
freebuff.site deploy (`NEXT_PUBLIC_API_BASE`), which allows the Pages origin
(`https://n1k1tha-dotcom.github.io`) through CORS:

- Press **Sign up** on the welcome screen to create an account. The same email and password
  open the same decisions, diary and photos on every device, on both the Pages copy and
  freebuff.site.
- Each device still keeps a copy in the browser (`localStorage`), so the app works offline.
  Signing in offline opens that local copy.
- The account email, salted password hash, session tokens and store live in the D1 database
  on the freebuff.site deploy.

Build it locally with `bun run build:pages` (output: `out/`, base path `/life-simulator`, with
`app/api` moved aside for the build). The Pages build sets `NEXT_PUBLIC_API_BASE` to
`https://life-os-3mtfaa.freebuff.site`. To allow other origins, set `ALLOWED_ORIGINS`
(comma-separated) on the account server.

## Notes

- PWA: `public/manifest.webmanifest`, PNG icons (`public/icon-192.png`, `icon-512.png`,
  `icon-maskable-*.png`, `apple-icon-180.png`; regenerate with `node scripts/make-icons.mjs`),
  and a conservative service worker that caches only hashed static assets and never stale app
  data. The worker registers in production builds only.
- Account data is last-write-wins: if two devices edit the same account while both are offline, the
  later save replaces the earlier one. Photos stay on the device only when a single photo is larger
  than 1.5 MB.
- `npm run typecheck` runs `tsc --noEmit`.
