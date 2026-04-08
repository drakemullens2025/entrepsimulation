-- Run this in Supabase SQL editor to fix RLS policies
-- The "for all using" policies need explicit WITH CHECK for INSERT to work

-- Fix Courses: drop old policy, create separate SELECT + INSERT + UPDATE + DELETE
drop policy if exists "Instructors can manage own courses" on public.courses;
create policy "Instructors can read own courses" on public.courses
  for select using (auth.uid() = instructor_id);
create policy "Instructors can create courses" on public.courses
  for insert with check (auth.uid() = instructor_id);
create policy "Instructors can update own courses" on public.courses
  for update using (auth.uid() = instructor_id);
create policy "Instructors can delete own courses" on public.courses
  for delete using (auth.uid() = instructor_id);

-- Fix Teams: same issue
drop policy if exists "Course instructors can manage teams" on public.teams;
create policy "Instructors can read course teams" on public.teams
  for select using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );
create policy "Instructors can update course teams" on public.teams
  for update using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );
create policy "Instructors can delete course teams" on public.teams
  for delete using (
    exists (select 1 from public.courses c where c.id = teams.course_id and c.instructor_id = auth.uid())
  );

-- Fix Scenarios: allow any authenticated user to read scenarios they need
-- (for when students load game sessions that reference a scenario)
create policy "Course members can read course scenarios" on public.scenarios
  for select using (
    exists (
      select 1 from public.courses c where c.scenario_id = scenarios.id
    )
  );
