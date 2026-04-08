-- Entrepreneurship Simulation Database Schema
-- Run this in the Supabase SQL editor

-- ══════════════════════════════════════════
-- STEP 1: Create all tables (no policies yet)
-- ══════════════════════════════════════════

-- ── Profiles ──
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '',
  role text not null default 'student' check (role in ('student', 'instructor', 'admin')),
  created_at timestamptz not null default now()
);

-- ── Scenarios ──
create table if not exists public.scenarios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  config jsonb not null default '{}',
  created_by uuid references public.profiles on delete set null,
  is_template boolean not null default false,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Courses ──
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.profiles on delete cascade,
  scenario_id uuid references public.scenarios on delete set null,
  title text not null,
  description text not null default '',
  invite_code text unique not null default substr(md5(random()::text), 1, 8),
  settings jsonb not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── Teams ──
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- ── Team Members ──
create table if not exists public.team_members (
  team_id uuid not null references public.teams on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('lead', 'member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

-- ── Game Sessions ──
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  current_week integer not null default 1,
  current_phase text not null default 'discovery',
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'quit')),
  state jsonb not null default '{}',
  founding_choices jsonb not null default '{}',
  random_seed integer not null default floor(random() * 2147483647)::integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(team_id, course_id)
);

-- ── Turns ──
create table if not exists public.turns (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions on delete cascade,
  week integer not null,
  phase text not null,
  decisions jsonb not null default '[]',
  journal_entry text not null default '',
  state_before jsonb not null default '{}',
  state_after jsonb not null default '{}',
  events_fired jsonb not null default '[]',
  narrative jsonb,
  processing_status text not null default 'pending' check (processing_status in ('pending', 'processing', 'complete', 'error')),
  created_at timestamptz not null default now()
);

create index if not exists idx_turns_session_week on public.turns(session_id, week);

-- ══════════════════════════════════════════
-- STEP 2: Enable RLS on all tables
-- ══════════════════════════════════════════

alter table public.profiles enable row level security;
alter table public.scenarios enable row level security;
alter table public.courses enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.game_sessions enable row level security;
alter table public.turns enable row level security;

-- ══════════════════════════════════════════
-- STEP 3: Create all RLS policies
-- Key principle: avoid circular cross-table references
-- scenarios -> courses -> team_members -> teams -> courses = BAD
-- ══════════════════════════════════════════

-- Profiles: self-referential only
create policy "profiles_select" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update" on public.profiles
  for update using (auth.uid() = id);

-- Scenarios: NO cross-table lookups (breaks recursion chain)
create policy "scenarios_select" on public.scenarios
  for select using (true);
create policy "scenarios_insert" on public.scenarios
  for insert with check (auth.uid() = created_by);
create policy "scenarios_update" on public.scenarios
  for update using (auth.uid() = created_by);

-- Courses: only references profiles (no recursion risk)
create policy "courses_select_instructor" on public.courses
  for select using (auth.uid() = instructor_id);
create policy "courses_insert" on public.courses
  for insert with check (auth.uid() = instructor_id);
create policy "courses_update" on public.courses
  for update using (auth.uid() = instructor_id);
create policy "courses_delete" on public.courses
  for delete using (auth.uid() = instructor_id);
create policy "courses_select_student" on public.courses
  for select using (
    exists (
      select 1 from public.teams t
      join public.team_members tm on tm.team_id = t.id
      where t.course_id = courses.id and tm.user_id = auth.uid()
    )
  );

-- Teams: references courses (one hop, no cycle)
create policy "teams_select_instructor" on public.teams
  for select using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );
create policy "teams_select_member" on public.teams
  for select using (
    exists (select 1 from public.team_members tm where tm.team_id = teams.id and tm.user_id = auth.uid())
  );
create policy "teams_insert" on public.teams
  for insert with check (true);
create policy "teams_update" on public.teams
  for update using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );
create policy "teams_delete" on public.teams
  for delete using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );

-- Team Members: self-referential (user_id) — NO circular lookups
create policy "team_members_select_own" on public.team_members
  for select using (auth.uid() = user_id);
create policy "team_members_insert_own" on public.team_members
  for insert with check (auth.uid() = user_id);
create policy "team_members_select_instructor" on public.team_members
  for select using (
    exists (
      select 1 from public.teams t
      join public.courses c on c.id = t.course_id
      where t.id = team_members.team_id and c.instructor_id = auth.uid()
    )
  );

-- Game Sessions
create policy "game_sessions_select_member" on public.game_sessions
  for select using (
    exists (select 1 from public.team_members tm where tm.team_id = game_sessions.team_id and tm.user_id = auth.uid())
  );
create policy "game_sessions_insert" on public.game_sessions
  for insert with check (
    exists (select 1 from public.team_members tm where tm.team_id = game_sessions.team_id and tm.user_id = auth.uid())
  );
create policy "game_sessions_update" on public.game_sessions
  for update using (
    exists (select 1 from public.team_members tm where tm.team_id = game_sessions.team_id and tm.user_id = auth.uid())
  );
create policy "game_sessions_select_instructor" on public.game_sessions
  for select using (
    exists (select 1 from public.courses c where c.id = game_sessions.course_id and c.instructor_id = auth.uid())
  );

-- Turns policies
-- Turns
create policy "turns_select_member" on public.turns
  for select using (
    exists (
      select 1 from public.game_sessions gs
      join public.team_members tm on tm.team_id = gs.team_id
      where gs.id = turns.session_id and tm.user_id = auth.uid()
    )
  );
create policy "turns_insert" on public.turns
  for insert with check (
    exists (
      select 1 from public.game_sessions gs
      join public.team_members tm on tm.team_id = gs.team_id
      where gs.id = turns.session_id and tm.user_id = auth.uid()
    )
  );
create policy "turns_update" on public.turns
  for update using (true);
create policy "turns_select_instructor" on public.turns
  for select using (
    exists (
      select 1 from public.game_sessions gs
      join public.courses c on c.id = gs.course_id
      where gs.id = turns.session_id and c.instructor_id = auth.uid()
    )
  );

-- ══════════════════════════════════════════
-- STEP 4: Functions and triggers
-- ══════════════════════════════════════════

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'student')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Updated_at trigger
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_game_sessions_updated_at
  before update on public.game_sessions
  for each row execute procedure public.update_updated_at();

create trigger update_scenarios_updated_at
  before update on public.scenarios
  for each row execute procedure public.update_updated_at();
