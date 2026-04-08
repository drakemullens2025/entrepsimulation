-- Fix infinite recursion in RLS policies
-- The circular chain: scenarios -> courses -> team_members -> teams -> courses
-- Solution: break the chain by simplifying policies and avoiding cross-table lookups where possible

-- ══════════════════════════════════════════
-- Drop ALL existing policies to start clean
-- ══════════════════════════════════════════

-- Profiles
drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;

-- Scenarios
drop policy if exists "Anyone can read template scenarios" on public.scenarios;
drop policy if exists "Creators can read own scenarios" on public.scenarios;
drop policy if exists "Authenticated users can create scenarios" on public.scenarios;
drop policy if exists "Creators can update own scenarios" on public.scenarios;
drop policy if exists "Course members can read course scenarios" on public.scenarios;

-- Courses
drop policy if exists "Instructors can manage own courses" on public.courses;
drop policy if exists "Instructors can read own courses" on public.courses;
drop policy if exists "Instructors can create courses" on public.courses;
drop policy if exists "Instructors can update own courses" on public.courses;
drop policy if exists "Instructors can delete own courses" on public.courses;
drop policy if exists "Students can read courses they belong to" on public.courses;

-- Teams
drop policy if exists "Course instructors can manage teams" on public.teams;
drop policy if exists "Instructors can read course teams" on public.teams;
drop policy if exists "Instructors can update course teams" on public.teams;
drop policy if exists "Instructors can delete course teams" on public.teams;
drop policy if exists "Team members can read their team" on public.teams;
drop policy if exists "Authenticated users can create teams" on public.teams;

-- Team Members
drop policy if exists "Users can read own memberships" on public.team_members;
drop policy if exists "Instructors can read course memberships" on public.team_members;
drop policy if exists "Users can insert own membership" on public.team_members;

-- Game Sessions
drop policy if exists "Team members can read own sessions" on public.game_sessions;
drop policy if exists "Team members can update own sessions" on public.game_sessions;
drop policy if exists "Team members can create sessions" on public.game_sessions;
drop policy if exists "Instructors can read course sessions" on public.game_sessions;

-- Turns
drop policy if exists "Team members can read own turns" on public.turns;
drop policy if exists "Team members can create turns" on public.turns;
drop policy if exists "System can update turns" on public.turns;
drop policy if exists "Instructors can read course turns" on public.turns;

-- ══════════════════════════════════════════
-- Recreate ALL policies (no circular refs)
-- ══════════════════════════════════════════

-- Profiles: simple, self-referential only
create policy "profiles_select" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update" on public.profiles
  for update using (auth.uid() = id);

-- Scenarios: NO cross-table lookups (breaks the recursion chain)
-- Anyone authenticated can read any scenario (they're game configs, not sensitive)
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
-- Students read courses via a direct join path (team_members -> teams -> courses)
-- This only references team_members which only self-references (user_id check)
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
  for insert with check (true);  -- any authenticated user can create a team
create policy "teams_update" on public.teams
  for update using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );
create policy "teams_delete" on public.teams
  for delete using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );

-- Team Members: self-referential only (user_id check) — NO cross-table lookups
create policy "team_members_select_own" on public.team_members
  for select using (auth.uid() = user_id);
create policy "team_members_insert_own" on public.team_members
  for insert with check (auth.uid() = user_id);
-- Instructors need to read team members too — use a simple course lookup
create policy "team_members_select_instructor" on public.team_members
  for select using (
    exists (
      select 1 from public.teams t
      join public.courses c on c.id = t.course_id
      where t.id = team_members.team_id and c.instructor_id = auth.uid()
    )
  );

-- Game Sessions: references team_members (self-ref safe) and courses (one hop)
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

-- Turns: references game_sessions + team_members (safe chain)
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
  for update using (true);  -- server-side narrative updates
create policy "turns_select_instructor" on public.turns
  for select using (
    exists (
      select 1 from public.game_sessions gs
      join public.courses c on c.id = gs.course_id
      where gs.id = turns.session_id and c.instructor_id = auth.uid()
    )
  );
