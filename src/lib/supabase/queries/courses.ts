// Supabase query helpers for courses, teams, and profiles

import type { SupabaseClient } from '@supabase/supabase-js';

export async function getProfile(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  supabase: SupabaseClient,
  userId: string,
  updates: { display_name?: string; role?: string }
) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getCourse(supabase: SupabaseClient, courseId: string) {
  const { data, error } = await supabase
    .from('courses')
    .select('*, scenarios(*)')
    .eq('id', courseId)
    .single();
  if (error) throw error;
  return data;
}

export async function getCourseByInviteCode(supabase: SupabaseClient, inviteCode: string) {
  const { data, error } = await supabase
    .from('courses')
    .select('*, scenarios(*)')
    .eq('invite_code', inviteCode)
    .eq('is_active', true)
    .single();
  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function getInstructorCourses(supabase: SupabaseClient, instructorId: string) {
  const { data, error } = await supabase
    .from('courses')
    .select('*, scenarios(name)')
    .eq('instructor_id', instructorId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getStudentCourses(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from('team_members')
    .select(`
      team_id,
      teams(
        id,
        name,
        course_id,
        courses(
          id,
          title,
          description,
          is_active,
          instructor_id,
          scenarios(name)
        )
      )
    `)
    .eq('user_id', userId);
  if (error) throw error;
  return data;
}

export async function createCourse(
  supabase: SupabaseClient,
  params: { instructor_id: string; scenario_id: string; title: string; description?: string }
) {
  const { data, error } = await supabase
    .from('courses')
    .insert(params)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function createTeam(
  supabase: SupabaseClient,
  params: { course_id: string; name: string }
) {
  const { data, error } = await supabase
    .from('teams')
    .insert(params)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function joinTeam(
  supabase: SupabaseClient,
  teamId: string,
  userId: string,
  role: 'lead' | 'member' = 'member'
) {
  const { error } = await supabase
    .from('team_members')
    .insert({ team_id: teamId, user_id: userId, role });
  if (error) throw error;
}

export async function getUserTeamForCourse(
  supabase: SupabaseClient,
  userId: string,
  courseId: string
) {
  const { data, error } = await supabase
    .from('team_members')
    .select('team_id, teams(id, name, course_id)')
    .eq('user_id', userId);
  if (error) throw error;

  // Filter for the specific course
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const match = data?.find((tm: any) => {
    const teams = Array.isArray(tm.teams) ? tm.teams[0] : tm.teams;
    return teams?.course_id === courseId;
  });
  if (!match) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const teams = Array.isArray((match as any).teams) ? (match as any).teams[0] : (match as any).teams;
  return teams as { id: string; name: string; course_id: string } | null;
}

export async function getScenario(supabase: SupabaseClient, scenarioId: string) {
  const { data, error } = await supabase
    .from('scenarios')
    .select('*')
    .eq('id', scenarioId)
    .single();
  if (error) throw error;
  return data;
}

export async function getTemplateScenarios(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('scenarios')
    .select('id, name, description')
    .eq('is_template', true);
  if (error) throw error;
  return data;
}
