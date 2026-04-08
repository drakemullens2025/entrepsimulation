import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { StudentDashboard } from '@/components/game/student-dashboard';

export default async function StudentPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Get student's team memberships and associated game sessions
  const { data: memberships } = await supabase
    .from('team_members')
    .select(`
      team_id,
      role,
      teams (
        id,
        name,
        course_id,
        courses (
          id,
          title,
          description,
          is_active,
          scenarios (name)
        ),
        game_sessions (
          id,
          current_week,
          current_phase,
          status,
          state
        )
      )
    `)
    .eq('user_id', user.id);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <StudentDashboard memberships={(memberships || []) as any} userId={user.id} />;
}
