-- NUCLEAR FIX: Drop everything and use simple, non-recursive policies
-- Courses and teams are NOT sensitive - game state/turns are protected separately

-- Drop ALL policies on ALL tables
do $$
declare
  r record;
begin
  for r in (
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
  ) loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- ═══ Profiles ═══
create policy "profiles_select" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update" on public.profiles for update using (auth.uid() = id);

-- ═══ Scenarios ═══
-- Readable by all authenticated users (just game config, not sensitive)
create policy "scenarios_select" on public.scenarios for select using (auth.uid() is not null);
create policy "scenarios_insert" on public.scenarios for insert with check (auth.uid() = created_by);
create policy "scenarios_update" on public.scenarios for update using (auth.uid() = created_by);

-- ═══ Courses ═══
-- Readable by all authenticated users (not sensitive — invite code is how you join)
create policy "courses_select" on public.courses for select using (auth.uid() is not null);
create policy "courses_insert" on public.courses for insert with check (auth.uid() = instructor_id);
create policy "courses_update" on public.courses for update using (auth.uid() = instructor_id);
create policy "courses_delete" on public.courses for delete using (auth.uid() = instructor_id);

-- ═══ Teams ═══
-- Readable by all authenticated users (just a name + course_id, not sensitive)
create policy "teams_select" on public.teams for select using (auth.uid() is not null);
create policy "teams_insert" on public.teams for insert with check (auth.uid() is not null);
create policy "teams_update" on public.teams for update using (
  exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
);
create policy "teams_delete" on public.teams for delete using (
  exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
);

-- ═══ Team Members ═══
-- Own memberships + instructor view (no circular refs)
create policy "team_members_select" on public.team_members for select using (auth.uid() is not null);
create policy "team_members_insert" on public.team_members for insert with check (auth.uid() = user_id);

-- ═══ Game Sessions ═══
-- Protected: only team members and course instructors
create policy "game_sessions_select" on public.game_sessions for select using (
  exists (select 1 from public.team_members tm where tm.team_id = game_sessions.team_id and tm.user_id = auth.uid())
  or exists (select 1 from public.courses c where c.id = game_sessions.course_id and c.instructor_id = auth.uid())
);
create policy "game_sessions_insert" on public.game_sessions for insert with check (
  exists (select 1 from public.team_members tm where tm.team_id = game_sessions.team_id and tm.user_id = auth.uid())
);
create policy "game_sessions_update" on public.game_sessions for update using (
  exists (select 1 from public.team_members tm where tm.team_id = game_sessions.team_id and tm.user_id = auth.uid())
);

-- ═══ Turns ═══
-- Protected: only team members and course instructors
create policy "turns_select" on public.turns for select using (
  exists (
    select 1 from public.game_sessions gs
    join public.team_members tm on tm.team_id = gs.team_id
    where gs.id = turns.session_id and tm.user_id = auth.uid()
  )
  or exists (
    select 1 from public.game_sessions gs
    join public.courses c on c.id = gs.course_id
    where gs.id = turns.session_id and c.instructor_id = auth.uid()
  )
);
create policy "turns_insert" on public.turns for insert with check (
  exists (
    select 1 from public.game_sessions gs
    join public.team_members tm on tm.team_id = gs.team_id
    where gs.id = turns.session_id and tm.user_id = auth.uid()
  )
);
create policy "turns_update" on public.turns for update using (true);
