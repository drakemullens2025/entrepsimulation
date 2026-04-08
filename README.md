# Entrepreneurship Simulation

AI-powered fast fashion startup simulation for entrepreneurship education. Students launch a DTC fashion brand from scratch and navigate 78 simulated weeks of decisions under uncertainty. The simulation generates unique AI narrative each playthrough via OpenRouter.

## Stack

- **Next.js 15** (App Router) — framework
- **shadcn/ui + Tailwind CSS v4** — UI (Base UI primitives, not Radix)
- **Supabase** — auth, PostgreSQL, row-level security
- **OpenRouter** — LLM API for narrative generation
- **Zustand** — client-side UI state
- **TanStack Query** — server state management
- **Zod v4** — runtime schema validation

## Setup

```bash
npm install
# Copy .env.local.example to .env.local and fill in:
#   - Supabase URL + anon key
#   - OpenRouter API key
# Run supabase/migration.sql in Supabase SQL editor
# Then run supabase/fix-rls-v3.sql for policies
npm run dev
```

## Architecture

### Core Principles

1. **Config-driven** — The entire simulation (phases, decisions, events, channels, competitors, scoring) is defined in a single JSON scenario config stored in Supabase JSONB. Changing the game = editing config, not code.
2. **Pure function engine** — `processTurn(state, decisions, config, week, seed) -> newState`. Deterministic, testable, no side effects. The engine never touches the database.
3. **AI is async flavor, not game logic** — The engine computes new state in <100ms. AI narrative generates afterward via parallel OpenRouter calls. If AI fails, the game still works.
4. **Seeded randomness** — All teams with the same seed face the same market events. Fair and reproducible.

### Turn Loop

```
Student submits decisions (POST /api/turn/submit)
  -> API validates against current phase config
  -> Engine processes turn (pure function, sync, fast)
     -> Apply decision costs + special logic
     -> Simulate weekly sales/production
     -> Update competitors
     -> Check/fire events
     -> Calculate metrics
     -> Check phase transitions
  -> Write new state to game_sessions + create turns row
  -> AI generates narrative (async, non-blocking)
     -> Parallel OpenRouter calls for interviews, advisor msgs, news, social
     -> Write narrative to turns row when complete
  -> Client refreshes, displays results + narrative
```

### Hidden State

Some game state variables (signal_clarity, advisor_trust, brand_awareness, supplier_reliability, operational_debt) are hidden from students. The `state_visibility` config defines which variables are visible per phase. The state-dashboard component filters display based on this config.

---

## File Structure

```
entrepsimulation/
├── .env.local.example          # Environment variables template
├── overview.md                 # Original game design document (requirements)
├── package.json                # Dependencies and scripts
├── next.config.ts              # Next.js configuration
├── tsconfig.json               # TypeScript configuration
├── components.json             # shadcn/ui configuration
├── postcss.config.mjs          # PostCSS + Tailwind
├── eslint.config.mjs           # ESLint configuration
│
├── supabase/
│   ├── migration.sql           # Full database schema (tables, RLS, triggers)
│   ├── fix-rls-v3.sql          # Latest RLS policy fix (run this one)
│   ├── fix-rls-v2.sql          # (superseded)
│   └── fix-rls.sql             # (superseded)
│
└── src/
    ├── middleware.ts            # Auth middleware — redirects unauthenticated users
    │
    ├── types/
    │   ├── game.ts             # Core game types: GameState, TurnDecision, NarrativeContent,
    │   │                       #   FoundingChoices, Metrics, ProductLine, HiredMember, etc.
    │   ├── scenario.ts         # Scenario config types: ScenarioConfig, PhaseConfig,
    │   │                       #   ActionConfig, EventConfig, ChannelConfig, etc.
    │   └── database.ts         # Supabase table row types matching the SQL schema
    │
    ├── lib/
    │   ├── utils.ts            # shadcn cn() utility
    │   │
    │   ├── engine/             # === GAME ENGINE (pure functions, no DB) ===
    │   │   ├── index.ts        # processTurn() orchestrator — THE core function.
    │   │   │                   #   Chains: applyDecision -> processSpecialDecisions ->
    │   │   │                   #   simulateWeek -> updateCompetitors -> checkEvents ->
    │   │   │                   #   calculateMetrics -> deductWeeklyCosts.
    │   │   │                   #   Also: createInitialState(), getCurrentPhase()
    │   │   ├── decisions.ts    # Special decision handlers that need custom logic beyond
    │   │   │                   #   effect formulas. Handles: product creation (with delivery
    │   │   │                   #   scheduling), hiring (with role bonuses), channel budget
    │   │   │                   #   allocation, fundraising (probabilistic), pivots (state
    │   │   │                   #   resets), ethical dilemma resolution (weighted outcomes).
    │   │   │                   #   Also: processEthicalDilemma() with outcome effects.
    │   │   ├── scoring.ts      # End-of-game scoring: 4 categories (financial 35%,
    │   │   │                   #   operational 25%, strategic 25%, ethical 15%).
    │   │   │                   #   Returns ScoreResult with letter grade A-F.
    │   │   └── utils.ts        # Seeded PRNG (mulberry32), clamp, round, formatCurrency,
    │   │                       #   formatPercent, cloneState. The SeededRandom object
    │   │                       #   provides: random, between, intBetween, chance, pick,
    │   │                       #   weighted, noisy (Gaussian noise).
    │   │
    │   ├── ai/                 # === AI NARRATIVE GENERATION ===
    │   │   ├── index.ts        # generateNarrative() orchestrator. Determines what content
    │   │   │                   #   is needed (interviews, advisor msgs, news, social,
    │   │   │                   #   summary) and runs parallel OpenRouter calls.
    │   │   │                   #   Returns NarrativeContent.
    │   │   ├── openrouter.ts   # OpenRouter API client. callLLM() and callLLMJson<T>()
    │   │   │                   #   for typed JSON responses.
    │   │   └── prompts/
    │   │       └── narrative-prompts.ts  # Prompt builders for each narrative type.
    │   │                       #   Each returns {messages: LLMMessage[]}. Uses scenario
    │   │                       #   config noise_level and signal_clarity to control
    │   │                       #   how much useful info vs noise the AI generates.
    │   │
    │   ├── config/             # === SCENARIO CONFIGURATION ===
    │   │   ├── defaults.ts     # DEFAULT_SCENARIO — complete scenario JSON with all 4
    │   │   │                   #   phases, 8 segments, 7 channels, 3 competitors, 7 events,
    │   │   │                   #   4 ethical dilemmas, MLM system, scoring weights, AI
    │   │   │                   #   prompt config, state visibility rules. ~600 lines.
    │   │   │                   #   THIS IS THE GAME CONTENT — edit here to change gameplay.
    │   │   └── schema.ts       # Zod schemas for runtime validation of scenario config.
    │   │
    │   ├── supabase/           # === DATABASE ACCESS ===
    │   │   ├── client.ts       # Browser Supabase client (createBrowserClient)
    │   │   ├── server.ts       # Server Supabase client (cookies-based, for RSC/API routes)
    │   │   ├── middleware.ts    # Session refresh middleware
    │   │   └── queries/
    │   │       ├── game.ts     # Queries: getGameSession, createGameSession, updateGameSession,
    │   │       │               #   getTurns, getLatestTurn, createTurn, updateTurnNarrative
    │   │       └── courses.ts  # Queries: getProfile, getCourse, getCourseByInviteCode,
    │   │                       #   getInstructorCourses, getStudentCourses, createCourse,
    │   │                       #   createTeam, joinTeam, getUserTeamForCourse, etc.
    │   │
    │   └── store/              # === CLIENT STATE (Zustand) ===
    │       ├── game-store.ts   # Pending decisions, journal entry, submission state,
    │       │                   #   active tab. Reset on turn submit.
    │       └── ui-store.ts     # Sidebar open state.
    │
    ├── components/
    │   ├── ui/                 # shadcn/ui components (Base UI primitives)
    │   │   ├── button.tsx      # NOTE: these use @base-ui/react, NOT @radix-ui.
    │   │   ├── card.tsx        #   The key difference: no `asChild` prop — use `render`
    │   │   ├── dialog.tsx      #   prop instead for composition. Select onValueChange
    │   │   ├── dropdown-menu.tsx #  callback is (value: string | null, details) — always
    │   │   ├── select.tsx      #   null-check the value.
    │   │   ├── tabs.tsx        #
    │   │   └── ... (17 total)  # avatar, badge, input, label, progress, separator,
    │   │                       #   sheet, sonner, table, textarea, tooltip
    │   │
    │   ├── game/               # === STUDENT GAME COMPONENTS ===
    │   │   ├── game-view.tsx   # Main game page. 3-column layout: decisions + journal (left),
    │   │   │                   #   narrative feed (tab), state dashboard (right). Shows
    │   │   │                   #   ethical dilemmas when triggered. Handles turn submission
    │   │   │                   #   via POST /api/turn/submit.
    │   │   ├── decision-form.tsx  # Dynamic form renderer. Reads action params from scenario
    │   │   │                   #   config and renders select/number/text/currency inputs.
    │   │   │                   #   Expands on click, adds decisions to Zustand queue.
    │   │   ├── state-dashboard.tsx # Right sidebar metrics display. Filters hidden variables
    │   │   │                   #   using scenario state_visibility config. Shows qualitative
    │   │   │                   #   labels (e.g., "Energized" not "85") where configured.
    │   │   │                   #   Phase-aware: shows different metrics per phase.
    │   │   ├── narrative-feed.tsx  # Displays AI-generated content: interviews, advisor
    │   │   │                   #   messages, market news, social media, events, competitor
    │   │   │                   #   updates. Handles loading/error states gracefully.
    │   │   ├── ethical-dilemma.tsx # Ethical dilemma card with option selection. Shows
    │   │   │                   #   resolved dilemmas with past choices. Adds dilemma
    │   │   │                   #   response as a queued decision.
    │   │   ├── results-view.tsx   # End-of-game results. 4 tabs: scorecard (4 categories
    │   │   │                   #   with progress bars), financials (equity table, revenue
    │   │   │                   #   bar chart, key metrics), ethical map (timeline of
    │   │   │                   #   choices with ethical/shortcut badges), journal entries.
    │   │   └── student-dashboard.tsx # Student home: join courses via invite code, list
    │   │                       #   active games with phase badges and progress bars.
    │   │
    │   ├── instructor/         # === INSTRUCTOR COMPONENTS ===
    │   │   ├── instructor-dashboard.tsx # Instructor home: create courses (with dialog),
    │   │   │                   #   list courses with invite codes. Auto-creates a default
    │   │   │                   #   scenario when creating a course.
    │   │   └── class-dashboard.tsx     # Class comparison view: summary stats, team
    │   │                       #   leaderboard sorted by score/revenue, progress bars,
    │   │                       #   ethical decisions overview.
    │   │
    │   └── shared/
    │       └── dashboard-shell.tsx # Top navigation bar with role-aware links, user avatar
    │                           #   dropdown with sign-out. Wraps all dashboard pages.
    │
    └── app/                    # === NEXT.JS APP ROUTER PAGES ===
        ├── layout.tsx          # Root layout: fonts, providers, dark mode
        ├── page.tsx            # Landing page (public)
        ├── providers.tsx       # TanStack Query + Sonner toast provider
        │
        ├── (auth)/             # Auth route group (no dashboard shell)
        │   ├── layout.tsx      # Centered card layout
        │   ├── login/page.tsx  # Email + password login
        │   └── register/page.tsx # Email + password + name + role (student/instructor)
        │
        ├── (dashboard)/        # Dashboard route group (with nav shell)
        │   ├── layout.tsx      # Server component: fetches user profile, renders DashboardShell
        │   ├── student/
        │   │   ├── page.tsx    # Student home: fetches memberships + game sessions
        │   │   └── game/
        │   │       ├── new/page.tsx           # Founding choices form (capital, background,
        │   │       │                          #   cofounder, network) -> creates game_session
        │   │       └── [sessionId]/
        │   │           ├── page.tsx           # Main game: fetches session + scenario + latest turn
        │   │           ├── history/page.tsx   # Turn-by-turn history browser
        │   │           └── results/page.tsx   # End-of-game: calculates score, fetches all turns
        │   │
        │   └── instructor/
        │       ├── page.tsx    # Instructor home: fetches courses
        │       └── courses/[courseId]/
        │           ├── page.tsx              # Course detail: teams list with game status
        │           └── dashboard/page.tsx    # Class dashboard: comparative analytics
        │
        └── api/
            └── turn/submit/route.ts  # POST endpoint: validates decisions, runs engine,
                                      #   creates turn record, updates game session,
                                      #   triggers async AI narrative generation.
```

## Key Concepts for Future Editors

### Adding a new decision type

1. Add the action to the relevant phase in `src/lib/config/defaults.ts` under `decision_categories`
2. If it needs custom logic beyond effect formulas, add a case in `src/lib/engine/decisions.ts` `processSpecialDecisions()`
3. The UI renders automatically from config — no component changes needed unless you want custom UI

### Adding a new event

Add an entry to the `events` array in `src/lib/config/defaults.ts`. The engine checks triggers each turn automatically. Events can be `scheduled` (fixed week), `random` (probability per week), or `conditional` (expression + probability).

### Adding a new phase

Add a `PhaseConfig` entry to the `phases` array in defaults.ts. The engine uses `week_start`/`week_end` for auto-transitions. Each phase defines its own `decision_categories` and optional `ethical_dilemma`.

### Modifying scoring

Edit `src/lib/engine/scoring.ts`. The four scoring functions are independent and each return 0-100. Weights are in the scenario config.

### Changing AI behavior

Edit `src/lib/ai/prompts/narrative-prompts.ts`. Each narrative type has its own prompt builder that receives full turn context. The `signal_clarity` hidden variable controls how much useful info the AI puts in interview responses.

### Database changes

1. Edit `supabase/migration.sql` for schema changes
2. Run the SQL in Supabase editor
3. Update `src/types/database.ts` to match
4. RLS policies are in the same migration file — keep them simple to avoid circular references

### shadcn/ui (Base UI) gotchas

- Components use `@base-ui/react`, NOT `@radix-ui`
- No `asChild` prop — use `render` prop for composition: `<DialogTrigger render={<Button>Click</Button>} />`
- Select `onValueChange` callback receives `(value: string | null, details)` — always null-check
- Tabs `onValueChange` same pattern

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key |
| `OPENROUTER_API_KEY` | OpenRouter API key for LLM calls |
| `LLM_MODEL` | Model ID (default: `anthropic/claude-3.5-haiku`) |
| `NEXT_PUBLIC_APP_URL` | App URL (default: `http://localhost:3000`) |
